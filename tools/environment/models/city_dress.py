"""Sector 2, what the trades keep behind their counters: each function dresses the two rooms of one building."""
import furniture as u
from city_rooms import PAINTS, TEAL, basket, bench, bicycle, by, chest, clock, coats, coffee, curtains, frames, heap, lampstand, line, mirror, pallet, pinned, posts, poster, rack, radiator, rug, screen, suitcase, trolley, vending, wall_map, wardrobe, wash, whiteboard
from common import RED
from market_rooms import sacks, stairs

GREEN, CREAM = (0.3, 0.44, 0.32), (0.86, 0.8, 0.66)


def rolls(m, x, z, n=2):
    """Reels of newsprint, standing."""
    for k in range(n):
        a = x + k * 0.95
        m.lathe(a, z, [(0.44, 0.05), (0.44, 1.1), (0.1, 1.1), (0.1, 1.0), (0, 1.0)], 12, "paper", 0.92 - k * 0.05)
        m.solid(a - 0.42, a + 0.42, 0, 1.1, z - 0.42, z + 0.42)


def store(r, seed, kind="boxes"):
    """A stock room, the back door left free."""
    m, back = r.m, -0.3 * (r.w + 0.6)
    e = r.x1
    u.shelf(by(r, "w", r.z), 0, min(3.2, r.d - 1.2), 2.4, seed=seed, kind="boxes", full=0.7)
    u.shelf(by(r, "n", back + 2.6), 0, 2.6, 2.4, seed=seed + 3, kind="goods", full=0.6)
    u.shelf(by(r, "s", r.x - 0.2), 0, min(4.2, r.w * 0.36), 2.4, seed=seed + 5, kind=kind, full=0.65)
    u.box_pile(by(r, "e", r.z0 + 0.9), 0, 0.5, seed)
    u.box_pile(by(r, "e", r.z0 + 2.4), 0, 0.5, seed + 1)
    sacks(m, e - 2.6, r.z0 + 0.5, 3)
    pinned(by(r, "n", back + 4.8), 1.2, 1.2, 0.9, seed)
    clock(by(r, "s", r.x + 0.4), 2.75)
    m.mark("rubbish", r.x + 1.4, r.z, 2.2)
    m.mark("smear", back + 0.4, r.z0 + 1.6, 1.0, 3, 0.2)


def grocery(i, hall, rear):
    store(rear, 5, "goods")
    pallet(i, -3.4, -4.7, 1)
    pallet(i, 0.6, -4.7, 2, 2)
    pallet(i, 4.6, -4.7, 3)
    # The cold room, its door ajar.
    f = by(rear, "n", 5.2)
    f.box(-0.75, 0.75, 0.05, 2.3, 0, 0.1, "steel", 0.8)
    f.box(-0.6, 0.6, 0.1, 2.15, 0.1, 0.2, "panel", 0.95, ch=0.03)
    f.box(0.38, 0.46, 0.95, 1.35, 0.2, 0.28, "steel", 0.4)
    for k in range(3):
        x = 9.0 + (k % 2) * 0.1
        i.box(x, x + 0.7, 0.05 + k * 0.3, 0.33 + k * 0.3, -3.3, -2.8, "wood", 0.9)
        i.box(x + 0.05, x + 0.65, 0.33 + k * 0.3, 0.36 + k * 0.3, -3.25, -2.85, "cloth", PAINTS[k + 1])
    i.solid(9, 9.8, 0, 1, -3.3, -2.8)
    for k, x in enumerate((-4.6, -0.4, 4.0)):
        poster(by(hall, "n", x), 1.0, 1.0, 1.3, PAINTS[(k * 2 + 1) % 6])
    u.box_pile(by(hall, "w", 0.4), 0, 0.5, 4)
    pallet(i, 9.6, 5.6, 5, 2)


def laundry(i, hall, rear):
    m = i
    store(rear, 9)
    rack(m, 0.2, -4.1, 2.4, 2)
    n = by(hall, "n", 0)
    u.shelf(n, 0, 3.2, 2.1, seed=3, depth=0.4, full=0.8)
    poster(by(hall, "n", 2.9), 1.1, 0.9, 1.2, TEAL)
    poster(by(hall, "n", -2.9), 1.1, 0.9, 1.2, PAINTS[1])
    clock(by(hall, "n", 3.8), 2.6)
    # Folding table, irons, baskets nobody will fetch.
    f = hall.at("s", -3.4, 4.0)
    u.table(f, 0, 0, 2.2, 0.8, 0.88, mat="trim", tint=0.9)
    for k in range(4):
        f.box(-0.95 + k * 0.5, -0.57 + k * 0.5, 0.88, 1.0 + k % 3 * 0.07, -0.25, 0.2, "cloth", PAINTS[(k * 2) % 6] if k % 2 else 0.92, ch=0.03)
    for k, (x, z) in enumerate(((-1.7, 4.4), (-5.1, 4.2), (2.8, 0.3), (-2.7, 0.6), (4.9, 4.4), (5.6, 3.9))):
        basket(m, x, z, k)
    for k, (x, z) in enumerate(((3.4, 1.8), (-4.6, 2.4), (0.6, 4.2))):
        heap(m, x, z, k * 2)
    line(m, (-6.7, 0.6), (-2.6, 0.6), 2.3, 1)
    line(m, (3.2, 3.2), (7.0, 3.2), 2.3, 3)
    vending(by(hall, "w", 0.2), TEAL)
    u.box_pile(by(hall, "e", 4.0), 0, 0.5, 2)


