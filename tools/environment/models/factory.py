"""Sector 3, the works: the plant that armed the garrison, hall by hall."""
import math

import furniture as u
import plant
from battlefield import armour, cases, howitzer, lorry, shells
from common import RED, crate, new
from plant import BRICK, PIPE, SOOTY, heap, round_
from rooms import BOARDED, BROKEN, KICKED, OPEN, WHOLE, boards, door, gate, shell, window
from town import rubble, town
from wrecks import Frame

AMMO = (0.5, 0.56, 0.36)


def tubes(r, xs, zs, power=1.0, radius=14, flick=()):
    for k, (x, z) in enumerate((x, z) for x in xs for z in zs):
        r.lamp(x, z, power, 1 if k in flick else 0, True, radius)


def hall():
    """The great hall: five sheds of glass, two lines of shells, and one tank that never left."""
    m = new("factory-hall")
    i = m.inner()
    w, d, h, n = 23, 14, 7.0, 5
    bay = 2 * w / n
    gates = [gate(-bay, 6, 4.4, 1, 1), gate(bay, 6, 4.4, 1, -1)]
    panes = lambda *s: [window(x, 4.4, 2.6, 2.6, k) for x, k in zip((-18.6, 0, 18.6), s)]
    side = [gate(0, 6, 4.4, 1, 1), window(-9, 4, 2.6, 2.6, WHOLE), window(9, 4, 2.6, 2.6, BROKEN)]
    holes = {"s": gates + panes(BROKEN, WHOLE, BROKEN), "n": gates + panes(WHOLE, BROKEN, BOARDED), "e": side, "w": side}
    r = shell(m, -w, w, -d, d, h, "brick", BRICK, holes, "brick", 0.62, "concrete", 0.62, frame="steel", ceiling=0, inside=i)
    top = h + 3.6
    for k in range(n):
        a, b = -w + k * bay, -w + (k + 1) * bay
        # The slope, thick enough to be seen from both sides; the glass stands to the west.
        m.extrude("z", -d - 0.3, d + 0.3, [(a + 0.05, top), (b, h), (b, h + 0.24), (a + 0.05, top + 0.26)], "metal", (0.5, 0.42, 0.4))
        for f in (m.on("w", a + 0.12, 0), m.on("e", a + 0.2, 0)):
            for q in range(14):
                v = -d + 0.5 + q * 1.93
                broken = (q * 5 + k * 3) % 7 == 0
                f.quad(v, v + 1.86, h + 0.35, top - 0.15, 0, "dark" if broken else "window", 1, None if broken else [(0.25, 0.75), (0.5, 0.75), (0.5, 1), (0.25, 1)])
        m.box(a, a + 0.3, h, h + 0.35, -d, d, "steel", 0.5, bottom=True)
        m.box(a, a + 0.3, top - 0.15, top + 0.3, -d - 0.3, d + 0.3, "steel", 0.5, bottom=True)
        for q in range(15):
            v = -d + 0.4 + q * 1.93
            m.box(a + 0.02, a + 0.28, h, top, v - 0.05, v + 0.05, "steel", 0.42)
        for z0, z1 in ((-d, -d + 0.3), (d - 0.3, d)):
            m.extrude("z", z0, z1, [(a, h), (b, h), (a, top)], "brick", BRICK)
        m.solid(a, b, h, h + 2, -d, d)
    for s in (-1, 1):
        m.box(-w - 0.15, w + 0.15, 5.5, 5.8, s * d, s * (d + 0.15), "trim", 0.75, bottom=True)
        for q in range(n + 1):
            x = -w + q * bay
            m.box(x - 0.35, x + 0.35, -0.3, h, s * d, s * (d + 0.25), "brick", SOOTY)
    f = m.on("s", 0, d + 0.15)
    f.box(-4.2, 4.2, 5.95, 6.95, 0, 0.12, "panel", 0.34, bottom=True)
    f.text("MONTAGE", 0, 6.1, 0.14, d=0.12)
    # Columns, crane beams, the crane and what hangs from it.
    for x in (-1.5 * bay, -0.5 * bay, 0.5 * bay, 1.5 * bay):
        for z in (-7.2, 7.2):
            i.box(x - 0.22, x + 0.22, 0, h, z - 0.22, z + 0.22, "steel", (0.4, 0.46, 0.42), solid=True)
            i.box(x - 0.24, x + 0.24, 0, 1.3, z - 0.24, z + 0.24, "hazard")
    for z in (-7.2, 7.2):
        i.box(-w + 0.3, w - 0.3, 5.6, 5.95, z - 0.18, z + 0.18, "steel", 0.42, bottom=True)
    for k in range(1, n):
        x = -w + k * bay
        i.box(x - 0.14, x + 0.14, h - 0.35, h - 0.01, -d + 0.3, d - 0.3, "steel", 0.4, bottom=True)
    for x in (2.6, 3.6):
        i.box(x - 0.15, x + 0.15, 5.95, 6.4, -7.5, 7.5, "steel", (0.8, 0.56, 0.14), bottom=True)
    i.box(2.2, 4.0, 6.1, 6.7, -1.6, 0.2, "panel", 0.5, bottom=True)
    for a in (-0.18, 0.18):
        i.tube((3.1 + a, 6.1, -0.7), (3.1 + a, 4.0, -0.7), 0.03, "steel", 0.4, 3)
    i.box(2.8, 3.4, 3.7, 4.0, -1.0, -0.4, "hazard", bottom=True)
    i.lathe(3.1, -0.7, [(0, 2.95), (0.9, 3.0), (1.1, 3.2), (0.8, 3.65), (0, 3.7)], 8, "panel", (0.4, 0.45, 0.3))
    i.solid(2.1, 4.1, 3.0, 4.0, -1.7, 0.3)
    armour(i, Frame(i, -0.6, -0.2, 0, 0.1))
    # Two conveyors, cut where the lanes cross.
    for z in (-5.6, 5.6):
        for a, b in ((-22, -13), (-5.6, 5.6), (13, 22)):
            conveyor(i, a, b, z, 3 if z < 0 else 5)
    for k, x in enumerate((-18.4, 0, 18.4)):
        press(i, x, -11.6, k == 1)
        bench(r.on("s"), -x)
        u.cabinet(r.on("s"), -x + 3.1, 0.8, 1.5, ajar=k)
    for x in (-13.6, 13.6):
        u.lockers(r.on("n"), x, 3)
        shells(i, x - 0.7, x + 0.7, 12.4, 13.6, 0.05, 0.7, 0.29, 4)
        i.solid(x - 0.7, x + 0.7, 0, 0.75, 12.4, 13.6)
    for x, z, y, p in ((-9.8, 3.6, 0.5, 0), (7.6, -3, 2, 1), (10.6, 9.4, 4, 0), (-16, 1.8, 1.1, 1)):
        i.body(x, z, y, p)
        if p < 2:
            i.mark("pool", x, z, 2.2)
    i.mark("smear", -9.2, 9, 1.6, 7, 0.1)
    i.mark("smear", 11, -8, 1.4, 6, 0.4)
    i.mark("oil", 0, 2.6, 4)
    i.mark("oil", -18, -8.8, 3)
    i.mark("papers", 3, 9, 3)
    i.mark("dirt", 16, -2, 5)
    cases(i, 10, 3, 30, 2, 5, 0.05)
    tubes(r, (-18.4, -9.2, 0, 9.2, 18.4), (-9.5, 0.6, 9.5), 1.0, 13, (1, 6, 11))


