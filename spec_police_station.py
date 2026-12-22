import os
import sys
sys.path.insert(0, '/root')
import envbuild as E
import lodgekit as K
from PIL import Image

E.MAT['BLUE_GLOW'] = '14-emissive-effects/blue-emissive'
E.TEX['BLUE_GLOW'] = Image.open(os.path.join(E.LIB, '14-emissive-effects/blue-emissive.png')).convert('RGBA')

b = E.Builder('police-station', 'Police station')

HX, HZ, T = 80, 56, 4
IX, IZ = HX - T, HZ - T
PL = 10
TOP = 128

# ------------------------------------------------------------------ openings
north_open = [(-14, 14, 10, 62)]
for (x0, x1) in ((-66, -46), (-40, -20), (20, 40), (46, 66)):
    north_open.append((x0, x1, 20, 56))
    north_open.append((x0, x1, 78, 112))
north_open.append((-11, 11, 78, 112))

south_open = [(-12, 12, 10, 44)]
for (x0, x1) in ((-70, -50), (-36, -16), (16, 36), (50, 70)):
    south_open.append((x0, x1, 20, 56))
    south_open.append((x0, x1, 78, 112))
south_open.append((-11, 11, 78, 112))

east_open = [(10, 40, 10, 60)]  # sally port roller door
for (z0, z1) in ((-40, -20), (-14, 6)):
    east_open.append((z0, z1, 20, 56))
for (z0, z1) in ((-40, -20), (-14, 6), (20, 40)):
    east_open.append((z0, z1, 78, 112))

west_open = []
for (z0, z1) in ((-40, -20), (-14, 6), (20, 40)):
    west_open.append((z0, z1, 20, 56))
    west_open.append((z0, z1, 78, 112))

G = 'walls'
E.wall_run(b, G, 'wall_n', 'x', -HX, HX, -HZ, -IZ, PL, TOP, north_open, 'BRICK')
E.wall_run(b, G, 'wall_s', 'x', -HX, HX, IZ, HZ, PL, TOP, south_open, 'BRICK')
E.wall_run(b, G, 'wall_e', 'z', -IZ, IZ, IX, HX, PL, TOP, east_open, 'BRICK')
E.wall_run(b, G, 'wall_w', 'z', -IZ, IZ, -HX, -IX, PL, TOP, west_open, 'BRICK')

# ------------------------------------------------------------------ windows
G = 'windows'
north_ground = ((-66, -46), (-40, -20), (20, 40), (46, 66))
south_ground = ((-70, -50), (-36, -16), (16, 36), (50, 70))
north_upper = north_ground + ((-11, 11),)
south_upper = south_ground + ((-11, 11),)
east_ground = ((-40, -20), (-14, 6))
east_upper = ((-40, -20), (-14, 6), (20, 40))
west_ground = ((-40, -20), (-14, 6), (20, 40))
west_upper = west_ground

