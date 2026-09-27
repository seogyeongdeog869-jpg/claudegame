using UnityEngine;

namespace Riftline
{
    /// <summary>Static weapon stats (Valorant-inspired). Angles in degrees, distances in meters, speeds in m/s.</summary>
    public class WeaponDef
    {
        public WeaponId Id;
        public string Name;
        public WeaponClass Class;
        public WeaponSlot Slot;
        public int Cost;
        public string Model;
        public string FireSound;
        public string KillIcon;

        // magazine
        public int MagSize;
        public int Reserve;
        public float ReloadTime;
        public float EquipTime;

        // firing
        public float FireRate;
        public bool Automatic;
        public int Pellets = 1;
        public int BurstCount;
        public float BurstFireRate;
        public DamageBand[] Damage;
        public float Range = 200f;
        public float Penetration;

        // accuracy
        public float BaseSpread;
        public float WalkSpread;
        public float RunSpread;
        public float AirSpread;
        public float CrouchMultiplier = 0.85f;
        public int AccurateShots = 1;
        public float BloomPerShot;
        public float MaxBloom;
        public float BloomRecovery = 8f;
        public float PelletSpread;

        // recoil (aim punch accumulated per shot)
        public float RecoilPerShot;
        public int ClimbShots = 8;
        public float SwayAmplitude;
        public float SwayPeriod = 8f;
        public float RecoilRandom = 0.1f;
        public float RecoilRecovery = 12f;
        public float ViewKickRatio = 0.35f;

        // aim down sights / scope
        public float[] ZoomLevels = System.Array.Empty<float>();
        public float AdsSpreadMultiplier = 0.85f;
        public float AdsFireRateMultiplier = 0.9f;
        public float AdsMoveMultiplier = 0.76f;
        public float AdsTime = 0.18f;
        public bool Scoped;
        public float UnscopedSpread;

        // movement
        public float MoveSpeed = 5.4f;

        // presentation
        public Color TracerColor = new Color(1f, 0.85f, 0.55f, 1f);
        public float TracerChance = 1f;
        public bool Silenced;
        public float ShakeOnFire = 0.08f;
        public Vector3 HipPosition = new Vector3(0.14f, -0.17f, 0.30f);
        public Vector3 HipEuler;
        public float KickBack = 0.035f;
        public float KickPitch = 4f;

        public bool IsGun => Class != WeaponClass.Melee && Class != WeaponClass.Ultimate;
        public bool HasZoom => ZoomLevels.Length > 0;

        public DamageBand BandAt(float distance)
        {
            for (int i = 0; i < Damage.Length; i++)
                if (distance <= Damage[i].MaxRange)
                    return Damage[i];
            return Damage[Damage.Length - 1];
        }
    }
}
