using UnityEngine;

namespace Riftline
{
    /// <summary>Assignment from the team brain: where to go, where to look and how.</summary>
    public struct BotOrder
    {
        public BotMode Mode;
        public Vector3 Goal;
        public float LookYaw;
        public bool Sneak;
        public SiteData Site;

        public static BotOrder At(BotMode mode, Vector3 goal, float yaw, SiteData site = null, bool sneak = false) =>
            new BotOrder { Mode = mode, Goal = goal, LookYaw = yaw, Site = site, Sneak = sneak };
    }
}
