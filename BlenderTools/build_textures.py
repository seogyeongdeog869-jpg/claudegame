"""RIFTLINE / HANSEONG — stylized tileable textures (numpy + PIL, no bpy needed).

Every texture is 1024x1024 and seamless by construction: all noise is synthesised in the
frequency domain with integer frequencies (periodic), and every pattern (bricks, tiles, planks,
ribs...) uses a whole number of repeats with wrap-around distances.

Outputs  Art/Resources/Textures/T_<Name>_A.png (albedo, sRGB)
         Art/Resources/Textures/T_<Name>_N.png (tangent-space normal, OpenGL +Y up)
Preview  BlenderTools/previews/map_textures_tiling.png (each texture tiled 2x2 + lit normal check)

Physical size of one tile (used with riftlib.box_uv scale = 1 / size):
  Concrete 4 m, Plaster 4 m, Asphalt 4 m, Brick 2 m, Tile 2 m, Metal 2 m, Wood 2 m, Roof 2 m,
  Corrugated 2 m, Shutter 2 m, Grate 1 m, Gravel 2 m, Stone 2 m.
"""
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
TEX_DIR = os.path.join(ROOT, "RIFTLINE", "Assets", "_Project", "Art", "Resources", "Textures")
PREVIEW_DIR = os.path.join(HERE, "previews")
N = 1024

TILE_METERS = {"Concrete": 4.0, "Plaster": 4.0, "Asphalt": 4.0, "Brick": 2.0, "Tile": 2.0, "Metal": 2.0,
               "Wood": 2.0, "Roof": 2.0, "Corrugated": 2.0, "Shutter": 2.0, "Grate": 1.0, "Gravel": 2.0,
               "Stone": 2.0}

_f = np.fft.fftfreq(N) * N
FX, FY = np.meshgrid(_f, _f)
YY, XX = np.mgrid[0:N, 0:N].astype(np.float64) + 0.5


# ----------------------------------------------------------------------------- primitives
def noise(seed, lo=1.0, hi=32.0, beta=1.0, ax=1.0, ay=1.0):
    """Periodic band-limited fractal noise (zero mean, unit std). ax>1 stretches features along Y
    (columns change slowly... ) -> use ax to squash frequencies along x, ay along y."""
    rng = np.random.default_rng(seed)
    F = np.fft.fft2(rng.standard_normal((N, N)))
    r = np.sqrt((FX * ax) ** 2 + (FY * ay) ** 2)
    rr = np.maximum(r, 1e-6)
    amp = rr ** (-beta) * np.exp(-(r / hi) ** 2) * (1.0 - np.exp(-(r / lo) ** 2))
    amp[0, 0] = 0.0
    out = np.real(np.fft.ifft2(F * amp))
    out -= out.mean()
    return out / (out.std() + 1e-9)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def rand_table(seed, n):
    return np.random.default_rng(seed).random(n)


def rounded_rect_sdf(px, py, hx, hy, r):
    """Signed distance (negative inside) to a rounded rectangle centred at 0 with half extents hx, hy."""
    qx = np.abs(px) - hx + r
    qy = np.abs(py) - hy + r
    outside = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2)
    inside = np.minimum(np.maximum(qx, qy), 0)
    return outside + inside - r


def grid_cells(rows, cols, row_offset=0.0, x=None, y=None):
    """Running-bond grid. Returns (row, col, local x, local y, cell w, cell h) with wrap-around."""
    x = XX if x is None else x
    y = YY if y is None else y
    ch, cw = N / rows, N / cols
    r = np.floor(y / ch).astype(int) % rows
    xs = (x + (r % 2) * row_offset * cw) % N
    c = np.floor(xs / cw).astype(int) % cols
    lx = xs - c * cw - cw / 2
    ly = (y % N) - r * ch - ch / 2
    return r, c, lx, ly, cw, ch


def normal_map(h, tile_m, strength=1.0):
    """h in meters. OpenGL convention: +Y (green) = up in texture space (image rows go down)."""
    texel = tile_m / N
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * texel)
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * texel)
    nx, ny, nz = -dx * strength, dy * strength, np.ones_like(h)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    n = np.stack([nx / ln, ny / ln, nz / ln], -1)
    return n


