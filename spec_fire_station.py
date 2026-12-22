import os
import sys
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K
from PIL import Image

E.MAT['SAFETY'] = '08-industrial/safety-paint'
E.TEX['SAFETY'] = Image.open(os.path.join(E.LIB, '08-industrial/safety-paint.png')).convert('RGBA')
E.MAT['FLOOR_MARK'] = '11-signage-decoration/floor-markings'
E.TEX['FLOOR_MARK'] = Image.open(os.path.join(E.LIB, '11-signage-decoration/floor-markings.png')).convert('RGBA')

b = E.Builder('fire-station', 'Fire station')

HX, HZ, T = 80, 64, 4
IX, IZ = HX - T, HZ - T
PL = 8
TOP = 68
BAND = 84
PAR = 92
COP = 94

BAYS = ((-72, -24), (24, 72))
DOOR = (-10, 10)

# ------------------------------------------------------------------ walls
north_open = [(a0, a1, 0, 60) for (a0, a1) in BAYS] + [(-10, 10, 0, 44)]
south_open = [(0, 12, PL, 40), (-68, -52, 20, 52), (-40, -24, 20, 52),
              (24, 40, 20, 52), (52, 68, 20, 52)]
side_e = [(-40, -24, 20, 52), (-9, 9, 20, 52), (24, 40, 20, 52)]
side_w = [(-40, -24, 20, 52), (-9, 9, 20, 52)]

G = 'walls'
E.wall_run(b, G, 'wall_n', 'x', -HX, HX, -HZ, -IZ, 0, TOP, north_open, 'BRICK')
E.wall_run(b, G, 'wall_s', 'x', -HX, HX, IZ, HZ, PL, TOP, south_open, 'BRICK')
E.wall_run(b, G, 'wall_e', 'z', -IZ, IZ, IX, HX, PL, TOP, side_e, 'BRICK')
E.wall_run(b, G, 'wall_w', 'z', -IZ, IZ, -HX, -IX, PL, TOP, side_w, 'BRICK')

# ------------------------------------------------------------------ plinth
G = 'plinth'
b.box('plinth_s_w', G, -HX - 1, 0, HZ, 0, PL, HZ + 1, 'GREY_CONCRETE')
b.box('plinth_s_e', G, 12, 0, HZ, HX + 1, PL, HZ + 1, 'GREY_CONCRETE')
b.box('plinth_e', G, HX, 0, -HZ, HX + 1, PL, HZ, 'GREY_CONCRETE')
b.box('plinth_w', G, -HX - 1, 0, -HZ, -HX, PL, HZ, 'GREY_CONCRETE')

# ------------------------------------------------------------------ windows
G = 'windows'
sw = ((-68, -52), (-40, -24), (24, 40), (52, 68))
for i, (x0, x1) in enumerate(sw):
    K.window(b, G, 'ws_%d' % i, 's', x0, x1, 20, 52, IZ + 2, HZ, IZ, IZ + 2,
             mat_frame='PAINTED_STEEL', mat_shutter=None)
se = ((-40, -24), (-9, 9), (24, 40))
for i, (z0, z1) in enumerate(se):
    K.window(b, G, 'we_%d' % i, 'e', z0, z1, 20, 52, HX - 2, HX, IX, IX + 2,
             mat_frame='PAINTED_STEEL', mat_shutter=None)
sw_w = ((-40, -24), (-9, 9))
for i, (z0, z1) in enumerate(sw_w):
    K.window(b, G, 'ww_%d' % i, 'w', z0, z1, 20, 52, -HX, -HX + 2, -IX - 2, -IX,
             mat_frame='PAINTED_STEEL', mat_shutter=None)

# ------------------------------------------------------------------ band, parapet
G = 'trim'
b.box('band_n', G, -HX - 2, TOP, -HZ - 2, HX + 2, BAND, -HZ, 'LIGHT_CONCRETE')
b.box('band_s', G, -HX - 2, TOP, HZ, HX + 2, BAND, HZ + 2, 'LIGHT_CONCRETE')
b.box('band_e', G, HX, TOP, -HZ, HX + 2, BAND, HZ, 'LIGHT_CONCRETE')
b.box('band_w', G, -HX - 2, TOP, -HZ, -HX, BAND, HZ, 'LIGHT_CONCRETE')

G = 'parapet'
b.box('parapet_n', G, -HX, BAND, -HZ, HX, PAR, -IZ, 'BRICK')
b.box('parapet_s', G, -HX, BAND, IZ, HX, PAR, HZ, 'BRICK')
b.box('parapet_e', G, IX, BAND, -IZ, HX, PAR, IZ, 'BRICK')
b.box('parapet_w', G, -HX, BAND, -IZ, -IX, PAR, IZ, 'BRICK')
b.box('coping_n', G, -HX - 1, PAR, -HZ - 1, HX + 1, COP, -IZ, 'GREY_CONCRETE')
b.box('coping_s', G, -HX - 1, PAR, IZ, HX + 1, COP, HZ + 1, 'GREY_CONCRETE')
b.box('coping_e', G, HX, PAR, -IZ, HX + 1, COP, IZ, 'GREY_CONCRETE')
b.box('coping_w', G, -HX - 1, PAR, -IZ, -HX, COP, IZ, 'GREY_CONCRETE')

