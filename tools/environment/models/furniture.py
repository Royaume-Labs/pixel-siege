"""Furniture. `f` is a side: `u` to the right, `d` away from the wall it backs on to."""
import math
import random

from common import RED

WOOD, DARKWOOD, STEEL, WHITE = 0.85, 0.5, 0.6, (0.86, 0.85, 0.82)


def legs(f, u0, u1, d0, d1, h, mat="wood", tint=0.55, r=0.04):
    for u in (u0 + r, u1 - r):
        for d in (d0 + r, d1 - r):
            f.box(u - r, u + r, 0, h, d - r, d + r, mat, tint)


def table(f, u, d, w=1.6, l=0.9, h=0.76, mat="wood", tint=WOOD, solid=True):
    f.box(u - w / 2, u + w / 2, h - 0.06, h, d - l / 2, d + l / 2, mat, tint, bottom=True)
    legs(f, u - w / 2 + 0.05, u + w / 2 - 0.05, d - l / 2 + 0.05, d + l / 2 - 0.05, h - 0.06)
    if solid:
        a, b = f.at(u - w / 2, 0, d - l / 2), f.at(u + w / 2, 0, d + l / 2)
        f.m.solid(a[0], b[0], 0, h, a[2], b[2])


def chair(f, u, d, back=-1, mat="wood", tint=0.7):
    """`back`: side the backrest is on, along `d`."""
    f.box(u - 0.21, u + 0.21, 0.42, 0.48, d - 0.21, d + 0.21, mat, tint, bottom=True)
    legs(f, u - 0.2, u + 0.2, d - 0.2, d + 0.2, 0.42, r=0.025)
    e = d + back * 0.2
    f.box(u - 0.2, u + 0.2, 0.55, 0.95, e - 0.03, e + 0.03, mat, tint, bottom=True)


def fallen(f, u, d, tint=0.65):
    """A chair on its back."""
    f.box(u - 0.21, u + 0.21, 0.05, 0.5, d, d + 0.06, "wood", tint)
    f.box(u - 0.2, u + 0.2, 0.05, 0.1, d - 0.5, d - 0.08, "wood", tint)
    for a in (-0.18, 0.18):
        for y in (0.09, 0.42):
            f.box(u + a - 0.025, u + a + 0.025, y, y + 0.05, d + 0.06, d + 0.46, "wood", 0.5, bottom=True)


def stool(f, u, d, tint=RED):
    x, _, z = f.at(u, 0, d)
    f.m.lathe(x, z, [(0.2, 0.05), (0.05, 0.1), (0.05, 0.62), (0.19, 0.64), (0.19, 0.74), (0, 0.76)], 7, "cloth", tint)


def desk(f, u, d=0.45, screen=True, seat=True, seed=0):
    """A desk with drawers, a screen, papers and its chair."""
    table(f, u, d, 1.6, 0.8, 0.75, tint=0.75)
    f.box(u + 0.35, u + 0.75, 0.05, 0.69, d - 0.35, d + 0.35, "wood", 0.55)
    for y in (0.25, 0.47):
        f.box(u + 0.38, u + 0.72, y, y + 0.02, d + 0.35, d + 0.37, "gold", 0.8)
    if screen:
        f.box(u - 0.35, u + 0.25, 0.86, 1.25, d - 0.22, d - 0.16, "steel", 0.3, bottom=True)
        f.box(u - 0.31, u + 0.21, 0.9, 1.21, d - 0.16, d - 0.15, "screen" if seed % 3 == 0 else "dark")
        f.box(u - 0.1, u, 0.75, 0.88, d - 0.21, d - 0.17, "steel", 0.3)
        f.box(u - 0.3, u + 0.2, 0.75, 0.78, d + 0.05, d + 0.22, "steel", 0.35)
    for i in range(3):
        a = u + 0.32 + (i * 37 + seed * 13) % 7 * 0.045
        f.box(a, a + 0.22, 0.75 + i * 0.012, 0.762 + i * 0.012, d - 0.28 + i * 0.05, d + 0.02 + i * 0.05, "paper", 0.95 - i * 0.05)
    if seat:
        (chair if seed % 4 != 2 else lambda f, u, d, **k: fallen(f, u, d + 0.4))(f, u - 0.1, d + 0.75, back=1, mat="cloth", tint=(0.25, 0.3, 0.38))