def conveyor(m, x0, x1, z, seed):
    m.box(x0, x1, 0.72, 0.86, z - 0.5, z + 0.5, "rubber", 0.7, bottom=True)
    for s in (-1, 1):
        m.box(x0, x1, 0.66, 0.94, z + s * 0.5, z + s * 0.58, "steel", (0.4, 0.48, 0.44), bottom=True)
    k = max(2, round((x1 - x0) / 2.6))
    for i in range(k + 1):
        x = x0 + 0.2 + i * (x1 - x0 - 0.4) / k
        for s in (-1, 1):
            m.box(x - 0.06, x + 0.06, 0, 0.68, z + s * 0.48, z + s * 0.56, "steel", 0.4)
    for x in (x0, x1):
        m.tube((x, 0.79, z - 0.52), (x, 0.79, z + 0.52), 0.1, "steel", 0.5, 7)
    for i in range(int((x1 - x0) / 0.62)):
        if (i * 7 + seed) % 5 == 0:
            continue
        x = x0 + 0.4 + i * 0.62
        if (i + seed) % 11 == 4:
            m.tube((x - 0.3, 0.96, z), (x + 0.3, 0.96, z + 0.1), 0.1, "steel", (0.42, 0.46, 0.32), 6)
            continue
        m.lathe(x, z, [(0.11, 0.86), (0.11, 1.06)], 6, "gold", 0.8)
        m.lathe(x, z, [(0.115, 1.06), (0.105, 1.35), (0, 1.6)], 6, "steel", (0.42, 0.46, 0.32))
    m.solid(x0, x1, 0, 1.0, z - 0.58, z + 0.58)


