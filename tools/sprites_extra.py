"""Extra sprites for Fight or Fright: Cronenberg, drops, projectiles and the lava Stage 5 backgrounds.
Called from generate_sprites.py (do not run directly)."""
import math, os, random
from PIL import Image, ImageDraw


def build(gs):
    C, OL, Pen = gs.C, gs.OL, gs.Pen

    RES = gs.RES

    def make_custom(name, S, anims, fn):
        W = int(round(64 * S)); cols = max(a[1] for a in anims); R = W * RES
        sheet = Image.new('RGBA', (cols * R, len(anims) * R), (0, 0, 0, 0))
        for r, (a, n, fps, lp) in enumerate(anims):
            for i in range(n):
                pen = Pen(W, W, S); fn(pen, a, i, n); sheet.paste(pen.img, (i * R, r * R))
        gs.reg(name, sheet, W, W, W // 2, int(58 * S), anims)

    # ------------------------------------------------------------ Cronenberg
    def cronenberg(pen, a, i, n):
        t = i / n; s = math.sin(2 * math.pi * t); walk = (a == 'walk')
        sw = s * 7 if walk else 0; bob = -abs(s) * 1.6 if walk else s * 0.8; hb = bob + (0 if walk else s * 0.6)
        F, FD, FL, V = C('#d79a8c'), C('#a8625a'), C('#e8b8a8'), C('#8a3a4a')
        pen.limb((26, 48), (26 - sw * .7, 58), 6.5, FD); pen.limb((38, 48), (39 + sw * .7, 58), 6.5, FD)
        pen.rect(20 - sw * .7, 56, 31 - sw * .7, 59.5, FD, r=2); pen.rect(34 + sw * .7, 56, 46 + sw * .7, 59.5, FD, r=2)
        pen.limb((30, 42 + bob), (24 + sw * .4, 50 + bob), 3.4, FL)
        pen.ell(31, 41 + bob, 16, 13, F); pen.ell(22, 37 + bob, 8, 9, FD); pen.ell(42, 46 + bob, 7, 6, FL)
        pen.line((18, 40 + bob), (28, 44 + bob), 1, V); pen.line((36, 36 + bob), (44, 42 + bob), 1, V)
        for (x, y, r) in ((38, 34, 2), (26, 47, 1.6), (46, 40, 1.4)): pen.ell(x, y + bob, r, r, C('#f0d0b0'))
        pen.limb((43, 36 + bob), (52 + sw * .5, 47 + bob + abs(sw) * .3), 7.5, F); pen.ell(53 + sw * .5, 48 + bob + abs(sw) * .3, 5, 4.5, FL)
        pen.limb((20, 33 + bob), (15, 40 + bob), 3, FD)
        pen.ell(36, 21 + hb, 13, 11, FL); pen.ell(44, 16 + hb, 6, 6, F)
        pen.ell(40, 20 + hb, 4.6, 4.6, C('#ffffff')); pen.ell(41, 20.5 + hb, 1.8, 2.4, C('#1c1420'), o=False)
        pen.ell(31, 18 + hb, 2.8, 2.8, C('#ffffff')); pen.ell(31.5, 18.6 + hb, 1.1, 1.4, C('#1c1420'), o=False)
        pen.ell(47, 27 + hb, 2, 2, C('#ffffff')); pen.ell(47.3, 27.3 + hb, .8, .8, C('#1c1420'), o=False)
        pen.line((34, 13 + hb), (44, 15 + hb), 1.6, OL)
        pen.ell(37, 29 + hb, 7, 3.2, C('#3a1018'))
        for k in range(4): pen.rect(31 + k * 3.2, 27.6 + hb, 33 + k * 3.2, 30 + hb, C('#f2ecd8'), o=False)
        pen.line((38, 32.5 + hb), (38, 36 + hb), 1.2, C('#cfe8b0'))
    make_custom('cronenberg', 1.0, [('stand', 6, 6, True), ('walk', 8, 11, True)], cronenberg)

    # ------------------------------------------------------------ Dragon boss
    def dragon_p(pen, d):
        """draws the dragon from a parameter dict (the Stage 5 boss uses the 'dragon_boss' sheet)"""
        s = d.get('s', 0); sw = d.get('sw', 0); bob = d.get('bob', 0); flap = d.get('flap', 0); hy = d.get('hy', 0); mouth = d.get('mouth', 0); fire = d.get('fire', 0)
        squash = d.get('squash', 0); tuck = d.get('tuck', 0); lean = d.get('lean', 0); arm = d.get('arm', 0); chomp = d.get('chomp', 0)
        R, RD, BEL, HORN, MEM = C('#c0262a'), C('#7a1418'), C('#e8a84a'), C('#e8dfc6'), C('#8a1a2a')
        # tail
        tx = 6 + s * 2
        pen.limb((17, 46 + bob), (9, 50), 6, R); pen.limb((9, 50), (tx, 42), 4.5, R); pen.poly([(tx - 3, 42), (tx + 2, 35), (tx + 4, 43)], RD)
        # wings
        for (bx, by, sc) in ((24, 32 + bob, 1.0), (30, 32 + bob, .85)):
            pen.poly([(bx, by), (bx - 6 * sc, by - 18 * sc - flap), (bx - 10 * sc, by - 8 * sc), (bx - 18 * sc, by - 14 * sc - flap), (bx - 17 * sc, by - 3 * sc), (bx - 22 * sc, by - 5 * sc - flap * .6), (bx - 12 * sc, by + 8 * sc)], MEM)
        # hind legs
        for (hx, ph) in ((22, 1), (35, -1)):
            fx = hx + sw * ph * .6; fy = 58 - tuck * 9
            pen.limb((hx, 47 + bob), (fx, fy - 1), 8, RD if ph > 0 else R)
            pen.rect(fx - 5, fy - 2.5, fx + 6, fy + 1.5, RD, r=2)
            for k in range(3): pen.line((fx + 3 + k * 1.2, fy + 1), (fx + 5 + k * 1.2, fy + 3), 1, C('#efe6cf'))
        # body, belly, spines
        pen.ell(29, 41 + bob, 18, 15, R); pen.ell(33, 45 + bob, 10, 10, BEL, o=False)
        for k in range(3): pen.line((26, 41 + bob + k * 3.5), (39, 41 + bob + k * 3.5), 1, C('#b9792e'))
        for k in range(5): pen.poly([(12 + k * 5, 31 + bob + abs(k - 2) * 2), (14 + k * 5, 24 + bob + abs(k - 2) * 2), (17 + k * 5, 31 + bob + abs(k - 2) * 2)], RD)
        # arm
        if 'armang' in d:   # swinging forearm (jump claw attack): angle in degrees, 0 = straight ahead, positive = swung down
            aa = math.radians(d['armang']); L = 14; ex, ey = 39 + L * math.cos(aa), 38 + bob + L * math.sin(aa); cs = d.get('clawsize', 1.4)
            pen.limb((39, 38 + bob), (ex, ey), 6, R); pen.ell(ex, ey, 3.6, 3.6, R)
            for k in (-1, 0, 1):
                ca = aa + k * .34; pen.poly([(ex + math.cos(ca + 1.57) * 1.1, ey + math.sin(ca + 1.57) * 1.1), (ex + math.cos(ca) * 3.4 * cs, ey + math.sin(ca) * 3.4 * cs), (ex - math.cos(ca + 1.57) * 1.1, ey - math.sin(ca + 1.57) * 1.1)], C('#efe6cf'), o=False, sh=False)
        else:
            pen.limb((39, 38 + bob), (47 + arm, 43 + bob - arm * .5), 5.5, R); pen.ell(48 + arm, 44 + bob - arm * .5, 3, 3, R)
            for k in (-1, 0, 1): pen.line((48 + arm, 44 + bob - arm * .5), (51 + arm * 1.2, 45 + bob - arm * .5 + k * 1.6), 1, C('#efe6cf'))
        # neck + head
        hx_, hy2 = 40 + lean, 24 + bob + hy
        pen.limb((33, 34 + bob), (hx_ - 4, hy2 + 4), 10, R)
        pen.poly([(hx_ - 8, hy2 - 8), (hx_ - 14, hy2 - 20), (hx_ - 2, hy2 - 10)], HORN)
        pen.poly([(hx_ + 1, hy2 - 11), (hx_ + 3, hy2 - 23), (hx_ + 8, hy2 - 9)], HORN)
        pen.ell(hx_, hy2, 13, 11, R)
        pen.rect(hx_ + 6, hy2 - 1, hx_ + 18, hy2 + 6, R, r=3)
        if mouth > .15: pen.rect(hx_ + 6, hy2 + 5, hx_ + 17, hy2 + 6 + mouth * 6, C('#3a0a10'), o=False)
        pen.rect(hx_ + 5, hy2 + 6 + mouth * 5, hx_ + 17, hy2 + 10 + mouth * 5, RD, r=2)
        for k in range(3): pen.poly([(hx_ + 8 + k * 3.4, hy2 + 5.2), (hx_ + 10 + k * 3.4, hy2 + 5.2), (hx_ + 9 + k * 3.4, hy2 + 8.2)], C('#ffffff'), o=False)
        pen.ell(hx_ + 16, hy2 + 1, 1.2, .9, OL, o=False)
        pen.glow(hx_ + 4, hy2 - 3, 6, C('#ffd23a', 110), 3); pen.ell(hx_ + 4, hy2 - 3, 3, 3, C('#ffd23a'), o=False); pen.rect(hx_ + 3.6, hy2 - 5.4, hx_ + 4.6, hy2 - .6, OL, o=False)
        pen.line((hx_ - 1, hy2 - 7), (hx_ + 9, hy2 - 5), 1.6, OL)
        if fire > 0:
            fxp, fyp = hx_ + 16, hy2 + 4 + mouth * 2
            pen.glow(fxp, fyp, fire + 5, C('#ff6a1a', 190), 4); pen.ell(fxp, fyp, fire * .8, fire * .8, C('#ff8a2a'), o=False); pen.ell(fxp, fyp, fire * .45, fire * .45, C('#ffd25a'), o=False)
        if chomp > 0:
            fx_, fy_ = hx_ + 17, hy2 + 7
            pen.glow(fx_, fy_, 7, C('#fff2b0', 150), 3)
            for k in range(5): pen.poly([(fx_ + math.cos(k * 1.26) * 2, fy_ + math.sin(k * 1.26) * 2), (fx_ + math.cos(k * 1.26 + .3) * 9, fy_ + math.sin(k * 1.26 + .3) * 9), (fx_ + math.cos(k * 1.26 + .6) * 2, fy_ + math.sin(k * 1.26 + .6) * 2)], C('#fff6c8'), o=False, sh=False)


    # ------------------------------------------------------------ the Stage 5 dragon boss sheet ('dragon_boss'; the playable Jragon has his own new sheet in generate_sprites.py)
    def make_jragon():
        S = 1.3125; FW, FH, HR = 88, 64, 14          # frame width/height in design units, plus head-room above for jumps
        Wf, Hf = int(round(FW * S)), int(round((FH + HR) * S)); R = gs.RES
        rows = [('stand', 6, 6, True), ('walk', 8, 9, True), ('jump', 3, 6, False), ('fall', 3, 4, False), ('melee', 7, 10, False), ('range', 5, 7, False), ('special', 6, 8, False),
                ('jmelee', 6, 11, False), ('jrange', 5, 8, False), ('combo', 8, 8, False), ('melee2', 6, 11, False), ('melee3', 8, 9, False)]
        sheet = Image.new('RGBA', (8 * Wf * R, len(rows) * Hf * R), (0, 0, 0, 0))
        for r, (a, n, fps, lp) in enumerate(rows):
            for i in range(n):
                t = i / n; s = math.sin(2 * math.pi * t); A = lambda arr: arr[min(i, len(arr) - 1)]
                d = dict(s=s); shift = 0; rot = 0
                if a == 'stand': d.update(bob=s * .8, flap=s * 3, mouth=.1)
                elif a == 'walk': d.update(sw=s * 6, bob=-abs(s) * 1.6, flap=s * 4)
                elif a == 'jump': d.update(squash=A([1, 0, .6]), tuck=A([0, 1, 0]), flap=A([-4, 10, 4]), mouth=A([0, .8, .3]), hy=A([2, -3, 1]))
                elif a == 'fall': d.update(squash=.3, flap=A([6, 2, 0]), mouth=A([.8, .5, .3]), hy=A([-3, 1, 2])); rot = A([35, 78, 88])
                elif a == 'melee':   # bite lunge: coil back, launch forward with the jaws wide, CHOMP, recover
                    d.update(squash=A([.4, .9, .2, 0, 0, .2, 0]), hy=A([-1, -3, 2, 4, 3, 1, 0]), mouth=A([.2, .7, 1, 1, .05, .1, .1]), lean=A([-2, -5, 6, 11, 10, 4, 0]), flap=A([2, 6, 0, -2, 0, 2, 0]), arm=A([0, -2, 3, 4, 4, 2, 0]), chomp=1 if i == 4 else 0)
                    shift = A([0, -3, 6, 13, 13, 7, 0])
                elif a == 'range': d.update(hy=A([0, -3, -4, 0, 1]), mouth=A([0, .4, .8, 1, .7]), fire=A([0, 0, 4, 7, 8]), lean=A([0, -2, -3, 1, 1]), flap=A([0, 4, 6, 2, 0]))
                elif a == 'special':   # leap-slam: crouch, launch, curl at the peak, dive, land
                    d.update(squash=A([1.3, 0, 0, 0, 0, 1.4]), tuck=A([0, 1, 1, .4, 0, 0]), flap=A([-6, 12, 8, -6, -10, 6]), mouth=A([.2, .6, .3, 1, 1, .5]), hy=A([2, -4, 0, 3, 6, 4]), lean=A([-1, 0, 0, 3, 6, 3]), arm=A([0, 2, 2, 5, 6, 2]))
                    rot = A([0, 6, -8, -24, -32, 0])
                elif a == 'melee2':   # 2nd hit: a rising claw swipe, head snapping up
                    d.update(squash=A([.3, .6, 0, 0, .1, 0]), hy=A([0, 2, 1, -2, -3, 0]), mouth=A([.1, .3, .6, .8, .5, .1]), lean=A([-1, -3, 3, 6, 5, 1]), flap=A([2, 4, 2, 0, -2, 2]), arm=A([0, 0, 2, 4, 3, 1]), armang=A([50, 70, 60, 5, -45, -55]), clawsize=1.7)
                    shift = A([0, -2, 3, 7, 7, 2])
                elif a == 'melee3':   # 3rd hit: rears back on its haunches, then a huge lunging bite / headbutt with a bigger lunge
                    d.update(squash=A([.5, 1.0, 1.1, 0, 0, .3, .1, 0]), hy=A([-1, -3, -5, 5, 6, 4, 1, 0]), mouth=A([.2, .6, .9, 1, 1, .1, .1, .1]), lean=A([-2, -5, -7, 9, 12, 11, 5, 0]), flap=A([2, 8, 10, -2, -4, 0, 2, 0]), arm=A([0, -3, -4, 5, 6, 5, 2, 0]), chomp=1 if i in (4, 5) else 0)
                    shift = A([0, -2, -3, 8, 13, 13, 7, 0])
                elif a == 'jmelee':   # jump attack: claw raised high, then raked down in an arc below him
                    d.update(tuck=1, squash=0, flap=A([4, 8, 10, 2, -4, 0]), mouth=A([.1, .3, .5, .9, .6, .2]), hy=A([0, -2, -3, 2, 3, 1]), lean=A([0, -3, -4, 4, 6, 3]), armang=A([0, -35, -50, 20, 75, 85]), clawsize=2.0)
                    shift = A([0, -2, -3, 3, 5, 3])
                elif a == 'jrange':   # jump attack: head dips, fireball spat downward
                    d.update(tuck=1, squash=0, flap=A([4, 8, 8, 4, 0]), hy=A([0, -2, 4, 6, 2]), mouth=A([.1, .5, 1, .8, .3]), fire=A([0, 0, 5, 8, 2]), lean=A([0, -2, 2, 4, 1]))
                elif a == 'combo':   # flame breath: rear back, open wide and hold while the fire pours out
                    d.update(hy=A([0, -3, -3, -3, -3, -3, -3, -1]), mouth=A([.3, 1, 1, 1, 1, 1, 1, .4]), fire=A([0, 4, 8, 9, 8, 9, 8, 3]), lean=A([-2, 3, 5, 5, 5, 5, 5, 1]), flap=A([2, 6, 8, 6, 8, 6, 8, 2]), squash=A([.4, 0, 0, 0, 0, 0, 0, .2]))
                pen = Pen(Wf, Hf, S); dragon_p(pen, d); im = pen.img
                fr = Image.new('RGBA', (Wf * R, Hf * R), (0, 0, 0, 0)); fr.paste(im, (int(round(shift * S * R)), int(round(HR * S * R))))
                if rot:   # rotate about the body centre (positive = nose down)
                    fr = fr.rotate(-rot, center=(int(32 * S * R), int((HR + 40) * S * R)), resample=Image.BICUBIC, translate=(0, -int(14 * S * R) if rot > 60 else 0))
                sheet.paste(fr, (i * Wf * R, r * Hf * R))
        gs.reg('dragon_boss', sheet, Wf, Hf, int(32 * S), int((58 + HR) * S), rows)
    make_jragon()

    # ------------------------------------------------------------ drops and projectiles
    def d_heart(im, a, i, n):
        pen = Pen(24, 24); k = [1, 1.12][i]; cx, cy = 12, 12; RED = C('#d6283c')
        pen.ell(cx - 4.2 * k, cy - 2.5 * k, 4.8 * k, 4.5 * k, RED); pen.ell(cx + 4.2 * k, cy - 2.5 * k, 4.8 * k, 4.5 * k, RED)
        pen.poly([(cx - 8.6 * k, cy - .5 * k), (cx + 8.6 * k, cy - .5 * k), (cx, cy + 9.5 * k)], RED)
        pen.ell(cx - 4.2 * k, cy - 2.5 * k, 4.0 * k, 3.7 * k, RED, o=False); pen.ell(cx + 4.2 * k, cy - 2.5 * k, 4.0 * k, 3.7 * k, RED, o=False)
        pen.poly([(cx - 8 * k, cy - .5 * k), (cx + 8 * k, cy - .5 * k), (cx, cy + 8.6 * k)], RED, o=False)
        pen.ell(cx - 5 * k, cy - 4 * k, 1.8, 1.2, C('#ff9aa8'), o=False)
        im.alpha_composite(pen.img)
    gs.make_frames('heart', 24, 24, 12, 22, [('idle', 2, 4, True)], d_heart)

    def d_ammo(im, a, i, n):
        pen = Pen(28, 28)
        pen.line((9, 11), (11, 4), 2, C('#6a4426')); pen.line((19, 11), (17, 4), 2, C('#6a4426')); pen.line((11, 4), (17, 4), 2, C('#6a4426'))
        pen.rect(5, 10, 23, 26, C('#8a5a2e'), r=3); pen.rect(5, 10, 23, 17, C('#a06c3a'), r=3)
        pen.rect(12, 14, 16, 20, C('#d9ae33'), r=1)
        pen.rect(8, 20, 11, 25, C('#ffd45a'), o=False); pen.poly([(8, 20), (11, 20), (9.5, 18)], C('#e6e6ee'), o=False)
        pen.line((18, 18), (18, 25), 1.2, C('#d8d0c0')); pen.poly([(16.5, 19), (19.5, 19), (18, 16.5)], C('#cfd6de'), o=False)
        im.alpha_composite(pen.img)
    gs.make_frames('ammo', 28, 28, 14, 26, [('idle', 1, 1, True)], d_ammo)

    def d_rock(im, a, i, n):
        pen = Pen(16, 16); pen.poly([(2, 9), (5, 3), (11, 2), (14, 7), (12, 13), (5, 14)], C('#8a8a92')); pen.ell(6, 6, 2, 1.4, C('#bcbcc6'), o=False)
        pen.line((8, 9), (11, 11), 1, C('#5a5a64')); im.alpha_composite(pen.img)
    gs.make_frames('rock', 16, 16, 8, 8, [('fly', 1, 1, True)], d_rock)

    def d_fireball(im, a, i, n):
        pen = Pen(28, 28); r = [6, 7, 6][i]
        pen.poly([(1, 14), (13, 8 + i % 2 * 2), (13, 20 - i % 2 * 2)], C('#ff5a1a'), o=False)
        pen.glow(17, 14, r + 6, C('#ff6a1a', 170), 4); pen.ell(17, 14, r, r, C('#ff8a2a'), o=False); pen.ell(17, 14, r * .62, r * .62, C('#ffd25a'), o=False); pen.ell(17, 14, r * .3, r * .3, C('#ffffff'), o=False)
        im.alpha_composite(pen.img)
    gs.make_frames('fireball', 28, 28, 14, 14, [('fly', 3, 12, True)], d_fireball)

    def d_bandage(im, a, i, n):
        pen = Pen(14, 14); pen.ell(7, 7, 5.5, 5.5, C('#e6d6a8'))
        for k in (-3, 0, 3): pen.line((2.5, 7 + k), (11.5, 7 + k - 1), 1, C('#b9a574'))
        im.alpha_composite(pen.img)
    gs.make_frames('bandage', 14, 14, 7, 7, [('fly', 1, 1, True)], d_bandage)

    # ------------------------------------------------------------ Stage 5 lava backgrounds
    def far_lava():
        random.seed(55)
        im = Image.new('RGBA', (960, 300)); gs.vgrad(im, 0, 300, (22, 3, 8), (196, 64, 18))
        im = gs.over(im, lambda dd: [dd.ellipse([x - 100, y - 16, x + 100, y + 16], fill=(30, 8, 10, 100)) for x, y in ((random.randint(0, 960), random.randint(20, 150)) for _ in range(16))])
        im = gs.glow_img(im, 700, 250, 210, (255, 150, 40, 90)); im = gs.glow_img(im, 190, 270, 170, (255, 110, 30, 75)); d = ImageDraw.Draw(im)
        def volcano(cx, w, h, col, x):
            d.polygon([(x - w, 300), (x - w * .16, 300 - h), (x + w * .16, 300 - h), (x + w, 300)], fill=col)
            d.ellipse([x - w * .16, 300 - h - 5, x + w * .16, 300 - h + 6], fill=(255, 170, 50, 255))
            px, py = x, 300 - h + 3
            for _ in range(3):
                pts = [(px + random.randint(-4, 4), py)]
                for k in range(9): pts.append((pts[-1][0] + random.randint(-5, 6) + (k * (1 if random.random() < .5 else -1)) * .4, pts[-1][1] + h / 9.5))
                d.line(pts, fill=(255, 90, 20, 255), width=3); d.line(pts, fill=(255, 210, 80, 255), width=1)
        for cx, w, h, col in ((200, 200, 170, (46, 12, 18, 255)), (520, 170, 130, (36, 8, 14, 255)), (790, 230, 190, (52, 14, 18, 255))):
            gs.wrapd(lambda x, cx=cx, w=w, h=h, col=col: volcano(cx, w, h, col, x), cx)
        dark = (14, 3, 7, 255); pts = [(0, 300)]
        for x in range(0, 961, 24): pts.append((x, 300 - (random.randint(24, 78) if 0 < x < 960 else 46)))
        pts.append((960, 300)); d.polygon(pts, fill=dark)
        for _ in range(140):
            x = random.randrange(960); y = random.randrange(10, 300); d.ellipse([x, y, x + random.choice([1, 1, 2, 3]), y + random.choice([1, 2])], fill=random.choice([(255, 200, 80, 255), (255, 120, 30, 255), (255, 240, 160, 255)]))
        return im

    def gnd_lava():
        random.seed(56)
        im = Image.new('RGBA', (960, 240)); gs.vgrad(im, 0, 240, (48, 17, 17), (22, 7, 9)); d = ImageDraw.Draw(im)
        for _ in range(46):
            x = random.randrange(960); y = random.randrange(240); rx = random.randint(20, 70); ry = random.randint(5, 13)
            gs.wrapd(lambda xx: d.ellipse([xx - rx, y - ry, xx + rx, y + ry], fill=(64, 24, 22, 255)), x)
        for _ in range(600): d.point((random.randrange(960), random.randrange(240)), fill=random.choice([(78, 30, 26, 255), (14, 4, 6, 255)]))
        for _ in range(22):
            x = random.randrange(960); y = random.randrange(240); pts = [(x, y)]
            for k in range(11): x += random.randint(-15, 17); y += random.randint(-8, 9); pts.append((x, y))
            for dx in (-960, 0, 960):
                P = [(a + dx, b) for a, b in pts]; d.line(P, fill=(150, 36, 14, 255), width=5); d.line(P, fill=(255, 120, 30, 255), width=3); d.line(P, fill=(255, 220, 110, 255), width=1)
        for _ in range(5):
            x = random.randrange(960); y = random.randrange(40, 215); rx = random.randint(22, 44); ry = random.randint(7, 13)
            def pool(xx, y=y, rx=rx, ry=ry):
                d.ellipse([xx - rx - 4, y - ry - 3, xx + rx + 4, y + ry + 3], fill=(24, 6, 8, 255)); d.ellipse([xx - rx, y - ry, xx + rx, y + ry], fill=(220, 72, 18, 255)); d.ellipse([xx - rx * .6, y - ry * .55, xx + rx * .6, y + ry * .55], fill=(255, 170, 60, 255))
            gs.wrapd(pool, x)
        for _ in range(8):
            x = random.randrange(40, 920); y = random.randrange(20, 225); d.ellipse([x, y, x + 9, y + 6], fill=(200, 192, 170, 255), outline=OL); d.ellipse([x + 1, y + 1, x + 3, y + 3], fill=(40, 20, 20, 255))
        d.rectangle([0, 0, 960, 5], fill=(10, 2, 4, 255)); return im

    gs.FAR5 = far_lava; gs.GND5 = gnd_lava
