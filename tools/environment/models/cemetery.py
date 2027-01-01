"""Where the kingdom buried its dead: the crypt, the ruined chapel, the graves, and the pit of the last days."""
import math
import random

import furniture as u
from castle_rooms import candelabrum, dead, pew, pew_over, trail
from common import barrel, new, statue
from gardens import branches
from kit import CROWN, Model, arch
from rooms import shell, way, window
from town import rubble
from wrecks import Frame

EARTH = (0.24, 0.15, 0.09)


def tomb(m, x, z, lid=True, king=False):
    """A stone chest; when `lid` is false it was pushed aside, toward the middle."""
    a, b = 0.6, 1.25
    m.box(x - a, x + a, 0, 0.75, z - b, z + b, "castle", 0.9, ch=0.05)
    m.solid(x - a - 0.1, x + a + 0.1, 0, 0.95, z - b - 0.1, z + b + 0.1)
    if lid:
        m.box(x - a - 0.1, x + a + 0.1, 0.75, 0.95, z - b - 0.1, z + b + 0.1, "trim", 0.9, ch=0.05, bottom=True)
        if king:
            m.box(x - 0.3, x + 0.3, 0.95, 1.2, z - 0.9, z + 0.6, "trim", 0.75, ch=0.1)
            m.box(x - 0.17, x + 0.17, 0.95, 1.28, z + 0.62, z + 0.98, "trim", 0.75, ch=0.09)
            m.box(x - 0.04, x + 0.04, 1.2, 1.26, z - 0.8, z + 0.4, "gold", 0.9)
        return
    m.box(x - a + 0.12, x + a - 0.12, 0.752, 0.76, z - b + 0.12, z + b - 0.12, "dark")
    # One edge on the floor, the other against the chest.
    s = -1 if x > 0 else 1
    m.extrude("z", z - 1.2, z + 1.3, [(x + s * (a + 0.02), 0.8), (x + s * (a + 0.16), 0.86), (x + s * (a + 0.95), 0.1), (x + s * (a + 0.85), 0.0)], "trim", 0.85)


def crypt():
    """The kings lie here. The door was forced from the inside."""
    m = Model("crypt")
    i = m.inner()
    r = shell(m, -5.5, 5.5, -8, 6, 4.6, "castle", 0.95, {"s": [way(0, 3.0, 3.3)], "e": [window(3, 0.8, 1.6, 2.0, 1), window(-3, 0.8, 1.6, 2.0)], "w": [window(3, 0.8, 1.6, 2.0), window(-3, 0.8, 1.6, 2.0, 1)]}, inner="castle", inner_tint=0.75, floor="marble", floor_tint=0.8, t=0.45, foot="castle", ceiling=0.55, inside=i)
    m.solid(-5.8, 5.8, 4.4, 8, -8.3, 8.6)
    m.box(-5.9, 5.9, 4.4, 4.9, -8.4, 8.8, "trim", 0.85, ch=0.1, bottom=True)
    m.gable(-5.6, 5.6, -8.2, 8.6, 4.9, 3.0, axis="z", ends="castle", over=0.35)
    m.box(-5.7, 5.7, -0.4, 0.05, 6, 8.8, "trim", 0.85)
    for x in (-4.8, -2.3, 2.3, 4.8):
        m.lathe(x, 8.1, [(0.5, 0), (0.5, 0.3), (0.34, 0.45), (0.3, 3.9), (0.5, 4.2), (0.5, 4.45)], 9, "trim", 0.95)
        m.solid(x - 0.42, x + 0.42, 0, 4.4, 7.68, 8.52)
    f = m.on("s", 0, 8.62)
    f.drawing(CROWN, 0, 5.5, 0.16, thick=0.12)
    m.box(-0.12, 0.12, 8.0, 9.6, 8.4, 8.6, "trim", 0.8)
    m.box(-0.5, 0.5, 8.8, 9.05, 8.4, 8.6, "trim", 0.8, bottom=True)
    # The bronze leaves, torn off their hinges.
    for x, z, yaw in ((-3.4, 7.1, 0.3), (2.6, 10.2, 1.1)):
        Frame(m, x, z, yaw, 0.02).box(-1.6, 1.6, 0.05 if z < 9 else 0, 0.14, -0.7, 0.7, "steel", (0.45, 0.42, 0.3))
    tomb(i, 0, -5.4, king=True)
    for x, z, lid in ((-3.9, -5.6, True), (-3.9, -1.6, False), (-3.9, 2.6, True), (3.9, -5.6, True), (3.9, -1.6, True), (3.9, 2.6, False)):
        tomb(i, x, z, lid)
    n = r.on("n")
    n.box(-1.2, 1.2, 1.6, 4.0, 0, 0.12, "gold", 0.6)
    n.box(-1.05, 1.05, 1.75, 3.85, 0.12, 0.14, "castle", 0.5)
    n.drawing(CROWN, 0, 2.2, 0.14, d=0.14, thick=0.08)
    for x in (-1.6, 1.6):
        candelabrum(i, x, -6.6, 1.5)
    candelabrum(i, 1.5, 4.7, 1.5)
    m.light(0, 3.4, -1, 9, 0.7, 0, 1)
    trail(i, (-2.6, -1.4), (-1.0, 0.6), (-0.2, 4), (0.4, 8), (1.2, 12))
    trail(i, (3.0, 2.6), (1.0, 4.2), (0.2, 7))
    dead(i, 0.4, -2.0, 0.5, 1)
    dead(i, -1.9, 9.8, 2.2, 0)
    i.mark("dirt", 0, 1, 5, 7, y=0.06)
    i.mark("cracks", -2, 3.6, 2.4, y=0.06)


