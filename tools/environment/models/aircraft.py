"""The aircraft of the garrison: the one on its pad, and the one that never left the hangar."""
import math

import furniture as u
from battlefield import cases, helmet, rifle
from common import barrel, crate, lantern, new
from kit import STAR
from wrecks import Frame

OLIVE = (0.4, 0.45, 0.3)
PAINT = (0.86, 0.68, 0.24)
CHEST = (0.26, 0.36, 0.46)


def fuselage(m, f):
    """All but the engine cover and the blades; `l` runs to the nose."""
    prof = [(3.6, 1.0, 0.5, 1.0), (3.0, 0.75, 1.0, 1.7), (1.6, 0.6, 1.2, 2.55), (-1.8, 0.6, 1.2, 2.65), (-3.0, 0.95, 0.85, 2.4), (-4.2, 1.55, 0.35, 2.2), (-8.6, 1.95, 0.16, 2.3)]
    ring = lambda s: [(s[0], s[1], -s[2] * 0.7), (s[0], s[1] + 0.35, -s[2]), (s[0], s[3] - 0.45, -s[2]), (s[0], s[3], -s[2] * 0.55), (s[0], s[3], s[2] * 0.55), (s[0], s[3] - 0.45, s[2]), (s[0], s[1] + 0.35, s[2]), (s[0], s[1], s[2] * 0.7)]
    for i, (a, b) in enumerate(zip(prof, prof[1:])):
        p, q = ring(a), ring(b)
        mid = ((a[0] + b[0]) / 2, (a[1] + a[3] + b[1] + b[3]) / 4, 0)
        for k in range(8):
            glass = i in (0, 1) and k in (1, 2, 3, 4, 5)
            f.quad([p[k], q[k], q[(k + 1) % 8], p[(k + 1) % 8]], "dark" if glass else "panel", 1 if glass else OLIVE, mid)
    f.quad(ring(prof[0]), "panel", OLIVE, (0, 1, 0))
    for s in (-1, 1):
        f.box(-1.5, 0.9, 1.0, 2.15, s * 1.17, s * 1.22, "dark")
        f.box(-0.36, -0.24, 0.9, 2.2, s * 1.16, s * 1.23, "panel", OLIVE)
        m.tube(f.at(-2.4, 0.1, s * 1.15), f.at(2.6, 0.1, s * 1.15), 0.09, "steel", 0.45)
        m.tube(f.at(2.6, 0.1, s * 1.15), f.at(3.1, 0.4, s * 1.15), 0.09, "steel", 0.45)
        for l in (-1.6, 1.4):
            m.tube(f.at(l, 0.1, s * 1.15), f.at(l, 0.8, s * 0.69), 0.07, "steel", 0.45)
    m.tube(f.at(-0.6, 2.6, 0), f.at(-0.6, 3.75, 0), 0.14, "steel", 0.5, 6)
    f.prism([(-8.7, 1.9), (-7.7, 2.0), (-8.6, 3.9), (-9.2, 3.9)], -0.08, 0.08, "panel", OLIVE)
    f.box(-8.5, -7.7, 2.0, 2.1, -1.1, 1.1, "panel", OLIVE)
    for a in (0.4, 0.4 + math.pi / 2):
        m.tube(f.at(-8.8 - math.cos(a), 3.2 - math.sin(a), -0.2), f.at(-8.8 + math.cos(a), 3.2 + math.sin(a), -0.2), 0.06, "steel", 0.4)