def press(m, x, z, hot):
    """A forging press, taller than two men; one still glows."""
    for s in (-1, 1):
        m.box(x + s * 1.0, x + s * 1.6, 0, 4.6, z - 0.9, z + 0.9, "panel", (0.34, 0.44, 0.4), ch=0.06)
    m.box(x - 1.8, x + 1.8, 4.2, 5.2, z - 1.1, z + 1.1, "panel", (0.36, 0.46, 0.42), ch=0.08, bottom=True)
    m.box(x - 1.7, x + 1.7, 0, 0.9, z - 1.1, z + 1.3, "steel", 0.42, ch=0.05)
    y = 2.1 if hot else 1.5
    m.box(x - 0.95, x + 0.95, y, y + 0.7, z - 0.7, z + 0.7, "steel", 0.55, bottom=True)
    m.tube((x, y + 0.7, z), (x, 4.2, z), 0.3, "steel", 0.8, 8)
    m.box(x - 0.5, x + 0.5, 0.9, 1.12, z - 0.4, z + 0.4, "flame" if hot else "steel", 0.7)
    m.box(x - 1.7, x + 1.7, 4.5, 4.75, z + 1.1, z + 1.13, "hazard")
    m.box(x + 1.6, x + 1.8, 1.2, 1.8, z + 0.2, z + 0.7, "panel", 0.7, bottom=True)
    m.box(x + 1.62, x + 1.78, 1.55, 1.7, z + 0.7, z + 0.72, "alarm" if hot else "green", 0.6)
    m.solid(x - 1.8, x + 1.8, 0, 5.2, z - 1.1, z + 1.3)
    if hot:
        m.light(x, 1.6, z + 1.8, 9, 1.0, 1.2, 1)


def bench(f, at):
    f.box(at - 2.2, at + 2.2, 0.84, 0.94, 0.05, 0.95, "wood", 0.75, bottom=True)
    u.legs(f, at - 2.1, at + 2.1, 0.1, 0.9, 0.84, "steel", 0.4, 0.05)
    f.box(at - 2.0, at + 2.0, 0.25, 0.3, 0.15, 0.85, "wood", 0.5, bottom=True)
    a, b = f.at(at - 2.2, 0, 0), f.at(at + 2.2, 0, 0.95)
    f.m.solid(a[0], b[0], 0, 0.94, a[2], b[2])
    f.box(at - 1.5, at - 1.1, 0.94, 1.2, 0.6, 1.02, "steel", 0.38, bottom=True)
    f.box(at + 0.9, at + 1.5, 0.94, 1.22, 0.3, 0.6, "panel", RED)
    for k in range(5):
        f.box(at - 0.7 + k * 0.26, at - 0.62 + k * 0.26, 0.94, 0.98, 0.3, 0.6 + k % 2 * 0.2, "steel", 0.65)
    x, _, z = f.at(at + 0.4, 0, 0.75)
    f.m.lathe(x, z, [(0.09, 0.94), (0.09, 1.3), (0, 1.5)], 6, "gold", 0.8)
    f.box(at - 1.8, at - 0.6, 0.3, 0.6, 0.25, 0.75, "ammo", AMMO)


def lathe_bench(f, at):
    f.box(at - 1.3, at + 1.3, 0, 0.75, 0.3, 1.0, "panel", (0.36, 0.46, 0.42), ch=0.04)
    f.box(at - 1.35, at - 0.6, 0.75, 1.4, 0.3, 1.05, "panel", (0.4, 0.5, 0.46), ch=0.04)
    f.box(at + 0.9, at + 1.3, 0.75, 1.2, 0.4, 0.9, "steel", 0.45)
    f.m.tube(f.at(at - 0.6, 1.08, 0.65), f.at(at + 0.9, 1.08, 0.65), 0.1, "steel", 0.8, 7)
    f.m.tube(f.at(at - 0.6, 1.08, 0.65), f.at(at - 0.42, 1.08, 0.65), 0.24, "steel", 0.5, 9)
    f.box(at - 0.1, at + 0.3, 0.75, 1.0, 0.5, 1.12, "steel", 0.4, bottom=True)
    f.box(at - 1.1, at - 0.8, 1.1, 1.25, 1.05, 1.07, "green", 0.5)
    a, b = f.at(at - 1.35, 0, 0.3), f.at(at + 1.3, 0, 1.05)
    f.m.solid(a[0], b[0], 0, 1.4, a[2], b[2])