def to_img(a):
    return Image.fromarray(np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8))


def save(name, albedo, height, strength=1.0):
    os.makedirs(TEX_DIR, exist_ok=True)
    n = normal_map(height, TILE_METERS[name], strength)
    to_img(np.clip(albedo, 0, 1)).save(os.path.join(TEX_DIR, f"T_{name}_A.png"), optimize=True)
    to_img(n * 0.5 + 0.5).save(os.path.join(TEX_DIR, f"T_{name}_N.png"), optimize=True)
    RESULTS.append((name, albedo, n))
    print(f"T_{name}: albedo mean {albedo.mean():.3f}, normal z min {n[..., 2].min():.2f}")


def colorize(value, tint):
    """value (H,W) * rgb tint -> (H,W,3)."""
    return value[..., None] * np.asarray(tint, dtype=np.float64)[None, None, :]


def mix(a, b, t):
    if np.ndim(t) == 2 and (np.ndim(a) == 3 or np.ndim(b) == 3 or np.ndim(a) == 1 or np.ndim(b) == 1):
        t = t[..., None]
    return a * (1 - t) + b * t


RESULTS = []


# ----------------------------------------------------------------------------- textures
def t_concrete():
    # cast-in-place concrete: 2x2 formwork panels (2 m), tie holes, soft mottling
    blot = noise(11, 1, 10, 1.6)
    blot2 = noise(12, 4, 40, 1.2)
    grain = noise(13, 90, 400, 0.4)
    r, c, lx, ly, cw, ch = grid_cells(2, 2)
    pid = r * 2 + c
    pv = rand_table(14, 4)[pid] - 0.5
    d = rounded_rect_sdf(lx, ly, cw / 2 - 2.5, ch / 2 - 2.5, 3)
    seam = 1 - smoothstep(-1.5, 1.5, -d)            # 1 on seam
    # tie holes: 3 x 3 per panel
    hx = (lx + cw / 2) / cw * 3
    hy = (ly + ch / 2) / ch * 3
    tdx = (hx % 1 - 0.5) * cw / 3
    tdy = (hy % 1 - 0.5) * ch / 3
    tie_r = np.sqrt(tdx ** 2 + tdy ** 2)
    tie = 1 - smoothstep(5.0, 7.5, tie_r)
    tie_ring = smoothstep(6.0, 8.0, tie_r) * (1 - smoothstep(8.0, 11.0, tie_r))
    v = 0.80 + 0.045 * blot + 0.02 * blot2 + 0.03 * pv + 0.010 * grain
    v -= 0.20 * seam + 0.28 * tie - 0.03 * tie_ring
    # faint horizontal pour lines
    pour = noise(15, 2, 12, 1.0, ax=6.0, ay=0.35)
    v += 0.012 * pour
    alb = colorize(v, (1.0, 0.99, 0.97))
    h = 0.0012 * blot2 + 0.0002 * grain - 0.006 * seam - 0.012 * tie
    save("Concrete", alb, h, 0.8)


def t_concretefloor():
    """Poured concrete slab floor: large saw-cut joints (2 m), soft mottling, faint trowel marks."""
    blot = noise(161, 1, 8, 1.6)
    blot2 = noise(162, 4, 40, 1.2)
    grain = noise(163, 90, 400, 0.4)
    r, c, lx, ly, cw, ch = grid_cells(2, 2)
    pv = rand_table(164, 4)[r * 2 + c] - 0.5
    d = rounded_rect_sdf(lx, ly, cw / 2 - 2.0, ch / 2 - 2.0, 2)
    joint = 1 - smoothstep(-1.2, 1.2, -d)
    swirl = noise(165, 3, 30, 1.1, ax=1.0, ay=1.0)
    v = 0.80 + 0.05 * blot + 0.02 * blot2 + 0.025 * pv + 0.008 * grain + 0.012 * np.sin(swirl * 3.0)
    v -= 0.22 * joint
    stain = smoothstep(1.0, 1.8, noise(166, 1, 6, 1.5)) * 0.05
    v -= stain
    alb = colorize(v, (1.0, 0.995, 0.985))
    h = 0.0008 * blot2 + 0.0002 * grain - 0.004 * joint
    TILE_METERS["ConcreteFloor"] = 4.0
    save("ConcreteFloor", alb, h, 0.8)


