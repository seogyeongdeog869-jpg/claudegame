using UnityEngine;

namespace Riftline
{
    /// <summary>Team-aware bot shopping: pistol rounds, full buys, force buys and ecos like a real team.</summary>
    public static class BotBuyer
    {
        public static void BuyForTeam(Team team, Match match)
        {
            float sum = 0f;
            int n = 0;
            foreach (var p in match.Players)
                if (p.Team == team) { sum += p.Credits; n++; }
            float avg = n > 0 ? sum / n : 0f;
            bool pistol = match.Round == 1 || match.Round == match.HalfRound + 1;
            foreach (var p in match.Players)
                if (p.Team == team && p.Brain != null) Buy(p, pistol, avg);
        }

        static void Buy(Combatant c, bool pistol, float teamAvg)
        {
            if (pistol)
            {
                if (Random.value < 0.4f) Shop.BuyWeapon(c, WeaponId.Warden);
                else Shop.BuyShield(c, false);
                BuyAbilities(c, 0);
                return;
            }
            if (c.Weapons.Primary != null)
            {
                if (c.Armor < 50f && c.Credits >= Shop.HeavyShieldCost) Shop.BuyShield(c, true);
                else if (c.Armor < 25f && c.Credits >= Shop.LightShieldCost) Shop.BuyShield(c, false);
                BuyAbilities(c, 0);
                return;
            }
            bool full = c.Credits >= 3900 && teamAvg >= 3200f;
            bool force = !full && c.Credits >= 2000 && Random.value < 0.45f;
            if (full)
            {
                WeaponId gun = c.Credits >= 5700 && Random.value < 0.2f ? WeaponId.Longshot : Random.value < 0.5f ? WeaponId.Talon : WeaponId.Wraith;
                if (!Shop.BuyWeapon(c, gun)) Shop.BuyWeapon(c, WeaponId.Talon);
                Shop.BuyShield(c, true);
                BuyAbilities(c, 0);
            }
            else if (force)
            {
                Shop.BuyWeapon(c, Random.value < 0.6f ? WeaponId.Hornet : WeaponId.Breaker);
                Shop.BuyShield(c, false);
                BuyAbilities(c, 200);
            }
            else
            {
                if (c.Credits > 2600 && Random.value < 0.35f) Shop.BuyWeapon(c, WeaponId.Warden);
                BuyAbilities(c, 3900);
            }
        }

        static void BuyAbilities(Combatant c, int keep)
        {
            for (int pass = 0; pass < 2; pass++)
                foreach (var slot in new[] { AbilitySlot.C, AbilitySlot.Q })
                    if (c.Abilities.CanBuy(slot) && c.Credits - c.Agent.Get(slot).Cost >= keep)
                        Shop.BuyAbility(c, slot);
        }
    }
}
