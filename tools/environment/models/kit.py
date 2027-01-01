"""Shapes the buildings are made of, and what turns them into game models.

Coordinates are the map's: metres, x east, y up, z south; a building faces +z.
Every shape becomes triangles with texture coordinates in metres (one tile is
8 m), a tint, and a baked ambient occlusion. `solid=True` also records the box
that stops bodies and shots.
"""
import json
import math
import os

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

TILE = 8.0
MODELS = []

FONT = {
    "A": "01110 10001 11111 10001 10001", "P": "11110 10001 11110 10000 10000", "B": "11110 10001 11110 10001 11110", "C": "01111 10000 10000 10000 01111",
    "D": "11110 10001 10001 10001 11110", "E": "11111 10000 11110 10000 11111", "F": "11111 10000 11110 10000 10000",
    "G": "01111 10000 10011 10001 01111", "H": "10001 10001 11111 10001 10001", "I": "111 010 010 010 111",
    "L": "10000 10000 10000 10000 11111", "M": "10001 11011 10101 10001 10001", "N": "10001 11001 10101 10011 10001",
    "O": "01110 10001 10001 10001 01110", "Q": "01110 10001 10101 10010 01101", "R": "11110 10001 11110 10010 10001",
    "S": "01111 10000 01110 00001 11110", "T": "11111 00100 00100 00100 00100", "U": "10001 10001 10001 10001 01110",
    "V": "10001 10001 10001 01010 00100", "É": "11111 10000 11110 10000 11111", "Ô": "01110 10001 10001 10001 01110",
    "J": "00111 00010 00010 10010 01100", "K": "10001 10010 11100 10010 10001", "W": "10001 10001 10101 11011 10001", "X": "10001 01010 00100 01010 10001", "Y": "10001 01010 00100 00100 00100",
    "Z": "11111 00010 00100 01000 11111", "1": "010 110 010 010 111", "2": "11110 00001 01110 10000 11111", "3": "11110 00001 01110 00001 11110", "4": "10010 10010 11111 00010 00010", "+": "00100 00100 11111 00100 00100", "-": "000 000 111 000 000",
    " ": "00 00 00 00 00",
}
CROWN = "10010001001 11011011011 11111111111 11111111111 01111111110 00000000000 01111111110"
MARKS = ["pool", "smear", "splash", "hand", "soot", "puddle", "tyres", "cracks", "papers", "oil", "shards", "dirt", "cross", "arrow", "rubbish", "stripes"]
STAR = "0000100000 0001110000 1111111110 0111111100 0011111000 0111011100 0110001100"


def rgb(tint):
    return (tint, tint, tint) if isinstance(tint, (int, float)) else tint


