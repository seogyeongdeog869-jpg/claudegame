"""RIFTLINE agents: A_Jolt, A_Ember, A_Mist, A_Aegis (segmented rigid androids, group `characters`).

    python build_characters.py                          # everything: FBX, previews, UI renders, materials, verify
    python build_characters.py --agents Jolt --quick     # fast iteration: low-sample previews only
    python build_characters.py --only lineup             # just the line-up render
    python build_characters.py --only verify             # re-import the FBX files and check the joints

Every agent uses the SPEC section 3 joint Empties (zero rotation). All mesh pieces that move with a joint are
joined into ONE multi-material mesh `<Agent>_<Joint>` parented to that joint with identity local transform
(pivot = joint), so C# can rotate the joints procedurally and turn each joint mesh into a ragdoll body.
Ball-joint spheres centred on the pivots + overlapping shells keep the silhouette closed for +-90 deg bends.
"""
import argparse
import math
import os
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np
import bpy
from mathutils import Vector

import riftlib as R
import charlib as C
from charlib import GC, JPOS, side_name

AGENTS = ["Jolt", "Ember", "Mist", "Aegis"]
# scratch renders (close-ups, extreme poses) - not deliverables, kept out of the repo
WIP_DIR = os.environ.get("RIFT_WIP_DIR", os.path.join(tempfile.gettempdir(), "riftline_char_wip"))
# render-only accent emission (Cycles has no bloom; AgX keeps hue only at moderate strengths)
RENDER_ACCENT = {"Jolt": 1.5, "Ember": 2.4, "Mist": 1.6, "Aegis": 1.5}

PALETTE = {
    #          suit        armor       trim        accent
    "Jolt": ("#18203A", "#E3E7ED", "#3F4759", "#00E5FF"),
    "Ember": ("#29292D", "#B9521C", "#1E1C1C", "#FF6A1A"),
    "Mist": ("#1A1524", "#4D3C7C", "#34304A", "#A45CFF"),
    "Aegis": ("#1B2D2E", "#67723F", "#3C4C4C", "#2BFFB0"),
}

# running / aiming pose used to prove the rigid segmentation holds together (degrees, XYZ euler per joint)
POSE_TEST = {
    "Hips": (0, 0, -8),
    "Spine": (6, 0, 20),
    "Chest": (4, 0, 6),
    "Neck": (-4, 0, -10),
    "Head": (-6, 0, -12),
    "UpperArm_R": (-80, 0, 0),
    "LowerArm_R": (-60, 0, 0),
    "UpperArm_L": (-62, 0, -28),
    "LowerArm_L": (-48, 0, 0),
    "UpperLeg_L": (-40, 0, 0),
    "LowerLeg_L": (60, 0, 0),
    "Foot_L": (-12, 0, 0),
    "UpperLeg_R": (28, 0, 0),
    "LowerLeg_R": (48, 0, 0),
    "Foot_R": (18, 0, 0),
}
# extreme joint check (+-90 on the big joints) - internal validation render only
POSE_EXTREME = {
    "UpperArm_L": (-90, 0, 0), "LowerArm_L": (-90, 0, 0), "UpperArm_R": (0, 90, 0), "LowerArm_R": (-90, 0, 0),
    "UpperLeg_L": (-90, 0, 0), "LowerLeg_L": (90, 0, 0), "UpperLeg_R": (0, -45, 0), "LowerLeg_R": (90, 0, 0),
    "Spine": (0, 0, 45), "Head": (30, 0, 40), "Foot_L": (30, 0, 0),
}
# hero poses for the UI renders (camera sits at the agent's front-right, i.e. -X/-Y)
HERO_POSE = {
    "Jolt": {"Hips": (0, 3, -14), "Spine": (0, -2, -4), "Chest": (-4, -3, -6), "Neck": (0, 0, -6),
             "Head": (-4, 6, -10),
             "UpperArm_L": (-10, -18, 0), "LowerArm_L": (-40, 0, 0), "Hand_L": (0, 0, 14),
             "UpperArm_R": (10, 20, 0), "LowerArm_R": (-16, 0, 0), "Hand_R": (0, 0, -10),
             "UpperLeg_L": (-12, -9, 10), "LowerLeg_L": (16, 0, 0), "Foot_L": (-4, 9, 0),
             "UpperLeg_R": (6, 3, 0), "LowerLeg_R": (4, 0, 0), "Foot_R": (-10, -6, 0)},
    "Ember": {"Hips": (0, 0, -12), "Spine": (6, 0, -2), "Chest": (4, 0, -4), "Neck": (6, 0, -4), "Head": (8, 0, -8),
              "UpperArm_L": (-6, -24, 0), "LowerArm_L": (-30, 0, 0),
              "UpperArm_R": (-6, 24, 0), "LowerArm_R": (-30, 0, 0),
              "UpperLeg_L": (-6, -12, 6), "LowerLeg_L": (8, 0, 0), "Foot_L": (-2, 12, 0),
              "UpperLeg_R": (5, 11, -4), "LowerLeg_R": (4, 0, 0), "Foot_R": (-9, -11, 0)},
    "Mist": {"Hips": (0, -2, -12), "Spine": (0, 0, 4), "Chest": (-2, 0, -6), "Neck": (0, 0, -6), "Head": (6, 8, -10),
             "UpperArm_L": (-44, -20, 0), "LowerArm_L": (-58, 0, 0), "Hand_L": (0, 0, 40),
             "UpperArm_R": (6, 10, 0), "LowerArm_R": (-12, 0, 0),
             "UpperLeg_L": (-8, -3, 0), "LowerLeg_L": (12, 0, 0), "Foot_L": (-4, 3, 0),
             "UpperLeg_R": (4, 3, 0), "LowerLeg_R": (3, 0, 0), "Foot_R": (-7, -3, 0)},
    "Aegis": {"Hips": (0, 0, -10), "Spine": (2, 0, -6), "Chest": (-2, 0, -6), "Neck": (2, 0, -2), "Head": (2, 0, -6),
              "UpperArm_L": (-52, -12, 0), "LowerArm_L": (-72, 0, 0), "Hand_L": (0, 0, 0),
              "UpperArm_R": (0, 16, 0), "LowerArm_R": (-22, 0, 0),
              "UpperLeg_L": (-9, -12, 0), "LowerLeg_L": (10, 0, 0), "Foot_L": (-1, 12, 0),
              "UpperLeg_R": (6, 11, 0), "LowerLeg_R": (5, 0, 0), "Foot_R": (-11, -11, 0)},
}


# ============================================================================= materials
def define_materials():
    """Create ALL character materials (every agent + shared) so the JSON is always complete."""
    mats = {}
    for a in AGENTS:
        suit, armor, trim, accent = PALETTE[a]
        mats[a] = {
            "suit": R.mat(f"M_{a}_Suit", suit, metallic=0.0, roughness=0.72),
            "armor": R.mat(f"M_{a}_Armor", armor, metallic=0.25, roughness=0.36),
            "trim": R.mat(f"M_{a}_Trim", trim, metallic=0.7, roughness=0.38),
            "accent": R.mat(f"M_{a}_Accent", accent, metallic=0.0, roughness=0.5, emission=accent,
                            emission_strength=4.0),
        }
    glow = R.mat("M_TeamGlow", "#E6F6FF", metallic=0.0, roughness=0.5, emission="#E6F6FF", emission_strength=4.0)
    visor = R.mat("M_Visor", "#080B11", metallic=0.6, roughness=0.06, emission="#5FC8FF", emission_strength=0.12)
    for a in AGENTS:
        mats[a]["glow"] = glow
        mats[a]["visor"] = visor
    return mats


# ============================================================================= shared suit body
def limb_frames(sx):
    S, E, W = JPOS[side_name("UpperArm", sx)], JPOS[side_name("LowerArm", sx)], JPOS[side_name("Hand", sx)]
    fu, lu = C.bone_frame(E, S)
    ff, lf = C.bone_frame(W, E)
    return fu, lu, ff, lf


def sfx(sx):
    return "_L" if sx > 0 else "_R"


def base_body(B, P):
    """Suit layer + joint balls + hands + boots. P: proportions."""
    t = P.get("torso", 1.0)
    d = P.get("depth", 1.0)
    L = P.get("limb", 1.0)
    lg = P.get("leg", 1.0)
    g = B.gc
    # ---------------------------------------------------------------- pelvis (Hips)
    g["pelvis"] = GC(0.83, 1.11,
                     rx=[(0.875, 0.172 * t), (0.93, 0.180 * t), (0.99, 0.170 * t), (1.05, 0.152 * t), (1.11, 0.138 * t)],
                     ryf=[(0.875, 0.094 * d), (0.95, 0.102 * d), (1.11, 0.097 * d)],
                     ryb=[(0.875, 0.100 * d), (0.93, 0.114 * d), (1.01, 0.108 * d), (1.11, 0.098 * d)],
                     n=2.6, round0=0.045)
    B.solid("Hips", g["pelvis"], "suit", nu=22, nv=4, dome_steps=3, name="pelvis")
    # ---------------------------------------------------------------- abdomen (Spine)
    g["abdomen"] = GC(0.99, 1.33,
                      rx=[(0.99, 0.128 * t), (1.07, 0.122 * t), (1.17, 0.127 * t), (1.27, 0.136 * t), (1.33, 0.138 * t)],
                      ryf=[(0.99, 0.090 * d), (1.10, 0.092 * d), (1.25, 0.099 * d), (1.33, 0.100 * d)],
                      ryb=[(0.99, 0.092 * d), (1.15, 0.094 * d), (1.33, 0.098 * d)],
                      n=2.3)
    B.solid("Spine", g["abdomen"], "suit", nu=20, nv=3, name="abdomen")
    # ---------------------------------------------------------------- chest (Chest)
    g["chest"] = GC(1.20, 1.555,
                    rx=[(1.20, 0.138 * t), (1.28, 0.147 * t), (1.36, 0.155 * t), (1.43, 0.154 * t),
                        (1.48, 0.137 * t), (1.53, 0.095)],
                    ryf=[(1.20, 0.100 * d), (1.30, 0.115 * d), (1.38, 0.121 * d), (1.45, 0.110 * d), (1.53, 0.080)],
                    ryb=[(1.20, 0.100 * d), (1.30, 0.106 * d), (1.42, 0.107 * d), (1.53, 0.082)],
                    cy=[(1.20, 0.0), (1.53, 0.012)],
                    n=2.7, round1=0.025)
    B.solid("Chest", g["chest"], "suit", nu=24, nv=5, dome_steps=2, name="chest")
    # ---------------------------------------------------------------- neck (Neck)
    g["neck"] = GC(1.45, 1.66, rx=0.054, ryf=0.054, ryb=0.058, cy=0.004, n=2.2)
    B.solid("Neck", g["neck"], "suit", nu=14, nv=1, name="neck")
    B.ball("Neck", "suit", (0, 0.004, 1.50), 0.058, seg=14, rings=7, name="neckball")
    # ---------------------------------------------------------------- arms
    for sx in (1, -1):
        fu, lu, ff, lf = limb_frames(sx)
        ua, la, hd = side_name("UpperArm", sx), side_name("LowerArm", sx), side_name("Hand", sx)
        g["uarm" + sfx(sx)] = GC(-0.02, lu - 0.005,
                                 rx=[(0.02, 0.043 * L), (0.10, 0.049 * L), (0.18, 0.055 * L), (0.24, 0.058 * L)],
                                 ryf=[(0.02, 0.041 * L), (0.12, 0.048 * L), (0.24, 0.056 * L)],
                                 ryb=[(0.02, 0.043 * L), (0.12, 0.050 * L), (0.24, 0.057 * L)],
                                 n=2.2, round0=0.035, round1=0.04, frame=fu)
        B.solid(ua, g["uarm" + sfx(sx)], "suit", nu=14, nv=4, dome_steps=2, name="uarm")
        B.ball(ua, "suit", JPOS[ua], 0.063 * L, seg=16, rings=8, name="shoulder")
        g["farm" + sfx(sx)] = GC(-0.015, lf + 0.01,
                                 rx=[(0.01, 0.032 * L), (0.07, 0.036 * L), (0.16, 0.045 * L), (0.22, 0.048 * L)],
                                 ryf=[(0.01, 0.030 * L), (0.10, 0.036 * L), (0.22, 0.044 * L)],
                                 ryb=[(0.01, 0.031 * L), (0.10, 0.038 * L), (0.22, 0.046 * L)],
                                 n=2.3, round0=0.03, round1=0.035, frame=ff)
        B.solid(la, g["farm" + sfx(sx)], "suit", nu=14, nv=4, dome_steps=2, name="farm")
        B.ball(la, "trim", JPOS[la], 0.046 * L, seg=14, rings=7, name="elbow")
        B.ball(hd, "trim", JPOS[hd], 0.033 * L, seg=10, rings=5, name="wrist")
        hand(B, sx, P)
    # ---------------------------------------------------------------- legs
    for sx in (1, -1):
        x = 0.10 * sx
        ul, ll, ft = side_name("UpperLeg", sx), side_name("LowerLeg", sx), side_name("Foot", sx)
        g["thigh" + sfx(sx)] = GC(0.47, 0.945,
                                  rx=[(0.50, 0.056 * lg), (0.60, 0.064 * lg), (0.72, 0.073 * lg), (0.84, 0.079 * lg),
                                      (0.88, 0.077 * lg), (0.915, 0.068 * lg)],
                                  ryf=[(0.50, 0.058 * lg), (0.65, 0.070 * lg), (0.80, 0.079 * lg), (0.88, 0.078 * lg),
                                       (0.915, 0.068 * lg)],
                                  ryb=[(0.50, 0.057 * lg), (0.62, 0.068 * lg), (0.78, 0.080 * lg), (0.88, 0.082 * lg),
                                       (0.915, 0.070 * lg)],
                                  cx=x, n=2.2, round0=0.03, round1=0.03)
        B.solid(ul, g["thigh" + sfx(sx)], "suit", nu=16, nv=4, dome_steps=2, name="thigh")
        B.ball(ul, "suit", JPOS[ul], 0.068 * lg, seg=16, rings=8, name="hip")
        g["shin" + sfx(sx)] = GC(0.055, 0.545,
                                 rx=[(0.09, 0.038 * lg), (0.18, 0.042 * lg), (0.30, 0.050 * lg), (0.40, 0.054 * lg),
                                     (0.50, 0.055 * lg)],
                                 ryf=[(0.09, 0.041 * lg), (0.30, 0.047 * lg), (0.50, 0.052 * lg)],
                                 ryb=[(0.09, 0.042 * lg), (0.20, 0.048 * lg), (0.33, 0.065 * lg), (0.42, 0.061 * lg),
                                      (0.50, 0.053 * lg)],
                                 cx=x, n=2.2, round0=0.03, round1=0.035)
        B.solid(ll, g["shin" + sfx(sx)], "suit", nu=16, nv=5, dome_steps=2, name="shin")
        B.ball(ll, "trim", JPOS[ll], 0.057 * lg, seg=14, rings=7, name="knee")
        B.ball(ft, "trim", JPOS[ft], 0.043 * lg, seg=10, rings=5, name="ankle")
        boot(B, sx, P)


