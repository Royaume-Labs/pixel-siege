"""The gardens of the castle: what its gardeners tended, and what the siege left there."""
import math
import random

import furniture as u
from castle_rooms import OAK, dead, pew_over, table_over, trail
from common import RED, barrel, crate, new
from kit import Model
from rooms import BROKEN, OPEN, door, shell, window
from wrecks import Frame

BARK = (0.42, 0.35, 0.32)
DEAD = (0.95, 0.7, 0.36)
SOIL = (0.2, 0.125, 0.075)


def branches(m, x, z, h, seed, tint=BARK):
    """A bare tree: each limb splits in two or three, thinner every time."""
    r = random.Random(seed)

    def grow(p, a, lean, l, t, left):
        q = (p[0] + math.cos(a) * math.sin(lean) * l, p[1] + math.cos(lean) * l, p[2] + math.sin(a) * math.sin(lean) * l)
        m.tube(p, q, t, "wood", tint, 5 if left > 1 else 3, False)
        if left:
            for k in range(3 if left > 1 else 2):
                grow(q, a + k * 2.1 + r.uniform(-0.5, 0.5), min(1.25, 0.45 + r.random() * 0.5 + (3 - left) * 0.1), l * r.uniform(0.6, 0.8), t * 0.6, left - 1)

    grow((x, -0.2, z), r.random() * 6, 0.12, h * 0.42, h * 0.045, 3)


def trees():
    for name, h, seed in (("dead-tree", 6.0, 3), ("dead-tree-b", 5.0, 8)):
        m = new(name, edge=4, grounded=False)
        branches(m, 0, 0, h, seed)
        m.solid(-0.35, 0.35, 0, 3, -0.35, 0.35)
        m.mark("dirt", 0, 0, 3.4, yaw=seed)
    m = new("dead-tree-down", edge=4)
    f = Frame(m, 0, 0, 0.2)
    m.tube(f.at(-2.6, 0.4, 0), f.at(1.2, 0.4, 0), 0.3, "wood", BARK, 7)
    for l, y, w in ((3.4, 0.3, 1.4), (3.8, 0.9, -0.2), (3.2, 0.2, -1.5), (2.6, 1.5, 0.6)):
        m.tube(f.at(1.0, 0.4, 0), f.at(l, y, w), 0.13, "wood", BARK, 5, False)
        m.tube(f.at(l, y, w), f.at(l + 0.9, y + 0.3, w * 1.4), 0.06, "wood", BARK, 3, False)
    m.lathe(*f.at(-2.8, 0, 0)[::2], [(1.0, -0.05), (0.5, 0.4), (0, 0.5)], 7, "cloth", SOIL)
    m.solid(-2.9, 0, 0, 0.7, -0.35, 0.9)
    m.solid(0, 2.0, 0, 0.7, -0.8, 0.35)