def warehouse():
    """Racks to the roof along the siding; a lorry was still being loaded at the dock."""
    m = new("factory-warehouse")
    i = m.inner()
    w, d, h = 10, 15, 6.4
    holes = {
        "s": [gate(0, 6, 4.4, 1, -1)], "n": [gate(0, 6, 4.6, 1, 1)],
        "e": [window(-8, 3, 1.4, 4, WHOLE), door(0, 1.8, 2.4, KICKED, 1), window(8, 3, 1.4, 4, BROKEN)],
        "w": [window(-8, 3, 1.4, 4, BROKEN), window(0, 3, 1.4, 4, WHOLE), window(8, 3, 1.4, 4, WHOLE)],
    }
    r = shell(m, -w, w, -d, d, h, "brick", SOOTY, holes, "brick", 0.62, "concrete", 0.6, frame="steel", ceiling=0.5, inside=i)
    m.gable(-w, w, -d, d, h, 2.6, "metal", (0.46, 0.4, 0.38), axis="z", over=0.5, thick=0.25)
    for z0, z1 in ((-d, -d + 0.35), (d - 0.35, d)):
        m.extrude("z", z0, z1, [(-w, h), (w, h), (0, h + 2.6)], "brick", SOOTY)
    m.solid(-w, w, h, h + 1.6, -d, d)
    f = m.on("s", 0, d)
    f.text("DÉPÔT", 0, 6.7, 0.15, d=0.0)
    f.box(-3.4, 3.4, 4.6, 4.85, 0, 1.4, "metal", 0.5, bottom=True)
    # The dock: its shutter stays down, the lorry stands against it.
    f.box(5.0, 9.4, -0.2, 1.1, 0, 1.5, "concrete", 0.75, ch=0.05, solid=True)
    f.box(5.0, 9.4, 0.8, 1.05, 1.5, 1.56, "hazard", bottom=True)
    f.box(5.5, 8.9, 1.1, 4.0, 0, 0.1, "metal", (0.42, 0.46, 0.44))
    for k in range(7):
        f.box(5.5, 8.9, 1.45 + k * 0.36, 1.5 + k * 0.36, 0.1, 0.13, "steel", 0.45, bottom=True)
    for v in (5.3, 8.9):
        f.box(v, v + 0.2, 1.1, 4.2, 0, 0.2, "steel", 0.5)
    f.box(4.9, 9.5, 4.2, 4.4, 0, 2.4, "metal", 0.5, bottom=True)
    lorry(m, Frame(m, 7.2, d + 5.75, -math.pi / 2))
    crate(m, 5.7, d + 0.8, 0.8, 1.1, solid=False)
    m.light(7.2, 3.8, d + 2.2, 10, 1.0, 1.4)
    f.box(7.0, 7.4, 4.05, 4.2, 1.6, 2.0, "lamp", 0.8, bottom=True)
    # Racks: two against the walls, two beside the way through, which keeps its six metres.
    for x, wide in ((-9.0, 1.1), (-4.4, 1.6), (4.4, 1.6), (9.0, 1.1)):
        rack(i, x, wide, -12.6, -2.2, int(x * 3))
        rack(i, x, wide, 2.2, 12.6, int(x * 5) + 2)
    for x, z in ((2.4, 9.6), (-2.6, -4.4)):
        i.box(x - 0.6, x + 0.6, 0.05, 0.18, z - 0.55, z + 0.55, "wood", 0.62)
        i.box(x - 0.5, x + 0.5, 0.18, 0.85, z - 0.45, z + 0.45, "ammo", AMMO, solid=True)
    for x, z, y, p in ((1.4, 2.6, 0.7, 0), (6.7, -6, 1.6, 1)):
        i.body(x, z, y, p)
        if p < 2:
            i.mark("pool", x, z, 2.2)
    i.mark("smear", 0.4, 6.4, 1.5, 7, 0.1)
    i.mark("papers", -1, 12, 3)
    i.mark("tyres", 0, -9, 2.6, 9)
    tubes(r, (-6.7, 0, 6.7), (-9, 0, 9), 0.9, 11, (2, 4))


def rack(m, x, w, z0, z1, seed):
    h = 4.4
    n = round((z1 - z0) / 2.6)
    for k in range(n + 1):
        z = z0 + k * (z1 - z0) / n
        for s in (-1, 1):
            m.box(x + s * w / 2 - 0.05, x + s * w / 2 + 0.05, 0, h, z - 0.05, z + 0.05, "steel", (0.3, 0.38, 0.5))
    for q, y in enumerate((0.12, 1.55, 3.0)):
        for s in (-1, 1):
            m.box(x + s * w / 2 - 0.06, x + s * w / 2 + 0.06, y, y + 0.12, z0, z1, "steel", (0.72, 0.4, 0.14), bottom=True)
        m.box(x - w / 2 + 0.06, x + w / 2 - 0.06, y + 0.08, y + 0.13, z0, z1, "wood", 0.55, bottom=True)
        for k in range(n):
            a = z0 + 0.2 + k * (z1 - z0) / n
            pick = (k * 5 + q * 3 + seed) % 7
            if pick == 0:
                continue
            if pick < 3:
                for b in (0, 1.15):
                    m.box(x - w / 2 + 0.08, x + w / 2 - 0.08, y + 0.13, y + 0.85 + 0.2 * (pick - 1), a + b, a + b + 1.05, "ammo", AMMO)
            elif pick < 5:
                m.box(x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.13, y + 1.1, a, a + 1.4, "wood", 0.72, ch=0.03)
                m.box(x - w / 2 + 0.1, x + w / 2 - 0.1, y + 0.13, y + 0.7, a + 1.5, a + 2.2, "cloth", (0.6, 0.47, 0.32))
            else:
                shells(m, x - w / 2 + 0.1, x + w / 2 - 0.1, a, a + 1.8, y + 0.13, 0.8, 0.36, seed + k, 0.9)
    m.solid(x - w / 2 - 0.06, x + w / 2 + 0.06, 0, h, z0, z1)


