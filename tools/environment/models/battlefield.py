"""What the garrison left on the ground: machines, defences, craters and the dead."""
import math
import random

import furniture as u
from common import RED, crate, lantern, new
from kit import STAR
from wrecks import BURNT, GLASS, Frame, car, solids

KHAKI = (0.44, 0.48, 0.31)
EARTH = (0.34, 0.27, 0.22)
SACK = (0.6, 0.51, 0.37)


def shells(m, x0, x1, z0, z1, y, h=0.5, step=0.24, seed=0, full=0.85, tint=(0.42, 0.46, 0.32)):
    """Artillery rounds on end, a few of them missing."""
    r = random.Random(seed)
    for i in range(int((x1 - x0) / step)):
        for j in range(int((z1 - z0) / step)):
            if r.random() > full:
                continue
            x, z = x0 + (i + 0.5) * step, z0 + (j + 0.5) * step
            m.lathe(x, z, [(0.085, y), (0.085, y + h * 0.3)], 5, "gold", 0.8)
            m.lathe(x, z, [(0.09, y + h * 0.3), (0.085, y + h * 0.65), (0, y + h)], 5, "steel", tint)


def cases(m, x, z, n, spread, seed=0, y=0.0):
    """Spent brass, thrown about."""
    r = random.Random(seed)
    for _ in range(n):
        a, b, c = x + r.uniform(-spread, spread), z + r.uniform(-spread, spread), r.random() * 3
        m.tube((a, y + 0.03, b), (a + math.cos(c) * 0.14, y + 0.03, b + math.sin(c) * 0.14), 0.03, "gold", 0.9, 3)


def rifle(m, x, z, yaw=0.0, y=0.0):
    f = Frame(m, x, z, yaw, y)
    f.box(-0.45, -0.1, 0.02, 0.1, -0.06, 0.06, "wood", 0.6)
    f.box(-0.12, 0.25, 0.02, 0.09, -0.04, 0.04, "steel", 0.35)
    f.box(0.25, 0.62, 0.03, 0.07, -0.02, 0.02, "steel", 0.3)
    f.box(0.0, 0.08, 0.02, 0.06, 0.04, 0.2, "steel", 0.3)


def helmet(m, x, z, y=0.0):
    m.lathe(x, z, [(0.19, y), (0.17, y + 0.1), (0.1, y + 0.17), (0, y + 0.19)], 8, "panel", (0.38, 0.42, 0.28))


