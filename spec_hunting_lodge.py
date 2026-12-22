import sys, math
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K

b = E.Builder('hunting-lodge', 'Hunting lodge')

HX, HZ, T = 52, 44, 4
IX, IZ = HX - T, HZ - T
STONE_TOP = 38
WALL_TOP = 64
PITCH = 38
TAN = math.tan(math.radians(PITCH))
RIDGE_Y = WALL_TOP + HX * TAN
L = HX / math.cos(math.radians(PITCH))
L_OV = L + 7
Z_ROOF = HZ + 5
BELT0, BELT1 = 36, 40
PLATE0 = 61

# ---------------------------------------------------------------- stone storey
G = 'base'
DOOR = (-12, 12, 0, 36)
GN_W, GN_E = (-40, -28, 14, 32), (28, 40, 14, 32)
GS_W, GS_E = (-40, -28, 12, 32), (28, 40, 12, 32)
GWE = (-10, 10, 12, 32)
E.wall_run(b, G, 'stone_north', 'x', -HX, HX, -HZ, -HZ + T, 0, STONE_TOP,
           [DOOR, GN_W, GN_E], 'OLD_STONE')
E.wall_run(b, G, 'stone_south', 'x', -HX, HX, HZ - T, HZ, 0, STONE_TOP,
           [GS_W, GS_E], 'OLD_STONE')
E.wall_run(b, G, 'stone_west', 'z', -IZ, IZ, -HX, -HX + T, 0, STONE_TOP,
           [GWE], 'OLD_STONE')
E.wall_run(b, G, 'stone_east', 'z', -IZ, IZ, HX - T, HX, 0, STONE_TOP,
           [GWE], 'OLD_STONE')

# ---------------------------------------------------------------- timber storey
G = 'timber'
UN_W, UN_C, UN_E = (-40, -26, 43, 60), (-8, 8, 43, 60), (26, 40, 43, 60)
US_W, US_E = (-36, -22, 43, 60), (22, 36, 43, 60)
UWE = (-10, 10, 43, 60)
E.wall_run(b, G, 'timber_north', 'x', -HX, HX, -HZ, -HZ + T, STONE_TOP, WALL_TOP,
           [UN_W, UN_C, UN_E], 'WOOD_WEATHERED')
E.wall_run(b, G, 'timber_south', 'x', -HX, HX, HZ - T, HZ, STONE_TOP, WALL_TOP,
           [US_W, US_E], 'WOOD_WEATHERED')
E.wall_run(b, G, 'timber_west', 'z', -IZ, IZ, -HX, -HX + T, STONE_TOP, WALL_TOP,
           [UWE], 'WOOD_WEATHERED')
E.wall_run(b, G, 'timber_east', 'z', -IZ, IZ, HX - T, HX, STONE_TOP, WALL_TOP,
           [UWE], 'WOOD_WEATHERED')

# belt beam between storeys
G = 'trim'
b.box('belt_n', G, -HX - 2, BELT0, -HZ - 2, HX + 2, BELT1, -HZ, 'WOOD_DARK')
b.box('belt_s', G, -HX - 2, BELT0, HZ, HX + 2, BELT1, HZ + 2, 'WOOD_DARK')
b.box('belt_w', G, -HX - 2, BELT0, -HZ, -HX, BELT1, HZ, 'WOOD_DARK')
b.box('belt_e', G, HX, BELT0, -HZ, HX + 2, BELT1, HZ, 'WOOD_DARK')
# corner boards and top plates of the timber storey
for nm, x0, x1, z0, z1 in (
        ('cb_nw', -HX - 2, -HX + 4, -HZ - 2, -HZ),
        ('cb_ne', HX - 4, HX + 2, -HZ - 2, -HZ),
        ('cb_sw', -HX - 2, -HX + 4, HZ, HZ + 2),
        ('cb_se', HX - 4, HX + 2, HZ, HZ + 2),
        ('cb_wn', -HX - 2, -HX, -HZ, -HZ + 6),
        ('cb_ws', -HX - 2, -HX, HZ - 6, HZ),
        ('cb_en', HX, HX + 2, -HZ, -HZ + 6),
        ('cb_es', HX, HX + 2, HZ - 6, HZ)):
    b.box(nm, G, x0, BELT1, z0, x1, PLATE0, z1, 'WOOD_DARK')
b.box('plate_n', G, -HX, PLATE0, -HZ - 2, HX, WALL_TOP, -HZ, 'WOOD_DARK')
b.box('plate_s', G, -HX, PLATE0, HZ, HX, WALL_TOP, HZ + 2, 'WOOD_DARK')