def greenhouse():
    """Iron and glass; the glass went when the guns began."""
    m = Model("greenhouse", edge=3)
    x, z = 4.4, 9.0
    m.box(-x + 0.1, x - 0.1, -0.3, 0.045, -z + 0.1, z - 0.1, "stone", 0.7)
    for facing, px, pz, half in (("s", 0, z, x), ("n", 0, -z, x), ("e", x, 0, z), ("w", -x, 0, z)):
        f = m.on(facing, px, pz)
        n = round(half * 2 / 1.76)
        w = half * 2 / n
        for k in range(n):
            a, b = -half + k * w, -half + (k + 1) * w
            f.box(a - 0.05, a + 0.05, 0, 3.0, -0.1, 0.02, "steel", (0.4, 0.5, 0.44))
            if facing in "sn" and k == n // 2:
                continue
            f.box(a, b, -0.3, 0.75, -0.2, 0, "brick", 0.9)
            p, q = f.at(a, 0, -0.2), f.at(b, 0, 0)
            m.solid(p[0], q[0], 0, 0.75, p[2], q[2])
            p = f.at((a + b) / 2, 0.75, -0.05)
            m.panes.append([round(v, 2) for v in (*p, f.turn, w - 0.1, 2.1, int((k * 7 + f.turn * 3) % 5 < 3))])
            f.box(a, b, 1.75, 1.81, -0.08, 0, "steel", (0.4, 0.5, 0.44), bottom=True)
        f.box(-half - 0.05, half + 0.05, 2.88, 3.0, -0.12, 0.04, "steel", (0.4, 0.5, 0.44), bottom=True)
    for i in range(11):
        c = -z + i * z / 5
        for s in (-1, 1):
            m.tube((s * x, 2.95, c), (0, 4.9, c), 0.05, "steel", (0.4, 0.5, 0.44), 4, False)
    m.box(-0.06, 0.06, 4.84, 4.96, -z, z, "steel", (0.4, 0.5, 0.44), bottom=True)
    for s in (-1, 1):
        m.box(s * 2.17, s * 2.23, 3.9, 3.96, -z, z, "steel", (0.4, 0.5, 0.44), bottom=True)
    r = random.Random(2)
    for s in (-1, 1):
        for z0, z1 in ((-8.4, -3.2), (-2.2, 2.6), (3.6, 8.4)):
            m.box(s * 2.0, s * 4.0, 0, 0.6, z0, z1, "brick", 0.85, solid=True)
            m.box(s * 2.12, s * 3.88, 0.6, 0.63, z0 + 0.12, z1 - 0.12, "cloth", SOIL)
            for k in range(7):
                px, pz, h = s * r.uniform(2.4, 3.6), r.uniform(z0 + 0.5, z1 - 0.5), r.uniform(0.5, 1.5)
                m.tube((px, 0.6, pz), (px + r.uniform(-0.2, 0.2), 0.6 + h, pz), 0.03, "wood", 0.5, 3, False)
                m.lathe(px, pz, [(0.06, 0.6 + h * 0.4), (0.3, 0.6 + h * 0.7), (0, 0.65 + h)], 5, "hedge", DEAD if k % 4 else 1.0)
    m.mark("shards", 0, 5, 2.6)
    m.mark("shards", 0, -4, 3)
    trail(m, (0, 11), (0.2, 6), (-0.2, 1))
    dead(m, -0.2, 0, 0.2, 1)
    m.light(0, 2.6, 0, 10, 0.8, 0, 1)
    m.box(-0.12, 0.12, 2.9, 3.2, -0.12, 0.12, "lamp", bottom=True)
    m.tube((0, 3.2, 0), (0, 4.86, 0), 0.02, "steel", 0.5, 3)


def hut():
    """The gardeners' hut: one room, two beds, their tools on the wall."""
    m = Model("garden-hut", edge=3)
    i = m.inner()
    r = shell(m, -3.6, 3.6, -2.8, 2.8, 2.7, "timber", 0.9, {"s": [door(-1.2, 1.4, 2.2, OPEN), window(1.6, 1.4, 1.0, 1.1, BROKEN)], "e": [window(0, 1.2, 1.0, 1.1)]}, inner="planks", inner_tint=0.7, t=0.2, frame="wood", inside=i)
    m.gable(-3.7, 3.7, -2.9, 2.9, 2.7, 1.7, "roof", 0.9, ends="timber", over=0.5, thick=0.2)
    m.solid(-3.9, 3.9, 2.7, 4, -3.1, 3.1)
    m.box(1.8, 2.5, 2.8, 5.0, -1.6, -0.9, "stone", 0.8)
    n = r.on("n")
    u.bed(n, -2.6, 1.0, (0.4, 0.44, 0.32))
    u.bed(n, -1.2, 1.0, (0.5, 0.36, 0.28), False)
    u.shelf(n, 2.0, 2.2, 1.9, seed=4, kind="goods", mat="wood", full=0.6)
    e = r.on("e")
    u.table(e, 0.4, 0.5, 1.4, 0.7)
    u.plates(e, 0.4, 0.5)
    u.fallen(e, 0.6, 1.5)
    w = r.on("w")
    for k in range(5):
        a = -1.6 + k * 0.4
        i.tube(w.at(a, 0.3, 0.1), w.at(a, 1.8, 0.06), 0.022, "wood", 0.6, 4)
        w.box(a - 0.12, a + 0.12, 0.1 if k % 2 else 1.7, 0.36 if k % 2 else 1.76, 0.05, 0.1, "steel", 0.6, bottom=True)
    r.lamp(0, 0, 0.8, long=False)
    trail(i, (-1.2, 2.4), (-0.4, 0.8), (0.3, -0.2))
    dead(i, 0.4, -0.4, 1.1, 0)
    barrel(m, 4.3, 1.6)
    m.tube((4.2, 0.02, -1.2), (3.8, 1.7, -1.0), 0.03, "wood", 0.6, 5)
    m.mark("dirt", -1.2, 4.0, 3)


