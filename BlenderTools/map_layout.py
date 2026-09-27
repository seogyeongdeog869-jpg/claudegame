"""HANSEONG — gameplay layout as data (UNITY coordinates: +X east, +Z north = defender side, +Y up).

Rects are (x0, z0, x1, z1) in meters, every coordinate a multiple of 0.5 (the analysis grid).
Everything inside BOUNDS that is not a walkable floor/stair/deck becomes solid building mass
(so the play space is closed by construction). build_map.py turns this into geometry + collision,
maplib.LayoutGrid rasterises it for path lengths, sightlines, the minimap and the debug preview.
"""

GRID = 0.25                              # analysis raster (m)
BOUNDS = (-62.0, -66.0, 62.0, 66.0)      # building block; skyline outside
RUN_SPEED = 6.75
MIN_WALL = 4.5
MIN_BOUNDARY = 8.0

# ----------------------------------------------------------------------------- walkable floors
# surf: asphalt | tile | concrete | stone | wood | metal | gravel      (COL surface derived from it)
# style/zone only drive visuals and callouts.
FLOORS = [
    # --- attacker spawn: bus terminal yard, three exits on the north side ----------------------
    dict(n="AS", r=(-13, -60, 13, -49), y=0.0, surf="asphalt"),
    dict(n="AS_W", r=(-14.5, -49.5, -9, -38), y=0.0, surf="tile"),
    dict(n="AS_N", r=(-2.5, -49.5, 2.5, -42), y=0.0, surf="tile"),
    dict(n="AS_E", r=(9, -49.5, 14.5, -38), y=0.0, surf="tile"),
    # --- A lobby + A main (street, corner, then A Long beside the site) --------------------------
    dict(n="A_Lobby", r=(-37, -44, -14, -30), y=0.0, surf="asphalt"),
    dict(n="A_Main_1", r=(-37, -30.5, -29, -14), y=0.0, surf="asphalt"),
    dict(n="A_Main_2", r=(-48, -20, -29, -14), y=0.0, surf="asphalt"),
    dict(n="A_Long", r=(-48, -20, -42, 23), y=0.0, surf="asphalt"),
    dict(n="A_Door", r=(-42.5, 15, -40.5, 20), y=0.0, surf="tile"),
    # --- A site (market square) --------------------------------------------------------------
    dict(n="A_Site", r=(-41, 12, -24, 30), y=0.0, surf="tile"),
    dict(n="A_Stage", r=(-36, 12, -31, 15), y=1.0, surf="wood"),
    # --- A link (mid -> A through the convenience store) -------------------------------------
    dict(n="A_Link_Store", r=(-24, 3, -17.5, 11), y=0.0, surf="tile"),
    dict(n="A_Link_Alley", r=(-23, 10.5, -19, 21), y=0.0, surf="tile"),
    dict(n="A_Link_Door", r=(-24.5, 16, -22.5, 21), y=0.0, surf="tile"),
    # --- mid ----------------------------------------------------------------------------------
    dict(n="Mid_Square", r=(-7, -42.5, 7, -32.5), y=0.0, surf="tile"),
    dict(n="Mid_Bottom", r=(-3.5, -33, 3.5, -10), y=0.0, surf="tile"),
    dict(n="Mid_Court", r=(-14, -10, 14, 10), y=-1.5, surf="tile"),
    dict(n="Mid_Court_N", r=(-4, 9.5, 14, 12), y=-1.5, surf="tile"),
    dict(n="Mid_Top_Plaza", r=(-4, 12, 12, 21), y=0.0, surf="stone"),
    dict(n="Mid_Gate", r=(7.5, 20.5, 12, 30), y=0.0, surf="stone"),
    dict(n="Garden", r=(-6, 26, 7.5, 42), y=0.0, surf="gravel"),
    # --- B lobby + B main + garage -------------------------------------------------------------
    dict(n="B_Lobby", r=(14, -44, 36, -30), y=0.0, surf="asphalt"),
    dict(n="B_Main_1", r=(28, -30.5, 36, -18), y=0.0, surf="asphalt"),
    dict(n="B_Garage", r=(28, -18.5, 47, -10), y=0.0, surf="concrete"),
    dict(n="B_Main_2", r=(41, -10.5, 47, 12), y=0.0, surf="asphalt"),
    dict(n="B_Choke", r=(41, 11.5, 45, 17), y=0.0, surf="concrete"),
    # --- B site (container yard) ---------------------------------------------------------------
    dict(n="B_Site", r=(26, 16.5, 45, 33), y=0.0, surf="concrete"),
    dict(n="B_Dock", r=(28, 16.5, 34, 19.5), y=1.2, surf="concrete"),
    # --- B link (market street) ------------------------------------------------------------------
    dict(n="B_Link", r=(17.5, -6.5, 24, 21), y=0.0, surf="tile"),
    dict(n="B_Link_Door", r=(23.5, 16.5, 26.5, 21), y=0.0, surf="tile"),
    # --- defender side ---------------------------------------------------------------------------
    dict(n="DS", r=(-13, 48, 13, 53.5), y=0.0, surf="stone"),
    dict(n="DS_Wing_W", r=(-13, 53, -3.5, 61), y=0.0, surf="stone"),
    dict(n="DS_Wing_E", r=(3.5, 53, 13, 61), y=0.0, surf="stone"),
    dict(n="DS_W", r=(-18.5, 54, -12.5, 59), y=0.0, surf="stone"),
    dict(n="DS_S", r=(2, 41.5, 7, 48.5), y=0.0, surf="stone"),
    dict(n="DS_E", r=(12.5, 54, 18.5, 59), y=0.0, surf="stone"),
    dict(n="A_CT", r=(-25.5, 41.5, -16, 47), y=0.0, surf="asphalt"),
    dict(n="A_CT_N", r=(-22, 46.5, -16, 60), y=0.0, surf="asphalt"),
    dict(n="A_Back", r=(-31, 29.5, -25.5, 46), y=0.0, surf="asphalt"),
    dict(n="A_Heaven_Land", r=(-41, 32, -37, 37), y=3.0, surf="wood"),
    dict(n="B_CT", r=(16, 41.5, 25.5, 47), y=0.0, surf="asphalt"),
    dict(n="B_CT_N", r=(16, 46.5, 22, 60), y=0.0, surf="asphalt"),
    dict(n="B_Back", r=(25.5, 32.5, 31, 46), y=0.0, surf="asphalt"),
    dict(n="B_Heaven_Land", r=(37, 34, 45, 39), y=3.0, surf="metal"),
]

