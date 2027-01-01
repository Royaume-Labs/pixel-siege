"""The frame of a city building: an open ground floor, storeys above, and what the fall of the city did to it."""
import math
import random

from common import RED, vent
from kit import Model
from rooms import BOARDED, BROKEN, KICKED, OPEN, SHUT, WHOLE, door, shell, window

GROUND = 3.7
STEP = 3.2
SOOT = 0.32


def rubble(m, x, z, w, d, h, seed=0, tint=0.8, solid=True):
    """A heap of broken floor: lumps, slabs on edge, bent bars."""
    r = random.Random(seed)
    n = max(5, int(w * d * 0.8))
    for i in range(n):
        a, b = (r.random() * 2 - 1), (r.random() * 2 - 1)
        k = max(0.12, 1 - math.hypot(a, b))
        px, pz, s = x + a * w / 2, z + b * d / 2, 0.25 + r.random() * 0.45 + k * 0.4
        y = k * h * (0.35 + r.random() * 0.5)
        q = [(math.cos(t + i) * s * (0.7 + r.random() * 0.5), math.sin(t + i) * s * (0.7 + r.random() * 0.5)) for t in (0, 1.57, 3.14, 4.71)]
        top = [(px + c * 0.75, y + s * (0.5 + r.random() * 0.4), pz + e * 0.75) for c, e in q]
        low = [(px + c, max(-0.1, y - s), pz + e) for c, e in q]
        mat, t = r.choice((("concrete", tint), ("concrete", tint * 0.75), ("brick", 0.8), ("concrete", tint * 1.1)))
        for j in range(4):
            m.face([low[j], low[(j + 1) % 4], top[(j + 1) % 4], top[j]], mat, t, away=(px, y, pz))
        m.face(top, mat, t, away=(px, y - 9, pz))
    for i in range(int(w)):
        a, b = x + (r.random() - 0.5) * w * 0.8, z + (r.random() - 0.5) * d * 0.8
        m.tube((a, 0, b), (a + r.random() - 0.5, h * 0.7 + r.random(), b + r.random() - 0.5), 0.025, "steel", (0.45, 0.28, 0.2), 3, caps=False)
    if solid:
        m.solid(x - w * 0.36, x + w * 0.36, 0, h * 0.75, z - d * 0.36, z + d * 0.36)
    m.mark("dirt", x, z, w * 1.5, d * 1.5)


