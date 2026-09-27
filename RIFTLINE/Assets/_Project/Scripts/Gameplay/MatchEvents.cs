using System;
using UnityEngine;

namespace Riftline
{
    /// <summary>Global gameplay event bus (UI, audio and AI subscribe here).</summary>
    public static class MatchEvents
    {
        /// <summary>victim, info, damage actually applied (after armor).</summary>
        public static event Action<Combatant, DamageInfo, float> Damaged;
        /// <summary>victim, info (Attacker may be null), assisting combatants.</summary>
        public static event Action<Combatant, DamageInfo, Combatant[]> Killed;
        /// <summary>Audible noise for bots: position, radius, source (may be null).</summary>
        public static event Action<Vector3, float, Combatant> Noise;
        /// <summary>A combatant revealed an enemy for its team (recon, being shot at, ...).</summary>
        public static event Action<Combatant, Combatant> Spotted;
        public static event Action<string> Announce;

        public static void RaiseDamaged(Combatant v, DamageInfo i, float dealt) => Damaged?.Invoke(v, i, dealt);
        public static void RaiseKilled(Combatant v, DamageInfo i, Combatant[] a) => Killed?.Invoke(v, i, a);
        public static void RaiseNoise(Vector3 p, float r, Combatant s) => Noise?.Invoke(p, r, s);
        public static void RaiseSpotted(Combatant by, Combatant target) => Spotted?.Invoke(by, target);
        public static void RaiseAnnounce(string text) => Announce?.Invoke(text);

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        static void ResetStatics()
        {
            Damaged = null;
            Killed = null;
            Noise = null;
            Spotted = null;
            Announce = null;
        }
    }
}
