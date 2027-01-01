"""Sector 2, where people lived: concrete blocks, manors, and what they left in the streets."""
import math
import random

import city_dress as dress
import furniture as u
from common import RED, block, lantern, new, vent
from market_rooms import dwelling, solid, stairs
from rooms import BOARDED, BROKEN, KICKED, OPEN, SHUT, WHOLE, door, sealed, shell, way, window
from timbered import house
from town import rubble

GROUND = 3.2


def flats(name, w, d, floors, seed, tint, wing=0.0, shop=False, blocked=False):
    """A block of flats: string courses, balconies, a stairwell that rises above the roof. Its ground floor opens, unless `blocked`."""
    m = new(name)
    r = random.Random(seed)
    x, z, step = w / 2, d / 2, GROUND
    h = floors * step + 0.6
    ground_floor(m, w, d, seed, tint, wing, shop, blocked)
    block(m, -x, x, -z, z, h - GROUND, "concrete", tint, y=GROUND, foot=None)
    if wing:
        block(m, x - wing, x, z, z + 7, step * 2 + 0.6, "concrete", tint)
    m.box(-2.2, 2.2, h, h + 2.8, -z + 1, -z + 5.5, "concrete", tint, ch=0.15)
    m.box(-2.5, 2.5, h + 2.8, h + 3.05, -z + 0.7, -z + 5.8, "trim", 0.85, bottom=True)
    m.on("s", 0, -z + 5.5).door(0, 1.1, 2.1, h, "steel")
    for facing, px, pz, half in (("s", 0, z, x), ("n", 0, -z, x), ("e", x, 0, z), ("w", -x, 0, z)):
        f = m.on(facing, px, pz)
        long = facing in "sn"
        n = max(2, round(half * 2 / 3.7))
        for k in range(1, floors):
            f.box(-half - 0.12, half + 0.12, k * step + 0.35, k * step + 0.62, 0, 0.16, "trim", 0.8, bottom=True)
        for i in range(n):
            u = ((i + 0.5) / n - 0.5) * half * 2
            if wing and facing == "s" and u > x - wing - 1:
                continue
            for k in range(1, floors):
                y = k * step + 1.35
                kind = r.choice([0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13])
                balcony = long and (i + seed) % 3 == 0
                if balcony:
                    f.cell(u, y - 0.72, 1.9, 2.35, 0.03, "window", kind % 4, kind // 4)
                    f.box(u - 1.5, u + 1.5, y - 0.95, y - 0.72, 0, 1.35, "trim", 0.75, ch=0.06, bottom=True)
                    for a in (-1.5, 1.42):
                        f.box(u + a, u + a + 0.08, y - 0.72, y + 0.3, 0, 1.35, "steel", 0.5)
                    f.box(u - 1.5, u + 1.5, y - 0.72, y + 0.22, 1.27, 1.33, "panel", r.choice([0.55, (0.5, 0.2, 0.18), 0.7]))
                    f.box(u - 1.56, u + 1.56, y + 0.22, y + 0.32, 1.22, 1.38, "steel", 0.45, bottom=True)
                    if r.random() < 0.5:
                        p = f.at(u + 0.8, 0, 0.8)
                        m.lathe(p[0], p[2], [(0.2, y - 0.72), (0.26, y - 0.3), (0.42, y - 0.1), (0.2, y + 0.4), (0, y + 0.5)], 6, "hedge", 1.1)
                else:
                    f.window(u, y, 1.5, 1.55, kind)
                    if r.random() < 0.16:
                        f.box(u - 0.5, u + 0.5, y - 0.85, y - 0.3, 0, 0.5, "panel", 1.0, ch=0.05, bottom=True)
    f = m.on("s", 0, z)
    f.box(-2.3, 2.3, 3, 3.3, 0, 2, "trim", 0.85, ch=0.08, bottom=True)
    f.box(-2.2, 2.2, -0.3, 0.045, 0.12, 1.6, "trim", 0.9)
    p = f.at(0, 0, 1)
    lantern(m, p[0], 2.98, p[2], 12, 1.0, 2)
    if shop:
        f.awning(x * 0.55, w * 0.36, 3.3, 2)
        f.awning(-x * 0.55, w * 0.36, 3.3, 2)
    vent(m, x * 0.55, 0, h, 1.2)
    vent(m, -x * 0.5, z * 0.3, h)
    # An aerial and a tank give each roof its own outline.
    m.tube((-x * 0.7, h, -z * 0.4), (-x * 0.7, h + 4.5, -z * 0.4), 0.06, "steel", 0.5)
    for y in (3, 3.6, 4.2):
        m.tube((-x * 0.7 - 0.8, h + y, -z * 0.4), (-x * 0.7 + 0.8, h + y, -z * 0.4), 0.035, "steel", 0.5)
    m.lathe(x * 0.6, -z * 0.55, [(1.1, h + 0.4), (1.1, h + 2.2), (0, h + 2.5)], 10, "metal", (0.5, 0.42, 0.36))
    if seed % 2:
        m.on("e", x, 0).banner(0, h - 0.6, 0.3, 0.75)


def ground_floor(m, w, d, seed, tint, wing, shop, blocked):
    """The hall of the block and what is on either side of it."""
    i = m.inner()
    x, z = w / 2, d / 2
    n = max(2, round(w / 3.7))
    bays = [((k + 0.5) / n - 0.5) * w for k in range(n)]
    states = (BROKEN, WHOLE, BOARDED, BROKEN, WHOLE)
    south = [window(u, *((2.8, 2.1, 0.7) if shop else (1.8, 1.6, 1.0)), BROKEN if blocked and k % 2 == 0 else BOARDED if blocked else states[(k + seed) % 5]) for k, u in enumerate(bays) if abs(u) > 2.4 and not (wing and u > x - wing - 1)]
    north = [window(u, 1.5, 1.5, 1.1, BOARDED if blocked or (k + seed) % 3 == 0 else WHOLE) for k, u in enumerate(bays) if k != 1]
    sides = [window(u, 1.5, 1.5, 1.1, BOARDED if blocked else WHOLE) for u in (-z * 0.5, z * 0.5)]
    if not blocked:
        south.append(door(0, 1.9, 2.5, OPEN if seed % 2 else KICKED, 1))
        north.append(door(bays[1], 1.5, 2.4, SHUT, 1))
    room = shell(m, -x, x, -z, z, GROUND, "concrete", tint, {"s": south, "n": north, "e": [] if wing else sides, "w": sides}, "plaster", 0.8, "lino", 0.85, inside=i)
    if blocked:
        barricaded(m, i, room, x, z, [o[1] for o in south if o[5] == BROKEN])
        return
    rear, hall = room.split("z", room.z0 + 4.6, ((-x * 0.62, 1.6), (0, 2.2), (x * 0.62, 1.6)))
    left, lobby = hall.split("x", -3.4, ((hall.z0 + 1.3, 1.6),))
    lobby, right = lobby.split("x", 3.4, ((hall.z0 + 1.3, 1.6),))
    # The hall: letterboxes, a pushchair of suitcases, the notice nobody obeyed.
    f = lobby.on("w")
    f.box(-1.4, 1.4, 0.9, 1.8, 0, 0.28, "panel", (0.5, 0.42, 0.3), bottom=True)
    for k in range(18):
        a, b = -1.3 + (k % 6) * 0.44, 0.96 + (k // 6) * 0.28
        f.box(a, a + 0.38, b, b + 0.23, 0.28, 0.3, "panel", 0.75 if k % 5 else 0.3)
    e = lobby.on("e")
    u.plant(e, -1.0, 0.5)
    # A board of notices, a bench under it, a hand on the wall.
    e.box(0.1, 2.3, 1.15, 2.15, 0, 0.05, "wood", 0.45, bottom=True)
    for k in range(7):
        a, b = 0.25 + (k % 4) * 0.5, 1.28 + (k // 4) * 0.42 + (k % 3) * 0.04
        e.box(a, a + 0.3, b, b + 0.36, 0.05, 0.06, "paper", (0.95, 0.9, 0.7) if k % 3 else RED)
    e.box(0.2, 2.2, 0.4, 0.48, 0.05, 0.5, "wood", 0.7, bottom=True)
    u.legs(e, 0.3, 2.1, 0.1, 0.46, 0.4, "steel", 0.4)
    solid(e, 0.2, 2.2, 0.05, 0.5, 0.48)
    lobby.on("n").mark("hand", 1.8, 1.3, 1.1)
    lobby.on("n").mark("splash", -1.9, 1.5, 1.5)
    for a, b, t in ((1.6, 0.4, (0.46, 0.28, 0.17)), (2.3, 0.9, (0.26, 0.34, 0.44))):
        i.box(a, a + 0.6, 0.05, 0.5, lobby.z + b, lobby.z + b + 0.24, "cloth", t, ch=0.03)
    i.mark("papers", -1.4, lobby.z + 0.5, 2.6)
    i.mark("smear", 0.4, lobby.z - 0.6, 1.3, 5)
    i.body(-0.8, lobby.z - 0.4, 0.5, 1)
    dress.lobby_things(i, lobby)
    lobby.lamp(0, lobby.z, 0.85, 1)
    # Behind: the stairs jammed by a wardrobe, the lodge, the wash-house.
    stairs(rear.on("n"), -1.2, -1)
    g = rear.on("w")
    for k in range(4):
        u.washer(g, -1.4 + k * 0.75, open_=k == 1)
    solid(g, -1.75, 1.2, 0, 0.65, 0.9)
    u.shelf(rear.on("s"), x * 0.32, 2.0, 2.0, seed=seed, kind="boxes", full=0.6)
    i.mark("puddle", rear.x0 + 1.6, rear.z, 2.4)
    dress.cellar_row(i, rear, x)
    for a in (-x * 0.55, x * 0.55):
        rear.lamp(a, rear.z, 0.7, 1 if a > 0 else 0)
    if shop:
        cafe(i, left)
        salon(i, right)
        return
    # The caretaker's flat, and the room where the neighbours met.
    e = left.on("w")
    u.sofa(e, 0.6, 2.0, tint=(0.34, 0.42, 0.34))
    u.bed(left.on("s"), 0.2 if w < 20 else 1.4, 1.1, (0.5, 0.3, 0.3), False)
    dress.caretaker(i, left)
    dress.commons(i, right)
    left.lamp(left.x, left.z, 0.7, 0, False, 6)
    for k, a in enumerate((-1.4, 0.6)):
        t = right.at("s", right.x, right.z + a)
        u.table(t, 0, 0, 2.2, 0.8)
        for b in (-0.6, 0.5):
            u.chair(t, b, 0.75, 1) if (k + (b > 0)) % 2 else u.fallen(t, b, 0.7)
        u.plates(t, 0, 0, n=3)
    i.body(right.x + 1.0, right.z1 - 0.9, 1.4, 0)
    i.mark("pool", right.x + 1.0, right.z1 - 0.9, 1.8)
    right.lamp(right.x, right.z, 0.8, 0, False, 7)


def cafe(i, r):
    w = r.on("w")
    u.counter(w, -0.4, 1.6, 4.2, 1.08, tint=0.45, top="steel")
    u.shelf(w, -0.4, 4, 2.2, seed=3, rows=5, depth=0.3, mat="wood", tint=0.5, full=0.75)
    u.till(w, 1.1, 1.6, 1.08)
    for k in range(4):
        u.stool(w, -2 + k * 1.05, 2.4)
    for a, b in ((1.4, -0.9), (3.2, 1.4), (0.6, 1.9)):
        f = r.at("s", r.x + a, r.z + b)
        u.table(f, 0, 0, 0.9, 0.9, tint=0.6)
        u.chair(f, 0, 0.75, 1)
        u.fallen(f, 0.2, -0.9) if a > 3 else u.chair(f, 0, -0.75, -1)
    i.body(r.x + 1.9, r.z + 0.6, 2.2, 0)
    i.mark("pool", r.x + 1.9, r.z + 0.6, 2)
    r.lamp(r.x - 2, r.z, 0.8)
    r.lamp(r.x + 2.4, r.z, 0.8, 1)


def salon(i, r):
    """The hairdresser: chairs before the mirrors, one still taken."""
    e = r.on("e")
    for k in range(3):
        a = -1.9 + k * 1.7
        e.box(a - 0.5, a + 0.5, 1.0, 2.1, 0, 0.05, "steel", 1.0)
        e.box(a - 0.6, a + 0.6, 0.72, 0.8, 0, 0.4, "wood", 0.8, bottom=True)
        x, _, z = e.at(a, 0, 1.2)
        i.lathe(x, z, [(0.28, 0.05), (0.06, 0.1), (0.06, 0.45)], 8, "steel", 0.8)
        e.box(a - 0.3, a + 0.3, 0.45, 0.58, 0.9, 1.5, "cloth", RED, ch=0.04, bottom=True)
        e.box(a - 0.3, a + 0.3, 0.55, 1.2, 1.45, 1.6, "cloth", RED, ch=0.04, bottom=True)
        solid(e, a - 0.3, a + 0.3, 0.9, 1.6, 1.1)
    u.sofa(r.on("w"), -1.4, 2.0, tint=(0.3, 0.46, 0.5))
    u.counter(r.at("s", r.x - 0.6, r.z1 - 1.8), 0, 0, 1.8, front="panel", tint=u.WHITE)
    u.till(r.at("s", r.x - 0.6, r.z1 - 1.8), 0.3, 0)
    i.body(r.x + 0.6, r.z - 0.6, 0.4, 1)
    i.mark("pool", r.x + 0.6, r.z - 0.6, 2)
    i.mark("shards", r.x + 2, r.z, 2)
    r.lamp(r.x, r.z, 0.85, 1)


def barricaded(m, i, room, x, z, broken):
    """Nobody comes in: the door is shored up, and what they owned is piled behind the glass."""
    f = m.on("s", 0, z)
    sealed(f, 0, 2.0, 2.5)
    rubble(m, -4.4, z + 1.7, 2.6, 2, 0.9, 5)
    s = room.on("s")
    for k, u0 in enumerate(broken):
        a = -u0
        s.box(a - 1.0, a + 0.1, 0.05, 1.9, 0.25, 0.8, "wood", 0.5, ch=0.03)
        s.box(a + 0.15, a + 1.1, 0.05, 1.0, 0.2, 0.95, "cloth", ((0.5, 0.2, 0.18), (0.3, 0.4, 0.3))[k % 2], ch=0.07)
        s.box(a + 0.2, a + 0.95, 1.0, 1.5, 0.25, 0.8, "wood", 0.7)
        u.legs(s, a + 0.25, a + 0.9, 0.3, 0.75, 2.2, r=0.03)
        s.box(a - 0.7, a - 0.1, 1.9, 2.4, 0.3, 0.7, "cloth", (0.6, 0.47, 0.32))
    dress.walled_in(i, room)
    room.lamp(room.x0 + 2.6, 0.2, 0.6, 1, False, 8)
    i.light(broken[0], 1.9, z - 0.9, 4, 0.4, 0, 1)
    f.mark("hand", broken[0] + 1.6, 1.4, 1.2)


def manors():
    """The old kingdom among the concrete: a timber-framed house, the same one boarded up, the same one burnt."""
    front = [window(-4.5, 1.6, 1.5, 1.0, WHOLE), door(0, 1.7, 2.5, SHUT), window(4.2, 1.6, 1.5, 1.0, BROKEN)]
    back = [window(-4.2, 1.4, 1.4, 1.0, WHOLE), door(4.4, 1.4, 2.3, OPEN)]
    same = dict(jetty=(0.5, 0.5), step=3.4, front=front, back=back)
    m, i, hall, rear = house("manor", 14, 10, seed=2, split=0.58, ways=((-4.4, 1.6), (4, 1.6)), sides=[window(-2.4, 1.3, 1.4, 1.0)], **same)
    dwelling(i, hall, rear, 5)
    u.sofa(hall.on("e"), 1.4, 2.0)
    u.shelf(hall.on("n"), 1.2, 2.6, 2.0, seed=4, kind="books", mat="wood", tint=0.5)
    u.kitchen(rear.on("n"), -0.4, 2.8, 1)
    stairs(rear.on("s"), 2.2, -1)
    i.body(-1.4, hall.z + 1.6, 0.6, 0)
    i.mark("pool", -1.4, hall.z + 1.5, 2)
    i.mark("smear", 3.8, hall.z0 + 0.4, 1.2, 4)
    house("manor-shut", 14, 10, seed=5, state="shut", **same)
    same.update(front=[window(-4.5, 1.6, 1.5, 1.0, BROKEN), door(0, 1.7, 2.5, KICKED), window(4.2, 1.6, 1.5, 1.0, BROKEN)], back=[way(4.4, 1.4, 2.4), window(-4.2, 1.4, 1.4, 1.0, BROKEN)])
    house("manor-burnt", 14, 10, seed=7, state="burnt", **same)


def water_tower():
    m = new("water-tower")
    for x in (-3, 3):
        for z in (-3, 3):
            m.tube((x * 1.25, 0, z * 1.25), (x, 14, z), 0.22, "steel", 0.65)
            m.box(x * 1.25 - 0.6, x * 1.25 + 0.6, -0.4, 0.5, z * 1.25 - 0.6, z * 1.25 + 0.6, "trim", 0.8, ch=0.1, solid=True)
    for y, k in ((4.5, 1.17), (9.5, 1.08)):
        s = 3 * k
        for a, b in (((-s, -s), (s, -s)), ((s, -s), (s, s)), ((s, s), (-s, s)), ((-s, s), (-s, -s))):
            m.tube((a[0], y, a[1]), (b[0], y, b[1]), 0.13, "steel", 0.6)
            m.tube((a[0], y, a[1]), (b[0] * 0.95, y + 4.6, b[1] * 0.95), 0.07, "steel", 0.55)
    m.lathe(0, 0, [(0, 14), (4.9, 14), (4.9, 14.35), (0, 14.35)], 12, "wood", 0.6)
    m.lathe(0, 0, [(0.5, 13), (3.9, 14.3), (4.1, 14.5), (4.1, 20.4), (4.5, 20.4), (0.5, 22.8), (0.4, 23.4), (0, 23.6)], 14, "metal", (0.92, 0.9, 0.86))
    for y in (16, 18.6):
        m.lathe(0, 0, [(4.1, y), (4.18, y + 0.02), (4.18, y + 0.2), (4.1, y + 0.22)], 14, "steel", 0.5)
    for i in range(12):
        a = (i + 0.5) / 12 * math.tau
        m.tube((math.cos(a) * 4.8, 14.3, math.sin(a) * 4.8), (math.cos(a) * 4.8, 15.4, math.sin(a) * 4.8), 0.04, "steel", 0.5)
        b = (i + 1.5) / 12 * math.tau
        m.tube((math.cos(a) * 4.8, 15.4, math.sin(a) * 4.8), (math.cos(b) * 4.8, 15.4, math.sin(b) * 4.8), 0.05, "steel", 0.5)
    m.tube((0, 0, 0), (0, 13.4, 0), 0.4, "steel", 0.7, 8)
    m.solid(-0.5, 0.5, 0, 13, -0.5, 0.5)
    m.light(0, 15.8, 6, 16, 0.6, 2)


def laundry():
    m = new("laundry", edge=2)
    r = random.Random(4)
    for x in (-5, 5):
        m.box(x - 0.1, x + 0.1, 0, 2.9, -0.1, 0.1, "wood", 0.6, solid=True)
        m.box(x - 0.08, x + 0.08, 2.6, 2.75, -0.8, 0.8, "wood", 0.6, bottom=True)
    for z in (-0.7, 0.7):
        m.tube((-5, 2.7, z), (5, 2.7, z), 0.02, "steel", 0.7, 3)
        x = -4.5
        while x < 4:
            w, h = 0.6 + r.random() * 0.9, 0.7 + r.random() * 0.7
            tint = r.choice([(0.85, 0.82, 0.76), RED, (0.3, 0.4, 0.58), (0.72, 0.6, 0.35), (0.4, 0.5, 0.38)])
            m.box(x, x + w, 2.7 - h, 2.72, z - 0.02, z + 0.02, "cloth", tint, bottom=True)
            x += w + 0.25


def car(name, tint, truck=False):
    m = new(name, edge=2.5)
    l, w = (3.6, 1.15) if truck else (2.2, 0.92)
    for x in ((-2.4, -1.3, 2.4) if truck else (-1.35, 1.35)):
        for z in (-w, w):
            r = 0.52 if truck else 0.36
            m.extrude("z", z - 0.14, z + 0.14, [(x + math.cos(i / 10 * math.tau) * r, r + math.sin(i / 10 * math.tau) * r) for i in range(10)], "rubber", 0.7)
            m.extrude("z", z - 0.16, z + 0.16, [(x + math.cos(i / 6 * math.tau) * r * 0.5, r + math.sin(i / 6 * math.tau) * r * 0.5) for i in range(6)], "steel", 1)
    if truck:
        m.box(-3.6, 3.5, 0.7, 1.0, -0.8, 0.8, "steel", 0.4, bottom=True)
        m.extrude("z", -1.15, 1.15, [(1.6, 0.8), (3.7, 0.8), (3.7, 1.7), (3.1, 1.85), (2.8, 2.7), (1.6, 2.7)], "panel", tint)
        m.box(-3.7, 1.4, 1.0, 1.7, -1.2, 1.2, "panel", tint, ch=0.05, bottom=True)
        m.extrude("x", -3.7, 1.4, [(-1.2, 1.7), (1.2, 1.7), (1.15, 2.9), (0.7, 3.25), (-0.7, 3.25), (-1.15, 2.9)], "cloth", tuple(c * 0.85 for c in tint))
        m.on("e", 3.7, 0).box(-0.9, 0.9, 0.9, 1.5, 0, 0.12, "steel", 0.35)
        lights, top = m.on("e", 3.72, 0), 1.25
        for s in (-1, 1):
            m.on("n" if s < 0 else "s", 2.3, 1.16 * s).quad(-0.5, 0.45, 1.85, 2.5, 0.01, "dark")
        m.face([(3.12, 1.92, 0.95), (3.12, 1.92, -0.95), (2.88, 2.6, -0.95), (2.88, 2.6, 0.95)], "dark")
        m.solid(-3.7, 3.7, 0, 2.9, -1.2, 1.2)
    else:
        m.extrude("z", -w, w, [(-2.2, 0.35), (2.2, 0.35), (2.25, 0.8), (1.2, 0.98), (-1.7, 1.0), (-2.2, 0.9)], "panel", tint)
        m.extrude("z", -w + 0.1, w - 0.1, [(-1.75, 0.98), (1.15, 0.96), (0.5, 1.5), (-1.2, 1.52)], "dark")
        m.box(-1.2, 0.5, 1.5, 1.56, -w + 0.1, w - 0.1, "panel", tint, ch=0.02)
        for x in (-1.3, -0.35, 0.62):
            for z in (-w + 0.08, w - 0.14):
                m.box(x - 0.05, x + 0.05, 0.98, 1.52, z, z + 0.06, "panel", tint)
        for x in (-2.25, 2.15):
            m.box(x, x + 0.12, 0.35, 0.6, -w - 0.02, w + 0.02, "steel", 0.5)
        lights, top = m.on("e", 2.24, 0), 0.66
        m.solid(-2.25, 2.25, 0, 1.5, -w, w)
    for s in (-0.62, 0.62):
        lights.box(s - 0.14, s + 0.14, top - 0.1, top + 0.12, 0, 0.05, "trim", 1.0)


def barricade():
    m = new("barricade", edge=3)
    for x in (-1.6, 0, 1.6):
        for a in (-1, 1):
            m.tube((x, 0, a * 0.55), (x, 1.5, -a * 0.35), 0.08, "wood", 0.6)
    for y, z in ((0.55, 0.42), (1.05, 0.26)):
        m.box(-2.2, 2.2, y - 0.12, y + 0.14, z, z + 0.08, "wood", 0.95, bottom=True)
    m.box(-2.2, 2.2, 0.75, 0.98, -0.3, -0.22, "hazard", bottom=True)
    m.solid(-2.2, 2.2, 0, 1.4, -0.45, 0.45)


def dumpster():
    m = new("dumpster", edge=3)
    m.extrude("x", -1.4, 1.4, [(-0.75, 0.15), (0.7, 0.15), (0.85, 1.1), (-0.75, 1.35)], "panel", (0.24, 0.4, 0.32))
    m.face([(-1.45, 1.4, -0.8), (-1.45, 1.13, 0.9), (1.45, 1.13, 0.9), (1.45, 1.4, -0.8)], "steel", 0.4)
    for x in (-1.1, 1.1):
        for z in (-0.5, 0.5):
            m.box(x - 0.08, x + 0.08, 0, 0.2, z - 0.08, z + 0.08, "rubber")
    m.lathe(2, 0.3, [(0.4, 0), (0.55, 0.3), (0.3, 0.75), (0, 0.85)], 7, "cloth", 0.16)
    m.solid(-1.45, 1.45, 0, 1.35, -0.8, 0.9)


def shelter():
    """A bus stop nobody waits at."""
    m = new("shelter", edge=3)
    for x in (-2, 2):
        for z in (-0.8, 0.8):
            m.box(x - 0.06, x + 0.06, 0, 2.5, z - 0.06, z + 0.06, "steel", 0.5)
    m.box(-2.3, 2.3, 2.5, 2.64, -1.1, 1.2, "panel", (0.55, 0.2, 0.18), ch=0.04, bottom=True)
    m.box(-2, 2, 0.4, 2.3, -0.84, -0.78, "dark")
    m.box(-1.5, 1.5, 0.45, 0.53, -0.7, -0.25, "wood", 0.9, bottom=True)
    for x in (-1.2, 1.2):
        m.box(x - 0.05, x + 0.05, 0, 0.45, -0.6, -0.35, "steel", 0.4)
    m.box(1.9, 2.05, 0.6, 2.2, -0.6, 0.6, "lamp")
    m.light(1.5, 2, 0.3, 9, 0.9, 0)
    m.solid(-2.1, 2.1, 0, 2.6, -0.9, -0.2)
    m.solid(1.85, 2.1, 0, 2.5, -0.9, 0.9)


def build():
    flats("flats-tall", 18, 13, 5, 3, (0.92, 0.92, 0.95))
    flats("flats-long", 28, 13, 3, 4, (0.98, 0.93, 0.86), shop=True)
    flats("flats-corner", 23, 13, 4, 7, (0.86, 0.87, 0.9), wing=9, blocked=True)
    manors()
    water_tower()
    laundry()
    car("car-red", (0.62, 0.2, 0.17))
    car("car-blue", (0.34, 0.42, 0.55))
    barricade()
    dumpster()
    shelter()
