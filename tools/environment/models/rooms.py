"""Buildings one walks into: walls with real openings, floors, ceilings, partitions.

An opening is `(kind, u, width, height, sill, state)`, `u` to the right seen from
outside. A window has a pane the game can break; a door, a leaf that swings; a
gate, a shutter that comes down.
"""
from kit import Side

WHOLE, BROKEN, BOARDED = 0, 1, 2
SHUT, OPEN, KICKED = 0, 1, 2
OUT = {"s": "n", "n": "s", "e": "w", "w": "e"}


def window(u, w=2.0, h=1.6, sill=1.0, state=WHOLE):
    return ("window", u, w, h, sill, state)


def door(u, w=1.5, h=2.4, state=SHUT, style=0):
    return ("door", u, w, h, 0.0, state, style)


def way(u, w=2.0, h=2.6):
    return ("way", u, w, h, 0.0, 0)


def gate(u, w=4.0, h=3.2, up=1, lever=1.0):
    return ("gate", u, w, h, 0.0, up, lever)


class Room:
    """The inside of a rectangle. `on("n")` is its north wall, seen from the room."""

    def __init__(self, m, x0, x1, z0, z1, h):
        self.m, self.x0, self.x1, self.z0, self.z1, self.h = m, x0, x1, z0, z1, h
        self.x, self.z = (x0 + x1) / 2, (z0 + z1) / 2
        self.w, self.d = x1 - x0, z1 - z0

    def on(self, side):
        return Side(self.m, OUT[side], *{"n": (self.x, self.z0), "s": (self.x, self.z1), "e": (self.x1, self.z), "w": (self.x0, self.z)}[side])

    def at(self, facing, x, z):
        return Side(self.m, facing, x, z)

    def lamp(self, x, z, power=0.8, flicker=0, long=True, radius=None):
        """A tube under the ceiling."""
        a, b = (0.75, 0.14) if long else (0.2, 0.2)
        self.m.box(x - a - 0.08, x + a + 0.08, self.h - 0.1, self.h, z - b - 0.06, z + b + 0.06, "steel", 0.6, bottom=True)
        self.m.box(x - a, x + a, self.h - 0.17, self.h - 0.1, z - b, z + b, "flicker" if flicker else "lamp", 0.7, bottom=True)
        self.m.light(x, self.h - 0.4, z, radius or max(6, min(11, max(self.w, self.d) * 0.7)), power, 0, flicker)

    def split(self, axis, at, ways, mat="plaster", tint=0.85, t=0.16):
        """A partition across the room at `at`, with free doorways `(centre, width)`; returns the two rooms."""
        holes = [(c, 0, w, 2.4, False) for c, w in ways]
        a0, a1 = (self.x0, self.x1) if axis == "z" else (self.z0, self.z1)
        self.m.wall(axis, at - t / 2, at + t / 2, a0, a1, 0, self.h, mat, tint, holes, side="timber" if mat == "plaster" else mat)
        for c, w in ways:
            for s in (-1, 1):
                c0 = c + s * w / 2
                if axis == "z":
                    self.m.box(c0, c0 - s * 0.08, 0, 2.4, at - t / 2 - 0.03, at + t / 2 + 0.03, "timber", 0.9)
                else:
                    self.m.box(at - t / 2 - 0.03, at + t / 2 + 0.03, 0, 2.4, c0, c0 - s * 0.08, "timber", 0.9)
        if axis == "z":
            return Room(self.m, self.x0, self.x1, self.z0, at - t / 2, self.h), Room(self.m, self.x0, self.x1, at + t / 2, self.z1, self.h)
        return Room(self.m, self.x0, at - t / 2, self.z0, self.z1, self.h), Room(self.m, at + t / 2, self.x1, self.z0, self.z1, self.h)


def shell(m, x0, x1, z0, z1, h, mat, tint=1.0, holes=None, inner="plaster", inner_tint=0.9, floor="planks", floor_tint=0.8, t=0.3, frame="trim", foot="stone", ceiling=0.8, inside=None):
    """Four walls with openings, a floor and a ceiling. Returns the room inside."""
    holes = holes or {}
    for facing, x, z, half in (("s", (x0 + x1) / 2, z1, (x1 - x0) / 2), ("n", (x0 + x1) / 2, z0, (x1 - x0) / 2), ("e", x1, (z0 + z1) / 2, (z1 - z0) / 2), ("w", x0, (z0 + z1) / 2, (z1 - z0) / 2)):
        facade(m, m.on(facing, x, z), half, h, mat, tint, sorted(holes.get(facing, ()), key=lambda o: o[1]), inner, inner_tint, t, frame, foot)
    m.box(x0 + 0.05, x1 - 0.05, -0.3, 0.045, z0 + 0.05, z1 - 0.05, floor, floor_tint)
    if ceiling:
        m.face([(x0, h - 0.02, z0), (x1, h - 0.02, z0), (x1, h - 0.02, z1), (x0, h - 0.02, z1)], "plaster", ceiling, away=(0, h + 9, 0))
    return Room(inside or m, x0 + t, x1 - t, z0 + t, z1 - t, h - 0.02)