def helicopter():
    m = new("helicopter", edge=2)
    fuselage(m, Frame(m))
    m.box(-2.6, 1.0, 2.55, 3.1, -0.6, 0.6, "panel", (0.34, 0.38, 0.26), ch=0.15)
    for a in (0.5, 0.5 + math.pi / 2, 0.5 + math.pi, 0.5 - math.pi / 2):
        c, s = math.cos(a), math.sin(a)
        m.face([(-0.6 - s * 0.2, 3.7, c * 0.2), (-0.6 + s * 0.2, 3.7, -c * 0.2), (-0.6 + c * 6.6 + s * 0.2, 3.5, s * 6.6 - c * 0.2), (-0.6 + c * 6.6 - s * 0.2, 3.5, s * 6.6 + c * 0.2)], "steel", 0.3, away=(0, -90, 0))
        m.face([(-0.6 - s * 0.2, 3.69, c * 0.2), (-0.6 + s * 0.2, 3.69, -c * 0.2), (-0.6 + c * 6.6 + s * 0.2, 3.49, s * 6.6 - c * 0.2), (-0.6 + c * 6.6 - s * 0.2, 3.49, s * 6.6 + c * 0.2)], "steel", 0.3, away=(0, 90, 0))
    f = m.on("s", -5.4, 0.42)
    f.drawing(STAR, 0, 1.75, 0.05, "trim", 0.9, thick=0.05)
    for a, b, c, e in ((-2.6, -1.9, -3, 3), (1.9, 2.6, -3, 3), (-1.9, 1.9, -0.4, 0.4)):
        m.box(a, b, -0.1, 0.03, c, e, "paper", 0.75)
    m.solid(-3.2, 3.6, 0, 3, -1.25, 1.25)
    m.solid(-9, -3.2, 1.2, 3, -0.4, 0.4)


def turbine(m, x, y, z, r, long):
    """An engine laid along z: its casing, its rings, its pipes."""
    for a, b, k, tint in ((-0.5, -0.3, 1.0, 0.4), (-0.3, 0.12, 0.8, 0.7), (0.12, 0.3, 0.95, 0.5), (0.3, 0.5, 0.62, (0.5, 0.36, 0.26))):
        m.tube((x, y, z + a * long), (x, y, z + b * long), r * k, "steel", tint, 9)
    m.tube((x, y, z - 0.5 * long - 0.02), (x, y, z - 0.5 * long), r * 0.75, "dark", 1, 9)
    for a in (0.6, 1.5, 2.5):
        c, s = math.cos(a) * r * 0.92, math.sin(a) * r * 0.92
        m.tube((x + c, y + s, z - 0.32 * long), (x + c, y + s, z + 0.28 * long), r * 0.09, "gold", 0.6, 4)


def tools(f, u0, u1, y, d, seed=0):
    """What was put down in a hurry: spanners, a can, a rag."""
    n = int((u1 - u0) / 0.3)
    for k in range(n):
        a = u0 + (k + 0.5) * (u1 - u0) / n
        kind = (k * 5 + seed) % 4
        if kind == 0:
            f.box(a - 0.07, a + 0.07, y, y + 0.2, d - 0.07, d + 0.07, "panel", PAINT)
        elif kind == 3:
            f.box(a - 0.12, a + 0.12, y, y + 0.03, d - 0.1, d + 0.12, "cloth", (0.6, 0.3, 0.22))
        else:
            f.box(a - 0.02, a + 0.02, y, y + 0.03, d - 0.16, d + 0.14, "steel", 0.8)
            f.box(a - 0.05, a + 0.05, y, y + 0.035, d + 0.1, d + 0.18, "steel", 0.8)


def bench(f, at, w, seed=0):
    """A fitter's bench: a vice, and a board where each tool has its nail."""
    u.table(f, at, 0.45, w, 0.8, 0.9, tint=0.7)
    f.box(at - w / 2 + 0.1, at + w / 2 - 0.1, 0.2, 0.26, 0.15, 0.75, "wood", 0.5, bottom=True)
    f.box(at - w / 2, at + w / 2, 0.9, 2.1, 0.04, 0.09, "wood", 0.55)
    for k in range(int(w / 0.32)):
        a = at - w / 2 + 0.2 + k * 0.32
        if (k * 7 + seed) % 5:
            long = 0.25 + (k * 3 + seed) % 4 * 0.1
            f.box(a - 0.025, a + 0.025, 1.85 - long, 1.85, 0.09, 0.12, "steel", 0.75, bottom=True)
            f.box(a - 0.06, a + 0.06, 1.8, 1.9, 0.09, 0.13, "steel", 0.6, bottom=True)
    f.box(at + w / 2 - 0.55, at + w / 2 - 0.25, 0.9, 1.12, 0.5, 0.85, "steel", 0.45)
    f.box(at + w / 2 - 0.5, at + w / 2 - 0.3, 1.0, 1.1, 0.88, 0.98, "steel", 0.6, bottom=True)
    tools(f, at - w / 2 + 0.15, at + w / 2 - 0.7, 0.9, 0.55, seed)
    for k in range(3):
        crate(f.m, *f.at(at - w / 2 + 0.5 + k * 0.7, 0, 0.45)[::2], 0.42, 0.26, tint=0.6 + k * 0.1, solid=False)