# ------------------------------------------------------------------ engine bay roller doors
G = 'bays'
for bi, (a0, a1) in enumerate(BAYS):
    p = 'bay%d' % bi
    b.box(p + '_jamb_w', G, a0, 0, -HZ, a0 + 2, 56, -HZ + 2, 'DARK_STEEL')
    b.box(p + '_jamb_e', G, a1 - 2, 0, -HZ, a1, 56, -HZ + 2, 'DARK_STEEL')
    b.box(p + '_head', G, a0, 56, -HZ - 1, a1, 60, -HZ + 2, 'PAINTED_STEEL')
    b.box(p + '_curtain', G, a0 + 2, 6, -HZ, a1 - 2, 56, -HZ + 2, 'CORRUGATED')
    b.box(p + '_rail', G, a0 + 2, 0, -HZ - 1, a1 - 2, 6, -HZ + 2, 'DARK_STEEL')
    b.box(p + '_stripe', G, a0 + 2, 40, -HZ - 1, a1 - 2, 46, -HZ, 'SAFETY')
    c = (a0 + a1) / 2.0
    b.box(p + '_handle', G, c - 8, 1.5, -HZ - 2, c + 8, 4.5, -HZ - 1, 'IRON')

# ------------------------------------------------------------------ personnel entrance
G = 'door'
b.box('jamb_w', G, -10, 0, -HZ, -8, 41, -HZ + 2, 'PAINTED_STEEL')
b.box('jamb_e', G, 8, 0, -HZ, 10, 41, -HZ + 2, 'PAINTED_STEEL')
b.box('head', G, -10, 41, -HZ - 1, 10, 44, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_w_low', G, -8, 0, -HZ, 0, 14, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_w_stile_o', G, -8, 14, -HZ, -6, 41, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_w_stile_i', G, -2, 14, -HZ, 0, 41, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_w_glass', G, -6, 14, -HZ, -2, 41, -HZ + 2, 'GLASS')
b.box('leaf_e_low', G, 0, 0, -HZ, 8, 14, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_e_stile_i', G, 0, 14, -HZ, 2, 41, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_e_stile_o', G, 6, 14, -HZ, 8, 41, -HZ + 2, 'PAINTED_STEEL')
b.box('leaf_e_glass', G, 2, 14, -HZ, 6, 41, -HZ + 2, 'GLASS')
b.box('push_w', G, -5, 18, -HZ - 1, -3, 34, -HZ, 'BRASS')
b.box('push_e', G, 3, 18, -HZ - 1, 5, 34, -HZ, 'BRASS')

# ------------------------------------------------------------------ signage, lanterns
G = 'signage'
b.box('sign_back', G, -40, 70, -HZ - 3, 40, 82, -HZ - 2, 'DARK_STEEL')
b.box('sign_face', G, -37, 72, -HZ - 4, 37, 80, -HZ - 3, 'GLOW')

G = 'lanterns'
for nm, x0, x1 in (('w', -23, -19), ('e', 19, 23)):
    b.box('lamp_base_%s' % nm, G, x0 - 0.5, 33, -HZ - 3, x1 + 0.5, 35, -HZ, 'IRON')
    b.box('lamp_glow_%s' % nm, G, x0, 35, -HZ - 2, x1, 41, -HZ, 'GLOW')
    b.box('lamp_cap_%s' % nm, G, x0 - 0.5, 41, -HZ - 3, x1 + 0.5, 43, -HZ, 'IRON')

# ------------------------------------------------------------------ backdoor (south)
G = 'backdoor'
b.box('back_leaf', G, 0, PL, IZ + 1, 12, 40, IZ + 3, 'PAINTED_STEEL')
b.box('back_handle', G, 8, 22, IZ + 3, 10, 30, IZ + 4, 'BRASS')
b.box('back_hinge_t', G, 0, 34, IZ + 3, 2, 37, IZ + 4, 'DARK_STEEL')
b.box('back_hinge_b', G, 0, 12, IZ + 3, 2, 15, IZ + 4, 'DARK_STEEL')
b.box('rstep_low', G, 0, 0, HZ, 12, 4, HZ + 8, 'GREY_CONCRETE')
b.box('rstep_up', G, 2, 4, HZ, 10, PL, HZ + 4, 'GREY_CONCRETE')

# ------------------------------------------------------------------ drainage (south)
G = 'drainage'
for nm, xa, xb in (('w', -78, -76), ('e', 76, 78)):
    b.box('pipe_%s_lo' % nm, G, xa, 0, HZ + 1, xb, TOP, HZ + 3, 'ZINC')
    b.box('pipe_%s_hi' % nm, G, xa, BAND, HZ + 1, xb, PAR, HZ + 3, 'ZINC')

