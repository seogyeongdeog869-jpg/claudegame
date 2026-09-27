"""RIFTLINE character toolkit (segmented rigid androids) built on top of riftlib.

Shapes come from "generalized cylinders" (GC): a stack of superellipse cross-sections whose radii,
centre and squareness vary smoothly along the axis parameter.  From a GC we take
  * solid()  - closed body segment (suit layer),
  * shell()  - closed armour plate hugging the GC surface at an offset (outer rim bevelled),
  * band()   - closed ring around the GC (belts, cuffs, armbands).
Every piece is registered on a Builder with the joint it moves with; Builder.finalize() joins the
pieces into ONE multi-material mesh per joint, parented to the joint Empty with identity local
transform (pivot = joint), which is what the procedural animation / ragdoll code in C# expects.

Conventions follow riftlib: forward = -Y, right = -X, up = +Z, metres.
"""
import math

import numpy as np
import bpy  # noqa: F401  (import order: bpy before bmesh/mathutils)
import bmesh
from mathutils import Euler, Matrix, Vector

import riftlib as R

# ----------------------------------------------------------------------------- skeleton (SPEC section 3)
JOINTS = [
    ("Hips", None, (0.0, 0.0, 0.95)),
    ("Spine", "Hips", (0.0, 0.0, 1.05)),
    ("Chest", "Spine", (0.0, 0.0, 1.28)),
    ("Neck", "Chest", (0.0, 0.0, 1.50)),
    ("Head", "Neck", (0.0, 0.0, 1.58)),
    ("UpperArm_L", "Chest", (0.19, 0.0, 1.44)),
    ("LowerArm_L", "UpperArm_L", (0.21, 0.0, 1.16)),
    ("Hand_L", "LowerArm_L", (0.22, 0.0, 0.90)),
    ("UpperArm_R", "Chest", (-0.19, 0.0, 1.44)),
    ("LowerArm_R", "UpperArm_R", (-0.21, 0.0, 1.16)),
    ("Hand_R", "LowerArm_R", (-0.22, 0.0, 0.90)),
    ("UpperLeg_L", "Hips", (0.10, 0.0, 0.92)),
    ("LowerLeg_L", "UpperLeg_L", (0.10, 0.0, 0.50)),
    ("Foot_L", "LowerLeg_L", (0.10, 0.0, 0.08)),
    ("UpperLeg_R", "Hips", (-0.10, 0.0, 0.92)),
    ("LowerLeg_R", "UpperLeg_R", (-0.10, 0.0, 0.50)),
    ("Foot_R", "LowerLeg_R", (-0.10, 0.0, 0.08)),
]
JPOS = {n: Vector(p) for n, _, p in JOINTS}
JPARENT = {n: par for n, par, _ in JOINTS}


def side_name(base, sx):
    return base + ("_L" if sx > 0 else "_R")


def mphi(a, b, sx):
    """Angle range (degrees) authored for the LEFT side (+X); mirrored for the right side."""
    return (a, b) if sx > 0 else (180.0 - b, 180.0 - a)


# ----------------------------------------------------------------------------- profiles
def _pchip(xs, ys):
    xs = np.asarray(xs, float)
    ys = np.asarray(ys, float)
    n = len(xs)
    if n == 1:
        v = float(ys[0])
        return lambda s: np.full(np.shape(s), v)
    h = np.diff(xs)
    d = np.diff(ys) / h
    m = np.zeros(n)
    if n == 2:
        m[:] = d[0]
    else:
        for k in range(1, n - 1):
            if d[k - 1] * d[k] > 0:
                w1, w2 = 2 * h[k] + h[k - 1], h[k] + 2 * h[k - 1]
                m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k])

        def end(h0, h1, d0, d1):
            e = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1)
            if np.sign(e) != np.sign(d0):
                return 0.0
            if np.sign(d0) != np.sign(d1) and abs(e) > abs(3 * d0):
                return 3 * d0
            return e

        m[0] = end(h[0], h[1], d[0], d[1])
        m[-1] = end(h[-1], h[-2], d[-1], d[-2])

    def f(s):
        s = np.asarray(s, float)
        sc = np.clip(s, xs[0], xs[-1])
        i = np.clip(np.searchsorted(xs, sc, side="right") - 1, 0, n - 2)
        t = (sc - xs[i]) / h[i]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
                + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1])
    return f


