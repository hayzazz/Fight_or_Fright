"""Pixel / cartoon pass. Every sprite sheet is drawn at 2 px per design pixel by gfx.py; this step re-samples it to about HALF that
density (PIXEL_SCALE design-px -> sheet px), hard-edges the alpha, squeezes the colours into a small shared palette and adds a crisp
1 px dark outline, so the sprites read as chunky cartoon pixel art. The game draws them with image smoothing off.
Run automatically at the end of generate_sprites.py. To get the old smooth look back set PIXEL = False there (or run generate with NOPIXEL=1)."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PIXEL_SCALE = 0.75          # sheet pixels per design pixel (the old sheets used 2). The game draws one sheet pixel as 2x2 screen pixels
OUTLINE = (22, 14, 26, 255)
SKIP = ('bg_',)             # backgrounds stay smooth
NO_OUTLINE = ('slash', 'spark', 'poof', 'particle', 'fireball', 'bolt')   # glowing effects: hard-edged and posterised, but no outline
COLORS = {'default': 30}


def _palette_quant(arr, k):
    """quantise the opaque pixels of an RGBA array to k colours (median cut, no dithering)."""
    a = arr[..., 3] > 0
    if not a.any(): return arr
    px = arr[a][:, :3]
    strip = Image.fromarray(px.reshape(1, -1, 3).astype(np.uint8), 'RGB')
    pal = strip.quantize(colors=k, method=Image.MEDIANCUT, dither=Image.NONE)
    q = np.array(pal.convert('RGB')).reshape(-1, 3)
    out = arr.copy(); out[a, :3] = q; return out


def _outline(arr):
    a = arr[..., 3] > 0
    n = np.zeros_like(a)
    n[1:, :] |= a[:-1, :]; n[:-1, :] |= a[1:, :]; n[:, 1:] |= a[:, :-1]; n[:, :-1] |= a[:, 1:]
    edge = n & ~a
    out = arr.copy(); out[edge] = OUTLINE; return out


def process(name, lay, spr_dir):
    path = os.path.join(spr_dir, name + '.png'); im = Image.open(path).convert('RGBA')
    fw, fh, rs = lay['fw'], lay['fh'], lay['res']
    pw, ph = max(1, round(fw * PIXEL_SCALE)), max(1, round(fh * PIXEL_SCALE))
    ow, oh = int(round(fw * rs)), int(round(fh * rs)); cols, rows = im.width // ow, im.height // oh
    sheet = np.zeros((rows * ph, cols * pw, 4), np.uint8)
    for r in range(rows):
        for c in range(cols):
            fr = im.crop((c * ow, r * oh, (c + 1) * ow, (r + 1) * oh))
            # premultiplied resize so transparent pixels do not bleed dark fringes into the edge colours
            a = np.array(fr).astype(np.float32); al = a[..., 3:4] / 255.0; a[..., :3] *= al
            small = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').resize((pw, ph), Image.LANCZOS)
            s = np.array(small).astype(np.float32); al2 = s[..., 3:4] / 255.0
            rgb = np.where(al2 > 0.01, s[..., :3] / np.maximum(al2, 0.01), 0)
            out = np.zeros((ph, pw, 4), np.uint8); out[..., :3] = np.clip(rgb, 0, 255); out[..., 3] = np.where(s[..., 3] >= 110, 255, 0)
            sheet[r * ph:(r + 1) * ph, c * pw:(c + 1) * pw] = out
    sheet = _palette_quant(sheet, COLORS['default'])
    if not name.startswith(NO_OUTLINE):
        # outline each frame separately so it never leaks across cell borders
        for r in range(rows):
            for c in range(cols):
                cell = sheet[r * ph:(r + 1) * ph, c * pw:(c + 1) * pw]; sheet[r * ph:(r + 1) * ph, c * pw:(c + 1) * pw] = _outline(cell)
    Image.fromarray(sheet, 'RGBA').save(path)
    lay['res'] = pw / fw; lay['pw'] = pw; lay['ph'] = ph


def run(LAY, spr_dir):
    for name, lay in LAY.items():
        if name.startswith(SKIP): continue
        process(name, lay, spr_dir)


# ---------------------------------------------------------------- editing guides (v10)
# Character / enemy sheets get a label column on the LEFT (one label per row, naming the animation) and a 1 px box around every used frame.
# Everything outside the box is guide only: the game crops each frame from INSIDE its box, so the labels, boxes and ticks never show in play.
# Layout fields written: ox = label column width, cw / ch = cell size including its box, pad = box thickness (1).
NO_GUIDES = ('bg_', 'slash', 'spark', 'poof', 'particle', 'fireball', 'bolt', 'heart', 'ammo', 'rock', 'bandage', 'arrow', 'bullet', 'mana', 'blood')   # effects, projectiles, pickups, backgrounds
LABEL_W = 92
LABEL_BG = (28, 22, 38, 255); LABEL_FG = (236, 226, 200, 255); LABEL_DIM = (150, 140, 120, 255)
BOX = (255, 0, 255, 255); TICK = (255, 235, 60, 255)   # ONE box colour: pure magenta (255,0,255). The game never draws the box, the ticks or the labels


def _font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 'DejaVuSansMono.ttf'):
        try: return ImageFont.truetype(f, size)
        except Exception: pass
    return ImageFont.load_default()


def guides(name, lay, spr_dir):
    path = os.path.join(spr_dir, name + '.png'); im = Image.open(path).convert('RGBA')
    pw, ph = lay['pw'], lay['ph']; cols, rows = im.width // pw, im.height // ph
    cw, ch = pw + 2, ph + 2
    out = Image.new('RGBA', (LABEL_W + cols * cw, rows * ch), (0, 0, 0, 0)); d = ImageDraw.Draw(out)
    names = {a['row']: (n, a) for n, a in lay['anims'].items()}
    f1, f2 = _font(11), _font(9)
    axp, ayp = int(round(lay['ax'] * pw / lay['fw'])), int(round(lay['ay'] * ph / lay['fh']))
    for r in range(rows):
        y0 = r * ch
        d.rectangle([0, y0, LABEL_W - 1, y0 + ch - 1], fill=LABEL_BG)
        d.line([(0, y0 + ch - 1), (LABEL_W - 1, y0 + ch - 1)], fill=(60, 50, 80, 255))
        n, a = names.get(r, ('(unused)', None))
        txt = n if len(n) <= 11 else n[:11]
        d.text((4, y0 + ch // 2 - 12), txt, font=f1, fill=LABEL_FG)
        if a: d.text((4, y0 + ch // 2 + 2), '%d frame%s%s' % (a['frames'], '' if a['frames'] == 1 else 's', ' loop' if a['loop'] else ''), font=f2, fill=LABEL_DIM)
        used = a['frames'] if a else 0
        for c in range(cols):
            x0 = LABEL_W + c * cw
            if c >= used: continue
            frame = im.crop((c * pw, r * ph, (c + 1) * pw, (r + 1) * ph)); out.paste(frame, (x0 + 1, y0 + 1))
            d.rectangle([x0, y0, x0 + cw - 1, y0 + ch - 1], outline=BOX)
            # anchor ticks live in the box border: top / bottom = the body centre line (x), left / right = the feet line (y)
            for tx in (x0 + 1 + axp,): out.putpixel((tx, y0), TICK); out.putpixel((tx, y0 + ch - 1), TICK)
            for ty in (y0 + 1 + ayp,): out.putpixel((x0, ty), TICK); out.putpixel((x0 + cw - 1, ty), TICK)
    out.save(path)
    lay.update(ox=LABEL_W, cw=cw, ch=ch, pad=1, sw=out.width, sh=out.height)


def run_guides(LAY, spr_dir):
    n = 0
    for name, lay in LAY.items():
        if name.startswith(NO_GUIDES) or 'pw' not in lay: continue
        guides(name, lay, spr_dir); n += 1
    return n
