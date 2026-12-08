# 고른 결과(소품·표정·행동)대로 에궁이 그림 만들기
import sys, json, math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
EG, PROPS, PICKS, OUT = sys.argv[1:5]
meta = json.load(open(f'{PROPS}/meta.json'))
HL, HR, HRAD = (145, 667), (512, 667), 56
SIZE = {'umbrella': ('w', 750), 'soccer': ('w', 330), 'basketball': ('w', 330), 'trophy': ('h', 390),
        'mic': ('h', 380), 'newspaper': ('w', 470), 'gamepad': ('w', 420), 'popcorn': ('h', 370), 'chart': ('w', 440), 'chart_down': ('w', 440)}
LOWER = {'trophy': .22, 'popcorn': .32, 'soccer': .38, 'basketball': .38, 'chart': .58, 'chart_down': .58, 'newspaper': .55}   # 입을 가리지 않게
BG = {'umbrella': ((70, 92, 120), (120, 140, 160)), 'soccer': ((150, 210, 140), (230, 245, 220)), 'basketball': ((250, 196, 150), (255, 240, 225)),
      'baseball': ((170, 215, 160), (235, 245, 230)), 'trophy': ((255, 222, 140), (255, 247, 225)), 'mic': ((215, 190, 245), (245, 238, 255)),
      'newspaper': ((215, 215, 210), (246, 245, 240)), 'gamepad': ((180, 200, 245), (232, 238, 255)), 'popcorn': ((250, 190, 190), (255, 238, 236)),
      'chart': ((190, 230, 200), (240, 250, 242)), 'chart_down': ((235, 205, 205), (250, 242, 242))}
def egimg(face): return Image.open(f'{EG}/{face}.png').convert('RGBA')        # faces/big.png · smile.png ...
def hands(eg, which):
    a = np.array(eg).astype(int); yy, xx = np.mgrid[0:eg.height, 0:eg.width]; m = np.zeros(a.shape[:2], bool)
    for hx, hy in which: m |= (np.hypot(xx - hx, yy - hy) < HRAD + 6) & (a[..., 1] > 195) & (a[..., 0] > 170) & (a[..., 2] < 160)
    h = eg.copy(); h.putalpha(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))); return h
def figure(prop, face):
    if prop == 'soccer': return foot_ball(egimg(face), (eg_w := None) or 455, side=False)
    eg = egimg(face); pr = Image.open(f'{PROPS}/{prop}.png'); dim, size = SIZE[prop]
    s = size / (pr.width if dim == 'w' else pr.height); pr = pr.resize((int(pr.width * s), int(pr.height * s)), Image.LANCZOS)
    mode, fx, fy = meta[prop]; fy = LOWER.get(prop, fy)
    if mode == 'two': ax, ay, which = (HL[0] + HR[0]) / 2, HL[1], [HL, HR]
    else: (ax, ay), which = HR, [HR]
    PT, PS = 600, 260
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0))
    C.alpha_composite(eg, (PS, PT)); C.alpha_composite(pr, (int(PS + ax - fx * pr.width), int(PT + ay - fy * pr.height)))
    C.alpha_composite(hands(eg, which), (PS, PT))
    feet = PT + eg.height                               # 발 끝 y
    bb = C.getbbox(); C = C.crop(bb); return C, feet - bb[1], PS + eg.width / 2 - bb[0]
def foot_ball(eg, bx, side):
    """축구공을 발 앞 바닥에 두고, 옆모습이면 차서 굴러가는 선을 그려요"""
    pr = Image.open(f'{PROPS}/soccer.png'); d = 210 if not side else 190
    pr = pr.resize((d, d), Image.LANCZOS)
    PT, PS = 600, 260
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0)); C.alpha_composite(eg, (PS, PT))
    gy = PT + eg.height
    sh = Image.new('RGBA', C.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([PS + bx - d * .42, gy - 14, PS + bx + d * .42, gy + 10], fill=(0, 0, 0, 70))
    C = Image.alpha_composite(C, sh.filter(ImageFilter.GaussianBlur(6)))
    C.alpha_composite(pr, (int(PS + bx - d / 2), int(gy - d + 4)))
    if side:
        dd = ImageDraw.Draw(C)
        for k in range(3):   # 공 뒤 굴러가는 선
            yy = gy - d * (.25 + k * .22); dd.line([(PS + bx - d * .62 - k * 8, yy), (PS + bx - d * .95 - k * 8, yy)], fill=(255, 255, 255, 230), width=7)
    feet = gy; bb = C.getbbox(); C = C.crop(bb); return C, feet - bb[1], PS + eg.width / 2 - bb[0]
SIDE_HAND = (42, 680)                                    # 옆모습 앞쪽 손 (원본, 왼쪽을 봄)
SIDE_SIZE = {'soccer': ('w', 230), 'basketball': ('w', 230), 'mic': ('h', 330), 'umbrella': ('w', 620)}
def figure_side(prop):
    eg = Image.open(f'{EG}/side.png').convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)   # 오른쪽(앞)으로 걸어가게
    if prop == 'soccer': return foot_ball(eg, eg.width + 40, side=True)   # 앞발 앞에서 공을 차며 걸어요
    hx, hy = eg.width - SIDE_HAND[0], SIDE_HAND[1]
    PT, PS = 600, 260
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0)); C.alpha_composite(eg, (PS, PT))
    if prop:
        pr = Image.open(f'{PROPS}/{prop}.png'); dim, size = SIDE_SIZE[prop]
        k = size / (pr.width if dim == 'w' else pr.height); pr = pr.resize((int(pr.width * k), int(pr.height * k)), Image.LANCZOS)
        mode, fx, fy = meta[prop]
        if prop in ('soccer', 'basketball'): fx, fy = .3, .5   # 공은 몸 앞으로 내밀어요
        C.alpha_composite(pr, (int(PS + hx - fx * pr.width), int(PT + hy - fy * pr.height)))
        C.alpha_composite(hands(eg, [(hx, hy)]), (PS, PT))
    feet = PT + eg.height; bb = C.getbbox(); C = C.crop(bb); return C, feet - bb[1], PS + eg.width / 2 - bb[0]
