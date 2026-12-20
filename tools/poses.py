"""Pose library: key-frame lists are interpolated to any frame count, so animations can be made smoother by raising the frame count."""
import math
from gfx import C


def E(arr, i, n):
    """linear interpolation of a key-frame list across n frames."""
    if len(arr) == 1 or n <= 1: return arr[0]
    t = i / (n - 1) * (len(arr) - 1); a = int(t)
    if a >= len(arr) - 1: return arr[-1]
    f = t - a; return arr[a] + (arr[a + 1] - arr[a]) * f


def hold(arr, i, n):
    """step (no interpolation) - for flags such as flash / arrow."""
    return arr[min(len(arr) - 1, int(i / n * len(arr)))]


def wiz_pose(st, anim, i, n):
    """Jones the wizard: staff (or spell sword) fighting, two-handed grip for the big moves."""
    e = lambda arr: E(arr, i, n); sw = st.get('weapon') == 'mysticsword'
    if anim == 'melee':
        if sw:   # quick sword slash
            f = e([150, 215, 120, 52, 36, 66])
            return dict(a1=e([8, 3, 14, 20, 18, 10]), a2=e([-8, -12, -14, -18, -16, -10]), k1=e([0, 0, 8, 6, 4, 0]), k2=e([0, 10, 0, 0, 0, 0]), dx=e([0, -2, 1, 3, 3, 1]), f=f, wa=f, b=e([60, 40, 50, 35, 30, 45]), lean=e([-1, -5, 2, 5, 5, 2]),
                        hy=e([0, -1, 1, 1.5, 1, .5]), mouth=e([0, 0, .3, .4, .2, 0]), brow=1, sway=e([0, 3, -2, -4, -2, 0]), gl=e([.3, .5, 1, .8, .5, .3]), capes=e([0, 2, 5, 6, 4, 1]))
        f = e([150, 200, 236, 112, 78, 64, 84])
        return dict(a1=e([8, 5, 2, 16, 20, 18, 10]), a2=e([-8, -10, -12, -14, -18, -16, -10]), k1=e([0, 0, 0, 8, 6, 4, 0]), k2=e([0, 6, 12, 0, 0, 0, 0]), dx=e([0, -1, -2, 1, 3, 3, 1]), f=f, wa=f, b=e([60, 50, 40, 50, 35, 30, 45]),
                    lean=e([-1, -3, -5, 2, 5, 5, 2]), hy=e([0, -.5, -1, 1, 1.5, 1, .5]), mouth=e([0, 0, 0, .3, .35, .2, 0]), brow=1, sway=e([0, 2, 3, -2, -4, -2, 0]), two=i >= 1, capes=e([0, 1, 2, 4, 5, 3, 1]))
    if anim == 'range':
        f = e([84, 90, 92, 92, 90, 86]); wa = e([70, 86, 90, 90, 88, 80])
        return dict(a1=e([10, 12, 14, 14, 12, 10]), a2=e([-10, -12, -14, -14, -12, -10]), k1=e([0, 4, 6, 6, 2, 0]), f=f, wa=wa, b=90, gl=e([.1, .5, 1, .9, .3, 0]), two=(i in (1, 2, 3)),
                    lean=e([-1, -2, -3, -2, 1, 0]), dx=e([0, -.5, -1.2, -1, 0, 0]), mouth=e([0, .2, .5, .3, 0, 0]), brow=e([0, 1, 1, 1, 0, 0]), sway=e([0, 1, 2, 1, -2, 0]), capes=e([0, 1, 3, 3, 1, 0]))
    if anim == 'cast':   # raise the staff, gather power, thrust it forward
        f = e([60, 112, 142, 142, 100, 90]); wa = e([60, 112, 142, 142, 104, 90])
        return dict(a1=10, a2=-10, k1=e([8, 2, 2, 2, 4, 2]), k2=e([8, 2, 2, 2, 0, 0]), f=f, wa=wa, b=e([40, 100, 130, 135, 100, 80]), dy=e([3, 0, -1, -1, 0, 1]), lean=e([0, -1, -2, -2, 3, 2]), gl=e([0, .35, .8, 1, 1, .5]),
                    two=i >= 1, mouth=e([0, .2, .6, .8, .5, .2]), brow=1, sway=e([0, 3, 4, 4, -3, 0]), capes=e([0, 3, 6, 7, 5, 2]), aura=None if i < 2 else (C('#6ac8ff', 120), e([0, 0, 12, 17, 20, 12])))
    if anim == 'slam':   # staff overhead, then driven into the ground
        f = e([60, 118, 168, 176, 176, 66, 52]); wa = e([150, 168, 176, 178, 178, 175, 172])
        return dict(a1=e([10, 12, 14, 14, 14, 18, 14]), a2=e([-10, -14, -16, -16, -16, -20, -14]), k1=e([6, 2, 2, 2, 2, 12, 10]), k2=e([6, 2, 2, 2, 2, 10, 8]), f=f, wa=wa, b=e([40, 110, 165, 175, 175, 70, 56]), dy=e([2, 0, -1.5, -2.2, -2.2, 3.4, 2.4]),
                    lean=e([0, -2, -4, -5, -5, 3, 4]), gl=e([0, 0, .5, 1, 1, 1, .4]), two=i >= 1, mouth=e([0, .2, .5, .7, .7, .4, .1]), brow=1, sway=e([0, 3, 5, 5, 5, -4, -1]), capes=e([0, 2, 5, 8, 8, 1, 3]),
                    aura=None if i < 2 or i > 5 else (C('#9a7aff', 120), e([0, 0, 12, 17, 19, 22, 0])))
    if anim == 'jump':
        f = e([125, 135, 110])
        return dict(a1=e([22, 38, 18]), a2=e([-12, -28, -30]), k1=e([14, 46, 8]), k2=e([22, 54, 10]), f=f, wa=e([150, 160, 150]), b=e([100, 110, 80]), dy=-2, mouth=e([0, .3, 0]), sway=e([4, 0, -3]), capes=e([4, 9, 6]))
    if anim == 'fall':
        return dict(rot=e([35, 90, 50]), ry=e([-1, 6, 2]), rx=0, f=e([120, 100, 70]), wa=e([160, 140, 120]), b=e([140, 110, 60]), a1=e([20, 10, 15]), a2=e([-10, -5, -10]), k1=e([10, 20, 10]), k2=e([10, 5, 5]), mouth=e([.6, .4, .1]), brow=-1, dy=0)
    return {}


