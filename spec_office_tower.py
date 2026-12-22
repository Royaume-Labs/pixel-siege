import sys
sys.path.insert(0, '/root')
import envbuild as E

b = E.Builder('office-tower', 'Office tower')

T = 4
P_HX, P_HZ = 44, 36      # podium
P_TOP = 68
S_HX, S_HZ = 32, 24      # shaft
S_BOT, S_TOP = 68, 236
U_HX, U_HZ = 20, 14      # upper setback
U_BOT, U_TOP = 236, 308


def face(group, prefix, o, HX, HZ, a1, a2, storeys):
    def put(nm, a0, a1_, y0, y1, d0, d1, mat):
        nm = '%s_%s' % (prefix, nm)
        if o in ('n', 's'):
            b.box(nm, group, a0, y0, d0, a1_, y1, d1, mat)
        else:
            b.box(nm, group, d0, y0, a0, d1, y1, a1_, mat)

    if o == 'n':
        mull = (-HZ, -HZ + 2)
        panel = (-HZ + 2, -HZ + T)
    elif o == 's':
        mull = (HZ - 2, HZ)
        panel = (HZ - T, HZ - 2)
    elif o == 'e':
        mull = (HX - 2, HX)
        panel = (HX - T, HX - 2)
    else:
        mull = (-HX, -HX + 2)
        panel = (-HX + T - 2, -HX + T)

    nb = max(1, int(round((a2 - a1) / 14.0)))
    if (a2 - a1) >= 16:
        nb = max(2, nb)
    mullions = [a1 + (a2 - a1) * i / nb for i in range(1, nb)]
    for si, (yb, yt, sp) in enumerate(storeys):
        b0, b1 = round(panel[0], 4), round(panel[1], 4)
        if sp > 0:
            put('sp_%d' % si, a1, a2, yb, yb + sp, b0, b1, 'IND_PAINT')
        put('glass_%d' % si, a1, a2, yb + sp, yt, b0, b1, 'GLASS')
        for mi, m in enumerate(mullions):
            m0, m1 = round(m - 1, 4), round(m + 1, 4)
            put('mull_%d_%d' % (si, mi), m0, m1, yb, yt, mull[0], mull[1], 'ALUMINIUM')


def corners(group, prefix, HX, HZ, y0, y1):
    b.box('%s_nw' % prefix, group, -HX, y0, -HZ, -HX + 4, y1, -HZ + 4, 'ALUMINIUM')
    b.box('%s_ne' % prefix, group, HX - 4, y0, -HZ, HX, y1, -HZ + 4, 'ALUMINIUM')
    b.box('%s_sw' % prefix, group, -HX, y0, HZ - 4, -HX + 4, y1, HZ, 'ALUMINIUM')
    b.box('%s_se' % prefix, group, HX - 4, y0, HZ - 4, HX, y1, HZ, 'ALUMINIUM')


def ring(group, prefix, HX, HZ, y0, y1, t, mat, full_ns=True):
    """Ring of walls: N/S span the full x, E/W fill between."""
    b.box('%s_n' % prefix, group, -HX, y0, -HZ, HX, y1, -HZ + t, mat)
    b.box('%s_s' % prefix, group, -HX, y0, HZ - t, HX, y1, HZ, mat)
    b.box('%s_e' % prefix, group, HX - t, y0, -HZ + t, HX, y1, HZ - t, mat)
    b.box('%s_w' % prefix, group, -HX, y0, -HZ + t, -HX + t, y1, HZ - t, mat)


def band(group, prefix, HX, HZ, y0, y1, out, mat):
    b.box('%s_n' % prefix, group, -HX - out, y0, -HZ - out, HX + out, y1, -HZ, mat)
    b.box('%s_s' % prefix, group, -HX - out, y0, HZ, HX + out, y1, HZ + out, mat)
    b.box('%s_e' % prefix, group, HX, y0, -HZ, HX + out, y1, HZ, mat)
    b.box('%s_w' % prefix, group, -HX - out, y0, -HZ, -HX, y1, HZ, mat)