def hand(B, sx, P):
    """Rigid armoured glove: palm, 4 two-segment fingers (slightly curled), 2-segment thumb, knuckle plate."""
    j = side_name("Hand", sx)
    W = np.array(JPOS[j])
    L = P.get("hand", 1.0)
    X, Y, Z = np.array((1.0, 0, 0)), np.array((0, 1.0, 0)), np.array((0, 0, 1.0))
    palm_c = W + np.array((sx * 0.002, 0.0, -0.060 * L))
    B.tbox(j, "trim", palm_c, (0.031 * L, 0.086 * L, 0.086 * L), (0.033 * L, 0.070 * L), axes=[X, Y, Z],
           bevel=0.008, seg=2, name="palm")
    B.cyl(j, "trim", W + np.array((0, 0, -0.012)), 0.037 * L, 0.03, axis=(0, 0, 1), verts=12, bevel=0.003, seg=1,
          name="cuff")
    B.tbox(j, P.get("knuckle", "armor"), W + np.array((sx * 0.019 * L, 0.0, -0.066 * L)),
           (0.010, 0.080 * L, 0.054 * L), (0.010, 0.064 * L), axes=[X, Y, Z], bevel=0.004, seg=1, name="backplate")
    base_z = W[2] - 0.103 * L
    fingers = [(-0.031, (0.037, 0.045), 0.0185), (-0.010, (0.041, 0.049), 0.0195),
               (0.011, (0.038, 0.046), 0.0185), (0.030, (0.030, 0.039), 0.0165)]
    curls = (16, 46)
    for fy, lens, wdt in fingers:
        p = np.array((W[0] + sx * 0.003, fy * L, base_z))
        ang = 0.0
        for k, (ln, cu) in enumerate(zip(lens, curls)):
            ang += cu
            a = math.radians(ang) * sx
            dd = np.array((-math.sin(a), 0.0, -math.cos(a)))
            th = np.cross(Y, dd)
            ln *= L
            c = p + dd * ln / 2
            B.box(j, "trim", c, (0.018 * L, wdt * L, ln + 0.006), axes=[th, Y, dd], bevel=0.0045, seg=1,
                  name="finger")
            p = p + dd * ln
        if P.get("knuckle_glow"):
            kc = np.array((W[0] + sx * 0.0135 * L, fy * L, base_z - 0.012 * L))
            B.box(j, "accent", kc, (0.004, wdt * L * 0.7, 0.012 * L), axes=[X, Y, Z], bevel=0.0, name="knuckleglow")
    p = W + np.array((-sx * 0.010, -0.036 * L, -0.040 * L))
    dd = np.array((-sx * 0.30, -0.45, -0.84))
    dd /= np.linalg.norm(dd)
    for k, ln in enumerate((0.036, 0.030)):
        ln *= L
        side = np.cross(dd, X)
        side /= np.linalg.norm(side)
        th = np.cross(side, dd)
        c = p + dd * ln / 2
        B.box(j, "trim", c, (0.020 * L, 0.021 * L, ln + 0.006), axes=[th, side, dd], bevel=0.005, seg=1,
              name="thumb")
        p = p + dd * ln
        dd = dd + np.array((-sx * 0.35, 0.25, -0.2)) * 0.5
        dd /= np.linalg.norm(dd)


def boot_gc(sx, P):
    x = 0.10 * sx
    s = P.get("boot", 1.0)
    h = P.get("boot_h", 1.0)
    fr = C.fwd_frame((x, 0.075, 0.0))  # local z: forward distance from heel, local y: world up
    return GC(0.0, 0.275,
              rx=[(0.03, 0.040 * s), (0.08, 0.044 * s), (0.16, 0.049 * s), (0.225, 0.046 * s)],
              ryf=0.024,
              ryb=[(0.03, 0.070 * h), (0.07, 0.112 * h), (0.10, 0.105 * h), (0.14, 0.072), (0.19, 0.042), (0.225, 0.034)],
              cy=0.046, n=[(0.03, 2.6), (0.12, 3.0), (0.225, 2.6)], round0=0.03, round1=0.05, frame=fr)


def footprint(gc, grow=0.006, n_side=8):
    ws = np.linspace(gc.w0 + 0.004, gc.w1 - 0.004, n_side + 2)
    left, right = [], []
    for w in ws:
        pl = gc.world(0.0, w)
        pr = gc.world(math.pi, w)
        left.append((pl[0] + grow, pl[1]))
        right.append((pr[0] - grow, pr[1]))
    heel = gc.world(-math.pi / 2, gc.w0)
    toe = gc.world(-math.pi / 2, gc.w1)
    return [(heel[0], heel[1] + grow)] + left + [(toe[0], toe[1] - grow)] + right[::-1]


def boot(B, sx, P):
    j = side_name("Foot", sx)
    g = boot_gc(sx, P)
    B.gc["boot" + sfx(sx)] = g
    B.solid(j, g, P.get("boot_role", "suit"), nu=16, nv=5, dome_steps=3, name="bootupper")
    pts = footprint(g, 0.007)
    sole_h = P.get("sole", 0.026)
    B.prism(j, "trim", [(p[0], p[1]) for p in pts], sole_h, (0, 0, sole_h / 2), (1, 0, 0), (0, 1, 0), (0, 0, 1),
            bevel=0.006, seg=1, name="sole")


# ============================================================================= plate helpers
def mir(sx, phi0, phi1, w0, w1):
    """Plate outline authored for the LEFT side -> mirrored for sx=-1 (callables allowed)."""
    if sx > 0:
        return phi0, phi1, w0, w1
    f0, f1 = C._as_fn(phi0), C._as_fn(phi1)
    g0, g1 = C._as_fn(w0), C._as_fn(w1)
    return (lambda v: 180.0 - f1(v)), (lambda v: 180.0 - f0(v)), (lambda u: g0(1 - u)), (lambda u: g1(1 - u))


def tri(x):
    """Triangle wave 0..1..0 per unit period."""
    f = np.asarray(x) % 1.0
    return 1.0 - np.abs(2 * f - 1)


def vpt(u, depth, power=1.0):
    """V profile: `depth` at the centre (u=0.5) falling to 0 at the edges."""
    return depth * (1 - np.abs(2 * np.asarray(u) - 1)) ** power


def mplate(B, joint, gc, role, sx, phi0, phi1, w0, w1, **kw):
    a, b, c, d = mir(sx, phi0, phi1, w0, w1)
    return B.plate(joint, gc, role, a, b, c, d, **kw)


def mshell(B, joint, gc, role, sx, phi0, phi1, w0, w1, **kw):
    a, b, c, d = mir(sx, phi0, phi1, w0, w1)
    return B.shell(joint, gc, role, a, b, c, d, **kw)


def on(top, lift=0.0):
    """Offset function sitting on a plate's top surface."""
    return lambda P_, W_: top(P_, W_) + lift


def front_y(gc, w, phi=-90.0):
    return float(gc.world(math.radians(phi), w)[1])


# ============================================================================= shared armour pieces
def helmet_gc(scale=1.0, n_mid=2.6, top=1.826, front=1.0, back=1.0):
    s = scale
    b1 = top - 0.07
    return GC(1.568, top,
              rx=[(1.568, 0.074 * s), (1.61, 0.090 * s), (1.66, 0.099 * s), (1.72, 0.101 * s), (b1, 0.096 * s)],
              ryf=[(1.568, 0.084 * s * front), (1.62, 0.106 * s * front), (1.68, 0.114 * s * front),
                   (1.74, 0.112 * s * front), (b1, 0.105 * s * front)],
              ryb=[(1.568, 0.068 * s * back), (1.62, 0.095 * s * back), (1.69, 0.106 * s * back), (b1, 0.101 * s * back)],
              cy=[(1.568, -0.034), (1.65, -0.024), (b1, -0.016)],
              n=[(1.568, 2.3), (1.70, n_mid), (b1, 2.4)], round0=0.0, round1=0.07)


def crown(B, hg, role, face_half, face_top, bottom, bottom_back=None, thick=0.013, cap_role=None, nu=24):
    """Helmet shell: periodic top cap above `face_top` + sides/back shell leaving a face opening of
    +-face_half degrees (constant or callable of v) around the front. Outer surface offset = 0.002 + thick."""
    B.shell("Head", hg, cap_role or role, 0, 360, face_top, hg.w1 - 0.0015, off=0.002, thick=thick, nu=nu, nv=4,
            periodic=True, bevel=0.004, seg=1, name="crowncap")
    fh = C._as_fn(face_half)
    bot = bottom if bottom_back is None else (lambda u: bottom + (bottom_back - bottom) * np.sin(np.pi * u) ** 0.7)
    B.shell("Head", hg, role, lambda v: -90 + fh(v), lambda v: 270 - fh(v), bot, face_top, off=0.002, thick=thick,
            nu=nu - 2, nv=3, bevel=0.004, seg=1, name="crownside")
    return 0.002 + thick


