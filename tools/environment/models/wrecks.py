"""Vehicles, whole or not: what is left of the last traffic jam."""
import math
import random

from common import RED, new

GLASS = "dark"
BURNT = (0.2, 0.15, 0.13)
RUST = (0.36, 0.22, 0.15)


class Frame:
    """A vehicle's own axes: `l` forward, `y` up, `w` to its left; turned by `yaw`, laid over by `roll`."""

    def __init__(self, m, x=0.0, z=0.0, yaw=0.0, y=0.0, roll=0.0, pitch=0.0):
        self.m, self.x, self.y, self.z = m, x, y, z
        self.c, self.s = math.cos(yaw), math.sin(yaw)
        self.rc, self.rs = math.cos(roll), math.sin(roll)
        self.pc, self.ps = math.cos(pitch), math.sin(pitch)

    def at(self, l, y, w):
        y, w = y * self.rc - w * self.rs, y * self.rs + w * self.rc
        l, y = l * self.pc - y * self.ps, l * self.ps + y * self.pc
        return (self.x + l * self.c - w * self.s, self.y + y, self.z - l * self.s - w * self.c)

    def box(self, l0, l1, y0, y1, w0, w1, mat, tint=1.0, solid=False):
        v = [self.at(l, y, w) for l in (l0, l1) for y in (y0, y1) for w in (w0, w1)]
        mid = [sum(p[i] for p in v) / 8 for i in range(3)]
        for q in ((0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)):
            self.m.face([v[i] for i in q], mat, tint, away=mid)

    def quad(self, points, mat, tint=1.0, away=(0, 0.7, 0)):
        self.m.face([self.at(*p) for p in points], mat, tint, away=self.at(*away))

    def prism(self, outline, w0, w1, mat, tint=1.0):
        """A side view `(l, y)` made as wide as `w0..w1`; it must be convex."""
        c = (sum(p[0] for p in outline) / len(outline), sum(p[1] for p in outline) / len(outline), (w0 + w1) / 2)
        for w in (w0, w1):
            self.quad([(l, y, w) for l, y in outline], mat, tint, c)
        for p, q in zip(outline, outline[1:] + outline[:1]):
            self.quad([(*p, w0), (*q, w0), (*q, w1), (*p, w1)], mat, tint, c)

    def wheel(self, l, w, r=0.34, tyre=True, flat=False):
        y = r * (0.75 if flat else 1)
        if tyre:
            self.prism([(l + math.cos(i / 10 * math.tau) * r, max(0.0, y + math.sin(i / 10 * math.tau) * r)) for i in range(10)], w - 0.11, w + 0.11, "rubber", 0.8)
        k = r * 0.55
        self.prism([(l + math.cos(i / 6 * math.tau) * k, y + math.sin(i / 6 * math.tau) * k) for i in range(6)], w - 0.13, w + 0.13, "steel", 0.9 if tyre else 0.4)

    def door(self, l, w, length, y0, y1, tint, angle):
        """An open door, hinged at its front edge."""
        s = 1 if w > 0 else -1
        a, b = (l, w), (l - math.cos(angle) * length, w + s * math.sin(angle) * length)
        mid = (y0 + y1) / 2 + 0.05
        for v0, v1, mat, t in ((y0, mid, "panel", tint), (mid, y1, GLASS, 1.0)):
            for d in (-0.02, 0.02):
                self.m.face([self.at(a[0], v0, a[1] + d), self.at(b[0], v0, b[1] + d), self.at(b[0], v1, b[1] + d), self.at(a[0], v1, a[1] + d)], mat, t, away=self.at((a[0] + b[0]) / 2, v0, (a[1] + b[1]) / 2 - d * 50))


def solids(m, f, length, width, h, n=3):
    """The collider of a turned vehicle: squares along its length, so that no corner sticks out."""
    for i in range(n):
        l = (-0.5 + (i + 0.5) / n) * length
        x, _, z = f.at(l, 0, 0)
        ex = max(abs(f.c) * length / n, abs(f.s) * width) / 2
        ez = max(abs(f.s) * length / n, abs(f.c) * width) / 2
        m.solid(x - ex, x + ex, 0, h, z - ez, z + ez)


