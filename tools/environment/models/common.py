"""Parts several buildings share."""
import random

from kit import Model

RED, CREAM = (0.62, 0.13, 0.11), (0.86, 0.76, 0.58)
OLIVE, SAND = (0.42, 0.47, 0.29), (0.72, 0.62, 0.44)
IRON = (0.34, 0.35, 0.4)


def block(m, x0, x1, z0, z1, h, mat, tint=1.0, y=0.0, foot="stone", parapet=1.0, edge="trim", solid=True, roof="roofing"):
    """A flat-roofed volume: footing, body with worn corners, cornice, hollow parapet."""
    m.box(x0, x1, y, y + h, z0, z1, mat, tint, ch=0.18)
    if solid:
        m.solid(x0, x1, y - (1 if y == 0 else 0), y + h + parapet, z0, z1)
    if foot:
        m.box(x0 - 0.25, x1 + 0.25, y - 0.5, y + 0.7, z0 - 0.25, z1 + 0.25, foot, 0.8, ch=0.12)
    m.box(x0 - 0.3, x1 + 0.3, y + h - 0.45, y + h - 0.05, z0 - 0.3, z1 + 0.3, edge, 0.9, ch=0.1, bottom=True)
    m.box(x0 + 0.2, x1 - 0.2, y + h - 0.1, y + h + 0.06, z0 + 0.2, z1 - 0.2, roof, 0.8)
    if parapet:
        t = 0.45
        for a in ((x0, x1, z0, z0 + t), (x0, x1, z1 - t, z1), (x0, x0 + t, z0 + t, z1 - t), (x1 - t, x1, z0 + t, z1 - t)):
            m.box(a[0], a[1], y + h - 0.05, y + h + parapet, a[2], a[3], mat, tint, ch=0.08)
            m.box(a[0] - 0.08, a[1] + 0.08, y + h + parapet, y + h + parapet + 0.16, a[2] - 0.08, a[3] + 0.08, edge, 0.95, ch=0.05, bottom=True)


def vent(m, x, z, y, s=1.0):
    m.box(x - 0.8 * s, x + 0.8 * s, y, y + 1.1 * s, z - 0.6 * s, z + 0.6 * s, "panel", 0.9, ch=0.08)
    m.lathe(x, z, [(0.42 * s, y + 1.1 * s), (0.42 * s, y + 1.25 * s), (0, y + 1.25 * s)], 8, "steel", 0.5)


def solar(m, x, z, y, n=2):
    for i in range(n):
        x0 = x + (i - n / 2) * 2.3
        m.face([(x0, y + 0.4, z + 1), (x0 + 2.1, y + 0.4, z + 1), (x0 + 2.1, y + 1.7, z - 1), (x0, y + 1.7, z - 1)], "solar", 1, [(0, 0), (1, 0), (1, 1), (0, 1)])
        m.face([(x0, y + 0.36, z + 1), (x0, y + 1.66, z - 1), (x0 + 2.1, y + 1.66, z - 1), (x0 + 2.1, y + 0.36, z + 1)], "steel", 0.4)
        for s in (0.2, 1.9):
            m.box(x0 + s - 0.05, x0 + s + 0.05, y, y + 1.6, z - 0.95, z - 0.85, "steel", 0.6)


def crate(m, x, z, s=1.2, y=0.0, mat="wood", tint=0.95, solid=True):
    h = s / 2
    m.box(x - h, x + h, y, y + s, z - h, z + h, mat, tint, ch=0.03, solid=solid)
    for a in (-1, 1):
        for b in (-1, 1):
            m.box(x + a * h - 0.09, x + a * h + 0.09, y, y + s + 0.03, z + b * h - 0.09, z + b * h + 0.09, mat, tint * 0.62)
    for v in (y + 0.02, y + s - 0.16):
        m.box(x - h - 0.04, x + h + 0.04, v, v + 0.14, z - h - 0.04, z + h + 0.04, mat, tint * 0.68, bottom=True)