def ruin(m, axis, a0, a1, profile, holes=(), mat="castle", tint=0.9):
    """A wall whose top was torn off: `(u, height)` along it. Its boxes follow the breaks."""
    u0, u1 = profile[0][0], profile[-1][0]
    m.extrude(axis, a0, a1, [(u0, -0.3), (u1, -0.3), *profile[::-1]], mat, tint, holes)
    for (p, h), (q, k) in zip(profile, profile[1:]):
        b = (p, q, -0.3, min(h, k) + abs(h - k) * 0.4)
        m.solid(b[0], b[1], b[2], b[3], a0, a1) if axis == "z" else m.solid(a0, a1, b[2], b[3], b[0], b[1])


def chapel_ruin():
    """The old chapel lost its roof to the guns; a mass was still going on."""
    m = Model("chapel-ruin")
    m.box(-6.2, 6.2, -0.3, 0.05, -10.2, 10.2, "stone", 0.8)
    window_ = lambda z: arch(z, 1.8, 1.7, 4.2, 5)
    ruin(m, "x", -6.5, -5.8, [(-10.5, 8.6), (-7, 9.0), (-4.6, 8.2), (-2, 8.6), (0.4, 7.2), (2, 7.6), (3.6, 4.4), (5.4, 3.8), (7, 5.8), (10.5, 6.6)], [window_(-7.4), window_(-2.6), arch(2.0, 1.8, 1.7, 3.6, 5)])
    ruin(m, "x", 5.8, 6.5, [(-10.5, 8.6), (-8.6, 7.8), (-7, 4.2), (-5.4, 2.4), (-3.4, 1.2)])
    ruin(m, "x", 5.8, 6.5, [(2.0, 0.9), (4, 2.0), (6, 4.6), (8, 5.2), (10.5, 6.6)])
    ruin(m, "z", -10.5, -9.8, [(-6.5, 8.6), (-4, 11.0), (-1.6, 13.2), (0.6, 12.8), (2.6, 10.8), (4.8, 9.8), (6.5, 8.6)], [arch(0, 3.0, 4.2, 7.6, 7)])
    ruin(m, "z", 9.8, 10.5, [(-6.5, 6.6), (-4.6, 7.4), (-2.2, 6.2)])
    ruin(m, "z", 9.8, 10.5, [(2.2, 5.0), (4.2, 6.0), (6.5, 6.6)])
    for s in (-1, 1):
        for z in (-9.8, -5, 0.0, 5.0, 9.6):
            if s > 0 and z == 0.0:
                continue
            m.box(s * 6.5, s * 7.4, -0.3, 1.4 if s > 0 and z == -5 else 3.6 if z == 5.0 else 5.6, z - 0.45, z + 0.45, "castle", 0.85, ch=0.12, solid=True)
    # What is left of the frame of the roof.
    for z in (-8, -4.6):
        m.tube((-6.1, 8.4, z), (-3.4, 9.9, z), 0.16, "timber", 0.6)
    m.tube((0.6, 12.0, -9.9), (-6.0, 8.0, -3.4), 0.16, "timber", 0.5)
    m.tube((5.6, 0.1, 1.6), (-0.4, 0.3, 4.4), 0.18, "timber", 0.35)
    m.box(-1.6, 1.6, 0.05, 0.3, -9.4, -6.6, "trim", 0.85, ch=0.05)
    m.box(-1.3, 1.3, 0.3, 1.25, -9.0, -8.1, "trim", 0.95, ch=0.05, solid=True)
    m.box(-1.45, 1.45, 1.25, 1.36, -9.1, -8.0, "cloth", (0.62, 0.13, 0.11), bottom=True)
    for x in (-1, 1):
        candelabrum(m, x * 2.1, -8.6, 1.5)
    for i, z in enumerate((-4.4, -2.2, 0.0, 2.2, 6.8)):
        for s in (-1, 1):
            f = m.on("n", s * 3.0, z)
            if s > 0 and i in (2, 3):
                continue
            if (i + s) % 3:
                pew(f, 0, 3.4)
            else:
                pew_over(f, 0, 0, 3.4)
    rubble(m, 4.6, 0.2, 5, 5.4, 1.5, 6)
    rubble(m, 8.8, -1.6, 3.4, 5, 0.8, 9)
    rubble(m, -4.6, 4.6, 1.8, 1.8, 0.8, 2)
    branches(m, 4.6, -7.2, 5.2, 21)
    m.solid(4.35, 4.85, 0, 4, -7.45, -6.95)
    dead(m, 0.2, -5.6, 0.2, 1)
    dead(m, -0.4, 4.8, 3.4, 0)
    trail(m, (0, -5), (0.3, 0), (-0.2, 5), (0.3, 12))
    m.mark("soot", 2.4, 3.4, 5)
    m.mark("cracks", -2, 0, 4)
    m.light(0, 3, -6, 11, 0.9, 0, 1)


