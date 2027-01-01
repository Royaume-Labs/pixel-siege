"""Sector 4: the castle. One walks in by the great door, up the nave, to the throne.

The door stands at z = 0 and the castle runs north, to -z. Its floor is `F`
above the forecourt and the throne is `F` higher still: `castleRise` in
src/game/world/royaume/castle.ts gives the same heights to whoever walks there.
"""
import math

from castle_rooms import furnish
from common import RED, block, new, statue
from kit import CROWN, arch

F = 3.0
NAVE, AISLE = 14.0, 26.0
BAYS = [-11.2 - 12.4 * i for i in range(6)]
END = -112.0
STONE = (0.92, 0.88, 0.86)
PALE = (1.0, 0.95, 0.9)


def lancet(m, facing, x, z, u, y, w, h, picture=(0, 0, 0.5, 1), frame=True, d=0.06):
    """A stained window in a pointed frame."""
    s = m.on(facing, x, z)
    shape = arch(u, y, w, h, 5)
    a, b, c, e = picture
    m.face([s.at(p, q, d) for p, q in shape], "glass", 1, [(a + (c - a) * ((p - u) / w + 0.5), b + (e - b) * (q - y) / h) for p, q in shape])
    if frame:
        t = 0.05 * w + 0.12
        for (p0, q0), (p1, q1) in zip(shape, shape[1:] + shape[:1]):
            m.tube(s.at(p0, q0, d), s.at(p1, q1, d), t, "trim", 0.85, 3, False)


def rose(m, facing, x, z, u, y, r):
    s = m.on(facing, x, z)
    n = 20
    ring = [(math.cos(i / n * math.tau), math.sin(i / n * math.tau)) for i in range(n)]
    m.face([s.at(u + a * r, y + b * r, 0.08) for a, b in ring], "glass", 1, [(0.75 + a * 0.24, 0.75 + b * 0.24) for a, b in ring])
    for q, t in ((r, 0.55), (r * 0.42, 0.2)):
        for i in range(n):
            a, b = ring[i], ring[(i + 1) % n]
            m.tube(s.at(u + a[0] * q, y + a[1] * q, 0.1), s.at(u + b[0] * q, y + b[1] * q, 0.1), t, "trim", 0.95, 4, False)
    for i in range(0, n, 2):
        a = ring[i]
        m.tube(s.at(u + a[0] * r * 0.42, y + a[1] * r * 0.42, 0.1), s.at(u + a[0] * r, y + a[1] * r, 0.1), 0.14, "trim", 0.9, 3, False)


def tower(m, x0, x1, z0, z1, h, cap, tint=STONE, lit="senw", over=1.2, seed=0, belts=16):
    """A square tower: battered foot, belts, slits, a crown on corbels and a slate spire."""
    m.box(x0 - 0.9, x1 + 0.9, -1, 5, z0 - 0.9, z1 + 0.9, "castle", tint, ch=0.8)
    m.box(x0, x1, 3, h, z0, z1, "castle", tint, ch=0.35)
    m.solid(x0 - 0.5, x1 + 0.5, -1, h, z0 - 0.5, z1 + 0.5)
    y = belts
    while y < h - 10:
        m.box(x0 - 0.35, x1 + 0.35, y, y + 0.7, z0 - 0.35, z1 + 0.35, "trim", 0.8, ch=0.2, bottom=True)
        y += belts
    m.box(x0 - over, x1 + over, h, h + 4, z0 - over, z1 + over, "castle", tint, ch=0.2, bottom=True)
    m.box(x0 - over - 0.25, x1 + over + 0.25, h + 3.6, h + 4.1, z0 - over - 0.25, z1 + over + 0.25, "trim", 0.9, ch=0.12, bottom=True)
    m.battlements(x0 - over, x1 + over, z0 - over, z1 + over, h + 4.1, size=1.7, h=1.9, d=0.9)
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for i, (facing, x, z, half) in enumerate((("s", cx, z1, (x1 - x0) / 2), ("e", x1, cz, (z1 - z0) / 2), ("n", cx, z0, (x1 - x0) / 2), ("w", x0, cz, (z1 - z0) / 2))):
        s = m.on(facing, x, z)
        n = max(2, round(half * 2 / 2.2))
        for k in range(n):
            u = ((k + 0.5) / n - 0.5) * half * 2
            s.box(u - 0.42, u + 0.42, h - 1.5, h + 0.02, 0, over, "trim", 0.72, bottom=True)
        for k in range(int((h - 8) / (belts / 2))):
            y = 8 + k * belts / 2
            if y > h - 6 or facing not in lit:
                continue
            w = 1.3 if (k + i + seed) % 3 else 2.2
            lancet(m, facing, x, z, 0 if k % 2 else half * (0.4 if (k + i) % 4 < 2 else -0.4), y, w, w * 2.6, (0.5, 0, 0.75, 0.5))
    if cap:
        i = min(x1 - x0, z1 - z0) * 0.1
        m.box(x0 + i, x1 - i, h + 4, h + 7, z0 + i, z1 - i, "castle", tint, ch=0.3)
        m.spire(x0 + i, x1 - i, z0 + i, z1 - i, h + 7, cap)
        finial(m, cx, h + 7 + cap, cz)


