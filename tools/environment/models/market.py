"""Sector 1, the royal market: a hall, shops, stalls and the fountain of the kings."""
import math
import random

import furniture as fur
import market_rooms
from common import RED, barrel, block, crate, goods, lantern, new, solar, statue, vent
from kit import CROWN
from rooms import BOARDED, BROKEN, KICKED, WHOLE, door, gate, sealed, shell, way, window


def fruit(m, x0, x1, z, y, seed):
    goods(m, x0 + 0.1, x1, z, y, seed + 3)


def cloths(m, x0, x1, z, y, seed):
    """Folded cloth in piles."""
    dyes = [RED, (0.26, 0.36, 0.56), (0.74, 0.58, 0.24), (0.32, 0.46, 0.32), (0.8, 0.76, 0.68)]
    n = max(2, round((x1 - x0) / 0.65))
    for k in range(n):
        a = x0 + (k + 0.5) * (x1 - x0) / n
        for q in range(2 + (k + seed) % 3):
            m.box(a - 0.25, a + 0.25, y + q * 0.09, y + q * 0.09 + 0.08, z - 0.32, z + 0.32, "cloth", dyes[(k + q + seed) % 5], ch=0.02)


def fish(m, x0, x1, z, y, seed):
    """The catch of the morning, on its bed of ice."""
    m.box(x0 + 0.05, x1 - 0.05, y, y + 0.1, z - 0.42, z + 0.42, "cloth", (0.8, 0.9, 0.98))
    n = round((x1 - x0) / 0.32)
    for k in range(n):
        a, b = x0 + (k + 0.5) * (x1 - x0) / n, z + (0.1 if k % 2 else -0.06)
        tint = (0.5, 0.58, 0.66) if (k + seed) % 3 else (0.72, 0.42, 0.36)
        m.box(a - 0.06, a + 0.06, y + 0.1, y + 0.17, b - 0.22, b + 0.14, "steel", tint, ch=0.03)
        m.box(a - 0.1, a + 0.1, y + 0.1, y + 0.13, b + 0.14, b + 0.24, "steel", tint)


def pots(m, x0, x1, z, y, seed):
    """Earthenware, some of it broken."""
    n = round((x1 - x0) / 0.45)
    for k in range(n):
        a, s = x0 + (k + 0.5) * (x1 - x0) / n, 0.8 + ((k * 5 + seed) % 4) * 0.12
        m.lathe(a, z + ((k * 3) % 5 - 2) * 0.08, [(0.08 * s, y), (0.17 * s, y + 0.14 * s), (0.08 * s, y + 0.32 * s), (0.11 * s, y + 0.38 * s), (0, y + 0.36 * s)], 7, "cloth", ((0.66, 0.36, 0.22), (0.5, 0.3, 0.24), (0.78, 0.7, 0.56))[k % 3])


WARES = (fruit, fish, cloths, pots)


