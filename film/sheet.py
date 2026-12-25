"""Contact sheet: python sheet.py out.jpg columns width picture picture ..."""
import sys, os
from PIL import Image, ImageDraw
out, cols, wide, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
pics = []
for f in files:
    im = Image.open(f).convert("RGB"); im = im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS)
    d = ImageDraw.Draw(im); name = os.path.splitext(os.path.basename(f))[0]
    d.rectangle((0, 0, 7 * len(name) + 8, 14), fill=(0, 0, 0)); d.text((4, 1), name, fill=(255, 255, 255)); pics.append(im)
rows = [pics[i:i + cols] for i in range(0, len(pics), cols)]
sheet = Image.new("RGB", (cols * wide + (cols - 1) * 6, sum(max(p.height for p in r) + 6 for r in rows) - 6), (20, 20, 20)); y = 0
for r in rows:
    for i, p in enumerate(r): sheet.paste(p, (i * (wide + 6), y))
    y += max(p.height for p in r) + 6
sheet.save(out, quality=90); print(out, sheet.size)