def finial(m, x, y, z, s=1.0):
    m.lathe(x, z, [(0.1 * s, y - 0.8 * s), (0.42 * s, y - 0.1 * s), (0.42 * s, y + 0.25 * s), (0.08 * s, y + 0.7 * s), (0.07 * s, y + 3 * s), (0, y + 3.3 * s)], 6, "gold")
    m.face([(x, y + 1.6 * s, z), (x + 2.2 * s, y + 2.0 * s, z), (x, y + 2.9 * s, z)], "cloth", RED)
    m.face([(x, y + 2.9 * s, z - 0.01), (x + 2.2 * s, y + 2.0 * s, z - 0.01), (x, y + 1.6 * s, z - 0.01)], "cloth", RED)


def turret(m, x, z, r, h, cap, tint=STONE, base=-1.0, solid=True):
    """A round tower under a cone."""
    n = 14
    m.lathe(x, z, [(r + 0.9, base), (r + 0.7, base + 4), (r, base + 6), (r, h), (r + 0.9, h + 1.6), (r + 0.9, h + 4.6), (r + 0.4, h + 4.6), (r + 0.4, h + 4), (0, h + 4)], n, "castle", tint)
    for y in range(int(base) + 14, int(h) - 5, 13):
        m.lathe(x, z, [(r, y), (r + 0.3, y + 0.1), (r + 0.3, y + 0.6), (r, y + 0.7)], n, "trim", 0.8)
    for i in range(n):
        a = i / n * math.tau
        cx, cz = x + math.cos(a) * (r + 0.62), z + math.sin(a) * (r + 0.62)
        m.lathe(cx, cz, [(0.52, h + 4.5), (0.52, h + 6), (0, h + 6.2)], 4, "trim", 0.85)
    m.lathe(x, z, [(r - 0.9, h + 4), (r - 0.9, h + 6.6), (r + 0.5, h + 6.4), (r * 0.55, h + 6.4 + cap * 0.32), (0, h + 6.4 + cap)], n, "roof", 1, mats=["castle", "wood", "roof", "roof"])
    finial(m, x, h + 6.4 + cap, z, 0.8)
    for k, y in enumerate(range(int(base) + 9, int(h) - 4, 9)):
        for i in range(3):
            a = (round((i / 3 + k * 0.13) * n) + 0.0) / n * math.tau
            c, s = math.cos(a), math.sin(a)
            q = r * math.cos(math.pi / n) + 0.05
            at = lambda u, v: (x + c * q - s * u, v, z + s * q + c * u)
            shape = arch(0, y, 0.9, 2.4, 3)
            m.face([at(-u, v) for u, v in shape], "glass", 1, [(0.62 + u * 0.12, 0.05 + (v - y) * 0.15) for u, v in shape], away=(x, y + 1, z))
    if solid:
        k = r * 0.72
        m.solid(x - r - 0.3, x + r + 0.3, base, h, z - k, z + k)
        m.solid(x - k, x + k, base, h, z - r - 0.3, z + r + 0.3)