def cabinet(f, u, w=0.9, h=1.4, n=3, tint=0.65, ajar=-1):
    """Filing drawers; `ajar` sticks out with its folders showing."""
    f.box(u - w / 2, u + w / 2, 0, h, 0, 0.55, "panel", tint, solid=True)
    for i in range(n):
        y = 0.06 + i * (h - 0.08) / n
        d = 0.95 if i == ajar else 0.58
        f.box(u - w / 2 + 0.04, u + w / 2 - 0.04, y, y + (h - 0.2) / n, 0.5, d, "panel", tint * 1.1, bottom=True)
        f.box(u - 0.1, u + 0.1, y + 0.2, y + 0.24, d, d + 0.03, "steel", 0.4, bottom=True)
        if i == ajar:
            for k in range(6):
                f.box(u - w / 2 + 0.1, u + w / 2 - 0.1, y + 0.1, y + (h - 0.2) / n + 0.05 + (k % 3) * 0.02, 0.57 + k * 0.055, 0.6 + k * 0.055, "paper", (0.85, 0.72, 0.5) if k % 2 else 0.9)


def shelf(f, u, w=2.0, h=2.0, d0=0.0, depth=0.45, rows=4, seed=0, full=0.75, kind="goods", mat="steel", tint=0.55, solid=True):
    """Boards with what is left on them: `goods`, `books`, `boxes` or `ammo`."""
    r = random.Random(seed + round(u * 10))
    for a in (u - w / 2, u + w / 2 - 0.05):
        f.box(a, a + 0.05, 0, h, d0, d0 + depth, mat, tint)
    f.box(u - w / 2, u + w / 2, 0, h, d0, d0 + 0.03, mat, tint * 0.8)
    if solid:
        a, b = f.at(u - w / 2, 0, d0), f.at(u + w / 2, 0, d0 + depth)
        f.m.solid(a[0], b[0], 0, h, a[2], b[2])
    colors = [(0.72, 0.2, 0.16), (0.82, 0.66, 0.24), (0.26, 0.4, 0.56), (0.36, 0.5, 0.28), (0.8, 0.76, 0.68), (0.5, 0.3, 0.42)]
    for i in range(rows):
        y = 0.1 + i * (h - 0.1) / rows
        gap = (h - 0.1) / rows - 0.08
        f.box(u - w / 2, u + w / 2, y - 0.04, y, d0, d0 + depth, mat, tint, bottom=True)
        a = u - w / 2 + 0.08
        while a < u + w / 2 - 0.2:
            step = {"goods": 0.16 + r.random() * 0.2, "books": 0.12 + r.random() * 0.22, "boxes": 0.4 + r.random() * 0.25, "ammo": 0.42}[kind]
            e = min(a + step, u + w / 2 - 0.07)
            if r.random() < full:
                tall = min(gap, {"goods": 0.14 + r.random() * 0.2, "books": 0.24 + r.random() * 0.1, "boxes": 0.24 + r.random() * 0.14, "ammo": 0.2}[kind])
                paint = {"boxes": (0.62, 0.48, 0.32), "ammo": (0.36, 0.42, 0.26)}.get(kind) or r.choice(colors)
                f.box(a, e - 0.03, y, y + tall, d0 + 0.06, d0 + depth - 0.05 - r.random() * 0.08, "ammo" if kind == "ammo" else "cloth", paint)
            a = e


def bed(f, u, w=1.4, tint=(0.4, 0.5, 0.62), made=True, d0=0.0):
    f.box(u - w / 2, u + w / 2, 0.12, 0.34, d0, d0 + 2.05, "wood", 0.55, bottom=True)
    f.box(u - w / 2 + 0.03, u + w / 2 - 0.03, 0.34, 0.52, d0 + 0.05, d0 + 2.0, "cloth", 0.9, ch=0.05)
    f.box(u - w / 2, u + w / 2, 0.1, 1.0, d0, d0 + 0.07, "wood", 0.6)
    f.box(u - w * 0.36, u + w * 0.36, 0.52, 0.64, d0 + 0.12, d0 + 0.5, "cloth", 0.98, ch=0.04)
    if made:
        f.box(u - w / 2 - 0.02, u + w / 2 + 0.02, 0.4, 0.57, d0 + 0.75, d0 + 2.03, "cloth", tint, ch=0.04)
    a, b = f.at(u - w / 2, 0, d0), f.at(u + w / 2, 0, d0 + 2.05)
    f.m.solid(a[0], b[0], 0, 0.6, a[2], b[2])


