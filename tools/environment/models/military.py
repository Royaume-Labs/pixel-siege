"""Sector 3, the garrison: headquarters, hangar, huts, masts and machines."""
import math

import aircraft
import barracks
import battlefield
import furniture as u
from common import block, crate, lantern, new, vent
from housing import car
from kit import STAR
from rooms import BOARDED, BROKEN, KICKED, OPEN, WHOLE, door, shell, way, window

DARK = (0.56, 0.58, 0.66)


FLOOR = 4.2


def headquarters():
    m = new("headquarters", edge=6)
    i = m.inner()
    slit = lambda c, state=WHOLE: window(c, 2.0, 1.5, 1.4, state)
    common = dict(inner="concrete", inner_tint=0.75, floor="lino", floor_tint=0.7, frame="steel", inside=i)
    mid = (0.5, 0.52, 0.6)
    west = shell(m, -26, -6, -12, 9, FLOOR, "bunker", DARK, {
        "s": [slit(-7), slit(-3.5, BROKEN), door(0, 1.8, 2.5, OPEN, 1), slit(3.5), slit(7, BOARDED)], "w": [slit(-7), slit(-2.4, BROKEN), slit(2.4), slit(7)],
        "n": [slit(-7), slit(-2), door(3, 1.8, 2.5, KICKED, 1), slit(8, BROKEN)], "e": [way(-4.5, 2.2), way(5.5, 2.2)]}, **common)
    core = shell(m, -6, 12, -12, 12, FLOOR, "bunker", mid, {
        "s": [door(-1.5, 2.0, 2.8, KICKED, 1), door(1.5, 2.0, 2.8, OPEN, 1)], "n": [slit(-6), way(0, 2.4), slit(6, BROKEN)],
        "w": [way(-7, 2.2), way(3, 2.2)], "e": [way(7, 2.2), way(-3, 2.2)]}, **common)
    east = shell(m, 12, 28, -12, 8, FLOOR, "bunker", DARK, {
        "s": [slit(-5, BROKEN), slit(-1.6), slit(1.6), slit(5)], "e": [slit(-6), door(0, 1.8, 2.5, OPEN, 1), slit(6, BROKEN)],
        "n": [slit(-5), slit(0, BROKEN), slit(5)], "w": [way(-5, 2.2), way(5, 2.2)]}, **common)
    block(m, -26, -6, -12, 9, 8 - FLOOR, "bunker", DARK, FLOOR, None)
    block(m, -6, 12, -12, 12, 13 - FLOOR, "bunker", mid, FLOOR, None)
    block(m, 12, 28, -12, 8, 7 - FLOOR, "bunker", DARK, FLOOR, None)
    staff(i, west, core, east)
    # The control room on the roof looks all round.
    m.box(-1, 9, 13, 14.4, -9, 1, "bunker", 0.6, ch=0.15)
    m.box(-0.6, 8.6, 14.4, 16.6, -8.6, 0.6, "lamp", 0.55)
    for facing, x, z in (("s", 4, 0.62), ("n", 4, -8.62), ("e", 8.62, -4), ("w", -0.62, -4)):
        f = m.on(facing, x, z)
        for i in range(6):
            f.box(-4.7 + i * 1.84, -4.5 + i * 1.84, 14.4, 16.6, 0, 0.12, "steel", 0.4)
    m.box(-1.6, 9.6, 16.6, 17.1, -9.6, 1.6, "bunker", 0.6, ch=0.12, bottom=True)
    f = m.on("s", 3, 12)
    f.box(-8.7, 8.7, 6.4, 11.2, 0, 0.3, "panel", 0.36)
    f.text("QUARTIER", 2, 9.1, 0.24, d=0.32)
    f.text("GÉNÉRAL", 2, 6.9, 0.24, d=0.32)
    f.drawing(STAR, -6.4, 7.3, 0.38, d=0.32)
    f.box(-4.4, 4.4, 4.3, 4.8, 0, 3.4, "bunker", 0.7, ch=0.1, bottom=True)
    for a in (-4, 4):
        f.box(a - 0.3, a + 0.3, 0, 4.3, 2.7, 3.3, "bunker", 0.8, ch=0.08, solid=True)
        lantern(m, 3 + a * 0.55, 4.25, 14, 13, 1.1, 2.4)
    for facing, x, z, us, ys in (("s", -16, 9, (-7, -3.5, 0, 3.5, 7), (4.9,)), ("w", -26, -1.5, (-7, -2.4, 2.4, 7), (4.9,)), ("n", -16, -12, (-7, -2, 3, 8), (4.9,)), ("n", 3, -12, (-6, -2, 2, 6), (6, 9.8))):
        s = m.on(facing, x, z)
        for j, a in enumerate(us):
            for k, y in enumerate(ys):
                s.window(a, y, 2.0, 1.3, [0, 4, 9, 1, 12, 3, 8][(j * 3 + k) % 7], "steel", 0.5)
    m.on("s", -16, 9).banner(-9, 7.6, 0.4, 0.6)
    # The dish listens to the west.
    m.lathe(-16, -4, [(1.5, 8), (1.1, 9.6), (0.5, 11), (0, 11)], 8, "steel", 0.7)
    dish(m, -16, 13.4, -4, 4.2)
    vent(m, 20, -3, 7, 1.6)
    vent(m, 24.5, -7, 7, 1.2)
    vent(m, -22, 3, 8, 1.4)
    for x, h in ((10.5, 9), (-4, 6)):
        m.tube((x, 13, -10.5), (x, 13 + h, -10.5), 0.09, "steel", 0.6)
        m.box(x - 0.1, x + 0.1, 13 + h, 13.2 + h, -10.6, -10.4, "alarm", bottom=True)
    m.light(3, 9, 16, 22, 0.7, 0)


