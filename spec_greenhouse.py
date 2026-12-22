import sys, math
sys.path.insert(0, '/root')
import envbuild as E

b = E.Builder('greenhouse', 'Greenhouse')

HX, HZ, T = 40, 56, 5
IX, IZ = HX - T, HZ - T          # inner faces 35 / 51
PLINTH = 18
RAIL1 = 23
GLASS1 = 61
WALL_TOP = 66
PITCH = 28
RIDGE_Y = WALL_TOP + HX * math.tan(math.radians(PITCH))
L = HX / math.cos(math.radians(PITCH))      # ridge to eave along the slope
L_OV = L + 8                                 # with eave overhang
GABLE_L = 39.0
Z_ROOF = 62
Z_GUTTER = 55


def slope_box(name, group, sign, x0, x1, y0, y1, z0, z1, mat, z_over=None):
    """Rotated slab in the roof plane. sign +1 east slope (descends toward +x)."""
    if sign > 0:
        frm = [x0, RIDGE_Y + y0, z0]
        to = [x1, RIDGE_Y + y1, z1]
        rot = [0, 0, -PITCH]
    else:
        frm = [-x1, RIDGE_Y + y0, z0]
        to = [-x0, RIDGE_Y + y1, z1]
        rot = [0, 0, PITCH]
    return b.box(name, group, frm[0], frm[1], frm[2], to[0], to[1], to[2], mat,
                 rot=rot, origin=[0, RIDGE_Y, 0])


# ---------------------------------------------------------------- plinth
G = 'plinth'
DOOR = [(-16, 16, 0, 18)]
# north wall (z -56..-51), cut at the door
E.wall_run(b, G, 'plinth_north', 'x', -HX, HX, -HZ, -HZ + T, 0, PLINTH, DOOR, 'BRICK')
E.wall_run(b, G, 'plinth_south', 'x', -HX, HX, HZ - T, HZ, 0, PLINTH, [], 'BRICK')
E.wall_run(b, G, 'plinth_west', 'z', -IZ, IZ, -HX, -HX + T, 0, PLINTH, [], 'BRICK')
E.wall_run(b, G, 'plinth_east', 'z', -IZ, IZ, HX - T, HX, 0, PLINTH, [], 'BRICK')

# ---------------------------------------------------------------- timber frame
G = 'frame'
for side, zc in (('north', (-HZ, -HZ + T)), ('south', (HZ - T, HZ))):
    ops = [(-16, 16, 0, 23)] if side == 'north' else []
    E.wall_run(b, G, 'rail_%s' % side, 'x', -HX, HX, zc[0], zc[1], PLINTH, RAIL1, ops, 'WOOD_PAINT')
    b.box('plate_%s' % side, G, -HX, GLASS1, zc[0], HX, WALL_TOP, zc[1], 'WOOD_PAINT')
for side, xc in (('west', (-HX, -HX + T)), ('east', (HX - T, HX))):
    E.wall_run(b, G, 'rail_%s' % side, 'z', -IZ, IZ, xc[0], xc[1], PLINTH, RAIL1, [], 'WOOD_PAINT')
    b.box('plate_%s' % side, G, xc[0], GLASS1, -IZ, xc[1], WALL_TOP, IZ, 'WOOD_PAINT')

# verticals: north wall
for nm, x0, x1, y0 in (('post_nw', -HX, -HX + 6, RAIL1), ('post_ne', HX - 6, HX, RAIL1),
                       ('door_post_w', -16, -12, 0), ('door_post_e', 12, 16, 0),
                       ('mullion_n_w', -26, -23, RAIL1), ('mullion_n_e', 23, 26, RAIL1)):
    b.box(nm, G, x0, y0, -HZ, x1, GLASS1, -HZ + T, 'WOOD_PAINT')
# south wall
for nm, x0, x1 in (('post_sw', -HX, -HX + 6), ('post_se', HX - 6, HX),
                   ('mullion_s_w', -14, -11), ('mullion_s_e', 11, 14)):
    b.box(nm, G, x0, RAIL1, HZ - T, x1, GLASS1, HZ, 'WOOD_PAINT')
# long walls: mullions every 17 units, 3 wide
for side, xc in (('west', (-HX, -HX + T)), ('east', (HX - T, HX))):
    for i, zc in enumerate((-34, -17, 0, 17, 34)):
        b.box('mullion_%s_%d' % (side, i), G, xc[0], RAIL1, zc - 1.5, xc[1], GLASS1, zc + 1.5, 'WOOD_PAINT')
