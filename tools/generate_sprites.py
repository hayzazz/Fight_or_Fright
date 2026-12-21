#!/usr/bin/env python3
"""
FIGHT OR FRIGHT - sprite generator
Run:  python3 tools/generate_sprites.py      (needs Pillow)

Writes every PNG sprite sheet into ../sprites plus sprites/layouts.js (frame layout).
Characters are drawn on a 64x64 design grid, supersampled, cel shaded and written out at 2x resolution
(layouts.js stores the design-grid size plus "res": 2 so the game scales them back down).
Files: gfx.py (drawing toolkit) - rig.py (character rig) - poses.py (animation key frames)
       sprites_extra.py (Cronenberg, dragon, drops, lava) - this file (styles, small sprites, backgrounds)
WARNING: running this again overwrites the PNGs and layouts.js, including hand edits.
If you edit PNGs by hand, keep the same grid: one row per animation, one column per frame.
"""
import math, os, sys, json, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gfx import Pen, C, OL, rad, shade, mix, RES, K, light_col, shadow_col
from rig import figure
from poses import pose

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SPR = os.path.join(ROOT, 'sprites')
os.makedirs(SPR, exist_ok=True)
random.seed(7)
LAY = {}


# ---------------------------------------------------------------- styles
JOHN = dict(id='john', stance='hero', skin=C('#f1c9a0'), top=C('#3f7d4a'), bot=C('#6b4a2b'), boot=C('#3a2a1c'), belt=C('#2a1c10'),
            hair='ranger', hat=C('#2f6b3a'), hairc=C('#5a3a1e'), weapon='sword', wa0=140, deco=['quiver', 'bowback', 'buckle', 'blush', 'pouch'], bulk=1.12, smile=True, iris=C('#3a6a8a'), bracer=C('#6b4a2b'))
JANE = dict(id='jane', stance='hero', skin=C('#f4cfa8'), top=C('#ece4d2'), bot=C('#3b5b8c'), boot=C('#5a3320'), belt=C('#2a1c10'), vest=C('#8a4b2a'),
            hair='cowboy', hat=C('#a06c3a'), band=C('#b33a3a'), hairc=C('#c8742a'), weapon='rifle', wa0=150, two=True, deco=['vest', 'scarf', 'buckle', 'blush', 'strap'], bulk=0.95, smile=True, iris=C('#5a8a4a'), strapc=C('#5a3320'))
JONES = dict(id='jones', stance='hero', skin=C('#ecc9a6'), top=C('#3a3a44'), sleeve=C('#33333c'), robe=C('#383842'), trim=C('#9a9aab'), cuffc=C('#8a8a9c'), bot=C('#24242c'), boot=C('#2a1e18'), belt=C('#6a6a7c'),
             hair='wizard', hat=C('#2e2e37'), hatband=C('#8a8a9c'), hairc=C('#cfcfdc'), weapon='wizstaff', wa0=172, deco=['robe', 'blush'], bulk=1.06, armw=5.0, smile=False, iris=C('#4a74c8'), fw=124, yo=18)
JONES_SW = dict(JONES, weapon='mysticsword', wa0=138)
# Jaggy: rough, ragged and clawed. All his rows share one frame size (fw 96, yo 10) so the werewolf form can swap in
JAGGY = dict(id='jaggy', stance='hero', skin=C('#d3a27a'), top=C('#74604a'), sleeve=C('#d3a27a'), bot=C('#463a2d'), boot=C('#2e2418'), belt=C('#8a7452'), ragc=C('#5e4e3b'),
             hair='messy', hairc=C('#2b1f16'), deco=['torn', 'rags', 'clawhands', 'stitch'], bulk=1.1, armw=4.4, iris=C('#6a4a22'), brow=1, mouthopen=.1, fw=96, yo=10, wa0=60)
# Jragon (player): bulky red-skinned demon in rags with a big axe. His own sheet 'jragon' (the old dragon art is now the separate 'dragon_boss' sheet, used only by the Stage 5 boss)
JRAGON = dict(id='jragon', stance='hero', skin=C('#c0392b'), top=C('#b3382a'), sleeve=C('#c0392b'), bot=C('#4a3426'), legc=C('#b83a2c'), boot=C('#3a2a1e'), belt=C('#2a1c14'), ragc=C('#5a4330'),
              hair='horns', hornc=C('#e8dfc6'), eyes='glow', eyecol=C('#ffd23a'), weapon='axe', wa0=150, deco=['muscle', 'rags', 'fangs'],
              bulk=1.55, torso=17, arm=15, leg=14, armw=6.6, legw=6.6, shw=8.4, legsp=4.2, hs=.78, brow=1, mouthopen=.1, fw=116, yo=18, cuffc=C('#5a4330'))
JAGGY_WW = dict(JAGGY, ww=True, stance='beast', skin=C('#7d6a58'), top=C('#5b4b3d'), sleeve=C('#6a5846'), legc=C('#6a5846'), bot=C('#3e342b'), boot=C('#4a3c30'), belt=C('#3e342b'), ragc=C('#3e342b'),
                hair='wolf', fur=C('#6a5846'), eyes='glow', eyecol=C('#ffb020'), deco=['rags', 'clawhands', 'tail'], bulk=1.32, torso=13, arm=13.5, leg=13, armw=5.2, legw=5.8, hs=1.1, mouthopen=.3, run=1, clawc=C('#f6f2e4'))
ZOMBIE = dict(id='zombie', stance='zomb', skin=C('#7aa062'), top=C('#5a5048'), sleeve=C('#7aa062'), bot=C('#3b3f4a'), boot=C('#2b2420'), belt=C('#2a1c10'),
              hair='messy', hairc=C('#2c2a22'), eyes='glow', eyecol=C('#ffe14a'), deco=['stitch', 'torn', 'wound'], mouthopen=.45, brow=1)
RUNNER = dict(ZOMBIE, id='zombie_runner', skin=C('#9bb07a'), top=C('#7a2a2a'), sleeve=C('#9bb07a'), eyecol=C('#ff5a3a'), run=1, mouthopen=.8, swing=40)
ZBOSS = dict(ZOMBIE, id='zombie_boss', skin=C('#5f8a56'), top=C('#3e3a36'), sleeve=C('#5f8a56'), bulk=1.35, armw=5.2, legw=6, deco=['stitch', 'ribs', 'torn'], eyecol=C('#ff3b2a'), mouthopen=.6, bone=C('#cfc6ac'), hs=1.05)
MUMMY = dict(id='mummy', stance='zomb', skin=C('#d6c496'), top=C('#d6c496'), bot=C('#c9b684'), boot=C('#c9b684'), belt=C('#a8946a'), hair='wrap', eyes='slit', eyecol=C('#9bffb0'), deco=['wrap'], swing=26)
PHARAOH = dict(id='pharaoh', stance='norm', skin=C('#bfa070'), top=C('#2f4aa8'), sleeve=C('#bfa070'), bot=C('#e6dba8'), boot=C('#d9ae33'), belt=C('#d9ae33'), hair='nemes', hat=C('#2f4aa8'),
               gold=C('#d9ae33'), eyes='glow', eyecol=C('#7affd2'), weapon='staff', wa0=180, deco=['collar', 'wrap'], swing=22)
PBOSS = dict(PHARAOH, id='pharaoh_boss', bulk=1.3, hat=C('#5a2aa8'), top=C('#5a2aa8'), eyecol=C('#ff7ae6'), armw=5)
SKEL = dict(id='skeleton', stance='norm', skin=C('#e4dccb'), top=C('#2a2430'), sleeve=C('#e4dccb'), bot=C('#e4dccb'), legc=C('#e4dccb'), boot=C('#d3cab6'), belt=C('#5a4a3a'),
            hair='skull', eyes='socket', weapon='rustsword', wa0=150, deco=['ribs'], legw=3.4, armw=3, bone=C('#e4dccb'), swing=32, bulk=.9, joints=True, cuff=False)
WOLF = dict(id='werewolf', stance='beast', skin=C('#7a5434'), top=C('#7a5434'), bot=C('#4a3f50'), boot=C('#5c3e26'), belt=C('#3a2a1c'), hair='wolf', fur=C('#6a4528'),
            eyes='glow', eyecol=C('#ffd23a'), deco=['tail', 'claws'], bulk=1.18, armw=5, legw=5.5, arm=13, mouthopen=.35, hs=1.05, run=1)
WBOSS = dict(WOLF, id='werewolf_boss', skin=C('#4e4a58'), top=C('#4e4a58'), fur=C('#413d4c'), eyecol=C('#ff3a2a'), bulk=1.35, armw=6, legw=6.5, bot=C('#2c2735'))
THRALL = dict(id='thrall', stance='zomb', skin=C('#b0a8c0'), top=C('#74283c'), sleeve=C('#74283c'), bot=C('#2c2430'), boot=C('#1e1822'), belt=C('#1e1822'), hair='hood',
              hat=C('#5a1c2e'), eyes='hollow', deco=['torn'], mouthopen=.3, swing=22)
VAMP = dict(id='vampire', smile=False, brow=1, stance='norm', skin=C('#e6dce2'), top=C('#241a2e'), sleeve=C('#241a2e'), bot=C('#241a2e'), boot=C('#100a14'), belt=C('#7a1428'), vest=C('#7a1428'),
            hair='slick', hairc=C('#120c18'), cape=C('#6a0e2a'), eyes='glow', eyecol=C('#ff2a4a'), deco=['cape', 'fangs', 'vest', 'collar'], gold=C('#7a1428'), swing=28)
