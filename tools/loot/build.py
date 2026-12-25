"""Builds the loot containers and items: for each model, the Blockbench source,
the GLB the game loads and a 256 px preview. 1 unit = 1 m, faces -Z.

Usage: python3 tools/loot/build.py
"""

import base64
import io
import json
import math
import os
import struct
import uuid

from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '../../public/assets/models/loot')

# A box: (x, y, z) of its lower corner, (w, h, d), colour. Centimetres.
def box(x, y, z, w, h, d, colour):
    return ((x, y, z), (x + w, y + h, z + d), colour)


# Six shapes of container: width, height of the base, depth, height of the lid,
# steps of a vaulted lid.
SHAPES = {
    'chest': (100, 42, 70, 16, 1),
    'trunk': (110, 34, 66, 24, 3),
    'footlocker': (130, 28, 56, 10, 1),
    'crate': (84, 56, 80, 10, 1),
    'strongbox': (74, 60, 60, 12, 1),
    'case': (118, 22, 76, 14, 2),
}

# Three colourways of each place: body, trim, lock.
PALETTES = {
    'home': (('#9a6a34', '#4a4a50', '#e8c040'), ('#7c4a3a', '#d8b884', '#c8c8c0'),
             ('#4a6a8a', '#e8e0cc', '#e8c040')),
    'farm': (('#a87838', '#6a4420', '#8a9098'), ('#8a3a28', '#e0d0b0', '#3a2a1a'),
             ('#5a7a3a', '#6a4420', '#d8c878')),
    'military': (('#55613a', '#2c3020', '#c8c8c0'), ('#a8956a', '#4a4030', '#d8d0b0'),
                 ('#343a40', '#181c20', '#e86a20')),
    'medical': (('#e4e4e0', '#8a9098', '#d02828'), ('#c83030', '#e8e8e4', '#ffffff'),
                ('#8ac8c0', '#e4e4e0', '#d02828')),
    'shop': (('#2a8a7a', '#e8e0c8', '#e8c040'), ('#c84a6a', '#f0d8c0', '#4a4a50'),
             ('#e8a030', '#5a3a2a', '#c8c8c0')),
    'bank': (('#2e3a4a', '#c8a040', '#e8c040'), ('#6a7078', '#2a2e34', '#e8c040'),
             ('#1e4a32', '#d8b040', '#f0d870')),
    'industrial': (('#d8a020', '#2a2a2a', '#c8c8c0'), ('#2a5a9a', '#8a9098', '#e8c040'),
                   ('#b8501c', '#3a3a3a', '#d8d8d0')),
}


def emblem(theme, top, lock):
    """What marks the lid of a place, lying on top of it."""
    flat = lambda x, z, w, d, colour=lock: box(x, top, z, w, 2, d, colour)
    return {
        'home': [flat(-12, -4, 24, 8), flat(-4, -12, 8, 24, '#c86a4a')],
        'farm': [flat(-30, -10, 60, 4, '#d8c060'), flat(-30, 4, 60, 4, '#d8c060'),
                 flat(-4, -14, 8, 28, '#6a4420')],
        'military': [flat(-20, -4, 40, 8, '#d8c878'), flat(-4, -18, 8, 36, '#d8c878'),
                     flat(-12, -12, 24, 24, '#d8c878')],
        'medical': [flat(-6, -20, 12, 40, '#d02828'), flat(-20, -6, 40, 12, '#d02828')],
        'shop': [flat(x, -18, 10, 36, '#f4f0e4') for x in (-27, -5, 17)],
        'bank': [flat(-10, -16, 20, 6), flat(-10, -10, 6, 8), flat(-10, -2, 20, 6),
                 flat(4, 4, 6, 8), flat(-10, 12, 20, 6), flat(-2, -20, 4, 40)],
        'industrial': [flat(x, -18, 8, 36, '#1a1a1a') for x in (-32, -12, 8, 28)],
    }[theme]