def t_plaster():
    blot = noise(21, 1, 8, 1.6)
    strokes = noise(22, 2, 22, 1.3, ax=2.5, ay=0.45)      # soft horizontal trowel strokes
    sand = noise(23, 120, 480, 0.2)
    v = 0.86 + 0.04 * blot + 0.014 * strokes + 0.006 * sand
    alb = colorize(v, (1.0, 0.985, 0.965))
    h = 0.0015 * strokes + 0.00025 * sand + 0.0008 * blot
    save("Plaster", alb, h, 1.0)


def t_brick():
    rows, cols, mortar = 16, 6, 9.0
    r, c, lx, ly, cw, ch = grid_cells(rows, cols, 0.5)
    bid = r * cols + c
    rv = rand_table(31, rows * cols)
    rv2 = rand_table(32, rows * cols)
    rv3 = rand_table(33, rows * cols)
    chip = noise(34, 20, 160, 0.8)
    d = rounded_rect_sdf(lx, ly, cw / 2 - mortar / 2, ch / 2 - mortar / 2, 4.0) + 1.6 * chip
    inside = smoothstep(0.5, -1.5, d)                    # 1 on brick
    bevel = smoothstep(0.0, -6.0, d)                     # 0 at edge -> 1 inside
    # palette of stylized reds
    pal = np.array([[0.62, 0.27, 0.19], [0.56, 0.24, 0.17], [0.68, 0.33, 0.22], [0.50, 0.22, 0.17],
                    [0.66, 0.38, 0.27], [0.45, 0.20, 0.16]])
    col = pal[(rv[bid] * len(pal)).astype(int) % len(pal)]
    col = col * (0.92 + 0.16 * rv2[bid])[..., None]
    blot = noise(35, 2, 14, 1.4)
    fine = noise(36, 40, 200, 0.7)
    shade = 1.0 + 0.06 * blot + 0.025 * fine
    shade += 0.07 * (-ly / ch)                           # hand-painted: lighter towards the top
    shade += 0.10 * (1 - bevel) * inside * (0.5 + 0.5 * np.clip(chip, -1, 1))  # worn edges catch light
    brick = col * shade[..., None]
    mortar_col = np.array([0.74, 0.71, 0.66]) * (0.95 + 0.05 * blot)[..., None]
    alb = mix(mortar_col, brick, inside)
    tilt = (rv3[bid] - 0.5) * 0.0015
    h = 0.012 * bevel + tilt + 0.0006 * fine - 0.0015 * (1 - inside) * noise(37, 30, 200, 0.5)
    save("Brick", alb, h, 0.55)


def t_tile():
    rows = cols = 4
    grout = 7.0
    r, c, lx, ly, cw, ch = grid_cells(rows, cols, 0.0)
    tid = r * cols + c
    rv = rand_table(41, 16)
    rv2 = rand_table(42, 16)
    chip = noise(43, 16, 120, 0.8)
    d = rounded_rect_sdf(lx, ly, cw / 2 - grout / 2, ch / 2 - grout / 2, 6.0) + 1.2 * chip
    inside = smoothstep(0.5, -1.5, d)
    bevel = smoothstep(0.0, -7.0, d)
    blot = noise(44, 1, 10, 1.5)
    fine = noise(45, 50, 260, 0.6)
    v = 0.80 + 0.07 * (rv[tid] - 0.5) + 0.04 * blot + 0.012 * fine
    v += 0.05 * (1 - bevel) * inside
    v += 0.025 * ((lx / cw) - (ly / ch)) * (rv2[tid] - 0.3)    # soft painted gradient per slab
    slab = colorize(v, (1.0, 0.98, 0.95))
    groutc = colorize(0.52 + 0.03 * blot, (1.0, 0.97, 0.93))
    alb = mix(groutc, slab, inside)
    h = 0.008 * bevel + (rv2[tid] - 0.5) * 0.0008 + 0.0003 * fine
    save("Tile", alb, h, 0.7)


