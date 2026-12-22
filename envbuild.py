"""Scripted Blockbench (.bbmodel) builder for the Pixel Siege environment library.

Packs the project texture library into one atlas, emits a Blockbench project
and audits the cubes (overlaps, coplanar faces, connected components).
"""
import base64
import hashlib
import io
import json
import math
import os
import uuid

import numpy as np
from PIL import Image

REPO = '/root/repos/Steellgold/pixel-siege'
LIB = os.path.join(REPO, 'public/assets/textures')
MAT = {
    'RENDER': '02-concrete-masonry/wall-render',
    'CONCRETE': '02-concrete-masonry/weathered-concrete',
    'LIGHT_CONCRETE': '02-concrete-masonry/light-concrete',
    'GREY_CONCRETE': '02-concrete-masonry/grey-concrete',
    'RAW_CONCRETE': '02-concrete-masonry/raw-concrete',
    'OLD_STONE': '02-concrete-masonry/old-stone',
    'DRESSED_STONE': '02-concrete-masonry/dressed-stone',
    'BRICK': '02-concrete-masonry/red-brick',
    'OLD_BRICK': '02-concrete-masonry/old-brick',
    'PLASTER': '02-concrete-masonry/plaster',
    'ZINC': '04-metals/zinc',
    'IRON': '04-metals/iron',
    'BRASS': '04-metals/brass',
    'ALUMINIUM': '04-metals/aluminium',
    'BRUSHED_ALUMINIUM': '04-metals/brushed-aluminium',
    'PAINTED_STEEL': '04-metals/painted-steel',
    'DARK_STEEL': '04-metals/dark-steel',
    'SHEET_METAL': '04-metals/sheet-metal',
    'CORRUGATED': '04-metals/corrugated-sheet',
    'RUSTED_STEEL': '04-metals/rusted-steel',
    'WOOD_VARNISH': '03-wood/varnished-wood',
    'WOOD_PAINT': '03-wood/painted-wood',
    'WOOD_LIGHT': '03-wood/light-wood',
    'WOOD_DARK': '03-wood/dark-wood',
    'WOOD_RAW': '03-wood/raw-wood',
    'WOOD_WEATHERED': '03-wood/weathered-wood',
    'PLYWOOD': '03-wood/plywood',
    'GLASS': '07-soft-textiles/glossy-plastic',
    'RUBBER': '07-soft-textiles/rubber',
    'PLASTIC': '07-soft-textiles/matte-plastic',
    'RIGID_PLASTIC': '07-soft-textiles/rigid-plastic',
    'CANVAS': '07-soft-textiles/military-canvas',
    'TARP': '07-soft-textiles/military-tarp',
    'FABRIC_BEIGE': '07-soft-textiles/beige-fabric',
    'INTERIOR_WALL': '09-interior/white-wall-paint',
    'PARQUET': '09-interior/light-parquet',
    'LINO': '09-interior/linoleum',
    'CARPET': '09-interior/carpet',
    'FOLIAGE': '06-vegetation/dark-green-foliage',
    'FOLIAGE_LIGHT': '06-vegetation/light-green-foliage',
    'GRASS': '06-vegetation/short-grass',
    'SOIL': '01-terrain/natural-soil',
    'FIBREGLASS': '08-industrial/fibreglass',
    'COMPOSITE': '08-industrial/composite-material',
    'IND_PLASTIC': '08-industrial/industrial-plastic',
    'IND_RUBBER': '08-industrial/industrial-rubber',
    'IND_PAINT': '08-industrial/industrial-paint',
    'GALVANISED': '08-industrial/galvanised-coating',
    'FIREPROOF': '08-industrial/fireproof-coating',
    'SIGN_GREEN': '11-signage-decoration/labels',
    'GLOW': '14-emissive-effects/illuminated-signs',
}

TEX = {}
for _k, _v in MAT.items():
    _p = os.path.join(LIB, _v + '.png')
    if not os.path.exists(_p):
        print('missing texture', _k, _p)
        continue
    TEX[_k] = Image.open(_p).convert('RGBA')


