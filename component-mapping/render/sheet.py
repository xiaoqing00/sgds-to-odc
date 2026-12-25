import sys, math
sys.path.insert(0, "/home/claude/render")
from PIL import Image, ImageDraw
from sgds_samples import SAMPLES
keys = list(SAMPLES); cw = 470; cols = 3
ims = [(k, Image.open(f"sgds/{k}.png").convert("RGB")) for k in keys]
rowsn = math.ceil(len(ims) / cols)
rowh = [max(min(max(im.height + 24, 60), 260) for _, im in ims[r*cols:(r+1)*cols]) for r in range(rowsn)]
sheet = Image.new("RGB", (cw*cols, sum(rowh)), "white"); d = ImageDraw.Draw(sheet); y = 0
for r in range(rowsn):
    for c in range(cols):
        i = r*cols + c
        if i >= len(ims): break
        k, im = ims[i]; x = c*cw
        d.text((x+4, y+2), k, fill="black"); im2 = im.copy(); im2.thumbnail((cw-12, 240)); sheet.paste(im2, (x+6, y+18))
        d.rectangle([x, y, x+cw-1, y+rowh[r]-1], outline="#ccc")
    y += rowh[r]
sheet.save("contact_sgds.png"); print(sheet.size)
