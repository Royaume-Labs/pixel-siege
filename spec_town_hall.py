import sys
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K

b = E.Builder('town-hall', 'Town hall')

HX, HZ, T = 112, 72, 4
IX, IZ = HX - T, HZ - T
PL = 4
TOP = 116

# ------------------------------------------------------------------ walls
G = 'walls'
north_open = []
south_open = []
east_open = []
west_open = []
for (y0, y1) in ((12, 52), (66, 106)):
    for (x0, x1) in ((-92, -68), (-62, -38), (38, 62), (68, 92)):
        north_open.append((x0, x1, y0, y1))
for (y0, y1) in ((12, 52), (66, 106)):
    for (z0, z1) in ((-48, -26), (-11, 11), (26, 48)):
        east_open.append((z0, z1, y0, y1))
        west_open.append((z0, z1, y0, y1))
for (y0, y1) in ((12, 52), (66, 106)):
    for (x0, x1) in ((-92, -68), (-62, -38), (-12, 12), (38, 62), (68, 92)):
        if not (y0 == 12 and x0 == -12):
            south_open.append((x0, x1, y0, y1))
south_open.append((-10, 10, 4, 40))  # rear service door

E.wall_run(b, G, 'wall_n', 'x', -HX, HX, -HZ, -IZ, PL, TOP, north_open, 'RENDER')
E.wall_run(b, G, 'wall_s', 'x', -HX, HX, IZ, HZ, PL, TOP, south_open, 'RENDER')
E.wall_run(b, G, 'wall_e', 'z', -IZ, IZ, IX, HX, PL, TOP, east_open, 'RENDER')
E.wall_run(b, G, 'wall_w', 'z', -IZ, IZ, -HX, -IX, PL, TOP, west_open, 'RENDER')

# frontispiece bay (hollow vestibule, door recess)
G = 'portico'
E.wall_run(b, G, 'bay_front', 'x', -36, 36, -80, -76, PL, TOP, [(-14, 14, 4, 54)], 'RENDER')
b.box('bay_side_w', G, -36, PL, -76, -32, TOP, -72, 'RENDER')
b.box('bay_side_e', G, 32, PL, -76, 36, TOP, -72, 'RENDER')