def t_asphalt():
    rng = np.random.default_rng(51)
    blot = noise(52, 1, 8, 1.5)
    blot2 = noise(53, 6, 40, 1.0)
    # sparse aggregate speckles (soft)
    agg = np.zeros((N, N))
    pts = rng.random((2600, 2)) * N
    vals = rng.random(2600)
    img = np.zeros((N, N))
    for (px, py), val in zip(pts, vals):
        ix, iy = int(px), int(py)
        img[iy % N, ix % N] += (val - 0.45)
    # blur speckles periodically in frequency domain
    k = np.exp(-(FX ** 2 + FY ** 2) / (2 * 60.0 ** 2))
    agg = np.real(np.fft.ifft2(np.fft.fft2(img) * k))
    agg /= (np.abs(agg).max() + 1e-9)
    # thin cracks: iso-lines of a noise field, masked to a few areas
    cn = noise(54, 3, 24, 1.3)
    crack_line = 1 - smoothstep(0.0, 0.035, np.abs(cn))
    crack_mask = smoothstep(0.9, 1.5, noise(55, 1, 5, 1.5))
    crack = crack_line * crack_mask
    # repair patches
    patch = smoothstep(0.8, 1.3, noise(56, 1, 6, 1.6)) * 0.6
    v = 0.44 + 0.035 * blot + 0.015 * blot2 + 0.09 * agg - 0.03 * patch - 0.08 * crack
    alb = colorize(v, (1.0, 1.0, 1.02))
    h = 0.0004 * blot2 + 0.0012 * agg - 0.003 * crack + 0.0008 * patch
    save("Asphalt", alb, h, 1.0)


def t_metal():
    r, c, lx, ly, cw, ch = grid_cells(2, 2, 0.0)
    pid = r * 2 + c
    pv = rand_table(61, 4)
    d = rounded_rect_sdf(lx, ly, cw / 2 - 3, ch / 2 - 3, 4)
    inside = smoothstep(0.5, -1.5, d)
    bevel = smoothstep(0.0, -8.0, d)
    # rivets along each panel border
    ex = cw / 2 - 16
    ey = ch / 2 - 16
    near_x = np.abs(np.abs(lx) - ex)
    near_y = np.abs(np.abs(ly) - ey)
    rpitch = 64.0
    rx = ((lx + cw / 2) % rpitch) - rpitch / 2
    ry = ((ly + ch / 2) % rpitch) - rpitch / 2
    riv1 = np.sqrt(near_x ** 2 + ry ** 2)
    riv2 = np.sqrt(near_y ** 2 + rx ** 2)
    rd = np.minimum(riv1, riv2)
    rivet = np.clip(1 - (rd / 6.0) ** 2, 0, 1) ** 0.5
    blot = noise(62, 1, 10, 1.5)
    streak = noise(63, 2, 90, 1.0, ax=4.0, ay=0.25)      # faint vertical streaks
    wear_n = noise(64, 10, 90, 1.0)
    wear = (1 - bevel) * inside * smoothstep(-0.2, 0.8, wear_n)
    v = 0.74 + 0.04 * blot + 0.015 * streak + 0.04 * (pv[pid] - 0.5)
    v += 0.14 * wear + 0.08 * rivet - 0.22 * (1 - inside)
    alb = colorize(v, (1.0, 1.0, 1.0))
    h = 0.004 * bevel + 0.004 * rivet + 0.0002 * streak
    save("Metal", alb, h, 0.6)