def prof(v):
    """Profile: constant, callable, or list of (s, value) keys (monotone cubic interpolation)."""
    if callable(v):
        return v
    if np.isscalar(v):
        c = float(v)
        return lambda s: np.full(np.shape(s), c)
    keys = sorted(v)
    return _pchip([k[0] for k in keys], [k[1] for k in keys])


# ----------------------------------------------------------------------------- frames
def frame(origin=(0, 0, 0), z=(0, 0, 1), x_hint=(1, 0, 0)):
    """4x4 matrix whose local Z = z (normalised), local X as close as possible to x_hint."""
    zv = Vector(z).normalized()
    xv = Vector(x_hint)
    xv = (xv - zv * xv.dot(zv)).normalized()
    yv = zv.cross(xv)
    m = Matrix((xv, yv, zv)).transposed().to_4x4()
    m.translation = Vector(origin)
    return m


def bone_frame(p_low, p_high):
    p_low, p_high = Vector(p_low), Vector(p_high)
    return frame(p_low, p_high - p_low), (p_high - p_low).length


# frame for a GC whose axis runs along world +Y (local +Y = world -Z, i.e. phi=+90 is DOWN, -90 is UP)
def y_frame(origin):
    m = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0))).to_4x4()   # columns: X->X, Y->-Z, Z->Y
    m.translation = Vector(origin)
    return m


# frame for a GC whose axis runs along world -Y (forward): local Y = world +Z (phi=+90 is UP)
def fwd_frame(origin):
    m = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).to_4x4()   # columns: X->X, Y->Z, Z->-Y
    m.translation = Vector(origin)
    return m


