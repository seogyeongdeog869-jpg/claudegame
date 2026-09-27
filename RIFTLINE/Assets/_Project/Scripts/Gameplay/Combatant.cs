using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// A player or bot agent: identity, health/shields, aim, status effects, economy and stats.
    /// Movement, weapons, abilities and visuals live in sibling components.
    /// </summary>
    [RequireComponent(typeof(CharacterMotor))]
    public class Combatant : MonoBehaviour
    {
        public const float MaxHealth = 100f;
        public static readonly List<Combatant> All = new List<Combatant>();

        public int Id { get; private set; }
        public string DisplayName { get; private set; }
        public Team Team { get; set; }
        public AgentDef Agent { get; private set; }
        public bool IsLocalPlayer { get; private set; }

        public float Health { get; private set; } = MaxHealth;
        public float Armor { get; private set; }
        public float ArmorCapacity { get; private set; }
        public bool Alive { get; private set; } = true;
        public int Credits { get; set; }
        public int UltPoints { get; private set; }
        public CombatStats Stats { get; } = new CombatStats();

        public CharacterMotor Motor { get; private set; }
        public WeaponHolder Weapons { get; private set; }
        public AbilityHolder Abilities { get; private set; }
        public CharacterBody Body { get; private set; }
        public BotBrain Brain { get; private set; }

        float pitch;
        public float Yaw { get; set; }
        public float Pitch { get => pitch; set => pitch = Mathf.Clamp(value, -88f, 88f); }
        public Quaternion AimRotation => Quaternion.Euler(-Pitch, Yaw, 0f);
        public Vector3 AimForward => AimRotation * Vector3.forward;
        public Vector3 EyePosition => transform.position + Vector3.up * Motor.EyeHeight;
        public Vector3 CenterMass => transform.position + Vector3.up * Mathf.Lerp(1.15f, 0.8f, Motor.CrouchAmount);
        public Vector3 HeadPosition => Body != null ? Body.HeadCenter : EyePosition + Vector3.up * 0.1f;

        // status effects
        float flashHold, flashFade, flashTimer, flashStrength;
        public float Blindness { get; private set; }
        public float NearsightTimer { get; private set; }
        public float SlowTimer { get; private set; }
        public float SlowFactor { get; private set; } = 1f;
        public float RevealTimer { get; private set; }
        public float SpawnProtection { get; set; }
        float healRate, healRemaining;

        public float LastDamageTime { get; private set; } = -99f;
        public Combatant LastAttacker { get; private set; }
        public Vector3 DeathPosition { get; private set; }
        public float DeathTime { get; private set; }
        readonly Dictionary<Combatant, float> damageTakenFrom = new Dictionary<Combatant, float>();

        public bool Revealed => RevealTimer > 0f;
        public bool Nearsighted => NearsightTimer > 0f;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        static void ResetStatics() => All.Clear();

        public void Init(int id, string displayName, Team team, AgentDef agent, bool isLocal, BotProfile profile)
        {
            Id = id;
            DisplayName = displayName;
            Team = team;
            Agent = agent;
            IsLocalPlayer = isLocal;
            Motor = GetComponent<CharacterMotor>();
            Weapons = gameObject.AddComponent<WeaponHolder>();
            Abilities = gameObject.AddComponent<AbilityHolder>();
            Body = gameObject.AddComponent<CharacterBody>();
            Weapons.Init(this);
            Abilities.Init(this);
            Body.Init(this);
            Motor.Footstep += OnFootstep;
            Motor.Landed += OnLanded;
            Motor.Jumped += OnJumped;
            if (!isLocal)
            {
                Brain = gameObject.AddComponent<BotBrain>();
                Brain.Init(this, profile);
            }
            All.Add(this);
        }

        void OnDestroy() => All.Remove(this);

        void OnFootstep(Vector3 pos, bool loud)
        {
            if (!loud || !Alive) return;
            string clip = SurfaceInfo.FootstepSound(Motor.GroundSurface);
            if (IsLocalPlayer) AudioManager.Instance?.PlayLocal(clip, 0.3f, 0.08f);
            else AudioManager.Instance?.Play3D(clip, pos, 0.95f, 0.08f, 1.5f, 34f);
            MatchEvents.RaiseNoise(pos, 28f, this);
        }

        void OnJumped()
        {
            if (IsLocalPlayer) AudioManager.Instance?.PlayLocal("jump", 0.35f, 0.08f);
            else AudioManager.Instance?.Play3D("jump", transform.position, 0.6f, 0.08f, 1.5f, 18f);
        }

        void OnLanded(float fallSpeed)
        {
            if (!Alive || fallSpeed < 4f) return;
            if (IsLocalPlayer) AudioManager.Instance?.PlayLocal("foot_land", 0.5f);
            else AudioManager.Instance?.Play3D("foot_land", transform.position, 0.9f, 0.08f, 1.5f, 30f);
            if (fallSpeed > 7f) FxManager.Instance?.Play(FxType.LandDust, transform.position + Vector3.up * 0.05f, Quaternion.identity);
            MatchEvents.RaiseNoise(transform.position, 24f, this);
        }

        public bool IsEnemy(Combatant other)
        {
            if (other == null || other == this) return false;
            return Match.Current != null && Match.Current.FreeForAll || other.Team != Team;
        }

        /// <summary>Place at a spawn point, fully healed. Keeps credits, loadout and stats.</summary>
        public void Respawn(Vector3 position, float yaw)
        {
            Motor.Teleport(position);
            Yaw = yaw;
            Pitch = 0f;
            Health = MaxHealth;
            Alive = true;
            ClearStatus();
            damageTakenFrom.Clear();
            LastAttacker = null;
            Body.BuildModel();
            Weapons.OnRespawn();
            Abilities.OnRespawn();
            Brain?.OnRespawn();
            if (IsLocalPlayer) PlayerView.Instance?.ResumeFirstPerson();
        }

        public void ClearStatus()
        {
            flashTimer = flashHold = flashFade = flashStrength = Blindness = 0f;
            NearsightTimer = SlowTimer = RevealTimer = 0f;
            SlowFactor = 1f;
            healRate = healRemaining = 0f;
        }

        public void SetArmor(float capacity)
        {
            ArmorCapacity = capacity;
            Armor = capacity;
        }

        public void AddUltPoint(int amount = 1)
        {
            if (Agent == null) return;
            int max = Agent.Get(AbilitySlot.X).UltPoints;
            bool wasReady = UltPoints >= max;
            UltPoints = Mathf.Min(max, UltPoints + amount);
            if (!wasReady && UltPoints >= max && IsLocalPlayer)
                AudioManager.Instance?.PlayUI("ui_ult_ready", 0.8f);
        }

        public void ConsumeUlt() => UltPoints = 0;

        public void FillUlt() => AddUltPoint(99);

        /// <summary>Applies damage (shields absorb first). Returns the amount actually dealt.</summary>
        public float TakeDamage(DamageInfo info)
        {
            if (!Alive || info.Amount <= 0f) return 0f;
            if (info.Attacker != null && info.Attacker != this && !info.Attacker.IsEnemy(this)) return 0f;
            if (SpawnProtection > 0f) return 0f;

            float amount = Mathf.Min(info.Amount, Health + Armor);
            float toArmor = Mathf.Min(Armor, amount);
            Armor -= toArmor;
            Health -= amount - toArmor;
            LastDamageTime = Time.time;
            if (info.Attacker != null && info.Attacker != this)
            {
                LastAttacker = info.Attacker;
                damageTakenFrom.TryGetValue(info.Attacker, out float prev);
                damageTakenFrom[info.Attacker] = prev + amount;
                if (info.Kind == DamageKind.Bullet)
                {
                    if (info.Zone == HitZone.Head) info.Attacker.Stats.Headshots++;
                    else info.Attacker.Stats.BodyHits++;
                }
            }
            MatchEvents.RaiseDamaged(this, info, amount);
            if (info.Kind != DamageKind.Ability || info.Attacker != null)
                Brain?.OnDamaged(info);
            if (Health <= 0.01f)
                Die(info);
            return amount;
        }

        void Die(DamageInfo info)
        {
            if (Abilities.TryRekindle()) return;
            Health = 0f;
            Armor = ArmorCapacity = 0f;
            Alive = false;
            DeathPosition = transform.position;
            DeathTime = Time.time;
            Stats.Deaths++;
            AddUltPoint();
            var assists = new List<Combatant>();
            foreach (var kv in damageTakenFrom)
                if (kv.Key != null && kv.Key != info.Attacker && kv.Value >= 20f)
                    assists.Add(kv.Key);
            if (IsLocalPlayer) AudioManager.Instance?.PlayLocal("pl_death", 0.9f, 0f);
            Weapons.OnDeath(info);
            Abilities.OnDeath();
            Body.Ragdoll(info);
            Motor.SetEnabled(false);
            Match.Current?.OnKill(this, info, assists);
            MatchEvents.RaiseKilled(this, info, assists.ToArray());
        }

        /// <summary>Brought back by an ally ability at the given position.</summary>
        public void Revive(Vector3 position, float health)
        {
            Motor.SetEnabled(true);
            Respawn(position, Yaw);
            Health = health;
        }

        /// <summary>Ember's ultimate: instead of dying, reappear at the marker at full health.</summary>
        public void Rekindle(Vector3 position)
        {
            Motor.Teleport(position);
            Health = MaxHealth;
            ClearStatus();
        }

        public void Heal(float amount)
        {
            if (!Alive) return;
            Health = Mathf.Min(MaxHealth, Health + amount);
        }

        public void HealOverTime(float amount, float duration)
        {
            healRemaining = amount;
            healRate = amount / Mathf.Max(0.1f, duration);
        }

        /// <summary>strength 0..1 (how directly the flash was seen), duration of full blindness.</summary>
        public void Flash(float strength, float duration)
        {
            if (!Alive || strength <= 0.05f) return;
            flashStrength = Mathf.Max(Blindness, strength);
            flashHold = duration * strength;
            flashFade = 0.6f + 0.6f * strength;
            flashTimer = 0f;
            Blindness = flashStrength;
            Brain?.OnFlashed(duration * strength);
        }

        public void Nearsight(float duration) => NearsightTimer = Mathf.Max(NearsightTimer, duration);

        public void Slow(float factor, float duration)
        {
            SlowFactor = Mathf.Min(SlowFactor, factor);
            SlowTimer = Mathf.Max(SlowTimer, duration);
        }

        public void Reveal(float duration) => RevealTimer = Mathf.Max(RevealTimer, duration);

        void Update()
        {
            float dt = Time.deltaTime;
            if (SpawnProtection > 0f) SpawnProtection -= dt;
            if (flashStrength > 0f)
            {
                flashTimer += dt;
                Blindness = flashTimer < flashHold ? flashStrength : Mathf.Lerp(flashStrength, 0f, (flashTimer - flashHold) / flashFade);
                if (flashTimer >= flashHold + flashFade) flashStrength = Blindness = 0f;
            }
            if (NearsightTimer > 0f) NearsightTimer -= dt;
            if (RevealTimer > 0f) RevealTimer -= dt;
            if (SlowTimer > 0f)
            {
                SlowTimer -= dt;
                if (SlowTimer <= 0f) SlowFactor = 1f;
            }
            if (healRemaining > 0f && Alive)
            {
                float h = Mathf.Min(healRemaining, healRate * dt);
                healRemaining -= h;
                Heal(h);
            }
        }
    }
}
