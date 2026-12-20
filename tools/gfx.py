"""Drawing toolkit for the Fight or Fright sprite generator.

Everything is designed on a small "logical" grid (a character frame is 64 x 64 logical pixels) but is
drawn supersampled and written out RES times larger, so sprites are smooth, have clean outlines and
get automatic cel shading (a darker rim on the underside and a light rim on top of every shape).
"""
import math
from PIL import Image, ImageDraw, ImageChops, ImageFilter

RES = 2            # output pixels per logical pixel (sheets are RES x the 64px design grid)
SS = 2             # supersampling before the final downscale
K = RES * SS
OL = (22, 14, 26, 255)


def rad(a): return math.radians(a)


def C(h, a=255):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(ch * 2 for ch in h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def shade(c, f): return (min(255, int(c[0] * f)), min(255, int(c[1] * f)), min(255, int(c[2] * f)), c[3] if len(c) > 3 else 255)


def mix(a, b, t):
    return (int(a[0] + (b[0] - a[0]) * t), int(a[1] + (b[1] - a[1]) * t), int(a[2] + (b[2] - a[2]) * t), a[3] if len(a) > 3 else 255)


def shadow_col(c): return (int(c[0] * .62 + 6), int(c[1] * .58 + 4), int(c[2] * .70 + 14), 255)
def light_col(c): return mix(c, (255, 240, 214, 255), .30)


class Pen:
    """Draws on a supersampled canvas. w, h = logical size, u = extra scale of the design grid."""

    def __init__(s, w, h, u=1.0):
        s.w, s.h, s.lu = w, h, u
        s.u = u * K
        s.ow = max(2, round(.80 * u * K))          # outline width (big px)
        s.sd = max(3, round(2.0 * u * K))          # shadow rim thickness
        s.hd = max(2, round(1.1 * u * K))          # highlight rim thickness
        s.big = Image.new('RGBA', (int(w * K), int(h * K)), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.big)

    # ---- output
    @property
    def img(s):
        return s.big.resize((int(s.w * RES), int(s.h * RES)), Image.LANCZOS)

    def finish(s, rot=0, cx=0, cy=0, dx=0, dy=0):
        im = s.big
        if rot:
            im = im.rotate(rot, center=(cx * s.u, cy * s.u), resample=Image.BICUBIC)
            out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (int(dx * s.u), int(dy * s.u))); im = out
        return im.resize((int(s.w * RES), int(s.h * RES)), Image.LANCZOS)

    # ---- helpers
    def ocol(s, f):
        return mix(OL, shade(f, .42), .5) if f[3] == 255 else OL

    def _shade(s, bb, maskfn, f):
        """cel shading: dark rim on the underside, light rim on top, clipped to the shape's inside."""
        if f[3] < 255: return
        if min(bb[2] - bb[0], bb[3] - bb[1]) < s.sd * 2.4: return
        pad = s.sd * 2 + 4
        x0 = max(0, int(bb[0]) - pad); y0 = max(0, int(bb[1]) - pad); x1 = min(s.big.width, int(bb[2]) + pad); y1 = min(s.big.height, int(bb[3]) + pad)
        if x1 <= x0 or y1 <= y0: return
        w, h = x1 - x0, y1 - y0
        m = Image.new('L', (w, h), 0); maskfn(ImageDraw.Draw(m), x0, y0)
        sh = ImageChops.subtract(m, ImageChops.offset(m, -max(1, s.sd // 3), -s.sd))
        hl = ImageChops.subtract(m, ImageChops.offset(m, max(1, s.hd // 2), s.hd))
        reg = s.big.crop((x0, y0, x1, y1))
        reg.paste(Image.new('RGBA', (w, h), shadow_col(f)), (0, 0), sh)
        reg.paste(Image.new('RGBA', (w, h), light_col(f)), (0, 0), hl.point(lambda v: int(v * .85)))
        s.big.paste(reg, (x0, y0)); s.d = ImageDraw.Draw(s.big)

    # ---- primitives
    def ell(s, cx, cy, rx, ry, f, o=True, sh=True):
        u = s.u; b = [(cx - rx) * u, (cy - ry) * u, (cx + rx) * u, (cy + ry) * u]
        s.d.ellipse(b, fill=f, outline=s.ocol(f) if o else None, width=s.ow)
        if sh: s._shade(b, lambda dr, X, Y: dr.ellipse([b[0] - X, b[1] - Y, b[2] - X, b[3] - Y], fill=255, outline=0 if o else None, width=s.ow), f)

    def rect(s, x0, y0, x1, y1, f, o=True, r=0, sh=True):
        u = s.u; b = [x0 * u, y0 * u, x1 * u, y1 * u]
        if r: s.d.rounded_rectangle(b, radius=r * u, fill=f, outline=s.ocol(f) if o else None, width=s.ow)
        else: s.d.rectangle(b, fill=f, outline=s.ocol(f) if o else None, width=s.ow)
        if sh:
            def mk(dr, X, Y):
                bb = [b[0] - X, b[1] - Y, b[2] - X, b[3] - Y]
                if r: dr.rounded_rectangle(bb, radius=r * u, fill=255, outline=0 if o else None, width=s.ow)
                else: dr.rectangle(bb, fill=255, outline=0 if o else None, width=s.ow)
            s._shade(b, mk, f)

    def poly(s, pts, f, o=True, sh=True):
        u = s.u; P = [(x * u, y * u) for x, y in pts]
        s.d.polygon(P, fill=f)
        if o: s.d.line(P + [P[0]], fill=s.ocol(f), width=s.ow, joint='curve')
        if sh:
            xs = [p[0] for p in P]; ys = [p[1] for p in P]
            def mk(dr, X, Y):
                Q = [(x - X, y - Y) for x, y in P]; dr.polygon(Q, fill=255)
                if o: dr.line(Q + [Q[0]], fill=0, width=s.ow, joint='curve')
            s._shade([min(xs), min(ys), max(xs), max(ys)], mk, f)

    def line(s, a, b, w, c):
        u = s.u; s.d.line([a[0] * u, a[1] * u, b[0] * u, b[1] * u], fill=c, width=max(1, round(w * u)))

    def limb(s, a, b, w, c, o=True, sh=True):
        u = s.u
        if o:
            ww = w + 1.5; s.d.line([a[0] * u, a[1] * u, b[0] * u, b[1] * u], fill=s.ocol(c), width=round(ww * u)); r = ww * u / 2
            for p in (a, b): s.d.ellipse([p[0] * u - r, p[1] * u - r, p[0] * u + r, p[1] * u + r], fill=s.ocol(c))
        s.d.line([a[0] * u, a[1] * u, b[0] * u, b[1] * u], fill=c, width=max(1, round(w * u))); r = w * u / 2
        for p in (a, b): s.d.ellipse([p[0] * u - r, p[1] * u - r, p[0] * u + r, p[1] * u + r], fill=c)
        if sh and c[3] == 255:
            bb = [min(a[0], b[0]) * u - r, min(a[1], b[1]) * u - r, max(a[0], b[0]) * u + r, max(a[1], b[1]) * u + r]
            def mk(dr, X, Y):
                dr.line([a[0] * u - X, a[1] * u - Y, b[0] * u - X, b[1] * u - Y], fill=255, width=max(1, round(w * u)))
                for p in (a, b): dr.ellipse([p[0] * u - r - X, p[1] * u - r - Y, p[0] * u + r - X, p[1] * u + r - Y], fill=255)
            s._shade(bb, mk, c)

    def chain(s, pts, ws, c, o=True, sh=True):
        """jointed limb: one outline around all segments, then the fills (no rings at the joints)."""
        u = s.u
        def seg_draw(dr, X, Y, col, extra, fillonly=False):
            for (a, b), w in zip(zip(pts[:-1], pts[1:]), ws):
                ww = (w + extra) * u; r = ww / 2
                dr.line([a[0] * u - X, a[1] * u - Y, b[0] * u - X, b[1] * u - Y], fill=col, width=max(1, round(ww)))
                for p in (a, b): dr.ellipse([p[0] * u - X - r, p[1] * u - Y - r, p[0] * u - X + r, p[1] * u - Y + r], fill=col)
        if o: seg_draw(s.d, 0, 0, s.ocol(c), 1.5)
        seg_draw(s.d, 0, 0, c, 0)
        if sh and c[3] == 255:
            mw = max(ws); xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; r = mw * u / 2
            s._shade([min(xs) * u - r, min(ys) * u - r, max(xs) * u + r, max(ys) * u + r], lambda dr, X, Y: seg_draw(dr, X, Y, 255, 0), c)

    def cap(s, cx, cy, rx, ry, f):
        u = s.u; b = [(cx - rx) * u, (cy - ry) * u, (cx + rx) * u, (cy + ry) * u]
        s.d.pieslice(b, 180, 360, fill=f, outline=s.ocol(f), width=s.ow)
        s._shade([b[0], b[1], b[2], (b[1] + b[3]) / 2], lambda dr, X, Y: dr.pieslice([b[0] - X, b[1] - Y, b[2] - X, b[3] - Y], 180, 360, fill=255, outline=0, width=s.ow), f)

    def arc(s, box, a0, a1, w, c):
        u = s.u; s.d.arc([box[0] * u, box[1] * u, box[2] * u, box[3] * u], a0, a1, fill=c, width=max(1, round(w * u)))

    def glow(s, cx, cy, r, col, steps=6):
        lay = Image.new('RGBA', s.big.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        for k in range(steps):
            rr = r * (1 - k / steps); a = int(col[3] * (k + 1) / steps)
            ld.ellipse([(cx - rr) * s.u, (cy - rr) * s.u, (cx + rr) * s.u, (cy + rr) * s.u], fill=col[:3] + (a,))
        lay = lay.filter(ImageFilter.GaussianBlur(max(1, r * s.u / 9)))
        s.big = Image.alpha_composite(s.big, lay); s.d = ImageDraw.Draw(s.big)

    def soft(s, cx, cy, rx, ry, col, blur=1.6, clip=None):
        """soft blob (ambient shadow / blush / sheen). clip=(cx,cy,rx,ry) keeps it inside an ellipse."""
        u = s.u; lay = Image.new('RGBA', s.big.size, (0, 0, 0, 0)); ImageDraw.Draw(lay).ellipse([(cx - rx) * u, (cy - ry) * u, (cx + rx) * u, (cy + ry) * u], fill=col)
        lay = lay.filter(ImageFilter.GaussianBlur(blur * u))
        if clip:
            m = Image.new('L', s.big.size, 0); ccx, ccy, crx, cry = clip; ImageDraw.Draw(m).ellipse([(ccx - crx) * u, (ccy - cry) * u, (ccx + crx) * u, (ccy + cry) * u], fill=255)
            lay.putalpha(ImageChops.multiply(lay.getchannel('A'), m))
        s.big = Image.alpha_composite(s.big, lay); s.d = ImageDraw.Draw(s.big)

    def clipped(s, shape_fn):
        """run shape_fn(pen2) on a scratch pen and return its canvas (for masks)."""


def chord_lines(pen, cx, cy, rx, ry, n, col, tilt=1.5):
    for k in range(n):
        y = cy - ry + (k + 0.7) * (2 * ry) / (n + 0.4)
        q = (y - cy) / ry
        if abs(q) >= 1: continue
        hw = rx * math.sqrt(1 - q * q)
        pen.line((cx - hw, y + tilt), (cx + hw, y - tilt), .9, col)
