#!/usr/bin/env python3
"""Locks the files of a room so the office can show them after login (see files.js).

  ROOM_KEY=<key> python3 brain/room-files/pack.py <room> <list.json>

The key is in Supabase: select key from office_room_files where room = '<room>'. Never write it in this public repository.
list.json: [{"id","title","kind":"slides|pages|text|page","src":"path of what is shown","file":"path to save, if different"}]
Paths are relative to list.json. slides take .pptx or .pdf, pages take .pdf, text takes .md, page takes .html.
Run it again after a file changed: files that did not change keep their name, old ones are removed.
Needs: soffice, pdftoppm, and the Python packages Pillow, cryptography, python-pptx.
"""
import base64, hashlib, hmac, io, json, mimetypes, os, subprocess, sys, tempfile
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image

room, listing = sys.argv[1], Path(sys.argv[2])
key = base64.b64decode(os.environ["ROOM_KEY"])
assert len(key) == 32, "the key must be 32 bytes"
out = Path(__file__).parent / room
out.mkdir(exist_ok=True)
made = set()


def lock(data, name=None):
    # name and nonce come from the content and the key, so the same file always gives the same result
    mark = hmac.new(hashlib.sha256(b"names" + key).digest(), data, hashlib.sha256).digest()
    name, iv = name or mark[:10].hex(), mark[10:22]
    (out / f"{name}.bin").write_bytes(iv + AESGCM(key).encrypt(iv, data, None))
    made.add(f"{name}.bin")
    return name


def pictures(src, width, notes):
    with tempfile.TemporaryDirectory() as t:
        if src.suffix == ".pptx":
            subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", t, str(src)], check=True, stdout=subprocess.DEVNULL)
            src = Path(t) / f"{src.stem}.pdf"
        subprocess.run(["pdftoppm", "-png", "-scale-to-x", str(width), "-scale-to-y", "-1", str(src), f"{t}/p"], check=True)
        pages = []
        for i, f in enumerate(sorted(Path(t).glob("p-*.png"))):
            im, b = Image.open(f).convert("RGB"), io.BytesIO()
            im.save(b, "WEBP", quality=82, method=5)
            page = {"f": lock(b.getvalue()), "w": im.width, "h": im.height}
            if i < len(notes) and notes[i]:
                page["note"] = notes[i]
            pages.append(page)
        return pages


def speaker_notes(src):
    from pptx import Presentation
    return [s.notes_slide.notes_text_frame.text.strip() if s.has_notes_slide and s.notes_slide.notes_text_frame else "" for s in Presentation(src).slides]


docs = []
for d in json.loads(listing.read_text()):
    src = listing.parent / d["src"]
    save = listing.parent / d.get("file", d["src"])
    doc = {"id": d["id"], "title": d["title"], "kind": d["kind"], "name": save.name,
           "type": mimetypes.guess_type(save.name)[0] or "application/octet-stream", "file": lock(save.read_bytes())}
    if d["kind"] in ("slides", "pages"):
        doc["pages"] = pictures(src, 1600 if d["kind"] == "slides" else 1300, speaker_notes(src) if src.suffix == ".pptx" else [])
    else:
        doc["body"] = lock(src.read_bytes())
    docs.append(doc)
    print(d["title"], len(doc.get("pages", [])) or "")

lock(json.dumps({"docs": docs}, ensure_ascii=False).encode(), "index")
for f in out.glob("*.bin"):
    if f.name not in made:
        f.unlink()
print(len(made), "files,", sum(f.stat().st_size for f in out.glob("*.bin")) // 1024, "KB")
