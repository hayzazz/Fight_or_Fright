"""Perk art for Fight or Fright (v13): the animated wing sheets (Demon, Angel, Celestial) and one icon sheet for every perk.
Called from generate_sprites.main() through sprites_perks.build(gs)."""
import math
from gfx import Pen, C, OL, rad, shade, mix, light_col, RES

# ---------------------------------------------------------------- order of the icon frames (the game looks icons up by id)
ICONS = ['hp', 'melee', 'rs', 'dur', 'boots', 'flame', 'bounce', 'thunder', 'heal', 'flameA', 'guard', 'thorns', 'dog', 'demon', 'angel', 'celestial']


WS = 1.4   # wing scale


def P2(o, L, a, ws=None):
    """point L away from o at angle a (degrees above horizontal, pointing BACK = to the left)."""
    L *= (WS if ws is None else ws); return (o[0] - L * math.cos(rad(a)), o[1] - L * math.sin(rad(a)))


def leaf(pen, b, t, w, col, o=True, sh=True):
    """a feather: pointed leaf shape from b to t, w wide."""
    dx, dy = t[0] - b[0], t[1] - b[1]; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
    m1 = (b[0] + dx * .4 + nx * w * .5, b[1] + dy * .4 + ny * w * .5); m2 = (b[0] + dx * .4 - nx * w * .5, b[1] + dy * .4 - ny * w * .5)
    r1 = (b[0] + dx * .8 + nx * w * .3, b[1] + dy * .8 + ny * w * .3); r2 = (b[0] + dx * .8 - nx * w * .3, b[1] + dy * .8 - ny * w * .3)
    pen.poly([b, m1, r1, t, r2, m2], col, o=o, sh=sh)


# ---------------------------------------------------------------- wings: one wing, drawn pointing BACK (left); the game mirrors it with the fighter
WFW, WFH, WAX, WAY = 134, 140, 116, 120   # frame size and the shoulder anchor (design px)


def flap_angle(i, n, mid=52, amp=40): return mid + amp * math.sin(2 * math.pi * i / n + .4)


def draw_demon(im, a, i, n):
    pen = Pen(WFW, WFH); R = (WAX, WAY); th = flap_angle(i, n, 38, 8); D = 1.1
    E = P2(R, 32, th + 26, D); W = P2(E, 34, th - 4, D)
    tips = [P2(W, (54, 54, 46, 36)[k], th - 4 - k * 33, D) for k in range(4)]
    pts = [R, E, W, tips[0]]
    for k in range(3):
        a1, b1 = tips[k], tips[k + 1]; mid = ((a1[0] + b1[0]) / 2 * .38 + W[0] * .62, (a1[1] + b1[1]) / 2 * .38 + W[1] * .62); pts += [mid, b1]
    last = (R[0] - 6, R[1] + 12); pts += [((tips[3][0] + last[0]) / 2 * .5 + W[0] * .5, (tips[3][1] + last[1]) / 2 * .5 + W[1] * .5 + 6), last]
    pen.poly(pts, C('#a3162c'))
    bone = C('#4a0b16')
    for t_ in tips: pen.line(W, t_, 1.7, bone)
    pen.limb(R, E, 4.2, C('#7a1424'), sh=False); pen.limb(E, W, 3.4, C('#7a1424'), sh=False)
    for t_ in tips: pen.poly([(t_[0] + 1.6, t_[1] + .8), (t_[0] - 4.2, t_[1] - 1.4), (t_[0] + .8, t_[1] + 4)], C('#e9ddc4'), o=False, sh=False)   # claws
    pen.ell(E[0], E[1], 2.6, 2.6, C('#e9ddc4'), o=False, sh=False); pen.ell(W[0], W[1], 2.2, 2.2, C('#e9ddc4'), o=False, sh=False)
    im.alpha_composite(pen.img)