def woodpile():
    m = new("woodpile", edge=3)
    r = random.Random(3)
    for row in range(5):
        for k in range(9 - row):
            z = -0.5
            x = -1.7 + k * 0.4 + row * 0.2
            m.tube((x, 0.18 + row * 0.33, z - 0.6), (x, 0.18 + row * 0.33, z + 0.6), 0.2, "wood", 0.55 + r.random() * 0.25, 6)
    m.solid(-1.95, 1.75, 0, 1.7, -1.15, 0.15)
    m.lathe(2.6, 0.7, [(0.42, 0), (0.36, 0.1), (0.36, 0.5), (0, 0.5)], 8, "wood", 0.6)
    m.solid(2.25, 2.95, 0, 0.5, 0.35, 1.05)
    m.tube((2.6, 0.5, 0.7), (3.0, 1.2, 0.9), 0.03, "wood", 0.7, 4)
    m.box(2.45, 2.68, 0.46, 0.66, 0.66, 0.74, "steel", 0.8)
    for x, z, a in ((1.4, 1.2, 0.3), (0.5, 1.0, 1.2), (3.2, 1.6, 2.2)):
        m.tube((x, 0.1, z), (x + math.cos(a) * 0.6, 0.1, z + math.sin(a) * 0.6), 0.11, "wood", 0.75, 5)
    m.mark("dirt", 1.6, 0.8, 5, 3.4)


def beds():
    """The king's vegetables under their scarecrow."""
    m = new("kitchen-garden", edge=3)
    r = random.Random(11)
    for x in (-3.4, 0, 3.4):
        m.box(x - 1.2, x + 1.2, -0.2, 0.3, -3.2, 3.2, "timber", 0.7)
        m.box(x - 1.08, x + 1.08, 0.3, 0.33, -3.08, 3.08, "cloth", SOIL)
        for k in range(10):
            px, pz = x + r.choice((-0.6, 0, 0.6)), -2.7 + k * 0.6
            m.lathe(px, pz, [(0.1, 0.32), (0.26, 0.45), (0.12, 0.62), (0, 0.66)], 6, "hedge", DEAD if k % 3 else 1.1)
    m.tube((1.7, 0, -1.2), (1.7, 2.1, -1.2), 0.05, "wood", 0.6, 5)
    m.tube((0.9, 1.5, -1.2), (2.5, 1.5, -1.2), 0.04, "wood", 0.6, 5)
    m.box(1.3, 2.1, 0.85, 1.6, -1.35, -1.05, "cloth", (0.42, 0.34, 0.24), ch=0.08)
    m.lathe(1.7, -1.2, [(0.16, 1.7), (0.21, 1.9), (0.16, 2.1), (0, 2.14)], 7, "cloth", (0.72, 0.6, 0.38))
    m.lathe(1.7, -1.2, [(0.4, 2.08), (0.2, 2.12), (0.14, 2.36), (0, 2.38)], 7, "cloth", (0.3, 0.22, 0.16))
    m.solid(1.45, 1.95, 0, 2.1, -1.45, -0.95)
    m.body(-1.7, 1.4, 0.1, 1)
    m.mark("smear", -1.7, 3.6, 1, 3, 0.1)


def trebuchet():
    """The oldest engine of the arsenal, brought out when the shells ran short. Its arm broke."""
    m = new("trebuchet", edge=4)
    for z in (-1.6, 1.6):
        m.box(-4, 3.4, 0.05, 0.45, z - 0.2, z + 0.2, "timber", 0.7, solid=True)
        m.tube((-2.2, 0.4, z), (-0.2, 4.8, z), 0.18, "timber", 0.7)
        m.tube((1.8, 0.4, z), (-0.2, 4.8, z), 0.18, "timber", 0.7)
        m.tube((-1.3, 2.4, z), (0.9, 2.4, z), 0.12, "timber", 0.6)
        m.solid(-2.3, 1.9, 0, 3.4, z - 0.2, z + 0.2)
        for x in (-3.4, 2.8):
            Frame(m, x, z * 1.32, 0).wheel(0, 0, 0.55, False)
            m.lathe(x, z * 1.32, [(0.1, 0), (0.1, 1.1)], 5, "wood", 0.5)
    for x in (-3.8, 3.1):
        m.box(x - 0.18, x + 0.18, 0.1, 0.42, -1.6, 1.6, "timber", 0.65, solid=True)
    m.tube((-0.2, 4.8, -1.9), (-0.2, 4.8, 1.9), 0.14, "steel", 0.4, 6)
    m.tube((2.2, 3.4, 0), (-2.0, 5.8, 0), 0.2, "timber", 0.75)
    m.tube((-2.0, 5.8, 0), (-3.0, 4.4, 0.4), 0.1, "timber", 0.5)
    m.box(1.4, 2.9, 1.5, 3.2, -0.8, 0.8, "timber", 0.55, bottom=True)
    m.solid(1.4, 2.9, 0, 3.2, -0.8, 0.8)
    m.tube((-7.4, 0.3, 3.0), (-3.4, 0.25, 3.8), 0.18, "timber", 0.7)
    for x, z, k in ((4.8, 1.2, 0.55), (5.2, 0.1, 0.5), (4.6, -0.8, 0.6), (4.9, 0.4, 0.45)):
        y = 0.85 if k == 0.45 else 0
        m.lathe(x, z, [(k * 0.5, y), (k, y + k * 0.6), (k * 0.9, y + k * 1.3), (0, y + k * 1.8)], 7, "castle", 1.0)
    m.solid(4.1, 5.6, 0, 1.2, -1.3, 1.7)
    dead(m, -5.0, 0.4, 0.8, 0)
    dead(m, 0.4, 3.6, 2.4, 1)
    m.mark("tyres", -7, 0, 3.4, 6, math.pi / 2)