# ----------------------------------------------------------------------------- generalized cylinder
class GC:
    """Superellipse cross-sections along local Z (parameter w; body w == s == local z).

    rx: half width (local X), ryf: half depth toward local -Y ("front" for torso frames), ryb: toward +Y.
    n: superellipse exponent (2 = ellipse, 3-4 = rounded box). cx/cy: section centre offsets.
    round0/round1: elliptical domes closing the bottom/top (their length along the axis).
    extra(phi, s): optional additional radius (bulges).
    """

    def __init__(self, s0, s1, rx, ryf=None, ryb=None, n=2.0, cx=0.0, cy=0.0, round0=0.0, round1=0.0,
                 frame=None, extra=None):
        self.s0, self.s1 = float(s0), float(s1)
        self.r0, self.r1 = float(round0), float(round1)
        self.b0, self.b1 = self.s0 + self.r0, self.s1 - self.r1
        self.w0 = self.b0 - self.r0 * math.pi / 2
        self.w1 = self.b1 + self.r1 * math.pi / 2
        self.frx = prof(rx)
        self.fryf = prof(ryf if ryf is not None else rx)
        self.fryb = prof(ryb if ryb is not None else (ryf if ryf is not None else rx))
        self.fn = prof(n)
        self.fcx = prof(cx)
        self.fcy = prof(cy)
        self.M = Matrix(frame) if frame is not None else Matrix.Identity(4)
        self.Rm = np.array(self.M.to_3x3())
        self.t = np.array(self.M.translation)
        self.extra = extra

    # w -> (s, dome scale)
    def _map(self, w):
        w = np.array(w, float, copy=True)
        s = w.copy()
        sc = np.ones_like(w)
        if self.r0 > 0:
            m = w < self.b0
            th = np.clip((self.b0 - w[m]) / self.r0, 0, np.pi / 2)
            s[m] = self.b0 - self.r0 * np.sin(th)
            sc[m] = np.cos(th)
        if self.r1 > 0:
            m = w > self.b1
            th = np.clip((w[m] - self.b1) / self.r1, 0, np.pi / 2)
            s[m] = self.b1 + self.r1 * np.sin(th)
            sc[m] = np.cos(th)
        return s, sc

    def radius(self, phi, sp):
        a = np.maximum(self.frx(sp), 1e-5)
        c, sn = np.cos(phi), np.sin(phi)
        b = np.maximum(np.where(sn < 0, self.fryf(sp), self.fryb(sp)), 1e-5)
        n = self.fn(sp)
        r = (np.abs(c / a) ** n + np.abs(sn / b) ** n) ** (-1.0 / n)
        if self.extra is not None:
            r = r + self.extra(phi, sp)
        return r

    def local(self, phi, w):
        phi, w = np.broadcast_arrays(np.asarray(phi, float), np.asarray(w, float))
        s, sc = self._map(w)
        sp = np.clip(s, self.b0, self.b1)
        r = self.radius(phi, sp) * sc
        x = self.fcx(sp) + r * np.cos(phi)
        y = self.fcy(sp) + r * np.sin(phi)
        return np.stack([x, y, s], axis=-1)

    def world(self, phi, w):
        return self.local(phi, w) @ self.Rm.T + self.t

    def axis_world(self, w):
        s, _ = self._map(w)
        sp = np.clip(s, self.b0, self.b1)
        loc = np.stack(np.broadcast_arrays(self.fcx(sp), self.fcy(sp), s), -1)
        return loc @ self.Rm.T + self.t

    def normal(self, phi, w, eps=2e-4):
        phi, w = np.broadcast_arrays(np.asarray(phi, float), np.asarray(w, float))
        wc = np.clip(w, self.w0 + 3 * eps, self.w1 - 3 * eps)
        dp = self.world(phi + eps, wc) - self.world(phi - eps, wc)
        dw = self.world(phi, wc + eps) - self.world(phi, wc - eps)
        nrm = np.cross(dp, dw)
        p = self.world(phi, wc)
        flip = np.sum(nrm * (p - self.axis_world(wc)), -1) < 0
        nrm[flip] *= -1
        ln = np.linalg.norm(nrm, axis=-1, keepdims=True)
        return nrm / np.maximum(ln, 1e-12)

    def w_samples(self, wa, wb, nv, dome_steps=5):
        """Samples of w in [wa, wb]: uniform in the body, uniform in angle over domes."""
        pts = []
        segs = [(wa, min(wb, self.b0), dome_steps, self.r0),
                (max(wa, self.b0), min(wb, self.b1), nv, None),
                (max(wa, self.b1), wb, dome_steps, self.r1)]
        for a, b, k, rr in segs:
            if b - a <= 1e-9:
                continue
            if rr:
                k = max(1, int(round(dome_steps * (b - a) / (rr * math.pi / 2))))
            pts.extend(np.linspace(a, b, k + 1).tolist())
        out = []
        for p in pts:
            if not out or abs(p - out[-1]) > 1e-7:
                out.append(p)
        return np.array(out)


# ----------------------------------------------------------------------------- raw mesh generators
def gc_solid(gc, nu=24, nv=8, wa=None, wb=None, dome_steps=5, phase=0.0):
    wa = gc.w0 if wa is None else wa
    wb = gc.w1 if wb is None else wb
    ws = gc.w_samples(wa, wb, nv, dome_steps)
    phis = np.linspace(0, 2 * np.pi, nu, endpoint=False) + math.radians(phase)
    verts, faces, rings = [], [], []
    for w in ws:
        pole = (gc.r0 > 0 and abs(w - gc.w0) < 1e-7) or (gc.r1 > 0 and abs(w - gc.w1) < 1e-7)
        if pole:
            p = gc.world(0.0, w)
            rings.append([len(verts)])
            verts.append(p)
        else:
            P = gc.world(phis, np.full(nu, w))
            rings.append(list(range(len(verts), len(verts) + nu)))
            verts.extend(P)
    for r0, r1 in zip(rings[:-1], rings[1:]):
        if len(r0) == 1 and len(r1) == 1:
            continue
        if len(r0) == 1:
            for i in range(nu):
                faces.append((r0[0], r1[i], r1[(i + 1) % nu]))
        elif len(r1) == 1:
            for i in range(nu):
                faces.append((r0[i], r0[(i + 1) % nu], r1[0]))
        else:
            for i in range(nu):
                faces.append((r0[i], r0[(i + 1) % nu], r1[(i + 1) % nu], r1[i]))
    if len(rings[0]) > 1:
        faces.append(tuple(reversed(rings[0])))
    if len(rings[-1]) > 1:
        faces.append(tuple(rings[-1]))
    return np.array(verts), faces