def t_wood():
    rows = 8
    rng = np.random.default_rng(71)
    ch = N / rows
    r = np.floor(YY / ch).astype(int) % rows
    ly = YY - r * ch - ch / 2
    # joints per row (two per row, wrapping)
    j_a = rng.random(rows) * N
    j_b = (j_a + N * (0.38 + 0.24 * rng.random(rows))) % N
    joints = np.sort(np.stack([j_a, j_b], 1), axis=1)
    j0 = joints[r, 0]
    j1 = joints[r, 1]
    seg = ((XX >= j0) & (XX < j1)).astype(int)
    pid = r * 2 + seg

    def wrapd(a, b):
        dd = np.abs(a - b)
        return np.minimum(dd, N - dd)
    dj = np.minimum(wrapd(XX, j0), wrapd(XX, j1))
    gap = 3.0
    d_side = ch / 2 - np.abs(ly) - gap / 2
    d_end = dj - gap / 2
    d = np.minimum(d_side, d_end)
    chip = noise(72, 20, 150, 0.8)
    d = d + 1.0 * chip
    inside = smoothstep(-0.5, 1.5, d)
    bevel = smoothstep(0.0, 6.0, d)
    pv = rand_table(73, rows * 2)
    pv2 = rand_table(74, rows * 2)
    g = noise(75, 1, 40, 1.2, ax=0.08, ay=1.0)
    g2 = noise(76, 4, 120, 0.9, ax=0.1, ay=1.0)
    grain = 0.5 + 0.5 * np.sin(2 * np.pi * ((ly / ch) * 5.0 + 1.4 * g + pv[pid] * 7))
    base = np.array([0.60, 0.42, 0.27])
    tone = 0.88 + 0.22 * pv[pid] + 0.04 * noise(77, 1, 8, 1.5)
    v = tone * (1.0 - 0.16 * grain + 0.05 * g2)
    v += 0.08 * (1 - bevel) * inside
    alb = colorize(v, base) * (1 + 0.06 * (pv2[pid] - 0.5))[..., None]
    # nails near plank ends
    nail = np.zeros((N, N))
    for ofs in (12.0, -12.0):
        for jj in (j0, j1):
            nx = ((XX - jj - ofs + N / 2) % N) - N / 2
            for ny0 in (-ch * 0.25, ch * 0.25):
                nail = np.maximum(nail, 1 - smoothstep(2.0, 4.0, np.sqrt(nx ** 2 + (ly - ny0) ** 2)))
    gapcol = np.array([0.16, 0.11, 0.08])
    alb = mix(gapcol, alb, inside)
    alb = mix(alb, np.array([0.30, 0.28, 0.26]), nail * 0.8)
    h = 0.006 * bevel + 0.0006 * grain * inside + 0.0004 * g2 - 0.001 * nail
    save("Wood", alb, h, 0.7)


def t_roof():
    # Korean giwa: convex cover-tile ridges (sugiwa) over concave pan-tile channels (amgiwa).
    # Ridges run along V (down the slope); courses of overlapping tiles every 1/5 tile.
    cols, courses = 6, 5
    pw = N / cols
    u = (XX % pw) / pw
    ch = N / courses
    cr = np.floor(YY / ch).astype(int) % courses
    vloc = (YY - cr * ch) / ch                       # 0 = upper end of a tile, 1 = lower lip
    ridge_w = 0.38
    du = np.abs(u - 0.5) / (ridge_w / 2)             # <1 on the ridge
    on_ridge = du < 1.0
    ridge = np.sqrt(np.clip(1 - du ** 2, 0, 1))
    cu = np.where(u < 0.5, u + 0.5, u - 0.5)          # channel centred at u=0/1 -> remap 0..1
    cu = (cu - 0.5) / (1 - ridge_w) * 2               # -1..1 across the channel
    chan = np.clip(1 - cu ** 2, 0, 1)
    colidx = np.floor(XX / pw).astype(int) % cols
    tid = cr * cols + colidx
    tv = rand_table(81, cols * courses)
    tv2 = rand_table(84, cols * courses)
    lip = smoothstep(0.90, 0.985, vloc) * (1 - smoothstep(0.985, 1.0, vloc))
    below_lip = 1 - smoothstep(0.0, 0.10, vloc)       # shadow cast by the tile above
    blot = noise(82, 1, 8, 1.5)
    fine = noise(83, 30, 200, 0.7)
    # hand painted shading: ridge lit on top, dark flanks; channel darker next to the ridges
    ridge_v = 0.50 + 0.30 * ridge ** 1.5 + 0.10 * (tv[tid] - 0.5)
    chan_v = 0.34 + 0.12 * chan + 0.06 * (tv2[tid] - 0.5)
    v = np.where(on_ridge, ridge_v, chan_v)
    v = v * (1 - 0.30 * below_lip) + 0.10 * lip * on_ridge
    v += 0.04 * blot + 0.012 * fine
    alb = colorize(v, (0.86, 0.90, 0.98))
    h = np.where(on_ridge, 0.045 * ridge, -0.012 * chan) + 0.010 * vloc - 0.012 * below_lip
    save("Roof", alb, h, 0.40)


