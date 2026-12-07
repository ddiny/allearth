# 만세 자세: 원래 팔(소매+손)을 지우고, 털실 질감으로 위로 든 팔을 새로 그려요
import sys, math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); A = np.array(im).astype(float); H, W = A.shape[:2]
rng = np.random.default_rng(5)
HL, HR, HRAD = (145, 667), (512, 667), 56
yy, xx = np.mgrid[0:H, 0:W]
def tile_texture(patch, mask):
    """patch(작은 털실 조각)를 뒤집어 가며 이어 붙여 mask 영역을 채워요"""
    ph, pw = patch.shape[:2]; out = np.zeros((H, W, 3))
    for y0 in range(0, H, ph - 10):
        for x0 in range(0, W, pw - 10):
            p = patch[:, ::-1] if rng.random() < .5 else patch
            p = p[::-1] if rng.random() < .5 else p
            h, w = min(ph, H - y0), min(pw, W - x0); out[y0:y0 + h, x0:x0 + w] = p[:h, :w, :3]
    return out
chest = A[700:768, 262:316].copy()             # 가슴 털실 (팔·단추를 피한 곳)
BODY = np.median(A[600:760, 230:300][..., :3].reshape(-1, 3), 0)   # 옷 기본색
shell = A[780:830, 52:92].copy()               # 등딱지
# 1) 원래 팔 지우기
for side, (hx, hy) in (('L', HL), ('R', HR)):
    sx = -1 if side == 'L' else 1
    arm = (((xx - (hx + sx * -20)) / 95) ** 2 + ((yy - (hy + 8)) / 92) ** 2 < 1) | (np.hypot(xx - hx, yy - hy) < HRAD + 8)
    edge = 98 if side == 'L' else W - 98          # 팔이 없을 때 몸통 옆선
    inside = (xx >= edge) if side == 'L' else (xx <= edge)
    fill = arm & inside
    # 밝기: 주변 몸통에서 안쪽으로 번져 채우고 흐리게 (동그란 자국 없이)
    rgb = A[..., :3].copy(); known = ~arm & (A[..., 3] > 200)
    for _ in range(300):
        acc = np.zeros_like(rgb); cnt = np.zeros((H, W, 1))
        for dy, dx in ((2, 0), (-2, 0), (0, 2), (0, -2)):
            kk = np.roll(known, (dy, dx), (0, 1))[..., None]; acc += np.roll(rgb, (dy, dx), (0, 1)) * kk; cnt += kk
        upd = fill & ~known & (cnt[..., 0] > 0); rgb[upd] = acc[upd] / cnt[upd]; known |= upd
        if not (fill & ~known).any(): break
    low = np.array(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(float)
    # 털실 무늬(올록볼록)만 가져와 덧입혀요
    tex = tile_texture(chest, arm)
    hf = tex - np.array(Image.fromarray(tex.astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float)
    A[fill, :3] = np.clip(low[fill] + hf[fill] * 1.6, 0, 255)
    # 몸통 밖: 아래쪽은 등딱지, 위쪽은 투명
    outside = arm & ~inside
    low = outside & (yy >= 712)
    st = tile_texture(shell, low); A[low, :3] = st[low]; A[low, 3] = 255
    A[outside & ~low, 3] = 0
    # 경계 부드럽게
fill_all = Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))
# 몸통 옆선에 살짝 그림자
base = fill_all
# 2) 위로 든 팔 (털실 소매 + 원래 손)
hand_px = A0 = np.array(im).astype(float)
def hand_img(hx, hy):
    r = HRAD + 2; m = (np.hypot(xx - hx, yy - hy) < r) & (A0[..., 1] > 195) & (A0[..., 0] > 170) & (A0[..., 2] < 160)
    h = im.copy(); h.putalpha(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)))
    return h.crop((hx - r, hy - r, hx + r, hy + r))
PAD = 260
C = Image.new('RGBA', (W + 2 * PAD, H + PAD), (0, 0, 0, 0)); C.alpha_composite(base, (PAD, PAD))
CW, CH = C.size; cy, cx = np.mgrid[0:CH, 0:CW]
texbig = None
def sleeve(p0, p1, w):
    """털실 소매: 어깨 p0 → 손 p1, 굵기 w. 가운데 밝고 가장자리 어둡게"""
    global texbig
    (x0, y0), (x1, y1) = p0, p1
    vx, vy = x1 - x0, y1 - y0; L = math.hypot(vx, vy); ux, uy = vx / L, vy / L
    t = np.clip(((cx - x0) * ux + (cy - y0) * uy) / L, 0, 1)
    px, py = x0 + t * vx, y0 + t * vy; d = np.hypot(cx - px, cy - py) / (w / 2)
    m = d < 1
    if texbig is None:
        ph, pw = chest.shape[:2]; tb = np.zeros((CH, CW, 3))
        for yy0 in range(0, CH, ph - 10):
            for xx0 in range(0, CW, pw - 10):
                p = chest[:, ::-1] if rng.random() < .5 else chest
                h, ww = min(ph, CH - yy0), min(pw, CW - xx0); tb[yy0:yy0 + h, xx0:xx0 + ww] = p[:h, :ww, :3]
        texbig = tb
    nz = np.sqrt(np.clip(1 - d * d, 0, 1)); nxs = (cx - px) / (w / 2)
    light = .66 + .36 * nz - .1 * nxs * (-1 if x1 < x0 else 1)
    hfb = texbig - np.array(Image.fromarray(texbig.astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float)
    rgb = np.clip(BODY * light[..., None] + hfb * 2.3, 0, 255)
    a = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
    s = Image.fromarray(rgb.astype(np.uint8)); s.putalpha(a); return s
# 어깨 → 위로 든 손 (몸 밖 위쪽으로)
SL, SR = (PAD + 112, PAD + 640), (PAD + W - 112, PAD + 640)
EL, ER = (PAD - 10, PAD + 455), (PAD + W + 10, PAD + 455)
for s0, e0 in ((SL, EL), (SR, ER)):
    C.alpha_composite(sleeve(s0, e0, 128))
for (hx, hy), e0 in ((HL, EL), (HR, ER)):
    h = hand_img(hx, hy); C.alpha_composite(h, (int(e0[0] - h.width / 2), int(e0[1] - h.height / 2 - 30)))
if len(sys.argv) > 3:
    tr = Image.open(sys.argv[3]); th = 330; tr = tr.resize((int(tr.width * th / tr.height), th), Image.LANCZOS)
    hx, hy = ER[0], ER[1] - 30
    C.alpha_composite(tr, (int(hx - tr.width / 2), int(hy - th + 70)))     # 받침을 손이 잡게
    h = hand_img(*HR); C.alpha_composite(h, (int(hx - h.width / 2), int(hy - h.height / 2)))
C = C.crop(C.getbbox()); C.save(out); print(out, C.size)
