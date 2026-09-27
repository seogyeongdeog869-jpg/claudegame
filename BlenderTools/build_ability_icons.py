"""RIFTLINE ability icons: UI/Ability_<Agent>_<Slot>.png (128x128, pure white on transparent).

Vector-style shapes drawn with PIL on a 512x512 alpha mask (4x supersampling) and downsampled with a
high-quality filter for clean anti-aliasing. Run with any Python that has Pillow:  python build_ability_icons.py
Also writes a contact sheet to BlenderTools/previews/char_ability_icons.png.
"""
import math
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
UI_DIR = os.path.join(HERE, "..", "RIFTLINE", "Assets", "_Project", "Art", "Resources", "UI")
PREVIEW_DIR = os.path.join(HERE, "previews")

S = 512          # supersampled canvas
OUT = 128        # final icon size
ON, OFF = 255, 0


# ----------------------------------------------------------------------------- drawing primitives
def canvas():
    im = Image.new("L", (S, S), 0)
    return im, ImageDraw.Draw(im)


def circle(d, c, r, fill=ON):
    d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=fill)


def ring(d, c, r, w, fill=ON):
    d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), outline=fill, width=int(w))


def line(d, p0, p1, w, fill=ON, caps=True):
    d.line((tuple(p0), tuple(p1)), fill=fill, width=int(w))
    if caps:
        circle(d, p0, w / 2, fill)
        circle(d, p1, w / 2, fill)


def polyline(d, pts, w, fill=ON, caps=True):
    for a, b in zip(pts[:-1], pts[1:]):
        line(d, a, b, w, fill, caps=False)
    for p in pts if caps else pts[1:-1]:
        circle(d, p, w / 2, fill)


def arc_pts(c, r, a0, a1, n=64, ry=None):
    ry = r if ry is None else ry
    return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             c[1] + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def arc(d, c, r, a0, a1, w, fill=ON, caps=True, ry=None):
    polyline(d, arc_pts(c, r, a0, a1, max(8, int(abs(a1 - a0) / 3)), ry), w, fill, caps)


def poly(d, pts, fill=ON):
    d.polygon([tuple(p) for p in pts], fill=fill)


def bezier(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        e = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]))
    return out


def rot(pts, ang, c):
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    return [(c[0] + (x - c[0]) * ca - (y - c[1]) * sa, c[1] + (x - c[0]) * sa + (y - c[1]) * ca) for x, y in pts]


def flame(cx, base_y, h, w, lean=0.0):
    """Teardrop flame polygon: round bottom of width w, S-curved sides meeting in a (leaning) tip h above base."""
    tip = (cx + lean * h, base_y - h)
    r = w / 2
    yc = base_y - r
    left = bezier(tip, (cx - w * 0.10 + lean * h * 0.4, base_y - h * 0.60), (cx - w * 0.62, yc - r * 0.9), (cx - r, yc))
    bottom = [(cx - r * math.cos(math.radians(a)), yc + r * math.sin(math.radians(a))) for a in range(0, 181, 10)]
    right = bezier((cx + r, yc), (cx + w * 0.62, yc - r * 0.9), (cx + w * 0.25 + lean * h * 0.4, base_y - h * 0.55),
                   tip)
    return left + bottom + right


def arrow_up(d, cx, top, bottom, shaft_w, head_w, head_h, fill=ON):
    poly(d, [(cx, top), (cx + head_w / 2, top + head_h), (cx + shaft_w / 2, top + head_h),
             (cx + shaft_w / 2, bottom), (cx - shaft_w / 2, bottom), (cx - shaft_w / 2, top + head_h),
             (cx - head_w / 2, top + head_h)], fill)


def chevron(d, cx, cy, w, h, t, fill=ON, direction="right"):
    """Thick chevron (>) of width w, height h, stroke thickness t."""
    if direction == "right":
        pts = [(cx - w / 2, cy - h / 2), (cx - w / 2 + t, cy - h / 2), (cx + w / 2, cy), (cx - w / 2 + t, cy + h / 2),
               (cx - w / 2, cy + h / 2), (cx + w / 2 - t, cy)]
    else:  # down
        pts = [(cx - h / 2, cy - w / 2), (cx - h / 2, cy - w / 2 + t), (cx, cy + w / 2), (cx + h / 2, cy - w / 2 + t),
               (cx + h / 2, cy - w / 2), (cx, cy + w / 2 - t)]
    poly(d, pts, fill)