# transom over the door
b.box('door_transom', G, -12, 52, -HZ, 12, 56, -HZ + T, 'WOOD_PAINT')
# king post at the apex of each gable
for gname, zc in (('north', (-HZ, -HZ + T)), ('south', (HZ - T, HZ))):
    b.box('gable_post_%s' % gname, G, -2, WALL_TOP, zc[0], 2, RIDGE_Y - 2.5, zc[1], 'WOOD_PAINT')

# ---------------------------------------------------------------- glazing
G = 'glazing'
GZ0, GZ1 = -HZ + 1, -HZ + 3      # 2 thick, recessed 1 unit from the outer face
glass_north = [(-34, -26, RAIL1, GLASS1), (-23, -16, RAIL1, GLASS1),
               (16, 23, RAIL1, GLASS1), (26, 34, RAIL1, GLASS1),
               (-12, 12, 56, GLASS1)]
for i, (x0, x1, y0, y1) in enumerate(glass_north):
    b.box('glass_north_%d' % i, G, x0, y0, GZ0, x1, y1, GZ1, 'GLASS')
glass_south = [(-34, -14, RAIL1, GLASS1), (-11, 11, RAIL1, GLASS1), (14, 34, RAIL1, GLASS1)]
for i, (x0, x1, y0, y1) in enumerate(glass_south):
    b.box('glass_south_%d' % i, G, x0, y0, HZ - 3, x1, y1, HZ - 1, 'GLASS')
