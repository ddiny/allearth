# 고른 결과(소품·표정·행동)대로 에궁이 그림 만들기
import sys, json, math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
EG, PROPS, PICKS, OUT = sys.argv[1:5]
meta = json.load(open(f'{PROPS}/meta.json'))
HL, HR, HRAD = (145, 667), (512, 667), 56
SIZE = {'umbrella': ('w', 750), 'soccer': ('w', 330), 'basketball': ('w', 330), 'baseball': ('w', 215), 'trophy': ('h', 390),
        'mic': ('h', 380), 'newspaper': ('w', 470), 'gamepad': ('w', 420), 'popcorn': ('h', 370), 'chart': ('w', 440), 'chart_down': ('w', 440)}
LOWER = {'trophy': .22, 'popcorn': .32, 'soccer': .38, 'basketball': .38, 'chart': .58, 'chart_down': .58, 'newspaper': .55}   # 입을 가리지 않게
BG = {'umbrella': ((70, 92, 120), (120, 140, 160)), 'soccer': ((150, 210, 140), (230, 245, 220)), 'basketball': ((250, 196, 150), (255, 240, 225)),
      'baseball': ((170, 215, 160), (235, 245, 230)), 'trophy': ((255, 222, 140), (255, 247, 225)), 'mic': ((215, 190, 245), (245, 238, 255)),
      'newspaper': ((215, 215, 210), (246, 245, 240)), 'gamepad': ((180, 200, 245), (232, 238, 255)), 'popcorn': ((250, 190, 190), (255, 238, 236)),
      'chart': ((190, 230, 200), (240, 250, 242)), 'chart_down': ((235, 205, 205), (250, 242, 242))}
def egimg(face): return Image.open(f'{EG}/front.png' if face == 'big' else f'{EG}/front_{face}.png').convert('RGBA')
def hands(eg, which):
    a = np.array(eg).astype(int); yy, xx = np.mgrid[0:eg.height, 0:eg.width]; m = np.zeros(a.shape[:2], bool)
    for hx, hy in which: m |= (np.hypot(xx - hx, yy - hy) < HRAD + 6) & (a[..., 1] > 195) & (a[..., 0] > 170) & (a[..., 2] < 160)
    h = eg.copy(); h.putalpha(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))); return h
def figure_baseball(face):
    """오른손: 배트를 어깨 위로 비스듬히 / 왼손: 야구공"""
    eg = egimg(face); PT, PS = 600, 300
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0)); C.alpha_composite(eg, (PS, PT))
    bt = Image.open(f'{PROPS}/bat.png'); k = 560 / bt.height; bt = bt.resize((int(bt.width * k), 560), Image.LANCZOS)
    gx, gy = bt.width / 2, bt.height * .86                        # 손잡이 잡는 곳
    ang = -28                                                      # 위쪽이 오른쪽 뒤로 기울게
    big = Image.new('RGBA', (bt.height * 2, bt.height * 2), (0, 0, 0, 0)); big.alpha_composite(bt, (int(bt.height - gx), int(bt.height - gy)))
    big = big.rotate(ang, resample=Image.BICUBIC)
    C.alpha_composite(big, (int(PS + HR[0] - bt.height), int(PT + HR[1] - bt.height)))
    bl = Image.open(f'{PROPS}/baseball.png').resize((180, 180), Image.LANCZOS)
    C.alpha_composite(bl, (int(PS + HL[0] - 90), int(PT + HL[1] - 112)))
    C.alpha_composite(hands(eg, [HL, HR]), (PS, PT))
    feet = PT + eg.height; bb = C.getbbox(); C = C.crop(bb); return C, feet - bb[1], PS + eg.width / 2 - bb[0]