def cart(m, x, z, seed=0):
    """A chest of tools on wheels, a drawer left open."""
    f = m.on("s", x, z)
    f.box(-0.45, 0.45, 0.16, 0.95, -0.26, 0.26, "panel", CHEST, bottom=True)
    f.box(-0.48, 0.48, 0.95, 0.99, -0.29, 0.29, "steel", 0.5, bottom=True)
    for k in range(4):
        out = 0.24 if k == seed % 4 else 0.02
        f.box(-0.4, 0.4, 0.22 + k * 0.18, 0.36 + k * 0.18, 0.26, 0.26 + out, "panel", tuple(c * 1.25 for c in CHEST), bottom=True)
        f.box(-0.15, 0.15, 0.29 + k * 0.18, 0.32 + k * 0.18, 0.26 + out, 0.29 + out, "steel", 0.8, bottom=True)
    for a in (-0.36, 0.36):
        for b in (-0.18, 0.18):
            m.tube((x + a - 0.04, 0.09, z + b), (x + a + 0.04, 0.09, z + b), 0.09, "rubber", 0.6, 6)
    tools(f, -0.42, 0.42, 0.99, 0, seed)
    m.solid(x - 0.48, x + 0.48, 0, 1, z - 0.29, z + 0.29)


def steps(m, x0, x1, z0, z1, h):
    """A platform on wheels beside the engine, and the steps up to it from the north."""
    m.box(x0, x1, h - 0.08, h, z0, z1, "planks", 0.7, bottom=True)
    for x in (x0 + 0.05, x1 - 0.05):
        for z in (z0 + 0.05, z1 - 0.05):
            m.tube((x, 0.1, z), (x, h + (1.0 if x > (x0 + x1) / 2 or z > z0 + 1 else 0), z), 0.045, "steel", PAINT)
            m.tube((x - 0.05, 0.12, z), (x + 0.05, 0.12, z), 0.12, "rubber", 0.6, 6)
        m.tube((x, 0.3, z0 + 0.05), (x, h - 0.1, z1 - 0.05), 0.03, "steel", PAINT)
    for y in (h + 0.5, h + 1.0):
        m.tube((x1 - 0.05, y, z0 + 0.05), (x1 - 0.05, y, z1 - 0.05), 0.035, "steel", PAINT)
        m.tube((x0 + 0.05, y, z1 - 0.05), (x1 - 0.05, y, z1 - 0.05), 0.035, "steel", PAINT)
    m.tube((x0 + 0.05, 0.3, z1 - 0.05), (x1 - 0.05, h - 0.1, z1 - 0.05), 0.03, "steel", PAINT)
    n = 6
    for x in (x0 + 0.08, x1 - 0.08):
        m.tube((x, 0.05, z0 - 1.5), (x, h - 0.05, z0), 0.05, "steel", PAINT)
    for k in range(n):
        z, y = z0 - 1.5 + (k + 0.6) / n * 1.5, (k + 0.6) / n * h
        m.box(x0 + 0.08, x1 - 0.08, y - 0.04, y, z - 0.13, z + 0.13, "planks", 0.6, bottom=True)
    m.solid(x0, x1, 0, h, z0, z1)
    for k in range(3):
        m.solid(x0, x1, 0, (k + 1) / 3 * h * 0.9, z0 - 1.5 + k * 0.5, z0 - 1.0 + k * 0.5)