def visor_band(B, hg, vbot, vtop, phi0, phi1, rim=0.0075, nu=18, dome=0.004, off=0.002, thick=0.007):
    """TeamGlow rim + glossy visor over the face region; returns the visor top function."""
    B.shell("Head", hg, "glow", phi0 - 4, phi1 + 4, lambda u: C._as_fn(vbot)(u) - rim,
            lambda u: C._as_fn(vtop)(u) + rim, off=off - 0.002, thick=thick - 0.001, nu=nu, nv=2, bevel=0.0,
            name="visorrim")
    return B.plate("Head", hg, "visor", phi0, phi1, vbot, vtop, off=off, thick=thick, dome=dome, nu=nu, nv=2,
                   bevel=0.002, name="visor")


def armband(B, sx, w0=0.108, w1=0.152, glow=(0.120, 0.140), off=0.001):
    ua = side_name("UpperArm", sx)
    g = B.gc["uarm" + sfx(sx)]
    B.band(ua, g, "trim", w0, w1, off=off, thick=0.005, nu=16, name="armbandtrim")
    B.band(ua, g, "glow", glow[0], glow[1], off=off + 0.003, thick=0.005, nu=16, name="armband")


def belt(B, w0=1.005, w1=1.05, thick=0.013, buckle="armor", buckle_w=0.064):
    pv = B.gc["pelvis"]
    B.band("Hips", pv, "trim", w0, w1, off=0.002, thick=thick, nu=24, bevel=0.003, name="belt")
    zc = (w0 + w1) / 2
    yf = front_y(pv, zc) - 0.002 - thick
    B.box("Hips", buckle, (0, yf - 0.004, zc), (buckle_w, 0.018, (w1 - w0) + 0.008), bevel=0.005, name="buckle")
    B.box("Hips", "accent", (0, yf - 0.0135, zc), (buckle_w * 0.55, 0.004, 0.008), bevel=0.0, name="buckleled")


def pouch(B, joint, center, size, rot=(0, 0, 0), role="trim", flap="suit"):
    B.box(joint, role, center, size, rot=rot, bevel=0.008, name="pouch")
    ax = C.rot_axes(rot)
    c = np.array(center) + ax[2] * (size[2] * 0.30) + ax[1] * (-size[1] * 0.06)
    B.box(joint, flap, c, (size[0] * 1.04, size[1] * 1.10, size[2] * 0.42), axes=ax, bevel=0.006, name="pouchflap")


def grille(B, joint, gc, top, phi0, phi1, w0, w1, bars=4, bar_role="trim", nu=4, sx=1):
    """Glowing vent: accent panel sunk in a plate + louvre bars across it."""
    mshell(B, joint, gc, "accent", sx, phi0, phi1, w0, w1, off=on(top, -0.003), thick=0.004, nu=nu, nv=1, bevel=0.0,
           name="ventglow")
    for i in range(bars):
        wb = w0 + (w1 - w0) * (i + 0.5) / bars
        mshell(B, joint, gc, bar_role, sx, phi0 - 1.5, phi1 + 1.5, wb - 0.0035, wb + 0.0035, off=on(top, -0.002),
               thick=0.0055, nu=nu, nv=1, bevel=0.0, name="ventbar")


def waist_ribs(B, z0=1.075, n=5, pitch=0.024, span=(-38, 218), role="trim"):
    """Android flex ribs around the exposed waist (Spine joint), leaving the armoured front free."""
    ab = B.gc["abdomen"]
    for k in range(n):
        w = z0 + k * pitch
        B.shell("Spine", ab, role, span[0], span[1], w, w + pitch * 0.45, off=0.0005, thick=0.0045, nu=18, nv=1,
                bevel=0.0, name="rib")


def knee_gc(sx, rx=0.057, ryf=0.070, ryb=0.05, z0=0.445, z1=0.578):
    return GC(z0, z1, rx=rx, ryf=ryf, ryb=ryb, cx=0.10 * sx, cy=-0.004, n=2.4, round0=0.03, round1=0.035)


def shoulder_gc(sx, r=0.073, ry=0.069, len0=0.08, len1=0.075, n=2.4, lift=0.006, out=0.008):
    S = JPOS[side_name("UpperArm", sx)]
    return GC(-len0, len1, rx=r, ryf=ry, ryb=ry, n=n, round0=0.035, round1=0.03,
              frame=C.y_frame(S + Vector((sx * out, 0.0, lift))))


def collar_gc(z0=1.46, z1=1.565, r0=0.094, r1=0.080, f0=0.086, f1=0.074, b0=0.098, b1=0.088):
    return GC(z0, z1, rx=[(z0, r0), (z1, r1)], ryf=[(z0, f0), (z1, f1)], ryb=[(z0, b0), (z1, b1)], cy=0.008, n=2.4)


# ============================================================================= JOLT
def jolt(B):
    """Duelist (wind/electric): slim, light white plates, navy suit, cyan, swept fin helmet + collar fins."""
    P = dict(torso=0.97, depth=0.97, limb=0.96, leg=0.97, hand=1.05, boot=1.0)
    base_body(B, P)
    g = B.gc
    ch, ab, pv = g["chest"], g["abdomen"], g["pelvis"]
    # ---------------------------------------------------------------- cuirass: angular pecs with V-neck + V stripe
    for sx in (1, -1):
        pt = mplate(B, "Chest", ch, "armor", sx, -87, -10,
                    lambda u: 1.300 + 0.040 * u, lambda u: 1.442 + 0.052 * u ** 0.7,
                    off=0.004, thick=0.017, dome=0.009, nu=10, nv=4, bevel=0.005, seg=2, name="pec")
        mshell(B, "Chest", ch, "trim", sx, -85, -22, lambda u: 1.322 + 0.036 * u, lambda u: 1.346 + 0.036 * u,
               off=on(pt, -0.0015), thick=0.0035, nu=8, nv=1, bevel=0.0, name="inlay")
        mshell(B, "Chest", ch, "glow", sx, -83.5, -23.5, lambda u: 1.328 + 0.036 * u, lambda u: 1.340 + 0.036 * u,
               off=on(pt, 0.0015), thick=0.002, nu=8, nv=1, bevel=0.0, name="stripe")
        mplate(B, "Chest", ch, "trim", sx, -10, 24, 1.255, 1.415, off=0.003, thick=0.010, dome=0.004, nu=5, nv=3,
               bevel=0.003, name="rib")
        mplate(B, "Chest", ch, "armor", sx, -62, 62, 1.478, 1.522, off=0.003, thick=0.012, dome=0.004, nu=10,
               nv=1, bevel=0.004, name="yoke")
    B.shell("Chest", ch, "trim", -95, -85, 1.285, 1.445, off=0.004, thick=0.012, nu=2, nv=3, bevel=0.003,
            name="sternum")
    B.shell("Chest", ch, "glow", -91.6, -88.4, 1.30, 1.43, off=0.016, thick=0.002, nu=1, nv=3, bevel=0.0,
            name="sternumglow")
    bp = B.plate("Chest", ch, "armor", 24, 156, lambda u: 1.27 + vpt(u, -0.02), 1.472, off=0.004, thick=0.016,
                 dome=0.008, nu=12, nv=3, bevel=0.005, seg=2, name="backplate")
    for sx in (1, -1):
        mshell(B, "Chest", ch, "accent", sx, 26, 30, 1.30, 1.45, off=on(bp, -0.001), thick=0.0025, nu=1, nv=3,
               bevel=0.0, name="backline")
    B.box("Chest", "trim", (0, 0.140, 1.37), (0.11, 0.05, 0.15), bevel=0.014, name="pack")
    B.box("Chest", "armor", (0, 0.162, 1.39), (0.084, 0.012, 0.085), bevel=0.004, name="packlid")
    for dx in (-0.026, 0.0, 0.026):
        B.box("Chest", "accent", (dx, 0.167, 1.323), (0.009, 0.006, 0.034), bevel=0.0, name="packled")
    col = collar_gc()
    B.shell("Chest", col, "trim", 0, 360, 1.47, lambda u: 1.53 + 0.028 * (0.5 + 0.5 * np.sin(2 * np.pi * u)),
            off=0.0, thick=0.014, nu=24, nv=1, bevel=0.004, periodic=True, name="collar")
    for sx in (1, -1):
        for k, (y0, hgt, ln) in enumerate(((0.012, 0.112, 0.08), (0.052, 0.085, 0.062))):
            pts = [(0.0, 0.0), (ln, 0.0), (ln * 0.80, hgt), (ln * 0.55, hgt * 0.94), (0.014, hgt * 0.34)]
            au = np.array((sx * 0.22, 1.0, 0.0))
            au /= np.linalg.norm(au)
            av = np.array((sx * 0.34, 0.0, 1.0))
            av /= np.linalg.norm(av)
            B.prism("Chest", "armor" if k == 0 else "trim", pts, 0.008,
                    (sx * (0.082 + 0.004 * k), y0 - 0.02, 1.50), au, av, np.cross(au, av), bevel=0.0025, seg=1,
                    name="collarfin")
    # ---------------------------------------------------------------- abdomen: chevron plates
    for k in range(3):
        w0 = 1.098 + 0.056 * k
        B.plate("Spine", ab, "armor" if k == 1 else "trim", -140 + 5 * k, -40 - 5 * k,
                lambda u, w0=w0: w0 - vpt(u, 0.016), lambda u, w0=w0: w0 + 0.047 - vpt(u, 0.016),
                off=0.003, thick=0.011, dome=0.003, nu=8, nv=1, bevel=0.0035, name="abplate")
    waist_ribs(B)
    # ---------------------------------------------------------------- belt + pelvis
    belt(B)
    B.plate("Hips", pv, "armor", lambda v: -122 + 16 * (1 - v), lambda v: -58 - 16 * (1 - v), 0.885, 0.995,
            off=0.004, thick=0.012, dome=0.004, nu=6, nv=2, bevel=0.004, name="groin")
    B.plate("Hips", pv, "trim", 62, 118, 0.93, 0.995, off=0.004, thick=0.010, dome=0.004, nu=5, nv=1,
            bevel=0.003, name="seatplate")
    for sx in (1, -1):
        pouch(B, "Hips", (sx * 0.118, 0.098, 1.00), (0.05, 0.036, 0.062), rot=(0, 0, -sx * 35))
    # ---------------------------------------------------------------- arms
    for sx in (1, -1):
        ua, la = side_name("UpperArm", sx), side_name("LowerArm", sx)
        uarm, farm = g["uarm" + sfx(sx)], g["farm" + sfx(sx)]
        sh = shoulder_gc(sx)
        st = mplate(B, ua, sh, "armor", sx, -128, 40, lambda u: -0.068 + 0.012 * u, lambda u: 0.058 + 0.02 * u,
                    off=0.0, thick=0.015, dome=0.006, nu=12, nv=4, bevel=0.0045, seg=2, name="shoulderpad")
        mshell(B, ua, sh, "accent", sx, -96, 18, -0.036, -0.030, off=on(st, -0.001), thick=0.0025, nu=8, nv=1,
               bevel=0.0, name="shoulderline")
        mplate(B, ua, sh, "trim", sx, -10, 62, -0.055, 0.05, off=-0.003, thick=0.011, dome=0.0, nu=5, nv=2,
               bevel=0.003, name="underlame")
        mplate(B, ua, uarm, "armor", sx, -60, 60, 0.160, lambda u: 0.215 - vpt(u, -0.01), off=0.003, thick=0.011,
               dome=0.004, nu=6, nv=1, bevel=0.0035, name="bicep")
        armband(B, sx)
        bt = mplate(B, la, farm, "armor", sx, -95, 95, 0.055, lambda u: 0.195 + vpt(u, 0.035, 1.3), off=0.003,
                    thick=0.012, dome=0.006, nu=10, nv=3, bevel=0.004, name="bracer")
        mshell(B, la, farm, "accent", sx, lambda v: -3 + 12 * tri(v * 2.5), lambda v: 3 + 12 * tri(v * 2.5),
               0.075, 0.20, off=on(bt, -0.001), thick=0.0025, nu=1, nv=10, bevel=0.0, name="bracerbolt")
        B.ball(la, "trim", JPOS[la] + Vector((sx * 0.004, 0.026, 0.0)), 0.034, seg=10, rings=5,
               scale=(0.9, 0.7, 1.15), name="elbowpad")
    # ---------------------------------------------------------------- legs
    for sx in (1, -1):
        ul, ll, ft = side_name("UpperLeg", sx), side_name("LowerLeg", sx), side_name("Foot", sx)
        th, sh = g["thigh" + sfx(sx)], g["shin" + sfx(sx)]
        tp = mplate(B, ul, th, "armor", sx, lambda v: -125 + 38 * (1 - v) ** 1.5, lambda v: 12 - 38 * (1 - v) ** 1.5,
                    lambda u: 0.655 - vpt(u, 0.05, 1.2), 0.86, off=0.004, thick=0.013, dome=0.006, nu=10, nv=4,
                    bevel=0.004, name="thighplate")
        mshell(B, ul, th, "accent", sx, -58, -52, 0.66, 0.83, off=on(tp, -0.001), thick=0.0025,
               nu=1, nv=3, bevel=0.0, name="thighline")
        B.band(ul, th, "trim", 0.575, 0.595, off=0.001, thick=0.007, nu=14, name="thighstrap")
        kn = knee_gc(sx)
        kp = B.plate(ll, kn, "armor", -152, -28, kn.w0 + 0.012, kn.w1 - 0.012, off=0.001, thick=0.012, dome=0.007,
                     nu=10, nv=4, bevel=0.004, name="kneeguard")
        B.shell(ll, kn, "accent", -95, -85, 0.50, 0.512, off=on(kp, -0.001), thick=0.0025, nu=2, nv=1, bevel=0.0,
                name="kneeled")
        st = B.plate(ll, sh, "armor", lambda v: -166 + 30 * (1 - v), lambda v: -14 - 30 * (1 - v), 0.155,
                     lambda u: 0.40 + vpt(u, 0.035, 1.4), off=0.004, thick=0.013, dome=0.006, nu=12, nv=4,
                     bevel=0.004, name="shinguard")
        B.shell(ll, sh, "accent", lambda v: -93 + 8 * tri(v * 3), lambda v: -87 + 8 * tri(v * 3), 0.19, 0.39,
                off=on(st, -0.001), thick=0.0025, nu=1, nv=12, bevel=0.0, name="shinbolt")
        bg = g["boot" + sfx(sx)]
        B.plate(ft, bg, "armor", 25, 155, 0.172, bg.w1 - 0.014, off=0.002, thick=0.008, dome=0.003, nu=6, nv=3,
                bevel=0.003, name="toecap")
        B.plate(ft, bg, "trim", -8, 188, bg.w0 + 0.004, 0.05, off=0.002, thick=0.008, dome=0.0, nu=10, nv=2,
                bevel=0.003, name="heelcap")
        B.band(ft, bg, "trim", 0.088, 0.108, off=0.002, thick=0.006, nu=16, name="strap")
        mplate(B, ft, bg, "armor", sx, -40, 40, 0.045, 0.085, off=0.002, thick=0.007, dome=0.002, nu=4, nv=1,
               bevel=0.002, name="anklepad")
    B.box("UpperLeg_R", "trim", (-0.182, -0.005, 0.715), (0.032, 0.075, 0.12), bevel=0.01, name="holster")
    B.box("UpperLeg_R", "accent", (-0.199, -0.005, 0.74), (0.004, 0.04, 0.008), bevel=0.0, name="holsterled")
    # ---------------------------------------------------------------- helmet
    hg = helmet_gc()
    B.gc["helmet"] = hg
    B.solid("Head", hg, "trim", nu=24, nv=5, dome_steps=4, name="helmetbase")
    ct = crown(B, hg, "armor", face_half=lambda v: 30 + 14 * v, face_top=1.752, bottom=1.612, bottom_back=1.572)
    vis = visor_band(B, hg, lambda u: 1.680 - vpt(u, 0.036, 1.3), lambda u: 1.748 - vpt(u, 0.030, 1.3), -142, -38)
    for sx in (1, -1):
        mshell(B, "Head", hg, "accent", sx, lambda v: -84 + 3 * v, lambda v: -54 + 3 * v,
               lambda u: 1.690 + 0.032 * u, lambda u: 1.701 + 0.032 * u, off=on(vis, -0.001), thick=0.002,
               nu=5, nv=1, bevel=0.0, name="eye")
    fp = B.plate("Head", hg, "armor", -128, -52, 1.574, lambda u: 1.632 - vpt(u, 0.012), off=0.002, thick=0.009,
                 dome=0.004, nu=8, nv=2, bevel=0.003, name="mouthguard")
    for k in range(2):
        B.shell("Head", hg, "trim", -106, -74, 1.592 + 0.012 * k, 1.598 + 0.012 * k, off=on(fp, -0.001),
                thick=0.002, nu=4, nv=1, bevel=0.0, name="vent")
    B.ridge("Head", hg, "trim", 1.756, 1.64, lambda t: 0.010 + 0.007 * np.sin(np.pi * t), 0.022, n=10,
            base_off=ct - 0.002, bevel=0.003, name="crest")
    B.ridge("Head", hg, "accent", 1.764, 1.70, 0.0133, 0.006, n=10, base_off=ct - 0.002, bevel=0.0, name="crestline")
    for sx in (1, -1):
        for k, (dz, ln, sc) in enumerate(((0.0, 0.74, 0.95), (-0.036, 0.60, 0.74))):
            pts = [(-0.040, -0.014), (0.03, -0.004), (0.205 * ln, 0.090 * sc), (0.165 * ln, 0.100 * sc),
                   (0.12 * ln, 0.082 * sc), (0.075 * ln, 0.090 * sc), (0.0, 0.036)]
            au = np.array((sx * 0.30, 1.0, 0.0))
            au /= np.linalg.norm(au)
            av = np.array((0.0, 0.0, 1.0))
            B.prism("Head", "armor" if k == 0 else "trim", pts, 0.011,
                    (sx * (0.114 - 0.004 * k), -0.035, 1.716 + dz), au, av, np.cross(au, av), bevel=0.003, seg=1,
                    name="fin")
        B.cyl("Head", "trim", (sx * 0.118, -0.012, 1.690), 0.029, 0.014, axis=(1, 0, 0), verts=14, bevel=0.003,
              seg=1, name="ear")
        B.cyl("Head", "accent", (sx * 0.1255, -0.012, 1.690), 0.012, 0.004, axis=(1, 0, 0), verts=12, name="earled")


