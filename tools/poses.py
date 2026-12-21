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


TUCK = dict(a1=30, a2=-18, k1=44, k2=54)   # legs pulled up for the jump attacks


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
    if anim == 'melee2':   # 2nd hit of the chain: the staff (or sword) swept UP from low to high
        f = e([70, 25, 12, 70, 150, 205, 185])
        return dict(a1=e([8, 12, 16, 18, 14, 10, 8]), a2=e([-8, -12, -16, -16, -12, -10, -8]), k1=e([0, 4, 8, 8, 4, 0, 0]), dx=e([0, 1, 2, 3, 2, 1, 0]), f=f, wa=f, b=e([50, 30, 20, 50, 100, 130, 110]), lean=e([0, -3, -4, 1, 5, 5, 2]), hy=e([0, .5, 1, 0, -1, -1, 0]), mouth=e([0, 0, .2, .4, .3, .1, 0]), brow=1,
                    sway=e([0, 2, 2, -2, -4, -2, 0]), two=i >= 2, gl=e([.2, .3, .5, 1, .8, .4, .2]) if sw else 0, capes=e([0, 2, 4, 6, 5, 3, 1]))
    if anim == 'melee3':   # 3rd hit: two-handed overhead slam with a glowing tip, stepping in
        f = e([140, 200, 250, 262, 100, 40, 28, 55])
        return dict(a1=e([8, 4, 0, 0, 22, 26, 24, 12]), a2=e([-8, -12, -16, -18, -20, -22, -20, -10]), k1=e([0, 0, 0, 4, 12, 10, 6, 0]), k2=e([0, 8, 14, 16, 0, 0, 0, 0]), dx=e([0, -1, -2, -2, 2, 5, 5, 2]), f=f, wa=f, b=e([60, 90, 140, 150, 80, 40, 30, 40]), two=i >= 1,
                    lean=e([-1, -4, -7, -8, 4, 8, 8, 3]), hy=e([0, -.6, -1.2, -1.4, 1.5, 2, 1.5, .5]), mouth=e([0, 0, .1, .2, .6, .7, .4, 0]), brow=1, sway=e([0, 2, 4, 4, -4, -6, -3, 0]), gl=e([.3, .5, .8, 1, 1, 1, .7, .3]) if sw else 0, capes=e([0, 3, 6, 8, 8, 6, 3, 1]))
    if anim == 'jmelee':   # jump attack: staff raised behind, then swung down in an arc below him
        f = e([150, 210, 236, 100, 40, 28])
        return dict(TUCK, f=f, wa=f, b=e([60, 100, 130, 80, 50, 40]), dy=-6, two=i >= 1, lean=e([0, -3, -5, 2, 5, 4]), mouth=e([0, 0, .2, .5, .3, 0]), brow=1, sway=e([0, 2, 3, -2, -3, 0]), capes=e([2, 5, 8, 7, 4, 2]))
    if anim == 'jrange':   # jump attack: staff pointed down-forward, three bolts leave the crystal
        f = e([100, 70, 58, 55, 58, 70]); wa = e([95, 62, 46, 42, 46, 62])
        return dict(TUCK, f=f, wa=wa, b=e([80, 70, 60, 60, 60, 70]), dy=-6, gl=e([.1, .5, 1, 1, .4, 0]), two=(i in (1, 2, 3, 4)), lean=e([0, -1, -2, -2, 0, 0]), mouth=e([0, .2, .5, .4, 0, 0]), brow=1, sway=e([0, 1, 2, 1, 0, 0]), capes=e([2, 5, 8, 8, 5, 3]))
    if anim == 'combo':   # Staff slam on the ground, lightning zaps out of him (same wind-up and slam as the Earthquake cast)
        return wiz_pose(st, 'slam', i, n)
    if anim == 'jump':
        f = e([125, 135, 110])
        return dict(a1=e([22, 38, 18]), a2=e([-12, -28, -30]), k1=e([14, 46, 8]), k2=e([22, 54, 10]), f=f, wa=e([150, 160, 150]), b=e([100, 110, 80]), dy=-2, mouth=e([0, .3, 0]), sway=e([4, 0, -3]), capes=e([4, 9, 6]))
    if anim == 'fall':
        return dict(rot=e([35, 90, 50]), ry=e([-1, 6, 2]), rx=0, f=e([120, 100, 70]), wa=e([160, 140, 120]), b=e([140, 110, 60]), a1=e([20, 10, 15]), a2=e([-10, -5, -10]), k1=e([10, 20, 10]), k2=e([10, 5, 5]), mouth=e([.6, .4, .1]), brow=-1, dy=0)
    return {}