def hall():
    """The covered market: a stone hall one crosses from the square to the back lane, a lane of counters on each side."""
    m = new("market-hall")
    i = m.inner()
    h = 4.8
    warm = (0.95, 0.88, 0.8)
    south = [window(-16.6, 1.8, 2.2, 1.1, BOARDED), window(-13, 1.8, 2.2, 1.1, BROKEN), way(-3, 7, 4), window(7.4, 1.8, 2.2, 1.1, WHOLE)]
    # Seen from the north, right is west.
    north = [window(-8, 1.8, 2.2, 1.1, WHOLE), gate(3, 6.6, 4, 1), window(10, 1.8, 2.2, 1.1, BROKEN), window(15, 1.8, 2.2, 1.1, WHOLE)]
    west = [window(-6, 1.8, 2.2, 1.1, WHOLE), door(0, 1.8, 2.5, KICKED), window(6, 1.8, 2.2, 1.1, BROKEN)]
    room = shell(m, -19, 11, -10, 10, h, "stone", warm, {"s": south, "n": north, "w": west}, "stone", 0.8, "slabs", 0.95, t=0.4, inside=i)
    block(m, -19, 11, -10, 10, 8.5 - h, "stone", warm, y=h, foot=None)
    block(m, 11, 20, -10, 6, 12.5, "stone", (0.86, 0.8, 0.74))
    # The porch: a gable on four piers, one walks under it.
    m.box(-10, 4, 4.9, 9, 10, 12, "stone", 0.9, ch=0.2, bottom=True)
    m.solid(-10, 4, 4.9, 9, 10, 12)
    m.extrude("z", 9.5, 12.4, [(-10.6, 8.8), (4.6, 8.8), (4.6, 10), (-3, 13), (-10.6, 10)], "wood", 0.62)
    f = m.on("s", 0, 12)
    for u in (-9.3, 3.3):
        f.box(u - 0.7, u + 0.7, 0, 8.8, -0.9, 0.55, "trim", 0.85, ch=0.12, solid=True)
    f.box(-8.4, 2.4, 5.6, 8.4, 0.02, 0.3, "wood", 0.42)
    f.text("MARCHÉ", -3, 6.1, 0.3, d=0.32)
    f.drawing(CROWN, -3, 9.6, 0.2, d=0.42)
    f.awning(-3, 11, 5.4, 2.4, 0.8)
    for u in (-8.2, 2.2):
        m.box(u - 0.04, u + 0.04, 4.4, 4.95, 11.6, 11.68, "steel", 0.4)
        lantern(m, u, 4.4, 11.64, 14, 1.2, 2.4)
    g = m.on("s", 0, 10)
    for u in (-16.6, -13, 7.4):
        g.window(u, 5.6, 1.6, 1.7, 9 if u < -14 else 4)
    g.awning(-14.8, 7, 4.5, 2.2)
    t = m.on("s", 15.5, 6)
    sealed(t, 0, 1.8, 2.5)
    for u, y, w, k in ((-3, 2, 1.4, 1), (3, 2, 1.4, 8), (0, 6, 1.6, 3)):
        t.window(u, y, w, 2, k)
    t.banner(0, 12, 0.35, 0.62)
    for facing, x, z, us in (("w", -19, 0, (-6, 0, 6)), ("e", 20, -2, (-5, 0, 5)), ("n", 0, -10, (-18, -14, -8, -3, 3, 9, 15))):
        s = m.on(facing, x, z)
        for k, u in enumerate(us):
            s.window(u, 5.6, 1.6, 1.6, (k * 5) % 16)
            if facing == "e" or u < -11:
                s.window(u, 1.5, 1.6, 1.9, (k * 3 + 1) % 8 if k % 3 else 10)
    solar(m, -13, -3, 8.6, 4)
    solar(m, -13, 2.5, 8.6, 4)
    vent(m, 6, -5, 8.6, 1.4)
    vent(m, 15, -4, 12.6)
    m.battlements(11, 20, -10, 6, 13.6, h=1.0, size=1.1, d=0.5)
    # Inside: two files of pillars; the middle aisle is left to the crowd.
    for x in (-13, -7.2, 1.2, 6.6):
        for z in (-5.4, 5.4):
            i.box(x - 0.3, x + 0.3, 0, room.h, z - 0.3, z + 0.3, "stone", 0.95, ch=0.08, solid=True)
            i.box(x - 0.42, x + 0.42, 0, 0.5, z - 0.42, z + 0.42, "trim", 0.8, ch=0.05)
            i.box(x - 0.45, x + 0.45, room.h - 0.35, room.h, z - 0.45, z + 0.45, "trim", 0.8, bottom=True)
    for z in (-5.4, 5.4):
        i.box(room.x0, room.x1, room.h - 0.34, room.h - 0.01, z - 0.2, z + 0.2, "timber", 0.8, bottom=True)
    for k, (x0, x1, z) in enumerate(((-17, -13.8, -2.8), (-12.2, -8, -2.8), (-17, -13.8, 2.8), (-12.2, -8, 2.8), (2.4, 6, -2.8), (2.4, 6, 2.8))):
        i.box(x0, x1, 0, 0.88, z - 0.45, z + 0.45, "wood", 0.72, solid=True)
        i.box(x0 - 0.1, x1 + 0.1, 0.88, 0.96, z - 0.55, z + 0.55, "wood", 0.95, bottom=True)
        WARES[k % len(WARES)](i, x0, x1, z, 0.96, k)
    e, n = room.on("e"), room.on("n")
    fur.shelf(e, -5, 4, 2.4, seed=5, rows=5, depth=0.5, kind="boxes", mat="wood", tint=0.55)
    fur.shelf(e, 3, 4, 2.4, seed=8, rows=5, depth=0.5, mat="wood", tint=0.55)
    fur.shelf(n, -7.6, 3, 1.0, seed=9, rows=2, depth=0.5, kind="boxes", mat="wood", tint=0.55)
    fur.fridge(e, 6.6, False, 1.2)
    fur.fridge(e, 7.9, True, 1.2)
    crate(i, 7, -8.2, 1.2)
    crate(i, 5.6, -8.4, 1.0)
    barrel(i, -17.6, 8.8)
    barrel(i, -16.6, 8.9)
    for x, z in ((-15.6, 0), (-10, 0), (-3, 0), (-3, -7), (-3, 7), (6, 0.4)):
        i.tube((x, room.h, z), (x, room.h - 1.2, z), 0.025, "steel", 0.4, 3, caps=False)
        lantern(i, x, room.h - 1.2, z, 9, 0.95, 0.9)
    for x, z, yaw, pose in ((-4.6, 1.6, 0.4, 1), (-1.6, -4.2, 2.2, 0), (-14.6, -0.2, 1.5, 0), (4.4, 0.4, 0.9, 1)):
        i.body(x, z, yaw, pose)
    i.mark("smear", -4.4, 3.6, 1.4, 5.5, 0.1)
    i.mark("pool", -1.6, -4.0, 2.2)
    i.mark("pool", -14.6, 0, 2)
    i.mark("rubbish", 0, 3, 3)
    i.mark("rubbish", -12, 5, 3)


