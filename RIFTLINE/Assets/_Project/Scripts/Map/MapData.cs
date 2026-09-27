using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Gameplay description of a map (Data/map_*.json produced by the Blender pipeline).</summary>
    public class MapData
    {
        public string Name = "HANSEONG";
        public string Model = "Map/Map_Hanseong";
        public string MinimapImage;
        public Vector2 MinimapMin = new Vector2(-60f, -60f);
        public Vector2 MinimapMax = new Vector2(60f, 60f);
        public MapEnvironment Environment = new MapEnvironment();
        public readonly List<MapPoint> AttackSpawns = new List<MapPoint>();
        public readonly List<MapPoint> DefendSpawns = new List<MapPoint>();
        public readonly List<Bounds> AttackBarriers = new List<Bounds>();
        public readonly List<Bounds> DefendBarriers = new List<Bounds>();
        public readonly List<SiteData> Sites = new List<SiteData>();
        public readonly List<MapZone> Zones = new List<MapZone>();
        public readonly List<MapPoint> MidHolds = new List<MapPoint>();
        public readonly List<MapPoint> LurkSpots = new List<MapPoint>();
        public readonly List<Vector3> RangeTargets = new List<Vector3>();
        public MapPoint RangeFiringLine;
        public readonly List<MapLight> Lights = new List<MapLight>();
        public readonly List<Bounds> Probes = new List<Bounds>();
        public float KillY = -20f;

        public List<MapPoint> Spawns(Team t) => t == Team.Attack ? AttackSpawns : DefendSpawns;

        public SiteData Site(string id)
        {
            foreach (var s in Sites)
                if (s.Id == id)
                    return s;
            return Sites.Count > 0 ? Sites[0] : null;
        }

        /// <summary>Site whose plant zone contains the point (null if none).</summary>
        public SiteData SiteAt(Vector3 p)
        {
            foreach (var s in Sites)
            {
                var b = s.PlantZone;
                b.Expand(new Vector3(0f, 2f, 0f));
                if (b.Contains(p)) return s;
            }
            return null;
        }

        public string ZoneName(Vector3 p)
        {
            string best = null;
            float bestVol = float.MaxValue;
            foreach (var z in Zones)
            {
                var b = z.Area;
                b.Expand(new Vector3(0f, 4f, 0f));
                if (!b.Contains(p)) continue;
                float vol = b.size.x * b.size.z;
                if (vol < bestVol) { bestVol = vol; best = z.Name; }
            }
            if (best != null) return best;
            float bd = float.MaxValue;
            foreach (var z in Zones)
            {
                float d = (z.Area.center - p).sqrMagnitude;
                if (d < bd) { bd = d; best = z.Name; }
            }
            return best ?? "";
        }

        static Bounds Box(JsonNode n) => new Bounds(n["center"].AsVector3(), n["size"].AsVector3());

        static void Points(JsonNode arr, List<Vector3> into)
        {
            foreach (var p in arr.Items) into.Add(p.AsVector3());
        }

        static void Points(JsonNode arr, List<MapPoint> into)
        {
            foreach (var p in arr.Items) into.Add(MapPoint.From(p));
        }

        public static MapData Parse(JsonNode j)
        {
            var d = new MapData
            {
                Name = j["name"].AsString("HANSEONG"),
                Model = j["model"].AsString("Map/Map_Hanseong"),
                MinimapImage = j["minimap"]["image"].AsString(),
                KillY = j["killY"].AsFloat(-20f),
            };
            if (j["minimap"]["min"].IsArray)
            {
                d.MinimapMin = j["minimap"]["min"].AsVector2();
                d.MinimapMax = j["minimap"]["max"].AsVector2();
            }
            var e = j["environment"];
            if (e.IsObject)
            {
                var env = d.Environment;
                if (e["sunEuler"].IsArray) env.SunEuler = e["sunEuler"].AsVector2();
                env.SunColor = e["sunColor"].AsColor(env.SunColor);
                env.SunIntensity = e["sunIntensity"].AsFloat(env.SunIntensity);
                env.AmbientSky = e["ambientSky"].AsColor(env.AmbientSky);
                env.AmbientEquator = e["ambientEquator"].AsColor(env.AmbientEquator);
                env.AmbientGround = e["ambientGround"].AsColor(env.AmbientGround);
                env.FogColor = e["fogColor"].AsColor(env.FogColor);
                env.FogDensity = e["fogDensity"].AsFloat(env.FogDensity);
                env.SkyTop = e["skyTop"].AsColor(env.SkyTop);
                env.SkyHorizon = e["skyHorizon"].AsColor(env.SkyHorizon);
            }
            Points(j["spawns"]["attack"], d.AttackSpawns);
            Points(j["spawns"]["defend"], d.DefendSpawns);
            foreach (var b in j["spawnBarriers"]["attack"].Items) d.AttackBarriers.Add(Box(b));
            foreach (var b in j["spawnBarriers"]["defend"].Items) d.DefendBarriers.Add(Box(b));
            foreach (var s in j["sites"].Items)
            {
                var site = new SiteData { Id = s["id"].AsString("A"), Center = s["center"].AsVector3(), PlantZone = Box(s["plantZone"]) };
                Points(s["plantSpots"], site.PlantSpots);
                Points(s["defenderHolds"], site.DefenderHolds);
                Points(s["attackerStaging"], site.AttackerStaging);
                Points(s["entryPoints"], site.EntryPoints);
                Points(s["smokeTargets"], site.SmokeTargets);
                Points(s["postPlant"], site.PostPlant);
                Points(s["retakeStaging"], site.RetakeStaging);
                if (site.PlantSpots.Count == 0) site.PlantSpots.Add(site.PlantZone.center);
                d.Sites.Add(site);
            }
            foreach (var z in j["zones"].Items)
                d.Zones.Add(new MapZone { Name = z["name"].AsString("?"), Area = Box(z) });
            Points(j["midHolds"], d.MidHolds);
            Points(j["lurkSpots"], d.LurkSpots);
            Points(j["rangeTargets"], d.RangeTargets);
            if (j["rangeFiringLine"].IsArray) d.RangeFiringLine = MapPoint.From(j["rangeFiringLine"]);
            foreach (var l in j["lights"].Items)
                d.Lights.Add(new MapLight
                {
                    Position = l["pos"].AsVector3(),
                    Color = l["color"].AsColor(Color.white),
                    Intensity = l["intensity"].AsFloat(2f),
                    Range = l["range"].AsFloat(8f),
                });
            foreach (var p in j["probes"].Items)
                d.Probes.Add(new Bounds(p["pos"].AsVector3(), p["size"].IsArray ? p["size"].AsVector3() : Vector3.one * 30f));
            return d;
        }
    }
}
