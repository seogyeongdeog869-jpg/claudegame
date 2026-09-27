using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>A bomb site with its tactical points (attack/defense positions used by bots).</summary>
    public class SiteData
    {
        public string Id;
        public Vector3 Center;
        public Bounds PlantZone;
        public readonly List<Vector3> PlantSpots = new List<Vector3>();
        public readonly List<MapPoint> DefenderHolds = new List<MapPoint>();
        public readonly List<Vector3> AttackerStaging = new List<Vector3>();
        public readonly List<Vector3> EntryPoints = new List<Vector3>();
        public readonly List<Vector3> SmokeTargets = new List<Vector3>();
        public readonly List<MapPoint> PostPlant = new List<MapPoint>();
        public readonly List<Vector3> RetakeStaging = new List<Vector3>();
    }
}