def chest(theme, variant, shape):
    """A base and a lid hinged on its back edge (+Z), and where the hinge is."""
    width, height, depth, rise, steps = SHAPES[shape]
    body, trim, lock = PALETTES[theme][variant % 3]
    x, z = width // 2, depth // 2
    base = [
        box(-x, 0, -z, width, 6, depth, trim),
        box(-x, 6, -z, width, height - 6, 8, body),
        box(-x, 6, z - 8, width, height - 6, 8, body),
        box(-x, 6, -z + 8, 8, height - 6, depth - 16, body),
        box(x - 8, 6, -z + 8, 8, height - 6, depth - 16, body),
    ]
    corners = [(a, b) for a in (-x - 2, x - 6) for b in (-z - 2, z - 6)]
    base += [box(a, 0, b, 8, height + 2, 8, trim) for a, b in corners]
    # Odd variants are strapped, the last two carry side handles.
    if variant % 2:
        base += [box(a, 0, -z - 3, 8, height, 3, trim) for a in (-x // 2, x // 2 - 8)]
    if variant >= 4:
        base += [box(a, height // 2, -12, 5, 6, 24, lock) for a in (-x - 6, x + 1)]
    lid = []
    step = rise // steps
    for n in range(steps):
        inset = n * 8
        lid.append(box(-x, height + n * step, -z + inset, width, step,
                       depth - 2 * inset, body))
        for a in (-x - 2, x - 6):
            lid.append(box(a, height + n * step, -z - 2 + inset, 8, step + 2,
                           depth + 4 - 2 * inset, trim))
    lid.append(box(-7, height - 8, -z - 4, 14, 18, 4, lock))
    top = height + step * steps
    lid += emblem(theme, top, lock)
    return {'base': base, 'lid': lid}, (0, height, z)


CHESTS = {
    f'chest-{theme}-{variant + 1}': chest(theme, variant, shape)
    for theme in PALETTES
    for variant, shape in enumerate(SHAPES)
}


def machine(body, trim, sign, goods):
    """A vending machine: cabinet, lit window with what it sells, and sign."""
    return {'base': [
        box(-55, 0, -35, 110, 12, 70, '#2a2e34'),
        box(-52, 12, -32, 104, 158, 66, body),
        box(-55, 12, -36, 8, 158, 4, trim),
        box(47, 12, -36, 8, 158, 4, trim),
        box(-42, 62, -34, 84, 84, 2, '#10202c'),
        box(-58, 170, -38, 116, 30, 74, trim),
        box(-46, 176, -40, 92, 18, 2, sign),
        box(-24, 30, -36, 48, 18, 4, '#10141a'),
        box(30, 50, -36, 10, 8, 4, '#e8c040'),
        *goods,
    ]}


MACHINES = {
    'machine-weapon': machine('#8a2a24', '#d8d8d0', '#ffd23f', [
        *[box(-32, y, -38, 52, 8, 4, '#3a4048') for y in (76, 102, 128)],
        *[box(20, y + 2, -38, 14, 4, 4, '#1a1e24') for y in (76, 102, 128)],
        *[box(-26, y - 10, -38, 10, 10, 4, '#7a5030') for y in (76, 102, 128)],
    ]),
    'machine-ammo': machine('#4a5a2a', '#c8b878', '#ffffff', [
        *[box(x, y, -38, 8, 18, 4, '#d8a830')
          for x in (-32, -16, 0, 16, 28) for y in (70, 112)],
        *[box(x + 2, y + 18, -38, 4, 8, 4, '#a05a28')
          for x in (-32, -16, 0, 16, 28) for y in (70, 112)],
    ]),
    'machine-shield': machine('#1e4a7a', '#8ac8f0', '#d8f4ff', [
        box(-24, 104, -38, 48, 28, 4, '#38b6ff'),
        box(-16, 90, -38, 32, 14, 4, '#38b6ff'),
        box(-8, 76, -38, 16, 14, 4, '#38b6ff'),
        box(-4, 92, -40, 8, 34, 2, '#ffffff'),
        box(-16, 108, -40, 32, 8, 2, '#ffffff'),
    ]),
    # Rarities climbing one above the other, under an arrow.
    'machine-upgrade': machine('#4a2a7a', '#e8c040', '#ffe08a', [
        box(-30, 70, -38, 60, 8, 4, '#5bf08a'),
        box(-30, 84, -38, 60, 8, 4, '#5aa9ff'),
        box(-30, 98, -38, 60, 8, 4, '#c07dff'),
        box(-6, 108, -40, 12, 20, 4, '#ffb347'),
        box(-22, 126, -40, 44, 7, 4, '#ffb347'),
        box(-13, 133, -40, 26, 6, 4, '#ffb347'),
        box(-5, 139, -40, 10, 5, 4, '#ffb347'),
    ]),
}


def wheels(y, z, span):
    return [box(x, y, z, 8, 14, 14, '#14161a') for x in (-span, span - 8)]


# Strike craft fly towards -Z.
CRAFT = {
    'strike-drone': {'base': [
        box(-28, 60, -260, 56, 56, 470, '#8a929c'),
        box(-34, 68, -330, 68, 62, 100, '#9aa2ac'),
        box(-18, 40, -300, 36, 24, 36, '#1a1e24'),
        box(-8, 36, -296, 16, 8, 10, '#e83a2a'),
        box(-520, 92, -40, 1040, 10, 80, '#7c848e'),
        box(-520, 92, -40, 40, 12, 80, '#c8402a'),
        box(480, 92, -40, 40, 12, 80, '#c8402a'),
        *[box(x, 64, -60, 22, 22, 120, '#4a5a2a') for x in (-230, -130, 108, 208)],
        *[box(x + 5, 86, -20, 12, 6, 24, '#2a2e34') for x in (-230, -130, 108, 208)],
        *[box(x + side * n * 22, 116 + n * 22, 170, 40, 24, 56, '#7c848e')
          for n in range(5) for x, side in ((-28, -1), (-12, 1))],
        box(-6, 20, 160, 12, 44, 50, '#7c848e'),
        box(-16, 72, 210, 32, 32, 22, '#2a2e34'),
        box(-6, -20, 232, 12, 216, 8, '#2a2e34'),
        *wheels(0, -240, 8),
        *wheels(0, 30, 60),
    ]},
    'strike-plane': {'base': [
        box(-110, 120, -800, 220, 220, 1600, '#3a4048'),
        box(-80, 140, -900, 160, 160, 100, '#4a525c'),
        box(-70, 270, -760, 140, 60, 150, '#10202c'),
        *[box(side * (n * 190 + 100) - 100, 190, -220 + n * 110, 200, 40,
              420 - n * 70, '#343a42')
          for n in range(6) for side in (-1, 1)],
        *[box(x - 60, 110, z, 120, 110, 300, '#22262c')
          for x, z in ((-520, -200), (-300, -300), (300, -300), (520, -200))],
        *[box(x - 45, 125, z - 8, 90, 80, 8, '#e8782a')
          for x, z in ((-520, -200), (-300, -300), (300, -300), (520, -200))],
        box(-20, 330, 520, 40, 330, 280, '#343a42'),
        box(-20, 560, 600, 40, 40, 200, '#c8402a'),
        box(-420, 240, 600, 840, 30, 180, '#343a42'),
    ]},
    'strike-bomb': {'base': [
        box(-22, 30, -70, 44, 44, 130, '#4a5232'),
        box(-16, 36, -100, 32, 32, 30, '#4a5232'),
        box(-9, 43, -112, 18, 18, 12, '#c8402a'),
        box(-23, 29, -40, 46, 46, 10, '#e8c040'),
        box(-12, 40, 60, 24, 24, 30, '#343a28'),
        box(-44, 50, 66, 88, 4, 34, '#2a2e22'),
        box(-2, 8, 66, 4, 88, 34, '#2a2e22'),
    ]},
}


MODELS = {
    **{name: parts for name, (parts, _) in CHESTS.items()},
    **MACHINES,
    **CRAFT,
    'item-health': {'base': [
        box(-18, 0, -12, 36, 22, 24, '#f0f0ec'),
        box(-4, 22, -10, 8, 2, 20, '#d02828'),
        box(-10, 22, -4, 20, 2, 8, '#d02828'),
        box(-8, 22, 8, 16, 6, 3, '#8a9098'),
    ]},
    'item-apple': {'base': [
        box(-10, 2, -10, 20, 18, 20, '#c82a22'),
        box(-13, 5, -8, 26, 12, 16, '#d83a2a'),
        box(-8, 0, -8, 16, 2, 16, '#9a1c18'),
        box(-1, 20, -1, 3, 8, 3, '#5a3a18'),
        box(2, 24, -3, 10, 2, 6, '#4a9a2a'),
    ]},
    'item-ammo': {'base': [
        box(-18, 0, -11, 36, 20, 22, '#5a6a32'),
        box(-20, 18, -13, 40, 5, 26, '#404a24'),
        box(-12, 7, -12, 24, 6, 1, '#e8c040'),
        *[box(x, 23, -4, 5, 12, 5, '#d8a830') for x in (-13, -4, 5)],
        *[box(x + 1, 35, -3, 3, 4, 3, '#a05a28') for x in (-13, -4, 5)],
    ]},
    'item-shield': {'base': [
        box(-18, 16, -4, 36, 20, 8, '#3a8ad0'),
        box(-13, 8, -4, 26, 8, 8, '#3a8ad0'),
        box(-6, 0, -4, 12, 8, 8, '#3a8ad0'),
        box(-4, 12, -6, 8, 20, 2, '#d8f4ff'),
        box(-20, 36, -5, 40, 4, 10, '#c8ccd4'),
    ]},
    'item-points': {'base': [
        *[box(-18, y, -10, 18, 4, 18, '#e8c040' if y % 8 else '#c89a20')
          for y in range(0, 24, 4)],
        *[box(2, y, -4, 18, 4, 18, '#e8c040' if y % 8 else '#c89a20')
          for y in range(0, 14, 4)],
    ]},
    'item-maxhp': {'base': [
        box(-18, 16, -6, 16, 16, 12, '#e8407a'),
        box(2, 16, -6, 16, 16, 12, '#e8407a'),
        box(-14, 8, -6, 28, 10, 12, '#e8407a'),
        box(-8, 2, -6, 16, 6, 12, '#c82a60'),
        box(-3, 14, -8, 6, 16, 2, '#ffffff'),
        box(-8, 19, -8, 16, 6, 2, '#ffffff'),
    ]},
}

HINGES = {name: hinge for name, (_, hinge) in CHESTS.items()}
# Degrees about X over the seconds of each clip of a container.
CLIPS = {
    'closed': [(0, 0), (0.1, 0)],
    'open': [(0, 110), (0.1, 110)],
    'opening': [(0, 0), (0.15, -4), (0.6, 110)],
}
# Faces: normal, the four corners (0 = low, 1 = high) seen from outside.
FACES = {
    'north': ((0, 0, -1), ((1, 0, 0), (0, 0, 0), (0, 1, 0), (1, 1, 0))),
    'south': ((0, 0, 1), ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1))),
    'east': ((1, 0, 0), ((1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1))),
    'west': ((-1, 0, 0), ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0))),
    'up': ((0, 1, 0), ((0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0))),
    'down': ((0, -1, 0), ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1))),
}


