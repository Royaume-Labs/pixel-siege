"""Sector 2, what fills the rooms behind the shops: the pieces, then each room that holds them."""
import math

import furniture as u
from common import RED
from market_rooms import solid
from rooms import OUT, Room

PAINTS = ((0.3, 0.42, 0.5), (0.62, 0.46, 0.24), (0.32, 0.44, 0.3), (0.56, 0.24, 0.2), (0.74, 0.68, 0.56), (0.42, 0.32, 0.46))
CARD, TEAL = (0.62, 0.48, 0.32), (0.3, 0.46, 0.5)


def by(r, side, c):
    """The wall of a room, centred on the coordinate `c` of the building."""
    return r.at(OUT[side], *{"n": (c, r.z0), "s": (c, r.z1), "e": (r.x1, c), "w": (r.x0, c)}[side])


# Pieces


def wardrobe(f, w=1.5, tint=0.5, ajar=False):
    f.box(-w / 2, w / 2, 0, 2.1, 0, 0.6, "wood", tint, solid=True)
    f.box(-w / 2 - 0.05, w / 2 + 0.05, 2.1, 2.18, 0, 0.66, "wood", tint * 0.8, bottom=True)
    for s in (-1, 1):
        if ajar and s > 0:
            f.quad(0.03, w / 2 - 0.05, 0.15, 2.0, 0.605, "dark")
            f.box(w / 2 - 0.04, w / 2, 0.12, 2.02, 0.6, 0.6 + w / 2, "wood", tint * 1.2)
            for k in range(3):
                f.box(0.1 + k * 0.17, 0.23 + k * 0.17, 0.75 + k * 0.1, 1.8, 0.5, 0.66, "cloth", PAINTS[k + 1], ch=0.03)
            continue
        f.box(min(0.03 * s, s * (w / 2 - 0.05)), max(0.03 * s, s * (w / 2 - 0.05)), 0.12, 2.0, 0.6, 0.63, "wood", tint * 1.2)
        f.box(s * 0.09 - 0.02, s * 0.09 + 0.02, 0.95, 1.12, 0.63, 0.66, "gold", 0.8)


def chest(f, w=1.2, h=0.85, tint=0.6, ajar=1):
    """A chest of drawers and what stands on it."""
    f.box(-w / 2, w / 2, 0, h, 0, 0.45, "wood", tint, solid=True)
    for k in range(3):
        y, d = 0.08 + k * (h - 0.1) / 3, 0.7 if k == ajar else 0.48
        f.box(-w / 2 + 0.05, w / 2 - 0.05, y, y + (h - 0.2) / 3, 0.4, d, "wood", tint * 1.2, bottom=True)
        f.box(-0.12, 0.12, y + 0.1, y + 0.13, d, d + 0.02, "gold", 0.8)
    f.box(-w * 0.3, -w * 0.3 + 0.24, h, h + 0.32, 0.12, 0.16, "gold", 0.6)
    f.box(w * 0.12, w * 0.12 + 0.3, h, h + 0.08, 0.1, 0.34, "cloth", PAINTS[1])


def picture(f, y=1.5, w=0.7, h=0.55, k=0):
    """A framed view: a sky, a hill, something on it."""
    f.box(-w / 2, w / 2, y, y + h, 0, 0.04, "gold" if k % 3 == 0 else "wood", 0.6, bottom=True)
    a = w / 2 - 0.05
    f.quad(-a, a, y + 0.05, y + h - 0.05, 0.043, "paper", PAINTS[k % 6])
    f.quad(-a, a, y + 0.05, y + h * 0.4, 0.046, "paper", PAINTS[(k + 2) % 6])
    f.quad(-a * 0.5, a * (0.1 + k % 3 * 0.2), y + h * 0.3, y + h * 0.7, 0.049, "paper", PAINTS[(k + 4) % 6])


def frames(f, ks, step=1.0, y=1.45):
    for q, k in enumerate(ks):
        c = (q - (len(ks) - 1) / 2) * step
        x, _, z = f.at(c, 0, 0)
        picture(f.m.on("senw"[f.turn], x, z), y + (k % 2) * 0.12, 0.55 + k % 3 * 0.18, 0.5 + k % 2 * 0.2, k)