VBOSS = dict(VAMP, id='vampire_boss', bulk=1.25, cape=C('#4a0a26'), top=C('#1a1224'), sleeve=C('#1a1224'), armw=5)

ZTHROW = dict(ZOMBIE, id='zombie_thrower', skin=C('#8fa58a'), top=C('#4a5a6a'), sleeve=C('#8fa58a'), bot=C('#5a4a3a'), hairc=C('#6a5a4a'), eyecol=C('#ff9a3a'), holdrock=1, mouthopen=.3)
MGRAB = dict(MUMMY, id='mummy_grabber', skin=C('#c9b684'), top=C('#b08a6a'), bot=C('#a8805a'), boot=C('#a8805a'), eyecol=C('#ff6a6a'), strand=1, deco=['wrap', 'scarf'], scarf=C('#8a2a2a'))
SKARCH = dict(SKEL, id='skeleton_archer', weapon=None, top=C('#2f4a2f'), bow0=0, wa0=90, deco=['ribs', 'scarf'], scarf=C('#3f7d4a'))
IMP = dict(id='imp', stance='beast', skin=C('#c8302a'), top=C('#c8302a'), bot=C('#8a1f24'), boot=C('#5a1216'), belt=C('#5a1216'), hair='horns', hornc=C('#2a1418'), eyes='glow', eyecol=C('#ffe14a'),
           deco=['tail', 'wings', 'fangs', 'claws'], spade=True, wing=C('#7a1a28'), bulk=.95, armw=4, legw=4.5, mouthopen=.4, run=1)
TDEMON = dict(id='demon_trident', stance='norm', skin=C('#a8283a'), top=C('#5a1a28'), sleeve=C('#a8283a'), bot=C('#3a1420'), boot=C('#2a1018'), belt=C('#e0a13a'), hair='horns', hornc=C('#e8dfc6'), eyes='glow', eyecol=C('#ffcf3a'),
              weapon='trident', wa0=170, deco=['tail', 'fangs', 'wings'], spade=True, wing=C('#5a1a28'), orbcol=C('#ff7a2a', 200), swing=26)
STD = [('stand', 4, 5, True), ('walk', 6, 9, True)]
SHEETS = [
    ('john', JOHN, 1.0, [('stand', 4, 5, True), ('walk', 6, 10, True), ('jump', 3, 6, False), ('fall', 3, 4, False), ('melee', 5, 12, False), ('range', 6, 12, False), ('special', 6, 10, False)]),
    ('jane', JANE, 1.0, [('stand', 4, 5, True), ('walk', 6, 10, True), ('jump', 3, 6, False), ('fall', 3, 4, False), ('melee', 5, 12, False), ('range', 4, 12, False), ('special', 6, 10, False)]),
    ('zombie', ZOMBIE, 1.0, STD), ('zombie_runner', RUNNER, 1.0, [('stand', 4, 6, True), ('walk', 6, 14, True)]), ('zombie_boss', ZBOSS, 1.5, STD),
    ('mummy', MUMMY, 1.0, STD), ('pharaoh', PHARAOH, 1.0, STD + [('cast', 5, 8, False)]), ('pharaoh_boss', PBOSS, 1.5, STD + [('cast', 5, 8, False), ('summon', 4, 6, False)]),
    ('skeleton', SKEL, 1.0, [('stand', 4, 5, True), ('walk', 6, 11, True), ('swing', 5, 10, False)]),
    ('skeleton_archer', SKARCH, 1.0, STD + [('shoot', 4, 8, False)]),
    ('zombie_thrower', ZTHROW, 1.0, STD + [('throw', 4, 8, False)]), ('mummy_grabber', MGRAB, 1.0, STD + [('throw', 4, 8, False)]),
    ('imp', IMP, 0.9, [('stand', 4, 6, True), ('walk', 6, 14, True), ('pounce', 5, 8, False)]), ('demon_trident', TDEMON, 1.0, STD + [('cast', 5, 8, False)]),
    ('werewolf', WOLF, 1.0, [('stand', 4, 6, True), ('walk', 6, 14, True), ('pounce', 5, 8, False)]),
    ('werewolf_boss', WBOSS, 1.5, [('stand', 4, 6, True), ('walk', 6, 13, True), ('pounce', 5, 8, False), ('howl', 5, 6, False)]),
    ('thrall', THRALL, 1.0, STD), ('vampire', VAMP, 1.0, STD + [('jump', 3, 6, False), ('suck', 4, 8, True)]),
    ('vampire_boss', VBOSS, 1.5, STD + [('jump', 3, 6, False), ('suck', 4, 8, True), ('summon', 4, 6, False)]),
]

STD = [('stand', 6, 6, True), ('walk', 8, 11, True)]
SHEETS = [
    ('john', JOHN, 1.0, [('stand', 6, 6, True), ('walk', 8, 12, True), ('jump', 3, 6, False), ('fall', 3, 4, False), ('melee', 7, 12, False), ('range', 6, 12, False), ('special', 6, 10, False), ('jmelee', 5, 11, False), ('jrange', 6, 12, False), ('combo', 8, 12, False), ('melee2', 6, 12, False), ('melee3', 8, 10, False)]),
    ('jane', JANE, 1.0, [('stand', 6, 6, True), ('walk', 8, 12, True), ('jump', 3, 6, False), ('fall', 3, 4, False), ('melee', 7, 12, False), ('range', 6, 12, False), ('special', 6, 10, False), ('jmelee', 6, 12, False), ('jrange', 6, 12, False), ('combo', 7, 12, False), ('melee2', 6, 12, False), ('melee3', 8, 10, False)]),
    ('zombie', ZOMBIE, 1.0, STD), ('zombie_runner', RUNNER, 1.0, [('stand', 6, 7, True), ('walk', 8, 16, True)]), ('zombie_boss', ZBOSS, 1.5, STD),
    ('mummy', MUMMY, 1.0, STD), ('pharaoh', PHARAOH, 1.0, STD + [('cast', 6, 8, False)]), ('pharaoh_boss', PBOSS, 1.5, STD + [('cast', 6, 8, False), ('summon', 5, 6, False)]),
    ('skeleton', SKEL, 1.0, [('stand', 6, 6, True), ('walk', 8, 13, True), ('swing', 5, 10, False)]),
    ('skeleton_archer', SKARCH, 1.0, STD + [('shoot', 5, 8, False)]),
    ('zombie_thrower', ZTHROW, 1.0, STD + [('throw', 5, 8, False)]), ('mummy_grabber', MGRAB, 1.0, STD + [('throw', 5, 8, False)]),
    ('imp', IMP, 0.9, [('stand', 6, 7, True), ('walk', 8, 16, True), ('pounce', 5, 8, False)]), ('demon_trident', TDEMON, 1.0, STD + [('cast', 6, 8, False)]),
    ('werewolf', WOLF, 1.0, [('stand', 6, 7, True), ('walk', 8, 16, True), ('pounce', 5, 8, False)]),
    ('werewolf_boss', WBOSS, 1.5, [('stand', 6, 7, True), ('walk', 8, 15, True), ('pounce', 5, 8, False), ('howl', 6, 6, False)]),
    ('thrall', THRALL, 1.0, STD), ('vampire', VAMP, 1.0, STD + [('jump', 3, 6, False), ('suck', 4, 8, True)]),
    ('vampire_boss', VBOSS, 1.5, STD + [('jump', 3, 6, False), ('suck', 4, 8, True), ('summon', 5, 6, False)]),
]


def reg(name, sheet, fw, fh, ax, ay, anims):
    sheet.save(os.path.join(SPR, name + '.png'))
    LAY[name] = dict(src='sprites/%s.png' % name, fw=fw, fh=fh, ax=ax, ay=ay, res=RES, anims={a: dict(row=r, frames=n, fps=fps, loop=lp) for r, (a, n, fps, lp) in enumerate(anims)})


