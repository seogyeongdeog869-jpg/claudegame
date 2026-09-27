"""RIFTLINE - weapons, spike and first-person arms (procedural, deterministic).

Run:  python build_weapons.py                      build + export everything, icons, previews
      python build_weapons.py --only W_Talon       subset (names or short names)
      python build_weapons.py --quick              low-sample previews
      python build_weapons.py --no-previews --no-icons
Outputs: Models/{Weapons,Props,FP}/*.fbx, UI/Icon_*.png, Data/materials_weapons.json,
         Data/materials_fparms.json, BlenderTools/previews/weapons_*.png
Conventions: SPEC.md sections 1, 2 (origin = right-hand grip point, forward -Y, right -X, up +Z).
"""
import math
import os
import random
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import riftlib as R  # noqa: E402
import weaponlib as W  # noqa: E402

random.seed(1337)
D2R = math.pi / 180.0


# ============================================================================= materials
def m_gunmetal():
    return R.mat("M_Wpn_Gunmetal", "#2B3038", metallic=0.8, roughness=0.38)


def m_polymer():
    return R.mat("M_Wpn_Polymer", "#1B1E24", metallic=0.0, roughness=0.62)


def m_offwhite():
    return R.mat("M_Wpn_OffWhite", "#D8D4CC", metallic=0.0, roughness=0.58)


def m_tan():
    return R.mat("M_Wpn_Tan", "#B89A74", metallic=0.0, roughness=0.6)


def m_steel():
    return R.mat("M_Wpn_Steel", "#A7AEB7", metallic=0.9, roughness=0.3)


def m_glass():
    return R.mat("M_Wpn_Glass", "#1B4652", metallic=0.3, roughness=0.04, alpha=0.4)


def m_paint(weapon, col, rough=0.45):
    return R.mat(f"M_Wpn_{weapon}_Paint", col, metallic=0.0, roughness=rough)


def m_glow(weapon, col, strength=5.0):
    return R.mat(f"M_Wpn_{weapon}_Glow", col, metallic=0.0, roughness=0.4, emission=col, emission_strength=strength)


# ============================================================================= shared gun parts
def both_sides(fn, *a, **kw):
    """Call fn(sign) for sign in (+1, -1) and return the list of results."""
    return [fn(s, *a, **kw) for s in (1, -1)]


def side_screws(k, prefix, yz_list, x, mat, r=0.0021):
    for i, (y, z) in enumerate(yz_list):
        for s in (1, -1):
            k.add(W.screw(f"{prefix}{i}{'L' if s > 0 else 'R'}", (s * x, y, z), (s, 0, 0), r, mat=mat))


# ============================================================================= W_Talon (Vandal analogue)
def build_talon():
    k = W.Kit("W_Talon")
    GM, PO = m_gunmetal(), m_polymer()
    PA, GL = m_paint("Talon", "#FFB020"), m_glow("Talon", "#FFB020", 5.0)
    B = 0.046  # bore height

    # ---- grip / trigger group
    k.add(W.pistol_grip("Grip", PO))
    k.add(W.grip_base("GripCap", PO))
    k.add(W.trigger("Trigger", GM))
    k.add(W.trigger_guard("Guard", PO, y_front=-0.072, z_bot=-0.042, z_top=-0.004))

    # ---- lower receiver (polymer) incl. mag well + beavertail
    low = [(0.084, 0.021), (0.084, 0.006), (0.064, -0.004), (0.040, -0.009), (0.022, -0.009), (-0.062, -0.009),
           (-0.066, -0.030), (-0.128, -0.030), (-0.138, -0.012), (-0.144, 0.021)]
    lower = k.add(W.profile("Lower", low, 0.037, mat=PO, bevel=0.002, seg=1, chamfer=0.0025))
    cuts = [W.bm_box((0.0305, 0.0525, 0.03), W.mrot(loc=(0, -0.097, -0.03)))]
    for s in (1, -1):   # side recess above the mag well
        cuts.append(W.bm_profile([(-0.075, -0.004), (-0.122, -0.004), (-0.126, 0.012), (-0.08, 0.012)], 0.004, s * 0.0195))
    W.cut(lower, cuts)

    # ---- upper receiver (gunmetal)
    def up(z1, w=0.035, ct=0.010):
        return W.sec_rect(w, 0.017, z1, ct=ct, cb=0.002)
    upper = k.add(W.loft_y("Upper", [(0.088, up(0.058)), (0.066, up(0.074)), (-0.150, up(0.074)),
                                     (-0.172, up(0.066, ct=0.014))], GM, bevel=0.0018, seg=2))
    cuts = [W.bm_box((0.012, 0.064, 0.021), W.mrot(loc=(-0.0215, -0.052, 0.048)))]   # ejection port (right)
    for s in (1, -1):
        cuts.append(W.bm_box((0.004, 0.24, 0.0022), W.mrot(loc=(s * 0.0178, -0.04, 0.026))))      # panel line
        cuts.append(W.bm_profile([(-0.098, 0.034), (-0.160, 0.034), (-0.164, 0.060), (-0.104, 0.060)], 0.003, s * 0.0178))
    W.cut(upper, cuts)
    k.add(W.rail("Rail", -0.004, -0.160, 0.074, mat=GM, tooth_bevel=False))
    # raised chamfered side plates on the upper receiver (behind the port on the right, full on the left)
    for s_ in (1, -1):
        y_front = -0.018 if s_ < 0 else -0.060
        k.add(W.profile(f"SidePlate{s_}", [(0.074, 0.030), (y_front + 0.006, 0.030), (y_front, 0.036),
                                           (y_front, 0.058), (0.066, 0.058), (0.074, 0.050)], 0.004,
                        x0=s_ * 0.0181, mat=GM, bevel=0.0009, seg=1, chamfer=0.0012))
        k.add(W.box(f"PlateGlow{s_}", (0.0012, 0.03, 0.0022), (s_ * 0.0203, 0.040, 0.052), GL), "Accent")
    # left-side bolt catch + forward bump
    k.add(W.box("BoltCatch", (0.004, 0.018, 0.008), (0.0195, -0.062, 0.016), GM, bevel=0.001, seg=1, rot=(12, 0, 0)))

    # ---- Slide = bolt carrier in the port + charging handle (right side)
    k.add(W.box("Carrier", (0.006, 0.066, 0.017), (-0.0138, -0.052, 0.048), GM, bevel=0.0012, seg=1), "Slide")
    k.add(W.box("ChargeArm", (0.022, 0.008, 0.0065), (-0.0245, -0.079, 0.048), GM, bevel=0.0012, seg=1), "Slide")
    k.add(W.cyl("ChargeKnob", 0.0064, 0.012, (-0.0365, -0.079, 0.048), "X", PA, verts=12, bevel=0.0015, seg=1), "Slide")
    k.pivot("Slide", (-0.0138, -0.052, 0.048))

    # ---- rear sight (notch) with 2 tritium dots
    rs = W.profile("RearSight", [(0.064, 0.072), (0.022, 0.072), (0.022, 0.104), (0.030, 0.113),
                                 (0.052, 0.113), (0.064, 0.090)], 0.029, mat=GM, bevel=0.0015, seg=1, chamfer=0.0015)
    W.cut(rs, [W.bm_box((0.0075, 0.06, 0.03), W.mrot(loc=(0, 0.042, 0.117)))])
    k.add(rs)
    for s in (1, -1):
        k.add(W.cyl(f"RSDot{s}", 0.0016, 0.002, (s * 0.0084, 0.0215, 0.1045), "Y", GL, verts=8), "Accent")

    # ---- handguard: polymer lower shroud + gunmetal vented top cover + hand stop + amber nose
    shroud = [(-0.018, 0.001), (0.018, 0.001), (0.0285, 0.012), (0.0285, 0.054), (0.024, 0.059),
              (-0.024, 0.059), (-0.0285, 0.054), (-0.0285, 0.012)]
    hg = k.add(W.loft_y_sub("Handguard", [(-0.166, shroud), (-0.352, shroud)], PO, bevel=0.0025, seg=2))
    cuts = []
    for s in (1, -1):
        cuts.append(W.bm_box((0.006, 0.15, 0.0036), W.mrot(loc=(s * 0.0296, -0.27, 0.036))))     # glow groove
        # angular lightening pockets (lower side, below the glow line)
        for yc in (-0.205, -0.258, -0.311):
            cuts.append(W.bm_profile([(yc + 0.020, 0.012), (yc - 0.016, 0.012), (yc - 0.022, 0.024),
                                      (yc + 0.014, 0.024)], 0.004, s * 0.0292))
    W.cut(hg, cuts)
    for s in (1, -1):
        k.add(W.box(f"HGGlow{s}", (0.0024, 0.146, 0.0024), (s * 0.0276, -0.27, 0.036), GL), "Accent")
    cover = [(-0.0255, 0.055), (0.0255, 0.055), (0.0265, 0.060), (0.017, 0.077), (-0.017, 0.077), (-0.0265, 0.060)]
    cv = W.loft_y("Cover", [(-0.170 - 0.186 * i / 12, cover) for i in range(13)], GM, bevel=0.0015, seg=1)
    W.cut(cv, W.slots_x([-0.19 - 0.017 * i for i in range(5)], 0.061, 0.08, 0.08, w=0.0065, slant=0.01)
          + W.slots_x([-0.30 - 0.017 * i for i in range(3)], 0.061, 0.08, 0.08, w=0.0065, slant=0.01))
    k.add(cv)
    nose_sec = [(-0.018, 0.001), (0.018, 0.001), (0.0285, 0.012), (0.0285, 0.056), (0.017, 0.077),
                (-0.017, 0.077), (-0.0285, 0.056), (-0.0285, 0.012)]
    nose = W.loft_y("Nose", [(-0.350, nose_sec), (-0.408, nose_sec)], PA, bevel=0.0025, seg=2,
                    yfun1=lambda x, z: (0.077 - z) * 0.42)
    W.cut(nose, [W.bm_cyl(0.0135, 0.12, 16, axis="Y", center=(0, -0.39, B)),
                 W.bm_box((0.07, 0.012, 0.004), W.mrot(-23, 0, 0, loc=(0, -0.382, 0.05)))])
    k.add(nose)
    k.add(W.profile("HandStop", [(-0.338, 0.006), (-0.352, -0.017), (-0.368, -0.019), (-0.380, 0.006)], 0.022,
                    mat=PO, bevel=0.002, seg=2, chamfer=0.002))
    side_screws(k, "HGScrew", [(-0.176, 0.018), (-0.338, 0.018)], 0.0285, GM, r=0.0019)

    # ---- barrel, gas block, front sight
    k.add(W.cyl("Barrel", 0.0105, 0.38, (0, -0.35, B), "Y", GM, verts=14, bevel=0.001, seg=1))
    k.add(W.cyl("GasTube", 0.0072, 0.1, (0, -0.395, 0.066), "Y", GM, verts=10, bevel=0.001, seg=1))
    gb = W.loft_y("GasBlock", [(-0.404, W.sec_rect(0.031, 0.028, 0.066, 0.008, 0.007)),
                               (-0.448, W.sec_rect(0.031, 0.028, 0.066, 0.008, 0.007))], GM, bevel=0.0016, seg=1)
    W.cut(gb, [W.bm_box((0.04, 0.004, 0.0025), W.mrot(loc=(0, -0.426, 0.030)))])
    k.add(gb)
    fs = W.profile("FSTower", [(-0.412, 0.062), (-0.446, 0.062), (-0.442, 0.100), (-0.432, 0.114),
                               (-0.418, 0.114), (-0.410, 0.092)], 0.027, mat=GM, bevel=0.0014, seg=1, chamfer=0.0015)
    W.cut(fs, [W.bm_box((0.012, 0.05, 0.04), W.mrot(loc=(0, -0.427, 0.112))),
               W.bm_box((0.05, 0.012, 0.012), W.mrot(loc=(0, -0.428, 0.083)))])
    k.add(fs)
    k.add(W.box("FSPost", (0.0034, 0.0045, 0.022), (0, -0.4275, 0.093), GM, bevel=0.0006, seg=1))
    k.add(W.cyl("FSDot", 0.0017, 0.0024, (0, -0.4252, 0.1025), "Y", GL, verts=8), "Accent")

    # ---- muzzle brake (big, ported) + amber collar
    bs = W.sec_rect(0.037, B - 0.019, B + 0.019, 0.010, 0.010)
    brake = W.loft_y("Brake", [(-0.503, W.sec_rect(0.030, B - 0.016, B + 0.016, 0.008, 0.008)),
                               (-0.513, bs), (-0.586, bs),
                               (-0.600, W.sec_rect(0.033, B - 0.017, B + 0.017, 0.009, 0.009))], GM, bevel=0.0016, seg=1)
    cuts = W.slots_x([-0.531, -0.550, -0.569], B - 0.0115, B + 0.0115, 0.06, w=0.0085)
    cuts.append(W.bm_cyl(0.0068, 0.04, 14, axis="Y", center=(0, -0.60, B)))
    cuts += [W.bm_box((0.013, 0.008, 0.014), W.mrot(loc=(0, y, B + 0.0205))) for y in (-0.541, -0.56)]
    W.cut(brake, cuts)
    k.add(brake)
    col = W.sec_rect(0.034, B - 0.018, B + 0.018, 0.009, 0.009)
    k.add(W.loft_y("BrakeCollar", [(-0.498, col), (-0.511, col)], PA, bevel=0.0012, seg=1))

    # ---- stock: angular skeleton, amber cheek riser, butt pad
    st = [(0.080, 0.066), (0.150, 0.066), (0.272, 0.064), (0.300, 0.061), (0.300, -0.078), (0.286, -0.088),
          (0.140, -0.046), (0.088, -0.020), (0.080, 0.004)]
    stock = W.profile("Stock", st, 0.032, mat=PO, bevel=0.0025, seg=2, chamfer=0.003)
    W.cut(stock, [W.bm_profile([(0.114, 0.047), (0.254, 0.045), (0.254, -0.058), (0.150, -0.022)], 0.06)]
          + [W.bm_profile([(0.268, 0.040), (0.290, 0.040), (0.290, -0.066), (0.268, -0.060)], 0.004, s_ * 0.016)
             for s_ in (1, -1)])
    k.add(stock)
    k.add(W.profile("Cheek", [(0.150, 0.062), (0.166, 0.080), (0.250, 0.080), (0.266, 0.062)], 0.028,
                    mat=PA, bevel=0.002, seg=2, chamfer=0.002))
    k.add(W.box("StockGlow", (0.0334, 0.1, 0.0022), (0, 0.19, 0.056), GL), "Accent")
    pad = W.profile("ButtPad", [(0.296, 0.064), (0.311, 0.062), (0.313, -0.082), (0.296, -0.090)], 0.036,
                    mat=PO, bevel=0.002, seg=1, chamfer=0.002)
    W.cut(pad, [W.bm_box((0.05, 0.01, 0.0035), W.mrot(loc=(0, 0.315, z))) for z in (-0.056, -0.036, -0.016, 0.004, 0.024, 0.044)])
    k.add(pad)
    k.add(W.box("StockBlock", (0.030, 0.014, 0.040), (0, 0.086, 0.038), GM, bevel=0.0015, seg=1))
    for s in (1, -1):
        k.add(W.cyl(f"QD{s}", 0.0055, 0.004, (s * 0.016, 0.275, -0.07), "X", GM, verts=12, bevel=0.0008, seg=1))

    for s_ in (1, -1):
        k.add(grip_panel(f"GripPanel{s_}", GM, s_, h0=0.03, h1=0.098, t0=-40, t1=30, lift0=-0.0004, lift1=0.0014))
    k.add(W.sweep("SlingLoop", [(0.0, 0.262, -0.070), (0.0, 0.276, -0.084), (0.0, 0.292, -0.084), (0.0, 0.296, -0.076)],
                  [(-0.004, -0.002), (0.004, -0.002), (0.004, 0.002), (-0.004, 0.002)], GM, bevel=0.0008, seg=1))
    # ---- small parts
    k.add(W.box("Selector", (0.003, 0.03, 0.006), (-0.0198, 0.042, 0.008), GM, bevel=0.001, seg=1, rot=(-18, 0, 0)))
    k.add(W.cyl("SelPivot", 0.0046, 0.004, (-0.0195, 0.054, 0.012), "X", GM, verts=10, bevel=0.0008, seg=1))
    k.add(W.box("MagRelease", (0.012, 0.007, 0.018), (0, -0.064, -0.02), GM, bevel=0.0015, seg=1))
    side_screws(k, "LScrew", [(0.068, 0.010), (-0.03, 0.004)], 0.0185, GM)
    side_screws(k, "UScrew", [(0.074, 0.032), (-0.086, 0.032)], 0.0176, GM)
    side_screws(k, "SScrew", [(0.10, 0.052), (0.285, 0.05)], 0.016, GM, r=0.0019)

    # ---- curved magazine (pivot = seating top-center)
    k.add(curved_mag("Mag", seat=(0, -0.097, 0.0), mat=PO, plate=PA, glow=GL), "Mag")
    k.pivot("Mag", (0, -0.097, 0.0))

    # ---- markers
    k.marker("Muzzle", (0, -0.600, B))
    k.marker("Eject", (-0.0185, -0.052, 0.048))
    k.marker("LeftHand", (0, -0.290, 0.030))
    k.marker("SightCam", (0, 0.200, 0.1035))
    k.finish(["Body", "Accent", "Mag", "Slide"])
    return k


