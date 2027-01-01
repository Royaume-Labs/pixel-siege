"""The frame of a medieval house: stone below, half-timbering above, slates on top, and what the siege did to it."""
import math
import random

from common import lantern
from kit import Model
from rooms import BROKEN, KICKED, OPEN, SHUT, WHOLE, boards, door, sealed, shell, window
from town import rubble

GROUND = 3.3
STONE, LIME = (0.95, 0.9, 0.84), (0.98, 0.9, 0.76)
# Tints are linear: this is black wood.
CHAR = 0.07


def timbering(m, x0, x1, z0, z1, y, h, seed=0, tint=LIME, windows=True):
    """One storey of plaster between beams; every other bay has a window, the next a brace."""
    m.box(x0, x1, y, y + h, z0, z1, "plaster", tint, bottom=True)
    for facing, x, z, half in (("s", (x0 + x1) / 2, z1, (x1 - x0) / 2), ("n", (x0 + x1) / 2, z0, (x1 - x0) / 2), ("e", x1, (z0 + z1) / 2, (z1 - z0) / 2), ("w", x0, (z0 + z1) / 2, (z1 - z0) / 2)):
        f = m.on(facing, x, z)
        for v, d in ((y - 0.05, 0.14), (y + h * 0.42, 0.11), (y + h - 0.25, 0.14)):
            f.box(-half - 0.1, half + 0.1, v, v + 0.26, 0, d, "timber", bottom=True)
        n = max(2, round(half * 2 / 2.4))
        for i in range(n + 1):
            u = (i / n - 0.5) * (half * 2 - 0.2)
            f.box(u - 0.13, u + 0.13, y, y + h, 0, 0.12, "timber")
        for i in range(n):
            u, b = ((i + 0.5) / n - 0.5) * half * 2, half * 2 / n * 0.4
            if (i + seed) % 2 and windows:
                f.window(u, y + h * 0.42 + 0.26, 1.1, h * 0.36, (i * 5 + seed * 3 + len(facing) + ord(facing)) % 16, "timber", 1)
            else:
                s = 1 if (i + seed) % 4 < 2 else -1
                m.tube(f.at(u - b * s, y + h * 0.42 + 0.2, 0.03), f.at(u + b * s, y + h - 0.2, 0.03), 0.1, "timber", 1, caps=False)


def chimney(m, x, z, y0, y1, s=0.7):
    m.box(x - s, x + s, y0, y1, z - s, z + s, "stone", 0.85, ch=0.08)
    m.box(x - s - 0.15, x + s + 0.15, y1, y1 + 0.35, z - s - 0.15, z + s + 0.15, "trim", 0.8, ch=0.06, bottom=True)


def hang(i, x, z, h, radius=8, power=0.85):
    """A lantern on its chain."""
    i.tube((x, h, z), (x, h - 0.45, z), 0.02, "steel", 0.4, 3, caps=False)
    lantern(i, x, h - 0.5, z, radius, power, 0.7)


def roofs(m, w, d, y, j, ridge, pitch, seed, tint=LIME):
    x, z = w / 2 + j[0], d / 2 + j[1]
    rise = (z if ridge == "x" else x) * pitch
    m.gable(-x, x, -z, z, y, rise, axis=ridge, over=0.4, thick=0.3, ends="plaster")
    # The beams of the two gables, a small window in each.
    for facing in ("ew" if ridge == "x" else "sn"):
        f = m.on(facing, *{"e": (x, 0), "w": (-x, 0), "s": (0, z), "n": (0, -z)}[facing])
        half = z if ridge == "x" else x
        f.box(-0.12, 0.12, y, y + rise - 0.3, 0, 0.1, "timber")
        for s in (-1, 1):
            m.tube(f.at(s * half * 0.55, y, 0.03), f.at(s * half * 0.2, y + rise * 0.72, 0.03), 0.1, "timber", 1, caps=False)
        if half > 3.4:
            f.window(0, y + 0.7, 0.8, 0.9, (seed * 3 + len(facing)) % 16, "timber", 1)
    chimney(m, w * 0.26, -d * 0.16, y, y + rise + 1.4)
    if ridge == "x" and w > 10:
        u = -w * 0.16
        m.box(u - 1.2, u + 1.2, y + 0.5, y + 2.4, z - 3.4, z - 0.8, "plaster", tint)
        m.gable(u - 1.2, u + 1.2, z - 3.4, z - 0.8, y + 2.4, 1.2, axis="z", over=0.3, thick=0.2, ends="plaster")
        m.on("s", u, z - 0.8).window(0, y + 1.0, 1.1, 1.1, 2 + seed % 4, "timber", 1)