def grounded(m, x, z):
    """The machine under repair, nose to the south: covers open, one blade left on its mast."""
    f = Frame(m, x, z, -math.pi / 2)
    fuselage(m, f)
    f.box(-2.6, 1.0, 2.55, 2.68, -0.6, 0.6, "steel", 0.35)
    for l in (-2.6, 0.9):
        f.box(l, l + 0.1, 2.68, 3.1, -0.6, 0.6, "panel", OLIVE)
    turbine(m, x + 0.28, 2.93, z - 1.65, 0.24, 1.7)
    turbine(m, x - 0.28, 2.93, z - 1.65, 0.24, 1.7)
    f.box(-0.4, 0.75, 2.68, 2.98, -0.32, 0.32, "steel", 0.55)
    # Its covers: one swung up on its stay, the other hangs over the side.
    for a, b, c, d in ((3.1, -0.6, 3.75, -0.95), (2.62, 0.62, 2.12, 1.24)):
        for l0, l1 in ((-2.5, -0.95), (-0.85, 0.85)):
            for away in (-9, 9):
                f.quad([(l0, a, b), (l1, a, b), (l1, c, d), (l0, c, d)], "panel", OLIVE if away * b > 0 else 0.5, (0, 3, away))
    for l in (-2.4, 0.7):
        m.tube(f.at(l, 2.7, -0.55), f.at(l, 3.7, -0.92), 0.02, "steel", 0.7, 3)
    for y, away in ((3.72, 90), (3.69, -90)):
        f.quad([(-0.6, y, -0.2), (-0.6, y, 0.2), (-7.0, y - 0.25, 0.2), (-7.0, y - 0.25, -0.2)], "steel", 0.3, (0, away, 0))
    m.solid(x - 1.25, x + 1.25, 0, 3, z - 3.2, z + 3.6)
    m.solid(x - 0.4, x + 0.4, 1.2, 3, z - 9, z - 3.2)


def blades(m, x, z):
    """Three blades taken down, laid side by side on trestles."""
    for a in (z - 2, z + 2):
        m.box(x - 0.95, x + 0.95, 0.74, 0.84, a - 0.06, a + 0.06, "wood", 0.7, bottom=True)
        for s in (-0.8, 0.8):
            for b in (-0.3, 0.3):
                m.tube((x + s, 0, a + b), (x + s, 0.76, a), 0.04, "wood", 0.55)
    for k, s in enumerate((-0.6, 0, 0.6)):
        e = (k - 1) * 0.22
        m.box(x + s - 0.2, x + s + 0.2, 0.84, 0.9, z - 3.1 + e, z + 3.1 + e, "steel", 0.36, bottom=True)
        m.box(x + s - 0.2, x + s + 0.2, 0.9, 0.905, z + 2.7 + e, z + 2.95 + e, "panel", PAINT)
        m.box(x + s - 0.09, x + s + 0.09, 0.83, 0.93, z - 3.4 + e, z - 3.0 + e, "steel", 0.65, bottom=True)
    m.solid(x - 0.95, x + 0.95, 0, 0.92, z - 3.6, z + 3.3)


def crane(m, x, z, hook):
    """Two rails along the shed, the beam that rides on them, and its hook."""
    for s in (-1, 1):
        m.box(s * 9.5, s * 9.8, 6.4, 6.65, -14, 14, "steel", PAINT, bottom=True)
        for a in range(-10, 11, 5):
            m.tube((s * 9.7, 6.5, a), (s * 11.1, 6.5, a), 0.09, "steel", 0.45)
            m.tube((s * 9.7, 6.45, a), (s * 11.6, 5.2, a), 0.07, "steel", 0.45)
    m.box(-9.75, 9.75, 6.65, 7.05, z - 0.2, z + 0.2, "steel", PAINT, bottom=True)
    m.box(-2, 2, 6.72, 6.98, z + 0.2, z + 0.22, "hazard", bottom=True)
    m.box(x - 0.4, x + 0.4, 6.2, 6.62, z - 0.3, z + 0.3, "steel", 0.35, bottom=True)
    m.tube((x, 6.2, z), (x, hook + 0.3, z), 0.035, "steel", 0.6, 4)
    m.box(x - 0.1, x + 0.1, hook + 0.1, hook + 0.35, z - 0.07, z + 0.07, "panel", PAINT, bottom=True)
    m.tube((x, hook + 0.1, z), (x + 0.1, hook, z), 0.03, "steel", 0.5)
    m.tube((x + 0.1, hook, z), (x - 0.08, hook - 0.04, z), 0.03, "steel", 0.5)