def car(m, f, tint, state="left", kind="sedan", solid=True, seed=0):
    """`state`: `whole`, `left` (doors open), `crashed` (front crushed), `burnt`. `kind`: `sedan`, `van`, `pickup`, `police`, `taxi`, `ambulance`."""
    r = random.Random(seed)
    burnt = state == "burnt"
    paint = BURNT if burnt else tint
    long = kind in ("van", "ambulance")
    w = 0.94 if not long else 1.02
    front, rear = 2.2 if not long else 2.5, -2.2 if not long else -2.7
    nose = front - (0.5 if state == "crashed" else 0)
    top = 1.5 if not long else 2.25
    for l in (front - 0.85, rear + 0.8):
        for s in (-1, 1):
            f.wheel(l, s * (w - 0.08), 0.34, not burnt, state != "whole" and r.random() < 0.5)
    f.prism([(rear, 0.34), (nose, 0.3), (nose + 0.05, 0.62), (nose - 0.05, 0.8), (1.05, 0.95), (rear + 0.05, 0.98), (rear - 0.03, 0.7)], -w, w, "panel", paint)
    if state == "crashed":
        f.quad([(nose + 0.1, 0.75, -w * 0.9), (nose - 0.2, 1.25, 0.1), (1.0, 0.96, w * 0.95), (1.0, 0.96, -w * 0.95)], "panel", paint)
        f.box(nose - 0.4, nose + 0.1, 0.4, 0.95, -0.5, 0.5, "steel", 0.25)
        f.m.mark("oil", *(lambda p: (p[0], p[2]))(f.at(nose, 0, 0)), 2.4)
    if long:
        back = rear + 0.05
        cabin = [(back, 0.98), (1.55, 0.95), (0.95, 2.05), (0.7, top), (back + 0.05, top)]
        f.prism(cabin, -w + 0.02, w - 0.02, "panel", paint)
        f.quad([(1.5, 1.05, -w + 0.12), (1.5, 1.05, w - 0.12), (0.99, 2.0, w - 0.15), (0.99, 2.0, -w + 0.15)], GLASS, 1, (0, 1, 0))
        for s in (-1, 1):
            f.quad([(1.2, 1.1, s * (w + 0.0)), (0.35, 1.1, s * w), (0.35, 1.9, s * w), (0.85, 1.9, s * w)], GLASS, 1, (0, 1.4, 0))
            f.box(-2.3, 0.2, 1.35, 1.5, s * (w - 0.03), s * (w + 0.01), "cloth", RED if kind == "ambulance" else 0.5) if not burnt else None
        if kind == "ambulance":
            f.box(0.2, 0.55, top, top + 0.16, -0.6, 0.6, "alarm" if state != "burnt" else "steel", 0.5)
            for s in (-1, 1):
                for a, b in ((0.3, 0.1), (0.1, 0.3)):
                    f.box(-1 - a, -1 + a, 1.8 - b, 1.8 + b, s * w, s * (w + 0.02), "cloth", RED)
        if state == "left":
            for s in (-1, 1):
                f.box(back - 0.75, back, 0.5, top - 0.1, s * (w - 0.04), s * w, "panel", paint)
            f.quad([(back - 0.01, 0.55, -w + 0.08), (back - 0.01, 0.55, w - 0.08), (back - 0.01, top - 0.12, w - 0.08), (back - 0.01, top - 0.12, -w + 0.08)], "dark", 0.7, (0, 1.4, 0))
    else:
        a, b = (rear + 0.55, -1.15) if kind != "pickup" else (-0.75, -0.6)
        k = w - 0.12
        # Pillars and roof; the glass between them is gone from most.
        f.box(b, 0.42, top - 0.05, top, -k, k, "panel", paint)
        for s in (-1, 1):
            for (l0, y0), (l1, y1) in (((1.1, 0.94), (0.42, top - 0.03)), ((-0.32, 0.96), (-0.32, top)), ((a, 0.97), (b, top - 0.03))):
                p = [(l0 - 0.05, y0, s * k), (l0 + 0.05, y0, s * k), (l1 + 0.05, y1, s * k), (l1 - 0.05, y1, s * k)]
                f.quad(p, "panel", paint, (0, 1, 0))
                f.quad(p, "panel", tuple(c * 0.6 for c in paint), (0, 1, s * 9))
            if not burnt and (state == "whole" or r.random() < 0.55):
                f.quad([(1.0, 0.97, s * (k - 0.01)), (-0.28, 0.97, s * (k - 0.01)), (-0.28, top - 0.06, s * (k - 0.01)), (0.44, top - 0.06, s * (k - 0.01))], GLASS, 1, (0, 1, 0))
        if not burnt:
            f.quad([(1.08, 0.97, -k), (1.08, 0.97, k), (0.44, top - 0.05, k), (0.44, top - 0.05, -k)], GLASS, 1, (0, 0.9, 0))
            f.quad([(a - 0.02, 0.99, -k), (a - 0.02, 0.99, k), (b, top - 0.05, k), (b, top - 0.05, -k)], GLASS, 1, (0, 0.9, 0))
        for l in (0.15, -0.95) if kind != "pickup" else (0.15,):
            f.box(l - 0.5, l, 0.72, 0.98, -k + 0.08, k - 0.08, "cloth" if not burnt else "steel", 0.3 if burnt else (0.32, 0.28, 0.26))
            f.box(l - 0.58, l - 0.44, 0.72, 1.32, -k + 0.08, -0.08, "cloth" if not burnt else "steel", 0.32)
            f.box(l - 0.58, l - 0.44, 0.72, 1.32, 0.08, k - 0.08, "cloth" if not burnt else "steel", 0.32)
        if kind == "pickup":
            f.quad([(-0.85, 0.99, -w + 0.1), (rear + 0.12, 0.99, -w + 0.1), (rear + 0.12, 0.99, w - 0.1), (-0.85, 0.99, w - 0.1)], "steel", 0.3, (0, 0, 0))
            for s in (-1, 1):
                f.box(rear + 0.05, -0.8, 0.97, 1.22, s * (w - 0.1), s * w, "panel", paint)
            f.box(-1.9, -1.2, 1.0, 1.5, -0.6, 0.1, "wood", 0.7)
        if kind == "police":
            f.box(-0.5, -0.25, top, top + 0.14, -0.55, 0, "alarm", 0.7)
            f.box(-0.5, -0.25, top, top + 0.14, 0, 0.55, "blue", 0.8)
            for s in (-1, 1):
                f.box(-0.9, 0.9, 0.55, 0.92, s * w, s * (w + 0.015), "panel", 0.95)
        if kind == "taxi":
            f.box(-0.5, -0.25, top, top + 0.2, -0.35, 0.35, "lamp", 0.5)
    for l, t in ((nose + 0.04, 1.0), (rear - 0.02, RED)):
        for s in (-1, 1):
            f.box(l - 0.03, l + 0.03, 0.6, 0.76, s * 0.55, s * 0.86, "trim" if t == 1.0 else "cloth", 0.3 if burnt else t)
        f.box(l - 0.05, l + 0.06, 0.34, 0.5, -w - 0.01, w + 0.01, "steel", 0.3 if burnt else 0.5)
    if state == "left" and not long:
        for s in (-1, 1):
            if r.random() < 0.75 or s > 0:
                f.door(1.0, s * w, 1.15, 0.42, 1.42, tint, 0.7 + r.random() * 0.5)
    if burnt:
        x, _, z = f.at(0, 0, 0)
        m.mark("soot", x, z, 6, 6, r.random() * 6)
        for i in range(6):
            p = f.at(r.uniform(-2, 2), 0, r.uniform(-1, 1))
            f.box(-2 + i * 0.7, -1.8 + i * 0.7, 0.72 + r.random() * 0.2, 0.99, w - 0.02, w + 0.01, "panel", RUST)
    if solid:
        solids(m, f, front - rear, w * 2, top)


