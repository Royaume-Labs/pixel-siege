"""What fills the halls of the castle: a court that dined, then an army that held out here.

Everything is set on 0, then lifted to the floor it stands on.
"""
import math
import random

from mathutils import Vector

import furniture as u
from common import RED, barrel, crate
from kit import CROWN
from wrecks import Frame

OAK, DARK = 0.7, 0.45
LINEN = (0.8, 0.77, 0.7)


def lifted(m, y, draw):
    """Runs `draw`, which stands things on 0, then sets them on a floor at `y`."""
    heights = {"boxes": (2, 3), "lights": (1,), "torches": (1,), "banners": (1,), "fires": (1,), "marks": (2,), "bodies": (1,)}
    seen = {k: len(getattr(m, k)) for k in heights}
    n = len(m.tris)
    draw(m)
    up = Vector((0, y, 0))
    m.tris[n:] = [(tuple(q + up for q in p), uv, mat, tint) for p, uv, mat, tint in m.tris[n:]]
    for k, at in heights.items():
        for row in getattr(m, k)[seen[k]:]:
            for i in at:
                row[i] = round(row[i] + y, 2)


def stop(f, u0, u1, d0, d1, h, y=0.0):
    a, b = f.at(u0, 0, d0), f.at(u1, 0, d1)
    f.m.solid(a[0], b[0], y, h, a[2], b[2])


def trail(m, *points, w=1.1, y=0.07):
    """Somebody was dragged along these points."""
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        m.mark("smear", (x0 + x1) / 2, (z0 + z1) / 2, w, math.hypot(x1 - x0, z1 - z0) * 1.08, math.atan2(x1 - x0, z1 - z0), y)


def dead(m, x, z, yaw=0.0, pose=0, y=0.07):
    m.mark("pool", x, z, 1.9, yaw=yaw, y=y)
    m.body(x, z, yaw, pose, y)


# Pieces

def pew(f, a, w=5.0):
    f.box(a - w / 2, a + w / 2, 0.4, 0.48, 0, 0.5, "wood", 0.8, bottom=True)
    f.box(a - w / 2, a + w / 2, 0.55, 1.05, -0.1, 0, "wood", 0.68, bottom=True)
    for e in (a - w / 2, a, a + w / 2):
        f.box(e - 0.06, e + 0.06, 0, 1.15 if e != a else 0.4, -0.14, 0.52, "wood", 0.5)
    stop(f, a - w / 2 - 0.06, a + w / 2 + 0.06, -0.14, 0.52, 1.1)


def pew_over(f, a, d, w=5.0):
    """The same, thrown on its back."""
    f.box(a - w / 2, a + w / 2, 0.08, 0.18, d - 0.55, d, "wood", 0.68, bottom=True)
    f.box(a - w / 2, a + w / 2, 0.14, 0.66, d + 0.02, d + 0.1, "wood", 0.8)
    for e in (a - w / 2, a + w / 2):
        f.box(e - 0.06, e + 0.06, 0, 0.7, d - 0.65, d + 0.48, "wood", 0.5)
    stop(f, a - w / 2 - 0.06, a + w / 2 + 0.06, d - 0.65, d + 0.48, 0.68)


def candelabrum(m, x, z, h=1.7, lit=True):
    m.lathe(x, z, [(0.34, 0), (0.3, 0.08), (0.07, 0.2), (0.05, h), (0, h)], 7, "gold", 0.9)
    for i in range(5):
        a = i / 5 * math.tau
        p = (x + math.cos(a) * 0.34, h + 0.1, z + math.sin(a) * 0.34)
        m.tube((x, h - 0.25, z), p, 0.03, "gold", 0.9, 3, False)
        m.lathe(p[0], p[2], [(0.06, h + 0.1), (0.05, h + 0.32), (0, h + 0.32)], 5, "trim", 1.0)
        if lit and i != 3:
            m.lathe(p[0], p[2], [(0.035, h + 0.32), (0.05, h + 0.4), (0, h + 0.54)], 4, "flame")
    if lit:
        m.light(x, h + 0.5, z, 7, 0.8, 1.3, 1)
    m.solid(x - 0.2, x + 0.2, 0, h, z - 0.2, z + 0.2)


def candelabrum_down(m, x, z, yaw):
    f = Frame(m, x, z, yaw)
    m.tube(f.at(-0.9, 0.3, 0), f.at(0.8, 0.12, 0), 0.05, "gold", 0.85, 5)
    m.lathe(*f.at(-0.95, 0, 0)[::2], [(0.12, 0), (0.12, 0.5), (0, 0.52)], 6, "gold", 0.8)
    for i, w in enumerate((-0.4, -0.15, 0.15, 0.4)):
        m.tube(f.at(0.6, 0.12, 0), f.at(0.95, 0.1, w), 0.03, "gold", 0.85, 3, False)
        m.tube(f.at(1.2 + i * 0.2, 0.05, w * 1.8), f.at(1.4 + i * 0.2, 0.05, w * 2.2), 0.045, "trim", 1.0, 5)


def brazier(m, x, z):
    for i in range(3):
        a = i / 3 * math.tau
        m.tube((x + math.cos(a) * 0.6, 0, z + math.sin(a) * 0.6), (x + math.cos(a) * 0.4, 0.9, z + math.sin(a) * 0.4), 0.06, "steel", 0.4)
    m.lathe(x, z, [(0.25, 0.65), (0.66, 0.95), (0.74, 1.25), (0.62, 1.25), (0, 1.05)], 9, "steel", 0.45)
    m.fire(x, 1.1, z, 0.75)
    m.mark("soot", x, z, 3.2, y=0.06)
    m.solid(x - 0.6, x + 0.6, 0, 1.3, z - 0.6, z + 0.6)


