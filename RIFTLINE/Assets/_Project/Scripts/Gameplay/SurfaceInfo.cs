using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Surface material of a collider, read from the map's collision naming "COL_&lt;Surface&gt;_n".</summary>
    public static class SurfaceInfo
    {
        static readonly Dictionary<int, string> cache = new Dictionary<int, string>();

        public static string Of(Collider c)
        {
            if (c == null) return "Concrete";
            int id = c.GetInstanceID();
            if (cache.TryGetValue(id, out var s)) return s;
            s = "Concrete";
            if (c.gameObject.layer == GameLayers.Ability)
                s = "Crystal";
            else
            {
                string n = c.name;
                if (n.StartsWith("COL_"))
                {
                    int end = n.IndexOf('_', 4);
                    s = end > 4 ? n.Substring(4, end - 4) : n.Substring(4);
                }
            }
            cache[id] = s;
            return s;
        }

        /// <summary>Impact sound set for a surface.</summary>
        public static string ImpactSound(string surface)
        {
            switch (surface)
            {
                case "Metal": return "imp_metal_" + Random.Range(1, 4);
                case "Wood": return "imp_wood_" + Random.Range(1, 3);
                case "Glass":
                case "Crystal": return "imp_glass_1";
                case "Dirt": return "imp_dirt_1";
                default: return "imp_concrete_" + Random.Range(1, 4);
            }
        }

        public static string FootstepSound(string surface) =>
            (surface == "Metal" ? "foot_metal_" : "foot_concrete_") + Random.Range(1, 5);
    }
}