def bus(m, f, tint, broken=True):
    """Eleven metres of windows, most of them gone; its door is forced."""
    w, h, a, b = 1.25, 2.95, -5.5, 5.5
    f.box(a, b, 0.4, 1.15, -w, w, "panel", tint)
    f.box(a, b, 2.4, h, -w, w, "panel", tint)
    f.box(a + 0.05, b - 0.05, 0.72, 0.78, -w + 0.05, w - 0.05, "steel", 0.4)
    for l in (a, b - 0.12):
        f.box(l, l + 0.12, 1.15, 2.4, -w, -w + 0.12, "panel", tint)
        f.box(l, l + 0.12, 1.15, 2.4, w - 0.12, w, "panel", tint)
    f.quad([(b - 0.02, 1.15, -w + 0.12), (b - 0.02, 1.15, w - 0.12), (b - 0.02, 2.4, w - 0.12), (b - 0.02, 2.4, -w + 0.12)], GLASS)
    for i in range(8):
        l = a + 0.12 + (i + 1) * 1.2
        for s in (-1, 1):
            f.box(l - 0.05, l + 0.05, 1.15, 2.4, s * (w - 0.06), s * w, "panel", tint)
            if (i * 5 + s) % 3 == 0:
                f.quad([(l - 1.15, 1.17, s * (w - 0.04)), (l - 0.05, 1.17, s * (w - 0.04)), (l - 0.05, 2.38, s * (w - 0.04)), (l - 1.15, 2.38, s * (w - 0.04))], GLASS, 1, (l, 1.7, 0))
        if i < 7:
            for s in (-1, 1):
                f.box(l - 0.9, l - 0.45, 0.8, 1.25, s * 0.35, s * 1.1, "cloth", (0.3, 0.36, 0.5))
                f.box(l - 1.0, l - 0.88, 0.8, 1.75, s * 0.35, s * 1.1, "cloth", (0.26, 0.32, 0.46))
    f.box(a - 0.02, b + 0.02, 1.0, 1.12, -w - 0.02, w + 0.02, "panel", tuple(c * 0.55 for c in tint))
    f.quad([(4.9, 0.45, w + 0.01), (3.8, 0.45, w + 0.01), (3.8, 2.4, w + 0.01), (4.9, 2.4, w + 0.01)], "dark", 1, (4.4, 1.4, 0))
    f.box(4.0, 4.9, 0.02, 0.1, w + 0.2, w + 2.1, "panel", 0.5)
    for l in (-3.6, 3.0):
        for s in (-1, 1):
            f.wheel(l, s * (w - 0.1), 0.48, True, l > 0)
    for s in (-1, 1):
        f.box(b, b + 0.05, 0.62, 0.82, s * 0.6, s * 1.05, "trim", 0.9)
    f.box(b, b + 0.04, 2.5, 2.85, -0.8, 0.8, "dark")
    solids(m, f, b - a, w * 2, h, 6)