def shell():
    m = new("castle", edge=6.5, reach=8.0)
    st = "castle"
    # The front: a great door under a rose window, between two towers.
    m.wall("z", -5, 0, -24, 24, -1, 46, st, STONE, [(0, F, 10, 14, True)], floor=F, side="trim")
    f = m.on("s", 0, 0)
    for k, (w, h, d) in enumerate(((11.4, 15, 0.5), (13.4, 16.4, 1.1), (15.4, 17.8, 1.7))):
        o, i = arch(0, F, w + 1.6, h + 1.4), arch(0, F, w, h)
        m.extrude("z", d - 0.6 if k else 0, d, [*o[1:], o[0], i[0], *i[:0:-1]], "trim", 0.92 - k * 0.05)
    rose(m, "s", 0, 0, 0, 31, 8.2)
    rose(m, "n", 0, -5, 0, 31, 8.2)
    for u in (-18, 18):
        lancet(m, "s", 0, 0, u, 8, 4, 12)
        lancet(m, "s", 0, 0, u, 25, 4, 13)
        f.banner(u * 0.66, 21.6, 0.7, 1.15)
    f.box(-24, 24, 21.8, 22.8, 0, 0.9, "trim", 0.85, ch=0.2, bottom=True)
    f.box(-24, 24, 41, 42, 0, 0.7, "trim", 0.85, ch=0.2, bottom=True)
    for i in range(12):
        u = -22 + i * 4
        statue(m, u, 0.45, 42, 0.55) if i % 2 else None
    m.battlements(-24, 24, -5, 0.4, 46, size=1.7, h=1.8, d=0.9)
    m.extrude("z", -4, -1.6, [(-13, 46), (13, 46), (0, 58)], st, STONE)
    m.on("s", 0, -1.6).drawing(CROWN, 0, 48, 0.55, d=0.0, thick=0.35)
    for s in (-1, 1):
        tower(m, *sorted((s * 24, s * 42)), -15, 3, 66, 26, lit="s" + ("e" if s > 0 else "w") + "n", seed=s + 1)
        t = m.on("s", s * 33, 3)
        t.banner(0, 62, 0.75, 2.0)
        for u in (-5.5, 5.5):
            t.torch(u, 5.4, 0.95, 17, 1.4, 4)
    # The leaves of the door stand open.
    for s in (-1, 1):
        m.box(s * 5, s * 5.45, F, F + 10.6, -9.7, -5, "wood", 0.55, solid=True)
        for y in (1.4, 5, 8.6):
            m.box(s * 4.92, s * 5.5, F + y, F + y + 0.5, -9.6, -5, "steel", 0.4, bottom=True)

    # The portcullis runs in the thickness of the wall; its lever is inside, to the right of who leaves.
    m.gates.append([0, F, -2.5, 0, 10, 13.5, 1, 1, -7.4, F + 1.25, -5.06, 2])

    # Nave: arcades, high windows, a pointed vault under a steep roof.
    for s in (-1, 1):
        a0, a1 = sorted((s * NAVE, s * (NAVE + 2)))
        m.wall("x", a0, a1, END, -5, -1, 42, st, PALE, [(z, F, 8.4, 12.4, True) for z in BAYS], floor=F, side="trim")
        inner, outer = ("e", s * NAVE) if s < 0 else ("w", s * NAVE), ("w", s * (NAVE + 2)) if s < 0 else ("e", s * (NAVE + 2))
        for z in [*BAYS, -86, -98]:
            lancet(m, inner[0], inner[1], z, 0, 23, 4.6, 12)
            lancet(m, outer[0], outer[1], z, 0, 25, 4.6, 11)
        g = m.on(inner[0], inner[1], 0)
        for z in [-5 - 12.4 * i for i in range(7)] + [-92.4, -105]:
            m.lathe(s * (NAVE - 0.1), z, [(1.3, F - 0.2), (1.3, F + 0.8), (0.85, F + 1.3), (0.85, 24), (1.3, 25.4), (1.3, 26.2), (0, 26.2)], 8, "trim", 0.95)
            m.solid(s * NAVE - 1, s * NAVE + 1, 0, 26, z - 1, z + 1)
            # A rib springs from each column and crosses the vault.
            rib = [(s * (NAVE - 0.4 - NAVE * (1 - math.cos(i / 8 * math.pi / 2)) * 0.97), 26 + math.sin(i / 8 * math.pi / 2) ** 1.05 * 13.2, z) for i in range(9)]
            for p, q in zip(rib, rib[1:]):
                m.tube(p, q, 0.42, "trim", 0.9, 4, False)
        for y0, y1, d in ((20.4, 21.2, 0.5), (3 - 0.1, 3.7, 0.25)):
            m.box(*sorted((s * NAVE, s * (NAVE - d))), y0, y1, END, -5, "trim", 0.85, ch=0.1) if y0 > 5 else None
        for i, z in enumerate(BAYS):
            g.at(0, 0, 0)
            side = m.on(inner[0], inner[1], z)
            side.banner(0, 20.2, 0.6, 0.62) if i % 2 else None
    vault = [(math.cos(i / 14 * math.pi), math.sin(i / 14 * math.pi)) for i in range(15)]
    under = [(x * NAVE, 26 + (y ** 1.05) * 14) for x, y in vault]
    m.extrude("z", END, -5, [(NAVE, 42), (-NAVE, 42), *under[::-1]], "castle", (0.8, 0.76, 0.76))
    m.gable(-NAVE - 2, NAVE + 2, END - 1, -4.5, 42, 15, axis="z", over=0.8, thick=0.6, ends=None)
    m.solid(-NAVE - 2, NAVE + 2, 40, 56, END, -5)
    for z in range(-108, -8, 6):
        m.box(-0.12, 0.12, 57.4, 59, z - 0.12, z + 0.12, "gold")
        m.box(-0.12, 0.12, 57.9, 58.2, z - 0.7, z + 0.7, "gold", bottom=True)
    # A slender arrow of slate over the crossing, as on a cathedral.
    m.lathe(0, -48, [(3.2, 54), (3.2, 62), (3.8, 62), (1.4, 72), (0, 92)], 8, "roof", 1, mats=["trim", "wood", "roof", "roof"])
    for i in range(8):
        a = (i + 0.0) / 8 * math.tau
        m.lathe(math.cos(a) * 3.5, -48 + math.sin(a) * 3.5, [(0.4, 56), (0.4, 63), (0, 67)], 4, "trim", 0.9)
    finial(m, 0, 92, -48, 1.3)

    # Aisles.
    for s in (-1, 1):
        a0, a1 = sorted((s * AISLE, s * (AISLE + 2.5)))
        m.wall("x", a0, a1, -80, -5, -1, 19, st, STONE, [(BAYS[3], F, 7, 9.5, True)], floor=F, side="trim")
        face_in, face_out = ("e", s * AISLE) if s < 0 else ("w", s * AISLE), ("w", s * (AISLE + 2.5)) if s < 0 else ("e", s * (AISLE + 2.5))
        for i, z in enumerate(BAYS):
            if i != 3:
                lancet(m, face_in[0], face_in[1], z, 0, 7, 3.4, 8.6)
            if i in (0, 1):
                lancet(m, face_out[0], face_out[1], z, 0, 6.4, 3.4, 9)
        m.extrude("z", -80, -5, [(s * (NAVE + 1.9), 23.4), (s * (AISLE + 3.1), 18.6), (s * (AISLE + 3.1), 19.4), (s * (NAVE + 1.9), 24.6)][::1 if s < 0 else -1], "roof")
        m.extrude("z", -80, -5, [(s * NAVE, 17), (s * AISLE, 17), (s * AISLE, 17.6), (s * NAVE, 17.6)][::1 if s > 0 else -1], "castle", 0.7)
        m.wall("z", -82, -80, *sorted((s * 16, s * 28.5)), -1, 19, st, STONE)
        m.solid(*sorted((s * NAVE, s * 28.5)), 17, 24, -80, -5)
        # Flying buttresses.
        for i in range(7):
            z = -5 - 12.4 * i - (0.8 if not i else 0)
            if i:
                x = s * (AISLE + 3.6)
                # Those behind the wing stand on its roof; the first one is bonded to the tower.
                on_roof = 2 < i < 6
                m.box(x - 1.3, x + 1.3, 14 if on_roof else -1, 30, z - 0.9, z + (3 if i == 1 else 0.9), st, STONE, ch=0.2, solid=not on_roof)
                m.spire(x - 1.3, x + 1.3, z - 0.9, z + 0.9, 30, 6.5, "trim", 0.8, over=0.3)
                low = [(s * (AISLE + 2.6 - (AISLE + 0.6 - NAVE) * k / 6), 25.5 + 9.5 * math.sin(k / 6 * math.pi / 2)) for k in range(7)]
                top = [(p, q) for p, q in ((s * (NAVE + 1.8), 37.6), (s * (AISLE + 2.6), 28.6))]
                m.extrude("z", z - 0.55, z + 0.55, [*low, *top], "trim", 0.82)

    # The apse behind the throne, closed by one great window.
    m.wall("z", END - 3, END, -NAVE - 2, NAVE + 2, -1, 42, st, PALE)
    lancet(m, "s", 0, END, 0, 14, 12, 23)
    for u in (-9.6, 9.6):
        lancet(m, "s", 0, END, u, 13, 4, 15)
    for s in (-1, 1):
        block(m, *sorted((s * 16, s * 31)), END, -82, 27, "castle", STONE, foot=None, parapet=0)
        m.battlements(*sorted((s * 16, s * 31)), END, -82, 27, h=1.7)
        for z in (-88, -97, -106):
            lancet(m, "e" if s > 0 else "w", s * 31, z, 0, 9, 2.4, 7, (0.5, 0, 0.75, 0.5))
            lancet(m, "e" if s > 0 else "w", s * 31, z, 0, 18, 1.8, 5, (0.5, 0, 0.75, 0.5))
        wing(m, s)
        turret(m, s * 58, -30, 6.5, 38, 19)
        turret(m, s * 58, -72, 6.5, 44, 21)
        turret(m, s * 33, -112, 8, 56, 25)
        turret(m, s * 17, -118, 4.6, 74, 17, solid=False)

    # The keep: what one sees from the landing zone, one kilometre away.
    tower(m, -17, 17, -152, -118, 98, 0, over=2.2, belts=20)
    k = m.on("s", 0, -118)
    k.banner(0, 93, 0.9, 2.6)
    for sx in (-1, 1):
        for sz in (-152, -118):
            turret(m, sx * 17.6, sz, 4.2, 104, 17, base=70, solid=False)
    m.box(-11, 11, 102, 114, -146, -124, st, STONE, ch=0.4)
    for facing, x, z in (("s", 0, -124), ("e", 11, -135), ("n", 0, -146), ("w", -11, -135)):
        for u in (-6, 0, 6):
            lancet(m, facing, x, z, u, 105, 2.6, 6.6, (0.5, 0, 0.75, 0.5))
    m.battlements(-11.5, 11.5, -146.5, -123.5, 114, h=1.8, d=0.9, size=1.7)
    m.spire(-9, 9, -144, -126, 114, 30)
    finial(m, 0, 144, -135, 2.2)
    m.light(0, 60, -116, 10, 0.4, 0)

    # Steps up to the door. `castleRise` follows the line of their noses.
    m.box(-14, 14, -0.5, 0.05, 17, 18.3, "trim", 0.8)
    for i in range(28):
        z, y = 17.5 - i * 0.5, F * (i + 1) / 28
        m.box(-14, 14, -1, y, z - (0.52 if i < 27 else 4), z, "step", 0.95)
        runner(m, y, z - (0.5 if i < 27 else 4), z)
    for s in (-1, 1):
        m.box(s * 14, s * 16, -1, 5.2, 0, 18.4, "trim", 0.85, ch=0.15, solid=True)
        for z in (17, 8):
            m.box(s * 13.8, s * 16.2, 5.2, 6.4, z - 1.2, z + 1.2, "trim", 0.8, ch=0.15)
        m.lathe(s * 15, 17, [(0.5, 6.4), (0.9, 7.4), (1.0, 7.5), (0.8, 7.5), (0, 7.3)], 8, "steel", 0.4)
        m.lathe(s * 15, 17, [(0.75, 7.4), (0.5, 8.4), (0, 9.6)], 6, "flame")
        m.light(s * 15, 8, 17, 24, 1.7, 6)
        statue(m, s * 15, 8, 6.4, 1.3)
    inside(m)
    furnish(m, F)