def lorry(m, f, tint=KHAKI, state="left", load=True, solid=True):
    """A six-wheeled army lorry; `burnt` leaves the hoops of its canvas."""
    burnt = state == "burnt"
    paint, k = (BURNT if burnt else tint), 1.15
    f.box(-3.9, 3.4, 0.6, 0.85, -0.45, 0.45, "steel", 0.3)
    f.prism([(2.0, 0.7), (3.7, 0.7), (3.7, 1.55), (2.55, 1.75), (2.0, 1.75)], -0.85, 0.85, "panel", paint)
    f.box(0.9, 2.1, 0.7, 1.75, -k, k, "panel", paint)
    f.prism([(0.9, 1.75), (2.1, 1.75), (1.85, 2.6), (0.9, 2.6)], -k + 0.05, k - 0.05, "panel", paint)
    if not burnt:
        f.quad([(2.11, 1.8, -k + 0.2), (2.11, 1.8, k - 0.2), (1.88, 2.48, k - 0.2), (1.88, 2.48, -k + 0.2)], GLASS, 1, (0, 2, 0))
    for s in (-1, 1):
        f.quad([(1.05, 1.8, s * (k - 0.03)), (1.95, 1.8, s * (k - 0.03)), (1.78, 2.45, s * (k - 0.03)), (1.05, 2.45, s * (k - 0.03))], GLASS, 1, (1.4, 2, 0))
        f.box(2.3, 3.5, 1.1, 1.18, s * 0.85, s * 1.15, "panel", paint)
        f.box(3.68, 3.74, 1.0, 1.25, s * 0.5, s * 0.78, "trim", 0.3 if burnt else 0.95)
        for l in (2.9, -1.6, -2.9):
            f.wheel(l, s * 0.98, 0.52, not burnt, burnt or (state == "left" and s > 0 and l > 0))
    f.box(3.7, 3.85, 0.55, 0.8, -1.1, 1.1, "steel", 0.35)
    f.box(-4.0, 0.75, 0.95, 1.1, -k, k, "wood", 0.25 if burnt else 0.6)
    for s in (-1, 1):
        f.box(-4.0, 0.75, 1.1, 1.65, s * k, s * (k - 0.06), "panel", paint)
    f.box(0.69, 0.75, 1.1, 1.9, -k, k, "panel", paint)
    hoop = [(-k, 1.65), (-k, 2.55), (-0.7, 3.0), (0.7, 3.0), (k, 2.55), (k, 1.65)]
    for i, l in enumerate((-3.95, -2.4, -0.85, 0.7)):
        for (a, b), (c, e) in zip(hoop, hoop[1:]):
            f.m.tube(f.at(l, b, a), f.at(l, e, c), 0.035, "steel", 0.3 if burnt else 0.45, 3, caps=False)
        if burnt or i == 3:
            continue
        for (a, b), (c, e) in zip(hoop, hoop[1:]):
            q = [(l, b, a), (l, e, c), (l + 1.55, e, c), (l + 1.55, b, a)]
            f.quad(q, "cloth", (0.38, 0.42, 0.28), (l + 0.8, 1.6, 0))
            f.quad(q, "cloth", (0.22, 0.25, 0.17), (l + 0.8, 2.3 + (b + e - 4.6) * 9, (a + c) * 9))
    if load and not burnt:
        for l, w, h in ((-0.2, 0.4, 0.8), (-0.3, -0.5, 0.6), (-1.6, 0.3, 0.6)):
            f.box(l - 0.4, l + 0.4, 1.1, 1.1 + h, w - 0.4, w + 0.4, "ammo", (0.5, 0.56, 0.36))
    if burnt:
        x, _, z = f.at(0, 0, 0)
        m.mark("soot", x, z, 9, 7)
    if solid:
        solids(m, f, 7.9, 2.4, 2.7, 4)


def armour(m, f, burnt=False):
    """An eight-wheeled armoured car, turret and all."""
    paint = BURNT if burnt else (0.4, 0.45, 0.3)
    f.prism([(-3.2, 0.75), (2.6, 0.7), (3.4, 1.2), (2.2, 1.85), (-3.2, 1.95), (-3.5, 1.4)], -1.25, 1.25, "panel", paint)
    for s in (-1, 1):
        for l in (-2.5, -0.9, 0.7, 2.2):
            f.wheel(l, s * 1.3, 0.55, not burnt, burnt)
        f.box(-3.0, 1.4, 1.5, 1.8, s * 1.25, s * 1.42, "panel", tuple(c * 0.8 for c in paint))
        f.box(1.5, 1.9, 1.35, 1.6, s * 1.25, s * 1.28, "dark")
    f.prism([(-1.3, 1.9), (1.0, 1.9), (0.7, 2.55), (-1.0, 2.6)], -0.8, 0.8, "panel", paint)
    f.box(-0.9, -0.3, 2.6, 2.68, -0.3, 0.3, "steel", 0.3)
    m.tube(f.at(0.7, 2.2, 0), f.at(3.3, 2.28 if not burnt else 1.95, 0), 0.08, "steel", 0.4, 6)
    m.tube(f.at(3.1, 2.27 if not burnt else 1.97, 0), f.at(3.5, 2.29 if not burnt else 1.93, 0), 0.13, "steel", 0.35, 6)
    f.box(3.0, 3.1, 1.2, 1.4, -0.9, -0.6, "trim", 0.3 if burnt else 0.9)
    f.box(3.0, 3.1, 1.2, 1.4, 0.6, 0.9, "trim", 0.3 if burnt else 0.9)
    solids(m, f, 6.8, 2.9, 2.5, 4)


