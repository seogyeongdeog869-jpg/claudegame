"""RIFTLINE — map HANSEONG (near-future Seoul district at golden hour).

Builds the map procedurally from map_layout.py (gameplay layout in Unity coordinates):
visual geometry merged by material per region, invisible COL_* collision (boxes / convex ramps),
COL_Clip player clips, then exports
  Art/Resources/Models/Map/Map_Hanseong.fbx
  Data/Resources/Data/materials_map.json
  Data/Resources/Data/map_hanseong.json
  Art/Resources/UI/Minimap_Hanseong.png
and preview renders to BlenderTools/previews/map_*.png

usage: python build_map.py [--views 1,2,..|all|none] [--topdown] [--samples N] [--res WxH] [--blend path]
                          [--noexport] [--sunmap]
  (default)   build + validate (collision/nav/points) + export FBX, materials_map.json, map_hanseong.json,
              minimap, and print route timings / sightline report
  --topdown   also render previews/map_topdown_debug.png (clipped ortho render + annotations)
  --views     perspective previews at player eye height (floor/balcony + 1.6 m), see VIEWS
  --noexport  skip the FBX/material export (JSON + minimap are still written)
  --sunmap    quick low-res top-down render to check which play spaces get direct sun
Run build_textures.py first (materials reference T_*_A / T_*_N).
"""
import argparse
import json
import math
import os
import random
import shutil
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
import riftlib as R  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import map_layout as L  # noqa: E402
import maplib as M  # noqa: E402

T0 = time.time()


def log(*a):
    print(f"[{time.time() - T0:7.1f}s]", *a, flush=True)


# ============================================================================= materials
MAT_UV = {}
MAT_BEVEL = {}
SMOOTH = set()


def mdef(name, color, metallic=0.0, rough=0.6, tex=None, uv=0.5, bevel=0.0, emission=None, strength=0.0,
         normal_strength=1.0, smooth=False, alpha=1.0):
    R.mat(name, color, metallic=metallic, roughness=rough, emission=emission, emission_strength=strength,
          albedo=f"T_{tex}_A" if tex else None, normal=f"T_{tex}_N" if tex else None,
          normal_strength=normal_strength, alpha=alpha)
    MAT_UV[name] = uv
    MAT_BEVEL[name] = max(bevel, 0.02) if bevel > 0 else 0.0     # level geometry: 0.02-0.06 m bevels
    if smooth:
        SMOOTH.add(name)
    return name


def make_materials():
    # --- floors (no bevel)
    mdef("M_Map_Asphalt", "#E6E6EA", rough=0.92, tex="Asphalt", uv=0.25)
    mdef("M_Map_Paving", "#F1ECE3", rough=0.85, tex="Tile", uv=0.5)
    mdef("M_Map_FloorA", "#F7E6CB", rough=0.8, tex="Tile", uv=0.5)
    mdef("M_Map_FloorB", "#E2E9EE", rough=0.85, tex="ConcreteFloor", uv=0.25)
    mdef("M_Map_FloorMid", "#EFE0EA", rough=0.8, tex="Tile", uv=0.5)
    mdef("M_Map_FloorStone", "#E9E4DB", rough=0.85, tex="Stone", uv=0.5)
    mdef("M_Map_Gravel", "#F2EEE6", rough=0.95, tex="Gravel", uv=0.5)
    mdef("M_Map_FloorWood", "#D9B48C", rough=0.75, tex="Wood", uv=0.5)
    mdef("M_Map_FloorGrate", "#C3CAD2", metallic=0.6, rough=0.45, tex="Grate", uv=1.0)
    mdef("M_Map_FloorConcrete", "#DCDAD4", rough=0.9, tex="ConcreteFloor", uv=0.25)
    mdef("M_Map_Curb", "#CFCAC0", rough=0.85, tex="Stone", uv=0.5, bevel=0.02)
    mdef("M_Map_PaintWhite", "#F2F0E8", rough=0.6)
    mdef("M_Map_PaintYellow", "#F0C232", rough=0.6)
    # --- walls & structure
    mdef("M_Map_Concrete", "#CFCAC2", rough=0.9, tex="Concrete", uv=0.25, bevel=0.04)
    mdef("M_Map_ConcreteDark", "#8E8B87", rough=0.9, tex="Concrete", uv=0.25, bevel=0.04)
    mdef("M_Map_Brick", "#FFFFFF", rough=0.85, tex="Brick", uv=0.5, bevel=0.04)
    mdef("M_Map_BrickDark", "#A6948E", rough=0.85, tex="Brick", uv=0.5, bevel=0.04)
    mdef("M_Map_PlasterCream", "#EAD8B8", rough=0.9, tex="Plaster", uv=0.25, bevel=0.04)
    mdef("M_Map_PlasterPeach", "#E4B698", rough=0.9, tex="Plaster", uv=0.25, bevel=0.04)
    mdef("M_Map_PlasterMint", "#B7D1C1", rough=0.9, tex="Plaster", uv=0.25, bevel=0.04)
    mdef("M_Map_PlasterBlue", "#AABCD0", rough=0.9, tex="Plaster", uv=0.25, bevel=0.04)
    mdef("M_Map_PlasterWhite", "#EDEAE3", rough=0.9, tex="Plaster", uv=0.25, bevel=0.04)
    mdef("M_Map_PlasterGray", "#B9B7B3", rough=0.9, tex="Plaster", uv=0.25, bevel=0.04)
    mdef("M_Map_TilePanel", "#D9DEE3", rough=0.5, tex="Tile", uv=1.0, bevel=0.03)
    mdef("M_Map_MetalClad", "#8F9BA7", metallic=0.3, rough=0.55, tex="Corrugated", uv=0.5, bevel=0.03)
    mdef("M_Map_Trim", "#E7E1D7", rough=0.8, tex="Concrete", uv=0.5, bevel=0.02)
    mdef("M_Map_TrimDark", "#40464E", metallic=0.5, rough=0.45, bevel=0.01)
    mdef("M_Map_Metal", "#9AA2AC", metallic=0.6, rough=0.45, tex="Metal", uv=0.5, bevel=0.015)
    mdef("M_Map_MetalDark", "#4B5159", metallic=0.6, rough=0.5, tex="Metal", uv=0.5, bevel=0.015)
    mdef("M_Map_Shutter", "#C7CBCF", metallic=0.4, rough=0.5, tex="Shutter", uv=0.5)
    mdef("M_Map_Glass", "#33475A", metallic=0.2, rough=0.08)
    mdef("M_Map_ShopWarm", "#FFF1DE", rough=0.25, tex="Shop", uv=1.0 / 3.0, emission="#FFB866", strength=0.55)
    mdef("M_Map_ShopCool", "#E4F6FF", rough=0.25, tex="Shop", uv=1.0 / 3.0, emission="#8CD8FF", strength=0.5)
    mdef("M_Map_WindowLit", "#FFF0D8", rough=0.25, tex="Blinds", uv=1.0 / 1.5, emission="#FFB060", strength=0.7)
    mdef("M_Map_WindowDark", "#2B3542", metallic=0.3, rough=0.12)
    mdef("M_Map_RoofTop", "#9C9994", rough=0.95, tex="Concrete", uv=0.25, bevel=0.03)
    mdef("M_Map_Giwa", "#6B717C", rough=0.7, tex="Roof", uv=0.5, bevel=0.02)
    mdef("M_Map_Stone", "#D5D0C7", rough=0.85, tex="Stone", uv=0.5, bevel=0.03)
    mdef("M_Map_Wood", "#FFF0DA", rough=0.75, tex="Wood", uv=0.35, bevel=0.02)
    mdef("M_Map_Crate", "#FFF0D2", rough=0.75, tex="Wood", uv=0.3, bevel=0.02)
    mdef("M_Map_GlassClear", "#9EC4D8", metallic=0.2, rough=0.05, alpha=0.35)
    mdef("M_Map_WoodDark", "#7A4C36", rough=0.7, tex="Wood", uv=0.5, bevel=0.02)
    mdef("M_Map_HanokRed", "#8E3526", rough=0.6, tex="Wood", uv=0.5, bevel=0.02)
    mdef("M_Map_Dancheong", "#3F8C7D", rough=0.6, bevel=0.01)
    mdef("M_Map_HanokWall", "#F1ECE1", rough=0.9, tex="Plaster", uv=0.25, bevel=0.02)
    mdef("M_Map_Paper", "#F6EBD2", rough=0.8, emission="#FFE3B0", strength=0.5)
    mdef("M_Map_Railing", "#3C434C", metallic=0.6, rough=0.4, bevel=0.008)
    mdef("M_Map_Hazard", "#E9C23A", rough=0.6, bevel=0.01)


# ============================================================================= helpers
def floor_material(name, surf, x, z, sidewalk=False):
    if sidewalk:
        return "M_Map_Paving"
    if surf == "asphalt":
        return "M_Map_Asphalt"
    if surf == "gravel":
        return "M_Map_Gravel"
    if surf == "wood":
        return "M_Map_FloorWood"
    if surf == "metal":
        return "M_Map_FloorGrate"
    if surf == "stone":
        return "M_Map_FloorStone"
    if surf == "concrete":
        return "M_Map_FloorB" if name.startswith("B_Site") else "M_Map_FloorConcrete"
    # tile
    if name.startswith(("A_Site", "A_Link", "A_Door")):
        return "M_Map_FloorA"
    if name.startswith(("Mid_", "A_Link_Stairs", "B_Link_Stairs")):
        return "M_Map_FloorMid"
    return "M_Map_Paving"


SIDEWALK_FLOORS = ("A_Lobby", "A_Main_1", "A_Main_2", "A_Long", "B_Lobby", "B_Main_1", "B_Main_2", "AS")
SIDEWALK_W = 1.5
SIDEWALK_H = 0.12


def greedy_rects(mask):
    """Partition a boolean mask (i along x, j along z) into rectangles. Returns (i0, j0, i1, j1) inclusive-exclusive."""
    nx, nz = mask.shape
    rects = []
    active = {}
    for j in range(nz + 1):
        runs = []
        if j < nz:
            col = mask[:, j]
            if col.any():
                d = np.diff(np.concatenate([[0], col.astype(np.int8), [0]]))
                starts = np.nonzero(d == 1)[0]
                ends = np.nonzero(d == -1)[0]
                runs = list(zip(starts.tolist(), ends.tolist()))
        new_active = {}
        for run in runs:
            if run in active:
                new_active[run] = active.pop(run)
            else:
                new_active[run] = j
        for (i0, i1), j0 in active.items():
            rects.append((i0, j0, i1, j))
        active = new_active
    return rects


class World:
    """Holds the rasterised layout + derived height map (with sidewalks)."""

    def __init__(self):
        self.grid = M.LayoutGrid(L)
        g = self.grid
        self.fname = np.array(g.names + [""], dtype=object)[g.name]
        # floor surface per cell
        surf_by_name = {f["n"]: f["surf"] for f in list(L.FLOORS) + list(L.STAIRS) + list(L.DECKS)}
        self.surf_name = np.vectorize(lambda n: surf_by_name.get(n, ""))(self.fname)
        # sidewalks: asphalt street cells within SIDEWALK_W of mass
        from scipy import ndimage
        street = np.isin(self.fname, SIDEWALK_FLOORS) & (g.kind == 1)
        k = int(round(SIDEWALK_W / g.g))
        near = ndimage.binary_dilation(g.mass, structure=np.ones((2 * k + 1, 2 * k + 1), bool))
        self.sidewalk = street & near
        self.h = g.h.copy()
        self.h[self.sidewalk] += SIDEWALK_H

    def y_at(self, x, z, upper=False):
        i, j = self.grid.idx(x, z)
        if upper and not np.isnan(self.grid.up[i, j]):
            return float(self.grid.up[i, j])
        return float(self.h[i, j])


