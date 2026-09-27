using UnityEngine;

namespace Riftline
{
    /// <summary>Marks a collider as a damageable part of a combatant.</summary>
    public class Hitbox : MonoBehaviour
    {
        public Combatant Owner;
        public HitZone Zone;
    }
}