def hero_pose(st, anim, i, n):
    if st['id'] == 'jones': return wiz_pose(st, anim, i, n)
    e = lambda arr: E(arr, i, n); jn = st['id'] == 'john'
    if anim == 'melee':
        if jn:
            f = e([140, 190, 236, 105, 52, 36, 70])
            return dict(a1=e([8, 5, 2, 16, 20, 18, 10]), a2=e([-8, -10, -12, -14, -18, -16, -10]), k1=e([0, 0, 0, 8, 6, 4, 0]), k2=e([0, 6, 12, 0, 0, 0, 0]), dx=e([0, -1, -2, 1, 3, 3, 1]),
                        f=f, wa=f, b=e([60, 50, 40, 50, 35, 30, 45]), lean=e([-1, -3, -5, 2, 5, 5, 2]), hy=e([0, -.5, -1, 1, 1.5, 1, .5]), mouth=e([0, 0, 0, .3, .35, .2, 0]), brow=1, sway=e([0, 2, 3, -2, -4, -2, 0]))
        f = e([150, 190, 228, 100, 55, 40, 65])
        return dict(a1=e([8, 5, 2, 16, 20, 18, 10]), a2=e([-8, -10, -12, -14, -18, -16, -10]), k1=e([0, 0, 0, 8, 6, 4, 0]), k2=e([0, 6, 12, 0, 0, 0, 0]), dx=e([0, -1, -2, 1, 3, 3, 1]),
                    f=f, wa=f + 180, lean=e([-1, -3, -5, 2, 5, 5, 2]), hy=e([0, -.5, -1, 1, 1.5, 1, .5]), mouth=e([0, 0, 0, .3, .35, .2, 0]), brow=1, sway=e([0, 2, 3, -2, -5, -3, 0]))
    if anim == 'range':
        if jn:
            return dict(a1=e([10, 12, 14, 14, 12, 10]), a2=e([-10, -12, -14, -14, -12, -10]), k1=e([0, 4, 6, 6, 2, 0]), k2=e([0, 0, 0, 0, 0, 0]), f=e([86, 90, 90, 90, 92, 88]), wa=90, b=90,
                        bow=e([.2, .55, 1, 1, 0, 0]), arrow=hold([1, 1, 1, 1, 0, 0], i, n) if False else (1 if i < max(1, round(n * 4 / 6)) else 0),
                        lean=e([-1, -2, -3, -2, 1, 0]), dx=e([0, -.5, -1, -1, 0, 0]), hx=e([0, 0, 0, 0, 0, 0]), brow=e([0, 1, 1, 1, 0, 0]), sway=e([0, 1, 2, 1, -2, 0]))
        return dict(a1=e([10, 12, 14, 12, 10, 10]), a2=e([-10, -12, -14, -12, -10, -10]), k1=e([0, 3, 6, 3, 0, 0]), f=e([86, 88, 74, 80, 86, 86]), wa=e([90, 90, 72, 82, 88, 90]),
                    flash=(i == 1) if n >= 5 else (i == 1), lean=e([0, -2, -3, -1, 0, 0]), dx=e([0, -.6, -1.4, -.6, 0, 0]), mouth=0, brow=e([0, 1, 1, 0, 0, 0]), sway=e([0, 2, 3, 0, -1, 0]))
    if anim == 'special':
        if jn:
            f = e([50, 150, 185, 190, 120, 60])
            return dict(a1=10, a2=-10, f=f, wa=f, b=e([40, 120, 150, 160, 100, 50]), dy=e([3, 0, -1, -1, 0, 2]), k1=e([8, 0, 0, 0, 0, 6]), k2=e([8, 0, 0, 0, 0, 6]), lean=e([-1, -1, -2, -2, 3, 2]),
                        aura=None if i == 0 else (C('#ffcf3a', 150), e([0, 12, 17, 21, 23, 15])), mouth=e([0, 0, .6, .8, .5, 0]), brow=1, sway=e([0, 3, 4, 4, -3, 0]))
        f = e([60, 120, 150, 150, 92, 90])
        return dict(a1=10, a2=-10, f=f, wa=f, flash=(i >= n - 2), dy=e([3, 0, -1, -1, 0, 1]), k1=e([8, 0, 0, 0, 0, 3]), k2=e([8, 0, 0, 0, 0, 3]), lean=e([0, -1, -2, -2, 1, 1]),
                    aura=None if i == 0 else (C('#ff6a2a', 150), e([0, 12, 17, 21, 23, 20])), mouth=e([0, 0, .5, .8, .6, .6]), brow=1, sway=e([0, 3, 4, 4, -2, 0]))
    if anim == 'jump':
        f = e([125, 135, 110])
        return dict(a1=e([22, 38, 18]), a2=e([-12, -28, -30]), k1=e([14, 46, 8]), k2=e([22, 54, 10]), f=f, wa=f, b=e([100, 110, 80]), dy=-2, mouth=e([0, .3, 0]), sway=e([4, 0, -3]))
    if anim == 'fall':
        return dict(rot=e([35, 90, 50]), ry=e([-1, 6, 2]), rx=0, f=e([120, 100, 70]), wa=e([120, 100, 70]), b=e([140, 110, 60]), a1=e([20, 10, 15]), a2=e([-10, -5, -10]), k1=e([10, 20, 10]), k2=e([10, 5, 5]), mouth=e([.6, .4, .1]), brow=-1, dy=0)
    return {}


