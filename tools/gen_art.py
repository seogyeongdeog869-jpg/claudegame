#!/usr/bin/env python3
"""
Procedural art generator for ETHERGARD.
- Tileable terrain textures (grass, dirt, stone, water, sand, dungeon, cave...)
- A painted title illustration (night castle scene)
- Item icons
Outputs PNGs into assets/img/.
"""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "img")
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------------------
# tileable value-noise / fbm
# ---------------------------------------------------------------------------
def tileable_grid(period, seed):
    rng = np.random.default_rng(seed)
    g = rng.random((period, period))
    return g

def sample_tileable(grid, size):
    """bilinear upsample a (p,p) grid to (size,size) with periodic wrap."""
    p = grid.shape[0]
    xs = np.linspace(0, p, size, endpoint=False)
    x0 = np.floor(xs).astype(int) % p
    x1 = (x0 + 1) % p
    fx = xs - np.floor(xs)
    row = np.zeros((size, p))
    # interpolate along x for every grid row
    def interp_axis(arr, i0, i1, f):
        return arr[:, i0] * (1 - f) + arr[:, i1] * f
    tmp = grid[:, x0] * (1 - fx) + grid[:, x1] * fx   # shape (p, size)
    ys = np.linspace(0, p, size, endpoint=False)
    y0 = np.floor(ys).astype(int) % p
    y1 = (y0 + 1) % p
    fy = (ys - np.floor(ys))[:, None]
    out = tmp[y0, :] * (1 - fy) + tmp[y1, :] * fy
    return out

def fbm(size, seed, octaves=5, base_period=4, persistence=0.55):
    out = np.zeros((size, size))
    amp = 1.0; total = 0.0; period = base_period
    for o in range(octaves):
        out += sample_tileable(tileable_grid(period, seed + o * 97), size) * amp
        total += amp; amp *= persistence; period *= 2
    out /= total
    return out

def smooth(a):
    return a * a * (3 - 2 * a)

# ---------------------------------------------------------------------------
# color helpers
# ---------------------------------------------------------------------------
def lerp_col(c1, c2, t):
    t = np.clip(t, 0, 1)
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))

def texture(size, seed, ramp, contrast=1.0, octaves=5, base_period=4):
    """ramp: list of (pos, (r,g,b)) sorted by pos in [0,1]."""
    n = fbm(size, seed, octaves, base_period)
    n = (n - n.min()) / (n.max() - n.min() + 1e-9)
    n = smooth(n)
    n = np.clip((n - 0.5) * contrast + 0.5, 0, 1)
    img = np.zeros((size, size, 3), dtype=np.uint8)
    positions = [r[0] for r in ramp]
    for y in range(size):
        for x in range(size):
            v = n[y, x]
            # find segment
            for i in range(len(ramp) - 1):
                if positions[i] <= v <= positions[i + 1]:
                    t = (v - positions[i]) / (positions[i + 1] - positions[i] + 1e-9)
                    img[y, x] = lerp_col(ramp[i][1], ramp[i + 1][1], t)
                    break
            else:
                img[y, x] = ramp[-1][1]
    return Image.fromarray(img, 'RGB')

def add_speckle(img, seed, amount=14, density=0.10):
    arr = np.array(img).astype(int)
    rng = np.random.default_rng(seed)
    mask = rng.random(arr.shape[:2]) < density
    delta = (rng.random(arr.shape[:2]) * 2 - 1) * amount
    for c in range(3):
        arr[:, :, c] = np.where(mask, np.clip(arr[:, :, c] + delta, 0, 255), arr[:, :, c])
    return Image.fromarray(arr.astype(np.uint8), 'RGB')