def howitzer(m, f, solid=True):
    """A field gun on two wheels, straight from the works."""
    for s in (-1, 1):
        f.wheel(0, s * 0.95, 0.55)
        m.tube(f.at(-0.2, 0.55, s * 0.3), f.at(-3.2, 0.12, s * 0.75), 0.1, "panel", KHAKI, 4)
        f.box(-3.4, -3.1, 0, 0.4, s * 0.75 - 0.2, s * 0.75 + 0.2, "steel", 0.4)
        f.quad([(0.35, 0.5, s * 0.15), (0.35, 0.5, s * 1.0), (0.1, 1.6, s * 0.9), (0.1, 1.6, s * 0.15)], "panel", KHAKI, (-1, 1, 0))
        f.quad([(0.31, 0.5, s * 0.15), (0.31, 0.5, s * 1.0), (0.06, 1.6, s * 0.9), (0.06, 1.6, s * 0.15)], "panel", tuple(c * 0.7 for c in KHAKI), (3, 1, 0))
    f.box(-0.5, 0.4, 0.45, 0.65, -0.95, 0.95, "steel", 0.4)
    m.tube(f.at(-1.0, 1.0, 0), f.at(1.0, 1.25, 0), 0.17, "panel", KHAKI, 7)
    m.tube(f.at(1.0, 1.25, 0), f.at(3.2, 1.52, 0), 0.1, "steel", 0.5, 7)
    m.tube(f.at(3.1, 1.5, 0), f.at(3.5, 1.56, 0), 0.16, "steel", 0.4, 7)
    if solid:
        solids(m, f, 5, 2.0, 1.5, 3)


def machines():
    from math import pi
    m = new("lorry", edge=3)
    lorry(m, Frame(m))
    m = new("lorry-burnt", edge=3)
    lorry(m, Frame(m), state="burnt")
    m.fire(2.9, 1.5, 0, 0.9)
    m = new("armoured-car", edge=3)
    armour(m, Frame(m))
    m = new("armoured-burnt", edge=3)
    armour(m, Frame(m), True)
    m.fire(-0.8, 2.5, 0, 1.1)
    m.mark("soot", 0, 0, 9, 7)
    m = new("howitzer", edge=3)
    howitzer(m, Frame(m, 0, 0, pi / 2))
    m = new("gun-battery", edge=3)
    for x in (-4, 0, 4):
        howitzer(m, Frame(m, x, 0, pi / 2))
    crate(m, 5.8, 1.2, 0.8, mat="ammo", tint=0.6)