# ============================================================================= W_Wraith (Phantom analogue)
def build_wraith():
    k = W.Kit("W_Wraith")
    GM, PO, OW = m_gunmetal(), m_polymer(), m_offwhite()
    GL = m_glow("Wraith", "#00F0FF", 5.0)
    B = 0.044

    # ---- grip group
    k.add(W.pistol_grip("Grip", PO))
    k.add(W.grip_base("GripCap", PO))
    k.add(W.trigger("Trigger", GM))
    k.add(W.trigger_guard("Guard", GM, y_front=-0.072, z_bot=-0.041, z_top=-0.004))

    # ---- lower receiver (gunmetal) with flared mag well
    low = [(0.070, 0.020), (0.070, 0.004), (0.050, -0.006), (0.020, -0.009), (-0.064, -0.009),
           (-0.066, -0.020), (-0.070, -0.028), (-0.124, -0.028), (-0.128, -0.018), (-0.134, 0.020)]
    lower = k.add(W.profile("Lower", low, 0.035, mat=GM, bevel=0.0018, seg=1, chamfer=0.0022))
    W.cut(lower, [W.bm_box((0.0285, 0.0505, 0.03), W.mrot(-6, 0, 0, loc=(0, -0.097, -0.028)))])
    k.add(W.box("MagRelease", (0.004, 0.009, 0.009), (0.0185, -0.058, 0.004), GM, bevel=0.0012, seg=1))
    k.add(W.box("BoltRel", (0.003, 0.016, 0.007), (0.0183, -0.028, 0.012), GM, bevel=0.001, seg=1, rot=(8, 0, 0)))

    # ---- monolithic upper: off-white shell from receiver to handguard (smooth rounded sections)
    def shell(hw, z0, z1, p=2.6):
        return W.sec_super(hw, (z1 - z0) / 2, 20, p, cz=(z0 + z1) / 2)
    up = [(0.078, shell(0.0165, 0.016, 0.066)), (0.064, shell(0.0178, 0.014, 0.074)),
          (-0.150, shell(0.0182, 0.014, 0.074)), (-0.176, shell(0.0272, 0.002, 0.075, 2.8)),
          (-0.380, shell(0.0272, 0.002, 0.075, 2.8)), (-0.398, shell(0.0255, 0.006, 0.071, 2.8))]
    up_rings = []
    for (ya, sa), (yb, sb) in zip(up[:-1], up[1:]):
        n = max(1, int(abs(yb - ya) / 0.02 + 0.5))
        for i in range(n):
            f = i / n
            up_rings.append(W.ring_y([(pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f) for pa, pb in zip(sa, sb)],
                                     ya + (yb - ya) * f))
    up_rings.append(W.ring_y(up[-1][1], up[-1][0]))
    upper = W.loft("Upper", up_rings, OW, bevel=0.002, seg=2)
    cuts = [W.bm_box((0.012, 0.062, 0.02), W.mrot(loc=(-0.021, -0.052, 0.046)))]          # ejection port
    for s_ in (1, -1):
        cuts.append(W.bm_box((0.004, 0.2, 0.0022), W.mrot(loc=(s_ * 0.0182, -0.04, 0.026))))  # panel groove
    ys = [-0.21 - 0.03 * i for i in range(5)]
    for y in ys:  # M-LOK style slots, upper side
        cuts.append(W.bm_profile([(y + 0.009, 0.047), (y - 0.009, 0.047), (y - 0.009, 0.059), (y + 0.009, 0.059)], 0.08))
    W.cut(upper, cuts)
    k.add(upper)
    # gunmetal keel under the handguard (two-tone) + glowing seam + flat top strip
    keel = W.loft("Keel", [W.ring_y(W.sec_super(0.0281, 0.0373, 20, 2.8, cz=0.0385), y) for y in (-0.182, -0.376)],
                  GM, bevel=0.0015, seg=1)
    W.cut(keel, [W.bm_box((0.08, 0.3, 0.08), W.mrot(loc=(0, -0.28, 0.0605)))])
    k.add(keel)
    for s_ in (1, -1):
        k.add(W.box(f"HGGlow{s_}", (0.003, 0.19, 0.0022), (s_ * 0.0268, -0.279, 0.0215), GL), "Accent")
    k.add(W.box("TopStrip", (0.024, 0.19, 0.004), (0, -0.276, 0.0755), GM, bevel=0.0012, seg=1))
    k.add(W.rail("Rail", 0.060, -0.170, 0.0735, mat=GM, tooth_bevel=False))
    for s_ in (1, -1):   # gunmetal receiver side plates (behind the port on the right)
        y_front = -0.016 if s_ < 0 else -0.120
        k.add(W.profile(f"SidePlate{s_}", [(0.056, 0.032), (y_front + 0.008, 0.032), (y_front, 0.040),
                                           (y_front, 0.062), (0.048, 0.062), (0.056, 0.054)], 0.004,
                        x0=s_ * 0.0181, mat=GM, bevel=0.0009, seg=1, chamfer=0.0012))
        k.add(W.box(f"PlateGlow{s_}", (0.0012, 0.026, 0.0022), (s_ * 0.0203, 0.026, 0.056), GL), "Accent")
    side_screws(k, "PScrew", [(0.046, 0.037)], 0.0201, GM, r=0.0017)
    k.add(W.cyl("FwdAssist", 0.0055, 0.008, (-0.0215, 0.02, 0.047), "X", GM, verts=12, bevel=0.001, seg=1))
    # hand stop / front lip
    k.add(W.profile("HandStop", [(-0.352, 0.008), (-0.362, -0.012), (-0.376, -0.014), (-0.388, 0.008)], 0.02,
                    mat=GM, bevel=0.002, seg=2, chamfer=0.002))
    side_screws(k, "HGScrew", [(-0.19, 0.03), (-0.37, 0.03)], 0.0272, GM, r=0.0019)
    side_screws(k, "LScrew", [(0.058, 0.009), (-0.034, 0.004)], 0.0175, GM, r=0.0019)

    # ---- Slide = bolt carrier in the port
    k.add(W.box("Carrier", (0.006, 0.064, 0.016), (-0.0135, -0.052, 0.046), GM, bevel=0.0012, seg=1), "Slide")
    k.add(W.box("CarrierNotch", (0.003, 0.02, 0.004), (-0.0162, -0.046, 0.046), PO, bevel=0.0006, seg=1), "Slide")
    k.pivot("Slide", (-0.0135, -0.052, 0.046))
    # brass deflector + T charging handle (static)
    k.add(W.box("Deflector", (0.008, 0.016, 0.016), (-0.019, -0.012, 0.058), OW, bevel=0.002, seg=2, rot=(0, 0, 0)))
    k.add(W.box("TCharge", (0.036, 0.012, 0.007), (0, 0.072, 0.062), GM, bevel=0.0015, seg=1))

    # ---- integrated suppressor (gunmetal) with glow rings + fluting
    sup_r = 0.0235
    k.add(W.revolve("Suppressor", W.grooved_profile(-0.36, -0.627, sup_r, (-0.44, -0.47, -0.50, -0.53, -0.56, -0.59),
                                                     gw=0.0034, gd=0.0022), 0.0, B, GM, verts=20, bevel=0.0009, seg=1))
    k.add(W.revolve("SupCap", [(-0.626, 0.0), (-0.626, sup_r + 0.0006), (-0.630, sup_r + 0.0014), (-0.645, sup_r + 0.0014),
                               (-0.650, sup_r - 0.001), (-0.650, 0.0068), (-0.630, 0.0068), (-0.630, 0.0)],
                    0.0, B, OW, verts=20, bevel=0.0012, seg=1))
    k.add(W.ring_y_tube("SupGlow", sup_r + 0.0006, sup_r - 0.002, 0.004, (0, -0.618, B), GL), "Accent")
    k.add(W.ring_y_tube("SupGlow2", sup_r + 0.0006, sup_r - 0.002, 0.004, (0, -0.402, B), GL), "Accent")

    # ---- holographic sight (on the rail): gunmetal base, off-white angled hood, glass, cyan reticle
    k.add(W.profile("HoloBase", [(-0.010, 0.079), (-0.092, 0.079), (-0.096, 0.088), (-0.006, 0.088)], 0.032,
                    mat=GM, bevel=0.0015, seg=1, chamfer=0.0015))
    shear = lambda x, z: -(z - 0.086) * 0.25
    win = W.sec_rect(0.027, 0.0915, 0.1175, 0.004, 0.004)
    k.add(W.tube_loft("HoloHood", [W.ring_y(W.sec_rect(0.036, 0.086, 0.124, 0.010, 0.003), -0.020),
                                   W.ring_y(W.sec_rect(0.036, 0.086, 0.128, 0.012, 0.003), -0.086, shear)],
                      [W.ring_y(win, -0.020), W.ring_y(win, -0.086, shear)], OW, bevel=0.0018, seg=2))
    k.add(W.box("HoloGlassR", (0.027, 0.0016, 0.026), (0, -0.028, 0.1045), m_glass()))
    k.add(W.box("HoloGlassF", (0.027, 0.0016, 0.026), (0, -0.078, 0.1045), m_glass()))
    k.add(W.cyl("HoloDot", 0.0013, 0.001, (0, -0.0772, 0.1045), "Y", GL, verts=10), "Accent")
    k.add(W.box("HoloStrip", (0.0372, 0.034, 0.0022), (0, -0.052, 0.0905), GL), "Accent")
    k.add(W.cyl("HoloKnob", 0.0048, 0.007, (0.0205, -0.064, 0.096), "X", GM, verts=10, bevel=0.0008, seg=1))
    k.add(W.box("HoloBtn", (0.006, 0.01, 0.005), (0, -0.036, 0.1265), GM, bevel=0.001, seg=1))

    # ---- stock: buffer tube + sculpted off-white stock + pad
    k.add(W.cyl("Buffer", 0.0145, 0.12, (0, 0.13, 0.042), "Y", GM, verts=16, bevel=0.0015, seg=1))
    st = [(0.140, 0.064), (0.292, 0.060), (0.300, 0.052), (0.300, -0.068), (0.290, -0.076), (0.225, -0.044),
          (0.175, 0.012), (0.140, 0.024)]
    stock = W.profile("Stock", st, 0.036, mat=OW, bevel=0.003, seg=2, chamfer=0.003)
    W.cut(stock, [W.bm_profile([(0.232, 0.030), (0.268, 0.030), (0.268, -0.044), (0.246, -0.030)], 0.06)])
    k.add(stock)
    k.add(W.profile("Cheek", [(0.160, 0.062), (0.170, 0.072), (0.262, 0.072), (0.276, 0.060)], 0.03, mat=GM,
                    bevel=0.002, seg=2, chamfer=0.002))
    k.add(W.profile("ButtPad", [(0.296, 0.056), (0.312, 0.054), (0.314, -0.074), (0.296, -0.08)], 0.038,
                    mat=PO, bevel=0.003, seg=2, chamfer=0.002))
    k.add(W.box("StockGlow", (0.0376, 0.07, 0.0022), (0, 0.235, 0.046), GL), "Accent")
    k.add(W.box("StockLatch", (0.012, 0.03, 0.01), (0, 0.155, 0.012), GM, bevel=0.0015, seg=1))

    # ---- straight magazine (polymer) + off-white base plate
    k.add(straight_mag("Mag", seat=(0, -0.097, 0.0), mat=PO, plate=OW, tilt=6.0, L=0.16), "Mag")
    k.pivot("Mag", (0, -0.097, 0.0))

    k.marker("Muzzle", (0, -0.650, B))
    k.marker("Eject", (-0.0185, -0.052, 0.046))
    k.marker("LeftHand", (0, -0.285, 0.030))
    k.marker("SightCam", (0, 0.122, 0.1045))
    k.finish(["Body", "Accent", "Mag", "Slide"])
    return k