def engine(m, x, z, facing):
    """A fire engine, ready to leave and never gone."""
    f = Frame(m, x, z, {"e": 0, "n": math.pi / 2, "w": math.pi, "s": -math.pi / 2}[facing])
    w = 1.2
    f.box(-3.8, 3.7, 0.45, 0.7, -w + 0.1, w - 0.1, "steel", 0.3)
    f.box(1.7, 3.8, 0.55, 1.5, -w, w, "panel", RED)
    f.prism([(1.7, 1.5), (3.8, 1.5), (3.6, 2.6), (1.7, 2.6)], -w, w, "panel", RED)
    f.quad([(3.81, 1.52, -w + 0.12), (3.81, 1.52, w - 0.12), (3.63, 2.42, w - 0.12), (3.63, 2.42, -w + 0.12)], GLASS)
    for s in (-1, 1):
        f.box(2.0, 3.3, 1.6, 2.35, s * w, s * (w + 0.01), GLASS)
        f.box(-3.8, 1.5, 0.9, 1.1, s * w, s * (w + 0.02), "trim", 1.0)
        for i in range(4):
            f.box(-3.6 + i * 1.25, -2.5 + i * 1.25, 1.2, 2.2, s * w, s * (w + 0.02), "steel", 0.8)
        f.box(-3.6, 2.4, 2.75, 2.82, s * 0.3, s * 0.36, "steel", 0.8)
    f.box(-3.8, 1.55, 0.6, 2.45, -w, w, "panel", RED)
    for i in range(14):
        f.box(-3.5 + i * 0.42, -3.44 + i * 0.42, 2.76, 2.8, -0.3, 0.3, "steel", 0.7)
    f.box(2.6, 2.9, 2.6, 2.8, -0.8, 0.8, "blue", 0.7)
    for l in (-2.6, 2.7):
        for s in (-1, 1):
            f.wheel(l, s * (w - 0.1), 0.5)
    solids(m, f, 7.6, 2.4, 2.6, 4)