def gait(st, i, n, k):
    """walking cycle shared by all stances. k = stance."""
    ph = 2 * math.pi * i / n; s = math.sin(ph); c = math.cos(ph); run = st.get('run', 0); amp = st.get('swing', 34)
    sf = max(0.0, math.cos(ph) + .25) / 1.25; sb = max(0.0, math.cos(ph + math.pi) + .25) / 1.25     # knee flex of leg 1 / leg 2
    if k == 'zomb':
        A = amp + run * 14
        return dict(a1=A * s * .8, a2=-A * s * .8, k1=26 * sf, k2=26 * sb, f=82 + 6 * c, b=72 - 6 * c, hx=2 + run, hy=-.5 * abs(c) + .25 * math.sin(2 * ph), lean=2 + 4 * run + .8 * math.sin(2 * ph), br=.3 * math.sin(2 * ph), sway=2 * math.sin(ph - 1))
    if k == 'beast':
        return dict(a1=46 * s, a2=-46 * s, k1=48 * sf, k2=48 * sb, f=30 - 52 * s, b=30 + 52 * s, hx=3, hy=-.7 * abs(c), lean=6 + math.sin(2 * ph), br=.3 * math.sin(2 * ph), sway=3 * math.sin(ph - 1))
    return dict(a1=amp * s, a2=-amp * s, k1=34 * sf, k2=34 * sb, f=22 - 34 * s, b=22 + 34 * s, hy=-.5 * abs(c) + .25 * math.sin(2 * ph), lean=1 + .7 * math.sin(2 * ph), br=.3 * math.sin(2 * ph), sway=2.4 * math.sin(ph - 1))


