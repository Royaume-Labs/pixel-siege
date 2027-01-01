"""The yard of the works: its gate, walls, siding, pipes, tanks and heaps."""
import math
import random

from battlefield import shells
from common import RED, barrel, crate, lantern, new
from kit import STAR
from town import rubble
from wrecks import Frame

BRICK = (0.92, 0.8, 0.76)
SOOTY = (0.72, 0.62, 0.6)
PIPE = (0.55, 0.42, 0.34)


def round_(x, y, r, n=12):
    return [(x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * r) for i in range(n)]


def entrance():
    """The gate on the main street: two piers, the name of the works above, the porter's box."""
    m = new("factory-gate")
    for s in (-1, 1):
        m.box(s * 5.2, s * 6.8, -0.3, 6.6, -0.8, 0.8, "brick", BRICK, ch=0.08)
        m.solid(s * 5.2, s * 6.8, -1, 6.6, -0.8, 0.8)
        m.box(s * 5.0, s * 7.0, -0.3, 0.7, -1, 1, "stone", 0.8, ch=0.08)
        m.box(s * 5.0, s * 7.0, 6.6, 7.0, -1, 1, "trim", 0.85, ch=0.08, bottom=True)
        lantern(m, s * 6, 5.4, 1.0, 13, 1.1, 2.0)
        # One leaf stands open, the other lies where the horde threw it.
        if s < 0:
            for k in range(11):
                m.tube((-5.1, 0.1, -1 - k * 0.42), (-5.1, 2.9, -1 - k * 0.42), 0.035, "steel", 0.35, 4)
            for y in (0.2, 1.5, 2.8):
                m.box(-5.15, -5.05, y, y + 0.08, -5.4, -0.8, "steel", 0.35, bottom=True)
            m.solid(-5.18, -5.02, 0, 2.9, -5.4, -0.8)
    for k in range(11):
        m.tube((1.4 + k * 0.3, 0.08, -4.6), (1.7 + k * 0.3, 0.12, -1.9), 0.035, "steel", 0.35, 4)
    for z in (-4.4, -3.2, -2.0):
        m.tube((1.4, 0.13, z), (4.8, 0.16, z + 0.1), 0.05, "steel", 0.35, 4)
    m.box(-5.4, 5.4, 5.2, 6.5, -0.2, 0.2, "panel", 0.34, bottom=True)
    m.solid(-5.4, 5.4, 5.2, 6.5, -0.2, 0.2)
    for f in (m.on("s", 0, 0.2), m.on("n", 0, -0.2)):
        f.text("ARSENAL", 0.6, 5.42, 0.165)
        f.drawing(STAR, -4.2, 5.4, 0.12)
    # The porter: his box is wrecked, its door blocked by the desk.
    x0, x1, z0, z1 = 7.0, 10.2, -3.4, 0.2
    m.box(x0, x1, -0.2, 1.05, z0, z1, "brick", BRICK, solid=True)
    for x in (x0, x1 - 0.25):
        for z in (z0, z1 - 0.25):
            m.box(x, x + 0.25, 1.05, 2.7, z, z + 0.25, "steel", 0.5)
    m.box(x0 + 0.1, x1 - 0.1, 1.05, 2.7, z0 + 0.1, z0 + 0.2, "panel", 0.5)
    m.box(x0 + 0.5, x0 + 1.4, 1.05, 1.5, z1 - 1.2, z1 - 0.7, "steel", 0.4)
    m.box(x0 - 0.4, x1 + 0.4, 2.7, 2.95, z0 - 0.4, z1 + 0.4, "roofing", 0.6, ch=0.05, bottom=True)
    m.solid(x0, x1, 1.05, 2.9, z0, z1)
    m.on("s", 8.6, z1).mark("hand", 0, 0.6, 1.2)
    m.light(8.6, 2.4, -1.5, 6, 0.8, 0, 1)
    m.box(8.4, 8.8, 2.6, 2.7, -1.7, -1.3, "flicker", 0.7, bottom=True)
    # The boom, snapped.
    m.box(7.2, 7.6, 0, 1.1, 1.2, 1.6, "panel", (0.7, 0.2, 0.16), solid=True)
    m.tube((7.3, 1.0, 1.4), (4.6, 0.75, 1.5), 0.07, "hazard", 1, 5)
    m.tube((4.0, 0.08, 1.9), (0.6, 0.08, 2.7), 0.07, "hazard", 1, 5)
    m.mark("stripes", 0, 2.6, 9, 1.2)
    m.mark("smear", -1.4, -2.4, 1.5, 6, 0.2)
    m.mark("tyres", 1.6, 2, 2.6, 7)