def armour(f, a, d=0.75, mat="steel", tint=0.85, plinth=True):
    """An empty suit on guard, its halberd in hand."""
    x, _, z = f.at(a, 0, d)
    y = 0.35 if plinth else 0.0
    if plinth:
        f.box(a - 0.6, a + 0.6, 0, y, d - 0.6, d + 0.6, "trim", 0.85, ch=0.05)
    for s in (-1, 1):
        f.box(a + s * 0.08, a + s * 0.26, y, y + 0.95, d - 0.1, d + 0.12, mat, tint, ch=0.03)
        f.box(a + s * 0.06, a + s * 0.28, y, y + 0.12, d - 0.1, d + 0.3, mat, tint * 0.8, ch=0.03)
        f.m.tube(f.at(a + s * 0.36, y + 1.6, d), f.at(a + s * 0.45, y + 1.05, d + 0.12), 0.09, mat, tint, 6)
        f.m.lathe(*f.at(a + s * 0.36, 0, d)[::2], [(0.1, y + 1.5), (0.18, y + 1.62), (0.08, y + 1.74), (0, y + 1.75)], 6, mat, tint * 0.9)
    f.m.lathe(x, z, [(0.3, y + 0.85), (0.2, y + 1.1), (0.32, y + 1.5), (0.14, y + 1.72), (0.1, y + 1.76)], 8, mat, tint)
    f.m.lathe(x, z, [(0.12, y + 1.74), (0.18, y + 1.85), (0.17, y + 2.02), (0, y + 2.14)], 8, mat, tint)
    f.box(a - 0.12, a + 0.12, y + 1.9, y + 1.95, d + 0.13, d + 0.185, "dark")
    f.m.tube(f.at(a + 0.5, y, d + 0.18), f.at(a + 0.5, y + 2.5, d + 0.18), 0.03, "wood", 0.5, 5)
    f.box(a + 0.36, a + 0.52, y + 2.1, y + 2.4, d + 0.16, d + 0.2, "steel", 1.0, bottom=True)
    stop(f, a - 0.6, a + 0.6, d - 0.6, d + 0.6, y + 2.1)


def armour_down(m, x, z, yaw):
    """The same in pieces on the floor."""
    f = Frame(m, x, z, yaw)
    m.tube(f.at(-0.3, 0.2, 0), f.at(0.35, 0.22, 0), 0.24, "steel", 0.8, 7)
    m.tube(f.at(-1.0, 0.09, -0.3), f.at(-0.4, 0.09, -0.1), 0.09, "steel", 0.75, 6)
    m.tube(f.at(-1.1, 0.09, 0.3), f.at(-0.5, 0.09, 0.25), 0.09, "steel", 0.75, 6)
    m.lathe(*f.at(0.9, 0, 0.5)[::2], [(0.14, 0.02), (0.19, 0.12), (0.15, 0.28), (0, 0.36)], 7, "steel", 0.9)
    m.tube(f.at(-1.2, 0.04, 0.8), f.at(1.4, 0.04, 0.6), 0.03, "wood", 0.5, 4)


def tapestry(f, a, y, w, h, tint=RED, crown=True, torn=False):
    """Cloth on a rod, edged with gold; `torn` leaves strips at the foot."""
    f.box(a - w / 2 - 0.2, a + w / 2 + 0.2, y + h, y + h + 0.1, 0.02, 0.14, "gold", 0.9, bottom=True)
    foot = y + (h * 0.35 if torn else 0)
    f.box(a - w / 2, a + w / 2, foot, y + h, 0.03, 0.08, "cloth", tint, bottom=True)
    for s in (-1, 1):
        f.box(a + s * w / 2, a + s * (w / 2 - 0.14), foot, y + h, 0.08, 0.1, "gold", 0.8, bottom=True)
    if torn:
        for i in range(5):
            b = a - w / 2 + i * w / 5
            f.box(b, b + w / 5 - 0.08, foot - (0.3 + (i * 7 % 4) * h * 0.09), foot, 0.03, 0.08, "cloth", tint, bottom=True)
    else:
        f.box(a - w / 2, a + w / 2, y + 0.1, y + 0.26, 0.08, 0.1, "gold", 0.8, bottom=True)
    if crown:
        f.drawing(CROWN, a, y + h * 0.6, w * 0.055, d=0.08, thick=0.03)


def chest(f, a, d=0.45, w=1.2, open_=True, full=True):
    f.box(a - w / 2, a + w / 2, 0, 0.55, d - 0.35, d + 0.35, "wood", 0.6)
    for b in (a - w / 2, a - 0.05, a + w / 2 - 0.1):
        f.box(b, b + 0.1, 0, 0.57, d - 0.37, d + 0.37, "gold", 0.8)
    if open_:
        f.box(a - w / 2, a + w / 2, 0.55, 1.1, d - 0.42, d - 0.3, "wood", 0.55)
        f.quad(a - w / 2 + 0.06, a + w / 2 - 0.06, 0.6, 1.05, d - 0.295, "dark")
        if full:
            f.box(a - w / 2 + 0.08, a + w / 2 - 0.08, 0.55, 0.66, d - 0.28, d + 0.28, "gold", 1.0, ch=0.08)
    else:
        f.box(a - w / 2, a + w / 2, 0.55, 0.78, d - 0.35, d + 0.35, "wood", 0.62, ch=0.12)
    stop(f, a - w / 2, a + w / 2, d - 0.4, d + 0.37, 0.8)