def draw_angel(im, a, i, n, cel=False):
    pen = Pen(WFW, WFH); R = (WAX, WAY); th = flap_angle(i, n, 54, 10); ph = 2 * math.pi * i / n
    if cel: pen.glow(R[0] - 36, R[1] - 24, 46, C('#5aa8ff', 120), 5)
    E = P2(R, 32, th + 26)
    cols = ((C('#cfc8b0'), C('#f4f0e2'), C('#ffffff')) if not cel else (C('#5f9eff', 150), C('#8fc4ff', 170), C('#d8efff', 190)))
    # primaries: long feathers fanned from the arm, sweeping down and back
    for k in range(7):
        t = k / 6; base = (R[0] + (E[0] - R[0]) * (.15 + .85 * t), R[1] + (E[1] - R[1]) * (.15 + .85 * t))
        ang = th - 22 - k * 15 + math.sin(ph + k * .5) * 2.5; L = 62 - k * 3.2 + (6 if k == 1 else 0)
        leaf(pen, base, P2(base, L, ang), 11 * WS, cols[0], o=not cel, sh=not cel)
    for k in range(6):
        t = k / 5; base = (R[0] + (E[0] - R[0]) * (.1 + .9 * t), R[1] + (E[1] - R[1]) * (.1 + .9 * t))
        ang = th - 12 - k * 15 + math.sin(ph + k * .5 + .6) * 2; L = 38 - k * 2
        leaf(pen, base, P2(base, L, ang), 9.5 * WS, cols[1], o=not cel, sh=not cel)
    for k in range(4):   # coverts near the arm
        t = k / 3; base = (R[0] + (E[0] - R[0]) * (.2 + .8 * t), R[1] + (E[1] - R[1]) * (.2 + .8 * t)); ang = th - 2 - k * 18
        leaf(pen, base, P2(base, 20 - k * 1.5, ang), 8 * WS, cols[2], o=not cel, sh=not cel)
    if not cel:
        pen.limb(R, E, 3.6, C('#cfc8aa'), sh=False)
    else:   # sparkles that twinkle differently per frame
        for k in range(5):
            sx = R[0] - 22 - ((k * 37 + i * 11) % 52); sy = R[1] - 50 + ((k * 23 + i * 17) % 60); r_ = 1.4 + ((k + i) % 3) * .7
            pen.poly([(sx, sy - r_ * 2), (sx + r_ * .6, sy - r_ * .6), (sx + r_ * 2, sy), (sx + r_ * .6, sy + r_ * .6), (sx, sy + r_ * 2), (sx - r_ * .6, sy + r_ * .6), (sx - r_ * 2, sy), (sx - r_ * .6, sy - r_ * .6)], C('#ffffff', 230), o=False, sh=False)
    im.alpha_composite(pen.img)


def draw_celestial(im, a, i, n): draw_angel(im, a, i, n, cel=True)


# ---------------------------------------------------------------- icons (32 x 32 design grid, bold shapes so they read at small sizes)
def ic_hp(p):
    red = C('#d8283c'); p.ell(11.5, 11.5, 6.4, 6.2, red); p.ell(20.5, 11.5, 6.4, 6.2, red); p.poly([(5.4, 14), (26.6, 14), (16, 27.5)], red, sh=False); p.ell(16, 14, 9.6, 5.6, red, o=False, sh=False)
    p.ell(9.6, 9.4, 2.2, 1.6, C('#ff9aa6'), o=False, sh=False)
    p.rect(21, 19, 29, 22.4, C('#ffffff'), r=1, sh=False); p.rect(23.8, 16.4, 26.2, 25, C('#ffffff'), r=1, sh=False)


def ic_melee(p):
    p.poly([(7, 21.5), (21, 7.5), (25, 6.6), (24.4, 10.8), (10.5, 25)], C('#e4eaf2')); p.line((10, 21), (22.4, 9), 1.2, C('#9aa6b6'))
    p.limb((6.4, 12), (12, 17.6), 2.6, C('#d4aa30')); p.limb((8.2, 22.4), (4, 27), 3, C('#6b4423')); p.ell(3.8, 27.4, 2.2, 2.2, C('#d4aa30'))