def grid_solid(O, I, periodic=False):
    """Closed solid between two (NU, NV, 3) point grids (outer, inner). Returns verts, faces, outer rim edges."""
    NU, NV = O.shape[:2]
    verts = np.concatenate([O.reshape(-1, 3), I.reshape(-1, 3)])

    def vo(i, j):
        return (i % NU) * NV + j

    def vi(i, j):
        return NU * NV + (i % NU) * NV + j

    faces, rim = [], []
    iu = NU if periodic else NU - 1
    for i in range(iu):
        for j in range(NV - 1):
            faces.append((vo(i, j), vo(i + 1, j), vo(i + 1, j + 1), vo(i, j + 1)))
            faces.append((vi(i, j), vi(i, j + 1), vi(i + 1, j + 1), vi(i + 1, j)))
    for i in range(iu):
        for j in (0, NV - 1):
            faces.append((vo(i, j), vi(i, j), vi(i + 1, j), vo(i + 1, j)))
            rim.append((vo(i, j), vo(i + 1, j)))
    if not periodic:
        for i in (0, NU - 1):
            for j in range(NV - 1):
                faces.append((vo(i, j), vo(i, j + 1), vi(i, j + 1), vi(i, j)))
                rim.append((vo(i, j), vo(i, j + 1)))
    return verts, faces, rim


def _as_fn(v):
    return v if callable(v) else (lambda t, c=float(v): np.full(np.shape(t), c))


def pillow(phi0, phi1, w0, w1, amount, base=0.0, power=0.6):
    """Offset function (phi_deg, w) -> base + amount * dome over the given (phi, w) window.
    Used for crowned plates; trims stacked on the plate reuse the same function so they sit flush."""
    def f(P, W):
        u = np.clip((P - phi0) / (phi1 - phi0), 0, 1)
        v = np.clip((W - w0) / (w1 - w0), 0, 1)
        return base + amount * (np.sin(np.pi * u) * np.sin(np.pi * v)) ** power
    return f


def _val(x, P, W):
    return x(P, W) if callable(x) else np.full(np.shape(P), float(x))


def gc_shell(gc, phi0, phi1, w0, w1, off=0.005, thick=0.012, nu=12, nv=4, crown=0.0, periodic=False):
    """Plate on gc. phi0/phi1 (deg) constants or callables of v in [0,1]; w0/w1 constants or callables of u.
    off / thick: constants or callables f(phi_deg, w) (absolute surface coordinates).
    crown: extra pillow height over the plate's own (u, v) window (only for plates nothing sits on)."""
    if periodic:
        us = np.linspace(0, 1, nu, endpoint=False)
    else:
        us = np.linspace(0, 1, nu + 1)
    vs = np.linspace(0, 1, nv + 1)
    U, V = np.meshgrid(us, vs, indexing="ij")
    f0, f1 = _as_fn(phi0), _as_fn(phi1)
    g0, g1 = _as_fn(w0), _as_fn(w1)
    PHId = f0(V) + U * (f1(V) - f0(V))
    W = g0(U) + V * (g1(U) - g0(U))
    PHI = np.radians(PHId)
    P = gc.world(PHI, W)
    N = gc.normal(PHI, W)
    if periodic:
        bump = crown * np.sin(np.pi * V)
    else:
        bump = crown * (np.sin(np.pi * U) * np.sin(np.pi * V)) ** 0.6
    o = _val(off, PHId, W)
    th = _val(thick, PHId, W)
    O = P + N * (o + th + bump)[..., None]
    I = P + N * o[..., None]
    return grid_solid(O, I, periodic)


