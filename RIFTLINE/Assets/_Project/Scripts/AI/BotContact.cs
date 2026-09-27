using UnityEngine;

namespace Riftline
{
    /// <summary>What a bot knows about one enemy.</summary>
    public class BotContact
    {
        public Combatant Enemy;
        public Vector3 Position;
        public float LastKnown;
        public bool Visible;
        public float VisibleSince;

        public float Age => Time.time - LastKnown;
    }
}