# ============================================================================= W_Longshot (Operator analogue)
def build_longshot():
    k = W.Kit("W_Longshot")
    GM, PO, TN = m_gunmetal(), m_polymer(), m_tan()
    GL = m_glow("Longshot", "#2BFFB0", 5.0)
    GS = m_glass()
    B = 0.036      # bore / bolt axis
    SZ = 0.090     # scope axis

    # ---- grip group
    k.add(W.pistol_grip("Grip", PO))
    k.add(W.grip_base("GripCap", PO))
    k.add(W.trigger("Trigger", GM))
    k.add(W.trigger_guard("Guard", TN, y_front=-0.074, z_bot=-0.043, z_top=-0.006))

    # ---- chassis (tan): lower body with mag well, forend
    ch = [(0.090, 0.028), (0.090, 0.004), (0.060, -0.006), (0.024, -0.010), (-0.062, -0.010), (-0.066, -0.028),
          (-0.130, -0.028), (-0.140, -0.010), (-0.150, 0.028)]
    chassis = W.profile("Chassis", ch, 0.040, mat=TN, bevel=0.002, seg=1, chamfer=0.003)
    cuts = [W.bm_box((0.0305, 0.0605, 0.03), W.mrot(loc=(0, -0.098, -0.03))),
            W.bm_cyl(0.0182, 0.3, 20, axis="Y", center=(0, -0.03, B))]
    for s_ in (1, -1):
        cuts.append(W.bm_profile([(-0.08, -0.006), (-0.124, -0.006), (-0.128, 0.016), (-0.084, 0.016)], 0.004, s_ * 0.021))
    W.cut(chassis, cuts)
    k.add(chassis)
    fe = [(-0.021, -0.004), (0.021, -0.004), (0.027, 0.004), (0.028, 0.046), (0.021, 0.058), (-0.021, 0.058),
          (-0.028, 0.046), (-0.027, 0.004)]
    fore = W.loft_y_sub("Forend", [(-0.142, fe), (-0.440, fe), (-0.458, W.sec_rect(0.046, 0.0, 0.052, 0.01, 0.007))],
                        TN, bevel=0.0022, seg=1)
    cuts = []
    for s_ in (1, -1):   # hex vent pockets (recessed), upper side
        for y in [-0.20 - 0.028 * i for i in range(4)] + [-0.37, -0.40]:
            cuts.append(W.bm_profile([(y + 0.009, 0.036), (y + 0.004, 0.049), (y - 0.008, 0.049), (y - 0.013, 0.036),
                                      (y - 0.008, 0.024), (y + 0.004, 0.024)], 0.012, s_ * 0.029))
        cuts.append(W.bm_box((0.006, 0.23, 0.0034), W.mrot(loc=(s_ * 0.0292, -0.29, 0.010))))
    W.cut(fore, cuts)
    k.add(fore)
    for s_ in (1, -1):
        k.add(W.box(f"FEGlow{s_}", (0.0024, 0.226, 0.0024), (s_ * 0.0272, -0.29, 0.010), GL), "Accent")
    k.add(W.box("BipodRail", (0.018, 0.07, 0.006), (0, -0.405, -0.006), GM, bevel=0.0012, seg=1))
    side_screws(k, "FEScrew", [(-0.155, 0.04), (-0.43, 0.04)], 0.028, GM, r=0.0019)

    # ---- action (gunmetal cylinder) + scope base rail
    rec = W.cyl("Action", 0.0178, 0.23, (0, -0.035, B), "Y", GM, verts=20, bevel=0.0015, seg=1)
    W.cut(rec, [W.bm_box((0.014, 0.07, 0.016), W.mrot(loc=(-0.016, -0.03, B + 0.006))),      # ejection port
                W.bm_box((0.014, 0.028, 0.009), W.mrot(loc=(-0.016, 0.03, B - 0.002)))])      # bolt handle slot
    k.add(rec)
    k.add(W.rail("Rail", 0.074, -0.140, 0.052, width=0.022, mat=GM, tooth_bevel=False))
    k.add(W.box("RailBase", (0.024, 0.214, 0.006), (0, -0.033, 0.051), GM, bevel=0.0012, seg=1))
    k.add(W.cyl("BoltShroud", 0.0145, 0.03, (0, 0.094, B), "Y", GM, verts=16, bevel=0.0015, seg=1))

    # ---- Bolt (origin on the bolt axis): bolt body visible in the port + handle + knob
    bolt_y = 0.03
    k.add(W.cyl("BoltBody", 0.0125, 0.075, (0, -0.012, B), "Y", GM, verts=16, bevel=0.001, seg=1), "Bolt")
    k.add(W.sweep("BoltArm", [(-0.010, bolt_y, B), (-0.030, bolt_y + 0.004, B - 0.006), (-0.040, bolt_y + 0.010, B - 0.017)],
                  W.sec_circle(0.0042, 8), GM, bevel=0.0, side=W.VY), "Bolt")
    k.add(W.sphere("BoltKnob", 0.0115, (-0.045, bolt_y + 0.013, B - 0.024), PO, seg=14, rings=8, scale=(1, 1, 1.1)), "Bolt")
    k.pivot("Bolt", (0, bolt_y, B))

    # ---- fluted heavy barrel + big brake
    bar = W.cyl("Barrel", 0.0145, 0.64, (0, -0.465, B), "Y", GM, verts=18, bevel=0.0012, seg=1)
    cuts = []
    for a in (0, 60, 120, 180, 240, 300):
        c, s_ = math.cos(a * D2R), math.sin(a * D2R)
        M = Matrix.Translation((c * 0.0152, -0.61, B + s_ * 0.0152)) @ W.rot_to(W.VX, Vector((c, 0, s_))).to_4x4()
        cuts.append(W.bm_box((0.005, 0.26, 0.0045), M))
    W.cut(bar, cuts)
    k.add(bar)
    bs = W.sec_rect(0.042, B - 0.021, B + 0.021, 0.011, 0.011)
    brake = W.loft_y("Brake", [(-0.758, W.sec_rect(0.034, B - 0.017, B + 0.017, 0.009, 0.009)),
                               (-0.768, bs), (-0.838, bs), (-0.850, W.sec_rect(0.038, B - 0.019, B + 0.019, 0.01, 0.01))],
                     GM, bevel=0.0016, seg=1)
    cuts = W.slots_x([-0.785, -0.806, -0.827], B - 0.0135, B + 0.0135, 0.07, w=0.010)
    cuts.append(W.bm_cyl(0.0075, 0.04, 14, axis="Y", center=(0, -0.85, B)))
    W.cut(brake, cuts)
    k.add(brake)
    k.add(W.cyl("BrakeGlow", 0.0198, 0.004, (0, -0.763, B), "Y", GL, verts=16), "Accent")

    # ---- folded bipod under the barrel
    k.add(W.box("BipodHead", (0.03, 0.026, 0.016), (0, -0.412, -0.015), GM, bevel=0.002, seg=1))
    k.add(W.cyl("BipodPivot", 0.006, 0.036, (0, -0.42, -0.015), "X", GM, verts=12, bevel=0.001, seg=1))
    for s_ in (1, -1):
        k.add(W.cyl(f"Leg{s_}", 0.0056, 0.2, (s_ * 0.0115, -0.53, -0.009), "Y", GM, verts=10, bevel=0.0008, seg=1))
        k.add(W.cyl(f"LegIn{s_}", 0.0042, 0.07, (s_ * 0.0115, -0.655, -0.009), "Y", GM, verts=10, bevel=0.0006, seg=1))
        k.add(W.box(f"Foot{s_}", (0.012, 0.016, 0.012), (s_ * 0.0115, -0.694, -0.011), PO, bevel=0.002, seg=2))
    k.add(W.box("LegClip", (0.034, 0.01, 0.01), (0, -0.60, -0.004), GM, bevel=0.0015, seg=1))

    # ---- precision stock (tan) + cheek riser + pad + monopod
    st = [(0.086, 0.050), (0.300, 0.048), (0.338, 0.046), (0.350, 0.036), (0.350, -0.096), (0.336, -0.106),
          (0.262, -0.090), (0.205, -0.062), (0.150, -0.045), (0.112, -0.040), (0.086, -0.014)]
    stock = W.profile("Stock", st, 0.036, mat=TN, bevel=0.003, seg=2, chamfer=0.003)
    W.cut(stock, [W.bm_profile([(0.118, 0.030), (0.170, 0.030), (0.178, -0.022), (0.124, -0.022)], 0.06),
                  W.bm_profile([(0.200, 0.030), (0.314, 0.030), (0.314, -0.074), (0.262, -0.070), (0.214, -0.040)], 0.06)])
    k.add(stock)
    k.add(W.profile("Cheek", [(0.168, 0.058), (0.182, 0.074), (0.302, 0.074), (0.312, 0.058)], 0.032, mat=GM,
                    bevel=0.002, seg=2, chamfer=0.002))
    for y in (0.20, 0.28):
        k.add(W.cyl(f"CheekPost{y}", 0.0045, 0.014, (0, y, 0.053), "Z", GM, verts=10))
    k.add(W.box("CheekGlow", (0.0328, 0.1, 0.0022), (0, 0.242, 0.0665), GL), "Accent")
    k.add(W.profile("ButtPad", [(0.346, 0.050), (0.364, 0.048), (0.366, -0.100), (0.346, -0.108)], 0.04,
                    mat=PO, bevel=0.003, seg=2, chamfer=0.002))
    k.add(W.cyl("Monopod", 0.006, 0.03, (0, 0.30, -0.098), "Z", GM, verts=10, bevel=0.001, seg=1))
    k.add(W.box("StockBlock", (0.034, 0.02, 0.05), (0, 0.092, 0.024), GM, bevel=0.0015, seg=1))
    side_screws(k, "SScrew", [(0.10, 0.03), (0.33, 0.03)], 0.018, GM, r=0.0019)

    # ---- scope: tube, bells, turrets, rings; separate ScopeLens (glass discs)
    def tube_st(pairs, n=20):
        return [W.ring_y(W.sec_circle(r, n, 0.0, SZ), y) for y, r in pairs]
    k.add(W.loft("ScopeTube", tube_st([(-0.272, 0.0290), (-0.272, 0.0312), (-0.196, 0.0312), (-0.186, 0.0300),
                                       (-0.146, 0.0176), (0.086, 0.0176), (0.108, 0.0226), (0.160, 0.0226),
                                       (0.160, 0.0206)]), GM, bevel=0.0012, seg=1))
    k.add(W.cyl("ObjRim", 0.0322, 0.014, (0, -0.266, SZ), "Y", PO, verts=20, bevel=0.0012, seg=1))
    W.cut(k.roles["Body"][-1], [W.bm_cyl(0.0268, 0.04, 20, axis="Y", center=(0, -0.276, SZ))])
    k.add(W.cyl("EyeCup", 0.0240, 0.02, (0, 0.168, SZ), "Y", PO, verts=20, bevel=0.0015, seg=1))
    W.cut(k.roles["Body"][-1], [W.bm_cyl(0.0188, 0.04, 20, axis="Y", center=(0, 0.180, SZ))])
    k.add(W.cyl("ScopeGlow", 0.0316, 0.004, (0, -0.205, SZ), "Y", GL, verts=20), "Accent")
    k.add(W.cyl("ScopeGlow2", 0.0230, 0.003, (0, 0.13, SZ), "Y", GL, verts=20), "Accent")
    # turrets (elevation top, windage right, parallax left)
    for nm, axis, cen in (("TurretE", "Z", (0, -0.03, SZ + 0.024)), ("TurretW", "-X", (-0.024, -0.03, SZ)),
                          ("TurretP", "X", (0.024, -0.03, SZ))):
        k.add(W.cyl(nm + "Base", 0.0105, 0.014, cen, axis, GM, verts=14, bevel=0.001, seg=1))
        tip = Vector(cen) + W.axis_vec(axis) * 0.010
        k.add(W.cyl(nm, 0.0132, 0.012, tip, axis, GM, verts=16, bevel=0.0015, seg=1))
        k.add(W.cyl(nm + "Cap", 0.0070, 0.004, Vector(cen) + W.axis_vec(axis) * 0.0165, axis, GL, verts=12))
    for y in (-0.100, 0.046):
        ring = W.cyl(f"Ring{y}", 0.0222, 0.016, (0, y, SZ), "Y", GM, verts=16, bevel=0.0015, seg=1)
        W.cut(ring, [W.bm_cyl(0.0172, 0.03, 16, axis="Y", center=(0, y, SZ))])
        k.add(ring)
        k.add(W.box(f"RingBase{y}", (0.022, 0.016, 0.018), (0, y, 0.0655), GM, bevel=0.0015, seg=1))
        k.add(W.box(f"RingClamp{y}", (0.008, 0.012, 0.01), (-0.015, y, 0.062), GM, bevel=0.001, seg=1))
    lens = [W.cyl("LensFront", 0.0270, 0.003, (0, -0.262, SZ), "Y", GS, verts=20),
            W.cyl("LensRear", 0.0190, 0.003, (0, 0.168, SZ), "Y", GS, verts=20)]
    k.add(lens, "ScopeLens")
    k.pivot("ScopeLens", (0, 0.168, SZ))

    # ---- box magazine
    k.add(straight_mag("Mag", seat=(0, -0.098, 0.0), mat=PO, plate=TN, tilt=0.0, L=0.066, width=0.028, depth=0.058,
                       ribs=False), "Mag")
    k.pivot("Mag", (0, -0.098, 0.0))

    k.marker("Muzzle", (0, -0.850, B))
    k.marker("Eject", (-0.0178, -0.030, B + 0.006))
    k.marker("LeftHand", (0, -0.330, 0.024))
    k.marker("SightCam", (0, 0.300, SZ))
    k.finish(["Body", "Accent", "Mag", "Bolt", "ScopeLens"])
    return k


def knurl_cyl(name, r, h, center, axis, mat, n=20, depth=0.0012):
    """Cylinder with a ridged (knurled) side, along axis."""
    sec = []
    for i in range(n * 2):
        a = math.pi * 2 * i / (n * 2)
        rr = r if i % 2 == 0 else r - depth
        sec.append((rr * math.cos(a), rr * math.sin(a)))
    rings = [[Vector((x, z, zz)) for x, z in sec] for zz in (-h / 2, h / 2)]
    bm = W.bm_loft(rings)
    M = W.rot_to(W.VZ, W.axis_vec(axis)).to_4x4()
    M.translation = Vector(center)
    W.xform(bm, M)
    return W.obj(name, bm, mat, bevel=0.0008, seg=1, angle=50.0)


# ============================================================================= W_Hornet (Spectre analogue)
def build_hornet():
    k = W.Kit("W_Hornet")
    GM, PO = m_gunmetal(), m_polymer()
    PA, GL = m_paint("Hornet", "#FF2E88"), m_glow("Hornet", "#FF2E88", 5.0)
    B = 0.040

    k.add(W.pistol_grip("Grip", PO))
    k.add(W.grip_base("GripCap", PO))
    k.add(W.trigger("Trigger", GM))
    k.add(W.trigger_guard("Guard", PO, y_front=-0.068, z_bot=-0.041, z_top=-0.004))

    # ---- lower (polymer) with mag well in front of the trigger guard
    low = [(0.058, 0.018), (0.058, 0.002), (0.040, -0.008), (0.016, -0.009), (-0.062, -0.009),
           (-0.064, -0.024), (-0.106, -0.024), (-0.112, -0.010), (-0.118, 0.018)]
    lower = k.add(W.profile("Lower", low, 0.034, mat=PO, bevel=0.002, seg=1, chamfer=0.0022))
    W.cut(lower, [W.bm_box((0.0255, 0.0365, 0.03), W.mrot(-4, 0, 0, loc=(0, -0.085, -0.024)))])
    # ---- upper (gunmetal): boxy, angular front
    up = [(0.060, W.sec_rect(0.032, 0.014, 0.062, 0.009, 0.002)), (-0.120, W.sec_rect(0.032, 0.014, 0.066, 0.009, 0.002)),
          (-0.128, W.sec_rect(0.030, 0.016, 0.060, 0.010, 0.003))]
    upper = W.loft("Upper", [W.ring_y(sec, y) for y, sec in up], GM, bevel=0.0018, seg=1)
    cuts = [W.bm_box((0.012, 0.046, 0.017), W.mrot(loc=(-0.0195, -0.036, 0.042))),     # ejection port
            W.bm_box((0.012, 0.066, 0.0062), W.mrot(loc=(-0.0195, -0.104, 0.052)))]    # charging slot
    for s_ in (1, -1):
        cuts.append(W.bm_box((0.004, 0.17, 0.002), W.mrot(loc=(s_ * 0.016, -0.03, 0.022))))
    W.cut(upper, cuts)
    k.add(upper)
    k.add(W.rail("Rail", 0.040, -0.115, 0.064, mat=GM, width=0.02, tooth_bevel=False))
    # ---- handguard (polymer) + magenta paint panels + glow
    hg = [(-0.018, 0.002), (0.018, 0.002), (0.0275, 0.012), (0.0275, 0.048), (0.019, 0.062), (-0.019, 0.062),
          (-0.0275, 0.048), (-0.0275, 0.012)]
    hgo = W.loft_y_sub("Handguard", [(-0.114, hg), (-0.214, hg)], PO, bevel=0.0025, seg=2,
                       yfun1=lambda x, z: (0.062 - z) * 0.3)
    W.cut(hgo, W.slots_x([-0.132, -0.146, -0.160, -0.174], 0.036, 0.052, 0.08, w=0.0055, slant=-0.008))
    k.add(hgo)
    for s_ in (1, -1):
        k.add(W.profile(f"Panel{s_}", [(-0.120, 0.008), (-0.196, 0.008), (-0.19, 0.030), (-0.124, 0.030)], 0.004,
                        x0=s_ * 0.0272, mat=PA, bevel=0.0012, seg=1))
        k.add(W.box(f"HGGlow{s_}", (0.002, 0.056, 0.0022), (s_ * 0.0288, -0.157, 0.019), GL), "Accent")
    # ---- charging knob (Slide), right side
    k.add(W.box("ChargeStem", (0.014, 0.008, 0.0055), (-0.022, -0.132, 0.052), GM, bevel=0.001, seg=1), "Slide")
    k.add(W.cyl("ChargeKnob", 0.0058, 0.01, (-0.031, -0.132, 0.052), "X", PA, verts=12, bevel=0.0012, seg=1), "Slide")
    k.add(W.box("Bolt", (0.005, 0.042, 0.013), (-0.0142, -0.036, 0.042), GM, bevel=0.001, seg=1), "Slide")
    k.pivot("Slide", (-0.0142, -0.036, 0.042))
    # ---- suppressor (thick) with ring grooves + glow ring
    sr = 0.0225
    k.add(W.revolve("Suppressor", W.grooved_profile(-0.19, -0.336, sr, (-0.232, -0.25, -0.268, -0.286, -0.304),
                                                     gw=0.0032, gd=0.002), 0.0, B, GM, verts=20, bevel=0.0009, seg=1))
    k.add(W.cyl("SupCollar", sr + 0.002, 0.018, (0, -0.199, B), "Y", PO, verts=20, bevel=0.0015, seg=1))
    k.add(W.ring_y_tube("SupGlow", sr + 0.0006, sr - 0.002, 0.004, (0, -0.325, B), GL), "Accent")
    k.add(W.revolve("SupCap", [(-0.335, 0.0), (-0.335, sr + 0.0004), (-0.338, sr + 0.0012), (-0.346, sr + 0.0012),
                               (-0.350, sr - 0.0015), (-0.350, 0.006), (-0.334, 0.006), (-0.334, 0.0)],
                    0.0, B, PA, verts=20, bevel=0.0012, seg=1))
    # ---- mini reflex sight
    k.add(W.box("RDBase", (0.022, 0.034, 0.008), (0, -0.035, 0.071), GM, bevel=0.0015, seg=1))
    rd_out = W.sec_rect(0.024, 0.074, 0.103, 0.006, 0.002)
    rd_in = W.sec_rect(0.018, 0.0795, 0.0975, 0.003, 0.003)
    k.add(W.tube_loft("RDHood", [W.ring_y(rd_out, -0.022), W.ring_y(rd_out, -0.050, lambda x, z: (z - 0.074) * 0.3)],
                      [W.ring_y(rd_in, -0.022), W.ring_y(rd_in, -0.050, lambda x, z: (z - 0.074) * 0.3)], PO,
                      bevel=0.0012, seg=1))
    k.add(W.box("RDGlass", (0.018, 0.0014, 0.017), (0, -0.046, 0.0885), m_glass(), rot=(-12, 0, 0)))
    k.add(W.cyl("RDDot", 0.0011, 0.001, (0, -0.0452, 0.0885), "Y", GL, verts=10), "Accent")
    k.add(W.box("RDBtn", (0.004, 0.006, 0.004), (0.0125, -0.03, 0.079), PA, bevel=0.0008, seg=1))
    # ---- folding skeleton stock (two side loops + butt)
    for s_ in (1, -1):
        loop = [(s_ * 0.0125, 0.052, 0.050), (s_ * 0.0125, 0.188, 0.050), (s_ * 0.0125, 0.188, -0.040),
                (s_ * 0.0125, 0.150, -0.030), (s_ * 0.0125, 0.052, 0.008)]
        k.add(W.sweep(f"StockLoop{s_}", loop, [(-0.003, -0.0045), (0.003, -0.0045), (0.003, 0.0045), (-0.003, 0.0045)],
                      GM, bevel=0.0012, seg=1, closed=True))
    k.add(W.profile("ButtPlate", [(0.184, 0.058), (0.198, 0.056), (0.200, -0.050), (0.184, -0.052)], 0.036,
                    mat=PO, bevel=0.0025, seg=2, chamfer=0.002))
    k.add(W.box("ButtPanel", (0.0372, 0.008, 0.05), (0, 0.191, 0.004), PA, bevel=0.0012, seg=1))
    k.add(W.box("Hinge", (0.03, 0.014, 0.05), (0, 0.058, 0.03), GM, bevel=0.002, seg=1))
    k.add(W.cyl("HingePin", 0.004, 0.034, (0, 0.058, 0.012), "X", GM, verts=10, bevel=0.0008, seg=1))
    side_screws(k, "LScrew", [(0.046, 0.006), (-0.1, 0.004)], 0.017, GM, r=0.0019)
    side_screws(k, "UScrew", [(0.05, 0.03), (-0.1, 0.03)], 0.016, GM, r=0.0018)
    # ---- straight SMG mag, slight forward tilt
    k.add(straight_mag("Mag", seat=(0, -0.085, 0.0), mat=PO, plate=PA, tilt=4.0, L=0.15, width=0.0245, depth=0.036,
                       glow=GL), "Mag")
    k.pivot("Mag", (0, -0.085, 0.0))

    k.marker("Muzzle", (0, -0.350, B))
    k.marker("Eject", (-0.017, -0.036, 0.042))
    k.marker("LeftHand", (0, -0.166, 0.030))
    k.marker("SightCam", (0, 0.105, 0.0885))
    k.finish(["Body", "Accent", "Mag", "Slide"])
    return k