def lamp_down():
    m = new("lamp-down", edge=3)
    f = Frame(m, 0, 0, 0.12)
    f.box(-0.5, -0.1, -0.1, 0.35, -0.22, 0.22, "steel", 0.4)
    m.tube(f.at(-0.2, 0.3, 0), f.at(1.2, 0.16, 0.1), 0.08, "steel", 0.4, 6)
    m.tube(f.at(1.2, 0.16, 0.1), f.at(4.7, 0.09, 0), 0.08, "steel", 0.4, 6)
    m.tube(f.at(4.7, 0.09, 0), f.at(4.9, 0.12, 1.2), 0.06, "steel", 0.4, 6)
    f.box(4.75, 5.1, 0.03, 0.3, 1.1, 1.6, "flicker", 0.7)
    x, _, z = f.at(4.9, 0, 1.4)
    m.light(x, 0.4, z, 6, 0.9, 1.0, 1)
    m.mark("shards", x, z, 1.6)
    m.solid(-0.5, 0.3, 0, 0.5, -0.25, 0.25)


def signs():
    for name, tint, bent in (("sign-stop", RED, 0.35), ("sign-way", (0.24, 0.36, 0.62), -0.25), ("sign-torn", (0.8, 0.66, 0.24), 1.35)):
        m = new(name, edge=3)
        f = Frame(m, 0, 0, 0.3)
        a = (0, 0, 0)
        b = (math.sin(bent) * 1.0, 1.0 if abs(bent) < 1 else 0.4, 0.1)
        c = (b[0] + math.sin(bent * 1.5) * 1.5, b[1] + max(0.04, math.cos(bent * 1.5)) * 1.5, 0.2)
        m.tube(f.at(*a), f.at(*b), 0.045, "steel", 0.55, 5)
        m.tube(f.at(*b), f.at(*c), 0.045, "steel", 0.55, 5)
        n = 8 if name == "sign-stop" else 4
        q = [(c[0] + math.cos(i / n * math.tau + math.pi / n) * 0.45, c[1] + math.sin(i / n * math.tau + math.pi / n) * 0.45) for i in range(n)]
        f.prism(q, 0.24, 0.27, "panel", tint)
        f.prism([(c[0] + (p[0] - c[0]) * 0.8, c[1] + (p[1] - c[1]) * 0.25) for p in q], 0.27, 0.28, "paper", 0.95)
        m.solid(-0.12, 0.12, 0, 1.4, -0.12, 0.12)


def poles():
    """A telegraph pole that stands, and one that was torn down with its wires."""
    m = new("pole", edge=4)
    m.tube((0, -0.3, 0), (0, 7.6, 0), 0.14, "wood", 0.5, 6)
    for y in (6.5, 7.1):
        m.box(-1.1, 1.1, y, y + 0.12, -0.07, 0.07, "wood", 0.5, bottom=True)
        for x in (-0.95, -0.4, 0.4, 0.95):
            m.box(x - 0.05, x + 0.05, y + 0.12, y + 0.26, -0.05, 0.05, "trim", 0.9)
    m.solid(-0.16, 0.16, 0, 7, -0.16, 0.16)
    m = new("pole-down", edge=4)
    f = Frame(m, 0, 0, 0.1)
    m.tube(f.at(-3.6, 0.5, 0), f.at(3.8, 0.16, 0), 0.14, "wood", 0.5, 6)
    f.box(2.8, 2.94, 0.05, 0.2, -1.1, 1.1, "wood", 0.5)
    f.box(3.3, 3.44, 0.05, 0.2, -1.1, 1.1, "wood", 0.5)
    m.lathe(*[f.at(-3.7, 0, 0)[i] for i in (0, 2)], [(0.9, -0.05), (0.5, 0.3), (0, 0.35)], 7, "wood", 0.3)
    for w in (-0.9, 0.4, 0.9):
        p = [f.at(3.3 - k * 0.9, 0.06 + (0.12 if k == 0 else 0), w + math.sin(k * 1.3 + w) * 0.5) for k in range(6)]
        for a, b in zip(p, p[1:]):
            m.tube(a, b, 0.02, "rubber", 0.6, 3, caps=False)
    m.solid(-3.7, 3.7, 0, 0.45, -0.3, 0.3)