def rgb(colour):
    return tuple(int(colour[i:i + 2], 16) for i in (1, 3, 5))


def palette_of(parts):
    """One 4x4 patch per colour, lightly speckled, in a strip."""
    colours = sorted({c for boxes in parts.values() for _, _, c in boxes})
    image = Image.new('RGBA', (4 * len(colours), 4))
    for i, colour in enumerate(colours):
        for x in range(4):
            for y in range(4):
                shade = 1 - 0.1 * ((x * 3 + y * 5 + i) % 4 == 0)
                pixel = tuple(int(v * shade) for v in rgb(colour))
                image.putpixel((i * 4 + x, y), (*pixel, 255))
    data = io.BytesIO()
    image.save(data, 'PNG')
    return colours, data.getvalue()


def glb(name, parts):
    colours, png = palette_of(parts)
    blob = bytearray()
    views, accessors, meshes, nodes = [], [], [], []

    def view(data, target=None):
        while len(blob) % 4:
            blob.append(0)
        entry = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
        if target:
            entry['target'] = target
        blob.extend(data)
        views.append(entry)
        return len(views) - 1

    def accessor(values, kind, component=5126, target=None, bounds=False):
        size = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[kind]
        form = 'f' if component == 5126 else 'H'
        data = struct.pack(f'<{len(values)}{form}', *values)
        entry = {'bufferView': view(data, target), 'componentType': component,
                 'count': len(values) // size, 'type': kind}
        if bounds:
            rows = [values[i:i + size] for i in range(0, len(values), size)]
            entry['min'] = [min(column) for column in zip(*rows)]
            entry['max'] = [max(column) for column in zip(*rows)]
        accessors.append(entry)
        return len(accessors) - 1

    for part, boxes in parts.items():
        pivot = HINGES[name] if part == 'lid' else (0, 0, 0)
        positions, normals, uvs, indices = [], [], [], []
        for low, high, colour in boxes:
            u = (colours.index(colour) + 0.5) / len(colours)
            for normal, corners in FACES.values():
                first = len(positions) // 3
                for corner in corners:
                    positions += [((high if c else low)[i] - pivot[i]) / 100
                                  for i, c in enumerate(corner)]
                    normals += normal
                    uvs += [u, 0.5]
                indices += [first + i for i in (0, 1, 2, 0, 2, 3)]
        meshes.append({'name': part, 'primitives': [{
            'attributes': {
                'POSITION': accessor(positions, 'VEC3', target=34962, bounds=True),
                'NORMAL': accessor(normals, 'VEC3', target=34962),
                'TEXCOORD_0': accessor(uvs, 'VEC2', target=34962),
            },
            'indices': accessor(indices, 'SCALAR', 5123, 34963),
            'material': 0,
        }]})
        nodes.append({'name': part, 'mesh': len(meshes) - 1,
                      'translation': [p / 100 for p in pivot]})

    animations = []
    if 'lid' in parts:
        lid = list(parts).index('lid')
        for clip, keys in CLIPS.items():
            times = [float(t) for t, _ in keys]
            turns = []
            for _, angle in keys:
                half = math.radians(angle) / 2
                turns += [math.sin(half), 0, 0, math.cos(half)]
            animations.append({
                'name': clip,
                'samplers': [{'input': accessor(times, 'SCALAR', bounds=True),
                              'output': accessor(turns, 'VEC4')}],
                'channels': [{'sampler': 0,
                              'target': {'node': lid, 'path': 'rotation'}}],
            })

    image_view = view(png)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'tools/loot/build.py'},
        'scene': 0,
        'scenes': [{'nodes': list(range(len(nodes)))}],
        'nodes': nodes,
        'meshes': meshes,
        'materials': [{'name': name, 'pbrMetallicRoughness': {
            'baseColorTexture': {'index': 0},
            'metallicFactor': 0, 'roughnessFactor': 1}}],
        'textures': [{'source': 0, 'sampler': 0}],
        'samplers': [{'magFilter': 9728, 'minFilter': 9728}],
        'images': [{'bufferView': image_view, 'mimeType': 'image/png'}],
        'accessors': accessors,
        'bufferViews': views,
        'buffers': [{'byteLength': len(blob)}],
    }
    if animations:
        gltf['animations'] = animations
    head = json.dumps(gltf, separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    blob += b'\0' * (-len(blob) % 4)
    return b''.join([
        struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(blob)),
        struct.pack('<I4s', len(head), b'JSON'), head,
        struct.pack('<I4s', len(blob), b'BIN\0'), bytes(blob),
    ])


