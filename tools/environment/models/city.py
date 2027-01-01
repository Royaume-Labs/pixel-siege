"""Sector 2, the open buildings: each one is a trade, and each one tells how it ended."""
import math
import random

import city_dress as dress
import city_rooms
import furniture as u
from common import RED
from market_rooms import solid
from wrecks import Frame, car, engine
from town import escape, rubble, storeys, town

GREY, WARM, PALE, BRICK, SAND = (0.86, 0.87, 0.92), (0.98, 0.9, 0.8), (0.95, 0.94, 0.9), (1.0, 0.95, 0.92), (0.96, 0.86, 0.68)


def tubes(r, n, flick=(1,), power=0.8):
    for k in range(n):
        r.lamp(r.x0 + (k + 0.5) * r.w / n, r.z, power, 1 if k in flick else 0)


def diner():
    m, i, hall, rear = town("city-diner", 20, 14, 0, "brick", BRICK, "DINER", 2, at=2, bays=5, floor="marble", inner="tiles", awning=True)
    s = hall.on("s")
    for k in (-7.6, -4.2, 4.2, 7.6):
        u.table(s, k, 1.15, 0.8, 1.4)
        for a in (-1, 1):
            s.box(k + a * 0.75 - 0.05, k + a * 0.75 + 0.45 * a, 0.1, 0.48, 0.45, 1.85, "cloth", RED, ch=0.04, solid=True)
            s.box(k + a * 1.15, k + a * 1.25, 0.1, 1.15, 0.45, 1.85, "cloth", RED, ch=0.04)
        u.plates(s, k, 1.1)
    n = hall.on("n")
    u.counter(n, 0, 1.7, 9.5, top="steel", front="panel", tint=(0.74, 0.24, 0.2))
    for k in range(8):
        u.stool(n, -4.2 + k * 1.2, 2.5)
    u.till(n, 3.9, 1.7)
    u.plates(n, -2, 1.7, 1.02, 3)
    u.shelf(n, 0, 5, 1.0, seed=2, rows=2, depth=0.4, kind="goods", solid=False)
    f = rear.on("n")
    u.kitchen(f, 2.6, 5.4, 1)
    u.fridge(f, -1.4, True)
    u.fridge(f, -2.3)
    i.mark("pool", -1.6, rear.z + 0.6, 2.0)
    i.mark("smear", 2.8, hall.z0 + 3.2, 1.2, 4, 0.3)
    i.body(-1.2, rear.z + 0.4, 0.8, 0)
    i.body(6.2, hall.z - 0.6, 2.1, 1)
    tubes(hall, 3)
    rear.lamp(0, rear.z, 0.8)


def grocery():
    m, i, hall, rear = town("city-grocery", 24, 15, 2, "concrete", WARM, "ÉPICERIE", 5, at=1, awning=True, inner="tiles")
    for k in range(4):
        x = -6.2 + k * 3.6
        f = hall.at("e", x, hall.z - 0.7)
        u.shelf(f, 0, 4.4, 1.7, 0, seed=k, full=0.55)
        u.shelf(hall.at("w", x, hall.z - 0.7), 0, 4.4, 1.7, 0, seed=k + 20, full=0.45)
    s = hall.on("s")
    for x in (-3.2, 1.2):
        u.counter(hall.at("s", x, hall.z1 - 2.1), 0, 0, 2.2, 0.95, 0.7)
        u.till(hall.at("s", x, hall.z1 - 2.1), 0.6, 0, 0.95)
    e = hall.on("e")
    for k in range(3):
        u.fridge(e, -2.2 + k * 1.1, k == 1, 1.0)
    for x, z in ((8, 1.2), (-9, 0.4), (1, 3.4)):
        i.mark("rubbish", x, z, 2.6)
    i.mark("smear", -8.5, 3.6, 1.2, 4.5, 0.2)
    i.body(8.4, 2.6, 1.0, 1)
    dress.grocery(i, hall, rear)
    rear.lamp(rear.x, rear.z, 0.6, 1)
    tubes(hall, 4, (0, 3))
    escape(m, "e", 12, -1, 6.9, 1)