def bunk(f, u, seed=0):
    """Two army beds one above the other, a foot locker before them."""
    for a in (u - 0.48, u + 0.42):
        for d in (0.02, 1.98):
            f.box(a, a + 0.06, 0, 1.95, d, d + 0.06, "steel", 0.42)
    for i, y in enumerate((0.38, 1.35)):
        f.box(u - 0.46, u + 0.46, y, y + 0.08, 0.04, 2.02, "steel", 0.45, bottom=True)
        f.box(u - 0.43, u + 0.43, y + 0.08, y + 0.22, 0.06, 2.0, "cloth", 0.85, ch=0.03)
        if (seed + i) % 3:
            f.box(u - 0.45, u + 0.45, y + 0.12, y + 0.26, 0.6, 2.02, "cloth", (0.36, 0.42, 0.28), ch=0.03)
        f.box(u - 0.3, u + 0.3, y + 0.22, y + 0.33, 0.1, 0.42, "cloth", 0.95, ch=0.03)
    f.box(u - 0.4, u + 0.4, 0, 0.42, 2.15, 2.6, "panel", (0.42, 0.48, 0.32), ch=0.02)
    a, b = f.at(u - 0.48, 0, 0), f.at(u + 0.48, 0, 2.6)
    f.m.solid(a[0], b[0], 0, 1.95, a[2], b[2])


def lockers(f, u, n=4, tint=(0.44, 0.52, 0.58), open_one=1):
    w = n * 0.45
    f.box(u - w / 2, u + w / 2, 0, 1.95, 0, 0.48, "panel", tint, solid=True)
    for i in range(n):
        a = u - w / 2 + i * 0.45
        if i == open_one:
            f.quad(a + 0.03, a + 0.42, 0.08, 1.88, 0.485, "dark")
            f.box(a, a + 0.03, 0.08, 1.88, 0.48, 0.88, "panel", tint)
            f.box(a + 0.08, a + 0.36, 0.9, 1.6, 0.44, 0.52, "cloth", (0.4, 0.44, 0.3))
            continue
        f.box(a + 0.02, a + 0.43, 0.06, 1.9, 0.48, 0.505, "panel", tuple(c * (0.95 + (i % 3) * 0.06) for c in tint))
        for y in (1.55, 1.63, 1.71):
            f.box(a + 0.12, a + 0.33, y, y + 0.03, 0.505, 0.515, "dark")
        f.box(a + 0.34, a + 0.38, 0.95, 1.1, 0.505, 0.54, "steel", 0.4)


def counter(f, u, d, w, h=1.02, depth=0.65, tint=0.62, top="trim", front="wood"):
    f.box(u - w / 2, u + w / 2, 0, h - 0.06, d - depth / 2, d + depth / 2, front, tint, solid=True)
    f.box(u - w / 2 - 0.05, u + w / 2 + 0.05, h - 0.06, h, d - depth / 2 - 0.06, d + depth / 2 + 0.06, top, 0.85, bottom=True)


def till(f, u, d, y=1.02):
    f.box(u - 0.2, u + 0.2, y, y + 0.16, d - 0.2, d + 0.2, "steel", 0.4)
    f.box(u - 0.16, u + 0.16, y + 0.16, y + 0.38, d - 0.02, d + 0.05, "steel", 0.35)
    f.box(u - 0.12, u + 0.12, y + 0.2, y + 0.34, d + 0.05, d + 0.06, "screen")


def fridge(f, u, open_=False, w=0.8, tint=WHITE):
    f.box(u - w / 2, u + w / 2, 0.05, 1.9, 0, 0.65, "panel", tint, ch=0.03, solid=True)
    f.box(u + w / 2 - 0.12, u + w / 2 - 0.07, 0.9, 1.4, 0.65, 0.7, "steel", 0.5)
    f.box(u - w / 2, u + w / 2, 1.28, 1.31, 0.65, 0.66, "dark")
    if open_:
        f.quad(u - w / 2 + 0.05, u + w / 2 - 0.05, 0.1, 1.25, 0.655, "screen", 0.6)
        f.box(u - w / 2 - 0.05, u - w / 2, 0.05, 1.28, 0.65, 1.35, "panel", tint)