def boilers():
    """The boiler house, its chimney and the fires nobody has fed since."""
    m = new("factory-boilers")
    i = m.inner()
    w, d, h = 8, 6.5, 7
    holes = {"s": [gate(-3.6, 5.4, 4.2, 1, 1), window(4, 3.4, 3.0, 1.6, BROKEN)], "e": [window(-3, 3, 3, 2, WHOLE)], "w": [window(-2.6, 3, 3, 2, WHOLE), door(3.6, 1.6, 2.4, OPEN, 1)]}
    r = shell(m, -w, w, -d, d, h, "brick", SOOTY, holes, "brick", 0.5, "concrete", 0.5, frame="steel", ceiling=0.4, inside=i)
    m.gable(-w, w, -d, d, h, 2.4, "metal", (0.42, 0.36, 0.34), axis="x", over=0.4, thick=0.25)
    for x0, x1 in ((-w, -w + 0.35), (w - 0.35, w)):
        m.extrude("x", x0, x1, [(-d, h), (d, h), (0, h + 2.4)], "brick", SOOTY)
    m.solid(-w, w, h, h + 1.6, -d, d)
    f = m.on("s", 0, d)
    f.box(-5.4, 5.4, 5.1, 6.2, 0, 0.12, "panel", 0.32, bottom=True)
    f.text("CHAUFFERIE", 0, 5.3, 0.14, d=0.12)
    # The chimney rises from its own base, against the east wall.
    x, z = 11.2, -2.5
    m.box(x - 2.6, x + 2.6, -0.3, 4, z - 2.6, z + 2.6, "brick", SOOTY, ch=0.15)
    m.solid(x - 3.2, x + 2.6, -1, 4, z - 2.6, z + 2.6)
    m.box(x - 2.8, x + 2.8, 4, 4.4, z - 2.8, z + 2.8, "trim", 0.7, ch=0.1, bottom=True)
    rings = [(2.2, 4.4), (2.0, 12), (1.8, 20), (1.6, 28), (1.5, 33)]
    for a, b in zip(rings, rings[1:]):
        m.lathe(x, z, [a, b], 12, "brick", (0.78, 0.66, 0.62))
        m.lathe(x, z, [(b[0], b[1] - 0.3), (b[0] + 0.14, b[1] - 0.25), (b[0] + 0.14, b[1]), (b[0], b[1] + 0.05)], 12, "steel", 0.4)
    m.lathe(x, z, [(1.5, 33), (1.85, 33.6), (1.85, 34.4), (1.35, 34.4), (1.2, 32), (0, 32)], 12, "brick", (0.4, 0.34, 0.34))
    for s in (-1, 1):
        m.box(x - 0.15 + s * 1.6, x + 0.15 + s * 1.6, 34.4, 34.7, z - 0.15, z + 0.15, "alarm")
    m.solid(x - 1.8, x + 1.8, 4, 34, z - 1.8, z + 1.8)
    for k in range(38):
        m.box(x - 0.25, x + 0.25, 4.8 + k * 0.74, 4.85 + k * 0.74, z + 2.1 - k * 0.018, z + 2.4 - k * 0.018, "steel", 0.4, bottom=True)
    m.extrude("z", z - 0.8, z + 0.8, [(7.62, 4.6), (9.2, 3.2), (9.2, 1.7), (7.62, 3.1)], "metal", 0.45)
    # Two boilers on their backs, mouths to the room.
    for k, bx in enumerate((0.4, 4.9)):
        i.extrude("z", -d + 0.5, 0.4, round_(bx, 2.0, 1.55, 14), "panel", (0.32, 0.34, 0.36))
        for zz in (-5, -3, -1, 0.32):
            i.extrude("z", zz, zz + 0.12, round_(bx, 2.0, 1.62, 14), "steel", 0.5)
        i.box(bx - 1.5, bx + 1.5, 0, 0.8, -d + 0.5, 0.3, "brick", 0.55)
        g = i.on("s", bx, 0.44)
        g.box(-0.6, 0.6, 0.85, 1.6, 0, 0.1, "steel", 0.4, bottom=True)
        g.box(-0.45, 0.45, 0.95, 1.5, 0.1, 0.13, "flame" if k == 0 else "dark", 0.6)
        for a in (-0.6, 0, 0.6):
            i.extrude("z", 0.44, 0.52, round_(bx + a, 2.5, 0.2, 9), "trim", 1.0)
            g.box(a - 0.02, a + 0.1, 2.49, 2.52, 0.08, 0.1, "cloth", RED)
        i.solid(bx - 1.6, bx + 1.6, 0, 3.6, -d + 0.3, 0.6)
        i.tube((bx, 3.5, -3), (bx, 6.0, -3), 0.22, "steel", PIPE, 7)
    i.tube((-7.6, 6.0, -3), (7.6, 6.0, -3), 0.26, "steel", PIPE, 7)
    i.tube((-6.8, 0, -3), (-6.8, 6.0, -3), 0.18, "steel", PIPE, 7)
    i.light(0.4, 1.4, 2.0, 10, 1.1, 1.2, 1)
    heap(i, -4.9, -4.3, 4.4, 3.4, 1.2, 3)
    i.solid(-6.8, -3.0, 0, 0.8, -6.2, -3.0)
    i.tube((2.4, 0.06, 3.0), (3.3, 0.12, 3.9), 0.03, "wood", 0.6)
    i.box(3.2, 3.6, 0.05, 0.14, 3.8, 4.2, "steel", 0.4)
    i.body(2.0, 3.0, 1.2, 0)
    i.mark("pool", 2.0, 3.0, 1.8)
    i.mark("soot", 0.4, 1.8, 4)
    i.mark("puddle", -5, 1.6, 3)
    bench(r.on("e"), 3.4)
    tubes(r, (-4, 4), (2.6,), 0.8, 10, (1,))