# stairs: collision = smooth ramp. 'up' = compass direction of ascent.
STAIRS = [
    dict(n="Mid_Bottom_Stairs", r=(-3.5, -10, 3.5, -6.5), y0=-1.5, y1=0.0, up="S", surf="stone"),
    dict(n="Mid_Top_Stairs", r=(3, 8.5, 10, 12), y0=-1.5, y1=0.0, up="N", surf="stone"),
    dict(n="A_Link_Stairs", r=(-18, 5, -14, 10), y0=-1.5, y1=0.0, up="W", surf="stone"),
    dict(n="B_Link_Stairs", r=(14, -6, 18, -1), y0=-1.5, y1=0.0, up="E", surf="stone"),
    dict(n="A_Heaven_Stairs", r=(-37, 34, -31, 37), y0=0.0, y1=3.0, up="W", surf="wood"),
    dict(n="B_Heaven_Stairs", r=(31, 36, 37, 39), y0=0.0, y1=3.0, up="E", surf="metal"),
    dict(n="A_Stage_Steps", r=(-31, 12, -29, 15), y0=0.0, y1=1.0, up="W", surf="wood"),
    dict(n="B_Dock_Ramp", r=(34, 16.5, 36.5, 19.5), y0=0.0, y1=1.2, up="W", surf="concrete"),
]

