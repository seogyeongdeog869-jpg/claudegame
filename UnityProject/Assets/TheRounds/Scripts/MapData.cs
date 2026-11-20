using System.Collections.Generic;
using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// The ward layout (design doc §1). 25 x 19 cells, 1 cell = 3 m, walls 3 m high.
    /// Cell (x, y) maps to world X = x*3 + 1.5, Z = y*3 + 1.5 (row index grows toward +Z).
    /// "North" in the map (y - 1) is therefore -Z in the world.
    /// </summary>
    public static class MapData
    {
        public const float Cell = 3f;
        public const float WallHeight = 3f;

        public static readonly string[] Rows =
        {
            "#########################",
            "#P..#...*B#.....#..*..F.#",
            "#...#.###.#.###.#.###...#",
            "#.....#N#...#L#...#.#####",
            "###.#.#.#####.#####.#...#",
            "#..*#.....*.....M..*..#.#",
            "#.###.###.#####.###.#.#.#",
            "#.#F#...#.#.E.#.#B#...#.#",
            "#.#.#.#.#.#...#.#.###.#.#",
            "#...#.#...#.*.#...#N....#",
            "#.#####.#.#...#.#.#.#####",
            "#.L.....#.##.##.#.....#F#",
            "####.####...*...#####.#.#",
            "#B.....#..#####...*...#.#",
            "#.###..#..#L..#..####...#",
            "#.#N#..##.#...#..#..#.#.#",
            "#.#..*....#...#.....#.#.#",
            "#...#..F..#.......L...#.#",
            "#########################",
        };

        public static int Width => Rows[0].Length;
        public static int Height => Rows.Length;

        /// <summary>N, E, S, W in map terms (N = y-1).</summary>
        public static readonly Vector2Int[] Dirs4 =
        {
            new Vector2Int(0, -1),
            new Vector2Int(1, 0),
            new Vector2Int(0, 1),
            new Vector2Int(-1, 0),
        };

        public static char At(int x, int y)
        {
            if (y < 0 || y >= Rows.Length) return '#';
            string row = Rows[y];
            if (x < 0 || x >= row.Length) return '#';
            return row[x];
        }

        public static bool IsWall(int x, int y) { return At(x, y) == '#'; }
        public static bool IsFloor(int x, int y) { return At(x, y) != '#'; }
        public static bool IsFloor(Vector2Int c) { return IsFloor(c.x, c.y); }

        public static Vector3 CellCenter(int x, int y, float height = 0f)
        {
            return new Vector3(x * Cell + Cell * 0.5f, height, y * Cell + Cell * 0.5f);
        }

        public static Vector3 CellCenter(Vector2Int c, float height = 0f)
        {
            return CellCenter(c.x, c.y, height);
        }

        public static Vector2Int WorldToCell(Vector3 p)
        {
            return new Vector2Int(Mathf.FloorToInt(p.x / Cell), Mathf.FloorToInt(p.z / Cell));
        }

        public static bool IsFloorAt(Vector3 p)
        {
            var c = WorldToCell(p);
            return IsFloor(c.x, c.y);
        }

        /// <summary>World direction (XZ) for a map direction. Map N (0,-1) is world -Z.</summary>
        public static Vector3 DirToWorld(Vector2Int d)
        {
            return new Vector3(d.x, 0f, d.y);
        }

        public static List<Vector2Int> FindAll(char ch)
        {
            var list = new List<Vector2Int>();
            for (int y = 0; y < Height; y++)
                for (int x = 0; x < Width; x++)
                    if (At(x, y) == ch) list.Add(new Vector2Int(x, y));
            return list;
        }

        public static Vector2Int FindFirst(char ch)
        {
            for (int y = 0; y < Height; y++)
                for (int x = 0; x < Width; x++)
                    if (At(x, y) == ch) return new Vector2Int(x, y);
            return new Vector2Int(1, 1);
        }

        /// <summary>First wall neighbour in the given preference order (N,S,W,E by default).</summary>
        public static bool TryFindWallDir(Vector2Int c, out Vector2Int dir)
        {
            Vector2Int[] order = { Dirs4[0], Dirs4[2], Dirs4[3], Dirs4[1] };
            foreach (var d in order)
            {
                if (IsWall(c.x + d.x, c.y + d.y)) { dir = d; return true; }
            }
            dir = Vector2Int.zero;
            return false;
        }

        /// <summary>
        /// Grid DDA (Amanatides &amp; Woo) on the XZ plane. True if no wall cell lies on the segment a-b.
        /// </summary>
        public static bool LineOfSight(Vector3 a, Vector3 b)
        {
            float ax = a.x / Cell, az = a.z / Cell;
            float bx = b.x / Cell, bz = b.z / Cell;
            int x = Mathf.FloorToInt(ax), y = Mathf.FloorToInt(az);
            int ex = Mathf.FloorToInt(bx), ey = Mathf.FloorToInt(bz);
            float dx = bx - ax, dz = bz - az;
            int stepX = dx > 0f ? 1 : -1;
            int stepY = dz > 0f ? 1 : -1;
            float tDeltaX = Mathf.Abs(dx) > 1e-6f ? Mathf.Abs(1f / dx) : float.PositiveInfinity;
            float tDeltaY = Mathf.Abs(dz) > 1e-6f ? Mathf.Abs(1f / dz) : float.PositiveInfinity;
            float tMaxX = float.IsInfinity(tDeltaX) ? float.PositiveInfinity
                : (dx > 0f ? (x + 1 - ax) : (ax - x)) * tDeltaX;
            float tMaxY = float.IsInfinity(tDeltaY) ? float.PositiveInfinity
                : (dz > 0f ? (y + 1 - az) : (az - y)) * tDeltaY;

            for (int guard = 0; guard < 256; guard++)
            {
                if (IsWall(x, y)) return false;
                if (x == ex && y == ey) return true;
                if (tMaxX < tMaxY)
                {
                    if (tMaxX > 1f) return true;
                    x += stepX;
                    tMaxX += tDeltaX;
                }
                else
                {
                    if (tMaxY > 1f) return true;
                    y += stepY;
                    tMaxY += tDeltaY;
                }
            }
            return true;
        }

        /// <summary>
        /// True if a body of the given radius can move in a straight line from a to b
        /// (samples the centre line and both side lines against the grid).
        /// </summary>
        public static bool ClearPath(Vector3 a, Vector3 b, float radius)
        {
            Vector3 d = b - a;
            d.y = 0f;
            float len = d.magnitude;
            if (len < 0.01f) return true;
            Vector3 dir = d / len;
            Vector3 side = new Vector3(-dir.z, 0f, dir.x) * radius;
            int steps = Mathf.CeilToInt(len / 0.35f);
            for (int i = 0; i <= steps; i++)
            {
                Vector3 p = a + d * (i / (float)steps);
                if (!IsFloorAt(p) || !IsFloorAt(p + side) || !IsFloorAt(p - side)) return false;
            }
            return true;
        }
    }
}