def last_stand(m):
    """Across the west half of the back door; the horde came round it, by the way left open."""
    u.bags(m.on("s", -1.95, -13.2), 0, 2.9, 4)
    crate(m, -4.1, -12.9, 1.2, tint=0.75)
    crate(m, -4.3, -11.6, 0.9, tint=0.65)
    m.box(-3.9, -3.2, 1.2, 1.42, -13.2, -12.7, "ammo", (0.36, 0.42, 0.26))
    cases(m, -1.8, -11.6, 26, 1.1, 5)
    rifle(m, -1.1, -12.2, 0.5)
    rifle(m, -2.8, -10.6, 2.1)
    helmet(m, -0.7, -11.3)
    m.body(-2.0, -11.5, 0.9, 0)
    m.body(-3.3, -10.2, 2.3, 1)
    m.body(-1.6, -14.1, 0.2, 1)
    m.mark("pool", -2.0, -11.5, 2.4)
    m.mark("pool", -3.3, -10.2, 1.9)
    m.mark("splash", -1.7, -13.9, 2)
    m.mark("smear", 1.4, -12, 1.6, 6, 0.1)


def repairs(m):
    """A machine that had to fly within the week. The way through, three metres wide, runs along x 0 to 3.2."""
    grounded(m, -6.2, 3)
    steps(m, -4.85, -3.35, -0.2, 2.4, 1.7)
    crane(m, -6.2, 2.4, 4.0)
    blades(m, 5.1, -4.4)
    # The spare engine, on its stand.
    turbine(m, 7.7, 1.3, 3.2, 0.5, 2.6)
    for z in (2.3, 4.0):
        m.box(7.1, 8.3, 0.12, 0.22, z - 0.06, z + 0.06, "steel", PAINT, bottom=True)
        for s in (-1, 1):
            m.tube((7.7 + s * 0.52, 0.2, z), (7.7 + s * 0.4, 1.1, z), 0.05, "steel", PAINT)
            m.tube((7.7 + s * 0.52 - 0.04, 0.1, z), (7.7 + s * 0.52 + 0.04, 0.1, z), 0.1, "rubber", 0.6, 6)
    for s in (-1, 1):
        m.box(7.7 + s * 0.52 - 0.04, 7.7 + s * 0.52 + 0.04, 0.22, 0.3, 2.2, 4.1, "steel", PAINT, bottom=True)
    m.solid(7.1, 8.3, 0, 1.8, 1.9, 4.5)
    west, east = m.on("e", -11.7, 0), m.on("w", 11.7, 0)
    bench(west, -0.6, 4.6, 1)
    u.shelf(west, -7.2, 5, 2.2, seed=4, kind="boxes")
    u.shelf(west, -11.6, 2.6, 2.2, seed=6, kind="goods")
    bench(east, -6.0, 3.4, 3)
    u.shelf(east, -1, 6, 2.2, seed=9, kind="ammo")
    u.lockers(east, 4.6, 4)
    cart(m, -3.9, 4.3, 1)
    cart(m, -9.1, -2.2, 2)
    cart(m, 5.6, 2.3, 3)
    # Where they ate, between two shifts.
    f = m.on("s", 7.2, 9.6)
    u.table(f, 0, 0, 1.8, 0.9)
    u.chair(f, -0.4, -0.75)
    u.chair(f, 0.5, 0.75, 1)
    u.fallen(f, -1.5, 0.6)
    u.plates(f, 0.2, 0, 0.76)
    for x, z in ((9.6, 13.2), (8.7, 13.5), (9.2, 12.4)):
        barrel(m, x, z, mat="panel", tint=(0.34, 0.4, 0.28))
    u.box_pile(m.on("s", -8.6, 12.6), 0, 0, 3)
    u.tyres(m.on("s", -7.0, -11.6), 0, 0)
    for x, z in ((4.9, -9.6), (-8.6, 9.8)):
        m.tube((x, 9.4, z), (x, 4.2, z), 0.02, "steel", 0.3, 3)
        lantern(m, x, 4.1, z, 10, 0.9, 1.2)
    for x in (-0.25, 3.45):
        for z in range(-14, 14, 3):
            m.box(x - 0.07, x + 0.07, -0.1, 0.045, z, z + 2, "paper", PAINT)
    for x, s in ((-10.0, 1), (-2.4, -1)):
        for z, t in ((-6.6, 1), (8.2, -1)):
            m.box(x, x + s * 1.4, -0.1, 0.045, z, z + t * 0.14, "paper", PAINT)
            m.box(x, x + s * 0.14, -0.1, 0.045, z, z + t * 1.4, "paper", PAINT)
    m.body(-2.4, 7.6, 0.8, 0)
    m.body(-4.0, -3.4, 1.7, 1)
    m.body(9.2, 6.9, 2.4, 0)
    m.mark("pool", -2.4, 7.6, 2.2)
    m.mark("pool", 9.2, 6.9, 1.9)
    m.mark("smear", -4.0, -4.6, 1.3, 4, 0.1)
    m.mark("oil", -6.2, 1.2, 4)
    m.mark("oil", 7.7, 3.2, 3)
    m.mark("oil", 4.2, 0.6, 2.4)
    m.mark("soot", -9.4, 5.4, 2.6)
    m.mark("smear", 1.5, 10, 1.6, 7, 0.2)
    m.mark("papers", 6.4, 8.2, 2.4)
    last_stand(m)