class Model:
    def __init__(self, name, edge=4.0, reach=6.0, grounded=True):
        self.name, self.edge, self.reach, self.grounded = name, edge, reach, grounded
        self.tris = []
        self.boxes, self.lights, self.torches, self.banners = [], [], [], []
        self.panes, self.doors, self.gates, self.fires, self.marks, self.bodies = [], [], [], [], [], []
        self.shell = None
        MODELS.append(self)

    def inner(self):
        """The furniture: a model of its own, drawn only when the eye is near, shaded by the walls of this one."""
        m = Model(self.name + "~in", 3.0, self.reach, self.grounded)
        m.shell = self
        return m

    # Faces

    def face(self, points, mat, tint=1.0, uv=None, away=None):
        """A convex face. `away`: a point it must turn its back to."""
        p = [Vector(q) for q in points]
        if away is not None:
            n = sum((p[i].cross(p[(i + 1) % len(p)]) for i in range(len(p))), Vector())
            if n.dot(sum(p, Vector()) / len(p) - Vector(away)) < 0:
                p.reverse()
                uv = uv and uv[::-1]
        for i in range(1, len(p) - 1):
            self.tri(p[0], p[i], p[i + 1], mat, tint, uv and (uv[0], uv[i], uv[i + 1]))

    def tri(self, a, b, c, mat, tint=1.0, uv=None):
        n = (b - a).cross(c - a)
        if n.length < 1e-6:
            return
        if uv is None:
            uv = self.project((a, b, c), n.normalized())
        self.split((a, b, c), uv, mat, rgb(tint))

    @staticmethod
    def project(points, n):
        if abs(n.y) > 0.98:
            return [(p.x / TILE, -p.z / TILE) for p in points]
        # Along the wall, then up it: slopes keep the size of their texels.
        along = Vector((n.z, 0, -n.x)).normalized()
        up = n.cross(along)
        return [(p.dot(along) / TILE, p.dot(up) / TILE) for p in points]

    def split(self, p, uv, mat, tint):
        """Halves the longest side until no edge is too long: shading needs vertices."""
        sides = [(p[(i + 1) % 3] - p[i]).length_squared for i in range(3)]
        i = max(range(3), key=lambda k: round(sides[k], 4))
        if sides[i] <= self.edge ** 2:
            self.tris.append((p, uv, mat, tint))
            return
        j, k = (i + 1) % 3, (i + 2) % 3
        m = (p[i] + p[j]) / 2
        t = ((uv[i][0] + uv[j][0]) / 2, (uv[i][1] + uv[j][1]) / 2)
        self.split((p[i], m, p[k]), (uv[i], t, uv[k]), mat, tint)
        self.split((m, p[j], p[k]), (t, uv[j], uv[k]), mat, tint)

    # Solids

    def solid(self, x0, x1, y0, y1, z0, z1):
        self.boxes.append([round(v, 2) for v in (min(x0, x1), max(x0, x1), y0, y1, min(z0, z1), max(z0, z1))])

    def box(self, x0, x1, y0, y1, z0, z1, mat, tint=1.0, ch=0.0, solid=False, bottom=False):
        x0, x1, z0, z1 = min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1)
        if solid:
            self.solid(x0, x1, y0, y1, z0, z1)
        lo, hi = (x0, y0, z0), (x1, y1, z1)
        mid = [(a + b) / 2 for a, b in zip(lo, hi)]
        ch = min(ch, *[(b - a) / 2.5 for a, b in zip(lo, hi)])

        def at(axis, s):
            """Corner `s` of the box, on the face across `axis`."""
            return tuple((hi[i] if s[i] > 0 else lo[i]) - (0 if i == axis else s[i] * ch) for i in range(3))

        for a in range(3):
            b, c = (a + 1) % 3, (a + 2) % 3
            for s in (-1, 1):
                if a == 1 and s < 0 and not bottom:
                    continue
                corners = []
                for sb, sc in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    v = [0, 0, 0]
                    v[a], v[b], v[c] = s, sb, sc
                    corners.append(at(a, v))
                self.face(corners, mat, tint, away=mid)
            if ch <= 0:
                continue
            for sb in (-1, 1):
                for sc in (-1, 1):
                    v0, v1 = [0, 0, 0], [0, 0, 0]
                    v0[a], v1[a], v0[b], v1[b], v0[c], v1[c] = -1, 1, sb, sb, sc, sc
                    self.face([at(b, v0), at(b, v1), at(c, v1), at(c, v0)], mat, tint, away=mid)
        if ch > 0:
            for s in ((i, j, k) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)):
                self.face([at(0, s), at(1, s), at(2, s)], mat, tint, away=mid)

    def extrude(self, axis, a0, a1, outline, mat, tint=1.0, holes=(), side=None, caps=True):
        """A flat shape `(u, y)` made thick along `axis`: `z` (u is x) or `x` (u is z)."""
        at = (lambda u, y, d: (u, y, d)) if axis == "z" else (lambda u, y, d: (d, y, u))
        side = side or mat
        loops = [list(outline), *[list(h) for h in holes]]
        flat = [q for loop in loops for q in loop]
        if caps:
            for i, j, k in tessellate_polygon([[Vector((u, y, 0)) for u, y in loop] for loop in loops]):
                for d, away in ((a0, a1), (a1, a0)):
                    t = [at(*flat[v], d) for v in (i, j, k)]
                    c = [sum(q[m] for q in t) / 3 for m in range(3)]
                    c[2 if axis == "z" else 0] = away
                    self.face(t, mat, tint, away=c)
        for n, loop in enumerate(loops):
            area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(loop, loop[1:] + loop[:1]))
            for p, q in zip(loop, loop[1:] + loop[:1]):
                mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
                # Out of the shape, or into the hole.
                s = (1 if area > 0 else -1) * (1 if n == 0 else -1)
                back = at(mid[0] - (q[1] - p[1]) * s, mid[1] + (q[0] - p[0]) * s, (a0 + a1) / 2)
                self.face([at(*p, a0), at(*q, a0), at(*q, a1), at(*p, a1)], side, tint, away=back)

    def wall(self, axis, a0, a1, u0, u1, y0, y1, mat, tint=1.0, holes=(), solid=True, floor=0.0, side=None):
        """A wall and its openings `(u, y, width, height, arched)`; one that starts at the floor is a doorway."""
        shapes = []
        doors = []
        for u, y, w, h, arched in holes:
            shapes.append(arch(u, y, w, h) if arched else [(u - w / 2, y), (u + w / 2, y), (u + w / 2, y + h), (u - w / 2, y + h)])
            if y <= floor + 0.3:
                doors.append((u - w / 2, u + w / 2, y + h - (w * 0.25 if arched else 0)))
        self.extrude(axis, a0, a1, [(u0, y0), (u1, y0), (u1, y1), (u0, y1)], mat, tint, shapes, side)
        if not solid:
            return
        put = (lambda p, q, b, t: self.solid(p, q, b, t, a0, a1)) if axis == "z" else (lambda p, q, b, t: self.solid(a0, a1, b, t, p, q))
        at = u0
        for d0, d1, top in sorted(doors):
            put(at, d0, y0, y1)
            put(d0, d1, top, y1)
            at = d1
        put(at, u1, y0, y1)

    def lathe(self, cx, cz, profile, n, mat, tint=1.0, turn=0.5, mats=None):
        """A round shape of `n` sides from `(radius, y)` points, bottom to top."""
        def ring(r, y):
            return [(cx + math.cos((i + turn) / n * math.tau) * r, y, cz + math.sin((i + turn) / n * math.tau) * r) for i in range(n)]
        for k in range(len(profile) - 1):
            (r0, y0), (r1, y1) = profile[k], profile[k + 1]
            a, b = ring(r0, y0), ring(r1, y1)
            m = mats[k] if mats else mat
            for i in range(n):
                j = (i + 1) % n
                mid = (cx, (y0 + y1) / 2 - (r1 - r0) * (1 if y1 >= y0 else -1) * -0.0, cz)
                pts = [a[i], a[j], b[j], b[i]] if r1 > 1e-3 and r0 > 1e-3 else [a[i], a[j], b[i]] if r0 > 1e-3 else [a[i], b[j], b[i]]
                if abs(y1 - y0) < 1e-4:
                    mid = (cx, y0 - 1 if r1 < r0 else y0 + 1, cz)
                    self.face(pts, m, tint, away=(sum(p[0] for p in pts) / len(pts), mid[1], sum(p[2] for p in pts) / len(pts)))
                else:
                    self.face(pts, m, tint, away=mid)

    def tube(self, a, b, r, mat, tint=1.0, n=4, caps=True):
        """A bar between two points."""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        u = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized()
        v = d.cross(u)
        ring = [(u * math.cos((i + 0.5) / n * math.tau) + v * math.sin((i + 0.5) / n * math.tau)) * r for i in range(n)]
        for i in range(n):
            self.face([a + ring[i], a + ring[(i + 1) % n], b + ring[(i + 1) % n], b + ring[i]], mat, tint, away=(a + b) / 2)
        if not caps:
            return
        self.face([b + q for q in ring], mat, tint, away=a)
        self.face([a + q for q in ring], mat, tint, away=b)

    # Roofs

    def gable(self, x0, x1, z0, z1, y, h, mat="roof", tint=1.0, axis="x", over=0.6, thick=0.35, ends=None):
        """Two slopes; `axis` is the way the ridge runs. `ends` closes the gables with a wall material."""
        a0, a1, u0, u1 = (x0, x1, z0, z1) if axis == "x" else (z0, z1, x0, x1)
        m = (u0 + u1) / 2
        s = h / (m - u0)
        o = [(u0 - over, y - over * s), (m, y + h), (u1 + over, y - over * s), (u1 + over, y - over * s + thick), (m, y + h + thick * 1.25), (u0 - over, y - over * s + thick)]
        self.extrude(axis, a0 - over, a1 + over, o, mat, tint)
        if ends:
            for e in ((a0, a0 + 0.4), (a1 - 0.4, a1)):
                self.extrude(axis, *e, [(u0, y), (u1, y), (m, y + h)], ends, tint)

    def spire(self, x0, x1, z0, z1, y, h, mat="roof", tint=1.0, over=0.7):
        """Four slopes to a point, flared at the foot."""
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        rings = []
        for o, dy in ((over, 0), (over * 0.1 - 0.12 * (x1 - x0), h * 0.22)):
            rings.append([(x0 - o, y + dy, z0 - o), (x1 + o, y + dy, z0 - o), (x1 + o, y + dy, z1 + o), (x0 - o, y + dy, z1 + o)])
        for i in range(4):
            j = (i + 1) % 4
            self.face([rings[0][i], rings[0][j], rings[1][j], rings[1][i]], mat, tint, away=(cx, y, cz))
            self.face([rings[1][i], rings[1][j], (cx, y + h, cz)], mat, tint, away=(cx, y, cz))
        self.face(rings[0], "wood", 0.5, away=(cx, y + h, cz))

    def battlements(self, x0, x1, z0, z1, y, mat="trim", size=1.4, h=1.5, d=0.7, tint=1.0):
        ch = 0.12 if size < 1.6 else 0.0
        for a0, a1, fixed, along_x in ((x0, x1, z0, True), (x0, x1, z1 - d, True), (z0 + d, z1 - d, x0, False), (z0 + d, z1 - d, x1 - d, False)):
            n = max(1, round((a1 - a0) / (size * 1.8)))
            gap = (a1 - a0 - n * size) / max(1, n - 1) if n > 1 else 0
            for i in range(n):
                p = a0 + i * (size + gap)
                if along_x:
                    self.box(p, p + size, y, y + h, fixed, fixed + d, mat, tint, ch=ch)
                else:
                    self.box(fixed, fixed + d, y, y + h, p, p + size, mat, tint, ch=ch)

    # Marks

    def on(self, facing, x, z):
        return Side(self, facing, x, z)

    def light(self, x, y, z, radius, power=1.0, halo=0.0, flicker=0):
        self.lights.append([round(v, 2) for v in (x, y, z, radius, power, halo, flicker)])

    def fire(self, x, y, z, size=1.0):
        self.fires.append([round(v, 2) for v in (x, y, z, size)])
        self.light(x, y + size, z, 9 + size * 5, 1.1, 0, 1)

    def mark(self, kind, x, z, w=2.0, d=None, yaw=0.0, y=0.05):
        """A stain on the floor: a cell of the atlas of marks."""
        self.marks.append([MARKS.index(kind), *[round(v, 2) for v in (x, y, z, w, d or w, yaw)], 0])

    def body(self, x, z, yaw=0.0, pose=0, y=0.05):
        """One of the dead (pose 0 on the back, 1 on the front)."""
        self.bodies.append([round(x, 2), y, round(z, 2), round(yaw, 2), pose])

    # Output

    def finish(self, materials):
        points, faces, index = [], [], {}
        for p, _, _, _ in self.tris:
            f = []
            for q in p:
                key = (round(q.x, 3), round(q.y, 3), round(q.z, 3))
                if key not in index:
                    index[key] = len(points)
                    points.append(q)
                f.append(index[key])
            faces.append(f)
        solid = (points, faces)
        if self.shell:
            walls = [q for t in self.shell.tris for q in t[0]]
            n = len(points)
            solid = (points + walls, faces + [[n + i, n + i + 1, n + i + 2] for i in range(0, len(walls), 3)])
        tree = BVHTree.FromPolygons(*solid)
        # Fibonacci points on a half sphere.
        rays = []
        for i in range(18):
            y = 1 - (i + 0.5) / 18 * 0.92
            a = i * 2.39996
            r = math.sqrt(1 - y * y)
            rays.append((math.cos(a) * r, y, math.sin(a) * r))
        cache = {}

        def light(p, n, centre):
            key = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key in cache:
                return cache[key]
            u = n.cross(Vector((0.3, 0.9, 0.2)) if abs(n.y) < 0.8 else Vector((1, 0, 0.1))).normalized()
            v = n.cross(u)
            o = p + (centre - p) * 0.08 + n * 0.04
            seen = 0.0
            for a, b, c in rays:
                d = u * a + n * b + v * c
                reach = self.reach
                hit = tree.ray_cast(o, d, reach)[3]
                if self.grounded and d.y < -0.01:
                    under = max(0.0, o.y) / -d.y
                    hit = min(hit if hit is not None else reach, under)
                seen += 1.0 if hit is None else min(1.0, hit / reach) ** 0.7
            cache[key] = seen / len(rays)
            return cache[key]

        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([(p.x, -p.z, p.y) for p in points], [], faces)
        uvs = mesh.uv_layers.new(name="uv")
        colors = mesh.color_attributes.new(name="shade", type="FLOAT_COLOR", domain="CORNER")
        names = sorted({t[2] for t in self.tris})
        for n in names:
            mesh.materials.append(materials(n))
        flat_uv, flat_color, slots = [], [], []
        for p, uv, mat, tint in self.tris:
            n = (p[1] - p[0]).cross(p[2] - p[0]).normalized()
            c = (p[0] + p[1] + p[2]) / 3
            for q, t in zip(p, uv):
                k = 0.26 + 0.74 * light(q, n, c)
                flat_uv.extend(t)
                flat_color.extend((min(1, tint[0] * k), min(1, tint[1] * k), min(1, tint[2] * k), 1))
            slots.append(names.index(mat))
        # The mesh drops nothing: one polygon per triangle, in order.
        assert len(mesh.polygons) == len(self.tris)
        uvs.data.foreach_set("uv", flat_uv)
        colors.data.foreach_set("color", flat_color)
        mesh.polygons.foreach_set("material_index", slots)
        mesh.color_attributes.active_color = colors
        thing = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(thing)

        return thing


