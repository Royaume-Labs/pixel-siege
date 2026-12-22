import sys
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K

b = E.Builder('bank-building', 'Bank building')

HX, HZ, T = 84, 56, 4
IX, IZ = HX - T, HZ - T
PL = 12
GF = 72
TOP = 124
CORN = 132
PAR = 144
COP = 146

# ------------------------------------------------------------------ openings
north_lower = [(-10, 10, 12, 64)]
for (x0, x1) in ((-80, -68), (-42, -26), (26, 42), (68, 80)):
    north_lower.append((x0, x1, 26, 60))
north_upper = []
for (x0, x1) in ((-80, -68), (-42, -26), (-8, 8), (26, 42), (68, 80)):
    north_upper.append((x0, x1, 80, 108))

south_lower = [(36, 48, 12, 52)]
for (x0, x1) in ((-64, -48), (-24, -8), (8, 24)):
    south_lower.append((x0, x1, 26, 60))
south_upper = []
for (x0, x1) in ((-64, -48), (-24, -8), (8, 24), (40, 56)):
    south_upper.append((x0, x1, 80, 108))

side_ground = ((-40, -24), (-9, 9), (24, 40))
east_lower = [(z0, z1, 26, 60) for (z0, z1) in side_ground]
east_upper = [(z0, z1, 80, 108) for (z0, z1) in side_ground]
west_lower = list(east_lower)
west_upper = list(east_upper)

G = 'walls'
E.wall_run(b, G, 'wall_n_lo', 'x', -HX, HX, -HZ, -IZ, PL, GF, north_lower, 'OLD_STONE')
E.wall_run(b, G, 'wall_n_up', 'x', -HX, HX, -HZ, -IZ, GF, TOP, north_upper, 'BRICK')
E.wall_run(b, G, 'wall_s_lo', 'x', -HX, HX, IZ, HZ, PL, GF, south_lower, 'OLD_STONE')
E.wall_run(b, G, 'wall_s_up', 'x', -HX, HX, IZ, HZ, GF, TOP, south_upper, 'BRICK')
E.wall_run(b, G, 'wall_e_lo', 'z', -IZ, IZ, IX, HX, PL, GF, east_lower, 'OLD_STONE')
E.wall_run(b, G, 'wall_e_up', 'z', -IZ, IZ, IX, HX, GF, TOP, east_upper, 'BRICK')
E.wall_run(b, G, 'wall_w_lo', 'z', -IZ, IZ, -HX, -IX, PL, GF, west_lower, 'OLD_STONE')
E.wall_run(b, G, 'wall_w_up', 'z', -IZ, IZ, -HX, -IX, GF, TOP, west_upper, 'BRICK')

# ------------------------------------------------------------------ windows
G = 'windows'
nw_ground = ((-80, -68), (-42, -26), (26, 42), (68, 80))
nw_upper = ((-80, -68), (-42, -26), (-8, 8), (26, 42), (68, 80))
sw_ground = ((-64, -48), (-24, -8), (8, 24))
sw_upper = ((-64, -48), (-24, -8), (8, 24), (40, 56))

