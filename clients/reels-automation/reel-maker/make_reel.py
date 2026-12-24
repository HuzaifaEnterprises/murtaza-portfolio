"""Reel Maker: turns a face recording + a second-screen video + a plan into a finished 1080x1920 reel.

  python make_reel.py plan.json out.mp4            full render
  python make_reel.py plan.json out.mp4 --stills 1,5,12   only save check frames (out_1.jpg ...)

plan.json
  face      {"file","segments":[[in,out],...],"crop":[x,y,w,h]}   crop = the part of the picture with the face
            optional "split_top" (0 to 1, where the split view starts on the face) and "hold" (list of source seconds where the picture freezes until the cut)
  words     optional [[start,end,"word"],...] in face-file time; left out = faster-whisper small.en writes them
  screen    {"file"} second-screen video, plays from 0 under the finished timeline (optional: "start", "speed")
  hook      big text for the first seconds, "\\n" for a new line, *stars* around the lime words
  scenes    [[from,to,"face"|"split"|"screen"|"screenonly"],...] in finished time; default hook = face, then split
  cards     [[from,to,"BIG","small label"],...] number cards
  tag       small label at the top, for example "DEMO DATA"
  end       [from, "line", "button text"]
  speed     1.1 is Murtaza's usual speed
Rules built in: text stays between y 230 and 1440 and out of the right-hand 120 px (icons), word-highlight captions, voice at -14 LUFS.
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
NAVY, DEEP, PEARL, LIME = (11, 48, 72), (6, 30, 46), (242, 240, 233), (185, 241, 47)
HERE = os.path.dirname(os.path.abspath(__file__))
_f = {}


def font(size, name="schibsted-grotesk-800"):
    if (size, name) not in _f:
        _f[size, name] = ImageFont.truetype(os.path.join(HERE, "fonts", name + ".ttf"), size)
    return _f[size, name]


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if p.returncode:
        sys.exit("ffmpeg failed: " + p.stderr[-1500:])
    return p.stderr


def transcribe(path):
    from faster_whisper import WhisperModel
    segs, _ = WhisperModel("small.en", compute_type="int8").transcribe(path, word_timestamps=True)
    return [[w.start, w.end, w.word.strip()] for s in segs for w in s.words]


def build_voice(plan, out):
    """Cut the voice, speed it up, level it. Returns the length."""
    sp, segs = plan.get("speed", 1.1), plan["face"]["segments"]
    parts = "".join(
        f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={max(0, b - a - .012):.3f}:d=0.012[a{i}];"
        for i, (a, b) in enumerate(segs))
    chain = "".join(f"[a{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=0:a=1,atempo={sp},highpass=f=80,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120[v]"
    raw = out + ".raw.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", plan["face"]["file"], "-filter_complex", parts + chain, "-map", "[v]", "-ar", "48000", "-ac", "1", raw])
    log = run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "ebur128", "-f", "null", "-"])
    loud = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
    run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", f"volume={-14 - loud:.2f}dB,alimiter=limit=0.89:level=false", "-ar", "48000", "-ac", "2", out])
    os.remove(raw)
    return sum(b - a for a, b in segs) / sp


def reader(path, w, h, vf, start=0.0):
    p = subprocess.Popen(["ffmpeg", "-v", "fatal", "-ss", str(start), "-i", path, "-an", "-vf", vf + f",fps={FPS},scale={w}:{h}:flags=bicubic,format=rgb24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    last = None
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        last = Image.frombuffer("RGB", (w, h), b)
        yield last
    while True:  # hold the last picture
        yield last


def face_frames(plan):
    """One frame per finished frame, across all voice segments."""
    crops = plan["face"]["crop"]  # one [x,y,w,h], or one per segment (same shape)
    if not isinstance(crops[0], list):
        crops = [crops] * len(plan["face"]["segments"])
    sp = plan.get("speed", 1.1)
    fw, fh = 1080, round(1080 * crops[0][3] / crops[0][2])
    t = 0.0
    n = 0
    for (a, b), (x, y, w, h) in zip(plan["face"]["segments"], crops):
        t += (b - a) / sp
        n0, held = n, None
        hold = next((s for s in plan["face"].get("hold", []) if a < s < b), 1e9)
        g = reader(plan["face"]["file"], fw, fh, f"trim=duration={b - a},setpts=(PTS-STARTPTS)/{sp},crop={w}:{h}:{x}:{y}", a)
        while n < round(t * FPS):
            if held is None or a + (n - n0) / FPS * sp < hold:
                held = next(g)
            f = held
            if f is None:
                sys.exit(f"no picture at {a}")
            yield f
            n += 1
        g.close()


def map_words(plan):
    out, base, sp = [], 0.0, plan.get("speed", 1.1)
    for a, b in plan["face"]["segments"]:
        out += [[base + (max(s, a) - a) / sp, base + (min(e, b) - a) / sp, w] for s, e, w in plan["words"] if s < b - .03 and e > a + .03]
        base += (b - a) / sp
    return out


def groups(words, n=3):
    g, cur = [], []
    for w in words:
        if cur and (len(cur) >= n or w[0] - cur[-1][1] > .45 or cur[-1][2][-1:] in ".?!," or sum(len(c[2]) for c in cur) + len(w[2]) > 20):
            g.append(cur)
            cur = []
        cur.append(w)
    return g + ([cur] if cur else [])


def ease(x):
    x = min(1, max(0, x))
    return 1 - (1 - x) ** 3


def text_layer(draw_fn, box):
    im = Image.new("RGBA", box, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(im), im)
    a = im.getchannel("A").resize((box[0] // 4, box[1] // 4)).filter(ImageFilter.GaussianBlur(3)).resize(box)
    sh = Image.new("RGBA", box, DEEP + (0,))
    sh.putalpha(a.point(lambda v: int(v * .95)))
    sh.alpha_composite(im)
    return sh


def caption(group, k):
    """k = index of the word being spoken."""
    f, gap, pad = font(68), 20, 14
    ws = [f.getlength(w[2]) for w in group]
    total = sum(ws) + gap * (len(ws) - 1) + 2 * pad
    size = 68
    if total > 900:
        size = int(68 * 900 / total)
        f = font(size)
        ws = [f.getlength(w[2]) for w in group]
        total = sum(ws) + gap * (len(ws) - 1) + 2 * pad

    def d(dr, im):
        x = (W - total) / 2 + pad
        for i, w in enumerate(group):
            if i == k:
                dr.rounded_rectangle([x - pad, 18, x + ws[i] + pad, 18 + size * 1.32], 14, fill=LIME)
            dr.text((x, 18 + size * .66), w[2], font=f, anchor="lm", fill=NAVY if i == k else (PEARL if i < k else PEARL + (205,)))
            x += ws[i] + gap
    return text_layer(d, (W, 130))


def hook_layer(text):
    lines = text.split("\n")
    size = 104
    while max(font(size).getlength(l.replace("*", "")) for l in lines) > 900:
        size -= 4
    lh = int(size * 1.22)

    def d(dr, im):
        for r, l in enumerate(lines):
            x, y, lime = 70, 20 + r * lh, False
            for part in re.split(r"(\*)", l):
                if part == "*":
                    lime = not lime
                elif part:
                    pw = font(size).getlength(part)
                    if lime:
                        dr.rounded_rectangle([x - 12, y + 2, x + pw + 12, y + lh - 6], 16, fill=LIME)
                    dr.text((x, y + lh / 2 - 2), part, font=font(size), anchor="lm", fill=NAVY if lime else PEARL)
                    x += pw
    return text_layer(d, (W, 40 + lh * len(lines)))


def card_layer(big, small):
    fb, fs = font(92), font(30, "ibm-plex-mono-500")
    w = int(max(fb.getlength(big), fs.getlength(small.upper())) + 72)

    def d(dr, im):
        dr.rounded_rectangle([10, 10, 10 + w, 200], 26, fill=LIME)
        dr.text((46, 78), big, font=fb, anchor="lm", fill=NAVY)
        dr.text((46, 158), small.upper(), font=fs, anchor="lm", fill=NAVY)
    return text_layer(d, (w + 24, 216))


def rounded(im, r):
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], r, fill=255)
    return m


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    out = sys.argv[2]
    stills = [float(x) for x in sys.argv[sys.argv.index("--stills") + 1].split(",")] if "--stills" in sys.argv else None
    if not plan.get("words"):
        plan["words"] = transcribe(plan["face"]["file"])
        json.dump(plan["words"], open(out + ".words.json", "w"))
    voice = out + ".voice.wav"
    dur = build_voice(plan, voice)
    tail = plan.get("tail", 0)
    total = dur + tail
    words = map_words(plan)
    caps = groups(words)
    hook_end = plan.get("hook_end", 3.0)
    scenes = plan.get("scenes") or [[0, hook_end, "face"], [hook_end, total, "split"]]
    bg = Image.new("RGB", (W, H), NAVY)
    glow = Image.new("L", (W // 8, H // 8), 0)
    ImageDraw.Draw(glow).ellipse([-30, -20, 110, 120], fill=46)
    bg.paste(LIME, (0, 0), glow.filter(ImageFilter.GaussianBlur(22)).resize((W, H)))
    faces = face_frames(plan)
    scr = plan.get("screen")
    screens = reader(scr["file"], 1000, 750, f"setpts=PTS/{scr.get('speed', 1)}", scr.get("start", 0)) if scr else None
    sm = rounded(Image.new("RGB", (1000, 750)), 28)
    hook = hook_layer(plan["hook"]) if plan.get("hook") else None
    cards = [(a, b, card_layer(x, y)) for a, b, x, y in plan.get("cards", [])]
    capcache = {}
    enc = None
    if not stills:
        enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", voice, "-af", f"apad=whole_dur={total}",
                                "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                                "-c:a", "aac", "-b:a", "192k", "-t", str(total), "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    face = scrf = None
    for n in range(round(total * FPS)):
        t = n / FPS
        face = next(faces, face)
        if screens:
            scrf = next(screens) or scrf
        want = not stills or any(n == round(s * FPS) for s in stills)
        if not want:
            continue
        sc = next((s for s in scenes if s[0] <= t < s[1]), scenes[-1])
        since, kind = t - sc[0], sc[2]
        fr = bg.copy()
        zoom = 1 + .05 * min(1, since / 6) + (.04 * (1 - ease(since / .35)) if sc[0] > 0 else 0)
        if kind == "face":  # full picture, slow push in
            z = max(W / face.width, H / face.height) * zoom
            f = face.resize((round(face.width * z), round(face.height * z)), Image.BILINEAR)
            fr.paste(f, ((W - f.width) // 2, min(0, (H - f.height) // 2)))
            shade = Image.linear_gradient("L").resize((W, 700)).point(lambda v: int((255 - v) * .62))
            fr.paste(DEEP, (0, 0, W, 700), shade)
        elif kind == "split":  # second screen on top, face below
            fh, fw = 800, 860  # a rounded card, narrower than the frame so hair and chin both fit
            z = fw / face.width * (1 + .03 * min(1, since / 6))
            f = face.resize((round(face.width * z), round(face.height * z)), Image.BILINEAR)
            top = round(f.height * plan["face"].get("split_top", .12))
            x0 = (f.width - fw) // 2
            c = f.crop((x0, top, x0 + fw, min(top + fh, f.height)))
            fr.paste(c, ((W - fw) // 2, 1110), rounded(c, 36))
            if scrf:
                fr.paste(scrf, (40, 230), sm)
        elif kind == "screenonly":
            if scrf:
                fr.paste(scrf, (40, 430), sm)
        else:  # screen, face in a circle
            if scrf:
                fr.paste(scrf, (40, 300), sm)
            s = min(face.width, face.height)
            c = face.crop(((face.width - s) // 2, 0, (face.width + s) // 2, s)).resize((300, 300), Image.BILINEAR)
            ImageDraw.Draw(fr).ellipse([382, 1232, 698, 1548], fill=LIME)
            fr.paste(c, (390, 1240), rounded(c, 150))
        if hook and t < hook_end:
            fr.paste(hook, (0, 250 + round(26 * (1 - ease(t / .25)))), hook)
        for a, b, c in cards:
            if a <= t < b:
                e = ease((t - a) / .25)
                k = c.resize((max(1, round(c.width * (.8 + .2 * e))), max(1, round(c.height * (.8 + .2 * e)))), Image.BILINEAR)
                fr.paste(k, ((W - k.width) // 2, (1500 if kind == "screenonly" else 860 if kind != "screen" else 1080) - k.height // 2), k)
        if plan.get("tag") and kind != "face":
            dr = ImageDraw.Draw(fr)
            dr.text((54, {"split": 196, "screen": 266}.get(kind, 396)), plan["tag"].upper(), font=font(28, "ibm-plex-mono-500"), anchor="lm", fill=LIME)
        g = next((g for i, g in enumerate(caps) if g[0][0] - .05 <= t < (caps[i + 1][0][0] - .05 if i + 1 < len(caps) and caps[i + 1][0][0] - g[-1][1] < .6 else g[-1][1] + .25)), None)
        if g:
            k = max([i for i, w in enumerate(g) if w[0] - .04 <= t] or [0])
            key = (id(g), k)
            if key not in capcache:
                capcache[key] = caption(g, k)
            y = {"face": 1400, "screenonly": 1220, "split": 985, "screen": 1090}[kind]
            fr.paste(capcache[key], (0, y), capcache[key])
        if plan.get("end") and t >= plan["end"][0]:
            _, line, btn = plan["end"]
            dr = ImageDraw.Draw(fr)
            if line:
                lw = font(40).getlength(line) + 64
                dr.rounded_rectangle([(W - lw) / 2, 1690, (W + lw) / 2, 1766], 38, fill=NAVY)
                dr.text((W / 2, 1728), line, font=font(40), anchor="mm", fill=PEARL)
            bw = font(48).getlength(btn) + 80
            dr.rounded_rectangle([(W - bw) / 2, 1560, (W + bw) / 2, 1660], 50, fill=LIME)
            dr.text((W / 2, 1610), btn, font=font(48), anchor="mm", fill=NAVY)
        if stills:
            fr.save(f"{os.path.splitext(out)[0]}_{t:.1f}.jpg", quality=88)
        else:
            enc.stdin.write(fr.tobytes())
    if enc:
        enc.stdin.close()
        if enc.wait():
            sys.exit("encode failed")
    os.remove(voice)
    print(f"{out}: {total:.1f}s, {len(words)} words, {len(words) / dur * 60:.0f} words a minute")


if __name__ == "__main__":
    main()