def stall(name, w, cloth, seed, wares=fruit, mat="awning"):
    """Two counters under striped cloth, held by timber."""
    m = new(name, edge=3)
    x = w / 2
    for a in (-1, 1):
        for z, h in ((-1.6, 3.4), (1.6, 2.7)):
            m.box(a * x - 0.09, a * x + 0.09, 0, h, z - 0.09, z + 0.09, "wood", 0.62)
            m.solid(a * x - 0.12, a * x + 0.12, 0, h, z - 0.12, z + 0.12)
    m.tube((-x, 3.4, -1.6), (x, 3.4, -1.6), 0.08, "wood", 0.6)
    m.on("s", 0, -1.75).awning(0, w + 0.8, 3.55, 3.9, 0.95, mat, cloth)
    m.box(-x + 0.2, x - 0.2, 0, 0.9, 0.7, 1.5, "wood", 0.8, ch=0.03, solid=True)
    m.box(-x + 0.1, x - 0.1, 0.9, 1.0, 0.6, 1.6, "wood", 1.0, bottom=True)
    wares(m, -x + 0.3, x - 0.3, 1.1, 1.0, seed)
    m.box(-x + 0.1, x - 0.1, 0, 2.2, -1.62, -1.5, "wood", 0.55, solid=True)
    for v in (0.9, 1.6):
        m.box(-x + 0.3, x - 0.3, v, v + 0.06, -1.5, -1.05, "wood", 0.75, bottom=True)
        for k in range(round(w / 0.7)):
            a = -x + 0.45 + k * 0.7
            if (k * 3 + seed) % 5:
                m.box(a, a + 0.42, v + 0.06, v + 0.28 + (k % 3) * 0.05, -1.45, -1.12, "cloth", ((0.6, 0.46, 0.3), (0.5, 0.24, 0.2), (0.4, 0.44, 0.34))[(k + seed) % 3])
    crate(m, x + 0.7, -0.8, 0.9)
    barrel(m, -x - 0.6, 0.9)
    m.tube((0, 3.1, 0.4), (0, 2.75, 0.4), 0.02, "steel", 0.4, 3, caps=False)
    lantern(m, 0, 2.7, 0.4, 10, 1.1, 1.8)
    m.mark("rubbish", 0.4, 2.6, 2.4)