# ============================================================================= W_Breaker (Judge analogue)
def build_breaker():
    k = W.Kit("W_Breaker")
    GM, PO = m_gunmetal(), m_polymer()
    PA, GL = m_paint("Breaker", "#FF6A1A"), m_glow("Breaker", "#FF6A1A", 5.0)
    B = 0.050

    k.add(W.pistol_grip("Grip", PO))
    k.add(W.grip_base("GripCap", PO))
    k.add(W.trigger("Trigger", GM))
    k.add(W.trigger_guard("Guard", PO, y_front=-0.072, z_bot=-0.042, z_top=-0.006))

    # ---- bulky receiver: polymer lower + gunmetal upper + orange side armor
    low = [(0.080, 0.024), (0.080, 0.004), (0.060, -0.007), (0.020, -0.010), (-0.066, -0.010),
           (-0.070, -0.030), (-0.150, -0.030), (-0.160, -0.012), (-0.172, 0.024)]
    lower = k.add(W.profile("Lower", low, 0.046, mat=PO, bevel=0.0025, seg=1, chamfer=0.003))
    W.cut(lower, [W.bm_box((0.0405, 0.0725, 0.03), W.mrot(loc=(0, -0.110, -0.03)))])
    up = [(0.084, W.sec_rect(0.044, 0.020, 0.080, 0.012, 0.002)), (0.064, W.sec_rect(0.046, 0.020, 0.094, 0.013, 0.002)),
          (-0.176, W.sec_rect(0.046, 0.020, 0.094, 0.013, 0.002)), (-0.192, W.sec_rect(0.042, 0.022, 0.088, 0.013, 0.003))]
    upper = W.loft("Upper", [W.ring_y(sec, y) for y, sec in up], GM, bevel=0.002, seg=1)
    cuts = [W.bm_box((0.012, 0.07, 0.024), W.mrot(loc=(-0.0255, -0.06, 0.058)))]    # shell port (right)
    W.cut(upper, cuts)
    k.add(upper)
    for s_ in (1, -1):   # orange armor panels on the receiver sides (raised, chamfered)
        k.add(W.profile(f"SideArmor{s_}", [(0.070, 0.026), (-0.004, 0.026), (-0.040, 0.050), (-0.040, 0.078),
                                           (0.030, 0.078), (0.070, 0.060)], 0.006, x0=s_ * 0.0232, mat=PA,
                        bevel=0.0012, seg=1, chamfer=0.0018))
        k.add(W.box(f"ArmorBolt{s_}a", (0.004, 0.006, 0.006), (s_ * 0.0265, 0.058, 0.034), GM, bevel=0.0012, seg=1))
        k.add(W.box(f"ArmorBolt{s_}b", (0.004, 0.006, 0.006), (s_ * 0.0265, -0.030, 0.071), GM, bevel=0.0012, seg=1))
    k.add(W.box("SideGlowL", (0.0012, 0.05, 0.0026), (0.0269, 0.022, 0.0405), GL), "Accent")
    k.add(W.box("SideGlowR", (0.0012, 0.05, 0.0026), (-0.0269, 0.022, 0.0405), GL), "Accent")
    k.add(W.rail("Rail", 0.060, -0.170, 0.094, width=0.022, mat=GM, tooth_bevel=False))
    # ---- Slide = bolt handle in the shell port
    k.add(W.box("BoltFace", (0.006, 0.07, 0.02), (-0.0205, -0.06, 0.058), GM, bevel=0.0012, seg=1), "Slide")
    k.add(W.box("BoltHandle", (0.02, 0.009, 0.008), (-0.032, -0.086, 0.058), GM, bevel=0.0012, seg=1), "Slide")
    k.add(W.cyl("BoltKnob", 0.0065, 0.012, (-0.044, -0.086, 0.058), "X", PA, verts=12, bevel=0.0015, seg=1), "Slide")
    k.pivot("Slide", (-0.0205, -0.06, 0.058))
    # ---- barrel shroud: big rounded box with large vents
    sh = W.sec_rect(0.052, 0.022, 0.086, 0.014, 0.010)
    shroud = W.loft_y_sub("Shroud", [(-0.186, sh), (-0.414, sh)], GM, bevel=0.0022, seg=1)
    W.cut(shroud, W.slots_x([-0.215 - 0.04 * i for i in range(5)], 0.046, 0.074, 0.1, w=0.020)
          + [W.bm_cyl(0.019, 0.1, 16, axis="Y", center=(0, -0.42, B))])
    k.add(shroud)
    k.add(W.cyl("Barrel", 0.0165, 0.24, (0, -0.30, B), "Y", m_steel(), verts=16, bevel=0.001, seg=1))
    for s_ in (1, -1):
        k.add(W.profile(f"ShroudStripe{s_}", [(-0.19, 0.030), (-0.40, 0.030), (-0.40, 0.038), (-0.19, 0.038)], 0.004,
                        x0=s_ * 0.0255, mat=PA, bevel=0.001, seg=1))
    # ---- wide muzzle device (crenellated)
    mz = W.revolve("MuzzleDevice", [(-0.404, 0.0165), (-0.404, 0.024), (-0.430, 0.030), (-0.492, 0.031), (-0.500, 0.029),
                                     (-0.500, 0.0205), (-0.470, 0.0205), (-0.470, 0.0165)], 0.0, B, GM, verts=20,
                   bevel=0.0012, seg=1)
    cuts = []
    for a in range(0, 360, 60):
        M = Matrix.Translation((0, -0.495, B)) @ Matrix.Rotation((a + 30) * D2R, 4, "Y")
        cuts.append(W.bm_box((0.012, 0.016, 0.08), M))
    cuts += W.slots_x([-0.448], B - 0.011, B + 0.011, 0.09, w=0.014)
    W.cut(mz, cuts)
    k.add(mz)
    k.add(W.ring_y_tube("MuzzleGlow", 0.0306, 0.024, 0.004, (0, -0.426, B), GL), "Accent")
    # ---- ribbed forend (left hand) under the shroud
    fr = []
    for i, y in enumerate([-0.220 + -0.012 * j for j in range(12)]):
        r = 0.028 if i % 2 == 0 else 0.0262
        fr.append(W.ring_y(W.sec_circle(r, 16, 0, 0.022), y))
    fr = [W.ring_y(W.sec_circle(0.024, 16, 0, 0.022), -0.214)] + fr + [W.ring_y(W.sec_circle(0.024, 16, 0, 0.022), -0.358)]
    k.add(W.loft("Forend", fr, PO, bevel=0.0015, seg=1, angle=40.0))
    k.add(W.box("ForendRail", (0.02, 0.15, 0.012), (0, -0.287, 0.044), GM, bevel=0.0015, seg=1))
    # ---- front + rear sights
    k.add(W.profile("FrontSight", [(-0.396, 0.086), (-0.412, 0.086), (-0.410, 0.1045), (-0.400, 0.1045)], 0.01, mat=GM,
                    bevel=0.001, seg=1))
    k.add(W.sphere("FrontBead", 0.0028, (0, -0.405, 0.107), GL, seg=10, rings=6), "Accent")
    rs = W.profile("RearSight", [(0.020, 0.100), (-0.010, 0.100), (-0.010, 0.1155), (0.014, 0.1155)], 0.028, mat=GM,
                   bevel=0.0015, seg=1, chamfer=0.0012)
    W.cut(rs, [W.bm_cyl(0.0055, 0.06, 14, axis="Y", center=(0, 0.0, 0.107))])
    k.add(rs)
    # ---- chunky stock with orange cheek + recoil pad
    st = [(0.080, 0.084), (0.230, 0.074), (0.246, 0.070), (0.246, -0.074), (0.232, -0.082), (0.150, -0.050),
          (0.090, -0.018), (0.080, 0.006)]
    stock = W.profile("Stock", st, 0.042, mat=PO, bevel=0.003, seg=2, chamfer=0.004)
    W.cut(stock, [W.bm_profile([(0.118, 0.040), (0.208, 0.036), (0.208, -0.046), (0.150, -0.022)], 0.06)])
    k.add(stock)
    k.add(W.profile("Cheek", [(0.110, 0.078), (0.120, 0.092), (0.214, 0.086), (0.226, 0.072)], 0.034, mat=PA,
                    bevel=0.002, seg=2, chamfer=0.002))
    k.add(W.profile("Pad", [(0.242, 0.074), (0.262, 0.072), (0.264, -0.078), (0.242, -0.086)], 0.046, mat=PO,
                    bevel=0.004, seg=2, chamfer=0.003))
    k.add(W.box("StockGlow", (0.0436, 0.07, 0.0022), (0, 0.165, 0.056), GL), "Accent")
    side_screws(k, "LScrew", [(0.066, 0.012), (-0.03, 0.004), (-0.14, 0.004)], 0.023, GM, r=0.0022)
    side_screws(k, "SScrew", [(-0.2, 0.03), (-0.4, 0.03)], 0.026, GM, r=0.002)
    # ---- box mag
    k.add(box_mag("Mag", seat=(0, -0.110, 0.0), mat=PO, plate=PA, glow=GL), "Mag")
    k.pivot("Mag", (0, -0.110, 0.0))

    k.marker("Muzzle", (0, -0.500, B))
    k.marker("Eject", (-0.0235, -0.060, 0.058))
    k.marker("LeftHand", (0, -0.287, 0.022))
    k.marker("SightCam", (0, 0.150, 0.107))
    k.finish(["Body", "Accent", "Mag", "Slide"])
    return k


def box_mag(name, seat, mat, plate, glow=None, w=0.040, d=0.072, L=0.105):
    P = Vector(seat)
    sec = W.sec_rect(w, -d / 2, d / 2, 0.005, 0.005)

    def ring(z, gw=0.0, gd=0.0):
        s2 = W.sec_rect(w + gw, -(d + gd) / 2, (d + gd) / 2, 0.005, 0.005)
        return [Vector((P.x + a, P.y + b, z)) for a, b in s2]
    body = W.loft(name + "_Body", [ring(P.z + 0.01), ring(P.z - L + 0.012)], mat, bevel=0.0025, seg=2)
    W.cut(body, [W.bm_box((0.01, 0.05, 0.004), W.mrot(loc=(sx * (w / 2), P.y, P.z - z)))
                 for sx in (1, -1) for z in (0.045, 0.058, 0.071)])
    plate_o = W.loft(name + "_Plate", [ring(P.z - L + 0.014, 0.004, 0.006), ring(P.z - L + 0.012, 0.007, 0.009),
                                       ring(P.z - L - 0.004, 0.007, 0.009), ring(P.z - L - 0.006, 0.004, 0.005)],
                     plate, bevel=0.002, seg=1)
    parts = [body, plate_o]
    if glow is not None:
        parts.append(W.box(name + "_Glow", (w + 0.0012, 0.012, 0.026), (P.x, P.y + d / 2 - 0.012, P.z - 0.07), glow))
    return parts


# ============================================================================= pistols
def grip_panel(name, mat, side=1, h0=0.028, h1=0.098, t0=-38.0, t1=38.0, lift0=-0.0004, lift1=0.0016, rows=5, cols=5):
    """Texture panel conforming to the grip side (side=+1 left/+X, -1 right)."""
    grid = []
    for i in range(rows):
        h = h0 + (h1 - h0) * i / (rows - 1)
        row = []
        for j in range(cols):
            t = t0 + (t1 - t0) * j / (cols - 1)
            tt = t if side > 0 else 180.0 - t
            u, v = W.grip_uv(tt, h)
            row.append(W.grip_point(h, u, v))
        grid.append(row)
    flip = W.VX.dot((grid[1][0] - grid[0][0]).cross(grid[0][1] - grid[0][0])) * side < 0
    return W.sheet(name, grid, lift0, lift1, mat, bevel=0.0009, seg=1, flip=flip)


def pistol_mag(name, mat, plate, h_top=0.004, h_bot=0.113, glow=None):
    """Mag running inside the grip along the grip axis (hidden) + visible base plate."""
    rings = [W.grip_ring(h, 12, -0.0045) for h in (h_top, h_bot)]
    body = W.loft(name + "_Body", rings, mat, bevel=0.0015, seg=1)
    pl = W.loft(name + "_Plate", [W.grip_ring(h_bot - 0.001, 16, 0.0005), W.grip_ring(h_bot + 0.001, 16, 0.0022),
                                  W.grip_ring(h_bot + 0.010, 16, 0.0022), W.grip_ring(h_bot + 0.012, 16, 0.0)],
                plate, bevel=0.0018, seg=2)
    return [body, pl]


