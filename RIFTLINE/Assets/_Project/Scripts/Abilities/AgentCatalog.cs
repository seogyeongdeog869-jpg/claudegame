using UnityEngine;

namespace Riftline
{
    public static class AgentCatalog
    {
        static AgentDef[] all;

        public static AgentDef[] All => all ??= Build();

        public static AgentDef Get(string id)
        {
            foreach (var a in All)
                if (a.Id == id)
                    return a;
            return All[0];
        }

        static AbilityDef A(AbilitySlot slot, AbilityKind kind, string agent, string name, string desc, Color color) =>
            new AbilityDef { Slot = slot, Kind = kind, Name = name, Description = desc, Icon = $"Ability_{agent}_{slot}", Color = color };

        static AgentDef[] Build()
        {
            var jolt = UITheme.Hex("00E5FF");
            var ember = UITheme.Hex("FF6A1A");
            var mist = UITheme.Hex("A45CFF");
            var aegis = UITheme.Hex("2BFFB0");

            var jC = A(AbilitySlot.C, AbilityKind.SmokeThrow, "Jolt", "STATIC VEIL", "Throw a charged orb that bursts into a short-lived smoke screen.", jolt);
            jC.Cost = 200; jC.MaxCharges = 2; jC.Duration = 4.5f; jC.Radius = 3.4f; jC.Range = 18f;
            var jQ = A(AbilitySlot.Q, AbilityKind.Updraft, "Jolt", "SURGE", "Instantly launch yourself into the air.", jolt);
            jQ.Cost = 150; jQ.MaxCharges = 2; jQ.Amount = 9.5f; jQ.Equippable = false;
            var jE = A(AbilitySlot.E, AbilityKind.Dash, "Jolt", "SLIPSTREAM", "Dash in your movement direction. Recharges after two kills.", jolt);
            jE.FreeCharges = 1; jE.MaxCharges = 1; jE.KillsToRecharge = 2; jE.Range = 8f; jE.Duration = 0.18f; jE.Equippable = false;
            var jX = A(AbilitySlot.X, AbilityKind.BladeStorm, "Jolt", "VOLTSTORM", "Equip five lethal energy knives. Kills refresh all knives.", jolt);
            jX.UltPoints = 7; jX.Equippable = false;

            var eC = A(AbilitySlot.C, AbilityKind.FireWall, "Ember", "FIREWALL", "Raise a line of fire that blocks vision, burns enemies and heals you.", ember);
            eC.Cost = 200; eC.MaxCharges = 1; eC.Duration = 8f; eC.Range = 14f; eC.Amount = 30f; eC.Radius = 1.2f;
            var eQ = A(AbilitySlot.Q, AbilityKind.FlashOrb, "Ember", "FLARE", "Throw a flare that detonates and blinds anyone looking at it.", ember);
            eQ.Cost = 250; eQ.MaxCharges = 2; eQ.Duration = 1.8f; eQ.Range = 30f;
            var eE = A(AbilitySlot.E, AbilityKind.FireZone, "Ember", "HOT HANDS", "Lob a fireball that ignites the ground. Burns enemies, heals you. Recharges after two kills.", ember);
            eE.FreeCharges = 1; eE.MaxCharges = 1; eE.KillsToRecharge = 2; eE.Duration = 4f; eE.Radius = 4.2f; eE.Amount = 60f;
            var eX = A(AbilitySlot.X, AbilityKind.Rekindle, "Ember", "REKINDLE", "Mark your position. If you die in the next 12 seconds, you are reborn there.", ember);
            eX.UltPoints = 6; eX.Duration = 12f; eX.Equippable = false;

            var mC = A(AbilitySlot.C, AbilityKind.ReconDart, "Mist", "ECHO DART", "Fire a dart that pulses twice, revealing enemies in its line of sight.", mist);
            mC.Cost = 300; mC.MaxCharges = 1; mC.Radius = 26f; mC.Duration = 3f;
            var mQ = A(AbilitySlot.Q, AbilityKind.Nearsight, "Mist", "BLINDSIDE", "Send a void wave through walls that nearsights every enemy it touches.", mist);
            mQ.Cost = 250; mQ.MaxCharges = 1; mQ.Range = 26f; mQ.Radius = 2.8f; mQ.Duration = 2.4f;
            var mE = A(AbilitySlot.E, AbilityKind.SkySmoke, "Mist", "DARK COVER", "Deploy a long-lasting smoke sphere at a targeted location.", mist);
            mE.FreeCharges = 2; mE.MaxCharges = 2; mE.Cooldown = 35f; mE.Duration = 15f; mE.Radius = 4.4f; mE.Range = 60f;
            var mX = A(AbilitySlot.X, AbilityKind.Orbital, "Mist", "ORBITAL LANCE", "Call down a devastating laser strike on a targeted area.", mist);
            mX.UltPoints = 7; mX.Duration = 3.5f; mX.Radius = 6f; mX.Range = 80f; mX.Amount = 85f;

            var aC = A(AbilitySlot.C, AbilityKind.Barrier, "Aegis", "BULWARK", "Raise a crystal barrier wall. Segments can be shot down.", aegis);
            aC.Cost = 400; aC.MaxCharges = 1; aC.Duration = 30f; aC.Range = 8f; aC.Amount = 800f;
            var aQ = A(AbilitySlot.Q, AbilityKind.SlowOrb, "Aegis", "STASIS", "Throw an orb that creates a field slowing everyone inside.", aegis);
            aQ.Cost = 200; aQ.MaxCharges = 2; aQ.Duration = 7f; aQ.Radius = 6f; aQ.Amount = 0.5f;
            var aE = A(AbilitySlot.E, AbilityKind.Heal, "Aegis", "MEND", "Heal an ally in your sights, or yourself, over time.", aegis);
            aE.FreeCharges = 1; aE.MaxCharges = 1; aE.Cooldown = 40f; aE.Amount = 60f; aE.Duration = 4f; aE.Range = 14f; aE.Equippable = false;
            var aX = A(AbilitySlot.X, AbilityKind.Revive, "Aegis", "REVIVAL", "Bring a fallen ally back to life with full health.", aegis);
            aX.UltPoints = 8; aX.Range = 12f; aX.Equippable = false;

            return new[]
            {
                new AgentDef { Id = "Jolt", Name = "JOLT", Role = AgentRole.Duelist, Tagline = "Storm-fast entry fragger.", Color = jolt, Abilities = new[] { jC, jQ, jE, jX } },
                new AgentDef { Id = "Ember", Name = "EMBER", Role = AgentRole.Duelist, Tagline = "Self-sustaining fire brawler.", Color = ember, Abilities = new[] { eC, eQ, eE, eX } },
                new AgentDef { Id = "Mist", Name = "MIST", Role = AgentRole.Controller, Tagline = "Void strategist who owns the sightlines.", Color = mist, Abilities = new[] { mC, mQ, mE, mX } },
                new AgentDef { Id = "Aegis", Name = "AEGIS", Role = AgentRole.Sentinel, Tagline = "Unbreakable anchor and field medic.", Color = aegis, Abilities = new[] { aC, aQ, aE, aX } },
            };
        }
    }
}