def facade(m, f, half, h, mat, tint, holes, inner, inner_tint, t, frame, foot):
    def plain(u0, u1, y0, y1):
        if u1 - u0 < 0.01 or y1 - y0 < 0.01:
            return
        f.quad(u0, u1, y0, y1, 0, mat, tint)
        f.back(u0, u1, y0, y1, -t, inner, inner_tint)
        a, b = f.at(u0, 0, -t), f.at(u1, 0, 0)
        m.solid(a[0], b[0], y0 - (1 if y0 == 0 else 0), y1, a[2], b[2])

    at = -half
    for o in holes:
        kind, u, w, tall, sill, state = o[:6]
        a, b, top = u - w / 2, u + w / 2, sill + tall
        plain(at, a, 0, h)
        plain(a, b, 0, sill)
        plain(a, b, top, h)
        if foot:
            f.box(at - (0.12 if at == -half else 0), a, -0.4, 0.45, 0, 0.12, foot, 0.75)
        at = b
        for s, e in ((a, a + 0.1), (b - 0.1, b)):
            f.box(s, e, sill, top, -t - 0.03, 0.05, frame, 0.8)
        f.box(a, b, top - 0.1, top, -t - 0.03, 0.05, frame, 0.8, bottom=True)
        if kind == "window":
            f.box(a - 0.12, b + 0.12, sill - 0.1, sill + 0.05, -t - 0.1, 0.16, frame, 0.9, bottom=True)
            if foot:
                f.box(a, b, -0.4, 0.45, 0, 0.12, foot, 0.75)
            n = max(1, round(w / 1.3))
            for i in range(1, n):
                c = a + w * i / n
                f.box(c - 0.04, c + 0.04, sill, top, -t / 2 - 0.05, -t / 2 + 0.05, frame, 0.6)
            if state == BOARDED:
                boards(f, u, sill, w, tall)
                p, q = f.at(a, 0, -t), f.at(b, 0, 0)
                m.solid(p[0], q[0], sill, top, p[2], q[2])
            else:
                for i in range(n):
                    p = f.at(a + w * (i + 0.5) / n, sill, -t / 2)
                    m.panes.append([round(v, 2) for v in (*p, f.turn, w / n - 0.06, tall - 0.08, 1 if state == BROKEN and i != 1 else 0)])
                if state == BROKEN:
                    for d in (-t - 0.8, 0.8):
                        p = f.at(u, 0, d)
                        m.mark("shards", p[0], p[2], 1.8, y=0.06)
        elif kind == "door":
            p = f.at(a + 0.1, 0, -t / 2)
            if state != KICKED:
                m.doors.append([round(v, 2) for v in (*p, f.turn, w - 0.2, tall - 0.12, o[6], state)])
            else:
                f.box(u - w / 2 + 0.15, u + w / 2 - 0.1, 0.07, 0.15, -t - 2.5, -t - 0.2, "steel" if o[6] == 1 else "wood", 0.6)
        elif kind == "gate":
            p, q = f.at(u, 0, -t / 2), f.at(u + o[6] * (w / 2 + 0.55), 1.25, -t - 0.02)
            m.gates.append([round(v, 2) for v in (*p, f.turn, w - 0.2, tall - 0.1, 0, state, *q, (f.turn + 2) % 4)])
    plain(at, half, 0, h)
    if foot:
        f.box(at, half + 0.12, -0.4, 0.45, 0, 0.12, foot, 0.75)


def boards(f, u, y, w, h, d=0.06):
    """Planks nailed over an opening, from the outside, none of them level."""
    n = max(3, round(h / 0.42))
    f.quad(u - w / 2, u + w / 2, y, y + h, 0.01, "dark")
    for i in range(n):
        v = y + (i + 0.12) * h / n
        k = ((i * 7 + round(u * 3)) % 5 - 2) * 0.05
        p = [f.at(u - w / 2 - 0.2, v - k, d), f.at(u + w / 2 + 0.2, v + k, d), f.at(u + w / 2 + 0.2, v + h / n * 0.72 + k, d), f.at(u - w / 2 - 0.2, v + h / n * 0.72 - k, d)]
        f.m.face(p, "wood", 0.7 + (i * 3 % 4) * 0.09)
        f.m.face([p[3], p[2], f.at(u + w / 2 + 0.2, v + h / n * 0.72 + k, 0), f.at(u - w / 2 - 0.2, v + h / n * 0.72 - k, 0)], "wood", 0.9)


def sealed(f, u, w=1.6, h=2.5, why="cross"):
    """A door nobody opens any more: smashed, then shored up from outside."""
    f.box(u - w / 2, u + w / 2, 0, h, 0, 0.06, "steel", 0.4)
    f.quad(u - w * 0.2, u + w * 0.25, h * 0.35, h * 0.75, 0.07, "dark")
    boards(f, u, 0.5, w, h * 0.72, 0.13)
    for s in (-1, 1):
        f.m.tube(f.at(u + s * w * 0.3, h * 0.72, 0.12), f.at(u + s * w * 0.55, 0.02, 1.0), 0.08, "wood", 0.55)
    f.mark(why, u + w * 0.5 + 1.1, 1.6, 1.5)