def defences():
    m = new("bag-wall", edge=3)
    u.bags(m.on("s", 0, 0.28), 0, 6, 4, -0.55)
    cases(m, -1, 1, 10, 0.9, 3)
    rifle(m, 1.6, 0.8, 0.3)
    m = new("bag-wall-broken", edge=3)
    u.bags(m.on("s", -2, 0.28), 0, 3, 4, -0.55)
    for x, z, y in ((0.2, 0.3, 0), (0.8, -0.4, 0), (1.4, 0.5, 0), (0.6, 0.1, 0.24), (2.2, 0.1, 0)):
        m.box(x - 0.36, x + 0.36, y, y + 0.26, z - 0.25, z + 0.25, "cloth", SACK, ch=0.08)
    m.body(1.2, 1.4, 0.5, 1)
    m.mark("pool", 1.2, 1.4, 1.8)
    m.mark("smear", 2.6, 2.6, 1.2, 4, 0.9)
    m = new("hedgehog", edge=3)
    for a, b in (((-0.9, 0, -0.6), (0.9, 1.5, 0.6)), ((0.9, 0, -0.7), (-0.9, 1.5, 0.7)), ((0, 0, 1.0), (0, 1.5, -1.0))):
        m.tube(a, b, 0.11, "steel", (0.5, 0.34, 0.26), 4)
    m.solid(-0.8, 0.8, 0, 1.4, -0.8, 0.8)
    m = new("razor-wire", edge=3)
    for x in (-3, 0, 3):
        m.tube((x, 0, -0.35), (x, 1.2, 0), 0.035, "steel", 0.4, 3)
        m.tube((x, 0, 0.35), (x, 1.2, 0), 0.035, "steel", 0.4, 3)
    p = [(-3 + k * 0.1, 0.55 + math.sin(k * 0.9) * 0.5, math.cos(k * 0.9) * 0.45) for k in range(61)]
    for a, b in zip(p, p[1:]):
        m.tube(a, b, 0.018, "steel", 0.6, 3, caps=False)
    m.solid(-3, 3, 0, 1.0, -0.35, 0.35)
    for name, whole in (("wire-fence", True), ("wire-fence-down", False)):
        m = new(name, edge=4)
        for x in (-3, 3):
            m.box(x - 0.07, x + 0.07, -0.2, 2.5, -0.07, 0.07, "concrete", 0.75, solid=True)
            m.tube((x, 2.5, 0), (x, 2.85, 0.35), 0.04, "steel", 0.4, 3)
        lean = 0 if whole else 1.7
        at = lambda x, y: (x, y if whole else 0.08 + y * 0.25 * (1 - abs(x) / 4), lean * y / 2.4 * (1 - abs(x) / 3.4))
        for y in (0.1, 0.7, 1.3, 1.9, 2.4):
            for a, b in ((-3, -1), (-1, 1), (1, 3)):
                m.tube(at(a, y), at(b, y), 0.014, "steel", 0.6, 3, caps=False)
        for k in range(13):
            m.tube(at(-3 + k * 0.5, 0.1), at(-3 + k * 0.5, 2.4), 0.012, "steel", 0.55, 3, caps=False)
        if whole:
            for d in (0.17, 0.34):
                m.tube((-3, 2.5 + d, d), (3, 2.5 + d, d), 0.015, "steel", 0.6, 3, caps=False)
            m.solid(-3, 3, 0, 2.5, -0.06, 0.06)
        else:
            m.mark("smear", 0, 2.2, 1.2, 4)
    # Across a road, with the breach the horde made in it.
    m = new("barricade-army", edge=3)
    for s in (-1, 1):
        for z in (0, 0.95):
            m.extrude("x", s * 6.6 - 1.4, s * 6.6 + 1.4, [(z - 0.36, 0), (z + 0.36, 0), (z + 0.14, 0.42), (z + 0.1, 1.0), (z - 0.1, 1.0), (z - 0.14, 0.42)], "concrete", 0.9)
        m.box(s * 6.6 - 1.38, s * 6.6 + 1.38, 0.62, 0.84, 1.0, 1.11, "hazard")
        m.solid(s * 6.6 - 1.4, s * 6.6 + 1.4, 0, 1.0, -0.36, 1.31)
        u.bags(m.on("s", s * 4.4, 0.3), 0, 1.6, 3, -0.5)
    cases(m, 0, -1.6, 34, 3, 2)
    m.body(-1.6, -1.2, 0.4, 0)
    m.body(1.9, 0.6, 2.2, 1)
    m.mark("pool", -1.6, -1.1, 2.2)
    m.mark("smear", 1.2, 3, 1.6, 6, 0.2)
    m.mark("splash", 3, 1.8, 2)