def staff(i, west, core, east):
    """The ground floor: reception and war room, offices and radio, briefing and guard quarters."""
    lit = lambda r, xs, zs, flick=(): [r.lamp(x, z, 0.85, k in flick, True, 10) for k, (x, z) in enumerate((x, z) for x in xs for z in zs)]
    war, front = core.split("z", 1.6, ((-3.4, 2.2), (9.4, 2.2)), "concrete", 0.75)
    u.counter(front.at("s", 3, 5.4), 0, 0, 5, 1.1, tint=0.5)
    u.bags(front.at("s", -2.6, 9.2), 0, 3, 4)
    u.bags(front.at("s", 8.6, 9.2), 0, 3, 4)
    u.cabinet(front.on("e"), -3.6, ajar=1)
    front.on("n").drawing(STAR, 0, 1.6, 0.16, "gold", 0.9, thick=0.05)
    for x, z, p in ((-1.4, 8.0, 1), (5.4, 10, 0), (7.6, 7.6, 0)):
        i.body(x, z, x, p)
        i.mark("pool", x, z, 2.2)
    i.mark("smear", 3, 8.6, 1.6, 6, 0.1)
    # The map room: the kingdom on the table, its fall in red on the wall.
    u.table(war.at("s", 3, -5), 0, 0, 5.4, 2.6, 0.95, tint=0.5)
    i.box(0.6, 5.4, 0.95, 0.965, -6.1, -3.9, "paper", (0.8, 0.74, 0.58))
    for k, (x, z, w, d) in enumerate(((1.4, -5.6, 1.2, 0.7), (3.2, -5.2, 0.9, 0.9), (4.4, -4.5, 0.8, 0.6), (2.0, -4.4, 0.8, 0.5))):
        i.box(x, x + w, 0.965, 0.975, z, z + d, "cloth", ((0.3, 0.42, 0.26), (0.6, 0.2, 0.18), (0.34, 0.42, 0.56), (0.7, 0.56, 0.3))[k])
        i.box(x + w / 2, x + w / 2 + 0.1, 0.975, 1.2, z + d / 2, z + d / 2 + 0.1, "gold", 0.9)
    for s, back in ((-6.9, -1), (-3.1, 1)):
        for x in (1.2, 3, 4.8):
            u.chair(war.at("s", x, s), 0, 0, back, tint=0.4)
    n = war.on("n")
    for a, w in ((-5.8, 3.4), (5.8, 3.4)):
        n.box(a - w / 2, a + w / 2, 0.95, 1.35, 0, 0.05, "wood", 0.4, bottom=True)
    e = war.on("e")
    e.box(-4.6, -1.0, 1.0, 3.0, 0, 0.05, "paper", (0.78, 0.7, 0.52), bottom=True)
    for a, b, y0, y1 in ((-4.2, -3.2, 1.3, 2.0), (-3.0, -2.0, 1.8, 2.7), (-2.0, -1.3, 1.2, 1.7)):
        e.box(a, b, y0, y1, 0.05, 0.06, "cloth", (0.5, 0.58, 0.4))
    e.mark("cross", -2.5, 2.2, 0.9, d=0.07)
    e.mark("arrow", -3.4, 1.8, 0.9, d=0.07)
    i.mark("papers", 3, -2, 3.4)
    i.mark("papers", -3, -7, 3)
    lit(front, (-1, 7), (6.4,), (1,))
    lit(war, (-2, 8), (-5,), ())
    # Offices to the south of the west wing, the radio room behind.
    radio, desks = west.split("z", -1.6, ((-22, 2.2), (-8.4, 2.2)), "concrete", 0.75)
    for k, (x, z) in enumerate(((-22.4, 1.6), (-18.6, 1.6), (-14.4, 1.6), (-10.6, 1.6), (-22.4, 5), (-18.6, 5), (-13.2, 5), (-9.6, 5))):
        u.desk(desks.at("s", x, z - 0.4), 0, 0.45, seed=k)
    i.body(-16, 4, 1.1, 0)
    i.mark("pool", -16, 4, 2.4)
    i.mark("papers", -20, 6.6, 3)
    i.mark("papers", -11, 3.4, 3.2)
    n = radio.on("n")
    for k, a in enumerate((-8.6, -4.6, -0.2, 6)):
        n.box(a - 0.9, a + 0.9, 0, 2.3, 0, 0.7, "panel", (0.3, 0.36, 0.34), solid=True)
        for q in range(4):
            n.box(a - 0.8, a + 0.8, 0.3 + q * 0.5, 0.7 + q * 0.5, 0.7, 0.74, "steel", 0.45)
            n.box(a - 0.6 + q * 0.3, a - 0.45 + q * 0.3, 0.42 + q * 0.5, 0.56 + q * 0.5, 0.74, 0.76, ("green", "alarm", "screen", "green")[(q + k) % 4], 0.6)
    for k, x in enumerate((-19, -15.6, -12.2)):
        f = radio.at("s", x, -6.2)
        u.desk(f, 0, 0.4, k != 1, True, k * 3)
        f.box(-0.75, -0.42, 0.75, 1.05, 0.0, 0.4, "panel", (0.3, 0.36, 0.3))
    i.light(-15, 1.6, -7, 8, 0.5, 0, 1)
    i.body(-16.4, -4, 2.2, 1)
    i.mark("pool", -16.4, -4, 2)
    u.cabinet(radio.on("w"), -3, ajar=0)
    u.cabinet(radio.on("w"), -2)
    lit(desks, (-21, -11), (3.6,), (0,))
    lit(radio, (-21, -10), (-6,), (1,))
    # The briefing nobody left, and the beds of the guard.
    guard, brief = east.split("z", -3.4, ((14, 2.2), (25.6, 2.2)), "concrete", 0.75)
    u.blackboard(brief.on("s"), 0, 5)
    for q in range(3):
        for k in range(6):
            f = brief.at("n", 16.4 + k * 1.25, 3.6 - q * 1.7)
            if (k * 3 + q * 5) % 7 == 2:
                u.fallen(f, 0, 0)
            else:
                u.chair(f, 0, 0, 1, "steel", 0.5)
    i.body(23.6, 1.8, 1.4, 1)
    i.mark("pool", 23.6, 1.8, 2)
    i.mark("smear", 25, -1, 1.4, 5, 0.3)
    n = guard.on("n")
    for k in range(3):
        u.bunk(n, -1.8 + k * 2.0, k)
    u.lockers(n, 5.6, 5)
    u.gunrack(guard.on("w"), 1.2, 3, missing=(1, 2, 4, 5, 7))
    lit(brief, (16, 24), (2,), (1,))
    lit(guard, (20,), (-7,))


