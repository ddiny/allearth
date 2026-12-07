import sys, math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
src, out_prefix, cx, cy, mw, sx = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6])
im = Image.open(src).convert('RGBA'); a = np.array(im).astype(float); H, W = a.shape[:2]
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
yy, xx = np.mgrid[0:H, 0:W]
box = (np.abs(xx - cx) < mw * .78) & (np.abs(yy - cy) < mw * .62)
skin = (r > 180) & (g > 190) & (b < 150) & (g - r < 60) & (r - b > 60)          # 연두빛 노란 얼굴
green = (g > r + 25)                                                          # 안경테
cand = box & ~skin & ~green & (al > 200)
from collections import deque
seen = np.zeros_like(cand); q = deque([(int(cy), int(cx))])
while q:
    y, x = q.popleft()
    if y < 0 or x < 0 or y >= H or x >= W or seen[y, x] or not cand[y, x]: continue
    seen[y, x] = True
    q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
mouthpx = seen
print('mouth bbox', np.nonzero(mouthpx)[1].min(), np.nonzero(mouthpx)[1].max(), np.nonzero(mouthpx)[0].min(), np.nonzero(mouthpx)[0].max())
m = np.array(Image.fromarray((mouthpx * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(11))) > 0
m &= ~green
# 원래 입 색 (테두리·안쪽) 기록
dark = mouthpx & (np.maximum(np.maximum(r, g), b) < 110)
OUT = tuple(int(v) for v in np.median(a[dark][:, :3], 0)) if dark.any() else (70, 35, 30)
pinkm = mouthpx & (r > 200) & (g < 170) & (b > 120)
PINK = tuple(int(v) for v in np.median(a[pinkm][:, :3], 0)) if pinkm.any() else (240, 120, 140)
print('outline', OUT, 'pink', PINK, 'masked', int(m.sum()))
# 얼굴색으로 채우기 (바깥 피부에서 안으로 번지기)
rgb = a[..., :3].copy(); known = skin & ~m
for _ in range(400):
    acc = np.zeros_like(rgb); cnt = np.zeros((H, W, 1))
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        k = np.roll(known, (dy, dx), (0, 1))[..., None]; acc += np.roll(rgb, (dy, dx), (0, 1)) * k; cnt += k
    upd = m & ~known & (cnt[..., 0] > 0); rgb[upd] = acc[upd] / cnt[upd]; known |= upd
    if not (m & ~known).any(): break
bl = np.array(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float)
rgb = np.where(m[..., None], bl, rgb)
a[..., :3] = rgb
base = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
base.save(out_prefix + '_blank.png')
# 새 입 그리기 (4배로 그려서 줄여 부드럽게)
K = 4; S = mw * K; st = max(3, round(mw * .12)) * K
HI = tuple(min(255, int(v * 1.9 + 40)) for v in OUT)
def layer(draw_fn):
    L = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    draw_fn(d, cx * K, cy * K)
    L = L.resize((W, H), Image.LANCZOS)
    if sx != 1:  # 비스듬한 얼굴은 가로로 살짝 좁게
        L2 = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        crop = L.crop((int(cx - mw), int(cy - mw), int(cx + mw), int(cy + mw)))
        crop = crop.resize((int(crop.width * sx), crop.height), Image.LANCZOS)
        L2.alpha_composite(crop, (int(cx - crop.width / 2), int(cy - mw)))
        L = L2
    return L
def arc(d, x, y, w, h, start, end):
    # 두꺼운 곡선을 작은 원을 이어서 그려요 (끝이 자연스럽게 둥글게)
    pts = []
    for i in range(121):
        t = math.radians(start + (end - start) * i / 120); pts.append((x + w / 2 * math.cos(t), y + h / 2 * math.sin(t)))
    for px, py in pts: d.ellipse([px - st / 2, py - st / 2, px + st / 2, py + st / 2], fill=OUT + (255,))
    # 윗부분에 얇은 광택
    for px, py in pts[15:-15]: d.ellipse([px - st * .08, py - st * .3, px + st * .08, py - st * .14], fill=HI + (45,))
shapes = {
  'smile':   lambda d, x, y: arc(d, x, y - S * .16, S * .6, S * .46, 25, 155),             # 입 다문 미소
  'flat':    lambda d, x, y: (d.rounded_rectangle([x - S * .24, y - st / 2, x + S * .24, y + st / 2], radius=st / 2, fill=OUT + (255,)),
                              d.rounded_rectangle([x - S * .17, y - st * .32, x + S * .17, y - st * .1], radius=st * .1, fill=HI + (45,))),
  'worried': lambda d, x, y: arc(d, x, y + S * .18, S * .5, S * .34, 210, 330),              # 걱정 (아래로 굽은 입)
  'oh':      lambda d, x, y: (d.ellipse([x - S * .17, y - S * .2, x + S * .17, y + S * .2], fill=OUT + (255,)),
                              d.ellipse([x - S * .17 + st, y - S * .2 + st, x + S * .17 - st, y + S * .2 - st], fill=(120, 40, 45, 255)),
                              d.ellipse([x - S * .1, y + S * .02, x + S * .1, y + S * .2 - st], fill=PINK + (255,))),   # 놀람
}
for k, fn in shapes.items():
    out = base.copy(); out.alpha_composite(layer(fn)); out.save(f'{out_prefix}_{k}.png')
print('done')