def walls():
    """Six metres of enclosure, with a pier at each end so that no length stops dead."""
    for name in ("factory-wall", "factory-wall-broken"):
        m = new(name)
        whole = name == "factory-wall"
        for x in (-3, 3):
            m.box(x - 0.28, x + 0.28, -0.3, 3.0, -0.28, 0.28, "brick", BRICK, solid=True)
            m.box(x - 0.36, x + 0.36, 3.0, 3.2, -0.36, 0.36, "trim", 0.8, ch=0.05, bottom=True)
        if whole:
            m.box(-2.72, 2.72, -0.3, 2.5, -0.16, 0.16, "brick", BRICK, solid=True)
            m.box(-2.72, 2.72, 2.5, 2.64, -0.26, 0.26, "trim", 0.75, bottom=True)
            continue
        m.extrude("z", -0.16, 0.16, [(-2.72, -0.3), (2.72, -0.3), (2.72, 1.9), (2.1, 1.2), (1.5, 0.35), (-1.2, 0.3), (-1.7, 1.4), (-2.1, 1.7), (-2.72, 2.4)], "brick", BRICK)
        m.solid(-2.72, -1.5, 0, 1.6, -0.16, 0.16)
        m.solid(1.9, 2.72, 0, 1.3, -0.16, 0.16)
        rubble(m, 0.2, 0.7, 2.6, 1.8, 0.35, 3, solid=False)


def siding():
    m = new("rail-track", edge=4)
    for k in range(10):
        m.box(-1.25, 1.25, -0.1, 0.07, -5.8 + k * 1.2, -5.5 + k * 1.2, "wood", 0.35)
    for s in (-1, 1):
        m.box(s * 0.72 - 0.05, s * 0.72 + 0.05, 0, 0.17, -6, 6, "steel", 0.62)
    m.mark("oil", 0.2, 1, 2.4, 5)
    # Where the line leaves under the rampart: the vault came down.
    m = new("rail-portal")
    m.wall("z", -1.6, 1.6, -5.4, 5.4, -0.3, 7, "stone", 0.85, [(0, 0, 5, 5, True)], solid=False)
    m.box(-5.7, 5.7, 7, 7.5, -1.8, 1.8, "trim", 0.85, ch=0.1, bottom=True)
    m.solid(-5.4, 5.4, 0, 7.5, -1.6, 1.6)
    m.box(-2.5, 2.5, 0, 5, -1.58, -1.4, "dark")
    rubble(m, 0, 0.4, 4.6, 3.2, 3.6, 12, solid=False)
    m.on("s", 0, 1.6).box(-3.2, 3.2, 5.5, 6.5, 0, 0.12, "panel", 0.34, bottom=True)
    m.on("s", 0, 1.6).text("VOIE 1", 0, 5.65, 0.13, d=0.12)
    for s in (-1, 1):
        lantern(m, s * 3.8, 4.4, 1.9, 11, 1.0, 1.6)
        m.box(s * 1.35 - 0.14, s * 1.35 + 0.14, 0.06, 1.0, 2.4, 2.6, "hazard", solid=True)


def bogies(m, h=0.95):
    for z in (-3.1, 3.1):
        for s in (-1, 1):
            for d in (-0.6, 0.6):
                m.extrude("x", s * 0.72 - 0.06, s * 0.72 + 0.06, [(z + d + a, 0.6 + b) for a, b in round_(0, 0, 0.43, 9)], "steel", 0.4)
        m.box(-0.62, 0.62, 0.45, 0.85, z - 1, z + 1, "steel", 0.3)
    m.box(-1.35, 1.35, h - 0.12, h + 0.12, -4.6, 4.6, "steel", 0.35, bottom=True)
    for z in (-4.75, 4.75):
        for s in (-1, 1):
            m.box(s * 0.75 - 0.18, s * 0.75 + 0.18, h - 0.15, h + 0.2, z - 0.15, z + 0.15, "steel", 0.4, bottom=True)