def dish(m, x, y, z, r):
    """A bowl of twelve blades, tilted at the sky."""
    ax = (-0.62, 0.62, 0.47)
    l = math.sqrt(sum(c * c for c in ax))
    n = tuple(c / l for c in ax)
    u = (n[2], 0, -n[0])
    k = math.hypot(u[0], u[2])
    u = (u[0] / k, 0, u[2] / k)
    v = (n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0])
    at = lambda a, q, d: tuple(c + (math.cos(a) * i + math.sin(a) * j) * q + w * d for c, i, j, w in zip((x, y, z), u, v, n))
    rings = [(0.3, -1.2), (r * 0.5, -0.75), (r, 0.5)]
    for i in range(12):
        a, b = i / 12 * math.tau, (i + 1) / 12 * math.tau
        for (q0, d0), (q1, d1) in zip(rings, rings[1:]):
            p = [at(a, q0, d0), at(b, q0, d0), at(b, q1, d1), at(a, q1, d1)]
            m.face(p, "trim", 1.0, away=at(0, 0, -9))
            m.face([tuple(c - w * 0.08 for c, w in zip(q, n)) for q in p], "steel", 0.8, away=at(0, 0, 9))
    for i in range(3):
        m.tube(at(i / 3 * math.tau, r * 0.75, -0.1), at(0, 0, 2.6), 0.06, "steel", 0.6)
    m.tube(at(0, 0, 2.3), at(0, 0, 2.9), 0.2, "alarm", 1, 6)
    m.tube((x, y - 2.4, z), at(0, 0, -1.1), 0.35, "steel", 0.6, 6)