def bins():
    """Household rubbish: upright and brimming, or tipped over with its trail."""
    m = new("bin-full", edge=3)
    for x, t in ((-0.45, (0.26, 0.36, 0.3)), (0.45, (0.3, 0.32, 0.36))):
        m.lathe(x, 0, [(0.26, 0), (0.33, 0.85), (0.35, 0.9), (0.3, 0.9), (0, 0.85)], 9, "panel", t)
        m.lathe(x, 0.02, [(0.3, 0.84), (0.34, 1.05), (0.12, 1.25), (0, 1.27)], 7, "cloth", 0.18)
    m.lathe(0.1, 0.62, [(0.3, 0), (0.4, 0.22), (0.16, 0.55), (0, 0.6)], 7, "cloth", 0.2)
    m.lathe(-0.7, 0.6, [(0.24, 0), (0.32, 0.2), (0.1, 0.46), (0, 0.5)], 7, "cloth", (0.3, 0.34, 0.4))
    m.mark("rubbish", 0, 0.8, 2)
    m.solid(-0.8, 0.8, 0, 1, -0.35, 0.35)
    m = new("bin-over", edge=3)
    f = Frame(m, 0, 0, 0.4, 0.34, 0, 0)
    ring = [(math.cos(i / 9 * math.tau), math.sin(i / 9 * math.tau)) for i in range(9)]
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        f.quad([(-0.45, b * 0.26, a * 0.26), (-0.45, d * 0.26, c * 0.26), (0.45, d * 0.33, c * 0.33), (0.45, b * 0.33, a * 0.33)], "panel", (0.28, 0.34, 0.32), (0, 0, 0))
        f.quad([(-0.4, b * 0.24, a * 0.24), (-0.4, d * 0.24, c * 0.24), (0.45, d * 0.32, c * 0.32), (0.45, b * 0.32, a * 0.32)], "panel", 0.2, (0, b * 9, a * 9))
    for x, z, s, t in ((0.9, -0.2, 0.3, 0.2), (1.3, 0.3, 0.26, (0.32, 0.36, 0.42)), (1.0, 0.7, 0.2, 0.22)):
        m.lathe(x, z, [(s * 0.8, 0), (s, s * 0.6), (s * 0.4, s * 1.3), (0, s * 1.4)], 7, "cloth", t)
    m.mark("rubbish", 1.4, 0.1, 2.8)
    m.solid(-0.45, 0.6, 0, 0.6, -0.4, 0.4)


def debris():
    from town import rubble
    m = new("rubble-small", edge=3)
    rubble(m, 0, 0, 2.6, 2, 0.6, 3)
    m = new("rubble-big", edge=3)
    rubble(m, 0, 0, 5.5, 4.4, 1.9, 8)
    m = new("luggage", edge=3)
    r = random.Random(4)
    for x, z, w, h, t in ((-0.6, 0, 0.7, 0.45, (0.46, 0.28, 0.17)), (0.3, 0.3, 0.6, 0.2, (0.26, 0.34, 0.44)), (0.7, -0.5, 0.5, 0.6, (0.55, 0.2, 0.18))):
        m.box(x - w / 2, x + w / 2, 0, h, z - 0.16, z + 0.16, "cloth", t, ch=0.03)
        m.box(x - 0.08, x + 0.08, h, h + 0.05, z - 0.03, z + 0.03, "steel", 0.4)
    for i in range(6):
        x, z = r.uniform(-1.2, 1.4), r.uniform(-1, 1)
        m.box(x, x + 0.35, 0, 0.06, z, z + 0.28, "cloth", r.choice([(0.8, 0.78, 0.72), RED, (0.34, 0.42, 0.58), (0.7, 0.58, 0.3)]), ch=0.02)


def stands():
    """The dead market of the climb: stalls trampled when the crowd ran for the castle."""
    m = new("stall-dead", edge=3)
    f = Frame(m, 0, 0, 0.18, 0, 0, 0)
    for l, y in ((-2.2, 2.4), (2.2, 0.9)):
        for w in (-1.4, 1.4):
            m.tube(f.at(l, 0, w), f.at(l + (0.2 if l < 0 else 0.9), y, w), 0.08, "wood", 0.55)
    f.quad([(-2.6, 2.6, -1.8), (-2.6, 2.3, 1.8), (3.4, 0.5, 1.8), (3.4, 0.9, -1.8)], "awning", 0.75, (0, -9, 0))
    f.quad([(-2.6, 2.57, -1.8), (-2.6, 2.27, 1.8), (3.4, 0.47, 1.8), (3.4, 0.87, -1.8)], "awning", 0.45, (0, 9, 0))
    f.box(-1.9, 0.9, 0.0, 0.8, 0.6, 1.3, "wood", 0.7)
    f.box(1.2, 3.1, 0.0, 0.12, -0.6, 1.0, "wood", 0.6)
    m.mark("rubbish", 0, 2.4, 3)
    r = random.Random(9)
    for i in range(12):
        x, z = r.uniform(-2.6, 3), r.uniform(1.4, 3.2)
        m.lathe(x, z, [(0.05, 0.03), (0.1, 0.1), (0.05, 0.18), (0, 0.19)], 5, "cloth", r.choice([(0.6, 0.16, 0.1), (0.7, 0.45, 0.14), (0.3, 0.4, 0.16)]))
    m.solid(-2.4, 1.2, 0, 1.6, -1.3, 1.3)
    m = new("stall-burnt", edge=3)
    for x in (-2.2, 2.2):
        for z, h in ((-1.4, 2.6), (1.4, 1.5)):
            m.box(x - 0.08, x + 0.08, 0, h, z - 0.08, z + 0.08, "wood", 0.2)
    m.box(-2, 2, 0, 0.8, 0.7, 1.3, "wood", 0.18)
    m.box(-2.3, 2.3, 2.5, 2.62, -1.46, -1.34, "wood", 0.18, bottom=True)
    m.fire(0.6, 0.7, 1.0, 0.8)
    m.mark("soot", 0, 0, 6)
    m.solid(-2.2, 2.2, 0, 1, -1.4, 1.4)