def runner(m, y, z0, z1):
    """The red carpet over one step: thick enough never to fight with what it covers."""
    m.box(-2.2, 2.2, y - 0.2, y + 0.05, z0, z1 + 0.05, "carpet")


def wing(m, s):
    """A side hall reached from the aisle and from outside."""
    x0, x1 = sorted((s * 28.5, s * 58))
    y1 = 20
    m.wall("z", -32, -30, x0, x1, -1, y1, "castle", STONE, [(s * 44, F, 6.4, 8.4, True)], floor=F, side="trim")
    m.wall("z", -72, -70, x0, x1, -1, y1, "castle", STONE)
    far = sorted((s * 56, s * 58))
    m.wall("x", *far, -72, -30, -1, y1, "castle", STONE)
    m.box(x0, x1, 16, 16.8, -71, -31, "wood", 0.55, bottom=True)
    m.box(x0, x1, 16.8, y1, -71.8, -30.2, "castle", STONE)
    m.solid(x0, x1, 16, y1 + 1, -72, -30)
    m.battlements(x0, x1, -72, -30, y1, size=1.7, h=1.8, d=0.9)
    for z in range(-66, -34, 6):
        m.box(x0, x1, 15.1, 16, z - 0.35, z + 0.35, "timber", bottom=True)
    out, inn = ("e", 58) if s > 0 else ("w", -58), ("w", 56) if s > 0 else ("e", -56)
    for z in (-41, -51, -61):
        lancet(m, out[0], out[1], z, 0, 6, 3, 8.6)
        lancet(m, inn[0], inn[1], z, 0, 6, 3, 8.6)
    front = m.on("s", s * 44, -30)
    for u in (-9.5, 9.5):
        lancet(m, "s", s * 44 + u, -30, 0, 6, 2.6, 8, (0.5, 0, 0.75, 0.5))
    lancet(m, "s", s * 44, -30, 0, 13.4, 1.6, 4, (0.5, 0, 0.75, 0.5))
    front.banner(-5.6, 14, 0.4, 0.8)
    front.banner(5.6, 14, 0.4, 0.8)
    for u in (-4.2, 4.2):
        front.torch(u, 5.6, 0, 15, 1.3, 3.4)
    for i in range(20):
        m.box(s * 44 - 4, s * 44 + 4, -1, F * (i + 1) / 20, -30.02 if i == 19 else -20.02 - i * 0.5, -19.5 - i * 0.5, "step", 0.95)
    for u in (-5, 4):
        m.box(s * 44 + u, s * 44 + u + 1, -1, 5.2, -30, -19.4, "trim", 0.85, ch=0.12, solid=True)
    # Floor and light.
    m.box(s * 28.5, s * 56, F - 0.6, F, -70, -32, "marble", 0.85)
    # A lower wall shuts off the rooms at the back.
    m.wall("z", -57.5, -57, *sorted((s * 28.5, s * 56)), F, F + 5.6, "castle", PALE, [(x, F, 4.4, 4.6, True) for x in ((33.4, 47.4) if s > 0 else (-49.2, -35.6))], floor=F, side="trim")
    m.box(s * 28.5, s * 56, F + 5.6, F + 5.9, -57.7, -56.8, "trim", 0.85, ch=0.06, bottom=True)
    if s < 0:
        m.wall("x", -43, -42, -70, -57.5, F, F + 5.6, "castle", PALE)
    for z in (-40, -51, -62):
        for x in (s * 36, s * 49):
            m.light(x, F + 5, z, 13, 0.75, 0)
    for z in (-41, -61):
        chandelier(m, s * 43, F + 9.4, z, 2.2, 15)