def ic_rs(p):
    p.ell(15, 17, 11, 11, C('#f4f0e6')); p.ell(15, 17, 8, 8, C('#d83a3a'), sh=False); p.ell(15, 17, 5, 5, C('#f4f0e6'), sh=False); p.ell(15, 17, 2.4, 2.4, C('#d83a3a'), sh=False)
    p.line((15, 17), (27, 5), 1.4, C('#3a2a1c')); p.poly([(27.6, 3.4), (28.8, 8.4), (23.6, 4.6)], C('#e4eaf2'), sh=False)
    for q in ((25, 9), (22.4, 5.2)): p.poly([(q[0] - 3, q[1] - 1), (q[0], q[1]), (q[0] - 1, q[1] + 2.6)], C('#d83a3a'), o=False, sh=False)


def ic_dur(p):
    gold = C('#d9ae33'); p.poly([(8, 5), (24, 5), (16.8, 15.6), (24, 27), (8, 27), (15.2, 15.6)], C('#d8f0ff', 230))
    p.poly([(10, 7), (22, 7), (16, 14)], C('#f0c85a'), o=False, sh=False); p.poly([(11.5, 26), (20.5, 26), (17.4, 20), (14.6, 20)], C('#f0c85a'), o=False, sh=False); p.line((16, 15), (16, 20), 1, C('#f0c85a'))
    p.rect(6, 3.2, 26, 6.4, gold, r=1); p.rect(6, 25.8, 26, 29, gold, r=1)


def ic_boots(p):
    for k, y in enumerate((9, 14, 19)): p.line((2 + k * 2, y), (11 + k, y), 1.5, C('#e6f2ff'))
    br = C('#7a4a2a'); p.poly([(12, 5), (21, 5), (22, 16), (30, 19.5), (30, 27), (12, 27)], br); p.rect(11, 24, 31, 28.4, C('#2a1c14'), r=1, sh=False)
    p.rect(11, 5, 22, 9, C('#d9ae33'), sh=False); p.poly([(13, 12), (20, 12), (20.6, 17), (13, 17)], shade(br, 1.25), o=False, sh=False)
    p.poly([(12, 11), (5, 6.5), (7.5, 12.5)], C('#f4f4ff'), sh=False); p.poly([(12, 14), (6, 11.6), (8.6, 16)], C('#dfe6f4'), sh=False)


def ic_flame(p):
    p.poly([(16, 2), (23, 11), (25.4, 19), (22, 27), (16, 29.6), (10, 27), (6.6, 19), (10, 10.6), (12.6, 14.6)], C('#e8561c'))
    p.poly([(16, 10), (21, 18), (20, 25.4), (16, 28), (12, 25.4), (11, 18)], C('#ff9a22'), o=False, sh=False); p.poly([(16, 17), (19, 23), (16, 27), (13, 23)], C('#ffe27a'), o=False, sh=False)


def ic_bounce(p):
    p.ell(10, 13, 6.4, 5.4, C('#f2f2f8')); p.ell(18.6, 10.6, 7.6, 6.8, C('#f2f2f8')); p.ell(24, 14.6, 5.2, 4.4, C('#f2f2f8')); p.rect(6, 13.4, 28, 19.4, C('#f2f2f8'), r=3)
    for k in range(4): p.line((10 + k * 4.4, 21), (13 + k * 4.4, 23), 2.4, C('#9aa6bc')); p.line((13 + k * 4.4, 23), (10 + k * 4.4, 25.4), 2.4, C('#9aa6bc'))
    p.poly([(16, 23), (20.6, 28.6), (11.4, 28.6)], C('#4aa8ff'), sh=False)


def ic_thunder(p):
    p.glow(16, 16, 15, C('#7ac8ff', 150), 5)
    p.poly([(19.6, 1.6), (7.6, 17.6), (14.4, 17.6), (10.6, 30.4), (25, 12.6), (17.4, 12.6), (22, 1.6)], C('#ffd630'))
    p.poly([(18.4, 5), (11.4, 16), (16, 16), (13.6, 25), (21, 14.4), (16, 14.4), (19.6, 5)], C('#fff6b0'), o=False, sh=False)


