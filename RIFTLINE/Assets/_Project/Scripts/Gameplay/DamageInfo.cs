using UnityEngine;

namespace Riftline
{
    public struct DamageInfo
    {
        public Combatant Attacker;
        public float Amount;
        public HitZone Zone;
        public DamageKind Kind;
        public Vector3 Point;
        public Vector3 Direction;
        /// <summary>Kill-feed icon: weapon id name ("Talon") or ability icon name ("Ability_Ember_E").</summary>
        public string Source;
        public bool Penetrated;
    }
}