def laundromat():
    m, i, hall, rear = town("city-laundry", 16, 13, 3, "brick", BRICK, "LAVERIE", 9, "burnt", at=2, inner="tiles")
    w, e = hall.on("w"), hall.on("e")
    for k in range(5):
        u.washer(w, -2.8 + k * 0.72, open_=k == 2)
        u.washer(e, -2.8 + k * 0.72, 1.0)
        e.box(-3.13 + k * 0.72, -2.47 + k * 0.72, 1.0, 1.95, 0, 0.62, "panel", 0.85, ch=0.02)
    for f, h in ((w, 0.92), (e, 1.95)):
        a, b = f.at(-3.2, 0, 0), f.at(0.5, 0, 0.65)
        i.solid(a[0], b[0], 0, h, a[2], b[2])
    for z in (-0.6, 1.4):
        f = hall.at("s", 0, z)
        f.box(-2, 2, 0.4, 0.48, -0.25, 0.25, "wood", 0.8, bottom=True, solid=True)
        u.legs(f, -1.9, 1.9, -0.22, 0.22, 0.4, "steel", 0.4)
    i.mark("puddle", -4.8, 1.0, 3)
    i.mark("soot", 3, hall.z0 + 1.2, 3)
    dress.laundry(i, hall, rear)
    rear.lamp(rear.x, rear.z, 0.6, 1)
    tubes(hall, 2)


def pharmacy():
    m, i, hall, rear = town("city-pharmacy", 18, 14, 3, "concrete", PALE, "PHARMACIE", 12, at=0, inner="tiles")
    f = m.on("s", 7.6, 7)
    for a, b in ((0.5, 0.16), (0.16, 0.5)):
        f.box(-a, a, 4.6 - b, 4.6 + b, 0.2, 0.34, "green", bottom=True)
    n = hall.on("n")
    u.counter(n, 0, 1.6, 7, top="trim", front="panel", tint=u.WHITE)
    u.till(n, 2, 1.6)
    for k in (-3, 0, 3):
        u.shelf(n, k, 2.6, 2.4, seed=k + 5, rows=6, depth=0.3, full=0.55, mat="wood", tint=0.9)
    for x in (-3, 1.5):
        u.shelf(hall.at("e", x, 2.4), 0, 2.6, 1.5, seed=int(x), full=0.4)
        u.shelf(hall.at("w", x, 2.4), 0, 2.6, 1.5, seed=int(x) + 9, full=0.4)
    f = rear.on("n")
    u.shroud(f, -5.2, 1.6)
    u.shroud(f, -4.1, 1.6)
    u.shroud(f, -3.1, 1.5, True)
    u.bed(f, 1.2, 0.9, (0.8, 0.84, 0.86))
    u.cabinet(f, 3, ajar=1)
    u.shelf(f, 5.6, 2, seed=8, full=0.5)
    i.mark("papers", 0, 1.2, 3)
    i.mark("smear", -6, 2.2, 1.2, 4)
    tubes(hall, 3, (2,))
    rear.lamp(0, rear.z, 0.7, 1)
    escape(m, "w", -9, -1, 6.9, 2)


def police():
    m, i, hall, rear = town("city-police", 24, 15, 2, "stone", (0.9, 0.92, 1.0), "POLICE", 4, at=2, steel=True, broken=0.25, ways=((-8, 1.8), (1.5, 1.8)))
    n = hall.on("n")
    u.counter(hall.at("s", -2.2, 3.4), 0, 0, 5.2, 1.1)
    for k, (x, z) in enumerate(((4.4, 0.4), (8.2, 0.4), (4.4, 3.2), (8.2, 3.2))):
        u.desk(hall.at("s", x, z - 0.5), 0, 0.45, seed=k)
    u.cabinet(n, 5, ajar=2)
    u.cabinet(n, 6)
    u.cabinet(n, 7)
    u.gunrack(hall.on("w"), -1.5, 2.8, missing=(1, 2, 5, 6))
    u.bags(hall.at("s", -7.5, 4.6), 0, 4.2, 4)
    # Two cells at the back, one of them open.
    c = rear.z1 - 1.5
    bars = rear.at("s", 0, c)
    u.bars(bars, -6.2, -3.3, rear.h)
    u.bars(bars, -3.2, -1.2, rear.h)
    u.bars(rear.at("e", 0.1, (rear.z0 + c) / 2), -(c - rear.z0) / 2, (c - rear.z0) / 2, rear.h)
    u.bars(rear.at("e", -0.05, c + 0.55), -0.55, 0.45, 2.3)
    for x in (-6.28, -3.25):
        rear.m.box(x - 0.08, x + 0.08, 0, rear.h, rear.z0, c, "concrete", 0.7, solid=True)
    f = rear.on("n")
    for x in (-5.1, -2.0):
        f.box(x - 0.9, x + 0.9, 0.4, 0.5, 0, 0.7, "steel", 0.5, bottom=True)
        f.box(x - 0.85, x + 0.85, 0.5, 0.58, 0.04, 0.66, "cloth", 0.7, ch=0.02)
        solid(f, x - 0.9, x + 0.9, 0, 0.7, 0.55)
        u.toilet(f, x + 1.35)
    i.body(-1.8, rear.z, 1.7, 0)
    u.lockers(f, 4.9, 6)
    u.lockers(f, 9.4, 5, open_one=3)
    dress.police(i, hall, rear)
    i.mark("smear", 2, 5.4, 1.4, 4)
    i.mark("papers", 6, 1.8, 3)
    tubes(hall, 3)
    rear.lamp(-3, rear.z1 - 0.7, 0.7, 1)
    rear.lamp(7, rear.z, 0.7)


