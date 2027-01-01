"""Sector 1, the trades and the homes: what each house of the market holds."""
import math
import random

import furniture as u
from common import RED, barrel, block, crate, lantern
from kit import CROWN, Model
from rooms import BROKEN, KICKED, OPEN, SHUT, WHOLE, door, shell, way, window
from timbered import GROUND, STONE, chimney, hang, house

OAK, DARK = 0.7, 0.45
BREAD, MEAT = (0.74, 0.5, 0.24), (0.6, 0.17, 0.15)


def hearth(f, u0, w=2.0, size=0.6):
    """A fireplace against the wall, its hood up to the ceiling."""
    f.box(u0 - w / 2, u0 + w / 2, 0, 0.18, 0, 1.0, "stone", 0.7)
    for s in (-1, 1):
        f.box(u0 + s * w / 2, u0 + s * (w / 2 - 0.3), 0, 1.3, 0, 0.85, "stone", 0.85)
    f.box(u0 - w / 2 - 0.1, u0 + w / 2 + 0.1, 1.3, 1.5, 0, 0.98, "timber", 0.8, bottom=True)
    f.box(u0 - w * 0.36, u0 + w * 0.36, 1.5, GROUND - 0.05, 0, 0.6, "stone", 0.8)
    f.quad(u0 - w / 2 + 0.3, u0 + w / 2 - 0.3, 0.18, 1.3, 0.03, "dark")
    for d in (0.3, 0.55):
        f.m.tube(f.at(u0 - 0.4, 0.25, d), f.at(u0 + 0.4, 0.25, d), 0.08, "wood", 0.3, 5)
    x, _, z = f.at(u0, 0, 0.45)
    f.m.fire(x, 0.28, z, size)
    solid(f, u0 - w / 2, u0 + w / 2, 0, 1.0, GROUND)


def solid(f, u0, u1, d0, d1, h, y=0):
    a, b = f.at(u0, 0, d0), f.at(u1, 0, d1)
    f.m.solid(a[0], b[0], y, h, a[2], b[2])


def kegs(f, u0, n=3):
    """Barrels lying in their cradle, taps outward."""
    f.box(u0 - n * 0.45, u0 + n * 0.45, 0, 0.25, 0.05, 1.1, "wood", DARK)
    for k in range(n):
        c = u0 + (k - (n - 1) / 2) * 0.9
        ring = [(c + math.cos((q + 0.5) / 10 * math.tau) * 0.42, 0.66 + math.sin((q + 0.5) / 10 * math.tau) * 0.42) for q in range(10)]
        for (a, b), (e, g) in zip(ring, ring[1:] + ring[:1]):
            f.m.face([f.at(a, b, 0.1), f.at(e, g, 0.1), f.at(e, g, 1.15), f.at(a, b, 1.15)], "wood", OAK, away=f.at(c, 0.66, 0.6))
        f.m.face([f.at(a, b, 1.15) for a, b in ring], "wood", 0.55, away=f.at(c, 0.66, 0))
        f.box(c - 0.04, c + 0.04, 0.42, 0.5, 1.15, 1.3, "gold", 0.8, bottom=True)
    solid(f, u0 - n * 0.45, u0 + n * 0.45, 0, 1.2, 1.1)


def stairs(f, u0, up=1):
    """The way up, jammed by a wardrobe: the last who passed did not want to be followed."""
    for k in range(9):
        a = u0 + up * k * 0.27
        f.box(a, a + up * 0.27, 0, 0.3 + k * 0.32, 0, 1.0, "wood", OAK if k % 2 else OAK * 0.9)
    a = u0 + up * 0.7
    f.box(a, a + up * 0.8, 1.0, 2.75, 0.06, 0.94, "wood", 0.42, ch=0.03, bottom=True)
    f.box(a + up * 0.05, a + up * 0.12, 1.1, 2.65, 0.94, 0.97, "gold", 0.6)
    solid(f, u0, u0 + up * 2.43, 0, 1.0, 2.9)