def wagons():
    m = new("wagon-coal")
    bogies(m)
    for s in (-1, 1):
        m.extrude("z", -4.4, 4.4, [(s * 0.9, 1.05), (s * 1.0, 1.05), (s * 1.5, 2.6), (s * 1.38, 2.6)], "panel", (0.42, 0.26, 0.2))
        for z in (-3, -1, 1, 3):
            m.tube((s * 1.04, 1.1, z), (s * 1.56, 2.6, z), 0.06, "steel", 0.4)
    for z in (-4.4, 4.3):
        m.extrude("z", z, z + 0.1, [(-0.95, 1.05), (0.95, 1.05), (1.44, 2.6), (-1.44, 2.6)], "panel", (0.42, 0.26, 0.2))
    heap(m, 0, 0, 2.6, 8.4, 0.75, 5, 2.2)
    m.solid(-1.5, 1.5, 0, 2.7, -4.9, 4.9)
    m = new("wagon-flat")
    bogies(m)
    m.box(-1.4, 1.4, 1.07, 1.17, -4.6, 4.6, "wood", 0.55)
    for z in (-3.1, 0.2):
        for x in (-0.65, 0.65):
            m.box(x - 0.6, x + 0.6, 1.17, 1.3, z - 1.1, z + 1.1, "wood", 0.7)
        shells(m, -1.2, 1.2, z - 1.05, z + 1.05, 1.3, 0.8, 0.3, 3, 0.9)
    crate(m, -0.2, 3.2, 1.3, 1.17, solid=False)
    m.solid(-1.4, 1.4, 0, 2.1, -4.9, 4.9)