def bank():
    m, i, hall, rear = town("city-bank", 20, 15, 1, "stone", (1.0, 0.94, 0.84), "BANQUE", 6, at=2, bays=5, floor="marble", steel=True, broken=0.3, ways=((-6.5, 1.6), (4.5, 2.4)))
    f = m.on("s", 0, 7.5)
    for a in (-9.4, -5.9, -2.1, 2.1, 5.9, 9.4):
        f.box(a - 0.3, a + 0.3, 0, 3, 0, 0.4, "trim", 0.95, ch=0.08)
    n = hall.on("n")
    u.counter(n, -1, 2.0, 9, 1.1, front="marble", tint=0.8)
    for k in range(4):
        n.box(-5.4 + k * 2.4, -5.34 + k * 2.4, 1.1, 2.1, 1.7, 2.3, "wood", 0.5)
    n.box(-5.4, 3.5, 2.05, 2.12, 1.95, 2.02, "gold", 0.9, bottom=True)
    for k in range(3):
        u.desk(hall.at("n", 7.4, 4.6 - k * 2.4), 0, 0.4, seed=k + 1)
    u.sofa(hall.on("w"), 0.6, 2.4, tint=(0.24, 0.32, 0.28))
    u.plant(hall.on("w"), 2.6, 0.5)
    # The vault: its door blown open, gold left behind.
    f = rear.on("n")
    for k in range(4):
        u.shelf(f, 1 + k * 2, 1.8, seed=k, rows=5, full=0.0, tint=0.45)
        for j in range(4):
            f.box(0.3 + k * 2 + j * 0.36, 0.58 + k * 2 + j * 0.36, 0.5 + (j + k) % 3 * 0.42, 0.62 + (j + k) % 3 * 0.42, 0.1, 0.36, "gold", 1.0)
    i.extrude("z", rear.z1 - 0.9, rear.z1 - 0.6, [(6.8 + c, 1.3 + s) for c, s in ((1.1, 0), (0.78, 0.78), (0, 1.1), (-0.78, 0.78), (-1.1, 0), (-0.78, -0.78), (0, -1.1), (0.78, -0.78))], "steel", 0.7)
    i.solid(5.8, 7.8, 0, 2.4, rear.z1 - 0.95, rear.z1 - 0.55)
    dress.bank(i, hall, rear)
    i.mark("soot", 4.5, hall.z0 + 0.6, 3.4)
    i.mark("papers", 2, 3.6, 3.4)
    i.mark("papers", -4, 4.6, 2.6)
    i.body(2.6, 1.6, 0.4, 1)
    tubes(hall, 3)
    rear.lamp(4, rear.z, 0.9)


