using System.Collections.Generic;
using UnityEngine;

namespace TheRounds
{
    /// <summary>4-neighbour A* and BFS helpers on the ward grid (no NavMesh needed).</summary>
    public static class GridPathfinder
    {
        static int[] gScore;
        static int[] cameFrom;
        static bool[] closed;
        static readonly List<int> open = new List<int>(64);

        static void EnsureBuffers()
        {
            int n = MapData.Width * MapData.Height;
            if (gScore != null && gScore.Length == n) return;
            gScore = new int[n];
            cameFrom = new int[n];
            closed = new bool[n];
        }

        static int Index(int x, int y) { return y * MapData.Width + x; }

        /// <summary>Nearest floor cell to c (c itself if it is floor).</summary>
        public static Vector2Int NearestFloor(Vector2Int c)
        {
            if (MapData.IsFloor(c)) return c;
            for (int r = 1; r < 6; r++)
                for (int dy = -r; dy <= r; dy++)
                    for (int dx = -r; dx <= r; dx++)
                    {
                        var n = new Vector2Int(c.x + dx, c.y + dy);
                        if (MapData.IsFloor(n)) return n;
                    }
            return MapData.FindFirst('P');
        }

        /// <summary>
        /// A* from start to goal, inclusive of both cells. Returns null if unreachable.
        /// </summary>
        public static List<Vector2Int> FindPath(Vector2Int start, Vector2Int goal)
        {
            EnsureBuffers();
            start = NearestFloor(start);
            goal = NearestFloor(goal);
            int w = MapData.Width;
            for (int i = 0; i < gScore.Length; i++)
            {
                gScore[i] = int.MaxValue;
                cameFrom[i] = -1;
                closed[i] = false;
            }
            open.Clear();

            int s = Index(start.x, start.y);
            int g = Index(goal.x, goal.y);
            gScore[s] = 0;
            open.Add(s);

            while (open.Count > 0)
            {
                // Linear scan: the grid has ~240 floor cells, so this stays well under a millisecond.
                int bestI = 0;
                int bestF = int.MaxValue;
                for (int i = 0; i < open.Count; i++)
                {
                    int id = open[i];
                    int hx = Mathf.Abs(id % w - goal.x) + Mathf.Abs(id / w - goal.y);
                    int f = gScore[id] + hx;
                    if (f < bestF) { bestF = f; bestI = i; }
                }
                int cur = open[bestI];
                open.RemoveAt(bestI);
                if (cur == g) break;
                if (closed[cur]) continue;
                closed[cur] = true;

                int cx = cur % w, cy = cur / w;
                for (int d = 0; d < 4; d++)
                {
                    int nx = cx + MapData.Dirs4[d].x;
                    int ny = cy + MapData.Dirs4[d].y;
                    if (!MapData.IsFloor(nx, ny)) continue;
                    int ni = Index(nx, ny);
                    if (closed[ni]) continue;
                    int ng = gScore[cur] + 1;
                    if (ng < gScore[ni])
                    {
                        gScore[ni] = ng;
                        cameFrom[ni] = cur;
                        if (!open.Contains(ni)) open.Add(ni);
                    }
                }
            }

            if (s != g && cameFrom[g] < 0) return null;

            var path = new List<Vector2Int>();
            int c = g;
            path.Add(goal);
            while (c != s)
            {
                c = cameFrom[c];
                if (c < 0) return null;
                path.Add(new Vector2Int(c % w, c / w));
            }
            path.Reverse();
            return path;
        }

        /// <summary>All floor cells within the given number of grid steps (BFS).</summary>
        public static List<Vector2Int> CellsWithin(Vector2Int from, int steps)
        {
            var result = new List<Vector2Int>();
            var dist = new Dictionary<Vector2Int, int>();
            var q = new Queue<Vector2Int>();
            from = NearestFloor(from);
            dist[from] = 0;
            q.Enqueue(from);
            while (q.Count > 0)
            {
                var c = q.Dequeue();
                result.Add(c);
                int dc = dist[c];
                if (dc >= steps) continue;
                foreach (var d in MapData.Dirs4)
                {
                    var n = c + d;
                    if (!MapData.IsFloor(n) || dist.ContainsKey(n)) continue;
                    dist[n] = dc + 1;
                    q.Enqueue(n);
                }
            }
            return result;
        }

        static List<Vector2Int> allFloor;

        public static List<Vector2Int> AllFloorCells()
        {
            if (allFloor != null) return allFloor;
            allFloor = new List<Vector2Int>();
            for (int y = 0; y < MapData.Height; y++)
                for (int x = 0; x < MapData.Width; x++)
                    if (MapData.IsFloor(x, y)) allFloor.Add(new Vector2Int(x, y));
            return allFloor;
        }

        public static Vector2Int RandomFloorCell()
        {
            var cells = AllFloorCells();
            return cells[Random.Range(0, cells.Count)];
        }
    }
}