def tent():
    """The long grey canopy of the reference: a covered square one fights in."""
    m = new("market-tent", edge=3)
    for x in (-8, 0, 8):
        for z in (-5, 5):
            m.box(x - 0.14, x + 0.14, 0, 3.6, z - 0.14, z + 0.14, "wood", 0.6, solid=True)
        m.tube((x, 3.6, -5), (x, 3.6, 5), 0.1, "wood", 0.55)
        m.tube((x, 3.6, 0), (x, 5.4, 0), 0.1, "wood", 0.55)
    for z in (-5, 5):
        m.tube((-8, 3.6, z), (8, 3.6, z), 0.1, "wood", 0.55)
    m.gable(-8, 8, -5, 5, 3.7, 2, "cloth", (0.5, 0.5, 0.53), over=0.7, thick=0.08)
    for x0, z0 in ((-6.5, -3.2), (2.5, -3.2), (-6, 2.4), (1.5, 2.6)):
        m.box(x0, x0 + 4, 0, 0.85, z0, z0 + 1, "wood", 0.75, ch=0.03, solid=True)
        m.box(x0 - 0.1, x0 + 4.1, 0.85, 0.95, z0 - 0.1, z0 + 1.1, "wood", 1, bottom=True)
        goods(m, x0 + 0.1, x0 + 4, z0 + 0.5, 0.95, int(x0 * 3 + z0 * 7))
    for x in (-4, 4):
        lantern(m, x, 3.4, 0, 13, 1.1, 2)
    crate(m, 7, 1, 1.2)
    crate(m, 6.6, -0.4, 1.0)


def fountain():
    m = new("fountain", edge=2.5)
    for r, y, h in ((7.4, -0.3, 0.55), (6.7, 0.25, 0.3)):
        m.lathe(0, 0, [(r, y), (r, y + h - 0.08), (r - 0.1, y + h), (0, y + h)], 16, "trim", 0.85)
    m.lathe(0, 0, [(5.6, 0.5), (5.6, 1.35), (5.75, 1.4), (5.75, 1.62), (5.0, 1.62), (5.0, 0.7)], 16, "trim", 1.0)
    m.lathe(0, 0, [(5.05, 1.22), (0, 1.22)], 16, "pool")
    m.lathe(0, 0, [(2.3, 0.6), (2.1, 2.2), (2.5, 2.4), (2.5, 2.7), (1.5, 2.75), (1.3, 5.2), (1.75, 5.4), (1.75, 5.8), (0, 5.8)], 8, "stone", 0.95)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        x, z = math.cos(a), math.sin(a)
        m.tube((x * 1.3, 3.6, z * 1.3), (x * 2.1, 3.6, z * 2.1), 0.18, "gold", 1, 6)
        for k in range(5):
            p = [(x * (2.1 + 0.36 * t), 3.6 - 0.095 * t * t, z * (2.1 + 0.36 * t)) for t in (k, k + 1)]
            m.tube(p[0], p[1], 0.11, "pool", 1.6, 5)
        m.light(x * 4.6, 2, z * 4.6, 9, 0.7, 0)
    statue(m, 0, 0, 5.8, 1.25)
    for x0, x1, z0, z1 in ((-5.75, 5.75, -2.6, 2.6), (-2.6, 2.6, -5.75, 5.75), (-4.4, 4.4, -4.4, 4.4)):
        m.solid(x0, x1, -1, 1.62, z0, z1)
    m.solid(-2, 2, 1, 11, -2, 2)
    for a in range(4):
        s = m.on("senw"[a], *((0, 5.75), (5.75, 0), (0, -5.75), (-5.75, 0))[a])
        s.drawing(CROWN, 0, 0.72, 0.075, d=0.0, thick=0.08)