def headstone(m, x, z, h, lean=0.0, cross=False):
    f = Frame(m, x, z, 0, 0, lean)
    if cross:
        f.box(-0.12, 0.12, -0.2, h + 0.4, -0.1, 0.1, "trim", 0.72)
        f.box(-0.42, 0.42, h - 0.15, h + 0.08, -0.1, 0.1, "trim", 0.72)
    else:
        f.prism([(-0.42, -0.2), (0.42, -0.2), (0.42, h * 0.7), (0.26, h), (-0.26, h), (-0.42, h * 0.7)], -0.11, 0.11, "trim", 0.66)
    m.solid(x - 0.45, x + 0.45, 0, h, z - 0.16, z + 0.16)


def graves_old():
    """The far rows, neglected; one grave was opened and nobody came back to fill it."""
    m = new("graves-old", edge=3)
    r = random.Random(6)
    for i, (x, z) in enumerate(((-3.2, -2), (-1.2, -2.1), (3.2, -1.9), (-3.0, 1.4), (1.0, 1.6), (3.2, 1.3))):
        headstone(m, x, z, 0.85 + r.random() * 0.4, r.uniform(-0.18, 0.18), i % 2 == 0)
        m.box(x - 0.45, x + 0.45, -0.1, 0.1 + r.random() * 0.1, z + 0.2, z + 1.8, "cloth", EARTH, ch=0.06)
    headstone(m, 1.1, -2.2, 1.1, 0.1)
    # The open one: a black hole, its earth beside it, the spade still in.
    m.box(0.6, 1.6, 0.02, 0.05, -1.9, 0.1, "rubber", 0.35)
    m.lathe(-0.3, -0.7, [(0.9, 0), (0.6, 0.35), (0, 0.6)], 8, "cloth", EARTH)
    m.tube((-0.3, 0.4, -0.7), (-0.1, 1.5, -0.6), 0.03, "wood", 0.6, 5)
    m.solid(-0.75, 0.15, 0, 0.5, -1.15, -0.25)
    m.mark("dirt", 0.6, -0.8, 4)
    m.body(1.1, 2.9, 1.6, 1)


def fence():
    """Eight metres of low wall and iron, for the edge of the cemetery."""
    m = new("grave-fence", edge=3)
    m.box(-4, 4, -0.3, 0.55, -0.2, 0.2, "castle", 0.85, ch=0.05)
    for x in (-3.8, 3.8):
        m.box(x - 0.3, x + 0.3, -0.3, 1.9, -0.3, 0.3, "castle", 0.95, ch=0.06)
        m.spire(x - 0.32, x + 0.32, -0.32, 0.32, 1.9, 0.5, "trim", 0.9, over=0.06)
    for i in range(18):
        x = -3.3 + i * 0.388
        if i in (11, 12):
            continue
        m.box(x - 0.025, x + 0.025, 0.55, 1.75, -0.025, 0.025, "steel", 0.35)
    for y in (0.75, 1.5):
        m.box(-3.5, 3.5, y, y + 0.05, -0.03, 0.03, "steel", 0.35, bottom=True)
    m.solid(-4.1, 4.1, 0, 1.75, -0.3, 0.3)