def kitchen(f, u, w=3.0, seed=0):
    """Units, a sink, a hob and cupboards above."""
    f.box(u - w / 2, u + w / 2, 0.08, 0.86, 0, 0.6, "wood", (0.86, 0.8, 0.7), solid=True)
    f.box(u - w / 2, u + w / 2, 0.86, 0.92, 0, 0.64, "trim", 0.7, bottom=True)
    n = max(2, round(w / 0.6))
    for i in range(n):
        a = u - w / 2 + i * w / n
        f.box(a + 0.02, a + w / n - 0.02, 0.12, 0.82, 0.6, 0.62, "wood", (0.7, 0.62, 0.5) if (i + seed) % 4 else 0.45)
        if (i + seed) % 5 != 3:
            f.box(a + 0.02, a + w / n - 0.02, 1.5, 2.2, 0, 0.34, "wood", (0.8, 0.72, 0.6), bottom=True)
        f.box(a + w / n - 0.12, a + w / n - 0.08, 0.6, 0.76, 0.62, 0.65, "steel", 0.4)
    f.box(u - w / 2 + 0.1, u - w / 2 + 0.75, 0.92, 0.94, 0.08, 0.54, "steel", 0.35)
    f.m.tube(f.at(u + w * 0.2, 0.92, 0.1), f.at(u + w * 0.2, 1.2, 0.1), 0.025, "steel", 0.8)
    f.m.tube(f.at(u + w * 0.2, 1.2, 0.1), f.at(u + w * 0.2, 1.15, 0.3), 0.025, "steel", 0.8)
    f.box(u + w * 0.2 - 0.25, u + w * 0.2 + 0.25, 0.921, 0.93, 0.14, 0.5, "dark")
    pot(f, u - w / 2 + 0.3, 0.25, 0.94)
    for i in range(3):
        f.box(u + 0.05 + i * 0.12, u + 0.13 + i * 0.12, 0.92, 1.05 + i * 0.03, 0.1, 0.18, "cloth", [(0.7, 0.2, 0.15), (0.3, 0.5, 0.3), (0.85, 0.7, 0.3)][i])


def pot(f, u, d, y, tint=0.55):
    x, _, z = f.at(u, 0, d)
    f.m.lathe(x, z, [(0.15, y), (0.16, y + 0.2), (0.14, y + 0.2), (0, y + 0.12)], 8, "steel", tint)


def plates(f, u, d, y=0.76, n=2):
    for i in range(n):
        x, _, z = f.at(u + i * 0.5 - (n - 1) * 0.25, 0, d)
        f.m.lathe(x, z, [(0.07, y), (0.13, y + 0.02), (0, y + 0.012)], 7, "trim", 1.0)
    x, _, z = f.at(u, 0, d + 0.16)
    f.m.lathe(x, z, [(0.04, y), (0.045, y + 0.14), (0, y + 0.14)], 6, "cloth", (0.4, 0.55, 0.45))


def sofa(f, u, w=2.0, d0=0.05, tint=(0.5, 0.2, 0.18)):
    f.box(u - w / 2, u + w / 2, 0.08, 0.4, d0, d0 + 0.85, "cloth", tint, ch=0.05, solid=True)
    f.box(u - w / 2, u + w / 2, 0.35, 0.88, d0, d0 + 0.24, "cloth", tint, ch=0.07)
    for s in (-1, 1):
        f.box(u + s * w / 2, u + s * (w / 2 - 0.2), 0.3, 0.62, d0, d0 + 0.85, "cloth", tint, ch=0.05)
    n = round(w / 0.8)
    for i in range(n):
        a = u - w / 2 + 0.22 + i * (w - 0.44) / n
        f.box(a + 0.01, a + (w - 0.44) / n - 0.01, 0.4, 0.5, d0 + 0.22, d0 + 0.84, "cloth", tuple(c * 1.15 for c in tint), ch=0.04)


