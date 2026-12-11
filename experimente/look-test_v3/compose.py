import sys
from PIL import Image, ImageDraw, ImageFont
variants = sys.argv[1].split(',')        # e.g. inst,look_v1,look_v2
labels = sys.argv[2].split(',')
scenes = sys.argv[3].split(',')
out = sys.argv[4]
W, H = 640, 360
font = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 22)
sheet = Image.new('RGB', (W * len(variants), H * len(scenes) + 40), (16, 22, 34))
d = ImageDraw.Draw(sheet)
for i, lab in enumerate(labels):
    d.text((i * W + 14, 8), lab, fill=(240, 220, 170), font=font)
for r, sc in enumerate(scenes):
    for c, v in enumerate(variants):
        im = Image.open(f'look/{v}_{sc}.png').convert('RGB').resize((W, H), Image.LANCZOS)
        sheet.paste(im, (c * W, 40 + r * H))
sheet.save(out, quality=88)
print(out, sheet.size)
