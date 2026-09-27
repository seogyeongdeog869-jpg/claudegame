using UnityEngine;

namespace Riftline
{
    /// <summary>Position with a facing yaw (degrees).</summary>
    public readonly struct MapPoint
    {
        public readonly Vector3 Position;
        public readonly float Yaw;

        public MapPoint(Vector3 position, float yaw)
        {
            Position = position;
            Yaw = yaw;
        }

        public static MapPoint From(JsonNode n) => new MapPoint(n.AsVector3(), n[3].AsFloat());
    }
}
