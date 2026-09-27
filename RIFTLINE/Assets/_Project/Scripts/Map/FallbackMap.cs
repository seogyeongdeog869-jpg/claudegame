using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Compact three-lane, two-site blockout used only when the Blender map (FBX/JSON) is missing,
    /// so the game always has a playable arena.
    /// </summary>
    public static class FallbackMap
    {
        public static GameObject Build(out MapData data)
        {
            var root = new GameObject("Map_Fallback");
            var floor = MaterialLibrary.Lit("Fallback_Floor", UITheme.Hex("8C8479"), 0f, 0.25f);
            var wall = MaterialLibrary.Lit("Fallback_Wall", UITheme.Hex("C9BBA6"), 0f, 0.2f);
            var crate = MaterialLibrary.Lit("Fallback_Crate", UITheme.Hex("9A6B3F"), 0f, 0.3f);
            var siteA = MaterialLibrary.Emissive("Fallback_SiteA", UITheme.Hex("FFB020"), 2f);
            var siteB = MaterialLibrary.Emissive("Fallback_SiteB", UITheme.Hex("00F0FF"), 2f);

            void Block(Vector3 center, Vector3 size, Material m)
            {
                var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
                go.name = "Block";
                go.transform.SetParent(root.transform, false);
                go.transform.position = center;
                go.transform.localScale = size;
                go.GetComponent<Renderer>().sharedMaterial = m;
                go.isStatic = true;
            }

            void Wall(float x0, float z0, float x1, float z1, float h = 6f)
            {
                var c = new Vector3((x0 + x1) / 2f, h / 2f, (z0 + z1) / 2f);
                var s = new Vector3(Mathf.Max(0.6f, Mathf.Abs(x1 - x0)), h, Mathf.Max(0.6f, Mathf.Abs(z1 - z0)));
                Block(c, s, wall);
            }

            Block(new Vector3(0f, -0.5f, 0f), new Vector3(92f, 1f, 112f), floor);
            Wall(-46f, -56f, -46f, 56f, 9f);
            Wall(46f, -56f, 46f, 56f, 9f);
            Wall(-46f, -56f, 46f, -56f, 9f);
            Wall(-46f, 56f, 46f, 56f, 9f);
            // lane dividers with doorways (mid links at z = 8..13)
            Wall(-16f, -40f, -16f, 8f);
            Wall(-16f, 13f, -16f, 20f);
            Wall(16f, -40f, 16f, 8f);
            Wall(16f, 13f, 16f, 20f);
            // spawn fronts
            Wall(-46f, -40f, -24f, -40f);
            Wall(-8f, -40f, 8f, -40f);
            Wall(24f, -40f, 46f, -40f);
            Wall(-46f, 40f, -26f, 40f);
            Wall(-6f, 40f, 6f, 40f);
            Wall(26f, 40f, 46f, 40f);
            // site cover
            foreach (float sx in new[] { -30f, 30f })
            {
                Block(new Vector3(sx - 4f, 0.5f, 26f), new Vector3(2f, 1f, 2f), crate);
                Block(new Vector3(sx + 5f, 1f, 30f), new Vector3(2f, 2f, 2f), crate);
                Block(new Vector3(sx, 0.75f, 33f), new Vector3(4f, 1.5f, 1.4f), crate);
                Block(new Vector3(sx + 1f, 0.02f, 28f), new Vector3(8f, 0.04f, 8f), sx < 0 ? siteA : siteB);
            }
            Block(new Vector3(0f, 1f, 0f), new Vector3(3f, 2f, 3f), crate);
            Block(new Vector3(-5f, 0.5f, 18f), new Vector3(2f, 1f, 2f), crate);
            Block(new Vector3(6f, 0.5f, -12f), new Vector3(2f, 1f, 2f), crate);

            data = new MapData { Name = "BLOCKOUT", Model = null, MinimapImage = null, MinimapMin = new Vector2(-46f, -56f), MinimapMax = new Vector2(46f, 56f) };
            for (int i = 0; i < 6; i++)
            {
                data.AttackSpawns.Add(new MapPoint(new Vector3(-10f + i * 4f, 0f, -48f), 0f));
                data.DefendSpawns.Add(new MapPoint(new Vector3(-10f + i * 4f, 0f, 48f), 180f));
            }
            data.AttackBarriers.Add(new Bounds(new Vector3(-16f, 3f, -40f), new Vector3(16f, 6f, 0.5f)));
            data.AttackBarriers.Add(new Bounds(new Vector3(16f, 3f, -40f), new Vector3(16f, 6f, 0.5f)));
            data.DefendBarriers.Add(new Bounds(new Vector3(-16f, 3f, 40f), new Vector3(20f, 6f, 0.5f)));
            data.DefendBarriers.Add(new Bounds(new Vector3(16f, 3f, 40f), new Vector3(20f, 6f, 0.5f)));
            foreach (var (id, x) in new[] { ("A", -30f), ("B", 30f) })
            {
                var s = new SiteData { Id = id, Center = new Vector3(x, 0f, 28f), PlantZone = new Bounds(new Vector3(x + 1f, 0.5f, 28f), new Vector3(8f, 2f, 8f)) };
                s.PlantSpots.Add(new Vector3(x + 1f, 0f, 28f));
                s.PlantSpots.Add(new Vector3(x - 1f, 0f, 29f));
                s.DefenderHolds.Add(new MapPoint(new Vector3(x + 5f, 0f, 36f), 200f));
                s.DefenderHolds.Add(new MapPoint(new Vector3(x - 6f, 0f, 34f), 160f));
                s.AttackerStaging.Add(new Vector3(x, 0f, -8f));
                s.EntryPoints.Add(new Vector3(x, 0f, 14f));
                s.EntryPoints.Add(new Vector3(x * 0.5f, 0f, 10f));
                s.SmokeTargets.Add(new Vector3(x, 1.5f, 38f));
                s.SmokeTargets.Add(new Vector3(x * 0.55f, 1.5f, 24f));
                s.PostPlant.Add(new MapPoint(new Vector3(x, 0f, 12f), 0f));
                s.PostPlant.Add(new MapPoint(new Vector3(x * 0.6f, 0f, 16f), x < 0 ? -40f : 40f));
                s.RetakeStaging.Add(new Vector3(x * 0.4f, 0f, 44f));
                data.Sites.Add(s);
                data.Zones.Add(new MapZone { Name = id + " Site", Area = new Bounds(new Vector3(x, 1f, 28f), new Vector3(28f, 4f, 22f)) });
                data.Zones.Add(new MapZone { Name = id + " Main", Area = new Bounds(new Vector3(x, 1f, -10f), new Vector3(28f, 4f, 50f)) });
            }
            data.Zones.Add(new MapZone { Name = "Mid", Area = new Bounds(new Vector3(0f, 1f, 0f), new Vector3(30f, 4f, 60f)) });
            data.Zones.Add(new MapZone { Name = "Attacker Spawn", Area = new Bounds(new Vector3(0f, 1f, -48f), new Vector3(90f, 4f, 16f)) });
            data.Zones.Add(new MapZone { Name = "Defender Spawn", Area = new Bounds(new Vector3(0f, 1f, 48f), new Vector3(90f, 4f, 16f)) });
            data.MidHolds.Add(new MapPoint(new Vector3(0f, 0f, 18f), 180f));
            data.MidHolds.Add(new MapPoint(new Vector3(0f, 0f, -18f), 0f));
            data.LurkSpots.Add(new MapPoint(new Vector3(-8f, 0f, 16f), 200f));
            for (int i = 0; i < 6; i++) data.RangeTargets.Add(new Vector3(-12f + i * 5f, 0f, 22f));
            data.RangeFiringLine = new MapPoint(new Vector3(0f, 0f, -4f), 0f);
            return root;
        }
    }
}