# decks: walkable slabs; where a floor lies below they are balconies with open space beneath.
DECKS = [
    dict(n="A_Heaven", r=(-41, 26, -32.5, 32), y=3.0, t=0.3, surf="wood",
         pillars=[(-40.6, 26.4), (-36.6, 26.4), (-32.9, 26.4)]),
    dict(n="B_Heaven", r=(35.5, 28, 45, 34), y=3.0, t=0.3, surf="metal",
         pillars=[(35.9, 28.4), (40.2, 28.4), (44.6, 28.4)]),
]

# railing gaps (x0, z0, x1, z1): drop-down spots from the heaven balconies into the sites
RAIL_GAPS = [(-39.2, 25.5, -37.8, 26.5), (41.4, 27.5, 42.8, 28.5)]

# covered walkable areas (ceiling height above the floor); building mass continues above.
COVERED = [
    dict(n="A_Link_Store", r=(-24, 3, -17.5, 11), ceil=3.6),
    dict(n="B_Garage", r=(28, -18.5, 47, -10), ceil=4.2),
]

# cover / props with collision. c=(x, z) center, s=(sx, height, sz). y = floor under center.
COVER = [
    # attacker spawn bus + defender spawn monument (sightline blockers)
    dict(k="bus", c=(0.0, -57.0), s=(10.5, 3.1, 2.6)),
    # A Long / B Long crouch cover (keeps the lanes playable without blocking the sniper line)
    dict(k="scooter", c=(-47.65, -4.0), s=(0.7, 1.15, 1.8)),
    dict(k="crate", c=(-42.55, 3.0), s=(1.1, 1.0, 1.1)),
    dict(k="stall", c=(-47.4, 12.0), s=(1.2, 1.05, 2.4), awning="M_Map_AwningYellow"),
    dict(k="crate", c=(46.4, -2.5), s=(1.2, 1.0, 1.2)),
    dict(k="crate", c=(41.65, 6.5), s=(1.3, 1.5, 1.3)),
    dict(k="scooter", c=(46.65, 7.5), s=(0.7, 1.15, 1.8)),
    dict(k="newsstand", c=(0.0, -38.0), s=(8.0, 2.4, 1.6)),
    dict(k="foodtruck", c=(-22.5, -35.5), s=(5.0, 2.6, 2.2)),
    dict(k="foodtruck", c=(22.5, -35.5), s=(5.0, 2.6, 2.2)),

    # A site
    dict(k="crate", c=(-33.0, 19.0), s=(2.0, 2.0, 2.0)),
    dict(k="crate", c=(-31.4, 18.6), s=(1.2, 1.0, 1.2)),
    dict(k="generator", c=(-40.0, 22.6), s=(2.0, 2.6, 1.6)),
    dict(k="crate", c=(-36.4, 16.8), s=(1.5, 1.5, 1.5)),
    dict(k="stall", c=(-34.5, 23.0), s=(3.2, 1.05, 1.3)),
    dict(k="truck", c=(-27.0, 24.0), s=(1.9, 2.3, 4.8)),
    dict(k="planter", c=(-27.5, 17.5), s=(1.4, 1.0, 3.0)),
    # mid
    dict(k="kiosk", c=(1.5, 1.5), s=(11.0, 3.4, 5.0)),
    dict(k="planter", c=(-9.0, -3.0), s=(1.4, 1.0, 3.0)),
    dict(k="planter", c=(9.0, 5.5), s=(1.4, 1.0, 3.0)),
    dict(k="crate", c=(-8.5, 7.5), s=(1.5, 1.5, 1.5)),
    dict(k="pavilion", c=(4.5, 33.0), s=(6.0, 2.6, 5.0)),
    dict(k="wall", c=(4.5, 38.5), s=(7.0, 2.6, 0.6)),
    # B garage pillars
    dict(k="pillar", c=(33.0, -14.2), s=(0.8, 4.2, 0.8)),
    dict(k="pillar", c=(38.5, -14.2), s=(0.8, 4.2, 0.8)),
    dict(k="pillar", c=(44.0, -14.2), s=(0.8, 4.2, 0.8)),
    # B site
    dict(k="container2", c=(41.95, 21.4), s=(6.1, 5.2, 2.44)),
    dict(k="container", c=(30.5, 26.0), s=(2.44, 2.6, 6.1)),
    dict(k="crate", c=(34.2, 22.8), s=(1.2, 1.0, 1.2)),
    dict(k="crate", c=(35.55, 23.0), s=(1.5, 1.5, 1.5)),
    dict(k="crate", c=(40.5, 25.3), s=(2.0, 2.0, 2.0)),
]