def siege_tower():
    """A tower of planks rolled up to the wall, and burnt there."""
    m = new("siege-tower", edge=4)
    char = 0.3
    for x in (-2.2, 2.2):
        for z in (-2.2, 2.2):
            h = 9.4 if x < 0 or z < 0 else 5.6
            m.box(x - 0.18, x + 0.18, 0, h, z - 0.18, z + 0.18, "timber", char)
    for y, x1 in ((0.7, 2.3), (3.6, 2.3), (6.4, 0.6)):
        m.box(-2.3, x1, y, y + 0.18, -2.3, 2.3, "planks", 0.35, bottom=True)
    for facing, x, z in (("n", 0, -2.38), ("w", -2.38, 0), ("e", 2.38, 0)):
        f = m.on(facing, x, z)
        for i in range(9):
            a = -2.2 + i * 0.5
            top = 6.2 + math.sin(i * 2.1 + x) * 1.6 if facing != "e" else 3.4 + math.sin(i * 1.7) * 1.2
            f.box(a, a + 0.42, 0.8, top, -0.08, 0.0, "planks", 0.32 + (i % 3) * 0.06)
    for x in (-1.9, 1.9):
        for z in (-2.7, 2.7):
            Frame(m, x, z, 0).wheel(0, 0, 0.6, False)
    m.solid(-2.6, 2.6, 0, 5.4, -2.8, 2.8)
    for i in range(11):
        m.box(-0.4, 0.4, 0.4 + i * 0.32, 0.46 + i * 0.32, 2.3, 2.42, "wood", 0.4, bottom=True)
    for x in (-0.45, 0.45):
        m.tube((x, 0, 2.5), (x, 4.0, 2.36), 0.05, "wood", 0.4)
    m.fire(0.6, 3.8, -0.6, 1.3)
    m.fire(-1.2, 0.9, 1.0, 0.8)
    m.mark("soot", 0, 0, 10)
    dead(m, 3.8, 1.4, 1.2, 1)


def stakes():
    """Sharpened logs crossed on a beam."""
    m = new("stakes", edge=3)
    m.tube((-2.8, 0.75, 0), (2.8, 0.75, 0), 0.13, "wood", 0.55, 6)
    for i in range(8):
        x = -2.5 + i * 0.71
        s = 1 if i % 2 else -1
        a, b = (x, 0.0, -s * 0.75), (x, 1.55, s * 0.8)
        m.tube(a, b, 0.08, "wood", OAK, 5, False)
        m.lathe(b[0], b[2], [(0.08, 1.5), (0, 1.8)], 5, "wood", 0.95)
    m.solid(-2.8, 2.8, 0, 1.4, -0.55, 0.55)
    m.mark("splash", 1.2, 1.4, 1.8)


def shield(m, x, z, yaw, y=0.03):
    f = Frame(m, x, z, yaw, y)
    p = [(-0.5, 0.36), (0.1, 0.4), (0.65, 0.0), (0.1, -0.4), (-0.5, -0.36)]
    m.face([f.at(a, 0.07, b) for a, b in p], "cloth", RED, away=(x, y - 5, z))
    for (a, b), (c, d) in zip(p, p[1:] + p[:1]):
        m.tube(f.at(a, 0.06, b), f.at(c, 0.06, d), 0.035, "gold", 0.8, 3, False)


def sword(m, x, z, yaw):
    f = Frame(m, x, z, yaw, 0.02)
    f.box(-0.2, 0.75, 0.01, 0.04, -0.035, 0.035, "steel", 1.0)
    f.box(-0.24, -0.18, 0.0, 0.05, -0.16, 0.16, "gold")
    f.box(-0.46, -0.24, 0.0, 0.05, -0.03, 0.03, "wood", 0.5)