def ic_heal(p):
    p.glow(16, 16, 15, C('#5ae878', 140), 5)
    p.poly([(12, 4), (20, 4), (20, 12), (28, 12), (28, 20), (20, 20), (20, 28), (12, 28), (12, 20), (4, 20), (4, 12), (12, 12)], C('#3fcf62')); p.poly([(13.4, 5.6), (18.6, 5.6), (18.6, 13.6), (26.4, 13.6), (26.4, 15.2), (13.4, 15.2)], C('#9af0ae'), o=False, sh=False)
    for q in ((26, 5), (5, 25)): p.poly([(q[0], q[1] - 3), (q[0] + 1, q[1] - 1), (q[0] + 3, q[1]), (q[0] + 1, q[1] + 1), (q[0], q[1] + 3), (q[0] - 1, q[1] + 1), (q[0] - 3, q[1]), (q[0] - 1, q[1] - 1)], C('#ffffff'), o=False, sh=False)


def ic_flameA(p):
    p.ell(16, 18, 11.6, 6.6, C('#3a1208')); p.ell(16, 18, 8.4, 4.4, C('#8a2410'), sh=False)
    for k in range(8):
        a = k / 8 * math.pi * 2 + .2; x, y = 16 + math.cos(a) * 11.2, 18 + math.sin(a) * 6.2; h = 9 + 3 * ((k * 5) % 3)
        p.poly([(x - 2.8, y + 1), (x - .6, y - h * .55), (x + .6, y - h), (x + 1.6, y - h * .5), (x + 2.8, y + 1)], C('#ff7a1c') if k % 2 else C('#ffb02a'), sh=False)
    p.poly([(16, 6), (20, 14), (19, 20), (16, 22), (13, 20), (12, 14)], C('#ffe27a'), sh=False)


def ic_guard(p):
    p.poly([(5, 4.6), (27, 4.6), (27, 16), (24, 23), (16, 29.6), (8, 23), (5, 16)], C('#5a7fb8')); p.poly([(8, 7.4), (24, 7.4), (24, 15.4), (21.6, 21), (16, 26), (10.4, 21), (8, 15.4)], C('#8fb4e8'), o=False, sh=False)
    p.poly([(14, 8), (18, 8), (18, 13.4), (22.4, 13.4), (22.4, 17), (18, 17), (18, 23), (14, 23), (14, 17), (9.6, 17), (9.6, 13.4), (14, 13.4)], C('#f2f6ff'), o=False, sh=False)
    p.rect(5, 4.6, 27, 7.4, C('#d9ae33'), sh=False)


def ic_thorns(p):
    g = C('#4e8a34')
    for pts in (((4, 26), (10, 18), (17, 17), (25, 8)), ((6, 8), (11, 12), (14, 19), (13, 27))):
        for a, b in zip(pts[:-1], pts[1:]): p.limb(a, b, 2.6, g, sh=False)
    for q, a in (((10, 18), 100), ((17, 17), 250), ((22, 11.6), 330), ((11.4, 12), 180), ((14, 22), 20), ((7.6, 22), 200)):
        p.poly([(q[0] - 1.2, q[1] + 1.2), (q[0] + 7 * math.cos(rad(a)), q[1] - 7 * math.sin(rad(a))), (q[0] + 1.2, q[1] - 1.2)], C('#cfe0a8'), sh=False)
    p.ell(24.4, 7.8, 5.2, 5.2, C('#d82a46')); p.ell(24.4, 7.8, 3.2, 3.2, C('#f25a74'), sh=False); p.ell(24.4, 7.8, 1.4, 1.4, C('#8a1426'), o=False, sh=False)


def ic_dog(p):
    pad = C('#b87c44'); p.ell(16, 21, 7.6, 6.4, pad); p.ell(16, 22.4, 4.4, 3, C('#e2b27a'), o=False, sh=False)
    for x, y, rx, ry in ((6.2, 13, 2.8, 3.8), (11.6, 7.4, 2.9, 3.9), (20.4, 7.4, 2.9, 3.9), (25.8, 13, 2.8, 3.8)): p.ell(x, y, rx, ry, pad)
    for x, y in ((11.6, 6.6), (20.4, 6.6)): p.ell(x, y, 1.1, 1.5, C('#e2b27a'), o=False, sh=False)