def feast(f, a0, a1, d, seed=0, y=0.95):
    """What the court was eating: roasts, loaves, goblets upright and spilt."""
    r = random.Random(seed)
    f.box(a0 + 0.1, a1 - 0.1, y, y + 0.012, d - 0.35, d + 0.35, "cloth", RED)
    a = a0 + 0.5
    k = seed
    while a < a1 - 0.5:
        x, _, z = f.at(a, 0, d + (r.random() - 0.5) * 0.3)
        k += 1
        if k % 3 == 0:
            f.m.lathe(x, z, [(0.4, y + 0.01), (0.46, y + 0.07), (0, y + 0.05)], 9, "gold", 0.9)
            f.m.lathe(x, z, [(0.26, y + 0.05), (0.3, y + 0.18), (0.16, y + 0.32), (0, y + 0.36)], 7, "cloth", (0.5, 0.25, 0.12))
        elif k % 3 == 1:
            f.box(a - 0.25, a + 0.25, y + 0.01, y + 0.17, d - 0.12, d + 0.1, "cloth", (0.72, 0.5, 0.26), ch=0.07)
        else:
            f.m.lathe(x, z, [(0.3, y + 0.01), (0.34, y + 0.16), (0, y + 0.1)], 8, "steel", 0.8)
            for i in range(4):
                f.m.lathe(x + math.cos(i * 1.6) * 0.14, z + math.sin(i * 1.6) * 0.14, [(0.06, y + 0.12), (0.1, y + 0.2), (0, y + 0.28)], 5, "cloth", r.choice([(0.7, 0.16, 0.1), (0.35, 0.5, 0.18), (0.45, 0.2, 0.4)]))
        for s in (-1, 1):
            x, _, z = f.at(a + 0.1, 0, d + s * 0.72)
            f.m.lathe(x, z, [(0.1, y), (0.2, y + 0.03), (0, y + 0.015)], 7, "trim", 1.0)
            x, _, z = f.at(a + 0.42, 0, d + s * 0.68)
            if r.random() < 0.65:
                f.m.lathe(x, z, [(0.08, y), (0.03, y + 0.05), (0.03, y + 0.12), (0.09, y + 0.26), (0, y + 0.22)], 6, "gold")
            else:
                f.m.tube((x, y + 0.07, z), (x + 0.2, y + 0.07, z + 0.08), 0.06, "gold", 0.9, 5)
        a += 0.95


def trestle(f, a0, a1, d, seed=0, set_=True):
    """A long table of the hall and its two benches, one of them pushed about."""
    f.box(a0, a1, 0.83, 0.95, d - 1.05, d + 1.05, "wood", 0.85, ch=0.03, bottom=True)
    n = max(2, round((a1 - a0) / 3))
    for i in range(n):
        b = a0 + 0.5 + i * (a1 - a0 - 1) / (n - 1)
        f.box(b - 0.1, b + 0.1, 0, 0.83, d - 0.8, d + 0.8, "wood", 0.5)
    stop(f, a0, a1, d - 1.05, d + 1.05, 0.95)
    if set_:
        feast(f, a0, a1, d, seed)
    for s in (-1, 1):
        for i in range(n - 1):
            b0 = a0 + 0.4 + i * (a1 - a0 - 0.4) / (n - 1)
            b1 = b0 + (a1 - a0 - 0.4) / (n - 1) - 0.4
            if (i * 3 + seed + s) % 4 == 0:
                f.box(b0, b1, 0.02, 0.4, d + s * 1.9, d + s * 1.98, "wood", 0.7)
                continue
            f.box(b0, b1, 0.4, 0.48, d + s * 1.4, d + s * 1.75, "wood", 0.72, bottom=True)
            for e in (b0 + 0.2, b1 - 0.2):
                f.box(e - 0.05, e + 0.05, 0, 0.4, d + s * 1.42, d + s * 1.73, "wood", 0.5)
            stop(f, b0, b1, d + s * 1.4, d + s * 1.75, 0.48)


def table_over(f, a, d, w=4.0, h=1.5):
    """A table on its edge, used as a shield."""
    f.box(a - w / 2, a + w / 2, 0, h, d - 0.06, d + 0.06, "wood", 0.8)
    for y in (0.2, h - 0.35):
        f.box(a - w / 2 + 0.1, a + w / 2 - 0.1, y, y + 0.14, d - 0.14, d - 0.06, "wood", 0.5, bottom=True)
    for e in (a - w / 2 + 0.25, a + w / 2 - 0.25):
        for y in (0.15, h - 0.3):
            f.box(e - 0.05, e + 0.05, y, y + 0.1, d - 0.85, d - 0.06, "wood", 0.55, bottom=True)
    stop(f, a - w / 2, a + w / 2, d - 0.14, d + 0.06, h)
    f.mark("splash", a + w * 0.15, h * 0.55, 1.2, 1.0, d + 0.075)