# ------------------------------------------------------------------ windows
G = 'windows'
for i, (x0, x1) in enumerate(((-92, -68), (-62, -38), (38, 62), (68, 92))):
    for j, (y0, y1) in enumerate(((12, 52), (66, 106))):
        K.window(b, G, 'wn_%d_%d' % (j, i), 'n', x0, x1, y0, y1, -HZ, -HZ + 2, -HZ + 2, -IZ,
                 mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(((-92, -68), (-62, -38), (-12, 12), (38, 62), (68, 92))):
    for j, (y0, y1) in enumerate(((12, 52), (66, 106))):
        if j == 0 and i == 2:
            continue
        K.window(b, G, 'ws_%d_%d' % (j, i), 's', x0, x1, y0, y1, IZ + 2, HZ, IZ, IZ + 2,
                 mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (z0, z1) in enumerate(((-48, -26), (-11, 11), (26, 48))):
    for j, (y0, y1) in enumerate(((12, 52), (66, 106))):
        K.window(b, G, 'we_%d_%d' % (j, i), 'e', z0, z1, y0, y1, HX - 2, HX, IX, IX + 2,
                 mat_frame='WOOD_PAINT', mat_shutter=None)
        K.window(b, G, 'ww_%d_%d' % (j, i), 'w', z0, z1, y0, y1, -HX, -HX + 2, -IX - 2, -IX,
                 mat_frame='WOOD_PAINT', mat_shutter=None)

# ------------------------------------------------------------------ plinth, band, cornice, parapet
G = 'plinth'
b.box('plinth_n_w', G, -HX - 1, 0, -HZ - 1, -40, PL, -HZ, 'GREY_CONCRETE')
b.box('plinth_n_e', G, 40, 0, -HZ - 1, HX + 1, PL, -HZ, 'GREY_CONCRETE')
b.box('plinth_s_w', G, -HX - 1, 0, HZ, -10, PL, HZ + 1, 'GREY_CONCRETE')
b.box('plinth_s_e', G, 10, 0, HZ, HX + 1, PL, HZ + 1, 'GREY_CONCRETE')
b.box('plinth_e', G, HX, 0, -HZ, HX + 1, PL, HZ, 'GREY_CONCRETE')
b.box('plinth_w', G, -HX - 1, 0, -HZ, -HX, PL, HZ, 'GREY_CONCRETE')
b.box('plinth_bay_slab', G, -36, 0, -80, 36, PL, -72, 'GREY_CONCRETE')
b.box('plinth_bay_front', G, -37, 0, -81, 37, PL, -80, 'GREY_CONCRETE')
b.box('plinth_bay_w', G, -37, 0, -80, -36, PL, -72, 'GREY_CONCRETE')
b.box('plinth_bay_e', G, 36, 0, -80, 37, PL, -72, 'GREY_CONCRETE')

G = 'band'
b.box('band_s', G, -HX - 2, 56, HZ, HX + 2, 60, HZ + 2, 'LIGHT_CONCRETE')
b.box('band_e', G, HX, 56, -HZ, HX + 2, 60, HZ, 'LIGHT_CONCRETE')
b.box('band_w', G, -HX - 2, 56, -HZ, -HX, 60, HZ, 'LIGHT_CONCRETE')
b.box('band_n_w', G, -HX - 2, 56, -HZ - 2, -40, 60, -HZ, 'LIGHT_CONCRETE')
b.box('band_n_e', G, 40, 56, -HZ - 2, HX + 2, 60, -HZ, 'LIGHT_CONCRETE')

G = 'cornice'
b.box('cornice_s', G, -HX - 4, TOP, HZ, HX + 4, 126, HZ + 4, 'LIGHT_CONCRETE')
b.box('cornice_e', G, HX, TOP, -HZ, HX + 4, 126, HZ, 'LIGHT_CONCRETE')
b.box('cornice_w', G, -HX - 4, TOP, -HZ, -HX, 126, HZ, 'LIGHT_CONCRETE')
b.box('cornice_n_w', G, -HX - 4, TOP, -HZ - 4, -40, 126, -HZ, 'LIGHT_CONCRETE')
b.box('cornice_n_e', G, 40, TOP, -HZ - 4, HX + 4, 126, -HZ, 'LIGHT_CONCRETE')
b.box('entablature', G, -40, TOP, -84, 40, 126, -HZ, 'LIGHT_CONCRETE')

G = 'parapet'
b.box('parapet_n', G, -HX, 126, -HZ, HX, 138, -IZ, 'RENDER')
b.box('parapet_s', G, -HX, 126, IZ, HX, 138, HZ, 'RENDER')
b.box('parapet_e', G, IX, 126, -IZ, HX, 138, IZ, 'RENDER')
b.box('parapet_w', G, -HX, 126, -IZ, -IX, 138, IZ, 'RENDER')
b.box('coping_n', G, -HX - 1, 138, -HZ - 1, HX + 1, 140, -IZ, 'GREY_CONCRETE')
b.box('coping_s', G, -HX - 1, 138, IZ, HX + 1, 140, HZ + 1, 'GREY_CONCRETE')
b.box('coping_e', G, HX, 138, -IZ, HX + 1, 140, IZ, 'GREY_CONCRETE')
b.box('coping_w', G, -HX - 1, 138, -IZ, -HX, 140, IZ, 'GREY_CONCRETE')

# pediment over the frontispiece
G = 'pediment'
ped = ((-36, 36), (-30, 30), (-22, 22), (-14, 14), (-6, 6))
for i, (xa, xb) in enumerate(ped):
    b.box('ped_%d' % i, G, xa, 126 + i * 4, -82, xb, 130 + i * 4, -80, 'RENDER')

# ------------------------------------------------------------------ entrance
G = 'door'
b.box('door_jamb_w', G, -14, 4, -78, -12, 52, -76, 'WOOD_DARK')
b.box('door_jamb_e', G, 12, 4, -78, 14, 52, -76, 'WOOD_DARK')
b.box('door_head', G, -14, 52, -78, 14, 54, -76, 'WOOD_DARK')
b.box('door_leaf_w', G, -12, 4, -78, 0, 40, -76, 'WOOD_DARK')
b.box('door_leaf_e', G, 0, 4, -78, 12, 40, -76, 'WOOD_DARK')
b.box('door_transom_bar', G, -12, 40, -78, 12, 42, -76, 'WOOD_DARK')
b.box('door_transom', G, -12, 42, -77, 12, 52, -76, 'GLOW')
b.box('door_kick_w', G, -11, 5, -79, -1, 11, -78, 'BRASS')
b.box('door_kick_e', G, 1, 5, -79, 11, 11, -78, 'BRASS')
b.box('door_pull_w', G, -3, 16, -79, -1, 28, -78, 'BRASS')
b.box('door_pull_e', G, 1, 16, -79, 3, 28, -78, 'BRASS')
b.box('surround_w', G, -18, 4, -82, -14, 54, -80, 'LIGHT_CONCRETE')
b.box('surround_e', G, 14, 4, -82, 18, 54, -80, 'LIGHT_CONCRETE')
b.box('surround_lintel', G, -18, 54, -82, 18, 58, -80, 'LIGHT_CONCRETE')
b.box('keystone', G, -3, 58, -82, 3, 64, -80, 'LIGHT_CONCRETE')

G = 'pilasters'
for i, (xa, xb) in enumerate(((-36, -30), (-22, -18), (18, 22), (30, 36))):
    b.box('pilaster_%d' % i, G, xa, 10, -82, xb, 108, -80, 'LIGHT_CONCRETE')
    b.box('pil_base_%d' % i, G, xa, 4, -83, xb, 10, -80, 'GREY_CONCRETE')
    b.box('pil_cap_%d' % i, G, xa, 108, -83, xb, TOP, -80, 'GREY_CONCRETE')

G = 'signage'
b.box('sign_back', G, -16, 68, -82, 16, 86, -80, 'DARK_STEEL')
b.box('sign_face', G, -14, 70, -83, 14, 84, -82, 'GLOW')
b.box('sign_bar_t', G, -16, 86, -83, 16, 88, -82, 'ALUMINIUM')
b.box('sign_bar_b', G, -16, 66, -83, 16, 68, -82, 'ALUMINIUM')

G = 'lanterns'
for nm, x0, x1 in (('w', -28, -24), ('e', 24, 28)):
    b.box('lamp_glow_%s' % nm, G, x0, 40, -83, x1, 48, -80, 'GLOW')
    b.box('lamp_cap_%s' % nm, G, x0 - 0.5, 48, -83.5, x1 + 0.5, 50, -80, 'DARK_STEEL')
    b.box('lamp_base_%s' % nm, G, x0 - 0.5, 38, -83.5, x1 + 0.5, 40, -80, 'DARK_STEEL')
for nm, x0, x1 in (('rw', -18, -14), ('re', 14, 18)):
    b.box('rlamp_glow_%s' % nm, G, x0, 30, HZ, x1, 38, HZ + 2, 'GLOW')
    b.box('rlamp_cap_%s' % nm, G, x0 - 0.5, 38, HZ, x1 + 0.5, 40, HZ + 2.5, 'DARK_STEEL')
    b.box('rlamp_base_%s' % nm, G, x0 - 0.5, 28, HZ, x1 + 0.5, 30, HZ + 2.5, 'DARK_STEEL')

# ------------------------------------------------------------------ steps and rear door
G = 'site'
b.box('step1', G, -46, 0, -100, 46, 1.33, -81, 'GREY_CONCRETE')
b.box('step2', G, -42, 1.33, -96, 42, 2.66, -81, 'GREY_CONCRETE')
b.box('step3', G, -38, 2.66, -92, 38, PL, -81, 'GREY_CONCRETE')
b.box('rstep1', G, -10, 0, HZ, 10, 2, HZ + 10, 'GREY_CONCRETE')
b.box('rstep2', G, -8, 2, HZ, 8, PL, HZ + 4, 'GREY_CONCRETE')

G = 'backdoor'
b.box('back_leaf', G, -10, 4, IZ + 1, 10, 40, IZ + 3, 'PAINTED_STEEL')
b.box('back_handle', G, 5, 20, IZ, 7, 26, IZ + 1, 'BRASS')
b.box('back_hinge_t', G, -10, 34, IZ, -8, 37, IZ + 1, 'DARK_STEEL')
b.box('back_hinge_b', G, -10, 8, IZ, -8, 11, IZ + 1, 'DARK_STEEL')

# ------------------------------------------------------------------ roof
G = 'roof'
b.box('roof_deck', G, -IX, TOP, -IZ, IX, 118, IZ, 'GREY_CONCRETE')
b.box('roof_hatch', G, -70, 118, 16, -54, 124, 32, 'RENDER')
b.box('roof_hatch_cap', G, -72, 124, 14, -52, 126, 34, 'LIGHT_CONCRETE')
b.box('vent_a', G, 70, 118, -40, 74, 130, -36, 'ZINC')
b.box('vent_a_cap', G, 69, 130, -41, 75, 132, -35, 'ZINC')
b.box('vent_b', G, -80, 118, 30, -76, 130, 34, 'ZINC')
b.box('vent_b_cap', G, -81, 130, 29, -75, 132, 35, 'ZINC')
b.box('flag_mast', G, 60, 118, -50, 62, 180, -48, 'DARK_STEEL')
b.box('flag', G, 62, 154, -50, 82, 168, -48, 'CANVAS')

# ------------------------------------------------------------------ clock tower
G = 'tower'
b.box('shaft_lo', G, -30, 118, -26, 30, 138, 26, 'RENDER')
b.box('shaft_band', G, -33, 138, -29, 33, 142, 29, 'LIGHT_CONCRETE')
b.box('shaft_hi', G, -30, 142, -26, 30, 166, 26, 'RENDER')

G = 'clock'
b.box('clock_stage', G, -36, 166, -32, 36, 222, 32, 'RENDER')


def clock_face(prefix, orient):
    """Frame ring, stepped round face and hands on one side of the clock stage."""
    fr, fa, ha = None, None, None
    if orient == 'n':
        def put(nm, a0, a1, y0, y1, d0, d1, mat):
            b.box('%s_%s' % (prefix, nm), G, a0, y0, d0, a1, y1, d1, mat)
        F = (-35, -32); A = (-34, -33); H = (-35, -34)
    elif orient == 's':
        def put(nm, a0, a1, y0, y1, d0, d1, mat):
            b.box('%s_%s' % (prefix, nm), G, a0, y0, d0, a1, y1, d1, mat)
        F = (32, 35); A = (33, 34); H = (34, 35)
    elif orient == 'e':
        def put(nm, a0, a1, y0, y1, d0, d1, mat):
            b.box('%s_%s' % (prefix, nm), G, d0, y0, a0, d1, y1, a1, mat)
        F = (36, 39); A = (37, 38); H = (38, 39)
    else:
        def put(nm, a0, a1, y0, y1, d0, d1, mat):
            b.box('%s_%s' % (prefix, nm), G, d0, y0, a0, d1, y1, a1, mat)
        F = (-39, -36); A = (-38, -37); H = (-39, -38)
    put('frame_t', -27, 27, 205, 211, F[0], F[1], 'DARK_STEEL')
    put('frame_b', -27, 27, 177, 183, F[0], F[1], 'DARK_STEEL')
    put('frame_l', -27, -21, 183, 205, F[0], F[1], 'DARK_STEEL')
    put('frame_r', 21, 27, 183, 205, F[0], F[1], 'DARK_STEEL')
    put('face_c', -15, 15, 190, 198, A[0], A[1], 'GLOW')
    put('face_l', -21, -15, 190, 198, A[0], A[1], 'GLOW')
    put('face_r', 15, 21, 190, 198, A[0], A[1], 'GLOW')
    put('face_t', -15, 15, 198, 205, A[0], A[1], 'GLOW')
    put('face_b', -15, 15, 183, 190, A[0], A[1], 'GLOW')
    put('hand_min', -1.5, 14, 193, 196, H[0], H[1], 'DARK_STEEL')
    put('hand_hr', -1.5, 1.5, 196, 205, H[0], H[1], 'DARK_STEEL')


for o in ('n', 's', 'e', 'w'):
    clock_face('cf_' + o, o)

G = 'crown'
b.box('tower_cornice', G, -40, 222, -36, 40, 228, 36, 'LIGHT_CONCRETE')
for i, (xa, xb, za, zb) in enumerate(((-38, -32, -34, -28), (32, 38, -34, -28),
                                      (-38, -32, 28, 34), (32, 38, 28, 34))):
    b.box('pinn_%d' % i, G, xa, 228, za, xb, 248, zb, 'RENDER')
    b.box('pinn_cap_%d' % i, G, xa - 1, 248, za - 1, xb + 1, 252, zb + 1, 'LIGHT_CONCRETE')
    b.box('pinn_fin_%d' % i, G, (xa + xb) / 2 - 1.5, 252, (za + zb) / 2 - 1.5,
          (xa + xb) / 2 + 1.5, 258, (za + zb) / 2 + 1.5, 'BRASS')

G = 'belfry'
b.box('belfry', G, -22, 228, -18, 22, 262, 18, 'RENDER')
b.box('louvre_n', G, -14, 238, -19, 14, 256, -18, 'DARK_STEEL')
b.box('louvre_s', G, -14, 238, 18, 14, 256, 19, 'DARK_STEEL')
b.box('louvre_e', G, 22, 238, -10, 23, 256, 10, 'DARK_STEEL')
b.box('louvre_w', G, -23, 238, -10, -22, 256, 10, 'DARK_STEEL')
b.box('belfry_cornice', G, -26, 262, -22, 26, 266, 22, 'LIGHT_CONCRETE')

G = 'spire'
spire = ((-20, 20, -17, 17), (-16, 16, -13, 13), (-12, 12, -9, 9), (-8, 8, -5, 5), (-4, 4, -3, 3))
for i, (xa, xb, za, zb) in enumerate(spire):
    b.box('spire_%d' % i, G, xa, 266 + i * 10, za, xb, 276 + i * 10, zb, 'ZINC')
b.box('finial_lo', G, -1, 316, -1, 1, 322, 1, 'DARK_STEEL')
b.box('finial_ball', G, -3, 322, -3, 3, 328, 3, 'BRASS')
b.box('finial_hi', G, -1, 328, -1, 1, 334, 1, 'DARK_STEEL')
b.box('vane_w', G, -10, 330, -1.5, -1, 332, 1.5, 'DARK_STEEL')
b.box('vane_e', G, 1, 330, -1.5, 10, 332, 1.5, 'DARK_STEEL')

E.build(b)