def cart():
    m = new("cart", edge=3)
    m.box(-1.5, 1.5, 0.8, 0.95, -0.9, 0.9, "wood", 0.8, bottom=True)
    for z in (-0.9, 0.82):
        m.box(-1.5, 1.5, 0.95, 1.45, z, z + 0.08, "wood", 0.7)
    m.box(-1.5, -1.42, 0.95, 1.45, -0.9, 0.9, "wood", 0.7)
    for z in (-1.05, 1.05):
        for i in range(10):
            a, b = (i / 10 * math.tau, (i + 1) / 10 * math.tau)
            m.tube((0.2 + math.cos(a) * 0.68, 0.7 + math.sin(a) * 0.68, z), (0.2 + math.cos(b) * 0.68, 0.7 + math.sin(b) * 0.68, z), 0.075, "wood", 0.5)
            if i % 2:
                m.tube((0.2, 0.7, z), (0.2 + math.cos(a) * 0.66, 0.7 + math.sin(a) * 0.66, z), 0.045, "wood", 0.6)
    for z in (-0.6, 0.6):
        m.tube((1.4, 0.85, z), (3.2, 0.35, z), 0.06, "wood", 0.6)
    for x, z, s in ((-0.9, -0.3, 0.42), (-0.2, 0.3, 0.46), (0.6, -0.2, 0.4), (-0.4, -0.35, 0.36)):
        m.lathe(x, z, [(s * 0.7, 0.95), (s, 1.2), (s * 0.8, 1.5), (0.1, 1.68), (0.14, 1.78), (0, 1.78)], 7, "cloth", (0.6, 0.5, 0.34))
    m.solid(-1.5, 1.6, 0, 1.7, -1.1, 1.1)


def bench():
    m = new("bench", edge=3)
    for x in (-1, 1):
        m.box(x - 0.12, x + 0.12, 0, 0.45, -0.25, 0.25, "trim", 0.8, ch=0.04)
    for z in (-0.2, 0.02):
        m.box(-1.3, 1.3, 0.45, 0.53, z, z + 0.2, "wood", 0.95, bottom=True)
    m.box(-1.3, 1.3, 0.75, 1.0, -0.3, -0.24, "wood", 0.95, bottom=True)
    for x in (-1, 1):
        m.box(x - 0.05, x + 0.05, 0.5, 1.0, -0.36, -0.29, "steel", 0.4)
    m.solid(-1.3, 1.3, 0, 0.9, -0.35, 0.25)


def planter():
    m = new("planter", edge=3)
    m.box(-1.6, 1.6, -0.2, 0.7, -0.7, 0.7, "trim", 0.8, ch=0.08)
    m.box(-1.4, 1.4, 0.6, 0.72, -0.5, 0.5, "wood", 0.4)
    for x, z, r in ((-0.9, 0, 0.55), (0, 0.1, 0.66), (0.9, -0.05, 0.52)):
        m.lathe(x, z, [(r * 0.6, 0.66), (r, 0.95), (r * 0.8, 1.35), (0, 1.55)], 7, "hedge", 1.1)
        m.lathe(x + 0.2, z + r * 0.5, [(0, 1.0), (0.12, 1.1), (0, 1.22)], 5, "cloth", RED)
    m.solid(-1.6, 1.6, 0, 1.2, -0.7, 0.7)


def supplies():
    m = new("supplies", edge=3)
    crate(m, 0, 0, 1.5)
    crate(m, 1.6, 0.2, 1.2)
    crate(m, 0.7, 0.1, 1.1, 1.5, tint=0.8)
    crate(m, -1.4, 0.3, 1.0, tint=0.75)
    barrel(m, 0.2, 1.4)
    barrel(m, 1.2, 1.35, tint=0.65)
    for x, z in ((-1.3, 1.3), (-0.8, 1.6)):
        m.lathe(x, z, [(0.3, 0), (0.42, 0.25), (0.34, 0.6), (0.08, 0.74), (0.12, 0.84), (0, 0.84)], 7, "cloth", (0.62, 0.52, 0.36))
    m.solid(-1.7, -0.5, 0, 0.7, 1.0, 1.9)