# ------------------------------------------------------------------ roof
G = 'roof'
b.box('roof_deck', G, -IX, 62, -IZ, IX, TOP, IZ, 'GREY_CONCRETE')
b.box('hvac_base', G, 22, TOP, 14, 46, 70, 38, 'DARK_STEEL')
b.box('hvac_body', G, 23, 70, 15, 45, 82, 37, 'ALUMINIUM')
b.box('hvac_louvre', G, 25, 72, 37, 43, 78, 38, 'DARK_STEEL')
b.box('hvac_fan', G, 28, 82, 20, 40, 84, 32, 'DARK_STEEL')
b.box('hatch_curb', G, 50, TOP, 28, 68, 72, 46, 'GREY_CONCRETE')
b.box('hatch_lid', G, 49, 72, 27, 69, 75, 47, 'PAINTED_STEEL')
b.box('hatch_handle', G, 56, 75, 33, 60, 77, 35, 'BRASS')
b.box('vent_pipe', G, 56, TOP, -34, 58, 80, -32, 'ZINC')
b.box('vent_cap', G, 55, 80, -35, 59, 82, -31, 'ZINC')
b.box('beacon_base', G, -8, TOP, -52, 8, 70, -36, 'DARK_STEEL')
b.box('beacon_glow', G, -5, 70, -49, 5, 82, -39, 'GLOW')
b.box('beacon_cap', G, -6, 82, -50, 6, 84, -38, 'DARK_STEEL')

# ------------------------------------------------------------------ hose drying tower
G = 'tower'
TX0, TX1, TZ0, TZ1 = -76, -44, 24, 56
b.box('tower_collar', G, TX0 - 2, TOP, TZ0 - 2, TX1 + 2, 76, TZ1 + 2, 'LIGHT_CONCRETE')
b.box('tower_shaft', G, TX0, 76, TZ0, TX1, 168, TZ1, 'BRICK')
b.box('tower_band_n', G, TX0 - 1, 120, TZ0 - 1, TX1 + 1, 126, TZ0, 'DRESSED_STONE')
b.box('tower_band_s', G, TX0 - 1, 120, TZ1, TX1 + 1, 126, TZ1 + 1, 'DRESSED_STONE')
b.box('tower_band_e', G, TX1, 120, TZ0, TX1 + 1, 126, TZ1, 'DRESSED_STONE')
b.box('tower_band_w', G, TX0 - 1, 120, TZ0, TX0, 126, TZ1, 'DRESSED_STONE')

# louvres: north, east, south faces
b.box('louvre_n_frame', G, -68, 130, TZ0 - 2, -52, 160, TZ0, 'PAINTED_STEEL')
for i in range(5):
    y = 133 + i * 6
    b.box('louvre_n_slat_%d' % i, G, -67, y, TZ0 - 3, -53, y + 2, TZ0 - 2, 'DARK_STEEL')
b.box('louvre_e_frame', G, TX1, 130, 32, TX1 + 2, 160, 48, 'PAINTED_STEEL')
for i in range(5):
    y = 133 + i * 6
    b.box('louvre_e_slat_%d' % i, G, TX1 + 2, y, 33, TX1 + 3, y + 2, 47, 'DARK_STEEL')
b.box('louvre_s_frame', G, -68, 130, TZ1, -52, 160, TZ1 + 2, 'PAINTED_STEEL')
for i in range(5):
    y = 133 + i * 6
    b.box('louvre_s_slat_%d' % i, G, -67, y, TZ1 + 2, -53, y + 2, TZ1 + 3, 'DARK_STEEL')

b.box('tower_cap_0', G, TX0 - 2, 168, TZ0 - 2, TX1 + 2, 174, TZ1 + 2, 'GREY_CONCRETE')
b.box('tower_cap_1', G, TX0 + 2, 174, TZ0 + 2, TX1 - 2, 178, TZ1 - 2, 'GREY_CONCRETE')
b.box('tower_mast', G, -62, 178, 38, -58, 186, 42, 'DARK_STEEL')
b.box('tower_beacon', G, -61, 186, 39, -59, 192, 41, 'GLOW')

# ------------------------------------------------------------------ site
G = 'site'
b.box('apron', G, -78, 0, -96, 78, 1, -HZ - 1, 'GREY_CONCRETE')
b.box('line_w', G, -48, 1, -92, -46, 2, -66, 'FLOOR_MARK')
b.box('line_e', G, 46, 1, -92, 48, 2, -66, 'FLOOR_MARK')
for i, (xa, xb) in enumerate(((-76, -72), (-20, -16), (16, 20), (72, 76))):
    b.box('bollard_%d' % i, G, xa, 1, -70, xb, 15, -66, 'PAINTED_STEEL')
    b.box('bollard_cap_%d' % i, G, xa, 15, -70, xb, 17, -66, 'DARK_STEEL')

E.build(b)