def hearth(f, a, w=4.6, y=4.6):
    """A fireplace one could stand in, still burning."""
    for s in (-1, 1):
        f.box(a + s * w / 2, a + s * (w / 2 - 0.6), 0, 2.2, 0, 1.4, "trim", 0.8, ch=0.06)
        stop(f, a + s * w / 2, a + s * (w / 2 - 0.6), 0, 1.4, 2.2)
    f.box(a - w / 2 - 0.15, a + w / 2 + 0.15, 2.2, 2.7, 0, 1.6, "trim", 0.9, ch=0.08, bottom=True)
    p = [f.at(a - w / 2, 2.7, 1.4), f.at(a + w / 2, 2.7, 1.4), f.at(a + w / 2 - 0.9, y, 0), f.at(a - w / 2 + 0.9, y, 0)]
    f.m.face(p, "castle", 0.9)
    for s in (-1, 1):
        f.m.face([f.at(a + s * w / 2, 2.7, 1.4), f.at(a + s * w / 2, 2.7, 0), f.at(a + s * (w / 2 - 0.9), y, 0)], "castle", 0.8, away=f.at(a, 2.7, 0))
    f.quad(a - w / 2 + 0.6, a + w / 2 - 0.6, 0, 2.2, 0.03, "stone", 0.2)
    f.drawing(CROWN, a, 3.0, 0.11, d=1.12, thick=0.12)
    for i in range(4):
        b = a - 0.7 + i * 0.45
        f.m.tube(f.at(b - 0.3, 0.14 + i % 2 * 0.2, 0.4), f.at(b + 0.4, 0.14, 0.9), 0.12, "wood", 0.25, 6)
    x, _, z = f.at(a, 0, 0.6)
    f.m.fire(x, 0.2, z, 0.9)
    stop(f, a - w / 2 + 0.6, a + w / 2 - 0.6, 0, 1.0, 1.2)


def four_poster(f, a):
    w = 2.6
    u.bed(f, a, w, RED, True)
    for s in (-1, 1):
        for d in (0.06, 2.1):
            f.box(a + s * (w / 2 + 0.02) - 0.07, a + s * (w / 2 + 0.02) + 0.07, 0, 3.0, d - 0.07, d + 0.07, "wood", 0.45)
        f.box(a + s * (w / 2 + 0.05), a + s * (w / 2 + 0.12), 0.3, 2.9, 0.1, 0.8, "cloth", RED, bottom=True)
    f.box(a - w / 2 - 0.15, a + w / 2 + 0.15, 2.9, 3.15, 0, 2.25, "cloth", RED, bottom=True)
    f.box(a - w / 2 - 0.18, a + w / 2 + 0.18, 3.05, 3.2, 0, 2.3, "gold", 0.85, ch=0.04)
    f.drawing(CROWN, a, 1.4, 0.1, thick=0.06)


def bookcase_over(m, x, z, yaw):
    """A bookcase face down on what it held."""
    f = Frame(m, x, z, yaw)
    f.box(-1.6, 1.6, 0.15, 0.6, -1.0, 1.0, "wood", 0.45)
    r = random.Random(round(x * 7))
    for i in range(16):
        l, w, h = r.uniform(-2.3, 2.3), r.choice((-1, 1)) * r.uniform(1.1, 2.0), 0.06 + r.random() * 0.06
        p = Frame(m, *f.at(l, 0, w)[::2], r.random() * 6)
        p.box(-0.17, 0.17, 0, h, -0.12, 0.12, "cloth", r.choice([(0.6, 0.2, 0.16), (0.26, 0.36, 0.5), (0.34, 0.42, 0.26), (0.7, 0.58, 0.3)]))
    m.mark("papers", x, z, 5.5, y=0.06)


# Halls

def nave(m):
    """The pews near the door, the last stand before the throne, and between them room to fight."""
    states = {-1: "ooxodoxoo", 1: "oxoodooxo"}
    for s in (-1, 1):
        for i, z in enumerate((-10, -12.4, -14.8, -17.2, -19.6, -27.6, -30, -32.4, -34.8)):
            f = m.on("n", s * 8.75, z)
            kind = states[s][i]
            if kind == "o":
                pew(f, 0)
            elif kind == "x":
                pew_over(f, s * 0.4, 0, 4.4)
        f = m.on("s", s * 9, -81)
        u.bags(f, s * -1.9, 3.0, 4, -0.2)
        table_over(f, s * 1.7, 0.4, 3.6)
        pew_over(f, s * 1.8, -0.9, 3.4)
        crate(m, s * 12.4, -80.2, 1.1)
        dead(m, s * 7, -82.2, 1.2 + s, 1)
        brazier(m, s * 11, -38.2)
        brazier(m, s * 11, -62)
        candelabrum(m, s * 4.4, -7.4)
    candelabrum_down(m, -6.4, -39.5, 0.7)
    candelabrum_down(m, 7.4, -57.5, 2.3)
    candelabrum(m, 5.2, -79)
    candelabrum_down(m, -4.6, -78.4, 1.4)
    fallen_chandelier(m, 0.5, -48.4)
    trail(m, (1.0, -3), (0.4, -7), (-0.8, -12), (-0.2, -18))
    trail(m, (6, -66), (3.6, -71), (3.0, -76), (3.4, -81))
    trail(m, (-9, -52), (-13, -49), (-17, -48.6))
    for x, z, yaw, pose in ((-0.2, -20, 0.2, 1), (4.2, -31, 2.0, 0), (-5.0, -25, 4.1, 1), (9.4, -45, 0.9, 0), (-8.6, -53, 2.6, 1), (6.4, -66, 5.4, 0), (-7.8, -71, 1.1, 0), (-3.0, -76, 3.3, 1), (2.6, -50.6, 1.7, 1)):
        dead(m, x, z, yaw, pose)
    for x, z in ((3.4, -14), (-6, -62), (5, -73.5)):
        m.mark("splash", x, z, 2.4, y=0.07)
    m.mark("papers", -8.5, -23.4, 3.6, y=0.06)
    m.mark("rubbish", 9, -76, 3, y=0.06)
    armour_down(m, -10.6, -57, 0.6)