def poster(f, y=1.1, w=0.9, h=1.3, tint=RED, words=None):
    f.box(-w / 2, w / 2, y, y + h, 0, 0.03, "wood", 0.35, bottom=True)
    f.quad(-w / 2 + 0.05, w / 2 - 0.05, y + 0.05, y + h - 0.05, 0.033, "paper", tint)
    f.quad(-w * 0.28, w * 0.28, y + h * 0.4, y + h * 0.82, 0.036, "paper", (0.92, 0.84, 0.62))
    f.quad(-w * 0.12, w * 0.12, y + h * 0.4, y + h * 0.7, 0.039, "paper", (0.16, 0.14, 0.18))
    for k in range(2):
        f.quad(-w * 0.36, w * (0.36 - k * 0.2), y + h * (0.24 - k * 0.1), y + h * (0.29 - k * 0.1), 0.036, "paper", 0.95)


def pinned(f, w=2.4, y=1.1, h=1.1, seed=0, photos=False):
    """A board covered with notes; `photos` ties them with a red thread."""
    f.box(-w / 2, w / 2, y, y + h, 0, 0.04, "wood", 0.5, bottom=True)
    n, spots = int(w / 0.36), []
    for k in range(n * 2):
        a, b = -w / 2 + 0.08 + (k % n) * (w - 0.1) / n, y + 0.08 + (k // n) * h * 0.48 + (k * 7 + seed) % 4 * 0.03
        if (k * 5 + seed) % 7 == 0:
            continue
        f.box(a, a + 0.26, b, b + h * 0.34, 0.04, 0.05, "paper", (0.3, 0.3, 0.34) if photos and k % 2 else PAINTS[(k + seed) % 6] if k % 3 == 1 else 0.94)
        spots.append((a + 0.13, b + h * 0.3))
    if photos:
        for (a, b), (c, d) in zip(spots, spots[2:]):
            f.m.tube(f.at(a, b, 0.06), f.at(c, d, 0.06), 0.008, "cloth", RED, 3, caps=False)


def wall_map(f, w=2.2, y=1.1, h=1.4):
    f.box(-w / 2, w / 2, y, y + h, 0, 0.03, "wood", 0.4, bottom=True)
    f.quad(-w / 2 + 0.05, w / 2 - 0.05, y + 0.05, y + h - 0.05, 0.033, "paper", (0.36, 0.52, 0.62))
    for k, (a, b, c, d) in enumerate(((-0.4, 0.45, 0.3, 0.4), (-0.28, 0.14, 0.18, 0.4), (0.02, 0.5, 0.22, 0.35), (0.06, 0.12, 0.2, 0.42), (0.22, 0.52, 0.22, 0.36))):
        f.quad(a * w, (a + c) * w, y + b * h, y + (b + d) * h, 0.036 + k * 0.002, "paper", ((0.8, 0.7, 0.42), (0.46, 0.6, 0.34), (0.78, 0.52, 0.34))[k % 3])


def clock(f, y=2.3, r=0.2):
    ring = [(math.cos(k / 10 * math.tau) * r, y + math.sin(k / 10 * math.tau) * r) for k in range(10)]
    f.box(-r - 0.04, r + 0.04, y - r - 0.04, y + r + 0.04, 0, 0.04, "wood", 0.35, ch=0.02, bottom=True)
    f.m.face([f.at(a, b, 0.045) for a, b in ring], "paper", 0.95)
    f.box(-0.012, 0.012, y, y + r * 0.8, 0.046, 0.055, "dark")
    f.box(0, r * 0.55, y - 0.012, y + 0.012, 0.046, 0.055, "dark")


def rug(m, x, z, w=2.4, d=1.6, tint=(0.5, 0.18, 0.16), edge=(0.78, 0.66, 0.44)):
    m.box(x - w / 2, x + w / 2, 0.045, 0.06, z - d / 2, z + d / 2, "cloth", edge)
    m.box(x - w / 2 + 0.15, x + w / 2 - 0.15, 0.06, 0.07, z - d / 2 + 0.15, z + d / 2 - 0.15, "cloth", tint)
    m.box(x - w * 0.2, x + w * 0.2, 0.07, 0.08, z - d * 0.2, z + d * 0.2, "cloth", edge)


def curtains(f, w=1.6, top=2.75, low=0.9, tint=(0.52, 0.24, 0.2), shut=0.32, d=0.12):
    """Two drapes in folds on their rail; `shut` is the part of the width each one covers."""
    f.box(-w / 2 - 0.25, w / 2 + 0.25, top, top + 0.05, d, d + 0.05, "steel", 0.4, bottom=True)
    n = max(2, round(w * shut / 0.16))
    for s in (-1, 1):
        for k in range(n):
            a = s * (w / 2 + 0.2 - k * 0.16)
            f.box(min(a, a - s * 0.15), max(a, a - s * 0.15), low, top, d - 0.03 * (k % 2), d + 0.09 - 0.03 * (k % 2), "cloth", tuple(c * (0.9 + k % 2 * 0.2) for c in tint), bottom=True)


def screen(m, axis, at, a0, a1, tint=(0.66, 0.8, 0.8), top=2.1):
    """A curtain on a rail across a room, along `axis`."""
    n = max(2, round((a1 - a0) / 0.2))
    for k in range(n):
        a, b, d = a0 + k * (a1 - a0) / n, a0 + (k + 0.92) * (a1 - a0) / n, 0.03 * (k % 2)
        c = tuple(v * (0.92 + 0.12 * (k % 2)) for v in tint)
        m.box(*((a, b, 0.35, top, at + d, at + d + 0.03) if axis == "x" else (at + d, at + d + 0.03, 0.35, top, a, b)), "cloth", c, bottom=True)
    m.tube(*(((a0, top + 0.03, at), (a1, top + 0.03, at)) if axis == "x" else ((at, top + 0.03, a0), (at, top + 0.03, a1))), 0.02, "steel", 0.7, 4)


def heap(m, x, z, seed=0, n=5):
    """Clothes thrown down in a hurry."""
    for k in range(n):
        a, b = x + math.cos(k * 2.4 + seed) * 0.12 * k ** 0.8, z + math.sin(k * 2.4 + seed) * 0.12 * k ** 0.8
        m.box(a - 0.24, a + 0.24, 0.05 + 0.03 * (n - k), 0.14 + 0.04 * (n - k), b - 0.17, b + 0.17, "cloth", PAINTS[(k + seed) % 6], ch=0.04)


def basket(m, x, z, seed=0):
    m.lathe(x, z, [(0.24, 0.05), (0.32, 0.45), (0.28, 0.45), (0.24, 0.36), (0, 0.36)], 8, "wood", 0.95)
    m.box(x - 0.2, x + 0.18, 0.36, 0.54, z - 0.16, z + 0.17, "cloth", PAINTS[seed % 6], ch=0.05)
    m.box(x - 0.05, x + 0.38, 0.4, 0.5, z - 0.1, z + 0.14, "cloth", 0.9, ch=0.04)


def toys(m, x, z):
    for k, (a, b, s) in enumerate(((0, 0, 0.16), (0.24, 0.1, 0.14), (0.1, 0.02, 0.13), (-0.42, 0.34, 0.15), (0.5, -0.36, 0.12))):
        y = 0.24 if k == 2 else 0.07
        m.box(x + a, x + a + s, y, y + s, z + b, z + b + s, "wood", (RED, (0.25, 0.42, 0.62), (0.8, 0.64, 0.2))[k % 3])
    m.lathe(x - 0.35, z - 0.3, [(0, 0.07), (0.12, 0.13), (0.15, 0.22), (0.12, 0.31), (0, 0.37)], 8, "cloth", RED)
    # A bear, sitting up against nothing.
    m.box(x + 0.5, x + 0.72, 0.07, 0.34, z + 0.2, z + 0.38, "cloth", (0.5, 0.34, 0.2), ch=0.05)
    m.box(x + 0.52, x + 0.7, 0.33, 0.51, z + 0.2, z + 0.37, "cloth", (0.56, 0.4, 0.24), ch=0.05)
    for a in (0.5, 0.65):
        m.box(x + a, x + a + 0.08, 0.07, 0.15, z + 0.36, z + 0.56, "cloth", (0.5, 0.34, 0.2), ch=0.02)
        m.box(x + a, x + a + 0.06, 0.48, 0.56, z + 0.25, z + 0.3, "cloth", (0.5, 0.34, 0.2))


def suitcase(m, x, z, k=0, open_=False):
    t = ((0.46, 0.28, 0.17), (0.26, 0.34, 0.44), (0.5, 0.42, 0.22))[k % 3]
    if not open_:
        m.box(x - 0.3, x + 0.3, 0.05, 0.5, z - 0.11, z + 0.11, "cloth", t, ch=0.03)
        m.box(x - 0.1, x + 0.1, 0.5, 0.55, z - 0.02, z + 0.02, "steel", 0.35, bottom=True)
        return
    m.box(x - 0.36, x + 0.36, 0.05, 0.2, z - 0.24, z + 0.24, "cloth", t, ch=0.03)
    m.box(x - 0.36, x + 0.36, 0.05, 0.56, z - 0.34, z - 0.24, "cloth", t, ch=0.03)
    for q in range(3):
        m.box(x - 0.31 + q * 0.21, x - 0.12 + q * 0.21, 0.2, 0.27 + q * 0.02, z - 0.18, z + 0.18, "cloth", PAINTS[(q + k) % 6], ch=0.03)


def coats(f, w=1.4, seed=0):
    """Pegs, coats, and the shoes below them."""
    f.box(-w / 2, w / 2, 1.72, 1.84, 0, 0.04, "wood", 0.5, bottom=True)
    n = round(w / 0.32)
    for k in range(n):
        a = -w / 2 + (k + 0.5) * w / n
        f.box(a - 0.02, a + 0.02, 1.74, 1.79, 0.04, 0.12, "steel", 0.5, bottom=True)
        if (k + seed) % 4 != 3:
            f.box(a - 0.13, a + 0.13, 0.85 + (k + seed) % 3 * 0.16, 1.74, 0.03, 0.17, "cloth", PAINTS[(k + seed) % 6], ch=0.04, bottom=True)
        f.box(a - 0.1, a - 0.01, 0.05, 0.15, 0.06, 0.32, "rubber", 0.8 + k % 2 * 0.5, ch=0.02)


def lampstand(m, x, z):
    m.lathe(x, z, [(0.17, 0.05), (0.03, 0.09), (0.03, 1.4)], 7, "steel", 0.4)
    m.lathe(x, z, [(0.24, 1.36), (0.14, 1.68), (0, 1.68)], 8, "cloth", (0.86, 0.74, 0.5))


def radiator(f, w=1.2):
    for k in range(round(w / 0.12)):
        f.box(-w / 2 + k * 0.12, -w / 2 + k * 0.12 + 0.09, 0.14, 0.75, 0.05, 0.17, "trim", 0.95, bottom=True)


def coffee(m, x, z, w=1.1, d=0.6):
    f = m.on("s", x, z)
    u.table(f, 0, 0, w, d, 0.42, tint=0.6)
    f.box(-0.4, -0.12, 0.42, 0.44, -0.14, 0.08, "paper", PAINTS[0])
    u.plates(f, 0.25, 0, 0.42, 1)


def bench(m, x, z, w=2.0, axis="x"):
    f = m.on("s" if axis == "x" else "e", x, z)
    f.box(-w / 2, w / 2, 0.4, 0.47, -0.18, 0.18, "wood", 0.75, bottom=True)
    u.legs(f, -w / 2 + 0.05, w / 2 - 0.05, -0.16, 0.16, 0.4, "steel", 0.4)
    solid(f, -w / 2, w / 2, -0.18, 0.18, 0.47)


def posts(m, x0, x1, z, n=4):
    """Brass posts and their red rope, to queue between."""
    for k in range(n):
        x = x0 + k * (x1 - x0) / (n - 1)
        m.lathe(x, z, [(0.17, 0.05), (0.15, 0.09), (0.03, 0.12), (0.03, 0.92), (0.06, 0.95), (0, 1.02)], 7, "gold", 0.8)
        m.solid(x - 0.08, x + 0.08, 0, 1, z - 0.08, z + 0.08)
        if k:
            a, c = x - (x1 - x0) / (n - 1), x
            m.tube((a, 0.88, z), ((a + c) / 2, 0.68, z), 0.028, "cloth", RED, 5, caps=False)
            m.tube(((a + c) / 2, 0.68, z), (c, 0.88, z), 0.028, "cloth", RED, 5, caps=False)


def line(m, a, b, y=2.15, seed=0, paper=False):
    """Washing hung out to dry, or sheets of print."""
    m.tube((a[0], y, a[1]), (b[0], y, b[1]), 0.012, "steel", 0.6, 3, caps=False)
    along = abs(b[0] - a[0]) > abs(b[1] - a[1])
    w = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
    n = int(w / 0.62)
    for k in range(n):
        if (k * 3 + seed) % 7 == 6:
            continue
        t = (k + 0.5) / n
        x, z, h = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.6 if paper else 0.55 + (k * 5 + seed) % 4 * 0.13
        p, q = (0.24, 0.012) if along else (0.012, 0.24)
        m.box(x - p, x + p, y - h, y + 0.01, z - q, z + q, "paper" if paper else "cloth", 0.92 if paper or k % 3 == 0 else PAINTS[(k + seed) % 6], bottom=True)


def bicycle(m, x, z, axis="x", tint=RED):
    def at(a, y, d=0.0):
        return (x + a, y, z + d) if axis == "x" else (x + d, y, z + a)
    for c in (-0.52, 0.52):
        ring = [(c + math.cos(k / 10 * math.tau) * 0.31, 0.37 + math.sin(k / 10 * math.tau) * 0.31) for k in range(10)]
        for p, q in zip(ring, ring[1:] + ring[:1]):
            m.tube(at(*p), at(*q), 0.022, "rubber", 0.8, 3, caps=False)
        for k in (0, 2, 4):
            m.tube(at(*ring[k]), at(*ring[k + 5]), 0.006, "steel", 0.9, 3, caps=False)
    for p, q in (((-0.52, 0.37), (-0.15, 0.85)), ((-0.15, 0.85), (0.4, 0.88)), ((-0.05, 0.36), (0.4, 0.88)), ((-0.05, 0.36), (-0.15, 0.92)), ((-0.52, 0.37), (-0.05, 0.36)), ((0.52, 0.37), (0.37, 1.02))):
        m.tube(at(*p), at(*q), 0.022, "steel", tint, 4)
    m.tube(at(0.37, 1.02, -0.26), at(0.37, 1.02, 0.26), 0.018, "steel", 0.4, 4)
    a, b = at(-0.28, 0, -0.07), at(0, 0, 0.07)
    m.box(a[0], b[0], 0.92, 0.98, a[2], b[2], "rubber", 0.8, bottom=True)
    a, b = at(-0.8, 0, -0.12), at(0.8, 0, 0.12)
    m.solid(a[0], b[0], 0, 0.9, a[2], b[2])


def pallet(m, x, z, seed=0, h=3):
    """Cartons stacked on a pallet, some torn open."""
    for k in range(4):
        m.box(x - 0.6, x + 0.6, 0.06, 0.16, z - 0.5 + k * 0.28, z - 0.34 + k * 0.28, "wood", 0.8)
    for y in range(h):
        for k in range(4):
            if y == h - 1 and (k + seed) % 4 < 2:
                continue
            a, b = x - 0.56 + (k % 2) * 0.57, z - 0.48 + (k // 2) * 0.49
            m.box(a, a + 0.54, 0.17 + y * 0.4, 0.55 + y * 0.4, b, b + 0.46, "cloth", tuple(c * (0.9 + (k * 3 + y + seed) % 4 * 0.06) for c in CARD))
            m.box(a - 0.003, a + 0.543, 0.17 + y * 0.4, 0.553 + y * 0.4, b + 0.2, b + 0.26, "paper", (0.8, 0.7, 0.5))
    m.solid(x - 0.6, x + 0.6, 0, 0.17 + h * 0.4, z - 0.5, z + 0.5)


def trolley(m, x, z, axis="x"):
    """A steel trolley of the ward: a tray of tools above, linen below."""
    f = m.on("s" if axis == "x" else "e", x, z)
    for a in (-0.4, 0.37):
        for d in (-0.22, 0.19):
            f.box(a, a + 0.03, 0.05, 0.92, d, d + 0.03, "steel", 0.75)
    for y in (0.25, 0.85):
        f.box(-0.42, 0.42, y, y + 0.03, -0.24, 0.24, "steel", 0.85, bottom=True)
    f.box(-0.34, 0.1, 0.28, 0.46, -0.16, 0.16, "cloth", 0.92, ch=0.04)
    for k in range(4):
        f.box(-0.3 + k * 0.1, -0.27 + k * 0.1, 0.88, 0.89, -0.14, 0.1, "steel", 1.0)
    f.box(0.14, 0.3, 0.88, 1.02, -0.1, 0.06, "cloth", (0.6, 0.2, 0.18))
    solid(f, -0.42, 0.42, -0.24, 0.24, 0.9)


def vending(f, tint=(0.62, 0.18, 0.16)):
    f.box(-0.45, 0.45, 0.05, 1.95, 0, 0.75, "panel", tint, ch=0.03, solid=True)
    f.quad(-0.38, 0.18, 0.7, 1.8, 0.755, "dark")
    for y in range(4):
        for k in range(4):
            if (y * 4 + k) % 5 != 2:
                f.box(-0.35 + k * 0.13, -0.26 + k * 0.13, 0.75 + y * 0.26, 0.92 + y * 0.26, 0.756, 0.77, "cloth", PAINTS[(k + y) % 6])
    f.box(0.24, 0.38, 1.2, 1.5, 0.75, 0.765, "screen", 0.7)
    f.quad(-0.35, 0.15, 0.25, 0.5, 0.756, "dark")


def whiteboard(f, w=2.2):
    f.box(-w / 2, w / 2, 1.0, 2.2, 0, 0.04, "steel", 0.7, bottom=True)
    f.quad(-w / 2 + 0.05, w / 2 - 0.05, 1.05, 2.15, 0.044, "paper", 0.98)
    for k in range(6):
        a = -w / 2 + 0.2 + (k % 2) * w * 0.45
        f.box(a, a + w * (0.2 + k % 3 * 0.07), 1.95 - k // 2 * 0.28, 1.98 - k // 2 * 0.28, 0.044, 0.05, "cloth", (0.2, 0.26, 0.5) if k % 3 else RED)


def mirror(f, y=1.1, w=0.7, h=1.0):
    f.box(-w / 2 - 0.05, w / 2 + 0.05, y - 0.05, y + h + 0.05, 0, 0.03, "wood", 0.4, bottom=True)
    f.box(-w / 2, w / 2, y, y + h, 0.03, 0.04, "steel", 1.0, bottom=True)


def rack(m, x, z, w=1.8, seed=0, axis="x"):
    """A rail of garments on hangers."""
    f = m.on("s" if axis == "x" else "e", x, z)
    for a in (-w / 2, w / 2 - 0.04):
        f.box(a, a + 0.04, 0.05, 1.7, -0.02, 0.02, "steel", 0.6)
        f.box(a, a + 0.04, 0.05, 0.1, -0.28, 0.28, "steel", 0.6)
    f.box(-w / 2, w / 2, 1.68, 1.72, -0.02, 0.02, "steel", 0.7, bottom=True)
    for k in range(int(w / 0.15) - 1):
        if (k + seed) % 6 == 5:
            continue
        a = -w / 2 + 0.12 + k * 0.15
        f.box(a, a + 0.09, 0.55 + (k * 3 + seed) % 4 * 0.13, 1.64, -0.23, 0.23, "cloth", PAINTS[(k * 5 + seed) % 6] if k % 3 else 0.88, ch=0.03, bottom=True)
    solid(f, -w / 2, w / 2, -0.25, 0.25, 1.7)


def wash(r, side, c, tint=TEAL):
    """The bathroom corner of a room: tiles underfoot, the tub behind its curtain."""
    f = by(r, side, c)
    a, b = f.at(-1.6, 0, 0), f.at(1.6, 0, 1.5)
    r.m.box(a[0], b[0], 0.045, 0.06, a[2], b[2], "tiles", 0.9)
    f.box(-1.6, 1.6, 0, 1.2, 0, 0.015, "tiles", 0.95)
    u.bath(f, 0)
    x, _, z = f.at(-1.5, 0, 0.8)
    p, _, q = f.at(-0.75, 0, 0.8)
    if side in "ns":
        screen(r.m, "x", z, min(x, p), max(x, p), tint)
    else:
        screen(r.m, "z", x, min(z, q), max(z, q), tint)
    x, _, z = f.at(0.7, 0, 1.15)
    r.m.box(x - 0.35, x + 0.35, 0.06, 0.08, z - 0.25, z + 0.25, "cloth", tint)


# Homes


def living(r, side, c, seed, table):
    """A family room: `side` is the wall of the sofa, `c` where it stands, `table` where they ate."""
    s = -1 if side == "w" else 1
    edge = r.x0 if side == "w" else r.x1
    u.sofa(by(r, side, c), 0, 2.2, tint=((0.34, 0.42, 0.34), (0.5, 0.32, 0.2), TEAL)[seed % 3])
    curtains(by(r, side, 3.2), 1.7, tint=PAINTS[(seed + 3) % 6])
    rug(r.m, edge - s * 2.1, c, 1.9, 2.8, PAINTS[seed % 6])
    coffee(r.m, edge - s * 1.75, c, 0.6, 1.1)
    u.sofa(r.at(side, edge - s * 3.5, c - 0.3), 0, 1.0, tint=PAINTS[(seed + 1) % 6])
    lampstand(r.m, edge - s * 0.5, c + 1.6)
    u.shelf(by(r, "n", edge - s * 1.4), 0, 2.0, 2.0, seed=seed, kind="books", mat="wood", tint=0.55, full=0.8)
    f = r.at("s", *table)
    u.table(f, 0, 0, 1.7, 0.95)
    for q, (x, d, back) in enumerate(((-0.45, 0.85, 1), (0.45, 0.85, 1), (-0.45, -0.85, -1), (0.45, -0.85, -1))):
        if (q + seed) % 4 == 1:
            u.fallen(f, x, d)
        else:
            u.chair(f, x, d, back)
    u.plates(f, 0, 0, n=3)
    rug(r.m, table[0], table[1], 2.8, 2.4, PAINTS[(seed + 2) % 6], (0.6, 0.55, 0.45))


def bathroom(r, x1, z1, seed):
    """A room of its own in the corner of the kitchen."""
    m = r.m
    m.wall("x", x1, x1 + 0.12, r.z0, z1, 0, r.h, "plaster", 0.85, side="plaster")
    m.wall("z", z1, z1 + 0.12, r.x0, x1 + 0.12, 0, r.h, "plaster", 0.85, [(x1 - 0.7, 0, 1.1, 2.3, False)], side="timber")
    b = Room(m, r.x0, x1, r.z0, z1, r.h)
    m.box(b.x0, b.x1, 0.045, 0.055, b.z0, b.z1, "tiles", 0.9)
    wash(b, "w", b.z0 + 1.65, PAINTS[seed % 6])
    basket(m, b.x1 - 0.4, b.z0 + 0.4, seed)


def back_rooms(c, d, w, sx, seed, fallen):
    """Kitchen and bathroom on one side, the bedroom on the other. The back door and the four ways stay free."""
    m, back = c.m, -0.3 * w
    bathroom(c, back - 1.05, c.z0 + 3.6, seed)
    frames(c.at("e", back - 0.93, c.z0 + 2.1), (seed + 1, seed + 3), 1.0)
    k0, k1 = back + 0.95, sx - 0.12
    kw = min(3.6, k1 - k0 - 0.95)
    u.kitchen(by(c, "n", k0 + kw / 2), 0, kw, seed)
    u.fridge(by(c, "n", k0 + kw + 0.45), 0, seed % 2 == 0)
    f = c.at("s", (k0 + k1) / 2 + 0.3, c.z0 + 2.75)
    rug(m, f.x, f.z, 2.2, 1.7, PAINTS[(seed + 1) % 6])
    u.table(f, 0, 0, 1.2, 0.75, tint=0.8)
    u.chair(f, -0.2, 0.7, 1)
    u.fallen(f, 0.35, -0.9)
    u.plates(f, 0, 0, n=2)
    s = by(c, "s", back + 2.0)
    chest(s, 1.6, 0.95, 0.5, seed % 3)
    frames(s, (seed, seed + 1), 0.8)
    s = by(c, "s", c.x0 + 1.1)
    u.washer(s, 0.4, open_=True)
    solid(s, 0.07, 0.73, 0, 0.62, 0.9)
    basket(m, c.x0 + 1.55, c.z1 - 0.45, seed + 2)
    heap(m, c.x0 + 0.6, c.z1 - 1.5, seed)
    clock(by(c, "n", k0 + kw / 2), 2.7)
    # The bedroom.
    e = d.x1
    u.bed(by(d, "n", sx + 2.6), 0, 1.6, ((0.5, 0.3, 0.3), (0.34, 0.42, 0.5))[seed % 2], False)
    chest(by(d, "n", sx + 1.2), 0.6, 0.55, 0.55, 0)
    u.bed(by(d, "n", 0.3 * w - 0.6), 0, 0.95, (0.4, 0.52, 0.64))
    curtains(by(d, "n", 0.3 * w), 1.5, 2.65, 1.2, PAINTS[(seed + 4) % 6])
    u.shelf(by(d, "n", e - 0.95), 0, 1.6, 1.9, seed=seed, kind="books", mat="wood", tint=0.6)
    wardrobe(by(d, "e", d.z0 + 2.0), 1.6, 0.5, True)
    heap(m, e - 1.7, d.z0 + 2.1, seed + 1, 4)
    chest(by(d, "w", d.z0 + 2.9), 1.2, 0.85, 0.55, 2)
    mirror(by(d, "w", d.z0 + 2.9))
    rug(m, sx + 3.4, d.z0 + 3.0, 2.6, 1.7, PAINTS[(seed + 3) % 6])
    toys(m, sx + 3.2, d.z0 + 3.0)
    frames(by(d, "s", sx + 2.9), (seed + 2, seed + 5, seed + 1), 0.95)
    suitcase(m, sx + 2.6, d.z1 - 0.6, seed, True)
    if not fallen:
        if seed % 2 == 0:
            u.desk(by(d, "e", d.z1 - 1.4), 0, 0.42, seed=seed)
        frames(by(d, "e", d.z1 - 1.4), (seed + 3, seed + 4), 0.9, 1.6)


def home(rooms, w, sx, seed, door, state):
    """What fills the two flats of a landing."""
    a, b, c, d = rooms
    fallen = state == "fallen"
    m, way = a.m, 0.3 * w
    living(a, "w", 3.9, seed, (-2.9 if door < -3 else -5.6, 4.9))
    living(b, "e", 2.2 if fallen else 3.9, seed + 1, (b.x - 1.6, 4.9))
    chest(by(a, "n", -way + 2.0), 1.6, 0.9, 0.45, 0)
    frames(by(a, "n", -way + 2.0), (seed + 3, seed), 0.8, 1.6)
    coats(by(a, "n", -way + 3.9), 1.2, seed)
    # The piano, or the cabinet with the good glasses.
    f = by(b, "n", 2.9)
    if seed % 2:
        f.box(-0.8, 0.8, 0, 1.25, 0, 0.5, "wood", 0.3, solid=True)
        f.box(-0.8, 0.8, 0.66, 0.74, 0.5, 0.8, "wood", 0.3, bottom=True)
        f.box(-0.72, 0.72, 0.74, 0.765, 0.52, 0.76, "paper", 1.0)
        for k in range(12):
            f.box(-0.66 + k * 0.115, -0.62 + k * 0.115, 0.765, 0.785, 0.52, 0.67, "dark")
        u.stool(f, 0, 1.25, 0.4)
    else:
        u.shelf(f, 0, 1.6, 2.0, seed=seed + 4, rows=5, depth=0.4, mat="wood", tint=0.45, full=0.7)
    frames(by(b, "n", 4.6), (seed + 4,), 1)
    u.plant(by(b, "s", 0.7), 0, 0.5)
    suitcase(m, 1.2, 1.2, seed)
    suitcase(m, 1.5, 1.7, seed + 1)
    frames(by(a, "e", 6.3), (seed + 5,), 1)
    back_rooms(c, d, w, sx, seed, fallen)