def t_corrugated():
    ribs = 8
    pw = N / ribs
    u = (XX % pw) / pw
    # trapezoid profile
    prof = np.clip(np.minimum((u - 0.10) / 0.12, (0.90 - u) / 0.12), 0, 1)
    prof = np.where((u > 0.22) & (u < 0.78), 1.0, prof)
    edge = np.clip(1 - np.abs(prof - 0.5) * 2, 0, 1)
    blot = noise(91, 1, 8, 1.5)
    streak = noise(92, 2, 60, 1.0, ax=4.0, ay=0.3)
    wear = smoothstep(0.4, 1.2, noise(93, 3, 30, 1.3)) * edge
    v = 0.76 + 0.045 * blot + 0.015 * streak + 0.06 * prof + 0.08 * wear
    alb = colorize(v, (1.0, 1.0, 1.0))
    h = 0.025 * prof + 0.0002 * streak
    save("Corrugated", alb, h, 0.35)


def t_shutter():
    slats = 24
    ph = N / slats
    v_ = (YY % ph) / ph
    prof = np.sin(np.clip(v_ / 0.88, 0, 1) * np.pi) ** 0.6
    groove = (v_ > 0.88).astype(float)
    sid = (np.floor(YY / ph).astype(int)) % slats
    sv = rand_table(101, slats)
    blot = noise(102, 1, 8, 1.5)
    streak = noise(103, 2, 60, 1.0, ax=4.0, ay=0.3)
    v = 0.78 + 0.04 * blot + 0.02 * streak + 0.03 * (sv[sid] - 0.5) + 0.06 * (prof - 0.5) - 0.25 * groove
    alb = colorize(v, (1.0, 1.0, 1.0))
    h = 0.006 * prof - 0.002 * groove
    save("Shutter", alb, h, 0.6)


def t_grate():
    # 1 m tile: bearing bars along v every 32 px, cross bars every 128 px
    bar_p, bar_w = 32.0, 9.0
    cross_p, cross_w = 128.0, 10.0
    du = np.abs((XX % bar_p) - bar_p / 2)
    dv = np.abs((YY % cross_p) - cross_p / 2)
    bar = smoothstep(bar_w / 2 + 1, bar_w / 2 - 1, du)
    cross = smoothstep(cross_w / 2 + 1, cross_w / 2 - 1, dv)
    solid = np.maximum(bar, cross)
    blot = noise(111, 1, 8, 1.5)
    wear = smoothstep(0.2, 1.0, noise(112, 6, 60, 1.0))
    v = 0.68 + 0.05 * blot + 0.12 * wear * solid
    hole = 0.10 + 0.03 * blot
    val = v * solid + hole * (1 - solid)
    alb = colorize(val, (1.0, 1.0, 1.0))
    h = 0.02 * solid + 0.004 * bar * cross
    save("Grate", alb, h, 0.5)


def t_gravel():
    rng = np.random.default_rng(121)
    cells = 26
    cw = N / cells
    pts = (np.stack(np.meshgrid(np.arange(cells), np.arange(cells)), -1).reshape(-1, 2) + 0.15
           + 0.7 * rng.random((cells * cells, 2))) * cw
    cols = rng.random(cells * cells)
    sizes = 0.35 + 0.25 * rng.random(cells * cells)
    best = np.full((N, N), 1e9)
    second = np.full((N, N), 1e9)
    bid = np.zeros((N, N), dtype=int)
    for i, (px, py) in enumerate(pts):
        dx = ((XX - px + N / 2) % N) - N / 2
        dy = ((YY - py + N / 2) % N) - N / 2
        dd = np.sqrt(dx * dx + dy * dy) / (sizes[i] * cw * 1.4)
        closer = dd < best
        second = np.where(closer, best, np.minimum(second, dd))
        bid = np.where(closer, i, bid)
        best = np.where(closer, dd, best)
    peb = np.clip(1 - best, 0, 1)
    dome = np.sqrt(peb)
    pal = np.array([[0.72, 0.68, 0.60], [0.62, 0.60, 0.57], [0.78, 0.74, 0.66], [0.55, 0.50, 0.44],
                    [0.68, 0.64, 0.58]])
    pc = pal[(cols[bid] * len(pal)).astype(int) % len(pal)]
    blot = noise(122, 1, 8, 1.5)
    shade = (0.82 + 0.25 * dome + 0.04 * blot)[..., None]
    soil = np.array([0.36, 0.31, 0.26]) * (1 + 0.08 * blot)[..., None]
    m = smoothstep(0.0, 0.15, peb)
    alb = mix(soil, pc * shade, m)
    h = 0.012 * dome
    save("Gravel", alb, h, 0.6)