def pose(st, anim, i, n):
    k = st['stance']; e = lambda arr: E(arr, i, n)
    if k == 'hero' and anim in ('melee', 'range', 'special', 'jump', 'fall', 'cast', 'slam'): return hero_pose(st, anim, i, n)
    ph = 2 * math.pi * i / n; s = math.sin(ph); c = math.cos(ph)
    if anim == 'stand':
        br = .55 * math.sin(ph); sw = 2 * math.sin(ph - 1)
        if k == 'hero': return dict(a1=9, a2=-8, k1=2, k2=3, f=26 + 3 * math.sin(ph - .8), b=14 - 3 * math.sin(ph - .8), br=br, hy=-.3 * math.sin(ph - .6), lean=.4 * s, sway=sw, mouth=0)
        if k == 'zomb': return dict(a1=6, a2=-6, k1=3, k2=5, f=82 + 5 * math.sin(ph), b=70 - 5 * math.sin(ph), hx=2, hy=-.3 * math.sin(ph - .6), lean=2 + .5 * s, br=br, sway=sw)
        if k == 'beast': return dict(a1=14, a2=-12, k1=10, k2=14, f=15 + 4 * s, b=5 - 4 * s, hx=2, hy=-.4 * math.sin(ph - .6), lean=4 + .6 * s, br=br * 1.4, sway=sw * 1.4)
        return dict(a1=8, a2=-8, k1=2, k2=3, f=30 + 3 * math.sin(ph - .8), b=18 - 3 * math.sin(ph - .8), hy=-.3 * math.sin(ph - .6), br=br, sway=sw)
    if anim == 'walk':
        d = gait(st, i, n, k)
        if k == 'hero': d['brow'] = 0
        return d
    if anim == 'swing':   # skeleton sword: wind-up, strike, recover (5 fixed frames: the engine picks them by index)
        f = e([205, 225, 120, 55, 40])
        return dict(a1=e([6, 8, 12, 14, 10]), a2=e([-6, -8, -10, -12, -8]), k1=e([0, 4, 0, 4, 0]), k2=e([0, 6, 8, 0, 0]), f=f, wa=f, b=e([60, 70, 40, 30, 30]), lean=e([-1, -3, 2, 4, 3]), hy=e([0, -1, 1, 2, 1]), brow=1, sway=e([0, 2, -3, -3, 0]))
    if anim == 'shoot':
        return dict(a1=10, a2=-10, k1=e([0, 4, 4, 0]), f=90, wa=90, b=90, bow=e([.2, .6, 1, 0]), arrow=1 if i < n - 1 else 0, lean=e([-1, -2, -2, 0]))
    if anim == 'throw':
        if st.get('strand'):
            return dict(a1=8, a2=-8, k1=e([0, 6, 8, 2]), f=e([100, 140, 85, 85]), b=e([70, 90, 80, 80]), lean=e([-1, -2, 3, 2]), strand=e([0, 0, 14, 22]), hx=e([0, -1, 2, 1]), sway=e([0, 2, -3, -1]))
        return dict(a1=8, a2=-8, k1=e([0, 8, 10, 2]), k2=e([0, 4, 0, 0]), f=e([160, 190, 70, 40]), b=e([70, 80, 70, 60]), rock=1 if i < n * .5 else 0, lean=e([0, -2, 3, 2]), hx=e([0, -1, 2, 1]), mouth=e([.3, .3, .6, .3]), sway=e([0, 2, -3, -1]))
    if anim == 'cast':
        f = e([110, 150, 175, 175, 95]); d = dict(a1=8, a2=-8, k1=e([0, 4, 4, 4, 0]), f=f, b=e([60, 80, 100, 100, 70]), wa=f, lean=e([0, -1, -2, -2, 3]), mouth=e([0, 0, .5, .5, .3]), sway=e([0, 2, 3, 3, -2]))
        if i >= n * .4 and i <= n - 1: d['orb'] = (e([0, 0, -2, 0, 8]), e([0, 0, -9, -10, 0]), e([0, 0, 5, 8, 7]), st.get('orbcol', C('#ffd45a', 190)))
        return d
    if anim == 'summon':
        f = e([120, 160, 178, 165]); return dict(a1=8, a2=-8, f=f, b=e([120, 160, 178, 165]), wa=f, lean=e([0, -1, -2, -1]), hy=e([0, -1, -1, 0]), hx=e([0, -1, -2, -1]), mouth=e([0, .3, .6, .4]),
                aura=(C('#a35bff', 140), e([0, 12, 17, 20])) if i else None, capes=e([0, 3, 7, 5]), sway=e([0, 3, 5, 3]))
    if anim == 'pounce':   # 5 fixed frames: crouch, coil, leap up, leap down, land
        if i <= 1: return dict(dy=e([3, 5]), a1=e([30, 40]), a2=e([-20, -30]), k1=e([30, 50]), k2=e([40, 60]), f=e([-20, -40]), b=e([-10, -30]), lean=e([-2, -4]), hx=-1, hy=2, sway=-2)
        if i <= 3: return dict(rot=[0, 0, -26, -38][i], ry=[0, 0, -6, -6][i], a1=-35, a2=-48, k1=30, k2=40, f=[0, 0, 100, 110][i], b=[0, 0, 95, 105][i], lean=4, hx=3, mouth=.8, sway=4)
        return dict(dy=3, a1=30, a2=-20, k1=40, k2=20, f=70, b=60, lean=3, hy=1, sway=-2)
    if anim == 'howl':
        return dict(a1=10, a2=-10, k1=6, k2=6, f=e([60, 130, 160, 165, 140]), b=e([50, 120, 150, 160, 130]), wa=e([60, 130, 160, 165, 140]), hx=e([0, -2, -4, -4, -3]), hy=e([0, -1, -1.5, -1.5, -1]), lean=e([0, -1, -3, -3, -2]), mouth=e([0, .5, 1, 1, .9]), capes=e([0, 2, 4, 4, 3]), sway=e([0, 3, 5, 5, 3]))
    if anim == 'jump':
        return dict(a1=e([22, 38, 18]), a2=e([-12, -28, -30]), k1=e([14, 46, 8]), k2=e([22, 54, 10]), f=e([125, 135, 110]), b=e([100, 110, 80]), dy=-2, capes=e([4, 9, 6]), mouth=.5, sway=e([4, 0, -3]))
    if anim == 'suck':
        return dict(a1=14, a2=-10, k1=8, k2=8, f=e([88, 92, 88, 84]), b=e([80, 86, 82, 78]), lean=e([4, 5, 5, 4]), hx=e([4, 6, 5, 4]), hy=e([2, 3, 3, 2]), mouth=e([.2, .7, .3, .8]), capes=3, sway=e([0, 2, 0, 2]))
    return {}
