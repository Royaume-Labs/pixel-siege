"""What stands in the gardens of the castle, and along its avenue."""
import math

import cemetery
import gardens
from castle import finial, lancet, rose
from common import block, lantern, new, statue
from rooms import sealed


def king():
    m = new("king-statue", edge=3)
    m.box(-2.1, 2.1, -0.3, 0.6, -2.1, 2.1, "trim", 0.8, ch=0.12)
    m.box(-1.6, 1.6, 0.6, 3.6, -1.6, 1.6, "castle", 0.95, ch=0.15)
    m.box(-1.9, 1.9, 3.6, 4.1, -1.9, 1.9, "trim", 0.9, ch=0.12, bottom=True)
    m.on("s", 0, 1.6).box(-1, 1, 1.3, 2.7, 0, 0.1, "gold", 0.7)
    statue(m, 0, 0, 4.1, 1.7)
    m.solid(-2, 2, 0, 11, -2, 2)


def brazier():
    m = new("brazier", edge=3)
    for i in range(3):
        a = i / 3 * math.tau
        m.tube((math.cos(a) * 0.55, 0, math.sin(a) * 0.55), (math.cos(a) * 0.35, 1.2, math.sin(a) * 0.35), 0.06, "steel", 0.4)
    m.lathe(0, 0, [(0.25, 0.9), (0.6, 1.2), (0.68, 1.55), (0.58, 1.55), (0, 1.35)], 8, "steel", 0.45)
    m.lathe(0, 0, [(0.5, 1.4), (0.38, 1.95), (0, 2.8)], 6, "flame")
    m.light(0, 2, 0, 15, 1.3, 3.6)
    m.solid(-0.55, 0.55, 0, 1.6, -0.55, 0.55)


def hedge():
    m = new("hedge", edge=2.5)
    m.box(-4, 4, -0.2, 1.7, -0.7, 0.7, "hedge", 1.0, ch=0.16)
    for x in (-4, 4):
        m.box(x - 0.85, x + 0.85, -0.2, 2.2, -0.85, 0.85, "hedge", 1.05, ch=0.2)
        m.lathe(x, 0, [(0.5, 2.1), (0.85, 2.8), (0.5, 3.5), (0, 3.7)], 7, "hedge", 1.15)
    m.solid(-4.8, 4.8, 0, 2.1, -0.75, 0.75)


def chapel():
    m = new("chapel")
    block(m, -5.5, 5.5, -10, 9, 9, "castle", 0.95, parapet=0)
    m.gable(-5.5, 5.5, -10, 9, 9, 8, axis="z", ends="castle")
    m.box(-2.8, 2.8, -0.5, 18, 8, 13.4, "castle", 0.95, ch=0.2, solid=True)
    m.box(-3.1, 3.1, 11.5, 12, 7.7, 13.7, "trim", 0.85, ch=0.1, bottom=True)
    m.box(-3.2, 3.2, 17.6, 18.3, 7.6, 13.8, "trim", 0.85, ch=0.12, bottom=True)
    m.spire(-2.8, 2.8, 8, 13.4, 18.3, 15)
    finial(m, 0, 33.3, 10.7)
    f = m.on("s", 0, 13.4)
    sealed(f, 0, 2.2, 3.2)
    rose(m, "s", 0, 13.4, 0, 8.2, 1.7)
    for facing, x, z in (("s", 0, 13.4), ("e", 2.8, 10.7), ("w", -2.8, 10.7)):
        lancet(m, facing, x, z, 0, 13, 1.8, 4.2, (0.5, 0, 0.75, 0.5))
    for s, facing in ((-1, "w"), (1, "e")):
        for z in (-7, -2, 3):
            lancet(m, facing, s * 5.5, z, 0, 2.4, 1.9, 5.4)
        for z in (-9.6, -4.5, 0.5, 5.5):
            m.box(s * 5.5, s * 6.5, -0.4, 7, z - 0.45, z + 0.45, "castle", 0.9, ch=0.15)
    for u in (-1.7, 1.7):
        lantern(m, u, 3.3, 13.9, 11, 1.1, 2)


def graves():
    m = new("graves", edge=3)
    for i, (x, z) in enumerate(((-3, -1.6), (-0.8, -1.8), (1.4, -1.5), (3.4, -1.7), (-2.6, 1.6), (0.2, 1.8), (2.6, 1.5))):
        h = 1.0 + (i * 7 % 4) * 0.13
        if i % 3 == 1:
            m.box(x - 0.12, x + 0.12, 0, h + 0.5, z - 0.1, z + 0.1, "trim", 0.75, ch=0.03)
            m.box(x - 0.45, x + 0.45, h - 0.1, h + 0.14, z - 0.1, z + 0.1, "trim", 0.75, ch=0.03, bottom=True)
        else:
            m.extrude("z", z - 0.12, z + 0.12, [(x - 0.45, -0.1), (x + 0.45, -0.1), (x + 0.45, h * 0.7), (x + 0.28, h), (x - 0.28, h), (x - 0.45, h * 0.7)], "trim", 0.7)
        m.box(x - 0.5, x + 0.5, -0.1, 0.14, z + 0.2, z + 1.7, "castle", 0.75, ch=0.05)
        m.solid(x - 0.5, x + 0.5, 0, h, z - 0.15, z + 0.15)


def gazebo():
    m = new("gazebo", edge=3)
    m.lathe(0, 0, [(4.6, -0.3), (4.6, 0.12), (4.4, 0.2), (0, 0.2)], 8, "trim", 0.9)
    for i in range(8):
        a = i / 8 * math.tau + math.pi / 8
        x, z = math.cos(a) * 3.7, math.sin(a) * 3.7
        m.lathe(x, z, [(0.34, 0.2), (0.34, 0.5), (0.2, 0.65), (0.18, 3.6), (0.34, 3.9), (0.34, 4.1)], 6, "trim", 1)
        m.solid(x - 0.3, x + 0.3, 0, 4, z - 0.3, z + 0.3)
    m.lathe(0, 0, [(3.3, 4.1), (4.3, 4.1), (4.3, 4.6), (4.6, 4.6), (2, 6.4), (0, 8.4)], 8, "roof", 1, mats=["trim", "trim", "wood", "roof", "roof"])
    finial(m, 0, 8.4, 0, 0.6)
    lantern(m, 0, 3.9, 0, 11, 1.1, 2.4)


def well():
    m = new("well", edge=2)
    m.lathe(0, 0, [(1.3, -0.3), (1.3, 0.9), (1.4, 0.95), (1.4, 1.1), (0.95, 1.1), (0.95, 0.4)], 10, "stone", 0.95)
    m.lathe(0, 0, [(0.96, 0.5), (0, 0.5)], 10, "dark")
    for x in (-1.2, 1.2):
        m.box(x - 0.11, x + 0.11, 1, 3, -0.11, 0.11, "timber")
    m.gable(-1.5, 1.5, -1.1, 1.1, 2.8, 1, over=0.25, thick=0.14)
    m.tube((-1.2, 2.5, 0), (1.2, 2.5, 0), 0.1, "wood", 0.7, 6)
    m.tube((0, 1.5, 0), (0, 2.5, 0), 0.02, "wood", 1, 3)
    m.lathe(0, 0, [(0.17, 1.2), (0.24, 1.55), (0.2, 1.55), (0, 1.4)], 7, "wood", 0.7)
    m.solid(-1.35, 1.35, 0, 1.1, -1.35, 1.35)


def build():
    king()
    brazier()
    hedge()
    chapel()
    graves()
    gazebo()
    well()
    cemetery.build()
    gardens.build()