def chandelier(m, x, y, z, r, ceiling):
    n = 10
    ring = [(x + math.cos(i / n * math.tau) * r, y, z + math.sin(i / n * math.tau) * r) for i in range(n)]
    for i in range(n):
        m.tube(ring[i], ring[(i + 1) % n], 0.11, "gold")
        p = ring[i]
        m.box(p[0] - 0.07, p[0] + 0.07, y + 0.1, y + 0.45, p[2] - 0.07, p[2] + 0.07, "trim", 1)
        m.lathe(p[0], p[2], [(0.09, y + 0.45), (0.12, y + 0.6), (0, y + 0.9)], 4, "flame")
    for i in range(0, n, 5):
        m.tube(ring[i], (x, y + r * 1.3, z), 0.05, "steel", 0.5)
        m.tube(ring[(i + 2) % n], (x, y + r * 1.3, z), 0.05, "steel", 0.5)
    m.tube((x, y + r * 1.3, z), (x, ceiling, z), 0.07, "steel", 0.5)
    m.light(x, y, z, 1, 0.01, r * 2.1)


def inside(m):
    # The openings of the walls bring their own thresholds: no floor runs under them.
    for x0, x1, z0 in ((-26, -16, -80), (-14, 14, -84), (16, 26, -80)):
        m.box(x0, x1, F - 0.6, F, z0, -5, "marble", 0.95)
    runner(m, F, -83.4, 0)
    # The dais, eighteen low steps up.
    for i in range(18):
        z, y = -83.333 - i / 3, F + (i + 1) / 6
        m.box(-14, 14, F - 0.6, y, z - 0.35 if i < 17 else -112, z, "step" if i < 17 else "marble", 1.0)
        runner(m, y, z - (0.334 if i < 17 else 13), z)
    y = 2 * F
    m.box(-3.4, 3.4, y, y + 0.5, -108.5, -101.5, "trim", 1, ch=0.1, solid=True)
    m.box(-1.9, 1.9, y + 0.5, y + 1.8, -107.5, -104.4, "gold", 0.85, ch=0.1)
    m.box(-1.5, 1.5, y + 1.8, y + 2.1, -107, -104.2, "cloth", RED, ch=0.1)
    m.box(-1.9, 1.9, y + 1.8, y + 8, -108.1, -107.3, "gold", 0.8, ch=0.15)
    m.box(-1.4, 1.4, y + 2.1, y + 7, -107.35, -107.2, "cloth", RED)
    for s in (-1, 1):
        m.box(s * 1.5, s * 2.1, y + 1.8, y + 3, -107.5, -104.4, "gold", 0.9, ch=0.08)
        m.lathe(s * 1.8, -104.6, [(0.38, y + 2.9), (0.5, y + 3.3), (0, y + 3.8)], 6, "gold")
        m.lathe(s * 1.75, -107.7, [(0.35, y + 7.8), (0.2, y + 9.4), (0, y + 10.4)], 6, "gold")
        for z in (-95, -101):
            m.lathe(s * 6.5, z, [(0.7, y), (0.2, y + 0.4), (0.16, y + 2.6), (0.8, y + 3.1), (0.8, y + 3.3), (0, y + 3.2)], 8, "gold")
            m.lathe(s * 6.5, z, [(0.6, y + 3.2), (0.4, y + 4), (0, y + 5)], 6, "flame")
            m.light(s * 6.5, y + 4, z, 13, 1.4, 3.4)
            m.solid(s * 6.5 - 0.4, s * 6.5 + 0.4, 0, y + 3, z - 0.4, z + 0.4)
        statue(m, s * 10.4, -107, y + 0.0, 2.2, "gold", 0.62)
        m.solid(s * 10.4 - 1.6, s * 10.4 + 1.6, 0, y + 9, -108.6, -105.4)
    m.on("s", 0, -107.25).drawing(CROWN, 0, y + 8.4, 0.3, thick=0.3)
    m.solid(-2, 2, 0, y + 8, -108.2, -104.4)
    m.on("s", 0, END).banner(-6.2, 36, 0.8, 1.7)
    m.on("s", 0, END).banner(6.2, 36, 0.8, 1.7)
    for i, z in enumerate(BAYS):
        m.light(0, F + 6, z, 17, 0.85, 0)
        for s in (-1, 1):
            m.light(s * 20.5, F + 5, z, 9, 0.8, 0)
        if i % 2 and i != 3:
            chandelier(m, 0, F + 15, z, 3.6, 40)
    # The one over the middle of the nave fell: its chain still hangs.
    m.tube((0, F + 24, BAYS[3]), (0, 40, BAYS[3]), 0.07, "steel", 0.5)
    for i in range(1, 7):
        for s in (-1, 1):
            m.on("e" if s < 0 else "w", s * (NAVE - 0.95), -5 - 12.4 * i).torch(0, F + 3.6, 0, 9, 1.0, 2.8)


def build():
    shell()
