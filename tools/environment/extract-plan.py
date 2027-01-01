"""Turns the reference plans into the outlines the map is built from.

The plans stay in the map's own project, never in this repository:
`python tools/environment/extract-plan.py <folder>` where the folder holds
shape.jpg (the four sectors and the ledges) and plan.jpg (the moat). Both
are read on a grid of 4 m cells, then traced and simplified into straight
rampart lines (`src/game/world/royaume/plan-outlines.json`, world metres).
Classes of the grid:
  1-4 sector floor, c crossroads, l ledge, w water, . outside
"""
import json, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
if len(sys.argv) != 2:
    sys.exit("usage: extract-plan.py <folder of shape.jpg and plan.jpg>")
REF = Path(sys.argv[1]).resolve()
HALF, CELL, SCALE, CX, CY = 640, 4, 0.81, 622, 627
N = 2 * HALF // CELL

def hsv(name):
    a = np.asarray(Image.open(REF / name).convert("RGB").convert("HSV")).astype(int)
    return a[..., 0] * 360 / 255, a[..., 1] / 255, a[..., 2] / 255

def biggest(m):
    lab, n = nd.label(m)
    return m if n == 0 else lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))

def sample(mask, to_px, step):
    """Share of the mask in each cell of `step` metres."""
    n = 2 * HALF // step
    k = 6
    c = (np.arange(n * k) + 0.5) * step / k - HALF
    x, z = np.meshgrid(c, c)
    px, py = to_px(x, z)
    px, py = np.round(px).astype(int), np.round(py).astype(int)
    ok = (px >= 0) & (py >= 0) & (px < mask.shape[1]) & (py < mask.shape[0])
    v = np.zeros(px.shape)
    v[ok] = mask[py[ok], px[ok]]
    return v.reshape(n, k, n, k).mean((1, 3))

shape_px = lambda x, z: (x / SCALE + CX, z / SCALE + CY)
def plan_px(x, z):
    a, b = shape_px(x, z)
    return (a - 290) * 0.771 + 556, (b - 190) * 0.811 + 160

h, s, v = hsv("shape.jpg")
solid = nd.binary_fill_holes(nd.binary_opening(v > 0.13, iterations=2))
hues = {"1": (38, 56), "2": (80, 125), "3": (195, 230)}
grid = np.full((N, N), ".")
up = lambda m: np.kron(m, np.ones((2, 2), bool))

foot = up(sample(biggest(solid), shape_px, 8) > 0.5)
h3, s3, v3 = hsv("plan.jpg")
wet = (h3 > 190) & (h3 < 225) & (s3 > 0.6) & (v3 > 0.18) & (v3 < 0.62)
wet = nd.binary_opening(nd.binary_closing(wet, iterations=4), iterations=3)
water = up(sample(wet, plan_px, 8) > 0.4)
grid[water & ~foot] = "w"
grid[foot] = "l"
for k, (lo, hi) in hues.items():
    m = (h > lo) & (h < hi) & (s > 0.45) & (v > 0.25)
    m = biggest(nd.binary_opening(nd.binary_closing(m, iterations=5), iterations=6))
    grid[up(sample(nd.binary_fill_holes(m), shape_px, 8) > 0.5)] = k
red = ((h < 14) | (h > 350)) & (s > 0.38) & (v > 0.25)
red = biggest(nd.binary_opening(nd.binary_closing(red, iterations=12), iterations=6))
grid[up(sample(nd.binary_fill_holes(red), shape_px, 8) > 0.5)] = "4"