def bolt(cx, cy, s):
    """Lightning bolt polygon centred at (cx, cy), height ~2s."""
    pts = [(0.25, -1.0), (-0.45, 0.12), (-0.02, 0.12), (-0.28, 1.0), (0.48, -0.18), (0.04, -0.18), (0.32, -1.0)]
    return [(cx + x * s, cy + y * s) for x, y in pts]


# ----------------------------------------------------------------------------- icons
def jolt_c():  # Static Veil - small smoke: puffy cloud ball with an electric bolt cut out
    im, d = canvas()
    for c, r in (((256, 290), 150), ((170, 250), 95), ((340, 245), 100), ((250, 170), 105), ((330, 330), 90),
                 ((175, 330), 88)):
        circle(d, c, r)
    poly(d, bolt(258, 262, 118), OFF)
    return im


def jolt_q():  # Surge - updraft: up arrow wrapped by swirl lines
    im, d = canvas()
    for cy, rx, ry in ((372, 170, 46), (262, 132, 38), (160, 94, 30)):
        arc(d, (256, cy), rx, 200, 340, 22, ry=ry)
        arc(d, (256, cy), rx, 20, 160, 22, ry=ry)
    # knock the swirls out around the arrow so it reads in front
    arrow_up(d, 256, 36, 476, 106, 238, 136, OFF)
    arrow_up(d, 256, 70, 460, 62, 176, 104, ON)
    return im


def jolt_e():  # Slipstream - dash: double chevron with wind lines
    im, d = canvas()
    chevron(d, 300, 256, 150, 300, 62)
    chevron(d, 420, 256, 110, 230, 52)
    for y, x0, x1 in ((150, 40, 190), (256, 70, 210), (362, 40, 190)):
        line(d, (x0, y), (x1, y), 30)
    return im


def kunai(d, pivot, ang, top=40):
    """Kunai pointing up, rotated by ang around a pivot below the icon (fanned throw)."""
    cx = pivot[0]
    blade = [(cx, top), (cx + 54, top + 118), (cx + 22, top + 176), (cx - 22, top + 176), (cx - 54, top + 118)]
    guard = [(cx - 42, top + 172), (cx + 42, top + 172), (cx + 42, top + 196), (cx - 42, top + 196)]
    handle = [(cx - 19, top + 192), (cx + 19, top + 192), (cx + 19, top + 300), (cx - 19, top + 300)]
    for p in (blade, guard, handle):
        poly(d, rot(p, ang, pivot))
    for k in range(3):   # handle wraps
        yy = top + 216 + 27 * k
        poly(d, rot([(cx - 20, yy), (cx + 20, yy), (cx + 20, yy + 9), (cx - 20, yy + 9)], ang, pivot), OFF)
    ring(d, rot([(cx, top + 334)], ang, pivot)[0], 36, 20)


def jolt_x():  # Voltstorm - three fanned kunai
    im, d = canvas()
    for ang in (-19, 0, 19):
        kunai(d, (256, 760), ang, top=34 if ang == 0 else 58)
    return im


def ember_c():  # Firewall - row of flames on a base bar
    im, d = canvas()
    for cx, h, w in ((96, 230, 118), (256, 330, 150), (416, 230, 118), (176, 280, 128), (336, 280, 128)):
        poly(d, flame(cx, 420, h, w))
    for cx, h, w in ((96, 230, 118), (416, 230, 118), (256, 330, 150)):
        poly(d, flame(cx, 408, h * 0.46, w * 0.42), OFF)
    d.rounded_rectangle((40, 420, 472, 468), radius=20, fill=ON)
    return im


def ember_q():  # Flare - flash orb starburst
    im, d = canvas()
    c = (256, 256)
    pts = []
    n = 12
    for i in range(n * 2):
        a = math.radians(i * 180 / n - 90)
        r = 226 if i % 2 == 0 else 100
        if i % 4 == 2:
            r = 176
        pts.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a)))
    poly(d, pts)
    circle(d, c, 102, OFF)
    circle(d, c, 78, ON)
    return im


def ember_e():  # Hot Hands - flame inside a zone ring
    im, d = canvas()
    ring(d, (256, 256), 222, 34)
    poly(d, flame(256, 392, 290, 190, lean=0.02))
    poly(d, flame(256, 372, 128, 84), OFF)
    return im