def watchtower():
    m = new("watchtower")
    for x in (-1, 1):
        for z in (-1, 1):
            m.tube((x * 3, 0, z * 3), (x * 2.2, 12, z * 2.2), 0.2, "steel", 0.62)
            m.box(x * 3 - 0.55, x * 3 + 0.55, -0.4, 0.5, z * 3 - 0.55, z * 3 + 0.55, "trim", 0.8, ch=0.08, solid=True)
    for i in range(3):
        y0, y1 = i * 4 + 0.4, i * 4 + 4.2
        a, b = 3 - y0 / 12 * 0.8, 3 - y1 / 12 * 0.8
        for p, q in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            m.tube((p[0] * a, y0, p[1] * a), (q[0] * b, y1, q[1] * b), 0.08, "steel", 0.55)
            m.tube((q[0] * a, y0, q[1] * a), (p[0] * b, y1, p[1] * b), 0.08, "steel", 0.55)
            m.tube((p[0] * b, y1, p[1] * b), (q[0] * b, y1, q[1] * b), 0.1, "steel", 0.6)
    m.box(-3.6, 3.6, 12, 12.35, -3.6, 3.6, "panel", 0.5, ch=0.06, bottom=True)
    m.box(-2.7, 2.7, 12.35, 13.4, -2.7, 2.7, "panel", (0.42, 0.46, 0.4), ch=0.06)
    m.box(-2.5, 2.5, 13.4, 15.1, -2.5, 2.5, "lamp", 0.6)
    for x in (-2.6, 0, 2.6):
        for z in (-2.6, 0, 2.6):
            if x or z:
                m.box(x - 0.09, x + 0.09, 13.4, 15.1, z - 0.09, z + 0.09, "steel", 0.4)
    m.spire(-3, 3, -3, 3, 15.1, 1.7, "metal", (0.42, 0.44, 0.44), over=0.5)
    for a, b in ((-3.5, 3.5),):
        for z in (a, b):
            m.tube((a, 13.3, z), (b, 13.3, z), 0.05, "steel", 0.5)
            m.tube((z, 13.3, a), (z, 13.3, b), 0.05, "steel", 0.5)
    m.box(2.5, 3.3, 13.2, 13.9, 2.5, 3.3, "steel", 0.6)
    m.box(2.6, 3.2, 13.3, 13.8, 3.3, 3.38, "lamp", 1.0)
    for i in range(24):
        m.box(-0.35, 0.35, 0.3 + i * 0.5, 0.36 + i * 0.5, 3.0 - i * 0.033, 3.08 - i * 0.033, "steel", 0.6)
    for x in (-0.38, 0.38):
        m.tube((x, 0, 3.08), (x, 12.2, 2.25), 0.05, "steel", 0.6)
    m.light(0, 13, 0, 20, 0.9, 5)
    m.light(0, 3, 3, 14, 0.6, 0)


