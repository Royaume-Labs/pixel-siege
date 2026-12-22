import sys
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K

b = E.Builder('office-building', 'Office building')

HX, HZ, T = 56, 44, 4
IX, IZ = HX - T, HZ - T
PL = 4
TOPS = [38, 68, 98, 128]
BAND = 5
WIN = {38: (16, 32), 68: (49, 63), 98: (79, 93), 128: (109, 123)}
BOT = {38: 4, 68: 43, 98: 73, 128: 103}  # wall bottom of each storey (band top below)

# ------------------------------------------------------------------ walls (S, E, W)
G = 'walls'
south_open = []
east_open = []
west_open = []
for top in TOPS:
    y0, y1 = WIN[top]
    for (x0, x1) in ((-42, -24), (24, 42)):
        south_open.append((x0, x1, y0, y1))
    if top == 38:
        south_open.append((-9, 9, 4, 32))  # rear service door
    else:
        south_open.append((-9, 9, y0, y1))
    for (z0, z1) in ((-28, -10), (10, 28)):
        east_open.append((z0, z1, y0, y1))
        west_open.append((z0, z1, y0, y1))

E.wall_run(b, G, 'wall_s', 'x', -HX, HX, IZ, HZ, PL, TOPS[-1], south_open, 'RENDER')
E.wall_run(b, G, 'wall_e', 'z', -IZ, IZ, IX, HX, PL, TOPS[-1], east_open, 'RENDER')
E.wall_run(b, G, 'wall_w', 'z', -IZ, IZ, -HX, -IX, PL, TOPS[-1], west_open, 'RENDER')

# ------------------------------------------------------------------ north glazed front
G = 'glazing'
PIER = 46
b.box('pier_w', G, -HX, PL, -HZ, -PIER, TOPS[-1], -HZ + T, 'RENDER')
b.box('pier_e', G, PIER, PL, -HZ, HX, TOPS[-1], -HZ + T, 'RENDER')

# upper storeys: spandrel + glass + mullions + transoms
for top in (68, 98, 128):
    fb = BOT[top]
    g0, g1 = fb + 8, top
    sp = 'spandrel_%d' % top
    b.box(sp, G, -PIER, fb, -HZ, PIER, g0, -HZ + T, 'IND_PAINT')
    b.box('glass_%d' % top, G, -45, g0, -HZ + 2, 45, g1, -HZ + T, 'GLASS')
    mull = (-45, -30, -15, 0, 15, 30, 45)
    for i, m in enumerate(mull):
        b.box('mull_%d_%d' % (top, i), G, m - 1, g0, -HZ, m + 1, g1, -HZ + 2, 'ALUMINIUM')
    tm = (g0 + g1) // 2
    for i in range(len(mull) - 1):
        b.box('trans_%d_%d' % (top, i), G, mull[i] + 1, tm - 1, -HZ, mull[i + 1] - 1, tm + 1, -HZ + 2, 'ALUMINIUM')
    # thin ledge under the spandrel top edge
    b.box('sp_top_%d' % top, G, -PIER + 1, g0, -HZ - 1, PIER - 1, g0 + 1, -HZ, 'ALUMINIUM')

# ground storey: side spandrels, glass, mullions, transom, entrance
b.box('spandrel_w', G, -PIER, PL, -HZ, -14, 12, -HZ + T, 'IND_PAINT')
b.box('spandrel_e', G, 14, PL, -HZ, PIER, 12, -HZ + T, 'IND_PAINT')
b.box('glass_w', G, -45, 12, -HZ + 2, -14, 38, -HZ + T, 'GLASS')
b.box('glass_e', G, 14, 12, -HZ + 2, 45, 38, -HZ + T, 'GLASS')
gm = (-45, -30, -15, 15, 30, 45)
for i, m in enumerate(gm):
    b.box('mull_g_%d' % i, G, m - 1, 12, -HZ, m + 1, 38, -HZ + 2, 'ALUMINIUM')
for i, (xa, xb) in enumerate(((-44, -31), (-29, -16), (16, 29), (31, 44))):
    b.box('trans_g_%d' % i, G, xa, 24, -HZ, xb, 26, -HZ + 2, 'ALUMINIUM')
b.box('sp_top_g_w', G, -PIER + 1, 12, -HZ - 1, -15, 13, -HZ, 'ALUMINIUM')
b.box('sp_top_g_e', G, 15, 12, -HZ - 1, PIER - 1, 13, -HZ, 'ALUMINIUM')