# ============================================================================= EMBER
def ember(B):
    """Duelist (fire): bulky, charcoal suit, burnt-orange plates, glowing shoulder vents, crest helmet."""
    P = dict(torso=1.06, depth=1.06, limb=1.08, leg=1.05, hand=1.12, boot=1.08, boot_h=1.05, sole=0.030,
             knuckle="armor", knuckle_glow=True)
    base_body(B, P)
    g = B.gc
    ch, ab, pv = g["chest"], g["abdomen"], g["pelvis"]
    # ---------------------------------------------------------------- heavy chest plate + heat core
    cp = B.plate("Chest", ch, "armor", -168, -12, lambda u: 1.265 - vpt(u, 0.022),
                 lambda u: 1.482 - vpt(u, 0.042, 1.6), off=0.004, thick=0.022, dome=0.012, nu=14, nv=4,
                 bevel=0.006, seg=2, name="chestplate")
    grille(B, "Chest", ch, cp, -103, -77, 1.315, 1.385, bars=4, nu=4)
    B.shell("Chest", ch, "glow", -150, -30, lambda u: 1.418 - vpt(u, 0.028, 1.6), lambda u: 1.429 - vpt(u, 0.028, 1.6),
            off=on(cp, -0.001), thick=0.0025, nu=14, nv=1, bevel=0.0, name="stripe")
    for sx in (1, -1):
        mplate(B, "Chest", ch, "trim", sx, -12, 28, 1.25, 1.44, off=0.003, thick=0.013, dome=0.004, nu=5, nv=3,
               bevel=0.004, name="rib")
        mplate(B, "Chest", ch, "armor", sx, -66, 66, 1.482, 1.528, off=0.003, thick=0.014, dome=0.004, nu=10,
               nv=1, bevel=0.004, name="yoke")
    bp = B.plate("Chest", ch, "armor", 28, 152, 1.255, 1.485, off=0.004, thick=0.020, dome=0.010, nu=12, nv=3,
                 bevel=0.006, seg=2, name="backplate")
    B.shell("Chest", ch, "glow", 40, 140, 1.44, 1.451, off=on(bp, -0.001), thick=0.0025, nu=10, nv=1, bevel=0.0,
            name="backstripe")
    B.box("Chest", "trim", (0, 0.165, 1.365), (0.15, 0.05, 0.17), bevel=0.016, seg=2, name="heatsink")
    B.box("Chest", "accent", (0, 0.191, 1.365), (0.11, 0.006, 0.13), bevel=0.0, name="heatcore")
    for k in range(5):
        B.box("Chest", "trim", (-0.044 + 0.022 * k, 0.197, 1.365), (0.008, 0.022, 0.15), bevel=0.002, seg=1,
              name="heatfin")
    col = collar_gc(r0=0.100, r1=0.086, f0=0.092, f1=0.080, b0=0.104, b1=0.094)
    B.band("Chest", col, "trim", 1.47, 1.545, off=0.0, thick=0.018, nu=22, bevel=0.004, name="collar")
    # ---------------------------------------------------------------- abdomen
    B.plate("Spine", ab, "trim", -152, -28, 1.10, 1.162, off=0.003, thick=0.013, dome=0.004, nu=10, nv=1,
            bevel=0.004, name="abplate")
    B.plate("Spine", ab, "armor", -148, -32, 1.170, 1.232, off=0.003, thick=0.014, dome=0.004, nu=10, nv=1,
            bevel=0.004, name="abplate")
    for sx in (1, -1):
        mplate(B, "Spine", ab, "trim", sx, -20, 60, 1.10, 1.22, off=0.003, thick=0.010, dome=0.003, nu=6, nv=2,
               bevel=0.003, name="flank")
    # ---------------------------------------------------------------- belt, tassets
    belt(B, 1.0, 1.056, thick=0.016, buckle="armor", buckle_w=0.07)
    for sx in (1, -1):
        tt = mplate(B, "Hips", pv, "armor", sx, lambda v: -40 + 8 * v, lambda v: 40 - 6 * v,
                    lambda u: 0.875 - vpt(u, 0.02), 0.994, off=0.008, thick=0.015, dome=0.006, nu=8, nv=2,
                    bevel=0.004, name="tasset")
        mshell(B, "Hips", pv, "accent", sx, -26, 26, 0.905, 0.912, off=on(tt, -0.001), thick=0.0025, nu=6, nv=1,
               bevel=0.0, name="tassetline")
        pouch(B, "Hips", (sx * 0.10, 0.118, 1.005), (0.06, 0.04, 0.065), rot=(0, 0, -sx * 25))
    B.plate("Hips", pv, "trim", lambda v: -118 + 14 * (1 - v), lambda v: -62 - 14 * (1 - v), 0.88, 0.994, off=0.004,
            thick=0.013, dome=0.004, nu=6, nv=2, bevel=0.004, name="groin")
    # ---------------------------------------------------------------- pauldrons with glowing vents
    for sx in (1, -1):
        ua, la = side_name("UpperArm", sx), side_name("LowerArm", sx)
        uarm, farm = g["uarm" + sfx(sx)], g["farm" + sfx(sx)]
        S = JPOS[ua]
        pg = GC(-0.094, 0.090, rx=0.092, ryf=0.070, ryb=0.036, n=2.4, round0=0.048, round1=0.048,
                frame=C.y_frame(S + Vector((sx * 0.034, 0.0, 0.030))))
        B.solid(ua, pg, "armor", nu=20, nv=3, dome_steps=3, name="pauldron")
        # glowing cooling louvres wrapping over the shoulder (visible from front and side)
        for k, wc in enumerate((-0.042, -0.006, 0.030)):
            mshell(B, ua, pg, "accent", sx, -128, -2, wc - 0.0085, wc + 0.0085, off=-0.002, thick=0.0045, nu=10,
                   nv=1, bevel=0.0, name="ventglow")
        for wc in (-0.066, -0.024, 0.012, 0.048):
            mshell(B, ua, pg, "trim", sx, -132, 2, wc - 0.0055, wc + 0.0055, off=-0.002, thick=0.0095, nu=10, nv=1,
                   bevel=0.002, name="ventrim")
        mplate(B, ua, pg, "trim", sx, 8, 62, -0.08, 0.076, off=0.001, thick=0.012, dome=0.003, nu=5, nv=2,
               bevel=0.004, name="pauldronrim")
        mplate(B, ua, uarm, "trim", sx, -80, 80, 0.198, 0.248, off=0.012, thick=0.012, dome=0.004, nu=8, nv=1,
               bevel=0.004, name="lame")
        mplate(B, ua, uarm, "armor", sx, -70, 70, 0.150, lambda u: 0.212 - vpt(u, -0.012), off=0.003, thick=0.014,
               dome=0.005, nu=7, nv=1, bevel=0.004, name="bicep")
        armband(B, sx, 0.095, 0.142, (0.108, 0.128))
        gt = mplate(B, la, farm, "armor", sx, -150, 150, 0.035, lambda u: 0.200 + vpt(u, 0.03, 1.2), off=0.004,
                    thick=0.018, dome=0.006, nu=14, nv=3, bevel=0.005, seg=2, name="gauntlet")
        for k in range(3):
            mshell(B, la, farm, "accent", sx, -24, 24, 0.075 + 0.032 * k, 0.086 + 0.032 * k, off=on(gt, -0.003),
                   thick=0.004, nu=4, nv=1, bevel=0.0, name="gauntvent")
        B.band(la, farm, "trim", 0.02, 0.045, off=0.003, thick=0.012, nu=14, bevel=0.003, name="wristring")
        B.ball(la, "armor", JPOS[la] + Vector((sx * 0.006, 0.030, 0.004)), 0.04, seg=10, rings=5,
               scale=(0.95, 0.72, 1.15), name="elbowpad")
    # ---------------------------------------------------------------- legs
    for sx in (1, -1):
        ul, ll, ft = side_name("UpperLeg", sx), side_name("LowerLeg", sx), side_name("Foot", sx)
        th, sh = g["thigh" + sfx(sx)], g["shin" + sfx(sx)]
        tp = mplate(B, ul, th, "trim", sx, -150, 30, lambda u: 0.640 - vpt(u, 0.03), 0.872, off=0.005,
                    thick=0.016, dome=0.008, nu=12, nv=3, bevel=0.005, seg=2, name="thighplate")
        mshell(B, ul, th, "armor", sx, -60, 30, 0.74, 0.862, off=on(tp, -0.002), thick=0.007, nu=8, nv=2,
               bevel=0.003, name="thighside")
        mshell(B, ul, th, "accent", sx, -40, -20, 0.765, 0.84, off=on(tp, -0.001), thick=0.0025, nu=2, nv=2,
               bevel=0.0, name="thighvent")
        kn = knee_gc(sx, rx=0.062, ryf=0.076, ryb=0.054)
        B.plate(ll, kn, "armor", -158, -22, kn.w0 + 0.008, kn.w1 - 0.008, off=0.001, thick=0.016, dome=0.008, nu=10,
                nv=4, bevel=0.005, name="kneepad")
        st = B.plate(ll, sh, "trim", lambda v: -170 + 26 * (1 - v), lambda v: -10 - 26 * (1 - v), 0.15,
                     lambda u: 0.418 + vpt(u, 0.028), off=0.005, thick=0.016, dome=0.007, nu=12, nv=4,
                     bevel=0.005, name="shinguard")
        for k in range(2):
            B.shell(ll, sh, "accent", -100, -80, 0.21 + 0.035 * k, 0.222 + 0.035 * k, off=on(st, -0.002),
                    thick=0.003, nu=3, nv=1, bevel=0.0, name="shinvent")
        bg = g["boot" + sfx(sx)]
        B.plate(ft, bg, "armor", -5, 185, 0.160, bg.w1 - 0.010, off=0.002, thick=0.010, dome=0.003, nu=10, nv=3,
                bevel=0.003, name="toecap")
        B.plate(ft, bg, "armor", -8, 188, bg.w0 + 0.004, 0.058, off=0.002, thick=0.010, dome=0.0, nu=10, nv=2,
                bevel=0.003, name="heelcap")
        B.shell(ft, bg, "accent", 60, 120, 0.015, 0.04, off=0.0125, thick=0.002, nu=3, nv=1, bevel=0.0,
                name="heelglow")
        B.band(ft, bg, "trim", 0.085, 0.112, off=0.002, thick=0.008, nu=16, bevel=0.002, name="strap")
    # ---------------------------------------------------------------- helmet with flame crest
    hg = helmet_gc(scale=1.02, n_mid=2.8)
    B.gc["helmet"] = hg
    B.solid("Head", hg, "trim", nu=24, nv=5, dome_steps=4, name="helmetbase")
    ct = crown(B, hg, "armor", face_half=34, face_top=1.738, bottom=1.64, bottom_back=1.568, thick=0.014)
    vis = visor_band(B, hg, lambda u: 1.690 - vpt(u, 0.010), lambda u: 1.724 - vpt(u, 0.012), -132, -48, nu=14)
    B.shell("Head", hg, "accent", -120, -60, lambda u: 1.700 - vpt(u, 0.010), lambda u: 1.708 - vpt(u, 0.011),
            off=on(vis, -0.001), thick=0.002, nu=8, nv=1, bevel=0.0, name="eyeslit")
    jaw = B.plate("Head", hg, "trim", -140, -40, 1.572, lambda u: 1.672 - vpt(u, 0.008), off=0.004, thick=0.014,
                  dome=0.010, nu=10, nv=2, bevel=0.004, name="jaw")
    for sx in (1, -1):
        for k in range(3):
            mshell(B, "Head", hg, "accent", sx, -64, -48, 1.592 + 0.016 * k, 1.599 + 0.016 * k,
                   off=on(jaw, -0.002), thick=0.003, nu=2, nv=1, bevel=0.0, name="jawvent")
    for sx in (1, -1):
        c = np.array((sx * 0.058, -0.118, 1.608))
        ax = np.array((sx * 0.55, -0.83, -0.1))
        B.cyl("Head", "trim", c, 0.021, 0.034, axis=ax, verts=12, bevel=0.003, seg=1, name="respirator")
        B.cyl("Head", "accent", c + ax / np.linalg.norm(ax) * 0.0175, 0.013, 0.004, axis=ax, verts=12, name="respglow")
    crest_h = lambda t: 0.010 + 0.024 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) ** 0.7 + 0.007 * tri(t * 4.5)
    B.ridge("Head", hg, "armor", 1.742, 1.60, crest_h, 0.026, n=16, base_off=ct - 0.002, bevel=0.004, name="crest")
    B.ridge("Head", hg, "accent", 1.748, 1.62, lambda t: crest_h(t) + 0.004, 0.008, n=16, base_off=ct - 0.002,
            bevel=0.0, name="crestglow")
    for sx in (1, -1):
        B.cyl("Head", "trim", (sx * 0.121, -0.004, 1.672), 0.034, 0.018, axis=(1, 0, 0), verts=14, bevel=0.004,
              seg=1, name="ear")
        for k in range(3):
            B.box("Head", "accent", (sx * 0.1305, -0.004, 1.660 + 0.012 * k), (0.004, 0.036, 0.005), bevel=0.0,
                  name="earvent")


