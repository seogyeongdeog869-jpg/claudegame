using UnityEngine;

namespace Riftline
{
    public class AbilityDef
    {
        public AbilitySlot Slot;
        public AbilityKind Kind;
        public string Name;
        public string Description;
        public string Icon;
        /// <summary>Credits per charge in the buy phase (0 = not purchasable).</summary>
        public int Cost;
        public int MaxCharges = 1;
        /// <summary>Charges granted for free at round start (signature abilities).</summary>
        public int FreeCharges;
        /// <summary>Seconds to regain a charge (0 = no recharge).</summary>
        public float Cooldown;
        /// <summary>Kills needed to regain a charge (0 = none).</summary>
        public int KillsToRecharge;
        /// <summary>Ultimate points required (X only).</summary>
        public int UltPoints;
        public float Duration;
        public float Radius;
        public float Range;
        public float Amount;
        public Color Color = Color.white;
        /// <summary>True if the ability needs an "equip then confirm with fire" step (throwables/targeted).</summary>
        public bool Equippable = true;
    }
}