# ---------------------------------------------------------------------------
# terrain tiles (64x64, tileable)
# ---------------------------------------------------------------------------
def make_tiles():
    S = 64
    print("Generating terrain textures...")
    specs = {
        "grass": ([(0.0,(58,120,52)),(0.4,(74,142,58)),(0.7,(96,168,72)),(1.0,(126,190,96))], 111, 1.1),
        "grass2":([(0.0,(52,110,48)),(0.4,(66,132,54)),(0.7,(86,156,66)),(1.0,(112,178,86))], 222, 1.1),
        "dirt":  ([(0.0,(92,66,44)),(0.4,(120,88,58)),(0.7,(146,110,72)),(1.0,(168,132,92))], 333, 1.0),
        "path":  ([(0.0,(120,104,80)),(0.4,(150,132,102)),(0.7,(176,158,124)),(1.0,(198,182,148))], 444, 0.9),
        "sand":  ([(0.0,(180,158,110)),(0.4,(202,180,128)),(0.7,(220,200,150)),(1.0,(236,220,176))], 555, 0.85),
        "stone": ([(0.0,(88,90,98)),(0.4,(112,116,126)),(0.7,(140,144,154)),(1.0,(168,172,182))], 666, 1.0),
        "dfloor":([(0.0,(38,36,48)),(0.4,(54,52,68)),(0.7,(72,68,88)),(1.0,(92,88,110))], 777, 1.1),
        "dwall": ([(0.0,(24,22,32)),(0.4,(38,36,50)),(0.7,(54,50,68)),(1.0,(70,66,86))], 888, 1.2),
        "cave":  ([(0.0,(30,28,34)),(0.4,(46,42,50)),(0.7,(64,58,68)),(1.0,(84,78,90))], 999, 1.15),
        "snow":  ([(0.0,(196,206,224)),(0.5,(220,228,240)),(1.0,(244,248,255))], 1212, 0.7),
        "lava":  ([(0.0,(60,18,10)),(0.35,(150,40,16)),(0.6,(220,90,20)),(0.85,(255,160,40)),(1.0,(255,220,120))], 1313, 1.3),
    }
    for name, (ramp, seed, contrast) in specs.items():
        img = texture(S, seed, ramp, contrast=contrast, octaves=5, base_period=8)
        img = add_speckle(img, seed + 1, amount=12, density=0.12)
        img.save(os.path.join(OUT, f"t_{name}.png"))
    # water: layered with subtle blue ramp + brighter highlights
    water = texture(S, 4321, [(0.0,(28,74,128)),(0.45,(40,104,168)),(0.75,(66,140,196)),(1.0,(120,190,224))],
                    contrast=0.9, octaves=4, base_period=6)
    water.save(os.path.join(OUT, "t_water.png"))
    print(f"  wrote {len(specs)+1} terrain textures")

# ---------------------------------------------------------------------------
# parchment / UI panel texture
# ---------------------------------------------------------------------------
def make_ui():
    print("Generating UI textures...")
    S = 256
    p = texture(S, 24680, [(0.0,(46,38,30)),(0.5,(58,48,38)),(1.0,(72,60,46))],
                contrast=0.7, octaves=5, base_period=8)
    p = add_speckle(p, 5, amount=10, density=0.08)
    p.save(os.path.join(OUT, "panel.png"))
    # vignette overlay
    vig = Image.new('L', (512, 512), 0)
    d = ImageDraw.Draw(vig)
    for i in range(256):
        a = int(255 * (i / 255) ** 2.2)
        d.ellipse([i, i, 512 - i, 512 - i], outline=255 - a)
    vig = vig.filter(ImageFilter.GaussianBlur(30))
    vig.save(os.path.join(OUT, "vignette.png"))
    print("  wrote panel + vignette")