def offices():
    m, i, front, rear = town("factory-office", 24, 13, 2, "brick", BRICK, "BUREAUX", 14, "burnt", bays=6, at=2, ways=((-8, 1.8), (4, 1.8)), broken=0.5)
    for k, (x, z) in enumerate(((-9.4, 0.6), (-6.2, 0.6), (-9.4, 3.4), (-6.2, 3.4), (3.4, 0.6), (6.6, 0.6), (9.6, 0.6), (3.4, 3.4), (6.6, 3.4), (9.6, 3.4))):
        u.desk(front.at("s", x, z - 0.5), 0, 0.45, seed=k)
    u.counter(front.at("s", -1.6, 1.2), 0, 0, 3.6, 1.1)
    left, right = rear.split("x", -1.0, ((rear.z1 - 1.0, 1.6),))
    for k in range(6):
        u.cabinet(left.on("n"), -4.4 + k, h=1.7, ajar=(k * 2) % 3 if k % 2 else -1)
    n = right.on("n")
    # The drawing office: a tank on every wall.
    for k in (-3.8, -0.6, 2.6):
        n.box(k - 1.1, k + 1.1, 1.0, 2.4, 0, 0.04, "cloth", (0.24, 0.36, 0.52), bottom=True)
        for a, b, y0, y1 in ((-0.7, 0.7, 1.4, 1.65), (-0.35, 0.3, 1.65, 1.85), (0.3, 0.95, 1.74, 1.78)):
            n.box(k + a, k + b, y0, y1, 0.04, 0.045, "paper", 0.9)
    f = right.at("s", right.x - 1.6, right.z + 0.1)
    u.table(f, 0, 0, 2.6, 1.3, 0.9)
    f.box(-1.1, 1.0, 0.9, 0.915, -0.5, 0.5, "cloth", (0.3, 0.44, 0.62))
    u.stool(f, 0.2, 1.1, 0.4)
    u.desk(right.on("e"), 0.4, 0.5, seed=3)
    for x, z, p in ((0.6, 4.6, 0), (-7.8, 2.4, 1)):
        i.body(x, z, x, p)
    i.mark("pool", 0.6, 4.6, 2.2)
    i.mark("smear", -1, 3.4, 1.4, 5, 1.2)
    for x, z in ((-8, 4.8), (5, 2.2), (8, 5), (-6, -4), (4, -3.4)):
        i.mark("papers", x, z, 3.2)
    tubes(front, (-8, 0, 8), (front.z,), 0.85, 9, (1,))
    left.lamp(left.x, left.z, 0.7, 1)
    right.lamp(right.x, right.z, 0.8)