# ============================================================================= floors
def build_floors(W, geo):
    g = W.grid
    labels = {}
    walk = (~g.mass) & (g.kind != 2)
    keys = np.full(g.h.shape, -1, np.int32)
    klist = []
    # label cells by (height, material)
    mats = np.empty(g.h.shape, dtype=object)
    for i in range(g.nx):
        for j in range(g.nz):
            if not walk[i, j]:
                continue
            mats[i, j] = floor_material(W.fname[i, j], W.surf_name[i, j], g.xc[i], g.zc[j], W.sidewalk[i, j])
    for i in range(g.nx):
        for j in range(g.nz):
            if walk[i, j]:
                k = (round(float(W.h[i, j]), 3), mats[i, j])
                if k not in labels:
                    labels[k] = len(klist)
                    klist.append(k)
                keys[i, j] = labels[k]
    n_quads = 0
    for kid, (hh, mat) in enumerate(klist):
        for (i0, j0, i1, j1) in greedy_rects(keys == kid):
            x0, x1 = g.x0 + i0 * g.g, g.x0 + i1 * g.g
            z0, z1 = g.z0 + j0 * g.g, g.z0 + j1 * g.g
            F = M.Frame((0, hh, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
            geo.fquad(mat, F, x0, x1, z0, z1, 0.0, region=M.region_of((x0 + x1) / 2, (z0 + z1) / 2))
            n_quads += 1
    # collision: boxes from -3 to floor height, grouped by (height, COL surface)
    ckeys = np.full(g.h.shape, -1, np.int32)
    clist = {}
    for i in range(g.nx):
        for j in range(g.nz):
            if walk[i, j]:
                surf = "Concrete" if W.sidewalk[i, j] else M.SURF_COL.get(W.surf_name[i, j], "Concrete")
                k = (round(float(W.h[i, j]), 3), surf)
                if k not in clist:
                    clist[k] = len(clist)
                ckeys[i, j] = clist[k]
    n_col = 0
    for (hh, surf), kid in clist.items():
        for (i0, j0, i1, j1) in greedy_rects(ckeys == kid):
            x0, x1 = g.x0 + i0 * g.g, g.x0 + i1 * g.g
            z0, z1 = g.z0 + j0 * g.g, g.z0 + j1 * g.g
            geo.col_box(surf, x0, -3.0, z0, x1, hh, z1)
            n_col += 1
    log(f"floors: {n_quads} quads, {n_col} collision boxes")


def build_ledges(W, geo):
    """Vertical faces where neighbouring walkable cells differ in height (curbs, retaining walls)."""
    g = W.grid
    walk = (~g.mass) & (g.kind != 2)
    H = np.where(walk, W.h, np.nan)
    runs = {}   # (orientation, fixed coord, hlow, hhigh, facing) -> list of intervals
    # x-direction neighbours (edge normal along x)
    for di, dj, axis in ((1, 0, "x"), (0, 1, "z")):
        a = H[:g.nx - di, :g.nz - dj]
        b = H[di:, dj:]
        m = ~np.isnan(a) & ~np.isnan(b) & (np.abs(a - b) > 0.04)
        for i, j in zip(*np.nonzero(m)):
            ha, hb = float(a[i, j]), float(b[i, j])
            lo, hi = min(ha, hb), max(ha, hb)
            if axis == "x":
                xe = g.x0 + (i + 1) * g.g
                zc0 = g.z0 + j * g.g
                facing = -1 if ha < hb else 1      # face looks toward the lower cell
                key = ("x", round(xe, 3), round(lo, 3), round(hi, 3), facing)
                runs.setdefault(key, []).append(zc0)
            else:
                ze = g.z0 + (j + 1) * g.g
                xc0 = g.x0 + i * g.g
                facing = -1 if ha < hb else 1
                key = ("z", round(ze, 3), round(lo, 3), round(hi, 3), facing)
                runs.setdefault(key, []).append(xc0)
    n = 0
    for (axis, e, lo, hi, facing), starts in runs.items():
        starts.sort()
        segs = []
        s0 = starts[0]
        prev = s0
        for s in starts[1:]:
            if abs(s - prev - g.g) > 1e-6:
                segs.append((s0, prev + g.g))
                s0 = s
            prev = s
        segs.append((s0, prev + g.g))
        mat = "M_Map_Curb" if hi - lo < 0.5 else "M_Map_Stone"
        for (t0, t1) in segs:
            th = 0.12 if hi - lo < 0.5 else 0.3
            top = hi + 0.02 if hi - lo < 2.0 else hi - 0.02
            if axis == "x":
                # wall sits on the higher side
                x0, x1 = (e, e + th) if facing == -1 else (e - th, e)
                geo.box(mat, x0, lo - 0.05, t0, x1, top, t1)
            else:
                z0, z1 = (e, e + th) if facing == -1 else (e - th, e)
                geo.box(mat, t0, lo - 0.05, z0, t1, top, z1)
            n += 1
    log(f"ledges: {n} curb/retaining pieces")


# ============================================================================= railings
def railing(geo, x0, z0, x1, z1, y0, y1=None, h=1.05, mat="M_Map_Railing", col=True, posts=1.4):
    """Straight railing from (x0,z0,y0) to (x1,z1,y1) (sloped if y1 differs)."""
    y1 = y0 if y1 is None else y1
    dx, dz = x1 - x0, z1 - z0
    ln = math.hypot(dx, dz)
    if ln < 0.3:
        return
    ux, uz = dx / ln, dz / ln
    n = max(1, int(math.ceil(ln / posts)))
    for k in range(n + 1):
        t = k / n
        px, pz, py = x0 + dx * t, z0 + dz * t, y0 + (y1 - y0) * t
        geo.box(mat, px - 0.04, py, pz - 0.04, px + 0.04, py + h, pz + 0.04)
    # rails as sloped prisms: build in a frame along the run
    F = M.Frame((x0, y0, z0), (ux, (y1 - y0) / ln, uz), (0, 1, 0), (-uz, 0, ux))
    for (b0, b1) in ((h - 0.07, h + 0.02), (h * 0.48, h * 0.48 + 0.05)):
        geo.fbox(mat, F, 0.0, ln, b0, b1, -0.035, 0.035)
    if col:
        if abs(y1 - y0) < 1e-3:
            geo.col_fbox("Metal", M.Frame((x0, y0, z0), (ux, 0, uz), (0, 1, 0), (-uz, 0, ux)), 0.0, ln, 0.0, h + 0.02,
                         -0.06, 0.06)
        else:
            pts = []
            for (px, pz, py) in ((x0, z0, y0), (x1, z1, y1)):
                for s in (-0.06, 0.06):
                    for yy in (0.0, h + 0.02):
                        pts.append((px - uz * s, py + yy, pz + ux * s))
            geo.col_hull("Metal", pts)


def build_auto_railings(W, geo):
    """Railings on ledges >= 1.4 m between walkable ground cells (on the higher cell's edge)."""
    g = W.grid
    walk = (~g.mass) & (g.kind != 2)
    H = np.where(walk, g.h, np.nan)
    gaps = getattr(L, "RAIL_GAPS", [])

    def in_gap(x, z):
        return any(r[0] <= x <= r[2] and r[1] <= z <= r[3] for r in gaps)
    edges = {}
    for di, dj, axis in ((1, 0, "x"), (0, 1, "z")):
        a = H[:g.nx - di, :g.nz - dj]
        b = H[di:, dj:]
        m = ~np.isnan(a) & ~np.isnan(b) & (np.abs(a - b) >= 1.4)
        UPa = g.up[:g.nx - di, :g.nz - dj]
        UPb = g.up[di:, dj:]
        for i, j in zip(*np.nonzero(m)):
            ha, hb = float(a[i, j]), float(b[i, j])
            hi = max(ha, hb)
            side = 1 if ha > hb else -1   # +1: higher cell is the 'a' cell (lower index)
            upl = UPb[i, j] if ha > hb else UPa[i, j]     # balcony above the lower cell?
            if not np.isnan(upl) and abs(upl - hi) < 0.05:
                continue
            if axis == "x":
                e = g.x0 + (i + 1) * g.g
                t = g.z0 + j * g.g
            else:
                e = g.z0 + (j + 1) * g.g
                t = g.x0 + i * g.g
            edges.setdefault((axis, round(e, 3), round(hi, 3), side), []).append(t)
    n = 0
    for (axis, e, hi, side), ts in edges.items():
        ts.sort()
        segs = []
        s0 = prev = ts[0]
        for t in ts[1:]:
            if abs(t - prev - g.g) > 1e-6:
                segs.append((s0, prev + g.g))
                s0 = t
            prev = t
        segs.append((s0, prev + g.g))
        off = -0.08 * side     # move onto the higher cell
        for (t0, t1) in segs:
            # split around gaps
            pts = np.arange(t0, t1 + 1e-6, g.g)
            cur = None
            pieces = []
            for t in pts[:-1]:
                tm = t + g.g / 2
                x, z = (e, tm) if axis == "x" else (tm, e)
                ok = not in_gap(x, z)
                if ok and cur is None:
                    cur = [t, t + g.g]
                elif ok:
                    cur[1] = t + g.g
                elif cur is not None:
                    pieces.append(cur)
                    cur = None
            if cur is not None:
                pieces.append(cur)
            for (p0, p1) in pieces:
                if axis == "x":
                    railing(geo, e + off, p0 + 0.05, e + off, p1 - 0.05, hi)
                else:
                    railing(geo, p0 + 0.05, e + off, p1 - 0.05, e + off, hi)
                n += 1
    log(f"auto railings: {n}")
    return n


# ============================================================================= stairs
def build_stairs(W, geo):
    g = W.grid
    for s in L.STAIRS:
        x0, z0, x1, z1 = s["r"]
        y0, y1 = s["y0"], s["y1"]
        up = s["up"]
        mat = {"stone": "M_Map_Stone", "wood": "M_Map_Wood", "metal": "M_Map_Metal", "concrete": "M_Map_Concrete"}[s["surf"]]
        colsurf = M.SURF_COL.get(s["surf"], "Concrete")
        rise = y1 - y0
        # frame: a along width, b up, c along ascent (0 at low edge)
        if up == "N":
            F = M.Frame((x0, y0, z0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
            width, run = x1 - x0, z1 - z0
        elif up == "S":
            F = M.Frame((x1, y0, z1), (-1, 0, 0), (0, 1, 0), (0, 0, -1))
            width, run = x1 - x0, z1 - z0
        elif up == "E":
            F = M.Frame((x0, y0, z1), (0, 0, -1), (0, 1, 0), (1, 0, 0))
            width, run = z1 - z0, x1 - x0
        else:
            F = M.Frame((x1, y0, z0), (0, 0, 1), (0, 1, 0), (-1, 0, 0))
            width, run = z1 - z0, x1 - x0
        nsteps = max(2, int(round(rise / 0.16)))
        r = rise / nsteps
        t = run / nsteps
        base = min(y0, y1) - y0 - 0.4
        for k in range(nsteps):
            geo.fbox(mat, F, 0.0, width, base, r * (k + 1), t * k, run if k == nsteps - 1 else t * (k + 1) + 0.02)
        # collision ramp through the inner corners (matches floors at both ends)
        pts = []
        for a in (0.0, width):
            pts.append(F.world_u(a, -3.0 - y0, 0.0))
            pts.append(F.world_u(a, -3.0 - y0, run))
            pts.append(F.world_u(a, 0.0, 0.0))
            pts.append(F.world_u(a, rise, run))
        geo.col_hull(colsurf, pts)
        # side stringers + sloped railings where a side is open to lower ground
        for side_a, sgn in ((0.0, -1), (width, 1)):
            # sample the neighbour just outside this side at mid-run
            probe = F.world_u(side_a + sgn * 0.3, 0.0, run * 0.5)
            i, j = g.idx(probe[0], probe[2])
            nb = g.h[i, j]
            if g.mass[i, j] or np.isnan(nb):
                continue
            ymid = y0 + rise * 0.5
            if ymid - nb < 0.3:
                continue
            a0, a1 = (side_a, side_a + 0.25) if sgn < 0 else (side_a - 0.25, side_a)
            poly = [(0.0, float(nb) - y0 - 0.05), (run, float(nb) - y0 - 0.05), (run, rise + 0.12), (0.0, 0.12)]
            Fs = M.Frame(F.world_u(a0, 0, 0), F.N, F.V, F.U)
            geo.fprism("M_Map_Stone", Fs, poly, 0.0, a1 - a0)
            pa = F.world_u((a0 + a1) / 2, 0.12, 0.15)
            pb = F.world_u((a0 + a1) / 2, rise + 0.12, run - 0.15)
            railing(geo, pa[0], pa[2], pb[0], pb[2], y0 + 0.12, y0 + rise + 0.12, h=0.95)
    log(f"stairs: {len(L.STAIRS)}")


# ============================================================================= decks (heaven balconies)
def build_decks(W, geo):
    g = W.grid
    for d in L.DECKS:
        x0, z0, x1, z1 = d["r"]
        y, t = d["y"], d["t"]
        wood = d["surf"] == "wood"
        slab_mat = "M_Map_WoodDark" if wood else "M_Map_MetalDark"
        top_mat = "M_Map_FloorWood" if wood else "M_Map_FloorGrate"
        colsurf = "Wood" if wood else "Metal"
        m = g.rect_mask(d["r"]) & ~np.isnan(g.up)
        for (i0, j0, i1, j1) in greedy_rects(m):
            ax0, ax1 = g.x0 + i0 * g.g, g.x0 + i1 * g.g
            az0, az1 = g.z0 + j0 * g.g, g.z0 + j1 * g.g
            geo.box(slab_mat, ax0, y - t, az0, ax1, y - 0.02, az1)
            F = M.Frame((0, y, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
            geo.fquad(top_mat, F, ax0, ax1, az0, az1, 0.0)
            geo.col_box(colsurf, ax0, y - t - 0.08, az0, ax1, y, az1)
            # shallow joists under the slab (inside the collision slab; hell clearance stays 2.62 m)
            for zz in np.arange(az0 + 0.6, az1, 1.2):
                geo.box(slab_mat, ax0, y - t - 0.08, zz - 0.06, ax1, y - t, zz + 0.06)
        for (px, pz) in d.get("pillars", []):
            fy = W.y_at(px, pz)
            if wood:
                geo.box("M_Map_WoodDark", px - 0.22, fy, pz - 0.22, px + 0.22, y - t, pz + 0.22)
                geo.box("M_Map_Stone", px - 0.3, fy, pz - 0.3, px + 0.3, fy + 0.35, pz + 0.3)
            else:
                geo.box("M_Map_MetalDark", px - 0.18, fy, pz - 0.18, px + 0.18, y - t, pz + 0.18)
                geo.box("M_Map_Hazard", px - 0.2, fy, pz - 0.2, px + 0.2, fy + 0.6, pz + 0.2)
            geo.col_box(colsurf, px - 0.3, fy, pz - 0.3, px + 0.3, y - t, pz + 0.3)
        # railings on open deck edges
        gaps = getattr(L, "RAIL_GAPS", [])
        edges = []
        mm = m.copy()
        for (di, dj) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nb = np.roll(mm, (-di, -dj), (0, 1))
            nbi_up = np.roll(~np.isnan(g.up), (-di, -dj), (0, 1))
            nb_mass = np.roll(g.mass, (-di, -dj), (0, 1))
            nb_h = np.roll(g.h, (-di, -dj), (0, 1))
            open_edge = mm & ~nb & ~nbi_up & ~nb_mass & (np.nan_to_num(nb_h, nan=99) < y - 1.0)
            for i, j in zip(*np.nonzero(open_edge)):
                edges.append((di, dj, i, j))
        # group into runs per (direction, line)
        runs = {}
        for di, dj, i, j in edges:
            if di != 0:
                e = g.x0 + (i + (1 if di > 0 else 0)) * g.g
                runs.setdefault(("x", di, round(e, 3)), []).append(g.z0 + j * g.g)
            else:
                e = g.z0 + (j + (1 if dj > 0 else 0)) * g.g
                runs.setdefault(("z", dj, round(e, 3)), []).append(g.x0 + i * g.g)
        for (axis, sgn, e), ts in runs.items():
            ts.sort()
            cur = [ts[0], ts[0] + g.g]
            pieces = []
            for tt in ts[1:]:
                mid = tt + g.g / 2
                xg, zg = (e, mid) if axis == "x" else (mid, e)
                gap = any(r[0] <= xg <= r[2] and r[1] <= zg <= r[3] for r in gaps)
                if abs(tt - cur[1]) < 1e-6 and not gap:
                    cur[1] = tt + g.g
                else:
                    pieces.append(cur)
                    cur = None if gap else [tt, tt + g.g]
                    if cur is None:
                        cur = [tt + g.g, tt + g.g]
            if cur is not None and cur[1] - cur[0] > 0.2:
                pieces.append(cur)
            off = -0.08 * sgn
            for (p0, p1) in pieces:
                if p1 - p0 < 0.4:
                    continue
                if axis == "x":
                    railing(geo, e + off, p0 + 0.05, e + off, p1 - 0.05, y)
                else:
                    railing(geo, p0 + 0.05, e + off, p1 - 0.05, e + off, y)
    log(f"decks: {len(L.DECKS)}")


# ============================================================================= building lots & facades
def zone_of(x, z):
    if z < -44:
        return "AS"
    if z > 44 and abs(x) < 16:
        return "DS"
    if x < -14:
        return "A"
    if x > 14:
        return "B"
    return "M"


ZONE_WALLS = {
    "A": ["M_Map_Brick", "M_Map_Brick", "M_Map_PlasterCream", "M_Map_PlasterPeach", "M_Map_BrickDark",
          "M_Map_PlasterCream", "M_Map_PlasterWhite"],
    "B": ["M_Map_Concrete", "M_Map_MetalClad", "M_Map_PlasterBlue", "M_Map_PlasterGray", "M_Map_BrickDark",
          "M_Map_TilePanel", "M_Map_Concrete"],
    "M": ["M_Map_PlasterWhite", "M_Map_TilePanel", "M_Map_Concrete", "M_Map_PlasterMint", "M_Map_PlasterCream",
          "M_Map_BrickDark"],
    "AS": ["M_Map_Concrete", "M_Map_PlasterGray", "M_Map_TilePanel", "M_Map_PlasterBlue", "M_Map_Brick"],
    "DS": ["M_Map_HanokWall"],
}
WALL_COL = {"M_Map_Brick": "Brick", "M_Map_BrickDark": "Brick", "M_Map_MetalClad": "Metal"}
SHOP_NAMES = {
    "A": ["치킨", "분식", "호프", "떡볶이", "국밥", "만두", "김밥", "과일", "정육점", "시장"],
    "B": ["PC방", "노래방", "세탁", "철물점", "부품", "24시", "코인", "당구장", "물류"],
    "M": ["카페", "약국", "빵집", "꽃집", "안경", "은행", "노래방", "24시"],
    "AS": ["매표소", "편의점", "안내", "김밥"],
    "DS": [],
}
ZONE_NEON = {"A": ["M_Map_NeonAmber", "M_Map_NeonWarm", "M_Map_NeonRed", "M_Map_NeonAmber"],
             "B": ["M_Map_NeonCyan", "M_Map_NeonWhite", "M_Map_NeonCyan"],
             "M": ["M_Map_NeonMagenta", "M_Map_NeonWhite", "M_Map_NeonMagenta"],
             "AS": ["M_Map_NeonWhite", "M_Map_NeonAmber"], "DS": ["M_Map_NeonWarm"]}
BOARD_MATS = ["M_Map_SignBoard", "M_Map_SignRed", "M_Map_SignBlue", "M_Map_SignYellow", "M_Map_SignGreen",
              "M_Map_SignBoard"]


def make_detail_materials():
    for n, c in (("Amber", "#FFB020"), ("Cyan", "#00F0FF"), ("Magenta", "#FF2E88"), ("White", "#F2F6FF"),
                 ("Red", "#FF4538"), ("Green", "#38FF98"), ("Warm", "#FF7A2A")):
        mdef(f"M_Map_Neon{n}", c, rough=0.3, emission=c, strength=7.0)
    mdef("M_Map_SignBoard", "#23272E", rough=0.5, bevel=0.015)
    mdef("M_Map_SignRed", "#B8332C", rough=0.5, bevel=0.015)
    mdef("M_Map_SignBlue", "#2A5896", rough=0.5, bevel=0.015)
    mdef("M_Map_SignYellow", "#D9A92E", rough=0.5, bevel=0.015)
    mdef("M_Map_SignGreen", "#2F7A56", rough=0.5, bevel=0.015)
    mdef("M_Map_SignLight", "#F7F4EC", rough=0.4, emission="#FFF6E6", strength=1.4)
    mdef("M_Map_PaintText", "#F4F1EA", rough=0.5)
    mdef("M_Map_AwningRed", "#C4423A", rough=0.8, bevel=0.01)
    mdef("M_Map_AwningBlue", "#3A66A6", rough=0.8, bevel=0.01)
    mdef("M_Map_AwningYellow", "#E2AE3E", rough=0.8, bevel=0.01)
    mdef("M_Map_AwningGreen", "#4A966A", rough=0.8, bevel=0.01)
    mdef("M_Map_ACUnit", "#E4E4E0", metallic=0.2, rough=0.5, bevel=0.015)
    mdef("M_Map_Pipe", "#9EA2A6", metallic=0.5, rough=0.5, smooth=True)
    mdef("M_Map_Cable", "#1C1E22", rough=0.6, smooth=True)
    mdef("M_Map_WaterTank", "#5A8AB8", rough=0.5, smooth=True)


def lot_plan(W, rng):
    g = W.grid
    rects = M.mass_rects(L, g)
    lots = M.split_lots(rects, rng)
    B = L.BOUNDS
    info = []
    for lot in lots:
        x0, z0, x1, z1 = lot
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        boundary = x0 <= B[0] + 0.01 or x1 >= B[2] - 0.01 or z0 <= B[1] + 0.01 or z1 >= B[3] - 0.01
        zone = zone_of(cx, cz)
        if boundary:
            sun_side = cx < -40 or cz < -48
            hr = (10.0, 13.5) if sun_side else (14.0, 21.0)
        elif zone == "DS":
            hr = (6.5, 7.5)
        else:
            hr = (6.5, 10.0)
        if min(x1 - x0, z1 - z0) < 3.0 and not boundary:
            hr = (hr[0], min(hr[1], 8.5))
        walls = ZONE_WALLS[zone]
        special = "hanok_hall" if (abs(cx) < 0.1 and z0 >= 53.0 and z1 <= 61.5 and zone == "DS") else None
        info.append(dict(r=lot, h=None, hr=hr, zone=zone, wall=walls[rng.randrange(len(walls))], boundary=boundary,
                         special=special))

    def touching(ra, rb):
        tx = (abs(ra[2] - rb[0]) < 1e-6 or abs(rb[2] - ra[0]) < 1e-6) and min(ra[3], rb[3]) - max(ra[1], rb[1]) > 0.4
        tz = (abs(ra[3] - rb[1]) < 1e-6 or abs(rb[3] - ra[1]) < 1e-6) and min(ra[2], rb[2]) - max(ra[0], rb[0]) > 0.4
        return tx or tz
    nbrs = [[b for b in range(len(info)) if b != a and touching(info[a]["r"], info[b]["r"])] for a in range(len(info))]
    for a, it in enumerate(info):
        taken = [info[b]["h"] for b in nbrs[a] if info[b]["h"] is not None]
        best, bestd = None, -1.0
        for _ in range(24):
            h = round(rng.uniform(*it["hr"]) * 2) / 2
            d = min([abs(h - t) for t in taken] or [99.0])
            if d >= 1.2:
                best = h
                break
            if d > bestd:
                best, bestd = h, d
        it["h"] = best
        # neighbouring buildings get different wall finishes where possible
        used = [info[b]["wall"] for b in nbrs[a] if info[b]["h"] is not None]
        walls = ZONE_WALLS[it["zone"]]
        if it["wall"] in used and len(walls) > 1:
            for w in walls:
                if w not in used:
                    it["wall"] = w
                    break
    # set-piece lots keep their random draws above (deterministic layout for all other lots) but are
    # capped to the set piece's own height afterwards
    for it in info:
        if it.get("special") == "hanok_hall":
            it["h"] = HANOK_EAVE
    return info


def seg_frame(n, origin, t0, hb):
    Fd = M.facade_frame(0, 0, 0, n)
    U = Fd.U
    return M.facade_frame(origin[0] + U[0] * t0, hb, origin[1] + U[2] * t0, n)


def window(geo, F, a, b, w, h, lit, frame="M_Map_TrimDark", sill=True):
    geo.fquad("M_Map_WindowLit" if lit else "M_Map_WindowDark", F, a - w / 2, a + w / 2, b, b + h, 0.012)
    ft = 0.07
    geo.fbox(frame, F, a - w / 2 - ft, a - w / 2, b, b + h, 0.0, 0.05)
    geo.fbox(frame, F, a + w / 2, a + w / 2 + ft, b, b + h, 0.0, 0.05)
    geo.fbox(frame, F, a - w / 2 - ft, a + w / 2 + ft, b + h, b + h + ft, 0.0, 0.05)
    geo.fbox(frame, F, a - 0.03, a + 0.03, b, b + h, 0.0, 0.035)          # mullion
    if sill:
        geo.fbox("M_Map_Trim", F, a - w / 2 - 0.12, a + w / 2 + 0.12, b - 0.09, b, 0.0, 0.11)


def sign_text(geo, F, txt, a, b, c, size, mat, vertical=False, depth=0.05, maxw=None):
    v, f, (tw, th) = M.text_geo(txt, size, depth, vertical=vertical)
    if not v:
        return 0, 0
    if maxw and tw > maxw:
        k = maxw / tw
        v = [(p[0] * k, p[1] * k, p[2]) for p in v]
        tw, th = tw * k, th * k
    v = [(p[0] + a, p[1] + b, p[2] + c + depth / 2) for p in v]
    geo.mesh_local(mat, F, v, f)
    return tw, th


def facade(geo, W, F, Ls, hb, top, lot, rng, deck_y=None, allow_protrude=True, kind_hint=None):
    """Detail one exposed wall segment. F: facade frame at the segment start (b=0 at hb, c=0 wall plane)."""
    Hs = top - hb
    if Ls < 1.0 or Hs < 2.0:
        return
    zone, wall = lot["zone"], lot["wall"]
    trim = "M_Map_Trim"
    dark = "M_Map_TrimDark"
    brick = wall in ("M_Map_Brick", "M_Map_BrickDark")
    geo.fbox("M_Map_ConcreteDark" if brick else trim, F, -0.02, Ls + 0.02, -0.05, 0.3, 0.0, 0.04)
    names = SHOP_NAMES.get(zone, [])
    neon = ZONE_NEON.get(zone, ["M_Map_NeonWhite"])
    ground_top = 3.6
    if deck_y is not None:
        ground_top = deck_y - 0.35 - hb
    # ------------------------------------------------------------------ ground storey
    if zone == "DS":
        gkind = "hanok"
    elif kind_hint:
        gkind = kind_hint
    elif Ls >= 3.0 and Hs > 5.5 and deck_y is None:
        gkind = rng.choices(["shop", "shutter", "plain"], [0.45, 0.3, 0.25])[0]
    else:
        gkind = "plain"
    if gkind in ("shop", "shutter"):
        nb = max(1, int(round((Ls - 0.6) / 4.2)))
        bw = (Ls - 0.6) / nb
        for k in range(nb):
            a0 = 0.3 + k * bw + 0.15
            a1 = 0.3 + (k + 1) * bw - 0.15
            geo.fbox(trim, F, a0 - 0.3, a0, 0.0, 3.0, 0.0, 0.06)   # pilaster
            if gkind == "shop":
                lit = "M_Map_ShopWarm" if zone in ("A", "AS", "DS") or rng.random() < 0.3 else "M_Map_ShopCool"
                geo.fquad(lit, F, a0, a1, 0.12, 2.75, 0.012)
                m = max(1, int(round((a1 - a0) / 1.3)))
                for q in range(m + 1):
                    aa = a0 + (a1 - a0) * q / m
                    geo.fbox(dark, F, aa - 0.04, aa + 0.04, 0.1, 2.8, 0.0, 0.05)
                geo.fbox(dark, F, a0, a1, 0.0, 0.14, 0.0, 0.06)
                geo.fbox(dark, F, a0, a1, 2.18, 2.26, 0.0, 0.04)
                geo.fbox(dark, F, a0, a1, 2.75, 2.85, 0.0, 0.06)
            else:
                geo.fquad("M_Map_Shutter", F, a0, a1, 0.05, 2.7, 0.015)
                geo.fbox("M_Map_MetalDark", F, a0 - 0.05, a1 + 0.05, 2.65, 3.0, 0.0, 0.16)
                geo.fbox("M_Map_MetalDark", F, a0 - 0.06, a0, 0.0, 2.7, 0.0, 0.06)
                geo.fbox("M_Map_MetalDark", F, a1, a1 + 0.06, 0.0, 2.7, 0.0, 0.06)
        geo.fbox(trim, F, Ls - 0.3, Ls, 0.0, 3.0, 0.0, 0.06)
        # fascia sign band
        board = BOARD_MATS[rng.randrange(len(BOARD_MATS))]
        geo.fbox(board, F, 0.15, Ls - 0.15, 3.0, 3.58, 0.0, 0.16)
        if names and Ls > 2.2:
            txt = names[rng.randrange(len(names))]
            tm = neon[rng.randrange(len(neon))] if board == "M_Map_SignBoard" or rng.random() < 0.5 else "M_Map_PaintText"
            sign_text(geo, F, txt, Ls / 2, 3.29, 0.16, 0.42, tm, maxw=Ls - 0.8)
        if allow_protrude and rng.random() < 0.45 and zone in ("A", "M", "AS", "B"):
            aw = ["M_Map_AwningRed", "M_Map_AwningBlue", "M_Map_AwningYellow", "M_Map_AwningGreen"][rng.randrange(4)]
            Fa = M.Frame(F.world_u(0, 0, 0), F.N, F.V, F.U)   # a->N (out), b->V, c->U
            geo.fprism(aw, Fa, [(0.0, 2.95), (0.0, 2.8), (1.05, 2.55), (1.05, 2.62)], 0.25, Ls - 0.25)
            geo.col_fbox("Metal", F, 0.25, Ls - 0.25, 2.55, 2.95, 0.0, 1.05)
    elif gkind == "hanok":
        # stone base + white plaster + timber frame
        geo.fbox("M_Map_Stone", F, 0.0, Ls, 0.0, 1.1, 0.0, 0.08)
        nposts = max(1, int(Ls / 2.6))
        for k in range(nposts + 1):
            aa = Ls * k / nposts
            geo.fbox("M_Map_HanokRed", F, aa - 0.13, aa + 0.13, 1.1, min(Hs - 0.6, 4.6), 0.0, 0.09)
        geo.fbox("M_Map_WoodDark", F, 0.0, Ls, min(Hs - 0.9, 4.3), min(Hs - 0.6, 4.6), 0.0, 0.1)
        geo.fbox("M_Map_WoodDark", F, 0.0, Ls, 2.4, 2.55, 0.0, 0.07)
    else:
        # plain: door + a couple of small windows
        if Ls > 2.4 and hb < 2.0 and deck_y is None:
            da = rng.uniform(0.9, Ls - 0.9)
            geo.fquad("M_Map_MetalDark", F, da - 0.5, da + 0.5, 0.0, 2.15, 0.02)
            geo.fbox(dark, F, da - 0.58, da + 0.58, 2.15, 2.25, 0.0, 0.05)
            geo.fbox(dark, F, da - 0.58, da - 0.5, 0.0, 2.15, 0.0, 0.05)
            geo.fbox(dark, F, da + 0.5, da + 0.58, 0.0, 2.15, 0.0, 0.05)
        if Ls > 4 and ground_top > 2.8:
            for aa in np.arange(1.2, Ls - 1.0, 3.1):
                if abs(aa - (Ls / 2)) < 0.6:
                    continue
                window(geo, F, aa, 1.6, 0.9, 0.8, False, sill=False)
                if rng.random() < 0.6:      # security grille (bang-beom-chang), flush (< 10 cm)
                    for gx in np.linspace(aa - 0.45, aa + 0.45, 6):
                        geo.fbox("M_Map_Railing", F, gx - 0.012, gx + 0.012, 1.55, 2.45, 0.05, 0.08)
                    for gy in (1.6, 2.0, 2.4):
                        geo.fbox("M_Map_Railing", F, aa - 0.5, aa + 0.5, gy - 0.012, gy + 0.012, 0.05, 0.08)
    if gkind != "hanok":
        geo.fbox(trim, F, -0.03, Ls + 0.03, ground_top - 0.02, ground_top + 0.14, 0.0, 0.07)
    # ------------------------------------------------------------------ upper storeys
    y = ground_top + (0.35 + 0.3 if deck_y is not None else 0.0)
    storey = 3.2
    k = 0
    lit_p = 0.32 if zone != "DS" else 0.0
    while y + storey <= Hs - 0.5 and zone != "DS":
        m = max(1, int((Ls - 0.6) // 2.7))
        sp = (Ls - 0.6) / m
        w = min(1.5, sp - 0.9)
        if w >= 0.6:
            for q in range(m):
                a = 0.3 + sp * (q + 0.5)
                window(geo, F, a, y + 0.9, w, 1.45, rng.random() < lit_p)
                if allow_protrude and w > 1.0 and rng.random() < 0.14:
                    bw = w + 0.6
                    geo.fbox("M_Map_Trim", F, a - bw / 2, a + bw / 2, y + 0.72, y + 0.86, 0.0, 0.85)
                    geo.fbox("M_Map_Railing", F, a - bw / 2, a + bw / 2, y + 1.78, y + 1.84, 0.8, 0.86)
                    for aa in np.arange(a - bw / 2 + 0.02, a + bw / 2, 0.14):
                        geo.fbox("M_Map_Railing", F, aa - 0.012, aa + 0.012, y + 0.86, y + 1.8, 0.81, 0.84)
                    geo.fbox("M_Map_Railing", F, a - bw / 2, a - bw / 2 + 0.04, y + 0.86, y + 1.84, 0.0, 0.86)
                    geo.fbox("M_Map_Railing", F, a + bw / 2 - 0.04, a + bw / 2, y + 0.86, y + 1.84, 0.0, 0.86)
                if allow_protrude and rng.random() < 0.16 and w > 0.9:
                    geo.fbox("M_Map_ACUnit", F, a - 0.42, a + 0.42, y + 0.12, y + 0.72, 0.05, 0.38)
                    geo.fcyl("M_Map_TrimDark", F, a + 0.12, y + 0.42, 0.38, 0.40, 0.2, seg=10)
                    geo.fbox("M_Map_MetalDark", F, a - 0.4, a + 0.4, y + 0.06, y + 0.12, 0.0, 0.4)
        y += storey
        k += 1
        if y + 0.2 < Hs - 0.6:
            geo.fbox(trim, F, -0.03, Ls + 0.03, y - 0.08, y + 0.06, 0.0, 0.05)
    # cornice
    geo.fbox(trim, F, -0.08, Ls + 0.08, Hs - 0.38, Hs - 0.05, 0.0, 0.12)
    # drain pipes
    if Ls > 5 and Hs > 6 and zone != "DS":
        for a in (0.28, Ls - 0.28):
            Fp = M.Frame(F.world_u(a, 0.15, 0.06), (0, 0, 1), (1, 0, 0), (0, 1, 0))
            geo.fprism("M_Map_Pipe", Fp, [(0.045 * math.cos(2 * math.pi * i / 8), 0.045 * math.sin(2 * math.pi * i / 8))
                                          for i in range(8)], 0.0, Hs - 0.55)


FACADES = []
LOTS = []
HANOK_EAVE = 4.2
LIGHTS = []          # (x, y, z, hex colour, intensity, range) candidates for the JSON


def build_lots(W, geo, rng):
    g = W.grid
    lots = lot_plan(W, rng)
    deck_rects = [d["r"] for d in L.DECKS]
    n_seg = 0
    for lot in lots:
        x0, z0, x1, z1 = lot["r"]
        H = lot["h"]
        wall = lot["wall"]
        if lot.get("special") == "hanok_hall":
            geo.box(wall, x0, -3.0, z0, x1, H, z1)                  # hidden under the giwa roof
            geo.col_box("Wood", x0, -3.0, z0, x1, H, z1)
            rng.random()                                            # keep the RNG stream aligned
            continue                                                # hanok_hall() adds details + eave clip
        geo.box(wall, x0, -3.0, z0, x1, H, z1)
        geo.col_box(WALL_COL.get(wall, "Concrete"), x0, -3.0, z0, x1, H, z1)
        geo.col_box("Clip", x0, H, z0, x1, 40.0, z1)
        # roof surface + parapet ring
        F = M.Frame((0, H + 0.01, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
        geo.fquad("M_Map_RoofTop", F, x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2, 0.0)
        pt = 0.25
        ph = 0.85 if not lot["zone"] == "DS" else 0.4
        pm = "M_Map_Trim"
        geo.box(pm, x0, H, z0, x1, H + ph, z0 + pt)
        geo.box(pm, x0, H, z1 - pt, x1, H + ph, z1)
        geo.box(pm, x0, H, z0 + pt, x0 + pt, H + ph, z1 - pt)
        geo.box(pm, x1 - pt, H, z0 + pt, x1, H + ph, z1 - pt)
        # facades
        near_deck = any(not (x1 < r[0] - 2 or x0 > r[2] + 2 or z1 < r[1] - 2 or z0 > r[3] + 2) for r in deck_rects)
        for side in ("N", "S", "E", "W"):
            n, origin, segs = M.lot_exposure(g, lot["r"], side)
            for sg in segs:
                h, kind, up = sg["info"]
                Ls = sg["t1"] - sg["t0"]
                if kind == "stair":
                    continue
                if kind == "interior":
                    continue
                F = seg_frame(n, origin, sg["t0"], h)
                facade(geo, W, F, Ls, h, H, lot, rng, deck_y=up, allow_protrude=not near_deck)
                FACADES.append(dict(F=F, Ls=Ls, hb=h, top=H, zone=lot["zone"], n=n, deck=up, near_deck=near_deck,
                                    lot=lot))
                n_seg += 1
        # rooftop props
        area = (x1 - x0) * (z1 - z0)
        if area > 30 and rng.random() < 0.55 and lot["zone"] != "DS":
            for _ in range(rng.randint(1, 3)):
                w, d = rng.uniform(1.0, 2.2), rng.uniform(0.8, 1.6)
                px = rng.uniform(x0 + 0.6 + w / 2, x1 - 0.6 - w / 2) if x1 - x0 > w + 1.4 else (x0 + x1) / 2
                pz = rng.uniform(z0 + 0.6 + d / 2, z1 - 0.6 - d / 2) if z1 - z0 > d + 1.4 else (z0 + z1) / 2
                if rng.random() < 0.4:
                    geo.cyl("M_Map_WaterTank", px, H, pz, min(w, d) / 2, rng.uniform(1.4, 2.2), seg=12)
                else:
                    geo.box("M_Map_ACUnit", px - w / 2, H, pz - d / 2, px + w / 2, H + rng.uniform(0.8, 1.3), pz + d / 2)
            if rng.random() < 0.3:
                ax, az = rng.uniform(x0 + 0.5, x1 - 0.5), rng.uniform(z0 + 0.5, z1 - 0.5)
                geo.cyl("M_Map_MetalDark", ax, H, az, 0.05, rng.uniform(2.5, 5.0), seg=6)
    log(f"lots: {len(lots)} buildings, {n_seg} facade segments")
    return lots


def build_covered(W, geo, lots):
    """Buildings spanning covered walkable areas (store, garage)."""
    g = W.grid
    for c in L.COVERED:
        x0, z0, x1, z1 = c["r"]
        fy = W.y_at((x0 + x1) / 2, (z0 + z1) / 2)
        cy = fy + c["ceil"]
        # overhead height: tallest touching lot, min 8.5
        H = 8.5
        for lot in lots:
            r = lot["r"]
            if r[0] <= x1 + 0.01 and r[2] >= x0 - 0.01 and r[1] <= z1 + 0.01 and r[3] >= z0 - 0.01:
                H = max(H, min(lot["h"], 13.0))
        H -= 0.5
        wall = "M_Map_Concrete" if c["n"].startswith("B") else "M_Map_PlasterWhite"
        geo.box(wall, x0, cy, z0, x1, H, z1)
        geo.col_box("Concrete", x0, cy, z0, x1, H, z1)
        geo.col_box("Clip", x0, H, z0, x1, 40.0, z1)
        pm = "M_Map_Trim"
        for (a0, b0, a1, b1) in ((x0, z0, x1, z0 + 0.25), (x0, z1 - 0.25, x1, z1), (x0, z0, x0 + 0.25, z1),
                                 (x1 - 0.25, z0, x1, z1)):
            geo.box(pm, a0, H, b0, a1, H + 0.85, b1)
        # ceiling underside: light panels
        ceil_mat = "M_Map_NeonWhite"
        F = M.Frame((0, cy - 0.02, 0), (1, 0, 0), (0, 0, -1), (0, -1, 0))
        for xx in np.arange(x0 + 1.2, x1 - 0.8, 2.2):
            for zz in np.arange(z0 + 1.2, z1 - 0.8, 2.6):
                geo.box("M_Map_TrimDark", xx - 0.7, cy - 0.08, zz - 0.12, xx + 0.7, cy, zz + 0.12)
                geo.box(ceil_mat, xx - 0.62, cy - 0.1, zz - 0.07, xx + 0.62, cy - 0.08, zz + 0.07)
        # facades of the overhead block where it faces open walkable space
        rr = random.Random(len(c["n"]) * 7919)
        for side in ("N", "S", "E", "W"):
            n, origin, segs = M.lot_exposure(g, c["r"], side)
            for sg in segs:
                h, kind, up = sg["info"]
                if kind != "open":
                    continue
                F = seg_frame(n, origin, sg["t0"], cy)
                Ls = sg["t1"] - sg["t0"]
                overhead_facade(geo, F, Ls, H - cy, c, rr)
    log("covered blocks done")


def overhead_facade(geo, F, Ls, Hs, c, rng):
    """Facade of a block that bridges a covered passage: lintel sign band + windows / garage slots."""
    trim, dark = "M_Map_Trim", "M_Map_TrimDark"
    geo.fbox(trim, F, -0.05, Ls + 0.05, -0.3, 0.05, 0.0, 0.1)            # lintel
    garage = c["n"].startswith("B")
    if garage:
        geo.fbox("M_Map_Hazard", F, 0.0, Ls, -0.3, -0.05, 0.1, 0.12)
        for y in np.arange(1.2, Hs - 1.0, 3.0):
            geo.fquad("M_Map_WindowDark", F, 0.3, Ls - 0.3, y, y + 1.4, 0.01)
            geo.fbox("M_Map_Concrete", F, 0.0, Ls, y - 0.25, y, 0.0, 0.12)
            geo.fbox("M_Map_Concrete", F, 0.0, Ls, y + 1.4, y + 1.6, 0.0, 0.12)
    else:
        m = max(1, int((Ls - 0.6) // 2.7))
        sp = (Ls - 0.6) / m
        for y in np.arange(1.6, Hs - 2.0, 3.2):
            for q in range(m):
                window(geo, F, 0.3 + sp * (q + 0.5), y + 0.6, min(1.4, sp - 0.9), 1.4, rng.random() < 0.4)
    geo.fbox(trim, F, -0.08, Ls + 0.08, Hs - 0.38, Hs - 0.05, 0.0, 0.12)


# ============================================================================= props
def pframe(x, y, z, yaw=0.0):
    """Prop frame: a = right, b = up, c = forward (yaw 0 = +Z north, 90 = +X east)."""
    t = math.radians(yaw)
    return M.Frame((x, y, z), (math.cos(t), 0.0, -math.sin(t)), (0.0, 1.0, 0.0), (math.sin(t), 0.0, math.cos(t)))


def ico(geo, mat, x, y, z, rx, ry, rz, sub=1, seed=0):
    """Low-poly blob (icosphere) for foliage."""
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    rr = random.Random(seed)
    v = []
    for bv in bm.verts:
        k = 1.0 + rr.uniform(-0.12, 0.12)
        v.append((bv.co.x * rx * k, bv.co.z * ry * k, bv.co.y * rz * k))
    f = [tuple(vv.index for vv in face.verts) for face in bm.faces]
    bm.free()
    # local (a,b,c) = (x, y, z) in a world-aligned frame; the icosphere is right-handed in (x, y_up, z)?
    F = M.Frame((x, y, z), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    # (x, up, z) from blender (x, z, y) swaps two axes -> reverse winding
    geo.mesh_local(mat, F, v, [t[::-1] for t in f])


def crate(geo, F, w, h, d, kind="wood"):
    if kind == "wood":
        body, edge = "M_Map_Crate", "M_Map_WoodDark"
    elif kind == "green":
        body, edge = "M_Map_CrateGreen", "M_Map_MetalDark"
    else:
        body, edge = "M_Map_Cardboard", "M_Map_Cardboard"
    if kind == "pallet":
        geo.fbox("M_Map_Wood", F, -w / 2, w / 2, 0.0, 0.14, -d / 2, d / 2)
        geo.fbox("M_Map_Cardboard", F, -w / 2 + 0.03, w / 2 - 0.03, 0.14, h - 0.02, -d / 2 + 0.03, d / 2 - 0.03)
        geo.fbox("M_Map_Film", F, -w / 2 + 0.01, w / 2 - 0.01, h * 0.45, h, -d / 2 + 0.01, d / 2 - 0.01)
        return
    t = 0.08
    geo.fbox(body, F, -w / 2 + 0.02, w / 2 - 0.02, 0.0, h - 0.02, -d / 2 + 0.02, d / 2 - 0.02)
    for sa in (-1, 1):
        for sc in (-1, 1):
            geo.fbox(edge, F, sa * w / 2 - (t if sa > 0 else 0), sa * w / 2 + (0 if sa > 0 else t), 0.0, h,
                     sc * d / 2 - (t if sc > 0 else 0), sc * d / 2 + (0 if sc > 0 else t))
    for bb in (0.0, h - t):
        geo.fbox(edge, F, -w / 2, w / 2, bb, bb + t, -d / 2, -d / 2 + t)
        geo.fbox(edge, F, -w / 2, w / 2, bb, bb + t, d / 2 - t, d / 2)
        geo.fbox(edge, F, -w / 2, -w / 2 + t, bb, bb + t, -d / 2, d / 2)
        geo.fbox(edge, F, w / 2 - t, w / 2, bb, bb + t, -d / 2, d / 2)
    if h > 0.9:
        geo.fbox(edge, F, -w / 2 - 0.005, w / 2 + 0.005, h * 0.5 - 0.04, h * 0.5 + 0.04, -d / 2 - 0.005, d / 2 + 0.005)


def prop_crate(geo, x, z, fy, sx, sy, sz, kind="wood"):
    F = pframe(x, fy, z)
    if sy > 1.7:
        crate(geo, F, sx, sy / 2, sz, kind)
        F2 = pframe(x, fy + sy / 2, z)
        crate(geo, F2, sx, sy / 2, sz, kind)
    else:
        crate(geo, F, sx, sy, sz, kind)
    geo.col_box("Wood" if kind != "green" else "Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)


def container(geo, F, L_, H_, D_, mat):
    """Shipping container along local c (length L_), width D_ along a."""
    w, l = D_, L_
    geo.fbox(mat, F, -w / 2 + 0.04, w / 2 - 0.04, 0.12, H_ - 0.1, -l / 2 + 0.06, l / 2 - 0.06)
    dk = "M_Map_MetalDark"
    for sa in (-1, 1):
        for sc in (-1, 1):
            geo.fbox(dk, F, sa * w / 2 - (0.16 if sa > 0 else 0), sa * w / 2 + (0 if sa > 0 else 0.16), 0.0, H_,
                     sc * l / 2 - (0.16 if sc > 0 else 0), sc * l / 2 + (0 if sc > 0 else 0.16))
    for bb in (0.0, H_ - 0.14):
        for sa in (-1, 1):
            geo.fbox(dk, F, sa * w / 2 - (0.1 if sa > 0 else 0), sa * w / 2 + (0 if sa > 0 else 0.1), bb, bb + 0.14,
                     -l / 2, l / 2)
    # doors at +c end with lock bars
    geo.fbox(mat, F, -w / 2 + 0.1, w / 2 - 0.1, 0.15, H_ - 0.15, l / 2 - 0.06, l / 2 - 0.02)
    for a in (-0.75, -0.3, 0.3, 0.75):
        geo.fbox("M_Map_Metal", F, a * w / 2.44 * 1.0 - 0.025, a * w / 2.44 + 0.025, 0.2, H_ - 0.2, l / 2 - 0.03, l / 2 + 0.02)
    geo.fbox(dk, F, -0.02, 0.02, 0.15, H_ - 0.15, l / 2 - 0.04, l / 2 + 0.005)


def prop_container(geo, x, z, fy, sx, sy, sz, mats, stacked=False):
    along_z = sz >= sx
    yaw = 0.0 if along_z else 90.0
    L_, D_ = (sz, sx) if along_z else (sx, sz)
    hh = sy / 2 if stacked else sy
    container(geo, pframe(x, fy, z, yaw), L_, hh, D_, mats[0])
    if stacked:
        container(geo, pframe(x, fy + hh, z, yaw + 180), L_, hh, D_, mats[1])
    geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    if stacked or sy > 2.4:
        geo.col_box("Clip", x - sx / 2, fy + sy, z - sz / 2, x + sx / 2, fy + sy + 12.0, z + sz / 2)


def prop_stall(geo, x, z, fy, sx, sy, sz, awning="M_Map_AwningRed"):
    F = pframe(x, fy, z)
    geo.fbox("M_Map_WoodDark", F, -sx / 2, sx / 2, 0.0, sy - 0.08, -sz / 2, sz / 2)
    geo.fbox("M_Map_Wood", F, -sx / 2 - 0.03, sx / 2 + 0.03, sy - 0.08, sy, -sz / 2 - 0.03, sz / 2 + 0.03)
    geo.fbox(awning, F, -sx / 2 + 0.05, sx / 2 - 0.05, 0.25, 0.75, -sz / 2 - 0.01, -sz / 2 + 0.02)
    # goods: low fruit trays
    cols = ["M_Map_AwningRed", "M_Map_AwningYellow", "M_Map_AwningGreen", "M_Map_Plastic"]
    n = int(sx // 0.7)
    for k in range(n):
        a0 = -sx / 2 + 0.12 + k * (sx - 0.24) / n
        geo.fbox("M_Map_Plastic", F, a0, a0 + (sx - 0.24) / n - 0.06, sy, sy + 0.06, -sz / 2 + 0.12, sz / 2 - 0.12)
        geo.fbox(cols[k % 3], F, a0 + 0.04, a0 + (sx - 0.24) / n - 0.1, sy + 0.06, sy + 0.1, -sz / 2 + 0.16, sz / 2 - 0.16)
    # poles + awning roof
    top = 2.45
    for sa in (-1, 1):
        for sc in (-1, 1):
            px, pc = sa * (sx / 2 - 0.05), sc * (sz / 2 - 0.05)
            geo.fbox("M_Map_Metal", F, px - 0.035, px + 0.035, sy, top, pc - 0.035, pc + 0.035)
    geo.fprism(awning, pframe(x, fy, z, 90.0), [(-sz / 2 - 0.35, top - 0.05), (sz / 2 + 0.35, top + 0.25),
                                                  (sz / 2 + 0.35, top + 0.31), (-sz / 2 - 0.35, top + 0.01)],
               -sx / 2 - 0.25, sx / 2 + 0.25)
    geo.col_box("Wood", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    for sa in (-1, 1):
        for sc in (-1, 1):
            px, pz = x + sa * (sx / 2 - 0.05), z + sc * (sz / 2 - 0.05)
            geo.col_box("Metal", px - 0.06, fy + sy, pz - 0.06, px + 0.06, fy + top, pz + 0.06)
    geo.col_box("Wood", x - sx / 2 - 0.25, fy + top - 0.05, z - sz / 2 - 0.35, x + sx / 2 + 0.25, fy + top + 0.3,
                z + sz / 2 + 0.35)


def wheel(geo, F, a, b, c, r, w):
    Fw = M.Frame(F.world_u(a, b, c), F.N, F.V, F.U)   # axle along a
    poly = [(r * math.cos(2 * math.pi * i / 12), r * math.sin(2 * math.pi * i / 12)) for i in range(12)]
    geo.fprism("M_Map_Rubber", Fw, poly, -w / 2, w / 2)
    poly2 = [(r * 0.55 * math.cos(2 * math.pi * i / 8), r * 0.55 * math.sin(2 * math.pi * i / 8)) for i in range(8)]
    geo.fprism("M_Map_Chrome", Fw, poly2, -w / 2 - 0.01, w / 2 + 0.01)


def prop_truck(geo, x, z, fy, sx, sy, sz, facing=180.0):
    """Hyundai-Porter style 1-ton truck: cab at the front (+c), cargo bed with crates behind."""
    along_z = sz >= sx
    L_, W_ = (sz, sx) if along_z else (sx, sz)
    yaw = facing if along_z else (90.0 if facing in (0.0, 90.0) else 270.0)
    F = pframe(x, fy, z, yaw)
    cab_l = 1.55
    body = "M_Map_TruckBlue"
    # chassis
    geo.fbox("M_Map_MetalDark", F, -W_ / 2 + 0.15, W_ / 2 - 0.15, 0.3, 0.55, -L_ / 2 + 0.1, L_ / 2 - 0.1)
    # cab
    c0, c1 = L_ / 2 - cab_l, L_ / 2
    geo.fbox(body, F, -W_ / 2, W_ / 2, 0.5, 1.25, c0, c1)
    geo.fbox(body, F, -W_ / 2 + 0.05, W_ / 2 - 0.05, 1.25, 2.0, c0, c1 - 0.35)
    geo.fprism("M_Map_Glass", M.Frame(F.world_u(0, 0, 0), F.N, F.V, F.U),
               [(c1 - 0.36, 1.25), (c1, 1.25), (c1 - 0.3, 1.95), (c1 - 0.36, 1.95)], -W_ / 2 + 0.07, W_ / 2 - 0.07)
    geo.fbox("M_Map_Glass", F, -W_ / 2 - 0.01, W_ / 2 + 0.01, 1.3, 1.85, c0 + 0.35, c1 - 0.45)
    geo.fbox("M_Map_White", F, -W_ / 2 + 0.05, W_ / 2 - 0.05, 1.98, 2.05, c0, c1 - 0.3)
    for sa in (-1, 1):
        geo.fbox("M_Map_Headlight", F, sa * (W_ / 2 - 0.35) - 0.16, sa * (W_ / 2 - 0.35) + 0.16, 0.75, 0.95, c1 - 0.02, c1 + 0.02)
    geo.fbox("M_Map_MetalDark", F, -W_ / 2 + 0.1, W_ / 2 - 0.1, 0.45, 0.62, c1 - 0.02, c1 + 0.06)
    # bed
    b0, b1 = -L_ / 2, c0 - 0.05
    geo.fbox("M_Map_Metal", F, -W_ / 2, W_ / 2, 0.78, 0.86, b0, b1)
    for sa in (-1, 1):
        geo.fbox("M_Map_Metal", F, sa * W_ / 2 - (0.05 if sa > 0 else 0), sa * W_ / 2 + (0 if sa > 0 else 0.05), 0.86, 1.28, b0, b1)
    geo.fbox("M_Map_Metal", F, -W_ / 2, W_ / 2, 0.86, 1.28, b0, b0 + 0.05)
    geo.fbox("M_Map_Metal", F, -W_ / 2, W_ / 2, 0.86, 1.6, b1 - 0.05, b1)
    # cargo: crates + blue tarp bundle up to ~2.2 m
    cc = b0 + 0.1
    crate(geo, pframe(*F.world_u(-W_ / 4, 0.86, cc + 0.55), yaw), W_ / 2 - 0.06, 0.8, 1.0)
    crate(geo, pframe(*F.world_u(W_ / 4, 0.86, cc + 0.55), yaw), W_ / 2 - 0.06, 0.95, 1.0, "green")
    geo.fbox("M_Map_Tarp", F, -W_ / 2 + 0.06, W_ / 2 - 0.06, 0.86, 2.15, cc + 1.2, b1 - 0.12)
    geo.fbox("M_Map_Cable", F, -W_ / 2 + 0.03, W_ / 2 - 0.03, 1.5, 1.55, cc + 1.18, b1 - 0.1)
    # wheels
    for cw in (L_ / 2 - 0.55, -L_ / 2 + 0.75):
        for sa in (-1, 1):
            wheel(geo, F, sa * (W_ / 2 - 0.22), 0.36, cw, 0.36, 0.26)
    # collision: cab + bed/cargo
    if along_z:
        cz0 = z + (c0 if yaw == 0 else -c1)
        cz1 = z + (c1 if yaw == 0 else -c0)
        geo.col_box("Metal", x - W_ / 2, fy, min(cz0, cz1), x + W_ / 2, fy + 2.05, max(cz0, cz1))
        bz0 = z + (b0 if yaw == 0 else -b1)
        bz1 = z + (b1 if yaw == 0 else -b0)
        geo.col_box("Metal", x - W_ / 2, fy, min(bz0, bz1), x + W_ / 2, fy + 2.15, max(bz0, bz1))
    else:
        geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + 2.15, z + sz / 2)


def tree(geo, x, z, fy, h=4.2, r=1.4, kind="round", seed=0):
    rr = random.Random(seed)
    geo.cyl("M_Map_Bark", x, fy, z, 0.13, h * 0.55, seg=7, r2=0.09)
    if kind == "pine":
        for k, (yy, rad) in enumerate(((0.45, 1.0), (0.65, 0.8), (0.85, 0.55))):
            ico(geo, "M_Map_Pine", x + rr.uniform(-0.2, 0.2), fy + h * yy, z + rr.uniform(-0.2, 0.2),
                r * rad, r * 0.45, r * rad * 0.9, 1, seed + k)
    else:
        ico(geo, "M_Map_Foliage", x, fy + h * 0.72, z, r, r * 0.8, r, 1, seed)
        for k in range(3):
            ico(geo, "M_Map_Foliage2", x + rr.uniform(-0.8, 0.8) * r * 0.6, fy + h * rr.uniform(0.6, 0.85),
                z + rr.uniform(-0.8, 0.8) * r * 0.6, r * 0.6, r * 0.5, r * 0.6, 1, seed + 10 + k)


def prop_planter(geo, x, z, fy, sx, sy, sz, with_tree=True, seed=0):
    geo.box("M_Map_Concrete", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    geo.box("M_Map_Soil", x - sx / 2 + 0.12, fy + sy - 0.08, z - sz / 2 + 0.12, x + sx / 2 - 0.12, fy + sy - 0.02,
            z + sz / 2 - 0.12)
    rr = random.Random(seed)
    for k in range(int(max(sx, sz) / 0.6)):
        px = x + rr.uniform(-sx / 2 + 0.3, sx / 2 - 0.3)
        pz = z + rr.uniform(-sz / 2 + 0.3, sz / 2 - 0.3)
        ico(geo, "M_Map_Foliage2", px, fy + sy + 0.12, pz, 0.32, 0.22, 0.32, 1, seed + k)
    geo.col_box("Concrete", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    if with_tree:
        tree(geo, x, z, fy + sy - 0.05, 4.0, 1.3, seed=seed)
        geo.col_box("Wood", x - 0.15, fy + sy, z - 0.15, x + 0.15, fy + sy + 2.0, z + 0.15)


def giwa_roof(geo, cx, cz, y0, L_, D_, rise, oh=1.0, lift=0.45, thick=0.28, n=6, soffit="M_Map_WoodDark",
              edge="M_Map_Dancheong", along="x", ridge_mat="M_Map_Trim"):
    """Korean hipped giwa roof: curved eaves lifting at the corners, ridge along x or z (Unity)."""
    if along == "z":
        # build in a rotated frame: swap axes
        F = M.Frame((cx, 0.0, cz), (0, 0, 1), (0, 1, 0), (1, 0, 0))
        L_, D_ = D_, L_
    else:
        F = M.Frame((cx, 0.0, cz), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    hx, hz = L_ / 2 + oh, D_ / 2 + oh
    rx = max(0.0, L_ / 2 - D_ / 2)
    yr = y0 + rise

    def eave_y(t):     # t in [-1, 1] along an eave edge
        return y0 + lift * abs(t) ** 2.2

    # eave polyline around the rectangle, counter-clockwise seen from above in local (a, c)
    pts = []
    for k in range(n):                       # front edge c = -hz, a from -hx -> hx
        t = -1 + 2 * k / n
        pts.append((t * hx, eave_y(t), -hz))
    for k in range(n):                       # right edge a = hx, c from -hz -> hz
        t = -1 + 2 * k / n
        pts.append((hx, eave_y(t), t * hz))
    for k in range(n):                       # back edge c = hz, a from hx -> -hx
        t = -1 + 2 * k / n
        pts.append((-t * hx, eave_y(t), hz))
    for k in range(n):                       # left edge a = -hx, c from hz -> -hz
        t = -1 + 2 * k / n
        pts.append((-hx, eave_y(t), -t * hz))
    npts = len(pts)

    def ridge_of(p):
        a, _, c = p
        if abs(c) >= hz - 1e-6 or (abs(a) < hx - 1e-6 and abs(c) / hz >= abs(a) / hx):
            ra = max(-rx, min(rx, a))
        else:
            ra = rx if a > 0 else -rx
        return (ra, yr, 0.0)
    top_v = []
    top_f = []
    for i in range(npts):
        p, q = pts[i], pts[(i + 1) % npts]
        rp, rq = ridge_of(p), ridge_of(q)
        base = len(top_v)
        if abs(rp[0] - rq[0]) < 1e-6:
            top_v += [p, q, rp]
            top_f.append((base, base + 1, base + 2))
        else:
            top_v += [p, q, rq, rp]
            top_f.append((base, base + 1, base + 2, base + 3))
    # concave sag: lower interior points (ridge excluded) is implicit in curved eaves; keep planar faces
    geo.mesh_local("M_Map_Giwa", F, [(a, b, c) for (a, b, c) in top_v], [f[::-1] for f in top_f])
    # underside (offset down) and eave band
    under = [(a, b - thick, c) for (a, b, c) in top_v]
    geo.mesh_local(soffit, F, under, [f for f in top_f])
    band_v, band_f = [], []
    for i in range(npts):
        p, q = pts[i], pts[(i + 1) % npts]
        base = len(band_v)
        band_v += [p, q, (q[0], q[1] - thick, q[2]), (p[0], p[1] - thick, p[2])]
        band_f.append((base, base + 1, base + 2, base + 3))
    geo.mesh_local(edge, F, band_v, band_f)
    # ridge cap
    geo.fbox(ridge_mat, F, -rx - 0.25, rx + 0.25, yr - 0.05, yr + 0.32, -0.2, 0.2)
    for sgn in (-1, 1):
        geo.fbox(ridge_mat, F, sgn * (rx + 0.1) - 0.2, sgn * (rx + 0.1) + 0.2, yr - 0.05, yr + 0.55, -0.2, 0.2)


def roof_hull(geo, cx, cz, y0, L_, D_, rise, oh=1.0, lift=0.45, thick=0.28, along="x", surf="Concrete"):
    """Convex collision for a giwa roof (eave rectangle -> ridge); blocks bullets like the visual roof."""
    if along == "z":
        L_, D_ = D_, L_
    hx, hz = L_ / 2 + oh, D_ / 2 + oh
    rx = max(0.0, L_ / 2 - D_ / 2)
    yr = y0 + rise
    pts = []
    for sx_ in (-1, 1):
        for sz_ in (-1, 1):
            a, c = sx_ * hx, sz_ * hz
            if along == "z":
                a, c = c, a
            pts.append((cx + a, y0 - thick, cz + c))
            pts.append((cx + a, y0 + lift, cz + c))
    for sx_ in (-1, 1):
        a, c = sx_ * rx, 0.0
        if along == "z":
            a, c = c, a
        pts.append((cx + a, yr + 0.3, cz + c))
    geo.col_hull(surf, pts)


def prop_pavilion(geo, x, z, fy, sx, sy, sz):
    """Hanok jeongja: stone plinth, red columns, lattice paper screens, curved giwa roof."""
    pl = 0.6
    geo.box("M_Map_Stone", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + pl, z + sz / 2)
    geo.box("M_Map_WoodDark", x - sx / 2 + 0.1, fy + pl, z - sz / 2 + 0.1, x + sx / 2 - 0.1, fy + pl + 0.12, z + sz / 2 - 0.1)
    top = fy + 3.0
    cols_x = [x - sx / 2 + 0.18, x, x + sx / 2 - 0.18]
    cols_z = [z - sz / 2 + 0.18, z + sz / 2 - 0.18]
    for cx_ in cols_x:
        for cz_ in cols_z:
            geo.box("M_Map_HanokRed", cx_ - 0.15, fy + pl, cz_ - 0.15, cx_ + 0.15, top, cz_ + 0.15)
            geo.box("M_Map_Stone", cx_ - 0.22, fy + pl, cz_ - 0.22, cx_ + 0.22, fy + pl + 0.2, cz_ + 0.22)
    for cz_ in cols_z:
        geo.box("M_Map_Dancheong", x - sx / 2, top - 0.35, cz_ - 0.14, x + sx / 2, top, cz_ + 0.14)
    for cx_ in (cols_x[0], cols_x[-1]):
        geo.box("M_Map_Dancheong", cx_ - 0.14, top - 0.35, z - sz / 2, cx_ + 0.14, top, z + sz / 2)
    # lattice screens between columns (flush with plinth edge)
    def screen(F, a0, a1):
        geo.fquad("M_Map_Paper", F, a0, a1, pl + 0.15, 2.55, 0.02)
        geo.fbox("M_Map_WoodDark", F, a0, a1, pl + 0.12, pl + 0.22, 0.0, 0.06)
        geo.fbox("M_Map_WoodDark", F, a0, a1, 2.5, 2.62, 0.0, 0.06)
        nn = max(2, int((a1 - a0) / 0.28))
        for k in range(1, nn):
            aa = a0 + (a1 - a0) * k / nn
            geo.fbox("M_Map_WoodDark", F, aa - 0.02, aa + 0.02, pl + 0.2, 2.52, 0.0, 0.045)
        for bb in np.arange(pl + 0.5, 2.5, 0.36):
            geo.fbox("M_Map_WoodDark", F, a0, a1, bb - 0.02, bb + 0.02, 0.0, 0.045)
    for (px, pz, n) in ((x, z - sz / 2, (0.0, -1.0)), (x, z + sz / 2, (0.0, 1.0)), (x - sx / 2, z, (-1.0, 0.0)),
                        (x + sx / 2, z, (1.0, 0.0))):
        span = sx if n[1] != 0 else sz
        F = M.facade_frame(px, fy, pz, n)
        F = M.Frame(F.world_u(-span / 2, 0, 0), F.U, F.V, F.N)
        screen(F, 0.33, span / 2 - 0.15)
        screen(F, span / 2 + 0.15, span - 0.33)
    giwa_roof(geo, x, z, top + 0.05, sx, sz, 2.3, oh=1.1, lift=0.5)
    roof_hull(geo, x, z, top + 0.05, sx, sz, 2.3, oh=1.1, lift=0.5)
    geo.col_box("Wood", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    geo.col_box("Clip", x - sx / 2 - 1.2, top - 0.1, z - sz / 2 - 1.2, x + sx / 2 + 1.2, fy + 20.0, z + sz / 2 + 1.2)
    geo.col_box("Clip", x - sx / 2, fy + sy, z - sz / 2, x + sx / 2, top, z + sz / 2)


def prop_gardenwall(geo, x, z, fy, sx, sy, sz):
    along_x = sx >= sz
    geo.box("M_Map_Stone", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + 0.8, z + sz / 2)
    geo.box("M_Map_HanokWall", x - sx / 2 + 0.03, fy + 0.8, z - sz / 2 + 0.03, x + sx / 2 - 0.03, fy + sy - 0.35,
            z + sz / 2 - 0.03)
    # decorative tile band
    geo.box("M_Map_Giwa", x - sx / 2 + 0.02, fy + 1.6, z - sz / 2 - 0.005, x + sx / 2 - 0.02, fy + 1.72, z + sz / 2 + 0.005)
    if along_x:
        giwa_roof(geo, x, z, fy + sy - 0.4, sx - 0.1, sz - 0.2, 0.45, oh=0.3, lift=0.12, thick=0.14, n=4)
    else:
        giwa_roof(geo, x, z, fy + sy - 0.4, sx - 0.2, sz - 0.1, 0.45, oh=0.3, lift=0.12, thick=0.14, n=4, along="z")
    geo.col_box("Concrete", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    geo.col_box("Clip", x - sx / 2 - 0.4, fy + sy, z - sz / 2 - 0.4, x + sx / 2 + 0.4, fy + 15.0, z + sz / 2 + 0.4)


def prop_pillar(geo, x, z, fy, sx, sy, sz):
    geo.box("M_Map_Concrete", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    for k in range(4):
        y0 = fy + 0.15 + k * 0.3
        geo.box("M_Map_Hazard" if k % 2 == 0 else "M_Map_TrimDark", x - sx / 2 - 0.01, y0, z - sz / 2 - 0.01,
                x + sx / 2 + 0.01, y0 + 0.3, z + sz / 2 + 0.01)
    geo.col_box("Concrete", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)


def prop_generator(geo, x, z, fy, sx, sy, sz):
    F = pframe(x, fy, z, 90.0 if sz > sx else 0.0)
    w, d = (sx, sz) if sx >= sz else (sz, sx)
    geo.fbox("M_Map_ConcreteDark", F, -w / 2, w / 2, 0.0, 0.2, -d / 2, d / 2)
    geo.fbox("M_Map_Generator", F, -w / 2 + 0.05, w / 2 - 0.05, 0.2, sy - 0.15, -d / 2 + 0.05, d / 2 - 0.05)
    geo.fbox("M_Map_Generator", F, -w / 2, w / 2, sy - 0.15, sy, -d / 2, d / 2)
    for side in (-1, 1):
        for k in range(6):
            bb = 0.7 + k * 0.18
            geo.fbox("M_Map_MetalDark", F, -w / 2 + 0.3, -0.1, bb, bb + 0.07, side * d / 2 - 0.02, side * d / 2 + 0.02)
        geo.fbox("M_Map_Hazard", F, 0.15, 0.65, 1.2, 1.7, side * d / 2 - 0.015, side * d / 2 + 0.015)
    geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)


def prop_kiosk(geo, x, z, fy, sx, sy, sz):
    """Subway entrance (Hanseong station): granite base, glass walls, canopy roof, magenta signage."""
    x0, x1, z0, z1 = x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2
    geo.box("M_Map_Stone", x0, fy, z0, x1, fy + 1.0, z1)
    # glass walls on all sides with mullions
    for (px, pz, n, span) in ((x, z0, (0.0, -1.0), sx), (x, z1, (0.0, 1.0), sx), (x0, z, (-1.0, 0.0), sz),
                              (x1, z, (1.0, 0.0), sz)):
        F = M.facade_frame(px, fy, pz, n)
        F = M.Frame(F.world_u(-span / 2, 0, 0), F.U, F.V, F.N)
        geo.fquad("M_Map_GlassClear", F, 0.05, span - 0.05, 1.0, sy - 0.25, -0.02)
        m = max(2, int(span / 1.4))
        for k in range(m + 1):
            aa = 0.05 + (span - 0.1) * k / m
            geo.fbox("M_Map_MetalDark", F, aa - 0.05, aa + 0.05, 1.0, sy - 0.2, -0.03, 0.03)
        geo.fbox("M_Map_MetalDark", F, 0.0, span, sy - 0.25, sy, -0.03, 0.04)
    # interior: stairs going down (visible through glass) + lit ceiling
    for k in range(8):
        geo.box("M_Map_Stone", x0 + 1.0 + k * 0.9, fy + 0.95 - k * 0.12, z0 + 0.8, x0 + 1.9 + k * 0.9, fy + 1.0 - k * 0.12 + 0.02,
                z1 - 0.8)
    geo.box("M_Map_ShopCool", x0 + 0.3, fy + sy - 0.45, z0 + 0.3, x1 - 0.3, fy + sy - 0.3, z1 - 0.3)
    # canopy roof
    geo.box("M_Map_MetalDark", x0 - 0.4, fy + sy, z0 - 0.4, x1 + 0.4, fy + sy + 0.35, z1 + 0.4)
    geo.box("M_Map_Glass", x0 - 0.2, fy + sy + 0.35, z0 - 0.2, x1 + 0.2, fy + sy + 0.5, z1 + 0.2)
    # magenta fascia + signs on both long sides
    for (pz, n) in ((z0 - 0.4, (0.0, -1.0)), (z1 + 0.4, (0.0, 1.0))):
        F = M.facade_frame(x, fy + sy, pz, n)
        geo.fbox("M_Map_NeonMagenta", F, -sx / 2 - 0.4, sx / 2 + 0.4, 0.02, 0.06, 0.0, 0.03)
        geo.fbox("M_Map_SignBoard", F, -2.6, 2.6, 0.45, 1.35, -0.1, 0.1)
        sign_text(geo, F, "한성역", -0.5, 0.9, 0.1, 0.62, "M_Map_NeonMagenta", maxw=3.2)
        geo.fcyl("M_Map_SignGreen", F, 1.95, 0.9, 0.1, 0.16, 0.36, seg=16)
        sign_text(geo, F, "2", 1.95, 0.9, 0.16, 0.45, "M_Map_PaintText")
    for (px, n) in ((x0 - 0.4, (-1.0, 0.0)), (x1 + 0.4, (1.0, 0.0))):
        F = M.facade_frame(px, fy + sy, z, n)
        geo.fbox("M_Map_SignBoard", F, -1.6, 1.6, 0.45, 1.2, -0.1, 0.1)
        sign_text(geo, F, "지하철", 0.0, 0.83, 0.1, 0.45, "M_Map_NeonWhite", maxw=2.8)
    geo.col_box("Concrete", x0, fy, z0, x1, fy + sy, z1)
    geo.col_box("Metal", x0 - 0.4, fy + sy, z0 - 0.4, x1 + 0.4, fy + sy + 0.5, z1 + 0.4)
    geo.col_box("Clip", x0 - 0.45, fy + sy + 0.5, z0 - 0.45, x1 + 0.45, fy + 15.0, z1 + 0.45)


def prop_bus(geo, x, z, fy, sx, sy, sz):
    along_x = sx >= sz
    L_, W_ = (sx, sz) if along_x else (sz, sx)
    F = pframe(x, fy, z, 90.0 if along_x else 0.0)
    c0, c1 = -L_ / 2, L_ / 2
    geo.fbox("M_Map_BusGreen", F, -W_ / 2, W_ / 2, 0.35, 1.25, c0 + 0.05, c1 - 0.05)
    geo.fbox("M_Map_Glass", F, -W_ / 2 + 0.02, W_ / 2 - 0.02, 1.25, 2.45, c0 + 0.1, c1 - 0.1)
    for k in range(9):
        cc = c0 + 0.6 + k * (L_ - 1.2) / 8
        geo.fbox("M_Map_BusGreen", F, -W_ / 2 - 0.005, W_ / 2 + 0.005, 1.25, 2.45, cc - 0.06, cc + 0.06)
    geo.fbox("M_Map_White", F, -W_ / 2, W_ / 2, 2.45, sy - 0.1, c0 + 0.05, c1 - 0.05)
    geo.fbox("M_Map_White", F, -W_ / 2 + 0.2, W_ / 2 - 0.2, sy - 0.1, sy, c0 + 1.0, c1 - 2.0)
    geo.fbox("M_Map_BusGreen", F, -W_ / 2 - 0.01, W_ / 2 + 0.01, 1.15, 1.3, c0 + 0.05, c1 - 0.05)
    for sa in (-1, 1):
        geo.fbox("M_Map_Headlight", F, sa * (W_ / 2 - 0.35) - 0.2, sa * (W_ / 2 - 0.35) + 0.2, 0.6, 0.8, c1 - 0.06, c1 - 0.02)
    Fs = M.Frame(F.world_u(0, 0, c1), F.U, F.V, F.N)
    geo.fbox("M_Map_SignBoard", Fs, -0.8, 0.8, 2.5, 2.9, -0.04, 0.0)
    Ft = M.facade_frame(*F.world_u(0.0, 0.0, c1), (F.N[0], F.N[2]))
    sign_text(geo, Ft, "7016", 0.0, 2.7, 0.0, 0.26, "M_Map_NeonAmber")
    for cw in (c1 - 2.1, c0 + 2.3):
        for sa in (-1, 1):
            wheel(geo, F, sa * (W_ / 2 - 0.25), 0.5, cw, 0.5, 0.3)
    geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    geo.col_box("Clip", x - sx / 2, fy + sy, z - sz / 2, x + sx / 2, fy + sy + 12.0, z + sz / 2)


def prop_shelter(geo, x, z, fy, sx, sy, sz):
    """Bus shelter + newsstand block (sight blocker in front of the attacker spawn exit)."""
    x0, x1, z0, z1 = x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2
    kx = x0 + 2.6
    geo.box("M_Map_Newsstand", x0, fy, z0, kx, fy + sy - 0.2, z1)
    geo.box("M_Map_ShopWarm", x0 + 0.2, fy + 0.9, z0 - 0.01, kx - 0.2, fy + 1.9, z0 + 0.02)
    geo.box("M_Map_ShopWarm", x0 + 0.2, fy + 0.9, z1 - 0.02, kx - 0.2, fy + 1.9, z1 + 0.01)
    # ad light boxes (back wall of shelter) + glass
    geo.box("M_Map_SignLight", kx, fy + 0.1, z - 0.12, x1, fy + sy - 0.3, z + 0.12)
    geo.box("M_Map_MetalDark", kx, fy, z - 0.18, x1, fy + 0.1, z + 0.18)
    for px in (kx + 0.05, x1 - 0.05):
        geo.box("M_Map_MetalDark", px - 0.05, fy, z0, px + 0.05, fy + sy, z1)
    geo.box("M_Map_MetalDark", x0 - 0.1, fy + sy - 0.2, z0 - 0.3, x1 + 0.1, fy + sy, z1 + 0.3)
    geo.box("M_Map_NeonAmber", x0 - 0.1, fy + sy - 0.24, z0 - 0.31, x1 + 0.1, fy + sy - 0.2, z0 - 0.28)
    F = M.facade_frame(x + 1.3, fy, z0, (0.0, -1.0))
    geo.fbox("M_Map_BusGreen", F, -1.0, 1.0, sy - 0.05, sy + 0.45, -0.3, -0.15)
    sign_text(geo, F, "버스", 0.0, sy + 0.2, -0.15, 0.3, "M_Map_PaintText")
    geo.col_box("Metal", x0, fy, z0, x1, fy + sy, z1)
    geo.col_box("Clip", x0 - 0.1, fy + sy, z0 - 0.3, x1 + 0.1, fy + 12.0, z1 + 0.3)


def prop_foodtruck(geo, x, z, fy, sx, sy, sz, color="M_Map_AwningYellow", facing_n=True):
    along_x = sx >= sz
    L_, W_ = (sx, sz) if along_x else (sz, sx)
    F = pframe(x, fy, z, 90.0 if along_x else 0.0)
    geo.fbox("M_Map_MetalDark", F, -W_ / 2 + 0.1, W_ / 2 - 0.1, 0.3, 0.55, -L_ / 2 + 0.2, L_ / 2 - 0.2)
    geo.fbox(color, F, -W_ / 2, W_ / 2, 0.55, sy - 0.05, -L_ / 2, L_ / 2 - 1.3)
    geo.fbox("M_Map_White", F, -W_ / 2 + 0.05, W_ / 2 - 0.05, 0.55, 1.9, L_ / 2 - 1.3, L_ / 2)
    geo.fbox("M_Map_Glass", F, -W_ / 2 + 0.1, W_ / 2 - 0.1, 1.2, 1.8, L_ / 2 - 0.05, L_ / 2 + 0.01)
    geo.fbox("M_Map_White", F, -W_ / 2, W_ / 2, sy - 0.1, sy, -L_ / 2, L_ / 2 - 1.3)
    for sa in (-1, 1):
        geo.fbox("M_Map_ShopWarm", F, sa * W_ / 2 - 0.02, sa * W_ / 2 + 0.02, 1.2, 2.1, -L_ / 2 + 0.4, L_ / 2 - 1.7)
    for cw in (L_ / 2 - 0.8, -L_ / 2 + 0.9):
        for sa in (-1, 1):
            wheel(geo, F, sa * (W_ / 2 - 0.2), 0.34, cw, 0.34, 0.24)
    geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)
    geo.col_box("Clip", x - sx / 2, fy + sy, z - sz / 2, x + sx / 2, fy + sy + 12.0, z + sz / 2)


def prop_scooter(geo, x, z, fy, sx, sy, sz):
    """Korean delivery scooter with a rear box."""
    along_z = sz >= sx
    F = pframe(x, fy, z, 0.0 if along_z else 90.0)
    L_ = max(sx, sz)
    for cw in (L_ / 2 - 0.3, -L_ / 2 + 0.3):
        wheel(geo, F, 0.0, 0.28, cw, 0.28, 0.12)
    geo.fbox("M_Map_White", F, -0.16, 0.16, 0.35, 0.62, -0.45, 0.55)
    geo.fbox("M_Map_AwningRed", F, -0.2, 0.2, 0.3, 0.95, 0.35, 0.62)
    geo.fbox("M_Map_Rubber", F, -0.14, 0.14, 0.62, 0.72, -0.35, 0.2)
    geo.fbox("M_Map_MetalDark", F, -0.03, 0.03, 0.72, 1.05, 0.55, 0.62)
    geo.fbox("M_Map_MetalDark", F, -0.32, 0.32, 1.02, 1.07, 0.53, 0.6)
    geo.fbox("M_Map_DeliveryBox", F, -0.26, 0.26, 0.62, sy, -L_ / 2 + 0.05, -0.2)
    geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)


def prop_shelf(geo, x, z, fy, sx, sy, sz):
    geo.box("M_Map_White", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + 0.12, z + sz / 2)
    geo.box("M_Map_White", x - 0.04, fy, z - sz / 2, x + 0.04, fy + sy, z + sz / 2)
    for (a0, a1) in ((x - sx / 2, x - 0.04), (x + 0.04, x + sx / 2)):
        for k in range(4):
            yy = fy + 0.15 + k * 0.4
            geo.box("M_Map_White", a0, yy, z - sz / 2, a1, yy + 0.03, z + sz / 2)
        geo.box("M_Map_ShopWarm", a0 + 0.02, fy + 0.15, z - sz / 2 + 0.05, a1 - 0.02, fy + sy - 0.1, z + sz / 2 - 0.05)
    geo.col_box("Metal", x - sx / 2, fy, z - sz / 2, x + sx / 2, fy + sy, z + sz / 2)


def build_cover(W, geo, rng):
    for idx, c in enumerate(L.COVER):
        cx, cz = c["c"]
        sx, sy, sz = c["s"]
        fy = W.y_at(cx, cz)
        k = c["k"]
        zone = zone_of(cx, cz)
        if k == "crate":
            kind = "wood" if zone in ("A", "M") else ("green" if sy >= 1.5 else "pallet")
            prop_crate(geo, cx, cz, fy, sx, sy, sz, c.get("kind", kind))
        elif k in ("container", "container2"):
            mats = c.get("mats", ["M_Map_ContainerBlue", "M_Map_ContainerRed"] if k == "container2" else ["M_Map_ContainerOrange"])
            prop_container(geo, cx, cz, fy, sx, sy, sz, mats, stacked=(k == "container2"))
        elif k == "stall":
            prop_stall(geo, cx, cz, fy, sx, sy, sz, c.get("awning", "M_Map_AwningRed"))
        elif k == "truck":
            prop_truck(geo, cx, cz, fy, sx, sy, sz, c.get("facing", 180.0))
        elif k == "planter":
            prop_planter(geo, cx, cz, fy, sx, sy, sz, c.get("tree", True), seed=idx)
        elif k == "kiosk":
            prop_kiosk(geo, cx, cz, fy, sx, sy, sz)
        elif k == "pavilion":
            prop_pavilion(geo, cx, cz, fy, sx, sy, sz)
        elif k == "wall":
            prop_gardenwall(geo, cx, cz, fy, sx, sy, sz)
        elif k == "pillar":
            prop_pillar(geo, cx, cz, fy, sx, sy, sz)
        elif k == "generator":
            prop_generator(geo, cx, cz, fy, sx, sy, sz)
        elif k == "bus":
            prop_bus(geo, cx, cz, fy, sx, sy, sz)
        elif k == "newsstand":
            prop_shelter(geo, cx, cz, fy, sx, sy, sz)
        elif k == "foodtruck":
            prop_foodtruck(geo, cx, cz, fy, sx, sy, sz, c.get("color", "M_Map_AwningYellow"))
        elif k == "shelf":
            prop_shelf(geo, cx, cz, fy, sx, sy, sz)
        elif k == "scooter":
            prop_scooter(geo, cx, cz, fy, sx, sy, sz)
        else:
            geo.box("M_Map_Wood", cx - sx / 2, fy, cz - sz / 2, cx + sx / 2, fy + sy, cz + sz / 2)
            geo.col_box("Wood", cx - sx / 2, fy, cz - sz / 2, cx + sx / 2, fy + sy, cz + sz / 2)
    log(f"cover props: {len(L.COVER)}")


def make_prop_materials():
    mdef("M_Map_CrateGreen", "#5E7A58", metallic=0.3, rough=0.6, tex="Metal", uv=0.5, bevel=0.015)
    mdef("M_Map_Cardboard", "#C49A6A", rough=0.9, bevel=0.01)
    mdef("M_Map_Film", "#DCE2E6", rough=0.25, bevel=0.01)
    mdef("M_Map_Plastic", "#3E78C8", rough=0.5, bevel=0.01)
    mdef("M_Map_ContainerBlue", "#3A6898", metallic=0.3, rough=0.55, tex="Corrugated", uv=0.5, bevel=0.02)
    mdef("M_Map_ContainerRed", "#B24C3C", metallic=0.3, rough=0.55, tex="Corrugated", uv=0.5, bevel=0.02)
    mdef("M_Map_ContainerOrange", "#D27C36", metallic=0.3, rough=0.55, tex="Corrugated", uv=0.5, bevel=0.02)
    mdef("M_Map_TruckBlue", "#3E6DBA", metallic=0.3, rough=0.4, bevel=0.03)
    mdef("M_Map_BusGreen", "#3DA15F", metallic=0.2, rough=0.4, bevel=0.03)
    mdef("M_Map_White", "#EDEDEA", rough=0.5, bevel=0.015)
    mdef("M_Map_Rubber", "#232528", rough=0.8, smooth=True)
    mdef("M_Map_Chrome", "#C9CDD2", metallic=0.9, rough=0.25)
    mdef("M_Map_Headlight", "#FFF6DC", emission="#FFF2D0", strength=3.0)
    mdef("M_Map_Tarp", "#3A6AA8", rough=0.7, bevel=0.03)
    mdef("M_Map_Soil", "#5A4636", rough=1.0)
    mdef("M_Map_Bark", "#5B4637", rough=0.9, smooth=True)
    mdef("M_Map_Foliage", "#5F8C3F", rough=0.85)
    mdef("M_Map_Foliage2", "#7BA24C", rough=0.85)
    mdef("M_Map_Pine", "#3F6A48", rough=0.85)
    mdef("M_Map_Generator", "#8C969E", metallic=0.4, rough=0.5, tex="Metal", uv=0.5, bevel=0.02)
    mdef("M_Map_Newsstand", "#2F7A56", rough=0.5, bevel=0.02)
    mdef("M_Map_DeliveryBox", "#E8E4DA", rough=0.5, bevel=0.02)


# ============================================================================= signage & street dressing
def nearest_facade(x, z, max_d=8.0, min_len=1.6, zone=None, need_open=True, face=None):
    best, bt, bd = None, 0.0, 1e9
    for fc in FACADES:
        if fc["Ls"] < min_len:
            continue
        if face is not None and (abs(fc["n"][0] - face[0]) > 0.1 or abs(fc["n"][1] - face[1]) > 0.1):
            continue
        o = fc["F"].world_u(0, 0, 0)
        U = fc["F"].U
        t = (x - o[0]) * U[0] + (z - o[2]) * U[2]
        t = min(max(t, 0.5), fc["Ls"] - 0.5)
        px, pz = o[0] + U[0] * t, o[2] + U[2] * t
        d = math.hypot(px - x, pz - z)
        if d < bd:
            best, bt, bd = fc, t, d
    if best is None or bd > max_d:
        return None, 0.0
    return best, bt


def blade_sign(geo, fc, t, txt, neon, board="M_Map_SignBoard", y=None, h=None, out=0.8):
    """Vertical projecting sign (text stacked vertically on both faces)."""
    F = fc["F"]
    Hs = fc["top"] - fc["hb"]
    n = len(txt)
    h = h or min(0.95 * n + 0.5, Hs - 4.2)
    if h < 1.2:
        return
    y = y if y is not None else 3.7
    thick = 0.2
    geo.fbox(board, F, t - thick / 2, t + thick / 2, y, y + h, 0.25, 0.25 + out)
    geo.fbox("M_Map_TrimDark", F, t - thick / 2 - 0.02, t + thick / 2 + 0.02, y - 0.05, y + 0.02, 0.2, 0.3 + out)
    geo.fbox("M_Map_TrimDark", F, t - thick / 2 - 0.02, t + thick / 2 + 0.02, y + h - 0.02, y + h + 0.05, 0.2, 0.3 + out)
    geo.fbox("M_Map_TrimDark", F, t - 0.04, t + 0.04, y + 0.2, y + 0.3, 0.0, 0.25)
    geo.fbox("M_Map_TrimDark", F, t - 0.04, t + 0.04, y + h - 0.3, y + h - 0.2, 0.0, 0.25)
    geo.fbox(neon, F, t - thick / 2 - 0.012, t + thick / 2 + 0.012, y + 0.05, y + 0.09, 0.28, 0.22 + out)
    size = min(0.62, (h - 0.3) / (n * 1.05))
    for sgn in (-1, 1):
        wx, wy, wz = F.world_u(t + sgn * thick / 2, y + h / 2, 0.25 + out / 2)
        Fs = M.facade_frame(wx, wy, wz, (F.U[0] * sgn, F.U[2] * sgn))
        sign_text(geo, Fs, txt, 0.0, 0.0, 0.0, size, neon, vertical=True, maxw=out - 0.14)
    cx, cy, cz = F.world_u(t, fc["hb"] + y + h / 2, 0.25 + out / 2)
    LIGHTS.append((cx, cy, cz, neon, 2.5, 7.0))


def wall_panel_sign(geo, fc, t, txt, text_mat, board, y, w, h, size, depth=0.14):
    F = fc["F"]
    geo.fbox(board, F, t - w / 2, t + w / 2, y, y + h, 0.0, depth)
    sign_text(geo, F, txt, t, y + h / 2, depth, size, text_mat, maxw=w - 0.4)


def painted_callout(geo, fc, t, letter, color, y=1.2, size=2.2, arrow=None):
    """Valorant-style painted site marker: coloured square with a dark letter (+ optional arrow)."""
    F = fc["F"]
    geo.fquad(color, F, t - size / 2, t + size / 2, y, y + size, 0.012)
    geo.fquad("M_Map_SignBoard", F, t - size / 2 + 0.08, t + size / 2 - 0.08, y + 0.08, y + size - 0.08, 0.016)
    sign_text(geo, F, letter, t, y + size / 2, 0.016, size * 0.62, color, depth=0.01)
    if arrow:
        ax = t + size / 2 + 0.25
        pts = [(0.0, 0.25), (0.7, 0.25), (0.7, 0.5), (1.2, 0.0), (0.7, -0.5), (0.7, -0.25), (0.0, -0.25)]
        if arrow == "left":
            ax = t - size / 2 - 0.25
            pts = [(-x_, y_) for (x_, y_) in pts][::-1]
        elif arrow == "up":
            pts = [(y_, x_) for (x_, y_) in pts][::-1]
            ax = t + size / 2 + 0.6
        yc = y + size / 2
        Fp = M.Frame(F.world_u(ax, yc, 0.012), F.U, F.V, F.N)
        geo.fprism(color, Fp, pts, 0.0, 0.01)


def wall_lamp(geo, fc, t, y=4.3, color="M_Map_LampHead"):
    F = fc["F"]
    geo.fbox("M_Map_MetalDark", F, t - 0.08, t + 0.08, y - 0.25, y + 0.1, 0.0, 0.06)
    geo.fbox("M_Map_MetalDark", F, t - 0.03, t + 0.03, y, y + 0.06, 0.0, 0.8)
    geo.fbox("M_Map_MetalDark", F, t - 0.18, t + 0.18, y - 0.1, y + 0.02, 0.62, 0.98)
    geo.fbox(color, F, t - 0.15, t + 0.15, y - 0.13, y - 0.1, 0.65, 0.95)
    wx, wy, wz = F.world_u(t, y - 0.3, 0.8)
    return (wx, fc["hb"] + y - 0.3, wz)


def cable(geo, p0, p1, sag=0.5, r=0.025, segs=10, mat="M_Map_Cable"):
    """Sagging overhead cable between two Unity points (thin square tube)."""
    pts = []
    for k in range(segs + 1):
        t = k / segs
        pts.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t - sag * 4 * t * (1 - t),
                    p0[2] + (p1[2] - p0[2]) * t))
    for a, b in zip(pts[:-1], pts[1:]):
        d = (b[0] - a[0], b[1] - a[1], b[2] - a[2])
        ln = math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2)
        U = (d[0] / ln, d[1] / ln, d[2] / ln)
        side = M._norm(M._cross(U, (0, 1, 0))) if abs(U[1]) < 0.99 else (1, 0, 0)
        up = M._cross(side, U)
        F = M.Frame(a, U, up, side)
        geo.fbox(mat, F, 0.0, ln, -r, r, -r, r)


def utility_pole(geo, x, z, fy, h=9.0):
    geo.cyl("M_Map_PoleConcrete", x, fy, z, 0.17, h, seg=10, r2=0.12)
    geo.box("M_Map_MetalDark", x - 0.9, fy + h - 1.0, z - 0.06, x + 0.9, fy + h - 0.85, z + 0.06)
    geo.box("M_Map_MetalDark", x - 0.06, fy + h - 1.8, z - 0.7, x + 0.06, fy + h - 1.65, z + 0.7)
    geo.cyl("M_Map_Metal", x + 0.3, fy + h - 3.2, z + 0.25, 0.22, 0.8, seg=10)
    geo.cyl("M_Map_Metal", x - 0.3, fy + h - 3.2, z - 0.25, 0.22, 0.8, seg=10)
    geo.col_box("Concrete", x - 0.2, fy, z - 0.2, x + 0.2, fy + h, z + 0.2)
    return (x, fy + h - 0.9, z)


def vending(geo, x, z, fy, yaw, color="M_Map_VendRed"):
    F = pframe(x, fy, z, yaw)
    geo.fbox(color, F, -0.46, 0.46, 0.0, 1.9, -0.4, 0.4)
    geo.fbox("M_Map_VendPanel", F, -0.38, 0.2, 0.75, 1.75, 0.4, 0.42)
    geo.fbox("M_Map_TrimDark", F, 0.24, 0.4, 0.9, 1.4, 0.4, 0.43)
    geo.fbox("M_Map_TrimDark", F, -0.38, 0.38, 0.15, 0.4, 0.4, 0.43)
    wx, _, wz = F.world_u(0, 0, 0)
    # collision: axis aligned box of the rotated footprint
    ext = [F.world_u(a, 0, c) for a in (-0.46, 0.46) for c in (-0.4, 0.4)]
    geo.col_box("Metal", min(p[0] for p in ext), fy, min(p[2] for p in ext), max(p[0] for p in ext), fy + 1.9,
                max(p[2] for p in ext))


def bench(geo, x, z, fy, yaw):
    F = pframe(x, fy, z, yaw)
    for a in (-0.75, 0.75):
        geo.fbox("M_Map_MetalDark", F, a - 0.05, a + 0.05, 0.0, 0.45, -0.22, 0.22)
    geo.fbox("M_Map_Wood", F, -0.9, 0.9, 0.42, 0.48, -0.24, 0.24)
    geo.fbox("M_Map_Wood", F, -0.9, 0.9, 0.5, 0.85, -0.26, -0.2)
    ext = [F.world_u(a, 0, c) for a in (-0.9, 0.9) for c in (-0.26, 0.24)]
    geo.col_box("Wood", min(p[0] for p in ext), fy, min(p[2] for p in ext), max(p[0] for p in ext), fy + 0.5,
                max(p[2] for p in ext))


def stone_lantern(geo, x, z, fy):
    geo.box("M_Map_Stone", x - 0.35, fy, z - 0.35, x + 0.35, fy + 0.25, z + 0.35)
    geo.cyl("M_Map_Stone", x, fy + 0.25, z, 0.12, 0.8, seg=8)
    geo.box("M_Map_Stone", x - 0.3, fy + 1.05, z - 0.3, x + 0.3, fy + 1.15, z + 0.3)
    geo.box("M_Map_Paper", x - 0.2, fy + 1.15, z - 0.2, x + 0.2, fy + 1.5, z + 0.2)
    geo.cyl("M_Map_Stone", x, fy + 1.5, z, 0.42, 0.22, seg=8, r2=0.1)
    geo.col_box("Concrete", x - 0.35, fy, z - 0.35, x + 0.35, fy + 1.7, z + 0.35)


def billboard(geo, x, z, y0, yaw, w, h, txt, sub, mat, text_mat="M_Map_NeonWhite"):
    """Rooftop LED billboard on a steel frame."""
    F = pframe(x, y0, z, yaw)
    for a in (-w / 2 + 0.5, w / 2 - 0.5):
        geo.fbox("M_Map_MetalDark", F, a - 0.12, a + 0.12, 0.0, h + 1.2, -0.5, -0.26)
        geo.fbox("M_Map_MetalDark", F, a - 0.08, a + 0.08, 0.0, 1.3, -1.8, -0.4)
    geo.fbox("M_Map_MetalDark", F, -w / 2 - 0.2, w / 2 + 0.2, 1.0, h + 1.4, -0.26, 0.0)
    geo.fbox(mat, F, -w / 2, w / 2, 1.2, h + 1.2, 0.0, 0.04)
    # text needs a viewer-facing frame (prop frames have 'right' = the viewer's left)
    Ft = M.facade_frame(*F.world_u(0.0, 0.0, 0.0), (F.N[0], F.N[2]))
    sign_text(geo, Ft, txt, 0.0, 1.2 + h * 0.58, 0.04, h * 0.42, text_mat, maxw=w * 0.8)
    if sub:
        sign_text(geo, Ft, sub, 0.0, 1.2 + h * 0.18, 0.04, h * 0.14, text_mat, maxw=w * 0.7)


def hanok_hall(geo, lot):
    """Defender-spawn gatehouse on its mass lot (collision = lot box up to the eaves)."""
    x0, z0, x1, z1 = lot["r"]
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    fy = 0.0
    top = HANOK_EAVE
    geo.box("M_Map_Stone", x0 - 0.06, -3.0, z0 - 0.06, x1 + 0.06, fy + 0.9, z1 + 0.06)   # plinth proud of the lot box
    geo.box("M_Map_HanokWall", x0 + 0.05, fy + 0.9, z0 + 0.05, x1 - 0.05, top - 0.3, z1 - 0.05)
    # columns + lattice doors facing the yard (south + sides)
    for zz in (z0, z1):
        for xx in np.linspace(x0 + 0.1, x1 - 0.1, 4):
            geo.box("M_Map_HanokRed", xx - 0.16, fy + 0.9, zz - 0.16, xx + 0.16, top, zz + 0.16)
    for xx in (x0, x1):
        for zz in np.linspace(z0 + 0.1, z1 - 0.1, 4):
            geo.box("M_Map_HanokRed", xx - 0.16, fy + 0.9, zz - 0.16, xx + 0.16, top, zz + 0.16)
    geo.box("M_Map_Dancheong", x0 - 0.1, top - 0.45, z0 - 0.1, x1 + 0.1, top, z1 + 0.1)
    for (px, pz, n, span) in ((cx, z0, (0.0, -1.0), x1 - x0), (x0, cz, (-1.0, 0.0), z1 - z0), (x1, cz, (1.0, 0.0), z1 - z0)):
        F = M.facade_frame(px, fy, pz, n)
        m = 3
        for k in range(m):
            a0 = -span / 2 + 0.3 + k * (span - 0.6) / m + 0.15
            a1 = -span / 2 + 0.3 + (k + 1) * (span - 0.6) / m - 0.15
            geo.fquad("M_Map_Paper", F, a0, a1, 1.05, top - 0.55, 0.06)
            for q in range(1, 6):
                aa = a0 + (a1 - a0) * q / 6
                geo.fbox("M_Map_WoodDark", F, aa - 0.02, aa + 0.02, 1.05, top - 0.55, 0.0, 0.1)
            for bb in np.arange(1.35, top - 0.6, 0.4):
                geo.fbox("M_Map_WoodDark", F, a0, a1, bb - 0.02, bb + 0.02, 0.0, 0.1)
    giwa_roof(geo, cx, cz, top + 0.05, x1 - x0, z1 - z0, 3.0, oh=1.5, lift=0.6, n=8)
    roof_hull(geo, cx, cz, top + 0.05, x1 - x0, z1 - z0, 3.0, oh=1.5, lift=0.6)
    # name plaque (hyeonpan)
    F = M.facade_frame(cx, fy, z0 - 0.2, (0.0, -1.0))
    geo.fbox("M_Map_WoodDark", F, -1.1, 1.1, top + 0.15, top + 1.05, 0.0, 0.12)
    geo.fbox("M_Map_SignYellow", F, -1.18, 1.18, top + 0.1, top + 0.15, 0.0, 0.13)
    sign_text(geo, F, "한성", 0.0, top + 0.6, 0.12, 0.62, "M_Map_NeonAmber")
    geo.col_box("Clip", x0 - 1.6, top, z0 - 1.6, x1 + 1.6, 40.0, z1 + 1.6)
    LIGHTS.append((cx, top + 0.3, z0 - 1.0, "M_Map_NeonAmber", 2.0, 8.0))


def dress(W, geo, rng):
    """Hand-placed set pieces, signage, street furniture."""
    y = W.y_at
    # ---------------- attacker spawn: bus terminal canopy + sign
    geo.box("M_Map_MetalDark", -13.0, 4.4, -60.0, 13.0, 4.75, -54.4)
    geo.box("M_Map_BusGreen", -13.0, 4.45, -54.55, 13.0, 4.8, -54.35)
    for px in (-10.0, -7.0, 7.0, 10.0):
        geo.box("M_Map_MetalDark", px - 0.15, 0.0, -54.9, px + 0.15, 4.4, -54.6)
        geo.col_box("Metal", px - 0.15, 0.0, -54.9, px + 0.15, 4.4, -54.6)
    for px in np.arange(-11.5, 12.0, 3.0):
        geo.box("M_Map_NeonWhite", px - 0.6, 4.36, -57.3, px + 0.6, 4.4, -57.1)
    fc, t = nearest_facade(0.0, -60.0, face=(0.0, 1.0))
    if fc:
        wall_panel_sign(geo, fc, t, "한성 버스터미널", "M_Map_NeonWhite", "M_Map_BusGreen", 5.4, 11.0, 1.5, 1.0)
        LIGHTS.append((0.0, 6.0, -59.0, "M_Map_NeonWhite", 2.5, 10.0))
    # ---------------- A market gate over A Long
    for zz, txt in ((-17.5, "한성시장"),):
        geo.box("M_Map_MetalDark", -48.0, 5.0, zz - 0.15, -42.0, 5.25, zz + 0.15)
        F = M.facade_frame(-45.0, 0.0, zz - 0.2, (0.0, -1.0))
        geo.fbox("M_Map_SignRed", F, -2.7, 2.7, 5.25, 6.35, 0.0, 0.2)
        sign_text(geo, F, txt, 0.0, 5.8, 0.2, 0.7, "M_Map_NeonAmber", maxw=4.8)
        F2 = M.facade_frame(-45.0, 0.0, zz + 0.2, (0.0, 1.0))
        sign_text(geo, F2, txt, 0.0, 5.8, 0.0, 0.7, "M_Map_NeonAmber", maxw=4.8)
        LIGHTS.append((-45.0, 5.2, zz - 1.5, "M_Map_NeonAmber", 3.0, 9.0))
    # ---------------- site markers & callouts
    marks = [(-38.0, 12.0, (0.0, 1.0), "A", "M_Map_PaintAmber", None, 1.1, 2.4),
             (-24.0, 25.0, (-1.0, 0.0), "A", "M_Map_PaintAmber", None, 1.0, 2.0),
             (-33.0, -14.0, (0.0, -1.0), "A", "M_Map_PaintAmber", "left", 1.3, 1.1),
             (-48.0, 2.0, (1.0, 0.0), "A", "M_Map_PaintAmber", "up", 1.3, 1.1),
             (-17.5, 12.5, (-1.0, 0.0), "A", "M_Map_PaintAmber", "up", 1.3, 1.1),
             (-14.0, 2.5, (1.0, 0.0), "A", "M_Map_PaintAmber", "right", 1.2, 1.0),
             (38.0, 33.0, (0.0, -1.0), "B", "M_Map_PaintCyan", None, 1.1, 2.4),
             (26.0, 28.0, (1.0, 0.0), "B", "M_Map_PaintCyan", None, 1.0, 2.0),
             (47.0, -4.0, (-1.0, 0.0), "B", "M_Map_PaintCyan", "left", 1.3, 1.1),
             (24.0, 5.0, (-1.0, 0.0), "B", "M_Map_PaintCyan", "up", 1.3, 1.1),
             (14.0, -8.0, (-1.0, 0.0), "B", "M_Map_PaintCyan", "left", 1.0, 1.0),
             (-3.5, -26.0, (1.0, 0.0), "MID", "M_Map_PaintMagenta", "right", 1.2, 1.2)]
    placed_marks = []
    for (mx, mz, face, letter, col, arrow, yy, size) in marks:
        fc, t = nearest_facade(mx, mz, face=face, max_d=3.0)
        if fc:
            painted_callout(geo, fc, t, letter, col, y=yy, size=size, arrow=arrow)
            wx, _, wz = fc["F"].world_u(t, 0, 0)
            placed_marks.append(f"{letter}{'(' + arrow + ')' if arrow else ''}@({wx:.0f},{wz:.0f})")
        else:
            log(f"   callout {letter} near ({mx},{mz}) NOT placed")
    # garage interior wall (covered area -> not a registered facade): explicit wall frame
    Fg = M.facade_frame(33.0, 0.0, -10.0, (0.0, -1.0))
    painted_callout(geo, dict(F=Fg, hb=0.0), 0.0, "B", "M_Map_PaintCyan", y=1.3, size=1.1, arrow="right")
    placed_marks.append("B(right)@(33,-10)")
    log("   callouts: " + ", ".join(placed_marks))
    # ---------------- blade signs (landmark neon per area)
    blades = [(-27.5, 12.0, "치킨", "M_Map_NeonRed", "M_Map_SignBoard", (0.0, 1.0)),
              (-24.0, 28.0, "호프", "M_Map_NeonAmber", "M_Map_SignBoard"),
              (-42.0, -6.0, "분식", "M_Map_NeonAmber", "M_Map_SignRed"),
              (-29.0, -25.0, "만두", "M_Map_NeonWarm", "M_Map_SignBoard"),
              (-26.0, 18.0, "약국", "M_Map_NeonGreen", "M_Map_SignBoard"),
              (-14.0, -3.0, "노래방", "M_Map_NeonMagenta", "M_Map_SignBoard"),
              (14.0, 8.0, "카페", "M_Map_NeonMagenta", "M_Map_SignBoard"),
              (-7.0, -40.0, "24시", "M_Map_NeonWhite", "M_Map_SignBlue"),
              (24.0, 12.0, "PC방", "M_Map_NeonCyan", "M_Map_SignBoard"),
              (38.5, 16.5, "노래방", "M_Map_NeonCyan", "M_Map_SignBoard", (0.0, 1.0)),
              (36.0, -24.0, "세탁", "M_Map_NeonCyan", "M_Map_SignBlue"),
              (41.0, 4.0, "24시", "M_Map_NeonCyan", "M_Map_SignBoard"),
              (17.5, -40.0, "당구장", "M_Map_NeonWhite", "M_Map_SignBoard")]
    placed_blades = []
    for bl in blades:
        bx, bz, txt, neon, board = bl[:5]
        fc, t = nearest_facade(bx, bz, max_d=4.0, face=bl[5] if len(bl) > 5 else None)
        if fc and not fc["near_deck"] and fc["deck"] is None:
            blade_sign(geo, fc, t, txt, neon, board)
            placed_blades.append(txt)
        else:
            log(f"   blade sign '{txt}' skipped (no suitable facade near {bx},{bz})")
    log(f"   blade signs placed: {', '.join(placed_blades)}")
    # ---------------- wall lamps along streets / sites (warm)
    lamp_spots = [(-48, -10), (-42, 5), (-48, 20), (-30, -38), (-20, -44), (-37, -25), (-26, -18), (-41, 26),
                  (-24, 14), (-8, -42), (-10, -30), (3.5, -20), (-14, 6), (14, -3), (12, 18), (30, -38),
                  (18, -44), (37, -25), (47, 2), (40, -18), (26, 24), (45, 30), (-31, 40), (31, 40), (-18, 50),
                  (18, 50), (-13, -55), (13, -55), (-6, 34), (7.5, 26)]
    for (lx, lz) in lamp_spots:
        fc, t = nearest_facade(lx, lz, max_d=3.0)
        if fc and fc["deck"] is None:
            LIGHTS.append((*wall_lamp(geo, fc, t), "M_Map_LampHead", 2.0, 9.0))
    # ---------------- overhead cables across streets
    cable_runs = [((-48, -12), (-42, -12)), ((-48, -2), (-42, -3)), ((-48, 9), (-42, 8)), ((-48, 18), (-42, 19)),
                  ((-37, -26), (-29, -27)), ((-37, -18), (-29, -19)), ((-34, -36), (-26, -33)),
                  ((28, -26), (36, -25)), ((41, -2), (47, -1)), ((41, 6), (47, 7)), ((18, -26), (30, -36)),
                  ((17.5, 4), (24, 3)), ((17.5, 12), (24, 13)), ((-23, 14), (-19, 15)), ((-3.5, -20), (3.5, -19)),
                  ((-3.5, -28), (3.5, -29)), ((-31, 36), (-25.5, 37)), ((25.5, 38), (31, 37))]
    for (a, b) in cable_runs:
        ha = 5.8 + rng.uniform(0, 1.0)
        hb = 5.8 + rng.uniform(0, 1.0)
        for k in range(rng.randint(1, 3)):
            cable(geo, (a[0], ha + k * 0.25, a[1]), (b[0], hb + k * 0.22, b[1]), sag=0.45 + 0.1 * k)
    # string lights over A site (market)
    bulbs = []
    for (a, b) in (((-41, 17), (-24, 22)), ((-41, 23), (-24, 18)), ((-38, 12), (-33, 26))):
        p0 = (a[0], 5.2, a[1])
        p1 = (b[0], 5.0, b[1])
        cable(geo, p0, p1, sag=0.7, r=0.015)
        for k in range(1, 14):
            t = k / 14
            bx = p0[0] + (p1[0] - p0[0]) * t
            bz = p0[2] + (p1[2] - p0[2]) * t
            by = p0[1] + (p1[1] - p0[1]) * t - 0.7 * 4 * t * (1 - t)
            geo.box("M_Map_Bulb", bx - 0.06, by - 0.2, bz - 0.06, bx + 0.06, by - 0.08, bz + 0.06)
    LIGHTS.append((-32.5, 4.4, 20.0, "M_Map_NeonAmber", 2.5, 12.0))
    # utility poles (Seoul street icon) with cables to nearby facades
    for (px, pz) in ((-34.0, -43.8), (35.8, -43.8), (46.8, -8.5), (-47.8, -18.5)):
        top = utility_pole(geo, px, pz, y(px, pz))
        for (tx, tz) in ((px + 6, pz + 3), (px - 5, pz + 4), (px + 2, pz - 5)):
            fc, t = nearest_facade(tx, tz, max_d=9.0)
            if fc:
                wx, wy, wz = fc["F"].world_u(t, 0, 0)
                cable(geo, top, (wx, fc["hb"] + 6.0, wz), sag=0.6)
    # ---------------- rooftop billboards
    billboard(geo, -16.2, 1.5, 11.5, 90.0, 9.0, 4.2, "한성", "HANSEONG · 노래방 · 24H", "M_Map_Billboard")
    billboard(geo, 26.5, 8.0, 11.0, 270.0, 7.5, 3.6, "PC방", "GAME · 24시", "M_Map_BillboardCyan")
    billboard(geo, -26.0, 34.5, 11.0, 180.0, 7.0, 3.2, "치킨", "호프 · 생맥주", "M_Map_BillboardAmber")
    LIGHTS.append((-10.0, 8.0, 1.5, "M_Map_NeonMagenta", 4.0, 16.0))
    LIGHTS.append((20.0, 8.0, 8.0, "M_Map_NeonCyan", 3.0, 12.0))
    # ---------------- A Link convenience store: sign + fridges
    fc, t = nearest_facade(-17.5, 7.5, max_d=2.0)
    geo.box("M_Map_SignLight", -17.45, 3.62, 4.0, -17.25, 4.4, 11.0)
    F = M.facade_frame(-17.25, 0.0, 7.5, (1.0, 0.0))
    sign_text(geo, F, "편의점", 0.0, 4.02, 0.0, 0.5, "M_Map_NeonAmber", maxw=4.5)
    geo.box("M_Map_NeonAmber", -17.45, 3.58, 4.0, -17.3, 3.62, 11.0)
    for zz in np.linspace(3.0, 11.0, 7)[:-1]:
        geo.box("M_Map_White", -24.0, 0.0, zz, -23.35, 2.0, zz + 1.3)
        geo.box("M_Map_ShopCool", -23.37, 0.2, zz + 0.08, -23.33, 1.9, zz + 1.22)
    geo.col_box("Metal", -24.0, 0.0, 3.0, -23.35, 2.0, 11.0)
    for xx in np.linspace(-23.35, -17.5, 5)[:-1]:
        geo.box("M_Map_White", xx, 0.0, 3.0, xx + 1.4625, 2.0, 3.6)
        geo.box("M_Map_ShopWarm", xx + 0.08, 0.2, 3.58, xx + 1.38, 1.9, 3.62)
    geo.col_box("Metal", -23.35, 0.0, 3.0, -17.5, 2.0, 3.6)
    LIGHTS.append((-20.5, 3.0, 7.0, "M_Map_NeonWhite", 2.0, 7.0))
    # ---------------- B garage signage
    geo.box("M_Map_SignBlue", 29.0, 4.3, -18.75, 35.0, 5.3, -18.55)
    F = M.facade_frame(32.0, 0.0, -18.75, (0.0, -1.0))
    sign_text(geo, F, "주차장", -0.6, 4.8, 0.0, 0.55, "M_Map_NeonWhite", maxw=3.8)
    geo.fcyl("M_Map_NeonCyan", F, 2.2, 4.8, 0.0, 0.05, 0.42, seg=16)
    sign_text(geo, F, "P", 2.2, 4.8, 0.05, 0.55, "M_Map_SignBlue")
    LIGHTS.append((37.0, 3.5, -14.0, "M_Map_NeonWhite", 2.5, 12.0))
    # ---------------- B warehouse loading doors on the site's east wall
    for zz in (25.0, 30.5):
        fc, t = nearest_facade(45.0, zz, face=(-1.0, 0.0), max_d=1.5)
        if fc and fc["deck"] is None:
            F = fc["F"]
            geo.fquad("M_Map_Shutter", F, t - 1.8, t + 1.8, 0.05, 3.8, 0.015)
            geo.fbox("M_Map_Hazard", F, t - 1.95, t - 1.8, 0.0, 3.9, 0.0, 0.08)
            geo.fbox("M_Map_Hazard", F, t + 1.8, t + 1.95, 0.0, 3.9, 0.0, 0.08)
            geo.fbox("M_Map_MetalDark", F, t - 1.95, t + 1.95, 3.8, 4.1, 0.0, 0.2)
    fc, t = nearest_facade(45.0, 22.0, face=(-1.0, 0.0), max_d=2.0)
    if fc:
        wall_panel_sign(geo, fc, t, "한성물류", "M_Map_NeonCyan", "M_Map_SignBoard", 4.6, 5.0, 1.2, 0.75)
        LIGHTS.append((44.0, 5.0, 22.0, "M_Map_NeonCyan", 3.0, 10.0))
    # ---------------- road markings (flush decals, no collision)
    def paint(mat, x0, z0, x1, z1):
        fy = y((x0 + x1) / 2, (z0 + z1) / 2)
        Fp = M.Frame((0, fy + 0.008, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
        geo.fquad(mat, Fp, x0, x1, z0, z1, 0.0)
    for k in range(7):                                    # zebra crossings in both lobbies
        xx = -31.5 + k * 1.1
        paint("M_Map_PaintWhite", xx, -39.6, xx + 0.55, -36.4)
        paint("M_Map_PaintWhite", -xx - 0.55, -39.6, -xx, -36.4)
    for (x0, z0, x1, z1) in ((-6.6, -59.2, 6.6, -59.05), (-6.6, -54.95, 6.6, -54.8), (-6.6, -59.2, -6.45, -54.8),
                             (6.45, -59.2, 6.6, -54.8)):
        paint("M_Map_PaintYellow", x0, z0, x1, z1)
    for k in range(5):                                    # parking bays, B lobby
        xx = 23.0 + k * 2.6
        paint("M_Map_PaintWhite", xx, -42.4, xx + 0.12, -38.0)
    for (tx, tz, face) in ((-45.0, 0.0, 0.0), (44.0, -2.0, 0.0)):     # readable for players heading north
        Fp = M.Frame((tx, y(tx, tz) + 0.01, tz), (math.cos(math.radians(face)), 0, -math.sin(math.radians(face))),
                     (0, 0, 1) if face == 0.0 else (0, 0, -1), (0, 1, 0))
        Fp = M.Frame((tx, y(tx, tz) + 0.01, tz), (1, 0, 0) if face == 0.0 else (-1, 0, 0),
                     (0, 0, 1) if face == 0.0 else (0, 0, -1), (0, 1, 0))
        sign_text(geo, Fp, "천천히", 0.0, 0.0, 0.0, 0.95, "M_Map_PaintWhite", depth=0.004)
    Fp = M.Frame((0.0, 0.012, -53.6), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    sign_text(geo, Fp, "버스 BUS", 0.0, 0.0, 0.0, 0.8, "M_Map_PaintYellow", depth=0.004)
    for (mx_, mz_) in ((-45.0, -8.0), (-25.0, -36.0), (32.0, -25.0), (44.0, 1.0), (1.5, -24.0), (-30.0, 25.5),
                       (30.0, 30.5), (5.0, 17.5), (-20.5, 45.0), (20.0, 52.0)):
        fy = y(mx_, mz_)
        geo.cyl("M_Map_MetalDark", mx_, fy - 0.02, mz_, 0.42, 0.035, seg=14)
    # ---------------- mid court dressing
    for (bx, bz, yaw) in ((-10.5, 4.5, 90.0), (10.5, -6.0, 270.0), (-6.0, -9.74, 0.0)):
        bench(geo, bx, bz, y(bx, bz), yaw)
    for (vx, vz, yaw, col) in ((-13.6, -8.0, 90.0, "M_Map_VendRed"), (-13.6, -7.08, 90.0, "M_Map_VendBlue"),
                               (-36.5, -42.0, 0.0, "M_Map_VendRed"), (22.5, 20.6, 180.0, "M_Map_VendBlue"),
                               (12.5, -45.0, 270.0, "M_Map_VendRed")):
        vending(geo, vx, vz, y(vx, vz), yaw, col)
    # ---------------- garden (pines, lanterns, rocks) + hanok gate at the plaza entrance
    for (tx, tz, hh) in ((-4.0, 27.5, 5.5), (-4.5, 40.0, 6.0), (6.0, 27.5, 4.8), (-1.5, 36.5, 5.0)):
        tree(geo, tx, tz, y(tx, tz), hh, 1.5, "pine", seed=int(tx * 10 + tz))
        geo.col_box("Wood", tx - 0.15, y(tx, tz), tz - 0.15, tx + 0.15, y(tx, tz) + 2.6, tz + 0.15)
    for (lx, lz) in ((-5.65, 31.0), (-5.65, 35.0), (7.15, 41.65)):
        stone_lantern(geo, lx, lz, y(lx, lz))
        LIGHTS.append((lx, y(lx, lz) + 1.4, lz, "M_Map_NeonWarm", 1.0, 4.0)) if lz > 40 else None
    for gx in (7.5, 12.0):
        geo.box("M_Map_HanokRed", gx - 0.18 if gx > 8 else gx, 0.0, 21.6, gx if gx > 8 else gx + 0.18, 3.6, 21.95)
        geo.col_box("Wood", gx - 0.18 if gx > 8 else gx, 0.0, 21.6, gx if gx > 8 else gx + 0.18, 3.6, 21.95)
    geo.box("M_Map_Dancheong", 7.3, 3.4, 21.5, 12.2, 3.7, 22.05)
    giwa_roof(geo, 9.75, 21.8, 3.75, 4.6, 0.6, 1.1, oh=0.7, lift=0.3, thick=0.2, n=4)
    roof_hull(geo, 9.75, 21.8, 3.75, 4.6, 0.6, 1.1, oh=0.7, lift=0.3, thick=0.2)
    geo.col_box("Clip", 6.6, 3.6, 20.4, 12.9, 20.0, 23.2)
    F = M.facade_frame(9.75, 0.0, 21.45, (0.0, -1.0))
    geo.fbox("M_Map_WoodDark", F, -0.8, 0.8, 2.75, 3.35, 0.0, 0.08)
    sign_text(geo, F, "정원", 0.0, 3.05, 0.08, 0.36, "M_Map_NeonAmber")
    # ---------------- defender spawn: gatehouse + lanterns + pines
    for lot in LOTS:
        if lot.get("special") == "hanok_hall":
            hanok_hall(geo, lot)
    for (lx, lz) in ((-11.5, 49.5), (11.5, 49.5)):
        stone_lantern(geo, lx, lz, y(lx, lz))
    for (tx, tz) in ((-12.85, 60.85), (12.85, 60.85)):
        tree(geo, tx, tz, 0.0, 6.0, 1.6, "pine", seed=int(tz))
        geo.col_box("Wood", tx - 0.15, 0.0, tz - 0.15, tx + 0.15, 2.8, tz + 0.15)
    log("dressing done")


def clutter(geo, fc, t, kind, rng):
    """Small street clutter group flush against a facade; one enclosing collision box."""
    F = fc["F"]
    hb = fc["hb"]
    if kind == "trash":
        w, h, d = 1.4, 0.95, 0.75
        geo.fbox("M_Map_BinGreen", F, t - w / 2, t - w / 2 + 0.6, 0.0, 0.95, 0.02, 0.72)
        geo.fbox("M_Map_BinGreen", F, t - w / 2 - 0.02, t - w / 2 + 0.62, 0.95, 1.0, 0.0, 0.74)
        for k in range(3):
            ico(geo, "M_Map_TrashBag" if k != 1 else "M_Map_TrashBlue",
                *F.world_u(t - w / 2 + 0.85 + k * 0.2 - (0 if k < 2 else 0.25), hb + 0.28 + (0.3 if k == 2 else 0), 0.35 - (0.05 if k else 0)),
                0.3, 0.28, 0.3, 1, seed=int(t * 100) + k)
    elif kind == "crates":
        w, h, d = 1.3, 0.96, 0.45
        cols = ["M_Map_Plastic", "M_Map_AwningRed", "M_Map_AwningYellow"]
        for col_ in range(2):
            for k in range(rng.randint(2, 3)):
                a0 = t - w / 2 + col_ * 0.66
                geo.fbox(cols[(k + col_) % 3], F, a0, a0 + 0.62, k * 0.32, k * 0.32 + 0.3, 0.02, 0.44)
        h = 0.96
    elif kind == "pots":
        w, h, d = 1.8, 0.9, 0.5
        for k in range(3):
            aa = t - w / 2 + 0.3 + k * 0.6
            Fp = M.Frame(F.world_u(aa, 0.0, 0.25), (1, 0, 0), (0, 0, 1), (0, 1, 0))
            poly = [(0.2 * math.cos(2 * math.pi * i / 10), 0.2 * math.sin(2 * math.pi * i / 10)) for i in range(10)]
            geo.fprism("M_Map_Pot", Fp, poly, 0.0, 0.42)
            ico(geo, "M_Map_Foliage2" if k % 2 else "M_Map_Foliage", *F.world_u(aa, hb + 0.62, 0.25), 0.26, 0.28, 0.26,
                1, seed=int(t * 10) + k)
    elif kind == "cones":
        w, h, d = 1.2, 0.72, 0.45
        for k in range(2):
            aa = t - 0.3 + k * 0.6
            wx, wy, wz = F.world_u(aa, 0.0, 0.25)
            geo.box("M_Map_TrimDark", wx - 0.2, hb, wz - 0.2, wx + 0.2, hb + 0.04, wz + 0.2)
            geo.cyl("M_Map_Cone", wx, hb + 0.04, wz, 0.16, 0.66, seg=10, r2=0.03)
    else:  # boxes
        w, h, d = 1.2, 0.9, 0.62
        geo.fbox("M_Map_Cardboard", F, t - 0.6, t + 0.05, 0.0, 0.5, 0.02, 0.6)
        geo.fbox("M_Map_Cardboard", F, t + 0.08, t + 0.6, 0.0, 0.42, 0.05, 0.55)
        geo.fbox("M_Map_Cardboard", F, t - 0.45, t + 0.1, 0.5, 0.88, 0.08, 0.5)
    geo.col_fbox("Wood" if kind in ("crates", "boxes") else "Concrete", F, t - w / 2, t + w / 2, 0.0, h, 0.0, d)


def place_clutter(geo, rng, n=34):
    kinds = ["trash", "crates", "pots", "cones", "boxes", "crates", "pots", "trash"]
    cands = [fc for fc in FACADES if fc["Ls"] >= 4.0 and fc["deck"] is None and not fc["near_deck"]
             and fc["hb"] < 0.5 and fc["zone"] != "DS"]
    rng.shuffle(cands)
    placed = 0
    used = []
    avoid = [(-41.5, 17.5), (-23.5, 18.5), (43.0, 15.5), (25.5, 18.8), (-17.5, 7.5), (0.0, -38.0)]  # chokes/doors
    for fc in cands:
        if placed >= n:
            break
        t = rng.uniform(1.2, fc["Ls"] - 1.2)
        wx, _, wz = fc["F"].world_u(t, 0, 0)
        if any(math.hypot(wx - ax, wz - az) < 4.5 for ax, az in avoid + used):
            continue
        clutter(geo, fc, t, kinds[placed % len(kinds)], rng)
        used.append((wx, wz))
        placed += 1
    log(f"clutter groups: {placed}")


def make_dress_materials():
    mdef("M_Map_BinGreen", "#3F7A4E", rough=0.5, bevel=0.015)
    mdef("M_Map_TrashBag", "#2A2C30", rough=0.4)
    mdef("M_Map_TrashBlue", "#4A7AB8", rough=0.4)
    mdef("M_Map_Pot", "#B8745A", rough=0.8)
    mdef("M_Map_Cone", "#F07A2A", rough=0.5, smooth=True)
    mdef("M_Map_LampHead", "#FFF1D6", emission="#FFD9A0", strength=6.0)
    mdef("M_Map_Bulb", "#FFE7B8", emission="#FFC870", strength=8.0)
    mdef("M_Map_PaintAmber", "#FFB020", rough=0.6)
    mdef("M_Map_PaintCyan", "#18D6E8", rough=0.6)
    mdef("M_Map_PaintMagenta", "#FF3C92", rough=0.6)
    mdef("M_Map_PoleConcrete", "#B9B6AF", rough=0.8, smooth=True)
    mdef("M_Map_VendRed", "#C8332E", rough=0.4, bevel=0.02)
    mdef("M_Map_VendBlue", "#2D66B6", rough=0.4, bevel=0.02)
    mdef("M_Map_VendPanel", "#F4F8FF", emission="#EAF4FF", strength=1.2)
    mdef("M_Map_Billboard", "#5A0C34", emission="#C0186A", strength=1.6)
    mdef("M_Map_BillboardCyan", "#083E4E", emission="#0690A8", strength=1.6)
    mdef("M_Map_BillboardAmber", "#5A3208", emission="#C06A10", strength=1.6)


# ============================================================================= skyline
def build_skyline(geo, rng):
    """Seoul skyline beyond the boundary: tower rings with lit window bands, Namsan hill + tower,
    distant mountain ring. Region 'Sky' (merged into few objects, no collision)."""
    geo.region_override = "Sky"
    B = L.BOUNDS
    placed = []

    def free(x, z, r):
        if B[0] - r - 4 < x < B[2] + r + 4 and B[1] - r - 4 < z < B[3] + r + 4:
            return False
        return all(math.hypot(x - px, z - pz) > r + pr + 3 for (px, pz, pr) in placed)
    towers = []
    for ring, (dmin, dmax, hmin, hmax, count) in enumerate(((82, 130, 26, 58, 46), (140, 230, 45, 110, 40),
                                                             (240, 360, 60, 150, 30))):
        tries = 0
        while count > 0 and tries < 4000:
            tries += 1
            a = rng.uniform(0, 2 * math.pi)
            d = rng.uniform(dmin, dmax)
            x, z = math.cos(a) * d, math.sin(a) * d * 1.05
            w, dp = rng.uniform(12, 26), rng.uniform(12, 24)
            if math.hypot(x + 55, z - 250) < 140:        # keep Namsan clear
                continue
            if not free(x, z, max(w, dp) * 0.6):
                continue
            placed.append((x, z, max(w, dp) * 0.6))
            h = rng.uniform(hmin, hmax)
            towers.append((x, z, w, dp, h, ring))
            count -= 1
    mats = ["M_Map_SkyA", "M_Map_SkyB", "M_Map_SkyC", "M_Map_SkyD"]
    for (x, z, w, dp, h, ring) in towers:
        m = mats[rng.randrange(len(mats))]
        geo.box(m, x - w / 2, -2.0, z - dp / 2, x + w / 2, h, z + dp / 2)
        if rng.random() < 0.5:     # setback crown
            geo.box(m, x - w * 0.35, h, z - dp * 0.35, x + w * 0.35, h + rng.uniform(4, 10), z + dp * 0.35)
        if rng.random() < 0.35:
            geo.box("M_Map_MetalDark", x - 0.3, h, z - 0.3, x + 0.3, h + rng.uniform(6, 14), z + 0.3)
        # window bands on the faces that look towards the map
        for (px, pz, n, span) in ((x, z - dp / 2, (0.0, -1.0), w), (x, z + dp / 2, (0.0, 1.0), w),
                                  (x - w / 2, z, (-1.0, 0.0), dp), (x + w / 2, z, (1.0, 0.0), dp)):
            if n[0] * (-x) + n[1] * (-z) <= 0:
                continue
            F = M.facade_frame(px, 0.0, pz, n)
            F = M.Frame(F.world_u(-span / 2, 0, 0), F.U, F.V, F.N)
            y = 8.0 if ring == 0 else 4.0
            while y < h - 3.0:
                geo.fquad("M_Map_SkyGlass", F, 0.8, span - 0.8, y, y + 1.3, 0.02)
                # lit window runs
                a = 0.8
                while a < span - 1.5:
                    ln = rng.uniform(1.5, 5.0)
                    if rng.random() < 0.28:
                        lit = "M_Map_SkyWindow" if rng.random() < 0.75 else "M_Map_SkyWindowCool"
                        geo.fquad(lit, F, a, min(a + ln, span - 0.8), y + 0.1, y + 1.2, 0.03)
                    a += ln + rng.uniform(0.3, 2.0)
                y += 3.6
        if rng.random() < 0.18 and ring == 0:
            geo.box("M_Map_NeonRed", x - 0.4, h + 0.2, z - 0.4, x + 0.4, h + 0.9, z + 0.4)
    # Namsan hill + N Seoul Tower silhouette (north-west, on the attackers' horizon)
    hx, hz, hr, hh = -55.0, 250.0, 120.0, 72.0
    import bmesh
    seg, rings_ = 28, 7
    verts, faces = [], []
    for k in range(rings_ + 1):
        t = k / rings_
        rad = hr * (1 - t ** 1.6)
        yy = hh * (1 - (1 - t) ** 2)
        for i in range(seg):
            a = 2 * math.pi * i / seg
            jitter = 1.0 + 0.07 * math.sin(3 * a + k) if k < rings_ else 1.0
            verts.append((hx + math.cos(a) * rad * jitter, yy - 3.0, hz + math.sin(a) * rad * jitter * 0.8))
    for k in range(rings_):
        for i in range(seg):
            a0 = k * seg + i
            a1 = k * seg + (i + 1) % seg
            b0 = (k + 1) * seg + i
            b1 = (k + 1) * seg + (i + 1) % seg
            faces.append((a0, b0, b1, a1))
    geo.mesh_local("M_Map_Hill", M.Frame((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)), verts, [f[::-1] for f in faces])
    ty = hh - 4.0
    geo.cyl("M_Map_TowerWhite", hx, ty, hz, 8.0, 14.0, seg=12, r2=6.0)
    geo.cyl("M_Map_TowerWhite", hx, ty + 14.0, hz, 4.5, 66.0, seg=12, r2=3.6)
    geo.cyl("M_Map_TowerWhite", hx, ty + 76.0, hz, 10.5, 12.0, seg=16, r2=12.0)
    geo.cyl("M_Map_SkyWindow", hx, ty + 79.0, hz, 12.1, 3.5, seg=16)
    geo.cyl("M_Map_TowerWhite", hx, ty + 88.0, hz, 12.0, 5.0, seg=16, r2=5.0)
    geo.cyl("M_Map_MetalDark", hx, ty + 93.0, hz, 2.6, 40.0, seg=8, r2=0.7)
    for k in range(5):
        geo.box("M_Map_NeonRed", hx - 1.1, ty + 100.0 + k * 7.0, hz - 1.1, hx + 1.1, ty + 101.2 + k * 7.0, hz + 1.1)
    # distant mountain ring
    verts, faces = [], []
    n = 96
    for i in range(n):
        a = 2 * math.pi * i / n
        d = 820.0 + 60 * math.sin(5 * a)
        hgt = 70 + 60 * (0.5 + 0.5 * math.sin(3.1 * a + 1.3)) + 45 * (0.5 + 0.5 * math.sin(7.3 * a))
        verts.append((math.cos(a) * d, -5.0, math.sin(a) * d))
        verts.append((math.cos(a) * d, hgt, math.sin(a) * d))
    for i in range(n):
        j = (i + 1) % n
        faces.append((2 * i, 2 * i + 1, 2 * j + 1, 2 * j))
    geo.mesh_local("M_Map_Mountain", M.Frame((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)), verts, faces)
    # ground apron beyond the block
    F = M.Frame((0, -0.6, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    geo.fquad("M_Map_SkyGround", F, -900, 900, -900, 900, 0.0)
    geo.region_override = None
    log(f"skyline: {len(towers)} towers")


def make_sky_materials():
    mdef("M_Map_SkyA", "#8C9AB2", rough=0.8, bevel=0.0)
    mdef("M_Map_SkyB", "#A3A8BA", rough=0.8)
    mdef("M_Map_SkyC", "#7A889E", rough=0.8)
    mdef("M_Map_SkyD", "#B7B2B0", rough=0.8)
    mdef("M_Map_SkyGlass", "#44546A", metallic=0.4, rough=0.15)
    mdef("M_Map_SkyWindow", "#FFE2B0", emission="#FFC87A", strength=2.2)
    mdef("M_Map_SkyWindowCool", "#D8F0FF", emission="#A8DCFF", strength=2.0)
    mdef("M_Map_Hill", "#5E6E5A", rough=0.95)
    mdef("M_Map_TowerWhite", "#E6E7EC", rough=0.5, smooth=True)
    mdef("M_Map_Mountain", "#7C8CA6", rough=1.0)
    mdef("M_Map_SkyGround", "#4A4C52", rough=1.0)


# ============================================================================= collision validation
def validate_collision(W, geo):
    """Rasterise the collision boxes and check: (1) every walkable ground cell has a floor top at its
    height and free body space above, (2) every solid mass cell is walled >= 4.5 m, (3) balcony cells
    have a slab at the balcony height."""
    g = W.grid
    boxes = []
    for surf, vs, fs in geo.cols:
        xs = [-v[0] for v in vs]
        zs = [-v[1] for v in vs]
        ys = [v[2] for v in vs]
        boxes.append((surf, min(xs), min(ys), min(zs), max(xs), max(ys), max(zs), fs is None))
    top = np.full(g.h.shape, -99.0)        # highest box top at or below floor + 0.05
    body = np.zeros(g.h.shape, bool)       # something solid in [floor+0.15, floor+1.7]
    wall = np.zeros(g.h.shape)             # max top of boxes starting below 0.5
    upslab = np.full(g.h.shape, -99.0)
    for (surf, x0, y0, z0, x1, y1, z1, hull) in boxes:
        if surf == "Clip":
            continue
        i0, i1 = max(0, int(math.ceil((x0 - g.x0) / g.g - 0.5))), min(g.nx, int(math.floor((x1 - g.x0) / g.g - 0.5)) + 1)
        j0, j1 = max(0, int(math.ceil((z0 - g.z0) / g.g - 0.5))), min(g.nz, int(math.floor((z1 - g.z0) / g.g - 0.5)) + 1)
        if i1 <= i0 or j1 <= j0:
            continue
        hsl = W.h[i0:i1, j0:j1]
        ksl = g.kind[i0:i1, j0:j1]
        if hull:
            continue
        # floors
        onfloor = (y1 <= np.nan_to_num(hsl, nan=99) + 0.05)
        cur = top[i0:i1, j0:j1]
        top[i0:i1, j0:j1] = np.where(onfloor, np.maximum(cur, y1), cur)
        # body space
        fl = np.nan_to_num(hsl, nan=-99)
        blk = (y0 < fl + 1.7) & (y1 > fl + 0.15)
        body[i0:i1, j0:j1] |= blk
        if y0 <= 0.5:
            wall[i0:i1, j0:j1] = np.maximum(wall[i0:i1, j0:j1], y1)
        upl = g.up[i0:i1, j0:j1]
        slab = ~np.isnan(upl) & (np.abs(y1 - np.nan_to_num(upl)) < 0.03)
        upslab[i0:i1, j0:j1] = np.where(slab, y1, upslab[i0:i1, j0:j1])
    walk = ~g.mass & (g.kind != 2)
    floor_ok = np.abs(top - np.nan_to_num(W.h, nan=0)) < 0.03
    miss_floor = walk & ~floor_ok
    # allowed body blockers: cover props, railings/pillars on edges -> ignore cells occupied by layout cover
    covered = g.cover > 0
    from scipy import ndimage
    edge = ndimage.binary_dilation(g.mass | (g.kind == 2), iterations=2)
    bad_body = walk & body & ~covered & ~edge
    for (surf, x0, y0, z0, x1, y1, z1, hull) in boxes:      # giwa roof hulls continue a wall upwards
        if hull and surf != "Clip" and (y1 - y0) < 6.0 and y0 > 2.0:
            i0, i1 = max(0, int(math.ceil((x0 - g.x0) / g.g - 0.5))), min(g.nx, int(math.floor((x1 - g.x0) / g.g - 0.5)) + 1)
            j0, j1 = max(0, int(math.ceil((z0 - g.z0) / g.g - 0.5))), min(g.nz, int(math.floor((z1 - g.z0) / g.g - 0.5)) + 1)
            if i1 > i0 and j1 > j0:
                sub = wall[i0:i1, j0:j1]
                wall[i0:i1, j0:j1] = np.where(sub >= y0 - 0.3, np.maximum(sub, y1), sub)
    mass_bad = g.mass & (wall < L.MIN_WALL)
    ring = np.zeros(g.h.shape, bool)
    k = int(round(1.0 / g.g))
    ring[:k, :] = ring[-k:, :] = True
    ring[:, :k] = ring[:, -k:] = True
    boundary_low = int((ring & (wall < L.MIN_BOUNDARY)).sum())
    up_bad = ~np.isnan(g.up) & (upslab < 0)
    # navigation on the REAL collision set (layout cover + dressing props + railings + pillars)
    hull_body = np.zeros(g.h.shape, bool)
    for (surf, x0, y0, z0, x1, y1, z1, hull) in boxes:
        if not hull or surf == "Clip" or (y1 - y0) > 3.5:      # railings only (ramps are floors)
            continue
        i0, i1 = max(0, int(math.ceil((x0 - g.x0) / g.g - 0.5))), min(g.nx, int(math.floor((x1 - g.x0) / g.g - 0.5)) + 1)
        j0, j1 = max(0, int(math.ceil((z0 - g.z0) / g.g - 0.5))), min(g.nz, int(math.floor((z1 - g.z0) / g.g - 0.5)) + 1)
        if i1 > i0 and j1 > j0:
            hull_body[i0:i1, j0:j1] = True
    blocked = (body | hull_body) & ~g.mass & (g.kind != 2)
    g.build_graph(blocked=blocked)
    atk = L.SPAWNS["attack"]
    n0 = g.node(sum(p[0] for p in atk) / 6, sum(p[1] for p in atk) / 6)
    d = g.dists_from(n0)
    N0 = g.nx * g.nz
    reach = np.isfinite(d[:N0]).reshape(g.nx, g.nz)
    unreach = g.clear0 & ~reach
    reach_up = np.isfinite(d[N0:]).reshape(g.nx, g.nz)
    unreach_up = g.clear1 & ~reach_up
    free = ~g.mass & ~blocked & (g.cover <= 0)
    dist = ndimage.distance_transform_edt(free) * g.g
    mx = ndimage.maximum_filter(dist, size=3)
    narrow = free & (dist >= mx - 1e-6) & (2 * dist < 1.4) & (g.kind != 2)
    # ignore 1-cell ridge noise next to thin railings: require a run of >= 3 cells
    lab, nlab = ndimage.label(narrow)
    sizes = ndimage.sum(narrow, lab, range(1, nlab + 1)) if nlab else []
    narrow_runs = int(sum(1 for sz in sizes if sz >= 3))
    STATS["nav_blocked"] = blocked
    g.build_graph()
    res = dict(missing_floor=int(miss_floor.sum()), low_walls=int(mass_bad.sum()), boundary_below_8m=boundary_low,
               balcony_no_slab=int(up_bad.sum()),
               unreachable_ground=int(unreach.sum()), unreachable_balcony=int(unreach_up.sum()),
               narrow_runs=narrow_runs)
    if narrow_runs:
        pts = sorted(set((round(float(g.xc[i])), round(float(g.zc[j]))) for i, j in zip(*np.nonzero(narrow))))
        log("   narrow passages near: " + ", ".join(f"({a},{b})" for a, b in pts[:20]))
    if unreach.any():
        pts = sorted(set((round(float(g.xc[i])), round(float(g.zc[j]))) for i, j in zip(*np.nonzero(unreach))))
        log("   unreachable ground near: " + ", ".join(f"({a},{b})" for a, b in pts[:20]))
    log(f"collision check: {res}")
    for name, m in (("missing floor", miss_floor), ("low wall", mass_bad)):
        if m.any():
            pts = sorted(set((round(float(g.xc[i]) * 2) / 2, round(float(g.zc[j]) * 2) / 2) for i, j in zip(*np.nonzero(m))))
            log(f"   {name} at: " + ", ".join(f"({a:g},{b:g})" for a, b in pts[:16]) + (" ..." if len(pts) > 16 else ""))
    STATS["collision_check"] = res
    return res


# ============================================================================= gameplay data (JSON)
MINIMAP_MIN = (-64.0, -64.0)
MINIMAP_MAX = (64.0, 64.0)
ENV = {"sunColor": "#FFCF94", "sunIntensity": 1.6, "ambientSky": "#8FA6C8", "ambientEquator": "#C7A58A",
       "ambientGround": "#3A332E", "fogColor": "#C9B8A6", "fogDensity": 0.004, "skyTop": "#3C6EA8",
       "skyHorizon": "#F4B37A"}


def mat_hex(name):
    d = R.MATS.get(name, {})
    c = d.get("emission") or d.get("color") or [1, 1, 1]
    return "#%02X%02X%02X" % tuple(int(round(v * 255)) for v in c[:3])


def rnd(v, n=2):
    return [round(float(a), n) for a in v]


class PointCheck:
    def __init__(self, W):
        self.W = W
        g = W.grid
        g.build_graph()
        self.g = g
        atk = L.SPAWNS["attack"]
        dfn = L.SPAWNS["defend"]
        self.da = g.dists_from(g.node(sum(p[0] for p in atk) / 6, sum(p[1] for p in atk) / 6))
        self.dd = g.dists_from(g.node(sum(p[0] for p in dfn) / 6, sum(p[1] for p in dfn) / 6))
        self.problems = []
        self.count = 0

    def __call__(self, label, x, z, upper=False):
        g = self.g
        self.count += 1
        i, j = g.idx(x, z)
        ok_cell = (not np.isnan(g.up[i, j])) if upper else (not g.mass[i, j] and g.cover[i, j] <= 0)
        n = g.node(x, z, upper=upper, search=2)
        reach = n is not None and np.isfinite(self.da[n]) and np.isfinite(self.dd[n])
        if not ok_cell or not reach:
            self.problems.append(f"{label} ({x:.1f},{z:.1f}) walkable={ok_cell} reachable={reach}")
        return self.W.y_at(x, z, upper)


def P3(chk, label, p):
    upper = isinstance(p[-1], str) and p[-1] == "U"
    y = chk(label, p[0], p[1], upper)
    return [round(p[0], 2), round(y, 2), round(p[1], 2)]


def P4(chk, label, p):
    v = P3(chk, label, p)
    return v + [float(p[2])]


def select_lights(max_n=24):
    imp = [l for l in LIGHTS if l[3] != "M_Map_LampHead"]
    lamps = [l for l in LIGHTS if l[3] == "M_Map_LampHead"]
    # deduplicate close lights of the same colour
    sel = []
    for l in imp:
        if all(math.dist((l[0], l[2]), (s_[0], s_[2])) > 5.0 for s_ in sel):
            sel.append(l)
    sel = sel[:max_n - 6]
    while len(sel) < max_n and lamps:
        best = max(lamps, key=lambda l: min(math.dist((l[0], l[2]), (s_[0], s_[2])) for s_ in sel) if sel else 0)
        lamps.remove(best)
        sel.append(best)
    out = []
    for (x, y, z, m, inten, rng_) in sel[:max_n]:
        out.append({"type": "point", "pos": rnd((x, y, z)), "color": mat_hex(m), "intensity": round(inten, 2),
                    "range": round(rng_, 1)})
    return out


def write_json(W):
    chk = PointCheck(W)
    spawns = {k: [P4(chk, f"spawn {k}", (x, z, yaw)) for (x, z, yaw) in v] for k, v in L.SPAWNS.items()}
    barriers = {}
    for k, rects in L.SPAWN_BARRIERS.items():
        lst = []
        for (x0, z0, x1, z1) in rects:
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
            fy = W.y_at(cx, cz)
            lst.append({"center": rnd((cx, fy + 4.0, cz)), "size": rnd((x1 - x0, 8.0, z1 - z0))})
        barriers[k] = lst
    sites = []
    for sid in ("A", "B"):
        s_ = L.SITES[sid]
        T = L.TACTICAL[sid]
        x0, z0, x1, z1 = s_["plant"]
        cx, cz = s_["center"]
        fy = W.y_at(cx, cz)
        site = {"id": sid, "center": [round(cx, 2), round(fy, 2), round(cz, 2)],
                "plantZone": {"center": rnd(((x0 + x1) / 2, fy + 2.0, (z0 + z1) / 2)),
                              "size": rnd((x1 - x0, 4.0, z1 - z0))}}
        for key in ("plantSpots", "attackerStaging", "entryPoints", "smokeTargets", "retakeStaging"):
            site[key] = [P3(chk, f"{sid}.{key}", p) for p in T[key]]
        for key in ("defenderHolds", "postPlant"):
            site[key] = [P4(chk, f"{sid}.{key}", p) for p in T[key]]
        # plant spots must be inside the plant zone
        for p in T["plantSpots"]:
            if not (x0 < p[0] < x1 and z0 < p[1] < z1):
                chk.problems.append(f"plant spot outside zone {p}")
        sites.append(site)
        order = ["id", "center", "plantZone", "plantSpots", "defenderHolds", "attackerStaging", "entryPoints",
                 "smokeTargets", "postPlant", "retakeStaging"]
        sites[-1] = {k: site[k] for k in order}
    zones = []
    for (name, (x0, z0, x1, z1), y0, y1) in L.ZONES:
        zones.append({"name": name, "center": rnd(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)),
                      "size": rnd((x1 - x0, y1 - y0, z1 - z0))})
    data = {
        "name": "HANSEONG",
        "model": "Map/Map_Hanseong",
        "minimap": {"image": "Minimap_Hanseong", "min": list(MINIMAP_MIN), "max": list(MINIMAP_MAX)},
        "environment": {"sunEuler": [float(SUN_EULER[0]), float(SUN_EULER[1])], **ENV},
        "spawns": spawns,
        "spawnBarriers": barriers,
        "sites": sites,
        "zones": zones,
        "midHolds": [P4(chk, "midHold", p) for p in L.MID_HOLDS],
        "lurkSpots": [P4(chk, "lurk", p) for p in L.LURK_SPOTS],
        "rangeTargets": [P3(chk, "rangeTarget", p) for p in L.RANGE_TARGETS],
        "rangeFiringLine": P4(chk, "rangeFiringLine", L.RANGE_FIRING_LINE),
        "lights": select_lights(24),
        "probes": [{"pos": rnd((c[0], W.y_at(*c) + 2.5, c[1])), "size": rnd(sz)} for (_n, c, sz) in L.PROBES],
        "killY": -20,
    }
    path = os.path.join(R.DATA_DIR, "map_hanseong.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
    log(f"wrote {path}: {chk.count} points checked, {len(chk.problems)} problems, {len(data['lights'])} lights")
    for pr in chk.problems:
        log("   POINT PROBLEM:", pr)
    return data


# ============================================================================= minimap
def minimap(W, path, size=1024, ss=4):
    from PIL import Image, ImageDraw, ImageFilter
    g = W.grid
    N = size * ss
    ppm = N / (MINIMAP_MAX[0] - MINIMAP_MIN[0])
    cell = g.g
    # resample the grid into the minimap square at 0.25 m
    nx = int(round((MINIMAP_MAX[0] - MINIMAP_MIN[0]) / cell))
    nz = int(round((MINIMAP_MAX[1] - MINIMAP_MIN[1]) / cell))
    xs = MINIMAP_MIN[0] + (np.arange(nx) + 0.5) * cell
    zs = MINIMAP_MIN[1] + (np.arange(nz) + 0.5) * cell
    gi = np.clip(((xs - g.x0) / cell).astype(int), 0, g.nx - 1)
    gj = np.clip(((zs - g.z0) / cell).astype(int), 0, g.nz - 1)
    inside_x = (xs > g.x0) & (xs < g.x1)
    inside_z = (zs > g.z0) & (zs < g.z1)
    II, JJ = np.meshgrid(gi, gj, indexing="ij")
    inside = np.outer(inside_x, inside_z)
    walk = inside & ~g.mass[II, JJ]
    top = np.where(np.isnan(g.up[II, JJ]), W.h[II, JJ], g.up[II, JJ])
    cover = np.where(inside, g.cover[II, JJ], 0.0) * np.isnan(g.up[II, JJ])
    stairs = inside & (g.kind[II, JJ] == 2)
    # colours
    t = np.clip((np.nan_to_num(top) + 1.5) / 4.5, 0, 1)[..., None]
    lo = np.array([128, 140, 160.0])
    hi = np.array([236, 240, 246.0])
    col = lo + (hi - lo) * t
    stripe = (((np.arange(nx)[:, None] + np.arange(nz)[None, :]) // 3) % 2 == 0) & stairs
    col[stripe] *= 0.9
    rgba = np.zeros((nx, nz, 4))
    rgba[walk, :3] = col[walk]
    rgba[walk, 3] = 255
    # cover
    cv = walk & (cover > 0)
    ccol = np.where((cover >= 1.7)[..., None], [[[70, 78, 94]]], [[[104, 112, 128]]])
    rgba[cv, :3] = ccol[cv]
    # walls: mass cells within 1.0 m of walkable space -> dark border
    from scipy import ndimage
    near = ndimage.binary_dilation(walk, iterations=4) & ~walk & inside
    rgba[near, :3] = (34, 38, 46)
    rgba[near, 3] = 235
    # spawn tints
    for (rects, tint) in ((("AS", "AS_W", "AS_N", "AS_E"), (255, 110, 70)), (("DS", "DS_Wing_W", "DS_Wing_E", "DS_W", "DS_S", "DS_E"), (70, 220, 200))):
        m = np.zeros_like(walk)
        for f in L.FLOORS:
            if f["n"] in rects:
                x0, z0, x1, z1 = f["r"]
                m |= np.outer((xs > x0) & (xs < x1), (zs > z0) & (zs < z1))
        m &= walk & (cover <= 0)
        rgba[m, :3] = rgba[m, :3] * 0.72 + np.array(tint) * 0.28
    # plant zones tint
    for sid, tint in (("A", (255, 176, 32)), ("B", (0, 220, 240))):
        x0, z0, x1, z1 = L.SITES[sid]["plant"]
        m = np.outer((xs > x0) & (xs < x1), (zs > z0) & (zs < z1)) & walk & (cover <= 0)
        rgba[m, :3] = rgba[m, :3] * 0.8 + np.array(tint) * 0.2
    img = Image.fromarray(np.transpose(rgba, (1, 0, 2))[::-1].astype(np.uint8), "RGBA")
    img = img.resize((N, N), Image.NEAREST)
    dr = ImageDraw.Draw(img)

    def px(x, z):
        return ((x - MINIMAP_MIN[0]) * ppm, (MINIMAP_MAX[1] - z) * ppm)
    fnt = M.font(int(9 * ppm))
    fsm = M.font(int(3.2 * ppm))
    for sid, tint in (("A", (255, 190, 60, 255)), ("B", (40, 230, 250, 255))):
        cx, cz = L.SITES[sid]["center"]
        dr.text(px(cx, cz), sid, font=fnt, fill=(255, 255, 255, 250), anchor="mm", stroke_width=int(0.7 * ppm),
                stroke_fill=(30, 34, 42, 255))
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path)
    return img


# ============================================================================= top-down debug
def topdown_debug(W, raw_path, out_path, res, routes):
    from PIL import Image, ImageDraw
    base = Image.open(raw_path).convert("RGB")
    wimg, himg = base.size
    ext_z = 132.0
    ppm = himg / ext_z
    canvas = Image.new("RGB", (wimg + 560, himg), (24, 26, 32))
    canvas.paste(base, (0, 0))
    dr = ImageDraw.Draw(canvas, "RGBA")

    def P(x, z):
        return (wimg / 2 + x * ppm, himg / 2 - z * ppm)
    f_s = M.font(11)
    f_m = M.font(13)
    f_b = M.font(30)
    for (name, (x0, z0, x1, z1), y0, y1) in L.ZONES:
        if name.endswith("Hell"):
            continue
        dr.rectangle([P(x0, z1), P(x1, z0)], outline=(255, 255, 255, 110), width=1)
        dr.text(P((x0 + x1) / 2, (z0 + z1) / 2 + (1.2 if "Heaven" in name else 0)), name, font=f_m,
                fill=(255, 255, 255, 255), anchor="mm", stroke_width=2, stroke_fill=(0, 0, 0, 255))
    for sid, col in (("A", (255, 176, 32)), ("B", (0, 230, 255))):
        x0, z0, x1, z1 = L.SITES[sid]["plant"]
        dr.rectangle([P(x0, z1), P(x1, z0)], fill=col + (45,), outline=col + (255,), width=2)
    # routes
    for (pts, col, lab) in routes:
        dr.line([P(x, z) for (x, z, *_r) in pts], fill=col, width=2)
    cols = {"plantSpots": (255, 60, 60), "defenderHolds": (60, 170, 255), "attackerStaging": (255, 140, 40),
            "entryPoints": (255, 255, 255), "smokeTargets": (170, 170, 170), "postPlant": (255, 90, 200),
            "retakeStaging": (90, 255, 200)}
    for sid in ("A", "B"):
        T = L.TACTICAL[sid]
        for key, col in cols.items():
            for p in T[key]:
                x, z = P(p[0], p[1])
                r = 4
                if key == "smokeTargets":
                    dr.ellipse([x - 9, z - 9, x + 9, z + 9], fill=(200, 200, 200, 90), outline=(230, 230, 230, 200))
                elif key == "entryPoints":
                    dr.line([x - 5, z - 5, x + 5, z + 5], fill=col, width=3)
                    dr.line([x - 5, z + 5, x + 5, z - 5], fill=col, width=3)
                else:
                    dr.ellipse([x - r, z - r, x + r, z + r], fill=col + (255,), outline=(0, 0, 0, 255))
                if key in ("defenderHolds", "postPlant"):
                    yaw = math.radians(p[2])
                    dr.line([x, z, x + math.sin(yaw) * 14, z - math.cos(yaw) * 14], fill=col, width=2)
    for p in L.MID_HOLDS:
        x, z = P(p[0], p[1])
        dr.rectangle([x - 4, z - 4, x + 4, z + 4], fill=(255, 60, 170, 255), outline=(0, 0, 0, 255))
        yaw = math.radians(p[2])
        dr.line([x, z, x + math.sin(yaw) * 14, z - math.cos(yaw) * 14], fill=(255, 60, 170), width=2)
    for p in L.LURK_SPOTS:
        x, z = P(p[0], p[1])
        dr.polygon([(x, z - 6), (x + 5, z + 4), (x - 5, z + 4)], fill=(200, 120, 255, 255), outline=(0, 0, 0, 255))
    for p in L.RANGE_TARGETS:
        x, z = P(p[0], p[1])
        dr.ellipse([x - 3, z - 3, x + 3, z + 3], outline=(255, 255, 0, 255), width=2)
    fx, fz = P(L.RANGE_FIRING_LINE[0], L.RANGE_FIRING_LINE[1])
    dr.rectangle([fx - 8, fz - 2, fx + 8, fz + 2], fill=(255, 255, 0, 255))
    for side, col in (("attack", (255, 110, 60)), ("defend", (60, 220, 255))):
        for (x, z, yaw) in L.SPAWNS[side]:
            X, Z = P(x, z)
            dr.ellipse([X - 5, Z - 5, X + 5, Z + 5], fill=col + (255,), outline=(0, 0, 0, 255))
            a = math.radians(yaw)
            dr.line([X, Z, X + math.sin(a) * 12, Z - math.cos(a) * 12], fill=col, width=2)
        for (x0, z0, x1, z1) in L.SPAWN_BARRIERS[side]:
            dr.rectangle([P(x0 - 0.2, z1 + 0.2), P(x1 + 0.2, z0 - 0.2)], fill=col + (200,))
    for sid in ("A", "B"):
        cx, cz = L.SITES[sid]["center"]
        dr.text(P(cx + 6.5, cz + 6.5), sid, font=f_b, fill=(255, 255, 255, 255), anchor="mm", stroke_width=3,
                stroke_fill=(0, 0, 0, 255))
    # legend
    lx = wimg + 18
    y0 = 16
    dr.text((lx, y0), "HANSEONG — layout debug (Unity XZ, north up)", font=f_m, fill=(255, 255, 255))
    y0 += 26
    for lab, col in (("plant spot", cols["plantSpots"]), ("defender hold (+look)", cols["defenderHolds"]),
                     ("attacker staging", cols["attackerStaging"]), ("entry point / choke", cols["entryPoints"]),
                     ("smoke target", cols["smokeTargets"]), ("post-plant (+look)", cols["postPlant"]),
                     ("retake staging", cols["retakeStaging"]), ("mid hold", (255, 60, 170)),
                     ("lurk spot", (200, 120, 255)), ("range targets / firing line", (255, 255, 0)),
                     ("attacker spawns + barriers", (255, 110, 60)), ("defender spawns + barriers", (60, 220, 255))):
        dr.ellipse([lx, y0 + 2, lx + 10, y0 + 12], fill=col + (255,))
        dr.text((lx + 18, y0), lab, font=f_s, fill=(230, 230, 230))
        y0 += 18
    y0 += 10
    dr.text((lx, y0), "Routes (6.75 m/s)  centroid / barrier", font=f_m, fill=(255, 255, 255))
    y0 += 22
    for line in ROUTE_LINES:
        dr.text((lx, y0), line, font=f_s, fill=(220, 220, 220))
        y0 += 16
    canvas.save(out_path)


ROUTE_LINES = []


# ============================================================================= rendering
SUN_EULER = (34.0, 60.0)        # Unity directional light: pitch (down), yaw (travel direction)


def sun_dir_unity():
    p, y = math.radians(SUN_EULER[0]), math.radians(SUN_EULER[1])
    return (math.sin(y) * math.cos(p), -math.sin(p), math.cos(y) * math.cos(p))


def setup_world(strength=1.7):
    """Stylised golden-hour sky matching the JSON skyTop/skyHorizon gradient + a warm sun glow,
    plus a warm sun lamp (Unity: directional light from environment.sunEuler)."""
    scn = bpy.context.scene
    w = bpy.data.worlds.new("GoldenHour")
    w.use_nodes = True
    nt = w.node_tree
    nodes, links = nt.nodes, nt.links
    tc = nodes.new("ShaderNodeTexCoord")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    def lin(hx):
        return tuple(R.srgb_to_lin(c) for c in R.hexcol(hx)) + (1.0,)
    cr.elements[0].position = 0.0
    cr.elements[0].color = lin("#6E625C")                 # ground haze below horizon
    for pos, hx in ((0.5, ENV["skyHorizon"]), (0.57, "#F2C49A"), (0.66, "#B4C6D8"), (0.82, "#6A92C0")):
        e = cr.elements.new(pos)
        e.color = lin(hx)
    cr.elements[-1].position = 1.0
    cr.elements[-1].color = lin(ENV["skyTop"])
    mr = nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1.0
    mr.inputs["From Max"].default_value = 1.0
    links.new(sep.outputs["Z"], mr.inputs["Value"])
    links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    # sun glow
    d = sun_dir_unity()
    to_sun = M.ub_dir(-d[0], -d[1], -d[2])
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = to_sun
    links.new(tc.outputs["Generated"], dot.inputs[0])
    pw = nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    mx = nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    mx.inputs[1].default_value = 0.0
    links.new(dot.outputs["Value"], mx.inputs[0])
    links.new(mx.outputs[0], pw.inputs[0])
    pw.inputs[1].default_value = 12.0
    mixc = nodes.new("ShaderNodeMix")
    mixc.data_type = "RGBA"
    mixc.blend_type = "ADD"
    links.new(pw.outputs[0], mixc.inputs["Factor"])
    links.new(ramp.outputs["Color"], mixc.inputs[6])
    mixc.inputs[7].default_value = lin("#FFB070")
    bg = nodes["Background"]
    links.new(mixc.outputs[2], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    scn.world = w
    sun = bpy.data.lights.new("Sun", "SUN")
    sun.energy = 5.0
    sun.color = (1.0, 0.76, 0.52)
    sun.angle = math.radians(1.5)
    ob = bpy.data.objects.new("Sun", sun)
    scn.collection.objects.link(ob)
    ob.rotation_euler = Vector(M.ub_dir(*d)).to_track_quat("-Z", "Y").to_euler()
    return ob


def setup_render(samples=48, res=(1600, 900)):
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = samples
    scn.cycles.use_denoising = True
    scn.cycles.max_bounces = 5
    scn.cycles.diffuse_bounces = 2
    scn.cycles.glossy_bounces = 2
    scn.cycles.transmission_bounces = 2
    scn.cycles.transparent_max_bounces = 4
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.render.resolution_percentage = 100
    scn.view_settings.view_transform = "AgX"
    scn.view_settings.look = "AgX - Medium High Contrast"
    scn.view_settings.exposure = 0.35
    scn.render.film_transparent = False


def camera(name, pos_u, look_u, fov=70.0, ortho=None):
    cd = bpy.data.cameras.new(name)
    cam = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = Vector(M.ub(*pos_u))
    if ortho:
        cd.type = "ORTHO"
        cd.ortho_scale = ortho
        cam.rotation_euler = (0.0, 0.0, math.pi)
    else:
        cd.lens_unit = "FOV"
        cd.angle = math.radians(fov)
        d = Vector(M.ub(*look_u)) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cd.clip_start = 0.1
    cd.clip_end = 3000
    bpy.context.scene.camera = cam
    return cam


def render(path):
    bpy.context.scene.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    log(f"rendered {os.path.basename(path)} in {time.time() - t:.0f}s")


# ============================================================================= main
def tri_count(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == "MESH")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--views", default="none")
    ap.add_argument("--topdown", action="store_true")
    ap.add_argument("--samples", type=int, default=48)
    ap.add_argument("--res", default="1600x900")
    ap.add_argument("--blend", default="")
    ap.add_argument("--noexport", action="store_true")
    ap.add_argument("--sunmap", action="store_true")
    args = ap.parse_args(sys.argv[1:] if "--" not in sys.argv else sys.argv[sys.argv.index("--") + 1:])
    R.reset()
    R.ensure_dirs()
    rng = random.Random(1307)
    make_materials()
    make_detail_materials()
    make_prop_materials()
    make_dress_materials()
    make_sky_materials()
    W = World()
    log("layout rasterised")
    geo = M.Geo()
    build_floors(W, geo)
    build_ledges(W, geo)
    build_auto_railings(W, geo)
    build_stairs(W, geo)
    build_decks(W, geo)
    lots = build_lots(W, geo, rng)
    LOTS.extend(lots)
    build_covered(W, geo, lots)
    build_cover(W, geo, rng)
    dress(W, geo, rng)
    place_clutter(geo, random.Random(4242))
    build_skyline(geo, random.Random(99))
    # out-of-bounds cage: ceiling clip + side walls around the whole block
    B_ = L.BOUNDS
    geo.col_box("Clip", B_[0] - 2, 40.0, B_[1] - 2, B_[2] + 2, 44.0, B_[3] + 2)
    for (x0, z0, x1, z1) in ((B_[0] - 2, B_[1] - 2, B_[0], B_[3] + 2), (B_[2], B_[1] - 2, B_[2] + 2, B_[3] + 2),
                             (B_[0], B_[1] - 2, B_[2], B_[1]), (B_[0], B_[3], B_[2], B_[3] + 2)):
        geo.col_box("Clip", x0, -3.0, z0, x1, 44.0, z1)
    validate_collision(W, geo)
    root = R.empty("Map_Hanseong", size=1.0)
    vis = M.build_objects(geo, root, MAT_BEVEL, MAT_UV, R, SMOOTH)
    cols = M.build_collision(geo, root)
    tris = tri_count(vis)
    tris_play = tri_count([o for o in vis if not o.name.endswith("_Sky")])
    ncol = {}
    for o in cols:
        k = o.name.split("_")[1]
        ncol[k] = ncol.get(k, 0) + 1
    log(f"objects: {len(vis)} visual, {len(cols)} collision {ncol}; tris {tris} (skyline {tris - tris_play})")
    STATS.update(dict(visual=len(vis), collision=len(cols), col_by_surface=ncol, tris=tris, tris_skyline=tris - tris_play))
    if not args.noexport:
        path = R.export_fbx("Map_Hanseong", [root], "Map")
        log(f"exported {path} ({os.path.getsize(path) / 1e6:.1f} MB)")
        log(f"materials -> {R.save_material_defs('map')}")
    write_json(W)
    mm = os.path.join(R.UI_DIR, "Minimap_Hanseong.png")
    minimap(W, mm)
    shutil.copy(mm, os.path.join(R.PREVIEW_DIR, "map_minimap.png"))
    log("minimap written")
    # route analysis (printed + used in the debug preview)
    _grid, res, lines = M.analyze(L, png=None, verbose=False, lanes=True)
    ROUTE_LINES.clear()
    for ln in lines:
        log("  " + ln)
        if " m " in ln and " s" in ln:
            ROUTE_LINES.append(" ".join(ln.split()))
    routes = []
    rc = {"main": (255, 170, 40, 255), "mid": (255, 60, 170, 255), "def": (60, 220, 255, 255), "rot": (140, 255, 120, 255)}
    for key, (d, pts) in res.items():
        if not pts or ("barrier" in key and "ATK" in key) or "mid court" in key:
            continue
        c = rc["main"] if "(main)" in key else rc["mid"] if "mid link" in key else rc["rot"] if "Rotate" in key else rc["def"]
        routes.append((pts, c, None))
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=args.blend)
    res_ = tuple(int(v) for v in args.res.split("x"))
    if args.topdown or args.views != "none":
        setup_world()
        for o in cols:
            o.hide_render = True
    if args.sunmap:
        setup_world()
        for o in cols:
            o.hide_render = True
        setup_render(8, (470, 500))
        cam = camera("TopS", (0.0, 120.0, 0.0), None, ortho=132.0)
        cam.data.clip_start = 120.0 - 6.0
        render(os.path.join(R.PREVIEW_DIR, "map_sunmap_tmp.png"))
    if args.topdown:
        setup_render(24, (940, 1000))
        cam = camera("Top", (0.0, 120.0, 0.0), None, ortho=132.0)
        cam.data.clip_start = 120.0 - 6.0
        raw = os.path.join(R.PREVIEW_DIR, "map_topdown_raw.png")
        render(raw)
        topdown_debug(W, raw, os.path.join(R.PREVIEW_DIR, "map_topdown_debug.png"), (940, 1000), routes)
    if args.views != "none":
        setup_render(args.samples, res_)
        for n, ((vx, vz), look, fov, flag) in VIEWS.items():
            if args.views == "all" or str(n) in args.views.split(","):
                vy = W.y_at(vx, vz, upper=(flag == "U")) + EYE
                camera(f"View{n}", (vx, vy, vz), look, fov)
                log(f"view {n}: eye at ({vx}, {vy:.2f}, {vz})")
                render(os.path.join(R.PREVIEW_DIR, f"map_view_{n}.png"))


STATS = {}


EYE = 1.6
# (x, z) of the player's feet, look-at target (Unity), fov; "U" = standing on a heaven balcony.
# Camera height = walk surface under the feet (floor / sidewalk / stairs / balcony) + 1.6 m eye height.
VIEWS = {
    1: ((-42.0, 17.3), (-28.0, 2.6, 26.0), 72, ""),         # A site from A Main (A Long door)
    2: ((11.8, -7.5), (-12.0, 3.6, 3.5), 72, ""),           # mid courtyard (subway kiosk, billboard, A link)
    3: ((28.5, 33.5), (40.0, 1.2, 18.0), 72, ""),           # B site from the defender side (B Back)
    4: ((-11.2, -52.6), (-12.8, 2.3, -39.0), 72, ""),       # attacker spawn: west exit towards A lobby
    5: ((-45.2, -18.9), (-45.0, 2.4, 20.0), 64, ""),        # A Long sniper lane
    6: ((8.0, -9.3), (-33.5, 97.0, 160.8), 80, ""),         # skyline from the mid courtyard (Namsan tower)
    7: ((-4.6, 29.6), (4.5, 2.2, 33.5), 74, ""),            # pavilion garden (defender side of mid)
    8: ((44.0, -3.5), (41.0, 2.0, 16.0), 72, ""),           # B Long towards the B site choke
    9: ((-9.5, 48.8), (1.0, 4.2, 57.5), 74, ""),            # defender spawn gatehouse
    10: ((-38.5, 29.2), (-29.0, 1.0, 16.0), 74, "U"),       # A heaven balcony over the site
    11: ((-18.6, 9.6), (-23.5, 1.2, 4.0), 74, ""),          # A link convenience store interior
    12: ((30.0, -12.5), (46.0, 1.4, -15.0), 74, ""),        # B garage interior
}

if __name__ == "__main__":
    main()