def fallen_chandelier(m, x, z):
    """It came down with its chain; the hub still stands on its ring."""
    n = 10
    ring = [(x + math.cos(i / n * math.tau) * 3.4, 0.14 + (0.16 if i in (2, 3, 4) else 0), z + math.sin(i / n * math.tau) * 3.4) for i in range(n)]
    for i in range(n):
        p, q = ring[i], ring[(i + 1) % n]
        if i != 7:
            m.tube(p, q, 0.12, "gold", 0.9)
        m.tube(p, (x, 0.95, z), 0.05, "steel", 0.5) if i % 2 else None
        a = i * 2.3
        m.tube((p[0] + math.cos(a) * 0.4, 0.06, p[2] + math.sin(a) * 0.4), (p[0] + math.cos(a) * 0.75, 0.06, p[2] + math.sin(a) * 0.75), 0.06, "trim", 1.0, 5)
    m.lathe(x, z, [(0.35, 0.02), (0.5, 0.4), (0.3, 0.9), (0.1, 1.15), (0, 1.15)], 8, "gold", 0.85)
    for i in range(14):
        a = i * 0.42
        m.tube((x + math.cos(a) * (0.6 + i * 0.09), 0.05, z + math.sin(a) * (0.6 + i * 0.09)), (x + math.cos(a + 0.36) * (0.66 + i * 0.09), 0.08, z + math.sin(a + 0.36) * (0.66 + i * 0.09)), 0.05, "steel", 0.55, 4)
    m.solid(x - 0.5, x + 0.5, 0, 1.1, z - 0.5, z + 0.5)
    m.mark("cracks", x, z, 7.5, y=0.075)
    m.fire(x - 2.6, 0.15, z + 2.4, 0.45)


def aisles(m):
    """West, the wounded; east, what the garrison carried in."""
    for s in (-1, 1):
        f = m.on("e" if s < 0 else "w", s * 26, 0)
        at = (lambda z: -z) if s < 0 else (lambda z: z)
        for i in range(1, 6):
            z = -5 - 12.4 * i
            if (i, s) != (4, 1):
                armour(f, at(z), 0.95, "steel" if i % 2 else "gold", 0.85)
            else:
                armour_down(m, s * 23.6, z, 1.2)
            p = m.on("w" if s < 0 else "e", s * 16, z)
            tapestry(p, 0, 2.6, 2.6, 5.4, RED if i % 2 else (0.16, 0.2, 0.36), torn=(i + s) % 3 == 0)
    w = m.on("e", -26, 0)
    for b, z in enumerate((-23.6, -36)):
        for k in range(4):
            a = -z - 3.75 + k * 2.5
            u.bed(w, a, 1.0, [(0.5, 0.46, 0.4), (0.4, 0.46, 0.5), LINEN][(b + k) % 3], (b + k) % 4 != 1, 0.15)
            if (b * 4 + k) % 3 == 0:
                m.body(-24.6, -a, math.pi / 2, 0, 0.6)
                m.mark("pool", -23.2, -a, 1.6, y=0.06)
    for k in range(5):
        u.shroud(m.on("e", -24.6, -57 - k * 1.7), 0, 0)
    for z in (-70.4, -73, -76):
        u.shroud(m.on("e", -20.5, z), 0, 0)
        u.shroud(m.on("e", -24.3, z), 0, 0)
    trail(m, (-17.5, -48.4), (-20.5, -44), (-21.2, -38), (-22.4, -34))
    dead(m, -19, -28, 0.4, 1)
    e = m.on("w", 26, 0)
    u.shelf(e, -70.6, 3.6, 2.1, 0.1, kind="ammo", mat="wood", tint=0.5, seed=3, full=0.6)
    u.gunrack(e, -23.6, 4.4, missing=(1, 4, 5, 9, 12, 13))
    crate(m, 24.9, -20.4, 1.2)
    crate(m, 24.9, -26.6, 1.3, mat="ammo", tint=0.9)
    crate(m, 23.5, -26.8, 1.0, mat="ammo", tint=0.8)
    u.bags(m.on("s", 21.5, -30.6), 1.0, 5.2, 4)
    m.mark("rubbish", 21, -28.6, 2.6, y=0.06)
    dead(m, 20.4, -32.3, 2.7, 1)
    dead(m, 23.4, -28.9, 0.6, 0)
    # The families slept here.
    for i, z in enumerate((-34, -36.2, -38.4)):
        e.box(z - 0.45, z + 0.45, 0, 0.16, 0.3, 2.3, "cloth", [(0.5, 0.3, 0.26), LINEN, (0.36, 0.42, 0.5)][i], ch=0.05)
        e.box(z - 0.3, z + 0.3, 0.16, 0.28, 0.35, 0.7, "cloth", 0.9, ch=0.04)
    m.mark("rubbish", 21.6, -37, 3, y=0.06)
    for x, z in ((25, -57.6), (25.1, -59.2), (23.8, -58), (25, -74.4), (23.6, -75)):
        barrel(m, x, z, 0, 0.55, 1.3)
    for x, z, k in ((24.8, -62.6, 1.4), (19.8, -78.6, 1.4), (21.4, -78.8, 1.1)):
        crate(m, x, z, k)
    u.box_pile(e, -64.6, 0.8, 4)
    dead(m, 21.5, -69, 1.9, 0)
    trail(m, (18, -60.8), (20, -65), (21.4, -68.4))