def spilt(m, r, x0, x1, z0, z1, n, tint):
    for _ in range(n):
        x, z = r.uniform(x0, x1), r.uniform(z0, z1)
        m.lathe(x, z, [(0.05, 0.02), (0.1, 0.09), (0.05, 0.17), (0, 0.18)], 5, "cloth", tint)


def basket(m, x, z, tint=(0.62, 0.46, 0.26)):
    m.lathe(x, z, [(0.2, 0), (0.28, 0.28), (0.25, 0.28), (0, 0.08)], 8, "wood", tint)


def remains():
    """Those the crowd left behind: merchants, buyers. Nothing here stops a body."""
    r = random.Random(17)
    m = new("dead-merchant", edge=3)
    m.body(0, 0, 0.6, 0)
    m.mark("pool", 0.1, 0.1, 2.2)
    m.mark("smear", 0.9, 2.2, 1.2, 3.6, 0.4)
    basket(m, 1.2, -0.4)
    spilt(m, r, 0.6, 2.2, -1.2, 0.6, 9, (0.78, 0.5, 0.16))
    m = new("dead-crowd", edge=3)
    for x, z, yaw, pose in ((-1.4, 0.3, 0.4, 1), (0.6, -0.5, 1.9, 0), (1.6, 1.2, 3.4, 1), (-0.4, 1.9, 5.0, 0)):
        m.body(x, z, yaw, pose)
        m.mark("pool", x + 0.2, z, 1.9)
    m.mark("smear", -2.4, -1.4, 1.3, 4.4, 0.9)
    basket(m, 2.4, -0.8)
    spilt(m, r, -2.4, 2.4, -1.6, 2.6, 8, (0.62, 0.16, 0.12))


def cart_over():
    """Tipped on its side with its load when the horse bolted."""
    m = new("cart-over", edge=3)
    m.box(-1.6, 1.6, 0, 1.85, 0.35, 0.5, "wood", 0.72, bottom=True)
    for y0, y1 in ((0, 0.1), (1.75, 1.85)):
        m.box(-1.6, 1.6, y0, y1, -0.15, 0.35, "wood", 0.55, bottom=True)
    m.box(-1.6, -1.48, 0.1, 1.75, -0.15, 0.35, "wood", 0.55)
    ring = [(math.cos(k / 10 * math.tau) * 0.68, math.sin(k / 10 * math.tau) * 0.68) for k in range(10)]
    # Both wheels on their axle, one in the air.
    m.tube((0.2, 0.1, 0.72), (0.2, 1.95, 0.72), 0.07, "wood", 0.5, 5)
    for y in (0.12, 1.9):
        for k, (a, b) in enumerate(ring):
            c, d = ring[(k + 1) % 10]
            m.tube((0.2 + a, y, 1.0 + b), (0.2 + c, y, 1.0 + d), 0.07, "wood", 0.45, caps=False)
            if k % 2:
                m.tube((0.2, y, 1.0), (0.2 + a, y, 1.0 + b), 0.045, "wood", 0.6, caps=False)
    r = random.Random(6)
    for x, z, s in ((-1.0, -0.7, 0.42), (0.2, -1.1, 0.46), (1.1, -0.6, 0.4), (0.6, -1.9, 0.36)):
        m.lathe(x, z, [(s * 0.8, 0), (s, 0.22), (s * 0.7, 0.42), (0, 0.5)], 7, "cloth", (0.6, 0.5, 0.34))
    spilt(m, r, -2.2, 2.2, -3.0, -0.8, 14, (0.74, 0.5, 0.18))
    m.solid(-1.65, 1.65, 0, 1.85, -0.2, 1.65)