def bbmodel(name, parts):
    colours, png = palette_of(parts)
    uid = lambda key: str(uuid.uuid5(uuid.NAMESPACE_URL, f'{name}/{key}'))
    elements, outliner = [], []
    for part, boxes in parts.items():
        children = []
        for i, (low, high, colour) in enumerate(boxes):
            u = colours.index(colour) * 4
            elements.append({
                'name': f'{part}_{i}', 'uuid': uid(f'{part}_{i}'), 'type': 'cube',
                'from': [v * 0.16 for v in low], 'to': [v * 0.16 for v in high],
                'faces': {f: {'uv': [u, 0, u + 4, 4], 'texture': 0}
                          for f in FACES},
            })
            children.append(elements[-1]['uuid'])
        pivot = HINGES[name] if part == 'lid' else (0, 0, 0)
        outliner.append({'name': part, 'uuid': uid(part),
                         'origin': [v * 0.16 for v in pivot],
                         'children': children})
    animations = []
    if 'lid' in parts:
        for clip, keys in CLIPS.items():
            animations.append({
                'name': clip, 'uuid': uid(clip), 'length': keys[-1][0],
                'loop': 'hold',
                'animators': {uid('lid'): {'name': 'lid', 'type': 'bone',
                    'keyframes': [
                        {'channel': 'rotation', 'time': t,
                         'interpolation': 'linear',
                         'data_points': [{'x': a, 'y': 0, 'z': 0}]}
                        for t, a in keys]}},
            })
    return {
        'meta': {'format_version': '4.10', 'model_format': 'free',
                 'box_uv': False},
        'name': name,
        'resolution': {'width': 4 * len(colours), 'height': 4},
        'elements': elements,
        'outliner': outliner,
        'textures': [{'name': f'{name}.png', 'uuid': uid('texture'),
                      'source': 'data:image/png;base64,'
                      + base64.b64encode(png).decode()}],
        'animations': animations,
    }