# ----------------------------------------------------------------------------- gameplay data
SPAWNS = {
    "attack": [(-9.0, -52.5, 0), (-5.5, -52.5, 0), (-2.0, -52.5, 0), (2.0, -52.5, 0), (5.5, -52.5, 0),
               (9.0, -52.5, 0)],
    "defend": [(-8.0, 57.0, 180), (-8.0, 51.0, 180), (-2.5, 51.0, 180), (2.5, 51.0, 180), (8.0, 51.0, 180),
               (8.0, 57.0, 180)],
}
# spawn barriers (x0, z0, x1, z1) — closes each spawn exit during the buy phase
SPAWN_BARRIERS = {
    "attack": [(-14.5, -48.6, -9.0, -48.2), (-2.5, -48.6, 2.5, -48.2), (9.0, -48.6, 14.5, -48.2)],
    "defend": [(2.0, 46.5, 7.0, 46.9), (-14.0, 54.0, -13.6, 59.0), (13.6, 54.0, 14.0, 59.0)],
}

ZONES = [   # (callout, rect, y0, y1) — boxes are listed specific-first (C# may take the first match)
    ("A Heaven", (-41, 26, -31, 39), 2.9, 7.0),
    ("A Hell", (-41, 26, -32.5, 30), -1.0, 2.9),
    ("B Heaven", (31, 28, 45, 39), 2.9, 7.0),
    ("B Hell", (35.5, 28, 45, 33), -1.0, 2.9),
    ("Attacker Spawn", (-14.5, -60, 14.5, -49), -1.0, 6.0),
    ("A Lobby", (-37, -44, -14, -30), -1.0, 6.0),
    ("A Main", (-48, -30.5, -29, -14), -1.0, 6.0),
    ("A Long", (-48, -14, -40.5, 23), -1.0, 6.0),
    ("A Site", (-41, 12, -24, 30), -1.0, 6.0),
    ("A Link", (-24.5, 3, -14, 23), -2.5, 6.0),
    ("A Back", (-31, 29.5, -16, 60), -1.0, 6.0),
    ("Mid Square", (-7, -42.5, 7, -32.5), -1.0, 6.0),
    ("Mid Bottom", (-3.5, -33, 3.5, -6.5), -2.5, 6.0),
    ("Mid Courtyard", (-14, -10, 14, 12), -2.5, 6.0),
    ("Mid Top", (-4, 12, 12, 30), -1.0, 6.0),
    ("Pavilion", (-6, 26, 7.5, 42), -1.0, 6.0),
    ("Defender Spawn", (-18.5, 41.5, 18.5, 61), -1.0, 6.0),
    ("B Lobby", (14, -44, 36, -30), -1.0, 6.0),
    ("B Main", (28, -30.5, 36, -18.5), -1.0, 6.0),
    ("B Garage", (28, -18.5, 47, -10), -1.0, 6.0),
    ("B Long", (40, -10, 47, 17), -1.0, 6.0),
    ("B Site", (26, 16.5, 45, 33), -1.0, 6.0),
    ("B Link", (14, -8.5, 26.5, 23.5), -2.5, 6.0),
    ("B Back", (16, 32.5, 31, 60), -1.0, 6.0),
]