def ember_x():  # Rekindle - feather inside a circular arrow
    im, d = canvas()
    c = (256, 256)
    arc(d, c, 206, 150, 420, 34, caps=False)
    a = math.radians(150)
    tip = (c[0] + 206 * math.cos(a), c[1] + 206 * math.sin(a))
    poly(d, [(tip[0] - 58, tip[1] - 10), (tip[0] + 44, tip[1] - 30), (tip[0] + 8, tip[1] + 70)])
    # feather (leaf shape, rotated) with quill and notches
    fc = (262, 258)
    leaf = bezier((0, -150), (95, -95), (82, 60), (0, 150)) + bezier((0, 150), (-82, 60), (-95, -95), (0, -150))
    leaf = [(fc[0] + x, fc[1] + y) for x, y in leaf]
    leaf = rot(leaf, 35, fc)
    poly(d, leaf)
    q0, q1 = rot([(fc[0], fc[1] + 185), (fc[0], fc[1] - 120)], 35, fc)
    line(d, q0, q1, 16, OFF, caps=False)
    line(d, q0, rot([(fc[0], fc[1] + 150)], 35, fc)[0], 18, ON)
    for k, side in ((-40, 1), (10, -1), (55, 1)):
        p = rot([(fc[0] + side * 30, fc[1] + k), (fc[0] + side * 110, fc[1] + k - 40)], 35, fc)
        line(d, p[0], p[1], 14, OFF, caps=False)
    return im


def mist_c():  # Echo Dart - dart with ping rings at its tip
    im, d = canvas()
    c, ang = (230, 290), -45            # dart axis centre, pointing up-right
    L = 330
    shaft = [(c[0] - L / 2, c[1] - 13), (c[0] + L / 2 - 90, c[1] - 13), (c[0] + L / 2 - 90, c[1] + 13),
             (c[0] - L / 2, c[1] + 13)]
    head = [(c[0] + L / 2, c[1]), (c[0] + L / 2 - 120, c[1] - 52), (c[0] + L / 2 - 96, c[1]),
            (c[0] + L / 2 - 120, c[1] + 52)]
    fin1 = [(c[0] - L / 2 + 10, c[1] - 10), (c[0] - L / 2 + 90, c[1] - 10), (c[0] - L / 2 + 40, c[1] - 70),
            (c[0] - L / 2 - 30, c[1] - 70)]
    fin2 = [(x, 2 * c[1] - y) for x, y in fin1]
    for p in (shaft, head, fin1, fin2):
        poly(d, rot(p, ang, c))
    tip = rot([(c[0] + L / 2, c[1])], ang, c)[0]
    for r in (70, 122):
        arc(d, tip, r, -140, 50, 24)
    return im


def mist_q():  # Blindside - eye crossed by a wave slash
    im, d = canvas()
    c = (256, 262)
    upper = bezier((40, c[1]), (140, 90), (372, 90), (472, c[1]))
    lower = bezier((472, c[1]), (372, 434), (140, 434), (40, c[1]))
    poly(d, upper + lower)
    circle(d, c, 108, OFF)
    circle(d, c, 70, ON)
    circle(d, (c[0] + 24, c[1] - 24), 20, OFF)
    wave = []
    for i in range(41):
        t = i / 40
        x = 60 + 392 * t
        y = 440 - 380 * t + 38 * math.sin(t * math.pi * 3)
        wave.append((x, y))
    polyline(d, wave, 66, OFF)
    polyline(d, wave, 26, ON)
    return im


def mist_e():  # Dark Cover - two smoke spheres
    im, d = canvas()
    circle(d, (330, 212), 150)
    circle(d, (330, 212), 150 - 30, OFF)
    arc(d, (330, 212), 96, 190, 260, 22)
    circle(d, (184, 318), 168 + 26, OFF)
    circle(d, (184, 318), 168)
    arc(d, (184, 318), 112, 190, 262, 24, fill=OFF)
    return im


def mist_x():  # Orbital Lance - reticle struck by a vertical beam
    im, d = canvas()
    c = (256, 330)
    ring(d, c, 150, 30)
    ring(d, c, 72, 22)
    for a in (0, 90, 180, 270):
        p0 = (c[0] + 170 * math.cos(math.radians(a)), c[1] + 170 * math.sin(math.radians(a)))
        p1 = (c[0] + 118 * math.cos(math.radians(a)), c[1] + 118 * math.sin(math.radians(a)))
        line(d, p0, p1, 28)
    d.rectangle((256 - 56, 0, 256 + 56, c[1]), fill=OFF)
    poly(d, [(256 - 46, 12), (256 + 46, 12), (256 + 24, c[1] - 6), (256 - 24, c[1] - 6)])
    circle(d, c, 40)
    return im