def television(f, u, d0=0.05, on=True):
    f.box(u - 0.8, u + 0.8, 0, 0.45, d0, d0 + 0.45, "wood", 0.5, solid=True)
    f.box(u - 0.55, u + 0.55, 0.5, 1.15, d0 + 0.1, d0 + 0.18, "steel", 0.25)
    f.box(u - 0.5, u + 0.5, 0.55, 1.1, d0 + 0.18, d0 + 0.19, "static" if on else "dark")
    if on:
        x, _, z = f.at(u, 0, 1)
        f.m.light(x, 1, z, 4, 0.35, 0, 1)


def bath(f, u):
    """A tub, a sink with its mirror and a toilet, three in a row."""
    f.box(u - 1.5, u - 0.1, 0.05, 0.55, 0, 0.75, "trim", 1.0, ch=0.05, solid=True)
    f.box(u - 1.4, u - 0.2, 0.552, 0.56, 0.1, 0.65, "dark")
    f.box(u + 0.15, u + 0.65, 0.7, 0.86, 0, 0.42, "trim", 1.0, ch=0.03, bottom=True)
    f.box(u + 0.17, u + 0.63, 1.2, 1.8, 0, 0.04, "steel", 1.0)
    toilet(f, u + 1.15)


def toilet(f, u):
    x, _, z = f.at(u, 0, 0.45)
    f.box(u - 0.2, u + 0.2, 0.35, 0.8, 0, 0.18, "trim", 1.0, ch=0.02)
    f.m.lathe(x, z, [(0.14, 0.02), (0.13, 0.25), (0.22, 0.4), (0.17, 0.42), (0, 0.36)], 8, "trim", 1.0)


def washer(f, u, h=0.9, tint=WHITE, open_=False):
    f.box(u - 0.33, u + 0.33, 0.02, h, 0, 0.62, "panel", tint, ch=0.02)
    x, _, z = f.at(u, 0, 0.62)
    ring = [(math.cos(i / 10 * math.tau) * 0.22, math.sin(i / 10 * math.tau) * 0.22 + h * 0.5) for i in range(10)]
    f.m.face([f.at(u + a, y, 0.625) for a, y in ring], "dark")
    for i in range(10):
        a, b = ring[i], ring[(i + 1) % 10]
        f.m.tube(f.at(u + a[0], a[1], 0.64), f.at(u + b[0], b[1], 0.64), 0.025, "steel", 0.8, 3, caps=False)
    f.box(u - 0.28, u + 0.28, h - 0.13, h - 0.04, 0.62, 0.635, "steel", 0.35)


def gunrack(f, u, w=2.4, y=0.5, missing=(2,)):
    """Rifles upright against a board."""
    f.box(u - w / 2, u + w / 2, y, y + 1.4, 0, 0.06, "wood", 0.45, bottom=True)
    f.box(u - w / 2, u + w / 2, y + 0.1, y + 0.2, 0.06, 0.3, "wood", 0.6, bottom=True)
    f.box(u - w / 2, u + w / 2, y + 0.95, y + 1.02, 0.06, 0.2, "wood", 0.6, bottom=True)
    n = round(w / 0.28)
    for i in range(n):
        if i in missing:
            continue
        a = u - w / 2 + (i + 0.5) * w / n
        f.box(a - 0.03, a + 0.03, y + 0.2, y + 0.55, 0.1, 0.24, "wood", 0.75 if i % 3 else 0.35)
        f.box(a - 0.025, a + 0.025, y + 0.5, y + 0.86, 0.11, 0.2, "steel", 0.4)
        f.box(a - 0.012, a + 0.012, y + 0.86, y + 1.25, 0.13, 0.16, "steel", 0.3)
        f.box(a - 0.02, a + 0.02, y + 0.48, y + 0.66, 0.2, 0.3, "steel", 0.28)


def bags(f, u, w, rows=3, d0=0.0):
    """A low wall of sandbags."""
    n = max(1, round(w / 0.75))
    for r in range(rows):
        for i in range(n - r % 2):
            a = u - w / 2 + i * w / n + (r % 2) * w / n / 2
            f.box(a + 0.01, a + w / n - 0.01, r * 0.26, r * 0.26 + 0.27, d0, d0 + 0.55, "cloth", (0.58 + (i * 5 + r * 3) % 4 * 0.02, 0.5, 0.36), ch=0.08)
    a, b = f.at(u - w / 2, 0, d0), f.at(u + w / 2, 0, d0 + 0.55)
    f.m.solid(a[0], b[0], 0, rows * 0.26, a[2], b[2])