def radio_mast():
    m = new("radio-mast")
    h, parts = 56, 14
    for i in range(parts):
        y0, y1 = i / parts * h, (i + 1) / parts * h
        a, b = 2.6 * (1 - i / parts * 0.82), 2.6 * (1 - (i + 1) / parts * 0.82)
        tint = (0.72, 0.17, 0.14) if i % 4 < 2 else (0.82, 0.8, 0.78)
        ring = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        for k in range(4):
            p, q = ring[k], ring[(k + 1) % 4]
            m.tube((p[0] * a, y0, p[1] * a), (p[0] * b, y1, p[1] * b), 0.13, "steel", tint)
            m.tube((p[0] * a, y0, p[1] * a), (q[0] * b, y1, q[1] * b), 0.06, "steel", tint)
            m.tube((p[0] * b, y1, p[1] * b), (q[0] * b, y1, q[1] * b), 0.06, "steel", tint)
    for y, r in ((30, 1.0), (42, 0.8)):
        for s in (-1, 1):
            m.lathe(s * 1.6, 0.9, [(0, y), (r, y + 0.15), (r, y + 1.7), (0, y + 1.85)], 8, "trim", 0.9)
    m.tube((0, h, 0), (0, h + 7, 0), 0.09, "steel", 0.7)
    for y in (h + 7, h * 0.66, h * 0.33):
        m.box(-0.28, 0.28, y, y + 0.5, -0.28, 0.28, "alarm", bottom=True)
    m.box(-3.4, 3.4, -0.4, 0.4, -3.4, 3.4, "trim", 0.8, ch=0.1)
    m.box(3.2, 5.4, 0, 2.4, -1.4, 1.4, "panel", 0.7, ch=0.06, solid=True)
    m.solid(-2.8, 2.8, -1, 12, -2.8, 2.8)


def floodlight():
    m = new("floodlight", edge=5)
    m.box(-0.5, 0.5, -0.3, 0.6, -0.5, 0.5, "trim", 0.8, ch=0.08, solid=True)
    m.box(-0.14, 0.14, 0.6, 12, -0.14, 0.14, "steel", 0.55, solid=True)
    for y in (11.2, 12):
        m.box(-1.7, 1.7, y - 0.05, y + 0.05, -0.05, 0.05, "steel", 0.5, bottom=True)
        for x in (-1.3, -0.45, 0.45, 1.3):
            m.box(x - 0.32, x + 0.32, y - 0.3, y + 0.3, 0.05, 0.4, "steel", 0.4, bottom=True)
            m.box(x - 0.26, x + 0.26, y - 0.24, y + 0.24, 0.4, 0.44, "lamp", 1.6)
    m.light(0, 9, 5, 34, 1.0, 5)


def container(name, tints):
    """One or several freight boxes, piled askew."""
    m = new(name, edge=5)
    for i, tint in enumerate(tints):
        x, z, y = ((0, 0, 0), (0.3, 2.7, 0), (-0.4, 1.2, 2.62))[i]
        m.box(x - 3.1, x + 3.1, y + 0.05, y + 2.58, z - 1.2, z + 1.2, "metal", tint, solid=True)
        for a in (-3.12, 3.0):
            for b in (-1.22, 1.1):
                m.box(x + a, x + a + 0.14, y, y + 2.62, z + b, z + b + 0.12, "steel", tuple(c * 0.8 for c in tint))
        for v in (0, 2.5):
            for b in (-1.23, 1.13):
                m.box(x - 3.12, x + 3.14, y + v, y + v + 0.12, z + b, z + b + 0.1, "steel", tuple(c * 0.8 for c in tint), bottom=True)
        f = m.on("e", x + 3.1, z)
        for u in (-0.7, -0.25, 0.25, 0.7):
            f.box(u - 0.03, u + 0.03, y + 0.15, y + 2.45, 0, 0.07, "steel", 0.8)


def barrier():
    m = new("barrier", edge=3)
    m.extrude("x", -1.5, 1.5, [(-0.4, 0), (0.4, 0), (0.4, 0.12), (0.16, 0.42), (0.1, 1.0), (-0.1, 1.0), (-0.16, 0.42), (-0.4, 0.12)], "concrete", 0.95)
    m.box(-1.48, 1.48, 0.62, 0.84, -0.15, 0.15, "hazard")
    m.solid(-1.5, 1.5, 0, 1.0, -0.38, 0.38)


