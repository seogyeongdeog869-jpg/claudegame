using System;
using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Loadout + gunplay state machine shared by the player and bots: equip, fire modes (auto/semi/burst/pellets/melee),
    /// Valorant-style spread (first-shot accuracy, movement/air error, bloom) and recoil patterns, ADS/scope, reload.
    /// Controllers write the intent fields every frame.
    /// </summary>
    public class WeaponHolder : MonoBehaviour
    {
        Combatant owner;
        float equipTimer, fireCooldown, reloadTimer, burstTimer, adsTarget;
        int burstLeft;
        float bloom, lastShotTime = -99f;
        int sprayCount;
        Vector2 recoil;
        WeaponDef lastPrimary;
        float swaySign = 1f;

        public WeaponInstance Primary { get; private set; }
        public WeaponInstance Secondary { get; private set; }
        public WeaponInstance Melee { get; private set; }
        public WeaponInstance Special { get; private set; }
        public WeaponInstance Current { get; private set; }
        public bool HasSpike { get; set; }
        public bool SpikeInHand { get; private set; }
        public bool Holstered { get; private set; }

        // intents (set by PlayerController / BotBrain each frame)
        [NonSerialized] public bool TriggerHeld, TriggerPressed, AltHeld, AltPressed, ReloadPressed;
        /// <summary>Touch play: semi-autos fire while held and ADS toggles.</summary>
        [NonSerialized] public bool TouchMode;

        public bool Reloading => reloadTimer > 0f;
        public bool Equipping => equipTimer > 0f;
        public float ReloadProgress => Current == null || !Reloading ? 0f : 1f - reloadTimer / Current.Def.ReloadTime;
        public int ZoomLevel { get; private set; } = -1;
        public float AdsBlend { get; private set; }
        public bool Aiming => ZoomLevel >= 0;
        public Vector2 Recoil => recoil;
        public float ZoomFactor => ZoomLevel >= 0 && Current != null ? Current.Def.ZoomLevels[ZoomLevel] : 1f;

        public event Action<WeaponInstance> Equipped;
        public event Action<WeaponDef> Fired;
        public event Action<WeaponDef> ReloadStarted;
        public event Action<int> ZoomChanged;

        public void Init(Combatant c)
        {
            owner = c;
            Melee = new WeaponInstance(WeaponCatalog.Get(WeaponId.Knife));
            Secondary = new WeaponInstance(WeaponCatalog.Get(WeaponId.Dart));
            SetCurrent(Secondary, true);
        }

        public WeaponInstance InSlot(WeaponSlot slot)
        {
            switch (slot)
            {
                case WeaponSlot.Primary: return Primary;
                case WeaponSlot.Secondary: return Secondary;
                case WeaponSlot.Melee: return Melee;
                default: return Special;
            }
        }

        /// <summary>Give a weapon (buy/pickup), replacing the one in its slot. Returns the replaced weapon.</summary>
        public WeaponInstance Give(WeaponDef def, bool equip = true)
        {
            var inst = new WeaponInstance(def);
            return Give(inst, equip);
        }

        public WeaponInstance Give(WeaponInstance inst, bool equip = true)
        {
            WeaponInstance old = InSlot(inst.Def.Slot);
            switch (inst.Def.Slot)
            {
                case WeaponSlot.Primary: Primary = inst; lastPrimary = inst.Def; break;
                case WeaponSlot.Secondary: Secondary = inst; break;
                case WeaponSlot.Melee: Melee = inst; break;
                default: Special = inst; break;
            }
            if (equip || Current == old) SetCurrent(inst, false);
            return old;
        }

        public void RemoveSpecial()
        {
            if (Special == null) return;
            bool wasCurrent = Current == Special;
            Special = null;
            if (wasCurrent) EquipBest();
        }

        public void Clear(WeaponSlot slot)
        {
            if (slot == WeaponSlot.Primary) Primary = null;
            else if (slot == WeaponSlot.Secondary) Secondary = null;
        }

        public void EquipBest() => SetCurrent(Primary ?? Secondary ?? Melee, false);

        /// <summary>Throw the held gun (or the spike) on the ground.</summary>
        public void DropCurrent()
        {
            Vector3 pos = owner.EyePosition + owner.AimForward * 0.6f - Vector3.up * 0.3f;
            if (SpikeInHand && HasSpike)
            {
                HasSpike = false;
                Match.Current?.DropSpike(pos);
                EquipBest();
                return;
            }
            if (Current == null || Current.Def.Cost <= 0 || Holstered) return;
            DroppedWeapon.Spawn(Current, pos, owner.AimForward * 3f + Vector3.up * 1.5f);
            Clear(Current.Def.Slot);
            AudioManager.Instance?.Play3D("wpn_drop", pos, 0.7f, 0.05f, 2f, 20f);
            EquipBest();
        }

        public void Equip(WeaponSlot slot)
        {
            var w = InSlot(slot);
            if (w == null || (w == Current && !SpikeInHand && !Holstered)) return;
            SetCurrent(w, false);
        }

        public void CycleNext(int dir)
        {
            var order = new[] { Primary, Secondary, Melee };
            int idx = Array.IndexOf(order, Current);
            for (int i = 1; i <= 3; i++)
            {
                var w = order[((idx + dir * i) % 3 + 3) % 3];
                if (w != null) { SetCurrent(w, false); return; }
            }
        }

        public void EquipSpike()
        {
            if (!HasSpike || SpikeInHand) return;
            SpikeInHand = true;
            Holstered = false;
            SetZoom(-1);
            reloadTimer = 0f;
            equipTimer = 0.5f;
            owner.Body?.SetHandsBusy(true);
            Equipped?.Invoke(null);
        }

        /// <summary>Hands busy with an ability (or released again).</summary>
        public void Holster(bool on)
        {
            if (Holstered == on) return;
            Holstered = on;
            SetZoom(-1);
            reloadTimer = 0f;
            if (!on) SetCurrent(Current, false);
            else
            {
                owner.Body?.SetHandsBusy(false);
                Equipped?.Invoke(null);
            }
        }

        void SetCurrent(WeaponInstance w, bool instant)
        {
            if (w == null) return;
            Current = w;
            SpikeInHand = false;
            Holstered = false;
            reloadTimer = 0f;
            burstLeft = 0;
            SetZoom(-1);
            equipTimer = instant ? 0f : w.Def.EquipTime;
            owner.Body?.SetWeapon(w.Def);
            Equipped?.Invoke(w);
        }

        public void OnRespawn()
        {
            if (Secondary == null) Secondary = new WeaponInstance(WeaponCatalog.Get(WeaponId.Dart));
            bool keepLoadout = Match.Current != null && Match.Current.Config.Mode != GameMode.Competitive;
            if (Primary == null && keepLoadout && lastPrimary != null) Primary = new WeaponInstance(lastPrimary);
            Special = null;
            recoil = Vector2.zero;
            bloom = 0f;
            sprayCount = 0;
            reloadTimer = 0f;
            EquipBest();
            equipTimer = 0f;
            owner.Body.SetWeapon(Current.Def);
        }

        public void RefillAll()
        {
            Primary?.Refill();
            Secondary?.Refill();
        }

        /// <summary>Drop the best gun and the spike; the rest is lost (Valorant rules).</summary>
        public void OnDeath(DamageInfo info)
        {
            var drop = Primary ?? Secondary;
            if (drop != null && drop.Def.Cost > 0)
                DroppedWeapon.Spawn(drop, owner.transform.position + Vector3.up * 1f, info.Direction * 2f + Vector3.up * 2f);
            if (HasSpike)
            {
                HasSpike = false;
                Match.Current?.DropSpike(owner.transform.position + Vector3.up * 0.8f);
            }
            Primary = null;
            Secondary = null;
            Special = null;
            SpikeInHand = false;
            SetZoom(-1);
        }

        public void SetZoom(int level)
        {
            if (Current == null || level >= Current.Def.ZoomLevels.Length) level = -1;
            if (ZoomLevel == level) return;
            ZoomLevel = level;
            adsTarget = level >= 0 ? 1f : 0f;
            ZoomChanged?.Invoke(level);
            if (owner.IsLocalPlayer && Current != null && Current.Def.Scoped)
                AudioManager.Instance?.PlayLocal(level >= 0 ? "wpn_scope_in" : "wpn_scope_out", 0.6f);
        }

        public float MoveSpeedMultiplier => Aiming && Current != null ? Current.Def.AdsMoveMultiplier : 1f;
        public float BaseMoveSpeed => SpikeInHand || Holstered || Current == null ? 5.4f : Current.Def.MoveSpeed;

        /// <summary>Current firing error in degrees (used for shots and the dynamic crosshair).</summary>
        public float CurrentSpread()
        {
            if (Current == null) return 0f;
            var d = Current.Def;
            var m = owner.Motor;
            float speed = m.HorizontalSpeed;
            float walkSpeed = d.MoveSpeed * 0.54f;
            float move = speed <= 0.9f ? 0f
                : speed <= walkSpeed ? d.WalkSpread * Mathf.InverseLerp(0.9f, walkSpeed, speed)
                : Mathf.Lerp(d.WalkSpread, d.RunSpread, Mathf.InverseLerp(walkSpeed, d.MoveSpeed, speed));
            if (!m.Grounded) move = Mathf.Max(move, d.AirSpread);
            float baseSpread = d.Scoped && !Aiming ? d.UnscopedSpread : d.BaseSpread;
            float fire = sprayCount < d.AccurateShots ? 0f : bloom;
            float s = baseSpread + fire;
            if (m.Crouched) s *= d.CrouchMultiplier;
            if (Aiming) s *= d.AdsSpreadMultiplier;
            return s + move;
        }

        void Update()
        {
            if (owner == null || !owner.Alive || Current == null) return;
            float dt = Time.deltaTime;
            var d = Current.Def;

            if (equipTimer > 0f) equipTimer -= dt;
            if (fireCooldown > 0f) fireCooldown -= dt;
            AdsBlend = Mathf.MoveTowards(AdsBlend, adsTarget, dt / Mathf.Max(0.05f, d.AdsTime));

            if (Time.time - lastShotTime > Mathf.Max(0.12f, 1.5f / d.FireRate))
            {
                recoil = Vector2.MoveTowards(recoil, Vector2.zero, d.RecoilRecovery * dt);
                bloom = Mathf.MoveTowards(bloom, 0f, d.BloomRecovery * dt);
                if (recoil.sqrMagnitude < 0.01f && bloom < 0.05f) sprayCount = 0;
            }

            if (SpikeInHand || Holstered) return;

            if (reloadTimer > 0f)
            {
                reloadTimer -= dt;
                if (reloadTimer <= 0f)
                {
                    if (Match.Current != null && Match.Current.Config.Mode != GameMode.Competitive) Current.Reserve = d.Reserve;
                    int need = d.MagSize - Current.Ammo;
                    int take = Mathf.Min(need, Current.Reserve);
                    Current.Ammo += take;
                    Current.Reserve -= take;
                }
                return;
            }

            if (AltPressed && !Equipping) HandleAlt(d);
            else if (d.HasZoom && !d.Scoped && !AltHeld && ZoomLevel >= 0 && !TouchMode) SetZoom(-1);

            if (ReloadPressed && d.IsGun && Current.Ammo < d.MagSize && Current.Reserve > 0)
            {
                StartReload();
                return;
            }

            if (burstLeft > 0 && Current.Ammo <= 0) burstLeft = 0;
            if (burstLeft > 0)
            {
                burstTimer -= dt;
                if (burstTimer <= 0f && Current.Ammo > 0)
                {
                    Shoot(d, true);
                    burstLeft--;
                    burstTimer = 1f / d.BurstFireRate;
                }
                return;
            }

            bool want = d.Automatic || TouchMode ? TriggerHeld : TriggerPressed;
            if (!want || Equipping || fireCooldown > 0f) return;
            if (d.IsGun && Current.Ammo <= 0)
            {
                if (TriggerPressed)
                {
                    if (Current.Reserve > 0) StartReload();
                    else if (owner.IsLocalPlayer) AudioManager.Instance?.PlayLocal("wpn_dryfire", 0.7f);
                }
                return;
            }
            Shoot(d, false);
        }

        void HandleAlt(WeaponDef d)
        {
            if (d.Class == WeaponClass.Melee)
            {
                if (fireCooldown > 0f) return;
                fireCooldown = 1f;
                Fired?.Invoke(d);
                Ballistics.Melee(owner, d, true);
                MeleeSound(d);
                return;
            }
            if (d.BurstCount > 0)
            {
                if (fireCooldown > 0f || Current.Ammo <= 0) return;
                burstLeft = Mathf.Min(d.BurstCount, Current.Ammo);
                burstTimer = 0f;
                fireCooldown = 1f / 2.2f;
                return;
            }
            if (d.Class == WeaponClass.Ultimate)
            {
                ThrowAllKnives(d);
                return;
            }
            if (!d.HasZoom) return;
            SetZoom(d.Scoped ? (ZoomLevel + 1 >= d.ZoomLevels.Length ? -1 : ZoomLevel + 1) : (ZoomLevel >= 0 ? -1 : 0));
        }

        void StartReload()
        {
            reloadTimer = Current.Def.ReloadTime;
            burstLeft = 0;
            SetZoom(-1);
            ReloadStarted?.Invoke(Current.Def);
        }

        void MeleeSound(WeaponDef d)
        {
            string clip = "wpn_knife_swing_" + UnityEngine.Random.Range(1, 3);
            if (owner.IsLocalPlayer) AudioManager.Instance?.PlayLocal(clip, 0.8f);
            else AudioManager.Instance?.Play3D(clip, owner.EyePosition, 0.8f, 0.08f, 2f, 20f);
        }

        void Shoot(WeaponDef d, bool burst)
        {
            float rate = d.FireRate * (Aiming ? d.AdsFireRateMultiplier : 1f);
            if (!burst) fireCooldown = 1f / rate;
            lastShotTime = Time.time;

            if (d.Class == WeaponClass.Melee)
            {
                Fired?.Invoke(d);
                Ballistics.Melee(owner, d, false);
                MeleeSound(d);
                return;
            }

            Physics.SyncTransforms();
            float spread = CurrentSpread() + (burst ? 1.4f : 0f);
            Vector3 origin = owner.EyePosition;
            Quaternion aim = owner.AimRotation * Quaternion.Euler(-recoil.y, recoil.x, 0f);
            Vector3 visualStart = MuzzlePosition();
            var fx = FxManager.Instance;
            for (int p = 0; p < d.Pellets; p++)
            {
                float cone = d.Pellets > 1 ? d.PelletSpread + spread : spread;
                Vector3 dir = aim * RandomCone(cone) * Vector3.forward;
                Vector3 end = Ballistics.Hitscan(owner, d, origin, dir);
                if (fx != null && UnityEngine.Random.value < d.TracerChance)
                    fx.Tracer(visualStart, end, d.TracerColor, d.Class == WeaponClass.Ultimate ? 0.05f : 0.02f);
            }
            if (d.IsGun) Current.Ammo--;
            else if (d.Class == WeaponClass.Ultimate) Current.Ammo--;

            sprayCount++;
            recoil += PatternStep(d, sprayCount);
            if (sprayCount >= d.AccurateShots) bloom = Mathf.Min(d.MaxBloom, bloom + d.BloomPerShot);

            GunshotAudio(d);
            MatchEvents.RaiseNoise(owner.transform.position, d.Silenced ? 22f : 60f, owner);
            owner.Body?.Kick(d.KickPitch / 12f);
            if (!owner.IsLocalPlayer && fx != null && owner.Body.Muzzle != null)
            {
                fx.Play(d.Silenced ? FxType.MuzzleSilenced : FxType.MuzzleFlash, owner.Body.Muzzle.position, owner.Body.Muzzle.rotation);
                if (!d.Silenced) fx.Light(owner.Body.Muzzle.position, new Color(1f, 0.75f, 0.4f), 3f, 6f, 0.06f);
            }
            Fired?.Invoke(d);
            if (d.Class == WeaponClass.Ultimate && Current.Ammo <= 0) owner.Abilities.EndBladeStorm();
        }

        void ThrowAllKnives(WeaponDef d)
        {
            if (Current.Ammo <= 0 || fireCooldown > 0f) return;
            Physics.SyncTransforms();
            Vector3 origin = owner.EyePosition;
            Vector3 start = MuzzlePosition();
            int count = Current.Ammo;
            for (int i = 0; i < count; i++)
            {
                float yaw = (i - (count - 1) / 2f) * 2.2f;
                Vector3 dir = owner.AimRotation * Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
                Vector3 end = Ballistics.Hitscan(owner, d, origin, dir, 1f);
                FxManager.Instance?.Tracer(start, end, d.TracerColor, 0.05f);
            }
            Current.Ammo = 0;
            GunshotAudio(d);
            Fired?.Invoke(d);
            owner.Abilities.EndBladeStorm();
        }

        void GunshotAudio(WeaponDef d)
        {
            var am = AudioManager.Instance;
            if (am == null) return;
            if (owner.IsLocalPlayer)
            {
                am.PlayLocal(d.FireSound, 0.9f, 0.03f);
                return;
            }
            Vector3 pos = owner.EyePosition;
            float dist = am.Listener != null ? Vector3.Distance(am.Listener.position, pos) : 0f;
            am.Play3D(d.FireSound, pos, dist > 40f ? 0.55f : 1f, 0.04f, 4f, d.Silenced ? 45f : 100f);
            if (dist > 30f && !d.Silenced) am.Play3D("wpn_fire_distant", pos, 0.9f, 0.08f, 20f, 160f);
        }

        Vector3 MuzzlePosition()
        {
            if (owner.IsLocalPlayer && Viewmodel.Instance != null) return Viewmodel.Instance.MuzzlePosition;
            if (owner.Body != null && owner.Body.Muzzle != null) return owner.Body.Muzzle.position;
            return owner.EyePosition + owner.AimForward * 0.5f;
        }

        static Quaternion RandomCone(float degrees)
        {
            if (degrees <= 0.001f) return Quaternion.identity;
            // uniform in angle radius gives a natural centre-weighted spray
            float r = degrees * Mathf.Sqrt(UnityEngine.Random.value) * 0.5f;
            float a = UnityEngine.Random.value * Mathf.PI * 2f;
            return Quaternion.Euler(Mathf.Sin(a) * r, Mathf.Cos(a) * r, 0f);
        }

        Vector2 PatternStep(WeaponDef d, int shot)
        {
            if (shot == 1) swaySign = ((int)d.Id % 2 == 0) ? 1f : -1f;
            float noise = d.RecoilRandom * d.RecoilPerShot;
            if (shot <= d.ClimbShots)
            {
                float climb = d.RecoilPerShot * (0.85f + 0.3f * shot / Mathf.Max(1f, d.ClimbShots));
                return new Vector2(UnityEngine.Random.Range(-noise, noise) * 1.5f, climb + UnityEngine.Random.Range(-noise, noise));
            }
            float k = (shot - d.ClimbShots) / d.SwayPeriod * Mathf.PI * 2f;
            float kPrev = (shot - 1 - d.ClimbShots) / d.SwayPeriod * Mathf.PI * 2f;
            float yaw = d.SwayAmplitude * (Mathf.Sin(k) - Mathf.Sin(kPrev)) * swaySign;
            return new Vector2(yaw + UnityEngine.Random.Range(-noise, noise), d.RecoilPerShot * 0.08f + UnityEngine.Random.Range(-noise, noise) * 0.5f);
        }
    }
}
