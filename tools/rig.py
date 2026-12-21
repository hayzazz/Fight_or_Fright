"""Humanoid rig for Fight or Fright: jointed arms and legs (two-bone IK), shaded body parts, detailed faces,
weapons and a pose library with smooth key-frame interpolation."""
import math
from gfx import Pen, C, OL, rad, shade, mix, chord_lines, light_col, shadow_col, RES


def clamp(v, a, b): return a if v < a else b if v > b else v


def ik(sh, hand, l1, l2, prefer=(-.35, .94)):
    """two-bone elbow/knee position between sh and hand (prefers bending down/back)."""
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]; d = math.hypot(dx, dy) or 1e-6
    d = min(d, l1 + l2 - .01); a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0, l1 * l1 - a * a))
    ux, uy = dx / math.hypot(dx, dy or 1e-6) if (dx or dy) else 1, dy / (math.hypot(dx, dy) or 1)
    nx, ny = -uy, ux
    if nx * prefer[0] + ny * prefer[1] < 0: nx, ny = -nx, -ny
    return (sh[0] + ux * a + nx * h, sh[1] + uy * a + ny * h)


def figure(st, p, S=1.0):
    FW = st.get('fw', 80); yo = st.get('yo', 0); pen = Pen(int(round(FW * S)), int(round((64 + yo) * S)), S)
    bulk = st.get('bulk', 1.0); L = st.get('leg', 12); AL = st.get('arm', 11); th = st.get('torso', 12)
    lw = st.get('legw', 4.7); aw = st.get('armw', 4); hs = st.get('hs', 1.0)
    cx = FW / 2 + p.get('dx', 0); a1 = rad(p.get('a1', 0)); a2 = rad(p.get('a2', 0)); k1 = rad(p.get('k1', 0)); k2 = rad(p.get('k2', 0))
    L1 = L * .5; L2 = L * .5
    ext = lambda a, k: L1 * math.cos(a) + L2 * math.cos(a - k)
    hipy = 57.0 + yo - max(ext(a1, k1), ext(a2, k2)) + p.get('dy', 0)
    lean = p.get('lean', 0); br = p.get('br', 0); sh = (cx + lean, hipy - th + br)
    hc = (sh[0] + p.get('hx', 0) + 1, sh[1] - 9 * hs + p.get('hy', 0))
    skin = st['skin']; top = st['top']; bot = st['bot']; boot = st.get('boot', bot); sleeve = st.get('sleeve', top)
    legc = st.get('legc', bot); dec = st.get('deco', []); tw = 7 * bulk
    sway = p.get('sway', 0)
    fa = p.get('f', 30); ba = p.get('b', 20); wa = p.get('wa', st.get('wa0', fa))
    v = (math.sin(rad(wa)), math.cos(rad(wa)))
    shw = st.get('shw', 3); fsh = (sh[0] + shw, sh[1] + 1.8); bsh = (sh[0] - shw, sh[1] + 1.8)
    reach = AL * .96; bx_ = p.get('bext', 1.0)
    fe = (fsh[0] + reach * math.sin(rad(fa)), fsh[1] + reach * math.cos(rad(fa)))
    be = (bsh[0] + reach * bx_ * math.sin(rad(ba)), bsh[1] + reach * bx_ * math.cos(rad(ba)))
    bow = p.get('bow', st.get('bow0'))
    if bow is not None: be = (fe[0] - bow * 8 - 2, fe[1] + 0.5)
    elif p.get('two', st.get('two')): be = (fe[0] - v[0] * (7 if st.get('weapon') == 'wizstaff' else 6), fe[1] - v[1] * (7 if st.get('weapon') == 'wizstaff' else 6) + 1)
    bone = st.get('bone', C('#e4dccb'))

    if p.get('aura'):
        col, r = p['aura']; pen.glow(cx, hipy - 12, r, col)
    # ---------------------------------------------------------------- back decorations
    if 'wings' in dec:
        fl = p.get('flap', 0); wc = st['wing']
        for sx in (-1, 1):
            bx = sh[0] + sx * 2
            tips = [(bx + sx * 15, sh[1] - 12 - fl), (bx + sx * 21, sh[1] - 1 - fl), (bx + sx * 15, sh[1] + 9)]
            pen.poly([(bx, sh[1] + 2), tips[0], (bx + sx * 12, sh[1] - 2), tips[1], (bx + sx * 12, sh[1] + 5), tips[2], (bx + sx * 4, sh[1] + 8)], wc)
            for t in tips: pen.line((bx, sh[1] + 2), t, .9, shade(wc, .55))
    if 'cape' in dec:
        sp = p.get('capes', 0) + sway * .8; cc = st['cape']
        pen.poly([(sh[0] - 3, sh[1] - 1), (sh[0] + 3, sh[1]), (sh[0] - 8 - sp, hipy + 10), (sh[0] - 19 - sp, hipy + 4), (sh[0] - 14 - sp * .8, hipy - 2)], cc)
        pen.poly([(sh[0] - 3, sh[1]), (sh[0] + 1, sh[1] + 1), (sh[0] - 8 - sp, hipy + 9), (sh[0] - 12 - sp, hipy + 6)], mix(cc, (200, 40, 70, 255), .35), sh=False)
    if 'tail' in dec:
        tc = st['skin']; sw2 = sway * .7
        pen.limb((cx - 3, hipy - 3), (cx - 11, hipy - 6 + sw2 * .3), 4, tc); pen.limb((cx - 11, hipy - 6 + sw2 * .3), (cx - 15 - sw2 * .4, hipy - 14), 3.2, tc)
        if st.get('spade'): pen.poly([(cx - 15 - sw2 * .4, hipy - 12), (cx - 19 - sw2 * .4, hipy - 17), (cx - 13 - sw2 * .4, hipy - 19), (cx - 12 - sw2 * .4, hipy - 15)], st['hornc'])
    if 'quiver' in dec:
        pen.poly([(sh[0] - 11, sh[1] - 8), (sh[0] - 7, sh[1] - 10), (sh[0] - 2, sh[1] + 4), (sh[0] - 6, sh[1] + 6)], C('#6a4426'))
        pen.line((sh[0] - 10, sh[1] - 6), (sh[0] - 5, sh[1] + 4.5), .9, C('#3e2814'))
        for k in range(3):
            pen.line((sh[0] - 8.6 + k * 1.7, sh[1] - 9), (sh[0] - 9.6 + k * 1.7, sh[1] - 14.5), 1.1, [C('#ddd'), C('#c44'), C('#ddd')][k])
    if 'bowback' in dec:
        if bow is None:
            pen.arc((sh[0] - 15, sh[1] - 13, sh[0] - 1, sh[1] + 13), 90, 270, 2.0, C('#7a4a22')); pen.arc((sh[0] - 14.2, sh[1] - 12.3, sh[0] - 1.8, sh[1] + 12.3), 100, 260, .7, C('#a0693a'))
            pen.line((sh[0] - 8, sh[1] - 13), (sh[0] - 8, sh[1] + 13), .7, C('#d8d0c0'))
        else:
            pen.limb((cx - 1, hipy - 3), (cx - 10, hipy + 4), 2.6, C('#59513f')); pen.limb((cx - 1, hipy - 3), (cx + 1, hipy - 5), 2, C('#c9a227'))

    def arm(shd, hand, col, w, front):
        el = ik(shd, hand, AL * .5 * (1 if front else bx_), AL * .5 * (1 if front else bx_))
        pen.chain([shd, el, hand], [w, w * .92], col) if not st.get('bracer') else (pen.limb(shd, el, w, col), pen.limb(el, hand, w * .92, st['bracer']))
        if st.get('joints'): pen.ell(el[0], el[1], w * .62, w * .62, bone)
        if st.get('cuffc'): pen.limb((el[0] + (hand[0] - el[0]) * .68, el[1] + (hand[1] - el[1]) * .68), hand, w * 1.22, st['cuffc'], sh=False)
        return el

    # ---------------------------------------------------------------- back arm + hand
    arm(bsh, be, shade(sleeve, .82), aw, False)
    pen.ell(be[0], be[1], aw * .58, aw * .58, shade(skin, .9))

    def leg(a, k, hx, col, back):
        knee = (hx + L1 * math.sin(a), hipy - 1 + L1 * math.cos(a)); sa = a - k
        ank = (knee[0] + L2 * math.sin(sa), knee[1] + L2 * math.cos(sa))
        pen.chain([(hx, hipy - 1), knee, ank], [lw * 1.08, lw * .96], col)
        if st.get('joints'): pen.ell(knee[0], knee[1], lw * .62, lw * .62, bone)
        if 'wrap' in dec:
            for tt in (.25, .6):
                mx, my = hx + (ank[0] - hx) * tt, hipy + (ank[1] - hipy) * tt
                pen.line((mx - lw / 2, my), (mx + lw / 2, my - 1), .9, shade(col, .66))
        cs = (knee[0] + (ank[0] - knee[0]) * .4, knee[1] + (ank[1] - knee[1]) * .4)
        if st.get('cuff', True): pen.limb(cs, ank, lw + 1.3, boot if not back else shade(boot, .85))
        pitch = clamp(-math.degrees(sa) * .5, -30, 36); cp, sp_ = math.cos(rad(pitch)), math.sin(rad(pitch))
        bt = boot if not back else shade(boot, .85)
        pts = [(-3.0, -2.7), (1.4, -2.7), (5.2, -.4), (5.8, 1.8), (-3.0, 1.8)]
        pen.poly([(ank[0] + x * cp - y * sp_, ank[1] + x * sp_ + y * cp) for x, y in pts], bt)
        so = [(-3.0, 1.0), (5.8, 1.0), (5.8, 1.8), (-3.0, 1.8)]
        pen.poly([(ank[0] + x * cp - y * sp_, ank[1] + x * sp_ + y * cp) for x, y in so], shade(bt, .45), o=False, sh=False)
    lsp = st.get('legsp', 2); leg(a2, k2, cx - lsp, shade(legc, .85), True)

    # ---------------------------------------------------------------- torso
    pen.poly([(cx - tw * .95, hipy + .5), (cx + tw * .95, hipy + .5), (sh[0] + tw * 1.0, sh[1] + 2.4), (sh[0] + tw * .82, sh[1] - .4), (sh[0] - tw * .82, sh[1] - .4), (sh[0] - tw * 1.0, sh[1] + 2.4)], top)
    pen.soft(cx + 1, hipy - 3, tw * .9, 3, (0, 0, 0, 38), 1.2)
    if 'vest' in dec:
        pen.poly([(cx - tw, hipy), (cx - 1, hipy), (sh[0] - 1, sh[1] + 1), (sh[0] - tw * .9, sh[1] + 1)], st['vest'])
        pen.poly([(cx + 2, hipy), (cx + tw, hipy), (sh[0] + tw * .9, sh[1] + 1), (sh[0] + 3, sh[1] + 1)], st['vest'])
        for yy in (2.5, 5.5, 8.5): pen.line((sh[0] - 1.2, sh[1] + yy), (sh[0] + 1.6, sh[1] + yy), .8, shade(st['vest'], .55))
    if 'strap' in dec:
        pen.limb((sh[0] - tw * .7, sh[1] + 1), (cx + tw * .7, hipy - 1), 1.9, st.get('strapc', C('#6a4426')), sh=False)
        for k in range(4):
            t = (k + .6) / 4.2; pen.ell(sh[0] - tw * .7 + (cx + tw * .7 - sh[0] + tw * .7) * t, sh[1] + 1 + (hipy - 2 - sh[1]) * t, .9, 1.25, C('#d9ae33'), o=False, sh=False)
    if 'muscle' in dec:   # bulky bare torso: pecs, abs and a heavy shadow under the chest
        mc = shade(st['top'], .66); hl = shade(st['top'], 1.2)
        pen.arc((sh[0] - tw * .9, sh[1] + .4, sh[0] + .1, sh[1] + 7.6), 15, 175, 1.1, mc); pen.arc((sh[0] + .3, sh[1] + .4, sh[0] + tw * .95, sh[1] + 7.6), 5, 165, 1.1, mc)
        pen.line((sh[0] + .2, sh[1] + 2.2), (cx + .3, hipy - 3.5), .9, mc)
        for k in range(3): pen.line((cx - tw * .42, sh[1] + 7.6 + k * 2.3), (cx + tw * .5, sh[1] + 7.2 + k * 2.3), .8, mc)
        pen.line((sh[0] - tw * .7, sh[1] + 1.4), (sh[0] - tw * .25, sh[1] + 1.0), .8, hl); pen.line((sh[0] + tw * .3, sh[1] + 1.0), (sh[0] + tw * .75, sh[1] + 1.4), .8, hl)
    if 'ribs' in dec:
        for k in range(3):
            y = sh[1] + 3 + k * 3.2; w_ = tw * (.62 - k * .06)
            pen.line((cx - w_, y), (cx + w_, y - .4), 1.5, bone); pen.line((cx - w_, y + .7), (cx + w_, y + .3), .6, shade(bone, .6))
        pen.line((sh[0], sh[1] + 1), (cx, hipy), 1.6, bone)
    if 'wrap' in dec:
        for k in range(5):
            y = sh[1] + 1.6 + k * 2.6
            pen.line((cx - tw, y + 1), (cx + tw, y - 1), .9, shade(top, .66))
        pen.line((cx - tw * .6, sh[1] + 2), (cx + tw * .5, hipy - 3), .7, shade(top, .8))
    if 'torn' in dec:
        pen.rect(cx - 4, sh[1] + 4, cx + 1.4, sh[1] + 9.5, shade(skin, .9), o=False)
        pen.line((cx - 4, sh[1] + 4), (cx + 1.4, sh[1] + 9.5), .9, shade(skin, .55)); pen.line((cx - 3, sh[1] + 6.4), (cx + 1.5, sh[1] + 7), .9, shade(skin, .55))
        pen.poly([(cx - 6, hipy + .5), (cx - 4.4, hipy + 3.4), (cx - 2.6, hipy + .5)], top, o=True, sh=False)
    if 'collar' in dec:
        gc = st.get('gold', C('#d9ae33'))
        pen.poly([(sh[0] - tw, sh[1] - .6), (sh[0] + tw, sh[1] - .6), (sh[0] + tw * .6, sh[1] + 5), (sh[0] - tw * .6, sh[1] + 5)], gc)
        for k in range(3): pen.ell(sh[0] - 3 + k * 3, sh[1] + 2.4, .7, .7, shade(gc, .6), o=False, sh=False)
    if 'scarf' in dec:
        sc = st.get('scarf', C('#b33a3a'))
        pen.rect(sh[0] - tw * .8, sh[1] - 1.4, sh[0] + tw * .9, sh[1] + 3, sc, r=1.2)
        pen.poly([(sh[0] - tw * .7, sh[1] + 1.5), (sh[0] - tw * .7 - 4 - sway * .5, sh[1] + 7), (sh[0] - tw * .7 + 1.5 - sway * .3, sh[1] + 8), (sh[0] - tw * .3, sh[1] + 2)], sc)
    if 'wound' in dec:
        pen.ell(cx + 2.6, sh[1] + 6.6, 2.4, 1.8, C('#6a1420'), o=False, sh=False); pen.ell(cx + 2.9, sh[1] + 6.8, 1.1, .8, C('#a82a3a'), o=False, sh=False)
    pen.rect(cx - tw, hipy - 3.5, cx + tw, hipy + 1.2, st.get('belt', bot), r=1)
    if 'buckle' in dec: pen.rect(cx + 0.4, hipy - 3.2, cx + 3.8, hipy + .9, C('#e0b83a'), r=.6)
    if 'pouch' in dec: pen.rect(cx - tw + .6, hipy - 2.6, cx - tw + 4.6, hipy + 2.8, C('#6a4426'), r=1)
    leg(a1, k1, cx + lsp, legc, False)
    if 'rags' in dec:   # tattered strips hanging from the belt and one shoulder
        rc_ = st.get('ragc', st['top']); fl_ = sway * .5 + (a1 - a2) * .03
        for k, (ox, ln) in enumerate(((-5.4, 9), (-1.4, 11.5), (3.2, 8), (6.2, 10.5))):
            x0 = cx + ox * bulk; pen.poly([(x0 - 1.8, hipy + 1), (x0 + 2.0, hipy + 1), (x0 + 2.4 + fl_ * (k % 2 - .5), hipy + ln * .55), (x0 + .6 + fl_, hipy + ln), (x0 - .6, hipy + ln * .62), (x0 - 2 - fl_ * .5, hipy + ln * .86)], shade(rc_, .9 - .06 * (k % 2)), sh=False)
        pen.poly([(sh[0] - tw * .9, sh[1] - .4), (sh[0] - tw * .9 - 3.4 - sway * .4, sh[1] + 5), (sh[0] - tw * .9 - 1.2, sh[1] + 4.6), (sh[0] - tw * .5, sh[1] + 1.4)], shade(rc_, .8), sh=False)
    if 'robe' in dec:   # long robe over the legs: flares, swings with the stride, hem trimmed
        rc = st['robe']; hem = hipy + 10.4; shf = (a1 - a2) * .05; fl = p.get('capes', 0) + abs(sway) * .3; tc_ = st.get('trim', C('#9a9aab'))
        pen.poly([(cx - tw * .98, hipy + .6), (cx + tw * .98, hipy + .6), (cx + tw * 1.3 + shf * .4, hipy + 5.4), (cx + tw * 1.75 + shf, hem), (cx - tw * 1.8 - fl * .5 + shf * .4, hem), (cx - tw * 1.35 - fl * .3, hipy + 5.4)], rc)
        for k in (-.62, -.2, .3, .62): pen.line((cx + tw * k, hipy + 2), (cx + tw * k * 1.75 + shf * .6, hem - 1.2), .7, shade(rc, .6))
        pen.line((cx - tw * 1.78 - fl * .5 + shf * .4, hem - .5), (cx + tw * 1.73 + shf, hem - .5), 1.2, tc_)
        pen.line((cx + tw * .12, hipy + 1.5), (cx + tw * .36 + shf * .5, hem - 1.2), .8, light_col(rc))
        pen.rect(cx - tw, hipy - 3.2, cx + tw, hipy + .6, st.get('belt', bot), r=1)
        pen.rect(cx - 1.2, hipy - 3.4, cx + 2.2, hipy + .9, tc_, r=.5)

    # ---------------------------------------------------------------- head
    hair = st.get('hair'); hx_, hy_ = hc
    ihead = (hx_, hy_, 12 * hs, 11 * hs)
    if hair == 'cowboy':   # ponytail behind head
        pt = hx_ - 12 * hs - sway * .5
        pen.ell(pt, hy_ + 4 * hs, 4.2 * hs, 7.8 * hs, st['hairc']); pen.line((pt - 1, hy_ - 1), (pt - 1.4 - sway * .3, hy_ + 9), .7, shade(st['hairc'], .6))
        pen.ell(hx_ - 9.5 * hs, hy_ - .4 * hs, 1.6, 1.9, C('#b33a3a'), sh=False)
    if hair == 'wizard':   # long grey hair behind the head
        pen.ell(hx_ - 9.6 * hs, hy_ + 4.4 * hs, 5.4 * hs, 9.6 * hs, st['hairc']); pen.line((hx_ - 10.4 * hs, hy_ - 1 * hs), (hx_ - 10.8 * hs - sway * .3, hy_ + 11 * hs), .7, shade(st['hairc'], .6))
    if hair == 'hood':
        pen.poly([(hx_ - 12 * hs, hy_ - 4 * hs), (hx_ - 14 * hs - sway * .3, hy_ + 10 * hs), (hx_ - 3 * hs, hy_ + 11 * hs)], st['hat'])
    if hair in ('nemes', 'amalgam'):
        pen.rect(hx_ - 14 * hs, hy_ - 2 * hs, hx_ - 7 * hs, hy_ + 13 * hs, st['hat'], r=1)
        for k in range(4): pen.line((hx_ - 14 * hs, hy_ + 1 * hs + k * 3 * hs), (hx_ - 7 * hs, hy_ + 1 * hs + k * 3 * hs), .9, st.get('gold', C('#d9ae33')))
    if hair in ('wolf', 'amalgam'):
        pen.poly([(hx_ - 10 * hs, hy_ - 7 * hs), (hx_ - 8 * hs, hy_ - 19 * hs), (hx_ - 2 * hs, hy_ - 10 * hs)], st.get('fur', skin))
        pen.poly([(hx_ + 1 * hs, hy_ - 10 * hs), (hx_ + 5 * hs, hy_ - 19 * hs), (hx_ + 9 * hs, hy_ - 7 * hs)], st.get('fur', skin))
        pen.poly([(hx_ - 8.6 * hs, hy_ - 9 * hs), (hx_ - 8 * hs, hy_ - 15 * hs), (hx_ - 4.6 * hs, hy_ - 10 * hs)], mix(skin, (230, 130, 140, 255), .45), o=False, sh=False)
        pen.poly([(hx_ + 3 * hs, hy_ - 10.6 * hs), (hx_ + 5 * hs, hy_ - 15.6 * hs), (hx_ + 7 * hs, hy_ - 9 * hs)], mix(skin, (230, 130, 140, 255), .45), o=False, sh=False)
    pen.ell(hx_, hy_, 12 * hs, 11 * hs, skin)
    pen.soft(hx_ + 2 * hs, hy_ + 9 * hs, 10 * hs, 3.4 * hs, (60, 20, 40, 55), 1.4 * hs, clip=ihead)     # chin shadow
    if hair == 'skull':
        pen.rect(hx_ - 7 * hs, hy_ + 6 * hs, hx_ + 9 * hs, hy_ + 12 * hs, skin, r=2)
        for k in range(5): pen.line((hx_ - 5 * hs + k * 3.2 * hs, hy_ + 7 * hs), (hx_ - 5 * hs + k * 3.2 * hs, hy_ + 11.4 * hs), .9, OL)
        pen.line((hx_ - 2 * hs, hy_ - 9 * hs), (hx_ + 1 * hs, hy_ - 4 * hs), .8, shade(skin, .5)); pen.line((hx_ + 1 * hs, hy_ - 4 * hs), (hx_ - .5 * hs, hy_ - 1.6 * hs), .8, shade(skin, .5))
        pen.ell(hx_ + 6.4 * hs, hy_ + 3.6 * hs, 1.0 * hs, 1.5 * hs, C('#120a14'), o=False, sh=False)   # nose hole
    if hair in ('wolf', 'amalgam'):
        pen.rect(hx_ + 7 * hs, hy_ - 1 * hs, hx_ + 17 * hs, hy_ + 7 * hs, shade(skin, 1.12), r=2)
        pen.rect(hx_ + 15 * hs, hy_ - 1 * hs, hx_ + 18.4 * hs, hy_ + 2.6 * hs, C('#111'), o=False)
        pen.ell(hx_ + 16.6 * hs, hy_ - .2 * hs, .8, .5, C('#8a9aaa'), o=False, sh=False)
    # ---- face
    ex = (hx_ + 2.5 * hs, hx_ + 8.5 * hs); ey = hy_ + 1 * hs; eyes = st.get('eyes', 'normal')
    brow = p.get('brow', st.get('brow', 0)); iris = st.get('iris', C('#4a2e1c')); bc = shade(st.get('hairc', skin), .55) if st.get('hairc') else shade(skin, .5)
    for j, e in enumerate(ex):
        if eyes == 'normal':
            pen.ell(e, ey, 2.5 * hs, 3.2 * hs, C('#fbf6ee'), sh=False)
            pen.ell(e + .6 * hs, ey + .3 * hs, 1.8 * hs, 2.5 * hs, iris, o=False, sh=False)
            pen.ell(e + .7 * hs, ey + .5 * hs, 1.0 * hs, 1.6 * hs, C('#150e18'), o=False, sh=False)
            pen.ell(e - .1 * hs, ey - 1.0 * hs, .8 * hs, .8 * hs, C('#ffffff'), o=False, sh=False)
            pen.ell(e + 1.5 * hs, ey + 1.5 * hs, .4 * hs, .4 * hs, C('#ffffff', 190), o=False, sh=False)
            pen.line((e - 2.5 * hs, ey - 2.3 * hs), (e + 2.6 * hs, ey - 3.0 * hs), 1.0, OL)
        elif eyes == 'glow':
            pen.glow(e, ey, 3.8 * hs, st['eyecol'][:3] + (120,), 3); pen.ell(e, ey, 1.7 * hs, 2.0 * hs, st['eyecol'], o=False, sh=False); pen.ell(e - .3, ey - .5, .55, .55, C('#ffffff'), o=False, sh=False)
        elif eyes == 'socket':
            pen.ell(e, ey, 2.7 * hs, 3.3 * hs, C('#120a14'), o=False, sh=False); pen.ell(e + .3, ey + .4, .9, .9, C('#e33'), o=False, sh=False); pen.glow(e + .3, ey + .4, 2.6, C('#ff3030', 90), 3)
        elif eyes == 'hollow':
            pen.ell(e, ey, 2.3 * hs, 3.1 * hs, C('#f0eef6'), sh=False); pen.ell(e, ey + .6, 1.0, 1.0, C('#222'), o=False, sh=False); pen.ell(e - .5, ey - .7, .5, .5, C('#fff'), o=False, sh=False)
    if brow or eyes == 'normal':
        for j, e in enumerate(ex):
            inner = 1 if j == 0 else -1     # inner end of the brow is toward the middle of the face
            pen.line((e - 2.6 * hs, ey - 4.6 * hs + (-brow * 1.5 * inner)), (e + 2.6 * hs, ey - 4.6 * hs + (brow * 1.5 * inner)), 1.3, bc)
    if eyes == 'slit':
        pen.glow(hx_ + 5.5 * hs, ey, 8.5 * hs, st['eyecol'][:3] + (95,), 3)
        pen.rect(hx_ - .5 * hs, ey - 1.5 * hs, hx_ + 11 * hs, ey + 1.5 * hs, C('#14101a'), o=False, sh=False)
        for e in ex: pen.ell(e, ey, 1.5 * hs, 1.2 * hs, st['eyecol'], o=False, sh=False)
    if hair not in ('wolf', 'amalgam', 'skull') and eyes != 'slit':
        pen.ell(hx_ + 11.8 * hs, hy_ + 3.6 * hs, 1.5 * hs, 1.3 * hs, shade(skin, .97))
    mo = p.get('mouth', st.get('mouthopen', 0))
    mx = hx_ + 6.8 * hs; my = hy_ + 6.8 * hs
    if hair in ('wolf', 'amalgam'): mx = hx_ + 12 * hs; my = hy_ + 5 * hs
    if hair == 'wizard':
        bc_ = st['hairc']; bsw = sway * .4
        pen.poly([(hx_ - 10 * hs, hy_ + 1.5 * hs), (hx_ - 3 * hs, hy_ + 5 * hs), (hx_ + 5 * hs, hy_ + 4.2 * hs), (hx_ + 10 * hs, hy_ + 3.4 * hs), (hx_ + 10.6 * hs, hy_ + 8 * hs), (hx_ + 6 * hs, hy_ + 14 * hs),
                  (hx_ + 2.5 * hs - bsw, hy_ + 21 * hs), (hx_ - 2.4 * hs - bsw, hy_ + 15 * hs), (hx_ - 7.5 * hs, hy_ + 11 * hs)], bc_)
        for k in range(4): pen.line((hx_ - 4 * hs + k * 3.4 * hs, hy_ + 8 * hs), (hx_ - 3 * hs + k * 2.8 * hs - bsw * (k > 1), hy_ + 15.5 * hs - k * 1.4 * hs), .6, shade(bc_, .7))
        if mo > .05: pen.ell(hx_ + 7.2 * hs, hy_ + 6.4 * hs, 2.6 * hs, (1 + 2.4 * mo) * hs, C('#2a0a12'), sh=False)
        pen.poly([(hx_ + 1.5 * hs, hy_ + 3.2 * hs), (hx_ + 8 * hs, hy_ + 3 * hs), (hx_ + 12.8 * hs, hy_ + 4.4 * hs), (hx_ + 8 * hs, hy_ + 5.4 * hs), (hx_ + 3 * hs, hy_ + 5.6 * hs)], bc_, sh=False)   # moustache
    elif mo > 0.05:
        mw = (2.9 if hair not in ('wolf', 'amalgam') else 3.7) * hs; mh = (1 + 3.2 * mo) * hs
        pen.ell(mx, my, mw, mh, C('#2a0a12'), sh=False)
        if mh > 2.2: pen.ell(mx, my + mh * .45, mw * .65, mh * .4, C('#d8566a'), o=False, sh=False)
        if hair in ('wolf', 'amalgam'):
            for k in range(3): pen.poly([(mx - 3 * hs + k * 2.8 * hs, my - mh * .9), (mx - 1.8 * hs + k * 2.8 * hs, my - mh * .9), (mx - 2.4 * hs + k * 2.8 * hs, my - mh * .9 + 2.2)], C('#fff'), o=False, sh=False)
    elif st.get('smile') and hair != 'wizard':
        pen.arc((mx - 2.8 * hs, my - 2.6 * hs, mx + 2.8 * hs, my + 1.4 * hs), 15, 165, 1.0, OL)
    elif hair != 'wizard':
        pen.line((mx - 2.5 * hs, my), (mx + 2.5 * hs, my + .3), 1.0, OL)
    if 'fangs' in dec:
        pen.poly([(mx - 2.4 * hs, my - .5), (mx - 1 * hs, my - .5), (mx - 1.7 * hs, my + 2.8 * hs)], C('#fff'), o=False, sh=False)
        pen.poly([(mx + 1 * hs, my - .5), (mx + 2.4 * hs, my - .5), (mx + 1.7 * hs, my + 2.8 * hs)], C('#fff'), o=False, sh=False)
    if 'stitch' in dec:
        pen.line((hx_ + 5 * hs, hy_ - 3 * hs), (hx_ + 9 * hs, hy_ + 3 * hs), .9, shade(skin, .45))
        for k in range(3): pen.line((hx_ + 5.5 * hs + k * 1.4 * hs, hy_ - 2.5 * hs + k * 2 * hs), (hx_ + 7.5 * hs + k * 1.4 * hs, hy_ - 3.8 * hs + k * 2 * hs), .9, shade(skin, .45))
        pen.ell(hx_ - 2 * hs, hy_ + 5 * hs, 2.4, 1.6, shade(skin, .72), o=False, sh=False)   # bruise
    if 'blush' in dec: pen.soft(hx_ + 5.4 * hs, hy_ + 5.2 * hs, 2.8 * hs, 1.6 * hs, (235, 120, 120, 150), .9 * hs, clip=ihead)
    # ---- hair / hats (front)
    if hair == 'ranger':
        pen.soft(hx_ + 1, hy_ - 1.6 * hs, 11 * hs, 3.4 * hs, (0, 0, 0, 80), 1.2, clip=ihead)
        pen.cap(hx_, hy_ - 1 * hs, 12.8 * hs, 10.5 * hs, st['hat'])
        pen.rect(hx_ - 12.8 * hs, hy_ - 2.6 * hs, hx_ + 12.8 * hs, hy_ - .2 * hs, shade(st['hat'], .72), r=1.1)
        pen.line((hx_ - 9 * hs, hy_ - 7 * hs), (hx_ - 2 * hs, hy_ - 9.6 * hs), .8, light_col(st['hat']))
        pen.poly([(hx_ - 4 * hs, hy_ - 9.6 * hs), (hx_ - 2.4 * hs - sway * .3, hy_ - 19.5 * hs), (hx_ + 1.2 * hs, hy_ - 9.4 * hs)], C('#d44')); pen.line((hx_ - 3 * hs, hy_ - 10 * hs), (hx_ - 2.2 * hs - sway * .3, hy_ - 18 * hs), .6, C('#ff8a80'))
        pen.ell(hx_ - 11.4 * hs, hy_ + 2.2 * hs, 3 * hs, 5.2 * hs, st['hairc']); pen.line((hx_ - 12 * hs, hy_), (hx_ - 11 * hs, hy_ + 6 * hs), .7, shade(st['hairc'], .6))
        pen.poly([(hx_ + 4 * hs, hy_ - 1.8 * hs), (hx_ + 11 * hs, hy_ - 2 * hs), (hx_ + 9 * hs, hy_ + .6 * hs), (hx_ + 6 * hs, hy_ - .4 * hs)], st['hairc'], o=False)   # fringe
    elif hair == 'cowboy':
        pen.soft(hx_ + 1, hy_ - 5 * hs, 11 * hs, 3.4 * hs, (0, 0, 0, 80), 1.2, clip=ihead)
        pen.ell(hx_, hy_ - 6 * hs, 17.5 * hs, 3.7 * hs, st['hat'])
        pen.ell(hx_ + 2 * hs, hy_ - 5.6 * hs, 13 * hs, 1.5 * hs, shade(st['hat'], 1.12), o=False, sh=False)
        pen.rect(hx_ - 8 * hs, hy_ - 17 * hs, hx_ + 8 * hs, hy_ - 6 * hs, st['hat'], r=3.2)
        pen.line((hx_ - 1 * hs, hy_ - 16.6 * hs), (hx_ - 1 * hs, hy_ - 12 * hs), .8, shade(st['hat'], .7))   # crease
        pen.rect(hx_ - 8 * hs, hy_ - 9.8 * hs, hx_ + 8 * hs, hy_ - 7 * hs, st['band'], sh=False)
        pen.ell(hx_ + 5.5 * hs, hy_ - 8.4 * hs, 1.5, 1.5, C('#e0b83a'), o=False, sh=False)
        pen.ell(hx_ - 11 * hs, hy_ + 1 * hs, 2.6 * hs, 4.2 * hs, st['hairc'])
        pen.poly([(hx_ + 3 * hs, hy_ - 5.2 * hs), (hx_ + 10 * hs, hy_ - 5 * hs), (hx_ + 8.6 * hs, hy_ - 1.4 * hs), (hx_ + 5 * hs, hy_ - 3 * hs)], st['hairc'], o=False)
        pen.line((hx_ - 7 * hs, hy_ - 4.8 * hs), (hx_ + 2 * hs, hy_ - 4.8 * hs), .7, light_col(st['hairc']))
    elif hair == 'messy':
        pen.cap(hx_, hy_ - 3.4 * hs, 12.4 * hs, 8 * hs, st['hairc'])
        for k in range(4): pen.poly([(hx_ - 9 * hs + k * 5 * hs, hy_ - 9 * hs), (hx_ - 8 * hs + k * 5 * hs + sway * .2, hy_ - 15 * hs - (k % 2) * 3 * hs), (hx_ - 5 * hs + k * 5 * hs, hy_ - 9 * hs)], st['hairc'])
    elif hair == 'wrap':
        chord_lines(pen, hx_, hy_, 12 * hs, 11 * hs, 6, shade(skin, .6))
        pen.line((hx_ - 11 * hs, hy_ + 7 * hs), (hx_ - 15 * hs - sway * .6, hy_ + 11 * hs), 1.4, skin); pen.line((hx_ - 15 * hs - sway * .6, hy_ + 11 * hs), (hx_ - 16 * hs - sway * .9, hy_ + 14 * hs), 1.2, skin)
    elif hair in ('nemes', 'amalgam'):
        gc = st.get('gold', C('#d9ae33'))
        pen.cap(hx_, hy_ - 1 * hs, 13.2 * hs, 11.5 * hs, st['hat'])
        pen.rect(hx_ - 13.2 * hs, hy_ - 3.4 * hs, hx_ + 13.2 * hs, hy_ - 1 * hs, gc)
        for k in range(3): pen.line((hx_ - 9 * hs + k * 6 * hs, hy_ - 4 * hs), (hx_ - 9 * hs + k * 6 * hs, hy_ - 10 * hs), .9, gc)
        pen.poly([(hx_ + 11 * hs, hy_ - 3 * hs), (hx_ + 14 * hs, hy_ - 9 * hs), (hx_ + 8 * hs, hy_ - 8 * hs)], C('#3fae6a'))
        if hair == 'nemes': pen.rect(hx_ + 6 * hs, hy_ + 10 * hs, hx_ + 10 * hs, hy_ + 16 * hs, gc)
    elif hair == 'hood':
        pen.cap(hx_, hy_ + 0 * hs, 13 * hs, 11.5 * hs, st['hat']); pen.rect(hx_ - 13 * hs, hy_ - 1 * hs, hx_ - 8 * hs, hy_ + 9 * hs, st['hat'], r=1)
        pen.soft(hx_ + 3 * hs, hy_ - 1 * hs, 9 * hs, 3 * hs, (0, 0, 0, 90), 1.2, clip=ihead)
    elif hair == 'slick':
        pen.cap(hx_, hy_ - 1 * hs, 12.6 * hs, 10 * hs, st['hairc'])
        pen.poly([(hx_ + 1 * hs, hy_ - 1 * hs), (hx_ + 6 * hs, hy_ - 1 * hs), (hx_ + 3.5 * hs, hy_ + 3.5 * hs)], skin, o=False)
        pen.rect(hx_ - 13 * hs, hy_ - 2 * hs, hx_ - 9 * hs, hy_ + 5 * hs, st['hairc'], r=1)
        pen.line((hx_ - 8 * hs, hy_ - 7.5 * hs), (hx_ + 3 * hs, hy_ - 8 * hs), .8, light_col(st['hairc']))
    elif hair == 'wizard':
        ht = st['hat']; by = hy_ - 6.2 * hs; ts = sway * .5
        pen.soft(hx_ + 1, hy_ - 3.4 * hs, 11 * hs, 3.0 * hs, (0, 0, 0, 90), 1.2, clip=ihead)
        pen.ell(hx_ - .5, by, 16.6 * hs, 3.5 * hs, ht)
        pen.ell(hx_ + 1, by + 1.4 * hs, 12 * hs, 1.4 * hs, shade(ht, 1.18), o=False, sh=False)
        pen.poly([(hx_ - 9.6 * hs, by + .6), (hx_ + 9.6 * hs, by + .6), (hx_ + 5.6 * hs, hy_ - 13.4 * hs), (hx_ + 1.2 * hs, hy_ - 18.4 * hs), (hx_ - 5 * hs - ts, hy_ - 22 * hs), (hx_ - 12.4 * hs - ts * 1.6, hy_ - 21.2 * hs),
                  (hx_ - 6.4 * hs - ts * .6, hy_ - 16.4 * hs), (hx_ - 7.8 * hs, hy_ - 10.6 * hs)], ht)
        pen.rect(hx_ - 9.7 * hs, by - 3.0 * hs, hx_ + 9.7 * hs, by + .2, st.get('hatband', C('#8a8a9c')), sh=False)
        pen.line((hx_ - 6 * hs, hy_ - 12.6 * hs), (hx_ - 1 * hs, hy_ - 16.4 * hs), .7, light_col(ht))
        gx, gy = hx_ + 2.6 * hs, hy_ - 11.2 * hs
        pen.poly([(gx, gy - 1.9), (gx + .6, gy - .6), (gx + 1.9, gy), (gx + .6, gy + .6), (gx, gy + 1.9), (gx - .6, gy + .6), (gx - 1.9, gy), (gx - .6, gy - .6)], C('#f2dc7a'), o=False, sh=False)
    elif hair == 'horns':
        hc_ = st['hornc']
        pen.poly([(hx_ - 8 * hs, hy_ - 7 * hs), (hx_ - 12 * hs, hy_ - 19 * hs), (hx_ - 3 * hs, hy_ - 9 * hs)], hc_)
        pen.poly([(hx_ + 2 * hs, hy_ - 9 * hs), (hx_ + 8 * hs, hy_ - 19 * hs), (hx_ + 10 * hs, hy_ - 6 * hs)], hc_)
        pen.line((hx_ - 9 * hs, hy_ - 9 * hs), (hx_ - 10.4 * hs, hy_ - 16 * hs), .7, light_col(hc_)); pen.line((hx_ + 4 * hs, hy_ - 10 * hs), (hx_ + 7 * hs, hy_ - 16 * hs), .7, light_col(hc_))
    # ---------------------------------------------------------------- front arm + weapon
    arm(fsh, fe, sleeve, aw, True)
    if 'cuffs' in dec:
        pass
    hand = shade(skin, 1.0)
    d1 = (math.sin(rad(fa)), math.cos(rad(fa)))
    if p.get('rock', st.get('holdrock', 0)):
        pen.ell(fe[0] + d1[0] * 3.4, fe[1] + d1[1] * 3.4 - 1, 4.2, 3.7, C('#8a8a92')); pen.ell(fe[0] + d1[0] * 3 - 1, fe[1] + d1[1] * 3 - 2, 1.3, 1, C('#cfcfd8'), o=False, sh=False)
        pen.line((fe[0] + d1[0] * 3, fe[1] + d1[1] * 3.6), (fe[0] + d1[0] * 5.6, fe[1] + d1[1] * 4.4), .8, C('#5a5a64'))
    if p.get('strand', 0):
        sl = p['strand']; pen.line(fe, (fe[0] + d1[0] * sl, fe[1] + d1[1] * sl), 3.0, OL); pen.line(fe, (fe[0] + d1[0] * sl, fe[1] + d1[1] * sl), 1.8, C('#e6d6a8'))
    if p.get('gren'):   # grenade held in the front hand (Jane's throws)
        gx, gy = fe[0] + d1[0] * 3.6, fe[1] + d1[1] * 3.6 - .4
        pen.ell(gx, gy, 4.4, 5.0, C('#5f9a3a')); pen.ell(gx - 1.2, gy - 1.5, 1.5, 2.0, C('#a6dc6a'), o=False, sh=False)
        pen.line((gx - 2.4, gy - .4), (gx + 2.4, gy - .4), .6, C('#2c4020')); pen.line((gx - 2.4, gy + 1.5), (gx + 2.4, gy + 1.5), .6, C('#2c4020'))
        pen.rect(gx - 1.2, gy - 5.4, gx + 1.2, gy - 3.4, C('#8a8a92'), r=.6); pen.limb((gx + 1, gy - 5), (gx + 3.4, gy - 3.4), 1.0, C('#c8c8d0'), sh=False); pen.ell(gx - 2, gy - 5.6, 1.1, 1.1, C('#d4aa30'), o=False, sh=False)
    wt = None if p.get('noweapon') else st.get('weapon'); nrm = (v[1], -v[0])
    if wt in ('sword', 'rustsword'):
        rust = wt == 'rustsword'; bl = st.get('bladecol', C('#e2e9f1') if not rust else C('#a49a84'))
        a = (fe[0] + v[0] * 2, fe[1] + v[1] * 2); b = (fe[0] + v[0] * 21, fe[1] + v[1] * 21); tip = (b[0] + v[0] * 3.4, b[1] + v[1] * 3.4)
        pen.poly([(a[0] + nrm[0] * 1.9, a[1] + nrm[1] * 1.9), (b[0] + nrm[0] * 1.5, b[1] + nrm[1] * 1.5), tip, (b[0] - nrm[0] * 1.5, b[1] - nrm[1] * 1.5), (a[0] - nrm[0] * 1.9, a[1] - nrm[1] * 1.9)], bl)
        pen.line((a[0] + v[0] * 1, a[1] + v[1] * 1), (b[0] - v[0] * 2, b[1] - v[1] * 2), .7, shade(bl, .68))
        pen.line((a[0] + nrm[0] * 1.2 + v[0] * 2, a[1] + nrm[1] * 1.2 + v[1] * 2), (b[0] + nrm[0] * .9, b[1] + nrm[1] * .9), .5, C('#ffffff', 230) if not rust else C('#c8bea8'))
        if rust:
            for q in (6, 11, 15): pen.poly([(a[0] + v[0] * q - nrm[0] * 1.9, a[1] + v[1] * q - nrm[1] * 1.9), (a[0] + v[0] * (q + 1) - nrm[0] * .6, a[1] + v[1] * (q + 1) - nrm[1] * .6), (a[0] + v[0] * (q + 2) - nrm[0] * 1.9, a[1] + v[1] * (q + 2) - nrm[1] * 1.9)], C('#3a3028', 0) if False else shade(bl, .5), o=False, sh=False)
        pen.limb((a[0] + nrm[0] * 3.8, a[1] + nrm[1] * 3.8), (a[0] - nrm[0] * 3.8, a[1] - nrm[1] * 3.8), 1.9, C('#d4aa30'))
        pen.limb(fe, (fe[0] - v[0] * 3.4, fe[1] - v[1] * 3.4), 2.3, C('#6b4423')); pen.ell(fe[0] - v[0] * 4.3, fe[1] - v[1] * 4.3, 1.4, 1.4, C('#d4aa30'))
    elif wt == 'rifle':
        a = (fe[0] - v[0] * 12, fe[1] - v[1] * 12); m = (fe[0] + v[0] * 3, fe[1] + v[1] * 3); b = (fe[0] + v[0] * 18, fe[1] + v[1] * 18)
        pen.poly([(a[0] + nrm[0] * 1.2, a[1] + nrm[1] * 1.2), (a[0] + v[0] * 2 + nrm[0] * 3.4, a[1] + v[1] * 2 + nrm[1] * 3.4), (m[0] + nrm[0] * 1.6, m[1] + nrm[1] * 1.6), (m[0] - nrm[0] * 1.4, m[1] - nrm[1] * 1.4), (a[0] + v[0] * 2 - nrm[0] * 3.2, a[1] + v[1] * 2 - nrm[1] * 3.2), (a[0] - nrm[0] * 1.2, a[1] - nrm[1] * 1.2)], C('#92602f'))
        pen.line((a[0] + v[0] * 3, a[1] + v[1] * 3), (m[0] - v[0] * 1, m[1] - v[1] * 1), .6, C('#6a4220'))
        pen.limb(m, b, 2.5, C('#565b66')); pen.line((m[0] + nrm[0] * .8 + v[0] * 2, m[1] + nrm[1] * .8 + v[1] * 2), (b[0] + nrm[0] * .8, b[1] + nrm[1] * .8), .5, C('#aeb4c0'))
        pen.limb((m[0] + v[0] * 3 + nrm[0] * 2.8, m[1] + v[1] * 3 + nrm[1] * 2.8), (m[0] + v[0] * 9 + nrm[0] * 2.8, m[1] + v[1] * 9 + nrm[1] * 2.8), 1.6, C('#2d3038'))
        pen.limb((m[0] - v[0] * 1, m[1] - v[1] * 1), (m[0] + v[0] * 4, m[1] + v[1] * 4), 3.2, C('#6a6f7a'))
    elif wt == 'staff':
        a = (fe[0] - v[0] * 9, fe[1] - v[1] * 9); b = (fe[0] + v[0] * 14, fe[1] + v[1] * 14); gc = st.get('gold', C('#d9ae33'))
        pen.limb(a, b, 2.0, gc); tp = (b[0] + v[0] * 3.4, b[1] + v[1] * 3.4)
        pen.glow(tp[0], tp[1], 6, C('#7affd2', 110), 3); pen.ell(tp[0], tp[1], 2.8, 3.4, gc); pen.ell(tp[0], tp[1], 1.3, 1.6, C('#7affd2'), o=False, sh=False)
        pen.poly([(b[0] + nrm[0] * 3, b[1] + nrm[1] * 3), (tp[0] + nrm[0] * 1, tp[1] + nrm[1] * 1), (b[0], b[1])], gc, sh=False); pen.poly([(b[0] - nrm[0] * 3, b[1] - nrm[1] * 3), (tp[0] - nrm[0] * 1, tp[1] - nrm[1] * 1), (b[0], b[1])], gc, sh=False)
    elif wt == 'wizstaff':
        gl = p.get('gl', 0); wood = st.get('wood', C('#5a3b22'))
        a = (fe[0] - v[0] * 16, fe[1] - v[1] * 16); b = (fe[0] + v[0] * 22, fe[1] + v[1] * 22); tp = (b[0] + v[0] * 4.4, b[1] + v[1] * 4.4)
        pen.limb(a, b, 2.2, wood); pen.line((a[0] + nrm[0] * .6, a[1] + nrm[1] * .6), (b[0] + nrm[0] * .6, b[1] + nrm[1] * .6), .5, light_col(wood))
        for q in (-6, 6, 13): pen.limb((fe[0] + v[0] * q + nrm[0] * 1.9, fe[1] + v[1] * q + nrm[1] * 1.9), (fe[0] + v[0] * q - nrm[0] * 1.9, fe[1] + v[1] * q - nrm[1] * 1.9), 1.3, C('#aeb0c0'), sh=False)
        for sg in (-1, 1):
            pen.poly([(b[0] + nrm[0] * sg * 1.0, b[1] + nrm[1] * sg * 1.0), (b[0] + nrm[0] * sg * 4.4 + v[0] * 1.6, b[1] + nrm[1] * sg * 4.4 + v[1] * 1.6),
                      (b[0] + nrm[0] * sg * 4.2 + v[0] * 6.4, b[1] + nrm[1] * sg * 4.2 + v[1] * 6.4), (b[0] + nrm[0] * sg * 2.6 + v[0] * 4.4, b[1] + nrm[1] * sg * 2.6 + v[1] * 4.4)], wood, sh=False)
        pen.glow(tp[0], tp[1], 7 + gl * 10, C('#6ac8ff', int(110 + 90 * gl)), 3)
        pen.ell(tp[0], tp[1], 3.0 + gl * .9, 3.4 + gl * .9, C('#7fd4ff')); pen.ell(tp[0] - .4, tp[1] - .5, 1.5 + gl * .5, 1.7 + gl * .5, C('#eafcff'), o=False, sh=False)
        if gl > .45:
            for k in range(4):
                an_ = k * math.pi / 2 + .4
                pen.poly([(tp[0] + math.cos(an_ + .2) * 2.2, tp[1] + math.sin(an_ + .2) * 2.2), (tp[0] + math.cos(an_) * (6 + gl * 6), tp[1] + math.sin(an_) * (6 + gl * 6)), (tp[0] + math.cos(an_ - .2) * 2.2, tp[1] + math.sin(an_ - .2) * 2.2)], C('#e6fbff', 230), o=False, sh=False)
    elif wt == 'mysticsword':
        gl = p.get('gl', 0); a = (fe[0] + v[0] * 2.4, fe[1] + v[1] * 2.4); b = (fe[0] + v[0] * 32, fe[1] + v[1] * 32); tip = (b[0] + v[0] * 5.6, b[1] + v[1] * 5.6); mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        pen.glow(mid[0], mid[1], 20 + gl * 6, C('#7ab8ff', 120), 4)
        pen.poly([(a[0] + nrm[0] * 2.5, a[1] + nrm[1] * 2.5), (b[0] + nrm[0] * 2.0, b[1] + nrm[1] * 2.0), tip, (b[0] - nrm[0] * 2.0, b[1] - nrm[1] * 2.0), (a[0] - nrm[0] * 2.5, a[1] - nrm[1] * 2.5)], C('#8fd0ff'))
        pen.poly([(a[0] + nrm[0] * 1.0, a[1] + nrm[1] * 1.0), (b[0] + nrm[0] * .8, b[1] + nrm[1] * .8), (tip[0] - v[0] * 1.2, tip[1] - v[1] * 1.2), (b[0] - nrm[0] * .8, b[1] - nrm[1] * .8), (a[0] - nrm[0] * 1.0, a[1] - nrm[1] * 1.0)], C('#f2fcff'), o=False, sh=False)
        for q in (.25, .5, .78):
            sx_, sy_ = a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q
            pen.poly([(sx_ + nrm[0] * 3.4, sx_ * 0 + sy_ + nrm[1] * 3.4), (sx_ + v[0] * .9, sy_ + v[1] * .9), (sx_ - nrm[0] * 3.4, sy_ - nrm[1] * 3.4), (sx_ - v[0] * .9, sy_ - v[1] * .9)], C('#ffffff', 190), o=False, sh=False)
        pen.limb((a[0] + nrm[0] * 4.6, a[1] + nrm[1] * 4.6), (a[0] - nrm[0] * 4.6, a[1] - nrm[1] * 4.6), 2.0, C('#b8bccd'))
        pen.ell(a[0] + v[0] * .4, a[1] + v[1] * .4, 1.5, 1.5, C('#6ac8ff'), o=False, sh=False)
        pen.limb(fe, (fe[0] - v[0] * 3.6, fe[1] - v[1] * 3.6), 2.3, C('#3a2a3a')); pen.ell(fe[0] - v[0] * 4.6, fe[1] - v[1] * 4.6, 1.5, 1.5, C('#b8bccd'))
    elif wt == 'axe':
        wood = C('#5a3b22'); stl = C('#b4bfcd'); fl = -1 if p.get('flipaxe') else 1
        a = (fe[0] - v[0] * 11, fe[1] - v[1] * 11); b = (fe[0] + v[0] * 24, fe[1] + v[1] * 24); w_ = (-v[1] * fl, v[0] * fl)
        pen.limb(a, b, 2.5, wood); pen.line((a[0] + nrm[0] * .7, a[1] + nrm[1] * .7), (b[0] + nrm[0] * .7, b[1] + nrm[1] * .7), .5, light_col(wood))
        for q in (-6, 1, 9): pen.limb((fe[0] + v[0] * q + nrm[0] * 2.2, fe[1] + v[1] * q + nrm[1] * 2.2), (fe[0] + v[0] * q - nrm[0] * 2.2, fe[1] + v[1] * q - nrm[1] * 2.2), 1.2, C('#3a2a1c'), sh=False)   # grip wraps
        P_ = lambda u, w: (b[0] + v[0] * u + w_[0] * w, b[1] + v[1] * u + w_[1] * w)
        pen.poly([P_(-2, -.6), P_(1, -7), P_(3.4, -.6)], shade(stl, .8))                      # back spike
        pen.poly([P_(-4.6, 0), P_(-7.4, 5.6), P_(-8.6, 12.6), P_(-3.6, 11.2), P_(0, 11.9), P_(4.6, 12.6), P_(8.2, 12.2), P_(7.6, 5.4), P_(5, 0), P_(.2, -1.2)], stl)      # broad bearded blade
        pen.poly([P_(-3.4, 1), P_(-5.6, 5.6), P_(-6.6, 10), P_(-2.6, 9), P_(-1, 3)], light_col(stl), o=False, sh=False)
        pen.line(P_(-8.6, 12.4), P_(-3.6, 11.1), 1.1, C('#f4f8ff')); pen.line(P_(-3.6, 11.1), P_(4.6, 12.4), 1.1, C('#f4f8ff')); pen.line(P_(4.6, 12.4), P_(8.2, 12.0), 1.1, C('#f4f8ff'))   # bright cutting edge
        pen.line(P_(-4, 2.4), P_(4.2, 2.4), .7, shade(stl, .55)); pen.ell(P_(0, 5.4)[0], P_(0, 5.4)[1], 1.2, 1.2, C('#7a2a2a'), o=False, sh=False)
        pen.poly([P_(3.4, -.8), P_(7.4, 0), P_(3.4, .8)], shade(stl, .8), o=False, sh=False)
        pen.ell(a[0], a[1], 1.7, 1.7, shade(wood, .8))
    elif wt == 'trident':
        a = (fe[0] - v[0] * 9, fe[1] - v[1] * 9); b = (fe[0] + v[0] * 15, fe[1] + v[1] * 15); n_ = (v[1], -v[0])
        pen.limb(a, b, 2.1, C('#3a2a30'))
        pen.limb((b[0] + n_[0] * 3.8, b[1] + n_[1] * 3.8), (b[0] - n_[0] * 3.8, b[1] - n_[1] * 3.8), 1.6, C('#d6d9e0'))
        for off in (-3.8, 0, 3.8):
            q = (b[0] + n_[0] * off, b[1] + n_[1] * off); t2 = (q[0] + v[0] * (7.4 if off == 0 else 6), q[1] + v[1] * (7.4 if off == 0 else 6))
            pen.limb(q, t2, 1.5, C('#d6d9e0')); pen.poly([(t2[0] + n_[0] * 1.3, t2[1] + n_[1] * 1.3), (t2[0] + v[0] * 2.6, t2[1] + v[1] * 2.6), (t2[0] - n_[0] * 1.3, t2[1] - n_[1] * 1.3)], C('#f0f2f6'), o=False, sh=False)
    pen.ell(fe[0], fe[1], aw * .6, aw * .6, hand)
    if bow is not None:
        ux, uy = v[0], v[1]; nx, ny = uy, -ux
        pts = []
        for k in range(-7, 8):
            q = k / 7; pts.append((fe[0] + nx * 13.5 * q + ux * 4.6 * (1 - q * q), fe[1] + ny * 13.5 * q + uy * 4.6 * (1 - q * q)))
        for i in range(len(pts) - 1): pen.line(pts[i], pts[i + 1], 2.6, OL)
        for i in range(len(pts) - 1): pen.line(pts[i], pts[i + 1], 1.9, C('#8a5628'))
        for i in range(len(pts) - 1): pen.line((pts[i][0] + ux * .5, pts[i][1] + uy * .5), (pts[i + 1][0] + ux * .5, pts[i + 1][1] + uy * .5), .5, C('#c28a50'))
        pen.limb((fe[0] + nx * 2, fe[1] + ny * 2), (fe[0] - nx * 2, fe[1] - ny * 2), 2.4, C('#3e2814'), sh=False)
        mid = (fe[0] - ux * bow * 8, fe[1] - uy * bow * 8)
        pen.line(pts[0], mid, .8, C('#efe8d8')); pen.line(mid, pts[-1], .8, C('#efe8d8'))
        if p.get('arrow'):
            tipx = (fe[0] + ux * 14, fe[1] + uy * 14)
            pen.line(mid, tipx, 1.2, C('#d8d0c0'))
            pen.poly([(tipx[0] + ux * 3, tipx[1] + uy * 3), (tipx[0] + nx * 1.7, tipx[1] + ny * 1.7), (tipx[0] - nx * 1.7, tipx[1] - ny * 1.7)], C('#dfe6ee'), o=False, sh=False)
            for q in (-1, 1): pen.poly([(mid[0], mid[1]), (mid[0] - ux * 2.6 + nx * q * 1.8, mid[1] - uy * 2.6 + ny * q * 1.8), (mid[0] + ux * 2, mid[1] + uy * 2)], C('#c44'), o=False, sh=False)
        pen.ell(mid[0], mid[1], aw * .58, aw * .58, hand)
    if 'clawhands' in dec:   # long claws on both hands (Jaggy)
        cl = st.get('clawc', C('#f2efe6'))
        for (hp, ang) in ((be, ba), (fe, fa)):
            for k in (-1, 0, 1):
                e1 = (hp[0] + math.sin(rad(ang + k * 16)) * 9.6, hp[1] + math.cos(rad(ang + k * 16)) * 9.6)
                pen.poly([(hp[0] + k * 1.1 - .9, hp[1] - .3), e1, (hp[0] + k * 1.1 + 1.5, hp[1] + .9)], cl, o=False, sh=False)
                pen.line((hp[0] + k * 1.1, hp[1]), e1, .5, C('#9a9486'))
    if 'claws' in dec:
        for k in (-1, 0, 1):
            e1 = (fe[0] + math.sin(rad(fa + k * 18)) * 5.4, fe[1] + math.cos(rad(fa + k * 18)) * 5.4)
            pen.poly([(fe[0] + k * .9, fe[1]), e1, (fe[0] + k * .9 + .9, fe[1] + .8)], C('#f2efe6'), o=False, sh=False)
    if p.get('flash'):
        mxp = (fe[0] + v[0] * 22, fe[1] + v[1] * 22)
        pen.glow(mxp[0], mxp[1], 8, C('#ffd25a', 210), 4)
        pen.poly([(mxp[0] - 1, mxp[1] - 4.4), (mxp[0] + 9.5, mxp[1]), (mxp[0] - 1, mxp[1] + 4.4), (mxp[0] + 1.8, mxp[1])], C('#fff7c2'), o=False, sh=False)
    if p.get('orb'):
        ox, oy, r, col = p['orb']; pen.glow(fe[0] + ox, fe[1] + oy, r, col)
    if p.get('bfire'):   # fireball charging in the back hand (Jragon's ranged attack)
        r_ = p['bfire']; pen.glow(be[0] + 3, be[1], r_ * 1.9, C('#ff7a1a', 120), 3)
        pen.ell(be[0] + 3, be[1], r_, r_, C('#ff8a1e'), o=False, sh=False); pen.ell(be[0] + 3, be[1], r_ * .62, r_ * .62, C('#ffd25a'), o=False, sh=False); pen.ell(be[0] + 3, be[1], r_ * .3, r_ * .3, C('#fff7c8'), o=False, sh=False)
    if p.get('mfire'):   # flames pouring out of the mouth
        mf = p['mfire'] * 1.3; mx2, my2 = hx_ + 8.6 * hs, hy_ + 6.8 * hs
        pen.glow(mx2 + 4 * mf, my2, 6 + 7 * mf, C('#ff7a1a', 140), 3)
        pen.poly([(mx2, my2 - 3 * mf), (mx2 + 14 * mf, my2 - 1.4 * mf), (mx2 + 9 * mf, my2 + 1), (mx2 + 15 * mf, my2 + 4.4 * mf), (mx2, my2 + 3 * mf)], C('#ff9a22'), o=False, sh=False)
        pen.poly([(mx2, my2 - 1.4 * mf), (mx2 + 8 * mf, my2), (mx2, my2 + 1.8 * mf)], C('#ffe27a'), o=False, sh=False)
    rot = p.get('rot', 0)
    return pen.finish(rot, cx, hipy - 6, p.get('rx', 0), p.get('ry', 0))