def pyre():
    """Where they burned the dead before there were too many."""
    m = new("pyre", edge=3)
    r = random.Random(12)
    for i in range(7):
        a = i * 0.9
        m.tube((math.cos(a) * 1.5, 0.1, math.sin(a) * 1.5), (-math.cos(a) * 0.4, 0.9, -math.sin(a) * 0.4), 0.12, "wood", 0.2, 5)
    m.lathe(0, 0, [(1.7, 0), (1.2, 0.3), (0, 0.5)], 9, "rubber", 0.6)
    m.fire(0, 0.4, 0, 1.6)
    m.mark("soot", 0, 0, 7)
    for a in (0.6, 2.4, 4.4):
        m.body(math.cos(a) * 2.5, math.sin(a) * 2.5, a, 0 if a < 3 else 1)
    m.solid(-1.4, 1.4, 0, 1.0, -1.4, 1.4)


def build():
    colors = {"red": (0.62, 0.2, 0.17), "blue": (0.34, 0.42, 0.55), "cream": (0.8, 0.74, 0.6), "green": (0.3, 0.42, 0.34)}
    for name, tint, state, kind, roll in (
        ("wreck-red", colors["red"], "left", "sedan", 0), ("wreck-blue", colors["blue"], "crashed", "sedan", 0), ("wreck-cream", colors["cream"], "left", "sedan", 0), ("wreck-green", colors["green"], "crashed", "sedan", 0),
        ("wreck-burnt", BURNT, "burnt", "sedan", 0), ("wreck-van-burnt", BURNT, "burnt", "van", 0), ("wreck-taxi", (0.82, 0.62, 0.16), "left", "taxi", 0), ("wreck-police", (0.24, 0.27, 0.36), "crashed", "police", 0),
        ("wreck-van", (0.72, 0.72, 0.7), "left", "van", 0), ("wreck-ambulance", (0.88, 0.87, 0.84), "left", "ambulance", 0), ("wreck-pickup", (0.46, 0.34, 0.26), "whole", "pickup", 0),
        ("wreck-over", colors["cream"], "crashed", "sedan", math.pi),
    ):
        m = new(name, edge=2.5)
        f = Frame(m, 0, 0, 0, 1.5 if roll else 0, roll)
        car(m, f, tint, state, kind, solid=not roll, seed=len(name))
        if roll:
            m.solid(-2.2, 2.2, 0, 1.3, -0.95, 0.95)
            m.mark("shards", 0.6, 1.6, 2.4)
        elif state != "burnt":
            m.mark("shards", 1.2, 1.3, 2)
        if name == "wreck-van-burnt":
            m.fire(1.6, 0.9, 0, 0.9)
    m = new("wreck-fire", edge=2.5)
    car(m, Frame(m), BURNT, "burnt", seed=3)
    m.fire(1.3, 0.8, 0, 1.1)
    m.fire(-0.5, 0.8, 0.2, 0.7)
    m = new("bus", edge=3)
    bus(m, Frame(m), (0.7, 0.3, 0.2))
    m = new("bus-across", edge=3)
    bus(m, Frame(m, 0, 0, 0.32), (0.32, 0.44, 0.4))
    lamp_down()
    signs()
    poles()
    bins()
    debris()
    stands()
    pyre()