def figure_cheer(ball):
    eg = Image.open(f'{EG}/cheer_trophy.png').convert('RGBA')
    if ball == 'soccer': return foot_ball(eg, eg.width * .72, side=False)
    PT, PS = 40, 40
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0)); C.alpha_composite(eg, (PS, PT))
    feet = PT + eg.height; bb = C.getbbox(); C = C.crop(bb); return C, feet - bb[1], PS + eg.width * .47 - bb[0]
def figure_custom(name):
    """받은 이미지 그대로 (투수·타자 에궁이 등)"""
    eg = Image.open(f'{EG}/{name}.png').convert('RGBA'); PT, PS = 40, 40
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0)); C.alpha_composite(eg, (PS, PT))
    feet = PT + eg.height; bb = C.getbbox(); C = C.crop(bb); return C, feet - bb[1], PS + eg.width * .5 - bb[0]
def rot(fig, ang, cx, cy):
    """발(cx, cy)을 축으로 돌려요. 먼저 넉넉한 빈 판에 옮겨 돌려서 귀·옆이 잘리지 않게 해요"""
    w, h = fig.size; R = int(math.hypot(max(cx, w - cx), max(cy, h - cy))) + 4
    can = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0)); can.paste(fig, (int(R - cx), int(R - cy)))
    can = can.rotate(ang, resample=Image.BICUBIC); b = can.getbbox()
    return can.crop(b), R - b[0], R - b[1]