def t_stone():
    # dressed granite blocks (hanok base, curbs): 3 courses of varying lengths
    rows = 4
    rng = np.random.default_rng(131)
    ch = N / rows
    r = np.floor(YY / ch).astype(int) % rows
    ly = YY - r * ch - ch / 2
    base_j = rng.random(rows) * N
    joints = np.sort(np.stack([base_j, (base_j + N * (0.28 + 0.08 * rng.random(rows))) % N,
                               (base_j + N * (0.62 + 0.08 * rng.random(rows))) % N], 1), axis=1)

    def wrapd(a, b):
        dd = np.abs(a - b)
        return np.minimum(dd, N - dd)
    dj = np.minimum(np.minimum(wrapd(XX, joints[r, 0]), wrapd(XX, joints[r, 1])), wrapd(XX, joints[r, 2]))
    seg = (XX >= joints[r, 0]).astype(int) + (XX >= joints[r, 1]).astype(int) + (XX >= joints[r, 2]).astype(int)
    sid = r * 4 + seg % 3
    chip = noise(132, 10, 120, 0.9)
    d = np.minimum(ch / 2 - np.abs(ly) - 5, dj - 5) + 1.5 * chip
    inside = smoothstep(-0.5, 1.5, d)
    bevel = smoothstep(0, 10, d)
    sv = rand_table(133, rows * 4)
    blot = noise(134, 1, 10, 1.4)
    speck = noise(135, 80, 400, 0.3)
    v = 0.74 + 0.06 * (sv[sid] - 0.5) + 0.04 * blot + 0.02 * speck + 0.06 * (1 - bevel) * inside
    stone = colorize(v, (0.98, 0.97, 0.95))
    joint = colorize(0.36 + 0.03 * blot, (1.0, 0.98, 0.95))
    alb = mix(joint, stone, inside)
    h = 0.01 * bevel + 0.0004 * speck + 0.001 * blot
    save("Stone", alb, h, 0.6)


