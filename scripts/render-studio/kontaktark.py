"""
Lägger alla renderingar på ett ark med namn under varje bild.

    python3 scripts/render-studio/kontaktark.py out/render-studio [kolumner]

Läser manifest.json och bilder/*.png, skriver kontaktark.png. Kräver Pillow.
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

root = sys.argv[1] if len(sys.argv) > 1 else "out/render-studio"
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 4
with open(os.path.join(root, "manifest.json"), encoding="utf-8") as f:
    manifest = json.load(f)
tiles = [(e, os.path.join(root, "bilder", e["id"] + ".png")) for e in manifest]
tiles = [(e, p) for e, p in tiles if os.path.exists(p)]
if not tiles:
    sys.exit("Inga renderingar hittades.")

tw, th, label = 480, 360, 44
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + label)), (243, 244, 245))
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("DejaVuSans.ttf", 15)
except OSError:
    font = ImageFont.load_default()
for i, (entry, path) in enumerate(tiles):
    x, y = (i % cols) * tw, (i // cols) * (th + label)
    img = Image.open(path).convert("RGB")
    img.thumbnail((tw, th))
    sheet.paste(img, (x + (tw - img.width) // 2, y))
    draw.text((x + 14, y + th + 12), entry["name"], fill=(23, 32, 42), font=font)
out = os.path.join(root, "kontaktark.png")
sheet.save(out)
print(f"{len(tiles)} bilder → {out}")