def hangar():
    """An arched shed, open to the south: a fight can go through it."""
    m = new("hangar")
    n, w, h, d = 14, 13, 11, 15
    outer = [(math.cos(i / n * math.pi) * w, 2.2 + math.sin(i / n * math.pi) * (h - 2.2)) for i in range(n + 1)]
    inner = [(x * 0.965, 2.2 + (y - 2.2) * 0.965) for x, y in outer]
    m.extrude("z", -d, d, [(w, 0), *outer, (-w, 0), (-w * 0.965, 0), *inner[::-1], (w * 0.965, 0)], "metal", (0.56, 0.6, 0.55))
    for z in range(-d, d + 1, 5):
        m.extrude("z", z - 0.18, z + 0.18, [(w * 1.012, 0), *[(x * 1.012, y * 1.006 + 0.05) for x, y in outer], (-w * 1.012, 0), (-w * 0.94, 0), *[(x * 0.975, 2.2 + (y - 2.2) * 0.97) for x, y in inner[::-1]], (w * 0.94, 0)], "steel", 0.6)
    m.extrude("z", -d + 0.1, -d + 0.4, [(w * 0.97, -0.3), *inner, (-w * 0.97, -0.3)], "metal", (0.5, 0.54, 0.5), [[(-3.2, 0), (3.2, 0), (3.2, 5), (-3.2, 5)]])
    for a in (-3.4, 3.2):
        m.box(a, a + 0.2, 0, 5.2, -d, -d + 0.5, "steel", 0.5)
    m.box(-3.4, 3.4, 5, 5.2, -d, -d + 0.5, "steel", 0.5, bottom=True)
    for s in (-1, 1):
        m.solid(s * w * 0.9, s * w * 1.02, -1, h * 0.7, -d, d)
        m.box(s * 9.2, s * 12.4, 0, 7, d + 0.1, d + 0.4, "metal", (0.5, 0.24, 0.2), solid=True)
    for s in (-1, 1):
        m.solid(s * 3.2, s * w, -1, h, -d, -d + 0.5)
    m.solid(-3.2, 3.2, 5, h, -d, -d + 0.5)
    m.box(-w * 0.9, w * 0.9, 6.4, 6.6, -d + 0.4, -d + 0.7, "hazard", bottom=True)
    for z in (-9, 0, 9):
        for x in (-4, 4):
            m.box(x - 0.8, x + 0.8, 9.1, 9.25, z - 0.2, z + 0.2, "lamp", bottom=True)
        m.light(0, 8, z, 17, 1.1, 0)
    # The sheets over the opening, which carry the star.
    m.extrude("z", d - 0.3, d, inner[3:12], "metal", (0.5, 0.54, 0.5))
    f = m.on("s", 0, d)
    f.drawing(STAR, 0, 8.2, 0.24, "trim", 0.8)
    m.box(-11.4, -9.6, 0, 1.0, -12, -5, "wood", 0.8, ch=0.04, solid=True)
    m.box(-11.5, -11.35, 1.4, 3.2, -12, -5, "panel", 0.5)
    for i in range(5):
        crate(m, 9.5 - (i % 2) * 1.6, -12 + (i // 2) * 1.7, 1.4, mat="wood", tint=0.8)
    repairs(m.inner())