def bar():
    m, i, hall, rear = town("city-bar", 15, 14, 3, "brick", (0.9, 0.8, 0.78), "BAR", 7, "fallen", at=3, inner="timber", inner_tint=1.1, floor="planks")
    w = hall.on("w")
    u.counter(w, 0, 1.6, 5.6, 1.1, tint=0.45, top="wood")
    u.shelf(w, 0, 4.4, 2.2, seed=6, rows=5, depth=0.3, mat="wood", tint=0.5, full=0.8)
    for k in range(5):
        u.stool(w, -2.2 + k * 1.1, 2.4)
    for x, z in ((1.2, 1.2), (4.8, 1.6), (1.6, 4.6), (5.2, 4.8)):
        f = hall.at("s", x, z)
        u.table(f, 0, 0, 1.0, 1.0, tint=0.55)
        u.chair(f, -0.8, 0.1, tint=0.45)
        (u.chair if x < 3 else u.fallen)(f, 0.9, 0.2)
        u.plates(f, 0, 0, n=1)
    i.mark("shards", 1, 3, 2.2)
    i.mark("pool", 5, 3.4, 2)
    i.body(4.7, 3.3, 2.4, 0)
    dress.store(rear, 7, "goods")
    rear.lamp(rear.x, rear.z, 0.6, 1)
    for x, z in ((1.4, 1.2), (5, 4.6)):
        hall.lamp(x, z, 0.8, 0, False, 7)
    hall.lamp(-4.6, 2, 0.8, 1, True, 7)