for i, (x0, x1) in enumerate(north_ground):
    K.window(b, G, 'wng_%d' % i, 'n', x0, x1, 20, 56, -HZ, -HZ + 2, -HZ + 2, -IZ,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(north_upper):
    K.window(b, G, 'wnu_%d' % i, 'n', x0, x1, 78, 112, -HZ, -HZ + 2, -HZ + 2, -IZ,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(south_ground):
    K.window(b, G, 'wsg_%d' % i, 's', x0, x1, 20, 56, IZ + 2, HZ, IZ, IZ + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (x0, x1) in enumerate(south_upper):
    K.window(b, G, 'wsu_%d' % i, 's', x0, x1, 78, 112, IZ + 2, HZ, IZ, IZ + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (z0, z1) in enumerate(east_ground):
    K.window(b, G, 'weg_%d' % i, 'e', z0, z1, 20, 56, HX - 2, HX, IX, IX + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (z0, z1) in enumerate(east_upper):
    K.window(b, G, 'weu_%d' % i, 'e', z0, z1, 78, 112, HX - 2, HX, IX, IX + 2,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (z0, z1) in enumerate(west_ground):
    K.window(b, G, 'wwg_%d' % i, 'w', z0, z1, 20, 56, -HX, -HX + 2, -IX - 2, -IX,
             mat_frame='WOOD_PAINT', mat_shutter=None)
for i, (z0, z1) in enumerate(west_upper):
    K.window(b, G, 'wwu_%d' % i, 'w', z0, z1, 78, 112, -HX, -HX + 2, -IX - 2, -IX,
             mat_frame='WOOD_PAINT', mat_shutter=None)

# security bars on every ground-floor window
G = 'bars'


def bars(prefix, orient, a0, a1, y0, y1, d0, d1):
    span = a1 - a0
    n = 5
    for i in range(n):
        c = a0 + 4 + (span - 8) * i / (n - 1)
        n0, n1 = c - 1, c + 1
        nm = '%s_%d' % (prefix, i)
        if orient in ('n', 's'):
            b.box(nm, G, n0, y0, d0, n1, y1, d1, 'DARK_STEEL')
        else:
            b.box(nm, G, d0, y0, n0, d1, y1, n1, 'DARK_STEEL')


for i, (x0, x1) in enumerate(north_ground):
    bars('bng_%d' % i, 'n', x0, x1, 22, 54, -HZ - 2, -HZ)
for i, (x0, x1) in enumerate(south_ground):
    bars('bsg_%d' % i, 's', x0, x1, 22, 54, HZ, HZ + 2)
for i, (z0, z1) in enumerate(east_ground):
    bars('beg_%d' % i, 'e', z0, z1, 22, 54, HX, HX + 2)
for i, (z0, z1) in enumerate(west_ground):
    bars('bwg_%d' % i, 'w', z0, z1, 22, 54, -HX - 2, -HX)

# ------------------------------------------------------------------ plinth, band, cornice, parapet
G = 'plinth'
b.box('plinth_n', G, -HX - 1, 0, -HZ - 1, HX + 1, PL, -HZ, 'DRESSED_STONE')
b.box('plinth_s', G, -HX - 1, 0, HZ, HX + 1, PL, HZ + 1, 'DRESSED_STONE')
b.box('plinth_e_n', G, HX, 0, -HZ, HX + 1, PL, 10, 'DRESSED_STONE')
b.box('plinth_e_s', G, HX, 0, 40, HX + 1, PL, HZ, 'DRESSED_STONE')
b.box('plinth_w', G, -HX - 1, 0, -HZ, -HX, PL, HZ, 'DRESSED_STONE')

G = 'band'
b.box('band_n', G, -HX - 2, 62, -HZ - 2, HX + 2, 66, -HZ, 'LIGHT_CONCRETE')
b.box('band_s', G, -HX - 2, 62, HZ, HX + 2, 66, HZ + 2, 'LIGHT_CONCRETE')
b.box('band_e', G, HX, 62, -HZ, HX + 2, 66, HZ, 'LIGHT_CONCRETE')
b.box('band_w', G, -HX - 2, 62, -HZ, -HX, 66, HZ, 'LIGHT_CONCRETE')

G = 'cornice'
b.box('cornice_n', G, -HX - 4, TOP, -HZ - 4, HX + 4, 136, -HZ, 'LIGHT_CONCRETE')
b.box('cornice_s', G, -HX - 4, TOP, HZ, HX + 4, 136, HZ + 4, 'LIGHT_CONCRETE')
b.box('cornice_e', G, HX, TOP, -HZ, HX + 4, 136, HZ, 'LIGHT_CONCRETE')
b.box('cornice_w', G, -HX - 4, TOP, -HZ, -HX, 136, HZ, 'LIGHT_CONCRETE')

G = 'parapet'
b.box('parapet_n', G, -HX, 136, -HZ, HX, 148, -IZ, 'RENDER')
b.box('parapet_s', G, -HX, 136, IZ, HX, 148, HZ, 'RENDER')
b.box('parapet_e', G, IX, 136, -IZ, HX, 148, IZ, 'RENDER')
b.box('parapet_w', G, -HX, 136, -IZ, -IX, 148, IZ, 'RENDER')
b.box('coping_n', G, -HX - 1, 148, -HZ - 1, HX + 1, 150, -IZ, 'GREY_CONCRETE')
b.box('coping_s', G, -HX - 1, 148, IZ, HX + 1, 150, HZ + 1, 'GREY_CONCRETE')
b.box('coping_e', G, HX, 148, -IZ, HX + 1, 150, IZ, 'GREY_CONCRETE')
b.box('coping_w', G, -HX - 1, 148, -IZ, -HX, 150, IZ, 'GREY_CONCRETE')

# ------------------------------------------------------------------ entrance
G = 'door'
b.box('door_jamb_w', G, -14, 10, -55, -12, 56, -53, 'ALUMINIUM')
b.box('door_jamb_e', G, 12, 10, -55, 14, 56, -53, 'ALUMINIUM')
b.box('door_head', G, -14, 56, -55, 14, 62, -53, 'ALUMINIUM')
b.box('door_transom', G, -12, 50, -55, 12, 52, -53, 'ALUMINIUM')
b.box('door_glass_w', G, -12, 20, -55, 0, 50, -53, 'GLASS')
b.box('door_glass_e', G, 0, 20, -55, 12, 50, -53, 'GLASS')
b.box('door_kick_w', G, -12, 10, -55, 0, 20, -53, 'PAINTED_STEEL')
b.box('door_kick_e', G, 0, 10, -55, 12, 20, -53, 'PAINTED_STEEL')
b.box('door_pull_w', G, -3, 26, -56, -1, 40, -55, 'DARK_STEEL')
b.box('door_pull_e', G, 1, 26, -56, 3, 40, -55, 'DARK_STEEL')

G = 'canopy'
b.box('canopy_slab', G, -26, 58, -72, 26, 62, -HZ, 'GREY_CONCRETE')
b.box('canopy_fascia', G, -26, 56, -73, 26, 64, -72, 'DARK_STEEL')
b.box('canopy_col_w', G, -22, 10, -65, -18, 58, -61, 'GREY_CONCRETE')
b.box('canopy_col_e', G, 18, 10, -65, 22, 58, -61, 'GREY_CONCRETE')
b.box('soffit_w', G, -12, 56, -66, -2, 58, -60, 'GLOW')
b.box('soffit_e', G, 2, 56, -66, 12, 58, -60, 'GLOW')

G = 'beacon'
b.box('beacon_base', G, -6, 64, -75, 6, 66, -72, 'DARK_STEEL')
b.box('beacon_glass', G, -4, 66, -74.5, 4, 78, -72.5, 'BLUE_GLOW')
b.box('beacon_cap', G, -5, 78, -75, 5, 80, -72, 'DARK_STEEL')

G = 'signage'
b.box('sign_back', G, -30, 66, -58, 30, 74, -56, 'DARK_STEEL')
b.box('sign_face', G, -28, 67, -59, 28, 73, -58, 'GLOW')

G = 'lanterns'
for nm, x0, x1 in (('w', -18, -15), ('e', 15, 18)):
    b.box('lamp_glow_%s' % nm, G, x0, 36, -58, x1, 44, -56, 'GLOW')
    b.box('lamp_cap_%s' % nm, G, x0 - 0.5, 44, -58.5, x1 + 0.5, 46, -56, 'DARK_STEEL')
    b.box('lamp_base_%s' % nm, G, x0 - 0.5, 34, -58.5, x1 + 0.5, 36, -56, 'DARK_STEEL')
b.box('back_lamp', G, -4, 48, HZ, 4, 54, HZ + 2, 'GLOW')
b.box('back_lamp_cap', G, -4.5, 54, HZ, 4.5, 56, HZ + 2.5, 'DARK_STEEL')

# ------------------------------------------------------------------ steps and site
G = 'site'
b.box('pavement', G, -48, 0, -92, 48, 1, -74, 'GREY_CONCRETE')
b.box('step1', G, -30, 0, -74, 30, 3.33, -HZ - 1, 'GREY_CONCRETE')
b.box('step2', G, -27, 3.33, -70, 27, 6.66, -HZ - 1, 'GREY_CONCRETE')
b.box('step3', G, -24, 6.66, -66, 24, PL, -HZ - 1, 'GREY_CONCRETE')

G = 'planters'
for nm, xa, xb in (('w', -46, -34), ('e', 34, 46)):
    b.box('planter_%s' % nm, G, xa, 0, -70, xb, 8, -58, 'GREY_CONCRETE')
    b.box('planter_rim_%s' % nm, G, xa - 1, 8, -71, xb + 1, 10, -57, 'GREY_CONCRETE')
    b.box('shrub_%s' % nm, G, xa + 2, 10, -68, xb - 2, 20, -60, 'FOLIAGE')

G = 'bollards'
for i, (xa, xb, za, zb) in enumerate(((-36, -32, -86, -82), (-14, -10, -88, -84),
                                      (10, 14, -88, -84), (32, 36, -86, -82))):
    b.box('bollard_%d' % i, G, xa, 1, za, xb, 15, zb, 'PAINTED_STEEL')
    b.box('bollard_cap_%d' % i, G, xa, 15, za, xb, 17, zb, 'DARK_STEEL')

G = 'backdoor'
b.box('back_leaf', G, -12, 10, IZ + 1, 12, 44, IZ + 3, 'PAINTED_STEEL')
b.box('back_handle', G, 6, 24, IZ, 8, 32, IZ + 1, 'BRASS')
b.box('back_hinge_t', G, -12, 38, IZ, -10, 41, IZ + 1, 'DARK_STEEL')
b.box('back_hinge_b', G, -12, 12, IZ, -10, 15, IZ + 1, 'DARK_STEEL')
b.box('rstep1', G, -16, 0, HZ + 1, 16, 3.33, HZ + 10, 'GREY_CONCRETE')
b.box('rstep2', G, -14, 3.33, HZ + 1, 14, 6.66, HZ + 6, 'GREY_CONCRETE')
b.box('rstep3', G, -12, 6.66, HZ + 1, 12, PL, HZ + 4, 'GREY_CONCRETE')

# ------------------------------------------------------------------ sally port (east)
G = 'garage'
b.box('gar_post_n', G, IX + 1, 10, 10, IX + 3, 60, 13, 'DARK_STEEL')
b.box('gar_post_s', G, IX + 1, 10, 37, IX + 3, 60, 40, 'DARK_STEEL')
b.box('gar_lintel', G, IX + 1, 56, 13, IX + 3, 60, 37, 'DARK_STEEL')
b.box('gar_leaf', G, IX + 2, 10, 13, IX + 3, 56, 37, 'CORRUGATED')
b.box('gar_apron', G, HX, 0, 10, HX + 20, PL, 40, 'GREY_CONCRETE')
b.box('gar_bollard_n', G, HX + 10, 0, 6, HX + 14, 14, 10, 'PAINTED_STEEL')
b.box('gar_bollard_s', G, HX + 10, 0, 40, HX + 14, 14, 44, 'PAINTED_STEEL')

# ------------------------------------------------------------------ roof
G = 'roof'
b.box('roof_deck', G, -IX, TOP, -IZ, IX, 130, IZ, 'GREY_CONCRETE')
b.box('stair_head', G, -64, 130, 10, -40, 154, 32, 'RENDER')
b.box('stair_cap', G, -66, 154, 8, -38, 157, 34, 'LIGHT_CONCRETE')
b.box('stair_door', G, -40, 132, 17, -39, 148, 25, 'PAINTED_STEEL')
b.box('hvac_base', G, 30, 130, 10, 50, 132, 30, 'DARK_STEEL')
b.box('hvac_body', G, 31, 132, 11, 49, 142, 29, 'ALUMINIUM')
b.box('hvac_louvre', G, 33, 134, 29, 47, 138, 30, 'DARK_STEEL')
b.box('hvac_fan', G, 34, 142, 14, 46, 144, 26, 'DARK_STEEL')
b.box('vent_pipe', G, 60, 130, -40, 62, 140, -38, 'ZINC')
b.box('vent_cap', G, 59, 140, -41, 63, 142, -37, 'ZINC')

G = 'mast'
b.box('mast_base', G, 20, 130, -34, 34, 136, -20, 'GREY_CONCRETE')
b.box('mast_pole', G, 26, 136, -28, 28, 200, -26, 'DARK_STEEL')
b.box('mast_arm0_w', G, 18, 180, -28, 26, 182, -26, 'DARK_STEEL')
b.box('mast_arm0_e', G, 28, 180, -28, 36, 182, -26, 'DARK_STEEL')
b.box('mast_arm1_w', G, 20, 168, -28, 26, 170, -26, 'DARK_STEEL')
b.box('mast_arm1_e', G, 28, 168, -28, 34, 170, -26, 'DARK_STEEL')
b.box('mast_beacon', G, 25, 200, -29, 29, 204, -25, 'GLOW')

E.build(b)