def blockade():
    """What the guard piled across a street: tables on edge, barrels, crates. A horde passes on either side."""
    m = new("market-barricade", edge=3)
    for x0, x1, h, z, t in ((-3.2, -1.2, 1.2, 0.1, 0.7), (-1.1, 0.9, 1.0, -0.1, 0.55), (1.0, 3.0, 1.25, 0.15, 0.65)):
        m.box(x0, x1, 0, h, z - 0.05, z + 0.05, "wood", t)
        for a in (x0 + 0.15, x1 - 0.25):
            m.box(a, a + 0.1, 0.12, 0.22, z - 0.8, z - 0.05, "wood", 0.5, bottom=True)
            m.box(a, a + 0.1, h - 0.22, h - 0.12, z - 0.8, z - 0.05, "wood", 0.5, bottom=True)
    barrel(m, -3.6, -0.3, solid=False)
    barrel(m, 3.5, -0.3, solid=False)
    for x in (-2.2, 0, 2.1):
        m.tube((x - 0.5, 0, 1.1), (x + 0.3, 1.5, 0.2), 0.07, "wood", 0.6)
    m.solid(-4.0, 3.9, 0, 1.25, -0.75, 0.6)
    m.mark("smear", 1.2, 2.2, 1.4, 4)
    m.mark("shards", -1, 1.8, 1.8)
    m.body(1.3, 2.2, 0.3, 1)


def yard():
    """What stands behind the houses."""
    m = new("woodpile", edge=3)
    for k in range(3):
        for q in range(9 - k):
            x = -1.6 + q * 0.4 + k * 0.2
            m.extrude("z", -0.55, 0.55, [(x + math.cos(a * math.tau / 6) * 0.2, 0.2 + k * 0.35 + math.sin(a * math.tau / 6) * 0.2) for a in range(6)], "wood", 0.5 + (q * 3 + k) % 4 * 0.08)
    m.lathe(2.4, 0.2, [(0.34, 0), (0.32, 0.5), (0, 0.5)], 8, "wood", 0.7)
    m.box(2.3, 2.36, 0.5, 1.2, 0.17, 0.23, "wood", 0.5)
    m.solid(-1.85, 1.85, 0, 1.1, -0.55, 0.55)
    m.solid(2.06, 2.74, 0, 0.5, -0.14, 0.54)
    m = new("garden", edge=4)
    m.box(-4.4, 4.4, -0.2, 0.12, -2.9, 2.9, "wood", 0.32)
    for x in (-4.5, -2.25, 0, 2.25, 4.5):
        for z in (-3, 3):
            m.box(x - 0.06, x + 0.06, 0, 0.95, z - 0.06, z + 0.06, "wood", 0.6)
    for z in (-3, 3):
        for y in (0.35, 0.7):
            m.box(-4.5, 4.5, y, y + 0.1, z - 0.03, z + 0.03, "wood", 0.75, bottom=True)
        m.solid(-4.5, 4.5, 0, 0.95, z - 0.08, z + 0.08)
    for k in range(4):
        for q in range(8):
            if (k * 5 + q * 3) % 7 == 2 or (q == 6 and k == 2):
                continue
            x, z = -3.8 + q * 1.08, -2.1 + k * 1.4
            m.lathe(x, z, [(0.1, 0.1), (0.24, 0.22), (0.16, 0.4), (0, 0.44)], 6, "hedge", (1.1, 1.3, 0.8) if k % 2 else (1.3, 0.8, 0.5))
    # The scarecrow still does its work.
    m.box(3.0, 3.08, 0, 1.6, 0.6, 0.68, "wood", 0.5)
    m.box(2.5, 3.6, 1.35, 1.42, 0.6, 0.68, "wood", 0.5, bottom=True)
    m.box(2.75, 3.33, 0.8, 1.5, 0.52, 0.76, "cloth", (0.5, 0.36, 0.24), ch=0.06, bottom=True)
    m.lathe(3.04, 0.64, [(0.14, 1.5), (0.19, 1.65), (0.1, 1.85), (0, 1.87)], 7, "cloth", (0.76, 0.66, 0.42))