def canteen():
    m, i, front, rear = town("factory-canteen", 24, 15, 0, "brick", BRICK, "CANTINE", 6, bays=6, at=3, inner="tiles", ways=((-9.4, 1.8), (9.4, 1.8)))
    for c, x in enumerate((-8.4, -3.6, 4.4, 9.0)):
        for q, z in enumerate((1.7, 4.6)):
            f = front.at("s", x, z)
            if (c, q) == (2, 1):
                f.box(-1.4, 1.4, 0.05, 0.95, 0, 0.07, "wood", 0.8, solid=True)
                u.fallen(f, 0.6, 0.9)
                continue
            u.table(f, 0, 0, 3.0, 0.85)
            u.plates(f, 0, -0.05, n=4)
            for k, a in enumerate((-1.0, 0, 1.0)):
                for d in (0.8, -0.8):
                    if (k + c * 2 + q + (d > 0)) % 6 == 0:
                        u.fallen(f, a, d)
                    else:
                        u.chair(f, a, d, 1 if d > 0 else -1, tint=0.6)
    n = front.on("n")
    # The hatch: trays, pots, and the menu of the last day.
    u.counter(n, 0, 0.95, 12, 1.0, 0.8, top="steel", front="tiles", tint=0.8)
    for k in range(6):
        n.box(-5.4 + k * 1.1, -4.6 + k * 1.1, 1.0, 1.06, 0.7, 1.25, "steel", 0.6)
        n.box(-5.3 + k * 1.1, -4.7 + k * 1.1, 1.06, 1.1, 0.78, 1.17, "cloth", ((0.6, 0.4, 0.2), (0.4, 0.5, 0.24), (0.66, 0.24, 0.16))[k % 3])
    for k in (2.4, 3.3):
        u.pot(n, k, 0.95, 1.0)
    n.box(1.6, 4.6, 1.6, 2.6, 0, 0.05, "cloth", (0.14, 0.2, 0.18), bottom=True)
    n.text("SOUPE", 3.1, 1.95, 0.07, "paper", 0.9, d=-0.1)
    k = rear.on("n")
    u.kitchen(k, -6.4, 6, 2)
    for a in (-2.2, -1.3):
        u.fridge(k, a, a < -2)
    k.box(0.2, 4.0, 0, 0.9, 0, 0.85, "steel", 0.5, solid=True)
    for a in (0.7, 1.7, 2.7, 3.6):
        u.pot(k, a, 0.45, 0.9)
    k.box(0.0, 4.2, 1.9, 2.5, 0, 1.0, "steel", 0.6, bottom=True)
    u.shelf(k, 6.6, 3.4, seed=5, kind="boxes")
    u.shelf(k, 9.8, 2.2, seed=8)
    for x, z, y, p in ((-1.0, 3.2, 1.4, 1), (6.6, 6.2, 0.3, 0), (3.4, rear.z + 0.6, 0.2, 0)):
        i.body(x, z, y, p)
        if p < 2:
            i.mark("pool", x, z, 2.2)
    i.mark("smear", 1, 5.4, 1.4, 5, 0.6)
    i.mark("rubbish", -6, 6.3, 3)
    i.mark("rubbish", 8, 3, 3)
    tubes(front, (-8, 0, 8), (front.z,), 0.9, 10, (0,))
    tubes(rear, (-6, 6), (rear.z,), 0.8, 9, (1,))


def changing():
    """Lockers in rows, showers behind, the clothes of the night shift still on their hooks."""
    m, i, front, rear = town("factory-lockers", 16, 13, 0, "brick", SOOTY, "VESTIAIRE", 7, bays=4, at=1, floor="tiles", inner="tiles", ways=((-5.4, 1.8), (5.4, 1.8)))
    for x in (-3.4, 0.6, 4.6):
        for s in ("e", "w"):
            u.lockers(front.at(s, x, 2.2), 0, 7, (0.4, 0.5, 0.56), 2 if s == "e" else 5)
        if x < 4:
            f = front.at("e", x + 2, 2.2)
            f.box(-1.5, 1.5, 0.42, 0.48, -0.18, 0.18, "wood", 0.75, bottom=True, solid=True)
            u.legs(f, -1.4, 1.4, -0.15, 0.15, 0.42, "steel", 0.4)
    w = front.on("w")
    for k in range(6):
        a = -2.6 + k * 0.9
        w.box(a, a + 0.4, 0.95, 1.85, 0.02, 0.22, "cloth", (0.26, 0.36, 0.5) if k % 3 else (0.6, 0.5, 0.2), ch=0.04)
        w.box(a + 0.1, a + 0.3, 2.0, 2.18, 0.02, 0.24, "panel", (0.82, 0.62, 0.16), ch=0.04)
    n = rear.on("n")
    for k in range(5):
        a = -6.4 + k * 1.5
        n.box(a - 0.75, a - 0.69, 0, 2.0, 0, 1.4, "tiles", 0.7, solid=True)
        i.tube(n.at(a, 1.0, 0.06), n.at(a, 2.3, 0.06), 0.025, "steel", 0.7, 4)
        i.tube(n.at(a, 2.3, 0.06), n.at(a, 2.25, 0.4), 0.04, "steel", 0.7, 4)
    for a in (3.0, 4.4, 5.8):
        u.toilet(n, a)
    i.mark("puddle", -3.4, rear.z + 0.4, 4.4)
    i.mark("smear", -5.4, 0.4, 1.4, 5)
    i.body(-5.0, rear.z + 0.6, 0.9, 1)
    i.mark("pool", -5.0, rear.z + 0.6, 2.4)
    i.body(2.6, 5.4, 1.8, 0)
    i.mark("hand", 6.8, 5.2, 1.2)
    tubes(front, (-5, 3), (front.z,), 0.8, 9, (1,))
    rear.lamp(rear.x, rear.z, 0.7, 1)