def barrel(m, x, z, y=0.0, r=0.42, h=1.05, mat="wood", tint=0.8, solid=True):
    m.lathe(x, z, [(r * 0.84, y), (r, y + h * 0.3), (r, y + h * 0.7), (r * 0.84, y + h), (r * 0.8, y + h), (r * 0.78, y + h - 0.05), (0, y + h - 0.05)], 10, mat, tint)
    for v in (0.2, 0.74):
        m.lathe(x, z, [(r * 0.99, y + h * v), (r * 1.03, y + h * v + 0.01), (r * 1.03, y + h * v + 0.08), (r * 0.99, y + h * v + 0.09)], 10, "steel", 0.55)
    if solid:
        m.solid(x - r, x + r, y, y + h, z - r, z + r)


def goods(m, x0, x1, z, y, seed=1):
    """Fruit, cloth and jars on a counter: small coloured heaps."""
    r = random.Random(seed)
    x = x0
    while x < x1 - 0.5:
        w = 0.5 + r.random() * 0.4
        tint = r.choice([(0.75, 0.16, 0.1), (0.85, 0.55, 0.14), (0.35, 0.52, 0.18), (0.8, 0.7, 0.35), (0.36, 0.2, 0.42), (0.3, 0.42, 0.6)])
        m.box(x, x + w, y, y + 0.16, z - 0.35, z + 0.35, "wood", 0.75)
        for i in range(5):
            m.lathe(x + 0.12 + r.random() * (w - 0.24), z - 0.22 + r.random() * 0.44, [(0.07, y + 0.12), (0.12, y + 0.2), (0.07, y + 0.29), (0, y + 0.31)], 5, "cloth", tint)
        x += w + 0.12


def lantern(m, x, y, z, radius=9, power=0.9, halo=1.6):
    m.box(x - 0.13, x + 0.13, y - 0.36, y, z - 0.13, z + 0.13, "lamp", bottom=True)
    m.box(x - 0.18, x + 0.18, y, y + 0.08, z - 0.18, z + 0.18, "steel", 0.4, bottom=True)
    m.light(x, y, z, radius, power, halo)


def statue(m, x, z, y, s=1.0, mat="trim", tint=0.75):
    """A king in stone: robe, folded arms, sword before him, gold crown."""
    m.lathe(x, z, [(0.95 * s, y), (0.72 * s, y + 0.8 * s), (0.56 * s, y + 2.1 * s), (0.74 * s, y + 2.9 * s), (0.5 * s, y + 3.35 * s), (0.2 * s, y + 3.4 * s)], 8, mat, tint)
    m.lathe(x, z, [(0.3 * s, y + 3.35 * s), (0.4 * s, y + 3.6 * s), (0.36 * s, y + 4.1 * s), (0, y + 4.2 * s)], 8, mat, tint)
    for a in (-1, 1):
        m.tube((x + a * 0.72 * s, y + 2.95 * s, z), (x + a * 0.8 * s, y + 2.1 * s, z + 0.3 * s), 0.2 * s, mat, tint, 6)
        m.tube((x + a * 0.8 * s, y + 2.1 * s, z + 0.3 * s), (x, y + 2.15 * s, z + 0.85 * s), 0.17 * s, mat, tint, 6)
    m.box(x - 0.09 * s, x + 0.09 * s, y + 0.1 * s, y + 2.1 * s, z + 0.82 * s, z + 0.9 * s, "steel", 1.0)
    m.box(x - 0.4 * s, x + 0.4 * s, y + 2.0 * s, y + 2.14 * s, z + 0.78 * s, z + 0.94 * s, "gold", bottom=True)
    crown(m, x, y + 3.95 * s, z, 0.44 * s)


def crown(m, x, y, z, r):
    m.lathe(x, z, [(r * 0.9, y), (r, y + r * 0.55), (r * 0.8, y + r * 0.55), (r * 0.75, y + 0.02)], 10, "gold")
    import math
    for i in range(5):
        a = i / 5 * math.tau + math.pi / 2
        px, pz = x + math.cos(a) * r * 0.93, z + math.sin(a) * r * 0.93
        m.lathe(px, pz, [(r * 0.24, y + r * 0.5), (0, y + r * 1.25)], 4, "gold")
        m.lathe(px, pz, [(0, y + r * 1.15), (r * 0.1, y + r * 1.27), (0, y + r * 1.4)], 5, "cloth", RED)


def new(name, **k):
    return Model(name, **k)