# ------------------------------------------------------------------ punched windows
G = 'openings'
for top in TOPS:
    y0, y1 = WIN[top]
    if top == 38:
        xs = ((-42, -24), (24, 42))
    else:
        xs = ((-42, -24), (-9, 9), (24, 42))
    wait = None
    for i, (a0, a1) in enumerate(xs):
        K.window(b, G, 'ws_%d_%d' % (top, i), 's', a0, a1, y0, y1, IZ + 2, HZ, IZ, IZ + 2,
                 mat_frame='ALUMINIUM', mat_shutter=None, ledge=False)
    for i, (a0, a1) in enumerate(((-28, -10), (10, 28))):
        K.window(b, G, 'we_%d_%d' % (top, i), 'e', a0, a1, y0, y1, HX - 2, HX, IX, IX + 2,
                 mat_frame='ALUMINIUM', mat_shutter=None, ledge=False)
        K.window(b, G, 'ww_%d_%d' % (top, i), 'w', a0, a1, y0, y1, -HX, -HX + 2, -IX - 2, -IX,
                 mat_frame='ALUMINIUM', mat_shutter=None, ledge=False)

# ------------------------------------------------------------------ floor bands + plinth
G = 'bands'
for f in (38, 68, 98):
    b.box('band_n_%d' % f, G, -HX - 1.5, f, -HZ - 1.5, HX + 1.5, f + BAND, -HZ, 'LIGHT_CONCRETE')
    b.box('band_s_%d' % f, G, -HX - 1.5, f, HZ, HX + 1.5, f + BAND, HZ + 1.5, 'LIGHT_CONCRETE')
    b.box('band_e_%d' % f, G, HX, f, -HZ, HX + 1.5, f + BAND, HZ, 'LIGHT_CONCRETE')
    b.box('band_w_%d' % f, G, -HX - 1.5, f, -HZ, -HX, f + BAND, HZ, 'LIGHT_CONCRETE')

# plinth ring (split at the entrance)
b.box('plinth_n_w', G, -HX - 1, 0, -HZ - 1, -22, PL, -HZ, 'GREY_CONCRETE')
b.box('plinth_n_e', G, 22, 0, -HZ - 1, HX + 1, PL, -HZ, 'GREY_CONCRETE')
b.box('plinth_s', G, -HX - 1, 0, HZ, HX + 1, PL, HZ + 1, 'GREY_CONCRETE')
b.box('plinth_e', G, HX, 0, -HZ, HX + 1, PL, HZ, 'GREY_CONCRETE')
b.box('plinth_w', G, -HX - 1, 0, -HZ, -HX, PL, HZ, 'GREY_CONCRETE')

# ------------------------------------------------------------------ entrance
G = 'entrance'
b.box('door_jamb_w', G, -14, PL, -HZ, -12, 32, -HZ + 2, 'ALUMINIUM')
b.box('door_jamb_e', G, 12, PL, -HZ, 14, 32, -HZ + 2, 'ALUMINIUM')
b.box('door_head', G, -14, 32, -HZ, 14, 36, -HZ + 2, 'ALUMINIUM')
b.box('door_lintel', G, -14, 36, -HZ, 14, 38, -HZ + T, 'IND_PAINT')
b.box('door_leaf_w', G, -12, PL + 4, -HZ + 1, 0, 32, -HZ + 3, 'GLASS')
b.box('door_leaf_e', G, 0, PL + 4, -HZ + 1, 12, 32, -HZ + 3, 'GLASS')
b.box('door_rail_w', G, -12, PL, -HZ + 1, 0, PL + 4, -HZ + 3, 'DARK_STEEL')
b.box('door_rail_e', G, 0, PL, -HZ + 1, 12, PL + 4, -HZ + 3, 'DARK_STEEL')
b.box('door_pull_w', G, -4, 14, -HZ, -2, 26, -HZ + 1, 'DARK_STEEL')
b.box('door_pull_e', G, 2, 14, -HZ, 4, 26, -HZ + 1, 'DARK_STEEL')
# canopy
b.box('canopy_slab', G, -22, 33, -58, 22, 36, -HZ, 'GREY_CONCRETE')
b.box('canopy_fascia', G, -22, 32, -59, 22, 37, -58, 'DARK_STEEL')
b.box('canopy_col_w', G, -22, 0, -58, -18, 33, -54, 'GREY_CONCRETE')
b.box('canopy_col_e', G, 18, 0, -58, 22, 33, -54, 'GREY_CONCRETE')
# steps
G = 'site'
b.box('step1', G, -22, 0, -54, 22, 2, -HZ - 1, 'GREY_CONCRETE')
b.box('step2', G, -18, 2, -50, 18, PL, -HZ - 1, 'GREY_CONCRETE')

# ------------------------------------------------------------------ signage
G = 'signage'
b.box('sign_back', G, -16, 37, -59, 16, 44, -57, 'DARK_STEEL')
b.box('sign_face', G, -14, 38, -60, 14, 43, -59, 'GLOW')
b.box('sign_trim_t', G, -16, 44, -60, 16, 45, -59, 'ALUMINIUM')
b.box('sign_trim_b', G, -16, 36, -60, 16, 37, -59, 'ALUMINIUM')