# gable boards
K.gable_bands(b, G, 'gable_n', RIDGE_Y, PITCH, WALL_TOP, -HZ, -HZ + T, 'WOOD_WEATHERED', band=3.0)
K.gable_bands(b, G, 'gable_s', RIDGE_Y, PITCH, WALL_TOP, HZ - T, HZ, 'WOOD_WEATHERED', band=3.0)

# ---------------------------------------------------------------- windows
G = 'openings'
# ground storey, north (raised above the porch deck)
for nm, (a0, a1, y0, y1) in (('gnw', GN_W), ('gne', GN_E)):
    K.window(b, G, nm, 'n', a0, a1, y0, y1, -HZ - 1, -HZ + 3, -HZ, -HZ + 2.5)
# ground storey, south / west / east
for nm, (a0, a1, y0, y1) in (('gsw', GS_W), ('gse', GS_E)):
    K.window(b, G, nm, 's', a0, a1, y0, y1, HZ - 3, HZ + 1, HZ - 2, HZ - 0.5)
K.window(b, G, 'gw', 'w', GWE[0], GWE[1], GWE[2], GWE[3], -HX - 1, -HX + 3, -HX, -HX + 2.5)
K.window(b, G, 'ge', 'e', GWE[0], GWE[1], GWE[2], GWE[3], HX - 3, HX + 1, HX - 2, HX - 0.5)
# upper storey
for nm, (a0, a1, y0, y1) in (('unw', UN_W), ('unc', UN_C), ('une', UN_E)):
    K.window(b, G, nm, 'n', a0, a1, y0, y1, -HZ - 1, -HZ + 3, -HZ, -HZ + 2.5)
for nm, (a0, a1, y0, y1) in (('usw', US_W), ('use', US_E)):
    K.window(b, G, nm, 's', a0, a1, y0, y1, HZ - 3, HZ + 1, HZ - 2, HZ - 0.5)
K.window(b, G, 'uw', 'w', UWE[0], UWE[1], UWE[2], UWE[3], -HX - 1, -HX + 3, -HX, -HX + 2.5)
K.window(b, G, 'ue', 'e', UWE[0], UWE[1], UWE[2], UWE[3], HX - 3, HX + 1, HX - 2, HX - 0.5)

# ---------------------------------------------------------------- door
G = 'door'
b.box('door_jamb_w', G, -12, 8, -HZ - 1, -8, 33, -HZ + 3, 'WOOD_DARK')
b.box('door_jamb_e', G, 8, 8, -HZ - 1, 12, 33, -HZ + 3, 'WOOD_DARK')
b.box('door_lintel', G, -12, 33, -HZ - 1, 12, 36, -HZ + 3, 'WOOD_DARK')
b.box('door_leaf', G, -8, 0, -HZ + 1, 8, 33, -HZ + 2, 'WOOD_VARNISH')
for i, (y0, y1) in enumerate(((26, 30), (15, 19), (5, 9))):
    b.box('door_ledge_%d' % i, G, -8, y0, -HZ, 8, y1, -HZ + 1, 'WOOD_DARK')
b.box('door_handle', G, 3, 17, -HZ - 1, 5, 23, -HZ, 'BRASS')

# ---------------------------------------------------------------- porch
G = 'porch'
b.box('porch_deck', G, -30, 4, -72, 30, 8, -HZ, 'WOOD_WEATHERED')
b.box('porch_step', G, -12, 0, -78, 12, 4, -72, 'DRESSED_STONE')
b.box('porch_pier_w', G, -29, 0, -70, -21, 4, -60, 'OLD_STONE')
b.box('porch_pier_e', G, 21, 0, -70, 29, 4, -60, 'OLD_STONE')
for i, (x0, x1) in enumerate(((-27, -24), (-8, -5), (5, 8), (24, 27))):
    b.box('porch_post_%d' % i, G, x0, 8, -69, x1, WALL_TOP, -66, 'WOOD_DARK')
for i, (x0, x1) in enumerate(((-24, -8), (-5, 5), (8, 24))):
    b.box('porch_rail_%d' % i, G, x0, 14, -68, x1, 16, -67, 'WOOD_DARK')
