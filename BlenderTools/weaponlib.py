"""RIFTLINE weapon / prop / FP-arm helpers (built on top of riftlib; riftlib stays untouched).

Coordinates are Blender: forward = -Y, up = +Z, right = -X (see SPEC.md section 1).
Every part is built directly in its final (asset-space) position with an identity object transform,
so joining parts never has to rotate custom normals. Bevel modifiers stay live until the parts are
joined into the exported objects (Body / Accent / Mag / Slide / ...).
"""
import math
import os

import bpy  # noqa: F401  (import order: bpy before bmesh/mathutils)
import bmesh
from mathutils import Euler, Matrix, Vector

import riftlib as R

D2R = math.pi / 180.0
VX, VY, VZ = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))

# ----------------------------------------------------------------------------- grip convention (SPEC 2)
GRIP_DEG = 15.0
GA = Vector((0.0, math.sin(GRIP_DEG * D2R), -math.cos(GRIP_DEG * D2R)))   # grip axis, down/back
GF = Vector((0.0, -math.cos(GRIP_DEG * D2R), -math.sin(GRIP_DEG * D2R)))  # grip "front" (perp. to GA)
TRIGGER = Vector((0.0, -0.035, -0.02))
GRIP_LEN = 0.112


def V(*a):
    if len(a) == 1:
        return Vector(a[0])
    return Vector(a)


# ----------------------------------------------------------------------------- matrices
def rot_to(src, dst):
    """3x3 rotation taking direction src onto dst."""
    return Vector(src).normalized().rotation_difference(Vector(dst).normalized()).to_matrix()


def frame(origin=(0, 0, 0), x=None, y=None, z=None):
    """4x4 matrix whose columns are orthonormal axes built from two of x/y/z (first given wins)."""
    if x is not None and y is not None:
        x = Vector(x).normalized()
        z = x.cross(Vector(y)).normalized()
        y = z.cross(x)
    elif y is not None and z is not None:
        y = Vector(y).normalized()
        x = Vector(y).cross(Vector(z)).normalized()
        z = x.cross(y)
    elif x is not None and z is not None:
        x = Vector(x).normalized()
        y = Vector(z).cross(x).normalized()
        z = x.cross(y)
    else:
        raise ValueError("frame needs two axes")
    m = Matrix.Identity(4)
    for i in range(3):
        m[i][0], m[i][1], m[i][2] = x[i], y[i], z[i]
    m.translation = Vector(origin)
    return m


def mrot(rx=0.0, ry=0.0, rz=0.0, loc=(0, 0, 0)):
    m = Euler((rx * D2R, ry * D2R, rz * D2R)).to_matrix().to_4x4()
    m.translation = Vector(loc)
    return m


AXES = {"X": VX, "-X": -VX, "Y": VY, "-Y": -VY, "Z": VZ, "-Z": -VZ}


def axis_vec(a):
    return AXES[a] if isinstance(a, str) else Vector(a)


# ----------------------------------------------------------------------------- object creation
def convexify(bm):
    """Split concave n-gons into convex pieces (keeps bevel + triangulation robust)."""
    concave = [f for f in bm.faces if len(f.verts) > 3]
    if concave:
        bmesh.ops.connect_verts_concave(bm, faces=concave)
    return bm


def obj(name, bm, mat=None, bevel=0.0, seg=2, angle=35.0, harden=True, recalc=True, smooth_all=False):
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    convexify(bm)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = R.link(bpy.data.objects.new(name, me))
    if mat is not None:
        R.assign(ob, mat)
    if bevel > 0:
        R.add_bevel(ob, bevel, seg, angle, harden)
    else:
        R.smooth(ob, 180 if smooth_all else angle)
    ob["angle"] = angle
    return ob


def xform(bm, M):
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return bm


