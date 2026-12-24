"""One click: newest recording in input/ + a script = finished reel in output/.

  python start.py [script-name] [--video path]     script-name = a file in scripts/, default invoices-25

It listens to the recording, finds each script line (the last good take wins), cuts the rest away, and renders.
Nothing is uploaded. The recording is only read, never changed.
"""
import glob, json, os, re, subprocess, sys
from difflib import SequenceMatcher

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_reel


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def find_line(line, words, start_after):
    """Best matching stretch of words for one script line. Later takes win a near tie."""
    want = [norm(w) for w in line.split() if norm(w)]
    got = [norm(w[2]) for w in words]
    best = (0, None)
    for i in range(len(words)):
        for n in range(max(2, len(want) - 3), len(want) + 4):
            if i + n > len(words):
                break
            r = SequenceMatcher(None, want, got[i:i + n], autojunk=False).ratio()
            r = .7 * r + .3 * SequenceMatcher(None, "".join(want), "".join(got[i:i + n]), autojunk=False).ratio()
            longest = max([words[j + 1][0] - words[j][1] for j in range(i, i + n - 1)] or [0])
            r -= .1 * max(0, longest - .8) + (.05 if words[i][0] < start_after else 0)
            if r >= best[0] - .02 and r > .6:
                best = (max(r, best[0]), (i, i + n))
    return best


def spell(script_words, heard):
    """Captions show what was really said. The script only fixes punctuation, capitals and small mishearings."""
    if len(script_words) != len(heard):
        return heard
    out = []
    for s, h in zip(script_words, heard):
        same_sense = ("n't" in s.replace("\u2019", "'")) == ("n't" in h.replace("\u2019", "'"))
        out.append(s if same_sense and SequenceMatcher(None, norm(s), norm(h)).ratio() >= .8 else h)
    return out


def size_and_length(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation:format=duration", "-of", "json", path], capture_output=True, text=True).stdout
    d = json.loads(out)
    s = d["streams"][0]
    w, h = s["width"], s["height"]
    if any(abs(int(x.get("rotation", 0))) in (90, 270) for x in s.get("side_data_list", [])):
        w, h = h, w
    return w, h, float(d["format"]["duration"])


def main():
    args = sys.argv[1:]
    video = None
    if "--video" in args:
        i = args.index("--video")
        video = args[i + 1]
        del args[i:i + 2]
    name = args[0] if args else "invoices-25"
    script_file = os.path.join(HERE, "scripts", name + ".json")
    if not os.path.exists(script_file):
        sys.exit(f"There is no script called '{name}'. Scripts available: " + ", ".join(sorted(os.path.splitext(f)[0] for f in os.listdir(os.path.join(HERE, "scripts")))))
    script = json.load(open(script_file, encoding="utf-8"))
    for d in ("input", "output", "work"):
        os.makedirs(os.path.join(HERE, d), exist_ok=True)
    if not video:
        vids = [f for f in glob.glob(os.path.join(HERE, "input", "*")) if f.lower().endswith((".mp4", ".mov", ".m4v", ".webm", ".mkv"))]
        if not vids:
            sys.exit("Put your recording in the input folder, then start again.")
        video = max(vids, key=os.path.getmtime)
    print("Recording:", video)
    cache = os.path.join(HERE, "work", os.path.basename(video) + f".{os.path.getsize(video)}.words.json")
    if not os.path.exists(cache):
        print("Listening to it, this can take a few minutes...")
        json.dump(make_reel.transcribe(video), open(cache, "w"))
    words = json.load(open(cache))
    segments, shown, missing, after = [], [], [], 0
    for line in script["lines"]:
        score, hit = find_line(line, words, after)
        if not hit:
            missing.append(line)
            continue
        a, b = hit
        before = words[a - 1][1] if a else 0
        nxt = words[b][0] if b < len(words) else words[b - 1][1] + .3
        segments.append([round(max(before, words[a][0] - .08), 3), round(min(nxt, words[b - 1][1] + .14), 3)])
        after = words[b - 1][1]
        heard = [w[2] for w in words[a:b]]
        nice = spell(line.split(), heard)
        shown += [[w[0], w[1], t] for w, t in zip(words[a:b], nice)]
        print(f"  {score:.2f}  {segments[-1][0]:7.1f}s  {' '.join(heard)}")
    if missing:
        print("\nNot found in the recording, so left out:")
        for m in missing:
            print("  -", m)
    if len(segments) < 2:
        sys.exit("Too few lines found. Is this the right script for this recording?")
    w, h, _ = size_and_length(video)
    cw = min(w, round(h * 9 / 16))
    speed = script.get("speed", 1.1)
    total = sum(b - a for a, b in segments) / speed + .3
    screen = os.path.join(HERE, script["screen"])
    plan = dict(face=dict(file=video, segments=segments, crop=[(w - cw) // 2, 0, cw, h], split_top=script.get("split_top", .17)), words=shown, speed=speed, tail=.3,
                screen=dict(file=screen, speed=round(size_and_length(screen)[2] / total, 3)), tag=script.get("tag", ""), hook_end=0,
                scenes=[[0, round(total - 2.6, 2), "split"], [round(total - 2.6, 2), 999, "face"]], end=[round(total - 2.2, 2), script.get("end_line", ""), script.get("button", "Follow for the next one")])
    if missing:
        name += "-incomplete"
    pf = os.path.join(HERE, "work", name + ".plan.json")
    json.dump(plan, open(pf, "w"), indent=1)
    out = os.path.join(HERE, "output", name + ".mp4")
    sys.argv = ["make_reel.py", pf, out]
    print("Making the reel...")
    make_reel.main()
    print("Done:", out)


if __name__ == "__main__":
    main()