def build_dart():
    k = W.Kit("W_Dart")
    GM, PO, OW = m_gunmetal(), m_polymer(), m_offwhite()
    GL = m_glow("Dart", "#DDF6FF", 3.0)
    B = 0.030   # bore

    # ---- frame (polymer): grip + dust cover + trigger guard + beavertail
    k.add(W.pistol_grip("Grip", PO, h1=0.112))
    fr = [(0.036, 0.013), (0.040, 0.004), (0.032, -0.004), (0.016, -0.006), (-0.020, -0.006), (-0.026, -0.004),
          (-0.074, -0.004), (-0.080, 0.002), (-0.150, 0.002), (-0.152, 0.013)]
    frame = W.profile("Frame", fr, 0.026, mat=PO, bevel=0.0018, seg=1, chamfer=0.0016)
    W.cut(frame, [W.bm_box((0.01, 0.006, 0.004), W.mrot(loc=(0, y, 0.0005))) for y in (-0.095, -0.11, -0.125)])
    k.add(frame)
    k.add(W.trigger("Trigger", GM, width=0.0062))
    k.add(W.trigger_guard("Guard", PO, y_front=-0.072, z_bot=-0.040, z_top=0.0, width=0.0105, th=0.0056))
    # grip side inserts (off-white, subtle two-tone) + backstrap
    for s_ in (1, -1):
        k.add(grip_panel(f"GripPanel{s_}", OW, s_, h0=0.040, h1=0.094, t0=-32, t1=24))
    # ---- slide (gunmetal): chamfered top, serrations, ejection port
    sl = [(0.038, W.sec_rect(0.0235, 0.012, 0.0445, 0.006, 0.0015)), (-0.152, W.sec_rect(0.0235, 0.012, 0.0445, 0.006, 0.0015)),
          (-0.160, W.sec_rect(0.0215, 0.013, 0.0425, 0.006, 0.0015))]
    slide = W.loft("SlideBody", [W.ring_y(sec, y) for y, sec in sl], GM, bevel=0.0014, seg=1)
    cuts = [W.bm_box((0.014, 0.042, 0.012), W.mrot(loc=(-0.007, -0.034, 0.044))),              # ejection port (top right)
            W.bm_cyl(0.0048, 0.03, 12, axis="Y", center=(0, -0.162, B))]                       # bore
    for i in range(5):
        for s_ in (1, -1):
            cuts.append(W.bm_box((0.004, 0.0024, 0.02), W.mrot(0, 0, 0, loc=(s_ * 0.0118, 0.028 - 0.0055 * i, 0.03))))
            if i < 3:
                cuts.append(W.bm_box((0.004, 0.0024, 0.016), W.mrot(0, 0, 0, loc=(s_ * 0.0118, -0.128 - 0.0055 * i, 0.03))))
    W.cut(slide, cuts)
    k.add(slide, "Slide")
    k.add(W.box("BarrelHood", (0.0125, 0.042, 0.009), (-0.0005, -0.034, 0.0395), m_steel(), bevel=0.001, seg=1), "Slide")
    k.add(W.profile("RearSight", [(0.034, 0.0445), (0.020, 0.0445), (0.022, 0.052), (0.034, 0.052)], 0.022, mat=GM,
                    bevel=0.0012, seg=1), "Slide")
    W.cut(k.roles["Slide"][-1], [W.bm_box((0.004, 0.03, 0.01), W.mrot(loc=(0, 0.027, 0.053)))])
    k.add(W.profile("FrontSight", [(-0.146, 0.0445), (-0.154, 0.0445), (-0.152, 0.0515), (-0.147, 0.0515)], 0.0045,
                    mat=GM, bevel=0.0008, seg=1), "Slide")
    for x in (0.0065, -0.0065):
        k.add(W.cyl(f"RSDot{x}", 0.0013, 0.0015, (x, 0.0198, 0.0495), "Y", GL, verts=8), "Slide")
    k.add(W.cyl("FSDot", 0.0013, 0.0015, (0, -0.1455, 0.0495), "Y", GL, verts=8), "Slide")
    for s_ in (1, -1):
        k.add(W.box(f"SlideLine{s_}", (0.0008, 0.05, 0.0012), (s_ * 0.0118, -0.095, 0.0215), GL), "Slide")
    k.pivot("Slide", (0, 0.0, B))
    k.add(W.box("SlideStop", (0.004, 0.016, 0.005), (0.0138, -0.032, 0.008), GM, bevel=0.001, seg=1))
    k.add(W.box("Takedown", (0.003, 0.008, 0.005), (0.0135, -0.052, 0.006), GM, bevel=0.0008, seg=1))
    side_screws(k, "FPin", [(-0.004, 0.006), (0.024, 0.006)], 0.0132, GM, r=0.0016)
    # ---- magazine in the grip
    k.add(pistol_mag("Mag", PO, OW), "Mag")
    k.pivot("Mag", tuple(W.GA * 0.004))

    k.marker("Muzzle", (0, -0.160, B))
    k.marker("Eject", (-0.009, -0.034, 0.042))
    k.marker("LeftHand", (0.012, -0.010, -0.072))
    k.marker("SightCam", (0, 0.170, 0.0495))
    k.finish(["Body", "Mag", "Slide"])
    return k


def build_warden():
    k = W.Kit("W_Warden")
    GM, TN, ST = m_gunmetal(), m_tan(), m_steel()
    GL = m_glow("Warden", "#FF7A45", 3.0)
    B = 0.038            # bore
    CZ = B - 0.0135      # cylinder axis
    CY0, CY1 = -0.010, -0.054

    # ---- grip (tan) + grip frame (gunmetal backstrap)
    k.add(W.pistol_grip("Grip", TN, h1=0.108))
    k.add(W.grip_base("GripCap", GM, h=0.108, th=0.007))
    def bs_ring(h):
        ring = W.grip_ring(h, 20, 0.0014)
        return [ring[i] for i in (16, 17, 18, 19, 0, 1, 2, 3, 4)] + [W.grip_point(h, 0.0, -0.006)]
    k.add(W.loft("Backstrap", [bs_ring(h) for h in (-0.012, 0.1085)], GM, bevel=0.0012, seg=1))

    # ---- frame (gunmetal) side profile with cylinder window
    fr = [(0.036, 0.040), (0.036, 0.004), (0.026, -0.006), (-0.020, -0.006), (-0.074, -0.004), (-0.076, 0.0),
          (-0.076, 0.058), (0.010, 0.058), (0.030, 0.052)]
    frame = W.profile("Frame", fr, 0.030, mat=GM, bevel=0.0018, seg=1, chamfer=0.002)
    W.cut(frame, [W.bm_box((0.05, CY0 - CY1 + 0.004, 0.047), W.mrot(loc=(0, (CY0 + CY1) / 2, CZ + 0.001))),
                  W.bm_box((0.012, 0.016, 0.008), W.mrot(loc=(0, 0.024, 0.058)))])
    k.add(frame)
    k.add(W.trigger("Trigger", ST, width=0.0065))
    k.add(W.trigger_guard("Guard", GM, y_front=-0.070, z_bot=-0.041, z_top=-0.002, width=0.0105, th=0.006))
    # ---- heavy barrel with underlug + vent rib + glow line
    def bsec(sc=1.0, lug=0.031):
        return [(-0.0075 * sc, B - lug), (0.0075 * sc, B - lug), (0.0085 * sc, B - min(lug, 0.012)),
                (0.0122 * sc, B - 0.006), (0.0122 * sc, B + 0.004), (0.0105 * sc, B + 0.011), (0.0060 * sc, B + 0.0135),
                (-0.0060 * sc, B + 0.0135), (-0.0105 * sc, B + 0.011), (-0.0122 * sc, B + 0.004),
                (-0.0122 * sc, B - 0.006), (-0.0085 * sc, B - min(lug, 0.012))]
    barrel = W.loft_y("Barrel", [(-0.068, bsec(1.0)), (-0.196, bsec(1.0)), (-0.222, bsec(1.0, 0.019)),
                                 (-0.236, bsec(1.0, 0.0125)), (-0.242, bsec(0.9, 0.012))], GM, bevel=0.0016, seg=1)
    W.cut(barrel, [W.bm_box((0.03, 0.12, 0.0022), W.mrot(loc=(0, -0.132, B - 0.0145)))])
    W.cut(barrel, [W.bm_cyl(0.0062, 0.05, 14, axis="Y", center=(0, -0.24, B))])
    k.add(barrel)
    rib = W.box("Rib", (0.0085, 0.172, 0.0065), (0, -0.152, B + 0.0155), GM, bevel=0.0012, seg=1)
    W.cut(rib, [W.bm_box((0.02, 0.011, 0.005), W.mrot(loc=(0, -0.085 - 0.021 * i, B + 0.0175))) for i in range(7)])
    k.add(rib)
    k.add(W.box("RibBase", (0.012, 0.172, 0.003), (0, -0.152, B + 0.0125), GM, bevel=0.0008, seg=1))
    for s_ in (1, -1):
        k.add(W.box(f"BarrelGlow{s_}", (0.0010, 0.12, 0.0016), (s_ * 0.0084, -0.160, B - 0.021), GL), "Accent")
    k.add(W.profile("FrontSight", [(-0.220, B + 0.018), (-0.236, B + 0.018), (-0.236, B + 0.028), (-0.227, B + 0.028)],
                    0.0045, mat=GM, bevel=0.0008, seg=1))
    k.add(W.box("FSInsert", (0.0048, 0.0025, 0.004), (0, -0.2285, B + 0.0245), GL), "Accent")
    rs = W.box("RearSight", (0.016, 0.012, 0.008), (0, 0.016, 0.062), GM, bevel=0.0012, seg=1)
    W.cut(rs, [W.bm_box((0.004, 0.02, 0.006), W.mrot(loc=(0, 0.016, 0.066)))])
    k.add(rs)
    k.add(W.cyl("EjectorRod", 0.0034, 0.02, (0, -0.064, B - 0.022), "Y", ST, verts=10, bevel=0.0006, seg=1))
    k.add(W.cyl("CraneLatch", 0.0045, 0.006, (0.0155, 0.004, 0.026), "X", GM, verts=12, bevel=0.0008, seg=1))
    side_screws(k, "FScrew", [(0.024, 0.010), (-0.066, 0.006), (0.004, 0.049)], 0.015, GM, r=0.0018)
    # ---- cylinder (Mag), pivot on its axis
    cyl_len = CY0 - CY1
    cy = W.cyl("Cylinder", 0.0215, cyl_len - 0.001, (0, (CY0 + CY1) / 2, CZ), "Y", ST, verts=24, bevel=0.0018, seg=2)
    cuts = []
    for i in range(6):
        a = (i * 60 + 30) * D2R
        cuts.append(W.bm_cyl(0.0052, cyl_len * 0.62, 10, axis="Y",
                             center=(0.0215 * math.cos(a) * 1.02, (CY0 + CY1) / 2, CZ + 0.0215 * math.sin(a) * 1.02)))
        a2 = (i * 60 + 90) * D2R
        cuts.append(W.bm_cyl(0.0042, 0.01, 10, axis="Y", center=(0.0133 * math.cos(a2), CY1, CZ + 0.0133 * math.sin(a2))))
    W.cut(cy, cuts)
    k.add(cy, "Mag")
    k.add(W.cyl("CylAxle", 0.004, 0.012, (0, CY1 - 0.004, CZ), "Y", GM, verts=10, bevel=0.0006, seg=1), "Mag")
    k.pivot("Mag", (0, (CY0 + CY1) / 2, CZ))
    # ---- hammer (Slide), pivot at its base
    ham = W.profile("Hammer", [(0.030, 0.034), (0.020, 0.036), (0.020, 0.050), (0.030, 0.058), (0.046, 0.062),
                               (0.050, 0.056), (0.040, 0.048), (0.038, 0.034)], 0.009, mat=ST, bevel=0.0012, seg=1)
    k.add(ham, "Slide")
    k.pivot("Slide", (0, 0.030, 0.034))

    k.marker("Muzzle", (0, -0.242, B))
    k.marker("Eject", (-0.016, (CY0 + CY1) / 2, CZ))
    k.marker("LeftHand", (0.012, -0.010, -0.072))
    k.marker("SightCam", (0, 0.170, 0.066))
    k.finish(["Body", "Accent", "Mag", "Slide"])
    return k


# ============================================================================= W_Knife
def build_knife():
    k = W.Kit("W_Knife")
    GM, PO, ST = m_gunmetal(), m_polymer(), m_steel()
    GL = m_glow("Knife", "#00F0FF", 6.0)
    up, fw = -W.GA, W.GF          # blade axis (up/forward) and edge direction

    def P(s_, w, x=0.0):
        return up * s_ + fw * w + W.VX * x

    # ---- handle: slimmer superellipse section along the grip axis, finger swells
    rings = []
    for h, sw in ((0.004, 1.0), (0.012, 1.02), (0.03, 0.97), (0.05, 1.03), (0.07, 0.99), (0.09, 1.04), (0.1, 1.02)):
        sec = W.sec_super(0.0128 * sw, 0.0195 * sw, 16, 2.6)
        rings.append([W.GA * h + W.VX * a + W.GF * b for a, b in sec])
    handle = W.loft("Handle", rings, PO, bevel=0.002, seg=2)
    W.cut(handle, [W.bm_box((0.04, 0.05, 0.0028), W.frame(W.GA * h, x=W.VX, y=W.GF)) for h in (0.026, 0.046, 0.066, 0.086)])
    k.add(handle)
    for s_ in (1, -1):   # gunmetal side scales
        k.add(grip_panel_knife(f"Scale{s_}", GM, s_))
    # ---- guard + pommel
    gp = [(-0.016, 0.0), (0.030, 0.0), (0.034, 0.006), (0.026, 0.012), (-0.014, 0.012), (-0.02, 0.006)]
    guard = W.loft("Guard", [[W.GA * 0.006 + up * z + fw * w + W.VX * x for x, (w, z) in
                              ((x, pp) for pp in gp)] for x in (0.009, -0.009)], GM, bevel=0.0015, seg=1)
    k.add(guard)
    pom = W.loft("Pommel", [[W.GA * h + W.VX * a + W.GF * b for a, b in W.sec_super(r * 0.0128 / 0.0195, r, 16, 2.4)]
                            for h, r in ((0.098, 0.0205), (0.104, 0.021), (0.114, 0.017), (0.118, 0.010))], GM,
                 bevel=0.0015, seg=1)
    k.add(pom)
    k.add(W.obj("Breaker", W.bm_cyl(0.0035, 0.01, 8, 0.001, axis=W.GA, center=W.GA * 0.121), ST, bevel=0.0005, seg=1))
    # ---- blade: tanto profile, V-ground; the cutting edge is a separate emissive strip
    S_T, S_TIP = 0.152, 0.205       # tanto corner / tip station

    def blade_profile(s_):
        ws = -0.0115 if s_ < 0.165 else -0.0115 + (s_ - 0.165) / (S_TIP - 0.165) * 0.008
        we = 0.0195 if s_ < S_T else 0.0195 - (s_ - S_T) / (S_TIP - S_T) * 0.0231
        return ws, we
    stations = [-0.004, 0.006, 0.03, 0.06, 0.09, 0.12, 0.142, S_T, 0.165, 0.178, 0.19, 0.199]
    body, edge = [], []
    for st_ in stations:
        ws, we = blade_profile(st_)
        t = 0.0060 * (1.0 - 0.6 * max(0.0, (st_ - 0.14) / 0.065))
        wg = ws + (we - ws) * 0.42
        wcut = we - 0.0030
        tc = t * 0.2 + 0.0008
        body.append([P(st_, ws, -t / 2), P(st_, ws, t / 2), P(st_, wg, t / 2), P(st_, wcut, tc / 2),
                     P(st_, wcut, -tc / 2), P(st_, wg, -t / 2)])
        edge.append([P(st_, wcut - 0.0004, -tc / 2), P(st_, wcut - 0.0004, tc / 2), P(st_, we, 0.00035),
                     P(st_, we, -0.00035)])
    tip = P(S_TIP, -0.0035)
    blade = W.loft("Blade", body, ST, bevel=0.0008, seg=1, angle=25.0)
    # sci-fi cutout window + spine notch
    win = [P(0.034, -0.004), P(0.086, -0.004), P(0.080, 0.004), P(0.040, 0.004)]
    wbm = W.bm_hull(win + [p + W.VX * 0.02 for p in win] + [p - W.VX * 0.02 for p in win])
    W.cut(blade, [wbm])
    k.add(blade)
    k.add(W.hull("BladeTip", body[-1] + [tip], ST, bevel=0.0, angle=25.0))
    k.add(W.loft("Edge", edge, GL, angle=25.0), "Accent")
    k.add(W.hull("EdgeTip", edge[-1] + [tip + fw * 0.0004], GL, angle=25.0), "Accent")
    # glowing inlay line in the window + spine serrations
    k.add(W.obj("WindowGlow", W.bm_box((0.0016, 0.0016, 0.05), W.frame(P(0.060, 0.0), x=W.VX, z=up)), GL), "Accent")
    for i in range(5):
        k.add(W.obj(f"Tooth{i}", W.bm_box((0.0045, 0.006, 0.006), W.frame(P(0.10 + 0.011 * i, -0.0125), x=W.VX, z=up)
                                           @ W.mrot(45, 0, 0)), ST, bevel=0.0004, seg=1))
    k.finish(["Body", "Accent"])
    return k