def sandbags():
    """A horseshoe of bags around a firing post."""
    m = new("sandbags", edge=3)
    for row in range(4):
        for i in range(7):
            u = -2.8 + i * 0.8 + (row % 2) * 0.4
            if u < 2.8:
                m.box(u, u + 0.77, row * 0.28, row * 0.28 + 0.27, 1.2, 1.75, "cloth", (0.58 + (i * 7 + row * 3) % 5 * 0.02, 0.5, 0.36), ch=0.09)
        for s in (-1, 1):
            for i in range(3):
                z = -0.9 + i * 0.72 + (row % 2) * 0.3
                m.box(s * 2.95 - 0.28, s * 2.95 + 0.28, row * 0.28, row * 0.28 + 0.27, z, z + 0.68, "cloth", (0.6, 0.51, 0.37), ch=0.09)
    m.solid(-3.2, 3.2, 0, 1.12, 1.2, 1.75)
    for s in (-1, 1):
        m.solid(s * 2.67, s * 3.23, 0, 1.12, -0.9, 1.3)
    crate(m, 1.6, 0.4, 0.8, tint=0.7)


def fuel():
    m = new("fuel-tanks")
    for z in (-2.2, 2.2):
        ring = [(math.cos(i / 12 * math.tau) * 1.7, 2.3 + math.sin(i / 12 * math.tau) * 1.7) for i in range(12)]
        m.extrude("x", -4.4, 4.4, [(z + a, b) for a, b in ring], "metal", (0.82, 0.8, 0.76))
        for x in (-4.5, -1.5, 1.5, 4.36):
            m.extrude("x", x, x + 0.14, [(z + a * 1.03, 2.3 + (b - 2.3) * 1.03) for a, b in ring], "steel", 0.6)
        for x in (-3, 3):
            m.box(x - 0.3, x + 0.3, -0.2, 1.5, z - 1.3, z + 1.3, "concrete", 0.8, ch=0.06)
        m.on("s", 0, z + 1.72).box(-1.2, 1.2, 1.9, 2.5, -0.08, 0.02, "hazard")
        m.solid(-4.5, 4.5, 0, 4, z - 1.7, z + 1.7)
    m.tube((4.6, 0.6, -2.2), (4.6, 0.6, 2.2), 0.12, "steel", 0.6, 6)


def range_house():
    """The covered firing line of the shooting range; it looks north."""
    m = new("range-house")
    for x in range(-12, 13, 6):
        for z in (-2.2, 3.2):
            m.box(x - 0.16, x + 0.16, 0, 3.6 if z > 0 else 3.1, z - 0.16, z + 0.16, "timber", ch=0.03, solid=True)
    m.extrude("x", -13, 13, [(-3.2, 3.0), (4, 3.62), (4, 3.8), (-3.2, 3.18)], "metal", (0.44, 0.48, 0.42))
    m.box(-12.5, 12.5, -0.3, 0.05, -2.4, 3.6, "wood", 0.7)
    for x in range(-12, 12, 6):
        m.box(x + 0.5, x + 5.5, 0.95, 1.05, -2.5, -1.7, "wood", 0.95, bottom=True)
        m.box(x + 0.6, x + 5.4, 0, 0.95, -2.3, -2.2, "wood", 0.7)
        m.solid(x + 0.5, x + 5.5, 0, 1.05, -2.5, -1.8)
        lantern(m, x + 3, 3.0, 0.4, 10, 1.0, 1.5)
    f = m.on("s", 0, 4.02)
    f.box(-5.4, 5.4, 2.55, 3.55, -0.1, 0.02, "panel", 0.36, bottom=True)
    f.text("STAND DE TIR", 0, 2.72, 0.125, d=0.03)
    crate(m, -11.4, 2.5, 0.9, tint=0.7)
    crate(m, 11.4, 2.4, 0.9, tint=0.7)


def build():
    headquarters()
    aircraft.hangar()
    watchtower()
    radio_mast()
    floodlight()
    aircraft.helicopter()
    container("container-pile", ((0.56, 0.2, 0.17), (0.32, 0.4, 0.3), (0.34, 0.42, 0.5)))
    container("container-one", ((0.36, 0.42, 0.3),))
    barrier()
    sandbags()
    fuel()
    range_house()
    car("truck", (0.44, 0.49, 0.32), truck=True)
    barracks.build()
    battlefield.build()