zc_list = [-IZ, -35.5, -32.5, -18.5, -15.5, -1.5, 1.5, 15.5, 18.5, 32.5, 35.5, IZ]
for side, xc in (('west', (-HX + 1, -HX + 3)), ('east', (HX - 3, HX - 1))):
    for i in range(0, len(zc_list), 2):
        b.box('glass_%s_%d' % (side, i // 2), G, xc[0], RAIL1, zc_list[i], xc[1], GLASS1, zc_list[i + 1], 'GLASS')

# gable glazing: rotated slabs under the roof plane
for gname, z0, z1 in (('north', -HZ, -HZ + 3), ('south', HZ - 3, HZ)):
    for sign, sname in ((1, 'e'), (-1, 'w')):
        slope_box('gable_glass_%s_%s' % (gname, sname), G, sign, 4.3, GABLE_L, -3.0, 0.0, z0, z1, 'GLASS')

# ---------------------------------------------------------------- roof
G = 'roof'
for sign, sname in ((1, 'e'), (-1, 'w')):
    slope_box('roof_slope_%s' % sname, G, sign, 0.0, L_OV, 0.0, 3.0, -Z_ROOF, Z_ROOF, 'GLASS')
    for i, zc in enumerate(range(-HZ, HZ + 1, 14)):
        slope_box('roof_rafter_%s_%d' % (sname, i), G, sign, 0.0, L_OV, 3.0, 6.5, zc - 1.5, zc + 1.5, 'WOOD_PAINT')
    # barge boards hanging under the roof edge at both gables
    slope_box('barge_%s_north' % sname, G, sign, 4.3, L_OV, -5.0, 0.0, -HZ - 3, -HZ, 'WOOD_PAINT')
    slope_box('barge_%s_south' % sname, G, sign, 4.3, L_OV, -5.0, 0.0, HZ, HZ + 3, 'WOOD_PAINT')
    # gutter along the eave
    b.box('gutter_%s' % sname, G, 43 if sign > 0 else -50, 59, -Z_GUTTER,
          50 if sign > 0 else -43, 62, Z_GUTTER, 'ZINC')
    # gutter brackets tying the gutter to the wall plate
    for zi, zc in enumerate((-40, 40)):
        b.box('gutter_bracket_%s_%d' % (sname, zi), G, 40 if sign > 0 else -43, 60, zc - 1,
              43 if sign > 0 else -40, 61.5, zc + 1, 'ZINC')
    # two downpipes at the south end of each long wall
    b.box('downpipe_%s' % sname, G, 41 if sign > 0 else -44, 3, 52,
          44 if sign > 0 else -41, 59, 55, 'ZINC')
b.box('ridge_cap', G, -6, RIDGE_Y + 5.76, -Z_ROOF, 6, RIDGE_Y + 9.5, Z_ROOF, 'WOOD_PAINT')
# ridge finial vent
b.box('ridge_vent', G, -4, RIDGE_Y + 9.5, 40, 4, RIDGE_Y + 15, 48, 'ZINC')
b.box('ridge_vent_cap', G, -7, RIDGE_Y + 15, 37, 7, RIDGE_Y + 18, 51, 'ZINC')

# ---------------------------------------------------------------- door
G = 'door'
b.box('threshold', G, -12, 0, -HZ, 12, 3, -HZ + T, 'DRESSED_STONE')
for s, x0, x1 in ((0, -12, 0), (1, 0, 12)):
    b.box('leaf%d_stile_w' % s, G, x0, 3, -HZ + 1, x0 + 3, 52, -HZ + 4, 'WOOD_PAINT')
    b.box('leaf%d_stile_e' % s, G, x1 - 3, 3, -HZ + 1, x1, 52, -HZ + 4, 'WOOD_PAINT')
    b.box('leaf%d_top' % s, G, x0 + 3, 46, -HZ + 1, x1 - 3, 52, -HZ + 4, 'WOOD_PAINT')
    b.box('leaf%d_mid' % s, G, x0 + 3, 19, -HZ + 1, x1 - 3, 23, -HZ + 4, 'WOOD_PAINT')
    b.box('leaf%d_panel' % s, G, x0 + 3, 3, -HZ + 1.5, x1 - 3, 19, -HZ + 3.5, 'WOOD_VARNISH')
    b.box('leaf%d_glass' % s, G, x0 + 3, 23, -HZ + 2, x1 - 3, 46, -HZ + 3, 'GLASS')
b.box('handle', G, -3, 26, -HZ - 1, 1, 32, -HZ + 1, 'BRASS')

# ---------------------------------------------------------------- interior
G = 'interior'
b.box('floor_slab', G, -IX, 0, -IZ, IX, 2, IZ, 'LIGHT_CONCRETE')
# potting bench along the west wall
b.box('bench_top', G, -34, 26, -30, -24, 29, 18, 'WOOD_LIGHT')
for i, (x0, z0) in enumerate(((-34, -30), (-34, 15), (-27, -30), (-27, 15))):
    b.box('bench_leg_%d' % i, G, x0, 2, z0, x0 + 3, 26, z0 + 3, 'WOOD_LIGHT')
b.box('bench_shelf', G, -31, 12, -27, -27, 14, 15, 'WOOD_LIGHT')
# pots and plants on the bench
for i, z0 in enumerate((-26, -12, 4)):
    b.box('pot_%d' % i, G, -32, 29, z0, -26, 35, z0 + 6, 'OLD_BRICK')
    b.box('plant_%d' % i, G, -33, 35, z0 - 1, -25, 45, z0 + 7, 'FOLIAGE' if i != 1 else 'FOLIAGE_LIGHT')
# raised planting bed along the east side
b.box('bed_soil', G, 19, 2, -40, 30, 10, 40, 'SOIL')
b.box('bed_frame_w', G, 17, 2, -42, 19, 12, 42, 'WOOD_WEATHERED')
b.box('bed_frame_e', G, 30, 2, -42, 32, 12, 42, 'WOOD_WEATHERED')
b.box('bed_frame_n', G, 19, 2, -42, 30, 12, -40, 'WOOD_WEATHERED')
b.box('bed_frame_s', G, 19, 2, 40, 30, 12, 42, 'WOOD_WEATHERED')
for i, zc in enumerate((-30, -16, -2, 12, 26)):
    b.box('crop_%d' % i, G, 21, 10, zc, 28, 20, zc + 8, 'FOLIAGE' if i % 2 == 0 else 'FOLIAGE_LIGHT')
# two tall tomato canes near the south gable
b.box('cane_a', G, 22, 10, 34, 24, 44, 36, 'WOOD_RAW')
b.box('cane_b', G, 27, 10, 34, 29, 40, 36, 'WOOD_RAW')
b.box('cane_a_leaf', G, 20, 24, 32, 22, 38, 38, 'FOLIAGE_LIGHT')
b.box('cane_b_leaf', G, 29, 20, 32, 30, 34, 38, 'FOLIAGE')

# ---------------------------------------------------------------- site
G = 'site'
b.box('path', G, -16, 0, -78, 16, 2, -HZ, 'LIGHT_CONCRETE')
b.box('water_butt', G, -52, 0, -30, -HX, 22, -20, 'ZINC')
b.box('water_butt_lid', G, -53, 22, -31, -HX, 25, -19, 'WOOD_WEATHERED')
b.box('water_butt_tap', G, -49, 5, -34, -45, 8, -30, 'BRASS')
b.box('log_store', G, -52, 0, 20, -HX, 14, 36, 'WOOD_WEATHERED')
b.box('log_store_top', G, -53, 14, 19, -HX, 16, 37, 'WOOD_WEATHERED')

if __name__ == '__main__':
    E.build(b, '/root/out')
