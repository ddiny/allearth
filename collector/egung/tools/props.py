# 소품 그리기: 모양(마스크)을 만들고 부드러운 3D 면 음영을 입혀요 (에궁이 손·발 같은 매끈한 질감)
import sys, math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
OUT = sys.argv[1]
L = np.array([-.45, -.6, .66]); L = L / np.linalg.norm(L)

def shade(mask, color, depth=18, amb=.5, dif=.62, spec=.38, shin=26):
    """mask(L) → 부드러운 입체 RGBA. depth 클수록 통통하게"""
    m = np.array(mask).astype(float) / 255
    h = np.array(mask.filter(ImageFilter.GaussianBlur(depth))).astype(float) / 255
    h = np.sqrt(np.clip(h, 0, 1))
    gy, gx = np.gradient(h)
    n = np.dstack([-gx * depth * 2.2, -gy * depth * 2.2, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    d = np.clip((n * L).sum(2), 0, 1)
    rv = 2 * d[..., None] * n - L; s = np.clip(rv[..., 2], 0, 1) ** shin
    c = np.array(color, float) if np.ndim(color) == 1 else color
    rgb = c * (amb + dif * d)[..., None] + 255 * spec * s[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), m * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def sphere(r, color_img, spec=.45):
    """구: color_img(정사각 RGB 무늬)를 구 음영으로"""
    D = 2 * r; yy, xx = np.mgrid[0:D, 0:D]; x = (xx - r + .5) / r; y = (yy - r + .5) / r
    rr = x * x + y * y; inside = rr <= 1; z = np.sqrt(np.clip(1 - rr, 0, 1))
    n = np.dstack([x, y, z]); d = np.clip((n * L).sum(2), 0, 1)
    rv = 2 * d[..., None] * n - L; s = np.clip(rv[..., 2], 0, 1) ** 30
    c = np.array(color_img.convert('RGB').resize((D, D)), float)
    rgb = c * (.42 + .68 * d)[..., None] + 255 * spec * s[..., None]
    a = Image.fromarray((inside * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); im.putalpha(a); return im

def blank(w, h): return Image.new('L', (w, h), 0)
def comp(*layers, size):
    c = Image.new('RGBA', size, (0, 0, 0, 0))
    for im, xy in layers: c.alpha_composite(im, xy)
    return c

def warp_sphere(flat):
    """평면 무늬를 구에 감은 것처럼 (가장자리로 갈수록 눌리게)"""
    a = np.array(flat); D = a.shape[0]; r = D / 2
    yy, xx = np.mgrid[0:D, 0:D]; x = (xx - r) / r; y = (yy - r) / r
    rr = np.sqrt(x * x + y * y); k = np.where(rr < 1, np.arcsin(np.clip(rr, 0, 1)) / (np.pi / 2) / np.maximum(rr, 1e-6), 1)
    sx = np.clip((x * k * r + r).astype(int), 0, D - 1); sy = np.clip((y * k * r + r).astype(int), 0, D - 1)
    return Image.fromarray(a[sy, sx])

P = {}
# ---------- 1. 우산 ----------
def umbrella():
    W, H = 900, 900; cx, top, CW, CH, N = 450, 40, 860, 330, 8
    can = blank(W, H); d = ImageDraw.Draw(can)
    dome = [(cx - CW / 2 * math.cos(math.pi * i / 180), top + CH - CH * math.sin(math.pi * i / 180)) for i in range(181)]
    ribs = [-CW / 2 + i * CW / N for i in range(N + 1)]
    bottom = []
    for i in range(N):
        for j in range(21):
            f = j / 20; bottom.append((cx + ribs[i] + (ribs[i + 1] - ribs[i]) * f, top + CH - 30 * math.sin(math.pi * f)))
    d.polygon(dome + bottom[::-1], fill=255)
    # 칸 색: 살대 곡선을 따라 두 색 번갈아
    yy, xx = np.mgrid[0:H, 0:W]
    f = np.clip((yy - top) / CH, .02, 1) ** (1 / 1.6); xr = (xx - cx) / f ** .6
    panel = ((xr + CW / 2) // (CW / N)).astype(int) % 2
    col = np.where(panel[..., None] == 0, np.array([96, 168, 232]), np.array([158, 208, 245])).astype(float)
    cim = shade(can, col, depth=60, spec=.3)
    cd = ImageDraw.Draw(cim)
    for x in ribs[1:-1]:
        cd.line([(cx + x * (i / 40) ** .6, top + CH * (i / 40) ** 1.6) for i in range(41)], fill=(60, 110, 170, 110), width=3)
    tip = blank(W, H); ImageDraw.Draw(tip).ellipse([cx - 14, top - 30, cx + 14, top - 2], fill=255)
    for x in ribs: ImageDraw.Draw(tip).ellipse([cx + x - 9, top + CH - 9, cx + x + 9, top + CH + 9], fill=255)
    tip = shade(tip, (232, 196, 128), depth=5)
    st = blank(W, H + 520); sd = ImageDraw.Draw(st)
    sd.line([(cx, top), (cx, H + 420)], fill=255, width=22)
    sd.arc([cx - 70, H + 360, cx + 10, H + 470], 0, 180, fill=255, width=22)
    stick = shade(st, (150, 98, 58), depth=6)
    out = comp((stick, (0, 0)), (cim, (0, 0)), (tip, (0, 0)), size=(W, H + 520))
    return out, ('one', cx / W, (H + 400) / (H + 520))       # 손 위치: 손잡이 아래쪽
P['umbrella'] = umbrella
# ---------- 2. 축구공 ----------
def soccer():
    D = 520; fl = Image.new('RGB', (D, D), (246, 246, 244)); d = ImageDraw.Draw(fl); c = D / 2
    def pent(x, y, r, rot):
        return [(x + r * math.cos(math.radians(rot + 72 * i - 90)), y + r * math.sin(math.radians(rot + 72 * i - 90))) for i in range(5)]
    d.polygon(pent(c, c, 62, 0), fill=(34, 36, 42))
    for i in range(5):
        a = math.radians(72 * i - 90 + 36); x, y = c + 175 * math.cos(a), c + 175 * math.sin(a)
        d.polygon(pent(x, y, 62, 36 + 72 * i), fill=(34, 36, 42))
    return sphere(c // 1 // 1, warp_sphere(fl)) if False else sphere(int(c), warp_sphere(fl)), ('two', .5, .5)
P['soccer'] = soccer
# ---------- 3. 농구공 ----------
def basket():
    D = 520; fl = Image.new('RGB', (D, D), (232, 118, 46)); d = ImageDraw.Draw(fl); c = D / 2; w = 9
    d.line([(c, 0), (c, D)], fill=(48, 30, 22), width=w); d.line([(0, c), (D, c)], fill=(48, 30, 22), width=w)
    d.arc([-c * .9, c * .05, c * .95, D - c * .05], -60, 60, fill=(48, 30, 22), width=w)
    d.arc([D - c * .95, c * .05, D + c * .9, D - c * .05], 120, 240, fill=(48, 30, 22), width=w)
    return sphere(int(c), warp_sphere(fl), spec=.3), ('two', .5, .5)
P['basketball'] = basket
# ---------- 4. 야구공 ----------
def baseball():
    D = 460; fl = Image.new('RGB', (D, D), (244, 242, 236)); d = ImageDraw.Draw(fl); c = D / 2
    for box, a0, a1 in (([-c * .55, c * .1, c * .95, D - c * .1], -55, 55), ([D - c * .95, c * .1, D + c * .55, D - c * .1], 125, 235)):
        d.arc(box, a0, a1, fill=(200, 60, 60), width=4)
        bx = (box[0] + box[2]) / 2; by = (box[1] + box[3]) / 2; rx = (box[2] - box[0]) / 2; ry = (box[3] - box[1]) / 2
        for t in np.linspace(a0 + 5, a1 - 5, 11):
            tt = math.radians(t); x, y = bx + rx * math.cos(tt), by + ry * math.sin(tt)
            nx, ny = math.cos(tt), math.sin(tt)
            d.line([(x - ny * 8 - nx * 7, y + nx * 8 - ny * 7), (x + ny * 2 + nx * 7, y - nx * 2 + ny * 7)], fill=(200, 60, 60), width=4)
    return sphere(int(c), warp_sphere(fl), spec=.35), ('one', .5, .62)
P['baseball'] = baseball
# ---------- 5. 트로피 ----------
def trophy():
    W, H = 520, 640; m = blank(W, H); d = ImageDraw.Draw(m); cx = W / 2
    d.polygon([(cx - 170, 40), (cx + 170, 40), (cx + 150, 150), (cx + 90, 260), (cx + 30, 300), (cx - 30, 300), (cx - 90, 260), (cx - 150, 150)], fill=255)
    d.ellipse([cx - 175, 20, cx + 175, 70], fill=255)
    for s in (-1, 1):
        d.arc([cx + s * 150 - 70, 60, cx + s * 150 + 70, 220], 270 if s > 0 else 90, 90 if s > 0 else 270, fill=255, width=26)
    d.rectangle([cx - 28, 290, cx + 28, 420], fill=255)
    d.ellipse([cx - 90, 400, cx + 90, 450], fill=255)
    gold = shade(m, (236, 184, 52), depth=22, spec=.6, shin=40)
    gd = ImageDraw.Draw(gold); gd.ellipse([cx - 158, 30, cx + 158, 62], fill=(150, 100, 20, 255))   # 컵 입구 안쪽
    b = blank(W, H); ImageDraw.Draw(b).rounded_rectangle([cx - 150, 440, cx + 150, 600], 26, fill=255)
    base = shade(b, (92, 62, 40), depth=16)
    pl = blank(W, H); ImageDraw.Draw(pl).rounded_rectangle([cx - 80, 490, cx + 80, 550], 10, fill=255)
    plate = shade(pl, (226, 196, 110), depth=4, spec=.5)
    st = blank(W, H); sd = ImageDraw.Draw(st)
    pts = [(cx + 46 * math.cos(math.radians(-90 + 72 * i * 2)), 160 + 46 * math.sin(math.radians(-90 + 72 * i * 2))) for i in range(5)]
    sd.polygon(pts, fill=255)
    star = shade(st, (255, 236, 160), depth=6, spec=.5)
    return comp((base, (0, 0)), (plate, (0, 0)), (gold, (0, 0)), (star, (0, 0)), size=(W, H)), ('two', .5, .78)
P['trophy'] = trophy
# ---------- 6. 마이크 ----------
def mic():
    W, H = 300, 700; cx = W / 2
    hb = blank(W, H); ImageDraw.Draw(hb).ellipse([cx - 110, 10, cx + 110, 230], fill=255)
    head = shade(hb, (176, 180, 188), depth=40, spec=.45)
    hd = ImageDraw.Draw(head)
    for k in range(-100, 101, 20):
        hd.line([(cx + k, 15), (cx + k, 225)], fill=(120, 124, 132, 70), width=2); hd.line([(cx - 105, 120 + k), (cx + 105, 120 + k)], fill=(120, 124, 132, 70), width=2)
    head.putalpha(Image.fromarray(np.minimum(np.array(head.getchannel('A')), np.array(hb))))
    rb = blank(W, H); ImageDraw.Draw(rb).rounded_rectangle([cx - 78, 210, cx + 78, 262], 14, fill=255)
    ring = shade(rb, (222, 250, 95), depth=10)
    bb = blank(W, H); ImageDraw.Draw(bb).polygon([(cx - 66, 250), (cx + 66, 250), (cx + 38, 680), (cx - 38, 680)], fill=255)
    body = shade(bb, (48, 50, 58), depth=24, spec=.35)
    return comp((body, (0, 0)), (ring, (0, 0)), (head, (0, 0)), size=(W, H)), ('one', .5, .6)
P['mic'] = mic
# ---------- 7. 신문 ----------
def news():
    W, H = 560, 420; m = blank(W, H); ImageDraw.Draw(m).polygon([(20, 30), (540, 10), (550, 400), (14, 410)], fill=255)
    paper = shade(m, (246, 243, 232), depth=10, spec=.12)
    d = ImageDraw.Draw(paper)
    d.rectangle([60, 50, 500, 100], fill=(40, 42, 48, 255))
    d.rectangle([60, 120, 250, 250], fill=(150, 170, 190, 255))
    for y in range(124, 380, 22):
        d.rectangle([272 if y < 260 else 60, y, 500, y + 9], fill=(170, 170, 170, 255))
    d.line([(285, 22), (285, 405)], fill=(200, 196, 186, 255), width=3)    # 접힌 선
    return paper, ('two', .5, .62)
P['newspaper'] = news
# ---------- 8. 게임 패드 ----------
def pad():
    W, H = 560, 380; m = blank(W, H); d = ImageDraw.Draw(m)
    d.rounded_rectangle([60, 60, 500, 230], 90, fill=255); d.ellipse([20, 120, 220, 360], fill=255); d.ellipse([340, 120, 540, 360], fill=255)
    body = shade(m, (62, 66, 78), depth=30, spec=.4)
    k = blank(W, H); kd = ImageDraw.Draw(k)
    kd.rounded_rectangle([105, 130, 135, 220], 6, fill=255); kd.rounded_rectangle([75, 160, 165, 190], 6, fill=255)
    keys = shade(k, (32, 34, 40), depth=4)
    out = comp((body, (0, 0)), (keys, (0, 0)), size=(W, H))
    for (x, y), c in zip([(420, 140), (460, 175), (420, 210), (380, 175)], [(222, 250, 95), (240, 96, 96), (96, 168, 232), (250, 196, 70)]):
        b = blank(W, H); ImageDraw.Draw(b).ellipse([x - 17, y - 17, x + 17, y + 17], fill=255); out.alpha_composite(shade(b, c, depth=5, spec=.5))
    return out, ('two', .5, .62)
P['gamepad'] = pad
# ---------- 9. 팝콘 ----------
def popcorn():
    W, H = 460, 600; cx = W / 2
    bk = blank(W, H); ImageDraw.Draw(bk).polygon([(cx - 170, 190), (cx + 170, 190), (cx + 120, 580), (cx - 120, 580)], fill=255)
    yy, xx = np.mgrid[0:H, 0:W]
    stripe = (((xx - cx) / (1 + (yy - 190) / 1400)) // 56).astype(int) % 2
    col = np.where(stripe[..., None] == 0, np.array([228, 62, 62]), np.array([250, 248, 240])).astype(float)
    bucket = shade(bk, col, depth=30, spec=.25)
    pc = blank(W, H); pd = ImageDraw.Draw(pc); rs = np.random.default_rng(4)
    for _ in range(34):
        x = cx + rs.uniform(-165, 165); y = rs.uniform(70, 205) + abs(x - cx) * .35; r = rs.uniform(30, 44)
        pd.ellipse([x - r, y - r, x + r, y + r], fill=255)
    corn = shade(pc, (252, 238, 196), depth=12, spec=.25)
    return comp((corn, (0, 0)), (bucket, (0, 0)), size=(W, H)), ('two', .5, .72)
P['popcorn'] = popcorn
# ---------- 10. 상승 그래프 표지판 ----------
def chart():
    W, H = 520, 460; b = blank(W, H); ImageDraw.Draw(b).rounded_rectangle([20, 20, 500, 360], 36, fill=255)
    board = shade(b, (250, 249, 244), depth=20, spec=.2)
    d = ImageDraw.Draw(board)
    for i, h in enumerate([90, 140, 120, 200, 250]):
        bx = 80 + i * 78; d.rounded_rectangle([bx, 320 - h, bx + 46, 320], 10, fill=(170, 200, 226, 255))
    a = blank(W, H); ad = ImageDraw.Draw(a)
    ad.line([(80, 270), (200, 200), (280, 230), (420, 100)], fill=255, width=30, joint='curve')
    ad.polygon([(440, 70), (390, 96), (440, 130)], fill=255)
    arrow = shade(a, (96, 196, 110), depth=8, spec=.4)
    return comp((board, (0, 0)), (arrow, (0, 0)), size=(W, H)), ('two', .5, .7)
P['chart'] = chart

def chart_down():
    W, H = 520, 460; b = blank(W, H); ImageDraw.Draw(b).rounded_rectangle([20, 20, 500, 360], 36, fill=255)
    board = shade(b, (250, 249, 244), depth=20, spec=.2)
    d = ImageDraw.Draw(board)
    for i, h in enumerate([250, 200, 210, 130, 90]):
        bx = 80 + i * 78; d.rounded_rectangle([bx, 320 - h, bx + 46, 320], 10, fill=(214, 196, 196, 255))
    a = blank(W, H); ad = ImageDraw.Draw(a)
    ad.line([(80, 90), (200, 160), (280, 140), (410, 260)], fill=255, width=30, joint='curve')
    ad.polygon([(440, 290), (380, 282), (430, 230)], fill=255)
    arrow = shade(a, (226, 92, 92), depth=8, spec=.4)
    return comp((board, (0, 0)), (arrow, (0, 0)), size=(W, H)), ('two', .5, .7)
P['chart_down'] = chart_down

def bat():
    """야구 배트: 위가 굵은 몸통(배럴), 아래가 가는 손잡이 + 끝 마개(노브)"""
    W, H = 160, 820; cx = W / 2; m = blank(W, H); d = ImageDraw.Draw(m)
    pts = []
    for i in range(101):                       # 위(0) → 아래(1) 굵기
        t = i / 100; y = 30 + t * 730
        r = 46 if t < .42 else 46 - (46 - 17) * min(1, (t - .42) / .38) ** .8
        pts.append((y, r))
    d.polygon([(cx - r, y) for y, r in pts] + [(cx + r, y) for y, r in pts[::-1]], fill=255)
    d.ellipse([cx - 46, 8, cx + 46, 54], fill=255)                  # 둥근 끝
    wood = shade(m, (214, 160, 98), depth=26, spec=.4, shin=30)
    g = blank(W, H); ImageDraw.Draw(g).rectangle([cx - 20, 560, cx + 20, 762], fill=255)
    g = Image.fromarray(np.minimum(np.array(g), np.array(m)))
    grip = shade(g, (48, 50, 58), depth=8, spec=.2)
    for y in range(570, 760, 22): ImageDraw.Draw(grip).line([(cx - 18, y), (cx + 18, y + 10)], fill=(28, 30, 36, 255), width=3)
    grip.putalpha(Image.fromarray(np.minimum(np.array(grip.getchannel('A')), np.array(g))))
    k = blank(W, H); ImageDraw.Draw(k).ellipse([cx - 30, 752, cx + 30, 800], fill=255)
    knob = shade(k, (196, 144, 86), depth=8, spec=.4)
    return comp((wood, (0, 0)), (grip, (0, 0)), (knob, (0, 0)), size=(W, H)), ('one', .5, .86)
P['bat'] = bat

meta = {}
for k, fn in P.items():
    im, hold = fn(); im = im.crop(im.getbbox()); im.save(f'{OUT}/{k}.png'); meta[k] = hold; print(k, im.size, hold)
import json; json.dump(meta, open(f'{OUT}/meta.json', 'w'))
