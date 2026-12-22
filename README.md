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