# ================================================================ podium
G = 'podium'
P_STOREYS = [(4, 30, 6), (30, 42, 4), (42, 54, 4), (54, P_TOP, 4)]
corners(G, 'pcor', P_HX, P_HZ, 4, P_TOP)
face(G, 'p_n', 'n', P_HX, P_HZ, -P_HX + 4, P_HX - 4, P_STOREYS)
face(G, 'p_s', 's', P_HX, P_HZ, -P_HX + 4, P_HX - 4, P_STOREYS)
face(G, 'p_e', 'e', P_HX, P_HZ, -P_HZ + 4, P_HZ - 4, P_STOREYS)
face(G, 'p_w', 'w', P_HX, P_HZ, -P_HZ + 4, P_HZ - 4, P_STOREYS)

# roof slab + parapet + coping
b.box('p_roof', G, -P_HX + T, 64, -P_HZ + T, P_HX - T, P_TOP, P_HZ - T, 'GREY_CONCRETE')
ring(G, 'p_parapet', P_HX, P_HZ, P_TOP, P_TOP + 10, T, 'GREY_CONCRETE')
band(G, 'p_cornice', P_HX, P_HZ, 64, 70, 1.5, 'LIGHT_CONCRETE')
b.box('p_cope_n', G, -P_HX - 1, 78, -P_HZ - 1, P_HX + 1, 80, -P_HZ + T, 'ALUMINIUM')
b.box('p_cope_s', G, -P_HX - 1, 78, P_HZ - T, P_HX + 1, 80, P_HZ + 1, 'ALUMINIUM')
b.box('p_cope_e', G, P_HX - T, 78, -P_HZ + T, P_HX + 1, 80, P_HZ - T, 'ALUMINIUM')
b.box('p_cope_w', G, -P_HX - 1, 78, -P_HZ + T, -P_HX + T, 80, P_HZ - T, 'ALUMINIUM')

# plinth
G = 'plinth'
b.box('plinth_n_w', G, -P_HX - 1, 0, -P_HZ - 1, -18, 4, -P_HZ, 'GREY_CONCRETE')
b.box('plinth_n_e', G, 18, 0, -P_HZ - 1, P_HX + 1, 4, -P_HZ, 'GREY_CONCRETE')
b.box('plinth_s', G, -P_HX - 1, 0, P_HZ, P_HX + 1, 4, P_HZ + 1, 'GREY_CONCRETE')
b.box('plinth_e', G, P_HX, 0, -P_HZ, P_HX + 1, 4, P_HZ, 'GREY_CONCRETE')
b.box('plinth_w', G, -P_HX - 1, 0, -P_HZ, -P_HX, 4, P_HZ, 'GREY_CONCRETE')

# ================================================================ entrance
G = 'entrance'
b.box('portal_pier_w', G, -18, 0, -46, -14, 24, -P_HZ, 'GREY_CONCRETE')
b.box('portal_pier_e', G, 14, 0, -46, 18, 24, -P_HZ, 'GREY_CONCRETE')
b.box('portal_lintel', G, -14, 20, -46, 14, 24, -P_HZ, 'GREY_CONCRETE')
b.box('door_kick_w', G, -14, 0, -44, -1, 4, -42, 'DARK_STEEL')
b.box('door_kick_e', G, 1, 0, -44, 14, 4, -42, 'DARK_STEEL')
b.box('door_leaf_w', G, -14, 4, -44, -1, 20, -42, 'GLASS')
b.box('door_leaf_e', G, 1, 4, -44, 14, 20, -42, 'GLASS')
b.box('door_post', G, -1, 0, -44, 1, 20, -42, 'ALUMINIUM')
b.box('door_pull_w', G, -4, 8, -45, -2, 16, -44, 'DARK_STEEL')
b.box('door_pull_e', G, 2, 8, -45, 4, 16, -44, 'DARK_STEEL')
b.box('canopy_slab', G, -26, 24, -56, 26, 27, -P_HZ, 'GREY_CONCRETE')
b.box('canopy_fascia', G, -27, 23, -58, 27, 28, -56, 'DARK_STEEL')
b.box('sign_back', G, -18, 28, -58, 18, 34, -56, 'DARK_STEEL')
b.box('sign_face', G, -16, 29, -59, 16, 33, -58, 'GLOW')