def sacks(m, x, z, n=3, tint=(0.62, 0.52, 0.36)):
    for k in range(n):
        a, b = x + (k % 2) * 0.62, z + (k // 2) * 0.55 + (k % 2) * 0.12
        m.lathe(a, b, [(0.26, 0), (0.36, 0.22), (0.28, 0.55), (0.08, 0.68), (0.12, 0.78), (0, 0.78)], 7, "cloth", tint)
    m.solid(x - 0.35, x + 0.95 if n > 1 else x + 0.35, 0, 0.7, z - 0.35, z + 0.35 + (n - 1) // 2 * 0.55)


def loaves(f, u0, u1, y, d, tint=BREAD, step=0.34):
    a = u0
    while a < u1 - 0.2:
        f.box(a, a + step - 0.08, y, y + 0.13, d - 0.13, d + 0.13, "cloth", tint, ch=0.05)
        a += step


def dummy(m, x, z, robe, head="wood", metal=False):
    """A tailor's dummy, or the armour on its stand."""
    mat = "steel" if metal else "cloth"
    m.lathe(x, z, [(0.28, 0), (0.22, 0.05), (0.04, 0.08), (0.04, 0.6)], 7, "wood", DARK)
    m.lathe(x, z, [(0.3, 0.55), (0.2, 1.0), (0.27, 1.35), (0.12, 1.5), (0.06, 1.55)], 8, mat, robe)
    m.lathe(x, z, [(0.05, 1.54), (0.14, 1.65), (0.13, 1.82), (0, 1.9)], 7, "steel" if metal else head, robe if metal else 0.8)
    m.solid(x - 0.28, x + 0.28, 0, 1.8, z - 0.28, z + 0.28)


def tavern():
    m, i, hall, rear = house("shop-tavern", 15, 11, "TAVERNE", 1, floors=1, front=[window(-4.9, 3.4, 1.5, 0.95, WHOLE), door(-1.4, 1.7, 2.4, OPEN), window(3.6, 5.2, 1.5, 0.95, BROKEN)], back=[door(-4.4, 1.4, 2.3, OPEN), window(3, 1.4, 1.1, 1.2)], split=0.6, ways=((-5.0, 1.5), (2.4, 1.6)), awning=True, inner="timber", inner_tint=1.1)
    # The corner turret and its slate cap, corbelled out of the wall.
    m.box(-7.9, -4.3, GROUND + 2.9, GROUND + 7.6, -5.9, -2.3, "stone", 0.86, ch=0.2, bottom=True)
    m.spire(-7.9, -4.3, -5.9, -2.3, GROUND + 7.6, 4.2)
    for facing, x, z in (("w", -7.9, -4.1), ("n", -6.1, -5.9), ("s", -6.1, -2.3)):
        m.on(facing, x, z).window(0, GROUND + 5.2, 1, 1.5, 2)
    w, e = hall.on("w"), hall.on("e")
    u.counter(w, 0.4, 1.7, 3.8, 1.1, tint=DARK, top="wood")
    u.shelf(w, 0.2, 3.6, 2.3, seed=6, rows=5, depth=0.3, mat="wood", tint=0.5, full=0.85)
    for k in range(4):
        u.stool(w, -1.1 + k * 1.0, 2.45, 0.5)
    u.pot(w, 1.6, 1.7, 1.1)
    hearth(e, -1.2, 2.2, 0.7)
    for k, (x, z) in enumerate(((0.6, 2.2), (3.6, 0.6), (4.2, 3.7))):
        f = hall.at("s", x, z)
        u.table(f, 0, 0, 1.5, 0.85, tint=0.6)
        u.plates(f, 0, 0, n=2)
        for a in (-0.4, 0.45):
            (u.fallen if (k + (a > 0)) % 3 == 1 else u.chair)(f, a, 0.75, **({} if (k + (a > 0)) % 3 == 1 else {"back": 1}))
    n = rear.on("n")
    kegs(n, -1.6, 3)
    u.kitchen(n, 5.1, 3.0, 2)
    stairs(rear.on("s"), -6.6, 1)
    u.box_pile(rear.on("w"), 0.6, 0.8, 3)
    i.body(1.9, 3.6, 0.8, 0)
    i.body(3.4, rear.z + 0.5, 1.9, 1)
    i.mark("pool", 1.9, 3.4, 2.0)
    i.mark("smear", 0.3, 0.8, 1.2, 4, 0.3)
    i.mark("shards", 4, 4.6, 2.2)
    hang(i, 0, 1.8, hall.h)
    hang(i, 4.2, 2.2, hall.h)
    hang(i, 1.4, rear.z, hall.h, 7, 0.7)


def forge():
    m, i, hall, rear = house("shop-forge", 13, 10, "FORGE", 2, floors=1, front=[way(-2.6, 5.2, 2.7), window(3.9, 2.8, 1.4, 1.0, WHOLE)], back=[door(-4, 1.4, 2.3, SHUT, 1), window(3, 1.3, 1.1, 1.2)], split=0.68, ways=((-4.2, 1.6),), floor="stone", floor_tint=0.55, inner="stone", inner_tint=0.75, tint=(0.86, 0.76, 0.62))
    n = hall.on("n")
    # The forge itself: a bed of coals under its hood.
    n.box(0.2, 3.6, 0, 0.85, 0, 1.7, "brick", 0.75, solid=True)
    n.box(0.5, 3.3, 0.85, 0.9, 0.25, 1.45, "flicker", 0.35)
    n.box(0.1, 3.7, 1.9, 2.15, 0, 1.75, "steel", 0.4, bottom=True)
    n.box(1.0, 2.8, 2.15, GROUND - 0.03, 0, 1.2, "brick", 0.7)
    for a in (0.18, 3.5):
        n.box(a, a + 0.12, 0.85, 1.9, 1.55, 1.67, "steel", 0.4)
    i.fire(1.9, 0.9, hall.z0 + 0.8, 0.8)
    # Bellows, anvil, trough.
    i.extrude("z", hall.z0 + 0.3, hall.z0 + 1.2, [(3.9, 0.7), (5.4, 0.45), (5.5, 1.15), (3.9, 0.95)], "wood", 0.55)
    i.solid(3.8, 5.5, 0, 1.1, hall.z0 + 0.2, hall.z0 + 1.3)
    for a in (4.1, 5.2):
        i.box(a, a + 0.12, 0, 0.6, hall.z0 + 0.65, hall.z0 + 0.8, "wood", DARK)
    i.lathe(1.4, 1.6, [(0.36, 0), (0.33, 0.52), (0, 0.52)], 9, "wood", 0.55)
    i.box(1.15, 1.65, 0.52, 0.62, 1.42, 1.78, "steel", 0.4)
    i.box(1.25, 1.55, 0.62, 0.78, 1.48, 1.72, "steel", 0.4)
    i.box(1.0, 1.85, 0.78, 0.98, 1.42, 1.78, "steel", 0.55, bottom=True)
    i.tube((1.85, 0.9, 1.6), (2.2, 0.93, 1.6), 0.07, "steel", 0.55, 5)
    i.box(1.2, 1.6, 0.98, 1.03, 1.5, 1.58, "flame", 0.5)
    i.solid(0.95, 1.95, 0, 0.98, 1.25, 1.95)
    e, w = hall.on("e"), hall.on("w")
    e.box(0.4, 2.6, 0, 0.6, 0.1, 0.8, "wood", 0.5, solid=True)
    e.box(0.48, 2.52, 0.6, 0.605, 0.18, 0.72, "pool")
    u.table(w, 0.4, 0.5, 2.6, 0.8, 0.9)
    r = random.Random(5)
    w.box(-0.9, 1.7, 1.3, 2.2, 0, 0.06, "wood", DARK, bottom=True)
    for k in range(9):
        a = -0.75 + k * 0.28
        w.box(a, a + 0.05, 1.45, 1.75 + r.random() * 0.3, 0.06, 0.1, "steel", 0.6)
        w.box(a - 0.05, a + 0.1, 1.4, 1.5, 0.06, 0.12, "steel", 0.4)
    swords(w, -2.3, 3)
    f = rear.on("n")
    for k in range(3):
        i.lathe(1 + k * 1.3, rear.z0 + 1.1, [(0.9, 0), (0.55, 0.45), (0, 0.7)], 8, "rubber", 0.4)
    i.solid(0.3, 4.4, 0, 0.6, rear.z0 + 0.4, rear.z0 + 1.8)
    u.shelf(f, -1.6, 1.8, 1.8, seed=3, kind="boxes", mat="wood")
    crate(i, 5.5, rear.z, 0.9)
    i.mark("soot", 1.8, 1.0, 5)
    i.mark("smear", -2.6, 2.6, 1.3, 4)
    i.body(-3.2, 0.9, 0.3, 1)
    hang(i, -2.6, 2.4, hall.h)
    hang(i, 0, rear.z, hall.h, 6, 0.6)
    chimney(m, 1.9, -1.9, GROUND, GROUND + 9.6, 0.9)


def swords(f, u0, n=5):
    """Blades upright in a rack."""
    f.box(u0 - n * 0.16 - 0.1, u0 + n * 0.16 + 0.1, 0.3, 0.42, 0, 0.4, "wood", DARK, bottom=True)
    f.box(u0 - n * 0.16 - 0.1, u0 + n * 0.16 + 0.1, 1.0, 1.1, 0, 0.3, "wood", DARK, bottom=True)
    for k in range(n):
        a = u0 + (k - (n - 1) / 2) * 0.32
        f.box(a - 0.03, a + 0.03, 0.42, 1.35, 0.13, 0.16, "steel", 1.0)
        f.box(a - 0.1, a + 0.1, 1.35, 1.41, 0.11, 0.18, "gold", 0.9, bottom=True)
        f.box(a - 0.025, a + 0.025, 1.41, 1.62, 0.12, 0.17, "wood", 0.4)
    solid(f, u0 - n * 0.16 - 0.1, u0 + n * 0.16 + 0.1, 0, 0.4, 1.4)


def shield(f, u0, y, tint):
    p = [(u0 - 0.36, y + 0.4), (u0 - 0.36, y - 0.05), (u0, y - 0.5), (u0 + 0.36, y - 0.05), (u0 + 0.36, y + 0.4)]
    f.m.face([f.at(a, b, 0.08) for a, b in p], "panel", tint, away=f.at(u0, y, -1))
    for (a, b), (c, e) in zip(p, p[1:] + p[:1]):
        f.m.tube(f.at(a, b, 0.07), f.at(c, e, 0.07), 0.035, "steel", 0.8, 4, caps=False)
    f.drawing(CROWN, u0, y - 0.08, 0.04, d=0.08, thick=0.03)


def armoury():
    m = Model("shop-armoury")
    i = m.inner()
    front = [window(-5.6, 3.4, 1.4, 1.05, BROKEN), door(-1.6, 1.8, 2.5, OPEN, 1), window(3.8, 5.4, 1.4, 1.05, WHOLE)]
    room = shell(m, -8, 8, -5.5, 5.5, GROUND, "stone", STONE, {"s": front, "n": [door(5, 1.4, 2.3, SHUT, 1)]}, "timber", 1.1, "planks", 0.75, inside=i)
    block(m, -8, 8, -5.5, 5.5, 4.4, "stone", (0.92, 0.86, 0.78), y=GROUND, foot=None)
    m.battlements(-8.1, 8.1, -5.6, 5.6, GROUND + 5.5, h=0.9, size=1.0, d=0.6)
    f = m.on("s", 0, 5.5)
    f.box(-7.6, 7.6, GROUND + 0.1, GROUND + 0.95, 0, 0.2, "wood", 0.45, bottom=True)
    f.text("ARMURERIE", 0, GROUND + 0.22, 0.12, d=0.2)
    for a in (-6, -2, 2, 6):
        for g in (f, m.on("n", 0, -5.5)):
            g.window(a, GROUND + 1.7, 1.2, 1.6, (int(a) * 3) % 16)
    f.banner(-4, GROUND + 4, 0.2, 0.26)
    f.banner(4, GROUND + 4, 0.2, 0.26)
    for k in (-5.6, 3.8):
        f.awning(k, 4 if k < 0 else 6, 3.05, 1.7, 0.6)
    for a in (-7.6, 0, 7.6):
        f.box(a - 0.04, a + 0.04, 2.74, 2.8, 0, 0.42, "steel", 0.4, bottom=True)
        lantern(m, a, 2.68, 5.86, 9, 0.95, 1.8)
    rear, hall = room.split("z", -1.4, ((-5.4, 1.6),), "timber", 1.1)
    n, w, e = hall.on("n"), hall.on("w"), hall.on("e")
    u.counter(n, 1.6, 1.8, 6.4, 1.05, tint=DARK, top="wood")
    u.till(n, 3.8, 1.8, 1.05)
    u.gunrack(n, 0.2, 3.0, missing=(1, 2, 6, 7, 8))
    swords(n, 4.6, 7)
    for k in range(4):
        shield(w, -2.2 + k * 1.1, 1.8, RED if k % 2 else (0.25, 0.32, 0.46))
        shield(e, -2.2 + k * 1.1, 1.8, (0.25, 0.32, 0.46) if k % 2 else RED)
    for x, z in ((6.6, 3.9), (6.6, 2.6), (4.4, 4.2)):
        dummy(i, x, z, 0.42, metal=True)
    u.table(hall.at("s", -4.8, 3.9), 0, 0, 2.6, 0.8, 0.85)
    hall.at("s", -4.8, 3.9).box(-0.9, 0.7, 0.85, 0.91, -0.1, 0.02, "steel", 0.9)
    g = rear.on("n")
    u.shelf(g, -5.4, 3.0, 2.2, seed=2, kind="ammo", full=0.5)
    u.shelf(g, -1.8, 3.0, 2.2, seed=7, kind="boxes", full=0.6)
    u.table(rear.at("s", 1.6, rear.z), 0, 0, 1.8, 0.8)
    u.bags(rear.at("n", 0.6, rear.z1 - 0.7), 0, 3, 2)
    i.mark("smear", -4.4, 1.2, 1.3, 5, 0.2)
    i.mark("pool", 1.4, rear.z + 0.8, 2)
    i.body(-3.4, 1.4, 0.5, 1)
    i.body(3.4, rear.z, 2.2, 0)
    hang(i, -4, 2, hall.h)
    hang(i, 3, 2.4, hall.h)
    hang(i, 0, rear.z, hall.h, 7, 0.7)


def bakery():
    m, i, hall, rear = house("shop-bakery", 11, 9, "BOULANGER", 5, front=[door(-3.6, 1.6, 2.4, KICKED), window(1.7, 5.6, 1.5, 0.95, BROKEN)], back=[door(3.9, 1.4, 2.3, OPEN), window(1.4, 1.2, 1.0, 1.4)], split=0.52, ways=((3.6, 1.6),), awning=True, tint=(1.0, 0.94, 0.84))
    s, n = hall.on("s"), hall.on("n")
    s.box(-4.4, 1.0, 0, 0.8, 0.05, 0.75, "wood", OAK, solid=True)
    loaves(s, -4.3, 0.9, 0.8, 0.25)
    loaves(s, -4.2, 0.8, 0.8, 0.55, (0.62, 0.38, 0.16), 0.5)
    u.counter(n, -0.6, 1.7, 5.0, tint=0.55, top="wood")
    u.till(n, 1.3, 1.7)
    loaves(n, -2.8, 0.6, 1.02, 1.7, BREAD, 0.45)
    n.box(-3.2, 2.0, 0.4, 2.2, 0, 0.05, "wood", DARK, solid=True)
    for v in (0.7, 1.25, 1.8):
        n.box(-3.2, 2.0, v - 0.05, v, 0, 0.42, "wood", 0.6, bottom=True)
        loaves(n, -3.1, 1.9, v, 0.22, BREAD if v > 1 else (0.6, 0.36, 0.16), 0.38 + v * 0.05)
    # The oven, a brick dome with its mouth alight.
    f = rear.on("n")
    x, _, z = f.at(-2.6, 0, 1.3)
    i.box(x - 1.5, x + 1.5, 0, 0.8, rear.z0, z + 1.1, "brick", 0.75)
    i.lathe(x, z - 0.1, [(1.4, 0.8), (1.3, 1.5), (0.8, 2.1), (0, 2.3)], 9, "brick", 0.85)
    g = rear.at("s", x, z + 1.12)
    g.box(-0.55, 0.55, 0.8, 1.55, -0.3, 0.02, "brick", 0.6)
    g.quad(-0.4, 0.4, 0.88, 1.4, 0.03, "flicker", 0.6)
    i.light(x, 1.2, z + 1.8, 7, 1.0, 0, 1)
    i.box(x - 0.4, x + 0.4, 2.2, GROUND - 0.03, rear.z0, rear.z0 + 0.8, "brick", 0.7)
    i.solid(x - 1.5, x + 1.5, 0, 2.2, rear.z0, z + 1.1)
    u.table(f, 1.2, 1.9, 1.8, 0.8, 0.85)
    loaves(f, 0.5, 1.9, 0.85, 1.9, (0.88, 0.8, 0.66))
    sacks(i, -4.8, rear.z1 - 1.0, 2, (0.82, 0.78, 0.68))
    i.mark("pool", -1.8, hall.z + 0.4, 1.8)
    i.body(-2.0, hall.z + 0.5, 1.4, 1)
    i.mark("rubbish", 3.6, hall.z, 2)
    hang(i, 0, hall.z + 0.2, hall.h)
    hang(i, 2, rear.z, hall.h, 6, 0.6)


def butcher():
    m, i, hall, rear = house("shop-butcher", 10, 9, "BOUCHERIE", 4, front=[window(-1.8, 4.8, 1.5, 0.95, BROKEN), door(3.2, 1.6, 2.4, OPEN)], back=[door(-3, 1.4, 2.3, KICKED, 1)], split=0.56, ways=((-3.2, 1.6),), awning=True, inner="tiles", floor="tiles", floor_tint=0.8, tint=(0.92, 0.8, 0.7), ridge="z")
    n, e = hall.on("n"), hall.on("e")
    u.counter(n, 1.2, 1.7, 4.8, 1.0, front="tiles", tint=0.85)
    for k in range(9):
        n.box(-1.0 + k * 0.5, -0.65 + k * 0.5, 1.0, 1.08 + (k % 3) * 0.04, 1.5, 1.9, "cloth", MEAT if k % 3 else (0.72, 0.36, 0.3), ch=0.03)
    hooks(n, -0.6, 4.2, 0.5, (0, 2, 3, 5))
    x, _, z = hall.at("s", -3.6, hall.z + 0.9).at(0, 0, 0)
    i.lathe(x, z, [(0.42, 0), (0.42, 0.8), (0, 0.8)], 10, "wood", OAK)
    i.box(x - 0.1, x + 0.18, 0.8, 1.06, z - 0.02, z + 0.02, "steel", 1.0)
    i.box(x - 0.36, x - 0.1, 0.98, 1.04, z - 0.03, z + 0.03, "wood", 0.4, bottom=True)
    i.solid(x - 0.42, x + 0.42, 0, 0.9, z - 0.42, z + 0.42)
    i.mark("pool", x, z, 2.2)
    f = rear.on("n")
    hooks(f, -0.8, 4.2, 1.5, (0, 1, 3, 4, 6, 7))
    u.fridge(rear.on("e"), 0.2, True, 1.1)
    i.mark("pool", 1.6, rear.z, 3.2)
    i.mark("smear", -3.1, hall.z0 + 0.4, 1.3, 4.6)
    i.body(-3.1, rear.z + 0.3, 0.3, 0)
    hang(i, 0, hall.z + 0.6, hall.h)
    hang(i, -2, rear.z, hall.h, 6, 0.6)


def hooks(f, u0, u1, d, taken):
    """A rail of hooks, a carcass on some of them."""
    f.box(u0, u1, 2.62, 2.68, d - 0.03, d + 0.03, "steel", 0.5, bottom=True)
    for a in (u0 + 0.1, u1 - 0.16):
        f.box(a, a + 0.06, 2.68, GROUND - 0.03, d - 0.03, d + 0.03, "steel", 0.4)
    n = round((u1 - u0) / 0.6)
    for k in range(n):
        a = u0 + (k + 0.5) * (u1 - u0) / n
        f.box(a - 0.015, a + 0.015, 2.4, 2.62, d - 0.015, d + 0.015, "steel", 0.8)
        if k in taken:
            x, _, z = f.at(a, 0, d)
            f.m.lathe(x, z, [(0, 1.35), (0.12, 1.42), (0.21, 1.8), (0.13, 2.25), (0, 2.42)], 6, "cloth", MEAT if k % 2 else (0.7, 0.4, 0.34))


def apothecary():
    m, i, hall, rear = house("shop-apothecary", 9.5, 9, "APOTHICAIRE", 6, floors=2, front=[door(-3, 1.5, 2.4, SHUT), window(1.4, 4.4, 1.5, 0.95, WHOLE)], back=[door(3, 1.4, 2.3, OPEN), window(-2, 1.2, 1.0, 1.4, BROKEN)], split=0.55, ways=((3.2, 1.5),), awning=False, tint=(0.82, 0.86, 0.72), ridge="z", step=2.7)
    f = m.on("s", 0, 4.95)
    for a, b in ((0.42, 0.14), (0.14, 0.42)):
        f.box(3.9 - a, 3.9 + a, GROUND + 1.9 - b, GROUND + 1.9 + b, 0.2, 0.32, "green", 0.8, bottom=True)
    n, w = hall.on("n"), hall.on("w")
    u.counter(n, -0.8, 1.6, 4.4, tint=DARK, top="marble")
    u.shelf(n, -0.9, 4.8, 2.5, seed=4, rows=6, depth=0.3, mat="wood", tint=0.5, full=0.85)
    jars(n, -2.6, 1.2, 1.02, 1.55, 5)
    e = hall.on("e")
    u.shelf(e, 0.4, 2.2, 2.2, seed=8, rows=5, depth=0.3, mat="wood", tint=0.5, full=0.7)
    for k in range(7):
        x, _, z = n.at(-3 + k * 0.75, 0, 2.5)
        i.lathe(x, z, [(0, 2.2), (0.14, 2.35), (0.1, 2.75), (0, 3.05)], 5, "hedge", 1.2 if k % 2 else (1.2, 0.8, 0.9))
    g = rear.on("n")
    u.table(g, -0.6, 1.3, 2.6, 0.9, 0.85)
    jars(g, -1.7, 0.5, 0.85, 1.3, 4)
    x, _, z = g.at(-0.2, 0, 1.3)
    i.lathe(x, z, [(0.05, 0.85), (0.22, 1.05), (0.2, 1.22), (0.05, 1.4), (0.05, 1.5), (0, 1.5)], 8, "gold", 0.7)
    i.tube((x, 1.48, z), (x + 0.6, 1.15, z), 0.03, "gold", 0.7)
    u.bed(rear.on("w"), 0.2, 0.9, (0.5, 0.42, 0.3), False)
    i.mark("pool", rear.x0 + 1.6, rear.z + 0.6, 1.8)
    i.mark("papers", 0, hall.z + 0.8, 2.4)
    i.mark("hand", 3.2, rear.z1 - 0.8, 1.1)
    i.body(1.4, hall.z + 0.9, 2.6, 0)
    hang(i, 0, hall.z + 0.7, hall.h)
    hang(i, 0.8, rear.z, hall.h, 6, 0.7)


def jars(f, u0, u1, y, d, n):
    for k in range(n):
        x, _, z = f.at(u0 + (k + 0.5) * (u1 - u0) / n, 0, d)
        f.m.lathe(x, z, [(0.09, y), (0.12, y + 0.16), (0.05, y + 0.26), (0.06, y + 0.32), (0, y + 0.32)], 7, ("green", "cloth", "blue", "cloth")[k % 4], 0.35 if k % 2 == 0 else ((0.6, 0.25, 0.4), (0.7, 0.55, 0.25))[k // 2 % 2])


def tailor():
    m, i, hall, rear = house("shop-tailor", 9, 9, "TAILLEUR", 7, floors=2, front=[window(-1.4, 4.4, 1.5, 0.95, WHOLE), door(2.9, 1.5, 2.4, OPEN)], back=[door(-2.8, 1.4, 2.3, SHUT), window(2, 1.2, 1.0, 1.4)], split=0.56, ways=((-2.8, 1.5),), awning=True, tint=(0.86, 0.8, 0.86), step=2.7)
    dyes = [RED, (0.24, 0.34, 0.56), (0.72, 0.56, 0.22), (0.3, 0.44, 0.3), (0.78, 0.74, 0.66), (0.42, 0.24, 0.44)]
    n = hall.on("n")
    for v in range(5):
        n.box(-1.6, 3.6, 0.3 + v * 0.45, 0.35 + v * 0.45, 0, 0.6, "wood", 0.5, bottom=True)
        for k in range(12):
            if (k * 5 + v * 3) % 7:
                a = -1.5 + k * 0.42
                n.box(a, a + 0.34, 0.35 + v * 0.45, 0.67 + v * 0.45, 0.04, 0.62, "cloth", dyes[(k + v * 2) % 6], ch=0.07)
    for a in (-1.6, 3.55):
        n.box(a, a + 0.05, 0, 2.6, 0, 0.6, "wood", DARK)
    solid(n, -1.6, 3.6, 0, 0.62, 2.6)
    f = hall.at("s", -0.4, hall.z + 0.35)
    u.table(f, 0, 0, 2.6, 1.0, 0.85)
    f.box(-1.2, 0.5, 0.85, 0.9, -0.45, 0.45, "cloth", RED)
    f.box(-1.3, -1.2, 0.35, 0.9, -0.45, 0.45, "cloth", RED)
    for k, x in enumerate((-3.4, -2.3, -1.2)):
        dummy(i, x, hall.z1 - 0.6, dyes[(k * 2 + 1) % 6])
    # A loom, its cloth half woven.
    x, z = 1.6, rear.z - 0.3
    for a in (-1, 1):
        for b in (-0.6, 0.6):
            i.box(x + a - 0.06, x + a + 0.06, 0, 2.0, z + b - 0.06, z + b + 0.06, "wood", 0.55)
    for b, v in ((-0.6, 1.9), (0.6, 1.9), (0.6, 0.8), (-0.6, 1.0)):
        i.tube((x - 1.1, v, z + b), (x + 1.1, v, z + b), 0.07, "wood", 0.6)
    i.face([(x - 0.8, 0.9, z + 0.6), (x + 0.8, 0.9, z + 0.6), (x + 0.8, 1.05, z - 0.6), (x - 0.8, 1.05, z - 0.6)], "cloth", (0.8, 0.74, 0.6), away=(x, -9, z))
    i.solid(x - 1.1, x + 1.1, 0, 2, z - 0.7, z + 0.7)
    u.box_pile(rear.on("w"), 0.3, 0.9, 5)
    i.mark("smear", 2.6, hall.z, 1.2, 4)
    i.body(2.6, hall.z - 0.6, 0.2, 1)
    hang(i, -0.4, hall.z + 0.2, hall.h)
    hang(i, 0, rear.z, hall.h, 6, 0.6)


def dwelling(i, hall, rear, seed):
    """What a family leaves behind: the table still laid, the hearth still warm."""
    w, e = hall.on("w"), hall.on("e")
    a, b = (w, e) if seed % 2 else (e, w)
    hearth(a, -0.2 if seed % 2 else 0.2, 1.8, 0.5)
    f = hall.at("s", hall.x + (0.7 if seed % 2 else -0.7), hall.z + 0.1)
    u.table(f, 0, 0, 1.7, 0.9)
    u.plates(f, 0, -0.05, n=3)
    for k, (x, d) in enumerate(((-0.45, 0.8), (0.45, 0.8), (0.45, -0.8))):
        if (k + seed) % 3:
            u.chair(f, x, d, 1 if d > 0 else -1)
        else:
            u.fallen(f, x, d)
    u.shelf(b, 0.9, 1.5, 1.8, seed=seed, rows=4, depth=0.35, mat="wood", tint=0.5)
    # A dresser with the plates of the house, a rug, clothes on their pegs.
    s = 1 if seed % 2 else -1
    g, c = hall.on("n"), -1.5 * s
    g.box(c - 0.75, c + 0.75, 0, 0.9, 0, 0.45, "wood", 0.5, solid=True)
    for v in (1.35, 1.8):
        g.box(c - 0.75, c + 0.75, v, v + 0.05, 0, 0.26, "wood", 0.5, bottom=True)
        for k in range(4):
            g.box(c - 0.6 + k * 0.34, c - 0.36 + k * 0.34, v + 0.05, v + 0.29, 0.04, 0.08, "trim", 1.0 if (k + seed) % 4 else (0.4, 0.5, 0.66))
    u.pot(g, c + 0.4, 0.22, 0.9)
    i.box(hall.x - 1.5, hall.x + 1.5, 0.045, 0.06, hall.z - 0.9, hall.z + 1.1, "carpetred", 0.8)
    for k in range(3):
        a = -0.9 * s - 0.35 + k * 0.35
        b.box(a - 0.12, a + 0.12, 0.95, 1.6, 0.02, 0.14, "cloth", ((0.4, 0.3, 0.2), (0.28, 0.34, 0.44), (0.5, 0.2, 0.16))[k], ch=0.03, bottom=True)
        b.box(a - 0.02, a + 0.02, 1.6, 1.68, 0, 0.16, "wood", 0.4, bottom=True)
    n = rear.on("n")
    u.bed(n, s * hall.w * 0.36, 1.3, (0.46, 0.3, 0.26) if seed % 2 else (0.34, 0.42, 0.5), bool(seed % 3))
    hang(i, hall.x, hall.z + 0.2, hall.h)
    hang(i, rear.x, rear.z, hall.h, 6, 0.6)


def homes():
    # A house one goes into, its master still at table.
    m, i, hall, rear = house("house-open", 9, 9, seed=3, floors=2, front=[door(-2.4, 1.5, 2.4, OPEN), window(1.6, 3.0, 1.4, 1.0, WHOLE)], back=[door(-2.6, 1.4, 2.3, SHUT), window(-0.2, 1.1, 1.0, 1.3)], ways=((-2.4, 1.5),), split=0.55, step=2.7)
    dwelling(i, hall, rear, 2)
    stairs(rear.on("s"), 0.2, -1)
    i.body(1.2, hall.z + 1.4, 1.6, 1)
    i.mark("pool", 1.2, hall.z + 1.4, 1.8)
    # The last stand of a family: furniture against the door, a hole in the back.
    m, i, hall, rear = house("house-held", 8.5, 9, seed=4, floors=1, ridge="z", pitch=1.15, front=[door(2.4, 1.5, 2.4, KICKED), window(-1.6, 3.0, 1.4, 1.0, BROKEN)], back=[door(1.8, 1.4, 2.3, OPEN), window(-1.8, 1.1, 1.0, 1.3)], ways=((2.2, 1.6),), split=0.55, tint=(0.9, 0.78, 0.64))
    dwelling(i, hall, rear, 5)
    s = hall.on("s")
    s.box(0.4, 2.8, 0, 1.0, 0.1, 0.6, "wood", 0.5, ch=0.03, solid=True)
    s.box(0.7, 1.9, 1.0, 1.5, 0.12, 0.5, "wood", 0.62, ch=0.02)
    i.body(2.2, hall.z + 0.9, 0.2, 0)
    i.body(-1.8, rear.z, 2.4, 1)
    i.mark("smear", 2.2, hall.z - 0.6, 1.2, 4.2)
    i.mark("pool", -1.6, rear.z + 0.2, 1.8)
    i.mark("splash", 2.0, hall.z + 1, 1.6)
    # Boarded up from outside, a cross on the wall.
    m, *_ = house("house-shut", 8, 9, seed=8, state="shut", floors=2, ridge="z", pitch=1.1, tint=(0.94, 0.88, 0.8), step=2.7, front=[door(-2, 1.5, 2.4), window(1.7, 2.2, 1.4, 1.0)])
    m.body(-0.6, 5.7, 1.5, 0)
    m, *_ = house("house-dead", 10, 9, seed=9, state="shut", floors=1, tint=(0.84, 0.72, 0.6), front=[window(-3.2, 2.0, 1.4, 1.0), door(0, 1.5, 2.4), window(3.2, 2.0, 1.4, 1.0)])
    barrel(m, -4.3, 5.1)
    house("house-burnt", 9, 9, seed=11, state="burnt", front=[door(-2.2, 1.6, 2.4, KICKED), window(1.8, 2.8, 1.4, 1.0, BROKEN)], back=[way(-3.2, 1.6, 2.4), window(2.2, 1.2, 1.0, 1.3, BROKEN)])


def barn():
    """Open at both ends: hay, a stable, the cart nobody harnessed."""
    m = Model("barn")
    i = m.inner()
    for x in (-5, 5):
        m.wall("x", x - 0.12, x + 0.12, -6, 6, 0, 3.6, "wood", 0.6, side="timber")
        for z in (-5.9, -2, 2, 5.9):
            m.box(x - 0.2, x + 0.2, 0, 3.7, z - 0.18, z + 0.18, "timber", 0.8)
    for z in (-6, 6):
        m.wall("z", z - 0.12, z + 0.12, -4.88, 4.88, 0, 3.6, "wood", 0.55, [(0, 0, 5.4, 3.2, False)], side="timber")
        for x in (-2.8, 2.8):
            m.box(x - 0.14, x + 0.14, 0, 3.3, z - 0.2, z + 0.2, "timber", 0.8)
    m.box(-5, 5, -0.2, 0.04, -6, 6, "wood", 0.35)
    m.gable(-5, 5, -6, 6, 3.6, 4.2, axis="z", over=0.45, thick=0.25, ends="wood")
    for z in (-3, 0, 3):
        m.tube((-5, 3.5, z), (5, 3.5, z), 0.12, "timber", 0.7, caps=False)
    for z in (-4.4, -1.6, 1.2):
        i.box(2.2, 4.88, 0, 1.4, z - 0.05, z + 0.05, "wood", 0.65, solid=True)
    for x, z, y in ((-3.9, -4.6, 0), (-3.9, -3.2, 0), (-3.9, -3.9, 0.9), (-3.9, 3.4, 0)):
        i.box(x - 0.8, x + 0.8, y, y + 0.9, z - 0.62, z + 0.62, "cloth", (0.74, 0.6, 0.28), ch=0.06, solid=True)
    i.box(3.2, 4.8, 0, 0.35, -4.2, -1.9, "cloth", (0.66, 0.54, 0.26), ch=0.12)
    barrel(i, -4.3, 0.2)
    sacks(i, -4.4, 1.4, 3)
    i.body(3.4, 0, 1.2, 1)
    i.mark("pool", 3.2, 0, 2)
    i.mark("smear", 0.6, 1.4, 1.3, 5)
    hang(i, 0, 0, 3.4, 9, 0.8)


def build():
    tavern()
    forge()
    armoury()
    bakery()
    butcher()
    apothecary()
    tailor()
    homes()
    barn()