def claw_pose(st, anim, i, n):
    """Jaggy (and his werewolf form): fast double claw rake, Command call, and the transformation howl."""
    e = lambda arr: E(arr, i, n); ww = st.get('ww', False); ex = 3 if ww else 0
    if anim == 'melee':   # front claw rakes down, then the back claw
        return dict(a1=e([8, 5, 2, 16, 22, 20, 10]), a2=e([-8, -10, -12, -14, -20, -18, -10]), k1=e([0, 0, 4, 10, 8, 4, 0]), k2=e([0, 6, 10, 2, 0, 0, 0]), dx=e([0, -1, -2, 2, 4, 4, 1]),
                    f=e([140, 205, 238, 90, 34, 40, 64]), b=e([60, 70, 78, 160, 220, 98, 44]), lean=e([-1, -3, -4 - ex * .3, 3, 6 + ex * .4, 6, 3]), hy=e([0, -.5, -1, 1, 1.5, 1, .5]),
                    mouth=e([0, .2, .3, .7, .8, .5, 0]), brow=1, sway=e([0, 2, 3, -2, -4, -2, 0]))
    if anim == 'range':   # Command: throw an arm up, point at the enemy, call out
        return dict(a1=e([8, 10, 12, 14, 12, 8]), a2=e([-8, -10, -12, -14, -12, -8]), k1=e([0, 4, 6, 6, 2, 0]), f=e([60, 130, 165, 98, 90, 80]), b=e([40, 60, 110, 70, 60, 50]),
                    lean=e([0, -2, -3, 1, 3, 1]), dx=e([0, -.5, -1, 0, 1, 0]), mouth=e([0, .5, .9, .8, .4, 0]), hy=e([0, -1, -1.6, -.6, 0, 0]), brow=1, sway=e([0, 2, 3, 0, -2, 0]))
    if anim == 'melee2':   # 2nd hit: the back claw rakes UP in a rising uppercut slash
        return dict(a1=e([8, 12, 16, 20, 18, 10]), a2=e([-8, -12, -16, -18, -14, -8]), k1=e([0, 6, 10, 10, 4, 0]), k2=e([0, 0, 0, 2, 0, 0]), dx=e([0, 1, 3, 5, 4, 1]),
                    f=e([100, 60, 40, 80, 120, 90]), b=e([40, 10, 0, 70, 160, 200]), lean=e([0, -3, -4 - ex * .3, 3, 7 + ex * .4, 3]), hy=e([0, .5, 1, 0, -1, 0]), mouth=e([0, .2, .3, .7, .8, .3]), brow=1, sway=e([0, 2, 3, -3, -4, 0]))
    if anim == 'melee3':   # 3rd hit: both claws raised, then a savage double slam forward with a lunge
        return dict(a1=e([8, 6, 4, 22, 28, 26, 14, 8]), a2=e([-8, -12, -16, -22, -24, -22, -12, -8]), k1=e([0, 0, 4, 14, 12, 8, 2, 0]), k2=e([0, 8, 14, 4, 0, 0, 0, 0]), dx=e([0, -1, -3, 3, 7, 7, 3, 0]),
                    f=e([120, 200, 250, 255, 95, 30, 22, 50]), b=e([100, 190, 240, 250, 100, 38, 30, 55]), lean=e([-1, -4, -7 - ex * .4, 5, 10 + ex * .5, 9, 4, 0]), hy=e([0, -.8, -1.4, 1.5, 2.2, 2, 1, 0]), mouth=e([0, .3, .6, 1, 1, .8, .4, 0]), brow=1, sway=e([0, 2, 4, -4, -6, -4, -1, 0]))
    if anim == 'jmelee':   # jump attack: both claws raked down in a big arc below him
        return dict(TUCK, f=e([160, 215, 238, 100, 28, 12]), b=e([140, 190, 215, 110, 36, 22]), dy=-4, lean=e([0, -3, -4 - ex * .3, 3, 6, 5]), mouth=e([0, .2, .4, .8, .7, .2]), brow=1, sway=e([0, 2, 3, -3, -4, -1]), hy=e([0, -.5, -1, 1, 1.5, 1]))
    if anim == 'combo':   # Howl on the spot: head back, chest out, a pale shock ring
        f = e([50, 150, 185, 190, 150, 70])
        return dict(a1=10, a2=-10, f=f, wa=f, b=e([40, 120, 150, 160, 120, 50]), dy=e([3, 0, -1, -1, 0, 2]), k1=e([8, 0, 0, 0, 0, 6]), k2=e([8, 0, 0, 0, 0, 6]), lean=e([-1, -1, -2, -2, 2, 1]),
                    aura=None if i == 0 else (C('#ffe0d0', 110), e([0, 9, 13, 16, 15, 8])), mouth=e([0, .6, 1, 1, .8, 0]), brow=1, sway=e([0, 3, 4, 4, -2, 0]), hy=e([0, -1.4, -2.2, -2.4, -1.4, 0]))
    if anim == 'special':   # transformation: crouch, throw the head back and howl
        f = e([50, 150, 185, 190, 120, 60])
        return dict(a1=10, a2=-10, f=f, wa=f, b=e([40, 120, 150, 160, 100, 50]), dy=e([3, 0, -1, -1, 0, 2]), k1=e([8, 0, 0, 0, 0, 6]), k2=e([8, 0, 0, 0, 0, 6]), lean=e([-1, -1, -2, -2, 3, 2]),
                    aura=None if i == 0 else (C('#ff3a20', 150), e([0, 12, 17, 21, 23, 15])), mouth=e([0, 0, .8, 1, .7, 0]), brow=1, sway=e([0, 3, 4, 4, -3, 0]), hy=e([0, -1, -2, -2.4, -1, 0]))
    return {}