# ------------------------------------------------------------------ lanterns
G = 'lanterns'
for nm, x0, x1 in (('l', -49, -47), ('r', 47, 49)):
    b.box('lamp_glow_%s' % nm, G, x0, 24, -HZ - 2, x1, 29, -HZ, 'GLOW')
    b.box('lamp_top_%s' % nm, G, x0 - 0.5, 29, -HZ - 2.5, x1 + 0.5, 30.5, -HZ, 'DARK_STEEL')
    b.box('lamp_bot_%s' % nm, G, x0 - 0.5, 22.5, -HZ - 2.5, x1 + 0.5, 24, -HZ, 'DARK_STEEL')

# ------------------------------------------------------------------ parapet + roof
G = 'parapet'
b.box('cornice_n', G, -HX - 1.5, 128, -HZ - 1.5, HX + 1.5, 134, -HZ, 'LIGHT_CONCRETE')
b.box('cornice_s', G, -HX - 1.5, 128, HZ, HX + 1.5, 134, HZ + 1.5, 'LIGHT_CONCRETE')
b.box('cornice_e', G, HX, 128, -HZ, HX + 1.5, 134, HZ, 'LIGHT_CONCRETE')
b.box('cornice_w', G, -HX - 1.5, 128, -HZ, -HX, 134, HZ, 'LIGHT_CONCRETE')
b.box('parapet_n', G, -HX, 128, -HZ, HX, 140, -IZ, 'RENDER')
b.box('parapet_s', G, -HX, 128, IZ, HX, 140, HZ, 'RENDER')
b.box('parapet_e', G, IX, 128, -IZ, HX, 140, IZ, 'RENDER')
b.box('parapet_w', G, -HX, 128, -IZ, -IX, 140, IZ, 'RENDER')
b.box('coping_n', G, -HX - 1, 140, -HZ - 1, HX + 1, 142, -IZ, 'GREY_CONCRETE')
b.box('coping_s', G, -HX - 1, 140, IZ, HX + 1, 142, HZ + 1, 'GREY_CONCRETE')
b.box('coping_e', G, HX, 140, -IZ, HX + 1, 142, IZ, 'GREY_CONCRETE')
b.box('coping_w', G, -HX - 1, 140, -IZ, -HX, 142, IZ, 'GREY_CONCRETE')

G = 'roof'
b.box('slab', G, -IX, 128, -IZ, IX, 130, IZ, 'GREY_CONCRETE')

# ------------------------------------------------------------------ rooftop plant
G = 'plant'
# stair / lift head
b.box('head', G, -22, 130, 2, -6, 154, 20, 'RENDER')
b.box('head_cap', G, -24, 154, 0, -4, 157, 22, 'GREY_CONCRETE')
b.box('head_door', G, -6, 132, 8, -5, 148, 14, 'PAINTED_STEEL')
# hvac units
b.box('hvac1_base', G, 4, 130, -30, 20, 132, -14, 'DARK_STEEL')
b.box('hvac1_body', G, 5, 132, -29, 19, 141, -15, 'ALUMINIUM')
b.box('hvac1_louvre', G, 7, 134, -15, 17, 138, -14, 'DARK_STEEL')
b.box('hvac1_fan', G, 8, 141, -26, 16, 143, -18, 'DARK_STEEL')
b.box('hvac2_base', G, 4, 130, 6, 20, 132, 22, 'DARK_STEEL')
b.box('hvac2_body', G, 5, 132, 7, 19, 141, 21, 'ALUMINIUM')
b.box('hvac2_louvre', G, 7, 134, 21, 17, 138, 22, 'DARK_STEEL')
b.box('hvac2_fan', G, 8, 141, 10, 16, 143, 18, 'DARK_STEEL')
b.box('duct', G, -6, 132, -26, 4, 136, -22, 'ZINC')
# roof vent
b.box('vent_pipe', G, 30, 130, -8, 32, 138, -6, 'ZINC')
b.box('vent_cap', G, 29, 138, -9, 33, 139.5, -5, 'ZINC')
# antenna mast
b.box('mast', G, -14.5, 157, 10.5, -13.5, 190, 11.5, 'DARK_STEEL')
b.box('mast_bar0_w', G, -18, 180, 10.5, -14.5, 181, 11.5, 'DARK_STEEL')
b.box('mast_bar0_e', G, -13.5, 180, 10.5, -10, 181, 11.5, 'DARK_STEEL')
b.box('mast_bar1_w', G, -17, 172, 10.5, -14.5, 173, 11.5, 'DARK_STEEL')
b.box('mast_bar1_e', G, -13.5, 172, 10.5, -11, 173, 11.5, 'DARK_STEEL')

E.build(b)