def grip_panel_knife(name, mat, side):
    grid = []
    for h in (0.018, 0.036, 0.056, 0.076, 0.094):
        row = []
        for t in (-35, -12, 12, 35):
            tt = (t if side > 0 else 180 - t) * D2R
            c, s_ = math.cos(tt), math.sin(tt)
            u = 0.0128 * math.copysign(abs(c) ** (2 / 2.6), c)
            v = 0.0195 * math.copysign(abs(s_) ** (2 / 2.6), s_)
            row.append(W.GA * h + W.VX * u + W.GF * v)
        grid.append(row)
    flip = W.VX.dot((grid[1][0] - grid[0][0]).cross(grid[0][1] - grid[0][0])) * side < 0
    return W.sheet(name, grid, 0.0002, 0.0022, mat, bevel=0.0008, seg=1, flip=flip)


# ============================================================================= P_Spike
def build_spike():
    k = W.Kit("P_Spike")
    GM, PO, OW = m_gunmetal(), m_polymer(), m_offwhite()
    CORE = R.mat("M_Wpn_Spike_Core", "#FF2E88", metallic=0.0, roughness=0.15, emission="#FF2E88", emission_strength=6.0)
    GL = m_glow("Spike", "#FF2E88", 4.0)

    def octo(r, z, rot=22.5, n=8):
        return [Vector((r * math.cos((rot + 360.0 * i / n) * D2R), r * math.sin((rot + 360.0 * i / n) * D2R), z)) for i in range(n)]
    # ---- heavy base + 4 fins/legs
    k.add(W.loft("Base", [octo(0.118, 0.0), octo(0.124, 0.012), octo(0.124, 0.030), octo(0.104, 0.046)], GM,
                 bevel=0.004, seg=2))
    for i in range(4):
        a = (45 + 90 * i) * D2R
        d = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-d.y, d.x, 0))
        prof = [(0.07, 0.0), (0.178, 0.0), (0.182, 0.012), (0.12, 0.05), (0.08, 0.086), (0.064, 0.086)]
        rings = [[d * r + Vector((0, 0, z)) + side * (x) for r, z in prof] for x in (0.013, -0.013)]
        k.add(W.loft(f"Fin{i}", rings, GM, bevel=0.003, seg=1))
        t3 = (d * -0.062 + Vector((0, 0, 0.038))).normalized()
        n3 = (d * 0.038 + Vector((0, 0, 0.062))).normalized()
        k.add(W.obj(f"FinGlow{i}", W.bm_box((0.05, 0.010, 0.003), W.frame(d * 0.151 + Vector((0, 0, 0.031)) + n3 * 0.0004,
                                                                           x=t3, y=side)), GL), "Accent")
        k.add(W.obj(f"Foot{i}", W.bm_box((0.03, 0.034, 0.008), W.frame(d * 0.168 + Vector((0, 0, 0.004)), x=d, y=side)),
                    PO, bevel=0.002, seg=1))
    # ---- lower body with keypad (back, +Y) and screen
    k.add(W.loft("LowerBody", [octo(0.094, 0.040), octo(0.094, 0.108), octo(0.082, 0.120)], PO, bevel=0.003, seg=2))
    kp_c = Vector((0, 0.0868, 0.076))
    k.add(W.box("KeyPanel", (0.07, 0.006, 0.058), kp_c, OW, bevel=0.002, seg=1))
    for r_ in range(3):
        for c_ in range(3):
            k.add(W.box(f"Key{r_}{c_}", (0.012, 0.006, 0.009), kp_c + Vector((-0.017 + 0.017 * c_, 0.004, 0.012 - 0.0125 * r_)),
                        GM, bevel=0.0012, seg=1))
    k.add(W.box("Screen", (0.05, 0.003, 0.009), kp_c + Vector((0, 0.0035, 0.026)), GL), "Accent")
    k.add(W.box("KeyEnter", (0.012, 0.006, 0.02), kp_c + Vector((0.028, 0.004, 0.0)), GL), "Accent")
    # ---- cage around the core: 6 ribs between collars
    k.add(W.loft("CollarLow", [octo(0.078, 0.116), octo(0.078, 0.134), octo(0.066, 0.142)], GM, bevel=0.003, seg=1))
    k.add(W.loft("CollarHigh", [octo(0.066, 0.278), octo(0.078, 0.286), octo(0.078, 0.302)], GM, bevel=0.003, seg=1))
    for i in range(6):
        a = (360.0 * i / 6 + 30) * D2R
        d = Vector((math.cos(a), math.sin(a), 0))
        path = [d * 0.066 + Vector((0, 0, 0.13)), d * 0.074 + Vector((0, 0, 0.21)), d * 0.066 + Vector((0, 0, 0.29))]
        k.add(W.sweep(f"Rib{i}", path, [(-0.006, -0.004), (0.006, -0.004), (0.006, 0.004), (-0.006, 0.004)], GM,
                      bevel=0.0015, seg=1, side=Vector((-d.y, d.x, 0))))
    k.add(W.cyl("CoreSocketL", 0.03, 0.02, (0, 0, 0.148), "Z", GM, verts=12, bevel=0.002, seg=1))
    k.add(W.cyl("CoreSocketH", 0.03, 0.02, (0, 0, 0.272), "Z", GM, verts=12, bevel=0.002, seg=1))
    # ---- Core: elongated hexagonal crystal (own object)
    hexa = [Vector((0.026 * math.cos(i * math.pi / 3), 0.026 * math.sin(i * math.pi / 3), 0)) for i in range(6)]
    core_pts = [p + Vector((0, 0, 0.18)) for p in hexa] + [p + Vector((0, 0, 0.24)) for p in hexa] + \
               [Vector((0, 0, 0.140)), Vector((0, 0, 0.282))]
    k.add(W.hull("CoreCrystal", core_pts, CORE, bevel=0.0, angle=20.0), "Core")
    k.pivot("Core", (0, 0, 0.21))
    # ---- Ring: segmented rotating ring with glow ticks (own object, pivot on the vertical axis)
    for i in range(8):
        a0, a1 = 360.0 * i / 8 + 4, 360.0 * (i + 1) / 8 - 4
        seg_pts = []
        for zz, ri, ro in ((0.198, 0.088, 0.104), (0.222, 0.088, 0.104)):
            for j in range(4):
                a = (a0 + (a1 - a0) * j / 3) * D2R
                seg_pts += [Vector((ri * math.cos(a), ri * math.sin(a), zz)), Vector((ro * math.cos(a), ro * math.sin(a), zz))]
        k.add(W.hull(f"RingSeg{i}", seg_pts, GM, bevel=0.0015, seg=1), "Ring")
        am = (a0 + a1) / 2 * D2R
        k.add(W.obj(f"RingTick{i}", W.bm_box((0.003, 0.018, 0.012), W.frame(Vector((0.1045 * math.cos(am), 0.1045 * math.sin(am), 0.21)),
                                                                           x=Vector((math.cos(am), math.sin(am), 0)), z=W.VZ)), GL), "Ring")
    for i in range(3):
        a = (120 * i + 90) * D2R
        k.add(W.obj(f"RingArm{i}", W.bm_box((0.026, 0.008, 0.006), W.frame(Vector((0.078 * math.cos(a), 0.078 * math.sin(a), 0.21)),
                                                                          x=Vector((math.cos(a), math.sin(a), 0)), z=W.VZ)), GM,
                    bevel=0.001, seg=1), "Ring")
    k.pivot("Ring", (0, 0, 0.21))
    # ---- top cap + spike tip
    k.add(W.loft("TopCap", [octo(0.07, 0.300), octo(0.074, 0.312), octo(0.06, 0.330), octo(0.03, 0.338)], PO,
                 bevel=0.003, seg=1))
    k.add(W.loft("Tip", [octo(0.028, 0.334, 0.0, 4), octo(0.02, 0.37, 0.0, 4), octo(0.001, 0.402, 0.0, 4)], GM,
                 bevel=0.0015, seg=1, angle=30.0))
    k.add(W.obj("TipGlow", W.bm_box((0.041, 0.041, 0.004), W.mrot(0, 0, 45, loc=(0, 0, 0.342))), GL), "Accent")
    # ---- side D-handle (right side, -X) following the grip convention
    HM = Vector((-0.152, 0.0, 0.262))
    hs = [-0.006, 0.004]
    for h0 in (0.022, 0.044, 0.066, 0.088):
        hs += [h0 - 0.004, h0 - 0.002, h0 + 0.002, h0 + 0.004]
    hs += [0.1, 0.106]
    hr = []
    for h in hs:
        rib = any(abs(h - h0) < 0.0025 for h0 in (0.022, 0.044, 0.066, 0.088))
        hr.append([HM + p for p in W.grip_ring(h, 16, -0.0015 if rib else -0.003)])
    k.add(W.loft("HandleBar", hr, PO, bevel=0.002, seg=1))
    top_a = HM + W.GA * -0.004 + W.VX * 0.012
    bot_a = HM + W.GA * 0.103 + W.VX * 0.012
    k.add(W.sweep("HandleTop", [top_a + W.VX * -0.004, Vector((-0.06, top_a.y, top_a.z))],
                  [(-0.012, -0.007), (0.012, -0.007), (0.012, 0.007), (-0.012, 0.007)], GM, bevel=0.002, seg=1,
                  side=W.VY))
    k.add(W.sweep("HandleBot", [bot_a + W.VX * -0.004, Vector((-0.06, bot_a.y, bot_a.z))],
                  [(-0.012, -0.007), (0.012, -0.007), (0.012, 0.007), (-0.012, 0.007)], GM, bevel=0.002, seg=1,
                  side=W.VY))
    k.marker("Handle", tuple(HM))
    k.finish(["Body", "Accent", "Core", "Ring"])
    return k


def straight_mag(name, seat, mat, plate, tilt=6.0, L=0.16, width=0.028, depth=0.050, ribs=True, glow=None):
    P0 = Vector(seat)
    d = Vector((0, -math.sin(tilt * D2R), -math.cos(tilt * D2R)))
    n = Vector((0, -math.cos(tilt * D2R), math.sin(tilt * D2R)))

    def ring(s, gw=0.0, gd=0.0):
        M = W.frame(P0 + d * s, x=W.VX, z=-n)
        return W.ring_frame(W.sec_rect(width + gw, -(depth + gd) / 2, (depth + gd) / 2, 0.004, 0.004), M)
    st = [(-0.01, 0), (0.03, 0)]
    if ribs:
        for r0 in (0.06, 0.1):
            st += [(r0 - 0.006, 0), (r0 - 0.004, 1), (r0 + 0.004, 1), (r0 + 0.006, 0)]
    st += [(L - 0.012, 0)]
    body = W.loft(name + "_Body", [ring(s_, 0.0025 * b) for s_, b in st], mat, bevel=0.002, seg=2)
    pl = W.loft(name + "_Plate", [ring(L - 0.014, 0.004, 0.006), ring(L - 0.012, 0.006, 0.009),
                                  ring(L + 0.004, 0.006, 0.009), ring(L + 0.006, 0.003, 0.005)], plate, bevel=0.002, seg=1)
    parts = [body, pl]
    if glow is not None:
        M = W.frame(P0 + d * 0.075, x=W.VX, z=-n)
        parts.append(W.obj(name + "_Glow", W.bm_box((width + 0.0012, 0.028, 0.0035), M), glow))
    return parts


def curved_mag(name, seat, mat, plate, glow=None, depth=0.052, width=0.030, L=0.205, radius=0.42,
               tilt=6.0, ribs=(0.06, 0.1, 0.14), well=0.026):
    """AK-style curved magazine as one object (body + ribs + base plate [+ glow window])."""
    P0 = Vector(seat)
    d0 = Vector((0, -math.sin(tilt * D2R), -math.cos(tilt * D2R)))
    n0 = Vector((0, -math.cos(tilt * D2R), math.sin(tilt * D2R)))
    C = P0 + n0 * radius

    def at(s, grow_w=0.0, grow_d=0.0):
        ph = s / radius
        n = (n0 * math.cos(ph) - d0 * math.sin(ph))
        P = C - n * radius
        dd = depth + 0.006 * (s / L) + grow_d
        ww = width + grow_w
        M = W.frame(P, x=W.VX, z=-n)
        return W.ring_frame(W.sec_rect(ww, -dd / 2, dd / 2, 0.004, 0.004), M)

    st = [-0.012, well]
    for r0 in ribs:
        st += [r0 - 0.006, r0 - 0.004, r0 + 0.004, r0 + 0.006]
    st += [L - 0.012]
    rings = []
    for s in st:
        bump = any(r0 - 0.0045 < s < r0 + 0.0045 for r0 in ribs)
        rings.append(at(s, 0.0028 if bump else 0.0))
    body = W.loft(name + "_Body", rings, mat, bevel=0.0022)
    parts = [body]
    parts.append(W.loft(name + "_Plate", [at(L - 0.014, 0.004, 0.006), at(L - 0.012, 0.006, 0.008),
                                         at(L + 0.004, 0.006, 0.008), at(L + 0.006, 0.003, 0.004)], plate, bevel=0.002))
    if glow is not None:
        ph = 0.035 / radius
        n = (n0 * math.cos(ph) - d0 * math.sin(ph))
        P = C - n * radius
        M = W.frame(P, x=W.VX, z=-n)
        parts.append(W.obj(name + "_Glow", W.bm_box((width + 0.0012, 0.004, 0.018), M), glow))
    return parts


# ============================================================================= FP arms
def fp_mats():
    return dict(
        glove=R.mat("M_FP_Glove", "#2A2E36", metallic=0.0, roughness=0.7),
        sleeve=R.mat("M_FP_Sleeve", "#2B313D", metallic=0.0, roughness=0.85),
        armor=R.mat("M_FP_Armor", "#737B88", metallic=0.5, roughness=0.42),
        accent=R.mat("M_FP_Accent", "#00F0FF", metallic=0.0, roughness=0.4, emission="#00F0FF", emission_strength=5.0),
    )


RF = 0.0092            # finger half-thickness
R_WRIST = Vector((0.0, 0.052, -0.050))
L_WRIST = Vector((0.030, 0.060, -0.046))


def grip_center(h):
    return W.GA * h


def outward_from_axis(p, axis_pt, axis_dir):
    d = Vector(p) - Vector(axis_pt)
    d = d - axis_dir * d.dot(axis_dir)
    return d.normalized()


def finger(parts, M, name, J, dorsal_fn, widths, plate=True, nail=True):
    """3 phalanges between joints J[0..3] + knuckle plate on the proximal + small tip plate."""
    w0, w1, w2, w3 = widths
    segs = [(J[0], J[1], w0, w1), (J[1], J[2], w1, w2), (J[2], J[3], w2, w3)]
    for i, (a, b, wa, wb) in enumerate(segs):
        d = dorsal_fn((a + b) / 2)
        ext1 = 0.0035 if i < 2 else 0.006
        parts.append(W.finger_segment(f"{name}{i}", a, b, d, wa, wa * 0.92, wb, wb * 0.9, M["glove"],
                                      ext0=0.0045, ext1=ext1, bevel=0.0026 if i < 2 else 0.0032))
    if plate:
        a, b = J[0], J[1]
        d = dorsal_fn((a + b) / 2)
        L = (b - a).length
        parts.append(W.plate_on(f"{name}Plate", a, b, d, w0 * 1.04, L * 0.5, 0.0034, w0 * 0.42, M["armor"], along=0.22))
    if nail:
        a, b = J[2], J[3]
        d = dorsal_fn((a + b) / 2)
        L = (b - a).length
        parts.append(W.plate_on(f"{name}Nail", a, b, d, w3 * 0.8, L * 0.7, 0.0022, w3 * 0.38, M["armor"], along=0.6))


