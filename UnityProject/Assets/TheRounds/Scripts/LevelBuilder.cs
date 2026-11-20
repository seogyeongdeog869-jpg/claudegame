using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace TheRounds
{
    /// <summary>Everything the GameManager needs to know about a freshly built ward.</summary>
    public class LevelInfo
    {
        public Transform Root;
        public Vector3 PlayerSpawn;
        public float PlayerYaw;
        public Vector3 MonsterSpawn;
        public ElevatorProp Elevator;
        public readonly List<LockerProp> Lockers = new List<LockerProp>();
        public readonly List<FlickerLight> Lamps = new List<FlickerLight>();
        public readonly List<Interactable> Pickups = new List<Interactable>();
        public readonly List<Mesh> OwnedMeshes = new List<Mesh>();
    }

    /// <summary>
    /// Builds the whole ward from <see cref="MapData"/>: chunked wall/floor/ceiling meshes (so per-object
    /// light limits stay local), colliders, lamps, decals, props, lockers, elevator and pickups.
    /// </summary>
    public static class LevelBuilder
    {
        const int Chunk = 5;                 // cells per mesh chunk
        const float DecalOffset = 0.015f;
        const float FloorUVScale = 1f / 6f;  // floor/ceiling textures cover 2x2 cells

        public static LevelInfo Build(AudioDirector audio)
        {
            var info = new LevelInfo();
            var root = new GameObject("Ward7");
            info.Root = root.transform;

            BuildGeometry(info);
            BuildColliders(info);
            BuildLamps(info, audio);
            BuildDecals(info);
            BuildProps(info);
            BuildLockers(info);
            BuildElevator(info);
            BuildPickups(info);

            var p = MapData.FindFirst('P');
            info.PlayerSpawn = MapData.CellCenter(p);
            info.PlayerYaw = 90f; // facing +X, toward the first graffiti
            info.MonsterSpawn = MapData.CellCenter(MapData.FindFirst('M'));
            return info;
        }

        // ------------------------------------------------------------------ geometry
        static void BuildGeometry(LevelInfo info)
        {
            int w = MapData.Width, h = MapData.Height;
            var geo = new GameObject("Geometry").transform;
            geo.SetParent(info.Root, false);
            var mWall = MaterialLibrary.Get(MatId.Wall);
            var mBlood = MaterialLibrary.Get(MatId.WallBlood);
            var mFloor = MaterialLibrary.Get(MatId.Floor);
            var mCeil = MaterialLibrary.Get(MatId.Ceiling);
            var monster = MapData.FindFirst('M');

            var wall = new MeshBuilder();
            var blood = new MeshBuilder();
            var floor = new MeshBuilder();
            var ceil = new MeshBuilder();
            float cs = MapData.Cell, wh = MapData.WallHeight;

            for (int cy = 0; cy < h; cy += Chunk)
                for (int cx = 0; cx < w; cx += Chunk)
                {
                    wall.Clear(); blood.Clear(); floor.Clear(); ceil.Clear();
                    for (int y = cy; y < Mathf.Min(h, cy + Chunk); y++)
                        for (int x = cx; x < Mathf.Min(w, cx + Chunk); x++)
                        {
                            if (!MapData.IsFloor(x, y)) continue;
                            float x0 = x * cs, x1 = x0 + cs, z0 = y * cs, z1 = z0 + cs;

                            floor.AddQuad(new Vector3(x0, 0f, z0), new Vector3(x0, 0f, z1), new Vector3(x1, 0f, z1), new Vector3(x1, 0f, z0), Vector3.up,
                                new Vector2(x0, z0) * FloorUVScale, new Vector2(x0, z1) * FloorUVScale, new Vector2(x1, z1) * FloorUVScale, new Vector2(x1, z0) * FloorUVScale);
                            ceil.AddQuad(new Vector3(x0, wh, z0), new Vector3(x1, wh, z0), new Vector3(x1, wh, z1), new Vector3(x0, wh, z1), Vector3.down,
                                new Vector2(x0, z0) * FloorUVScale, new Vector2(x1, z0) * FloorUVScale, new Vector2(x1, z1) * FloorUVScale, new Vector2(x0, z1) * FloorUVScale);

                            for (int d = 0; d < 4; d++)
                            {
                                var dir = MapData.Dirs4[d];
                                if (!MapData.IsWall(x + dir.x, y + dir.y)) continue;
                                Vector3 wd = MapData.DirToWorld(dir);
                                Vector3 center = MapData.CellCenter(x, y, wh * 0.5f) + wd * (cs * 0.5f);
                                float hsh = Noise.Hash(x * 4 + d, y, 4711);
                                bool nearMonster = Mathf.Abs(x - monster.x) + Mathf.Abs(y - monster.y) <= 1;
                                bool bloody = hsh < 0.07f || (nearMonster && hsh < 0.6f);
                                Rect uv;
                                if (bloody)
                                {
                                    uv = new Rect(0.004f, 0.004f, 0.992f, 0.992f);
                                }
                                else
                                {
                                    int panel = Mathf.Min(ProcTextures.WallPanels - 1, (int)(Noise.Hash(x, y * 4 + d, 99) * ProcTextures.WallPanels));
                                    float aw = 128f * ProcTextures.WallPanels;
                                    uv = new Rect((panel * 128 + 0.5f) / aw, 0.5f / 128f, 127f / aw, 127f / 128f);
                                }
                                if (Noise.Hash(y, x * 4 + d, 7) > 0.5f) uv = new Rect(uv.xMax, uv.y, -uv.width, uv.height); // mirror for variety
                                (bloody ? blood : wall).AddRect(center, -wd, Vector3.up, cs, wh, uv);
                            }
                        }

                    string tag = "_" + cx + "_" + cy;
                    Emit(info, geo, wall, "Walls" + tag, mWall, true);
                    Emit(info, geo, blood, "BloodWalls" + tag, mBlood, true);
                    Emit(info, geo, floor, "Floor" + tag, mFloor, false);
                    Emit(info, geo, ceil, "Ceiling" + tag, mCeil, false);
                }
        }

        static void Emit(LevelInfo info, Transform parent, MeshBuilder mb, string name, Material mat, bool castShadows)
        {
            if (mb.IsEmpty) return;
            var mesh = mb.ToMesh(name);
            info.OwnedMeshes.Add(mesh);
            var go = MeshFactory.MeshObject(name, parent, mesh, mat, castShadows);
        }

        static void BuildColliders(LevelInfo info)
        {
            var colRoot = new GameObject("Colliders");
            colRoot.transform.SetParent(info.Root, false);
            float cs = MapData.Cell;
            int w = MapData.Width, h = MapData.Height;

            var floorCol = colRoot.AddComponent<BoxCollider>();
            floorCol.center = new Vector3(w * cs * 0.5f, -0.5f, h * cs * 0.5f);
            floorCol.size = new Vector3(w * cs, 1f, h * cs);

            var ceilCol = colRoot.AddComponent<BoxCollider>();
            ceilCol.center = new Vector3(w * cs * 0.5f, MapData.WallHeight + 0.5f, h * cs * 0.5f);
            ceilCol.size = new Vector3(w * cs, 1f, h * cs);

            // merge horizontal runs of wall cells into single boxes
            for (int y = 0; y < h; y++)
            {
                int x = 0;
                while (x < w)
                {
                    if (!MapData.IsWall(x, y)) { x++; continue; }
                    int start = x;
                    while (x < w && MapData.IsWall(x, y)) x++;
                    int len = x - start;
                    var bc = colRoot.AddComponent<BoxCollider>();
                    bc.center = new Vector3((start + len * 0.5f) * cs, MapData.WallHeight * 0.5f, (y + 0.5f) * cs);
                    bc.size = new Vector3(len * cs, MapData.WallHeight, cs);
                }
            }
        }

        // ------------------------------------------------------------------ lights
        static void BuildLamps(LevelInfo info, AudioDirector audio)
        {
            var lampRoot = new GameObject("Lamps").transform;
            lampRoot.SetParent(info.Root, false);
            var cells = MapData.FindAll('*');
            var metal = MaterialLibrary.Get(MatId.Metal);
            var tubeMat = MaterialLibrary.Get(MatId.Lamp);
            for (int i = 0; i < cells.Count; i++)
            {
                var c = cells[i];
                bool alongX = !(MapData.IsWall(c.x - 1, c.y) && MapData.IsWall(c.x + 1, c.y));
                var go = new GameObject("Lamp_" + i);
                go.transform.SetParent(lampRoot, false);
                go.transform.position = MapData.CellCenter(c, MapData.WallHeight);
                go.transform.rotation = Quaternion.Euler(0f, alongX ? 0f : 90f, 0f);

                MeshFactory.Part("Housing", go.transform, MeshFactory.Cube, metal, new Vector3(0f, -0.035f, 0f), new Vector3(1.5f, 0.07f, 0.36f), Vector3.zero, false);
                var tube = MeshFactory.Part("Tube", go.transform, MeshFactory.Cube, tubeMat, new Vector3(0f, -0.08f, 0f), new Vector3(1.3f, 0.035f, 0.2f), Vector3.zero, false);

                var lg = new GameObject("Light");
                lg.transform.SetParent(go.transform, false);
                lg.transform.localPosition = new Vector3(0f, -0.4f, 0f);
                var light = lg.AddComponent<Light>();
                light.type = LightType.Point;
                light.range = 7f;
                light.intensity = 1.5f;
                light.color = new Color(0.78f, 0.95f, 0.82f);
                light.shadows = LightShadows.None;
                light.renderMode = LightRenderMode.Auto;

                AudioSource hum = null;
                if (audio != null && audio.Hum != null)
                {
                    hum = go.AddComponent<AudioSource>();
                    hum.clip = audio.Hum;
                    hum.loop = true;
                    hum.spatialBlend = 1f;
                    hum.rolloffMode = AudioRolloffMode.Linear;
                    hum.minDistance = 1f;
                    hum.maxDistance = 9f;
                    hum.dopplerLevel = 0f;
                    hum.volume = 0.12f;
                    hum.playOnAwake = false;
                    hum.time = Random.Range(0f, 0.9f);
                    hum.Play();
                }

                var fl = go.AddComponent<FlickerLight>();
                fl.Lamp = light;
                fl.Tube = tube.GetComponent<Renderer>();
                fl.Hum = hum;
                fl.Heavy = (i % 2) == 1;
                info.Lamps.Add(fl);
            }
        }

        // ------------------------------------------------------------------ decals
        static void BuildDecals(LevelInfo info)
        {
            var mb = new MeshBuilder();
            // story graffiti (fixed spots)
            WallDecal(mb, new Vector2Int(3, 1), new Vector2Int(1, 0), ProcTextures.DecalDontRun, 2.4f, 0.6f, 1.75f, 0f);
            WallDecal(mb, new Vector2Int(20, 9), new Vector2Int(0, -1), ProcTextures.DecalLightsOff, 2.4f, 0.6f, 1.7f, 0f);
            WallDecal(mb, new Vector2Int(11, 8), new Vector2Int(-1, 0), ProcTextures.DecalDontLookBack, 2.6f, 0.65f, 1.8f, 0f);
            // blood around the Rounder's nest and the elevator room
            WallDecal(mb, new Vector2Int(16, 5), new Vector2Int(0, -1), ProcTextures.DecalHandA, 0.6f, 0.6f, 1.35f, -0.7f);
            WallDecal(mb, new Vector2Int(16, 5), new Vector2Int(0, -1), ProcTextures.DecalHandB, 0.6f, 0.6f, 1.05f, 0.5f);
            WallDecal(mb, new Vector2Int(16, 5), new Vector2Int(0, 1), ProcTextures.DecalSmear, 1.3f, 1.3f, 1.0f, 0.2f);
            WallDecal(mb, new Vector2Int(13, 8), new Vector2Int(1, 0), ProcTextures.DecalSmear, 1.2f, 1.2f, 1.2f, -0.4f);
            WallDecal(mb, new Vector2Int(2, 11), new Vector2Int(0, 1), ProcTextures.DecalHandA, 0.55f, 0.55f, 1.2f, 0.9f);

            // scattered prints and splatters (deterministic)
            var rng = new System.Random(1234);
            var floorCells = GridPathfinder.AllFloorCells();
            Rect[] pool = { ProcTextures.DecalHandA, ProcTextures.DecalHandB, ProcTextures.DecalSplatter, ProcTextures.DecalSmear };
            int placed = 0, guard = 0;
            while (placed < 12 && guard++ < 400)
            {
                var c = floorCells[rng.Next(floorCells.Count)];
                Vector2Int dir;
                if (!MapData.TryFindWallDir(c, out dir)) continue;
                if (MapData.At(c.x, c.y) != '.') continue;
                var r = pool[rng.Next(pool.Length)];
                float size = r == ProcTextures.DecalSmear ? 1.1f : 0.55f + (float)rng.NextDouble() * 0.25f;
                WallDecal(mb, c, dir, r, size, size, 0.8f + (float)rng.NextDouble() * 0.9f, ((float)rng.NextDouble() - 0.5f) * 1.6f);
                placed++;
            }

            // floor pools / drag marks
            FloorDecal(mb, MapData.CellCenter(16, 5) + new Vector3(0.3f, 0f, 0.2f), 1.6f, 20f);
            FloorDecal(mb, MapData.CellCenter(15, 5) + new Vector3(0.2f, 0f, -0.3f), 0.9f, 140f);
            FloorDecal(mb, MapData.CellCenter(12, 10), 1.2f, 70f);
            FloorDecal(mb, MapData.CellCenter(5, 13) + new Vector3(-0.5f, 0f, 0.4f), 1.0f, 200f);
            FloorDecal(mb, MapData.CellCenter(21, 9), 0.8f, 10f);
            FloorDecal(mb, MapData.CellCenter(3, 16) + new Vector3(0.4f, 0f, 0f), 1.1f, 300f);
            FloorDecal(mb, MapData.CellCenter(18, 16), 0.9f, 45f);

            if (mb.IsEmpty) return;
            var mesh = mb.ToMesh("Decals");
            info.OwnedMeshes.Add(mesh);
            MeshFactory.MeshObject("Decals", info.Root, mesh, MaterialLibrary.Get(MatId.Decal), false);
        }

        /// <summary>Quad on the wall face between floor cell <paramref name="cell"/> and its wall neighbour in <paramref name="dir"/>.</summary>
        static void WallDecal(MeshBuilder mb, Vector2Int cell, Vector2Int dir, Rect uv, float width, float height, float centerY, float along)
        {
            if (!MapData.IsFloor(cell) || !MapData.IsWall(cell.x + dir.x, cell.y + dir.y)) return;
            Vector3 wd = MapData.DirToWorld(dir);
            Vector3 n = -wd;
            Vector3 right = Vector3.Cross(Vector3.up, -n).normalized;
            Vector3 c = MapData.CellCenter(cell, centerY) + wd * (MapData.Cell * 0.5f - DecalOffset) + right * along;
            mb.AddRect(c, n, Vector3.up, width, height, uv);
        }

        static void FloorDecal(MeshBuilder mb, Vector3 center, float size, float yawDeg)
        {
            Quaternion q = Quaternion.Euler(0f, yawDeg, 0f);
            Vector3 up = q * Vector3.forward;
            mb.AddRect(center + Vector3.up * 0.01f, Vector3.up, up, size, size, ProcTextures.DecalSplatter);
        }

        // ------------------------------------------------------------------ props
        /// <summary>Position against the wall in direction dir, keeping 'depth' from the wall plane.</summary>
        static Vector3 AgainstWall(Vector2Int cell, Vector2Int dir, float halfDepth)
        {
            return MapData.CellCenter(cell) + MapData.DirToWorld(dir) * (MapData.Cell * 0.5f - halfDepth - 0.03f);
        }

        /// <summary>Yaw (degrees) that makes local +Z face away from a wall in map direction dir.</summary>
        static float YawAwayFrom(Vector2Int dir)
        {
            Vector3 away = -MapData.DirToWorld(dir);
            return Mathf.Atan2(away.x, away.z) * Mathf.Rad2Deg;
        }

        static void BuildProps(LevelInfo info)
        {
            var props = new GameObject("Props").transform;
            props.SetParent(info.Root, false);
            var rng = new System.Random(4321);
            var N = new Vector2Int(0, -1); var S = new Vector2Int(0, 1); var E = new Vector2Int(1, 0); var W = new Vector2Int(-1, 0);

            // beds: long axis along the wall
            PropFactory.Bed(props, AgainstWall(new Vector2Int(19, 3), E, 0.45f), 0f, rng);
            PropFactory.Bed(props, AgainstWall(new Vector2Int(5, 9), W, 0.45f) + new Vector3(0f, 0f, 0.3f), 180f, rng);
            PropFactory.Bed(props, AgainstWall(new Vector2Int(1, 5), W, 0.45f), 0f, rng);
            PropFactory.Bed(props, AgainstWall(new Vector2Int(9, 17), E, 0.45f), 180f, rng);
            PropFactory.Bed(props, AgainstWall(new Vector2Int(8, 13), N, 0.45f), 90f, rng);
            PropFactory.Bed(props, AgainstWall(new Vector2Int(13, 16), E, 0.45f) + new Vector3(0f, 0f, 0.4f), 0f, rng);

            PropFactory.Wheelchair(props, AgainstWall(new Vector2Int(23, 17), S, 0.4f), 200f);
            PropFactory.Wheelchair(props, AgainstWall(new Vector2Int(17, 11), W, 0.4f) + new Vector3(0f, 0f, -0.6f), 70f);
            PropFactory.IVStand(props, AgainstWall(new Vector2Int(21, 11), N, 0.25f) + new Vector3(0.6f, 0f, 0f), 20f);
            PropFactory.IVStand(props, AgainstWall(new Vector2Int(13, 14), E, 0.25f) + new Vector3(0f, 0f, -0.9f), 0f);
            PropFactory.IVStand(props, AgainstWall(new Vector2Int(19, 3), W, 0.25f) + new Vector3(0f, 0f, -0.8f), 0f);
            PropFactory.TippedChair(props, AgainstWall(new Vector2Int(1, 17), S, 0.4f) + new Vector3(0.4f, 0f, 0f), 35f);
            PropFactory.TippedChair(props, AgainstWall(new Vector2Int(15, 1), N, 0.4f) + new Vector3(-0.5f, 0f, 0f), 160f);
            PropFactory.TippedChair(props, AgainstWall(new Vector2Int(11, 9), W, 0.4f), 250f);
            PropFactory.Cart(props, AgainstWall(new Vector2Int(23, 1), E, 0.25f), YawAwayFrom(E));
            PropFactory.Cart(props, AgainstWall(new Vector2Int(6, 13), N, 0.25f) + new Vector3(-0.6f, 0f, 0f), YawAwayFrom(N));

            // loose paperwork everywhere
            var cells = GridPathfinder.AllFloorCells();
            for (int i = 0; i < 26; i++)
            {
                var c = cells[rng.Next(cells.Count)];
                Vector3 p = MapData.CellCenter(c) + new Vector3((float)rng.NextDouble() * 2.2f - 1.1f, 0f, (float)rng.NextDouble() * 2.2f - 1.1f);
                int sheets = 1 + rng.Next(3);
                for (int s = 0; s < sheets; s++)
                    PropFactory.FloorPaper(props, p + new Vector3((float)rng.NextDouble() * 0.5f, 0.001f * s, (float)rng.NextDouble() * 0.5f), (float)rng.NextDouble() * 360f);
            }
        }

        static void BuildLockers(LevelInfo info)
        {
            var parent = new GameObject("Lockers").transform;
            parent.SetParent(info.Root, false);
            var cells = MapData.FindAll('L');
            for (int i = 0; i < cells.Count; i++)
            {
                Vector2Int dir;
                if (!MapData.TryFindWallDir(cells[i], out dir)) dir = new Vector2Int(0, -1);
                var pos = AgainstWall(cells[i], dir, LockerProp.Depth * 0.5f);
                var locker = LockerProp.Build(parent, pos, YawAwayFrom(dir), "Locker_" + i);
                info.Lockers.Add(locker);
            }
        }

        static void BuildElevator(LevelInfo info)
        {
            var e = MapData.FindFirst('E');
            var dir = new Vector2Int(0, -1); // the design puts the doors on the north wall
            if (!MapData.IsWall(e.x + dir.x, e.y + dir.y)) MapData.TryFindWallDir(e, out dir);
            Vector3 pos = MapData.CellCenter(e) + MapData.DirToWorld(dir) * (MapData.Cell * 0.5f);
            info.Elevator = ElevatorProp.Build(info.Root, pos, YawAwayFrom(dir));
        }

        static void BuildPickups(LevelInfo info)
        {
            var parent = new GameObject("Pickups").transform;
            parent.SetParent(info.Root, false);
            var rng = new System.Random(99);

            var fuses = MapData.FindAll('F');
            for (int i = 0; i < fuses.Count; i++)
                info.Pickups.Add(PropFactory.Fuse(parent, ItemSpot(fuses[i], rng), (float)rng.NextDouble() * 360f, i));

            var bats = MapData.FindAll('B');
            for (int i = 0; i < bats.Count; i++)
                info.Pickups.Add(PropFactory.Battery(parent, ItemSpot(bats[i], rng), (float)rng.NextDouble() * 360f, i));

            var notes = MapData.FindAll('N');
            for (int i = 0; i < notes.Count; i++)
            {
                Vector2Int dir;
                Vector3 pos;
                float yaw;
                if (MapData.TryFindWallDir(notes[i], out dir))
                {
                    pos = AgainstWall(notes[i], dir, 0.23f);
                    yaw = YawAwayFrom(dir);
                }
                else
                {
                    pos = MapData.CellCenter(notes[i]);
                    yaw = 0f;
                }
                info.Pickups.Add(PropFactory.NoteStand(parent, pos, yaw, i));
            }
        }

        /// <summary>Items lie on the floor, nudged toward a wall so they are not dead centre.</summary>
        static Vector3 ItemSpot(Vector2Int cell, System.Random rng)
        {
            Vector3 p = MapData.CellCenter(cell);
            Vector2Int dir;
            if (MapData.TryFindWallDir(cell, out dir)) p += MapData.DirToWorld(dir) * 0.75f;
            p += new Vector3((float)rng.NextDouble() * 0.6f - 0.3f, 0f, (float)rng.NextDouble() * 0.6f - 0.3f);
            return p;
        }
    }
}
