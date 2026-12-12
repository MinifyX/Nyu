"""Schreibt src/uwu.ts und assets/uwu.json aus assets/: jede Pose mit 1x, 2x und der Größe der 1x-Datei.

uwu.json braucht loadNyuPoses() aus @uwusuite/design, wenn ein Build die Posen zur Laufzeit
aus einem Ordner lädt (z. B. das UwUMail-Server-Image aus dem privaten CI).

Aufruf nach scripts/build.py: python tools/uwu-posen.py
"""
import glob, json, os, re
from PIL import Image

names = sorted({os.path.basename(f)[:-5] for f in glob.glob("assets/*.webp") if "@2x" not in f})
ident = lambda n: re.sub(r"\W", "_", n)
src = open("src/uwu.ts", encoding="utf-8").read()
head, _, _ = src.partition("import ")
imports, entries, sizes = [], [], {}
for n in names:
    w, h = Image.open(f"assets/{n}.webp").size
    sizes[n] = {"width": w, "height": h}
    i = ident(n)
    imports.append(f"import {i} from '../assets/{n}.webp';\nimport {i}2x from '../assets/{n}@2x.webp';")
    entries.append(f"  {n}: {{ src: {i}, src2x: {i}2x, width: {w}, height: {h} }},")
body = src[src.index("\nexport interface UwuPose") :]
body = re.sub(r"export const UWU_POSEN = \{\n.*?\n\} satisfies", "export const UWU_POSEN = {\n" + "\n".join(entries) + "\n} satisfies", body, flags=re.S)
open("src/uwu.ts", "w", encoding="utf-8").write(head + "\n".join(imports) + "\n" + body)
json.dump(sizes, open("assets/uwu.json", "w", encoding="utf-8", newline="\n"), indent=2)
print(f"{len(names)} Posen")
