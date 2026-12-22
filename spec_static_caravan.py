import sys, math
sys.path.insert(0, '/root')
import envbuild as E

b = E.Builder('static-caravan', 'Static caravan')

HX, HZ, T = 22, 56, 4
IX, IZ = HX - T, HZ - T
FLOOR = 12
SKIRT1 = 20
WALL_TOP = 52
W1, W2 = 'FIBREGLASS', 'PAINTED_STEEL'
ROOFM = 'ALUMINIUM'
ROOF = 'roof'


def window_x(prefix, group, zout, inward, x0, x1, y0, y1, sill=True):
    """Window in a north/south wall (runs along x). zout = outer face, inward = +1/-1."""
    zf0 = min(zout, zout + inward * 2)
    zf1 = max(zout, zout + inward * 2)
    zs = min(zout, zout + inward * 1)  # glass slot starts 1 unit inside the face
    zg0, zg1 = (zs, zs + 1) if inward > 0 else (zs - 1, zs)
    zg0, zg1 = min(zg0, zg1), max(zg0, zg1)
    b.box('%s_frame_b' % prefix, group, x0, y0, zf0, x1, y0 + 2, zf1, 'PLASTIC')
    b.box('%s_frame_t' % prefix, group, x0, y1 - 2, zf0, x1, y1, zf1, 'PLASTIC')
    b.box('%s_frame_l' % prefix, group, x0, y0 + 2, zf0, x0 + 2, y1 - 2, zf1, 'PLASTIC')
    b.box('%s_frame_r' % prefix, group, x1 - 2, y0 + 2, zf0, x1, y1 - 2, zf1, 'PLASTIC')
    panes = [(x0 + 2, x1 - 2)]
    if x1 - x0 >= 18:
        xm = (x0 + x1) / 2
        b.box('%s_mullion' % prefix, group, xm - 1, y0 + 2, zf0, xm + 1, y1 - 2, zf1, 'PLASTIC')
        panes = [(x0 + 2, xm - 1), (xm + 1, x1 - 2)]
    for i, (pa, pb) in enumerate(panes):
        b.box('%s_glass_%d' % (prefix, i), group, pa, y0 + 2, zf0 + 1 if inward > 0 else zg0,
              pb, y1 - 2, zf1 - 1 if inward < 0 else zg1, 'GLASS')
    if sill:
        b.box('%s_sill' % prefix, group, x0 - 2, y0 - 2, min(zout, zout - inward * 0) - 0 if inward > 0 else zout,
              x1 + 2, y0, zout + 0 if inward > 0 else zout, 'ALUMINIUM') if False else None
        so = zout
        s0, s1 = (so, so - 2) if inward > 0 else (so, so + 2)
        b.box('%s_sill' % prefix, group, x0 - 2, y0 - 2, min(s0, s1), x1 + 2, y0, max(s0, s1), 'ALUMINIUM')


def window_z(prefix, group, xout, inward, z0, z1, y0, y1):
    """Window in an east/west wall (runs along z). xout = outer face, inward = +1/-1."""
    xf0, xf1 = sorted((xout, xout + inward * 2))
    xg0, xg1 = sorted((xout + inward * 1, xout + inward * 2))
    b.box('%s_frame_b' % prefix, group, xf0, y0, z0, xf1, y0 + 2, z1, 'PLASTIC')
    b.box('%s_frame_t' % prefix, group, xf0, y1 - 2, z0, xf1, y1, z1, 'PLASTIC')
    b.box('%s_frame_l' % prefix, group, xf0, y0 + 2, z0, xf1, y1 - 2, z0 + 2, 'PLASTIC')
    b.box('%s_frame_r' % prefix, group, xf0, y0 + 2, z1 - 2, xf1, y1 - 2, z1, 'PLASTIC')
    panes = [(z0 + 2, z1 - 2)]
    if z1 - z0 >= 18:
        zm = (z0 + z1) / 2
        b.box('%s_mullion' % prefix, group, xf0, y0 + 2, zm - 1, xf1, y1 - 2, zm + 1, 'PLASTIC')
        panes = [(z0 + 2, zm - 1), (zm + 1, z1 - 2)]
    for i, (pa, pb) in enumerate(panes):
        b.box('%s_glass_%d' % (prefix, i), group, xg0, y0 + 2, pa, xg1, y1 - 2, pb, 'GLASS')
    s0, s1 = sorted((xout, xout - inward * 2))
    b.box('%s_sill' % prefix, group, s0, y0 - 2, z0 - 2, s1, y0, z1 + 2, 'ALUMINIUM')


