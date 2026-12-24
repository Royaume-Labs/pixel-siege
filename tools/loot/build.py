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


def chest(body, trim, lock, mark=()):
    """A base and a lid hinged on its back edge (+Z)."""
    base = [
        box(-55, 0, -38, 110, 6, 76, trim),
        box(-55, 6, -38, 110, 40, 8, body),
        box(-55, 6, 30, 110, 40, 8, body),
        box(-55, 6, -30, 8, 40, 60, body),
        box(47, 6, -30, 8, 40, 60, body),
        box(-57, 0, -40, 8, 48, 8, trim),
        box(49, 0, -40, 8, 48, 8, trim),
        box(-57, 0, 32, 8, 48, 8, trim),
        box(49, 0, 32, 8, 48, 8, trim),
    ]
    lid = [
        box(-55, 46, -38, 110, 16, 76, body),
        box(-57, 46, -40, 8, 18, 80, trim),
        box(49, 46, -40, 8, 18, 80, trim),
        box(-7, 40, -42, 14, 16, 4, lock),
        *mark,
    ]
    return {'base': base, 'lid': lid}


MODELS = {
    'chest-wooden': chest('#9a6a34', '#4a4a50', '#e8c040'),
    'chest-military': chest(
        '#55613a', '#2c3020', '#c8c8c0',
        mark=[box(-22, 62, -10, 44, 2, 20, '#d8c878')],
    ),
    'chest-medical': chest(
        '#e4e4e0', '#8a9098', '#d02828',
        mark=[
            box(-6, 62, -20, 12, 2, 40, '#d02828'),
            box(-20, 62, -6, 40, 2, 12, '#d02828'),
        ],
    ),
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

HINGE = (0, 46, 38)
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
        pivot = HINGE if part == 'lid' else (0, 0, 0)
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
        pivot = HINGE if part == 'lid' else (0, 0, 0)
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