def box_pile(f, u, d, seed=0):
    r = random.Random(seed)
    for a, b, y, s in ((-0.4, 0, 0, 0.7), (0.35, 0.05, 0, 0.6), (-0.1, 0, 0.7, 0.5)):
        f.box(u + a - s / 2, u + a + s / 2, y, y + s * 0.8, d + b - s / 2, d + b + s / 2, "cloth", (0.6 + r.random() * 0.08, 0.47, 0.32))
        f.box(u + a - 0.04, u + a + 0.04, y, y + s * 0.8 + 0.005, d + b - s / 2 - 0.005, d + b + s / 2 + 0.005, "paper", (0.8, 0.7, 0.5))
    a, b = f.at(u - 0.75, 0, d - 0.35), f.at(u + 0.65, 0, d + 0.4)
    f.m.solid(a[0], b[0], 0, 0.6, a[2], b[2])


def shroud(f, u, d, small=False):
    """Someone was laid here under a sheet."""
    l = 0.62 if small else 0.95
    f.box(u - 0.26, u + 0.26, 0.05, 0.28, d - l, d + l * 0.55, "cloth", 0.88, ch=0.1)
    f.box(u - 0.16, u + 0.16, 0.05, 0.33, d + l * 0.55, d + l, "cloth", 0.92, ch=0.09)
    x, _, z = f.at(u, 0, d)
    f.m.mark("pool", x, z + 0.1, 1.5, y=0.055)


def blackboard(f, u, w=3.4):
    f.box(u - w / 2, u + w / 2, 0.95, 2.25, 0, 0.05, "wood", 0.6, bottom=True)
    f.box(u - w / 2 + 0.08, u + w / 2 - 0.08, 1.03, 2.17, 0.05, 0.06, "cloth", (0.14, 0.24, 0.2))
    r = random.Random(3)
    for y in (1.9, 1.65, 1.4):
        a = u - w / 2 + 0.3
        while a < u + w * 0.2:
            b = a + 0.1 + r.random() * 0.3
            f.box(a, b, y, y + 0.05, 0.06, 0.063, "paper", 0.8)
            a = b + 0.08


def plant(f, u, d, dead=True):
    x, _, z = f.at(u, 0, d)
    f.m.lathe(x, z, [(0.16, 0), (0.22, 0.4), (0.18, 0.4), (0, 0.36)], 7, "cloth", (0.6, 0.34, 0.22))
    f.m.lathe(x, z, [(0.05, 0.36), (0.3, 0.7), (0.22, 1.1), (0, 1.35)], 6, "hedge", (0.9, 0.7, 0.4) if dead else 1.1)


def tyres(f, u, d, n=4):
    x, _, z = f.at(u, 0, d)
    for i in range(n):
        f.m.lathe(x + (i % 2) * 0.05, z, [(0.22, i * 0.22), (0.36, i * 0.22 + 0.03), (0.36, i * 0.22 + 0.19), (0.22, i * 0.22 + 0.22), (0.2, i * 0.22 + 0.1)], 10, "rubber", 0.9)
    f.m.solid(x - 0.36, x + 0.36, 0, n * 0.22, z - 0.36, z + 0.36)


def bars(f, u0, u1, h=3.0, d=0.0, solid=True):
    """The front of a cell."""
    n = round((u1 - u0) / 0.16)
    for i in range(n + 1):
        a = u0 + (u1 - u0) * i / n
        f.box(a - 0.018, a + 0.018, 0, h, d - 0.018, d + 0.018, "steel", 0.4)
    for y in (0.1, 1.2, h - 0.1):
        f.box(u0, u1, y, y + 0.06, d - 0.03, d + 0.03, "steel", 0.4, bottom=True)
    if solid:
        a, b = f.at(u0, 0, d - 0.05), f.at(u1, 0, d + 0.05)
        f.m.solid(a[0], b[0], 0, h, a[2], b[2])