def meridian_ridge(gc, wa, wb, height, width, phi_front=-90.0, n=16, base_off=0.0):
    """Crest running over the top of a (vertical) GC from the front meridian at wa, over the pole,
    down the back meridian to wb. Returns verts/faces of a prism (outline in the YZ plane, width along X)."""
    pf, pb = math.radians(phi_front), math.radians(phi_front + 180.0)
    top = gc.w1 - 1e-4
    wf = np.linspace(wa, top, n)
    wbk = np.linspace(top, wb, n)[1:]
    pts = [gc.world(pf, w) for w in wf] + [gc.world(pb, w) for w in wbk]
    nrm = [gc.normal(pf, min(w, gc.w1 - 2e-3)) for w in wf] + [gc.normal(pb, min(w, gc.w1 - 2e-3)) for w in wbk]
    h = np.asarray(height(np.linspace(0, 1, len(pts))) if callable(height) else np.full(len(pts), height))
    inner = [p + nn * base_off for p, nn in zip(pts, nrm)]
    outer = [p + nn * (base_off + hh) for p, nn, hh in zip(pts, nrm, h)]
    outline = [(q[1], q[2]) for q in outer] + [(q[1], q[2]) for q in inner[::-1]]
    x0 = float(np.mean([p[0] for p in pts]))
    return prism_mesh(outline, width, (x0, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))


