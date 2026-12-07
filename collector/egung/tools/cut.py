import sys
from collections import deque
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); w, h = im.size; px = im.load()
bg = bytearray(w * h); q = deque()
for x in range(w):
    q.append((x, 0)); q.append((x, h - 1))
for y in range(h):
    q.append((0, y)); q.append((w - 1, y))
while q:
    x, y = q.popleft(); i = y * w + x
    if bg[i]: continue
    p = px[x, y]
    if not (p[0] >= 242 and p[1] >= 242 and p[2] >= 242): continue
    bg[i] = 1
    for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
        if 0 <= nx < w and 0 <= ny < h and not bg[ny*w+nx]: q.append((nx, ny))
mask = Image.frombytes('L', (w, h), bytes(0 if b else 255 for b in bg))
mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
rgba = im.convert('RGBA'); rgba.putalpha(mask)
rgba = rgba.crop(mask.point(lambda v: 255 if v > 8 else 0).getbbox())
rgba.save(out); print(out, rgba.size)