def garage():
    m, i, hall, rear = town("city-garage", 24, 16, 0, "concrete", GREY, "GARAGE", 8, bays=4, at=3, gates={0: 1, 1: 1}, floor="asphalt", floor_tint=0.8, inner="concrete", inner_tint=0.8)
    south = -math.pi / 2
    car(i, Frame(i, -9.2, 1.6, south), (0.7, 0.5, 0.16), "whole", seed=2)
    for x in (-4.6, -1.8):
        i.box(x - 0.14, x + 0.14, 0, 3.0, 0.4, 0.8, "steel", (0.75, 0.55, 0.12), solid=True)
    car(i, Frame(i, -3.2, 1.4, south, 1.3), (0.32, 0.42, 0.5), "whole", solid=False, seed=1)
    w = hall.on("w")
    e = hall.on("e")
    e.box(-3.4, 2.0, 0.85, 0.95, 0, 0.75, "wood", 0.7, bottom=True, solid=True)
    u.legs(e, -3.4, 2.0, 0, 0.75, 0.85)
    e.box(-3.4, 2, 1.2, 2.4, 0, 0.05, "panel", 0.5)
    r = random.Random(2)
    for k in range(16):
        a, b = -3.2 + (k % 8) * 0.62, 1.4 + (k // 8) * 0.5
        e.box(a, a + 0.05 + r.random() * 0.1, b, b + 0.24 + r.random() * 0.14, 0.05, 0.09, "steel", r.choice([0.7, 0.45, (0.6, 0.18, 0.14)]))
    n = hall.on("n")
    for a in (-1.0, 0, 1.0):
        u.tyres(n, a, 0.6, 5 - int(abs(a)))
    u.shelf(n, 9.5, 2.6, seed=3, kind="boxes")
    i.mark("oil", -3.2, 3.6, 3)
    i.mark("oil", 4, 3, 2)
    i.mark("tyres", -9.2, 6, 2.2, 5)
    dress.garage(rear)
    rear.lamp(rear.x, rear.z, 0.6, 1)
    tubes(hall, 3)


def clinic():
    m, i, hall, rear = town("city-clinic", 24, 15, 3, "concrete", (0.9, 0.95, 0.98), "CLINIQUE", 11, "fallen", at=1, inner="tiles", split=0.5)
    f = m.on("s", 0, 7.5)
    for a in (-10.8, 10.8):
        for p, q in ((0.42, 0.13), (0.13, 0.42)):
            f.box(a - p, a + p, 5.2 - q, 5.2 + q, 0.16, 0.26, "cloth", RED, bottom=True)
    u.counter(hall.at("s", 0, 1.8), 0, 0, 5, 1.05, front="panel", tint=u.WHITE)
    s = hall.on("e")
    for k in range(4):
        u.chair(s, -2 + k * 0.7, 0.4, -1, "cloth", (0.3, 0.46, 0.5))
    u.sofa(hall.on("w"), 0.4, 2.4, tint=(0.3, 0.46, 0.5))
    n = rear.on("n")
    beds = (-10.3, -4.6, -1.3, 2.0, 5.3, 8.6)
    for k, x in enumerate(beds):
        u.bed(n, x, 0.95, (0.74, 0.82, 0.84), k != 2)
        n.box(x + 0.8, x + 1.2, 0, 0.7, 0.05, 0.45, "panel", u.WHITE)
        for q in range(5):
            n.box(x + 1.72, x + 1.76, 0.4, 2.3, 0.2 + q * 0.42, 0.55 + q * 0.42, "cloth", (0.66, 0.8, 0.8))
        i.tube(n.at(x - 0.75, 0.05, 0.3), n.at(x - 0.75, 1.8, 0.3), 0.025, "steel", 0.8, 4)
        n.box(x - 0.85, x - 0.65, 1.45, 1.75, 0.24, 0.36, "cloth", (0.7, 0.25, 0.2), bottom=True)
    for k in (0, 3, 4):
        x = beds[k]
        i.body(x, rear.z0 + 1.1, 0, 0, 0.5)
        i.mark("pool", x + 0.4, rear.z0 + 2.6, 1.6)
    u.shroud(hall.at("s", 6.6, 3.8), 0, 0)
    u.shroud(hall.at("s", 7.8, 3.8), 0, 0)
    dress.clinic(i, hall, rear, beds)
    i.mark("smear", -5, 4, 1.4, 5, 0.4)
    i.mark("papers", 1, 4.4, 2.6)
    tubes(hall, 3)
    tubes(rear, 4, (1, 2), 0.7)


def school():
    m, i, hall, rear = town("city-school", 28, 16, 1, "brick", (1.0, 0.92, 0.84), "ÉCOLE", 14, at=2, bays=7, split=0.55, ways=((-10, 1.6), (10, 1.6)), floor="planks")
    # Two classrooms in front, the corridor and the refectory behind.
    a, b = hall.split("x", 0.0, ((hall.z0 + 1.2, 1.6),))
    for k, r in enumerate((a, b)):
        u.blackboard(city_rooms.by(r, "e" if k else "w", 1.0), 0)
        for c in range(4):
            for q in range(3):
                x, z = (1.6 + c * 2.9) * (1 if k else -1), r.z0 + 2.2 + q * 1.9
                if k == 0 and c == 1 and q == 2:
                    continue
                f = r.at("w" if k else "e", x, z)
                if (c * 3 + q + k) % 7 == 4:
                    f.box(-0.6, 0.6, 0.05, 0.75, 0, 0.06, "wood", 0.8)
                    u.fallen(f, 0.9, 0.7)
                    continue
                u.table(f, 0, 0, 1.2, 0.55, 0.7, tint=0.95)
                u.chair(f, 0, 0.5, 1)
        r.lamp(r.x, r.z, 0.85, k)
    dress.school(i, a, b, rear)
    i.mark("papers", -7, 3, 3.4)
    i.mark("papers", 6, 4, 3)
    i.mark("smear", 0.4, rear.z1 - 1, 1.2, 4, 1.3)
    tubes(rear, 3, (1,), 0.7)


def books():
    m, i, hall, rear = town("city-books", 16, 13, 2, "brick", (0.96, 0.86, 0.8), "LIBRAIRIE", 3, "burnt", at=0, floor="planks", awning=True)
    for k, x in enumerate((-2.6, 1.0, 4.6)):
        u.shelf(hall.at("e", x, 1.2), 0, 3.6, 2.2, seed=k, kind="books", mat="wood", tint=0.55, full=0.8)
        u.shelf(hall.at("w", x, 1.2), 0, 3.6, 2.2, seed=k + 9, kind="books", mat="wood", tint=0.55, full=0.65)
    w = hall.on("w")
    u.counter(hall.at("e", -5.8, 0.4), 0, 0, 2.6, tint=0.5, top="wood")
    u.till(hall.at("e", -5.8, 0.4), 0.7, 0)
    for x, z in ((-1, 3.6), (3, 4.4), (-4, 2.6)):
        i.mark("papers", x, z, 2.6)
    dress.books(i, hall, rear)
    tubes(hall, 2)
    rear.lamp(0, rear.z, 0.7)


def hotel():
    m, i, hall, rear = town("city-hotel", 20, 15, 4, "stone", (1.0, 0.92, 0.84), "HÔTEL", 13, at=2, bays=5, floor="carpetred", split=0.52, ways=((-7.4, 1.5), (0, 1.5), (7.4, 1.5)), inner="wallpaper")
    n = hall.on("n")
    u.counter(hall.at("s", 3.4, 1.7), 0, 0, 4, 1.1, tint=0.45)
    u.till(hall.at("s", 3.4, 1.7), 1.2, 0, 1.1)
    n.box(2.0, 5.2, 1.3, 2.2, 0, 0.12, "wood", 0.5, bottom=True)
    for k in range(18):
        n.box(2.15 + (k % 9) * 0.34, 2.22 + (k % 9) * 0.34, 1.45 + (k // 9) * 0.4, 1.6 + (k // 9) * 0.4, 0.12, 0.15, "gold")
    u.sofa(hall.on("w"), 1.0, 2.6)
    city_rooms.coffee(i, -7.2, 4.0, 0.7, 1.2)
    u.sofa(hall.at("n", -6.2, 6.9), 0, 2.2)
    u.plant(hall.on("e"), 2.6, 0.5)
    u.plant(hall.on("w"), -1.4, 0.5)
    left, mid = rear.split("x", -3.4, ((rear.z1 - 1.0, 1.5),), "wallpaper")
    mid, right = mid.split("x", 3.4, ((rear.z1 - 1.0, 1.5),), "wallpaper")
    for k, r in enumerate((left, mid, right)):
        f = r.on("n")
        c = (r.x0 + 0.95 - r.x, -0.1, r.x0 + 1.3 - r.x)[k]
        u.bed(f, c, 1.6, RED if k != 1 else (0.3, 0.36, 0.5), k != 1)
        f.box(c + 0.9, c + 1.32, 0, 0.55, 0.05, 0.45, "wood", 0.5)
        r.lamp(r.x, r.z, 0.7, k == 1, False, 6)
    i.body(left.x0 + 1.25, left.z0 + 1.15, 0, 0, 0.56)
    i.body(left.x0 + 0.65, left.z0 + 1.2, 0.1, 0, 0.56)
    i.mark("pool", left.x0 + 1.4, left.z0 + 2.8, 1.4)
    dress.hotel(i, hall, (left, mid, right))
    i.mark("hand", right.x, right.z1 - 0.6, 1.2)
    # Luggage nobody came back for.
    for x, z, t in ((0.4, 4.8, (0.45, 0.25, 0.16)), (1.1, 5.2, (0.24, 0.3, 0.4)), (-0.6, 3.4, (0.5, 0.42, 0.2))):
        i.box(x, x + 0.6, 0.05, 0.5, z, z + 0.25, "cloth", t, ch=0.03)
    tubes(hall, 3)
    escape(m, "e", 10, 0, 6.9, 3)


def cinema():
    m, i, hall, rear = town("city-cinema", 20, 20, 1, "brick", (0.86, 0.76, 0.76), "CINÉMA", 10, at=2, bays=5, floor="carpetred", split=0.26, inner="cloth", inner_tint=(0.4, 0.12, 0.12), sides=False, broken=0.7)
    f = m.on("s", 0, 10)
    f.box(-6, 6, 3.72, 4.7, 0, 2.6, "panel", (0.6, 0.18, 0.16), ch=0.06, bottom=True)
    for k in range(14):
        f.box(-5.8 + k * 0.86, -5.62 + k * 0.86, 3.8, 3.98, 2.6, 2.68, "flicker" if k % 3 == 0 else "lamp", bottom=True)
    f.text("CE SOIR", 0, 4.1, 0.1, "lamp", 0.8, d=2.6)
    m.light(0, 3.4, 11.4, 13, 1.0, 0, 1)
    u.counter(hall.at("s", -5, hall.z0 + 1.6), 0, 0, 5, tint=(0.6, 0.18, 0.16), front="panel")
    u.till(hall.at("s", -5, hall.z0 + 1.6), 1.6, 0)
    hall.at("s", -6.4, hall.z0 + 1.6).box(-0.45, 0.45, 1.02, 1.9, -0.3, 0.3, "panel", (0.75, 0.25, 0.2))
    n = rear.on("n")
    n.box(-4.95, 4.95, 0.9, 3.15, 0.05, 0.12, "static", 0.7, bottom=True)
    n.box(-4.95, 4.95, 0.75, 0.9, 0, 0.3, "wood", 0.3, bottom=True)
    i.light(0, 2, rear.z0 + 3, 12, 0.7, 0, 1)
    for q in range(5):
        for s in (-1, 1):
            g = rear.at("n", s * 4.6, rear.z0 + 5.4 + q * 1.6)
            for k in range(8):
                a = -2.4 + k * 0.62
                if (k * 3 + q * 5) % 13 == 6:
                    continue
                g.box(a, a + 0.54, 0.05, 0.46, 0, 0.5, "cloth", RED)
                g.box(a, a + 0.54, 0.4, 1.02, -0.12, 0.05, "cloth", (0.5, 0.12, 0.1), ch=0.04)
            c, e = g.at(-2.4, 0, -0.12), g.at(2.5, 0, 0.5)
            i.solid(c[0], e[0], 0, 0.95, c[2], e[2])
    for x, z, p in ((-3.4, 6.4, 0), (4.2, 8.1, 1), (0, 9.4, 1)):
        i.body(x, rear.z0 + z + 0.3, z, p)
        i.mark("pool", x, rear.z0 + z, 1.8)
    dress.cinema(i, hall, rear)
    i.mark("rubbish", 3, hall.z, 3)
    tubes(hall, 3)
    rear.lamp(0, rear.z1 - 2, 0.5, 1)


def homes(name, seed, mat, tint, floors, state, w=22):
    """A staircase between two flats, and what became of the families."""
    m, i, hall, rear = town(name, w, 15, floors, mat, tint, None, seed, state, at=1 if seed % 2 or w == 20 else 2, floor="planks", inner="wallpaper", split=0.55, broken=0.45, ways=((-w * 0.3, 1.5), (w * 0.3, 1.5)))
    a, b = hall.split("x", 0.0, ((hall.z0 + 1.1, 1.6),), "wallpaper")
    for k, r in enumerate((a, b)):
        u.television(r.on("e" if k == 0 else "w"), -0.6, on=k == seed % 2)
        r.lamp(r.x, r.z, 0.85, k != seed % 2, False, 8)
    sx = 1.4 if seed % 2 else -1.4
    c, d = rear.split("x", rear.x + sx, ((rear.z1 - 0.95, 1.5),), "wallpaper")
    city_rooms.home((a, b, c, d), w, sx, seed, -0.25 * w if seed % 2 or w == 20 else 0, state)
    if seed % 2:
        g = d.at("s", d.x + 2.6, d.z1 - 1.4)
        for x, s in ((-1.2, False), (0, False), (1.0, True)):
            u.shroud(g, x, 0, s)
        i.mark("hand", d.x, d.z1 - 0.4, 1.2)
    else:
        i.body(sx + 2.5, d.z0 + 1.15, 0, 0, 0.56)
        i.body(b.x + 0.4, b.z + 0.8, 1.2, 1)
        i.mark("pool", b.x + 0.4, b.z + 0.8, 2)
        i.mark("smear", b.x - 1.6, b.z + 1.6, 1.2, 4.4, 0.9)
    i.mark("papers", a.x, a.z, 2.6)
    c.lamp(c.x, c.z, 0.75, 0, False, 6)
    d.lamp(d.x, d.z, 0.55, 1, False, 6)
    escape(m, "w", -w / 2, -1, 6.9, max(1, floors - 1)) if state != "fallen" else None


def press():
    m, i, hall, rear = town("city-press", 18, 14, 4, "concrete", GREY, "JOURNAL", 1, at=3, bays=4, floor="lino", sign_state="down")
    for k, (x, z) in enumerate(((-6, 0.4), (-2.6, 0.4), (0.8, 0.4), (-6, 3.4), (-2.6, 3.4), (0.8, 3.4))):
        u.desk(hall.at("s", x, z - 0.6), 0, 0.45, seed=k)
    for k in range(4):
        u.cabinet(hall.on("e"), -3 + k * 0.95, ajar=k if k < 3 else -1)
    n = rear.on("n")
    n.box(-3.6, 1.2, 0.05, 1.5, 0.7, 2.3, "panel", (0.32, 0.4, 0.36), ch=0.06, solid=True)
    for k in range(4):
        i.extrude("z", rear.z0 + 0.6, rear.z0 + 2.4, [(-2.9 + k * 1.1 + c, 1.6 + s) for c, s in ((0.38, 0), (0.27, 0.27), (0, 0.38), (-0.27, 0.27), (-0.38, 0), (-0.27, -0.27), (0, -0.38), (0.27, -0.27))], "steel", 0.7)
    n.box(-3.4, 1.0, 1.96, 1.98, 0.8, 2.2, "paper", 0.95)
    dress.press(i, hall, rear)
    i.mark("papers", -4, 2.2, 3.4)
    i.mark("papers", 2.6, 2.8, 3)
    i.mark("papers", 0, rear.z, 3)
    i.body(3.6, 4.4, 0.6, 1)
    tubes(hall, 3)
    tubes(rear, 2, (0,))


def firehouse():
    m, i, hall, rear = town("city-fire", 22, 17, 1, "brick", (0.98, 0.76, 0.7), "POMPIERS", 15, bays=4, at=3, gates={0: 1, 1: 1, 2: 0}, floor="asphalt", floor_tint=0.9, inner="tiles", split=0.66)
    engine(i, -2.7, 2.4, "s")
    e, w, n = hall.on("e"), hall.on("w"), hall.on("n")
    for k in range(6):
        w.box(-3 + k * 0.9, -2.5 + k * 0.9, 0.9, 1.9, 0, 0.3, "cloth", (0.72, 0.52, 0.16), ch=0.05)
        w.box(-2.95 + k * 0.9, -2.55 + k * 0.9, 2.05, 2.3, 0.02, 0.32, "cloth", RED, ch=0.06)
        w.box(-2.95 + k * 0.9, -2.55 + k * 0.9, 0.05, 0.35, 0.05, 0.4, "rubber", 0.9)
    u.lockers(e, -1, 6, (0.66, 0.2, 0.17), 2)
    u.tyres(n, 9, 0.7, 3)
    f = rear.on("n")
    for k in range(4):
        u.bunk(f, -9 + k * 2.2, k)
    u.table(rear.at("s", 4.6, rear.z), 0, 0, 2.6, 1)
    for a in (-0.8, 0, 0.8):
        u.chair(rear.at("s", 4.6, rear.z), a, 0.9, 1)
    u.kitchen(f, 6.4, 4, 3)
    i.mark("puddle", 4, 4, 3.4)
    tubes(hall, 3)
    tubes(rear, 3)


def ruin():
    """Nothing left to visit: three walls and the heap of the floors."""
    from common import new
    m = new("city-ruin")
    m.wall("z", -7, -6.6, -10, 10, 0, 7, "brick", 0.8, [(-6, 1, 1.6, 1.8, False), (0, 1, 1.6, 1.8, False), (6, 1, 1.6, 1.8, False), (-6, 4.4, 1.6, 1.6, False), (0, 4.4, 1.6, 1.6, False)], side="brick")
    m.wall("x", -10, -9.6, -6.6, 5, 0, 5, "brick", 0.75, [(-2, 1, 1.6, 1.8, False)], side="brick")
    m.wall("x", 9.6, 10, -6.6, 1, 0, 3.4, "brick", 0.8, side="brick")
    m.box(-10, 10, -0.3, 0.05, -7, 7, "concrete", 0.55)
    for x, h in ((-10, 7), (-5, 3), (9.4, 5)):
        m.box(x, x + 0.6, 0, h, 6, 6.6, "concrete", 0.7, solid=True)
    m.box(-9.6, -3, 3.6, 3.9, -6.6, -2.4, "concrete", 0.6, bottom=True)
    rubble(m, 1.5, -2, 12, 7, 3.4, 5)
    rubble(m, -6, 1.5, 5, 6, 1.8, 6)
    rubble(m, 7, 3.6, 5, 4, 1.2, 7, solid=False)
    m.fire(4, 1.2, 0.5, 1.3)
    m.mark("soot", 0, 0, 14)


def build():
    diner()
    grocery()
    laundromat()
    pharmacy()
    police()
    bank()
    bar()
    garage()
    clinic()
    school()
    books()
    hotel()
    cinema()
    homes("city-homes-a", 17, "concrete", (0.96, 0.9, 0.84), 4, "whole")
    homes("city-homes-b", 18, "brick", BRICK, 3, "burnt")
    homes("city-homes-c", 21, "concrete", GREY, 5, "fallen", 24)
    homes("city-homes-d", 16, "plaster", SAND, 2, "whole", 20)
    press()
    firehouse()
    ruin()