# ------------------------------------------------------------------ body shell
G = 'body'
E.wall_run(b, G, 'skirt_n', 'x', -HX, HX, -HZ, -HZ + T, FLOOR, SKIRT1, [], W2)
E.wall_run(b, G, 'skirt_s', 'x', -HX, HX, HZ - T, HZ, FLOOR, SKIRT1, [], W2)
E.wall_run(b, G, 'skirt_w', 'z', -IZ, IZ, -HX, -HX + T, FLOOR, SKIRT1, [], W2)
E.wall_run(b, G, 'skirt_e', 'z', -IZ, IZ, HX - T, HX, FLOOR, SKIRT1, [(-44, -30, FLOOR, SKIRT1)], W2)

E.wall_run(b, G, 'wall_n', 'x', -HX, HX, -HZ, -HZ + T, SKIRT1, WALL_TOP, [(-10, 10, 30, 44)], W1)
E.wall_run(b, G, 'wall_s', 'x', -HX, HX, HZ - T, HZ, SKIRT1, WALL_TOP, [(-12, 12, 30, 44)], W1)
E.wall_run(b, G, 'wall_w', 'z', -IZ, IZ, -HX, -HX + T, SKIRT1, WALL_TOP,
           [(-46, -26, 28, 44), (-14, 6, 28, 44), (18, 38, 28, 44)], W1)
E.wall_run(b, G, 'wall_e', 'z', -IZ, IZ, HX - T, HX, SKIRT1, WALL_TOP,
           [(-44, -30, 20, 48), (-18, 2, 30, 44), (14, 34, 30, 44)], W1)


# ------------------------------------------------------------------ openings
G = 'openings'
window_x('win_n', G, -HZ, 1, -10, 10, 30, 44)
window_x('win_s', G, HZ, -1, -12, 12, 30, 44)
window_z('win_w0', G, -HX, 1, -46, -26, 28, 44)
window_z('win_w1', G, -HX, 1, -14, 6, 28, 44)
window_z('win_w2', G, -HX, 1, 18, 38, 28, 44)
window_z('win_e0', G, HX, -1, -18, 2, 30, 44)
window_z('win_e1', G, HX, -1, 14, 34, 30, 44)

# ------------------------------------------------------------------ door + steps
G = 'door'
b.box('threshold', G, HX - T, FLOOR, -44, HX, FLOOR + 2, -30, 'ALUMINIUM')
b.box('door_post_n', G, 20, 14, -44, 22, 48, -42, 'PLASTIC')
b.box('door_post_s', G, 20, 14, -32, 22, 48, -30, 'PLASTIC')
b.box('door_lintel', G, 20, 46, -42, 22, 48, -32, 'PLASTIC')
b.box('door_leaf_lower', G, 20, 14, -42, 21.5, 28, -32, W2)
b.box('door_leaf_upper', G, 20, 42, -42, 21.5, 46, -32, W2)
b.box('door_leaf_n', G, 20, 28, -42, 21.5, 42, -40, W2)
b.box('door_leaf_s', G, 20, 28, -34, 21.5, 42, -32, W2)
b.box('door_glass', G, 20.4, 28, -40, 21.1, 42, -34, 'GLASS')
b.box('door_handle', G, 21.5, 26, -35, 22.5, 32, -33, 'BRASS')
b.box('door_light', G, HX, 49, -40, HX + 1, 51, -34, 'GLOW')
b.box('step_1', G, 22, 9, -42, 30, 12, -32, 'ALUMINIUM')
b.box('step_2', G, 30, 6, -42, 38, 9, -32, 'ALUMINIUM')
b.box('step_3', G, 38, 3, -42, 46, 6, -32, 'DARK_STEEL')