def workshop():
    """Lathes, a forge, and the guns that were being mended."""
    m, i, front, rear = town("factory-workshop", 20, 12, 0, "brick", BRICK, "ATELIER", 9, bays=3, at=1, gates={0: 1, 2: 1}, steel=True, floor="concrete", floor_tint=0.6, inner="brick", inner_tint=0.6, split=0.66, ways=((-7, 2.4), (7, 2.4)))
    for a in (-3.4, 0, 3.4):
        lathe_bench(front.on("n"), a)
    howitzer(i, Frame(i, 6.6, 2.6, -math.pi / 2, 0.04))
    howitzer(i, Frame(i, -6.8, 1.6, math.pi / 2, 0.04))
    bench(front.at("n", 0.0, 4.0), 0)
    n = rear.on("n")
    # The hearth, under its hood.
    n.box(-1.4, 1.4, 0, 0.9, 0, 1.3, "brick", 0.55, solid=True)
    n.box(-0.9, 0.9, 0.9, 1.0, 0.2, 1.1, "flame", 0.6)
    n.box(-1.5, 1.5, 2.0, 3.6, 0, 1.4, "steel", 0.35, bottom=True)
    i.light(0, 1.5, rear.z0 + 1.6, 9, 1.1, 1.2, 1)
    i.lathe(2.65, rear.z0 + 1.0, [(0.35, 0.05), (0.3, 0.6)], 8, "wood", 0.5)
    i.box(2.2, 3.1, 0.6, 0.85, rear.z0 + 0.8, rear.z0 + 1.2, "steel", 0.4, bottom=True)
    i.solid(2.2, 3.1, 0, 0.85, rear.z0 + 0.65, rear.z0 + 1.35)
    u.shelf(n, -7.2, 3.6, seed=3, kind="boxes")
    u.gunrack(n, 6.6, 3.4)
    i.body(-2.6, 4.2, 0.5, 0)
    i.mark("pool", -2.6, 4.2, 2)
    i.mark("oil", 0, 1.8, 3)
    i.mark("oil", 6.6, 2.4, 3)
    tubes(front, (-6, 0, 6), (front.z,), 0.9, 9, (2,))
    rear.lamp(-6, rear.z, 0.7)


def foundry():
    """Closed for good: its roof lies on the crucibles, and still burns."""
    m = new("factory-foundry")
    dark = (0.48, 0.4, 0.38)
    front = [(x, 1.2, 2.4, 2.6, False) for x in (-5.6, 0, 5.6)]
    m.wall("z", 6.6, 7, -9, 9, -0.3, 5.4, "brick", dark, front)
    m.wall("x", -9, -8.6, -6.6, 6.6, -0.3, 6.4, "brick", dark, [(-3, 1.4, 2.4, 2.4, False), (2.6, 1.4, 2.4, 2.4, False)])
    m.wall("z", -7, -6.6, -9, 9, -0.3, 4.2, "brick", dark)
    m.wall("x", 8.6, 9, -6.6, 6.6, -0.3, 3.4, "brick", dark)
    m.box(-9.1, 9.1, 5.4, 5.6, 6.5, 7.1, "trim", 0.4, bottom=True)
    f = m.on("s", 0, 7)
    f.text("FONDERIE", 0, 4.25, 0.15, "steel", 0.5)
    for x, *_ in front:
        f.mark("soot", x, 4.2, 3.4)
        boards(f, x, 1.2, 2.4, 2.6)
    rubble(m, -2, 0.2, 11, 9, 3.0, 21)
    rubble(m, 5.2, 0.6, 5, 9, 1.8, 22)
    for a, b in (((-8, 5.8, -3), (3, 0.6, 1)), ((-8, 5.6, 2), (0, 1.8, 4)), ((8.4, 3, -4), (1, 1.6, -2))):
        m.tube(a, b, 0.16, "steel", 0.3)
    m.fire(-3, 2.0, 1, 2.2)
    m.fire(5, 1.2, 2, 1.4)
    m.mark("soot", 0, 8.8, 14, 5)


def build():
    hall()
    warehouse()
    boilers()
    offices()
    canteen()
    changing()
    workshop()
    foundry()
    plant.build()