def craters():
    for name, s, seed in (("crater", 1.7, 4), ("crater-big", 3.0, 9)):
        m = new(name, edge=3)
        r = random.Random(seed)
        n = 13
        out, lip, low = [], [], []
        for i in range(n):
            a = i / n * math.tau
            k = s * (0.88 + r.random() * 0.24)
            for ring, q, y in ((out, 1.5, 0.0), (lip, 1.0, 0.16 + r.random() * 0.16), (low, 0.72, 0.035)):
                ring.append((math.cos(a) * k * q, y, math.sin(a) * k * q))
        for i in range(n):
            j = (i + 1) % n
            m.face([out[i], out[j], lip[j], lip[i]], "concrete", EARTH, away=(0, -9, 0))
            m.face([lip[i], lip[j], low[j], low[i]], "concrete", tuple(c * 0.6 for c in EARTH), away=(0, -9, 0))
            m.face([low[i], low[j], (0, 0.03, 0)], "concrete", tuple(c * 0.42 for c in EARTH), away=(0, -9, 0))
        for _ in range(int(s * 6)):
            a, d, k = r.random() * 6.3, s * (0.9 + r.random() * 1.1), 0.08 + r.random() * 0.16
            x, z = math.cos(a) * d, math.sin(a) * d
            m.box(x - k, x + k, -0.05, k * 1.3, z - k, z + k * 0.8, "concrete", 0.4 + r.random() * 0.3, ch=k * 0.4)
        m.mark("soot", 0, 0, s * 5.4, y=0.03)


def dead():
    """Scenes on the ground, without a single box: a horde walks over them."""
    for name, seed, men in (("squad-fallen", 1, 4), ("squad-overrun", 2, 3), ("stragglers", 3, 1)):
        m = new(name, edge=3)
        r = random.Random(seed)
        for i in range(men):
            x, z, a = -2.6 + i * 1.8 + r.random() * 0.5, r.uniform(-1.6, 1.6), r.random() * 6
            m.body(x, z, a, i % 2)
            m.mark("pool", x, z, 1.7 + r.random())
            rifle(m, x + 0.8, z + 0.5, a + 1)
            helmet(m, x - 0.7, z + 0.6)
            cases(m, x + 0.4, z - 0.7, 9, 0.6, i + seed)
        m.mark("smear", 2.4, -1.4, 1.3, 5, 0.5 + seed)
        m.mark("splash", -1.8, 1.8, 2)
        if seed == 2:
            m.mark("papers", 0.6, -2, 2.4)
    m = new("shroud-row", edge=3)
    for i in range(6):
        u.shroud(m.on("s", -3.6 + i * 1.45, (i % 2) * 0.12), 0, 0, i == 4)
        helmet(m, -3.6 + i * 1.45, -1.35) if i % 3 else None
    m.solid(-4, 4, 0, 0.3, -1, 1)