def t_shop():
    """Stylised shop interior seen through glass (warm): back wall, shelves with colourful goods,
    ceiling lights. Tiles 3 m wide x 3 m tall (box_uv scale 1/3)."""
    TILE_METERS["Shop"] = 3.0
    rng = np.random.default_rng(141)
    u, v = XX / N, 1.0 - YY / N            # v up
    wall = np.array([0.93, 0.86, 0.74])
    alb = np.ones((N, N, 3)) * wall
    blot = noise(142, 1, 6, 1.5)
    alb *= (1 + 0.05 * blot)[..., None]
    # ceiling glow band
    top = smoothstep(0.80, 0.93, v)
    alb = mix(alb, np.array([1.0, 0.98, 0.92]), top * 0.9)
    # light tubes
    for lx in (0.17, 0.5, 0.83):
        tube = (np.abs(u - lx) < 0.12) & (np.abs(v - 0.955) < 0.012)
        alb[tube] = (1.0, 1.0, 0.97)
    # shelves: 4 levels between v=0.08 and 0.72, 3 units across
    shelf_levels = [0.06, 0.22, 0.38, 0.54, 0.70]
    pal = np.array([[0.85, 0.25, 0.22], [0.95, 0.72, 0.18], [0.25, 0.55, 0.85], [0.35, 0.70, 0.35],
                    [0.95, 0.95, 0.92], [0.80, 0.40, 0.65], [0.95, 0.55, 0.20], [0.30, 0.30, 0.35]])
    for unit in range(3):
        u0, u1 = unit / 3 + 0.015, (unit + 1) / 3 - 0.015
        side = ((np.abs(u - u0) < 0.008) | (np.abs(u - u1) < 0.008)) & (v > 0.04) & (v < 0.74)
        alb[side] = (0.55, 0.50, 0.46)
        for k in range(len(shelf_levels) - 1):
            b0, b1 = shelf_levels[k], shelf_levels[k + 1]
            board = (u > u0) & (u < u1) & (np.abs(v - b0) < 0.008)
            alb[board] = (0.62, 0.58, 0.54)
            # goods: little rectangles standing on the board
            x = u0 + 0.01
            while x < u1 - 0.02:
                w = rng.uniform(0.012, 0.035)
                h = rng.uniform(0.35, 0.8) * (b1 - b0 - 0.02)
                col = pal[rng.integers(len(pal))] * rng.uniform(0.85, 1.05)
                m = (u > x) & (u < min(x + w, u1 - 0.01)) & (v > b0 + 0.008) & (v < b0 + 0.008 + h)
                alb[m] = col
                x += w + rng.uniform(0.002, 0.008)
    # counter at the bottom front
    counter = (v < 0.05)
    alb[counter] = (0.45, 0.36, 0.30)
    h = np.zeros((N, N))
    save("Shop", alb, h, 0.0)


def t_blinds():
    """Upper-floor window interior: curtains / blinds with warm light (tiles 1.5 m)."""
    TILE_METERS["Blinds"] = 1.5
    u, v = XX / N, 1.0 - YY / N
    slat = 0.5 + 0.5 * np.sin(2 * np.pi * v * 36)
    blot = noise(151, 1, 5, 1.6)
    curtain = smoothstep(0.30, 0.34, np.abs(u - 0.5))           # curtains at both sides
    fold = 0.5 + 0.5 * np.sin(2 * np.pi * u * 14)
    base = np.array([0.98, 0.90, 0.76])
    alb = base * (0.85 + 0.12 * slat + 0.05 * blot)[..., None]
    cur = np.array([0.80, 0.48, 0.36]) * (0.8 + 0.25 * fold)[..., None]
    alb = mix(alb, cur, curtain)
    save("Blinds", alb, np.zeros((N, N)), 0.0)


# ----------------------------------------------------------------------------- tiling preview
def preview():
    tiles = []
    L = np.array([-0.45, 0.55, 0.70])
    L = L / np.linalg.norm(L)
    for name, alb, n in RESULTS:
        small = Image.fromarray((np.clip(alb, 0, 1) * 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS)
        a = np.asarray(small).astype(np.float64) / 255
        nn = np.asarray(Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS))
        nn = nn.astype(np.float64) / 255 * 2 - 1
        lit = np.clip((nn * L).sum(-1), 0, 1)[..., None] * 0.85 + 0.25
        shaded = np.clip(a * lit, 0, 1)
        t2 = np.tile(shaded, (2, 2, 1))
        tiles.append((name, (t2 * 255).astype(np.uint8)))
    from PIL import ImageDraw
    cols = 5
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 520, rows * 540), (30, 30, 34))
    dr = ImageDraw.Draw(sheet)
    for i, (name, t2) in enumerate(tiles):
        x, y = (i % cols) * 520 + 4, (i // cols) * 540 + 24
        sheet.paste(Image.fromarray(t2), (x, y))
        dr.text((x, y - 18), f"T_{name} (2x2 tiled, lit by normal map)", fill=(230, 230, 230))
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    sheet.save(os.path.join(PREVIEW_DIR, "map_textures_tiling.png"))


if __name__ == "__main__":
    for fn in (t_concrete, t_concretefloor, t_plaster, t_brick, t_tile, t_asphalt, t_metal, t_wood, t_roof, t_corrugated,
               t_shutter, t_grate, t_gravel, t_stone, t_shop, t_blinds):
        fn()
    preview()
    print("done")