def police(i, hall, rear):
    m = i
    # Hall: the case on the wall, the queue that never moved.
    pinned(by(hall, "n", 9.4), 2.8, 0.95, 1.25, 2, True)
    wall_map(by(hall, "n", -3.4), 2.6, 1.1, 1.5)
    pinned(by(hall, "n", -5.8), 1.3, 1.1, 1.0, 4)
    clock(by(hall, "n", -1.4), 2.6)
    bench(m, -4.4, -1.4, 2.4)
    u.plant(by(hall, "n", -0.3), 0, 0.4)
    u.desk(hall.at("s", -3.2, 0.4), 0, 0.45, seed=3)
    u.desk(hall.at("s", -0.9, 0.4), 0, 0.45, seed=5)
    f = hall.at("s", -2.2, 3.4)
    u.till(f, -1.4, 0, 1.1)
    for k in range(3):
        f.box(0.2 + k * 0.5, 0.5 + k * 0.5, 1.1, 1.13 + k * 0.03, -0.2, 0.1, "paper", 0.95)
    coats(by(hall, "w", 0.4), 1.6, 2)
    chest(by(hall, "s", -8.1), 1.2, 0.8, 0.5, 0)
    u.cabinet(by(hall, "e", 6.0), 0, ajar=1)
    u.cabinet(by(hall, "e", 0.4), 0)
    vending(by(hall, "e", -0.9), (0.2, 0.3, 0.5))
    i.mark("papers", -2, 5, 2.6)
    # Behind the cells: evidence, and where the questions were asked.
    s = by(rear, "s", 5.4)
    u.shelf(s, 1.2, 2.2, 2.3, seed=4, kind="boxes", full=0.85)
    u.shelf(s, -1.2, 2.2, 2.3, seed=8, kind="boxes", full=0.7)
    bench(m, 5.0, -5.6, 2.2)
    u.gunrack(by(rear, "e", -4.6), 0, 2.2, missing=(0, 1, 3, 4, 6))
    f = rear.at("s", 9.0, -3.9)
    u.table(f, 0, 0, 1.4, 0.8, mat="steel", tint=0.6)
    u.chair(f, 0, 0.75, 1, "steel", 0.4)
    u.chair(f, 0, -0.75, -1, "steel", 0.4)
    f.box(-0.3, 0.1, 0.76, 0.78, -0.2, 0.15, "paper", 0.95)
    u.shelf(by(rear, "w", -5.6), 0, 2.4, 2.2, seed=6, kind="boxes", full=0.6)
    u.box_pile(by(rear, "w", -3.2), 0, 0.5, 6)
    frames(by(rear, "s", -4.2), (2, 5, 1), 1.2, 1.6)
    pinned(by(rear, "s", -1.2), 1.8, 1.1, 1.0, 1)