def camp():
    m = new("flag-mast", edge=4)
    m.box(-0.8, 0.8, -0.2, 0.5, -0.8, 0.8, "stone", 0.85, ch=0.08, solid=True)
    m.tube((0, 0.5, 0), (0, 11, 0), 0.08, "steel", 0.8, 6)
    q = [(0.1, 10.7, 0), (3.2, 10.2, 0.5), (2.5, 9.6, 0.4), (3.3, 8.8, 0.5), (0.1, 8.9, 0)]
    for d, back in ((0.0, -9), (0.03, 9)):
        m.face([(x, y, z + d) for x, y, z in q], "cloth", (0.4, 0.46, 0.28), away=(1, 9, back))
    f = m.on("s", 1.2, 0.26)
    f.drawing(STAR, 0, 9.35, 0.09, "gold", 0.9, thick=0.04)
    m.solid(-0.1, 0.1, 0.5, 11, -0.1, 0.1)

    m = new("ammo-stack", edge=3)
    for x, z, y in ((-1.1, 0, 0), (0, 0, 0), (1.1, 0.1, 0), (-0.6, 0, 0.6), (0.5, 0.05, 0.6), (-0.1, 0, 1.2)):
        m.box(x - 0.52, x + 0.52, y, y + 0.58, z - 0.4, z + 0.4, "ammo", (0.52, 0.58, 0.38), ch=0.02)
    m.solid(-1.65, 1.65, 0, 1.2, -0.42, 0.5)
    m.box(-1.6, 0.6, 0, 0.12, 1.0, 2.2, "wood", 0.6)
    shells(m, -1.5, 0.5, 1.05, 2.15, 0.12, 0.65, 0.28, 4, 0.8)
    m.solid(-1.6, 0.6, 0, 0.75, 1.0, 2.2)

    m = new("field-kitchen", edge=3)
    f = Frame(m, -1, 0)
    for s in (-1, 1):
        f.wheel(0, s * 0.75, 0.42)
    m.box(-2.2, 0.4, 0.5, 1.15, -0.6, 0.6, "panel", KHAKI, solid=True)
    for x in (-1.6, -0.5):
        m.lathe(x, 0, [(0.42, 1.15), (0.45, 1.5), (0.4, 1.55), (0, 1.62)], 9, "steel", 0.6)
    m.tube((0.2, 1.1, -0.3), (0.2, 2.9, -0.3), 0.09, "steel", 0.4, 6)
    m.box(-0.2, 0.41, 0.6, 0.95, -0.25, 0.25, "flicker", 0.7)
    m.light(0.9, 0.9, 0, 6, 0.8, 1.0, 1)
    g = m.on("s", 0, 3.2)
    for x in (-2, 1.6):
        u.table(g, x, 0, 2.4, 0.8)
        u.plates(g, x, 0, n=3)
        for d in (-0.8, 0.8):
            g.box(x - 1.1, x + 1.1, 0.4, 0.46, d - 0.14, d + 0.14, "wood", 0.7, bottom=True)
            u.legs(g, x - 1.05, x + 1.05, d - 0.12, d + 0.12, 0.4)
    m.mark("rubbish", 0, 4.6, 2.6)

    m = new("generator", edge=3)
    m.box(-1.3, 1.3, 0.25, 1.5, -0.6, 0.6, "panel", (0.5, 0.5, 0.36), ch=0.05, solid=True)
    m.box(-1.2, 1.2, 0, 0.25, -0.5, 0.5, "steel", 0.4)
    for i in range(6):
        m.box(-1.1 + i * 0.18, -1.0 + i * 0.18, 0.55, 1.25, 0.6, 0.62, "dark")
    m.box(0.4, 1.1, 0.8, 1.2, 0.6, 0.63, "screen", 0.6)
    m.tube((1.0, 1.5, 0), (1.0, 2.1, 0), 0.07, "steel", 0.35, 5)
    m.tube((-1.3, 0.05, 0), (-3, 0.05, 1.2), 0.04, "rubber", 0.7, 3)
    m.mark("oil", 0.4, 1, 2)
    m.light(0.8, 1.2, 1.2, 5, 0.5, 0.6, 1)
    for i in range(3):
        m.box(1.7, 2.0, 0, 0.45, -0.6 + i * 0.4, -0.3 + i * 0.4, "panel", RED if i else KHAKI)