# ============================================================================= MIST
def mist(B):
    """Controller (smoke/void): tall and slim, hood plates over the helmet, long rigid coat panels on the
    UpperLeg joints, dark violet with #A45CFF accents."""
    P = dict(torso=0.95, depth=0.95, limb=0.93, leg=0.95, hand=0.98, boot=0.97, boot_h=1.1, knuckle="trim")
    base_body(B, P)
    g = B.gc
    ch, ab, pv = g["chest"], g["abdomen"], g["pelvis"]
    # ---------------------------------------------------------------- asymmetric chest plate with diagonal edge
    def diag(u):  # lower edge: high on the agent's right (-X, u=0) down to the left ribs
        return 1.395 - 0.125 * u
    cp = B.plate("Chest", ch, "armor", -168, -14, diag, lambda u: 1.470 - vpt(u, 0.035, 1.5), off=0.004, thick=0.015,
                 dome=0.007, nu=14, nv=4, bevel=0.005, seg=2, name="chestplate")
    B.shell("Chest", ch, "glow", -160, -22, lambda u: diag(u) + 0.013, lambda u: diag(u) + 0.024,
            off=on(cp, -0.001), thick=0.0025, nu=14, nv=1, bevel=0.0, name="stripe")
    B.shell("Chest", ch, "trim", -162, -20, lambda u: diag(u) - 0.030, lambda u: diag(u) - 0.004, off=0.003,
            thick=0.009, nu=14, nv=1, bevel=0.003, name="sash")
    for sx in (1, -1):
        mplate(B, "Chest", ch, "trim", sx, -14, 26, 1.255, 1.42, off=0.003, thick=0.009, dome=0.003, nu=5, nv=3,
               bevel=0.003, name="rib")
    bp = B.plate("Chest", ch, "armor", 24, 156, 1.25, 1.475, off=0.004, thick=0.014, dome=0.007, nu=12, nv=3,
                 bevel=0.005, name="backplate")
    B.shell("Chest", ch, "accent", 87, 93, 1.27, 1.46, off=on(bp, -0.001), thick=0.0025, nu=1, nv=3, bevel=0.0,
            name="spineline")
    col = collar_gc(z0=1.455, z1=1.60, r0=0.098, r1=0.090, f0=0.088, f1=0.084, b0=0.104, b1=0.104)
    B.shell("Chest", col, "armor", 0, 360, 1.462, lambda u: 1.535 + 0.050 * (0.5 + 0.5 * np.sin(2 * np.pi * u)) ** 1.5,
            off=0.0, thick=0.012, nu=24, nv=2, bevel=0.004, periodic=True, name="cowl")
    # ---------------------------------------------------------------- abdomen, belt
    for k in range(2):
        B.plate("Spine", ab, "trim", -132, -48, 1.12 + 0.06 * k, 1.168 + 0.06 * k, off=0.003, thick=0.009, dome=0.003,
                nu=8, nv=1, bevel=0.003, name="abplate")
    waist_ribs(B, z0=1.07, n=6, pitch=0.022, span=(-44, 224))
    belt(B, 1.0, 1.045, thick=0.012, buckle="trim", buckle_w=0.05)
    B.plate("Hips", pv, "armor", lambda v: -118 + 14 * (1 - v), lambda v: -62 - 14 * (1 - v), 0.89, 0.99, off=0.004,
            thick=0.011, dome=0.004, nu=6, nv=2, bevel=0.004, name="groin")
    # ---------------------------------------------------------------- coat panels (swing with the thighs)
    coat = GC(0.50, 1.06, rx=[(0.52, 0.212), (0.70, 0.204), (0.88, 0.192), (1.06, 0.170)],
              ryf=[(0.52, 0.150), (0.80, 0.130), (1.06, 0.112)],
              ryb=[(0.52, 0.195), (0.70, 0.172), (0.88, 0.150), (1.06, 0.123)], cy=0.004, n=2.3)
    for sx in (1, -1):
        ul = side_name("UpperLeg", sx)
        side_top = mplate(B, ul, coat, "armor", sx, -32, 38, lambda u: 0.545 + 0.02 * u, 1.035, off=0.0, thick=0.010,
                          dome=0.004, nu=8, nv=5, bevel=0.004, name="coatside")
        mshell(B, ul, coat, "accent", sx, -30, 36, lambda u: 0.556 + 0.02 * u, lambda u: 0.563 + 0.02 * u,
               off=on(side_top, -0.001), thick=0.0025, nu=8, nv=1, bevel=0.0, name="coatline")
        back_top = mplate(B, ul, coat, "suit", sx, 44, 87.5, lambda u: 0.575 - 0.045 * u, 1.035, off=0.0,
                          thick=0.010, dome=0.004, nu=6, nv=5, bevel=0.004, name="coatback")
        mshell(B, ul, coat, "trim", sx, 44, 87.5, lambda u: 0.575 - 0.045 * u, lambda u: 0.600 - 0.045 * u,
               off=on(back_top, -0.002), thick=0.005, nu=6, nv=1, bevel=0.0, name="coathem")
        mshell(B, ul, coat, "accent", sx, 45, 86.5, lambda u: 0.586 - 0.045 * u, lambda u: 0.592 - 0.045 * u,
               off=on(back_top, 0.0025), thick=0.002, nu=6, nv=1, bevel=0.0, name="coatglow")
    # ---------------------------------------------------------------- arms (asymmetric: layered left pauldron)
    for sx in (1, -1):
        ua, la = side_name("UpperArm", sx), side_name("LowerArm", sx)
        uarm, farm = g["uarm" + sfx(sx)], g["farm" + sfx(sx)]
        if sx > 0:
            sh = shoulder_gc(sx, r=0.078, ry=0.074, len0=0.085, len1=0.085, n=2.3, lift=0.012, out=0.010)
            pl = None
            for k, (a0, a1, off, th) in enumerate(((-150, 30, 0.0, 0.013), (-120, 6, 0.016, 0.012),
                                                   (-92, -20, 0.031, 0.010))):
                pl = mplate(B, ua, sh, "armor" if k != 1 else "trim", sx, a0, a1, -0.078 + 0.012 * k,
                            0.078 - 0.008 * k, off=off, thick=th, dome=0.004, nu=10 - 2 * k, nv=3, bevel=0.004,
                            name="pauldron")
            mshell(B, ua, sh, "accent", sx, -92, -20, -0.004, 0.004, off=on(pl, -0.001), thick=0.0025, nu=6, nv=1,
                   bevel=0.0, name="pauldronline")
        else:
            sh = shoulder_gc(sx, r=0.070, ry=0.066)
            mplate(B, ua, sh, "armor", sx, -130, 30, -0.062, 0.06, off=0.0, thick=0.012, dome=0.005, nu=10, nv=3,
                   bevel=0.004, name="shouldercap")
        armband(B, sx, 0.11, 0.15, (0.121, 0.139))
        bt = mplate(B, la, farm, "armor", sx, -110, 110, 0.05, lambda u: 0.21 + vpt(u, 0.025), off=0.003, thick=0.011,
                    dome=0.005, nu=10, nv=3, bevel=0.004, name="bracer")
        for k in range(3):
            mshell(B, la, farm, "accent", sx, -10, 10, 0.08 + 0.04 * k, 0.086 + 0.04 * k, off=on(bt, -0.001),
                   thick=0.0025, nu=2, nv=1, bevel=0.0, name="bracerdot")
        B.ball(la, "trim", JPOS[la] + Vector((sx * 0.004, 0.024, 0.0)), 0.032, seg=10, rings=5,
               scale=(0.9, 0.7, 1.1), name="elbowpad")
    # ---------------------------------------------------------------- legs: tall greaves
    for sx in (1, -1):
        ul, ll, ft = side_name("UpperLeg", sx), side_name("LowerLeg", sx), side_name("Foot", sx)
        th, sh = g["thigh" + sfx(sx)], g["shin" + sfx(sx)]
        mplate(B, ul, th, "trim", sx, -135, -45, 0.62, 0.80, off=0.004, thick=0.010, dome=0.004, nu=6, nv=2,
               bevel=0.003, name="thighplate")
        kn = knee_gc(sx, rx=0.055, ryf=0.068, ryb=0.05)
        B.plate(ll, kn, "armor", -150, -30, kn.w0 + 0.012, lambda u: kn.w1 - 0.004 + vpt(u, 0.02), off=0.001,
                thick=0.011, dome=0.006, nu=10, nv=4, bevel=0.004, name="kneeguard")
        gr = B.plate(ll, sh, "armor", -178, -2, 0.10, lambda u: 0.425 + vpt(u, 0.02), off=0.004, thick=0.012,
                     dome=0.005, nu=14, nv=4, bevel=0.004, name="greave")
        B.shell(ll, sh, "accent", -92.5, -87.5, 0.16, 0.39, off=on(gr, -0.001), thick=0.0025, nu=1, nv=3, bevel=0.0,
                name="greaveline")
        B.band(ll, sh, "trim", 0.30, 0.316, off=0.001, thick=0.006, nu=16, name="greavestrap")
        bg = g["boot" + sfx(sx)]
        B.plate(ft, bg, "trim", 20, 160, 0.17, bg.w1 - 0.014, off=0.002, thick=0.008, dome=0.003, nu=6, nv=3,
                bevel=0.003, name="toecap")
        B.band(ft, bg, "trim", 0.088, 0.106, off=0.002, thick=0.006, nu=16, name="strap")
    # ---------------------------------------------------------------- helmet + layered hood plates
    hg = helmet_gc(scale=0.98, n_mid=2.3)
    B.gc["helmet"] = hg
    B.solid("Head", hg, "armor", nu=24, nv=5, dome_steps=4, name="helmetbase")
    face = B.plate("Head", hg, "suit", -150, -30, 1.575, 1.765, off=0.002, thick=0.006, dome=0.004, nu=12, nv=3,
                   bevel=0.003, name="faceplate")
    B.shell("Head", hg, "glow", -132, -48, lambda u: 1.6925 + vpt(u, -0.006), lambda u: 1.7235 + vpt(u, -0.004),
            off=on(face, -0.002), thick=0.005, nu=12, nv=2, bevel=0.0, name="visorrim")
    vis = B.plate("Head", hg, "visor", -128, -52, lambda u: 1.700 + vpt(u, -0.006), lambda u: 1.716 + vpt(u, -0.004),
                  off=on(face, -0.001), thick=0.006, dome=0.002, nu=12, nv=2, bevel=0.002, name="visor")
    B.shell("Head", hg, "accent", -112, -68, 1.704, 1.711, off=on(vis, -0.001), thick=0.002, nu=6, nv=1, bevel=0.0,
            name="eyeline")
    hood = GC(-0.13, 0.125, rx=[(-0.13, 0.117), (-0.02, 0.126), (0.05, 0.123)],
              ryf=[(-0.13, 0.126), (-0.02, 0.136), (0.05, 0.130)],
              ryb=[(-0.13, 0.080), (-0.02, 0.118), (0.05, 0.150)], n=2.3, round1=0.075,
              frame=C.frame((0.0, -0.02, 1.695), z=(0, 1, 0), x_hint=(1, 0, 0)))   # local +Y = world down
    shingles = ((-0.090, 0.004, -205, 25, 0.016, "armor"),
                (-0.010, 0.085, -214, 34, 0.008, "armor"),
                (0.070, hood.w1 - 0.002, -232, 52, 0.0, "armor"))
    for w0, w1, a0, a1, off, role in shingles:
        B.shell("Head", hood, role, a0, a1, w0, w1, off=off, thick=0.010, nu=20, nv=3 if w1 < 0.1 else 5,
                bevel=0.004, seg=1, name="hood")
    B.shell("Head", hood, "accent", -203, 23, -0.088, -0.081, off=0.0255, thick=0.002, nu=20, nv=1, bevel=0.0,
            name="hoodedge")