def aegis_c():  # Bulwark - barrier wall made of angular panels
    im, d = canvas()
    x0, w, g = 40, 132, 12
    for i in range(3):
        xa = x0 + i * (w + g)
        top = 96 if i == 1 else 140
        poly(d, [(xa, top + 44), (xa + w / 2, top), (xa + w, top + 44), (xa + w, 420), (xa, 420)])
        poly(d, [(xa + 30, top + 72), (xa + w / 2, top + 50), (xa + w - 30, top + 72), (xa + w - 30, top + 92),
                 (xa + w / 2, top + 70), (xa + 30, top + 92)], OFF)
    d.rounded_rectangle((24, 436, 488, 474), radius=18, fill=ON)
    return im


def aegis_q():  # Stasis - slow orb with down chevrons
    im, d = canvas()
    circle(d, (256, 170), 130)
    circle(d, (256, 170), 88, OFF)
    circle(d, (256, 170), 56, ON)
    chevron(d, 256, 346, 70, 260, 44, direction="down")
    chevron(d, 256, 436, 70, 260, 44, direction="down")
    return im


def aegis_e():  # Mend - plus inside a ring
    im, d = canvas()
    ring(d, (256, 256), 220, 40)
    d.rounded_rectangle((256 - 46, 256 - 150, 256 + 46, 256 + 150), radius=14, fill=ON)
    d.rounded_rectangle((256 - 150, 256 - 46, 256 + 150, 256 + 46), radius=14, fill=ON)
    return im


def aegis_x():  # Revival - figure lifted by rising arrows
    im, d = canvas()
    circle(d, (256, 150), 62)
    body = bezier((136, 430), (136, 270), (190, 236), (256, 236)) + bezier((256, 236), (322, 236), (376, 270),
                                                                           (376, 430))
    poly(d, body)
    for cx in (70, 442):
        arrow_up(d, cx, 90, 400, 34, 104, 78)
    d.rectangle((0, 440, 512, 512), fill=OFF)
    d.rounded_rectangle((110, 452, 402, 486), radius=16, fill=ON)
    return im


ICONS = {
    ("Jolt", "C"): jolt_c, ("Jolt", "Q"): jolt_q, ("Jolt", "E"): jolt_e, ("Jolt", "X"): jolt_x,
    ("Ember", "C"): ember_c, ("Ember", "Q"): ember_q, ("Ember", "E"): ember_e, ("Ember", "X"): ember_x,
    ("Mist", "C"): mist_c, ("Mist", "Q"): mist_q, ("Mist", "E"): mist_e, ("Mist", "X"): mist_x,
    ("Aegis", "C"): aegis_c, ("Aegis", "Q"): aegis_q, ("Aegis", "E"): aegis_e, ("Aegis", "X"): aegis_x,
}


def finish(mask, pad=0.06):
    """Fit the drawn mask into the icon with a uniform margin, downsample, return RGBA white-on-alpha."""
    bb = mask.getbbox()
    if bb:
        w, h = bb[2] - bb[0], bb[3] - bb[1]
        side = max(w, h)
        target = S * (1 - 2 * pad)
        scale = target / side
        crop = mask.crop(bb).resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
        mask = Image.new("L", (S, S), 0)
        mask.paste(crop, ((S - crop.width) // 2, (S - crop.height) // 2))
    small = mask.resize((OUT, OUT), Image.LANCZOS)
    rgba = Image.new("RGBA", (OUT, OUT), (255, 255, 255, 0))
    rgba.putalpha(small)
    return rgba


def main():
    os.makedirs(UI_DIR, exist_ok=True)
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    agents = ["Jolt", "Ember", "Mist", "Aegis"]
    slots = ["C", "Q", "E", "X"]
    sheet = Image.new("RGBA", (len(slots) * 160 + 20, len(agents) * 160 + 20), (22, 26, 36, 255))
    for i, a in enumerate(agents):
        for j, s in enumerate(slots):
            icon = finish(ICONS[(a, s)]())
            path = os.path.join(UI_DIR, f"Ability_{a}_{s}.png")
            icon.save(path)
            sheet.alpha_composite(icon, (20 + j * 160 + 6, 20 + i * 160 + 6))
    sheet.save(os.path.join(PREVIEW_DIR, "char_ability_icons.png"))
    print("icons ->", UI_DIR)


if __name__ == "__main__":
    main()