# ------------------------------------------------------------------ roof
G = ROOF
b.box('roof_low', G, -HX - 1, WALL_TOP, -HZ - 1, HX + 1, WALL_TOP + 3, HZ + 1, ROOFM)
b.box('roof_mid', G, -18, WALL_TOP + 3, -HZ - 1, 18, WALL_TOP + 5, HZ + 1, ROOFM)
b.box('roof_top', G, -12, WALL_TOP + 5, -HZ - 1, 12, WALL_TOP + 6.5, HZ + 1, ROOFM)
b.box('roof_vent', G, 2, WALL_TOP + 6.5, 6, 10, WALL_TOP + 10, 14, ROOFM)
b.box('roof_vent_cap', G, 0, WALL_TOP + 10, 4, 12, WALL_TOP + 11.5, 16, ROOFM)
b.box('roof_flue', G, -12, WALL_TOP + 6.5, -40, -6, WALL_TOP + 9, -34, 'DARK_STEEL')
b.box('roof_flue_cap', G, -14, WALL_TOP + 9, -42, -4, WALL_TOP + 10.5, -32, 'ZINC')

# ------------------------------------------------------------------ chassis
G = 'chassis'
b.box('rail_w', G, -14, 6, -HZ, -10, 11, 52, 'DARK_STEEL')
b.box('rail_e', G, 10, 6, -HZ, 14, 11, 52, 'DARK_STEEL')
for i, zc in enumerate((-50, -34, 0, 34, 50)):
    b.box('cross_%d' % i, G, -10, 8, zc - 2, 10, 10.5, zc + 2, 'DARK_STEEL')
b.box('floor_pan', G, -18, 11, -IZ, 18, 12, IZ, 'DARK_STEEL')
b.box('interior_floor', G, -18, 12, -IZ, 18, 14, IZ, 'LINO')
# tandem axles
for ai, zc in enumerate((-18, 18)):
    b.box('axle_%d_w' % ai, G, -22, 7.5, zc - 2, -14, 10.5, zc + 2, 'DARK_STEEL')
    b.box('axle_%d_m' % ai, G, -10, 7.5, zc - 2, 10, 10.5, zc + 2, 'DARK_STEEL')
    b.box('axle_%d_e' % ai, G, 14, 7.5, zc - 2, 22, 10.5, zc + 2, 'DARK_STEEL')