def right_hand_joints():
    J = {}
    specs = (("Middle", 0.047, (0.036, 0.024, 0.02), 124.0), ("Ring", 0.069, (0.034, 0.022, 0.019), 128.0),
             ("Pinky", 0.090, (0.029, 0.019, 0.017), 136.0))
    for name, h, L, t0 in specs:
        cont = W.grip_offset_contour(h, RF + 0.0008)
        J[name] = W.walk_contour(cont, t0, L, -1)
    # index: proximal runs forward along the right side, middle phalanx crosses in front of the trigger
    J["Index"] = [Vector((-0.0215, -0.017, -0.021)), Vector((-0.0235, -0.056, -0.0205)),
                  Vector((-0.0035, -0.0478, -0.0205)), Vector((0.0115, -0.0375, -0.021))]
    # thumb: base inside the thenar, runs forward on the left (+X) side
    J["Thumb"] = [Vector((0.016, 0.034, -0.030)), Vector((0.0255, 0.010, -0.0165)), Vector((0.0285, -0.017, -0.0105)),
                  Vector((0.0265, -0.041, -0.0105))]
    return J


def palm_patch(knuckles, wrist, out_dir, rows=5, cols=5, bulge=0.004):
    """Grid (rows along knuckle->wrist, cols across the hand) of the back-of-hand surface."""
    grid = []
    for i in range(rows):
        v = i / (rows - 1)
        row = []
        for j in range(cols):
            u = j / (cols - 1)
            k = W.polyline_at(knuckles, u)
            w = W.polyline_at(wrist, u)
            p = k.lerp(w, v)
            p += Vector(out_dir).normalized() * bulge * math.sin(math.pi * v) * (0.6 + 0.4 * math.sin(math.pi * u))
            row.append(p)
        grid.append(row)
    return grid


def _sheet_flip(grid, want):
    a = grid[1][0] - grid[0][0]
    b = grid[0][1] - grid[0][0]
    return a.cross(b).dot(want) < 0


def build_hand_r(M):
    parts = []
    J = right_hand_joints()

    def grip_dorsal(p):
        h = (Vector(p)).dot(W.GA)
        return outward_from_axis(p, grip_center(h), W.GA)

    def index_dorsal(p):
        return (Vector(p) - Vector((0.0, -0.036, -0.02))).normalized() * 0.6 + Vector((-0.4, 0, 0.25))

    def thumb_dorsal(p):
        return Vector((0.55, 0.1, 0.8)).normalized()

    finger(parts, M, "Index", J["Index"], index_dorsal, (0.0178, 0.0168, 0.0158, 0.0145))
    finger(parts, M, "Middle", J["Middle"], grip_dorsal, (0.0186, 0.0176, 0.0164, 0.0150))
    finger(parts, M, "Ring", J["Ring"], grip_dorsal, (0.0178, 0.0168, 0.0156, 0.0144))
    finger(parts, M, "Pinky", J["Pinky"], grip_dorsal, (0.0160, 0.0150, 0.0140, 0.0130))
    finger(parts, M, "Thumb", J["Thumb"], thumb_dorsal, (0.0215, 0.0195, 0.0180, 0.0160), plate=False)

    # palm: dorsal surface patch from the knuckle curve to the wrist arc (shared by hull + armor plate)
    wc = R_WRIST
    kd = []
    for n in ("Index", "Middle", "Ring", "Pinky"):
        j = J[n][0]
        d = grip_dorsal(j) if n != "Index" else Vector((-0.85, -0.15, 0.35)).normalized()
        kd.append(j + d * RF * 0.9)
    wd = [wc + Vector((-0.021, -0.004, 0.022)), wc + Vector((-0.0235, -0.004, 0.0)), wc + Vector((-0.021, -0.004, -0.024))]
    patch = palm_patch(kd, wd, Vector((-1, 0.15, 0)), bulge=0.004)
    pts = [p for row in patch for p in row]
    for n in ("Index", "Middle", "Ring", "Pinky"):
        j = J[n][0]
        d = grip_dorsal(j) if n != "Index" else Vector((-0.85, -0.15, 0.35)).normalized()
        pts += [j - d * RF * 0.3, j + W.GA * 0.006, j - W.GA * 0.006]
    for i in range(10):
        a_ = 2 * math.pi * i / 10
        pts.append(wc + Vector((0.021 * math.cos(a_), -0.006, 0.027 * math.sin(a_))))
    pts += [Vector((-0.010, 0.046, -0.090)), Vector((0.004, 0.050, -0.084))]   # heel of the palm
    parts.append(W.hull("Palm", pts, M["glove"], bevel=0.004, seg=2))
    # thenar (thumb base) wrapping the back-left of the grip
    tp = [J["Thumb"][0] + Vector((0.008, 0.0, 0.0)), J["Thumb"][1] + Vector((0.004, 0.004, -0.004)),
          J["Thumb"][1] + Vector((-0.008, 0.006, 0.006)), wc + Vector((0.02, -0.004, 0.012)), wc + Vector((0.02, -0.004, -0.02)),
          wc + Vector((0.0, -0.012, 0.024)), wc + Vector((0.005, -0.016, -0.02)), Vector((0.017, 0.028, -0.052)),
          Vector((0.012, 0.036, -0.012))]
    parts.append(W.hull("Thenar", tp, M["glove"], bevel=0.004, seg=2))
    # curved back-of-hand armor plate
    sub = [[W.polyline_at(row, u) for u in (0.06, 0.37, 0.68, 0.94)] for row in
           [[patch[i][j] for j in range(len(patch[0]))] for i in (1, 2, 3)]]
    sub = [[r[j] for r in sub] for j in range(4)]
    parts.append(W.sheet("BackPlate", sub, 0.0012, 0.0045, M["armor"], flip=_sheet_flip(sub, Vector((-1, 0, 0)))))
    # wrist cuff (glove) + armored rim
    def cring(dy, hw, hd):
        return W.ring_y(W.sec_super(hw, hd, 16, 3.0, cz=wc.z), wc.y + dy)
    parts.append(W.loft("Cuff", [cring(-0.016, 0.0225, 0.0285), cring(-0.010, 0.0255, 0.0315),
                                 cring(0.020, 0.0262, 0.0322), cring(0.024, 0.0255, 0.0315)], M["glove"], bevel=0.0015, seg=1))
    parts.append(W.loft("CuffRim", [cring(0.012, 0.0266, 0.0326), cring(0.014, 0.0276, 0.0336),
                                    cring(0.022, 0.0276, 0.0336), cring(0.024, 0.0266, 0.0326)], M["armor"], bevel=0.0008, seg=1))
    return parts, J


def build_forearm(M, side=-1):
    """Forearm along +Y from the origin (pivot = wrist). side=-1 right arm (outer side -X), +1 left arm."""
    parts = []
    st = [(-0.006, 0.0215, 0.0265), (0.03, 0.0235, 0.0285), (0.09, 0.0275, 0.0305), (0.16, 0.0325, 0.0325),
          (0.25, 0.0355, 0.0345), (0.32, 0.036, 0.035)]
    rings = [W.ring_y(W.sec_super(hw, hd, 16, 2.4), y) for y, hw, hd in st]
    parts.append(W.loft("Sleeve", rings, M["sleeve"], bevel=0.003, seg=2, angle=40.0))
    # sleeve folds
    for y, s in ((0.115, 1.0), (0.205, 1.0)):
        hw, hd = 0.0305 + (y - 0.09) * 0.07, 0.0315 + (y - 0.09) * 0.03
        fr = [W.ring_y(W.sec_super(hw + 0.0008, hd + 0.0008, 16, 2.4), y - 0.008),
              W.ring_y(W.sec_super(hw + 0.0025, hd + 0.0025, 16, 2.4), y - 0.003),
              W.ring_y(W.sec_super(hw + 0.0025, hd + 0.0025, 16, 2.4), y + 0.003),
              W.ring_y(W.sec_super(hw + 0.0008, hd + 0.0008, 16, 2.4), y + 0.008)]
        parts.append(W.loft(f"Fold{y}", fr, M["sleeve"], angle=40.0))
    # bracer: two elliptic partial-shell plates over the top / outer side (segmented armor)
    c0, c1 = (35.0, 185.0) if side < 0 else (-5.0, 145.0)
    tm = (100.0 if side < 0 else 80.0) * D2R

    def sleeve_r(y):
        # sleeve half-sizes (hw, hd) at y (matches the sleeve loft stations)
        pts = [(-0.006, 0.0215, 0.0265), (0.03, 0.0235, 0.0285), (0.09, 0.0275, 0.0305), (0.16, 0.0325, 0.0325),
               (0.25, 0.0355, 0.0345), (0.32, 0.036, 0.035)]
        for (ya, wa, da), (yb, wb, db) in zip(pts[:-1], pts[1:]):
            if ya <= y <= yb:
                f = (y - ya) / (yb - ya)
                return wa + (wb - wa) * f, da + (db - da) * f
        return pts[-1][1], pts[-1][2]

    def plate(nm, y0, y1, lift=0.0005, th=0.005):
        rings = []
        for y, inset in ((y0, 0.0012), (y0 + 0.004, 0.0), (y1 - 0.004, 0.0), (y1, 0.0012)):
            rx, rz = sleeve_r(y)
            pts = []
            n = 10
            for i in range(n + 1):
                t = (c0 + (c1 - c0) * i / n) * D2R
                pts.append(Vector(((rx + lift + th - inset) * math.cos(t), y, (rz + lift + th - inset) * math.sin(t))))
            for i in range(n, -1, -1):
                t = (c0 + (c1 - c0) * i / n) * D2R
                pts.append(Vector(((rx + lift) * math.cos(t), y, (rz + lift) * math.sin(t))))
            rings.append(pts)
        parts.append(W.loft(nm, rings, M["armor"], bevel=0.0014, seg=1, angle=40.0))
        # accent line on the plate top
        ya, yb = y0 + 0.012, y1 - 0.012
        ra, rb = sleeve_r(ya), sleeve_r(yb)
        p0 = Vector(((ra[0] + lift + th + 0.0003) * math.cos(tm), ya, (ra[1] + lift + th + 0.0003) * math.sin(tm)))
        p1 = Vector(((rb[0] + lift + th + 0.0003) * math.cos(tm), yb, (rb[1] + lift + th + 0.0003) * math.sin(tm)))
        parts.append(W.sweep(nm + "Line", [p0, p1], [(-0.0014, -0.0008), (0.0014, -0.0008), (0.0014, 0.0008), (-0.0014, 0.0008)],
                             M["accent"], side=Vector((math.sin(tm), 0, -math.cos(tm)))))
        # two screws near the plate ends (outer side)
        for yy in (y0 + 0.008, y1 - 0.008):
            rx, rz = sleeve_r(yy)
            ts = (c0 + (c1 - c0) * 0.82) * D2R
            pos = Vector(((rx + lift + th) * math.cos(ts), yy, (rz + lift + th) * math.sin(ts)))
            parts.append(W.screw(f"{nm}Screw{yy}", pos, Vector((math.cos(ts), 0, math.sin(ts))), 0.0019, mat=M["glove"]))
    plate("BracerA", 0.034, 0.112)
    plate("BracerB", 0.118, 0.198)
    # wrist device on the inner side (glowing screen)
    ti = (-8.0 if side < 0 else 188.0) * D2R
    rx, rz = sleeve_r(0.07)
    nrm = Vector((math.cos(ti), 0, math.sin(ti)))
    ctr = Vector((rx * math.cos(ti), 0.07, rz * math.sin(ti))) + nrm * 0.004
    Md = W.frame(ctr, y=W.VY, z=nrm)
    parts.append(W.obj("Device", W.xform(W.bm_box((0.02, 0.04, 0.008)), Md), M["armor"], bevel=0.0015, seg=1))
    Ms = W.frame(ctr + nrm * 0.0041, y=W.VY, z=nrm)
    parts.append(W.obj("DeviceScreen", W.xform(W.bm_box((0.013, 0.026, 0.0008)), Ms), M["accent"]))
    # strap with buckle between bracer and elbow band
    for y in (0.222,):
        rx, rz = sleeve_r(y)
        strap = [W.ring_y(W.sec_super(rx + 0.0006, rz + 0.0006, 16, 2.4), y - 0.007),
                 W.ring_y(W.sec_super(rx + 0.0022, rz + 0.0022, 16, 2.4), y - 0.006),
                 W.ring_y(W.sec_super(rx + 0.0022, rz + 0.0022, 16, 2.4), y + 0.006),
                 W.ring_y(W.sec_super(rx + 0.0006, rz + 0.0006, 16, 2.4), y + 0.007)]
        parts.append(W.loft("Strap", strap, M["glove"], angle=40.0))
        tb = (150.0 if side < 0 else 30.0) * D2R
        nb = Vector((math.cos(tb), 0, math.sin(tb)))
        pb = Vector(((rx + 0.003) * math.cos(tb), y, (rz + 0.003) * math.sin(tb)))
        parts.append(W.obj("Buckle", W.xform(W.bm_box((0.014, 0.018, 0.004)), W.frame(pb, y=W.VY, z=nb)), M["armor"],
                           bevel=0.001, seg=1))
    # elbow band
    band = [W.ring_y(W.sec_super(0.0365, 0.0355, 16, 2.4), y) for y in (0.262, 0.266, 0.292, 0.296)]
    band[0] = W.ring_y(W.sec_super(0.0360, 0.0350, 16, 2.4), 0.262)
    band[1] = W.ring_y(W.sec_super(0.0385, 0.0375, 16, 2.4), 0.266)
    band[2] = W.ring_y(W.sec_super(0.0385, 0.0375, 16, 2.4), 0.292)
    band[3] = W.ring_y(W.sec_super(0.0360, 0.0350, 16, 2.4), 0.296)
    parts.append(W.loft("ElbowBand", band, M["armor"], bevel=0.0012, seg=1))
    return parts


RC = 0.028   # left-hand handguard cylinder radius (SPEC)


def left_hand_joints():
    J = {}
    rho = RC + RF + 0.0022
    specs = (("Index", -0.038, 266.0, (0.035, 0.023, 0.019)), ("Middle", -0.0165, 260.0, (0.037, 0.024, 0.02)),
             ("Ring", 0.0045, 254.0, (0.035, 0.022, 0.019)), ("Pinky", 0.0245, 247.0, (0.029, 0.019, 0.017)))
    lean = 0.22
    for name, y0, psi0, L in specs:
        pts = []
        # dense helix: psi decreasing (bottom -> right side -> top), y moving forward
        for i in range(0, 1400):
            psi = psi0 - i * 0.15
            arc = (psi0 - psi) * D2R * rho
            pts.append(Vector((rho * math.cos(psi * D2R), y0 - lean * arc, rho * math.sin(psi * D2R))))
        joints = [pts[0]]
        idx = 0
        for Ls in L:
            k = idx
            while k < len(pts) - 1 and (pts[k] - joints[-1]).length < Ls:
                k += 1
            joints.append(pts[k])
            idx = k
        J[name] = joints
    J["Thumb"] = [Vector((0.030, 0.030, -0.040)), Vector((0.0385, 0.004, -0.022)), Vector((0.0405, -0.024, -0.007)),
                  Vector((0.0365, -0.047, 0.002))]
    return J


