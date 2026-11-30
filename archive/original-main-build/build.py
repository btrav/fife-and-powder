#!/usr/bin/env python3
"""Bundle src/index.html + its relative <script src> files into dist/index.html (single file).
assets.js (the FP_ART art kit) is read from the current art kit at build time, so a rebuild picks up
the artist's newest version; it is inlined as its own script before game.js."""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent
src = root / "src"
ART = root.parent.parent / "art" / "assets.js"
html = (src / "index.html").read_text(encoding="utf-8")

def inline(m):
    name = m.group(1)
    if re.match(r"^(https?:)?//", name):
        sys.exit(f"external script not allowed: {name}")
    path = ART if name == "assets.js" else src / name
    code = path.read_text(encoding="utf-8")
    if "</script" in code.lower():
        sys.exit(f"{name} contains a closing script tag")
    return "<script>\n/* " + name + " */\n" + code + "\n</script>"

out, n = re.subn(r'<script\s+src="([^"]+)"\s*>\s*</script>', inline, html)
if n < 5:
    sys.exit(f"expected 5 script tags, inlined {n}")
if not out.lstrip().lower().startswith("<!doctype html>"):
    sys.exit("index.html must begin with <!DOCTYPE html>")
ext = [u for u in re.findall(r'(?:src|href)="(https?:[^"]+)"', out) if not u.startswith("https://fonts.googleapis.com/")]
if ext:
    sys.exit(f"external resources not allowed: {ext}")
(root / "dist").mkdir(exist_ok=True)
(root / "dist" / "index.html").write_text(out, encoding="utf-8")
print(f"built dist/index.html ({len(out)} bytes, {n} scripts inlined)")
