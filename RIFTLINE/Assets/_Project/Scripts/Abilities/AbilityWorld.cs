using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Registry of live ability objects: vision blockers for line-of-sight tests and round cleanup.</summary>
    public static class AbilityWorld
    {
        static readonly List<VisionBlocker> blockers = new List<VisionBlocker>();
        static readonly List<GameObject> objects = new List<GameObject>();

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        static void ResetStatics()
        {
            blockers.Clear();
            objects.Clear();
        }

        public static VisionBlocker AddBlocker(Vector3 a, Vector3 b, float radius, float duration)
        {
            var v = new VisionBlocker { A = a, B = b, Radius = radius, Until = Time.time + duration };
            blockers.Add(v);
            return v;
        }

        public static void Track(GameObject go) => objects.Add(go);

        /// <summary>Does any smoke/fire wall block the sight line?</summary>
        public static bool BlocksVision(Vector3 from, Vector3 to)
        {
            for (int i = blockers.Count - 1; i >= 0; i--)
            {
                var b = blockers[i];
                if (!b.Alive) { blockers.RemoveAt(i); continue; }
                if (b.Intersects(from, to)) return true;
            }
            return false;
        }

        public static bool InsideBlocker(Vector3 p)
        {
            foreach (var b in blockers)
                if (b.Alive && b.Contains(p)) return true;
            return false;
        }

        public static void ClearAll()
        {
            blockers.Clear();
            foreach (var go in objects)
                if (go != null) Object.Destroy(go);
            objects.Clear();
        }

        /// <summary>Full sight test: walls, ability walls and smokes.</summary>
        public static bool LineOfSight(Vector3 from, Vector3 to)
        {
            if (Physics.Linecast(from, to, GameLayers.SolidMask, QueryTriggerInteraction.Ignore)) return false;
            return !BlocksVision(from, to);
        }
    }
}