def banquet(m):
    """East: the court was at table."""
    f = m.on("e", 50, 0)
    trestle(f, 34.4, 55.0, 0, 1)
    trestle(m.on("e", 36.6, 0), 34.4, 42.6, 0, 2)
    table_over(m.on("s", 40.2, -53.6), 0, 0, 5.0)
    hearth(m.on("w", 56, -45.6), 0)
    n = m.on("s", 40, -57)
    tapestry(n, 0, 2.2, 3.6, 3.2)
    s = m.on("n", 44, -32)
    tapestry(s, 9.6, 1.0, 3.2, 4.6, (0.16, 0.2, 0.36), torn=True)
    for a in (-5.9, 5.9):
        armour(s, a, 0.7)
    for x, z, k in ((33, -54.6, 0), (45, -40, 1), (42.6, -46.8, 2), (47, -51, 0), (33.6, -44, 1)):
        c = m.on("snew"[k], x, z)
        u.fallen(c, 0, 0)
    for z in (-33.4, -35.2):
        barrel(m, 29.6, z, 0, 0.7, 1.6)
    trail(m, (44, -33), (44.6, -38), (42.8, -44), (38, -48), (31, -48.6))
    for x, z, yaw, pose in ((43.4, -42, 0.7, 1), (46.8, -48.4, 3.6, 0), (33.4, -50.5, 1.5, 0), (53.6, -52, 0.2, 1)):
        dead(m, x, z, yaw, pose)
    m.body(50.2, -41.2, 0.3, 1, 0.98)
    m.mark("splash", 47.6, -44, 2.6, y=0.07)
    m.mark("shards", 45.6, -45, 2, y=0.06)


def kitchens(m):
    n = m.on("s", 42, -70)
    hearth(n, 0, 6.0, 5.2)
    x, _, z = n.at(1.2, 0, 1.1)
    m.lathe(x, z, [(0.3, 0.5), (0.5, 0.7), (0.52, 1.1), (0.44, 1.15), (0, 1.0)], 9, "steel", 0.35)
    # A round tower takes the corner to the east.
    for a, w in ((-7.4, 6.6), (6.2, 4.6)):
        u.counter(n, a, 0.42, w, 0.95, 0.75, 0.6)
        for k in range(round(w - 1)):
            b = a - w / 2 + 0.5 + k * 1.05
            (u.pot if k % 2 else u.plates)(n, b, 0.4, 0.95)
        n.box(a - w / 2, a + w / 2, 1.9, 1.96, 0, 0.4, "wood", 0.6, bottom=True)
        for k in range(round(w)):
            u.pot(n, a - w / 2 + 0.4 + k * 0.9, 0.2, 1.96, 0.5 + k % 3 * 0.15)
    # The block, its carcass, the pans above.
    c = m.on("s", 42, -63.6)
    u.table(c, 0, 0, 5.0, 1.5, 0.95, tint=0.75)
    c.box(-1.7, -0.3, 0.95, 1.3, -0.35, 0.35, "cloth", (0.58, 0.2, 0.17), ch=0.14)
    c.box(0.6, 1.0, 0.95, 0.99, -0.3, 0.25, "steel", 0.9)
    c.box(1.3, 2.0, 0.95, 1.12, -0.4, 0.1, "cloth", (0.72, 0.5, 0.26), ch=0.07)
    m.mark("splash", 41.4, -63.6, 1.3, y=0.965)
    for a in (-1.8, -0.6, 0.6, 1.8):
        m.tube(c.at(a, 2.7, 0), c.at(a, 2.25, 0), 0.02, "steel", 0.5, 3)
        m.lathe(*c.at(a, 0, 0)[::2], [(0.05, 2.0), (0.24, 2.06), (0.26, 2.22), (0, 2.25)], 8, "gold" if a > 0 else "steel", 0.7)
    c.box(-2.4, 2.4, 2.7, 2.78, -0.05, 0.05, "wood", 0.5, bottom=True)
    for a in (-2.35, 2.35):
        m.tube(c.at(a, 0.95, 0), c.at(a, 2.72, 0), 0.06, "wood", 0.5)
    e = m.on("w", 56, -61)
    u.shelf(e, 0, 5, 2.4, 0.05, 0.55, 5, 6, 0.7, "goods", "wood")
    for x, z, h in ((29.8, -68.8, 1.7), (29.8, -66.8, 1.5), (31.5, -68.9, 1.4)):
        barrel(m, x, z, 0, 0.75, h)
    for x, z in ((30, -61.8), (30.6, -60.8), (29.6, -60.6)):
        m.lathe(x, z, [(0.32, 0), (0.46, 0.28), (0.36, 0.66), (0.09, 0.82), (0.13, 0.92), (0, 0.92)], 7, "cloth", (0.66, 0.56, 0.4))
    m.solid(29.2, 31.0, 0, 0.8, -62.2, -60.2)
    m.light(42, 3.6, -63.6, 9, 0.7, 0)
    trail(m, (46.8, -56.6), (46, -60), (46.8, -65))
    dead(m, 47, -66, 0.4, 0)
    dead(m, 37.4, -65.6, 2.1, 1)
    m.mark("rubbish", 38, -60, 2.6, y=0.06)
    m.mark("shards", 50.6, -61, 2, y=0.06)


