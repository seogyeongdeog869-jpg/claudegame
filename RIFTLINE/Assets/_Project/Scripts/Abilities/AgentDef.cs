using UnityEngine;

namespace Riftline
{
    public class AgentDef
    {
        public string Id;
        public string Name;
        public AgentRole Role;
        public string Tagline;
        public Color Color;
        public AbilityDef[] Abilities;

        public string Model => "Characters/A_" + Id;
        public string Portrait => "Portrait_" + Id;
        public string FullArt => "Agent_" + Id + "_Full";

        public AbilityDef Get(AbilitySlot slot) => Abilities[(int)slot];
    }
}
