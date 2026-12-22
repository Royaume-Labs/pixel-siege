"""Shared geometry helpers for the scripted TASK 112 specs."""
import math


def slope_box(b, name, group, ridge_y, pitch, sign, x0, x1, y0, y1, z0, z1, mat):
    """Rotated slab in a gable roof plane. sign +1 = east slope (descends toward +x)."""
    if sign > 0:
        frm = [x0, ridge_y + y0, z0]
        to = [x1, ridge_y + y1, z1]
        rot = [0, 0, -pitch]
    else:
        frm = [-x1, ridge_y + y0, z0]
        to = [-x0, ridge_y + y1, z1]
        rot = [0, 0, pitch]
    return b.box(name, group, frm[0], frm[1], frm[2], to[0], to[1], to[2], mat,
                 rot=rot, origin=[0, ridge_y, 0])


def gable_bands(b, group, name, ridge_y, pitch, y_top, z0, z1, mat, band=2.0, half_cap=None):
    """Stepped gable boards staying just below the roof underside (world y = ridge_y - x*tan)."""
    tan = math.tan(math.radians(pitch))
    y = y_top
    i = 0
    while y < ridge_y - 0.4:
        y2 = min(y + band, ridge_y - 0.4)
        w = (ridge_y - y2) / tan - 0.12
        if half_cap is not None:
            w = min(w, half_cap)
        if w <= 0.2:
            break
        b.box('%s_%d' % (name, i), group, -round(w, 2), y, z0, round(w, 2), y2, z1, mat)
        y = y2
        i += 1
    return i


def window(b, group, name, orient, a0, a1, y0, y1, f0, f1, g0, g1,
           mat_frame='WOOD_DARK', mat_shutter='WOOD_PAINT', mat_glass='GLASS',
           shutter_w=5, battens=True, ledge=True):
    """Framed 4-pane window with open shutters.

    orient 'n'/'s': wall runs along x (a = x, depth = z).
    orient 'w'/'e': wall runs along z (a = z, depth = x).
    f0..f1 / g0..g1: frame and glass depth range, s0/s1 derived from the outward face.
    """
    xy = orient in ('n', 's')

    def put(nm, aa0, aa1, yy0, yy1, dd0, dd1, mat):
        nm = '%s_%s' % (name, nm)
        dd0, dd1 = min(dd0, dd1), max(dd0, dd1)
        if xy:
            b.box(nm, group, aa0, yy0, dd0, aa1, yy1, dd1, mat)
        else:
            b.box(nm, group, dd0, yy0, aa0, dd1, yy1, aa1, mat)

    # frame ring
    put('sill', a0, a1, y0, y0 + 3, f0, f1, mat_frame)
    put('head', a0, a1, y1 - 3, y1, f0, f1, mat_frame)
    put('jamb0', a0, a0 + 3, y0 + 3, y1 - 3, f0, f1, mat_frame)
    put('jamb1', a1 - 3, a1, y0 + 3, y1 - 3, f0, f1, mat_frame)
    xm = (a0 + a1) / 2.0
    ym = (y0 + y1) / 2.0
    put('mull0', xm - 1, xm + 1, y0 + 3, ym - 1, g0, g1, mat_frame)
    put('mull1', xm - 1, xm + 1, ym + 1, y1 - 3, g0, g1, mat_frame)
    put('trans0', a0 + 3, xm - 1, ym - 1, ym + 1, g0, g1, mat_frame)
    put('trans1', xm + 1, a1 - 3, ym - 1, ym + 1, g0, g1, mat_frame)
    put('glass0', a0 + 3, xm - 1, y0 + 3, ym - 1, g0, g1, mat_glass)
    put('glass1', xm + 1, a1 - 3, y0 + 3, ym - 1, g0, g1, mat_glass)
    put('glass2', a0 + 3, xm - 1, ym + 1, y1 - 3, g0, g1, mat_glass)
    put('glass3', xm + 1, a1 - 3, ym + 1, y1 - 3, g0, g1, mat_glass)
    # outward sign and the outer face of the frame
    if orient in ('n', 'w'):
        out, base = -1, f0
    else:
        out, base = 1, f1
    if ledge:
        put('ledge', a0 - 2, a1 + 2, y0 - 3, y0, base, base + 3 * out, mat_frame)
    if mat_shutter:
        # shutters sit flat on the wall face on both sides of the opening
        for side, (sa0, sa1) in enumerate(((a0 - shutter_w, a0), (a1, a1 + shutter_w))):
            put('shutter%d' % side, sa0, sa1, y0, y1, base - out, base + 2 * out, mat_shutter)
            if battens:
                for bi, (by0, by1) in enumerate(((y0 + 3, y0 + 6), (y1 - 6, y1 - 3))):
                    put('batten%d_%d' % (side, bi), sa0 + 1, sa1 - 1, by0, by1,
                        base + 2 * out, base + 3 * out, mat_frame)
