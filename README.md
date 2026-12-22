# Scripted environment builder (Bloop)

Helper scripts used by the hourly TASK 112 runs when the shared Blockbench MCP
server is unreachable. They emit a Blockbench `.bbmodel` (embedded atlas built
from the project texture library) that the repository tool
`node tools/environment/build-environment-asset.mjs <slug>` exports to `.glb`
and preview.

Usage in a fresh sandbox:

1. `git clone --depth 1 -b agent/tools/environment-builder <repo> /root/toolstore`
2. `cp /root/toolstore/*.py /root/` (envbuild.py expects the repo at
   `/root/repos/Steellgold/pixel-siege` and `pillow` + `numpy` installed).
3. Copy a spec, edit coordinates, `python3 /root/spec_x.py` (writes
   `/root/out/<slug>.bbmodel` + `<slug>.png`), require
   `audit: 0 overlaps, 0 coplanar, 1 component`.

`envbuild.py` also exposes `wall_run()` (wall rectangles minus openings),
`Builder.box(name, group, x1..z2, mat, rot, origin)` (Blockbench absolute
from/to + rotation around origin) and `audit()` (OBB SAT overlap test, coplanar
detection, connected components).

## Update 2026-12-22 05:00 UTC (env-slot-0)

- `lodgekit.py` — shared helpers: `slope_box()` (rotated gable-roof slab),
  `gable_bands()` (stepped gable boards kept just under the roof plane, width
  `(ridge_y - y_top) / tan(pitch) - 0.12`), `window()` (4-pane framed window
  with sill ledge, open shutters and battens; orient `n`/`s`/`w`/`e`).
- `spec_ranger_hut.py` (217 cubes, 2604 tris) and `spec_hunting_lodge.py`
  (416 cubes, 4992 tris) — reference specs for `02-buildings-residential-civic`.
- Copy `lodgekit.py` next to `envbuild.py` in `/root` too.

## Update 2026-12-22 06:00 UTC (env-slot-0)

- `spec_office_building.py` (509 cubes, 6108 tris) and `spec_office_tower.py` (369 cubes, 4428 tris): reference specs for glazed commercial buildings — `face()` curtain-wall helper (aluminium corner posts 4x4, mullions in the outer wall half, painted spandrel + glass in the inner half), `ring()` parapets, `band()` cornices. Lesson: face panels must stop at `-HX+4 .. HX-4` (inner face of the corner posts) or the N/S and E/W panels overlap 1 unit at the corner; portal lintels span only between the piers.

## Update 2026-12-22 07:00 UTC (env-slot-0)

- `spec_town_hall.py` (621 cubes, 7452 tris) and `spec_police_station.py` (611 cubes, 7332 tris): reference specs for civic buildings — pilasters with distinct base/shaft/capital y bands, clock faces whose frame/dial/hands sit outside the shaft box, entrance sign flush on the façade, custom emissive material registered via `E.MAT`/`E.TEX` (`14-emissive-effects/blue-emissive` for the police beacon), bollards standing on a pavement slab or apron so everything stays one connected component.