def make_char(name, st, S, anims):
    W = int(round(st.get('fw', 80) * S)); H = int(round(64 * S)); cols = max(a[1] for a in anims)
    sheet = Image.new('RGBA', (cols * W * RES, len(anims) * H * RES), (0, 0, 0, 0))
    for r, (a, n, fps, lp) in enumerate(anims):
        for i in range(n): sheet.paste(figure(st, pose(st, a, i, n), S), (i * W * RES, r * H * RES))
    reg(name, sheet, W, H, W // 2, int(58 * S), anims)


def make_char_rows(name, S, rows):
    """rows = [(anim, frames, fps, loop, style, pose_anim)] - lets one sheet mix styles (Jones: staff rows + spell-sword rows)."""
    st0 = rows[0][4]; st0 = st0(0, 1) if callable(st0) else st0; W = int(round(st0.get('fw', 80) * S)); H = int(round((64 + st0.get('yo', 0)) * S)); cols = max(r[1] for r in rows)
    sheet = Image.new('RGBA', (cols * W * RES, len(rows) * H * RES), (0, 0, 0, 0))
    for r, (a, n, fps, lp, st, pa) in enumerate(rows):
        for i in range(n):
            st_ = st(i, n) if callable(st) else st   # a row may switch style part-way (Jaggy's transformation)
            sheet.paste(figure(st_, pose(st_, pa, i, n), S), (i * W * RES, r * H * RES))
    reg(name, sheet, W, H, W // 2, int(round((58 + st0.get('yo', 0)) * S)), [(a, n, fps, lp) for a, n, fps, lp, _, _ in rows])


def make_frames(name, fw, fh, ax, ay, rows, drawfn):
    """drawfn(im, anim, i, n) draws into a (fw*RES x fh*RES) RGBA image, usually via Pen(fw, fh) -> im.alpha_composite(pen.img)"""
    cols = max(r[1] for r in rows); R = RES
    sheet = Image.new('RGBA', (cols * fw * R, len(rows) * fh * R), (0, 0, 0, 0))
    for r, (a, n, fps, lp) in enumerate(rows):
        for i in range(n):
            im = Image.new('RGBA', (fw * R, fh * R), (0, 0, 0, 0)); drawfn(im, a, i, n); sheet.paste(im, (i * fw * R, r * fh * R))
    reg(name, sheet, fw, fh, ax, ay, rows)


# ---------------------------------------------------------------- small sprites
def crescent(pen, cx, cy, R, a0, a1, wmax, cols, steps=18):
    """tapered swoosh along an arc. cols = [(blur, scale, rgba), ...] drawn back to front."""
    u = pen.u
    for blur, sc, col in cols:
        lay = Image.new('RGBA', pen.big.size, (0, 0, 0, 0)); dd = ImageDraw.Draw(lay)
        outer, inner = [], []
        for k in range(steps + 1):
            t = k / steps; ang = rad(a0 + (a1 - a0) * t); w = wmax * sc * math.sin(math.pi * min(1, .12 + t * .88)) ** .8
            outer.append(((cx + math.cos(ang) * (R + w * .5)) * u, (cy + math.sin(ang) * (R + w * .5)) * u)); inner.append(((cx + math.cos(ang) * (R - w * .5)) * u, (cy + math.sin(ang) * (R - w * .5)) * u))
        dd.polygon(outer + inner[::-1], fill=col)
        if blur: lay = lay.filter(ImageFilter.GaussianBlur(blur * u))
        pen.big = Image.alpha_composite(pen.big, lay)
    pen.d = ImageDraw.Draw(pen.big)


def _arc_fx(im, i, n, R, cols, wmax):
    pen = Pen(64, 64); cx, cy = 32 - R * .55, 32
    end = -80 + 160 * (i + 1) / n; start = max(-80, end - 100); fade = [1, 1, .8, .5, .3][min(i, 4)]
    crescent(pen, cx, cy, R, start, end, wmax, [(b, s, c[:3] + (int(c[3] * fade),)) for b, s, c in cols])
    im.alpha_composite(pen.img)
def d_slash(im, a, i, n):
    _arc_fx(im, i, n, 29, [(2.4, 1.5, (120, 190, 255, 130)), (.8, 1.0, (205, 232, 255, 220)), (0, .5, (255, 255, 255, 255))], 11)
def d_slash_rifle(im, a, i, n):
    _arc_fx(im, i, n, 23, [(2.2, 1.5, (255, 140, 60, 140)), (.7, 1.0, (255, 205, 130, 230)), (0, .5, (255, 250, 232, 255))], 9)


def d_slash_staff(im, a, i, n):
    _arc_fx(im, i, n, 26, [(2.2, 1.5, (130, 170, 255, 140)), (.7, 1.0, (200, 226, 255, 230)), (0, .5, (255, 255, 255, 255))], 10)
def d_slash_mage(im, a, i, n):
    _arc_fx(im, i, n, 29, [(2.8, 1.6, (120, 90, 255, 150)), (1.0, 1.05, (160, 220, 255, 235)), (0, .5, (255, 255, 255, 255))], 12)


def d_bolt(im, a, i, n):
    pen = Pen(40, 20); ph = i / n * 2 * math.pi; r = 4.6 + .5 * math.sin(ph)
    pen.glow(28, 10, r + 6, C('#5ab8ff', 150), 4)
    pen.poly([(3, 10), (22, 4.6 + .6 * math.sin(ph)), (22, 15.4 - .6 * math.sin(ph))], C('#3a8cff', 130), o=False, sh=False)
    pen.poly([(9, 10), (23, 6.4), (23, 13.6)], C('#7ad0ff', 170), o=False, sh=False)
    pen.ell(28, 10, r, r * .92, C('#9ae0ff'), o=False, sh=False); pen.ell(28.6, 9.6, r * .58, r * .52, C('#f2fdff'), o=False, sh=False)
    for k in range(3):
        ang = ph + k * 2.1; pen.ell(20 - k * 4 + math.cos(ang) * 1.2, 10 + math.sin(ang) * 3.4 * (k + 1) / 2, .9, .9, C('#d8f6ff', 220), o=False, sh=False)
    im.alpha_composite(pen.img)


def d_fireball_big(im, a, i, n):
    pen = Pen(96, 64); ph = i / n * 2 * math.pi; cx, cy = 68, 32
    pen.glow(cx - 4, cy, 34, C('#ff5a1a', 120), 5)
    for k in range(7):   # flame tongues streaming back
        L = 30 + 8 * math.sin(ph * 2 + k * 1.7) + k * 2; y0 = cy + (k - 3) * 4.4; w = 8 - abs(k - 3) * 1.2
        pen.poly([(cx - 8, y0 - w * .6), (cx - 8 - L, y0 + math.sin(ph + k) * 3), (cx - 8, y0 + w * .6)], [C('#ff3a10', 190), C('#ff6a18', 200), C('#ff9a2a', 210), C('#ffc040', 220), C('#ff9a2a', 210), C('#ff6a18', 200), C('#ff3a10', 190)][k], o=False, sh=False)
    R = 15 + math.sin(ph) * .8
    pen.ell(cx, cy, R, R, C('#ff7a1a'), o=False); pen.ell(cx + 1, cy, R * .74, R * .74, C('#ffb02e'), o=False); pen.ell(cx + 2, cy - .5, R * .46, R * .46, C('#ffe27a'), o=False); pen.ell(cx + 3, cy - 1, R * .2, R * .2, C('#fffbe6'), o=False)
    random.seed(i + 40)
    for _ in range(9):
        x = cx - random.uniform(10, 58); y = cy + random.uniform(-16, 16); pen.ell(x, y, 1.3, 1.3, C('#ffd85a', 230), o=False, sh=False)
    im.alpha_composite(pen.img)


def d_mana(im, a, i, n):
    pen = Pen(28, 28); k = [1.0, 1.12][i]; cx, cy = 14, 15
    pen.glow(cx, cy, 11 * k, C('#5ab8ff', 170), 4)
    pen.poly([(cx, cy - 8.4 * k), (cx + 5.4 * k, cy), (cx, cy + 8.4 * k), (cx - 5.4 * k, cy)], C('#4aa8ff'))
    pen.poly([(cx, cy - 8.4 * k), (cx + 5.4 * k, cy), (cx, cy)], C('#9ae0ff'), o=False, sh=False)
    pen.poly([(cx, cy - 6 * k), (cx + 2.4 * k, cy), (cx, cy + 5 * k), (cx - 2.4 * k, cy)], C('#e8fbff'), o=False, sh=False)
    for q in (0, 1):
        a_ = q * math.pi / 2; L = 11.5 * k; px, py = -math.sin(a_) * 1.1, math.cos(a_) * 1.1
        pen.poly([(cx + px, cy + py), (cx + math.cos(a_) * L, cy + math.sin(a_) * L), (cx - px, cy - py), (cx - math.cos(a_) * L, cy - math.sin(a_) * L)], C('#f4fcff', 235), o=False, sh=False)
    im.alpha_composite(pen.img)


def d_blood(im, a, i, n):
    pen = Pen(28, 28); k = [1.0, 1.06][i]; cx = 14
    pen.line((10, 9), (12, 3), 1.6, C('#9a9aa8')); pen.line((18, 9), (16, 3), 1.6, C('#9a9aa8')); pen.line((12, 3), (16, 3), 1.6, C('#9a9aa8'))   # hanger loop
    pen.rect(5.5, 8, 22.5, 25, C('#8a1424'), r=4.5)                                                                                                        # the bag
    pen.rect(7.5, 14 - k, 20.5, 23.5, C('#c4162c'), r=3.5, o=False)                                                                                       # blood level
    pen.rect(7.5, 10, 11, 21, C('#f06a7a', 170), o=False, sh=False)                                                                                       # highlight
    pen.rect(11.5, 15.5, 19, 21.5, C('#f4eee0'), r=1, sh=False)                                                                                            # label
    pen.rect(14.2, 16.4, 16.2, 20.6, C('#c4162c'), o=False, sh=False); pen.rect(12.4, 18.2, 18, 19.2, C('#c4162c'), o=False, sh=False)                      # cross
    pen.rect(12, 24.2, 16, 26.5, C('#9a9aa8'), r=.8)                                                                                                       # spout
    pen.ell(14, 27.4 + (k - 1) * 8, 1.1, 1.5 + (k - 1) * 4, C('#d8203a'), o=False, sh=False)                                                               # drip
    im.alpha_composite(pen.img)


def d_arrow(im, a, i, n):
    pen = Pen(32, 12)
    pen.line((3, 6), (24, 6), 1.5, OL); pen.line((3, 6), (24, 6), 1.0, C('#d8cfb8'))
    pen.poly([(24, 2.6), (31, 6), (24, 9.4), (26, 6)], C('#dfe6ee'))
    pen.line((25, 4.4), (29, 5.8), .5, C('#ffffff'))
    for q in (-1, 1): pen.poly([(1, 6), (5.4, 6 + q * 3.6), (7.6, 6 + q * 3.2), (5, 6)], C('#c63a3a'), sh=False)
    pen.line((8, 6), (9.4, 6), .8, C('#8a2a2a'))
    im.alpha_composite(pen.img)
def d_bullet(im, a, i, n):
    pen = Pen(16, 8); pen.glow(10, 4, 4.4, C('#ffc83a', 130), 3)
    pen.poly([(1, 4), (6, 2.6), (6, 5.4)], C('#ffb43a', 160), o=False, sh=False)
    pen.ell(9, 4, 3.4, 2.2, C('#ffe27a')); pen.ell(9.6, 3.4, 1.4, .7, C('#fffbe0'), o=False, sh=False)
    im.alpha_composite(pen.img)
def d_orb(im, a, i, n):
    pen = Pen(24, 24); r = 7.6 + .9 * math.sin(i / n * 2 * math.pi)
    pen.glow(12, 12, r + 4.5, C('#ffb23a', 150), 5); pen.ell(12, 12, r - 2.6, r - 2.6, C('#ffe39a'), sh=False); pen.ell(12, 12, r - 5, r - 5, C('#fff7d8'), o=False, sh=False)
    for k in range(3):
        ang = i / n * 6.28 + k * 2.09; pen.ell(12 + math.cos(ang) * (r - .5), 12 + math.sin(ang) * (r - .5), 1.1, 1.1, C('#ffffff'), o=False, sh=False)
    im.alpha_composite(pen.img)


def d_bat(im, a, i, n):
    pen = Pen(48, 36); ph = i / n * 2 * math.pi; w = 11 * math.sin(ph); bob = -1.2 * math.cos(ph)
    BD, BM, BL = C('#2e1c3a'), C('#4a3260'), C('#6a4a82')
    def wing(sx):
        r0 = (24 + sx * 3, 18 + bob); tip = (24 + sx * 22, 14 - w * .9 + bob)
        pts = [r0, (24 + sx * 12, 8 - w + bob), tip, (24 + sx * 18, 20 - w * .3 + bob), (24 + sx * 14, 17 + bob * .3 + w * .1), (24 + sx * 10, 23 + bob), (24 + sx * 6, 19 + bob)]
        pen.poly(pts, BD)
        for q in (pts[1], pts[2]): pen.line(r0, q, .9, BL)
        pen.line(r0, (24 + sx * 16, 12 - w * .6 + bob), .8, BL)
        pen.line(r0, (24 + sx * 17, 21 - w * .2 + bob), .8, BL)
    wing(-1)
    pen.ell(24, 20 + bob, 5.6, 6.6, BM); pen.ell(24.6, 22 + bob, 3.2, 4, BL, o=False)
    pen.poly([(19.6, 12 + bob), (20.4, 4 + bob), (23.4, 11 + bob)], BM); pen.poly([(25, 11 + bob), (28, 4 + bob), (29, 12 + bob)], BM)
    pen.poly([(20.8, 11 + bob), (21, 6.4 + bob), (22.6, 10.6 + bob)], C('#c0607a'), o=False, sh=False)
    pen.ell(24, 14 + bob, 5.4, 4.9, BM)
    wing(1)
    pen.glow(21.6, 14 + bob, 2.8, C('#ff3a4a', 130), 3); pen.glow(27, 14 + bob, 2.8, C('#ff3a4a', 130), 3)
    pen.ell(21.6, 14 + bob, 1.2, 1.4, C('#ff4a5a'), o=False, sh=False); pen.ell(27, 14 + bob, 1.2, 1.4, C('#ff4a5a'), o=False, sh=False)
    pen.ell(24.3, 16.6 + bob, 1, .8, C('#1a0e22'), o=False, sh=False)
    pen.poly([(22.4, 17.4 + bob), (23.1, 17.4 + bob), (22.7, 19.6 + bob)], C('#fff'), o=False, sh=False); pen.poly([(25.4, 17.4 + bob), (26.1, 17.4 + bob), (25.8, 19.6 + bob)], C('#fff'), o=False, sh=False)
    im.alpha_composite(pen.img)


def d_dog(im, a, i, n):
    from rig import ik
    pen = Pen(72, 44); bite = (a == 'bite'); ph = i / n * 2 * math.pi
    FUR, FUR2, BELLY = C('#cf9448'), C('#b3772f'), C('#f2dcae')
    if bite:
        lunge = [-2, 3, 6, 2][i]; hf = [-3, 5, 9, 3][i]; op = [.75, 1.0, .12, .1][i]; ear = [-2, -5, -6, -3][i]; bob = [1.5, -1.5, -1, 0][i]; tail = [-1, 1, 1, 0][i]
        legph = [(.4, 2.4, 1.4, 3.6), (1.0, 3.2, .2, 2.6), (1.5, 3.6, .6, 3.0), (.5, 2.5, 1.3, 3.5)][i]
    else:
        lunge = 0; hf = 0; op = .08; ear = -1.5 * math.sin(ph + 1); bob = -1.4 * abs(math.sin(ph)); tail = math.sin(ph * 2)
        legph = (ph, ph + .5, ph + math.pi, ph + math.pi + .5)
    def leg(hx, hy, phi, col, front):
        k = 1.3 if bite else 1
        fx = hx + 7 * math.sin(phi * k) + (lunge * (.6 if front else .2) if bite else 0); fy = 40 - (3.4 if bite else 4.2) * max(0, math.cos(phi * k))
        kn = ik((hx, hy), (fx, fy - 1), 6, 6, prefer=(-1, .3) if front else (1, .3))
        pen.chain([(hx, hy), kn, (fx, fy - 1.2)], [4.4, 3.0], col); pen.ell(fx + 1.2, fy, 3.0, 2.0, shade(col, .85))
    bx = 28 + lunge * .5; by = 27 + bob
    leg(bx - 9, by + 1, legph[0] + math.pi * .9, shade(FUR2, .85), False); leg(bx + 8, by + 1, legph[1] + math.pi * .9, shade(FUR2, .85), True)
    t0 = (bx - 13, by - 2); t1 = (t0[0] - 5, t0[1] - 5 + tail * 1.5); t2 = (t1[0] - 2.5 + tail * 2, t1[1] - 5.5)
    pen.chain([t0, t1, t2], [3.6, 2.8], FUR2); pen.ell(t2[0], t2[1], 1.9, 2.4, BELLY)
    pen.ell(bx, by, 15, 7.6, FUR); pen.ell(bx + 1, by + 3.6, 11.5, 4, BELLY, o=False)
    pen.poly([(bx - 6, by - 6.6), (bx + 8, by - 7), (bx + 2, by - 3)], FUR2, o=False, sh=False)
    leg(bx - 10, by + 2, legph[2], FUR, False); leg(bx + 9, by + 2, legph[3], FUR, True)
    hx = bx + 15 + hf; hy = by - 8 + (hf * -.15)
    pen.rect(bx + 8, by - 8.5, bx + 15 + hf * .4, by + .5, FUR, r=3, sh=False)
    pen.limb((bx + 9.6 + hf * .15, by - 6.6), (bx + 11.6 + hf * .2, by + .2), 2.3, C('#b3282c'), sh=False); pen.ell(bx + 11.4 + hf * .2, by + 1.6, 1.4, 1.4, C('#e8c04a'))
    # mouth: dark interior + a hinged lower jaw
    th = op * 34; hxj, hyj = hx + 3.4, hy + 3.2; ct, st_ = math.cos(rad(th)), math.sin(rad(th))
    R = lambda x, y: (hxj + x * ct - y * st_, hyj + x * st_ + y * ct)
    if op > .3:
        pen.poly([(hxj, hyj - 1), (hx + 11.8, hy + 2.8), R(9.6, -.2), (hxj, hyj + 1)], C('#4a1218'), o=False, sh=False)
    pen.poly([R(-1, -1.5), R(9.4, -1.2), R(10.2, .6), R(9.4, 2.2), R(-1, 2.6)], shade(FUR2, .95))
    if op > .3:
        pen.poly([R(2, -1.3), R(8.4, -1.2), R(7.2, -3.2)], C('#ffffff'), o=False, sh=False); pen.poly([R(5, -1.2), R(9, -1.1), R(8, -3.2)], C('#ffffff'), o=False, sh=False)
        pen.ell(*R(5.4, -.6), 2.6, 1.0, C('#e8607a'), o=False, sh=False)
    pen.ell(hx, hy, 8.2, 7.4, FUR)
    pen.rect(hx + 2.6, hy - 1.4, hx + 12.6, hy + 2.8, FUR, r=2.2)
    pen.rect(hx + 3.6, hy + .8, hx + 12.2, hy + 2.8, BELLY, r=1.6, o=False, sh=False)
    if op > .3:
        for k in range(3): pen.poly([(hx + 6 + k * 2.2, hy + 2.7), (hx + 7.2 + k * 2.2, hy + 2.7), (hx + 6.6 + k * 2.2, hy + 4.6)], C('#ffffff'), o=False, sh=False)
    pen.ell(hx + 12.4, hy - .2, 1.8, 1.5, C('#1a1216'), o=False, sh=False); pen.ell(hx + 12.0, hy - .7, .5, .4, C('#ffffff'), o=False, sh=False)
    pen.ell(hx + 3, hy - 2.6, 2.1, 2.5, C('#1a1216'), o=False, sh=False); pen.ell(hx + 2.5, hy - 3.2, .8, .8, C('#ffffff'), o=False, sh=False)
    if bite and i in (1, 2): pen.line((hx - .5, hy - 5.6), (hx + 5.6, hy - 4.6), 1.2, OL)
    pen.poly([(hx - 5, hy - 4.4), (hx - 6.4 + ear * .3, hy - 12.6 + ear * .2), (hx - 3, hy - 7.6), (hx + 1.8, hy - 6.4)], FUR2)
    pen.poly([(hx - 3.8, hy - 5.4), (hx - 5 + ear * .3, hy - 10.4 + ear * .2), (hx - 2.6, hy - 7), (hx, hy - 6.4)], C('#e29a8a'), o=False, sh=False)
    pen.poly([(hx - 7.6, hy - 2), (hx - 12.4, hy + 1 + ear * .1), (hx - 7, hy + 3.4)], FUR2)
    im.alpha_composite(pen.img)


def d_spark(im, a, i, n):
    pen = Pen(32, 32); r = [6, 11, 14, 15][i]; al = [255, 245, 200, 120][i]
    pen.glow(16, 16, r + 2, C('#ffb23a', int(al * .55)), 4)
    for k in range(8):
        ang = k * math.pi / 4 + .2; rr = r if k % 2 == 0 else r * .55
        pen.poly([(16 + math.cos(ang + .22) * 1.6, 16 + math.sin(ang + .22) * 1.6), (16 + math.cos(ang) * rr, 16 + math.sin(ang) * rr), (16 + math.cos(ang - .22) * 1.6, 16 + math.sin(ang - .22) * 1.6)], (255, 236 - i * 20, 150 - i * 20, al), o=False, sh=False)
    pen.ell(16, 16, max(1.2, r / 3.4), max(1.2, r / 3.4), (255, 255, 255, al), o=False, sh=False)
    im.alpha_composite(pen.img)


def d_poof(im, a, i, n):
    random.seed(i + 3); pen = Pen(48, 48); r = 7 + i * 4.4; al = [225, 195, 135, 65][i]
    for _ in range(9):
        x = 24 + random.uniform(-r, r); y = 26 + random.uniform(-r / 2, r / 2); q = random.uniform(5, 9)
        pen.soft(x, y, q, q * .9, (96, 52, 140, al), 1.6)
    for _ in range(5):
        x = 24 + random.uniform(-r, r) * .8; y = 24 + random.uniform(-r / 2, r / 2); q = random.uniform(3, 5)
        pen.soft(x, y, q, q, (170, 120, 215, int(al * .8)), 1.2)
    im.alpha_composite(pen.img)


# ---------------------------------------------------------------- backgrounds
# three layers per stage, all tile every 960 px and scroll at different speeds in the game:
#   bg_far_N    sky and distant scenery (opaque, scrolls slowest)
#   bg_mid_N    nearer scenery with transparency (trees, fences, pillars ...)
#   bg_ground_N the floor the characters walk on (scrolls with the camera)
def vgrad(img, y0, y1, c0, c1):
    d = ImageDraw.Draw(img)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1); d.line([(0, y), (img.width, y)], fill=tuple(int(c0[k] + (c1[k] - c0[k]) * t) for k in range(3)) + (255,))
def glow_img(img, cx, cy, r, col, steps=10):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    for k in range(steps): rr = r * (1 - k / steps); ld.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=col[:3] + (int(col[3] * (k + 1) / steps),))
    return Image.alpha_composite(img, lay.filter(ImageFilter.GaussianBlur(r / 14)))
