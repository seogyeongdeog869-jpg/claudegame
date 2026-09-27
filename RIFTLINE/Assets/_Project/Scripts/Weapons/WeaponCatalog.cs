using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>All weapon definitions. Numbers follow Valorant's analogues (Classic, Sheriff, Spectre, Judge, Vandal, Phantom, Operator).</summary>
    public static class WeaponCatalog
    {
        static Dictionary<WeaponId, WeaponDef> defs;

        public static WeaponDef Get(WeaponId id)
        {
            if (defs == null) Build();
            return defs[id];
        }

        /// <summary>Weapons that appear in the buy menu, in display order.</summary>
        public static readonly WeaponId[] Shop =
        {
            WeaponId.Dart, WeaponId.Warden, WeaponId.Hornet, WeaponId.Breaker, WeaponId.Talon, WeaponId.Wraith, WeaponId.Longshot
        };

        static void Add(WeaponDef d) => defs[d.Id] = d;

        static void Build()
        {
            defs = new Dictionary<WeaponId, WeaponDef>();

            Add(new WeaponDef
            {
                Id = WeaponId.Knife, Name = "KNIFE", Class = WeaponClass.Melee, Slot = WeaponSlot.Melee, Cost = 0,
                Model = "Weapons/W_Knife", FireSound = "wpn_knife_swing_1", KillIcon = "Icon_W_Knife",
                FireRate = 1.9f, Automatic = true, EquipTime = 0.5f, MoveSpeed = 6.75f, Range = 2.4f,
                Damage = new[] { new DamageBand(2.4f, 75f, 50f, 50f) },
                HipPosition = new Vector3(0.19f, -0.18f, 0.33f), HipEuler = new Vector3(20f, -20f, 30f), KickBack = 0f, KickPitch = 0f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Dart, Name = "DART", Class = WeaponClass.Sidearm, Slot = WeaponSlot.Secondary, Cost = 0,
                Model = "Weapons/W_Dart", FireSound = "wpn_dart_fire", KillIcon = "Icon_W_Dart",
                MagSize = 12, Reserve = 36, ReloadTime = 1.75f, EquipTime = 0.75f,
                FireRate = 6.75f, Automatic = false, BurstCount = 3, BurstFireRate = 13f,
                Damage = new[] { new DamageBand(30f, 78f, 26f, 22f), new DamageBand(999f, 66f, 22f, 18f) },
                Penetration = 0.2f,
                BaseSpread = 0.4f, WalkSpread = 0.8f, RunSpread = 1.4f, AirSpread = 5f, BloomPerShot = 0.35f, MaxBloom = 2.5f, BloomRecovery = 6f,
                RecoilPerShot = 0.9f, ClimbShots = 4, SwayAmplitude = 0.5f, RecoilRecovery = 14f,
                MoveSpeed = 5.73f, TracerColor = new Color(1f, 0.9f, 0.6f), ShakeOnFire = 0.05f,
                HipPosition = new Vector3(0.16f, -0.115f, 0.34f), HipEuler = new Vector3(2f, -6f, -3f), KickBack = 0.03f, KickPitch = 7f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Warden, Name = "WARDEN", Class = WeaponClass.Sidearm, Slot = WeaponSlot.Secondary, Cost = 800,
                Model = "Weapons/W_Warden", FireSound = "wpn_warden_fire", KillIcon = "Icon_W_Warden",
                MagSize = 6, Reserve = 24, ReloadTime = 2.25f, EquipTime = 1f,
                FireRate = 4f, Automatic = false,
                Damage = new[] { new DamageBand(30f, 159f, 55f, 46f), new DamageBand(999f, 145f, 50f, 42f) },
                Penetration = 0.6f,
                BaseSpread = 0.25f, WalkSpread = 1.8f, RunSpread = 3.2f, AirSpread = 9f, BloomPerShot = 1.4f, MaxBloom = 4f, BloomRecovery = 5f,
                RecoilPerShot = 2.6f, ClimbShots = 3, SwayAmplitude = 0.8f, RecoilRecovery = 16f, ViewKickRatio = 0.5f,
                ZoomLevels = new[] { 1.25f }, AdsSpreadMultiplier = 0.8f,
                MoveSpeed = 5.73f, TracerColor = new Color(1f, 0.8f, 0.5f), ShakeOnFire = 0.14f,
                HipPosition = new Vector3(0.16f, -0.115f, 0.34f), HipEuler = new Vector3(2f, -6f, -3f), KickBack = 0.05f, KickPitch = 14f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Hornet, Name = "HORNET", Class = WeaponClass.SMG, Slot = WeaponSlot.Primary, Cost = 1600,
                Model = "Weapons/W_Hornet", FireSound = "wpn_hornet_fire", KillIcon = "Icon_W_Hornet",
                MagSize = 30, Reserve = 90, ReloadTime = 2.25f, EquipTime = 0.75f,
                FireRate = 13.33f, Automatic = true,
                Damage = new[] { new DamageBand(20f, 78f, 26f, 22f), new DamageBand(999f, 66f, 22f, 18f) },
                Penetration = 0.35f,
                BaseSpread = 0.4f, WalkSpread = 0.9f, RunSpread = 1.5f, AirSpread = 6f, AccurateShots = 3, BloomPerShot = 0.14f, MaxBloom = 2f, BloomRecovery = 7f,
                RecoilPerShot = 0.3f, ClimbShots = 8, SwayAmplitude = 1.2f, SwayPeriod = 10f, RecoilRecovery = 12f,
                ZoomLevels = new[] { 1.15f },
                MoveSpeed = 5.73f, Silenced = true, TracerChance = 0.35f, TracerColor = new Color(1f, 0.4f, 0.75f), ShakeOnFire = 0.035f,
                HipPosition = new Vector3(0.19f, -0.12f, 0.28f), HipEuler = new Vector3(6f, -6f, -4f), KickBack = 0.018f, KickPitch = 2.2f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Breaker, Name = "BREAKER", Class = WeaponClass.Shotgun, Slot = WeaponSlot.Primary, Cost = 1850,
                Model = "Weapons/W_Breaker", FireSound = "wpn_breaker_fire", KillIcon = "Icon_W_Breaker",
                MagSize = 7, Reserve = 21, ReloadTime = 2.2f, EquipTime = 1f,
                FireRate = 3.5f, Automatic = true, Pellets = 12, PelletSpread = 3.4f,
                Damage = new[] { new DamageBand(10f, 34f, 17f, 14f), new DamageBand(15f, 26f, 13f, 11f), new DamageBand(999f, 20f, 10f, 8f) },
                Penetration = 0.3f, Range = 50f,
                BaseSpread = 0f, WalkSpread = 0.3f, RunSpread = 0.6f, AirSpread = 2f, BloomPerShot = 0.6f, MaxBloom = 1.5f,
                RecoilPerShot = 2.2f, ClimbShots = 3, SwayAmplitude = 1.2f, RecoilRecovery = 10f, ViewKickRatio = 0.55f,
                MoveSpeed = 5.4f, TracerChance = 0.25f, TracerColor = new Color(1f, 0.6f, 0.3f), ShakeOnFire = 0.2f,
                HipPosition = new Vector3(0.185f, -0.125f, 0.26f), HipEuler = new Vector3(6f, -6f, -4f), KickBack = 0.07f, KickPitch = 11f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Talon, Name = "TALON", Class = WeaponClass.Rifle, Slot = WeaponSlot.Primary, Cost = 2900,
                Model = "Weapons/W_Talon", FireSound = "wpn_talon_fire", KillIcon = "Icon_W_Talon",
                MagSize = 25, Reserve = 50, ReloadTime = 2.5f, EquipTime = 1f,
                FireRate = 9.75f, Automatic = true,
                Damage = new[] { new DamageBand(999f, 160f, 40f, 34f) },
                Penetration = 0.8f,
                BaseSpread = 0.25f, WalkSpread = 1.8f, RunSpread = 5f, AirSpread = 12f, AccurateShots = 1, BloomPerShot = 0.32f, MaxBloom = 3.2f, BloomRecovery = 7f,
                RecoilPerShot = 0.62f, ClimbShots = 9, SwayAmplitude = 1.8f, SwayPeriod = 9f, RecoilRecovery = 11f,
                ZoomLevels = new[] { 1.25f },
                MoveSpeed = 5.4f, TracerColor = new Color(1f, 0.75f, 0.35f), ShakeOnFire = 0.07f,
                HipPosition = new Vector3(0.185f, -0.125f, 0.255f), HipEuler = new Vector3(6f, -6f, -4f), KickBack = 0.028f, KickPitch = 3.2f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Wraith, Name = "WRAITH", Class = WeaponClass.Rifle, Slot = WeaponSlot.Primary, Cost = 2900,
                Model = "Weapons/W_Wraith", FireSound = "wpn_wraith_fire", KillIcon = "Icon_W_Wraith",
                MagSize = 30, Reserve = 60, ReloadTime = 2.5f, EquipTime = 1f,
                FireRate = 11f, Automatic = true,
                Damage = new[] { new DamageBand(15f, 156f, 39f, 33f), new DamageBand(30f, 140f, 35f, 29f), new DamageBand(999f, 124f, 31f, 26f) },
                Penetration = 0.5f,
                BaseSpread = 0.2f, WalkSpread = 1.6f, RunSpread = 4.6f, AirSpread = 11f, AccurateShots = 2, BloomPerShot = 0.26f, MaxBloom = 2.8f, BloomRecovery = 8f,
                RecoilPerShot = 0.5f, ClimbShots = 9, SwayAmplitude = 1.5f, SwayPeriod = 10f, RecoilRecovery = 12f,
                ZoomLevels = new[] { 1.25f },
                MoveSpeed = 5.4f, Silenced = true, TracerChance = 0.4f, TracerColor = new Color(0.45f, 0.95f, 1f), ShakeOnFire = 0.05f,
                HipPosition = new Vector3(0.19f, -0.13f, 0.26f), HipEuler = new Vector3(6f, -6f, -4f), KickBack = 0.022f, KickPitch = 2.4f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Longshot, Name = "LONGSHOT", Class = WeaponClass.Sniper, Slot = WeaponSlot.Primary, Cost = 4700,
                Model = "Weapons/W_Longshot", FireSound = "wpn_longshot_fire", KillIcon = "Icon_W_Longshot",
                MagSize = 5, Reserve = 10, ReloadTime = 3.7f, EquipTime = 1.5f,
                FireRate = 0.6f, Automatic = false,
                Damage = new[] { new DamageBand(999f, 255f, 150f, 127f) },
                Penetration = 1.2f,
                BaseSpread = 0f, UnscopedSpread = 5f, WalkSpread = 1.5f, RunSpread = 8f, AirSpread = 15f,
                RecoilPerShot = 4f, ClimbShots = 1, RecoilRecovery = 9f, ViewKickRatio = 0.6f,
                ZoomLevels = new[] { 2.5f, 5f }, Scoped = true, AdsSpreadMultiplier = 1f, AdsFireRateMultiplier = 1f, AdsMoveMultiplier = 0.45f, AdsTime = 0.35f,
                MoveSpeed = 5.13f, TracerColor = new Color(0.5f, 1f, 0.85f), ShakeOnFire = 0.35f,
                HipPosition = new Vector3(0.185f, -0.13f, 0.21f), HipEuler = new Vector3(4f, -6f, -6f), KickBack = 0.09f, KickPitch = 12f,
            });

            Add(new WeaponDef
            {
                Id = WeaponId.Voltstorm, Name = "VOLTSTORM", Class = WeaponClass.Ultimate, Slot = WeaponSlot.Special, Cost = 0,
                Model = "Weapons/W_Knife", FireSound = "abl_knife_throw", KillIcon = "Ability_Jolt_X",
                MagSize = 5, Reserve = 0, EquipTime = 0.9f,
                FireRate = 3.3f, Automatic = false,
                Damage = new[] { new DamageBand(999f, 150f, 50f, 50f) },
                BaseSpread = 0f, WalkSpread = 0f, RunSpread = 0f, AirSpread = 0f,
                MoveSpeed = 6.75f, TracerColor = new Color(0.4f, 0.95f, 1f), ShakeOnFire = 0.03f,
                HipPosition = new Vector3(0.19f, -0.17f, 0.36f), KickBack = 0.05f, KickPitch = 6f,
            });
        }
    }
}
