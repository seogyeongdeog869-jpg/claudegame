"""HANSEONG helpers: layout rasterisation + gameplay analysis (numpy/scipy/PIL), and bpy geometry
helpers used by build_map.py (imported lazily so the analysis runs without touching bpy state).

Coordinates are UNITY (x east, y up, z north) unless a name says otherwise.
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
FONT_DIR = os.path.join(ROOT, "RIFTLINE", "Assets", "_Project", "Art", "Resources", "Fonts")
PREVIEW_DIR = os.path.join(HERE, "previews")

STEP_H = 0.45          # max height difference walkable between neighbouring raster cells
CAPSULE_R = 0.35
EYE = 1.6

SURF_CODES = {"asphalt": 1, "tile": 2, "concrete": 3, "stone": 4, "wood": 5, "metal": 6, "gravel": 7}
SURF_COL = {"asphalt": "Concrete", "tile": "Concrete", "concrete": "Concrete", "stone": "Concrete",
            "wood": "Wood", "metal": "Metal", "gravel": "Dirt"}


def font(size, bold=True):
    path = os.path.join(FONT_DIR, "Pretendard-Bold.ttf")
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


# ============================================================================= raster
class LayoutGrid:
    """Rasterises the layout. Arrays are indexed [i, j] with i along +x and j along +z."""

    def __init__(self, L, g=None):
        self.L = L
        self.g = g or L.GRID
        x0, z0, x1, z1 = L.BOUNDS
        self.x0, self.z0, self.x1, self.z1 = x0, z0, x1, z1
        self.nx = int(round((x1 - x0) / self.g))
        self.nz = int(round((z1 - z0) / self.g))
        self.xc = x0 + (np.arange(self.nx) + 0.5) * self.g
        self.zc = z0 + (np.arange(self.nz) + 0.5) * self.g
        self.X, self.Z = np.meshgrid(self.xc, self.zc, indexing="ij")
        shp = (self.nx, self.nz)
        self.h = np.full(shp, np.nan)            # ground walk height (nan = solid mass)
        self.surf = np.zeros(shp, np.int16)
        self.kind = np.zeros(shp, np.int8)       # 0 mass, 1 floor, 2 stair, 3 deck on solid
        self.name = np.full(shp, -1, np.int32)   # index into self.names
        self.names = []
        self.up = np.full(shp, np.nan)           # upper walk layer (balcony over a floor)
        self.cover = np.zeros(shp)               # cover height above floor (blocks walking)
        self.ceil = np.full(shp, np.inf)         # ceiling height above floor
        self._raster()

    # --- helpers
    def rect_mask(self, r):
        x0, z0, x1, z1 = r
        return (self.X > x0) & (self.X < x1) & (self.Z > z0) & (self.Z < z1)

    def idx(self, x, z):
        i = int(math.floor((x - self.x0) / self.g))
        j = int(math.floor((z - self.z0) / self.g))
        return min(max(i, 0), self.nx - 1), min(max(j, 0), self.nz - 1)

    def height_at(self, x, z, upper=False):
        i, j = self.idx(x, z)
        return float(self.up[i, j] if upper else self.h[i, j])

    def _name_id(self, n):
        self.names.append(n)
        return len(self.names) - 1

    def _raster(self):
        L = self.L
        for f in L.FLOORS:
            m = self.rect_mask(f["r"])
            self.h[m] = f["y"]
            self.surf[m] = SURF_CODES[f["surf"]]
            self.kind[m] = 1
            self.name[m] = self._name_id(f["n"])
        for s in L.STAIRS:
            m = self.rect_mask(s["r"])
            x0, z0, x1, z1 = s["r"]
            if s["up"] == "N":
                t = (self.Z - z0) / (z1 - z0)
            elif s["up"] == "S":
                t = (z1 - self.Z) / (z1 - z0)
            elif s["up"] == "E":
                t = (self.X - x0) / (x1 - x0)
            else:
                t = (x1 - self.X) / (x1 - x0)
            hh = s["y0"] + (s["y1"] - s["y0"]) * np.clip(t, 0, 1)
            self.h[m] = hh[m]
            self.surf[m] = SURF_CODES[s["surf"]]
            self.kind[m] = 2
            self.name[m] = self._name_id(s["n"])
        for d in L.DECKS:
            m = self.rect_mask(d["r"])
            solid = m & np.isnan(self.h)
            over = m & ~np.isnan(self.h)
            self.h[solid] = d["y"]
            self.kind[solid] = 3
            self.surf[solid] = SURF_CODES[d["surf"]]
            nid = self._name_id(d["n"])
            self.name[solid] = nid
            self.up[over] = d["y"]
            self.ceil[over] = np.minimum(self.ceil[over], d["y"] - d["t"] - self.h[over])
            for (px, pz) in d.get("pillars", []):
                pm = self.rect_mask((px - 0.3, pz - 0.3, px + 0.3, pz + 0.3))
                self.cover[pm] = d["y"] - d["t"]
        for c in L.COVERED:
            m = self.rect_mask(c["r"]) & ~np.isnan(self.h)
            self.ceil[m] = np.minimum(self.ceil[m], c["ceil"])
        for c in L.COVER:
            cx, cz = c["c"]
            sx, sy, sz = c["s"]
            m = self.rect_mask((cx - sx / 2, cz - sz / 2, cx + sx / 2, cz + sz / 2)) & ~np.isnan(self.h)
            self.cover[m] = np.maximum(self.cover[m], sy)
        self.mass = np.isnan(self.h)

    # --- walk graph --------------------------------------------------------------------------
    def build_graph(self, blocked=None):
        """Nodes: ground cells (layer 0) and balcony cells (layer 1). Capsule clearance applied.
        blocked: optional bool mask of ground cells to forbid (route constraints)."""
        nx, nz = self.nx, self.nz
        H0 = np.where(self.cover > 0, np.nan, self.h)
        H1 = self.up.copy()
        if blocked is not None:
            H0 = np.where(blocked, np.nan, H0)
            H1 = np.where(blocked, np.nan, H1)
        # obstacle test for clearance: neighbour is an obstacle if it is mass/cover or a step up
        pad = lambda a: np.pad(a, 1, constant_values=np.nan)

        def clear(H, others):
            ok = ~np.isnan(H)
            P = pad(H)
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    if di == 0 and dj == 0:
                        continue
                    nb = P[1 + di:1 + di + nx, 1 + dj:1 + dj + nz]
                    # neighbour acceptable if walkable at a similar or lower height on any layer
                    acc = np.zeros_like(ok)
                    for O in others:
                        Pn = pad(O)[1 + di:1 + di + nx, 1 + dj:1 + dj + nz]
                        acc |= (~np.isnan(Pn)) & (Pn - H <= STEP_H)
                    acc |= (~np.isnan(nb)) & (nb - H <= STEP_H)
                    ok &= acc
            return ok
        c0 = clear(H0, [H1])
        c1 = clear(H1, [H0])
        self.clear0, self.clear1 = c0, c1
        N0 = nx * nz
        ids0 = np.arange(N0).reshape(nx, nz)
        ids1 = ids0 + N0
        offs = [(1, 0), (0, 1), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)]
        rows, cols, wts = [], [], []
        layers = [(np.where(c0, H0, np.nan), ids0), (np.where(c1, H1, np.nan), ids1)]

        def sl(di, dj, mi=0, mj=0):
            return (slice(max(0, -di) + mi, nx - max(0, di) + mi), slice(max(0, -dj) + mj, nz - max(0, dj) + mj))

        def mids(di, dj):
            if abs(di) + abs(dj) == 1:
                return []
            if abs(di) == 1 and abs(dj) == 1:
                return [(di, 0), (0, dj)]
            if abs(dj) == 2:
                return [(0, int(np.sign(dj))), (di, int(np.sign(dj)))]
            return [(int(np.sign(di)), 0), (int(np.sign(di)), dj)]
        for (Ha, ia) in layers:
            for (Hb, ib) in layers:
                for di, dj in offs:
                    a = Ha[sl(di, dj)]
                    b = Hb[sl(-di, -dj)]
                    ok = ~np.isnan(a) & ~np.isnan(b) & (np.abs(a - b) <= STEP_H)
                    for mi, mj in mids(di, dj):
                        m0 = H0[sl(di, dj, mi, mj)]
                        m1 = H1[sl(di, dj, mi, mj)]
                        okm = (~np.isnan(m0) & (np.abs(m0 - a) <= STEP_H + 0.1)) | \
                              (~np.isnan(m1) & (np.abs(m1 - a) <= STEP_H + 0.1))
                        ok &= okm
                    sa = ia[sl(di, dj)][ok]
                    sb = ib[sl(-di, -dj)][ok]
                    w = self.g * math.hypot(di, dj)
                    w3 = np.sqrt(w * w + (a[ok] - b[ok]) ** 2)
                    rows += [sa, sb]
                    cols += [sb, sa]
                    wts += [w3, w3]
        r = np.concatenate(rows)
        c = np.concatenate(cols)
        w = np.concatenate(wts)
        self.G = coo_matrix((w, (r, c)), shape=(2 * N0, 2 * N0)).tocsr()
        return self.G

    def node(self, x, z, upper=False, search=6):
        """Nearest clear node to a world point (searches a few cells around)."""
        i, j = self.idx(x, z)
        best, bd = None, 1e9
        C = self.clear1 if upper else self.clear0
        for di in range(-search, search + 1):
            for dj in range(-search, search + 1):
                ii, jj = i + di, j + dj
                if 0 <= ii < self.nx and 0 <= jj < self.nz and C[ii, jj]:
                    d = di * di + dj * dj
                    if d < bd:
                        bd, best = d, (ii, jj)
        if best is None:
            return None
        return best[0] * self.nz + best[1] + (self.nx * self.nz if upper else 0)

    def node_xz(self, n):
        N0 = self.nx * self.nz
        up = n >= N0
        n = n % N0
        i, j = divmod(n, self.nz)
        return self.xc[i], self.zc[j], up

    def shortest(self, a, b, G=None):
        G = self.G if G is None else G
        d, pred = dijkstra(G, indices=a, return_predecessors=True)
        if not np.isfinite(d[b]):
            return math.inf, []
        path = [b]
        while path[-1] != a:
            path.append(pred[path[-1]])
        path.reverse()
        return float(d[b]), [self.node_xz(p) for p in path]

    def dists_from(self, a, G=None):
        G = self.G if G is None else G
        return dijkstra(G, indices=a)

    # --- sightlines -------------------------------------------------------------------------------
    def sight_block(self):
        tall_cover = self.cover >= 1.7
        return self.mass | tall_cover

    def long_sightlines(self, sample=1.0, ndir=120, min_len=40.0):
        """For walkable sample points cast rays, return list of (len, x0, z0, x1, z1) >= min_len."""
        blk = self.sight_block()
        walk = ~self.mass
        step = max(1, int(round(sample / self.g)))
        ii, jj = np.nonzero(walk[::step, ::step])
        ii, jj = ii * step, jj * step
        px = self.xc[ii]
        pz = self.zc[jj]
        best = np.zeros(len(ii))
        bestdir = np.zeros(len(ii))
        maxd = 90.0
        ds = self.g
        nsteps = int(maxd / ds)
        for k in range(ndir):
            a = 2 * math.pi * k / ndir
            dx, dz = math.cos(a), math.sin(a)
            alive = np.ones(len(ii), bool)
            last = np.zeros(len(ii))
            for s in range(1, nsteps):
                t = s * ds
                qi = np.floor((px + dx * t - self.x0) / self.g).astype(int)
                qj = np.floor((pz + dz * t - self.z0) / self.g).astype(int)
                inside = (qi >= 0) & (qi < self.nx) & (qj >= 0) & (qj < self.nz)
                qi = np.clip(qi, 0, self.nx - 1)
                qj = np.clip(qj, 0, self.nz - 1)
                alive &= inside & ~blk[qi, qj]
                if not alive.any():
                    break
                okw = alive & walk[qi, qj]
                last = np.where(okw, t, last)
            upd = last > best
            best = np.where(upd, last, best)
            bestdir = np.where(upd, a, bestdir)
        out = []
        for n in np.nonzero(best >= min_len)[0]:
            a = bestdir[n]
            out.append((best[n], px[n], pz[n], px[n] + math.cos(a) * best[n], pz[n] + math.sin(a) * best[n]))
        out.sort(reverse=True)
        return out, best, px, pz

    # --- width check -------------------------------------------------------------------------------
    def narrow_spots(self, min_w=1.4):
        """Walkable cells whose free width (2 x distance to nearest obstacle) is below min_w, located on
        the medial axis (local maxima of the distance field)."""
        walk = ~self.mass & (self.cover <= 0)
        dist = ndimage.distance_transform_edt(walk) * self.g
        mx = ndimage.maximum_filter(dist, size=3)
        ridge = walk & (dist >= mx - 1e-6)
        w = 2 * dist
        bad = ridge & (w < min_w)
        return np.nonzero(bad)

    # --- world <-> image ---------------------------------------------------------------------------
    def to_px(self, x, z, ppm, pad=0):
        return (pad + (x - self.x0) * ppm, pad + (self.z1 - z) * ppm)


# ============================================================================= debug drawing
def height_color(h):
    """Valorant-ish floor shading: brighter = higher."""
    t = np.clip((np.asarray(h) + 2.0) / 6.0, 0, 1)[..., None]
    lo = np.array([118, 128, 146])
    hi = np.array([236, 238, 240])
    return lo + (hi - lo) * t


def draw_debug(grid, path, ppm=8, routes=(), lanes=(), points=(), labels=True, zones=True, narrow=None,
               sites=None, title=None, base=None, floor_names=False):
    L = grid.L
    W = int((grid.x1 - grid.x0) * ppm)
    H = int((grid.z1 - grid.z0) * ppm)
    if base is None:
        img = np.zeros((grid.nz, grid.nx, 3), np.float64)
        img[:] = (38, 41, 48)
        walk = ~grid.mass
        hc = height_color(np.nan_to_num(grid.h))
        img[walk.T] = hc.transpose(1, 0, 2)[walk.T]
        st = grid.kind == 2
        stripe = ((np.floor((grid.X + grid.Z) / 0.5)).astype(int) % 2 == 0) & st
        img[stripe.T] *= 0.85
        up = ~np.isnan(grid.up)
        img[up.T] = img[up.T] * 0.55 + np.array([250, 240, 200]) * 0.45
        cov = grid.cover > 0
        cc = np.where((grid.cover >= 1.7)[..., None], [[[92, 70, 56]]], [[[160, 120, 88]]])
        img[cov.T] = cc.transpose(1, 0, 2)[cov.T]
        img = img[::-1]
        im = Image.fromarray(img.astype(np.uint8)).resize((W, H), Image.NEAREST)
    else:
        im = base.convert("RGB").resize((W, H), Image.LANCZOS)
    dr = ImageDraw.Draw(im, "RGBA")
    P = lambda x, z: grid.to_px(x, z, ppm)
    f_small = font(max(10, ppm + 3))
    f_mid = font(max(12, int(ppm * 1.6)))
    f_big = font(max(18, int(ppm * 4)))
    if zones:
        for zz in L.ZONES:
            name, r = zz[0], zz[1]
            x0, z0, x1, z1 = r
            dr.rectangle([P(x0, z1), P(x1, z0)], outline=(255, 255, 255, 70), width=1)
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
            if labels:
                tx, ty = P(cx, cz)
                dr.text((tx, ty), name, fill=(20, 20, 20, 255), font=f_mid, anchor="mm", stroke_width=3,
                        stroke_fill=(255, 255, 255, 200))
    if floor_names:
        f_tiny = font(max(9, ppm + 1))
        for f in list(L.FLOORS) + list(L.STAIRS) + list(L.DECKS):
            x0, z0, x1, z1 = f["r"]
            dr.rectangle([P(x0, z1), P(x1, z0)], outline=(40, 90, 255, 120), width=1)
            dr.text(P(x0 + 0.4, z1 - 0.4), f["n"], fill=(20, 60, 200, 255), font=f_tiny)
    if sites:
        for sid, s in sites.items():
            x0, z0, x1, z1 = s["plant"]
            dr.rectangle([P(x0, z1), P(x1, z0)], fill=(255, 60, 60, 50), outline=(255, 60, 60, 220), width=2)
            cx, cz = s["center"]
            dr.text(P(cx, cz), sid, fill=(255, 255, 255, 230), font=f_big, anchor="mm", stroke_width=3,
                    stroke_fill=(180, 30, 30, 255))
    for (pts, col, lab) in routes:
        if len(pts) > 1:
            dr.line([P(x, z) for (x, z, *_r) in pts], fill=col, width=max(2, ppm // 3))
            if lab:
                mx, mz = pts[len(pts) // 2][:2]
                dr.text(P(mx, mz), lab, fill=col, font=f_small, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    for (ln, x0, z0, x1, z1) in lanes:
        dr.line([P(x0, z0), P(x1, z1)], fill=(255, 40, 40, 110), width=1)
    for (x, z, col, lab, yaw) in points:
        px, pz = P(x, z)
        rr = max(3, ppm // 2)
        dr.ellipse([px - rr, pz - rr, px + rr, pz + rr], fill=col, outline=(0, 0, 0, 255))
        if yaw is not None:
            a = math.radians(yaw)
            dx, dz = math.sin(a), math.cos(a)
            dr.line([(px, pz), (px + dx * rr * 3, pz - dz * rr * 3)], fill=col, width=2)
        if lab:
            dr.text((px + rr + 2, pz - rr - 2), lab, fill=(255, 255, 255, 255), font=f_small, stroke_width=2,
                    stroke_fill=(0, 0, 0, 255))
    if narrow is not None:
        for i, j in zip(*narrow):
            px, pz = P(grid.xc[i], grid.zc[j])
            dr.rectangle([px - 2, pz - 2, px + 2, pz + 2], fill=(255, 0, 255, 255))
    if title:
        dr.text((10, 10), title, fill=(255, 255, 255, 255), font=f_mid, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    im.save(path)
    return im


# ============================================================================= layout analysis
def _centroid(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def _rect_center(r):
    return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


def names_mask(grid, prefixes):
    ids = [k for k, n in enumerate(grid.names) if any(n.startswith(p) for p in prefixes)]
    return np.isin(grid.name, ids)


def analyze(L, png=None, verbose=True, lanes=True):
    """Rasterise, compute route lengths / timings, long sightlines, narrow spots; draw debug png."""
    grid = LayoutGrid(L)
    G = grid.build_graph()
    spd = L.RUN_SPEED
    atk_c = _centroid(L.SPAWNS["attack"])
    def_c = _centroid(L.SPAWNS["defend"])
    ab = [_rect_center(r) for r in L.SPAWN_BARRIERS["attack"]]      # W, N, E
    db = [_rect_center(r) for r in L.SPAWN_BARRIERS["defend"]]      # S, W, E
    sites = {k: v["center"] for k, v in L.SITES.items()}
    mid_names = ["Mid_Court", "A_Link", "B_Link", "Mid_Bottom", "Mid_Top"]
    graphs = {
        "any": G,
        "noMid": LayoutGrid.build_graph(grid, names_mask(grid, mid_names)),
        "noAMain": LayoutGrid.build_graph(grid, names_mask(grid, ["A_Main", "A_Lobby", "A_Choke"])),
        "noBMain": LayoutGrid.build_graph(grid, names_mask(grid, ["B_Main", "B_Garage", "B_Lobby"])),
        "defside": LayoutGrid.build_graph(grid, grid.Z < 14.0),
    }
    grid.build_graph()   # restore clearance arrays for the unconstrained graph
    res = {}
    lines = []

    def route(key, a, b, gname, upper_b=False, col=(255, 255, 255, 255)):
        GG = graphs[gname]
        na = grid.node(*a)
        nb = grid.node(*b, upper=upper_b)
        if na is None or nb is None:
            res[key] = (math.inf, [])
            lines.append(f"{key:34s}  NO NODE")
            return
        d, pts = grid.shortest(na, nb, GG)
        res[key] = (d, pts)
        lines.append(f"{key:34s} {d:6.1f} m  {d / spd:5.1f} s")
    route("ATK centroid -> A (main)", atk_c, sites["A"], "noMid")
    route("ATK W barrier -> A (main)", ab[0], sites["A"], "noMid")
    route("ATK centroid -> A (mid link)", atk_c, sites["A"], "noAMain")
    route("ATK N barrier -> A (mid link)", ab[1], sites["A"], "noAMain")
    route("ATK centroid -> B (main)", atk_c, sites["B"], "noMid")
    route("ATK E barrier -> B (main)", ab[2], sites["B"], "noMid")
    route("ATK centroid -> B (mid link)", atk_c, sites["B"], "noBMain")
    route("ATK N barrier -> B (mid link)", ab[1], sites["B"], "noBMain")
    route("DEF centroid -> A", def_c, sites["A"], "any")
    route("DEF W barrier -> A", db[1], sites["A"], "any")
    route("DEF centroid -> B", def_c, sites["B"], "any")
    route("DEF E barrier -> B", db[2], sites["B"], "any")
    route("Rotate A -> B (defender side)", sites["A"], sites["B"], "defside")
    route("Rotate A -> B (through mid)", sites["A"], sites["B"], "any")
    route("ATK N barrier -> mid court", ab[1], (0.0, 0.0), "any")
    route("DEF S barrier -> mid court", db[0], (0.0, 0.0), "any")
    # reachability of everything walkable from the attacker spawn
    na = grid.node(*atk_c)
    dist = grid.dists_from(na)
    N0 = grid.nx * grid.nz
    reach0 = np.isfinite(dist[:N0]).reshape(grid.nx, grid.nz)
    unreach = grid.clear0 & ~reach0
    lines.append(f"clear ground cells unreachable from attacker spawn: {int(unreach.sum())}")
    lanes_out = []
    if lanes:
        lanes_out, best, px, pz = grid.long_sightlines(sample=1.0, ndir=120, min_len=40.0)
        lines.append(f"sample points with a sightline >= 40 m: {len(lanes_out)}; >= 45 m: "
                     f"{sum(1 for l in lanes_out if l[0] >= 45)}; >= 55 m: {sum(1 for l in lanes_out if l[0] >= 55)}")
        seen = []
        for l in lanes_out:
            if l[0] < 45:
                break
            key = (round(l[1] / 6), round(l[2] / 6), round(l[3] / 6), round(l[4] / 6))
            if key in seen:
                continue
            seen.append(key)
            if len(seen) <= 14:
                lines.append(f"   lane {l[0]:5.1f} m  ({l[1]:6.1f},{l[2]:6.1f}) -> ({l[3]:6.1f},{l[4]:6.1f})")
        if lanes_out:
            lines.append(f"longest sightline {lanes_out[0][0]:.1f} m from ({lanes_out[0][1]:.1f},{lanes_out[0][2]:.1f})"
                         f" to ({lanes_out[0][3]:.1f},{lanes_out[0][4]:.1f})")
    narrow = grid.narrow_spots(1.4)
    lines.append(f"narrow (<1.4 m) medial cells: {len(narrow[0])}")
    if len(narrow[0]):
        pts_n = sorted(set((round(float(grid.xc[i])), round(float(grid.zc[j]))) for i, j in zip(*narrow)))
        lines.append("   at ~" + ", ".join(f"({a},{b})" for a, b in pts_n[:30]))
    lowceil = (~grid.mass) & (grid.ceil < 2.6)
    lines.append(f"cells with ceiling < 2.6 m: {int(lowceil.sum())}")
    if verbose:
        print("\n".join(lines))
    if png:
        cols = {"main": (255, 170, 40, 255), "mid": (255, 60, 170, 255), "def": (60, 220, 255, 255),
                "rot": (140, 255, 120, 255)}
        rl = []
        for key, (d, pts) in res.items():
            if not pts:
                continue
            c = cols["main"] if "(main)" in key else cols["mid"] if "mid link" in key else \
                cols["rot"] if "Rotate" in key else cols["def"]
            if "barrier" in key and "ATK" in key:
                continue
            rl.append((pts, c, f"{d / spd:.1f}s"))
        pts = []
        for x, z, yaw in L.SPAWNS["attack"]:
            pts.append((x, z, (255, 120, 60, 255), None, yaw))
        for x, z, yaw in L.SPAWNS["defend"]:
            pts.append((x, z, (60, 200, 255, 255), None, yaw))
        draw_debug(grid, png, ppm=8, routes=rl, lanes=[l for l in lanes_out if l[0] >= 42][::2], points=pts,
                   narrow=narrow, sites=L.SITES, title="HANSEONG layout analysis", zones=False, floor_names=True)
    return grid, res, lines


# ============================================================================= bpy geometry layer
import bpy  # noqa: E402  (the venv always ships bpy; analysis above does not touch bpy state)
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402


def ub(x, y, z):
    """Unity -> Blender tuple."""
    return (-x, -z, y)


def ub_dir(x, y, z):
    return (-x, -z, y)


REGIONS = ["SW", "S", "SE", "W", "C", "E", "NW", "N", "NE"]


def region_of(x, z):
    cx = 0 if x < -20 else (1 if x < 20 else 2)
    cz = 0 if z < -20 else (1 if z < 20 else 2)
    return REGIONS[cz * 3 + cx]


BOX_FACES = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def _det3(a, b, c):
    return (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0])
            + a[2] * (b[0] * c[1] - b[1] * c[0]))


def _norm(v):
    l = math.sqrt(sum(c * c for c in v)) or 1.0
    return tuple(c / l for c in v)


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


class Frame:
    """Local frame in UNITY space: point = o + a*U + b*V + c*N. Converts to Blender on output."""

    def __init__(self, o, U=(1, 0, 0), V=(0, 1, 0), N=(0, 0, 1)):
        self.o, self.U, self.V, self.N = o, U, V, N
        self.flip = _det3(ub_dir(*U), ub_dir(*V), ub_dir(*N)) < 0

    def p(self, a, b, c):
        o, U, V, N = self.o, self.U, self.V, self.N
        return ub(o[0] + a * U[0] + b * V[0] + c * N[0], o[1] + a * U[1] + b * V[1] + c * N[1],
                  o[2] + a * U[2] + b * V[2] + c * N[2])

    def world_u(self, a, b, c):
        o, U, V, N = self.o, self.U, self.V, self.N
        return (o[0] + a * U[0] + b * V[0] + c * N[0], o[1] + a * U[1] + b * V[1] + c * N[1],
                o[2] + a * U[2] + b * V[2] + c * N[2])


WORLD = Frame((0, 0, 0))


def facade_frame(x, y, z, n):
    """Frame on a vertical facade: U along the wall (reading direction for a viewer outside), V up,
    N = outward normal (unit XZ vector in Unity)."""
    N = (n[0], 0.0, n[1])
    Ud = _cross((0.0, 1.0, 0.0), (-N[0], 0.0, -N[2]))      # right for a viewer looking at the wall
    return Frame((x, y, z), _norm(Ud), (0.0, 1.0, 0.0), N)


class Geo:
    """Accumulates visual geometry per (region, material) + collision primitives."""

    def __init__(self):
        self.B = {}
        self.cols = []          # (surface, [blender verts], faces)
        self.region_override = None

    def _bucket(self, mat, region):
        k = (self.region_override or region, mat)
        b = self.B.get(k)
        if b is None:
            b = self.B[k] = ([], [])
        return b

    def add(self, mat, verts, faces, region):
        vs, fs = self._bucket(mat, region)
        o = len(vs)
        vs.extend(verts)
        fs.extend(tuple(o + i for i in f) for f in faces)

    # ---- primitives (all sizes in meters, Unity space unless stated)
    def box(self, mat, x0, y0, z0, x1, y1, z1, region=None):
        """Axis-aligned Unity box by min/max."""
        if x1 - x0 < 1e-4 or y1 - y0 < 1e-4 or z1 - z0 < 1e-4:
            return
        bx0, bx1, by0, by1 = -x1, -x0, -z1, -z0
        v = [(bx0, by0, y0), (bx1, by0, y0), (bx1, by1, y0), (bx0, by1, y0),
             (bx0, by0, y1), (bx1, by0, y1), (bx1, by1, y1), (bx0, by1, y1)]
        self.add(mat, v, BOX_FACES, region or region_of((x0 + x1) / 2, (z0 + z1) / 2))

    def fbox(self, mat, F, a0, a1, b0, b1, c0, c1, region=None):
        """Box in a local frame."""
        if a1 - a0 < 1e-4 or b1 - b0 < 1e-4 or c1 - c0 < 1e-4:
            return
        v = [F.p(a0, b0, c0), F.p(a1, b0, c0), F.p(a1, b1, c0), F.p(a0, b1, c0),
             F.p(a0, b0, c1), F.p(a1, b0, c1), F.p(a1, b1, c1), F.p(a0, b1, c1)]
        faces = [f[::-1] for f in BOX_FACES] if F.flip else BOX_FACES
        if region is None:
            w = F.world_u((a0 + a1) / 2, 0, (c0 + c1) / 2)
            region = region_of(w[0], w[2])
        self.add(mat, v, faces, region)

    def fquad(self, mat, F, a0, a1, b0, b1, c=0.0, region=None, double=False):
        """Quad in the frame's U/V plane at depth c, facing +N."""
        v = [F.p(a0, b0, c), F.p(a1, b0, c), F.p(a1, b1, c), F.p(a0, b1, c)]
        f = [(0, 1, 2, 3)]
        if F.flip:
            f = [(3, 2, 1, 0)]
        if double:
            f = f + [f[0][::-1]]
        if region is None:
            w = F.world_u((a0 + a1) / 2, 0, c)
            region = region_of(w[0], w[2])
        self.add(mat, v, f, region)

    def fprism(self, mat, F, poly, c0, c1, region=None, caps=True):
        """Extrude a CCW 2D polygon (a, b) along N from c0 to c1."""
        n = len(poly)
        v = [F.p(a, b, c0) for a, b in poly] + [F.p(a, b, c1) for a, b in poly]
        f = []
        for i in range(n):
            j = (i + 1) % n
            f.append((i, j, n + j, n + i))
        if caps:
            f.append(tuple(range(n - 1, -1, -1)))
            f.append(tuple(range(n, 2 * n)))
        # orientation: polygon CCW in (a,b) and N = a x b gives outward sides when frame is right-handed
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        flip = F.flip ^ (area < 0)
        if flip:
            f = [t[::-1] for t in f]
        if region is None:
            w = F.world_u(sum(p[0] for p in poly) / n, 0, (c0 + c1) / 2)
            region = region_of(w[0], w[2])
        self.add(mat, v, f, region)

    def cyl(self, mat, x, y0, z, r, h, seg=12, region=None, r2=None):
        """Vertical cylinder (Unity) from y0 to y0+h."""
        F = Frame((x, y0, z), (1, 0, 0), (0, 0, 1), (0, 1, 0))
        poly = [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
        if r2 is None:
            self.fprism(mat, F, poly, 0.0, h, region)
        else:
            poly2 = [(r2 * math.cos(2 * math.pi * i / seg), r2 * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
            n = seg
            v = [F.p(a, b, 0.0) for a, b in poly] + [F.p(a, b, h) for a, b in poly2]
            f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            f.append(tuple(range(n - 1, -1, -1)))
            f.append(tuple(range(n, 2 * n)))
            if F.flip:
                f = [t[::-1] for t in f]
            self.add(mat, v, f, region or region_of(x, z))

    def fcyl(self, mat, F, a, b, c0, c1, r, seg=10, region=None):
        """Cylinder along the frame's N axis centred at (a, b)."""
        poly = [(a + r * math.cos(2 * math.pi * i / seg), b + r * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
        self.fprism(mat, F, poly, c0, c1, region)

    def mesh_local(self, mat, F, verts, faces, region=None):
        """Arbitrary local mesh (a, b, c) tuples placed by frame F (faces assumed CCW / right-handed)."""
        v = [F.p(*p) for p in verts]
        f = [tuple(t[::-1]) for t in faces] if F.flip else [tuple(t) for t in faces]
        if region is None:
            w = F.world_u(0, 0, 0)
            region = region_of(w[0], w[2])
        self.add(mat, v, f, region)

    # ---- collision
    def col_box(self, surf, x0, y0, z0, x1, y1, z1):
        if min(x1 - x0, y1 - y0, z1 - z0) < 0.1 - 1e-6:
            # enforce the 0.1 m minimum thickness by growing symmetrically
            cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
            hx, hy, hz = max((x1 - x0) / 2, 0.05), max((y1 - y0) / 2, 0.05), max((z1 - z0) / 2, 0.05)
            x0, x1, y0, y1, z0, z1 = cx - hx, cx + hx, cy - hy, cy + hy, cz - hz, cz + hz
        bx0, bx1, by0, by1 = -x1, -x0, -z1, -z0
        v = [(bx0, by0, y0), (bx1, by0, y0), (bx1, by1, y0), (bx0, by1, y0),
             (bx0, by0, y1), (bx1, by0, y1), (bx1, by1, y1), (bx0, by1, y1)]
        self.cols.append((surf, v, BOX_FACES))

    def col_fbox(self, surf, F, a0, a1, b0, b1, c0, c1):
        v = [F.p(a0, b0, c0), F.p(a1, b0, c0), F.p(a1, b1, c0), F.p(a0, b1, c0),
             F.p(a0, b0, c1), F.p(a1, b0, c1), F.p(a1, b1, c1), F.p(a0, b1, c1)]
        faces = [f[::-1] for f in BOX_FACES] if F.flip else BOX_FACES
        self.cols.append((surf, v, faces))

    def col_hull(self, surf, pts_u):
        """Convex hull of Unity points."""
        self.cols.append((surf, [ub(*p) for p in pts_u], None))


# ----------------------------------------------------------------------------- text
_FONT = None


def text_geo(txt, size=1.0, depth=0.06, vertical=False, res=2, spacing=1.0):
    """Returns (verts[(a,b,c)], faces, (w, h)) of a text mesh centred at origin, facing +c."""
    global _FONT
    if _FONT is None:
        _FONT = bpy.data.fonts.load(os.path.join(FONT_DIR, "Pretendard-Bold.ttf"), check_existing=True)
    cu = bpy.data.curves.new("__txt", "FONT")
    cu.body = "\n".join(txt) if vertical else txt
    cu.font = _FONT
    cu.size = size
    cu.extrude = depth / 2
    cu.resolution_u = res
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.space_line = 0.82 * spacing
    cu.space_character = 1.0 * spacing
    ob = bpy.data.objects.new("__txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    verts = [tuple(v.co) for v in me.vertices]
    faces = [tuple(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.curves.remove(cu)
    bpy.data.meshes.remove(me)
    if not verts:
        return [], [], (0, 0)
    xs = [v[0] for v in verts]
    ys = [v[1] for v in verts]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    verts = [(v[0] - cx, v[1] - cy, v[2]) for v in verts]
    return verts, faces, (max(xs) - min(xs), max(ys) - min(ys))


# ----------------------------------------------------------------------------- objects
def merge_regions(geo, small=4000, medium=30000):
    """Merge buckets of rarely used materials into 3 columns (W/C/E) or a single bucket to keep the
    object count low (visual meshes merged by material per region)."""
    tot = {}
    for (region, mname), (vs, fs) in geo.B.items():
        tot[mname] = tot.get(mname, 0) + len(fs)
    col = {"SW": "W", "W": "W", "NW": "W", "S": "C", "C": "C", "N": "C", "SE": "E", "E": "E", "NE": "E"}
    nb = {}
    for (region, mname), (vs, fs) in geo.B.items():
        if region in col and tot[mname] < small:
            r2 = "All"
        elif region in col and tot[mname] < medium:
            r2 = col[region]
        else:
            r2 = region
        k = (r2, mname)
        if k not in nb:
            nb[k] = ([], [])
        dv, df = nb[k]
        o = len(dv)
        dv.extend(vs)
        df.extend(tuple(o + i for i in f) for f in fs)
    geo.B = nb


def build_objects(geo, parent, mat_bevel, mat_uv, riftlib, smooth_mats=()):
    """Create one mesh object per (region, material) bucket. Returns list of objects."""
    objs = []
    merge_regions(geo)
    for (region, mname), (vs, fs) in sorted(geo.B.items()):
        if not fs:
            continue
        name = f"{mname.replace('M_Map_', '')}_{region}"
        me = bpy.data.meshes.new(name)
        me.from_pydata(vs, [], fs)
        me.validate(clean_customdata=False)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.data.materials.append(bpy.data.materials[mname])
        bw = mat_bevel.get(mname, 0.0)
        if bw > 0:
            riftlib.add_bevel(ob, bw, 1, angle_deg=35)
        elif mname in smooth_mats:
            riftlib.smooth(ob, 40)
        riftlib.box_uv(ob, scale=mat_uv.get(mname, 0.5))
        riftlib.set_parent(ob, parent)
        objs.append(ob)
    return objs


def build_collision(geo, parent):
    objs = []
    counters = {}
    for surf, vs, fs in geo.cols:
        counters[surf] = counters.get(surf, 0) + 1
        name = f"COL_{surf}_{counters[surf]}"
        me = bpy.data.meshes.new(name)
        if fs is None:
            bm = bmesh.new()
            for p in vs:
                bm.verts.new(p)
            bmesh.ops.convex_hull(bm, input=bm.verts)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me)
            bm.free()
        else:
            me.from_pydata(vs, [], fs)
        me.validate()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = parent
        objs.append(ob)
    return objs


# ============================================================================= building lots
def mass_rects(L, grid):
    """Decompose the solid mass (complement of walkable ground) into rectangles using the
    compressed coordinate grid of all layout rect edges. Returns list of (x0, z0, x1, z1)."""
    xs, zs = {L.BOUNDS[0], L.BOUNDS[2]}, {L.BOUNDS[1], L.BOUNDS[3]}
    for coll in (L.FLOORS, L.STAIRS, L.DECKS, L.COVERED):
        for f in coll:
            x0, z0, x1, z1 = f["r"]
            xs.update((x0, x1))
            zs.update((z0, z1))
    xs = sorted(x for x in xs if L.BOUNDS[0] <= x <= L.BOUNDS[2])
    zs = sorted(z for z in zs if L.BOUNDS[1] <= z <= L.BOUNDS[3])
    nx, nz = len(xs) - 1, len(zs) - 1
    solid = np.zeros((nx, nz), bool)
    for i in range(nx):
        for j in range(nz):
            cx, cz = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
            gi, gj = grid.idx(cx, cz)
            solid[i, j] = bool(grid.mass[gi, gj])
    used = np.zeros_like(solid)
    rects = []
    # largest-area-first greedy on the compressed grid
    while True:
        best, bestA = None, 0.0
        free = solid & ~used
        if not free.any():
            break
        for i in range(nx):
            for j in range(nz):
                if not free[i, j]:
                    continue
                # grow in x then in z (and the other order), keep the larger
                for order in (0, 1):
                    if order == 0:
                        i1 = i
                        while i1 + 1 < nx and free[i1 + 1, j]:
                            i1 += 1
                        j1 = j
                        while j1 + 1 < nz and free[i:i1 + 1, j1 + 1].all():
                            j1 += 1
                    else:
                        j1 = j
                        while j1 + 1 < nz and free[i, j1 + 1]:
                            j1 += 1
                        i1 = i
                        while i1 + 1 < nx and free[i1 + 1, j:j1 + 1].all():
                            i1 += 1
                    A = (xs[i1 + 1] - xs[i]) * (zs[j1 + 1] - zs[j])
                    if A > bestA:
                        bestA, best = A, (i, j, i1, j1)
        i, j, i1, j1 = best
        used[i:i1 + 1, j:j1 + 1] = True
        rects.append((xs[i], zs[j], xs[i1 + 1], zs[j1 + 1]))
    return rects


def split_lots(rects, rng, max_len=13.0, min_len=5.0):
    """Split long mass rectangles into building lots."""
    out = []

    def cuts(a0, a1):
        n = max(1, int(round((a1 - a0) / rng.uniform(8.0, max_len))))
        if (a1 - a0) / n < min_len:
            n = max(1, int((a1 - a0) // min_len))
        pos = [a0]
        for k in range(1, n):
            p = a0 + (a1 - a0) * k / n + rng.uniform(-1.0, 1.0)
            pos.append(round(p * 2) / 2)
        pos.append(a1)
        return pos
    for (x0, z0, x1, z1) in rects:
        px = cuts(x0, x1) if x1 - x0 > max_len else [x0, x1]
        pz = cuts(z0, z1) if z1 - z0 > max_len else [z0, z1]
        for i in range(len(px) - 1):
            for j in range(len(pz) - 1):
                out.append((px[i], pz[j], px[i + 1], pz[j + 1]))
    return out


def lot_exposure(grid, lot, side):
    """Walk along one side of a lot and return exposed segments facing walkable space.
    side: 'N','S','E','W'. Returns list of dict(t0, t1, h, kind) in meters along the side's
    reading direction (see facade_frame) plus frame info."""
    x0, z0, x1, z1 = lot
    step = grid.g
    eps = step * 0.5
    if side == "S":      # outward -z
        n = (0.0, -1.0)
        pts = [(x, z0 - eps) for x in np.arange(x0 + step / 2, x1, step)]
        origin = (x0, z0)
    elif side == "N":
        n = (0.0, 1.0)
        pts = [(x, z1 + eps) for x in np.arange(x1 - step / 2, x0, -step)]
        origin = (x1, z1)
    elif side == "E":
        n = (1.0, 0.0)
        pts = [(x1 + eps, z) for z in np.arange(z0 + step / 2, z1, step)]
        origin = (x1, z0)
    else:
        n = (-1.0, 0.0)
        pts = [(x0 - eps, z) for z in np.arange(z1 - step / 2, z0, -step)]
        origin = (x0, z1)
    segs = []
    cur = None
    for k, (px, pz) in enumerate(pts):
        if not (grid.x0 < px < grid.x1 and grid.z0 < pz < grid.z1):
            info = None
        else:
            i, j = grid.idx(px, pz)
            if grid.mass[i, j]:
                info = None
            else:
                kind = "stair" if grid.kind[i, j] == 2 else ("interior" if np.isfinite(grid.ceil[i, j]) and
                                                               grid.ceil[i, j] < 6 and np.isnan(grid.up[i, j])
                                                               else "open")
                upv = None if np.isnan(grid.up[i, j]) else round(float(grid.up[i, j]), 2)
                info = (round(float(grid.h[i, j]), 2) if kind != "stair" else None, kind, upv)
        t0, t1 = k * step, (k + 1) * step
        if cur is not None and info == cur["info"]:
            cur["t1"] = t1
        else:
            if cur is not None and cur["info"] is not None:
                segs.append(cur)
            cur = {"info": info, "t0": t0, "t1": t1}
    if cur is not None and cur["info"] is not None:
        segs.append(cur)
    return n, origin, segs