def over(img, drawfn, blur=0):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); drawfn(ImageDraw.Draw(lay))
    if blur: lay = lay.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(img, lay)
def wrapd(fn, x, W=960):
    for dx in (-W, 0, W): fn(x + dx)
def stars(img, n, col=(210, 210, 240), ymax=200):
    d = ImageDraw.Draw(img)
    for _ in range(n):
        x = random.randrange(960); y = random.randrange(0, ymax); b = random.choice((150, 200, 255)); d.point((x, y), fill=(col[0] * b // 255, col[1] * b // 255, col[2] * b // 255, 255))
        if random.random() < .15: d.point((x + 1, y), fill=col + (255,)); d.point((x, y + 1), fill=col + (255,))
def hills(d, base, amp, k, ph, col, h=300):
    pts = [(x, base + amp * math.sin(2 * math.pi * k * x / 960 + ph) + .4 * amp * math.sin(2 * math.pi * (k * 2 + 1) * x / 960 + ph * 2)) for x in range(0, 961, 8)]
    d.polygon(pts + [(960, h), (0, h)], fill=col)
def mist(im, ys, a=22, col=(190, 190, 225), h=300):
    return over(im, lambda dd: [dd.ellipse([x - 110, y - 22, x + 110, y + 22], fill=col + (a,)) for y in ys for x in range(-60, 1100, 150)], blur=8)

# ---------- stage 1: graveyard
def far_1():
    random.seed(101); im = Image.new('RGBA', (960, 300)); vgrad(im, 0, 300, (8, 6, 24), (72, 40, 88)); stars(im, 110)
    im = glow_img(im, 740, 82, 110, (210, 210, 255, 70)); d = ImageDraw.Draw(im)
    d.ellipse([706, 48, 774, 116], fill=(228, 228, 208, 255)); d.ellipse([722, 64, 735, 77], fill=(205, 205, 185, 255)); d.ellipse([748, 88, 760, 99], fill=(205, 205, 185, 255)); d.ellipse([738, 56, 744, 62], fill=(210, 210, 190, 255))
    d.arc([706, 48, 774, 116], 120, 250, fill=(190, 190, 172, 255), width=3)
    im = over(im, lambda dd: [dd.ellipse([x - 90, y - 7, x + 90, y + 7], fill=(34, 24, 56, 120)) for x, y in ((600, 70), (860, 108), (300, 56), (120, 96))], blur=2); d = ImageDraw.Draw(im)
    hills(d, 238, 16, 2, 0, (44, 28, 62, 255)); hills(d, 262, 13, 3, 1.4, (32, 20, 48, 255))
    for x, w, h in ((190, 36, 60), (640, 44, 70)):         # distant chapel + crypt
        d.rectangle([x - w // 2, 250 - h, x + w // 2, 262], fill=(26, 18, 40, 255)); d.polygon([(x - w // 2 - 3, 250 - h), (x, 250 - h - 24), (x + w // 2 + 3, 250 - h)], fill=(26, 18, 40, 255))
        d.rectangle([x - 3, 250 - h + 10, x + 3, 250 - h + 22], fill=(210, 190, 90, 255)); d.rectangle([x - 1, 250 - h - 34, x + 1, 250 - h - 22], fill=(26, 18, 40, 255)); d.rectangle([x - 5, 250 - h - 30, x + 5, 250 - h - 28], fill=(26, 18, 40, 255))
    sil = (22, 14, 36, 255)
    for x in range(40, 960, 96):
        x += random.randint(-16, 16); h = random.randint(50, 90)
        d.polygon([(x - 3, 280), (x + 3, 280), (x + 1, 280 - h), (x - 1, 280 - h)], fill=sil)
        for k in range(3): yy = 280 - h + k * 14; dx = random.choice((-1, 1)) * random.randint(10, 20); d.line([x, yy + 12, x + dx, yy - 2], fill=sil, width=2)
    return mist(im, (252, 276), 26)
def mid_1():
    random.seed(111); im = Image.new('RGBA', (960, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im); sil = (17, 12, 27, 255); rim = (46, 36, 66, 255)
    def tree(x, h):
        d.polygon([(x - 8, 300), (x + 8, 300), (x + 4, 300 - h), (x - 3, 300 - h)], fill=sil); d.line([x - 5, 300, x - 2, 300 - h + 6], fill=rim, width=1)
        for k in range(6):
            y = 300 - h + k * (h / 7); dx = (-1 if k % 2 else 1) * random.randint(22, 44); d.line([x, y + 22, x + dx, y - 4], fill=sil, width=4); d.line([x + dx, y - 4, x + dx * 1.35, y - 24], fill=sil, width=3); d.line([x + dx * .8, y + 1, x + dx * 1.1, y + 12], fill=sil, width=2)
    for x in (70, 270, 450, 610, 790): wrapd(lambda xx, h=random.randint(150, 215): tree(xx, h), x + random.randint(-20, 20))
    def stone(x, w, h, kind):
        c = (36, 31, 50, 255)
        if kind == 0: d.rounded_rectangle([x, 300 - h, x + w, 300], radius=w // 2, fill=c); d.rounded_rectangle([x + 2, 300 - h + 2, x + 4, 300 - h * .5], radius=1, fill=(62, 56, 82, 255))
        elif kind == 1: d.rectangle([x + w // 2 - 3, 300 - h, x + w // 2 + 3, 300], fill=c); d.rectangle([x + 1, 300 - h * .7, x + w - 1, 300 - h * .7 + 6], fill=c); d.line([x + w // 2 - 2, 300 - h, x + w // 2 - 2, 300], fill=(62, 56, 82, 255))
        else: d.polygon([(x, 300), (x + 2, 300 - h), (x + w * .5, 300 - h - 6), (x + w, 300 - h + 4), (x + w, 300)], fill=c)
        d.line([x + w // 2, 300 - h * .7, x + w // 2, 300 - h * .4], fill=(18, 14, 28, 255), width=1)
    for x in range(20, 960, 74): wrapd(lambda xx, w=random.randint(18, 28), h=random.randint(26, 50), k=random.choice((0, 0, 1, 2)): stone(xx, w, h, k), x + random.randint(-12, 12))
    for x in range(0, 960, 10): d.rectangle([x, 268, x + 3, 300], fill=sil); d.polygon([(x - 1, 268), (x + 2, 259), (x + 5, 268)], fill=sil); d.line([x + 1, 270, x + 1, 296], fill=(40, 32, 58, 255))
    d.rectangle([0, 276, 960, 279], fill=sil); d.rectangle([0, 292, 960, 295], fill=sil)
    return mist(im, (286,), 40, (170, 170, 210))
def gnd_1():
    random.seed(121); im = Image.new('RGBA', (960, 240)); vgrad(im, 0, 240, (32, 38, 32), (17, 19, 17)); d = ImageDraw.Draw(im)
    for _ in range(60):
        x = random.randrange(960); y = random.randrange(240); rx = random.randint(20, 70); ry = random.randint(5, 14)
        wrapd(lambda xx: [d.ellipse([xx - rx, y - ry, xx + rx, y + ry], fill=(44, 36, 30, 255)), d.ellipse([xx - rx + 3, y - ry, xx + rx - 3, y - ry * .3], fill=(52, 44, 36, 255))], x)
    for _ in range(600): d.point((random.randrange(960), random.randrange(240)), fill=random.choice([(52, 58, 44, 255), (14, 14, 14, 255), (40, 30, 26, 255), (66, 72, 54, 255)]))
    for _ in range(170):
        x = random.randrange(960); y = random.randrange(240); g = random.choice([(58, 86, 52, 255), (74, 104, 60, 255)])
        for k in range(3): d.line([x + k * 2, y, x + k * 2 - 1 + k, y - 5 - k], fill=g, width=1)
    for _ in range(10):
        x = random.randrange(60, 900); y = random.randrange(30, 220); d.ellipse([x, y, x + 10, y + 5], fill=(190, 184, 164, 255), outline=OL); d.line([x + 10, y + 2, x + 20, y - 3], fill=(190, 184, 164, 255), width=3)
    d.rectangle([0, 0, 960, 5], fill=(12, 12, 16, 255)); return im

# ---------- stage 2: desert
def far_2():
    random.seed(202); im = Image.new('RGBA', (960, 300)); vgrad(im, 0, 300, (8, 8, 28), (126, 64, 76)); stars(im, 90, ymax=150)
    im = glow_img(im, 200, 132, 150, (255, 200, 160, 70)); d = ImageDraw.Draw(im); d.ellipse([140, 72, 260, 192], fill=(240, 208, 172, 255)); d.ellipse([160, 90, 214, 140], fill=(246, 222, 190, 255))
    d.arc([140, 72, 260, 192], 100, 220, fill=(214, 176, 140, 255), width=4)
    for px, w in ((560, 210), (770, 130), (430, 90)):
        d.polygon([(px - w // 2, 300), (px, 300 - w * .72), (px + w // 2, 300)], fill=(62, 36, 54, 255)); d.polygon([(px, 300 - w * .72), (px + w // 2, 300), (px + 4, 300)], fill=(42, 26, 42, 255))
        for k in range(1, 6): d.line([px - w // 2 + k * w * .09, 300 - k * w * .12, px + w // 2 - k * w * .09, 300 - k * w * .12], fill=(52, 32, 48, 255))
    hills(d, 262, 22, 2, 0, (78, 44, 58, 255)); hills(d, 284, 16, 3, 1.3, (56, 32, 46, 255))
    im = over(im, lambda dd: [dd.ellipse([x - 140, 270, x + 140, 330], fill=(230, 160, 130, 30)) for x in range(0, 1100, 220)], blur=6)
    return im
def mid_2():
    random.seed(212); im = Image.new('RGBA', (960, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im); sil = (30, 18, 32, 255); lit = (112, 66, 72, 255)
    hills(d, 276, 12, 2, .6, (92, 58, 62, 255)); hills(d, 292, 8, 4, 2.2, (70, 44, 50, 255))
    def column(x, h, broken):
        d.rectangle([x - 10, 300 - h, x + 10, 300], fill=(104, 78, 78, 255)); d.rectangle([x - 10, 300 - h, x - 6, 300], fill=(132, 100, 96, 255)); d.rectangle([x + 5, 300 - h, x + 10, 300], fill=(74, 52, 56, 255))
        for k in range(1, 4): d.line([x - 10, 300 - h + k * h / 4, x + 10, 300 - h + k * h / 4], fill=(70, 48, 52, 255))
        d.rectangle([x - 14, 296, x + 14, 304], fill=(86, 62, 64, 255))
        if broken: d.polygon([(x - 10, 300 - h), (x - 3, 300 - h - 8), (x + 2, 300 - h - 2), (x + 10, 300 - h - 10), (x + 10, 300 - h)], fill=(104, 78, 78, 255))
        else: d.rectangle([x - 15, 300 - h - 8, x + 15, 300 - h], fill=(112, 84, 82, 255)); d.rectangle([x - 15, 300 - h - 8, x + 15, 300 - h - 6], fill=(140, 108, 100, 255))
    for x, h, b in ((120, 120, 0), (180, 78, 1), (520, 140, 0), (860, 92, 1)): wrapd(lambda xx, h=h, b=b: column(xx, h, b), x)
    def cactus(x, h):
        d.rounded_rectangle([x - 5, 300 - h, x + 5, 300], radius=5, fill=(36, 52, 40, 255)); d.rounded_rectangle([x + 4, 300 - h * .7, x + 16, 300 - h * .62], radius=3, fill=(36, 52, 40, 255)); d.rounded_rectangle([x + 12, 300 - h * .9, x + 18, 300 - h * .62], radius=3, fill=(36, 52, 40, 255))
        d.rounded_rectangle([x - 16, 300 - h * .55, x - 4, 300 - h * .47], radius=3, fill=(36, 52, 40, 255)); d.rounded_rectangle([x - 16, 300 - h * .8, x - 10, 300 - h * .47], radius=3, fill=(36, 52, 40, 255)); d.line([x - 2, 300 - h + 4, x - 2, 296], fill=(70, 96, 66, 255))
    for x in (330, 690): wrapd(lambda xx, h=random.randint(60, 84): cactus(xx, h), x)
    def deadtree(x):
        d.polygon([(x - 3, 300), (x + 3, 300), (x + 1, 240), (x - 1, 240)], fill=sil)
        for dx, y0, y1 in ((-22, 262, 238), (20, 252, 228), (-12, 244, 218)): d.line([x, y0, x + dx, y1], fill=sil, width=3)
    wrapd(deadtree, 440); wrapd(deadtree, 760)
    return mist(im, (290,), 40, (230, 170, 140))
def gnd_2():
    random.seed(222); im = Image.new('RGBA', (960, 240)); vgrad(im, 0, 240, (104, 78, 58), (58, 42, 42)); d = ImageDraw.Draw(im)
    for _ in range(80):
        x = random.randrange(960); y = random.randrange(6, 240); L = random.randint(30, 110)
        wrapd(lambda xx: [d.arc([xx, y, xx + L, y + 10], 190, 350, fill=(136, 104, 74, 255), width=1), d.arc([xx, y + 2, xx + L, y + 12], 190, 350, fill=(70, 52, 44, 255), width=1)], x)
    for _ in range(900): d.point((random.randrange(960), random.randrange(240)), fill=random.choice([(70, 52, 44, 255), (122, 94, 68, 255), (148, 114, 80, 255)]))
    for _ in range(12):
        x = random.randrange(40, 920); y = random.randrange(20, 220); d.ellipse([x, y, x + 14, y + 6], fill=(88, 74, 66, 255), outline=OL); d.ellipse([x + 2, y + 1, x + 8, y + 3], fill=(116, 100, 90, 255))
    for _ in range(7):
        x = random.randrange(40, 900); y = random.randrange(20, 220); d.line([x, y, x + 18, y + 2], fill=(214, 204, 180, 255), width=2); d.ellipse([x - 3, y - 2, x + 2, y + 3], fill=(214, 204, 180, 255)); d.ellipse([x + 16, y - 1, x + 21, y + 4], fill=(214, 204, 180, 255))
    d.rectangle([0, 0, 960, 5], fill=(40, 24, 36, 255)); return im

# ---------- stage 3: forest
def far_3():
    random.seed(303); im = Image.new('RGBA', (960, 300)); vgrad(im, 0, 300, (4, 12, 16), (24, 56, 46)); d = ImageDraw.Draw(im)
    im = glow_img(im, 480, 60, 220, (120, 190, 170, 36))
    im = over(im, lambda dd: [dd.polygon([(x, 0), (x + 46, 0), (x + 150, 300), (x + 50, 300)], fill=(190, 230, 210, 20)) for x in (60, 330, 600, 820)], blur=3); d = ImageDraw.Draw(im)
    for col, wr, step in (((14, 38, 34, 255), (8, 14), 52), ((9, 26, 24, 255), (12, 20), 70)):
        for x in range(10, 960, step):
            x += random.randint(-10, 10); w = random.randint(*wr); d.rectangle([x, 0, x + w, 300], fill=col)
            for _ in range(2): y0 = random.randint(-10, 110); d.ellipse([x - 22, y0, x + w + 22, y0 + random.randint(36, 70)], fill=col)
    hills(d, 270, 10, 3, 0, (8, 22, 20, 255))
    return mist(im, (240, 270), 34, (150, 200, 180))
def mid_3():
    random.seed(313); im = Image.new('RGBA', (960, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im); bark = (14, 18, 16, 255); hi = (40, 52, 42, 255)
    def trunk(x, w):
        d.polygon([(x - w - 10, 300), (x - w, 270), (x - w + 2, 0), (x + w, 0), (x + w + 2, 270), (x + w + 14, 300)], fill=bark)
        d.line([x - w + 3, 0, x - w + 5, 280], fill=hi, width=2)
        for k in range(8): y = random.randint(20, 270); d.line([x - w + 6 + random.randint(0, w), y, x - w + 6 + random.randint(0, w), y + random.randint(14, 36)], fill=(22, 28, 24, 255), width=1)
        d.ellipse([x - 5, random.randint(80, 200), x + 5, random.randint(210, 230)], fill=(8, 11, 10, 255))
        for dx in (-1, 1): d.line([x + dx * (w + 4), 296, x + dx * (w + 22), 300], fill=bark, width=5)
    for x in (80, 300, 560, 780): wrapd(lambda xx, w=random.randint(14, 24): trunk(xx, w), x + random.randint(-30, 30))
    for x in range(-20, 1000, 120):                                   # canopy overhang
        y = random.randint(0, 30); wrapd(lambda xx, y=y: [d.ellipse([xx - 60, y - 50, xx + 60, y + 24], fill=(8, 22, 18, 255)), d.ellipse([xx - 34, y - 30, xx + 20, y - 8], fill=(14, 34, 26, 255))], x)
    def fern(x, h):
        for k in range(-3, 4): d.line([x, 300, x + k * 9, 300 - h + abs(k) * 6], fill=(18, 44, 28, 255), width=3); d.line([x, 300, x + k * 9 + 1, 300 - h + abs(k) * 6 + 1], fill=(36, 80, 46, 255), width=1)
    for x in range(30, 960, 90): wrapd(lambda xx, h=random.randint(24, 42): fern(xx, h), x + random.randint(-20, 20))
    for _ in range(24):
        x = random.randrange(960); y = random.randrange(60, 260); im = glow_img(im, x, y, 6, (200, 255, 150, 120), 4)
    d = ImageDraw.Draw(im)
    return mist(im, (292,), 34, (140, 190, 170))
def gnd_3():
    random.seed(323); im = Image.new('RGBA', (960, 240)); vgrad(im, 0, 240, (36, 42, 28), (19, 21, 15)); d = ImageDraw.Draw(im)
    for _ in range(50):
        x = random.randrange(960); y = random.randrange(240); rx = random.randint(20, 60); ry = random.randint(5, 12)
        wrapd(lambda xx: d.ellipse([xx - rx, y - ry, xx + rx, y + ry], fill=(36, 28, 20, 255)), x)
    for _ in range(1100):
        x = random.randrange(960); y = random.randrange(240); d.rectangle([x, y, x + 2, y + 1], fill=random.choice([(120, 74, 30, 255), (90, 56, 26, 255), (140, 100, 40, 255), (46, 70, 38, 255), (164, 90, 34, 255)]))
    for _ in range(50):
        x = random.randrange(960); y = random.randrange(240); d.line([x, y, x + random.randint(-14, 14), y + random.randint(-5, 5)], fill=(30, 20, 14, 255), width=2)
    for _ in range(12):
        x = random.randrange(960); y = random.randrange(20, 230); d.line([x, y, x, y - 7], fill=(210, 200, 170, 255), width=2); d.ellipse([x - 4, y - 10, x + 4, y - 5], fill=(190, 60, 50, 255)); d.point((x - 1, y - 8), fill=(255, 240, 230, 255)); d.point((x + 2, y - 7), fill=(255, 240, 230, 255))
    d.rectangle([0, 0, 960, 5], fill=(8, 14, 12, 255)); return im

# ---------- stage 4: cavern
def far_4():
    random.seed(404); im = Image.new('RGBA', (960, 300)); vgrad(im, 0, 300, (14, 7, 20), (52, 24, 44)); d = ImageDraw.Draw(im)
    for _ in range(2200): d.point((random.randrange(960), random.randrange(300)), fill=random.choice([(34, 20, 38, 255), (62, 34, 56, 255), (22, 12, 28, 255)]))
    for x in range(0, 960, 36):
        x += random.randint(-8, 8); h = random.randint(36, 96); w = random.randint(12, 26); d.polygon([(x, 0), (x + w, 0), (x + w // 2, h)], fill=(26, 15, 30, 255))
    for x in range(10, 960, 70):
        x += random.randint(-14, 14); h = random.randint(24, 70); w = random.randint(18, 34); d.polygon([(x, 300), (x + w, 300), (x + w // 2, 300 - h)], fill=(32, 18, 36, 255))
    hills(d, 276, 12, 3, 1, (22, 12, 26, 255))
    for x in (150, 520, 780):
        y = random.randint(44, 70); d.ellipse([x - 3, y, x + 3, y + 10], fill=(8, 5, 12, 255)); d.polygon([(x, y + 4), (x - 15, y - 4), (x - 6, y + 10)], fill=(8, 5, 12, 255)); d.polygon([(x, y + 4), (x + 15, y - 4), (x + 6, y + 10)], fill=(8, 5, 12, 255))
    return mist(im, (270,), 26, (150, 100, 170))
def mid_4():
    random.seed(414); im = Image.new('RGBA', (960, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im); rock = (28, 17, 34, 255); rim = (70, 44, 80, 255)
    def stalac(x, h, w):
        d.polygon([(x - w, 0), (x + w, 0), (x + 1, h)], fill=rock); d.line([x - w + 2, 0, x, h - 2], fill=rim, width=1)
    def stalag(x, h, w):
        d.polygon([(x - w, 300), (x + w, 300), (x + 1, 300 - h)], fill=rock); d.line([x - w + 2, 300, x, 300 - h + 2], fill=rim, width=1)
    for x in range(0, 960, 62): wrapd(lambda xx, h=random.randint(60, 150), w=random.randint(14, 26): stalac(xx, h, w), x + random.randint(-14, 14))
    for x in range(30, 960, 110): wrapd(lambda xx, h=random.randint(40, 100), w=random.randint(14, 26): stalag(xx, h, w), x + random.randint(-20, 20))
    for x, y in ((120, 262), (400, 270), (710, 264), (880, 272)):
        im = glow_img(im, x, y - 14, 46, (255, 50, 100, 80)); d = ImageDraw.Draw(im)
        for k in range(4):
            bx = x - 12 + k * 8; h = random.randint(20, 38); d.polygon([(bx - 5, y + 8), (bx - 1, y - h), (bx + 5, y + 8)], fill=(214, 52, 104, 255)); d.polygon([(bx - 1, y - h), (bx + 5, y + 8), (bx + 1, y + 8)], fill=(150, 30, 76, 255)); d.line([bx - 3, y + 4, bx - 1, y - h + 5], fill=(255, 170, 200, 255), width=1)
    for x, w in ((280, 54), (640, 70)): wrapd(lambda xx, w=w: d.ellipse([xx - w, 288, xx + w, 316], fill=(18, 10, 22, 255)), x)
    return mist(im, (292,), 34, (160, 110, 180))
def gnd_4():
    random.seed(424); im = Image.new('RGBA', (960, 240)); vgrad(im, 0, 240, (54, 44, 58), (30, 23, 36)); d = ImageDraw.Draw(im)
    for _ in range(40):
        x = random.randrange(960); y = random.randrange(240); L = random.randint(40, 120); d.line([x, y, x + L, y + random.randint(-6, 6)], fill=(22, 14, 28, 255), width=2); d.line([x, y - 1, x + L, y - 1], fill=(72, 60, 78, 255), width=1)
    for _ in range(700): d.point((random.randrange(960), random.randrange(240)), fill=random.choice([(74, 62, 78, 255), (28, 20, 34, 255), (90, 76, 92, 255)]))
    for _ in range(14):
        x = random.randrange(960); y = random.randrange(20, 230); rx = random.randint(14, 40); ry = random.randint(4, 9)
        wrapd(lambda xx: [d.ellipse([xx - rx, y - ry, xx + rx, y + ry], fill=(100, 20, 34, 255)), d.ellipse([xx - rx * .6, y - ry * .5, xx + rx * .4, y + ry * .1], fill=(132, 34, 50, 255))], x)
    for _ in range(6):
        x = random.randrange(960); y = random.randrange(20, 230); wrapd(lambda xx: [d.ellipse([xx - 26, y - 7, xx + 26, y + 7], fill=(28, 40, 70, 255)), d.ellipse([xx - 18, y - 5, xx + 8, y + 1], fill=(52, 76, 120, 255))], x)
    for _ in range(9):
        x = random.randrange(40, 900); y = random.randrange(20, 220); d.polygon([(x, y + 6), (x + 3, y - 7), (x + 6, y + 6)], fill=(214, 52, 104, 255)); d.polygon([(x + 5, y + 6), (x + 8, y - 4), (x + 11, y + 6)], fill=(170, 36, 84, 255))
    d.rectangle([0, 0, 960, 5], fill=(18, 10, 22, 255)); return im

# ---------- stage 5: inferno (sky + volcano art lives in sprites_extra so it can share helpers)
def far_5(): return FAR5()
def gnd_5(): return GND5()
def mid_5():
    random.seed(515); im = Image.new('RGBA', (960, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im); rock = (20, 6, 10, 255); rim = (170, 52, 24, 255)
    def spire(x, h, w):
        pts = [(x - w, 300), (x - w * .6, 300 - h * .45), (x - w * .3, 300 - h * .6), (x - 2, 300 - h), (x + w * .2, 300 - h * .62), (x + w * .7, 300 - h * .4), (x + w, 300)]
        d.polygon(pts, fill=rock); d.line(pts[1:5], fill=rim, width=2)
        d.line([x - 2, 300 - h, x + 2, 300 - h * .7], fill=(255, 130, 50, 255), width=1)
    for x in range(30, 960, 118): wrapd(lambda xx, h=random.randint(70, 170), w=random.randint(22, 38): spire(xx, h, w), x + random.randint(-24, 24))
    def ribs(x):
        d.arc([x - 50, 236, x + 50, 340], 180, 360, fill=(190, 176, 150, 255), width=5); d.arc([x - 34, 248, x + 34, 330], 180, 360, fill=(190, 176, 150, 255), width=5); d.arc([x - 18, 262, x + 18, 320], 180, 360, fill=(190, 176, 150, 255), width=5)
        d.line([x, 238, x, 300], fill=(150, 138, 118, 255), width=6)
        for dx in (-50, 50): d.line([x + dx, 288, x + dx, 300], fill=(150, 138, 118, 255), width=5)
    wrapd(ribs, 250); wrapd(ribs, 700)
    def dead(x):
        d.polygon([(x - 3, 300), (x + 3, 300), (x + 1, 226), (x - 1, 226)], fill=rock)
        for dx, y0, y1 in ((-20, 260, 232), (18, 248, 214), (-10, 240, 202)): d.line([x, y0, x + dx, y1], fill=rock, width=3)
    for x in (130, 480, 880): wrapd(dead, x)
    im = glow_img(im, 480, 296, 330, (255, 80, 20, 40))
    d = ImageDraw.Draw(im)
    for _ in range(70):
        x = random.randrange(960); y = random.randrange(40, 290); d.ellipse([x, y, x + random.choice((1, 2, 2, 3)), y + random.choice((1, 2))], fill=random.choice([(255, 200, 80, 255), (255, 120, 30, 255), (255, 240, 160, 255)]))
    return im


def main():
    for name, st, S, anims in SHEETS:
        make_char(name, st, S, anims); print('sheet', name)
    import sprites_extra; sprites_extra.build(sys.modules[__name__])     # Cronenberg, dragon, drops, lava art
    import sprites_perks; sprites_perks.build(sys.modules[__name__])     # wing sheets + perk icons
    one = [('fly', 1, 1, True)]
    make_frames('arrow', 32, 12, 16, 6, one, d_arrow); make_frames('bullet', 16, 8, 8, 4, one, d_bullet)
    make_frames('particle', 24, 24, 12, 12, [('fly', 4, 10, True)], d_orb)
    make_frames('bat', 48, 36, 24, 18, [('fly', 6, 14, True)], d_bat)
    make_frames('dog', 72, 44, 28, 40, [('run', 6, 12, True), ('bite', 4, 14, False)], d_dog)
    JR = [('stand', 6, 6, True, JONES, 'stand'), ('walk', 8, 12, True, JONES, 'walk'), ('jump', 3, 6, False, JONES, 'jump'), ('fall', 3, 4, False, JONES, 'fall'), ('melee', 7, 12, False, JONES, 'melee'),
          ('range', 6, 12, False, JONES, 'range'), ('cast', 6, 10, False, JONES, 'cast'), ('slam', 7, 10, False, JONES, 'slam'),
          ('stand_sw', 6, 6, True, JONES_SW, 'stand'), ('walk_sw', 8, 12, True, JONES_SW, 'walk'), ('jump_sw', 3, 6, False, JONES_SW, 'jump'), ('melee_sw', 6, 12, False, JONES_SW, 'melee'), ('range_sw', 6, 12, False, JONES_SW, 'range'),
          ('jmelee', 6, 12, False, JONES, 'jmelee'), ('jrange', 6, 12, False, JONES, 'jrange'), ('combo', 7, 10, False, JONES, 'combo'), ('jmelee_sw', 6, 12, False, JONES_SW, 'jmelee'),
          ('melee2', 7, 12, False, JONES, 'melee2'), ('melee3', 8, 10, False, JONES, 'melee3'), ('melee2_sw', 7, 12, False, JONES_SW, 'melee2'), ('melee3_sw', 8, 10, False, JONES_SW, 'melee3')]
    make_char_rows('jones', 1.0, JR)
    make_frames('mana', 28, 28, 14, 26, [('idle', 2, 4, True)], d_mana)
    make_frames('blood', 28, 28, 14, 26, [('idle', 2, 4, True)], d_blood)
    JG = [('stand', 6, 6, True, JAGGY, 'stand'), ('walk', 8, 14, True, JAGGY, 'walk'), ('jump', 3, 6, False, JAGGY, 'jump'), ('fall', 3, 4, False, JAGGY, 'fall'), ('melee', 7, 16, False, JAGGY, 'melee'),
          ('range', 6, 12, False, JAGGY, 'range'), ('special', 6, 10, False, lambda i, n: JAGGY if i < 2 else JAGGY_WW, 'special'),
          ('stand_ww', 6, 7, True, JAGGY_WW, 'stand'), ('walk_ww', 8, 16, True, JAGGY_WW, 'walk'), ('jump_ww', 3, 6, False, JAGGY_WW, 'jump'), ('melee_ww', 7, 16, False, JAGGY_WW, 'melee'), ('range_ww', 6, 12, False, JAGGY_WW, 'range'),
          ('jmelee', 6, 14, False, JAGGY, 'jmelee'), ('combo', 6, 10, False, JAGGY, 'combo'), ('jmelee_ww', 6, 14, False, JAGGY_WW, 'jmelee'), ('combo_ww', 6, 10, False, JAGGY_WW, 'combo'),
          ('melee2', 6, 14, False, JAGGY, 'melee2'), ('melee3', 8, 12, False, JAGGY, 'melee3'), ('melee2_ww', 6, 14, False, JAGGY_WW, 'melee2'), ('melee3_ww', 8, 12, False, JAGGY_WW, 'melee3')]
    make_char_rows('jaggy', 1.0, JG)
    JRG = [('stand', 6, 6, True, JRAGON, 'stand'), ('walk', 8, 9, True, JRAGON, 'walk'), ('jump', 3, 6, False, JRAGON, 'jump'), ('fall', 3, 4, False, JRAGON, 'fall'), ('melee', 8, 11, False, JRAGON, 'melee'),
           ('range', 6, 10, False, JRAGON, 'range'), ('special', 9, 9, False, JRAGON, 'special'), ('jmelee', 7, 12, False, JRAGON, 'jmelee'), ('jrange', 6, 12, False, JRAGON, 'jrange'), ('combo', 6, 10, True, JRAGON, 'combo'),
           ('melee2', 7, 11, False, JRAGON, 'melee2'), ('melee3', 9, 10, False, JRAGON, 'melee3')]
    make_char_rows('jragon', 1.2, JRG)
    make_frames('bolt', 40, 20, 28, 10, [('fly', 4, 16, True)], d_bolt); make_frames('fireball_big', 96, 64, 68, 32, [('fly', 4, 14, True)], d_fireball_big)
    make_frames('slash_staff', 64, 64, 32, 32, [('fx', 4, 16, False)], d_slash_staff); make_frames('slash_mage', 64, 64, 32, 32, [('fx', 4, 16, False)], d_slash_mage)
    make_frames('slash', 64, 64, 32, 32, [('fx', 4, 16, False)], d_slash); make_frames('slash_rifle', 64, 64, 32, 32, [('fx', 4, 16, False)], d_slash_rifle)
    make_frames('spark', 32, 32, 16, 16, [('fx', 4, 14, False)], d_spark)
    make_frames('poof', 48, 48, 24, 26, [('fx', 4, 9, False)], d_poof)
    for i, (f, m, g) in enumerate(((far_1, mid_1, gnd_1), (far_2, mid_2, gnd_2), (far_3, mid_3, gnd_3), (far_4, mid_4, gnd_4), (far_5, mid_5, gnd_5)), 1):
        for nm, fn, h in (('bg_far_%d' % i, f, 300), ('bg_mid_%d' % i, m, 300), ('bg_ground_%d' % i, g, 240)):
            fn().save(os.path.join(SPR, nm + '.png')); LAY[nm] = dict(src='sprites/%s.png' % nm, fw=960, fh=h, ax=0, ay=0, res=1, anims={'img': dict(row=0, frames=1, fps=1, loop=False)})
    if not os.environ.get('NOPIXEL'):
        import pixelize; pixelize.run(LAY, SPR); print('pixelised', len(LAY)); print('labelled + boxed sheets:', pixelize.run_guides(LAY, SPR))
    with open(os.path.join(SPR, 'layouts.js'), 'w') as fh:
        fh.write('// Frame layout for every sprite sheet. Generated by tools/generate_sprites.py - you can edit by hand.\n'
                 '// fw/fh = frame size on the design grid, res = pixels per design pixel in the PNG, ax/ay = anchor (the point drawn at the character\'s feet),\n'
                 '// anims: row = sheet row, frames, fps, loop.\n'
                 'window.SPRITES = ' + json.dumps(LAY, indent=1) + ';\n')
    print('done:', len(LAY), 'sprites')


if __name__ == '__main__':
    main()
