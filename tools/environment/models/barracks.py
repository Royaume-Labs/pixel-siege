"""Where the garrison slept, ate, was nursed and drew its rifles."""
import math

import furniture as u
from battlefield import KHAKI, cases, helmet, rifle, shells
from common import RED, lantern, new
from rooms import Room, sealed
from town import rubble, town

CANVAS = (0.42, 0.45, 0.31)
W, H = 4.6, 4.7


def bow(k=1.0, n=12, h=H):
    return [(math.cos(i / n * math.pi) * W * k, 0.6 + math.sin(i / n * math.pi) * (h - 0.6) * k) for i in range(n + 1)]


def hut(name, length, tint, state="open", fit="beds"):
    """A half-round barrack on a concrete sill. `sealed` is nailed shut, `burnt` lost half of its sheets."""
    m = new(name)
    half = length / 2
    out, lin = bow(), bow(0.965)
    burnt = state == "burnt"
    open_ = state == "open"
    end = 0.0 if burnt else half
    skin = [(W, -0.3), *out, (-W, -0.3), (-W * 0.965, -0.3), *lin[::-1], (W * 0.965, -0.3)]
    m.extrude("x", -half, end, skin, "metal", (0.24, 0.2, 0.19) if burnt else tint)
    for s in (-1, 1):
        m.box(-half - 0.2, half + 0.2, -0.4, 0.55, s * 4.1, s * (W + 0.2), "trim", 0.75, ch=0.1)
    m.box(-half - 0.1, half + 0.1, -0.3, 0.05, -4.2, 4.2, "planks", 0.3 if burnt else 0.6)
    hole = [(-1.0, 0.05), (1.0, 0.05), (1.0, 2.3), (-1.0, 2.3)]
    for s, facing in ((-1, "w"), (1, "e")):
        x = s * half
        if burnt and s > 0:
            continue
        cap = [(W + 0.15, -0.3), *[(a * 1.03, 0.6 + (y - 0.6) * 1.035) for a, y in out], (-W - 0.15, -0.3)]
        m.extrude("x", x - 0.3, x + 0.3, cap, "bunker", 0.4 if burnt else 0.7, [hole] if open_ else ())
        f = m.on(facing, x + s * 0.3, 0)
        for a in (-2.4, 2.4):
            f.window(a, 1.4, 1.2, 1.0, 9 if burnt else (length + int(a)) % 6, "steel", 0.5)
        if open_:
            for a in (-1.0, 1.0):
                f.box(a - 0.09, a + 0.09, 0, 2.4, -0.65, 0.06, "steel", 0.5)
            f.box(-1.0, 1.0, 2.3, 2.42, -0.65, 0.06, "steel", 0.5, bottom=True)
            p = f.at(-0.9, 0, -0.3)
            m.doors.append([round(v, 2) for v in (*p, f.turn, 1.8, 2.2, 1, 1 if s > 0 else 0)])
            for a, b in ((-W, -1.0), (1.0, W)):
                m.solid(x - 0.3, x + 0.3, -1, 4, a, b)
            m.solid(x - 0.3, x + 0.3, 2.3, 4, -1.0, 1.0)
        else:
            sealed(f, 0)
        if not burnt:
            lantern(m, x + s * 0.7, 2.95, 0, 10, 1.0, 1.8)
    n = int(length / 5)
    for i in range(n):
        a = (i + 0.5) / n * length - half
        if a > end:
            continue
        for s, facing in ((-1, "n"), (1, "s")):
            m.box(a - 0.9, a + 0.9, 1.2, 2.9, s * 4.12, s * 4.75, "metal", 0.3 if burnt else 0.62, ch=0.05)
            m.on(facing, a, s * 4.76).window(0, 1.45, 1.2, 1.0, 9 if burnt else (i * 3 + length) % 12, "steel", 0.5)
    m.lathe(-length * 0.2, 0, [(0.35, H - 0.1), (0.35, H + 1.1), (0.55, H + 1.15), (0, H + 1.6)], 8, "steel", 0.5)
    if burnt:
        for k in range(1, 6):
            x = k / 5 * half - 0.2
            m.extrude("x", x - 0.07, x + 0.07, skin if k % 2 else [(W, -0.3), *out[:8 - k // 2], *lin[:8 - k // 2][::-1], (W * 0.965, -0.3)], "steel", 0.25)
        rubble(m, half * 0.45, 0, half * 0.8, 6.6, 1.5, length, 0.45)
        m.fire(1.6, 1.0, 0.8, 1.3)
        m.fire(-half * 0.4, H + 0.1, 0.4, 0.9)
        m.mark("soot", half * 0.5, 0, 12, 12)
        m.solid(-half - 0.3, 0, -1, H * 0.86, -W, W)
        m.solid(0, half, 0, 0.8, -W, W)
        return
    if not open_:
        m.solid(-half - 0.3, half + 0.3, -1, H * 0.86, -W, W)
        return
    for s in (-1, 1):
        m.solid(-half, half, -1, 2.4, s * 3.95, s * W)
        m.solid(-half, half, 2.3, 3.4, s * 3.0, s * W)
    m.solid(-half, half, 3.3, 4.2, -W, W)
    i = m.inner()
    r = Room(i, -half + 0.3, half - 0.3, -3.95, 3.95, 4.4)
    for s in (-1, 1):
        i.box(-half + 0.3, half - 0.3, 0, 2.1, s * 3.95, s * 4.12, "timber", 0.8)
    for x in (-half * 0.5, half * 0.5):
        r.lamp(x, 0, 0.85, x > 0, True, 9)
    (beds if fit == "beds" else wash)(i, r, half)


def beds(i, r, half):
    """Bunks down both sides, kit bags at their feet; the alarm caught them asleep."""
    n, s = r.on("n"), r.on("s")
    count = int((r.w - 2.4) / 1.9)
    for k in range(count):
        a = -half + 1.9 + k * 1.9
        u.bunk(n, a, k)
        if k == 2:
            u.lockers(s, -a, 3)
        else:
            u.bunk(s, -a, k + 1)
        if k % 2:
            i.box(a + 0.6, a + 1.0, 0.05, 0.8, 1.7, 2.1, "cloth", (0.4, 0.44, 0.28), ch=0.08)
            i.box(a + 0.62, a + 0.98, 0.05, 0.25, -2.2, -1.9, "rubber", 0.8)
    u.lockers(n, half - 1.6, 3, open_one=0)
    u.gunrack(s, -half + 1.7, 1.7, missing=(0, 1, 3, 4))
    i.body(-half + 1.9 + 1.9, -2.9, 0, 0, 0.62)
    i.body(half * 0.35, 0.2, 1.4, 1)
    i.mark("pool", half * 0.35, 0.2, 2.2)
    i.mark("smear", 0, 0.3, 1.3, 5, 1.5)
    i.mark("papers", -half * 0.6, 0.2, 2.2)
    helmet(i, half * 0.35 + 1.1, 0.7, 0.05)
    rifle(i, half * 0.2, -0.5, 0.6, 0.05)


def wash(i, r, half):
    """The ablutions: basins, showers, and a stove that dried the socks."""
    n, s = r.on("n"), r.on("s")
    n.box(-half + 1.6, 2.2, 0.75, 0.95, 0, 0.55, "steel", 0.55, bottom=True)
    n.box(-half + 1.6, 2.2, 0, 0.75, 0, 0.12, "tiles", 0.8)
    n.box(-half + 1.6, 2.2, 1.3, 2.0, 0, 0.03, "steel", 1.0, bottom=True)
    a, b = n.at(-half + 1.6, 0, 0), n.at(2.2, 0, 0.55)
    i.solid(a[0], b[0], 0, 0.95, a[2], b[2])
    for k in range(5):
        i.tube(n.at(-half + 2.2 + k * 1.3, 0.95, 0.12), n.at(-half + 2.2 + k * 1.3, 1.2, 0.3), 0.025, "steel", 0.8)
    for k in range(4):
        x = -half + 1.7 + k * 1.4
        s.box(x, x + 0.06, 0, 2.0, 0, 1.3, "tiles", 0.7, solid=True)
        i.tube(s.at(x + 0.7, 2.0, 0.06), s.at(x + 0.7, 1.95, 0.4), 0.04, "steel", 0.7)
    for k in (2.0, 3.4):
        u.toilet(s, k)
    x = half - 2.4
    i.lathe(x, -2.6, [(0.4, 0.05), (0.42, 1.0), (0.12, 1.15), (0.12, 4.2)], 8, "steel", 0.4)
    i.solid(x - 0.4, x + 0.4, 0, 1.1, -3.0, -2.2)
    i.tube((x - 2, 1.9, -3.4), (x + 1.6, 1.9, -3.2), 0.015, "cloth", 0.7, 3)
    for k in range(5):
        i.box(x - 1.7 + k * 0.6, x - 1.4 + k * 0.6, 1.35, 1.9, -3.36, -3.32, "cloth", (0.7, 0.66, 0.56) if k % 2 else KHAKI, bottom=True)
    i.mark("puddle", -half * 0.4, 0, 4)
    i.mark("hand", half * 0.4, 1.2, 1.2)
    i.body(-half * 0.3, 1.4, 0.4, 1)
    i.mark("pool", -half * 0.3, 1.4, 2)


def tent(name, half, w, eave, ridge, tint, cross=False):
    """Canvas on poles, open at both ends."""
    m = new(name, edge=3)
    s = (ridge - eave) / w
    for q in (-1, 1):
        m.box(-half, half, -0.05, eave, q * (w - 0.04), q * w, "cloth", tint)
        m.solid(-half, half, 0, eave + 0.3, q * (w - 0.3), q * (w + 0.05))
        for x in range(-int(half), int(half) + 1, 3):
            m.tube((x, eave, q * w), (x, 0, q * (w + 1.3)), 0.03, "cloth", 0.7, 3)
            m.tube((x, 0, q * (w - 0.12)), (x, eave, q * (w - 0.12)), 0.05, "wood", 0.5)
    m.gable(-half, half, -w, w, eave, ridge - eave, "cloth", tint, over=0.35, thick=0.1)
    for x, facing in ((-half, "w"), (half, "e")):
        f = m.on(facing, x, 0)
        for q in (-1, 1):
            # The flaps are tied back.
            p = [f.at(q * w, 0, 0), f.at(q * w, eave, 0), f.at(q * w * 0.2, ridge - s * w * 0.2, 0), f.at(q * w * 0.62, 0, 0)]
            m.face(p, "cloth", tint, away=(0, 1, 0))
            m.face(p, "cloth", tuple(c * 0.6 for c in tint), away=(x * 9, 1, 0))
            a, b = f.at(q * w * 0.66, 0, -0.1), f.at(q * w, 0, 0.05)
            m.solid(a[0], b[0], 0, eave, a[2], b[2])
    if cross:
        # Two bars laid on the canvas of each slope.
        up = lambda z: ridge - abs(z) * s + 0.17
        for q in (-1, 1):
            for x0, x1, z0, z1 in ((-0.45, 0.45, 0.7, 3.1), (-1.3, 1.3, 1.45, 2.35)):
                m.face([(x0, up(z0), q * z0), (x1, up(z0), q * z0), (x1, up(z1), q * z1), (x0, up(z1), q * z1)], "cloth", RED, away=(0, -9, 0))
    m.box(-half + 0.1, half - 0.1, -0.2, 0.04, -w + 0.1, w - 0.1, "planks", 0.5)
    return m


def tents():
    m = tent("army-tent", 4.5, 2.8, 1.75, 3.5, CANVAS)
    i = m.inner()
    f, g = i.on("s", 0, -2.45), i.on("n", 0, 2.45)
    for a in (-3, 0.2):
        cot(f, a, (0.4, 0.46, 0.3))
    cot(g, 1.6, (0.46, 0.4, 0.3))
    i.box(-3.4, -2.6, 0, 0.5, 1.6, 2.2, "ammo", (0.5, 0.56, 0.36), solid=True)
    i.box(2.9, 3.5, 0.04, 0.7, -2.3, -1.8, "cloth", (0.4, 0.44, 0.28), ch=0.08)
    i.box(-0.1, 0.1, 2.75, 2.95, -0.1, 0.1, "lamp", 0.8, bottom=True)
    i.light(0, 2.6, 0, 8, 0.9, 1.0)
    i.mark("smear", 2.4, 0.4, 1.2, 4, 1.2)
    i.mark("pool", -0.6, 0.2, 1.7)
    m = tent("medical-tent", 9, 4.4, 2.3, 4.6, (0.6, 0.58, 0.48), True)
    i = m.inner()
    f, g = i.on("s", 0, -4), i.on("n", 0, 4)
    for k in range(6):
        a = -7.4 + k * 2.7
        cot(f, a, (0.72, 0.7, 0.62))
        if k != 2:
            cot(g, a, (0.72, 0.7, 0.62))
        i.tube((a + 0.75, 0, -3.8), (a + 0.75, 1.8, -3.8), 0.025, "steel", 0.8)
        i.box(a + 0.66, a + 0.84, 1.45, 1.78, -3.85, -3.72, "cloth", (0.7, 0.25, 0.2), bottom=True)
        if k in (0, 3, 4):
            i.body(a, -3, 0, 0, 0.5)
        if k in (1, 5):
            i.mark("pool", a, -1.6, 1.8)
    # The operating table, and what was amputated from the evening.
    u.table(i.on("s", 0.8, 0.5), 0, 0, 2.1, 0.8, 0.95, "steel", 0.7)
    i.body(0.8, 0.5, math.pi / 2, 0, 0.96)
    i.mark("pool", 0.9, 1.4, 2.8)
    u.shelf(g, 2.1, 1.8, 1.6, seed=3, full=0.6)
    for k in range(3):
        u.shroud(i.on("s", 4.6 + k * 1.1, 0.6), 0, 0)
    i.mark("smear", -4, 0.4, 1.5, 6, 1.5)
    i.mark("papers", -6.6, 0.6, 2.2)
    for x in (-5, 1, 6):
        i.box(x - 0.15, x + 0.15, 3.4, 3.65, -0.15, 0.15, "flicker" if x == 1 else "lamp", 0.8, bottom=True)
        i.light(x, 3.2, 0, 9, 0.9, 0.8, int(x == 1))


def cot(f, a, tint):
    """A folding bed, its blanket thrown back."""
    f.box(a - 0.42, a + 0.42, 0.38, 0.46, 0, 2.0, "cloth", tint, bottom=True)
    u.legs(f, a - 0.42, a + 0.42, 0.05, 1.95, 0.38, "wood", 0.5, 0.03)
    f.box(a - 0.3, a + 0.3, 0.46, 0.56, 0.08, 0.4, "cloth", 0.92, ch=0.03)
    f.box(a - 0.44, a + 0.3, 0.46, 0.54, 1.1, 1.98, "cloth", tuple(c * 0.7 for c in tint), ch=0.03)
    p, q = f.at(a - 0.42, 0, 0), f.at(a + 0.42, 0, 2.0)
    f.m.solid(p[0], q[0], 0, 0.5, p[2], q[2])


def armoury(name, open_):
    """A bunker under its bank of earth. The one that blew up is shut by its own roof."""
    m = new(name)
    w, d, h = 8, 5.5, 3.2
    tint = 0.75 if open_ else 0.42
    m.box(-w, w, -0.3, h, -d, -d + 0.9, "bunker", tint, solid=True)
    for s in (-1, 1):
        m.box(s * w, s * (w - 0.9), -0.3, h, -d + 0.9, d - 0.9, "bunker", tint, solid=True)
    m.wall("z", d - 0.9, d, -w, w, -0.3, h, "bunker", tint, [(0, 0, 3.2, 2.7, False)], floor=0.0)
    for s in (-1, 1):
        # Wings hold the earth back on both sides of the way in.
        m.box(s * 2.4, s * 2.9, -0.3, 2.4, d, d + 2.6, "bunker", tint, solid=True)
        m.extrude("z", -d, d, [(s * w, -0.3), (s * (w + 2.2), -0.3), (s * w, h)], "hedge", (0.62, 0.6, 0.42))
        m.solid(s * w, s * (w + 1.2), 0, 1.3, -d, d)
    m.extrude("x", -w, w, [(-d, -0.3), (-d - 2.2, -0.3), (-d, h)], "hedge", (0.62, 0.6, 0.42))
    m.solid(-w, w, 0, 1.3, -d - 1.2, -d)
    f = m.on("s", 0, d)
    f.box(-1.8, 1.8, 2.7, 2.95, 0, 0.14, "hazard", bottom=True)
    if open_:
        m.box(-w - 0.2, w + 0.2, h, h + 0.6, -d - 0.2, d + 0.3, "bunker", 0.7, ch=0.12, bottom=True)
        m.solid(-w, w, h, h + 0.6, -d, d)
        m.box(-w + 0.6, w - 0.6, h + 0.6, h + 1.0, -d + 0.4, d - 0.8, "hedge", (0.62, 0.6, 0.42), ch=0.35)
        f.box(-3.6, 3.6, h + 0.02, h + 0.82, 0.3, 0.4, "panel", 0.34, bottom=True)
        f.text("ARMURERIE", 0, h + 0.14, 0.11, d=0.4)
        for s in (-1, 1):
            lantern(m, s * 2.1, 2.6, d + 0.4, 9, 1.0, 1.5)
    if not open_:
        for x, z, r in ((-5, -1.5, 4), (4.6, 0.6, 5)):
            rubble(m, x, z, 7, 7.5, h + 0.7, r, 0.5, solid=False)
        rubble(m, 0, d + 0.6, 4.4, 3, 2.4, 7, 0.55, solid=False)
        m.solid(-w + 0.9, w - 0.9, 0, h, -d + 0.9, d - 0.9)
        m.solid(-2.4, 2.4, 0, 1.6, d - 0.9, d + 1.4)
        m.fire(-4.6, h, 0, 2.0)
        m.fire(3.6, h - 0.4, 2, 1.3)
        m.mark("soot", 0, d + 2, 12, 9)
        cases(m, 0, d + 3.4, 26, 2.6, 4)
        return
    m.box(-w + 0.9, w - 0.9, -0.3, 0.045, -d + 0.9, d - 0.05, "concrete", 0.6)
    i = m.inner()
    r = Room(i, -w + 0.9, w - 0.9, -d + 0.9, d - 0.9, h)
    n = r.on("n")
    for a, gone in ((-4.8, (1, 2, 5)), (-1.6, (0, 3, 4, 7)), (1.6, (2,)), (4.8, (1, 4, 5, 6))):
        u.gunrack(n, a, 2.9, 0.5, gone)
    for side, k in ((r.on("e"), 3), (r.on("w"), 8)):
        u.shelf(side, 0.4, 6.4, 2.2, seed=k, kind="ammo", full=0.7)
    for x in (-3.6, 3.4):
        for y, z in ((0.05, 0), (0.05, 0.95), (0.62, 0.4)):
            i.box(x - 0.6, x + 0.6, y, y + 0.56, z - 0.42, z + 0.42, "ammo", (0.52, 0.58, 0.38), ch=0.02)
        i.solid(x - 0.6, x + 0.6, 0, 0.62, -0.42, 1.37)
        shells(i, x - 0.6, x + 0.6, 1.9, 2.7, 0.05, 0.6, 0.27, 3)
        i.solid(x - 0.6, x + 0.6, 0, 0.65, 1.9, 2.7)
    u.counter(r.at("s", 0, 0.2), 0, 0, 2.6, 1.0, tint=0.5)
    rifle(i, 0.2, 0.2, 0.2, 1.0)
    i.body(0.6, 2.4, 0.9, 0)
    i.mark("pool", 0.6, 2.4, 2.2)
    i.mark("smear", 0, 4.2, 1.4, 4, 0.1)
    cases(i, -1, 2, 24, 1.2, 8, 0.05)
    for x in (-3.4, 3.4):
        r.lamp(x, 0.2, 0.9, x > 0, True, 9)


def mess():
    m, i, front, rear = town("mess-hall", 28, 15, 0, "bunker", (0.62, 0.64, 0.68), "MESS", 3, bays=7, at=3, steel=True, inner="concrete", inner_tint=0.75, ways=((-11, 1.8), (11, 1.8)))
    for c, x in enumerate((-10.6, -5.6, 4.4, 9.8)):
        for q, z in enumerate((1.4, 4.4)):
            f = front.at("s", x, z)
            u.table(f, 0, 0, 3.8, 0.8, tint=0.6)
            u.plates(f, 0, 0, n=5)
            for d in (0.75, -0.75):
                if (c + q * 3 + (d > 0)) % 5 == 0:
                    f.box(-1.8, 1.8, 0.05, 0.35, d, d + 0.06, "wood", 0.6)
                    continue
                f.box(-1.8, 1.8, 0.42, 0.48, d - 0.15, d + 0.15, "wood", 0.65, bottom=True)
                u.legs(f, -1.7, 1.7, d - 0.12, d + 0.12, 0.42)
    n = front.on("n")
    u.counter(n, 0, 0.9, 12, 1.0, 0.8, top="steel", front="panel", tint=KHAKI)
    for k in range(5):
        u.pot(n, -4 + k * 1.6, 0.9, 1.0)
    u.bags(front.at("s", -0.4, 5.2), 0, 3.4, 3)
    k = rear.on("n")
    u.kitchen(k, -8, 6, 1)
    u.fridge(k, -3.6, True)
    u.fridge(k, -2.7)
    u.shelf(k, 1, 4, seed=4, kind="boxes", full=0.8)
    u.shelf(k, 6, 4, seed=7, kind="goods")
    u.box_pile(k, 10.4, 1.0, 3)
    for x, z, y, p in ((-2.4, 4, 0.4, 0), (1.6, 3.4, 1.9, 1), (-8, 2.9, 2.6, 0)):
        i.body(x, z, y, p)
        if p < 2:
            i.mark("pool", x, z, 2.2)
    i.mark("rubbish", 6, 6, 3)
    i.mark("smear", 0.6, 1.6, 1.4, 5, 0.3)
    cases(i, -0.4, 4, 26, 1.4, 6, 0.05)
    for x in (-9, 0, 9):
        front.lamp(x, front.z, 0.9, x == 9, True, 10)
    for x in (-7, 6):
        rear.lamp(x, rear.z, 0.8, x == 6, True, 9)


def guardhouse():
    m, i, front, rear = town("guardhouse", 14, 11, 0, "bunker", (0.6, 0.62, 0.68), "GARDE", 5, bays=3, at=1, steel=True, inner="concrete", inner_tint=0.75, ways=((-4.6, 1.8), (3.6, 1.8)))
    u.desk(front.at("s", -4, 0.4), 0, 0.45, seed=3)
    u.counter(front.at("s", 3.4, 1.4), 0, 0, 3, 1.1, tint=0.5)
    u.gunrack(front.on("e"), 0.6, 2.4, missing=(0, 1, 2, 5))
    u.bags(front.at("s", 0, 4.0), -2.6, 2.6, 4)
    n = rear.on("n")
    u.bunk(n, -5.6, 1)
    u.bunk(n, -3.4, 2)
    u.lockers(n, 1.4, 4)
    u.shelf(n, 4.8, 2.4, seed=6, kind="ammo")
    i.body(1.2, 2.8, 0.7, 0)
    i.mark("pool", 1.2, 2.8, 2.2)
    i.mark("papers", -3, 2.6, 2.6)
    i.mark("smear", 0.2, 4.2, 1.3, 4)
    front.lamp(0, front.z, 0.9, 1, True, 9)
    rear.lamp(0, rear.z, 0.7)


def checkpoint():
    """The post beside the road: a box, a boom thrown up for good, a stop line of sandbags."""
    m = new("checkpoint", edge=3)
    m.box(-1.6, 1.6, -0.2, 1.1, -1.4, 1.4, "bunker", 0.7, solid=True)
    for x in (-1.6, 1.4):
        for z in (-1.4, 1.2):
            m.box(x, x + 0.2, 1.1, 2.7, z, z + 0.2, "steel", 0.45)
    m.box(-1.9, 1.9, 2.7, 2.95, -1.7, 1.7, "panel", KHAKI, ch=0.06, bottom=True)
    m.solid(-1.6, 1.6, 1.1, 2.9, -1.4, 1.4)
    m.box(-0.9, 0.2, 1.1, 1.5, -0.6, -0.1, "panel", (0.3, 0.36, 0.3))
    m.box(-0.2, 0.2, 2.6, 2.7, -0.2, 0.2, "flicker", 0.8, bottom=True)
    m.light(0, 2.3, 0, 8, 0.9, 1.0, 1)
    m.on("s", 0, 1.41).mark("splash", 0.4, 0.6, 1.2)
    m.box(2.2, 2.7, 0, 1.1, -0.25, 0.25, "panel", RED, solid=True)
    m.tube((2.45, 1.0, 0), (3.6, 6.4, 0), 0.08, "hazard", 1, 5)
    m.box(2.0, 2.4, 0.7, 1.2, -0.2, 0.2, "steel", 0.4, bottom=True)
    u.bags(m.on("s", 0, 2.4), 0, 4.4, 4)
    cases(m, 0.6, 1.9, 18, 0.9, 7)
    m.body(-2.6, 1.0, 0.3, 0)
    m.mark("pool", -2.6, 1.0, 2)


def duckboards():
    """Planks before a door, along z: they keep the way in clear of what is strewn about."""
    m = new("duckboards")
    for x in (-0.8, 0.8):
        m.box(x - 0.06, x + 0.06, -0.05, 0.03, -1.4, 1.4, "timber", 0.5)
    for k in range(9):
        a = (k - 4) * 0.31
        m.box(-1.05 + 0.03 * (k % 3), 1.05 - 0.04 * (k % 2), 0.03, 0.07, a - 0.12, a + 0.12, "timber", 0.62 + 0.07 * (k % 3))
    m.solid(-1.05, 1.05, 0, 0.07, -1.4, 1.4)


def build():
    duckboards()
    hut("hut-long", 20, (0.5, 0.56, 0.44))
    hut("hut-short", 13, (0.52, 0.53, 0.56), fit="wash")
    hut("hut-sealed", 20, (0.52, 0.53, 0.56), "sealed")
    hut("hut-burnt", 20, (0.5, 0.56, 0.44), "burnt")
    tents()
    armoury("armoury", True)
    armoury("armoury-blown", False)
    mess()
    guardhouse()
    checkpoint()