def stand():
    """The last line of the royal guard: pews, doors, casks and bags piled across the way."""
    m = new("royal-stand", edge=3)
    f = m.on("s", 0, 0)
    u.bags(f, -2.9, 3.4, 4, 0.2)
    table_over(f, 0.9, 0.55, 3.0, 1.35)
    pew_over(m.on("n", 3.6, 0.1), 0, 0, 2.6)
    barrel(m, 5.4, 0.3)
    barrel(m, 5.9, -0.5, tint=0.65)
    crate(m, -5.2, 0.4, 1.1)
    crate(m, -0.8, -1.6, 0.7, tint=0.7)
    for x in (-4.4, -1.4, 1.8, 4.6):
        s = 1 if x > 0 else -1
        m.tube((x, 0.1, -0.3), (x + s * 0.2, 1.5, 1.7), 0.07, "wood", OAK, 5, False)
    dead(m, -2.4, -1.4, 1.9, 0)
    dead(m, 1.6, -1.5, 4.6, 1)
    dead(m, 3.0, 2.6, 0.7, 1)
    dead(m, -1.4, 3.0, 2.8, 0)
    shield(m, -3.6, -1.6, 0.6)
    shield(m, 2.7, -1.7, 2.2)
    sword(m, 0.2, -1.1, 1.0)
    sword(m, 4.3, 2.4, 2.4)
    m.mark("smear", 0.4, 3.6, 1.3, 4, 0.4)
    m.mark("splash", -3.4, 2.4, 2.4)


def guards():
    """Where a handful of them fell. No box: one walks over it."""
    for name, spots, seed in (("guards-dead", ((-1.4, 0.2, 0.4, 0), (0.9, -0.9, 2.6, 1), (1.4, 1.5, 4.4, 0)), 1), ("guards-dead-b", ((-0.8, -1.2, 5.2, 1), (0.6, 0.8, 1.4, 1), (2.4, -0.4, 3.0, 0), (-2.2, 1.6, 0.2, 0)), 5)):
        m = new(name, edge=3)
        for x, z, yaw, pose in spots:
            dead(m, x, z, yaw, pose)
        shield(m, -0.4, 1.7, seed)
        shield(m, 2.2, 0.6, seed * 2.3)
        sword(m, 0, -0.2, seed * 1.4)
        sword(m, -1.9, -0.8, seed + 2)
        # The standard they kept, on the ground.
        f = Frame(m, 0.4, -2.3, 0.3 + seed * 0.2, 0.02)
        m.tube(f.at(-1.6, 0.05, 0), f.at(1.6, 0.05, 0), 0.035, "wood", 0.6, 4)
        f.box(0.2, 1.5, 0.01, 0.04, -1.1, 0, "cloth", RED)
        m.mark("smear", 0.6, 2.6, 1.2, 3.4, 0.5 * seed)
        m.mark("splash", -1.2, -1.4, 2.2)


def bivouac():
    """Families waited here for the gates to open: a fire, bedding, what they carried."""
    m = new("bivouac", edge=3)
    for i in range(8):
        a = i / 8 * math.tau
        m.lathe(math.cos(a) * 0.8, math.sin(a) * 0.8, [(0.22, 0), (0.2, 0.2), (0, 0.28)], 5, "castle", 1.0)
    m.fire(0, 0.1, 0, 0.6)
    for a, tint in ((0.5, (0.5, 0.3, 0.26)), (1.7, (0.36, 0.42, 0.5)), (2.9, (0.8, 0.77, 0.7)), (5.2, (0.42, 0.44, 0.3))):
        f = Frame(m, math.cos(a) * 2.6, math.sin(a) * 2.6, -a)
        f.box(-0.95, 0.95, 0, 0.12, -0.4, 0.4, "cloth", tint)
        f.box(0.5, 0.9, 0.12, 0.24, -0.3, 0.3, "cloth", 0.9)
    m.tube((-1.8, 0.2, -2.6), (0.6, 0.2, -3.0), 0.22, "wood", 0.5, 6)
    crate(m, 3.4, -1.4, 0.8)
    barrel(m, 3.2, -0.4, r=0.34, h=0.9)
    m.box(-3.4, -2.8, 0, 0.45, -1.0, -0.7, "cloth", (0.46, 0.28, 0.17), ch=0.03)
    m.body(math.cos(1.7) * 2.6, math.sin(1.7) * 2.6, 1.0, 0, 0.14)
    m.mark("pool", 0.2, 2.8, 2.2)
    m.mark("soot", 0, 0, 3)
    m.mark("rubbish", 1.8, -1.8, 3.4)


def build():
    trees()
    greenhouse()
    hut()
    woodpile()
    beds()
    trebuchet()
    siege_tower()
    stakes()
    stand()
    guards()
    bivouac()