G = 'site'
b.box('step1', G, -26, 0, -56, 26, 2, -46, 'GREY_CONCRETE')
b.box('step2', G, -22, 2, -52, 22, 4, -46, 'GREY_CONCRETE')

G = 'lanterns'
for nm, x0, x1 in (('w', -17, -15), ('e', 15, 17)):
    b.box('lamp_glow_%s' % nm, G, x0, 12, -47.5, x1, 17, -46, 'GLOW')
    b.box('lamp_top_%s' % nm, G, x0 - 0.5, 17, -48, x1 + 0.5, 18, -46, 'DARK_STEEL')
    b.box('lamp_bot_%s' % nm, G, x0 - 0.5, 11, -48, x1 + 0.5, 12, -46, 'DARK_STEEL')

# ================================================================ shaft
G = 'shaft'
S_STOREYS = [(S_BOT + 24 * i, S_BOT + 24 * (i + 1), 5) for i in range(7)]
corners(G, 'scor', S_HX, S_HZ, S_BOT, S_TOP)
face(G, 's_n', 'n', S_HX, S_HZ, -S_HX + 4, S_HX - 4, S_STOREYS)
face(G, 's_s', 's', S_HX, S_HZ, -S_HX + 4, S_HX - 4, S_STOREYS)
face(G, 's_e', 'e', S_HX, S_HZ, -S_HZ + 4, S_HZ - 4, S_STOREYS)
face(G, 's_w', 'w', S_HX, S_HZ, -S_HZ + 4, S_HZ - 4, S_STOREYS)
b.box('s_roof', G, -S_HX + T, S_TOP - 4, -S_HZ + T, S_HX - T, S_TOP, S_HZ - T, 'GREY_CONCRETE')
ring(G, 's_parapet', S_HX, S_HZ, S_TOP, S_TOP + 8, 2, 'GREY_CONCRETE')
b.box('s_cope_n', G, -S_HX - 1, S_TOP + 8, -S_HZ - 1, S_HX + 1, S_TOP + 10, -S_HZ + T, 'ALUMINIUM')
b.box('s_cope_s', G, -S_HX - 1, S_TOP + 8, S_HZ - T, S_HX + 1, S_TOP + 10, S_HZ + 1, 'ALUMINIUM')
b.box('s_cope_e', G, S_HX - T, S_TOP + 8, -S_HZ + T, S_HX + 1, S_TOP + 10, S_HZ - T, 'ALUMINIUM')
b.box('s_cope_w', G, -S_HX - 1, S_TOP + 8, -S_HZ + T, -S_HX + T, S_TOP + 10, S_HZ - T, 'ALUMINIUM')
band(G, 's_cornice', S_HX, S_HZ, S_TOP - 4, S_TOP + 2, 1.5, 'LIGHT_CONCRETE')

# ================================================================ upper setback
G = 'crown'
U_STOREYS = [(U_BOT + 24 * i, U_BOT + 24 * (i + 1), 5) for i in range(3)]
corners(G, 'ucor', U_HX, U_HZ, U_BOT, U_TOP)
face(G, 'u_n', 'n', U_HX, U_HZ, -U_HX + 4, U_HX - 4, U_STOREYS)
face(G, 'u_s', 's', U_HX, U_HZ, -U_HX + 4, U_HX - 4, U_STOREYS)
face(G, 'u_e', 'e', U_HX, U_HZ, -U_HZ + 4, U_HZ - 4, U_STOREYS)
face(G, 'u_w', 'w', U_HX, U_HZ, -U_HZ + 4, U_HZ - 4, U_STOREYS)
b.box('u_roof', G, -U_HX + T, U_TOP - 4, -U_HZ + T, U_HX - T, U_TOP, U_HZ - T, 'GREY_CONCRETE')
ring(G, 'u_parapet', U_HX, U_HZ, U_TOP, U_TOP + 12, T, 'GREY_CONCRETE')
band(G, 'u_cornice', U_HX, U_HZ, U_TOP - 4, U_TOP + 2, 1.5, 'LIGHT_CONCRETE')
b.box('u_cope_n', G, -U_HX - 1, U_TOP + 12, -U_HZ - 1, U_HX + 1, U_TOP + 15, -U_HZ + T, 'ALUMINIUM')
b.box('u_cope_s', G, -U_HX - 1, U_TOP + 12, U_HZ - T, U_HX + 1, U_TOP + 15, U_HZ + 1, 'ALUMINIUM')
b.box('u_cope_e', G, U_HX - T, U_TOP + 12, -U_HZ + T, U_HX + 1, U_TOP + 15, U_HZ - T, 'ALUMINIUM')
b.box('u_cope_w', G, -U_HX - 1, U_TOP + 12, -U_HZ + T, -U_HX + T, U_TOP + 15, U_HZ - T, 'ALUMINIUM')