def brute_pose(st, anim, i, n):
    """Jragon: slow, heavy, two-handed axe. Wide stance, big wind-ups, a lunge on every swing."""
    e = lambda arr: E(arr, i, n)
    if anim == 'stand':
        ph = 2 * math.pi * i / n; s_ = math.sin(ph)
        return dict(a1=9, a2=-9, k1=7, k2=9, f=48 + 3 * s_, wa=150 + 3 * s_, b=36 - 3 * s_, two=True, br=.8 * s_, hy=-.4 * math.sin(ph - .6), lean=3 + .5 * s_, sway=2 * math.sin(ph - 1), mouth=0, brow=1)
    if anim == 'walk':
        ph = 2 * math.pi * i / n; s_ = math.sin(ph); c_ = math.cos(ph); sf = max(0.0, c_ + .25) / 1.25; sb = max(0.0, math.cos(ph + math.pi) + .25) / 1.25
        return dict(a1=28 * s_, a2=-28 * s_, k1=30 * sf, k2=30 * sb, f=46 - 14 * s_, wa=152 - 4 * s_, b=34 + 14 * s_, two=True, dy=.6, hy=-.9 * abs(c_), lean=4 + 1.2 * math.sin(2 * ph), br=.6 * math.sin(2 * ph), sway=3 * math.sin(ph - 1), brow=1)
    if anim == 'melee':   # 1st hit: axe hauled up behind the head, then a heavy diagonal chop down in front
        f = e([150, 195, 238, 258, 96, 44, 34, 60])
        return dict(a1=e([8, 5, 2, 0, 20, 24, 22, 12]), a2=e([-8, -10, -14, -16, -20, -22, -20, -10]), k1=e([0, 0, 2, 6, 12, 8, 6, 0]), k2=e([0, 6, 12, 14, 0, 0, 0, 0]), dx=e([0, -1, -2, -3, 2, 5, 5, 2]),
                    f=f, wa=f, b=e([50, 80, 120, 140, 80, 40, 34, 44]), two=True, lean=e([0, -3, -6, -8, 4, 9, 9, 4]), hy=e([0, -.6, -1.2, -1.5, 1.5, 2, 1.5, .5]), mouth=e([0, 0, .1, .2, .7, .8, .4, 0]), brow=1, sway=e([0, 2, 4, 5, -4, -6, -3, 0]))
    if anim == 'melee2':   # 2nd hit: back-swing, the axe sweeps UP from low to high
        f = e([60, 28, 10, 70, 150, 210, 200])
        return dict(a1=e([8, 12, 16, 20, 16, 10, 8]), a2=e([-8, -12, -16, -18, -14, -10, -8]), k1=e([0, 6, 10, 10, 4, 0, 0]), dx=e([0, 1, 2, 4, 4, 2, 0]), f=f, wa=f, b=e([40, 24, 14, 50, 100, 130, 120]), two=True, flipaxe=1,
                    lean=e([0, -4, -5, 2, 7, 6, 2]), hy=e([0, .6, 1, 0, -1, -1.2, 0]), mouth=e([0, 0, .2, .5, .6, .3, 0]), brow=1, sway=e([0, 2, 3, -2, -5, -3, 0]))
    if anim == 'melee3':   # 3rd hit: both hands, axe raised high over the back, then a crushing overhead strike with a big lunge
        f = e([150, 210, 262, 280, 280, 100, 30, 18, 40])
        return dict(a1=e([8, 4, 0, -2, 0, 24, 28, 26, 12]), a2=e([-8, -12, -16, -20, -20, -22, -24, -22, -10]), k1=e([0, 0, 2, 4, 6, 14, 12, 8, 0]), k2=e([0, 8, 16, 18, 18, 0, 0, 0, 0]), dx=e([0, -1, -2, -3, -3, 3, 7, 7, 3]),
                    f=f, wa=f, b=e([60, 100, 150, 170, 170, 80, 36, 26, 40]), two=True, lean=e([0, -4, -8, -10, -10, 5, 11, 11, 4]), hy=e([0, -.6, -1.4, -1.8, -1.8, 1.6, 2.4, 2, .5]), mouth=e([0, 0, .2, .4, .5, .9, .8, .4, 0]), brow=1, sway=e([0, 2, 4, 5, 5, -4, -7, -4, 0]))
    if anim == 'range':   # axe rests on the shoulder, the free hand throws a fireball forward
        return dict(a1=e([10, 12, 14, 14, 12, 10]), a2=e([-10, -12, -14, -14, -12, -10]), k1=e([4, 8, 10, 10, 6, 4]), f=e([140, 150, 160, 160, 156, 150]), wa=e([190, 196, 200, 200, 198, 194]), b=e([40, 80, 98, 96, 90, 70]), bext=1.4,
                    bfire=hold([5.5, 8, 9.5, 0, 0, 0], i, n) if False else (None if i >= 3 else [5.5, 8, 9.5][i]), lean=e([0, -2, -4, -2, 2, 1]), dx=e([0, -.5, -1.4, -1, 0, 0]), mouth=e([0, .3, .6, .4, .1, 0]), brow=1, sway=e([0, 1, 2, 1, -1, 0]), hy=e([0, -.4, -.8, -.4, 0, 0]))
    if anim == 'special':   # axe hoisted overhead in two hands, then slammed into the ground in front of him
        f = e([150, 200, 250, 280, 282, 70, 20, 14, 18]); aur = None if i < 3 or i > 6 else (C('#ff5a1a', 140), e([0, 0, 0, 12, 18, 22, 24, 20, 0]))
        return dict(a1=e([8, 6, 2, -2, -2, 20, 26, 24, 14]), a2=e([-8, -12, -16, -20, -20, -24, -26, -22, -12]), k1=e([0, 0, 4, 6, 6, 18, 14, 10, 4]), k2=e([0, 8, 16, 18, 18, 0, 0, 0, 0]), dx=e([0, -1, -2, -3, -3, 3, 6, 6, 4]), dy=e([0, 0, -1, -2, -2.4, 2.6, 4, 4, 2]),
                    f=f, wa=f, b=e([60, 100, 150, 175, 178, 80, 40, 30, 36]), two=True, lean=e([0, -3, -7, -10, -10, 6, 11, 12, 6]), hy=e([0, -.6, -1.6, -2.2, -2.2, 1.6, 2.6, 2.4, 1]), mouth=e([0, .2, .5, .9, 1, .9, .6, .3, 0]), brow=1,
                    sway=e([0, 2, 4, 6, 6, -5, -7, -5, -2]), aura=(aur[0], aur[1]) if aur else None)
    if anim == 'jmelee':   # jump attack: axe raised, then swung down in a big arc below him
        f = e([160, 215, 250, 110, 40, 22, 30])
        return dict(TUCK, f=f, wa=f, b=e([80, 120, 150, 90, 44, 34, 40]), dy=-5, two=True, lean=e([0, -3, -6, 3, 7, 7, 4]), mouth=e([0, 0, .3, .8, .6, .2, 0]), brow=1, sway=e([0, 2, 4, -3, -5, -2, 0]), hy=e([0, -.5, -1, 1, 1.5, 1, .5]))
    if anim == 'jrange':   # jump attack: axe on the shoulder, fireball hurled down-forward
        return dict(TUCK, f=e([140, 120, 100, 96, 100, 120]), wa=e([190, 196, 200, 200, 196, 190]), b=e([60, 70, 52, 50, 52, 60]), bext=1.4, dy=-5, bfire=None if i >= 3 else [5.5, 8, 9.5][i], lean=e([0, -1, -3, -2, 0, 0]), mouth=e([0, .2, .5, .4, 0, 0]), brow=1, sway=e([0, 1, 2, 1, 0, 0]))
    if anim == 'combo':   # flamethrower: inhale (0-1), then a loop of breathing fire (2-5) with the head thrown forward
        if i < 2:
            return dict(a1=e([8, 12]), a2=e([-8, -12]), k1=e([4, 8]), k2=e([4, 8]), f=e([30, 24]), wa=e([205, 222]), b=e([20, 14]), two=False, lean=e([-2, -7]), hy=e([0, -2.4]), dy=e([0, 1]), mouth=e([.2, .4]), brow=1, aura=None if i == 0 else (C('#ff7a2a', 110), 12), sway=e([0, 3]))
        j = i - 2; ph = j * math.pi / 2
        return dict(a1=14, a2=-14, k1=8, k2=10, dx=2, f=22, wa=222, b=14, two=False, lean=5 + math.sin(ph) * 1.2, hy=1.2, hx=2, mouth=1, mfire=1.0 + .18 * math.sin(ph + 1) + .12 * (j % 2), brow=1, sway=2 * math.sin(ph), aura=(C('#ff7a2a', 90), 12 + 2 * math.sin(ph)))
    if anim == 'jump':
        f = e([128, 140, 118])
        return dict(a1=e([22, 38, 18]), a2=e([-12, -28, -30]), k1=e([14, 46, 8]), k2=e([22, 54, 10]), f=f, wa=e([170, 178, 160]), b=e([90, 110, 80]), two=True, dy=-2, mouth=e([0, .4, 0]), sway=e([4, 0, -3]))
    if anim == 'fall':
        return dict(rot=e([35, 90, 50]), ry=e([-1, 6, 2]), rx=0, f=e([120, 100, 70]), wa=e([160, 140, 120]), b=e([140, 110, 60]), a1=e([20, 10, 15]), a2=e([-10, -5, -10]), k1=e([10, 20, 10]), k2=e([10, 5, 5]), mouth=e([.6, .4, .1]), brow=-1, dy=0)
    return {}