# ============================================================================= AEGIS
def aegis(B):
    """Sentinel (shield/heal): heavy armour, wide pauldrons, shield-emitter bracer on the left forearm,
    olive plates / teal suit, #2BFFB0 accents."""
    P = dict(torso=1.09, depth=1.07, limb=1.10, leg=1.07, hand=1.12, boot=1.10, boot_h=1.08, sole=0.032,
             knuckle="armor")
    base_body(B, P)
    g = B.gc
    ch, ab, pv = g["chest"], g["abdomen"], g["pelvis"]
    # ---------------------------------------------------------------- heavy cuirass with emblem
    cp = B.plate("Chest", ch, "armor", -170, -10, lambda u: 1.258 - vpt(u, 0.018),
                 lambda u: 1.488 - vpt(u, 0.030, 1.8), off=0.004, thick=0.025, dome=0.013, nu=14, nv=4, bevel=0.007,
                 seg=2, name="cuirass")
    for sx in (1, -1):
        mshell(B, "Chest", ch, "glow", sx, -84, -30, lambda u: 1.402 - 0.030 * u, lambda u: 1.413 - 0.030 * u,
               off=on(cp, -0.001), thick=0.0025, nu=8, nv=1, bevel=0.0, name="stripe")
        mplate(B, "Chest", ch, "trim", sx, -10, 30, 1.25, 1.45, off=0.003, thick=0.016, dome=0.005, nu=5, nv=3,
               bevel=0.004, name="rib")
        mplate(B, "Chest", ch, "armor", sx, -68, 70, 1.488, 1.532, off=0.003, thick=0.016, dome=0.005, nu=10,
               nv=1, bevel=0.004, name="yoke")
    yf = front_y(ch, 1.335) - 0.004 - 0.025 - 0.013
    hexo = [(0.036 * math.cos(math.radians(30 + 60 * i)), 0.036 * math.sin(math.radians(30 + 60 * i))) for i in range(6)]
    B.prism("Chest", "trim", hexo, 0.014, (0, yf + 0.004, 1.335), (1, 0, 0), (0, 0, 1), (0, 1, 0), bevel=0.003,
            seg=1, name="emblem")
    B.box("Chest", "accent", (0, yf - 0.0045, 1.335), (0.036, 0.004, 0.011), bevel=0.0, name="cross")
    B.box("Chest", "accent", (0, yf - 0.0045, 1.335), (0.011, 0.004, 0.036), bevel=0.0, name="cross")
    bp = B.plate("Chest", ch, "armor", 26, 154, 1.25, 1.49, off=0.004, thick=0.022, dome=0.011, nu=12, nv=3,
                 bevel=0.006, seg=2, name="backplate")
    B.shell("Chest", ch, "glow", 45, 135, 1.43, 1.441, off=on(bp, -0.001), thick=0.0025, nu=10, nv=1, bevel=0.0,
            name="backstripe")
    B.box("Chest", "trim", (0, 0.175, 1.36), (0.20, 0.07, 0.20), bevel=0.02, seg=2, name="generator")
    B.cyl("Chest", "armor", (0, 0.212, 1.37), 0.055, 0.016, axis=(0, 1, 0), verts=20, bevel=0.004, seg=1, name="genring")
    B.cyl("Chest", "accent", (0, 0.219, 1.37), 0.034, 0.006, axis=(0, 1, 0), verts=16, name="gencore")
    for sx in (1, -1):
        B.box("Chest", "accent", (sx * 0.085, 0.211, 1.30), (0.008, 0.006, 0.07), bevel=0.0, name="genled")
    col = collar_gc(r0=0.104, r1=0.090, f0=0.096, f1=0.084, b0=0.108, b1=0.098)
    B.band("Chest", col, "trim", 1.47, 1.55, off=0.0, thick=0.020, nu=22, bevel=0.005, name="collar")
    # ---------------------------------------------------------------- abdomen (3 thick plates)
    for k in range(3):
        B.plate("Spine", ab, "armor" if k != 1 else "trim", -154 + 3 * k, -26 - 3 * k, 1.085 + 0.058 * k,
                1.137 + 0.058 * k, off=0.003, thick=0.014, dome=0.004, nu=10, nv=1, bevel=0.004, name="abplate")
    # ---------------------------------------------------------------- belt, tassets, groin
    belt(B, 0.998, 1.058, thick=0.018, buckle="armor", buckle_w=0.08)
    for sx in (1, -1):
        mplate(B, "Hips", pv, "armor", sx, lambda v: -48 + 6 * v, lambda v: 44 - 6 * v,
               lambda u: 0.862 - vpt(u, 0.018), 0.99, off=0.010, thick=0.018, dome=0.007, nu=8, nv=2,
               bevel=0.005, name="tasset")
        pouch(B, "Hips", (sx * 0.095, 0.125, 1.00), (0.065, 0.045, 0.07), rot=(0, 0, -sx * 22))
    B.plate("Hips", pv, "armor", lambda v: -120 + 14 * (1 - v), lambda v: -60 - 14 * (1 - v), 0.86, 0.99, off=0.006,
            thick=0.016, dome=0.006, nu=6, nv=2, bevel=0.005, name="groin")
    # ---------------------------------------------------------------- wide layered pauldrons
    for sx in (1, -1):
        ua, la = side_name("UpperArm", sx), side_name("LowerArm", sx)
        uarm, farm = g["uarm" + sfx(sx)], g["farm" + sfx(sx)]
        S = JPOS[ua]
        pg = GC(-0.106, 0.100, rx=0.104, ryf=0.068, ryb=0.032, n=2.9, round0=0.05, round1=0.05,
                frame=C.y_frame(S + Vector((sx * 0.046, 0.0, 0.036))))
        B.solid(ua, pg, "trim", nu=22, nv=3, dome_steps=3, name="pauldron")
        pt = mplate(B, ua, pg, "armor", sx, -158, 22, -0.098, 0.094, off=0.001, thick=0.014, dome=0.008, nu=12, nv=3,
                    bevel=0.005, seg=2, name="pauldrontop")
        mshell(B, ua, pg, "accent", sx, -125, -40, -0.084, -0.077, off=on(pt, -0.001), thick=0.0025, nu=6, nv=1,
               bevel=0.0, name="pauldronline")
        for k in range(2):
            mplate(B, ua, uarm, "armor" if k == 0 else "trim", sx, -85 + 5 * k, 85 - 5 * k, 0.232 - 0.040 * k,
                   0.270 - 0.040 * k, off=0.016 - 0.005 * k, thick=0.013, dome=0.004, nu=8, nv=1, bevel=0.004,
                   name="lame")
        armband(B, sx, 0.095, 0.142, (0.108, 0.128))
        if sx > 0:
            mplate(B, la, farm, "armor", sx, -160, 160, 0.03, 0.225, off=0.004, thick=0.022, dome=0.008, nu=14,
                   nv=3, bevel=0.006, seg=2, name="emitterbracer")
            E, W = np.array(JPOS[la]), np.array(JPOS[side_name("Hand", sx)])
            mid = E * 0.45 + W * 0.55
            n_out = np.array((1.0, 0.0, 0.0))
            hex6 = [(0.052 * math.cos(math.radians(60 * i)), 0.052 * math.sin(math.radians(60 * i))) for i in range(6)]
            hex_in = [(0.036 * math.cos(math.radians(60 * i)), 0.036 * math.sin(math.radians(60 * i))) for i in range(6)]
            c = mid + n_out * 0.085
            B.prism(la, "trim", hex6, 0.018, c, (0, 1, 0), (0, 0, 1), n_out, bevel=0.004, seg=1, name="emitter")
            B.prism(la, "accent", hex_in, 0.006, c + n_out * 0.009, (0, 1, 0), (0, 0, 1), n_out, bevel=0.0,
                    name="emittercore")
            for e in (-1, 1):
                B.box(la, "armor", c + np.array((-0.004, e * 0.058, 0.0)), (0.026, 0.012, 0.075), bevel=0.003,
                      name="prong")
                B.box(la, "accent", c + np.array((0.0098, e * 0.058, 0.0)), (0.004, 0.005, 0.055), bevel=0.0,
                      name="prongled")
        else:
            gt = mplate(B, la, farm, "armor", sx, -120, 120, 0.05, lambda u: 0.205 + vpt(u, 0.022), off=0.004,
                        thick=0.016, dome=0.006, nu=12, nv=3, bevel=0.005, name="bracer")
            mshell(B, la, farm, "accent", sx, -6, 6, 0.08, 0.17, off=on(gt, -0.001), thick=0.0025, nu=2, nv=2,
                   bevel=0.0, name="bracerline")
        B.ball(la, "trim", JPOS[la] + Vector((sx * 0.006, 0.030, 0.0)), 0.042, seg=10, rings=5,
               scale=(0.95, 0.72, 1.15), name="elbowpad")
    # ---------------------------------------------------------------- legs
    for sx in (1, -1):
        ul, ll, ft = side_name("UpperLeg", sx), side_name("LowerLeg", sx), side_name("Foot", sx)
        th, sh = g["thigh" + sfx(sx)], g["shin" + sfx(sx)]
        tp = mplate(B, ul, th, "armor", sx, -160, 36, lambda u: 0.63 - vpt(u, 0.025), 0.868, off=0.006, thick=0.018,
                    dome=0.008, nu=12, nv=3, bevel=0.006, seg=2, name="thighplate")
        mshell(B, ul, th, "accent", sx, -60, -50, 0.66, 0.84, off=on(tp, -0.001), thick=0.0025, nu=1, nv=3,
               bevel=0.0, name="thighline")
        kn = knee_gc(sx, rx=0.066, ryf=0.082, ryb=0.056, z0=0.44, z1=0.585)
        kp = B.plate(ll, kn, "trim", -160, -20, kn.w0 + 0.006, kn.w1 - 0.006, off=0.001, thick=0.020, dome=0.009,
                     nu=10, nv=4, bevel=0.006, name="kneepad")
        B.shell(ll, kn, "accent", -97, -83, 0.505, 0.517, off=on(kp, -0.001), thick=0.0025, nu=2, nv=1, bevel=0.0,
                name="kneeled")
        sg = B.plate(ll, sh, "armor", lambda v: -176 + 20 * (1 - v), lambda v: -4 - 20 * (1 - v), 0.13,
                     lambda u: 0.425 + vpt(u, 0.02), off=0.005, thick=0.019, dome=0.008, nu=12, nv=4, bevel=0.006,
                     seg=2, name="shinguard")
        B.shell(ll, sh, "trim", -168, -12, 0.268, 0.284, off=on(sg, -0.002), thick=0.006, nu=12, nv=1, bevel=0.002,
                name="shinband")
        B.shell(ll, sh, "accent", -96, -84, 0.30, 0.39, off=on(sg, -0.001), thick=0.0025, nu=2, nv=2, bevel=0.0,
                name="shinline")
        bg = g["boot" + sfx(sx)]
        B.plate(ft, bg, "armor", -8, 188, 0.155, bg.w1 - 0.008, off=0.002, thick=0.012, dome=0.004, nu=10, nv=3,
                bevel=0.004, name="toecap")
        mplate(B, ft, bg, "armor", sx, -45, 45, 0.04, 0.095, off=0.002, thick=0.012, dome=0.004, nu=4, nv=2,
               bevel=0.004, name="anklepad")
        B.band(ft, bg, "trim", 0.10, 0.128, off=0.002, thick=0.009, nu=16, bevel=0.002, name="strap")
    # ---------------------------------------------------------------- heavy helmet with T visor
    hg = helmet_gc(scale=1.05, n_mid=3.1, top=1.822)
    B.gc["helmet"] = hg
    B.solid("Head", hg, "trim", nu=24, nv=5, dome_steps=4, name="helmetbase")
    ct = crown(B, hg, "armor", face_half=lambda v: 36 + 4 * v, face_top=1.742, bottom=1.60, bottom_back=1.565,
               thick=0.016)
    vis = visor_band(B, hg, 1.698, 1.728, -130, -50, nu=12)
    B.shell("Head", hg, "glow", -95, -85, 1.628, 1.700, off=0.0, thick=0.006, nu=2, nv=2, bevel=0.0, name="tvisorrim")
    B.plate("Head", hg, "visor", -93.5, -86.5, 1.636, 1.700, off=0.002, thick=0.007, dome=0.0, nu=2, nv=2,
            bevel=0.002, name="tvisor")
    B.shell("Head", hg, "accent", -122, -58, 1.709, 1.717, off=on(vis, -0.001), thick=0.002, nu=8, nv=1, bevel=0.0,
            name="eyeline")
    for sx in (1, -1):
        mplate(B, "Head", hg, "armor", sx, -86, -52, 1.575, lambda u: 1.690 - 0.03 * u, off=0.004, thick=0.012,
               dome=0.004, nu=5, nv=2, bevel=0.004, name="cheek")
        B.box("Head", "trim", (sx * 0.126, 0.0, 1.69), (0.02, 0.06, 0.05), bevel=0.006, name="earblock")
    B.box("Head", "trim", (0.132, 0.02, 1.76), (0.008, 0.008, 0.09), rot=(-15, 0, 0), bevel=0.002, name="antenna")
    B.box("Head", "accent", (0.132, 0.032, 1.805), (0.010, 0.010, 0.012), rot=(-15, 0, 0), bevel=0.0,
          name="antennatip")
    B.ridge("Head", hg, "trim", 1.75, 1.64, lambda t: 0.008 + 0.004 * np.sin(np.pi * t), 0.034, n=10,
            base_off=ct - 0.002, bevel=0.004, name="ridge")