def build_hand_l(M):
    parts = []
    J = left_hand_joints()

    def cyl_dorsal(p):
        return Vector((p.x, 0.0, p.z)).normalized()

    def thumb_dorsal(p):
        return Vector((0.55, 0.05, -0.8)).normalized()

    finger(parts, M, "Index", J["Index"], cyl_dorsal, (0.0178, 0.0168, 0.0158, 0.0145))
    finger(parts, M, "Middle", J["Middle"], cyl_dorsal, (0.0186, 0.0176, 0.0164, 0.0150))
    finger(parts, M, "Ring", J["Ring"], cyl_dorsal, (0.0178, 0.0168, 0.0156, 0.0144))
    finger(parts, M, "Pinky", J["Pinky"], cyl_dorsal, (0.0160, 0.0150, 0.0140, 0.0130))
    finger(parts, M, "Thumb", J["Thumb"], thumb_dorsal, (0.0215, 0.0195, 0.0180, 0.0160), plate=False)
    wc = L_WRIST
    kd = [J[n][0] + cyl_dorsal(J[n][0]) * RF * 0.9 for n in ("Index", "Middle", "Ring", "Pinky")]
    wd = [wc + Vector((0.020, -0.004, -0.016)), wc + Vector((0.0, -0.004, -0.0195)), wc + Vector((-0.022, -0.004, -0.014))]
    patch = palm_patch(kd, wd, Vector((0.25, 0.0, -1.0)), bulge=0.004)
    pts = [p for row in patch for p in row]
    for n in ("Index", "Middle", "Ring", "Pinky"):
        j = J[n][0]
        d = cyl_dorsal(j)
        pts += [j - d * RF * 0.2, j + Vector((0, 0.007, 0)), j - Vector((0, 0.007, 0))]
    for i in range(10):
        a_ = 2 * math.pi * i / 10
        pts.append(wc + Vector((0.025 * math.cos(a_), -0.006, 0.019 * math.sin(a_))))
    parts.append(W.hull("Palm", pts, M["glove"], bevel=0.004, seg=2))
    tp = [J["Thumb"][0] + Vector((0.006, 0, -0.004)), J["Thumb"][1] + Vector((0.005, 0.004, -0.004)),
          J["Thumb"][1] + Vector((-0.006, 0.006, -0.008)), wc + Vector((0.02, -0.006, 0.01)), wc + Vector((0.01, -0.01, -0.016)),
          wc + Vector((-0.012, -0.012, 0.012)), Vector((0.012, 0.02, -0.036))]
    parts.append(W.hull("Thenar", tp, M["glove"], bevel=0.004, seg=2))
    sub = [[W.polyline_at(row, u) for u in (0.06, 0.37, 0.68, 0.94)] for row in
           [[patch[i][j] for j in range(len(patch[0]))] for i in (1, 2, 3)]]
    sub = [[r[j] for r in sub] for j in range(4)]
    parts.append(W.sheet("BackPlate", sub, 0.0012, 0.0045, M["armor"], flip=_sheet_flip(sub, Vector((0.2, 0, -1)))))

    def cring(dy, hw, hd):
        return W.ring_y(W.sec_super(hw, hd, 16, 3.0, cx=wc.x, cz=wc.z), wc.y + dy)
    parts.append(W.loft("Cuff", [cring(-0.016, 0.0285, 0.0225), cring(-0.010, 0.0315, 0.0255),
                                 cring(0.020, 0.0322, 0.0262), cring(0.024, 0.0315, 0.0255)], M["glove"], bevel=0.0015, seg=1))
    parts.append(W.loft("CuffRim", [cring(0.012, 0.0326, 0.0266), cring(0.014, 0.0336, 0.0276),
                                    cring(0.022, 0.0336, 0.0276), cring(0.024, 0.0326, 0.0266)], M["armor"], bevel=0.0008, seg=1))
    return parts, J


def build_fp_arm_l():
    M = fp_mats()
    k = W.Kit("FP_Arm_L")
    hand, _J = build_hand_l(M)
    k.add(hand, "Hand")
    fa = build_forearm(M, side=1)
    for o in fa:
        o.data.transform(Matrix.Translation(L_WRIST))
    k.add(fa, "Forearm")
    k.pivot("Forearm", L_WRIST)
    k.finish(["Hand", "Forearm"])
    return k


def build_fp_arm_r():
    M = fp_mats()
    k = W.Kit("FP_Arm_R")
    hand, _J = build_hand_r(M)
    k.add(hand, "Hand")
    fa = build_forearm(M, side=-1)
    for o in fa:
        o.data.transform(Matrix.Translation(R_WRIST))
    k.add(fa, "Forearm")
    k.pivot("Forearm", R_WRIST)
    k.finish(["Hand", "Forearm"])
    return k


# ============================================================================= registry / driver
def setup_world(top=(0.11, 0.12, 0.14), bottom=(0.012, 0.013, 0.016), strength=1.0):
    """Soft studio gradient world (gives metals something to reflect)."""
    w = bpy.data.worlds.new("StudioWorld")
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*bottom, 1)
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = (*top, 1)
    mp = nt.nodes.new("ShaderNodeMapRange")
    mp.inputs["From Min"].default_value = -1.0
    mp.inputs["From Max"].default_value = 1.0
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mp.inputs["Value"])
    nt.links.new(mp.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    bpy.context.scene.world = w
    return w


def find_builder(name):
    for n, _sd, _g, fn, short in ASSETS:
        if name in (n, short):
            return fn
    raise KeyError(name)


ASSETS = [
    # name, subdir, group, builder, preview short name
    ("W_Knife", "Weapons", "weapons", build_knife, "knife"),
    ("W_Talon", "Weapons", "weapons", build_talon, "talon"),
    ("W_Wraith", "Weapons", "weapons", build_wraith, "wraith"),
    ("W_Longshot", "Weapons", "weapons", build_longshot, "longshot"),
    ("W_Dart", "Weapons", "weapons", build_dart, "dart"),
    ("W_Warden", "Weapons", "weapons", build_warden, "warden"),
    ("W_Hornet", "Weapons", "weapons", build_hornet, "hornet"),
    ("W_Breaker", "Weapons", "weapons", build_breaker, "breaker"),
    ("P_Spike", "Props", "weapons", build_spike, "spike"),
    ("FP_Arm_R", "FP", "fparms", build_fp_arm_r, "fp_arm_r"),
    ("FP_Arm_L", "FP", "fparms", build_fp_arm_l, "fp_arm_l"),
]


FIREARMS = ["W_Dart", "W_Warden", "W_Hornet", "W_Breaker", "W_Talon", "W_Wraith", "W_Longshot"]
LINEUP = ["W_Knife", "W_Dart", "W_Warden", "W_Hornet", "W_Breaker", "W_Talon", "W_Wraith", "W_Longshot"]
DISPLAY = {"W_Knife": "KNIFE", "W_Dart": "DART", "W_Warden": "WARDEN", "W_Hornet": "HORNET", "W_Breaker": "BREAKER",
           "W_Talon": "TALON", "W_Wraith": "WRAITH", "W_Longshot": "LONGSHOT"}
SCRATCH = os.environ.get("RL_SCRATCH") or os.path.join(tempfile.gettempdir(), "riftline_weapons_tmp")


def build_one(name, builder):
    R.reset()
    t = time.time()
    k = builder()
    print(f"[build] {name}: {W.tri_count([k.root])} tris, {time.time() - t:.1f}s")
    return k


def expected_positions(k):
    """World positions of the root, markers and moving parts (for the FBX re-import check)."""
    exp = {k.root.name: Vector((0, 0, 0))}
    for n, p in k.markers.items():
        exp[n] = p.copy()
    for role, ob in k.objects.items():
        exp[role] = W.world_pos(ob)
    return exp


def asset_report(k):
    lines = []
    for n in ("Muzzle", "Eject", "LeftHand", "SightCam", "Handle"):
        if n in k.markers:
            lines.append(f"{n}={W.unity_pos(k.markers[n])}")
    for role, ob in k.objects.items():
        if role not in ("Body",):
            lines.append(f"{role}@{W.unity_pos(W.world_pos(ob))}")
    return lines


def icon_for(name, k):
    path = os.path.join(R.UI_DIR, f"Icon_{name}.png")
    if name == "W_Knife":   # lay the knife flat, blade pointing right (-Y), edge down
        k.root.rotation_euler = (75.0 * D2R, 0.0, 0.0)
        bpy.context.view_layer.update()
    R.render_silhouette(path, [k.root], res=(512, 192))
    k.root.rotation_euler = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()
    return path


def preview_for(name, short, k, quick=False):
    setup_world()
    res = (960, 600) if quick else (1280, 800)
    smp = 16 if quick else 64
    if name.startswith("FP_"):
        return R.render_preview(f"weapons_{short}", [k.root], direction=(-0.6, -1.0, 0.9), res=res, samples=smp, margin=1.05)
    if name == "P_Spike":
        return R.render_preview(f"weapons_{short}", [k.root], direction=(-0.8, 1.0, 0.45), res=res, samples=smp, margin=1.55)
    if name == "W_Knife":
        return R.render_preview(f"weapons_{short}", [k.root], direction=(-1.0, -0.45, 0.3), res=res, samples=smp, margin=1.5)
    margin = {"W_Dart": 1.25, "W_Warden": 1.2, "W_Hornet": 1.0}.get(name, 0.93)
    return R.render_preview(f"weapons_{short}", [k.root], res=res, samples=smp, margin=margin)


# ----------------------------------------------------------------------------- lineup
def render_lineup(quick=False):
    """All weapons side by side (right-side orthographic view, barrels pointing right) with labels."""
    R.reset()
    setup_world()
    cols = [["W_Longshot", "W_Wraith", "W_Talon", "W_Breaker"], ["W_Hornet", "W_Warden", "W_Dart", "W_Knife"]]
    col_x = [0.0, 1.14]          # column offsets along -Y (world)
    row_h = 0.34
    labels = []
    for ci, col in enumerate(cols):
        for ri, name in enumerate(col):
            k = find_builder(name)()
            if name == "W_Knife":
                k.root.rotation_euler = (75.0 * D2R, 0.0, 0.0)
            bpy.context.view_layer.update()
            mn, mx = R.bounds([k.root])
            cy = (mn.y + mx.y) / 2
            cz = (mn.z + mx.z) / 2
            k.root.location = Vector((0.0, -col_x[ci] - cy, -ri * row_h - cz))
            bpy.context.view_layer.update()
            mn, mx = R.bounds([k.root])
            labels.append((DISPLAY[name], mn, mx))
    mn, mx = R.bounds([o for o in bpy.context.scene.objects if o.parent is None and o.type == "EMPTY"])
    c = (mn + mx) / 2
    wy, hz = (mx.y - mn.y) * 1.08, (mx.z - mn.z) * 1.12 + 0.08
    res = (1280, 800)
    scale = max(wy, hz * res[0] / res[1])
    path = os.path.join(R.PREVIEW_DIR, "weapons_lineup.png")
    W.render_camera(path, c + Vector((-3.0, 0, 0.0)), c, res=res, samples=16 if quick else 64, ortho_scale=scale,
                    light_center=c, light_r=1.0)
    # labels (PIL)
    try:
        from PIL import Image, ImageDraw, ImageFont
        im = Image.open(path).convert("RGBA")
        dr = ImageDraw.Draw(im)
        font_path = os.path.join(R.PROJECT, "Art", "Resources", "Fonts", "BebasNeue-Regular.ttf")
        font = ImageFont.truetype(font_path, 26) if os.path.exists(font_path) else ImageFont.load_default()
        ppm = res[0] / scale
        for text, bmn, bmx in labels:
            # screen x grows toward -Y (barrel right), y grows downward (-Z)
            x = res[0] / 2 + (-(bmx.y) - (-c.y)) * ppm
            y = res[1] / 2 - (bmx.z - c.z) * ppm - 30
            dr.text((x, max(4, y)), text, fill=(235, 240, 245, 255), font=font)
        dr.text((16, res[1] - 34), "RIFTLINE // WEAPON LINEUP (1 m = %d px)" % int(ppm), fill=(150, 160, 175, 255), font=font)
        im.save(path)
    except Exception as e:  # labels are a nicety
        print("lineup labels skipped:", e)
    return path


# ----------------------------------------------------------------------------- FP fit
def pose_arms(gun, armr, arml):
    arml.root.location = gun.markers["LeftHand"]
    bpy.context.view_layer.update()
    W.aim_forearm(armr.objects["Forearm"], Vector((-0.10, 0.30, -0.30)))
    W.aim_forearm(arml.objects["Forearm"], arml.root.location + Vector((0.30, 0.20, -0.30)))
    bpy.context.view_layer.update()


def render_fp_fit(quick=False, gun_name="W_Talon", out_name="weapons_fp_fit"):
    """FP_Arm_R + FP_Arm_L posed on a gun (grip origin / LeftHand marker). Composite of 4 views."""
    from PIL import Image, ImageDraw, ImageFont
    R.reset()
    setup_world()
    gun = find_builder(gun_name)()
    armr = build_fp_arm_r()
    arml = build_fp_arm_l()
    pose_arms(gun, armr, arml)
    smp = 16 if quick else 64
    lh = gun.markers["LeftHand"]
    views = [  # (camera, target, fov, size)
        ("main", (-1.06, 0.44, 0.58), (0.0, lh.y * 0.42, -0.05), 43, (1280, 480)),
        ("right", (-0.42, 0.06, 0.02), (0.0, -0.012, -0.045), 34, (428, 320)),
        ("left", (-0.34, lh.y + 0.12, -0.20), (0.0, lh.y, 0.005), 36, (426, 320)),
        ("eye", (0.11, 0.33, 0.13), (0.03, -0.60, -0.06), 70, (426, 320)),
    ]
    tiles = []
    for nm, cam, tgt, fov, res in views:
        p = os.path.join(SCRATCH, f"_fpfit_{nm}.png")
        W.render_camera(p, Vector(cam), Vector(tgt), fov_deg=fov, res=res, samples=smp,
                        light_center=Vector((0, lh.y * 0.5, 0.0)), light_r=0.45)
        tiles.append(Image.open(p).convert("RGB"))
    out = Image.new("RGB", (1280, 800), (10, 11, 14))
    out.paste(tiles[0], (0, 0))
    out.paste(tiles[1], (0, 480))
    out.paste(tiles[2], (428, 480))
    out.paste(tiles[3], (854, 480))
    dr = ImageDraw.Draw(out)
    fp = os.path.join(R.PROJECT, "Art", "Resources", "Fonts", "BebasNeue-Regular.ttf")
    font = ImageFont.truetype(fp, 22) if os.path.exists(fp) else ImageFont.load_default()
    for (x, y, t) in ((14, 10, f"FP FIT  //  {gun_name}  +  FP_Arm_R @ grip origin  +  FP_Arm_L @ LeftHand"),
                      (10, 486, "RIGHT HAND (right side)"), (438, 486, "SUPPORT HAND (below right)"),
                      (864, 486, "EYE VIEW")):
        dr.text((x, y), t, fill=(230, 236, 242), font=font)
    dr.line([(0, 480), (1280, 480)], fill=(40, 44, 52), width=2)
    dr.line([(428, 480), (428, 800)], fill=(40, 44, 52), width=2)
    dr.line([(854, 480), (854, 800)], fill=(40, 44, 52), width=2)
    path = os.path.join(R.PREVIEW_DIR, out_name + ".png")
    out.save(path)
    for nm, *_ in views:
        try:
            os.remove(os.path.join(SCRATCH, f"_fpfit_{nm}.png"))
        except OSError:
            pass
    return path


def main(argv):
    only = None
    quick = "--quick" in argv
    if "--only" in argv:
        only = argv[argv.index("--only") + 1].split(",")
    if "--out" in argv:
        R.PREVIEW_DIR = argv[argv.index("--out") + 1]
    do_export = "--no-export" not in argv
    do_prev = "--no-previews" not in argv
    do_icons = "--no-icons" not in argv
    R.ensure_dirs()
    os.makedirs(SCRATCH, exist_ok=True)
    groups = {"weapons": {}, "fparms": {}}
    report = {}
    t0 = time.time()
    for name, subdir, group, builder, short in ASSETS:
        if only and name not in only and short not in only:
            continue
        k = build_one(name, builder)
        groups[group].update({n: dict(d) for n, d in R.MATS.items()})
        tris = W.tri_count([k.root])
        info = {"tris": tris, "lines": asset_report(k), "mats": sorted(R.MATS.keys())}
        if do_export:
            info["fbx"] = R.export_fbx(name, [k.root], subdir)
        if do_icons and group == "weapons":
            info["icon"] = icon_for(name, k)
        if do_prev:
            info["preview"] = preview_for(name, short, k, quick)
        exp = expected_positions(k)
        if do_export:
            ok, lines, names = W.reimport_check(info["fbx"], exp)
            info["reimport"] = (ok, lines, names)
            print(f"[fbx] {name}: reimport {'OK' if ok else 'MISMATCH'}")
            for ln in lines:
                print(ln)
        report[name] = info
    # material definitions: every material of each group (accumulated across per-asset resets)
    if not only:
        for group, defs in groups.items():
            R.MATS.clear()
            R.MATS.update(defs)
            print(f"[mats] {group}: {R.save_material_defs(group)} ({len(defs)} materials)")
    if do_prev and (not only or "lineup" in only):
        print("[lineup]", render_lineup(quick))
    if do_prev and (not only or "fpfit" in only):
        print("[fpfit]", render_fp_fit(quick))
    print("\n==== REPORT ====")
    for name, info in report.items():
        print(f"{name}: {info['tris']} tris; mats={info['mats']}")
        for ln in info["lines"]:
            print("   ", ln)
    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    main(argv)