class Builder:
    def __init__(self, slug, subject):
        self.slug = slug
        self.subject = subject
        self.cubes = []
        self.groups = []

    def group(self, name):
        if name not in self.groups:
            self.groups.append(name)
        return name

    def box(self, name, group, x1, y1, z1, x2, y2, z2, mat, rot=None, origin=None,
            faces=None, skip=()):
        if x2 < x1:
            x1, x2 = x2, x1
        if y2 < y1:
            y1, y2 = y2, y1
        if z2 < z1:
            z1, z2 = z2, z1
        self.group(group)
        if faces is None:
            faces = ('north', 'south', 'east', 'west', 'up', 'down')
        faces = [f for f in faces if f not in skip]
        self.cubes.append({
            'name': name, 'group': group,
            'from': [round(x1, 4), round(y1, 4), round(z1, 4)],
            'to': [round(x2, 4), round(y2, 4), round(z2, 4)],
            'origin': [round(v, 4) for v in (origin or ((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2))],
            'rot': [round(v, 4) for v in rot] if rot else None,
            'mat': mat, 'faces': faces,
        })
        return self.cubes[-1]


def face_dims(frm, to, face):
    w = abs(to[0] - frm[0])
    h = abs(to[1] - frm[1])
    d = abs(to[2] - frm[2])
    if face in ('north', 'south'):
        return max(1, int(math.ceil(w - 1e-6))), max(1, int(math.ceil(h - 1e-6)))
    if face in ('east', 'west'):
        return max(1, int(math.ceil(d - 1e-6))), max(1, int(math.ceil(h - 1e-6)))
    return max(1, int(math.ceil(w - 1e-6))), max(1, int(math.ceil(d - 1e-6)))


def pack(slots, width, height):
    mats = {k[0] for k in slots}
    xs = {m: 0 for m in mats}
    ys = {m: 0 for m in mats}
    shelf_h = {m: 0 for m in mats}
    placed = {}
    for key in slots:
        mat, w, h = key
        if w > width:
            return None
        x = xs[mat]
        if x + w > width:
            xs[mat] = 0
            ys[mat] += shelf_h[mat]
            shelf_h[mat] = 0
            x = 0
        y = ys[mat]
        if y + h > height:
            return None
        placed[key] = (x, y)
        xs[mat] = x + w
        shelf_h[mat] = max(shelf_h[mat], h)
    used = sum(w * h for (m, w, h) in slots)
    return placed, used


def make_atlas(builder):
    keys = []
    seen = set()
    for c in builder.cubes:
        for f in c['faces']:
            w, h = face_dims(c['from'], c['to'], f)
            k = (c['mat'], w, h)
            if k not in seen:
                seen.add(k)
                keys.append(k)
    order = sorted(keys, key=lambda k: (k[0], -k[2], -k[1]))
    for size in (512, 1024, 2048):
        res = pack(order, size, size)
        if res:
            break
    if not res:
        raise SystemExit('atlas full')
    placed, used = res
    atlas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for (mat, w, h) in order:
        x, y = placed[(mat, w, h)]
        src = TEX[mat]
        sw, sh = src.size
        seed = int(hashlib.md5(('%s-%d-%d' % (mat, w, h)).encode()).hexdigest()[:8], 16)
        ox = seed % sw
        oy = (seed >> 8) % sh
        arr = np.asarray(src)
        ys = (np.arange(h) + oy) % sh
        xs = (np.arange(w) + ox) % sw
        patch = arr[np.ix_(ys, xs)]
        atlas.paste(Image.fromarray(patch, 'RGBA'), (x, y))
    return atlas, placed, size, used


def rot_matrix(rot):
    rx, ry, rz = [math.radians(v) for v in rot]
    cz, sz = math.cos(rz), math.sin(rz)
    cy, sy = math.cos(ry), math.sin(ry)
    cx, sx = math.cos(rx), math.sin(rx)
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    return Rx @ Ry @ Rz


def obb(cube):
    frm = np.array(cube['from'], float)
    to = np.array(cube['to'], float)
    mid = (frm + to) / 2
    half = (to - frm) / 2
    if not cube['rot'] or not any(cube['rot']):
        return mid, np.eye(3), half
    origin = np.array(cube['origin'], float)
    R = rot_matrix(cube['rot'])
    centre = origin + R @ (mid - origin)
    return centre, R, half


def aabb(cube):
    c, R, h = obb(cube)
    ext = np.abs(R) @ h
    return c - ext, c + ext


def sat_depth(a, b):
    ca, Ra, ha = a
    cb, Rb, hb = b
    d = cb - ca
    axes = [Ra[:, i] for i in range(3)] + [Rb[:, i] for i in range(3)]
    for i in range(3):
        for j in range(3):
            ax = np.cross(Ra[:, i], Rb[:, j])
            n = np.linalg.norm(ax)
            if n > 1e-6:
                axes.append(ax / n)
    best = 1e9
    for ax in axes:
        ra = sum(abs(np.dot(ax, Ra[:, i])) * ha[i] for i in range(3))
        rb = sum(abs(np.dot(ax, Rb[:, i])) * hb[i] for i in range(3))
        dist = abs(np.dot(ax, d))
        depth = ra + rb - dist
        if depth <= 0.02:
            return 0.0
        best = min(best, depth)
    return best


def audit(cubes, verbose=True):
    obs = [obb(c) for c in cubes]
    boxes = [aabb(c) for c in cubes]
    n = len(cubes)
    overlaps = []
    for i in range(n):
        for j in range(i + 1, n):
            a0, a1 = boxes[i]
            b0, b1 = boxes[j]
            if np.any(a1 - b0 <= 0.02) or np.any(b1 - a0 <= 0.02):
                continue
            depth = sat_depth(obs[i], obs[j])
            if depth > 0.05:
                overlaps.append((cubes[i]['name'], cubes[j]['name'], round(depth, 2)))
    # connected components (touching AABBs)
    parent = list(range(n))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for i in range(n):
        for j in range(i + 1, n):
            a0, a1 = boxes[i]
            b0, b1 = boxes[j]
            if np.all(a1 + 0.05 >= b0) and np.all(b1 + 0.05 >= a0):
                ra, rb = find(i), find(j)
                if ra != rb:
                    parent[ra] = rb
    comps = len({find(i) for i in range(n)})
    # coplanar faces (axis aligned cubes only)
    planes = {}
    coplanar = []
    for c in cubes:
        if c['rot'] and any(c['rot']):
            continue
        frm, to = c['from'], c['to']
        fa = {'north': ('z', frm[2], -1), 'south': ('z', to[2], 1),
              'east': ('x', to[0], 1), 'west': ('x', frm[0], -1),
              'up': ('y', to[1], 1), 'down': ('y', frm[1], -1)}
        for f in c['faces']:
            ax, pos, sign = fa[f]
            if ax == 'x':
                r = (frm[1], to[1], frm[2], to[2])
            elif ax == 'y':
                r = (frm[0], to[0], frm[2], to[2])
            else:
                r = (frm[0], to[0], frm[1], to[1])
            planes.setdefault((ax, sign, round(pos, 2)), []).append((c['name'], r))
    for key, items in planes.items():
        for i in range(len(items)):
            for j in range(i + 1, len(items)):
                n1, r1 = items[i]
                n2, r2 = items[j]
                ow = min(r1[1], r2[1]) - max(r1[0], r2[0])
                oh = min(r1[3], r2[3]) - max(r1[2], r2[2])
                if ow > 0.1 and oh > 0.1:
                    coplanar.append((key, n1, n2, round(ow * oh, 1)))
    if verbose:
        print('cubes=%d overlaps=%d coplanar=%d components=%d' % (n, len(overlaps), len(coplanar), comps))
        for o in overlaps[:25]:
            print('  OVERLAP', o)
        for o in coplanar[:25]:
            print('  COPLANAR', o)
    return overlaps, coplanar, comps


def write_model(builder, atlas, placed, size, outdir='/root/out'):
    os.makedirs(outdir, exist_ok=True)
    slug = builder.slug
    ns = uuid.UUID('6ba7b810-9dad-11d1-80b4-00c04fd430c8')
    group_uuids = {g: str(uuid.uuid5(ns, slug + ':group:' + g)) for g in builder.groups}
    elements = []
    children = {g: [] for g in builder.groups}
    for i, c in enumerate(builder.cubes):
        eu = str(uuid.uuid5(ns, '%s:elem:%d:%s' % (slug, i, c['name'])))
        children[c['group']].append(eu)
        faces = {}
        for f in c['faces']:
            w, h = face_dims(c['from'], c['to'], f)
            x, y = placed[(c['mat'], w, h)]
            faces[f] = {'uv': [x, y, x + w, y + h], 'texture': 0}
        el = {
            'name': c['name'], 'box_uv': False, 'render_order': 'default',
            'locked': False, 'export': True, 'scope': 0, 'allow_mirror_modeling': True,
            'from': c['from'], 'to': c['to'], 'autouv': 1, 'color': 0,
            'origin': c['origin'], 'faces': faces, 'type': 'cube', 'uuid': eu,
        }
        if c['rot']:
            el['rotation'] = c['rot']
        elements.append(el)
    groups = [{
        'name': g, 'uuid': group_uuids[g], 'export': True, 'locked': False, 'scope': 0,
        'selected': False, 'visibility': True,
        '_static': {'properties': {}, 'temp_data': {}},
        'origin': [0, 0, 0], 'rotation': [0, 0, 0], 'color': 0, 'children': [],
        'reset': False, 'shade': True, 'mirror_uv': False, 'autouv': 0,
        'isOpen': False, 'primary_selected': False,
    } for g in builder.groups]
    outliner = [{'uuid': group_uuids[g], 'isOpen': False, 'children': children[g]} for g in builder.groups]
    buf = io.BytesIO()
    atlas.save(buf, 'PNG')
    png = buf.getvalue()
    tex = {
        'name': slug, 'path': '', 'folder': '', 'namespace': '', 'id': '0', 'group': '',
        'scope': 0, 'width': size, 'height': size, 'uv_width': size, 'uv_height': size,
        'particle': False, 'use_as_default': False, 'layers_enabled': False,
        'sync_to_project': '', 'file_format': 'png', 'render_mode': 'default',
        'render_sides': 'auto', 'wrap_mode': 'limited', 'pbr_channel': 'color', 'fps': 7,
        'force_translucent': False, 'frame_time': 1, 'frame_order_type': 'loop',
        'frame_order': '', 'frame_interpolate': False, 'visible': True, 'internal': True,
        'saved': False, 'uuid': str(uuid.uuid5(ns, slug + ':texture')),
        'source': 'data:image/png;base64,' + base64.b64encode(png).decode(),
    }
    project = {
        'meta': {'format_version': '5.0', 'model_format': 'free', 'box_uv': False},
        'name': builder.subject, 'model_identifier': slug, 'visible_box': [1, 1, 0],
        'variable_placeholders': '', 'multi_file_ruleset': '',
        'variable_placeholder_buttons': [], 'timeline_setups': [],
        'unhandled_root_fields': {}, 'resolution': {'width': size, 'height': size},
        'elements': elements, 'groups': groups, 'outliner': outliner, 'textures': [tex],
    }
    bbpath = os.path.join(outdir, slug + '.bbmodel')
    with open(bbpath, 'w') as fh:
        json.dump(project, fh)
    pngpath = os.path.join(outdir, slug + '.png')
    atlas.save(pngpath)
    return bbpath, pngpath


def build(builder, outdir='/root/out', check=True):
    overlaps, coplanar, comps = audit(builder.cubes)
    atlas, placed, size, used = make_atlas(builder)
    print('atlas %dx%d used %.1f%% (%d slots)' % (size, size, 100.0 * used / (size * size), len(placed)))
    bb, png = write_model(builder, atlas, placed, size, outdir)
    print('wrote', bb, png)
    return bb, png


def wall_rects(a1, a2, y0, y1, openings):
    """Rectangles covering [a1,a2]x[y0,y1] minus openings (o0,o1,yb,yt)."""
    cuts = {a1, a2}
    for (o0, o1, yb, yt) in openings:
        for v in (o0, o1):
            if a1 < v < a2:
                cuts.add(v)
    cuts = sorted(cuts)
    out = []
    for i in range(len(cuts) - 1):
        xa, xb = cuts[i], cuts[i + 1]
        if xb - xa < 1e-6:
            continue
        mid = (xa + xb) / 2
        cut = []
        for (o0, o1, yb, yt) in openings:
            if o0 <= mid <= o1:
                cut.append((max(y0, yb), min(y1, yt)))
        cut.sort()
        cur = y0
        for (ca, cb) in cut:
            if cb <= cur:
                continue
            if ca > cur + 1e-6:
                out.append((xa, xb, cur, min(ca, y1)))
            cur = max(cur, cb)
            if cur >= y1:
                break
        if cur < y1 - 1e-6:
            out.append((xa, xb, cur, y1))
    return out


def wall_run(b, group, prefix, axis, a1, a2, c1, c2, y0, y1, openings, mat, skip=()):
    """axis 'x': wall runs along x, thickness c1..c2 is z. axis 'z': runs along z, c is x."""
    rects = wall_rects(a1, a2, y0, y1, openings or [])
    for i, (xa, xb, ya, yb) in enumerate(rects):
        if axis == 'x':
            b.box('%s_%d' % (prefix, i), group, xa, ya, c1, xb, yb, c2, mat, skip=skip)
        else:
            b.box('%s_%d' % (prefix, i), group, c1, ya, xa, c2, yb, xb, mat, skip=skip)
    return len(rects)