def assault():
    """The training ground: a wall to climb, beams, tyres, a net and a log to walk."""
    m = new("assault-course", edge=3)
    m.box(-9.4, -5.4, 0, 2.3, -0.15, 0.15, "wood", 0.7, solid=True)
    for x in (-9.2, -5.6):
        m.tube((x, 0, 1.4), (x, 2.1, 0.1), 0.09, "wood", 0.5)
    for x in (-8.4, -6.4):
        m.tube((x, 2.32, 0.2), (x, 0.1, 0.5), 0.03, "cloth", 0.8, 3)
    for k in range(4):
        z = -2.4 + k * 1.6
        m.tube((-3, 0.45 + k % 2 * 0.4, z), (-0.2, 0.45 + k % 2 * 0.4, z), 0.1, "wood", 0.62, 6)
        for x in (-2.9, -0.3):
            m.box(x - 0.08, x + 0.08, 0, 0.6 + k % 2 * 0.4, z - 0.08, z + 0.08, "wood", 0.5)
        m.solid(-3, -0.2, 0, 0.55 + k % 2 * 0.4, z - 0.1, z + 0.1)
    for i in range(3):
        for j in range(4):
            x, z = 1.9 + i * 0.95, -1.6 + j * 0.95 + i % 2 * 0.3
            m.lathe(x, z, [(0.24, 0), (0.42, 0.03), (0.42, 0.18), (0.24, 0.21), (0.22, 0.1)], 9, "rubber", 0.9)
    for x in (6.2, 9.4):
        m.tube((x, 0, 0), (x, 3.1, 0), 0.1, "wood", 0.55, 6)
        m.solid(x - 0.12, x + 0.12, 0, 3, -0.12, 0.12)
    m.tube((6.2, 3.0, 0), (9.4, 3.0, 0), 0.1, "wood", 0.55, 6)
    for i in range(7):
        m.tube((6.35 + i * 0.48, 3, 0), (6.35 + i * 0.48, 0.05, 1.5 if i != 3 else 0.9), 0.025, "cloth", 0.75, 3, caps=False)
    for i in range(5):
        k = (i + 0.6) / 5.4
        m.tube((6.3, 3 - k * 3, k * 1.5), (9.3, 3 - k * 3, k * 1.5), 0.025, "cloth", 0.75, 3, caps=False)
    m.body(-1.2, 3.9, 0.9, 1)
    m.mark("pool", -1.2, 3.9, 1.8)
    m.mark("dirt", 0, 0, 20, 8)


def shed():
    """Open bays for the lorries, their roof on posts."""
    m = new("vehicle-shed")
    m.box(-13, 13, 0, 4.2, -4.6, -4.3, "metal", (0.5, 0.54, 0.46), solid=True)
    m.extrude("x", -13.6, 13.6, [(-5.0, 4.0), (5.2, 5.0), (5.2, 5.18), (-5.0, 4.18)], "metal", (0.46, 0.5, 0.42))
    m.solid(-13.6, 13.6, 4.1, 5.1, -5, 5.2)
    for x in (-13, -6.5, 0, 6.5, 13):
        m.box(x - 0.16, x + 0.16, 0, 4.9, 4.5, 4.82, "steel", 0.5, solid=True)
        m.box(x - 0.12, x + 0.12, 4.0, 4.2, -4.3, 4.6, "steel", 0.45, bottom=True)
    m.box(-13, 13, -0.3, 0.04, -4.4, 4.9, "concrete", 0.6)
    i = m.inner()
    lorry(i, Frame(i, -9.75, 0.2, -math.pi / 2, 0.04))
    car(i, Frame(i, 3.0, 0, -math.pi / 2, 0.04), KHAKI, "left", "pickup", seed=4)
    # The one on jacks was never finished.
    armour(i, Frame(i, 9.8, 0, -math.pi / 2 + 0.03, 0.2))
    b = i.on("s", -3.2, -4.3)
    b.box(-2.6, 2.6, 0.85, 0.95, 0, 0.8, "wood", 0.7, bottom=True, solid=True)
    u.legs(b, -2.6, 2.6, 0, 0.8, 0.85)
    u.tyres(b, -1.6, 1.6, 4)
    u.tyres(b, 1.4, 1.5, 3)
    b.box(-2.5, 2.5, 1.3, 2.4, 0, 0.05, "panel", 0.5)
    for k in range(9):
        b.box(-2.3 + k * 0.5, -2.2 + k * 0.5, 1.5, 1.85 + k % 3 * 0.15, 0.05, 0.09, "steel", 0.7)
    i.mark("oil", -3, 1.6, 3)
    i.mark("oil", 3.2, 3, 2)
    i.body(6.4, 2.4, 0.6, 0)
    i.mark("pool", 6.4, 2.4, 1.8)
    for x in (-9.75, 3.2):
        lantern(m, x, 4.0, 3.6, 11, 1.0, 1.4)


def build():
    machines()
    defences()
    craters()
    dead()
    camp()
    assault()
    shed()