# ============================================================================= pipeline
BUILDERS = {"Jolt": jolt, "Ember": ember, "Mist": mist, "Aegis": aegis}


def build_agent(agent, mats):
    B = C.Builder(agent, mats[agent])
    BUILDERS[agent](B)
    if os.environ.get("RIFT_PARTS"):
        print("part tris:", B.part_tris())
    tris = B.finalize()
    B.add_uvs()
    return B, tris


def head_stats(B):
    """Distances of Head-mesh vertices from the spec head centre (0,-0.02,1.70): (max, 95th percentile)."""
    ob = B.meshes["Head"]
    mw = R.world_matrix(ob)
    pts = np.array([tuple(mw @ v.co) for v in ob.data.vertices])
    dist = np.linalg.norm(pts - np.array((0.0, -0.02, 1.70)), axis=1)
    return float(dist.max()), float(np.percentile(dist, 95))


def report(B, tris):
    total = sum(tris.values())
    hmax, h95 = head_stats(B)
    print(f"[{B.agent}] tris total {total}  head radius max {hmax:.3f} p95 {h95:.3f}")
    chk = B.check()
    for j, (nm, mn, mx) in chk.items():
        print(f"   {j:12s} tris {tris[j]:6d}  nonmanifold {nm:3d}  "
              f"min ({mn[0]:+.3f},{mn[1]:+.3f},{mn[2]:+.3f}) max ({mx[0]:+.3f},{mx[1]:+.3f},{mx[2]:+.3f})")
    return total, chk


def closeups(agent):
    """Scratch close-ups for inspection (not deliverables)."""
    out = WIP_DIR
    os.makedirs(out, exist_ok=True)
    key = dict(loc=(-1.2, -1.6, 2.6), size=1.5, energy=260, color=(1, 0.96, 0.9))
    fill = dict(loc=(1.5, -1.2, 1.6), size=2.0, energy=90, color=(0.8, 0.88, 1.0))
    rim = dict(loc=(0.6, 1.6, 2.0), size=1.2, energy=180, color=(0.6, 0.9, 1.0))
    shots = {
        "head": ((-0.45, -0.75, 1.78), (0, -0.01, 1.66), 70),
        "headback": ((0.5, 0.7, 1.85), (0, 0.0, 1.62), 60),
        "torso": ((-0.9, -1.5, 1.45), (0, 0, 1.22), 50),
        "hand": ((-0.80, -0.55, 0.98), (-0.22, -0.01, 0.81), 70),
        "feet": ((-0.6, -0.9, 0.35), (0, -0.05, 0.12), 55),
        "back": ((0.6, 1.9, 1.5), (0, 0, 1.0), 40),
    }
    C.emission_for_render()
    for nm, (cam, tgt, lens) in shots.items():
        lights = []
        for L in (key, fill, rim):
            L2 = dict(L)
            L2["loc"] = tuple(np.array(L["loc"]) + np.array(tgt))
            L2["target"] = tgt
            lights.append(L2)
        C.render_shot(os.path.join(out, f"{agent.lower()}_{nm}.png"), cam, tgt, lens=lens, res=(420, 420),
                      samples=20, lights=lights, transparent=False, world_color=(0.05, 0.055, 0.07))


def accent_rgb(agent):
    return tuple(R.srgb_to_lin(c) for c in R.hexcol(PALETTE[agent][3]))