# ---------------------------------------------------------------------------
# title illustration
# ---------------------------------------------------------------------------
def make_title():
    print("Generating title illustration...")
    W, H = 1280, 720
    img = Image.new('RGB', (W, H))
    px = img.load()
    # sky gradient (deep night -> horizon glow)
    top = (12, 14, 40); midd = (34, 26, 70); horiz = (120, 70, 110)
    for y in range(H):
        t = y / H
        if t < 0.62:
            c = lerp_col(top, midd, t / 0.62)
        else:
            c = lerp_col(midd, horiz, (t - 0.62) / 0.38)
        for x in range(W):
            px[x, y] = c
    d = ImageDraw.Draw(img, 'RGBA')

    rng = random.Random(2024)
    # stars
    for _ in range(360):
        x = rng.randint(0, W); y = rng.randint(0, int(H * 0.6))
        b = rng.randint(120, 255)
        s = rng.choice([1, 1, 1, 2])
        d.ellipse([x, y, x + s, y + s], fill=(b, b, min(255, b + 20)))
    # shooting star
    d.line([(900, 90), (1010, 150)], fill=(255, 255, 240, 200), width=2)

    # moon with glow
    mx, my, mr = 980, 170, 78
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for i in range(60, 0, -1):
        a = int(70 * (i / 60) ** 2)
        gd.ellipse([mx - mr - i * 3, my - mr - i * 3, mx + mr + i * 3, my + mr + i * 3],
                   fill=(200, 210, 240, a // 6))
    glow = glow.filter(ImageFilter.GaussianBlur(8))
    img = Image.alpha_composite(img.convert('RGBA'), glow).convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')
    d.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=(226, 230, 244))
    # moon craters
    for _ in range(10):
        cx = mx + rng.randint(-mr + 12, mr - 12); cy = my + rng.randint(-mr + 12, mr - 12)
        if (cx - mx) ** 2 + (cy - my) ** 2 < (mr - 10) ** 2:
            cs = rng.randint(4, 13)
            d.ellipse([cx, cy, cx + cs, cy + cs], fill=(206, 210, 226))

    # far mountains
    def ridge(base_y, amp, col, seed, step=40):
        r = random.Random(seed)
        pts = [(0, H)]
        y = base_y
        for x in range(0, W + step, step):
            y = base_y + r.randint(-amp, amp)
            pts.append((x, y))
        pts.append((W, H))
        d.polygon(pts, fill=col)
    ridge(430, 60, (40, 42, 74), 1)
    ridge(490, 70, (30, 30, 58), 2)

    # castle silhouette
    cx0 = 520
    castle = (16, 16, 34)
    # main keep
    d.rectangle([cx0, 300, cx0 + 220, 560], fill=castle)
    # towers
    for tx in [cx0 - 40, cx0 + 90, cx0 + 220]:
        d.rectangle([tx, 250, tx + 60, 560], fill=castle)
        # crenellations
        for k in range(4):
            d.rectangle([tx + k * 15, 240, tx + k * 15 + 10, 252], fill=castle)
        # tower roof
        d.polygon([(tx - 6, 250), (tx + 66, 250), (tx + 30, 200)], fill=(28, 20, 42))
    # gate
    d.pieslice([cx0 + 80, 470, cx0 + 140, 590], 180, 360, fill=(8, 8, 18))
    # lit windows
    for wy in [340, 400, 460]:
        for wx in [cx0 - 20, cx0 + 30, cx0 + 110, cx0 + 170, cx0 + 240]:
            if rng.random() < 0.7:
                d.rectangle([wx, wy, wx + 10, wy + 16], fill=(255, 200, 90))
    # tower windows glow
    for tx in [cx0 - 40, cx0 + 90, cx0 + 220]:
        d.rectangle([tx + 22, 300, tx + 38, 322], fill=(255, 190, 80))

    # near hills / ground
    ridge(600, 30, (18, 24, 22), 3, step=60)
    d.rectangle([0, 640, W, H], fill=(12, 18, 16))

    # foreground trees (silhouette)
    tr = random.Random(77)
    for _ in range(14):
        x = tr.randint(-20, W)
        h = tr.randint(120, 240)
        base = H - tr.randint(0, 40)
        w = h // 3
        d.rectangle([x - 6, base - h // 3, x + 6, base], fill=(6, 10, 10))
        for layer in range(4):
            ly = base - h // 3 - layer * (h // 6)
            lw = w - layer * (w // 6)
            d.polygon([(x - lw, ly), (x + lw, ly), (x, ly - h // 4)], fill=(8, 14, 12))

    # fog band
    fog = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog)
    for y in range(560, 660):
        a = int(60 * (1 - abs(y - 610) / 50))
        fd.line([(0, y), (W, y)], fill=(150, 160, 190, max(0, a)))
    fog = fog.filter(ImageFilter.GaussianBlur(12))
    img = Image.alpha_composite(img.convert('RGBA'), fog).convert('RGB')

    # vignette
    vig = Image.new('L', (W, H), 0)
    vd = ImageDraw.Draw(vig)
    vd.ellipse([-260, -180, W + 260, H + 260], fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new('RGB', (W, H), (0, 0, 0))
    img = Image.composite(img, dark, vig)

    img.save(os.path.join(OUT, "title_bg.png"))
    print(f"  wrote title_bg.png  {os.path.getsize(os.path.join(OUT,'title_bg.png'))/1e6:.2f} MB")

# ---------------------------------------------------------------------------
# item icons (48x48)
# ---------------------------------------------------------------------------
def new_icon(S=48):
    return Image.new('RGBA', (S, S), (0, 0, 0, 0))

def shade_rect(d, box, base, light=None, dark=None):
    x0, y0, x1, y1 = box
    d.rectangle(box, fill=base)
    if light: d.rectangle([x0, y0, x1, y0 + max(1,(y1-y0)//4)], fill=light)
    if dark:  d.rectangle([x0, y1 - max(1,(y1-y0)//4), x1, y1], fill=dark)

def make_icons():
    print("Generating item icons...")
    icons = {}
    S = 48

    def potion(color, hi):
        im = new_icon(); d = ImageDraw.Draw(im)
        d.rectangle([20, 8, 28, 16], fill=(120, 90, 60))       # cork
        d.rectangle([22, 14, 26, 20], fill=(150, 120, 80))     # neck
        d.ellipse([12, 18, 36, 42], fill=color)                # bulb
        d.ellipse([17, 22, 26, 30], fill=hi)                   # highlight
        d.arc([12, 18, 36, 42], 40, 140, fill=(255,255,255,120), width=2)
        return im
    icons['potion_hp'] = potion((210, 50, 60), (255, 150, 150))
    icons['potion_mp'] = potion((60, 110, 230), (150, 190, 255))
    icons['potion_big'] = potion((230, 180, 40), (255, 240, 160))

    # sword
    im = new_icon(); d = ImageDraw.Draw(im)
    d.polygon([(24, 4), (29, 30), (24, 36), (19, 30)], fill=(210, 220, 235))
    d.polygon([(24, 4), (26, 28), (24, 33)], fill=(255, 255, 255))
    d.rectangle([14, 30, 34, 35], fill=(150, 110, 60))          # guard
    d.rectangle([22, 34, 26, 44], fill=(110, 78, 44))           # grip
    d.ellipse([21, 42, 27, 46], fill=(210, 180, 90))            # pommel
    icons['sword'] = im

    # greatsword
    im = new_icon(); d = ImageDraw.Draw(im)
    d.polygon([(24, 2), (31, 30), (24, 34), (17, 30)], fill=(180, 200, 230))
    d.polygon([(24, 2), (27, 28), (24, 32)], fill=(240, 250, 255))
    d.rectangle([12, 29, 36, 34], fill=(120, 120, 130))
    d.rectangle([22, 33, 26, 45], fill=(90, 70, 50))
    icons['greatsword'] = im

    # shield
    im = new_icon(); d = ImageDraw.Draw(im)
    d.polygon([(24, 6), (40, 12), (38, 34), (24, 44), (10, 34), (8, 12)], fill=(90, 100, 130))
    d.polygon([(24, 10), (35, 15), (33, 32), (24, 39), (15, 32), (13, 15)], fill=(150, 160, 190))
    d.polygon([(24, 14), (24, 34)], fill=(210, 220, 240))
    d.line([(14, 22), (34, 22)], fill=(210, 220, 240), width=2)
    icons['shield'] = im

    # armor
    im = new_icon(); d = ImageDraw.Draw(im)
    d.polygon([(12, 12), (36, 12), (40, 22), (36, 42), (12, 42), (8, 22)], fill=(120, 128, 150))
    d.polygon([(12, 12), (24, 18), (36, 12), (34, 24), (24, 26), (14, 24)], fill=(160, 170, 195))
    d.ellipse([20, 26, 28, 34], fill=(210, 180, 90))
    icons['armor'] = im

    # key
    im = new_icon(); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 26, 26], outline=(230, 200, 90), width=4)
    d.rectangle([21, 24, 25, 42], fill=(230, 200, 90))
    d.rectangle([25, 34, 31, 38], fill=(230, 200, 90))
    d.rectangle([25, 40, 30, 44], fill=(230, 200, 90))
    icons['key'] = im

    # coin
    im = new_icon(); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 38, 38], fill=(210, 170, 50))
    d.ellipse([13, 13, 35, 35], fill=(240, 205, 80))
    d.ellipse([16, 16, 32, 32], outline=(200, 150, 40), width=2)
    d.text((21, 18), "G", fill=(160, 110, 30))
    icons['coin'] = im

    # gem
    im = new_icon(); d = ImageDraw.Draw(im)
    d.polygon([(24, 8), (38, 20), (24, 42), (10, 20)], fill=(80, 210, 200))
    d.polygon([(24, 8), (31, 20), (24, 26), (17, 20)], fill=(160, 250, 245))
    d.polygon([(10, 20), (24, 26), (24, 42)], fill=(50, 170, 165))
    icons['gem'] = im

    # scroll
    im = new_icon(); d = ImageDraw.Draw(im)
    d.rectangle([12, 10, 36, 40], fill=(224, 208, 168))
    for yy in [16, 22, 28, 34]:
        d.line([(16, yy), (32, yy)], fill=(150, 120, 80), width=1)
    d.rectangle([10, 8, 38, 12], fill=(150, 110, 70))
    d.rectangle([10, 38, 38, 42], fill=(150, 110, 70))
    icons['scroll'] = im

    # meat
    im = new_icon(); d = ImageDraw.Draw(im)
    d.ellipse([12, 14, 38, 38], fill=(170, 80, 60))
    d.ellipse([16, 18, 30, 32], fill=(200, 120, 100))
    d.rectangle([30, 30, 42, 36], fill=(240, 230, 210))       # bone
    d.ellipse([38, 28, 44, 34], fill=(240, 230, 210))
    d.ellipse([38, 32, 44, 38], fill=(240, 230, 210))
    icons['meat'] = im

    # ring
    im = new_icon(); d = ImageDraw.Draw(im)
    d.ellipse([12, 16, 36, 40], outline=(230, 200, 90), width=4)
    d.polygon([(24, 6), (30, 15), (18, 15)], fill=(230, 90, 180))
    icons['ring'] = im

    # staff
    im = new_icon(); d = ImageDraw.Draw(im)
    d.rectangle([22, 14, 26, 44], fill=(120, 84, 50))
    d.ellipse([16, 6, 32, 22], fill=(150, 90, 220))
    d.ellipse([19, 9, 26, 16], fill=(210, 170, 255))
    icons['staff'] = im

    # bow
    im = new_icon(); d = ImageDraw.Draw(im)
    d.arc([12, 6, 40, 42], 90, 270, fill=(150, 100, 60), width=4)
    d.line([(20, 8), (20, 40)], fill=(220, 220, 220), width=1)
    icons['bow'] = im

    for name, im in icons.items():
        im.save(os.path.join(OUT, f"i_{name}.png"))
    print(f"  wrote {len(icons)} item icons")

if __name__ == "__main__":
    make_tiles()
    make_ui()
    make_title()
    make_icons()
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f"\nTotal art: {total/1e6:.2f} MB across {len(os.listdir(OUT))} files")