def war_room(m):
    """West: the library, where the staff spread its last map."""
    c = m.on("s", -49.6, -46.6)
    c.box(-1.9, 1.9, 0.8, 0.95, -3.6, 3.6, "wood", 0.7, ch=0.04, bottom=True)
    for a in (-1.5, 1.5):
        for d in (-3.1, 0, 3.1):
            c.box(a - 0.14, a + 0.14, 0, 0.8, d - 0.14, d + 0.14, "wood", 0.5)
    stop(c, -1.9, 1.9, -3.6, 3.6, 0.95)
    c.box(-1.6, 1.6, 0.95, 0.962, -3.2, 3.2, "paper", (0.8, 0.7, 0.5))
    for a, d, w, l, t in ((0, 1.9, 1.7, 1.6, (0.62, 0.5, 0.3)), (0.75, -0.2, 1.2, 1.8, (0.42, 0.5, 0.32)), (-0.8, -0.3, 1.1, 1.6, (0.42, 0.47, 0.52)), (0, -2.2, 2.0, 1.3, (0.56, 0.26, 0.22))):
        c.box(a - w / 2, a + w / 2, 0.962, 0.985, d - l / 2, d + l / 2, "paper", t)
    c.box(-0.25, 0.25, 0.985, 1.2, -2.4, -2.0, "castle", 1.0)
    c.box(-0.1, 0.1, 1.2, 1.4, -2.3, -2.1, "roof", 1.0)
    r = random.Random(5)
    for i in range(16):
        x, _, z = c.at(r.uniform(-1.4, 1.4), 0, r.uniform(-1.6, 3.0))
        m.lathe(x, z, [(0.06, 0.985), (0.03, 1.05), (0.05, 1.12), (0, 1.17)], 5, "cloth" if i % 4 else "gold", RED if i % 4 else 1.0)
    m.tube(c.at(1.1, 0.95, -1.2), c.at(1.35, 1.75, -1.3), 0.03, "steel", 1.0)
    candelabrum(m, -52.6, -42.4)
    for d, back in ((-2.2, 1), (0.4, 1), (2.4, 1)):
        u.chair(m.on("e", -47.1, -46.6), d, 0, back)
    u.fallen(m.on("w", -52.2, -46), 0, 0)
    w = m.on("e", -56, 0)
    for z in (-39.2, -42.8, -50.2, -53.8):
        u.shelf(w, -z, 3.4, 3.6, 0.05, 0.6, 7, round(-z), 0.8, "books", "wood", 0.5)
    n = m.on("s", 0, -57)
    for x in (-54, -43.6, -40.4):
        u.shelf(n, x, 3.0, 3.6, 0.05, 0.6, 7, round(-x), 0.7, "books", "wood", 0.5)
    for z in (-34.6, -37.4):
        for facing, d in (("s", 0.0), ("n", 0.0)):
            u.shelf(m.on(facing, -33.6, z), 0, 6.0, 2.8, d, 0.4, 5, round(-z), 0.6, "books", "wood", 0.5)
    bookcase_over(m, -34.4, -41.2, 0.12)
    m.solid(-36, -32.8, 0, 0.6, -42.2, -40.2)
    s = m.on("n", -44, -32)
    for a in (-5.2, 5.2):
        armour(s, a, 0.7, "gold")
    u.desk(m.on("w", -28.5, -54.4), 0, screen=False, seed=1)
    chest(n, -31.0, 0.5, 1.2, False)
    trail(m, (-44, -33), (-43.2, -39), (-41, -45), (-34, -48.4))
    for x, z, yaw, pose in ((-43, -37, 2.4, 1), (-39.4, -50.4, 0.4, 0), (-46.2, -53.6, 1.4, 1), (-32.4, -46, 5.0, 0)):
        dead(m, x, z, yaw, pose)
    m.mark("papers", -46, -42, 3.4, y=0.06)
    m.mark("papers", -41, -53, 3.8, 3.8, 0.6, 0.06)
    m.mark("splash", -45, -49, 2.2, y=0.07)