def render_ui(B, agent, samples=96, prefix=None):
    """Portrait (512x512, head+shoulders 3/4) and full-body hero shot (768x1152), transparent background,
    dramatic warm key + agent-accent rim lights."""
    restore = C.emission_for_render(RENDER_ACCENT[agent])
    acc = accent_rgb(agent)
    out = prefix or R.UI_DIR
    C.set_pose(B.J, HERO_POSE[agent])
    # --- portrait: camera ~40 deg to the agent's right-front, key from the far (left) side = short lighting
    tgt = Vector((0.0, -0.03, 1.62))
    d = Vector((-0.84, -1.0, 0.10)).normalized()
    cam = tgt + d * 1.50
    lights = [
        dict(loc=tgt + Vector((0.9, -1.3, 1.1)), size=0.6, energy=95, color=(1.0, 0.93, 0.85)),     # key
        dict(loc=tgt + Vector((-1.2, 0.9, 0.45)), size=0.35, energy=210, color=acc),                # near-edge rim
        dict(loc=tgt + Vector((1.1, 1.0, 0.35)), size=0.35, energy=170, color=acc),                 # far-edge rim
        dict(loc=tgt + d * 2.2 + Vector((0, 0, -0.4)), size=2.0, energy=9, color=(0.75, 0.82, 1.0)),  # fill
    ]
    C.render_shot(os.path.join(out, f"Portrait_{agent}.png"), cam, tgt, lens=85, res=(512, 512),
                  samples=samples, lights=lights, transparent=True)
    # --- full body hero shot, slightly low angle
    tgt = Vector((0.0, 0.0, 0.94))
    cam = Vector((-1.30, -2.56, 0.50))
    lights = [
        dict(loc=(1.4, -2.4, 3.0), size=1.2, energy=520, color=(1.0, 0.93, 0.85), target=(0, 0, 1.2)),
        dict(loc=(-2.3, 1.7, 1.9), size=0.8, energy=560, color=acc, target=(0, 0, 1.1)),
        dict(loc=(2.2, 1.9, 1.5), size=0.8, energy=420, color=acc, target=(0, 0, 1.0)),
        dict(loc=(-2.4, -3.2, 0.9), size=3.0, energy=55, color=(0.72, 0.8, 1.0), target=(0, 0, 0.9)),
    ]
    C.render_shot(os.path.join(out, f"Agent_{agent}_Full.png"), cam, tgt, lens=50, res=(768, 1152),
                  samples=samples, lights=lights, transparent=True)
    C.set_pose(B.J, {})
    restore()


def render_previews(B, agent, quick=False):
    restore = C.emission_for_render(RENDER_ACCENT[agent])
    s = 24 if quick else 64
    res = (480, 600) if quick else (640, 800)
    a = agent.lower()
    R.render_preview(f"char_{a}_front", [B.root], direction=(0, -1, 0.12), res=res, samples=s, fov_deg=30, margin=1.02)
    R.render_preview(f"char_{a}_34", [B.root], direction=(-1, -1.2, 0.35), res=res, samples=s, fov_deg=30,
                     margin=1.02)
    restore()


def render_posetest(B, agent, quick=False, extreme=False):
    restore = C.emission_for_render(RENDER_ACCENT[agent])
    C.set_pose(B.J, POSE_TEST)
    R.render_preview(f"char_{agent.lower()}_posetest", [B.root], direction=(-1, -1.1, 0.25),
                     res=(480, 600) if quick else (640, 800), samples=24 if quick else 64, fov_deg=30, margin=1.02)
    if extreme:
        os.makedirs(WIP_DIR, exist_ok=True)
        rel = os.path.relpath(WIP_DIR, R.PREVIEW_DIR)
        C.set_pose(B.J, POSE_EXTREME)
        R.render_preview(os.path.join(rel, f"{agent.lower()}_extreme"), [B.root], direction=(-1, -0.6, 0.25),
                         res=(480, 600), samples=16, fov_deg=30, margin=1.02)
        R.render_preview(os.path.join(rel, f"{agent.lower()}_extreme2"), [B.root], direction=(1, 0.8, 0.2),
                         res=(480, 600), samples=16, fov_deg=30, margin=1.02)
    C.set_pose(B.J, {})
    restore()


def lineup(quick=False):
    R.reset()
    mats = define_materials()
    roots = []
    for i, agent in enumerate(AGENTS):
        B, _ = build_agent(agent, mats)
        B.root.location.x = (i - 1.5) * 0.78     # Jolt on the image's left (camera looks along +Y)
        roots.append(B.root)
    bpy.context.view_layer.update()
    C.emission_for_render({f"M_{a}_Accent": v for a, v in RENDER_ACCENT.items()})
    R.render_preview("char_lineup", roots, direction=(0, -1, 0.10), res=(1280, 800), samples=24 if quick else 64,
                     fov_deg=30, margin=1.0)


def _fbx_models(path):
    """Raw FBX node transforms (what Unity reads): {name: (type, Lcl T, Lcl R, Lcl S)} + GlobalSettings."""
    import addon_utils
    for p in addon_utils.paths():
        if p not in sys.path:
            sys.path.append(p)
    from io_scene_fbx import parse_fbx
    root, _ = parse_fbx.parse(path)

    def props70(elem):
        out = {}
        for c in elem.elems:
            if c.id == b"Properties70":
                for p in c.elems:
                    out[p.props[0].decode()] = tuple(p.props[4:])
        return out
    models, gs = {}, {}
    for e in root.elems:
        if e.id == b"GlobalSettings":
            gs = props70(e)
        if e.id == b"Objects":
            for m in e.elems:
                if m.id == b"Model":
                    p = props70(m)
                    models[m.props[1].split(b"\x00")[0].decode()] = (
                        m.props[2].decode(), p.get("Lcl Translation", (0, 0, 0)), p.get("Lcl Rotation", (0, 0, 0)),
                        p.get("Lcl Scaling", (1, 1, 1)))
    return models, gs


def verify():
    """Re-import each FBX into a fresh scene (joint names, parents, world positions, rotation relative to the
    root), and parse the raw FBX (zero Lcl Rotation, unit scale, exact Y-up local offsets) for every joint."""
    ok = True
    joint_names = {n for n, _, _ in C.JOINTS}
    positions = {}
    for agent in AGENTS:
        R.reset()
        path = os.path.join(R.MODELS_DIR, "Characters", f"A_{agent}.fbx")
        errs = []
        # ---- raw FBX
        models, gs = _fbx_models(path)
        if gs.get("UpAxis", [None])[0] != 1:
            errs.append(f"FBX UpAxis {gs.get('UpAxis')}")
        for name, parent, pos in C.JOINTS:
            if name not in models:
                errs.append(f"{name} missing in FBX")
                continue
            kind, t, r, s = models[name]
            d = Vector(pos) - (JPOS[parent] if parent else Vector((0, 0, 0)))
            exp = Vector((d.x, d.z, -d.y))            # Blender -> FBX Y-up (x, z, -y)
            if (Vector(t) - exp).length > 1e-4:
                errs.append(f"{name} FBX Lcl T {tuple(round(v, 4) for v in t)} != {tuple(round(v, 4) for v in exp)}")
            if max(abs(v) for v in r) > 1e-3 or max(abs(v - 1) for v in s) > 1e-4:
                errs.append(f"{name} FBX Lcl R {r} S {s}")
        for name, (kind, t, r, s) in models.items():
            if kind == "Mesh" and (max(abs(v) for v in t) > 1e-5 or max(abs(v) for v in r) > 1e-3):
                errs.append(f"mesh {name} not at identity under its joint: T {t} R {r}")
        # ---- Blender re-import
        bpy.ops.import_scene.fbx(filepath=path)
        bpy.context.view_layer.update()
        objs = {o.name: o for o in bpy.context.scene.objects}
        root = objs.get(f"A_{agent}")
        if root is None or root.type != "EMPTY":
            errs.append("root missing")
            continue
        rinv = root.matrix_world.inverted()
        positions[agent] = {}
        for name, parent, pos in C.JOINTS:
            o = objs.get(name)
            if o is None:
                errs.append(f"{name} missing")
                continue
            exp_parent = parent or f"A_{agent}"
            if o.parent is None or o.parent.name != exp_parent:
                errs.append(f"{name} parent {o.parent.name if o.parent else None} != {exp_parent}")
            wp = o.matrix_world.translation
            positions[agent][name] = tuple(round(v, 4) for v in wp)
            if (wp - Vector(pos)).length > 1e-4:
                errs.append(f"{name} at {tuple(round(v, 4) for v in wp)} != {pos}")
            rel = (rinv @ o.matrix_world).to_euler()
            if max(abs(v) for v in rel) > 1e-4:
                errs.append(f"{name} rotated relative to root {tuple(round(math.degrees(v), 3) for v in rel)}")
        meshes = [o for o in objs.values() if o.type == "MESH"]
        bad_parent = [m.name for m in meshes if m.parent is None or m.parent.name not in joint_names]
        tris = sum(sum(len(p.vertices) - 2 for p in m.data.polygons) for m in meshes)
        mats = sorted({s.material.name for m in meshes for s in m.material_slots if s.material})
        print(f"[verify] A_{agent}: {len(meshes)} meshes, {tris} tris, materials {mats}, "
              f"uv={all(len(m.data.uv_layers) for m in meshes)} custom_normals={all(m.data.has_custom_normals for m in meshes)}")
        if bad_parent:
            errs.append(f"meshes not under a joint: {bad_parent}")
        for e in errs:
            print("   ERROR", e)
        ok = ok and not errs
    print("[verify]", "ALL OK" if ok else "FAILED")
    if positions:
        ref = positions[AGENTS[0]]
        same = all(positions[a] == ref for a in positions)
        print(f"[verify] joint world positions after re-import (Blender xyz; identical for all agents: {same}):")
        for name, _, _ in C.JOINTS:
            b = ref[name]
            print(f"   {name:11s} blender {b}   unity {(-b[0] + 0.0, b[2], -b[1] + 0.0)}")
    return ok


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--agents", default=",".join(AGENTS))
    ap.add_argument("--quick", action="store_true", help="low-sample previews only (no export/UI)")
    ap.add_argument("--only", default="", help="lineup | verify")
    ap.add_argument("--closeup", action="store_true")
    ap.add_argument("--pose", action="store_true")
    ap.add_argument("--noui", action="store_true")
    ap.add_argument("--export-only", action="store_true", help="build + FBX + materials + verify, no renders")
    args, _ = ap.parse_known_args(sys.argv[1:])
    agents = [a for a in args.agents.split(",") if a]
    R.ensure_dirs()
    if args.only == "lineup":
        lineup(args.quick)
        return
    if args.only == "verify":
        verify()
        return
    summary = {}
    for agent in agents:
        t0 = time.time()
        R.reset()
        mats = define_materials()
        B, tris = build_agent(agent, mats)
        total, chk = report(B, tris)
        if args.quick:
            render_previews(B, agent, quick=True)
            if args.pose:
                render_posetest(B, agent, quick=True, extreme=True)
            if args.closeup:
                closeups(agent)
        elif args.export_only:
            R.export_fbx(f"A_{agent}", [B.root], "Characters")
        else:
            R.export_fbx(f"A_{agent}", [B.root], "Characters")
            render_previews(B, agent)
            render_posetest(B, agent)
            if not args.noui:
                render_ui(B, agent)
        hmn, hmx = chk["Head"][1], chk["Head"][2]
        summary[agent] = (total, hmn, hmx)
        print(f"[{agent}] done in {time.time() - t0:.1f}s")
    # material definitions for ALL agents (define_materials always creates every agent's set)
    R.reset()
    define_materials()
    print("materials ->", R.save_material_defs("characters"), len(R.MATS))
    if not args.quick and len(agents) == len(AGENTS):
        if not args.export_only:
            lineup()
        verify()
    for a, (t, mn, mx) in summary.items():
        print(f"SUMMARY {a}: {t} tris, head bounds min {tuple(round(v, 3) for v in mn)} "
              f"max {tuple(round(v, 3) for v in mx)}")


if __name__ == "__main__":
    main()