def bank(i, hall, rear):
    m = i
    posts(m, -4.6, 1.2, 2.1, 5)
    posts(m, -4.6, 1.2, 3.7, 5)
    for k, x in enumerate((-4.2, -2.0, 1.4)):
        poster(by(hall, "n", x), 1.3, 1.0, 1.3, (GREEN, PAINTS[0], RED)[k])
    clock(by(hall, "n", -0.3), 2.7, 0.3)
    f = hall.at("s", -4.4, 5.6)
    u.table(f, 0, 0, 1.8, 0.6, 1.05, tint=0.4)
    for k in range(4):
        f.box(-0.75 + k * 0.4, -0.5 + k * 0.4, 1.05, 1.06 + k % 2 * 0.04, -0.15, 0.12, "paper", 0.95)
    rug(m, -8.2, 1.9, 1.6, 2.6, GREEN)
    coffee(m, -7.9, 1.9, 0.6, 1.1)
    u.plant(by(hall, "s", 9.0), 0, 0.5)
    u.plant(by(hall, "s", -9.0), 0, 0.5)
    frames(by(hall, "e", 0.6), (3, 0), 1.3, 1.6)
    u.cabinet(by(hall, "e", 5.6), 0, ajar=2)
    # Notes blown over the floor.
    for k in range(26):
        x, z = 3.4 + (k * 37 % 50 - 25) * 0.09, 2.2 + (k * k * 11 % 47 - 23) * 0.1
        m.box(x, x + 0.16, 0.055, 0.06, z, z + 0.08, "paper", (0.4, 0.62, 0.4))
    # The strong room behind its bars: boxes emptied one by one.
    bars = rear.at("w", -0.9, rear.z)
    u.bars(bars, rear.z0 - rear.z, -0.9, 3.2)
    u.bars(bars, 0.75, rear.z1 - rear.z, 3.2)
    leaf = rear.at("s", -0.9, rear.z + 0.75)
    u.bars(leaf, -1.45, 0, 2.4)
    e = by(rear, "e", rear.z)
    e.box(-2.3, 2.3, 0, 2.3, 0, 0.45, "steel", 0.4, solid=True)
    for k in range(60):
        a, b = -2.22 + (k % 10) * 0.45, 0.12 + (k // 10) * 0.36
        if k * 7 % 11 < 3:
            e.quad(a, a + 0.4, b, b + 0.31, 0.455, "dark")
            e.box(a, a + 0.03, b, b + 0.31, 0.45, 0.8, "steel", 0.7)
        else:
            e.box(a, a + 0.4, b, b + 0.31, 0.45, 0.47, "steel", 0.7)
            e.box(a + 0.3, a + 0.34, b + 0.12, b + 0.18, 0.47, 0.5, "gold", 0.8)
    f = rear.at("s", 3.6, rear.z - 0.1)
    u.table(f, 0, 0, 2.0, 0.9, mat="steel", tint=0.5)
    for k in range(9):
        a, b = -0.8 + (k % 5) * 0.32, -0.25 + (k // 5) * 0.3
        f.box(a, a + 0.24, 0.76, 0.84 + k % 3 * 0.05, b, b + 0.14, "gold" if k % 4 == 1 else "paper", 1.0 if k % 4 == 1 else (0.42, 0.6, 0.42))
    for x, z in ((1.0, -3.0), (2.0, -2.7)):
        sacks(m, x, z, 1, CREAM)
    u.desk(by(rear, "w", -4.4), 0, 0.5, seed=4)
    u.cabinet(by(rear, "w", -2.7), 0, ajar=0)
    wardrobe(by(rear, "s", -3.6), 1.4, 0.4)
    u.shelf(by(rear, "n", -3.0), 0, 2.2, 2.0, seed=5, kind="books", mat="wood", tint=0.5)
    rug(m, -4.4, -4.4, 2.4, 1.8, GREEN)
    frames(by(rear, "w", -4.4), (1, 4), 0.9, 1.6)


def clinic(i, hall, rear, beds):
    m = i
    n = rear.on("n")
    # Four more beds against the partition, heads to the wall.
    for k, x in enumerate((-4.8, -1.6, 1.6, 4.8)):
        f = by(rear, "s", x)
        u.bed(f, 0, 0.95, (0.74, 0.82, 0.84), k != 1)
        f.box(0.7, 1.1, 0, 0.7, 0.05, 0.45, "panel", u.WHITE)
        if k < 3:
            screen(m, "z", x + 1.6, rear.z1 - 1.9, rear.z1 - 0.2, (0.6, 0.76, 0.78), 2.2)
        m.tube(f.at(-0.7, 0.05, 0.3), f.at(-0.7, 1.8, 0.3), 0.025, "steel", 0.8, 4)
        f.box(-0.8, -0.6, 1.45, 1.75, 0.24, 0.36, "cloth", 0.9, bottom=True)
        f.box(-0.25, 0.1, 1.2, 1.5, 0.01, 0.03, "paper", 0.95)
    m.body(1.6, rear.z1 - 1.1, 3.14, 0, 0.5)
    m.mark("pool", -1.0, rear.z1 - 2.4, 1.6)
    for x, z in ((-3.4, -3.7), (3.4, -3.5)):
        trolley(m, x, z)
    trolley(m, -10.9, -3.6, "z")
    u.shelf(by(rear, "w", -1.6), 0, 1.6, 2.0, seed=7, full=0.6)
    basket(m, 9.6, -0.7, 4)
    poster(by(rear, "s", -10.2), 1.2, 0.9, 1.2, TEAL)
    clock(by(rear, "s", 0), 2.75)
    for x in beds:
        n.box(x - 0.2, x + 0.15, 1.25, 1.55, 0.005, 0.03, "paper", 0.95)
    # The waiting room: two rows of seats back to back, magazines, a number called too late.
    w = hall.on("n")
    w.text("ACCUEIL", 0, 2.45, 0.055, "cloth", RED)
    u.cabinet(w, -2.6, ajar=1)
    u.cabinet(w, -1.6)
    u.shelf(w, 1.6, 2.4, 1.9, seed=6, kind="boxes", full=0.7, depth=0.35)
    f = hall.at("s", 0, 1.8)
    u.till(f, 1.2, 0, 1.05)
    f.box(-1.6, -1.1, 1.05, 1.1, -0.2, 0.15, "paper", 0.95)
    for z, s in ((4.2, 1), (4.9, -1)):
        f = hall.at("s", 1.4, z)
        for k in range(6):
            if s > 0 and k == 4:
                continue
            u.chair(f, -1.9 + k * 0.72, 0, s, "cloth", TEAL)
    m.solid(-0.8, 3.4, 0, 0.5, 4.0, 5.1)
    u.fallen(hall.at("s", 3.0, 3.0), 0, 0)
    coffee(m, -9.5, 3.0, 0.7, 1.1)
    rug(m, -9.6, 3.0, 2.0, 3.0, TEAL, (0.8, 0.82, 0.78))
    vending(by(hall, "n", 5.4), (0.24, 0.42, 0.56))
    u.plant(by(hall, "w", 6.4), 0, 0.5)
    u.plant(by(hall, "n", -5.8), 0, 0.4)
    poster(by(hall, "n", -10.2), 1.1, 1.0, 1.4, (0.74, 0.8, 0.78))
    poster(by(hall, "n", 4.2), 1.2, 0.8, 1.1, PAINTS[1])
    coats(by(hall, "w", 0.9), 1.2, 1)


def school(i, a, b, rear):
    m = i
    for k, r in enumerate((a, b)):
        s = 1 if k else -1
        edge = r.x1 if k else r.x0
        # The teacher's desk, globe and all, the maps, the drawings of the week.
        f = r.at("ew"[1 - k], edge - s * 1.75, 5.7)
        u.desk(f, 0, 0, screen=False, seed=1 + k)
        x, _, z = f.at(-0.45, 0, 0)
        m.lathe(x, z, [(0.1, 0.75), (0.02, 0.79), (0.02, 0.84), (0.12, 0.9), (0.16, 1.0), (0.12, 1.1), (0, 1.15)], 9, "cloth", (0.3, 0.48, 0.62))
        wall_map(by(r, "n", s * 5.4), 2.8, 1.0, 1.7)
        u.shelf(by(r, "n", s * 7.9), 0, 1.6, 1.4, seed=30 + k, kind="books", mat="wood", tint=0.7)
        u.shelf(by(r, "n", s * 2.9), 0, 1.6, 1.4, seed=33 + k, kind="goods", mat="wood", tint=0.7)
        pinned(by(r, "w" if k else "e", 4.6), 4.4, 1.0, 1.2, 3 + k)
        coats(by(r, "n", s * 12.3), 1.8, k)
        clock(by(r, "n", s * 1.2), 2.6)
        for q in range(9):
            if (q * 5 + k) % 4:
                x, z = s * (1.6 + (q % 3) * 2.9) + s * 0.5, r.z0 + 2.2 + (q // 3) * 1.9 + 0.75
                m.box(x - 0.13, x + 0.13, 0.05, 0.4, z - 0.09, z + 0.09, "cloth", PAINTS[q % 6], ch=0.04)
        radiator(by(r, "w" if not k else "e", 6.6), 1.4)
    # The corridor: lockers all along, bags dropped before them.
    for k, x in enumerate((-6.6, -2.4, 1.8, 6.4)):
        u.lockers(by(rear, "s", x), 0, 8, ((0.7, 0.45, 0.2), (0.3, 0.46, 0.5))[k % 2], 2 + k)
    for k, x in enumerate((-7.8, -4.4, -1.2, 0.4, 3.7, 8.0)):
        m.box(x, x + 0.34, 0.05, 0.45, rear.z1 - 0.95 + k % 2 * 0.1, rear.z1 - 0.7 + k % 2 * 0.1, "cloth", PAINTS[k], ch=0.05)
    # The refectory: long tables with their benches, the hatch, the kitchen behind.
    for k, x in enumerate((-3.6, 1.6, 6.6)):
        f = rear.at("s", x, -4.7)
        u.table(f, 0, 0, 3.2, 0.8, 0.72, tint=0.9)
        u.plates(f, -0.5, -0.1, 0.72, 4)
        u.plates(f, 0.9, 0.15, 0.72, 2)
        bench(m, x, -5.4, 3.0)
        if k != 1:
            bench(m, x, -4.0, 3.0)
        else:
            m.box(x - 1.5, x + 1.5, 0.05, 0.41, -4.1, -4.03, "wood", 0.75)
    f = rear.at("w", 11.2, -5.2)
    u.counter(f, 0, 0, 3.6, 0.95, 0.7, top="steel", front="panel", tint=0.8)
    for k in range(4):
        f.box(-1.6 + k * 0.8, -0.95 + k * 0.8, 0.95, 1.0, -0.25, 0.25, "steel", 0.35)
        f.box(-1.55 + k * 0.8, -1.0 + k * 0.8, 1.0, 1.03, -0.2, 0.2, "cloth", PAINTS[(k + 1) % 6])
    u.kitchen(by(rear, "e", -5.4), 0, 3.6, 2)
    u.fridge(by(rear, "e", -2.9), 0, True)
    u.shelf(by(rear, "n", -5.6), 0, 2.6, 1.5, seed=20, kind="books", mat="wood", tint=0.7)
    wall_map(by(rear, "n", -2.4), 2.4, 1.1, 1.5)
    pinned(by(rear, "n", 1.2), 3.4, 1.0, 1.2, 5)
    frames(by(rear, "n", 5.2), (1, 3, 5, 2), 0.9, 1.4)
    u.shelf(by(rear, "w", -5.8), 0, 2.4, 1.9, seed=24, kind="books", mat="wood", tint=0.7)
    coats(by(rear, "w", -3.2), 2.0, 3)
    bench(m, -13.1, -3.2, 1.8, "z")
    u.shelf(by(rear, "n", -11.6), 0, 2.4, 1.5, seed=26, kind="boxes", mat="wood", tint=0.7)
    # A game of hopscotch chalked where they waited.
    for k in range(6):
        x = -10.6 + (k % 2) * 0.5 * (k in (2, 3))
        m.box(x, x + 0.42, 0.05, 0.056, -6.4 + k * 0.5, -6.0 + k * 0.5, "paper", PAINTS[k])


def garage(rear):
    store(rear, 8)
    pallet(rear.m, -1.0, -5.0, 3, 2)
    for k, x in enumerate((3.4, 4.3, 5.2)):
        u.tyres(by(rear, "n", x), 0, 0.5, 5 - k)
    wardrobe(by(rear, "s", 4.6), 1.6, 0.4)
    bicycle(rear.m, -9.8, -7.2)


def books(i, hall, rear):
    m = i
    n = by(rear, "n", -1.6)
    u.shelf(n, 0, 2.4, 2.4, seed=14, rows=5, kind="books", mat="wood", tint=0.6, full=0.85)
    u.sofa(by(rear, "n", 1.4), 0, 1.8, tint=GREEN)
    u.shelf(by(rear, "n", 6.6), 0, 1.7, 2.2, seed=4, rows=5, kind="books", mat="wood", tint=0.6)
    for k, x in enumerate((-2.2, 0.2, 2.6)):
        u.shelf(by(rear, "s", x), 0, 2.2, 2.3, seed=k + 40, rows=5, kind="books", mat="wood", tint=0.55, full=0.7)
    u.desk(by(rear, "w", -4.2), 0, 0.45, seed=3)
    rug(m, 1.4, -4.2, 2.6, 1.7, PAINTS[3])
    coffee(m, 1.4, -4.5)
    lampstand(m, 3.0, -6.0)
    u.kitchen(by(rear, "e", -4.0), 0, 2.2, 1)
    frames(by(rear, "w", -4.2), (0, 3), 0.9, 1.6)
    # Piles read by nobody, and those that slid.
    for k, (x, z) in enumerate(((4.0, -5.4), (-3.2, -3.4), (-5.9, -2.6), (3.6, -3.2), (6.4, 0.2), (6.6, 4.9), (-1.0, 5.2), (2.7, 5.3))):
        for q in range(3 + k % 4):
            a = (q * 7 + k) % 3 * 0.03
            m.box(x - 0.17 + a, x + 0.13 + a, 0.05 + q * 0.07, 0.115 + q * 0.07, z - 0.12 + a, z + 0.1 + a, "cloth", PAINTS[(q + k) % 6])
    # The table of the new titles, the reading corner.
    f = hall.at("s", 1.0, 4.9)
    u.table(f, 0, 0, 2.2, 0.9, 0.8, tint=0.5)
    for k in range(10):
        a, b = -0.98 + (k % 5) * 0.41, -0.36 + (k // 5) * 0.38
        f.box(a, a + 0.24, 0.8, 0.86 + (k * 3) % 4 * 0.05, b, b + 0.3, "cloth", PAINTS[k % 6])
    u.sofa(by(hall, "e", 4.9), 0, 1.2, tint=PAINTS[3])
    poster(by(hall, "n", 0), 1.2, 1.2, 1.4, PAINTS[0])
    poster(by(hall, "n", -2.2), 1.2, 0.9, 1.3, PAINTS[1])
    poster(by(hall, "n", 2.2), 1.2, 0.9, 1.3, PAINTS[5])
    u.shelf(by(hall, "e", 0.0), 0, 2.4, 2.2, seed=50, rows=5, kind="books", mat="wood", tint=0.55)


def hotel(i, hall, rooms):
    m = i
    left, mid, right = rooms
    for k, r in enumerate(rooms):
        paint = (RED, (0.3, 0.36, 0.5), GREEN)[k]
        bed = (left.x0 + 0.95, mid.x - 0.1, right.x0 + 1.3)[k]
        mat = (-6.0, 0.5, right.x0 + 1.7)[k]
        rug(m, mat, r.z0 + 3.2, 2.6, 1.7, paint)
        frames(by(r, "n", bed), (k, k + 3), 0.8, 1.55)
        wash(r, "e" if k == 2 else "w", r.z0 + 4.3 if k == 0 else r.z0 + 2.1 if k == 1 else r.z0 + 2.1, paint)
        suitcase(m, mat + 0.2, r.z0 + 3.5, k, True)
    # Left: the couple who stayed. Dresser and wardrobe by the door they had barred.
    chest(by(left, "s", -5.5), 1.3, 0.8, 0.45, 2)
    mirror(by(left, "s", -5.5), 1.05)
    wardrobe(by(left, "e", left.z0 + 1.5), 1.6, 0.42, True)
    heap(m, -5.4, left.z0 + 2.0, 1)
    # Middle: packed in a hurry.
    wardrobe(by(mid, "e", mid.z0 + 1.2), 1.6, 0.42, True)
    u.television(by(mid, "e", mid.z0 + 3.4), 0)
    heap(m, 1.7, mid.z0 + 3.2, 3)
    frames(by(mid, "e", mid.z0 + 3.4), (4,), 1, 1.75)
    curtains(by(right, "n", 6), 1.6, 2.7, 1.1, GREEN)
    # Right: the desk of a letter never sent.
    u.desk(by(right, "s", 5.3), 0, 0.42, screen=False, seed=3)
    frames(by(right, "s", 5.3), (2, 5), 0.9, 1.6)
    wardrobe(by(right, "w", right.z0 + 3.4), 1.5, 0.42)
    suitcase(m, 7.6, right.z0 + 3.8, 1)
    # The lobby: the lift stuck open, a trolley of bags, the clock.
    f = by(hall, "n", -3.8)
    f.box(-1.0, 1.0, 0, 2.5, 0, 0.08, "gold", 0.55)
    f.quad(-0.8, 0.8, 0.05, 2.3, 0.085, "dark")
    for a, b in ((-0.8, -0.28), (0.1, 0.8)):
        f.box(a, b, 0.05, 2.3, 0.085, 0.12, "steel", 0.8)
    f.box(-0.3, 0.3, 2.32, 2.46, 0.08, 0.1, "screen", 0.8)
    x, z = -2.9, 3.0
    for a in (-0.6, 0.6):
        m.tube((x + a, 0.2, z), (x + a, 1.8, z), 0.03, "gold", 0.8, 5)
    m.tube((x - 0.6, 1.8, z), (x + 0.6, 1.8, z), 0.03, "gold", 0.8, 5)
    m.box(x - 0.7, x + 0.7, 0.14, 0.22, z - 0.35, z + 0.35, "cloth", RED, bottom=True)
    for k in range(3):
        m.box(x - 0.6 + k * 0.42, x - 0.24 + k * 0.42, 0.22, 0.62 + k % 2 * 0.25, z - 0.2, z + 0.2, "cloth", PAINTS[k + 1], ch=0.03)
    m.solid(x - 0.7, x + 0.7, 0, 0.9, z - 0.35, z + 0.35)
    f = by(hall, "e", 0.6)
    f.box(-0.3, 0.3, 0, 2.2, 0, 0.4, "wood", 0.35, solid=True)
    x, _, _ = f.at(0, 0, 0.4)
    clock(hall.at("w", x, 0.6), 1.85, 0.2)
    rug(m, -6.4, 4.4, 4.2, 3.4, (0.24, 0.3, 0.42))
    rug(m, 0, 5.6, 2.2, 2.4, (0.42, 0.3, 0.16))
    u.sofa(hall.at("n", 5.2, 6.6), 0, 2.2)
    coffee(m, 5.2, 4.9)
    rug(m, 5.2, 5.2, 3.6, 2.6, (0.24, 0.3, 0.42))
    frames(by(hall, "w", 5.9), (0, 3), 0.9, 1.6)
    frames(by(hall, "n", 9.0), (3,), 1, 1.6)
    frames(by(hall, "e", 5.6), (1, 0), 0.95, 1.6)
    curtains(by(hall, "e", 3.4), 1.7, tint=RED)
    curtains(by(hall, "w", 3.4), 1.7, tint=RED)
    u.shelf(by(hall, "s", 8.4), 0, 1.4, 1.0, seed=2, rows=2, kind="books", mat="wood", tint=0.4)
    pinned(by(hall, "n", -1.6), 1.0, 1.2, 0.9, 3)


def cinema(i, hall, rear):
    m = i
    n = rear.on("n")
    # The stage: drapes gathered on both sides, a valance, the loudspeakers.
    for s in (-1, 1):
        for k in range(7 if s > 0 else 2):
            a = s * (5.02 + k * 0.24)
            n.box(min(a, a + s * 0.22), max(a, a + s * 0.22), 0.05, 3.45, 0.14 + k % 2 * 0.05, 0.28 + k % 2 * 0.05, "cloth", (0.56, 0.12, 0.1) if k % 2 else (0.44, 0.08, 0.08))
        n.box(s * 4.3 - 0.35, s * 4.3 + 0.35, 0.05, 1.15, 0.35, 0.85, "wood", 0.25, solid=True)
        for y in (0.35, 0.8):
            n.box(s * 4.3 - 0.2, s * 4.3 + 0.2, y - 0.15, y + 0.2, 0.85, 0.87, "rubber", 0.6, ch=0.01)
    for k in range(20):
        n.box(-5.0 + k * 0.5, -4.53 + k * 0.5, 3.1 - k % 2 * 0.08, 3.62, 0.3, 0.42, "cloth", (0.56, 0.12, 0.1) if k % 2 else (0.44, 0.08, 0.08), bottom=True)
    # The walls: hangings, brass lights, the great films.
    for side in "ew":
        for q in range(4):
            c = rear.z0 + 3.0 + q * 3.0
            f = by(rear, side, c)
            for k in range(4):
                f.box(-0.42 + k * 0.21, -0.23 + k * 0.21, 0.4, 3.2, 0.02, 0.09 + k % 2 * 0.05, "cloth", (0.6, 0.16, 0.12), bottom=True)
            if q < 3:
                poster(by(rear, side, c + 1.5), 1.0, 1.0, 1.5, PAINTS[(q + (side == "e") * 3) % 6])
    for x, z in ((0.5, rear.z0 + 4.4), (-1.2, rear.z0 + 7.5), (1.3, rear.z0 + 11.5), (-0.7, rear.z0 + 12.6)):
        m.lathe(x, z, [(0.09, 0.05), (0.13, 0.3), (0, 0.3)], 8, "awning", 1.0)
        m.mark("rubbish", x + 0.4, z, 1.3)
    # The foyer.
    b = by(hall, "n", -3.4)
    b.box(-1.8, 1.8, 2.1, 3.0, 0, 0.06, "panel", (0.16, 0.14, 0.16), bottom=True)
    b.text("POP-CORN", 0, 2.4, 0.055, "gold", 1.0, d=0.06)
    u.shelf(by(hall, "n", -3.4), 0, 3.2, 1.9, seed=3, rows=4, depth=0.35, mat="wood", tint=0.35, full=0.8)
    for k, x in enumerate((0.0, 1.5, 3.0, 4.5)):
        poster(by(hall, "n", x), 1.0, 1.1, 1.6, PAINTS[(k * 2 + 3) % 6 if k else 0])
    for k, z in enumerate((6.0, 7.6)):
        poster(by(hall, "e", z), 1.0, 1.1, 1.6, PAINTS[k + 1])
        poster(by(hall, "w", z), 1.0, 1.1, 1.6, PAINTS[k + 3])
    posts(m, 2.0, 5.4, 6.6, 4)
    u.counter(hall.at("w", 8.4, 7.6), 0, 0, 2.0, 1.1, front="panel", tint=(0.6, 0.18, 0.16))
    u.till(hall.at("w", 8.4, 7.6), 0.4, 0, 1.1)
    bench(m, 4.0, 8.9, 2.4)
    u.plant(by(hall, "s", 9.0), 0, 0.5)
    u.plant(by(hall, "s", -9.0), 0, 0.5)
    vending(by(hall, "w", 5.4), (0.2, 0.3, 0.5))
    rug(m, 0, 8.0, 2.4, 2.2, (0.3, 0.1, 0.14))
    clock(by(hall, "n", 2.25), 3.0)


def press(i, hall, rear):
    m = i
    # The desk of the day: front pages on the wall, three clocks, the coffee gone cold.
    n = hall.on("n")
    pinned(by(hall, "n", -2.4), 3.8, 0.95, 1.4, 1)
    whiteboard(by(hall, "n", 1.4), 2.4)
    for k in range(3):
        clock(by(hall, "n", 0.7 + k * 0.7), 2.75, 0.2)
    n.text("LA UNE", -2.4, 2.55, 0.05, "cloth", RED)
    u.shelf(by(hall, "w", -0.2), 0, 2.2, 2.0, seed=4, kind="books", mat="wood", tint=0.55)
    coats(by(hall, "w", 5.2), 1.6, 1)
    u.sofa(by(hall, "s", 3.4), 0, 2.0, tint=TEAL)
    for x in (-4.3, -0.9):
        for z in (0.3, 3.3):
            m.box(x - 0.04, x + 0.04, 0.05, 1.35, z - 0.6, z + 0.6, "cloth", (0.42, 0.46, 0.44))
            m.solid(x - 0.04, x + 0.04, 0, 1.35, z - 0.6, z + 0.6)
    # The copier, still lit.
    f = hall.at("w", 5.0, 1.6)
    f.box(-0.6, 0.6, 0.05, 1.0, -0.35, 0.35, "panel", 0.85, ch=0.03, solid=True)
    f.box(-0.55, 0.3, 1.0, 1.1, -0.3, 0.3, "panel", 0.5, ch=0.02)
    f.box(0.35, 0.55, 1.0, 1.05, -0.1, 0.2, "screen", 0.8)
    for k in range(5):
        a = 3.9 + k * 0.3
        m.box(a, a + 0.22, 0.05, 0.062, 2.6 + (k * 7 % 5) * 0.16, 2.9 + (k * 7 % 5) * 0.16, "paper", 0.95)
    u.plant(by(hall, "e", 5.8), 0, 0.5)
    vending(by(hall, "e", 4.6))
    basket(m, 1.9, 5.2, 3)
    # Behind: reels, sheets hung to dry, bundles tied for a round nobody rode.
    rolls(m, 3.4, -5.9, 2)
    rolls(m, 4.0, -4.9, 1)
    for k in range(6):
        x, z = 7.2 + (k % 2) * 0.62, -6.2 + (k // 2) * 0.62
        h = 0.35 + (k * 5 % 3) * 0.25
        m.box(x - 0.27, x + 0.27, 0.05, h, z - 0.27, z + 0.27, "paper", 0.8 + k % 3 * 0.07)
        m.box(x - 0.275, x + 0.275, 0.05, h + 0.004, z - 0.03, z + 0.03, "cloth", RED)
    m.solid(6.9, 8.15, 0, 0.8, -6.5, -4.7)
    s = by(rear, "s", 0)
    s.box(-2.6, 2.6, 0.84, 0.92, 0, 0.7, "wood", 0.6, bottom=True, solid=True)
    u.legs(s, -2.6, 2.6, 0, 0.7, 0.84)
    for k in range(9):
        s.box(-2.4 + k * 0.54, -2.0 + k * 0.54, 0.92, 0.98 + k * 5 % 4 * 0.07, 0.12, 0.5, "paper", 0.95 - k % 3 * 0.06)
    pinned(s, 4.4, 1.2, 1.1, 6)
    u.shelf(by(rear, "w", -4.2), 0, 2.6, 2.2, seed=6, kind="boxes", full=0.75)
    line(m, (-3.6, -3.5), (3.4, -3.5), 2.45, 1, True)
    for k, x in enumerate((2.0, 4.4)):
        poster(by(rear, "n", x), 1.3, 0.9, 1.2, PAINTS[k])


def lobby_things(m, lobby):
    """What stayed in the hall of the flats."""
    f = lobby.on("w")
    bicycle(m, lobby.x0 + 0.45, lobby.z1 - 1.2, "z", (0.25, 0.42, 0.62))
    rug(m, 0, lobby.z1 - 1.0, 2.0, 1.2, (0.3, 0.3, 0.32), (0.2, 0.2, 0.2))
    clock(by(lobby, "n", 1.9), 2.5)
    frames(f, (4,), 1, 2.0)
    for k in range(9):
        x, z = lobby.x0 + 0.5 + (k * 5 % 7) * 0.13, lobby.z + (k * 3 % 8 - 4) * 0.22
        m.box(x, x + 0.2, 0.05, 0.06, z, z + 0.13, "paper", (0.95, 0.9, 0.8) if k % 3 else PAINTS[1])
    # The pushchair, left at the foot of the stairs.
    x, z = 1.4, lobby.z0 + 0.7
    m.box(x - 0.2, x + 0.2, 0.45, 0.52, z - 0.25, z + 0.2, "cloth", (0.3, 0.36, 0.5), bottom=True)
    m.box(x - 0.2, x + 0.2, 0.5, 1.0, z - 0.3, z - 0.22, "cloth", (0.3, 0.36, 0.5), bottom=True)
    for a in (-0.2, 0.17):
        m.tube((x + a, 0.1, z + 0.25), (x + a, 1.1, z - 0.4), 0.02, "steel", 0.7, 4)
        m.tube((x + a, 0.1, z - 0.3), (x + a, 0.75, z + 0.05), 0.02, "steel", 0.7, 4)
        for b in (-0.3, 0.25):
            m.box(x + a - 0.02, x + a + 0.05, 0.05, 0.25, z + b - 0.1, z + b + 0.1, "rubber", 0.8, ch=0.02)


def cellar_row(m, rear, x):
    """The back hall of the flats: bicycles, washing, what no longer fitted upstairs."""
    line(m, (rear.x0 + 0.9, rear.z0 + 1.3), (rear.x0 + 0.9 + min(5, x * 0.42), rear.z0 + 1.3), 2.3, 2)
    basket(m, rear.x0 + 1.1, rear.z0 + 0.5, 1)
    heap(m, rear.x0 + 1.9, rear.z + 0.9, 2)
    ironing = rear.at("s", rear.x0 + 3.4, rear.z0 + 0.5)
    ironing.box(-0.6, 0.6, 0.84, 0.89, -0.17, 0.17, "cloth", TEAL, bottom=True)
    for s in (-1, 1):
        m.tube(ironing.at(-0.4 * s, 0.05, 0.1), ironing.at(0.4 * s, 0.84, 0.1), 0.02, "steel", 0.6, 4)
    bicycle(m, x * 0.12, rear.z0 + 0.4, "x")
    u.box_pile(by(rear, "e", rear.z0 + 0.9), 0, 0.5, 4)
    wardrobe(by(rear, "s", 3.3), 1.4, 0.5, True)
    pinned(by(rear, "s", -1.9), 1.2, 1.2, 0.9, 2)
    frames(by(rear, "s", 1.8), (3,))
    if x > 10:
        u.sofa(by(rear, "s", 5.8), 0, 2.0, tint=PAINTS[3])
        pallet(m, 11.6, rear.z0 + 0.9, 2, 2)
        u.shelf(by(rear, "s", -11.6), 0, 2.2, 2.0, seed=5, kind="goods", full=0.6)
        bicycle(m, 4.6, rear.z0 + 0.4, "x", GREEN)


def caretaker(m, r):
    """One room to sleep, cook and watch the door from."""
    rug(m, r.x0 + 2.2, r.z + 0.1, 2.2, 2.2, PAINTS[2])
    coffee(m, r.x0 + 1.9, r.z - 0.6, 0.6, 1.0)
    u.television(by(r, "e", r.z + 0.9), 0)
    wardrobe(by(r, "n", r.x0 + 0.85), 1.3, 0.5, True)
    frames(by(r, "e", r.z + 0.9), (1, 4), 0.8, 1.6)
    curtains(by(r, "w", 3.0), 1.6, 2.7, tint=PAINTS[5])
    suitcase(m, r.x0 + 3.2, r.z0 + 0.8, 1, True)
    heap(m, r.x0 + 3.0, r.z1 - 1.4, 3)


def commons(m, r):
    """Where the neighbours met: a list of names, crossed out one after the other."""
    whiteboard(by(r, "w", r.z + 1.1), 2.4)
    u.shelf(by(r, "n", r.x1 - 0.95), 0, 1.6, 1.9, seed=8, kind="books", mat="wood", tint=0.6)
    u.counter(by(r, "s", r.x - 0.6), 0, 0.45, 1.6, 0.9, tint=0.6)
    u.plates(by(r, "s", r.x - 0.6), 0, 0.45, 0.9, 3)
    curtains(by(r, "e", 3.0), 1.6, 2.7, tint=PAINTS[2])
    suitcase(m, r.x0 + 0.6, r.z0 + 2.6, 2)
    sacks(m, r.x0 + 0.5, r.z1 - 0.5, 1)


def walled_in(m, room):
    """The flats nobody opened again: still furnished, seen through the broken pane."""
    x0, z1 = room.x0, room.z1
    u.sofa(by(room, "w", 0.2), 0, 2.2, tint=PAINTS[3])
    rug(m, x0 + 2.6, 0.2, 2.8, 3.0, PAINTS[0])
    coffee(m, x0 + 2.2, 0.2, 0.6, 1.1)
    u.television(room.at("w", x0 + 5.6, 0.2), 0)
    f = room.at("s", x0 + 4.6, 3.2)
    u.table(f, 0, 0, 1.7, 0.95)
    for x, d, b in ((-0.45, 0.85, 1), (0.45, -0.85, -1)):
        u.chair(f, x, d, b)
    u.fallen(f, 0.5, 0.9)
    u.plates(f, 0, 0, n=3)
    u.kitchen(by(room, "n", -3.4), 0, 3.6, 2)
    u.fridge(by(room, "n", -0.9), 0, True)
    u.shelf(by(room, "n", x0 + 1.4), 0, 2.2, 2.0, seed=7, kind="books", mat="wood", tint=0.55)
    wardrobe(by(room, "n", x0 + 4.0), 1.6, 0.45, True)
    u.bed(by(room, "n", 2.6), 0, 1.5, (0.5, 0.3, 0.3), False)
    chest(by(room, "e", -4.4), 1.3)
    u.bed(by(room, "e", -1.6), 0, 1.0, (0.4, 0.52, 0.64))
    heap(m, 3.8, -2.6, 2)
    stairs(by(room, "e", 2.4), 1.2, -1)
    u.shroud(room.at("s", 1.2, 1.4), 0, 0)
    u.shroud(room.at("s", 2.3, 1.4), 0, 0)
    m.body(x0 + 3.4, 1.9, 1.1, 1)
    m.mark("pool", x0 + 3.4, 1.9, 2, y=0.085)
    frames(by(room, "w", -2.8), (0, 4), 0.9, 1.6)
    u.plant(by(room, "w", 3.0), 0, 0.5)