def bedchamber(m):
    """Behind the library, the king's room."""
    n = m.on("s", -49.6, -70)
    four_poster(n, 0)
    m.box(-52.6, -46.6, 0.0, 0.03, -66.4, -61.4, "carpetred", 0.9)
    for a in (-2.2, 2.2):
        u.table(n, a, 0.4, 0.7, 0.6, 0.7)
    w = m.on("e", -56, -63.5)
    w.box(-4.4, -1.8, 0, 2.7, 0, 0.8, "wood", 0.5, ch=0.04, solid=True)
    w.quad(-3.1, -1.95, 0.1, 2.55, 0.81, "dark")
    w.box(-4.3, -3.15, 0.1, 2.55, 0.8, 0.84, "wood", 0.62)
    w.box(-1.9, -1.84, 0.1, 2.55, 0.8, 1.9, "wood", 0.62)
    u.table(w, 1.4, 0.5, 1.8, 0.7, 0.78)
    w.box(0.8, 2.0, 1.0, 2.2, 0, 0.06, "gold", 0.8, bottom=True)
    w.box(0.88, 1.92, 1.08, 2.12, 0.06, 0.07, "steel", 1.0)
    w.mark("hand", 3.6, 1.5, 1.2)
    u.stool(w, 1.4, 1.4)
    e = m.on("w", -43, -63.5)
    tapestry(e, 0, 1.4, 3.4, 3.4)
    chest(e, 3.6, 0.5, 1.4, True)
    chest(e, -3.8, 0.5, 1.2, False)
    candelabrum(m, -45.6, -68.8)
    for x, z in ((-51.8, -60.4), (-46, -65)):
        for k in range(4):
            q = Frame(m, x + (k % 2) * 0.6, z + (k // 2) * 0.5, k * 1.3)
            q.box(-0.3, 0.3, 0, 0.07, -0.22, 0.22, "cloth", [RED, LINEN, (0.3, 0.36, 0.52), LINEN][k])
    trail(m, (-49.6, -67.5), (-48.8, -63), (-49, -57.5))
    dead(m, -48.4, -62.6, 0.2, 1, 0.09)
    m.mark("pool", -49.4, -68.8, 1.2, y=0.6)


def armoury(m):
    n = m.on("s", -35.2, -70)
    e = m.on("w", -28.5, -64)
    for f, a, w in ((n, -3.8, 4.4), (n, 2.6, 5.4), (e, -1.4, 6.0)):
        f.box(a - w / 2, a + w / 2, 0.2, 2.7, 0, 0.12, "timber", 0.8, solid=True)
        for k in range(int(w / 0.7)):
            b = a - w / 2 + 0.4 + k * 0.7
            if k % 5 == 2:
                continue
            if k % 5 == 4:
                x, y, z = f.at(b, 1.6, 0.16)
                ring = [f.at(b + math.cos(i / 8 * math.tau) * 0.34, 1.6 + math.sin(i / 8 * math.tau) * 0.34, 0.2) for i in range(8)]
                m.face(ring, "cloth", RED)
                f.box(b - 0.1, b + 0.1, 1.5, 1.7, 0.2, 0.26, "gold")
                continue
            f.box(b - 0.045, b + 0.045, 0.5, 2.0, 0.14, 0.18, "steel", 0.95, bottom=True)
            f.box(b - 0.2, b + 0.2, 2.0, 2.08, 0.12, 0.2, "gold", bottom=True)
            f.box(b - 0.04, b + 0.04, 2.08, 2.35, 0.13, 0.19, "wood", 0.5)
    w = m.on("e", -42, -64)
    for a in (-4.6, -2.8, -1.0):
        armour(w, a, 0.75, plinth=False)
    armour_down(m, -39.6, -62.4, 0.5)
    c = m.on("s", -35.4, -63.6)
    u.table(c, 0, 0, 3.6, 1.4, 0.92, tint=0.6)
    for a in (-1.1, 0.2, 1.2):
        x, _, z = c.at(a, 0, 0.1)
        m.lathe(x, z, [(0.17, 0.92), (0.2, 1.06), (0.18, 1.24), (0, 1.36)], 8, "steel" if a else "gold", 0.9)
    crate(m, -30, -59.2, 1.2)
    crate(m, -31.5, -58.8, 1.0, mat="ammo", tint=0.9)
    m.light(-35.4, 3.6, -63.6, 9, 0.7, 0)
    dead(m, -33, -61, 2.2, 0)
    m.mark("splash", -36, -60.4, 2.0, y=0.07)


def dais(m):
    """The king's guard died here, and the crown with it."""
    for s in (-1, 1):
        f = m.on("e" if s < 0 else "w", s * 14, -98.7)
        tapestry(f, 0, 2.4, 5.0, 8.0, torn=s > 0)
        for a in (-3.4, 0, 3.4):
            armour(f, a, 0.75) if (a, s) != (0, 1) else armour_down(m, 12, -98.6, 1.8)
        g = m.on("s", s * 7.2, -112)
        chest(g, 0, 0.6, 1.5, True)
        chest(g, s * 1.9, 0.6, 1.1, s > 0)
    m.mark("pool", 0.4, -100, 3.2, y=0.09)
    trail(m, (0.4, -100.4), (1.8, -95), (3.0, -90.4), y=0.09)
    for x, z, yaw, pose in ((0.6, -99.4, 0.2, 1), (-4.4, -97, 2.2, 0), (4.6, -93, 4.4, 1), (-8.6, -91.6, 1.0, 0), (8.8, -103, 0.5, 0)):
        dead(m, x, z, yaw, pose, 0.09)
    table_over(m.on("s", 8.8, -91.4), 0, 0, 3.4)
    candelabrum_down(m, -3.4, -101.4, 2.6)
    for i in range(16):
        a = i * 2.4
        m.lathe(9.2 + math.cos(a) * (0.2 + i * 0.08), -109.6 + math.sin(a) * (0.2 + i * 0.07), [(0.08, 0.005), (0.08, 0.03), (0, 0.03)], 6, "gold")
    m.mark("splash", -6.6, -94, 2.4, y=0.07)


def furnish(m, floor):
    """The furniture of the whole castle, whose halls stand at `floor` and the throne at twice that."""
    r = m.inner()
    for room in (nave, aisles, banquet, kitchens, war_room, bedchamber, armoury):
        lifted(r, floor, room)
    lifted(r, floor * 2, dais)