# ----------------------------------------------------------------------------- bmesh builders
def bm_box(size, M=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if M is not None:
        xform(bm, M)
    return bm


def bm_cyl(r, depth, verts=16, r2=None, axis="Z", center=(0, 0, 0), M=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r,
                          radius2=r if r2 is None else r2, depth=depth)
    Mr = rot_to(VZ, axis_vec(axis)).to_4x4()
    Mr.translation = Vector(center)
    xform(bm, Mr)
    if M is not None:
        xform(bm, M)
    return bm


def bm_loft(rings, cap0=True, cap1=True, closed=False):
    """Bridge a list of rings (each a list of 3D points, same count, same winding)."""
    bm = bmesh.new()
    vr = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n = len(rings[0])
    pairs = list(zip(vr[:-1], vr[1:]))
    if closed:
        pairs.append((vr[-1], vr[0]))
    for a, b in pairs:
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if not closed:
        if cap0:
            bm.faces.new(list(reversed(vr[0])))
        if cap1:
            bm.faces.new(vr[-1])
    return bm


def bm_profile(pts, width, x0=0.0, chamfer=0.0, x_right=None):
    """Side profile [(y, z), ...] extruded along X (centered on x0). chamfer: 45deg edge chamfer size.
    x_right: optional absolute x of the right (-X) face (asymmetric extrusions)."""
    bm = bmesh.new()
    hw = width / 2.0 - chamfer
    xl, xr = x0 + hw, (x0 - hw if x_right is None else x_right + chamfer)
    left = [bm.verts.new((xl, y, z)) for y, z in pts]
    right = [bm.verts.new((xr, y, z)) for y, z in pts]
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((left[i], left[j], right[j], right[i]))
    fl = bm.faces.new(left)
    fr = bm.faces.new(list(reversed(right)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if chamfer > 0:
        for f in (fl, fr):
            bmesh.ops.inset_region(bm, faces=[f], thickness=chamfer, depth=chamfer, use_even_offset=True)
    return bm


def bm_profile_axis(pts, width, plane="YZ", offset=0.0, chamfer=0.0):
    """2D outline extruded along the axis normal to `plane`. plane 'XY': pts=(x, y) extruded along Z;
    plane 'XZ': pts=(x, z) extruded along Y; plane 'YZ': pts=(y, z) extruded along X."""
    bm = bm_profile([(a, b) for a, b in pts], width, offset, chamfer)
    if plane == "YZ":
        return bm
    if plane == "XZ":   # (x, z) -> first coord goes to x, extrusion along y
        M = Matrix(((0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
    elif plane == "XY":  # (x, y) -> extrusion along z
        M = Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
    else:
        raise ValueError(plane)
    return xform(bm, M)


def bm_sweep(path, section, side=VX, closed=False, caps=True, miter=True, twist_up=None):
    """Sweep 2D section [(s, n), ...] along a 3D polyline. s runs along `side` (projected
    perpendicular to the tangent), n along tangent x side. Miter-corrected thickness."""
    pts = [Vector(p) for p in path]
    N = len(pts)
    rings = []
    for i, p in enumerate(pts):
        if closed:
            t0 = (pts[i] - pts[i - 1]).normalized()
            t1 = (pts[(i + 1) % N] - pts[i]).normalized()
        else:
            t0 = (pts[i] - pts[i - 1]).normalized() if i > 0 else None
            t1 = (pts[i + 1] - pts[i]).normalized() if i < N - 1 else None
            t0 = t0 or t1
            t1 = t1 or t0
        t = (t0 + t1)
        t = t.normalized() if t.length > 1e-9 else t1
        sd = Vector(side) if twist_up is None else Vector(twist_up[i])
        s = (sd - t * sd.dot(t)).normalized()
        nrm = t.cross(s)
        k = 1.0 / max(t0.dot(t), 0.35) if miter else 1.0
        rings.append([p + s * a + nrm * (b * k) for a, b in section])
    return bm_loft(rings, cap0=caps, cap1=caps, closed=closed)


def bm_hull(points):
    bm = bmesh.new()
    vs = [bm.verts.new(Vector(p)) for p in points]
    res = bmesh.ops.convex_hull(bm, input=vs)
    junk = list({g for g in res["geom_interior"] + res["geom_unused"] if isinstance(g, bmesh.types.BMVert)})
    if junk:
        bmesh.ops.delete(bm, geom=junk, context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=1.0 * D2R, verts=bm.verts, edges=bm.edges)
    return bm


def bm_merge(bms):
    out = bmesh.new()
    for b in bms:
        me = bpy.data.meshes.new("__merge")
        b.to_mesh(me)
        b.free()
        out.from_mesh(me)
        bpy.data.meshes.remove(me)
    return out


def bm_sphere(r, seg=16, rings=8, scale=(1, 1, 1), center=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return bm


# ----------------------------------------------------------------------------- 2D sections
def sec_rect(w, z0, z1, ct=0.002, cb=0.002, x0=0.0, wt=None):
    """8-point chamfered rectangle in the XZ plane: width w (bottom) / wt (top), z0..z1."""
    hb = w / 2.0
    ht = (wt if wt is not None else w) / 2.0
    ct = max(ct, 0.0004)
    cb = max(cb, 0.0004)
    return [(x0 - hb, z0 + cb), (x0 - hb + cb, z0), (x0 + hb - cb, z0), (x0 + hb, z0 + cb),
            (x0 + ht, z1 - ct), (x0 + ht - ct, z1), (x0 - ht + ct, z1), (x0 - ht, z1 - ct)]


def sec_circle(r, n=16, cx=0.0, cz=0.0, start=-90.0, rz=None):
    rz = r if rz is None else rz
    return [(cx + r * math.cos((start + 360.0 * i / n) * D2R), cz + rz * math.sin((start + 360.0 * i / n) * D2R))
            for i in range(n)]


def sec_super(hw, hd, n=16, p=2.5, cx=0.0, cz=0.0, start=-90.0, hw_top=None):
    """Superellipse (rounded box) section in XZ."""
    out = []
    for i in range(n):
        t = (start + 360.0 * i / n) * D2R
        c, s = math.cos(t), math.sin(t)
        w = hw if (hw_top is None or s < 0) else hw + (hw_top - hw) * s
        out.append((cx + w * math.copysign(abs(c) ** (2.0 / p), c), cz + hd * math.copysign(abs(s) ** (2.0 / p), s)))
    return out


def ring_y(sec, y, yfun=None):
    """Section (x, z) at station y (optionally y offset per point: yfun(x, z) -> dy)."""
    return [Vector((x, y + (yfun(x, z) if yfun else 0.0), z)) for x, z in sec]


def ring_frame(sec, M):
    """Section (a, b) mapped through frame matrix M: a -> local X, b -> local Z."""
    return [M @ Vector((a, 0.0, b)) for a, b in sec]


# ----------------------------------------------------------------------------- object primitives
def box(name, size, loc=(0, 0, 0), mat=None, bevel=0.0, seg=2, rot=None, M=None, angle=35.0):
    bm = bm_box(size)
    Mx = mrot(*(rot or (0, 0, 0)), loc=loc) if M is None else M @ mrot(*(rot or (0, 0, 0)), loc=loc)
    xform(bm, Mx)
    return obj(name, bm, mat, bevel, seg, angle)


def cyl(name, r, depth, loc=(0, 0, 0), axis="Y", mat=None, verts=16, r2=None, bevel=0.0, seg=2, M=None, angle=35.0):
    bm = bm_cyl(r, depth, verts, r2, axis, loc)
    if M is not None:
        xform(bm, M)
    return obj(name, bm, mat, bevel, seg, angle)


def profile(name, pts, width, x0=0.0, mat=None, bevel=0.0, seg=2, chamfer=0.0, M=None, angle=35.0, plane="YZ"):
    bm = bm_profile_axis(pts, width, plane, x0, chamfer) if plane != "YZ" else bm_profile(pts, width, x0, chamfer)
    if M is not None:
        xform(bm, M)
    return obj(name, bm, mat, bevel, seg, angle)


def loft(name, rings, mat=None, bevel=0.0, seg=2, cap0=True, cap1=True, closed=False, angle=35.0, M=None):
    bm = bm_loft(rings, cap0, cap1, closed)
    if M is not None:
        xform(bm, M)
    return obj(name, bm, mat, bevel, seg, angle)


def loft_y(name, stations, mat=None, bevel=0.0, seg=2, angle=35.0, yfun0=None, yfun1=None):
    """stations: [(y, section2d), ...]; yfun0/yfun1 shear the first/last ring per point."""
    rings = []
    for i, (y, sec) in enumerate(stations):
        f = yfun0 if i == 0 else (yfun1 if i == len(stations) - 1 else None)
        rings.append(ring_y(sec, y, f))
    return loft(name, rings, mat, bevel, seg, angle=angle)


def loft_y_sub(name, stations, mat=None, bevel=0.0, seg=2, angle=35.0, step=0.02, yfun0=None, yfun1=None):
    """loft_y with intermediate rings (linear interpolation) every `step` m, so booleans get clean topology."""
    out = []
    for (ya, sa), (yb, sb) in zip(stations[:-1], stations[1:]):
        n = max(1, int(abs(yb - ya) / step + 0.5))
        for i in range(n):
            f = i / n
            out.append((ya + (yb - ya) * f, [(pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f)
                                             for pa, pb in zip(sa, sb)]))
    out.append(stations[-1])
    return loft_y(name, out, mat, bevel, seg, angle, yfun0, yfun1)


def bm_revolve(pts_yr, cx=0.0, cz=0.0, verts=20, axis="Y"):
    """Revolve a profile [(t, r), ...] around an axis through (cx, cz) (axis 'Y': t = y).
    Rings with r ~ 0 collapse to a pole; open ends are capped."""
    bm = bmesh.new()
    rings = []
    for t, r in pts_yr:
        if r < 1e-6:
            rings.append([bm.verts.new((cx, t, cz))])
        else:
            rings.append([bm.verts.new((cx + r * math.cos(2 * math.pi * i / verts), t,
                                        cz + r * math.sin(2 * math.pi * i / verts))) for i in range(verts)])
    for a, b in zip(rings[:-1], rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for i in range(verts):
            j = (i + 1) % verts
            if len(a) == 1:
                bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    if len(rings[0]) > 1:
        bm.faces.new(list(reversed(rings[0])))
    if len(rings[-1]) > 1:
        bm.faces.new(rings[-1])
    if axis != "Y":
        raise ValueError("only Y axis supported")
    return bm


def revolve(name, pts_yr, cx=0.0, cz=0.0, mat=None, verts=20, bevel=0.0, seg=1, angle=35.0):
    return obj(name, bm_revolve(pts_yr, cx, cz, verts), mat, bevel, seg, angle)


def grooved_profile(y0, y1, r, grooves, gw=0.003, gd=0.0018, bore=None, bore_depth=0.02, front_ch=0.002):
    """(y, r) revolve profile for a grooved can from y0 (rear) to y1 (front, more negative),
    ring grooves at the given y's, optional front bore (radius) with depth."""
    pts = [(y0, 0.0), (y0, r - front_ch), (y0 - front_ch, r)]
    for g in sorted(grooves, reverse=True):
        pts += [(g + gw / 2, r), (g + gw / 2, r - gd), (g - gw / 2, r - gd), (g - gw / 2, r)]
    pts += [(y1 + front_ch, r), (y1, r - front_ch)]
    if bore:
        pts += [(y1, bore), (y1 + bore_depth, bore), (y1 + bore_depth, 0.0)]
    else:
        pts += [(y1, 0.0)]
    return pts


def bm_tube_loft(outer_rings, inner_rings):
    """Hollow loft: outer + inner rings (same count, same winding), annulus quads at both ends."""
    bm = bmesh.new()
    ov = [[bm.verts.new(Vector(p)) for p in r] for r in outer_rings]
    iv = [[bm.verts.new(Vector(p)) for p in r] for r in inner_rings]
    n = len(outer_rings[0])
    for rings, flip in ((ov, False), (iv, True)):
        for a, b in zip(rings[:-1], rings[1:]):
            for i in range(n):
                j = (i + 1) % n
                q = (a[i], a[j], b[j], b[i])
                bm.faces.new(tuple(reversed(q)) if flip else q)
    for o, ii, flip in ((ov[0], iv[0], True), (ov[-1], iv[-1], False)):
        for i in range(n):
            j = (i + 1) % n
            q = (o[i], o[j], ii[j], ii[i])
            bm.faces.new(tuple(reversed(q)) if flip else q)
    return bm


def tube_loft(name, outer_rings, inner_rings, mat=None, bevel=0.0, seg=2, angle=35.0):
    return obj(name, bm_tube_loft(outer_rings, inner_rings), mat, bevel, seg, angle)


def sweep(name, path, section, mat=None, bevel=0.0, seg=2, side=VX, closed=False, caps=True, angle=35.0,
          miter=True):
    return obj(name, bm_sweep(path, section, side, closed, caps, miter), mat, bevel, seg, angle)


def hull(name, points, mat=None, bevel=0.0, seg=2, angle=35.0):
    return obj(name, bm_hull(points), mat, bevel, seg, angle)


def sphere(name, r, center=(0, 0, 0), mat=None, seg=16, rings=8, scale=(1, 1, 1)):
    return obj(name, bm_sphere(r, seg, rings, scale, center), mat, 0.0, smooth_all=True)


def rect_sec_centered(w, h, c=0.002):
    return sec_rect(w, -h / 2, h / 2, c, c)


# ----------------------------------------------------------------------------- booleans
def cutter_obj(bms, name="__cut"):
    bm = bm_merge(bms) if isinstance(bms, (list, tuple)) else bms
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = R.link(bpy.data.objects.new(name, me))
    ob.hide_render = True
    return ob


def cut(ob, bms, op="DIFFERENCE", self_x=None):
    """Boolean (EXACT) ob with the cutter geometry (bmesh or list of bmeshes). Applied immediately;
    a pending bevel modifier stays after it. Multi-piece cutters may overlap (self intersection on)."""
    if self_x is None:
        self_x = isinstance(bms, (list, tuple)) and len(bms) > 1
    c = cutter_obj(bms)
    m = ob.modifiers.new("Bool", "BOOLEAN")
    m.operation = op
    m.object = c
    m.solver = "EXACT"
    m.use_self = self_x
    with bpy.context.temp_override(object=ob, active_object=ob):
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob],
                                   selected_editable_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(c, do_unlink=True)
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    convexify(bm)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=float(ob.get("angle", 35.0)) * D2R)
    return ob


def union(ob, bms):
    return cut(ob, bms, "UNION", self_x=False)


# ----------------------------------------------------------------------------- repeated details
def screw(name, loc, normal, r=0.0022, h=0.0014, mat=None, verts=8, slot=False):
    n = Vector(normal).normalized()
    M = Matrix.Translation(Vector(loc)) @ rot_to(VZ, n).to_4x4()
    bm = bm_cyl(r, h * 2.0, verts, r * 0.8)
    xform(bm, M)
    return obj(name, bm, mat, bevel=min(r * 0.3, 0.0007), seg=1)


def screws(prefix, locs, normal, r=0.0022, mat=None, h=0.0014, verts=8):
    return [screw(f"{prefix}{i}", p, normal, r, h, mat, verts) for i, p in enumerate(locs)]


def rail(name, y0, y1, z, width=0.021, mat=None, pitch=0.0105, tooth=0.0052, base_h=0.006, tooth_h=0.0032,
         x0=0.0, axis_M=None, tooth_bevel=True):
    """Picatinny-style rail along -Y from y0 (rear) to y1 (front), base bottom at z."""
    L = abs(y1 - y0)
    yc = (y0 + y1) / 2
    hw = width / 2.0
    # base: dovetail cross-section
    sec = [(x0 - hw * 0.72, z), (x0 + hw * 0.72, z), (x0 + hw, z + base_h * 0.45), (x0 + hw * 0.8, z + base_h),
           (x0 - hw * 0.8, z + base_h), (x0 - hw, z + base_h * 0.45)]
    bms = [bm_loft([ring_y(sec, yc + L / 2), ring_y(sec, yc - L / 2)])]
    n = int(L / pitch)
    start = yc - (n - 1) * pitch / 2
    tw = width * 0.86 / 2
    tsec = [(x0 - tw, 0.0), (x0 + tw, 0.0), (x0 + tw * 0.86, tooth_h), (x0 - tw * 0.86, tooth_h)]
    zt = z + base_h - 0.0003
    for i in range(n):
        yc_i = start + i * pitch
        bms.append(bm_loft([ring_y([(a, b + zt) for a, b in tsec], yc_i + tooth / 2),
                            ring_y([(a, b + zt) for a, b in tsec], yc_i - tooth / 2)]))
    bm = bm_merge(bms)
    if axis_M is not None:
        xform(bm, axis_M)
    ob = obj(name, bm, mat, bevel=0.0005 if tooth_bevel else 0.0, seg=1, angle=30.0)
    return ob


def slots_x(ys, z0, z1, depth, x=0.0, w=0.006, slant=0.0, round_ends=False):
    """Cutter bmeshes: slots through X (for side vents). slant: y shift of the top relative to the bottom."""
    bms = []
    for y in ys:
        pts = [(y - w / 2, z0), (y + w / 2, z0), (y + w / 2 + slant, z1), (y - w / 2 + slant, z1)]
        bms.append(bm_profile(pts, depth, x))
    return bms


# ----------------------------------------------------------------------------- grip (shared by all firearms + FP hand)
GRIP_HW_F = 0.0138   # front half-width (X)
GRIP_HW_B = 0.0152   # back half-width (X)
GRIP_HD = 0.025      # half depth along GF
GRIP_P = 2.5


def grip_uv(t_deg, h=0.05, grow=0.0):
    """Grip cross-section point (u along +X, v along GF) at angle t (0=left/+X, 90=front, 180=right, 270=back)."""
    t = t_deg * D2R
    c, s = math.cos(t), math.sin(t)
    swell = 0.0012 * max(0.0, 1.0 - abs(h - 0.06) / 0.04)
    hw = GRIP_HW_B + swell + (GRIP_HW_F - GRIP_HW_B - swell) * max(0.0, s)
    u = (hw + grow) * math.copysign(abs(c) ** (2.0 / GRIP_P), c)
    v = (GRIP_HD + grow) * math.copysign(abs(s) ** (2.0 / GRIP_P), s)
    return u, v


def grip_point(h, u, v):
    return GA * h + VX * u + GF * v


def grip_ring(h, n=20, grow=0.0, start=-90.0):
    return [grip_point(h, *grip_uv(start + 360.0 * i / n, h, grow)) for i in range(n)]


def grip_offset_contour(h, off, samples=720):
    """Dense offset contour of the grip section at height h: list of (t_deg, point3d, outward_normal3d)."""
    pts = []
    for i in range(samples):
        t = 360.0 * i / samples
        u, v = grip_uv(t, h)
        pts.append((t, u, v))
    out = []
    for i in range(samples):
        t, u, v = pts[i]
        _, u0, v0 = pts[i - 1]
        _, u1, v1 = pts[(i + 1) % samples]
        tu, tv = u1 - u0, v1 - v0
        L = math.hypot(tu, tv) or 1.0
        nu, nv = tv / L, -tu / L   # outward for CCW (t increasing counter-clockwise in u,v)
        out.append((t, grip_point(h, u + nu * off, v + nv * off), (VX * nu + GF * nv).normalized()))
    return out


def walk_contour(contour, t_start, lengths, direction=-1):
    """From angle t_start walk along the (closed) contour in `direction` (+1 ccw / -1 cw) placing joints
    at the given chord lengths. Returns list of 3D points (len(lengths)+1)."""
    n = len(contour)
    i = int(round((t_start % 360.0) / 360.0 * n)) % n
    joints = [contour[i][1].copy()]
    for L in lengths:
        k = i
        for _ in range(n):
            k = (k + direction) % n
            if (contour[k][1] - joints[-1]).length >= L:
                break
        joints.append(contour[k][1].copy())
        i = k
    return joints


def pistol_grip(name, mat, h0=-0.022, h1=GRIP_LEN, n=20, bevel=0.0025, stations=None):
    hs = stations or [h0, -0.004, 0.014, 0.034, 0.054, 0.074, 0.094, h1 - 0.006, h1]
    rings = [grip_ring(h, n) for h in hs]
    return loft(name, rings, mat, bevel=bevel, seg=2)


def grip_base(name, mat, h=GRIP_LEN, th=0.008, grow=0.0022, bevel=0.002):
    """Flared grip cap / base plate below the grip."""
    rings = [grip_ring(h - 0.0015, 20, grow * 0.3), grip_ring(h + 0.0005, 20, grow), grip_ring(h + th, 20, grow * 0.6)]
    return loft(name, rings, mat, bevel=bevel, seg=2)


def trigger(name, mat, width=0.0068):
    """Curved trigger blade whose front face passes through TRIGGER."""
    path = [(0, -0.0275, 0.004), (0, -0.0325, -0.008), (0, -0.0355, -0.019), (0, -0.0345, -0.027),
            (0, -0.0305, -0.0325)]
    sec = [(-width / 2, -0.0022), (width / 2, -0.0022), (width / 2, 0.0022), (-width / 2, 0.0022)]
    return sweep(name, path, sec, mat, bevel=0.0012, seg=2)


def trigger_guard(name, mat, y_front=-0.074, z_bot=-0.043, z_top=-0.004, width=0.0095, th=0.0055, y_back=None):
    """U-shaped guard: from the grip front strap, under the trigger, up into the receiver at y_front."""
    hb = 0.036
    pb = grip_point(hb, *grip_uv(90, hb, 0.0))   # front strap point
    yb = pb.y if y_back is None else y_back
    path = [(0, yb + 0.004, pb.z + 0.002), (0, yb - 0.006, z_bot + th / 2), (0, -0.045, z_bot + th / 2),
            (0, y_front + 0.012, z_bot + th / 2 + 0.001), (0, y_front + th / 2, z_bot + 0.012),
            (0, y_front + th / 2, z_top)]
    sec = [(-width / 2, -th / 2), (width / 2, -th / 2), (width / 2, th / 2), (-width / 2, th / 2)]
    return sweep(name, path, sec, mat, bevel=0.0016, seg=2)


# ----------------------------------------------------------------------------- assembly
class Kit:
    """Collects the parts of one asset by role; finish() joins every role into one object."""

    def __init__(self, name):
        self.name = name
        self.root = R.empty(name, size=0.1)
        self.roles = {}
        self.pivots = {}
        self.markers = {}
        self.objects = {}

    def add(self, ob, role="Body"):
        if isinstance(ob, (list, tuple)):
            for o in ob:
                self.add(o, role)
            return ob
        self.roles.setdefault(role, []).append(ob)
        return ob

    def pivot(self, role, loc):
        self.pivots[role] = Vector(loc)

    def marker(self, name, loc, rot=(0, 0, 0)):
        _free_name(name)
        e = R.empty(name, tuple(loc), rot, parent=self.root, size=0.02)
        e.name = name
        self.markers[name] = Vector(loc)
        return e

    def breakdown(self, top=25):
        rows = []
        for role, objs in self.roles.items():
            for o in objs:
                rows.append((tri_count([o]), role, o.name))
        rows.sort(reverse=True)
        print(f"  tri breakdown {self.name}: total {sum(r[0] for r in rows)}")
        for r in rows[:top]:
            print(f"    {r[0]:6d}  {r[1]:7s} {r[2]}")

    def finish(self, order=None, triangulate=True):
        if os.environ.get("RL_BREAKDOWN"):
            self.breakdown()
        for role in (order or list(self.roles.keys())):
            objs = self.roles.get(role) or []
            if not objs:
                continue
            ob = join_parts(objs, role)
            piv = self.pivots.get(role, Vector((0, 0, 0)))
            if piv.length > 0:
                ob.data.transform(Matrix.Translation(-piv))
                ob.location = piv
            R.set_parent(ob, self.root)
            if triangulate:
                fl, dr = sanitize(ob)
                if fl or dr:
                    print(f"  [sanitize] {self.name}/{role}: flipped {fl}, dropped {dr} triangles")
            self.objects[role] = ob
        return self.objects


def _free_name(name, keep=None):
    """Make sure `name` is available for an exported object (rename any other holder)."""
    other = bpy.data.objects.get(name)
    if other is not None and other is not keep:
        other.name = name + "_part"


def join_parts(objs, name):
    objs = [o for o in objs if o is not None]
    for o in objs:
        R.apply_modifiers(o)
    if len(objs) == 1:
        ob = objs[0]
    else:
        ob = objs[0]
        with bpy.context.temp_override(active_object=ob, selected_editable_objects=objs, selected_objects=objs):
            bpy.ops.object.join()
    _free_name(name, keep=ob)
    ob.name = name
    ob.data.name = name
    for k in list(ob.keys()):
        del ob[k]
    return ob


def sanitize(ob, min_area=1e-10):
    """Final mesh clean-up for export: triangulate (keeping custom normals), then trust the (harden)
    custom normals and flip every triangle whose winding disagrees with them (bad n-gons from
    boolean+bevel can triangulate inverted, which Unity would back-face cull), drop degenerate
    triangles, and rebuild the mesh with explicit per-corner normals."""
    m = ob.modifiers.new("Tri", "TRIANGULATE")
    m.quad_method = "SHORTEST_DIAGONAL"
    m.ngon_method = "CLIP"
    m.min_vertices = 4
    m.keep_custom_normals = True
    R.apply_modifiers(ob)
    me = ob.data
    nv, nl, npl = len(me.vertices), len(me.loops), len(me.polygons)
    co = [0.0] * (nv * 3)
    me.vertices.foreach_get("co", co)
    lv = [0] * nl
    me.loops.foreach_get("vertex_index", lv)
    cn = [tuple(c.vector) for c in me.corner_normals]
    ls = [0] * npl
    me.polygons.foreach_get("loop_start", ls)
    mi = [0] * npl
    me.polygons.foreach_get("material_index", mi)
    V = [Vector(co[i * 3:i * 3 + 3]) for i in range(nv)]
    faces, normals, mats = [], [], []
    flipped = dropped = 0
    for p in range(npl):
        l0 = ls[p]
        a, b, c = lv[l0], lv[l0 + 1], lv[l0 + 2]
        g = (V[b] - V[a]).cross(V[c] - V[a])
        if g.length < min_area * 2.0:
            dropped += 1
            continue
        n0, n1, n2 = Vector(cn[l0]), Vector(cn[l0 + 1]), Vector(cn[l0 + 2])
        ns = n0 + n1 + n2
        if ns.length > 1e-6 and g.dot(ns) < 0.0:
            a, c = c, a
            n0, n2 = n2, n0
            g = -g
            flipped += 1
        gn = g.normalized()
        tri_n = []
        for n in (n0, n1, n2):
            tri_n.append(tuple(n.normalized()) if n.length > 1e-6 and n.dot(gn) > -0.2 else tuple(gn))
        faces.append((a, b, c))
        normals.extend(tri_n)
        mats.append(mi[p])
    mats_list = list(me.materials)
    new = bpy.data.meshes.new(me.name)
    new.from_pydata([tuple(v) for v in V], [], faces)
    for mat in mats_list:
        new.materials.append(mat)
    new.polygons.foreach_set("material_index", mats)
    new.polygons.foreach_set("use_smooth", [True] * len(faces))
    new.update()
    new.normals_split_custom_set(normals)
    old = ob.data
    ob.data = new
    bpy.data.meshes.remove(old)
    new.name = ob.name
    return flipped, dropped


def tri_mod(ob):
    m = ob.modifiers.new("Tri", "TRIANGULATE")
    m.quad_method = "SHORTEST_DIAGONAL"
    m.ngon_method = "BEAUTY"
    m.min_vertices = 5
    m.keep_custom_normals = True
    return m


def tri_count(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in R._collect(objs):
        if o.type != "MESH":
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        ev.to_mesh_clear()
    return n


def unity_pos(v):
    """Blender -> Unity coordinates (x, y, z) = (-Bx, Bz, -By)."""
    return (round(-v.x, 4) + 0.0, round(v.z, 4) + 0.0, round(-v.y, 4) + 0.0)


# ----------------------------------------------------------------------------- export verification
def reimport_check(path, expected):
    """Import an FBX into a fresh scene; compare object names + world positions to `expected`
    ({name: Vector world pos}). Returns (ok, lines)."""
    R.reset()
    bpy.ops.import_scene.fbx(filepath=path)
    bpy.context.view_layer.update()
    got = {o.name: o.matrix_world.translation.copy() for o in bpy.context.scene.objects}
    parents = {o.name: (o.parent.name if o.parent else None) for o in bpy.context.scene.objects}
    ok = True
    lines = []
    for name, pos in expected.items():
        if name not in got:
            ok = False
            lines.append(f"  MISSING {name}")
            continue
        d = (got[name] - pos).length
        if d > 1e-3:
            ok = False
        lines.append(f"  {name:10s} parent={parents[name]!s:10s} dpos={d:.5f}")
    return ok, lines, sorted(got.keys())


# ----------------------------------------------------------------------------- rendering
def studio_lights(center, r, key=1.0):
    objs = []
    objs.append(R._area("Key", center + Vector((-2.5, -2.0, 2.5)) * r, center, 2.5 * r, 900 * r * r * key,
                        (1.0, 0.95, 0.88)))
    objs.append(R._area("Fill", center + Vector((2.5, -1.5, 1.0)) * r, center, 3.0 * r, 350 * r * r * key,
                        (0.75, 0.85, 1.0)))
    objs.append(R._area("Rim", center + Vector((0.5, 3.0, 2.0)) * r, center, 2.0 * r, 700 * r * r * key,
                        (0.6, 0.9, 1.0)))
    return objs


def render_camera(path, cam_loc, target, fov_deg=40.0, res=(1280, 800), samples=64, ortho_scale=None,
                  light_center=None, light_r=None, lights=None, transparent=False, key=1.0):
    """Render from an explicit camera. Lights: studio rig around light_center (or custom list)."""
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = samples
    scn.cycles.use_denoising = True
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.render.film_transparent = transparent
    scn.view_settings.view_transform = "AgX"
    scn.view_settings.look = "AgX - Medium High Contrast"
    if scn.world is None:
        R._world()
    temp = []
    cd = bpy.data.cameras.new("RCam")
    cam = R.link(bpy.data.objects.new("RCam", cd))
    temp.append(cam)
    if ortho_scale:
        cd.type = "ORTHO"
        cd.ortho_scale = ortho_scale
    else:
        cd.lens_unit = "FOV"
        cd.angle = fov_deg * D2R
    cd.clip_start = 0.005
    cd.clip_end = 100.0
    cam.location = Vector(cam_loc)
    R._look_at(cam, Vector(target))
    scn.camera = cam
    if lights is None:
        c = Vector(light_center if light_center is not None else target)
        temp += studio_lights(c, max(light_r or 0.5, 0.2), key)
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in temp:
        bpy.data.objects.remove(o, do_unlink=True)
    return path


# ----------------------------------------------------------------------------- FP hand helpers
def seg_frame(a, b, dorsal):
    """Frame at a: Y along a->b, Z = dorsal (orthogonalized), X = Y x Z."""
    y = (Vector(b) - Vector(a)).normalized()
    z = Vector(dorsal) - y * Vector(dorsal).dot(y)
    if z.length < 1e-6:
        z = VZ - y * VZ.dot(y)
    return frame(a, y=y, z=z.normalized())


def finger_segment(name, a, b, dorsal, w0, h0, w1=None, h1=None, mat=None, ext0=0.004, ext1=0.004,
                   bevel=0.0028, n=12, p=3.2, seg=2):
    """Rounded-box finger phalanx from joint a to joint b (sections w x h, dorsal = local +Z)."""
    w1 = w0 if w1 is None else w1
    h1 = h0 if h1 is None else h1
    a, b = Vector(a), Vector(b)
    M = seg_frame(a, b, dorsal)
    L = (b - a).length
    rings = []
    for yy, w, h in ((-ext0, w0 * 0.92, h0 * 0.9), (-ext0 + 0.002, w0, h0), (L + ext1 - 0.002, w1, h1),
                     (L + ext1, w1 * 0.9, h1 * 0.88)):
        sec = sec_super(w / 2, h / 2, n, p)
        rings.append([M @ Vector((x, yy, z)) for x, z in sec])
    return loft(name, rings, mat, bevel=bevel, seg=seg, angle=40.0)


def plate_on(name, a, b, dorsal, w, L, t, off, mat, along=0.5, bevel=0.0012, taper=0.85, lift=0.0):
    """Armor plate lying on the dorsal side of segment a->b: width w, length L, thickness t,
    centered at fraction `along`, its underside `off` above the segment axis."""
    a, b = Vector(a), Vector(b)
    M = seg_frame(a, b, dorsal)
    Lab = (b - a).length
    yc = Lab * along
    zb = off + lift
    sec_r = [(-w / 2, zb), (w / 2, zb), (w / 2 * taper, zb + t), (-w / 2 * taper, zb + t)]
    rings = []
    for yy, s in ((yc - L / 2, 0.8), (yc - L / 2 + 0.002, 1.0), (yc + L / 2 - 0.002, 1.0), (yc + L / 2, 0.8)):
        rings.append([M @ Vector((x * s, yy, z - (1 - s) * t * 0.6)) for x, z in sec_r])
    return loft(name, rings, mat, bevel=bevel, seg=1, angle=30.0)


def shell_arc(name, stations, a0, a1, n=8, mat=None, bevel=0.0015, seg=1, cx=0.0, cz=0.0):
    """Partial tube (arc a0..a1 degrees in XZ, 0=+X, 90=+Z) lofted along Y.
    stations: [(y, r_in, r_out), ...]."""
    rings = []
    for y, ri, ro in stations:
        pts = []
        for i in range(n + 1):
            t = (a0 + (a1 - a0) * i / n) * D2R
            pts.append(Vector((cx + ro * math.cos(t), y, cz + ro * math.sin(t))))
        for i in range(n, -1, -1):
            t = (a0 + (a1 - a0) * i / n) * D2R
            pts.append(Vector((cx + ri * math.cos(t), y, cz + ri * math.sin(t))))
        rings.append(pts)
    return loft(name, rings, mat, bevel=bevel, seg=seg, angle=40.0)


def aim_forearm(forearm, target):
    """Preview helper: rotate the Forearm object (pivot = its location) so +Y points at target (world)."""
    piv = world_pos(forearm)
    d = (Vector(target) - piv).normalized()
    q = VY.rotation_difference(d)
    # keep the forearm's up roughly up (roll correction around d)
    up_now = q @ VZ
    up_want = VZ - d * VZ.dot(d)
    if up_want.length > 1e-6:
        up_want.normalize()
        up_now = (up_now - d * up_now.dot(d)).normalized()
        ang = up_now.angle(up_want)
        if up_now.cross(up_want).dot(d) < 0:
            ang = -ang
        from mathutils import Quaternion
        q = Quaternion(d, ang) @ q
    parent_rot = R.world_matrix(forearm.parent).to_quaternion() if forearm.parent else None
    if parent_rot is not None:
        q = parent_rot.inverted() @ q
    forearm.rotation_mode = "QUATERNION"
    forearm.rotation_quaternion = q


def world_pos(ob):
    return R.world_matrix(ob).translation.copy()


def sheet(name, grid, t0, t1, mat=None, bevel=0.0012, seg=1, flip=False):
    """Curved plate from a grid of surface points (rows x cols): offset t0..t1 along the grid normal."""
    rows, cols = len(grid), len(grid[0])
    nrm = [[None] * cols for _ in range(rows)]
    for i in range(rows):
        for j in range(cols):
            a = grid[min(i + 1, rows - 1)][j] - grid[max(i - 1, 0)][j]
            b = grid[i][min(j + 1, cols - 1)] - grid[i][max(j - 1, 0)]
            n = a.cross(b).normalized()
            nrm[i][j] = -n if flip else n
    bm = bmesh.new()
    lo = [[bm.verts.new(grid[i][j] + nrm[i][j] * t0) for j in range(cols)] for i in range(rows)]
    hi = [[bm.verts.new(grid[i][j] + nrm[i][j] * t1) for j in range(cols)] for i in range(rows)]
    for i in range(rows - 1):
        for j in range(cols - 1):
            bm.faces.new((hi[i][j], hi[i + 1][j], hi[i + 1][j + 1], hi[i][j + 1]))
            bm.faces.new((lo[i][j], lo[i][j + 1], lo[i + 1][j + 1], lo[i + 1][j]))
    ring = [(0, j) for j in range(cols)] + [(i, cols - 1) for i in range(1, rows)] + \
           [(rows - 1, j) for j in range(cols - 2, -1, -1)] + [(i, 0) for i in range(rows - 2, 0, -1)]
    for k in range(len(ring)):
        a, b = ring[k], ring[(k + 1) % len(ring)]
        bm.faces.new((lo[a[0]][a[1]], lo[b[0]][b[1]], hi[b[0]][b[1]], hi[a[0]][a[1]]))
    return obj(name, bm, mat, bevel=bevel, seg=seg, angle=40.0)


def polyline_at(pts, u):
    """Point at parameter u in [0,1] along a polyline (by length)."""
    pts = [Vector(p) for p in pts]
    L = [0.0]
    for a, b in zip(pts[:-1], pts[1:]):
        L.append(L[-1] + (b - a).length)
    s = u * L[-1]
    for i in range(len(pts) - 1):
        if s <= L[i + 1] or i == len(pts) - 2:
            f = (s - L[i]) / max(L[i + 1] - L[i], 1e-9)
            return pts[i].lerp(pts[i + 1], min(max(f, 0.0), 1.0))
    return pts[-1]


def ring_y_tube(name, r_out, r_in, depth, center, mat, verts=20, axis="Y"):
    """Annulus (flat ring) along axis (no caps inside) - emissive rings around bores."""
    c = Vector(center)
    R = rot_to(VZ, axis_vec(axis)).to_4x4()
    rings = []
    for z, r in ((-depth / 2, r_out), (depth / 2, r_out), (depth / 2, r_in), (-depth / 2, r_in)):
        rings.append([c + (R @ Vector((r * math.cos(2 * math.pi * i / verts), r * math.sin(2 * math.pi * i / verts), z)))
                      for i in range(verts)])
    return obj(name, bm_loft(rings, cap0=False, cap1=False, closed=True), mat, 0.0, angle=40.0)


def bm_groove(r_in, r_out, depth, center, axis="Y", verts=20):
    """Closed annular solid (cutter for ring grooves around a cylinder)."""
    c = Vector(center)
    Rm = rot_to(VZ, axis_vec(axis)).to_4x4()
    rings = []
    for z, r in ((-depth / 2, r_out), (depth / 2, r_out), (depth / 2, r_in), (-depth / 2, r_in)):
        rings.append([c + (Rm @ Vector((r * math.cos(2 * math.pi * i / verts), r * math.sin(2 * math.pi * i / verts), z)))
                      for i in range(verts)])
    return bm_loft(rings, cap0=False, cap1=False, closed=True)