def hero_pose(st, anim, i, n):
    if st['id'] == 'jones': return wiz_pose(st, anim, i, n)
    if st['id'] == 'jaggy' and anim in ('melee', 'range', 'special', 'jmelee', 'combo', 'melee2', 'melee3'): return claw_pose(st, anim, i, n)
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
    if anim == 'melee2':   # 2nd hit of the chain: an upward slash (low to high)
        f = e([70, 28, 12, 60, 150, 205]); lg = dict(a1=e([8, 12, 16, 18, 14, 10]), a2=e([-8, -12, -16, -16, -12, -10]), k1=e([0, 4, 8, 8, 4, 0]), dx=e([0, 1, 2, 3, 2, 1]))
        if jn: return dict(lg, f=f, wa=f, b=e([50, 30, 20, 50, 100, 130]), lean=e([0, -3, -4, 1, 5, 4]), hy=e([0, .5, 1, 0, -1, -1]), mouth=e([0, 0, .2, .4, .3, 0]), brow=1, sway=e([0, 2, 2, -2, -4, -2]), two=i >= 2)
        return dict(lg, f=f, wa=f + 180, b=e([50, 40, 30, 50, 80, 100]), lean=e([0, -3, -4, 1, 5, 4]), hy=e([0, .5, 1, 0, -1, -1]), mouth=e([0, 0, .2, .4, .3, 0]), brow=1, sway=e([0, 2, 2, -2, -4, -2]))
    if anim == 'melee3':   # 3rd hit: big two-handed overhead finisher with a lunge
        f = e([140, 200, 250, 262, 100, 40, 28, 55])
        lg = dict(a1=e([8, 4, 0, 0, 22, 26, 24, 12]), a2=e([-8, -12, -16, -18, -20, -22, -20, -10]), k1=e([0, 0, 0, 4, 12, 10, 6, 0]), k2=e([0, 8, 14, 16, 0, 0, 0, 0]), dx=e([0, -1, -2, -2, 2, 5, 5, 2]),
                  lean=e([-1, -4, -7, -8, 4, 8, 8, 3]), hy=e([0, -.6, -1.2, -1.4, 1.5, 2, 1.5, .5]), mouth=e([0, 0, .1, .2, .6, .7, .4, 0]), brow=1, sway=e([0, 2, 4, 4, -4, -6, -3, 0]))
        if jn: return dict(lg, f=f, wa=f, b=e([60, 90, 140, 150, 80, 40, 30, 40]), two=i >= 1)
        return dict(lg, f=f, wa=f + 180, b=e([60, 80, 90, 90, 70, 50, 50, 50]))
    if anim == 'jmelee':
        if jn:   # jump attack: sword raised, then driven straight down, point first (two-handed)
            f = e([150, 140, 60, 6, 10])
            return dict(TUCK, f=f, wa=e([150, 140, 60, 0, 4]), b=e([120, 110, 60, 30, 30]), dy=-6, two=i >= 1, lean=e([-1, -2, 3, 5, 3]), mouth=e([0, 0, .3, .5, .2]), brow=1, sway=e([0, 1, -2, -3, 0]))
        f = e([205, 170, 108, 40, 6, 18])   # Jane: rifle swung in a big downward arc (butt first)
        return dict(TUCK, f=f, wa=f + 180, b=e([90, 80, 70, 60, 60, 60]), dy=-4, lean=e([-1, -3, 1, 5, 6, 3]), mouth=e([0, 0, .3, .4, .2, 0]), brow=1, sway=e([0, 2, -2, -4, -3, 0]))
    if anim == 'jrange':
        if jn:   # jump attack: bow aimed down-forward, three arrows
            return dict(TUCK, f=e([78, 55, 40, 40, 50, 70]), wa=e([80, 52, 36, 36, 46, 70]), b=90, dy=-3, bow=e([.2, .55, 1, 1, 0, 0]), arrow=1 if i < max(1, round(n * 4 / 6)) else 0,
                        lean=e([-1, -2, -3, -2, 1, 0]), dx=e([0, -.5, -1, -1, 0, 0]), brow=e([0, 1, 1, 1, 0, 0]), sway=e([0, 1, 2, 1, -2, 0]))
        return dict(TUCK, f=e([160, 205, 125, 50, 22, 28]), noweapon=1, gren=1 if i < 3 else 0, b=e([60, 70, 70, 60, 50, 50]), dy=-4, lean=e([-1, -3, 2, 5, 5, 3]), mouth=e([0, .2, .5, .3, 0, 0]), brow=1, sway=e([0, 2, -2, -4, -2, 0]))
    if anim == 'combo':
        if jn:   # whirlwind: the sword makes two full turns (45 degrees per frame)
            f = 270 + 45 * i if i < n - 1 else 70
            return dict(a1=16, a2=-16, k1=10, k2=10, f=f, wa=f, b=f + 180, two=True, lean=e([-2, 2, -2, 2, -2, 2, -2, 2, -2, 2, -2, 2, -2, 2, -2, 0]) if n == 16 else 0, brow=1, mouth=.4, sway=e([-3, 3, -3, 3, -3, 3, -3, 3, -3, 3, -3, 3, -3, 3, -3, 0]) if n == 16 else 0)
        # Jane: grenade lobbed forward (rifle slung, hand empty after the throw)
        return dict(a1=10, a2=-12, k1=e([0, 6, 10, 4, 2, 0, 0]), k2=e([0, 4, 0, 0, 0, 0, 0]), f=e([120, 175, 220, 125, 78, 70, 82]), noweapon=1, gren=1 if i < 4 else 0, b=e([60, 70, 80, 70, 60, 60, 60]),
                    lean=e([0, -2, -4, 2, 4, 3, 1]), dx=e([0, -1, -2, 1, 2, 1, 0]), mouth=e([0, .2, .5, .5, .2, 0, 0]), brow=1, sway=e([0, 2, 3, -2, -3, -1, 0]))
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
    if st['id'] == 'jragon': return brute_pose(st, anim, i, n)
    if (k == 'hero' or st['id'] == 'jaggy') and anim in ('melee', 'range', 'special', 'jump', 'fall', 'cast', 'slam', 'jmelee', 'jrange', 'combo', 'melee2', 'melee3'): return hero_pose(st, anim, i, n)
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