def ruin(m, i, w, d, seed):
    """The roof came down inside: a slope of slates against the back wall, charred beams, one gable left."""
    r = random.Random(seed)
    x, z = w / 2, d / 2
    m.extrude("x", -x, -x + 0.3, [(-z, GROUND), (z, GROUND), (z, GROUND + 1.0), (z * 0.6, GROUND + 1.6), (z * 0.35, GROUND + 3.4), (-z * 0.1, GROUND + 4.6), (-z * 0.3, GROUND + 3.2), (-z, GROUND + 2.6)], "plaster", 0.07)
    m.solid(-x, -x + 0.3, GROUND, GROUND + 2.4, -z, z)
    f = m.on("w", -x, 0)
    for u in (-z * 0.55, 0, z * 0.5):
        f.box(u - 0.13, u + 0.13, GROUND, GROUND + 1.5 + r.random(), 0, 0.12, "timber", CHAR)
    for k in range(round(w / 1.6)):
        u = -x + 0.8 + k * 1.6
        for s in (-1, 1):
            tall = 0.3 + r.random() * 1.8
            m.box(u - 0.13, u + 0.13, GROUND, GROUND + tall, s * (z - 0.15) - 0.13, s * (z - 0.15) + 0.13, "timber", CHAR)
    m.box(-x, x, GROUND, GROUND + 0.22, z - 0.3, z, "timber", CHAR)
    m.box(-x, x, GROUND, GROUND + 0.22, -z, -z + 0.3, "timber", CHAR)
    a, b, back, foot = -x * 0.25, x - 0.45, -z + 0.45, z * 0.15
    slope = [(a, GROUND - 0.4, back), (b, GROUND - 0.1, back), (b - 0.2, 0.25, foot), (a + 0.5, 0.12, foot - 0.7)]
    m.face(slope, "roof", 0.35, away=(0, -9, 0))
    m.face([(q[0], q[1] - 0.12, q[2]) for q in slope], "wood", 0.06, away=(0, 99, 0))
    span = foot - back
    for k in range(4):
        i.solid(a + 0.1 * k, b, 0, (GROUND - 0.3) * (1 - (k + 0.6) / 4), back + span * k / 4, back + span * (k + 1) / 4)
        u = a + 0.3 + k * (b - a - 0.5) / 3
        m.tube((u, GROUND - 0.3, back), (u + r.random() - 0.5, 0.1, foot + 0.5), 0.1, "timber", CHAR)
    m.tube((-x + 0.4, 2.9, -z * 0.3), (-x * 0.35, 0.1, z * 0.4), 0.13, "timber", CHAR)
    rubble(i, -x * 0.62, -z * 0.55, 2.6, 2.6, 1.1, seed)
    i.fire(x * 0.35, 1.2, -z * 0.1, 1.0)
    i.fire(-x * 0.55, 0.7, -z * 0.5, 0.7)
    i.mark("soot", 0, 0, min(w, d))
    for facing, half, off in (("s", x, z), ("n", x, z)):
        g = m.on(facing, 0, off if facing == "s" else -off)
        for u in (-half * 0.5, half * 0.45):
            g.mark("soot", u, 2.3, 3.2, 2.6)