def figure(prop, face):
    if prop == 'baseball': return figure_baseball(face)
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
SIDE_SIZE = {'bat': ('h', 380), 'soccer': ('w', 230), 'basketball': ('w', 230), 'baseball': ('w', 170), 'mic': ('h', 330), 'umbrella': ('w', 620)}
def figure_side(prop):
    eg = Image.open(f'{EG}/side.png').convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)   # 오른쪽(앞)으로 걸어가게
    if prop == 'soccer': return foot_ball(eg, eg.width + 40, side=True)   # 앞발 앞에서 공을 차며 걸어요
    if prop == 'baseball': prop = 'bat'                                     # 옆모습은 한 손이라 배트만
    hx, hy = eg.width - SIDE_HAND[0], SIDE_HAND[1]
    PT, PS = 600, 260
    C = Image.new('RGBA', (eg.width + 2 * PS, eg.height + PT + 40), (0, 0, 0, 0)); C.alpha_composite(eg, (PS, PT))
    if prop:
        pr = Image.open(f'{PROPS}/{prop}.png'); dim, size = SIDE_SIZE[prop]
        k = size / (pr.width if dim == 'w' else pr.height); pr = pr.resize((int(pr.width * k), int(pr.height * k)), Image.LANCZOS)
        mode, fx, fy = meta[prop]
        if prop in ('soccer', 'basketball', 'baseball'): fx, fy = .3, .5   # 공은 몸 앞으로 내밀어요
        if prop == 'bat':      # 배트는 앞쪽 위로 비스듬히 (얼굴을 가리지 않게)
            gx, gy = pr.width / 2, pr.height * .86; Rr = pr.height
            big = Image.new('RGBA', (Rr * 2, Rr * 2), (0, 0, 0, 0)); big.alpha_composite(pr, (int(Rr - gx), int(Rr - gy)))
            pr = big.rotate(-38, resample=Image.BICUBIC); fx, fy = .5, .5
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
def scene(p, W=900, H=1125):
    if p['face'] in ('pitcher', 'batter'): fig, feet, cxf = figure_custom('baseball_' + p['face'])
    elif p['face'] == 'cheer': fig, feet, cxf = figure_cheer(p.get('ball'))
    else: fig, feet, cxf = figure_side(p['prop']) if p['face'] == 'side' else figure(p['prop'], p['face'])
    c1, c2 = BG.get(p['prop'], ((200, 225, 245), (244, 249, 255)))
    bg = Image.new('RGB', (W, H)); d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)))
    bg = bg.convert('RGBA')
    k = (H * .78) / fig.height; fig = fig.resize((int(fig.width * k), int(fig.height * k)), Image.LANCZOS); feet *= k; cxf *= k
    act = p['action']; ground = H * .93
    lift = H * .07 if act in ('jump', 'cheer') else 0
    if act == 'tilt': fig = fig.rotate(8, resample=Image.BICUBIC, expand=True, center=(cxf, feet))
    if act == 'walk':        # 앞으로 살짝 기울여 걷는 느낌
        fig = fig.rotate(-5, resample=Image.BICUBIC, expand=True, center=(cxf, feet))
    if act == 'droop':
        fig = fig.resize((fig.width, int(fig.height * .96)), Image.LANCZOS); feet *= .96
        fig = fig.rotate(-4, resample=Image.BICUBIC, expand=True, center=(cxf, feet))
    x = int(W / 2 - cxf); y = int(ground - feet - lift)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sw = fig.width * (.38 if act in ('jump', 'cheer') else .55)
    ImageDraw.Draw(sh).ellipse([W / 2 - sw / 2, ground - 22, W / 2 + sw / 2, ground + 22], fill=(0, 0, 0, 55 if act in ('jump', 'cheer') else 90))
    bg = Image.alpha_composite(bg, sh.filter(ImageFilter.GaussianBlur(10)))
    bg.alpha_composite(fig, (x, y))
    dd = ImageDraw.Draw(bg)
    if act in ('jump', 'cheer'):        # 발밑 통통 튀는 선
        for s in (-1, 1):
            for k in (0, 1):
                x0 = W / 2 + s * (150 + k * 40); dd.line([(x0, ground - lift * .9 + k * 18), (x0 + s * 40, ground - lift * .35 + k * 18)], fill=(255, 255, 255, 230), width=8)
    if act == 'tilt':        # 머리 위 반짝 표시
        for ang in (-30, 0, 30):
            a = math.radians(ang - 90); bx, by = W / 2 + 150, y + 40
            dd.line([(bx + 30 * math.cos(a), by + 30 * math.sin(a)), (bx + 70 * math.cos(a), by + 70 * math.sin(a))], fill=(255, 205, 60, 255), width=9)
    if act == 'walk':        # 뒤쪽 속도선 + 발밑 먼지
        for k, yy in enumerate((.35, .5, .65)):
            y0 = y + fig.height * yy; x0 = x + fig.width * .08 - k * 10
            dd.line([(x0 - 150 + k * 30, y0), (x0 - 40, y0)], fill=(255, 255, 255, 230), width=9)
        for k, (dx, r) in enumerate(((-.05, 26), (-.14, 20), (-.21, 14))):
            cx0 = x + fig.width * (.2 + dx); dd.ellipse([cx0 - r, ground - r - 6, cx0 + r, ground + r - 6], fill=(255, 255, 255, 200))
    if act == 'droop':       # 식은땀 한 방울
        sx, sy = W / 2 + 165, y + 180
        drop = Image.new('L', (W, H), 0); ImageDraw.Draw(drop).polygon([(sx, sy - 34), (sx - 17, sy), (sx + 17, sy)], fill=255); ImageDraw.Draw(drop).ellipse([sx - 17, sy - 17, sx + 17, sy + 17], fill=255)
        bg.paste(Image.new('RGBA', (W, H), (140, 200, 245, 255)), (0, 0), drop)
    return bg.convert('RGB')
picks = json.load(open(PICKS))
for i, p in enumerate(picks): scene(p).save(f'{OUT}/scene_{i:02d}.jpg', quality=88)
print(len(picks))
