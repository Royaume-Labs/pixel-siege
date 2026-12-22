import sys, math
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K

b = E.Builder('ranger-hut', 'Ranger hut')

HX, HZ, T = 36, 28, 4
IZ = HZ - T
PL = 10
WALL_TOP = 42
PITCH = 35
TAN = math.tan(math.radians(PITCH))
RIDGE_Y = WALL_TOP + HX * TAN
L = HX / math.cos(math.radians(PITCH))
L_OV = L + 6
Z_ROOF = HZ + 4

# ---------------------------------------------------------------- plinth
G = 'plinth'
b.box('plinth_base', G, -HX - 2, 0, -HZ - 2, HX + 2, PL, HZ + 2, 'OLD_STONE')

# ---------------------------------------------------------------- walls
G = 'walls'
DOOR = (-10, 10, PL, 40)
WIN_NW = (-28, -16, 22, 36)
WIN_NE = (16, 28, 22, 36)
WIN_SW = (-26, -14, 22, 36)
WIN_SE = (14, 26, 22, 36)
WIN_W = (-7, 7, 22, 36)
E.wall_run(b, G, 'wall_north', 'x', -HX, HX, -HZ, -HZ + T, PL, WALL_TOP,
           [DOOR, WIN_NW, WIN_NE], 'WOOD_WEATHERED')
E.wall_run(b, G, 'wall_south', 'x', -HX, HX, HZ - T, HZ, PL, WALL_TOP,
           [WIN_SW, WIN_SE], 'WOOD_WEATHERED')
E.wall_run(b, G, 'wall_west', 'z', -IZ, IZ, -HX, -HX + T, PL, WALL_TOP,
           [WIN_W], 'WOOD_WEATHERED')
E.wall_run(b, G, 'wall_east', 'z', -IZ, IZ, HX - T, HX, PL, WALL_TOP,
           [], 'WOOD_WEATHERED')

# corner boards and top trim band
for nm, x0, x1, z0, z1 in (
        ('corner_nw', -HX - 1, -HX + 3, -HZ - 1, -HZ),
        ('corner_ne', HX - 3, HX + 1, -HZ - 1, -HZ),
        ('corner_sw', -HX - 1, -HX + 3, HZ, HZ + 1),
        ('corner_se', HX - 3, HX + 1, HZ, HZ + 1),
        ('post_nw', -HX - 1, -HX, -HZ, -HZ + 5),
        ('post_sw', -HX - 1, -HX, HZ - 5, HZ),
        ('post_ne', HX, HX + 1, -HZ, -HZ + 5),
        ('post_se', HX, HX + 1, HZ - 5, HZ)):
    b.box(nm, G, x0, PL, z0, x1, 38, z1, 'WOOD_DARK')
b.box('trim_nw', G, -HX - 1, 38, -HZ - 1, -11, 40, -HZ, 'WOOD_PAINT')
b.box('trim_ne', G, 11, 38, -HZ - 1, HX + 1, 40, -HZ, 'WOOD_PAINT')
b.box('trim_s', G, -HX - 1, 38, HZ, HX + 1, 40, HZ + 1, 'WOOD_PAINT')
b.box('trim_w', G, -HX - 1, 38, -HZ, -HX, 40, HZ, 'WOOD_PAINT')
b.box('trim_e', G, HX, 38, -HZ, HX + 1, 40, HZ, 'WOOD_PAINT')

# gable boards (stepped, under the roof plane)
K.gable_bands(b, G, 'gable_n', RIDGE_Y, PITCH, WALL_TOP, -HZ, -HZ + T, 'WOOD_WEATHERED')
K.gable_bands(b, G, 'gable_s', RIDGE_Y, PITCH, WALL_TOP, HZ - T, HZ, 'WOOD_WEATHERED')

# ---------------------------------------------------------------- windows
G = 'openings'
K.window(b, G, 'win_nw', 'n', WIN_NW[0], WIN_NW[1], WIN_NW[2], WIN_NW[3],
         -HZ - 1, -HZ + 3, -HZ, -HZ + 2.5)
K.window(b, G, 'win_ne', 'n', WIN_NE[0], WIN_NE[1], WIN_NE[2], WIN_NE[3],
         -HZ - 1, -HZ + 3, -HZ, -HZ + 2.5)
K.window(b, G, 'win_sw', 's', WIN_SW[0], WIN_SW[1], WIN_SW[2], WIN_SW[3],
         HZ - 3, HZ + 1, HZ - 2, HZ - 0.5)
K.window(b, G, 'win_se', 's', WIN_SE[0], WIN_SE[1], WIN_SE[2], WIN_SE[3],
         HZ - 3, HZ + 1, HZ - 2, HZ - 0.5)
K.window(b, G, 'win_w', 'w', WIN_W[0], WIN_W[1], WIN_W[2], WIN_W[3],
         -HX - 1, -HX + 3, -HX, -HX + 2.5)