for i, (x0, x1) in enumerate(nw_ground):
    K.window(b, G, 'wng_%d' % i, 'n', x0, x1, 26, 60, -HZ, -HZ + 2, -HZ + 2, -IZ,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(nw_upper):
    K.window(b, G, 'wnu_%d' % i, 'n', x0, x1, 80, 108, -HZ, -HZ + 2, -HZ + 2, -IZ,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(sw_ground):
    K.window(b, G, 'wsg_%d' % i, 's', x0, x1, 26, 60, IZ + 2, HZ, IZ, IZ + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(sw_upper):
    K.window(b, G, 'wsu_%d' % i, 's', x0, x1, 80, 108, IZ + 2, HZ, IZ, IZ + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (z0, z1) in enumerate(side_ground):
    K.window(b, G, 'weg_%d' % i, 'e', z0, z1, 26, 60, HX - 2, HX, IX, IX + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
    K.window(b, G, 'weu_%d' % i, 'e', z0, z1, 80, 108, HX - 2, HX, IX, IX + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
    K.window(b, G, 'wwg_%d' % i, 'w', z0, z1, 26, 60, -HX, -HX + 2, -IX - 2, -IX,
             mat_frame='WOOD_PAINT', mat_shutter=None)
    K.window(b, G, 'wwu_%d' % i, 'w', z0, z1, 80, 108, -HX, -HX + 2, -IX - 2, -IX,
             mat_frame='WOOD_PAINT', mat_shutter=None)

# ------------------------------------------------------------------ plinth
G = 'plinth'
b.box('plinth_n_w', G, -HX - 1, 0, -HZ - 1, -60, PL, -HZ, 'DRESSED_STONE')
b.box('plinth_n_e', G, 60, 0, -HZ - 1, HX + 1, PL, -HZ, 'DRESSED_STONE')
b.box('plinth_s_w', G, -HX - 1, 0, HZ, 30, PL, HZ + 1, 'DRESSED_STONE')
b.box('plinth_s_e', G, 54, 0, HZ, HX + 1, PL, HZ + 1, 'DRESSED_STONE')
b.box('plinth_e', G, HX, 0, -HZ, HX + 1, PL, HZ, 'DRESSED_STONE')
b.box('plinth_w', G, -HX - 1, 0, -HZ, -HX, PL, HZ, 'DRESSED_STONE')

# ------------------------------------------------------------------ string course, cornice, parapet
G = 'trim'
b.box('band_n', G, -HX - 2, GF, -HZ - 2, HX + 2, GF + 4, -HZ, 'LIGHT_CONCRETE')
b.box('band_s', G, -HX - 2, GF, HZ, HX + 2, GF + 4, HZ + 2, 'LIGHT_CONCRETE')
b.box('band_e', G, HX, GF, -HZ, HX + 2, GF + 4, HZ, 'LIGHT_CONCRETE')
b.box('band_w', G, -HX - 2, GF, -HZ, -HX, GF + 4, HZ, 'LIGHT_CONCRETE')

G = 'cornice'
b.box('cornice_n', G, -HX - 4, TOP, -HZ - 4, HX + 4, CORN, -HZ, 'LIGHT_CONCRETE')
b.box('cornice_s', G, -HX - 4, TOP, HZ, HX + 4, CORN, HZ + 4, 'LIGHT_CONCRETE')
b.box('cornice_e', G, HX, TOP, -HZ, HX + 4, CORN, HZ, 'LIGHT_CONCRETE')
b.box('cornice_w', G, -HX - 4, TOP, -HZ, -HX, CORN, HZ, 'LIGHT_CONCRETE')

G = 'parapet'
b.box('parapet_n', G, -HX, CORN, -HZ, HX, PAR, -IZ, 'RENDER')
b.box('parapet_s', G, -HX, CORN, IZ, HX, PAR, HZ, 'RENDER')
b.box('parapet_e', G, IX, CORN, -IZ, HX, PAR, IZ, 'RENDER')
b.box('parapet_w', G, -HX, CORN, -IZ, -IX, PAR, IZ, 'RENDER')
b.box('coping_n', G, -HX - 1, PAR, -HZ - 1, HX + 1, COP, -IZ, 'GREY_CONCRETE')
b.box('coping_s', G, -HX - 1, PAR, IZ, HX + 1, COP, HZ + 1, 'GREY_CONCRETE')
b.box('coping_e', G, HX, PAR, -IZ, HX + 1, COP, IZ, 'GREY_CONCRETE')
b.box('coping_w', G, -HX - 1, PAR, -IZ, -HX, COP, IZ, 'GREY_CONCRETE')

# ------------------------------------------------------------------ portico (columned front)
G = 'portico'
b.box('platform', G, -60, 0, -76, 60, PL, -HZ - 1, 'GREY_CONCRETE')
b.box('step_low', G, -66, 0, -88, 66, 4, -76, 'GREY_CONCRETE')
b.box('step_mid', G, -64, 4, -83, 64, 8, -76, 'GREY_CONCRETE')
b.box('step_top', G, -62, 8, -79, 62, PL, -76, 'GREY_CONCRETE')

for i, cx in enumerate((-48, -16, 16, 48)):
    b.box('col_base_%d' % i, G, cx - 5, PL, -73, cx + 5, 18, -63, 'DRESSED_STONE')
    b.box('col_shaft_%d' % i, G, cx - 4, 18, -72, cx + 4, 104, -64, 'DRESSED_STONE')
    b.box('col_cap_%d' % i, G, cx - 5, 104, -73, cx + 5, 112, -63, 'LIGHT_CONCRETE')

b.box('entablature', G, -62, 112, -76, 62, TOP, -HZ, 'DRESSED_STONE')
b.box('pediment_0', G, -56, TOP, -74, 56, 130, -62, 'DRESSED_STONE')
b.box('pediment_1', G, -42, 130, -74, 42, 136, -62, 'DRESSED_STONE')
b.box('pediment_2', G, -28, 136, -74, 28, 142, -62, 'DRESSED_STONE')
b.box('pediment_3', G, -14, 142, -74, 14, 148, -62, 'DRESSED_STONE')

# ------------------------------------------------------------------ door
G = 'door'
b.box('threshold', G, -10, PL, -HZ, 10, 14, -IZ, 'GREY_CONCRETE')
b.box('jamb_w', G, -10, 14, -55, -8, 61, -53, 'WOOD_DARK')
b.box('jamb_e', G, 8, 14, -55, 10, 61, -53, 'WOOD_DARK')
b.box('head', G, -10, 61, -55, 10, 64, -53, 'WOOD_DARK')
b.box('transom', G, -8, 52, -55, 8, 54, -53, 'WOOD_DARK')
b.box('fanlight', G, -8, 54, -55, 8, 61, -53, 'GLASS')
b.box('leaf_w_low', G, -8, 14, -55, 0, 32, -53, 'WOOD_VARNISH')
b.box('leaf_w_stile_o', G, -8, 32, -55, -5, 52, -53, 'WOOD_VARNISH')
b.box('leaf_w_stile_i', G, -3, 32, -55, 0, 52, -53, 'WOOD_VARNISH')
b.box('leaf_w_glass', G, -5, 32, -55, -3, 52, -53, 'GLASS')
b.box('leaf_e_low', G, 0, 14, -55, 8, 32, -53, 'WOOD_VARNISH')
b.box('leaf_e_stile_i', G, 0, 32, -55, 3, 52, -53, 'WOOD_VARNISH')
b.box('leaf_e_stile_o', G, 5, 32, -55, 8, 52, -53, 'WOOD_VARNISH')
b.box('leaf_e_glass', G, 3, 32, -55, 5, 52, -53, 'GLASS')
b.box('kick_w', G, -8, 16, -56, 0, 24, -55, 'BRASS')
b.box('kick_e', G, 0, 16, -56, 8, 24, -55, 'BRASS')
b.box('pull_w', G, -4, 30, -56, -2, 44, -55, 'BRASS')
b.box('pull_e', G, 2, 30, -56, 4, 44, -55, 'BRASS')

# ------------------------------------------------------------------ signage and lanterns
G = 'signage'
b.box('sign_back', G, -38, 114, -77, 38, 122, -76, 'DARK_STEEL')
b.box('sign_face', G, -35, 116, -78, 35, 120, -77, 'GLOW')

G = 'lanterns'
for nm, x0, x1 in (('w', -66, -62), ('e', 62, 66)):
    b.box('lamp_base_%s' % nm, G, x0 - 0.5, 37, -59, x1 + 0.5, 39, -HZ, 'IRON')
    b.box('lamp_glow_%s' % nm, G, x0, 39, -58, x1, 45, -HZ, 'GLOW')
    b.box('lamp_cap_%s' % nm, G, x0 - 0.5, 45, -59, x1 + 0.5, 47, -HZ, 'IRON')

# ------------------------------------------------------------------ backdoor (south)
G = 'backdoor'
b.box('back_leaf', G, 36, PL, IZ + 1, 48, 52, IZ + 3, 'PAINTED_STEEL')
b.box('back_handle', G, 44, 30, IZ + 3, 46, 38, IZ + 4, 'BRASS')
b.box('back_hinge_t', G, 36, 44, IZ + 3, 38, 47, IZ + 4, 'DARK_STEEL')
b.box('back_hinge_b', G, 36, 16, IZ + 3, 38, 19, IZ + 4, 'DARK_STEEL')
b.box('rstep_low', G, 30, 0, HZ, 54, 6, HZ + 8, 'GREY_CONCRETE')
b.box('rstep_up', G, 34, 6, HZ, 50, PL, HZ + 4, 'GREY_CONCRETE')

# ------------------------------------------------------------------ drainage
G = 'drainage'
for nm, xa, xb in (('e', HX + 1, HX + 3), ('w', -HX - 3, -HX - 1)):
    for zi, (z0, z1) in enumerate(((-46, -44), (44, 46))):
        b.box('pipe_%s%d_lo' % (nm, zi), G, xa, 0, z0, xb, GF, z1, 'ZINC')
        b.box('pipe_%s%d_hi' % (nm, zi), G, xa, GF + 4, z0, xb, TOP, z1, 'ZINC')

# ------------------------------------------------------------------ roof
G = 'roof'
b.box('roof_deck', G, -IX, 118, -IZ, IX, TOP, IZ, 'GREY_CONCRETE')
b.box('lantern_curb', G, -46, TOP, -28, 46, 130, 28, 'OLD_STONE')
b.box('lantern_glass', G, -42, 130, -24, 42, 142, 24, 'GLASS')
b.box('lantern_cap', G, -48, 142, -30, 48, 146, 30, 'GREY_CONCRETE')
b.box('lantern_finial', G, -3, 146, -3, 3, 152, 3, 'BRASS')
b.box('hvac_base', G, 50, TOP, 18, 72, 126, 40, 'DARK_STEEL')
b.box('hvac_body', G, 51, 126, 19, 71, 138, 39, 'ALUMINIUM')
b.box('hvac_louvre', G, 53, 128, 39, 69, 134, 40, 'DARK_STEEL')
b.box('hvac_fan', G, 56, 138, 23, 66, 140, 33, 'DARK_STEEL')
b.box('hatch_curb', G, -72, TOP, 16, -52, 128, 36, 'GREY_CONCRETE')
b.box('hatch_lid', G, -73, 128, 15, -51, 131, 37, 'PAINTED_STEEL')
b.box('hatch_handle', G, -64, 131, 20, -60, 133, 22, 'BRASS')
b.box('vent_pipe_e', G, 62, TOP, -40, 64, 136, -38, 'ZINC')
b.box('vent_cap_e', G, 61, 136, -41, 65, 138, -37, 'ZINC')
b.box('vent_pipe_w', G, -78, TOP, -20, -76, 132, -18, 'ZINC')
b.box('vent_cap_w', G, -79, 132, -21, -75, 134, -17, 'ZINC')

# ------------------------------------------------------------------ site
G = 'site'
b.box('pavement', G, -100, 0, -104, 100, 1, -88, 'GREY_CONCRETE')
for nm, (xa, xb) in (('w', (-94, -76)), ('e', (76, 94))):
    b.box('planter_%s' % nm, G, xa, 1, -104, xb, 9, -94, 'GREY_CONCRETE')
    b.box('planter_rim_%s' % nm, G, xa - 1, 9, -105, xb + 1, 11, -93, 'GREY_CONCRETE')
    b.box('shrub_%s' % nm, G, xa + 2, 11, -102, xb - 2, 21, -96, 'FOLIAGE')
for i, (xa, xb) in enumerate(((-62, -58), (-30, -26), (26, 30), (58, 62))):
    b.box('bollard_%d' % i, G, xa, 1, -94, xb, 15, -90, 'PAINTED_STEEL')
    b.box('bollard_cap_%d' % i, G, xa, 15, -94, xb, 17, -90, 'DARK_STEEL')

E.build(b)