# lantern + spire
G = 'spire'
b.box('lantern', G, -10, U_TOP, -6, 10, U_TOP + 20, 6, 'GLASS')
b.box('lantern_cap', G, -12, U_TOP + 20, -8, 12, U_TOP + 23, 8, 'ALUMINIUM')
b.box('spire_base', G, -4, U_TOP + 23, -4, 4, U_TOP + 35, 4, 'ALUMINIUM')
b.box('spire_mast', G, -1.5, U_TOP + 35, -1.5, 1.5, U_TOP + 100, 1.5, 'DARK_STEEL')
for i, yy in enumerate((U_TOP + 54, U_TOP + 74)):
    b.box('spire_arm%d_w' % i, G, -4, yy, -1, -1.5, yy + 2, 1, 'ALUMINIUM')
    b.box('spire_arm%d_e' % i, G, 1.5, yy, -1, 4, yy + 2, 1, 'ALUMINIUM')
b.box('beacon', G, -2, U_TOP + 100, -2, 2, U_TOP + 104, 2, 'GLOW')

# ================================================================ roof plant
G = 'plant'
# podium west terrace: two hvac units
b.box('p_hvac1_base', G, -39, 68, -26, -33, 70, -14, 'DARK_STEEL')
b.box('p_hvac1_body', G, -38, 70, -25, -34, 78, -15, 'ALUMINIUM')
b.box('p_hvac1_fan', G, -37, 78, -22, -35, 80, -18, 'DARK_STEEL')
b.box('p_hvac1_louvre', G, -34, 72, -24, -33, 76, -16, 'DARK_STEEL')
b.box('p_hvac2_base', G, -39, 68, 0, -33, 70, 12, 'DARK_STEEL')
b.box('p_hvac2_body', G, -38, 70, 1, -34, 78, 11, 'ALUMINIUM')
b.box('p_hvac2_fan', G, -37, 78, 4, -35, 80, 8, 'DARK_STEEL')
b.box('p_hvac2_louvre', G, -34, 72, 2, -33, 76, 10, 'DARK_STEEL')
# east terrace vent
b.box('p_vent', G, 34, 68, 6, 36, 74, 8, 'ZINC')
b.box('p_vent_cap', G, 33, 74, 5, 37, 75.5, 9, 'ZINC')
# shaft roof north strip units
b.box('s_hvac1_base', G, -12, S_TOP, -19.5, 4, S_TOP + 2, -14.5, 'DARK_STEEL')
b.box('s_hvac1_body', G, -11, S_TOP + 2, -19, 3, S_TOP + 8, -15, 'ALUMINIUM')
b.box('s_hvac1_louvre', G, -9, S_TOP + 4, -15, 1, S_TOP + 7, -14, 'DARK_STEEL')
b.box('s_hvac2_base', G, 8, S_TOP, -19.5, 24, S_TOP + 2, -14.5, 'DARK_STEEL')
b.box('s_hvac2_body', G, 9, S_TOP + 2, -19, 23, S_TOP + 8, -15, 'ALUMINIUM')
b.box('s_hvac2_louvre', G, 11, S_TOP + 4, -15, 21, S_TOP + 7, -14, 'DARK_STEEL')

E.build(b)
