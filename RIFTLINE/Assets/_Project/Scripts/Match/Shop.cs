using System.Collections.Generic;

namespace Riftline
{
    /// <summary>Purchases for players and bots. Items bought this round can be sold back for a full refund.</summary>
    public static class Shop
    {
        public const int LightShieldCost = 400;
        public const int HeavyShieldCost = 1000;

        static readonly Dictionary<Combatant, List<string>> boughtThisRound = new Dictionary<Combatant, List<string>>();

        [UnityEngine.RuntimeInitializeOnLoadMethod(UnityEngine.RuntimeInitializeLoadType.SubsystemRegistration)]
        static void ResetStatics() => boughtThisRound.Clear();

        public static void NewRound() => boughtThisRound.Clear();

        static List<string> Bought(Combatant c)
        {
            if (!boughtThisRound.TryGetValue(c, out var l)) boughtThisRound[c] = l = new List<string>();
            return l;
        }

        static bool Free => Match.Current != null && Match.Current.Config.Mode != GameMode.Competitive;

        static bool Pay(Combatant c, int cost)
        {
            if (Free) return true;
            if (c.Credits < cost) return false;
            c.Credits -= cost;
            return true;
        }

        public static bool Owns(Combatant c, WeaponId id)
        {
            var w = c.Weapons;
            return (w.Primary != null && w.Primary.Def.Id == id) || (w.Secondary != null && w.Secondary.Def.Id == id);
        }

        public static bool BuyWeapon(Combatant c, WeaponId id)
        {
            var def = WeaponCatalog.Get(id);
            if (Owns(c, id) || !Pay(c, def.Cost)) return false;
            var old = c.Weapons.Give(def);
            var list = Bought(c);
            if (old != null)
            {
                string oldKey = "W:" + old.Def.Id;
                if (list.Remove(oldKey)) c.Credits += Free ? 0 : old.Def.Cost;
                else if (old.Def.Cost > 0 && !Free)
                    DroppedWeapon.Spawn(old, c.transform.position + UnityEngine.Vector3.up, UnityEngine.Vector3.up);
            }
            list.Add("W:" + id);
            return true;
        }

        public static bool BuyShield(Combatant c, bool heavy)
        {
            float cap = heavy ? 50f : 25f;
            if (c.Armor >= cap) return false;
            int cost = heavy ? HeavyShieldCost : LightShieldCost;
            var list = Bought(c);
            int refund = 0;
            if (list.Remove("S:25")) refund = LightShieldCost;
            if (list.Remove("S:50")) refund = HeavyShieldCost;
            if (!Free) c.Credits += refund;
            if (!Pay(c, cost))
            {
                if (!Free) c.Credits -= refund;
                if (refund == LightShieldCost) list.Add("S:25");
                if (refund == HeavyShieldCost) list.Add("S:50");
                return false;
            }
            c.SetArmor(cap);
            list.Add("S:" + (int)cap);
            return true;
        }

        public static bool BuyAbility(Combatant c, AbilitySlot slot)
        {
            if (!c.Abilities.CanBuy(slot)) return false;
            if (!Pay(c, c.Agent.Get(slot).Cost)) return false;
            c.Abilities.AddCharge(slot);
            Bought(c).Add("A:" + slot);
            return true;
        }

        /// <summary>Sell back an item bought this round (right-click in the buy menu).</summary>
        public static bool Sell(Combatant c, string key)
        {
            var list = Bought(c);
            if (!list.Remove(key)) return false;
            if (key.StartsWith("W:"))
            {
                var id = (WeaponId)System.Enum.Parse(typeof(WeaponId), key.Substring(2));
                var def = WeaponCatalog.Get(id);
                if (!Free) c.Credits += def.Cost;
                c.Weapons.Clear(def.Slot);
                c.Weapons.EquipBest();
            }
            else if (key.StartsWith("S:"))
            {
                if (!Free) c.Credits += key == "S:50" ? HeavyShieldCost : LightShieldCost;
                c.SetArmor(0f);
            }
            else if (key.StartsWith("A:"))
            {
                var slot = (AbilitySlot)System.Enum.Parse(typeof(AbilitySlot), key.Substring(2));
                if (!Free) c.Credits += c.Agent.Get(slot).Cost;
                c.Abilities.RemoveCharge(slot);
            }
            return true;
        }

        public static bool BoughtThisRound(Combatant c, string key) => Bought(c).Contains(key);
    }
}