b.box('porch_canopy', G, -30, WALL_TOP, -70, 30, WALL_TOP + 3, -HZ, 'CORRUGATED')
b.box('porch_fascia', G, -30, WALL_TOP, -71, 30, WALL_TOP + 2, -70, 'WOOD_DARK')
b.box('sign_board', G, -16, WALL_TOP - 8, -72, 16, WALL_TOP, -71, 'SIGN_GREEN')
# porch bench
b.box('bench_seat', G, -22, 18, -67, -14, 22, -58, 'WOOD_LIGHT')
b.box('bench_back', G, -22, 22, -68, -14, 32, -67, 'WOOD_LIGHT')
b.box('bench_leg_w', G, -22, 8, -66, -20, 18, -62, 'WOOD_LIGHT')
b.box('bench_leg_e', G, -16, 8, -66, -14, 18, -62, 'WOOD_LIGHT')
# door lanterns
for nm, x0, x1 in (('w', -16, -13), ('e', 13, 16)):
    b.box('lantern_arm_%s' % nm, G, x0, 26, -HZ - 4, x1, 28, -HZ, 'WOOD_DARK')
    b.box('lantern_%s' % nm, G, x0, 20, -HZ - 4, x1, 26, -HZ - 3, 'GLOW')

# ---------------------------------------------------------------- roof
G = 'roof'
CH_Z0, CH_Z1 = 6, 22
SEG = ((-Z_ROOF, CH_Z0), (CH_Z1, Z_ROOF))
for sign, sn in ((1, 'e'), (-1, 'w')):
    for si, (z0, z1) in enumerate(SEG):
        K.slope_box(b, 'sheet_%s_a%d' % (sn, si), G, RIDGE_Y, PITCH, sign, 0, 14, 0, 3,
                    z0, z1, 'CORRUGATED')
        K.slope_box(b, 'ridge_cap_%s_%d' % (sn, si), G, RIDGE_Y, PITCH, sign, 0, 5, 3, 5,
                    z0, z1, 'WOOD_DARK')
    K.slope_box(b, 'sheet_%s_b' % sn, G, RIDGE_Y, PITCH, sign, 14, L_OV, 0, 3,
                -Z_ROOF, Z_ROOF, 'CORRUGATED')
    K.slope_box(b, 'flashing_%s' % sn, G, RIDGE_Y, PITCH, sign, 12.7, 14, 0, 3,
                CH_Z0, CH_Z1, 'DARK_STEEL')
    for i, zc in enumerate(range(-46, 47, 8)):
        if CH_Z0 - 2 < zc < CH_Z1 + 2:
            continue
        K.slope_box(b, 'rib_%s_%d' % (sn, i), G, RIDGE_Y, PITCH, sign, 6, L_OV - 1,
                    3, 4.2, zc - 0.8, zc + 0.8, 'CORRUGATED')
    K.slope_box(b, 'barge_%s_n' % sn, G, RIDGE_Y, PITCH, sign, 4.5, L_OV, -5, 0,
                -Z_ROOF - 1, -Z_ROOF, 'WOOD_DARK')
    K.slope_box(b, 'barge_%s_s' % sn, G, RIDGE_Y, PITCH, sign, 4.5, L_OV, -5, 0,
                Z_ROOF, Z_ROOF + 1, 'WOOD_DARK')

# ---------------------------------------------------------------- chimney
G = 'chimney'
b.box('chimney_stack', G, -10, 0, CH_Z0, 10, 116, CH_Z1, 'OLD_STONE')
b.box('chimney_cap', G, -13, 116, CH_Z0 - 3, 13, 120, CH_Z1 + 3, 'DRESSED_STONE')
b.box('chimney_pot', G, -5, 120, CH_Z0 + 4, 5, 126, CH_Z1 - 4, 'DARK_STEEL')
b.box('chimney_cowl', G, -7, 126, CH_Z0 + 2, 7, 128, CH_Z1 - 2, 'IRON')

# ---------------------------------------------------------------- details
G = 'details'
for i, (z0, z1) in enumerate(((20, 26), (27, 33), (34, 40))):
    b.box('woodpile_r0_%d' % i, G, -62, 0, z0, -HX, 8, z1, 'WOOD_LIGHT')
for i, (z0, z1) in enumerate(((22, 28), (29, 35))):
    b.box('woodpile_r1_%d' % i, G, -62, 8, z0, -HX, 16, z1, 'WOOD_LIGHT')
b.box('woodpile_r2_0', G, -62, 16, 24, -HX, 24, 30, 'WOOD_LIGHT')
b.box('rain_barrel', G, HX, 0, -30, HX + 8, 22, -22, 'ZINC')
b.box('rain_barrel_lid', G, HX, 22, -31, HX + 9, 25, -21, 'WOOD_WEATHERED')

if __name__ == '__main__':
    E.build(b, '/root/out')