def ic_demon(p):
    red = C('#a3162c'); R = (27, 25)
    tips = [(3, 8), (5, 17), (10, 24), (17, 28)]
    pts = [R, (20, 12), (13, 5)] + [tips[0]]
    for k in range(3): pts += [((tips[k][0] + tips[k + 1][0]) / 2 + 3.4, (tips[k][1] + tips[k + 1][1]) / 2 - 3.4), tips[k + 1]]
    p.poly(pts + [(R[0] - 3, R[1] + 3)], red)
    for t in tips: p.line((13, 5), t, 1.2, C('#4a0b16'))
    p.line(R, (20, 12), 2.6, C('#6a1020')); p.line((20, 12), (13, 5), 2.2, C('#6a1020')); p.ell(20, 12, 1.8, 1.8, C('#e9ddc4'), o=False, sh=False)
    for q in ((24, 6), (28, 11)): p.poly([(q[0] - 2, q[1] - 5), (q[0] + 1.4, q[1] - 1), (q[0] - 1.6, q[1] + 1)], C('#e8dfc6'), sh=False)


def ic_angel(p):
    cols = (C('#d9d3bd'), C('#fbf8ec'), C('#ffffff')); R = (27, 25); E = (19, 9)
    for k in range(5): t = k / 4; b = (R[0] + (E[0] - R[0]) * t, R[1] + (E[1] - R[1]) * t); leaf(p, b, (b[0] - 22 + k * 1.4, b[1] - 1 + k * 4.2), 8, cols[0], sh=False)
    for k in range(4): t = k / 3; b = (R[0] + (E[0] - R[0]) * (.1 + .9 * t), R[1] + (E[1] - R[1]) * (.1 + .9 * t)); leaf(p, b, (b[0] - 14 + k * 1.4, b[1] + 1 + k * 3), 7, cols[1], o=False, sh=False)
    p.ell(14, 5.4, 6.4, 2.6, C('#ffd23a'), sh=False); p.ell(14, 5.4, 3.6, 1.1, C('#fff2a0'), o=False, sh=False)


def ic_celestial(p):
    p.glow(15, 17, 15, C('#5aa8ff', 130), 5); R = (27, 25); E = (19, 9)
    for k in range(6): t = k / 5; b = (R[0] + (E[0] - R[0]) * t, R[1] + (E[1] - R[1]) * t); leaf(p, b, (b[0] - 22 + k * 1.4, b[1] - 1 + k * 3.8), 8, C('#7fb8ff', 190), o=False, sh=False); p.line(b, (b[0] - 18 + k * 1.4, b[1] - 1 + k * 3.2), .8, C('#e6f6ff', 200))
    for q, r_ in (((9, 7), 3.4), ((26, 6), 2.2), ((5, 20), 2)): p.poly([(q[0], q[1] - r_ * 1.6), (q[0] + r_ * .5, q[1] - r_ * .5), (q[0] + r_ * 1.6, q[1]), (q[0] + r_ * .5, q[1] + r_ * .5), (q[0], q[1] + r_ * 1.6), (q[0] - r_ * .5, q[1] + r_ * .5), (q[0] - r_ * 1.6, q[1]), (q[0] - r_ * .5, q[1] - r_ * .5)], C('#ffffff'), o=False, sh=False)


ICON_FN = dict(hp=ic_hp, melee=ic_melee, rs=ic_rs, dur=ic_dur, boots=ic_boots, flame=ic_flame, bounce=ic_bounce, thunder=ic_thunder, heal=ic_heal, flameA=ic_flameA, guard=ic_guard, thorns=ic_thorns, dog=ic_dog, demon=ic_demon, angel=ic_angel, celestial=ic_celestial)


def draw_icon(im, a, i, n):
    pen = Pen(32, 32); ICON_FN[ICONS[i]](pen); im.alpha_composite(pen.img)


def build(gs):
    wrows = [('flap', 8, 9, True)]
    gs.make_frames('wings_demon', WFW, WFH, WAX, WAY, wrows, draw_demon)
    gs.make_frames('wings_angel', WFW, WFH, WAX, WAY, wrows, draw_angel)
    gs.make_frames('wings_celestial', WFW, WFH, WAX, WAY, wrows, draw_celestial)
    gs.make_frames('perk_icons', 32, 32, 16, 16, [('icons', len(ICONS), 1, False)], draw_icon)
