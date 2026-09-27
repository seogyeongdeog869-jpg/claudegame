using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Agent kit runtime: charges, cooldowns, kill recharges, ultimate points, equip → confirm flow for the player,
    /// direct targeted use for bots, and the behaviour of all sixteen abilities.
    /// </summary>
    public class AbilityHolder : MonoBehaviour
    {
        const float ThrowSpeed = 19f;
        const float LobSpeed = 10f;

        Combatant owner;
        readonly int[] charges = new int[3];
        readonly float[] cooldownTimer = new float[3];
        readonly int[] killCounter = new int[3];
        float castTimer;
        System.Action castDone;
        Vector3 rekindlePos;
        float rekindleUntil;
        GameObject rekindleMarker;
        AbilityPreview preview;

        public AbilityDef Equipped { get; private set; }
        public bool Casting => castTimer > 0f;
        public bool RekindleActive => Time.time < rekindleUntil;

        AgentDef Agent => owner.Agent;
        bool Practice => Match.Current != null && Match.Current.Config.Mode == GameMode.Range;
        bool Disabled => Match.Current != null && Match.Current.Config.Mode == GameMode.Deathmatch;

        public void Init(Combatant c) => owner = c;

        public int Charges(AbilitySlot slot) => slot == AbilitySlot.X ? (UltReady ? 1 : 0) : charges[(int)slot];
        public bool UltReady => owner.UltPoints >= Agent.Get(AbilitySlot.X).UltPoints;

        public float CooldownFraction(AbilitySlot slot)
        {
            if (slot == AbilitySlot.X) return 0f;
            var def = Agent.Get(slot);
            return def.Cooldown > 0f && cooldownTimer[(int)slot] > 0f ? cooldownTimer[(int)slot] / def.Cooldown : 0f;
        }

        public bool CanBuy(AbilitySlot slot)
        {
            if (slot == AbilitySlot.X) return false;
            var def = Agent.Get(slot);
            return def.Cost > 0 && charges[(int)slot] < def.MaxCharges;
        }

        public void AddCharge(AbilitySlot slot)
        {
            if (slot != AbilitySlot.X) charges[(int)slot] = Mathf.Min(charges[(int)slot] + 1, Agent.Get(slot).MaxCharges);
        }

        public void RemoveCharge(AbilitySlot slot)
        {
            if (slot != AbilitySlot.X) charges[(int)slot] = Mathf.Max(0, charges[(int)slot] - 1);
        }

        public void OnRoundStart()
        {
            Cancel();
            EndBladeStorm();
            rekindleUntil = 0f;
            if (rekindleMarker != null) Destroy(rekindleMarker);
            castTimer = 0f;
            for (int i = 0; i < 3; i++)
            {
                var def = Agent.Abilities[i];
                if (Practice) charges[i] = def.MaxCharges;
                else if (def.FreeCharges > 0) charges[i] = Mathf.Max(charges[i], def.FreeCharges);
                cooldownTimer[i] = 0f;
                killCounter[i] = 0;
            }
            if (Practice) owner.FillUlt();
        }

        public void OnRespawn()
        {
            castTimer = 0f;
            Equipped = null;
            ClearPreview();
        }

        public void OnDeath()
        {
            Cancel();
            EndBladeStorm();
            castTimer = 0f;
        }

        public void OnKill()
        {
            var special = owner.Weapons.Special;
            if (special != null && special.Def.Id == WeaponId.Voltstorm) special.Ammo = special.Def.MagSize;
            for (int i = 0; i < 3; i++)
            {
                var def = Agent.Abilities[i];
                if (def.KillsToRecharge <= 0 || charges[i] >= def.MaxCharges) continue;
                if (++killCounter[i] >= def.KillsToRecharge)
                {
                    killCounter[i] = 0;
                    charges[i]++;
                    if (owner.IsLocalPlayer) AudioManager.Instance?.PlayUI("abl_equip", 0.6f, 1.3f);
                }
            }
        }

        /// <summary>Player key press: instant abilities fire now, others are readied (weapon holstered).</summary>
        public void Activate(AbilitySlot slot)
        {
            var def = Agent.Get(slot);
            if (!Available(slot))
            {
                if (owner.IsLocalPlayer) AudioManager.Instance?.PlayUI("ui_deny", 0.6f);
                return;
            }
            if (Equipped == def) { Cancel(); return; }
            if (!def.Equippable)
            {
                Cancel();
                Execute(def, false, null);
                return;
            }
            Equipped = def;
            owner.Weapons.Holster(true);
            if (owner.IsLocalPlayer)
            {
                AudioManager.Instance?.PlayLocal("abl_equip", 0.6f);
                if (NeedsTarget(def.Kind)) preview = AbilityPreview.Create(def);
            }
        }

        public void Confirm(bool alt)
        {
            if (Equipped == null) return;
            var def = Equipped;
            Equipped = null;
            ClearPreview();
            owner.Weapons.Holster(false);
            Execute(def, alt, null);
        }

        public void Cancel()
        {
            if (Equipped == null) return;
            Equipped = null;
            ClearPreview();
            owner.Weapons.Holster(false);
        }

        void ClearPreview()
        {
            if (preview != null) Destroy(preview.gameObject);
            preview = null;
        }

        public bool Available(AbilitySlot slot)
        {
            if (Disabled || Casting || !owner.Alive) return false;
            return slot == AbilitySlot.X ? UltReady : charges[(int)slot] > 0;
        }

        /// <summary>Bot use toward a world target. Returns false if unavailable or no valid target.</summary>
        public bool UseAt(AbilitySlot slot, Vector3 target)
        {
            if (!Available(slot)) return false;
            Cancel();
            return Execute(Agent.Get(slot), false, target);
        }

        static bool NeedsTarget(AbilityKind k) =>
            k == AbilityKind.SkySmoke || k == AbilityKind.Orbital || k == AbilityKind.Barrier || k == AbilityKind.FireWall;

        void Consume(AbilityDef def)
        {
            if (def.Slot == AbilitySlot.X)
            {
                if (!Practice) owner.ConsumeUlt();
                return;
            }
            if (Practice) return;
            int i = (int)def.Slot;
            charges[i]--;
            if (def.Cooldown > 0f && cooldownTimer[i] <= 0f) cooldownTimer[i] = def.Cooldown;
        }

        void Update()
        {
            float dt = Time.deltaTime;
            for (int i = 0; i < 3; i++)
            {
                if (cooldownTimer[i] <= 0f) continue;
                cooldownTimer[i] -= dt;
                if (cooldownTimer[i] <= 0f)
                {
                    var def = Agent.Abilities[i];
                    charges[i] = Mathf.Min(def.MaxCharges, charges[i] + 1);
                    if (charges[i] < def.MaxCharges) cooldownTimer[i] = def.Cooldown;
                }
            }
            if (castTimer > 0f)
            {
                castTimer -= dt;
                if (castTimer <= 0f)
                {
                    var done = castDone;
                    castDone = null;
                    if (owner.Alive) done?.Invoke();
                }
            }
            if (preview != null && Equipped != null)
                preview.Show(TargetPoint(Equipped), owner.Yaw, Equipped.Kind == AbilityKind.FireWall ? owner.transform.position : (Vector3?)null);
            if (rekindleMarker != null && !RekindleActive) Destroy(rekindleMarker);
        }

        // ------------------------------------------------------------------ targeting helpers

        Vector3 ThrowOrigin => owner.EyePosition + owner.AimRotation * new Vector3(0.12f, -0.12f, 0.45f);

        Vector3 TargetPoint(AbilityDef def)
        {
            float range = def.Range;
            Vector3 eye = owner.EyePosition;
            Vector3 dir = owner.AimForward;
            Vector3 p = Physics.Raycast(eye, dir, out var hit, range, GameLayers.SolidMask, QueryTriggerInteraction.Ignore)
                ? hit.point + hit.normal * 0.4f
                : eye + dir * range;
            return Physics.Raycast(p + Vector3.up * 0.5f, Vector3.down, out var down, 60f, GameLayers.SolidMask, QueryTriggerInteraction.Ignore)
                ? down.point : p;
        }

        static Vector3 Ballistic(Vector3 from, Vector3 to, float speed)
        {
            Vector3 d = to - from;
            float t = Mathf.Clamp(new Vector2(d.x, d.z).magnitude / speed, 0.25f, 2.5f);
            return d / t - 0.5f * Physics.gravity * t;
        }

        Vector3 ThrowVelocity(bool alt, Vector3? target, float speed)
        {
            if (target.HasValue) return Ballistic(ThrowOrigin, target.Value, speed);
            return owner.AimForward * (alt ? LobSpeed : speed) + Vector3.up * (alt ? 2.5f : 1.2f) + owner.Motor.Velocity * 0.4f;
        }

        // ------------------------------------------------------------------ execution

        bool Execute(AbilityDef def, bool alt, Vector3? target)
        {
            var am = AudioManager.Instance;
            var fx = FxManager.Instance;
            switch (def.Kind)
            {
                case AbilityKind.SmokeThrow:
                    AbilityProjectile.Throw(ThrowOrigin, ThrowVelocity(alt, target, ThrowSpeed), def.Color, 1.6f, 1,
                        (p, n) => SmokeAt(p + Vector3.up * 1.2f, def.Radius, def.Duration, def.Color));
                    break;

                case AbilityKind.SkySmoke:
                {
                    Vector3 t = target ?? TargetPoint(def);
                    SmokeAt(t + Vector3.up * 1.6f, def.Radius, def.Duration, def.Color);
                    break;
                }

                case AbilityKind.Updraft:
                    owner.Motor.Launch(def.Amount);
                    fx?.Play(FxType.WindBurst, owner.transform.position + Vector3.up * 0.1f, Quaternion.identity);
                    Sound("abl_updraft");
                    break;

                case AbilityKind.Dash:
                {
                    Vector3 v = owner.Motor.Velocity;
                    Vector3 dir = target.HasValue ? target.Value - owner.transform.position
                        : new Vector2(v.x, v.z).magnitude > 1f ? v : owner.AimForward;
                    owner.Motor.Dash(dir, def.Range, def.Duration);
                    fx?.Play(FxType.WindBurst, owner.transform.position + Vector3.up * 1f, Quaternion.LookRotation(new Vector3(dir.x, 0f, dir.z) + Vector3.forward * 0.001f) * Quaternion.Euler(90f, 0f, 0f));
                    Sound("abl_dash");
                    break;
                }

                case AbilityKind.BladeStorm:
                    owner.Weapons.Give(WeaponCatalog.Get(WeaponId.Voltstorm));
                    Sound("abl_knife_ready");
                    break;

                case AbilityKind.FireWall:
                    FireWall(def, target);
                    break;

                case AbilityKind.FlashOrb:
                    Sound("abl_flash_warn");
                    AbilityProjectile.Throw(ThrowOrigin, ThrowVelocity(alt, target, 22f), def.Color, alt ? 0.35f : 0.6f, 0,
                        (p, n) => FlashAt(p + n * 0.3f, def.Duration));
                    break;

                case AbilityKind.FireZone:
                    AbilityProjectile.Throw(ThrowOrigin, ThrowVelocity(true, target, 14f), def.Color, 3f, 2,
                        (p, n) => FireAt(MapRuntime.Ground(p), def));
                    break;

                case AbilityKind.Rekindle:
                    rekindlePos = owner.transform.position;
                    rekindleUntil = Time.time + def.Duration;
                    if (rekindleMarker != null) Destroy(rekindleMarker);
                    rekindleMarker = FxLibrary.FireVolume(rekindlePos, 0.35f, def.Duration);
                    AbilityWorld.Track(rekindleMarker);
                    fx?.Play(FxType.RebirthBurst, rekindlePos, Quaternion.identity, 0.6f);
                    Sound("abl_ult_cast");
                    break;

                case AbilityKind.ReconDart:
                    AbilityProjectile.Throw(ThrowOrigin, target.HasValue ? Ballistic(ThrowOrigin, target.Value, 30f) : owner.AimForward * 32f,
                        def.Color, 4f, 1, (p, n) => ReconPulse.Deploy(owner, p, n, def), 0.35f);
                    Sound("abl_throw");
                    break;

                case AbilityKind.Nearsight:
                {
                    Vector3 dir = target.HasValue ? target.Value - owner.transform.position : owner.AimForward;
                    NearsightWave.Launch(owner, owner.transform.position + Vector3.up * 1.2f, dir, def);
                    break;
                }

                case AbilityKind.Orbital:
                    OrbitalStrike.Call(owner, target ?? TargetPoint(def), def);
                    Sound("abl_ult_cast");
                    break;

                case AbilityKind.Barrier:
                {
                    Vector3 t = target ?? TargetPoint(def);
                    float yaw = target.HasValue ? Quaternion.LookRotation(Flat(t - owner.transform.position)).eulerAngles.y : owner.Yaw;
                    BarrierWall.Raise(owner, t, yaw, def);
                    break;
                }

                case AbilityKind.SlowOrb:
                    AbilityProjectile.Throw(ThrowOrigin, ThrowVelocity(alt, target, 16f), def.Color, 3f, 1, (p, n) =>
                    {
                        Vector3 g = MapRuntime.Ground(p);
                        var zone = AreaEffect.Create(owner, g, g, def.Radius, def.Duration);
                        zone.SlowFactor = 1f - def.Amount;
                        zone.Visual = FxLibrary.FieldVolume(g, def.Radius, def.Color, def.Duration);
                        AbilityWorld.Track(zone.Visual);
                        AudioManager.Instance?.Play3D("abl_slow_deploy", g, 1f, 0.05f, 4f, 40f);
                    });
                    break;

                case AbilityKind.Heal:
                {
                    var who = HealTarget(def.Range) ?? owner;
                    if (who.Health >= Combatant.MaxHealth - 1f && who == owner) return Deny();
                    who.HealOverTime(def.Amount, def.Duration);
                    fx?.Play(FxType.HealBurst, who.transform.position + Vector3.up * 0.1f, Quaternion.identity);
                    AudioManager.Instance?.Play3D("abl_heal", who.transform.position, 1f, 0.03f, 3f, 30f);
                    break;
                }

                case AbilityKind.Revive:
                {
                    var ally = ReviveTarget(def.Range);
                    if (ally == null) return Deny();
                    castTimer = 1.2f;
                    Sound("abl_revive");
                    castDone = () =>
                    {
                        if (ally.Alive) return;
                        Vector3 pos = ally.DeathPosition;
                        ally.Body.DestroyCorpse();
                        ally.Revive(pos, Combatant.MaxHealth);
                        FxManager.Instance?.Play(FxType.RebirthBurst, pos, Quaternion.identity);
                    };
                    break;
                }
            }
            Consume(def);
            return true;
        }

        bool Deny()
        {
            if (owner.IsLocalPlayer) AudioManager.Instance?.PlayUI("ui_deny", 0.6f);
            return false;
        }

        void Sound(string clip)
        {
            if (owner.IsLocalPlayer) AudioManager.Instance?.PlayLocal(clip, 0.9f);
            else AudioManager.Instance?.Play3D(clip, owner.transform.position, 1f, 0.05f, 3f, 40f);
        }

        static Vector3 Flat(Vector3 v)
        {
            v.y = 0f;
            return v.sqrMagnitude < 1e-4f ? Vector3.forward : v;
        }

        void SmokeAt(Vector3 center, float radius, float duration, Color tint)
        {
            var vol = FxLibrary.SmokeVolume(center, radius, tint, duration);
            AbilityWorld.Track(vol);
            Destroy(vol, duration + 3f);
            AbilityWorld.AddBlocker(center + Vector3.down * radius * 0.3f, center + Vector3.up * radius * 0.3f, radius * 0.92f, duration);
            FxManager.Instance?.Play(FxType.OrbPop, center, Quaternion.identity, 1.2f);
            AudioManager.Instance?.Play3D("abl_smoke_deploy", center, 1f, 0.05f, 4f, 45f);
        }

        void FlashAt(Vector3 point, float duration)
        {
            FxManager.Instance?.Play(FxType.FlashBurst, point, Quaternion.identity);
            FxManager.Instance?.Light(point, new Color(1f, 0.9f, 0.75f), 12f, 18f, 0.35f);
            AudioManager.Instance?.Play3D("abl_flash_pop", point, 1f, 0.03f, 5f, 55f);
            foreach (var c in Combatant.All)
            {
                if (!c.Alive) continue;
                Vector3 eye = c.EyePosition;
                if ((point - eye).sqrMagnitude > 45f * 45f || !AbilityWorld.LineOfSight(eye, point)) continue;
                float dot = Vector3.Dot(c.AimForward, (point - eye).normalized);
                c.Flash(Mathf.Clamp01((dot + 0.25f) / 0.95f), duration);
            }
        }

        void FireAt(Vector3 ground, AbilityDef def)
        {
            var zone = AreaEffect.Create(owner, ground, ground, def.Radius, def.Duration);
            zone.DamagePerSecond = def.Amount;
            zone.OwnerHealPerSecond = 12.5f;
            zone.Icon = def.Icon;
            zone.Visual = FxLibrary.FireVolume(ground, def.Radius, def.Duration);
            AbilityWorld.Track(zone.Visual);
            zone.Loop = AudioManager.Instance?.PlayLoop("abl_fire_loop", ground, 0.9f, 3f, 30f);
            FxManager.Instance?.Play(FxType.FireBurst, ground, Quaternion.identity);
            FxManager.Instance?.Light(ground + Vector3.up, new Color(1f, 0.5f, 0.15f), 6f, def.Radius * 3f, 0.8f);
            FxManager.Instance?.Decal(ground + Vector3.up * 0.05f, Vector3.up, def.Radius * 2f, true);
            AudioManager.Instance?.Play3D("abl_fire_ignite", ground, 1f, 0.05f, 4f, 40f);
        }

        void FireWall(AbilityDef def, Vector3? target)
        {
            Vector3 dir = Flat(target.HasValue ? target.Value - owner.transform.position : owner.AimForward).normalized;
            Vector3 start = owner.transform.position + dir * 1.2f + Vector3.up * 0.5f;
            float length = def.Range;
            if (Physics.Raycast(start, dir, out var hit, def.Range, GameLayers.SolidMask, QueryTriggerInteraction.Ignore))
                length = Mathf.Max(1f, hit.distance - 0.2f);
            Vector3 a = MapRuntime.Ground(start);
            Vector3 b = MapRuntime.Ground(start + dir * length);
            var zone = AreaEffect.Create(owner, a, b, def.Radius, def.Duration);
            zone.DamagePerSecond = def.Amount;
            zone.OwnerHealPerSecond = 12.5f;
            zone.Icon = def.Icon;
            zone.Visual = FxLibrary.FireWallVolume(a, b, def.Duration);
            AbilityWorld.Track(zone.Visual);
            zone.Loop = AudioManager.Instance?.PlayLoop("abl_fire_loop", (a + b) * 0.5f, 1f, 4f, 35f);
            AbilityWorld.AddBlocker(a + Vector3.up * 1.6f, b + Vector3.up * 1.6f, 1.5f, def.Duration);
            AudioManager.Instance?.Play3D("abl_fire_ignite", a, 1f, 0.05f, 4f, 40f);
        }

        Combatant HealTarget(float range)
        {
            Combatant best = null;
            float bestDot = Mathf.Cos(10f * Mathf.Deg2Rad);
            foreach (var c in Combatant.All)
            {
                if (c == owner || !c.Alive || owner.IsEnemy(c)) continue;
                Vector3 to = c.CenterMass - owner.EyePosition;
                if (to.magnitude > range) continue;
                float dot = Vector3.Dot(to.normalized, owner.AimForward);
                if (dot > bestDot && AbilityWorld.LineOfSight(owner.EyePosition, c.CenterMass)) { bestDot = dot; best = c; }
            }
            return best;
        }

        Combatant ReviveTarget(float range)
        {
            Combatant best = null;
            float bestDist = range;
            foreach (var c in Combatant.All)
            {
                if (c == owner || c.Alive || owner.IsEnemy(c) || c.Body.Corpse == null) continue;
                float d = Vector3.Distance(c.DeathPosition, owner.transform.position);
                if (d < bestDist) { bestDist = d; best = c; }
            }
            return best;
        }

        /// <summary>Called when the owner would die: consumes an active Rekindle instead.</summary>
        public bool TryRekindle()
        {
            if (!RekindleActive) return false;
            rekindleUntil = 0f;
            if (rekindleMarker != null) Destroy(rekindleMarker);
            owner.Rekindle(rekindlePos);
            FxManager.Instance?.Play(FxType.RebirthBurst, rekindlePos, Quaternion.identity);
            AudioManager.Instance?.Play3D("abl_rekindle", rekindlePos, 1f, 0f, 4f, 50f);
            return true;
        }

        public void EndBladeStorm()
        {
            var sp = owner.Weapons.Special;
            if (sp != null && sp.Def.Id == WeaponId.Voltstorm) owner.Weapons.RemoveSpecial();
        }
    }
}