class Side:
    """One side of a building: `u` to the right seen from outside, `y` up, `d` out."""
    TURN = {"s": 0, "e": 1, "n": 2, "w": 3}

    def __init__(self, model, facing, x, z):
        self.m, self.x, self.z, self.turn = model, x, z, self.TURN[facing]
        self.right = ((1, 0), (0, -1), (-1, 0), (0, 1))[self.turn]
        self.out = ((0, 1), (1, 0), (0, -1), (-1, 0))[self.turn]

    def at(self, u, y, d):
        return (self.x + self.right[0] * u + self.out[0] * d, y, self.z + self.right[1] * u + self.out[1] * d)

    def box(self, u0, u1, y0, y1, d0, d1, mat, tint=1.0, **k):
        a, b = self.at(u0, y0, d0), self.at(u1, y1, d1)
        self.m.box(a[0], b[0], y0, y1, a[2], b[2], mat, tint, **k)

    def quad(self, u0, u1, y0, y1, d, mat, tint=1.0, uv=None):
        self.m.face([self.at(u0, y0, d), self.at(u1, y0, d), self.at(u1, y1, d), self.at(u0, y1, d)], mat, tint, uv)

    def back(self, u0, u1, y0, y1, d, mat, tint=1.0):
        """The same face seen from the other side: the inside of a wall."""
        self.m.face([self.at(u1, y0, d), self.at(u0, y0, d), self.at(u0, y1, d), self.at(u1, y1, d)], mat, tint)

    def mark(self, kind, u, y, w=2.0, h=None, d=0.02):
        """A stain on the wall, centred."""
        self.m.marks.append([MARKS.index(kind), *[round(v, 2) for v in (*self.at(u, y, d), w, h or w)], self.turn, 1])

    def cell(self, u, y, w, h, d, mat, col, row, cols=4, rows=4):
        """A picture of an atlas, whole."""
        a, b, c, e = col / cols, (col + 1) / cols, 1 - (row + 1) / rows, 1 - row / rows
        self.quad(u - w / 2, u + w / 2, y, y + h, d, mat, 1.0, [(a, c), (b, c), (b, e), (a, e)])

    def window(self, u, y, w=1.5, h=1.7, kind=0, frame="trim", tint=0.8):
        """`kind` 0 to 7 is lit, 8 to 15 is dark."""
        self.cell(u, y, w, h, 0.03, "window", kind % 4, kind // 4)
        self.box(u - w / 2 - 0.16, u + w / 2 + 0.16, y - 0.2, y, 0, 0.24, frame, tint, bottom=True)
        self.box(u - w / 2 - 0.12, u + w / 2 + 0.12, y + h, y + h + 0.18, 0, 0.16, frame, tint, bottom=True)
        for s in (-1, 1):
            self.box(u + s * w / 2, u + s * (w / 2 + 0.12), y, y + h, 0, 0.12, frame, tint)

    def door(self, u, w=1.6, h=2.5, y=0.0, mat="wood", tint=0.7, frame="trim"):
        self.box(u - w / 2, u + w / 2, y, y + h, 0, 0.1, mat, tint)
        for s in (-1, 1):
            self.box(u + s * w / 2, u + s * (w / 2 + 0.22), y, y + h + 0.22, 0, 0.26, frame, 0.8)
        self.box(u - w / 2, u + w / 2, y + h, y + h + 0.22, 0, 0.26, frame, 0.8, bottom=True)
        self.box(u + w / 2 - 0.3, u + w / 2 - 0.16, y + h * 0.42, y + h * 0.5, 0.1, 0.2, "gold")

    def awning(self, u, w, y, reach, drop=0.9, mat="awning", tint=1.0, posts=False):
        a, b = [(u - w / 2, y, 0), (u + w / 2, y, 0)], [(u + w / 2, y - drop, reach), (u - w / 2, y - drop, reach)]
        t = w / TILE
        uv = [(0, reach / TILE), (t, reach / TILE), (t, 0), (0, 0)]
        for lift, flip in ((0.05, False), (0.0, True)):
            p = [self.at(q[0], q[1] + lift, q[2]) for q in a + b]
            self.m.face(p[::-1] if flip else p, mat, tint, uv[::-1] if flip else uv, away=self.at(u, y - 50 if not flip else y + 50, reach / 2))
        n = round(w / 0.8)
        for i in range(n):
            u0 = u - w / 2 + i * w / n
            for flip in (False, True):
                p = [self.at(u0, y - drop - 0.32, reach), self.at(u0 + w / n, y - drop - 0.32, reach), self.at(u0 + w / n, y - drop + 0.05, reach), self.at(u0, y - drop + 0.05, reach)]
                q = [(i * w / n / TILE, 0), ((i + 1) * w / n / TILE, 0), ((i + 1) * w / n / TILE, 0.05), (i * w / n / TILE, 0.05)]
                self.m.face(p[::-1] if flip else p, mat, tint, q[::-1] if flip else q)
        if posts:
            for s in (-1, 1):
                self.box(u + s * (w / 2 - 0.1) - 0.07, u + s * (w / 2 - 0.1) + 0.07, 0, y - drop, reach - 0.2, reach - 0.06, "wood", 0.7)

    def drawing(self, rows, u, y, px, mat="gold", tint=1.0, d=0.0, thick=0.18):
        """Pixels in relief, centred on `u`, standing on `y`; runs of a row are one bar."""
        rows = rows.split()
        w = len(rows[0])
        for r, row in enumerate(rows):
            c = 0
            while c < w:
                if row[c] != "1":
                    c += 1
                    continue
                e = c
                while e < w and row[e] == "1":
                    e += 1
                y0 = y + (len(rows) - 1 - r) * px
                self.box(u + (c - w / 2) * px, u + (e - w / 2) * px, y0, y0 + px, d, d + thick, mat, tint, bottom=True)
                c = e

    def text(self, words, u, y, px, mat="gold", tint=1.0, d=0.0):
        rows = ["0".join(FONT[c].split()[r] for c in words) for r in range(5)]
        self.drawing(" ".join(rows), u, y, px, mat, tint, d)
        w = len(rows[0])
        c = 0
        for letter in words:
            n = len(FONT[letter].split()[0])
            for a, b, v in {"É": ((2, 4, 5.5),), "Ô": ((1, 2, 5.4), (2, 3, 6), (3, 4, 5.4))}.get(letter, ()):
                self.box(u + (c + a - w / 2) * px, u + (c + b - w / 2) * px, y + v * px, y + (v + 0.8) * px, d, d + 0.18, mat, tint, bottom=True)
            c += n + 1

    def torch(self, u, y, d=0.0, radius=13, power=1.0, halo=2.6):
        x, _, z = self.at(u, y, d)
        self.m.torches.append([round(x, 2), round(y, 2), round(z, 2), self.turn])
        x, _, z = self.at(u, y, d + 1.1)
        self.m.light(x, y + 0.9, z, radius, power, halo)

    def banner(self, u, y, d=0.1, scale=1.0):
        """`y` is the rod; a banner of scale 1 is 3.6 m by 9 m."""
        x, _, z = self.at(u, y, d)
        self.m.banners.append([round(x, 2), round(y, 2), round(z, 2), self.turn, scale])


def arch(u, y, w, h, n=8):
    """A pointed arch, counter-clockwise from its lower left corner."""
    r = w / 2
    spring = y + h - w * 0.8
    right = []
    for i in range(n + 1):
        # A quarter of a flattened circle, sharper than a round arch.
        a = i / n * math.pi / 2
        right.append((u + r * math.cos(a) ** 0.8 if i < n else u, spring + (y + h - spring) * math.sin(a) ** 1.12))
    left = [(2 * u - x, v) for x, v in right[-2::-1]]
    return [(u - r, y), (u + r, y), *right, *left]


def material(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


def export(root, part):
    """One GLB for the drawing and one JSON for the map, per part of the map."""
    for thing in list(bpy.data.objects):
        bpy.data.objects.remove(thing)
    data = {}
    for m in MODELS:
        m.finish(material)
        data[m.name] = {k: getattr(m, k) for k in ("boxes", "lights", "torches", "banners", "panes", "doors", "gates", "fires", "marks", "bodies") if k == "boxes" or getattr(m, k)}
        print(f"MODEL {m.name:16} {len(m.tris):6} triangles {len(m.boxes):4} boxes", flush=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(root, f"public/assets/models/royaume/{part}.glb"), export_format="GLB", export_normals=False,
        export_materials="EXPORT", export_vertex_color="ACTIVE", export_animations=False, export_yup=True,
    )
    with open(os.path.join(root, f"src/game/world/royaume/models/{part}.json"), "w", encoding="utf8", newline="\n") as f:
        f.write("{\n" + ",\n".join(f'  "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in data.items()) + "\n}\n")