# ----------------------------------------------------------------------------- objects
def make_obj(name, verts, faces, material, smooth_angle=35, bevel=0.0, seg=2, rim=None, harden=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = R.link(bpy.data.objects.new(name, me))
    R.assign(ob, material)
    R.smooth(ob, smooth_angle)
    if bevel > 0:
        if rim is not None:
            attr = me.attributes.get("bevel_weight_edge") or me.attributes.new("bevel_weight_edge", "FLOAT", "EDGE")
            lookup = {tuple(sorted(e.vertices)): e.index for e in me.edges}
            vals = np.zeros(len(me.edges), dtype=np.float32)
            for a, b in rim:
                idx = lookup.get((a, b) if a < b else (b, a))
                if idx is not None:
                    vals[idx] = 1.0
            attr.data.foreach_set("value", vals)
            m = ob.modifiers.new("Bevel", "BEVEL")
            m.width = bevel
            m.segments = seg
            m.limit_method = "WEIGHT"
            m.harden_normals = harden
            m.use_clamp_overlap = True
        else:
            m = ob.modifiers.new("Bevel", "BEVEL")
            m.width = bevel
            m.segments = seg
            m.limit_method = "ANGLE"
            m.angle_limit = math.radians(smooth_angle)
            m.harden_normals = harden
            m.use_clamp_overlap = True
    return ob


def bake(ob):
    """Bake object transform into mesh data (before modifiers are applied)."""
    ob.data.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix.Identity(4)
    return ob


def box_mesh(center, axes, size):
    """Cuboid verts/faces. axes: 3 unit vectors (world) for local x,y,z; size: full extents."""
    c = np.array(center, float)
    ax = [np.array(a, float) for a in axes]
    hx, hy, hz = (s / 2 for s in size)
    verts = []
    for i in (-1, 1):
        for j in (-1, 1):
            for k in (-1, 1):
                verts.append(c + ax[0] * hx * i + ax[1] * hy * j + ax[2] * hz * k)
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return np.array(verts), faces


def taper_box_mesh(center, axes, size_bottom, size_top):
    """Cuboid along local z whose x/y extents go from size_bottom (x,y) at -z to size_top (x,y) at +z."""
    c = np.array(center, float)
    ax = [np.array(a, float) for a in axes]
    hz = size_bottom[2] / 2
    verts = []
    for i in (-1, 1):
        for j in (-1, 1):
            for k in (-1, 1):
                sx, sy = (size_bottom if k < 0 else size_top)[:2]
                verts.append(c + ax[0] * sx / 2 * i + ax[1] * sy / 2 * j + ax[2] * hz * k)
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return np.array(verts), faces


def prism_mesh(pts2d, depth, origin, ax_u, ax_v, ax_d):
    """Extrude a closed 2D outline (u, v) along ax_d by depth (centred). Returns verts, faces."""
    o = np.array(origin, float)
    u, v, d = (np.array(a, float) for a in (ax_u, ax_v, ax_d))
    n = len(pts2d)
    verts = []
    for sgn in (-0.5, 0.5):
        for (a, b) in pts2d:
            verts.append(o + u * a + v * b + d * depth * sgn)
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return np.array(verts), faces


def rot_axes(euler_deg=(0, 0, 0), base=None):
    m = Euler([math.radians(a) for a in euler_deg], "XYZ").to_matrix()
    if base is not None:
        m = base @ m
    return [np.array(m.col[i]) for i in range(3)]


# ----------------------------------------------------------------------------- builder
class Builder:
    def __init__(self, agent, mats, root_name=None):
        self.agent = agent
        self.m = mats
        self.root = R.empty(root_name or ("A_" + agent), (0, 0, 0), size=0.25)
        self.J = {}
        for name, parent, pos in JOINTS:
            self.J[name] = R.empty(name, pos, parent=self.J[parent] if parent else self.root, size=0.06)
        self.parts = {n: [] for n, _, _ in JOINTS}
        self.gc = {}
        self.k = 0
        self.meshes = {}

    def _name(self, base):
        self.k += 1
        return f"{self.agent}_{base}_{self.k:03d}"

    def mat(self, role):
        return self.m[role] if isinstance(role, str) and role in self.m else role

    def add(self, joint, ob):
        assert joint in self.parts, joint
        self.parts[joint].append(ob)
        return ob

    # --- primitives -------------------------------------------------------------------------------
    def solid(self, joint, gc, role, nu=24, nv=8, smooth=40, bevel=0.0, seg=2, wa=None, wb=None,
              dome_steps=5, phase=0.0, name="solid"):
        v, f = gc_solid(gc, nu, nv, wa, wb, dome_steps, phase)
        return self.add(joint, make_obj(self._name(name), v, f, self.mat(role), smooth, bevel, seg))

    def shell(self, joint, gc, role, phi0, phi1, w0, w1, off=0.005, thick=0.012, nu=10, nv=3, crown=0.0,
              bevel=0.004, seg=1, smooth=40, periodic=False, name="plate"):
        v, f, rim = gc_shell(gc, phi0, phi1, w0, w1, off, thick, nu, nv, crown, periodic)
        return self.add(joint, make_obj(self._name(name), v, f, self.mat(role), smooth, bevel, seg, rim))

    def plate(self, joint, gc, role, phi0, phi1, w0, w1, off=0.004, thick=0.014, dome=0.006, nu=10, nv=3,
              bevel=0.004, seg=1, name="plate"):
        """Crowned plate; returns top(phi_deg, w) so trims/lines can be stacked flush on it."""
        us = np.linspace(0, 1, 17)
        p0 = float(np.min(phi0(us))) if callable(phi0) else phi0
        p1 = float(np.max(phi1(us))) if callable(phi1) else phi1
        a0 = float(np.min(w0(us))) if callable(w0) else w0
        a1 = float(np.max(w1(us))) if callable(w1) else w1
        pw = pillow(p0, p1, a0, a1, dome)

        def th(P, W):
            return thick + pw(P, W)
        self.shell(joint, gc, role, phi0, phi1, w0, w1, off, th, nu, nv, 0.0, bevel, seg, name=name)
        return lambda P, W: _val(off, P, W) + th(P, W)

    def ridge(self, joint, gc, role, wa, wb, height, width, phi_front=-90.0, n=16, base_off=0.0, bevel=0.003,
              name="ridge"):
        v, f = meridian_ridge(gc, wa, wb, height, width, phi_front, n, base_off)
        return self.add(joint, make_obj(self._name(name), v, f, self.mat(role), 35, bevel, 2))

    def band(self, joint, gc, role, w0, w1, off=0.004, thick=0.01, nu=20, nv=1, bevel=0.0, seg=1,
             crown=0.0, name="band"):
        return self.shell(joint, gc, role, 0.0, 360.0, w0, w1, off, thick, nu, nv, crown, bevel, seg,
                          periodic=True, name=name)

    def box(self, joint, role, center, size, axes=None, rot=(0, 0, 0), bevel=0.006, seg=2, smooth=35,
            name="box"):
        axes = axes if axes is not None else rot_axes(rot)
        v, f = box_mesh(center, axes, size)
        return self.add(joint, make_obj(self._name(name), v, f, self.mat(role), smooth, bevel, seg))

    def tbox(self, joint, role, center, size_bottom, size_top, axes=None, rot=(0, 0, 0), bevel=0.006,
             seg=2, name="tbox"):
        axes = axes if axes is not None else rot_axes(rot)
        v, f = taper_box_mesh(center, axes, size_bottom, size_top)
        return self.add(joint, make_obj(self._name(name), v, f, self.mat(role), 35, bevel, seg))

    def prism(self, joint, role, pts2d, depth, origin, ax_u, ax_v, ax_d, bevel=0.004, seg=2, name="prism"):
        v, f = prism_mesh(pts2d, depth, origin, ax_u, ax_v, ax_d)
        return self.add(joint, make_obj(self._name(name), v, f, self.mat(role), 35, bevel, seg))

    def ball(self, joint, role, center, r, seg=16, rings=10, scale=(1, 1, 1), name="ball"):
        ob = R.sphere(self._name(name), r, loc=center, material=self.mat(role), seg=seg, rings=rings,
                      scale=scale)
        bake(ob)
        return self.add(joint, ob)

    def cyl(self, joint, role, center, r, depth, axis=(0, 0, 1), verts=16, r2=None, bevel=0.0, seg=2,
            name="cyl"):
        q = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
        ob = R.cyl(self._name(name), r, depth, loc=center, rot=q.to_euler(), material=self.mat(role),
                   verts=verts, radius2=r2, bevel=bevel, segments=seg)
        bake(ob)
        return self.add(joint, ob)

    # --- output -----------------------------------------------------------------------------------
    def part_tris(self):
        """Per-part triangle counts (modifiers evaluated) -> {base name: tris} for budget tuning."""
        dg = bpy.context.evaluated_depsgraph_get()
        out = {}
        for joint, objs in self.parts.items():
            for o in objs:
                ev = o.evaluated_get(dg)
                me = ev.to_mesh()
                t = sum(len(p.vertices) - 2 for p in me.polygons)
                ev.to_mesh_clear()
                base = o.name.split("_")[1] if "_" in o.name else o.name
                out[base] = out.get(base, 0) + t
        return dict(sorted(out.items(), key=lambda kv: -kv[1]))

    def finalize(self):
        tris = {}
        for joint, objs in self.parts.items():
            if not objs:
                continue
            name = f"{self.agent}_{joint}"
            ob = R.join(objs, name)
            ob.data.transform(ob.matrix_basis)
            ob.matrix_basis = Matrix.Identity(4)
            ob.data.transform(Matrix.Translation(-JPOS[joint]))
            ob.parent = self.J[joint]
            ob.matrix_parent_inverse = Matrix.Identity(4)
            ob.matrix_basis = Matrix.Identity(4)
            self.meshes[joint] = ob
            tris[joint] = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        bpy.context.view_layer.update()
        return tris

    def add_uvs(self, scale=2.0):
        """Object-space box UVs on every joint mesh (written through the mesh API so custom normals stay)."""
        for ob in self.meshes.values():
            box_uv_mesh(ob.data, scale)

    def check(self):
        """Non-manifold edge count and world bounds per joint mesh."""
        out = {}
        for joint, ob in self.meshes.items():
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            nm = sum(1 for e in bm.edges if not e.is_manifold)
            bm.free()
            mw = R.world_matrix(ob)
            pts = np.array([mw @ v.co for v in ob.data.vertices])
            out[joint] = (nm, pts.min(0), pts.max(0))
        return out


def box_uv_mesh(me, scale=2.0):
    """Box-projection UVs (object space, `scale` UV units per metre) without touching normals."""
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    n_loops = len(me.loops)
    co = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    lv = np.zeros(n_loops, dtype=np.int64)
    me.loops.foreach_get("vertex_index", lv)
    pn = np.zeros(len(me.polygons) * 3)
    me.polygons.foreach_get("normal", pn)
    pn = pn.reshape(-1, 3)
    ls = np.zeros(len(me.polygons), dtype=np.int64)
    lt = np.zeros(len(me.polygons), dtype=np.int64)
    me.polygons.foreach_get("loop_start", ls)
    me.polygons.foreach_get("loop_total", lt)
    poly_of_loop = np.repeat(np.arange(len(me.polygons)), lt)
    n = pn[poly_of_loop]
    p = co[lv]
    ax = np.argmax(np.abs(n), axis=1)
    u = np.where(ax == 0, p[:, 1] * -np.sign(n[:, 0]), np.where(ax == 1, p[:, 0] * np.sign(n[:, 1]), p[:, 0]))
    v = np.where(ax == 2, p[:, 1], p[:, 2])
    uvs = np.stack([u * scale + 0.5, v * scale + 0.5], 1).reshape(-1)
    uv.data.foreach_set("uv", uvs)
    return me


# ----------------------------------------------------------------------------- posing
def set_pose(joints, pose):
    """pose: {joint: (rx, ry, rz) degrees}; others reset to zero."""
    for name, e in joints.items():
        r = pose.get(name, (0, 0, 0))
        e.rotation_euler = [math.radians(a) for a in r]
    bpy.context.view_layer.update()


# ----------------------------------------------------------------------------- rendering
def emission_for_render(accent=1.3, glow=1.6):
    """Render-time emission strengths. Cycles has no bloom and AgX pushes strong emission toward white, so
    renders use moderate strengths (accent: float or {material name: strength}); the Unity material JSON keeps
    its HDR values. Returns a restore callable."""
    saved = []
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree and "Principled BSDF" in m.node_tree.nodes:
            inp = m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
            if m.name.endswith("_Accent"):
                saved.append((inp, inp.default_value))
                inp.default_value = accent.get(m.name, 1.3) if isinstance(accent, dict) else accent
            elif m.name == "M_TeamGlow":
                saved.append((inp, inp.default_value))
                inp.default_value = glow

    def restore():
        for inp, v in saved:
            inp.default_value = v
    return restore


def _area(name, loc, target, size, energy, color, shape="RECTANGLE", size_y=None):
    l = bpy.data.lights.new(name, "AREA")
    l.shape = shape
    l.size = size
    if size_y is not None:
        l.size_y = size_y
    l.energy = energy
    l.color = color
    ob = R.link(bpy.data.objects.new(name, l))
    ob.location = Vector(loc)
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


def render_shot(path, cam_loc, target, lens=50.0, res=(512, 512), samples=96, lights=(), transparent=True,
                world_color=(0.02, 0.022, 0.03), world_strength=1.0, look="AgX - Medium High Contrast",
                exposure=0.0, shift=(0.0, 0.0), view="AgX", denoise=True):
    """Custom camera/light render (UI portraits, hero shots). lights: list of dicts for _area."""
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = samples
    scn.cycles.use_denoising = denoise
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.render.resolution_percentage = 100
    scn.render.film_transparent = transparent
    scn.render.image_settings.file_format = "PNG"
    scn.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scn.view_settings.view_transform = view
    scn.view_settings.look = look if look else "None"
    scn.view_settings.exposure = exposure
    w = bpy.data.worlds.get("ShotWorld") or bpy.data.worlds.new("ShotWorld")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*world_color, 1.0)
    bg.inputs["Strength"].default_value = world_strength
    old_world = scn.world
    scn.world = w
    temp = []
    cd = bpy.data.cameras.new("ShotCam")
    cd.lens = lens
    cd.sensor_width = 36
    cd.sensor_fit = "AUTO"
    cd.clip_start = 0.01
    cd.shift_x, cd.shift_y = shift
    cam = R.link(bpy.data.objects.new("ShotCam", cd))
    cam.location = Vector(cam_loc)
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    temp.append(cam)
    old_cam = scn.camera
    scn.camera = cam
    for i, L in enumerate(lights):
        temp.append(_area(f"ShotLight{i}", L["loc"], L.get("target", target), L.get("size", 1.0),
                          L["energy"], L.get("color", (1, 1, 1)), L.get("shape", "RECTANGLE"), L.get("size_y")))
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in temp:
        data = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if isinstance(data, bpy.types.Light):
            bpy.data.lights.remove(data)
        elif isinstance(data, bpy.types.Camera):
            bpy.data.cameras.remove(data)
    scn.camera = old_cam
    scn.world = old_world
    scn.view_settings.exposure = 0.0
    return path


def ground_plane(size=6.0, color=(0.05, 0.055, 0.065), z=0.0):
    """Dark matte floor for previews (not exported)."""
    m = bpy.data.materials.get("__Floor") or bpy.data.materials.new("__Floor")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = 0.6
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    me = bpy.data.meshes.new("__Floor")
    bm.to_mesh(me)
    bm.free()
    ob = R.link(bpy.data.objects.new("__Floor", me))
    ob.location.z = z
    ob.data.materials.append(m)
    return ob