# ------------------------------------------------------------------ wheels
G = 'wheels'
R_OUT = 9.0
A_OCT = round(R_OUT * math.tan(math.radians(22.5)), 3)   # 3.727 chamfer half extent
HU = 7.0      # diagonal slab inner radius
for zi, zc in enumerate((-18, 18)):
    for side, sn in ((-1, 'w'), (1, 'e')):
        xc = side * 24.0
        b.box('tyre_%s%d_core' % (sn, zi), G, xc - 2, 9 - A_OCT, zc - A_OCT, xc + 2, 9 + A_OCT, zc + A_OCT, 'RUBBER')
        b.box('tyre_%s%d_top' % (sn, zi), G, xc - 2, 9 + A_OCT, zc - A_OCT, xc + 2, 9 + R_OUT, zc + A_OCT, 'RUBBER')
        b.box('tyre_%s%d_bot' % (sn, zi), G, xc - 2, 9 - R_OUT, zc - A_OCT, xc + 2, 9 - A_OCT, zc + A_OCT, 'RUBBER')
        b.box('tyre_%s%d_r' % (sn, zi), G, xc - 2, 9 - A_OCT, zc + A_OCT, xc + 2, 9 + A_OCT, zc + R_OUT, 'RUBBER')
        b.box('tyre_%s%d_l' % (sn, zi), G, xc - 2, 9 - A_OCT, zc - R_OUT, xc + 2, 9 + A_OCT, zc - A_OCT, 'RUBBER')
        for k in (1, 3, 5, 7):
            b.box('tyre_%s%d_d%d' % (sn, zi, k), G, xc - 2, 9 + HU, zc - 1.72, xc + 2, 9 + R_OUT, zc + 1.72,
                  'RUBBER', rot=[k * 45.0, 0, 0], origin=[xc, 9, zc])
        b.box('hub_%s%d' % (sn, zi), G, 26 if side > 0 else -27.5, 6, zc - 3,
              27.5 if side > 0 else -26, 12, zc + 3, 'ALUMINIUM')
        b.box('mudguard_%s%d' % (sn, zi), G, 22 if side > 0 else -26, 18, zc - 11,
              26 if side > 0 else -22, 21, zc + 11, 'ALUMINIUM')

# ------------------------------------------------------------------ drawbar
G = 'drawbar'
b.box('drawbar_head', G, -14, 7, -60, 14, 11, -HZ, 'DARK_STEEL')
p0, p1 = 12.0, 1.5
dz = 18.0
dxb = p0 - p1
L = math.hypot(dxb, dz)
ry = math.degrees(math.asin(dxb / L))
SHIFT = 0.9
half = L / 2 - SHIFT
for side, sn in ((1, 'e'), (-1, 'w')):
    cx = side * ((p0 + p1) / 2)
    cz = -69.0
    b.box('beam_%s' % sn, G, cx - 1.5, 8, cz - half, cx + 1.5, 11, cz + half,
          'DARK_STEEL', rot=[0, side * ry, 0], origin=[cx, 8, cz])
b.box('hitch_head', G, -4, 6, -84, 4, 11, -78, 'DARK_STEEL')
b.box('hitch_lever', G, -1, 11, -82, 1, 14, -79, 'BRASS')
b.box('jockey_post', G, -1.5, 3, -82.5, 1.5, 6, -79.5, 'ALUMINIUM')
b.box('jockey_wheel', G, -2, 0, -83.5, 2, 3, -80.5, 'RUBBER')
# gas bottle tray and bottles
b.box('gas_tray', G, -12, 11, -70, 12, 14, -60, 'DARK_STEEL')
b.box('gas_bottle_w', G, -8, 14, -67, -1, 28, -60, W2)
b.box('gas_bottle_e', G, 1, 14, -67, 8, 28, -60, W2)
b.box('gas_valve_w', G, -5.5, 28, -64.5, -3.5, 32, -62.5, 'BRASS')
b.box('gas_valve_e', G, 3.5, 28, -64.5, 5.5, 32, -62.5, 'BRASS')
b.box('gas_strap_w', G, -9, 20, -68, -8, 22, -59, 'ZINC')
b.box('gas_strap_e', G, 8, 20, -68, 9, 22, -59, 'ZINC')
b.box('gas_strap_front', G, -8, 20, -68, 8, 22, -67, 'ZINC')

# ------------------------------------------------------------------ awning (west side)
G = 'awning'
b.box('awning_rail', G, -23, 46, -40, -22, 48, 24, 'ALUMINIUM')
b.box('awning_canopy', G, -52, 44, -40, -22, 46, 24, 'CANVAS')
b.box('awning_valance', G, -52, 38, -40, -51, 44, 24, 'CANVAS')
for i, zc in enumerate((-39, -8, 23)):
    b.box('awning_pole_%d' % i, G, -51, 0, zc - 1, -49, 44, zc + 1, 'ALUMINIUM')

if __name__ == '__main__':
    E.build(b, '/root/out')