def house(name, w, d, sign=None, seed=0, state="whole", front=None, back=None, sides=(), floors=1, ridge="x", jetty=(0.0, 0.45), pitch=0.95, split=0.6, ways=((0, 1.6),), stone=STONE, tint=LIME, floor="planks", floor_tint=0.8, inner="plaster", inner_tint=0.85, awning=False, step=2.9):
    """`state`: `whole` (open), `shut` (solid, boarded up) or `burnt`. Returns the model, its furniture, the front room and the back room."""
    m = Model(name)
    x, z = w / 2, d / 2
    front = front or [door(-w * 0.27, 1.6, 2.4, (SHUT, OPEN, KICKED)[seed % 3]), window(w * 0.2, w * 0.4, 1.5, 0.95, BROKEN if seed % 2 else WHOLE)]
    back = back or [door(w * 0.2, 1.4, 2.3, OPEN), window(-w * 0.22, 1.3, 1.1, 1.3, WHOLE)]
    f, n = m.on("s", 0, z), m.on("n", 0, -z)
    if state == "shut":
        m.box(-x, x, -0.5, GROUND, -z, z, "stone", stone, ch=0.1)
        m.solid(-x, x, -1, GROUND, -z, z)
        m.box(-x - 0.12, x + 0.12, -0.4, 0.45, -z - 0.12, z + 0.12, "stone", 0.75)
        for g, holes in ((f, front), (n, back)):
            for kind, u, wide, tall, sill, *_ in holes:
                if kind == "door":
                    sealed(g, u, wide, tall)
                else:
                    boards(g, u, sill, wide, tall)
        i = hall = rear = None
    else:
        i = m.inner()
        burnt = state == "burnt"
        k = 0.07 if burnt else 1
        room = shell(m, -x, x, -z, z, GROUND, "stone", tuple(c * (0.32 if burnt else 1) for c in stone), {"s": front, "n": back, "e": list(sides), "w": list(sides)}, inner, inner_tint * k, floor, floor_tint * (0.2 if burnt else 1), frame="timber", ceiling=0 if burnt else 0.75, inside=i)
        if burnt:
            ruin(m, i, w, d, seed)
            return m, i, room, room
        for q in range(1, round(w / 2.2)):
            u = -x + q * w / round(w / 2.2)
            i.box(u - 0.1, u + 0.1, GROUND - 0.24, GROUND - 0.03, room.z0, room.z1, "timber", 0.7, bottom=True)
        room.h = GROUND - 0.03
        rear, hall = room.split("z", z - d * split, ways, inner, inner_tint) if split else (room, room)
    y = GROUND
    for k in range(floors):
        timbering(m, -x - jetty[0], x + jetty[0], -z - jetty[1], z + jetty[1], y, step, seed + k, tint)
        y += step
    m.solid(-x, x, GROUND, y + d * 0.2, -z, z)
    roofs(m, w, d, y, jetty, ridge, pitch, seed, tint)
    for u in (-x + 0.35, x - 0.35):
        for g in (f, n):
            m.tube(g.at(u, GROUND - 0.75, 0.04), g.at(u, GROUND - 0.02, jetty[1]), 0.08, "timber", 0.9, caps=False)
    if sign:
        px = min(0.11, (w - 1.4) / (len(sign) * 6))
        g = m.on("s", 0, z + jetty[1])
        g.box(-x + 0.3, x - 0.3, GROUND + 0.22, GROUND + 0.98, 0.1, 0.24, "wood", 0.45, bottom=True)
        g.text(sign, 0, GROUND + 0.6 - px * 2.5, px, d=0.24)
    if awning:
        for kind, u, wide, *_ in front:
            if kind == "window":
                f.awning(u, wide + 0.5, 3.05, 1.7, 0.6)
    if state == "whole":
        for u in (-x + 0.45, x - 0.45) if sign else (front[0][1] + front[0][2] / 2 + 0.4,):
            f.box(u - 0.04, u + 0.04, 2.74, 2.8, 0, 0.42, "steel", 0.4, bottom=True)
            p = f.at(u, 0, 0.36)
            lantern(m, p[0], 2.68, p[2], 9, 0.95, 1.8)
    return m, i, hall, rear