def storeys(m, x0, x1, z0, z1, y, n, mat, tint, seed, state, step=STEP, balconies=True, kinds=None):
    """`state`: `whole`, `burnt` (the last floors are black, one still burns) or `fallen` (a corner came down)."""
    r = random.Random(seed)
    top = y + n * step
    if state != "fallen":
        m.box(x0, x1, y, top + 0.3, z0, z1, mat, tint, ch=0.12)
        m.solid(x0, x1, y, top + 1.2, z0, z1)
    cut = [0.0] * n
    if state == "fallen":
        for k in range(n):
            cut[k] = 0 if k == 0 else min(0.72, (k / n) ** 1.2 * (0.62 + r.random() * 0.3)) * (x1 - x0)
            e = x1 - cut[k]
            m.box(x0, e, y + k * step, y + (k + 1) * step, z0, z1, mat, tint)
            m.solid(x0, e, y + k * step, y + (k + 1) * step, z0, z1)
            if not cut[k]:
                continue
            # The torn side shows its rooms: slabs, bars, papered walls.
            f = m.on("e", e, (z0 + z1) / 2)
            half = (z1 - z0) / 2
            parts = 3
            for i in range(parts):
                a = -half + 0.3 + i * (2 * half - 0.3) / parts
                b = a + (2 * half - 0.3) / parts - 0.3
                f.quad(a, b, y + k * step + 0.3, y + (k + 1) * step - 0.1, 0.02, "wallpaper" if (i + k) % 2 else "plaster", 0.45)
                f.box(a + 0.4, a + 1.2, y + k * step + 0.3, y + k * step + 1.1, 0, 0.5, "wood", 0.5)
            slab = 0.5 + r.random() * 1.4
            for i in range(5):
                a = -half + i * half * 0.4
                f.box(a, a + half * 0.4, y + k * step - 0.05, y + k * step + 0.28, 0, slab * (0.4 + r.random() * 0.8), "concrete", 0.7, bottom=True)
                m.tube(f.at(a + 0.4, y + k * step + 0.1, slab * 0.5), f.at(a + 0.6, y + k * step - 0.3 - r.random() * 0.5, slab + 0.8), 0.025, "steel", (0.45, 0.28, 0.2), 3, caps=False)
    for facing, px, pz, half in (("s", (x0 + x1) / 2, z1, (x1 - x0) / 2), ("n", (x0 + x1) / 2, z0, (x1 - x0) / 2), ("e", x1, (z0 + z1) / 2, (z1 - z0) / 2), ("w", x0, (z0 + z1) / 2, (z1 - z0) / 2)):
        f = m.on(facing, px, pz)
        count = max(2, round(half * 2 / 3.4))
        for k in range(n):
            v = y + k * step
            burnt = state == "burnt" and k >= n - 2
            if state == "fallen" and facing == "e" and cut[k]:
                continue
            if state != "fallen" or not cut[k]:
                f.box(-half - 0.1, half + 0.1, v - 0.12, v + 0.14, 0, 0.14, "trim", 0.35 if burnt else 0.8, bottom=True)
            for i in range(count):
                u = ((i + 0.5) / count - 0.5) * half * 2
                if state == "fallen" and facing in "sn" and (px + (u if facing == "s" else -u)) + 1.4 > x1 - cut[k]:
                    continue
                kind = r.choice(kinds or [0, 1, 2, 3, 4, 5, 8, 9, 9, 10, 11, 12, 13, 14])
                if burnt:
                    kind = r.choice([9, 14, 8])
                    f.mark("soot", u, v + 2.5, 2.6, 3.0, 0.05)
                    if (i + k) % 4 == 1 and facing in "se":
                        p = f.at(u, v + 1.1, 0.1)
                        m.fires.append([round(q, 2) for q in (*p, 0.9)])
                if balconies and facing == "s" and (i + seed) % 3 == 1 and k and not burnt:
                    f.cell(u, v + 0.3, 1.9, 2.3, 0.03, "window", kind % 4, kind // 4)
                    f.box(u - 1.4, u + 1.4, v + 0.1, v + 0.28, 0, 1.2, "trim", 0.75, bottom=True)
                    f.box(u - 1.4, u + 1.4, v + 0.28, v + 1.2, 1.13, 1.18, "panel", r.choice([0.55, (0.5, 0.2, 0.18), 0.7]))
                    for a in (-1.4, 1.34):
                        f.box(u + a, u + a + 0.06, v + 0.28, v + 1.2, 0, 1.18, "steel", 0.5)
                else:
                    f.window(u, v + 0.95, 1.5, 1.6, kind, tint=0.4 if burnt else 0.8)
                    if r.random() < 0.12:
                        f.box(u - 0.45, u + 0.45, v + 0.2, v + 0.75, 0, 0.45, "panel", 0.9, bottom=True)
    if state == "fallen":
        rubble(m, x1 + 2, (z0 + z1) / 2 + 1, 3.6, (z1 - z0) * 0.8, 2.6, seed)
        return
    t = 0.35
    dark = 0.4 if state == "burnt" else tint
    for a in ((x0, x1, z0, z0 + t), (x0, x1, z1 - t, z1), (x0, x0 + t, z0 + t, z1 - t), (x1 - t, x1, z0 + t, z1 - t)):
        m.box(a[0], a[1], top + 0.3, top + 1.1, a[2], a[3], mat, dark)
    m.box(x0 - 0.3, x1 + 0.3, top - 0.1, top + 0.3, z1 - 0.1, z1 + 0.4, "trim", 0.4 if state == "burnt" else 0.9, ch=0.08, bottom=True)
    m.box(x0 + t, x1 - t, top + 0.28, top + 0.33, z0 + t, z1 - t, "roofing", 0.35 if state == "burnt" else 0.8)
    roof(m, x0, x1, z0, z1, top + 0.33, seed)
    if state == "burnt":
        m.fire((x0 + x1) / 2, top + 0.4, (z0 + z1) / 2, 2.4)


def roof(m, x0, x1, z0, z1, y, seed):
    """Each roof has its own outline: tank on legs, stairhead, vents or a hoarding."""
    x, z, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    pick = seed % 4
    if pick in (0, 3):
        cx, cz = x - w * 0.26, z - d * 0.18
        for a in (-1, 1):
            for b in (-1, 1):
                m.tube((cx + a * 1.2, y, cz + b * 1.2), (cx + a, y + 2.2, cz + b), 0.09, "steel", 0.45)
        m.lathe(cx, cz, [(0, y + 2.2), (1.55, y + 2.2), (1.6, y + 4.8), (1.75, y + 4.8), (0, y + 6.1)], 10, "wood", (0.62, 0.5, 0.42))
        for v in (2.7, 3.7, 4.5):
            m.lathe(cx, cz, [(1.58, y + v), (1.66, y + v), (1.66, y + v + 0.08), (1.58, y + v + 0.08)], 10, "steel", 0.4)
    if pick in (1, 3):
        m.box(x + w * 0.1, x + w * 0.1 + 3, y, y + 2.6, z - d * 0.3, z - d * 0.3 + 3.4, "concrete", 0.8, ch=0.1)
        m.on("s", x + w * 0.1 + 1.5, z - d * 0.3 + 3.4).door(0, 1, 2.1, y, "steel")
    if pick == 2:
        for i in range(4):
            a = x - w * 0.36 + i * w * 0.24
            m.tube((a, y, z + d * 0.2), (a, y + 4.2, z + d * 0.2), 0.08, "steel", 0.4)
            m.tube((a, y, z - d * 0.05), (a, y + 3, z + d * 0.2), 0.06, "steel", 0.4)
        m.box(x - w * 0.4, x + w * 0.4, y + 1.2, y + 4.4, z + d * 0.2, z + d * 0.2 + 0.12, "panel", (0.72, 0.62, 0.46), bottom=True)
        f = m.on("s", x, z + d * 0.2 + 0.12)
        f.box(-w * 0.4, w * 0.4, y + 1.2, y + 1.7, 0, 0.03, "cloth", RED)
        f.text("LE ROYAUME", 0, y + 2.2, min(0.2, w * 0.8 / 60), "cloth", RED)
    vent(m, x + w * 0.3, z + d * 0.22, y, 0.9)
    vent(m, x - w * 0.05, z - d * 0.3, y, 1.1)


def escape(m, facing, x, z, y, n, step=STEP):
    """Iron stairs down a wall."""
    f = m.on(facing, x, z)
    for k in range(n):
        v = y + k * step
        f.box(-2.2, 2.2, v - 0.06, v, 0, 1.1, "steel", 0.4, bottom=True)
        for a, b in ((-2.2, -2.15), (2.15, 2.2)):
            f.box(a, b, v, v + 1, 0, 1.1, "steel", 0.35)
        f.box(-2.2, 2.2, v + 0.95, v + 1, 1.05, 1.1, "steel", 0.35, bottom=True)
        if k < n - 1:
            s = 1 if k % 2 else -1
            for d in (0.35, 0.95):
                m.tube(f.at(-1.8 * s, v, d), f.at(1.6 * s, v + step, d), 0.05, "steel", 0.35)
            for i in range(9):
                t = (i + 0.5) / 9
                f.box(s * (-1.8 + 3.4 * t) - 0.14, s * (-1.8 + 3.4 * t) + 0.14, v + step * t - 0.02, v + step * t + 0.02, 0.35, 0.95, "steel", 0.45, bottom=True)
    for d in (0.4, 0.9):
        m.tube(f.at(1.9, y - 2.4, d), f.at(1.9, y, d), 0.03, "steel", 0.4)


def town(name, w, d, floors, mat, tint, sign, seed, state="whole", bays=None, at=0, doors=((0, 1.5),), inner="plaster", inner_tint=0.85, floor="lino", floor_tint=0.8, back=(-0.3, 0.3), sides=True, split=0.62, ways=None, awning=False, steel=False, gates=None, sign_state="up", broken=0.4, sign_tint=(0.16, 0.17, 0.2)):
    """Returns the model, its inner model, the front room and the back room."""
    m = Model(name)
    i = m.inner()
    r = random.Random(seed * 7)
    x, z = w / 2, d / 2
    n = bays or max(3, round(w / 4))
    step = w / n
    front = []
    for k in range(n):
        u = -x + (k + 0.5) * step
        if gates and k in gates:
            front.append(("gate", u, step - 0.7, 3.2, 0.0, gates[k], 1 if k < n - 1 else -1))
        elif k == at:
            front.append(door(u, 1.7, 2.5, r.choice([SHUT, OPEN, KICKED]), 1 if steel else 2))
        else:
            q = r.random()
            front.append(window(u, step - 0.9, 2.0, 0.75, BROKEN if q < broken else BOARDED if q < broken + 0.12 else WHOLE))
    holes = {"s": front, "n": [door(-back[0] * w, 1.4, 2.3, OPEN if seed % 2 else SHUT, 1), window(-back[1] * w, 1.4, 1.0, 1.4, BROKEN if seed % 3 else WHOLE)]}
    if sides:
        holes["e"] = [window(-z * 0.45, 1.6, 1.4, 1.1, BROKEN if seed % 2 else WHOLE)]
        holes["w"] = [window(z * 0.45, 1.6, 1.4, 1.1, WHOLE if seed % 2 else BOARDED)]
    room = shell(m, -x, x, -z, z, GROUND, mat, tint, holes, inner, inner_tint, floor, floor_tint, inside=i)
    f = m.on("s", 0, z)
    if floors:
        storeys(m, -x, x, -z, z, GROUND, floors, mat, tint, seed, state)
    else:
        m.box(-x - 0.1, x + 0.1, GROUND, GROUND + 0.25, -z - 0.1, z + 0.1, "roofing", 0.7)
        for a in ((-x, x, z - 0.35, z), (-x, x, -z, -z + 0.35), (-x, -x + 0.35, -z, z), (x - 0.35, x, -z, z)):
            m.box(a[0], a[1], GROUND + 0.25, GROUND + 1.1, a[2], a[3], mat, tint, ch=0.06)
        m.solid(-x, x, GROUND, GROUND + 1.1, -z, z)
        roof(m, -x, x, -z, z, GROUND + 0.25, seed)
    if sign:
        px = min(0.12, (w - 3) / (len(sign) * 6))
        if sign_state == "up":
            f.box(-x + 0.4, x - 0.4, 2.98, 3.72, 0, 0.18, "panel", sign_tint, bottom=True)
            f.text(sign, 0, 3.08, px * 0.95, "gold", 1.0, d=0.18)
        else:
            # One hook gave way.
            a, b = f.at(-x + 0.4, 2.98, 0.2), f.at(x * 0.6, 0.9, 0.9)
            q = [a, b, (b[0], b[1] + 0.75, b[2]), (a[0], a[1] + 0.75, a[2])]
            m.face(q, "panel", sign_tint, away=(0, 2, -z))
            m.face([(c[0], c[1], c[2] - 0.08) for c in q], "panel", 0.25, away=(0, 2, z + 90))
    if awning:
        for k in range(n):
            if k != at and not (gates and k in gates):
                f.awning(-x + (k + 0.5) * step, step - 0.7, 3.0, 1.6, 0.6)
    ways = ways or ((-w * 0.32, 1.6), (w * 0.32, 1.6))
    rear, hall = room.split("z", z - d * split, ways, inner, inner_tint)
    return m, i, hall, rear