def halles():
    """A roof of slates on oak posts: the old market, open on all sides."""
    m = new("market-halles", edge=4)
    for x in (-4.5, 4.5):
        for z in (-10, -5, 0, 5, 10):
            m.box(x - 0.22, x + 0.22, 0, 3.7, z - 0.22, z + 0.22, "timber", 1.0, solid=True)
            m.box(x - 0.34, x + 0.34, 0, 0.45, z - 0.34, z + 0.34, "stone", 0.85, ch=0.05)
            m.tube((x, 2.6, z), (x + (-1.1 if x > 0 else 1.1), 3.6, z), 0.09, "timber", 0.9, caps=False)
            for e in (-1, 1):
                if abs(z + e) < 10:
                    m.tube((x, 2.6, z), (x, 3.7, z + e), 0.09, "timber", 0.9, caps=False)
        m.box(x - 0.18, x + 0.18, 3.7, 4.0, -10.4, 10.4, "timber", 0.9, bottom=True)
    for z in (-10, -5, 0, 5, 10):
        m.box(-4.7, 4.7, 3.6, 3.88, z - 0.14, z + 0.14, "timber", 0.85, bottom=True)
        m.tube((0, 3.9, z), (0, 7.6, z), 0.12, "timber", 0.8, caps=False)
    m.gable(-4.7, 4.7, -10.4, 10.4, 4.0, 3.9, axis="z", over=0.7, thick=0.25)
    # Two files of tables, a wide aisle between them.
    for k, (s, z) in enumerate(((-1, -7.5), (-1, -2.4), (-1, 2.6), (1, -7.4), (1, 2.5), (1, 7.5))):
        a, b = (-4.0, -3.1) if s < 0 else (3.1, 4.0)
        m.box(a, b, 0, 0.85, z - 1.7, z + 1.7, "wood", 0.72, solid=True)
        m.box(a - 0.08, b + 0.08, 0.85, 0.93, z - 1.8, z + 1.8, "wood", 0.95, bottom=True)
        for q in range(7):
            t = z - 1.65 + q * 0.48
            tint = ((0.72, 0.2, 0.14), (0.8, 0.56, 0.18), (0.4, 0.5, 0.24), (0.74, 0.52, 0.28))[(k + q // 3) % 4]
            m.box(a + 0.1, b - 0.1, 0.93, 1.05, t, t + 0.4, "wood", 0.7)
            for c in (0.28, 0.6):
                m.lathe(a + c, t + 0.2, [(0.08, 1.03), (0.13, 1.1), (0.08, 1.2), (0, 1.22)], 5, "cloth", tint)
    # One table went over with all it held.
    m.box(3.0, 3.1, 0, 0.9, -3.8, -0.9, "wood", 0.8, solid=True)
    spilt(m, random.Random(3), 1.2, 2.9, -3.8, -0.8, 16, (0.72, 0.2, 0.14))
    for z in (-7.5, 0, 7.5):
        m.tube((0, 7.4 if z else 3.6, z), (0, 3.2, z), 0.02, "steel", 0.4, 3, caps=False)
        lantern(m, 0, 3.2, z, 11, 1.1, 1.6)
    m.body(1.6, -0.2, 0.5, 1)
    m.body(-1.7, 5.2, 2.4, 0)
    m.mark("pool", 1.7, -0.2, 2)
    m.mark("smear", -1.6, 3.6, 1.3, 4.4, 0.1)
    m.mark("rubbish", 0.6, -5.6, 3)


def build():
    hall()
    halles()
    market_rooms.build()
    ochre, green, blue = (0.72, 0.52, 0.22), (0.34, 0.46, 0.34), (0.3, 0.4, 0.55)
    stall("stall-red", 4.6, 1.0, 3)
    stall("stall-long", 6.4, 1.0, 11, pots)
    stall("stall-fish", 5.0, blue, 6, fish, "cloth")
    stall("stall-cloth", 5.4, ochre, 8, cloths, "cloth")
    stall("stall-green", 4.6, green, 5, fruit, "cloth")
    tent()
    fountain()
    cart()
    cart_over()
    bench()
    planter()
    supplies()
    remains()
    blockade()
    yard()