def mass_grave():
    """A pit dug in one night. The lime ran out before the dead did."""
    m = new("mass-grave", edge=3)
    r = random.Random(17)
    for x0, x1, z0, z1, h in ((-5.6, 5.6, -3.4, -2.3, 0.7), (-5.6, -4.5, -2.3, 2.3, 0.6), (4.5, 5.6, -2.3, 2.3, 0.6)):
        n = max(1, round((x1 - x0) / 1.3)) if x1 - x0 > 2 else 1
        k = max(1, round((z1 - z0) / 1.3)) if z1 - z0 > 2 else 1
        for i in range(n):
            for j in range(k):
                cx, cz = x0 + (i + 0.5) * (x1 - x0) / n, z0 + (j + 0.5) * (z1 - z0) / k
                cx, cz = cx + r.uniform(-0.25, 0.25), cz + r.uniform(-0.15, 0.15)
                m.lathe(cx, cz, [(r.uniform(0.95, 1.3), -0.05), (r.uniform(0.6, 0.95), h * 0.5), (r.uniform(0.2, 0.5), h * r.uniform(0.8, 1.3)), (0, h * 1.35)], 7, "cloth", tuple(c * r.uniform(0.85, 1.05) for c in EARTH))
        m.solid(x0 + 0.1, x1 - 0.1, 0, h, z0 + 0.1, z1 - 0.1)
    m.box(-4.6, 4.6, 0.015, 0.04, -2.6, 2.2, "cloth", (0.2, 0.15, 0.13))
    for i in range(9):
        x, z = -3.8 + i * 0.95, r.uniform(-1.6, -0.6)
        u.shroud(m.on("s", x, z), 0, 0, small=i % 4 == 2)
    for i in range(6):
        m.body(-3.4 + i * 1.3, 1.0 + r.random() * 0.6, r.random() * 6, i % 2, 0.06)
    m.mark("pool", -1, 0.8, 3.4, y=0.06)
    m.mark("pool", 2.4, 1.0, 3, y=0.07)
    m.mark("smear", 1, 3.6, 1.2, 4, 0.2)
    m.mark("dirt", 0, 2, 11, 7, y=0.045)
    for x in (-6.4, -6.9):
        barrel(m, x, 2.6 + x + 6.4, r=0.38, h=0.95, mat="panel", tint=0.95)
    m.tube((5.0, 0.5, 0.4), (5.3, 1.7, 0.6), 0.03, "wood", 0.6, 5)
    m.tube((-5.0, 0.5, -1), (-5.2, 1.6, -1.2), 0.03, "wood", 0.6, 5)


def statue_down():
    """A king thrown off his plinth, his head a few steps away."""
    m = new("statue-down", edge=3)
    m.box(-1.8, 1.8, -0.3, 0.5, -1.8, 1.8, "trim", 0.8, ch=0.12)
    m.box(-1.4, 1.4, 0.5, 2.2, -1.4, 1.4, "castle", 0.9, ch=0.15)
    m.solid(-1.8, 1.8, 0, 2.2, -1.8, 1.8)
    m.tube((-0.4, 0.75, 2.6), (0.6, 0.7, 5.4), 0.85, "trim", 0.75, 8)
    m.tube((0.6, 0.75, 5.3), (0.9, 0.7, 6.2), 0.6, "trim", 0.72, 7)
    m.solid(-1.2, 1.5, 0, 1.4, 2.2, 6.2)
    m.lathe(2.7, 6.6, [(0.4, 0), (0.62, 0.4), (0.55, 0.9), (0, 1.1)], 8, "trim", 0.75)
    m.solid(2.2, 3.2, 0, 1.0, 6.1, 7.1)
    m.lathe(3.6, 5.2, [(0.6, 0.02), (0.66, 0.36), (0.5, 0.36), (0.46, 0.05)], 9, "gold")
    m.mark("cracks", 0.6, 5, 5)
    m.mark("dirt", 0.4, 3.6, 7)


def cloister_king():
    """A royal tomb in the open: a canopy on four columns over a kneeling king."""
    m = new("tomb-canopy", edge=3)
    m.box(-2.2, 2.2, -0.3, 0.3, -2.2, 2.2, "trim", 0.85, ch=0.08)
    m.solid(-2.2, 2.2, 0, 0.3, -2.2, 2.2)
    for x in (-1.8, 1.8):
        for z in (-1.8, 1.8):
            m.lathe(x, z, [(0.3, 0.3), (0.2, 0.5), (0.18, 3.1), (0.32, 3.4)], 7, "trim", 0.95)
            m.solid(x - 0.25, x + 0.25, 0, 3.4, z - 0.25, z + 0.25)
    m.box(-2.2, 2.2, 3.4, 3.8, -2.2, 2.2, "castle", 0.95, ch=0.06, bottom=True)
    m.spire(-2.2, 2.2, -2.2, 2.2, 3.8, 2.6, over=0.2)
    statue(m, 0, 0, 0.3, 0.66)
    m.solid(-0.7, 0.7, 0, 3.4, -0.7, 0.7)
    m.light(0, 2.9, 1.4, 9, 0.9, 1.4, 1)
    m.box(-0.1, 0.1, 2.8, 3.1, 1.3, 1.5, "lamp", bottom=True)


def build():
    crypt()
    chapel_ruin()
    graves_old()
    fence()
    mass_grave()
    statue_down()
    cloister_king()