# ---------------------------------------------------------------- door
G = 'door'
b.box('door_jamb_w', G, -10, PL, -HZ - 1, -7, 37, -HZ + 3, 'WOOD_DARK')
b.box('door_jamb_e', G, 7, PL, -HZ - 1, 10, 37, -HZ + 3, 'WOOD_DARK')
b.box('door_lintel', G, -10, 37, -HZ - 1, 10, 40, -HZ + 3, 'WOOD_DARK')
b.box('door_leaf', G, -7, PL, -HZ + 1, 7, 37, -HZ + 2, 'WOOD_VARNISH')
for i, (y0, y1) in enumerate(((30, 34), (19, 23), (11, 15))):
    b.box('door_ledge_%d' % i, G, -7, y0, -HZ, 7, y1, -HZ + 1, 'WOOD_DARK')
b.box('door_handle', G, 3, 21, -HZ - 1, 5, 27, -HZ, 'BRASS')

# ---------------------------------------------------------------- porch
G = 'porch'
b.box('porch_deck', G, -20, 6, -42, 20, 10, -30, 'WOOD_WEATHERED')
b.box('porch_step', G, -8, 0, -46, 8, 6, -42, 'DRESSED_STONE')
b.box('porch_pier_w', G, -19, 0, -41, -15, 6, -37, 'OLD_STONE')
b.box('porch_pier_e', G, 15, 0, -41, 19, 6, -37, 'OLD_STONE')
b.box('porch_post_w', G, -18, 10, -39, -15, 42, -36, 'WOOD_DARK')
b.box('porch_post_e', G, 15, 10, -39, 18, 42, -36, 'WOOD_DARK')
b.box('porch_canopy', G, -21, 42, -43, 21, 45, -28, 'CORRUGATED')
b.box('porch_fascia', G, -21, 42, -44, 21, 44, -43, 'WOOD_DARK')
b.box('sign_chain_w', G, -7, 39, -35, -6, 42, -34, 'DARK_STEEL')
b.box('sign_chain_e', G, 6, 39, -35, 7, 42, -34, 'DARK_STEEL')
b.box('sign_board', G, -9, 32, -35, 9, 39, -33.5, 'SIGN_GREEN')

# ---------------------------------------------------------------- roof
G = 'roof'
for sign, sn in ((1, 'e'), (-1, 'w')):
    K.slope_box(b, 'sheet_%s' % sn, G, RIDGE_Y, PITCH, sign, 0, L_OV, 0, 3,
                -Z_ROOF, Z_ROOF, 'CORRUGATED')
    K.slope_box(b, 'ridge_cap_%s' % sn, G, RIDGE_Y, PITCH, sign, 0, 5, 3, 5,
                -Z_ROOF, Z_ROOF, 'WOOD_DARK')
    for i, zc in enumerate(range(-28, 29, 8)):
        K.slope_box(b, 'rib_%s_%d' % (sn, i), G, RIDGE_Y, PITCH, sign, 6, L_OV - 1,
                    3, 4.2, zc - 0.8, zc + 0.8, 'CORRUGATED')
    K.slope_box(b, 'barge_%s_n' % sn, G, RIDGE_Y, PITCH, sign, 4.5, L_OV, -4.5, 0,
                -Z_ROOF - 1, -Z_ROOF, 'WOOD_DARK')
    K.slope_box(b, 'barge_%s_s' % sn, G, RIDGE_Y, PITCH, sign, 4.5, L_OV, -4.5, 0,
                Z_ROOF, Z_ROOF + 1, 'WOOD_DARK')
b.box('gable_vent', G, -3, 59, -HZ - 1, 3, 62, -HZ, 'WOOD_DARK')

# ---------------------------------------------------------------- chimney
G = 'chimney'
b.box('flue_pipe', G, HX, 30, -2, 43, 34, 2, 'IRON')
b.box('stack_base', G, 42, 0, -8, 52, 8, 8, 'DRESSED_STONE')
b.box('stack', G, 43, 8, -7, 51, 72, 7, 'OLD_STONE')
b.box('stack_cap', G, 42, 72, -8, 52, 75, 8, 'DRESSED_STONE')
b.box('flue_pot', G, 44, 75, -4, 50, 80, 4, 'DARK_STEEL')
b.box('flue_cowl', G, 43, 80, -5, 51, 82, 5, 'IRON')

# ---------------------------------------------------------------- details
G = 'details'
for i, (z0, z1) in enumerate(((-12, -6), (-5, 1), (2, 8))):
    b.box('woodpile_r0_%d' % i, G, -46, 0, z0, -38, 6, z1, 'WOOD_LIGHT')
for i, (z0, z1) in enumerate(((-10, -4), (-3, 3))):
    b.box('woodpile_r1_%d' % i, G, -46, 6, z0, -38, 12, z1, 'WOOD_LIGHT')
b.box('woodpile_r2_0', G, -46, 12, -8, -38, 18, -2, 'WOOD_LIGHT')
b.box('rain_barrel', G, -46, 0, 14, -38, 22, 22, 'ZINC')
b.box('rain_barrel_lid', G, -47, 22, 13, -37, 25, 23, 'WOOD_WEATHERED')
b.box('block', G, 20, 0, -42, 30, 14, -34, 'WOOD_WEATHERED')
b.box('axe_handle', G, 24, 14, -39, 26, 26, -37, 'WOOD_LIGHT')
b.box('axe_head', G, 22, 26, -40, 28, 30, -36, 'DARK_STEEL')

if __name__ == '__main__':
    E.build(b, '/root/out')