def scene(p, W=900, H=1125):
    if p.get('figure') in ('pitcher', 'batter'):   # 야구: 투수·타자 에궁이 (표정은 입 모양만 바꾼 그림)
        fig, feet, cxf = figure_custom('baseball_' + p['figure'] + ('' if p['face'] == 'big' else '_' + p['face']))
    elif p['face'] == 'cheer': fig, feet, cxf = figure_cheer(p.get('ball'))
    else: fig, feet, cxf = figure_side(p['prop']) if p['face'] == 'side' else figure(p['prop'], p['face'])
    if p.get('bg'):
        # 소식 사진을 흐리게 깔아요 (가득 채우게 자르고 · 흐리게 · 살짝 어둡게 · 아래쪽은 더 어둡게 해서 에궁이가 떠 보이게)
        ph = Image.open(p['bg']).convert('RGB'); k = max(W / ph.width, H / ph.height)
        ph = ph.resize((int(ph.width * k) + 1, int(ph.height * k) + 1), Image.LANCZOS)
        ph = ph.crop(((ph.width - W) // 2, (ph.height - H) // 2, (ph.width - W) // 2 + W, (ph.height - H) // 2 + H))
        ph = ph.filter(ImageFilter.GaussianBlur(W / 90))
        from PIL import ImageEnhance
        ph = ImageEnhance.Color(ph).enhance(.85); ph = ImageEnhance.Brightness(ph).enhance(.88)
        bg = ph.convert('RGBA')
        g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
        for y in range(H): gd.line([(0, y), (W, y)], fill=(20, 22, 28, int(110 * max(0, (y / H - .55) / .45) ** 1.4)))
        bg = Image.alpha_composite(bg, g)
    else:
        c1, c2 = BG.get(p['prop'], ((200, 225, 245), (244, 249, 255)))
        bg = Image.new('RGB', (W, H)); d = ImageDraw.Draw(bg)
        for y in range(H):
            t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)))
        bg = bg.convert('RGBA')
    if p.get('flip'): fig = fig.transpose(Image.FLIP_LEFT_RIGHT); cxf = fig.width - cxf
    # 사진 칸은 카드마다 높이가 달라 위아래가 잘릴 수 있어요 → 위아래 14% 안쪽(안전 영역)에만 둬요
    k = (H * (.6 if p.get('bg') else .78)) / fig.height; k = min(k, W * .62 / fig.width); fig = fig.resize((int(fig.width * k), int(fig.height * k)), Image.LANCZOS); feet *= k; cxf *= k
    act = p['action']; ground = H * (.84 if p.get('bg') else .93)
    lift = H * .07 if act in ('jump', 'cheer') else 0
    if act == 'tilt': fig, cxf, feet = rot(fig, 8, cxf, feet)
    if act == 'walk':        # 앞으로 살짝 기울여 걷는 느낌
        fig, cxf, feet = rot(fig, -5, cxf, feet)
    if act == 'droop':
        fig = fig.resize((fig.width, int(fig.height * .96)), Image.LANCZOS); feet *= .96
        fig, cxf, feet = rot(fig, -4, cxf, feet)
    cxp = W * {'left': .34, 'right': .66}.get(p.get('pos'), .5)
    # 기울이기·반전 뒤 실제 크기로 다시 맞춰요: 머리(귀)가 위쪽 안전 영역(13%)을 넘지 않게, 옆으로도 넘치지 않게
    top_limit = H * (.13 if p.get('bg') else .04)
    avail = ground - lift - top_limit
    if feet > avail or fig.width > W * .9:
        f2 = min(avail / feet, W * .9 / fig.width)
        fig = fig.resize((max(1, int(fig.width * f2)), max(1, int(fig.height * f2))), Image.LANCZOS); feet *= f2; cxf *= f2
    cxp = min(max(cxp, cxf + W * .03), W - (fig.width - cxf) - W * .03)   # 좌우로도 잘리지 않게
    x = int(cxp - cxf); y = int(ground - feet - lift)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sw = fig.width * (.38 if act in ('jump', 'cheer') else .55)
    ImageDraw.Draw(sh).ellipse([cxp - sw / 2, ground - 22, cxp + sw / 2, ground + 22], fill=(0, 0, 0, 55 if act in ('jump', 'cheer') else 90))
    bg = Image.alpha_composite(bg, sh.filter(ImageFilter.GaussianBlur(10)))
    bg.alpha_composite(fig, (x, y))
    dd = ImageDraw.Draw(bg)
    if act in ('jump', 'cheer'):        # 발밑 통통 튀는 선
        for s in (-1, 1):
            for k in (0, 1):
                x0 = cxp + s * (150 + k * 40); dd.line([(x0, ground - lift * .9 + k * 18), (x0 + s * 40, ground - lift * .35 + k * 18)], fill=(255, 255, 255, 230), width=8)
    if act == 'tilt':        # 머리 위 반짝 표시
        for ang in (-30, 0, 30):
            a = math.radians(ang - 90); bx, by = cxp + 150, y + 40
            dd.line([(bx + 30 * math.cos(a), by + 30 * math.sin(a)), (bx + 70 * math.cos(a), by + 70 * math.sin(a))], fill=(255, 205, 60, 255), width=9)
    if act == 'walk':        # 뒤쪽 속도선 + 발밑 먼지
        for k, yy in enumerate((.35, .5, .65)):
            y0 = y + fig.height * yy; x0 = x + fig.width * .08 - k * 10
            dd.line([(x0 - 150 + k * 30, y0), (x0 - 40, y0)], fill=(255, 255, 255, 230), width=9)
        for k, (dx, r) in enumerate(((-.05, 26), (-.14, 20), (-.21, 14))):
            cx0 = x + fig.width * (.2 + dx); dd.ellipse([cx0 - r, ground - r - 6, cx0 + r, ground + r - 6], fill=(255, 255, 255, 200))
    if act == 'droop':       # 식은땀 한 방울
        sx, sy = cxp + 165, y + 180
        drop = Image.new('L', (W, H), 0); ImageDraw.Draw(drop).polygon([(sx, sy - 34), (sx - 17, sy), (sx + 17, sy)], fill=255); ImageDraw.Draw(drop).ellipse([sx - 17, sy - 17, sx + 17, sy + 17], fill=255)
        bg.paste(Image.new('RGBA', (W, H), (140, 200, 245, 255)), (0, 0), drop)
    return bg.convert('RGB')
if __name__ == '__main__':
    picks = json.load(open(PICKS))
    for i, p in enumerate(picks):
        sz = (1902, 1486) if p.get('bg') else (900, 1125)          # 사진 배경이면 카드 사진 칸 비율
        scene(p, *sz).save(f'{OUT}/scene_{i:02d}.jpg', quality=90)
    print(len(picks))