SITES = {
    "A": dict(center=(-32.75, 20.9), plant=(-38.0, 16.0, -27.5, 25.8)),
    "B": dict(center=(35.5, 24.5), plant=(30.0, 20.0, 41.0, 29.0)),
}

# ----------------------------------------------------------------------------- bot tactical points
# (x, z) or (x, z, yawDeg); a trailing "U" flag = on the upper walk layer (heaven balcony).
# y is resolved from the built height map (floor, sidewalk, platform or balcony height).
TACTICAL = {
    "A": dict(
        plantSpots=[(-35.0, 19.2), (-30.0, 22.5), (-35.5, 25.0), (-31.5, 16.2)],
        defenderHolds=[(-36.5, 27.2, 208, "U"), (-39.2, 27.6, 194), (-26.2, 28.3, 235), (-39.9, 24.8, 111),
                       (-28.5, 31.2, 159)],
        attackerStaging=[(-45.0, 8.0), (-21.0, 13.0), (-20.5, 6.5)],
        entryPoints=[(-41.5, 17.5), (-23.5, 18.5)],
        smokeTargets=[(-36.5, 27.4), (-28.3, 30.5), (-27.5, 20.8)],
        postPlant=[(-41.5, 16.0, 65), (-22.8, 19.5, 273), (-34.0, 13.4, 7), (-40.0, 20.4, 106)],
        retakeStaging=[(-28.5, 40.0), (-39.0, 35.0), (-21.0, 44.0)],
    ),
    "B": dict(
        plantSpots=[(35.5, 25.2), (38.0, 23.6), (33.0, 21.0), (36.5, 28.8)],
        defenderHolds=[(39.5, 29.5, 166, "U"), (43.5, 30.0, 182), (29.5, 18.0, 104), (28.0, 27.2, 129),
                       (28.5, 32.2, 180)],
        attackerStaging=[(43.5, 2.0), (20.5, 12.0), (44.0, -8.0)],
        entryPoints=[(43.0, 15.5), (25.5, 18.8)],
        smokeTargets=[(40.0, 27.5), (28.5, 31.5), (31.0, 18.0)],
        postPlant=[(43.0, 16.0, 320), (25.2, 19.0, 60), (42.0, 19.3, 311), (32.0, 18.0, 27)],
        retakeStaging=[(28.0, 40.0), (41.0, 36.5), (20.0, 44.0)],
    ),
}
MID_HOLDS = [(-1.0, 13.0, 180), (8.0, 13.6, 190), (-10.0, 8.5, 165), (0.0, -11.0, 0), (0.0, -34.0, 0),
             (18.5, -3.5, 270), (-18.5, 7.5, 90), (11.5, 16.0, 200)]
LURK_SPOTS = [(-21.0, 5.0, 90), (-3.0, 33.0, 0), (20.5, 3.0, 0), (-20.0, 44.0, 270), (37.0, -12.0, 45),
              (-44.5, -8.0, 0), (20.0, 44.0, 90)]
RANGE_FIRING_LINE = (-45.0, -16.0, 0)
RANGE_TARGETS = [(-46.2, 4.0), (-43.6, 6.0), (-45.0, 9.0), (-46.2, 11.5), (-43.6, 12.5), (-45.0, 14.0)]
PROBES = [("A Site", (-32.5, 21.0), (19, 10, 20)), ("A Main", (-38.0, -12.0), (22, 10, 50)),
          ("Mid", (0.0, 1.0), (30, 10, 26)), ("Mid Top", (2.0, 30.0), (24, 10, 36)),
          ("B Site", (35.5, 24.5), (21, 10, 19)), ("B Main", (36.0, -16.0), (24, 10, 50)),
          ("Attacker Spawn", (0.0, -48.0), (40, 10, 26)), ("Defender Spawn", (0.0, 50.0), (60, 10, 26))]