def preview(parts):
    """Three-quarter orthographic view, far faces first."""
    faces = []
    yaw, pitch = math.radians(30), math.radians(28)
    for boxes in parts.values():
        for low, high, colour in boxes:
            for key, (normal, corners) in FACES.items():
                points = []
                for corner in corners:
                    x, y, z = [(high if c else low)[i]
                               for i, c in enumerate(corner)]
                    x, z = (x * math.cos(yaw) + z * math.sin(yaw),
                            -x * math.sin(yaw) + z * math.cos(yaw))
                    points.append((x, y * math.cos(pitch) + z * math.sin(pitch),
                                   z * math.cos(pitch) - y * math.sin(pitch)))
                nx, ny, nz = normal
                nz_view = -nx * math.sin(yaw) + nz * math.cos(yaw)
                if nz_view * math.cos(pitch) - ny * math.sin(pitch) >= 0:
                    continue
                shade = {'up': 1.0, 'north': 0.82}.get(key, 0.65)
                faces.append((sum(p[2] for p in points) / 4, points,
                              tuple(int(v * shade) for v in rgb(colour))))
    xs = [p[0] for _, points, _ in faces for p in points]
    ys = [p[1] for _, points, _ in faces for p in points]
    scale = 220 / max(max(xs) - min(xs), max(ys) - min(ys))
    image = Image.new('RGBA', (256, 256))
    draw = ImageDraw.Draw(image)
    for _, points, colour in sorted(faces, key=lambda face: -face[0]):
        draw.polygon([(128 + (p[0] - (max(xs) + min(xs)) / 2) * scale,
                       128 - (p[1] - (max(ys) + min(ys)) / 2) * scale)
                      for p in points], fill=(*colour, 255))
    return image


for folder in ('sources', 'previews'):
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
for name, parts in MODELS.items():
    with open(os.path.join(OUT, f'{name}.glb'), 'wb') as file:
        file.write(glb(name, parts))
    with open(os.path.join(OUT, 'sources', f'{name}.bbmodel'), 'w') as file:
        json.dump(bbmodel(name, parts), file, separators=(',', ':'))
    preview(parts).save(os.path.join(OUT, 'previews', f'{name}.png'))
print(len(MODELS), 'models')
sheet = Image.new('RGBA', (256 * len(SHAPES), 256 * len(PALETTES)), '#20242c')
for i, name in enumerate(CHESTS):
    tile = preview(MODELS[name])
    at = (i % len(SHAPES) * 256, i // len(SHAPES) * 256)
    sheet.paste(tile, at, tile)
sheet.save(os.path.join(OUT, 'previews', 'chest-sheet.png'))
