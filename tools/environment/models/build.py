"""Builds the models of the map with Blender, one process per part.

    python tools/environment/models/build.py [market housing military castle grounds]

Writes public/assets/models/royaume/<part>.glb (what is drawn) and src/game/world/royaume/models/<part>.json
(colliders, lights, torches and banners). Blender runs this same file for each
part; set BLENDER when it is not where its installer puts it.
"""
import glob
import importlib
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
PARTS = ["market", "housing", "military", "castle", "grounds", "city", "wrecks", "factory"]


def inside(part):
    sys.path.insert(0, HERE)
    sys.dont_write_bytecode = True
    import kit

    module = importlib.import_module(part)
    module.build()
    kit.export(ROOT, part)


def outside(parts):
    found = sorted(glob.glob("C:/Program Files/Blender Foundation/Blender */blender.exe"))
    blender = os.environ.get("BLENDER") or (found[-1] if found else "blender")
    for folder in ("public/assets/models/royaume", "src/game/world/royaume/models"):
        os.makedirs(os.path.join(ROOT, folder), exist_ok=True)
    runs = [(p, subprocess.Popen([blender, "-b", "--factory-startup", "--python-exit-code", "1", "--python", __file__, "--", p], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf8", errors="replace")) for p in parts]
    failed = False
    for part, run in runs:
        out = run.communicate()[0]
        print("\n".join(line for line in out.splitlines() if line.startswith("MODEL")) if run.returncode == 0 else out)
        failed |= run.returncode != 0
    sys.exit(failed)


if "--" in sys.argv:
    inside(sys.argv[-1])
else:
    outside(sys.argv[1:] or PARTS)