# Ledges: shape.jpg draws the south walls in perspective, so what it shows below
# the market is wall face, not ground. The front drops straight into the moat.
c = (np.arange(N) + 0.5) * CELL - HALF
X, Z = np.meshgrid(c, c)
cross = Image.new("1", (N, N))
poly = [(-42, 80), (-42, 22), (-58, 16), (-34, -30), (-24, -52), (-14, -98), (10, -108), (10, -168), (46, -168), (46, -108), (66, -102), (72, -60), (34, -18), (22, 10), (8, 22), (8, 80)]
ImageDraw.Draw(cross).polygon([((x + HALF) / CELL, (z + HALF) / CELL) for x, z in poly], fill=1)
cross = np.asarray(cross)
grid[cross & ~np.isin(grid, list("1234"))] = "c"
grid[cross & (Z < 50) & (Z > -150)] = "c"
floor = np.isin(grid, list("1234c"))
away = nd.distance_transform_edt(~floor) * CELL
reach = np.where(Z > 190, 7, np.where(Z > 130, 14, 28))
grid[(grid == "l") & (away > reach)] = "."
core = nd.binary_fill_holes(np.isin(grid, list("1234cl")))
grid[core & (grid == ".")] = "l"
grid[core & (grid == "w")] = "l"

# Moat: everything between the fortress and the outer bank of plan.jpg.
off = nd.distance_transform_edt(~core) * CELL
rng = np.random.default_rng(7)
bump = nd.zoom(rng.random((9, 9)), N / 9, order=3)
moat = nd.binary_closing(core | (grid == "w") | (off < 34 + 26 * bump) | ((off < 74) & (Z > 250)), iterations=6)
moat = up(nd.binary_opening(nd.binary_fill_holes(moat)[::2, ::2], iterations=1)) & (off < 84)
grid[(grid == "w") & ~moat] = "."
grid[moat & ~core] = "w"

def trace(mask):
    """Outer outline of the biggest blob, as cell corners, clockwise on screen."""
    m = nd.binary_opening(nd.binary_closing(np.pad(mask, 4), iterations=2), iterations=2)
    m = nd.binary_fill_holes(biggest(m))
    step = {}
    for z, x in zip(*np.nonzero(m)):
        if not m[z - 1, x]: step.setdefault((x, z), []).append((x + 1, z))
        if not m[z, x + 1]: step.setdefault((x + 1, z), []).append((x + 1, z + 1))
        if not m[z + 1, x]: step.setdefault((x + 1, z + 1), []).append((x, z + 1))
        if not m[z, x - 1]: step.setdefault((x, z + 1), []).append((x, z))
    start = p = min(step)
    line = []
    while True:
        line.append(p)
        p = step[p].pop()
        if p == start:
            break
    return (np.array(line, float) - 4) * CELL - HALF

def simplify(line, tol):
    a, b = line[0], line[-1]
    d = b - a
    n = np.hypot(*d)
    off = np.abs(d[0] * (line[:, 1] - a[1]) - d[1] * (line[:, 0] - a[0])) / n if n else np.hypot(*(line - a).T)
    i = int(np.argmax(off))
    if off[i] <= tol:
        return [a, b]
    return simplify(line[: i + 1], tol)[:-1] + simplify(line[i:], tol)

def outline(mask, tol):
    line = trace(mask)
    far = int(np.argmax(np.hypot(*(line - line[0]).T)))
    ring = simplify(line[: far + 1], tol)[:-1] + simplify(np.vstack([line[far:], line[:1]]), tol)[:-1]
    return [[round(float(x)), round(float(z))] for x, z in ring]

out = {k: outline(grid == k, 6) for k in "1234"}
out["ledge"] = outline(core, 6)
out["moat"] = outline(core | (grid == "w"), 7)
(ROOT / "src/game/world/royaume/plan-outlines.json").write_text(json.dumps(out) + "\n")
print({k: len(v) for k, v in out.items()})
pal = {"1": (225, 170, 30), "2": (90, 160, 50), "3": (50, 100, 160), "4": (190, 50, 50), "l": (130, 115, 100), "w": (20, 60, 110), ".": (15, 25, 15), "c": (170, 160, 150)}
img = np.zeros((N, N, 3), np.uint8)
for k, c in pal.items():
    img[grid == k] = c
big = Image.fromarray(img).resize((960, 960), 0)
for k, ring in out.items():
    ImageDraw.Draw(big).polygon([((x + HALF) * 0.75, (z + HALF) * 0.75) for x, z in ring], outline=(255, 255, 255))
big.save(Path(tempfile.gettempdir()) / "pixel-siege-plan-grid.png")