def heap(m, x, z, w, d, h, seed, base=0.0):
    """Coal, faceted."""
    r = random.Random(seed)
    nx, nz = max(3, round(w / 1.1)), max(3, round(d / 1.1))
    at = [[(x - w / 2 + i * w / nx + (r.uniform(-0.2, 0.2) if 0 < i < nx else 0), base + max(0, h * (1 - abs(i / nx * 2 - 1) ** 2) * (1 - abs(j / nz * 2 - 1) ** 2.4) + (r.uniform(-0.2, 0.2) if 0 < i < nx and 0 < j < nz else 0)), z - d / 2 + j * d / nz) for j in range(nz + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(nz):
            t = 0.16 + r.random() * 0.12
            a, b, c, e = at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]
            m.face([a, b, c], "concrete", (t, t, t * 1.12), away=(x, -90, z))
            m.face([a, c, e], "concrete", (t * 0.85, t * 0.85, t), away=(x, -90, z))


def coal():
    m = new("coal-heap")
    for x0, x1, z0, z1 in ((-4.6, -4.2, -5.4, 5), (-4.6, 4.6, -5.8, -5.4)):
        m.box(x0, x1, -0.3, 2.2, z0, z1, "concrete", 0.7, solid=True)
        m.box(x0 - 0.06, x1 + 0.06, 2.2, 2.34, z0 - 0.06, z1 + 0.06, "trim", 0.6, bottom=True)
    heap(m, 0, -0.4, 8.4, 9.8, 2.7, 7)
    m.solid(-4.2, 3.4, 0, 1.0, -5.4, 4)
    m.solid(-3.2, 2.2, 0, 2.2, -4.4, 2.6)
    m.box(3.0, 3.7, 0.1, 0.55, 3.6, 4.6, "steel", 0.4)
    m.tube((3.2, 0.4, 4.4), (3.6, 1.1, 5.4), 0.03, "wood", 0.6)
    m.mark("soot", 2, 3.6, 7)


def tanks():
    """Three tanks inside their bund; one was hit."""
    m = new("tank-farm")
    for x0, x1, z0, z1 in ((-9, 9, 6.3, 6.6), (-9, 9, -6.6, -6.3), (-9, -8.7, -6.3, 6.3), (8.7, 9, -6.3, 6.3)):
        m.box(x0, x1, -0.3, 1.1, z0, z1, "concrete", 0.8, solid=True)
    for k, (x, z, r, h) in enumerate(((-5, -1.6, 3.0, 7.4), (4.6, -2.4, 3.2, 6.4), (0.4, 3.4, 2.1, 5.2))):
        tint = (0.78, 0.75, 0.7) if k != 1 else (0.36, 0.3, 0.28)
        m.lathe(x, z, [(r, 0), (r, h * 0.33)], 16, "metal", tint)
        m.lathe(x, z, [(r, h * 0.33), (r, h * 0.66)], 16, "metal", tint)
        m.lathe(x, z, [(r, h * 0.66), (r, h), (r * 0.4, h + 0.8), (0, h + 0.85)] if k != 1 else [(r, h * 0.66), (r * 0.93, h), (r * 0.8, h - 0.7), (0, h - 1.6)], 16, "metal", tint)
        for v in (0.02, 0.33, 0.66, 0.98):
            m.lathe(x, z, [(r, h * v), (r + 0.09, h * v), (r + 0.09, h * v + 0.14), (r, h * v + 0.14)], 16, "steel", 0.5)
        m.solid(x - r * 0.86, x + r * 0.86, 0, h, z - r * 0.86, z + r * 0.86)
        f = m.on("s", x, z + r + 0.05)
        for i in range(int(h / 0.4)):
            f.box(-0.25, 0.25, 0.4 + i * 0.4, 0.44 + i * 0.4, 0.1, 0.16, "steel", 0.5, bottom=True)
        for a in (-0.28, 0.28):
            f.box(a - 0.03, a + 0.03, 0.2, h + 0.7, 0.08, 0.18, "steel", 0.5)
        f.box(0.7, 1.7, 1.4, 2.0, -0.35, 0.0, "hazard")
    m.fire(4.6, 5.0, -2.4, 2.2)
    m.on("s", 4.6, 0.82).mark("soot", 0, 5, 4)
    m.mark("oil", 3, 2.6, 7)
    for a, b in (((-5, 0.5, 1.4), (-5, 0.5, 5.4)), ((-5, 0.5, 5.4), (6.6, 0.5, 5.4)), ((6.6, 0.5, 5.4), (6.6, 0.5, 0)), ((-7.6, 0.5, 5.4), (-5, 0.5, 5.4)), ((-7.6, 0.5, 5.4), (-7.6, 5.6, 5.4)), ((-7.6, 5.6, 5.4), (-7.6, 5.6, 6.6))):
        m.tube(a, b, 0.14, "steel", PIPE, 6)
    m.lathe(-5, 5.0, [(0.3, 0.72), (0.34, 0.78), (0, 0.8)], 8, "steel", RED)
    lantern(m, -8.8, 2.6, 6.8, 11, 1.0, 1.6)
    m.box(-8.9, -8.7, 1.1, 2.7, 6.35, 6.55, "steel", 0.4)


def pipes():
    """Ten metres of pipes above the lanes: lorries and hordes pass below."""
    m = new("pipe-bridge", edge=5)
    for x in (-5, 5):
        for z in (-0.9, 0.9):
            m.box(x - 0.14, x + 0.14, -0.2, 6.3, z - 0.14, z + 0.14, "steel", 0.42, solid=True)
            m.box(x - 0.35, x + 0.35, -0.2, 0.35, z - 0.35, z + 0.35, "concrete", 0.7, ch=0.05)
        m.box(x - 0.12, x + 0.12, 5.3, 5.5, -1.1, 1.1, "steel", 0.42, bottom=True)
        m.tube((x, 3.4, -0.9), (x, 5.3, 0.9), 0.05, "steel", 0.4, 3)
    for z in (-1, 1):
        for y in (5.3, 6.3):
            m.box(-5.15, 5.15, y, y + 0.14, z - 0.06, z + 0.06, "steel", 0.42, bottom=True)
        for k in range(5):
            m.tube((-5 + k * 2, 5.4 + k % 2 * 0.9, z), (-3 + k * 2, 6.3 - k % 2 * 0.9, z), 0.04, "steel", 0.42, 3)
    for z, r, t in ((-0.62, 0.24, (0.72, 0.68, 0.6)), (-0.05, 0.18, PIPE), (0.38, 0.13, (0.32, 0.42, 0.5)), (0.72, 0.1, (0.66, 0.5, 0.16))):
        m.tube((-5.2, 5.5 + r, z), (5.2, 5.5 + r, z), r, "steel", t, 8)
        for x in (-2.5, 2.5):
            m.tube((x - 0.06, 5.5 + r, z), (x + 0.06, 5.5 + r, z), r * 1.25, "steel", 0.45, 8)
    m.solid(-5.2, 5.2, 5.3, 6.4, -1.05, 1.05)
    m.on("s", 0, 1.08).box(-1.6, 1.6, 5.45, 6.15, 0, 0.05, "hazard", bottom=True)


def stacks():
    """What waited in the yard: shells by the pallet, drums, barrels of guns, a fork lift."""
    m = new("shell-pallets", edge=3)
    for x, z, y in ((-1.4, 0, 0), (0, 0.1, 0), (1.4, 0, 0), (-0.7, 0, 0.78)):
        m.box(x - 0.62, x + 0.62, y, y + 0.13, z - 0.55, z + 0.55, "wood", 0.62, bottom=True)
        shells(m, x - 0.6, x + 0.6, z - 0.52, z + 0.52, y + 0.13, 0.64, 0.29, round(x * 3 + 9), 0.94)
    m.solid(-2.02, 2.02, 0, 0.8, -0.6, 0.65)
    m.solid(-1.32, -0.08, 0.78, 1.5, -0.55, 0.55)
    m = new("drums", edge=3)
    for k, (x, z) in enumerate(((-0.9, 0), (0, 0.1), (0.9, -0.1), (-0.45, 0.85), (0.5, 0.9))):
        barrel(m, x, z, 0, 0.4, 1.0, "panel", ((0.3, 0.4, 0.5), RED, (0.62, 0.5, 0.2), (0.36, 0.42, 0.3), RED)[k])
    m.tube((1.6, 0.4, 0.6), (2.5, 0.4, 1.0), 0.4, "panel", (0.62, 0.5, 0.2), 10)
    m.solid(1.5, 2.6, 0, 0.8, 0.3, 1.3)
    m.mark("oil", 2, 1.6, 3)
    m = new("gun-barrels", edge=3)
    for x in (-2, 2):
        m.box(x - 0.15, x + 0.15, 0, 0.3, -1.3, 1.3, "wood", 0.5)
        m.box(x - 0.12, x + 0.12, 0.72, 0.86, -1.1, 1.1, "wood", 0.5, bottom=True)
    for y, n in ((0.48, 5), (1.04, 4)):
        for k in range(n):
            z = (k - (n - 1) / 2) * 0.48
            m.tube((-2.9, y, z), (0.4, y, z), 0.18, "steel", 0.55, 7)
            m.tube((0.4, y, z), (3.1, y, z), 0.12, "steel", 0.62, 7)
    m.solid(-2.9, 3.1, 0, 1.2, -1.3, 1.3)
    m = new("forklift", edge=3)
    f = Frame(m, 0, 0, 0.35)
    f.box(-1.2, 0.5, 0.3, 1.0, -0.55, 0.55, "panel", (0.8, 0.56, 0.14))
    f.box(-1.3, -0.8, 0.5, 1.3, -0.5, 0.5, "steel", 0.35)
    f.box(-0.6, -0.1, 1.0, 1.15, -0.3, 0.3, "cloth", 0.2)
    f.box(-0.7, -0.58, 1.1, 1.6, -0.3, 0.3, "cloth", 0.2)
    for l in (-0.75, 0.35):
        for s in (-1, 1):
            f.wheel(l, s * 0.5, 0.28)
            m.tube(f.at(l, 1.0, s * 0.48), f.at(l * 0.8, 2.15, s * 0.45), 0.035, "steel", 0.3)
            f.box(0.62, 0.7, 0.1, 2.3, s * 0.35, s * 0.25, "steel", 0.35)
            f.box(0.7, 1.75, 0.1, 0.16, s * 0.4, s * 0.25, "steel", 0.45)
    f.box(-0.7, 0.4, 2.12, 2.2, -0.5, 0.5, "steel", 0.3)
    f.box(0.85, 1.7, 0.16, 0.95, -0.45, 0.45, "ammo", (0.5, 0.56, 0.36))
    m.solid(-1.2, 1.4, 0, 1.6, -0.75, 0.75)
    m.body(-1.9, 1.3, 0.9, 1)
    m.mark("pool", -1.9, 1.3, 1.9)
    m.mark("oil", 0.2, -0.9, 2)
    m = new("scrap-heap", edge=3)
    r = random.Random(6)
    for k in range(26):
        a, d = r.random() * 6.3, r.random() ** 0.6 * 2.6
        x, z, y = math.cos(a) * d, math.sin(a) * d, max(0, 1.5 - d * 0.55) * r.random()
        t = r.choice(((0.42, 0.27, 0.2), 0.45, (0.36, 0.4, 0.42), (0.5, 0.34, 0.22)))
        if k % 3:
            m.tube((x, y, z), (x + r.uniform(-1.2, 1.2), y + r.random() * 0.9, z + r.uniform(-1.2, 1.2)), 0.05 + r.random() * 0.08, "steel", t, 4)
        else:
            m.box(x - 0.5, x + 0.5, 0, y + 0.3, z - 0.4, z + 0.4, "metal", t, ch=0.06)
    m.lathe(0, 0, [(2.5, 0), (1.7, 0.6), (0.6, 1.2), (0, 1.3)], 9, "rubber", (0.5, 0.36, 0.3))
    m.solid(-1.9, 1.9, 0, 1.2, -1.9, 1.9)


def build():
    entrance()
    walls()
    siding()
    wagons()
    coal()
    tanks()
    pipes()
    stacks()
