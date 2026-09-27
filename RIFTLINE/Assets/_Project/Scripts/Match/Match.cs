using System;
using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Match rules for all modes. Competitive: buy phase → combat (100 s) → spike (45 s) → round end, Valorant economy,
    /// side swap at half. Deathmatch: free-for-all respawns. Range: target practice with a timed challenge.
    /// </summary>
    public class Match : MonoBehaviour
    {
        public const int MaxCredits = 9000;
        const float CombatTime = 100f;
        const float RoundEndTime = 6f;
        const float DmTime = 360f;
        public const int DmKillTarget = 30;
        public const int RangeTarget = 30;

        static readonly string[] BotNames =
        {
            "NOVA", "KAI", "RAVEN", "ONYX", "ECHO", "JINX", "SABLE", "HAN", "MIRAE", "SEO", "YUNA", "ZERO",
            "ATLAS", "LUMEN", "FROST", "BLAZE", "NYX", "ORION", "TAE", "HAVOC", "IRIS", "RIO",
        };

        public static Match Current { get; private set; }
        public static bool IsFfa => Current != null && Current.FreeForAll;

        public MatchConfig Config { get; private set; }
        public bool FreeForAll => Config.Mode == GameMode.Deathmatch;
        public MatchPhase Phase { get; private set; } = MatchPhase.Intro;
        public float PhaseTimeLeft { get; private set; }
        public int Round { get; private set; }
        public int HalfRound => Config.RoundsToWin - 1;
        public Combatant LocalPlayer { get; private set; }
        public Team LocalTeam => LocalPlayer != null ? LocalPlayer.Team : Team.Attack;
        public Spike Spike { get; private set; }
        public readonly List<Combatant> Players = new List<Combatant>();
        public TeamBrain AttackBrain { get; private set; }
        public TeamBrain DefendBrain { get; private set; }
        public float RangeClock { get; private set; }
        public int RangeKills { get; private set; }
        public bool RangeRunning { get; private set; }

        readonly int[] score = new int[2];
        readonly int[] lossStreak = new int[2];
        readonly Dictionary<Combatant, float> respawnAt = new Dictionary<Combatant, float>();
        Combatant planter, defuser;
        float plantProgress, defuseProgress;
        bool defuseHalf;
        bool firstBloodTaken;
        bool clutchAnnounced;
        int localRoundKills;

        public event Action<MatchPhase> PhaseChanged;
        public event Action<Team, RoundEndReason> RoundEnded;
        public event Action<bool> MatchEnded;
        public event Action SpikePlanted;
        public event Action SpikeDefused;
        public event Action SidesSwapped;
        public event Action<Combatant, int> MultiKill;
        public event Action<int> Clutch;

        public bool InputFrozen => Phase == MatchPhase.Intro || Phase == MatchPhase.MatchEnd;
        public bool CombatAllowed => Config.Mode != GameMode.Competitive || Phase == MatchPhase.Combat || Phase == MatchPhase.RoundEnd;
        public bool AbilitiesInBuyPhase => false;
        public bool BuyAllowed => Config.Mode != GameMode.Competitive || Phase == MatchPhase.BuyPhase;
        public bool SpikePlantedNow => Spike != null && Spike.State == Spike.SpikeState.Planted;
        public float PlantFraction => planter != null ? plantProgress / Spike.PlantTime : 0f;
        public float DefuseFraction => defuser != null || defuseHalf ? defuseProgress / Spike.DefuseTime : 0f;
        public bool LocalPlanting => planter != null && planter == LocalPlayer;
        public bool LocalDefusing => defuser != null && defuser == LocalPlayer;

        public int ScoreOf(Team t) => score[(int)t];

        public static Match Begin(MatchConfig config)
        {
            var go = new GameObject("Match");
            var m = go.AddComponent<Match>();
            Current = m;
            m.Config = config;
            m.Setup();
            return m;
        }

        void OnDestroy()
        {
            foreach (var c in Players)
                if (c != null) Destroy(c.gameObject);
            if (Spike != null) Destroy(Spike.gameObject);
            if (Current != this) return;
            // only the active match cleans shared world state (a rematch may already be running)
            Current = null;
            CharacterBody.ClearCorpses();
            DroppedWeapon.ClearAll();
            AbilityWorld.ClearAll();
            MapRuntime.Current?.SetBarriers(false);
        }

        void Setup()
        {
            var map = MapRuntime.Current.Data;
            var agent = AgentCatalog.Get(Config.AgentId);
            var names = new List<string>(BotNames);
            string NextName()
            {
                int i = UnityEngine.Random.Range(0, names.Count);
                string n = names[i];
                names.RemoveAt(i);
                return n;
            }

            if (Config.Mode == GameMode.Range)
            {
                LocalPlayer = Spawn("YOU", Team.Attack, agent, true, 0);
                for (int i = 0; i < Mathf.Min(6, Mathf.Max(1, map.RangeTargets.Count)); i++)
                    Spawn("DUMMY-" + (i + 1), Team.Defend, AgentCatalog.All[i % AgentCatalog.All.Length], false, 0).Brain.MakeDummy();
            }
            else if (Config.Mode == GameMode.Deathmatch)
            {
                LocalPlayer = Spawn("YOU", Team.Attack, agent, true, Config.Difficulty);
                int bots = Mathf.Clamp(Config.TeamSize * 2 - 1, 3, 11);
                for (int i = 0; i < bots; i++)
                    Spawn(NextName(), (Team)(i % 2), AgentCatalog.All[UnityEngine.Random.Range(0, AgentCatalog.All.Length)], false, Config.Difficulty);
            }
            else
            {
                Team playerTeam = Config.Side == 0 ? Team.Attack : Config.Side == 1 ? Team.Defend : (UnityEngine.Random.value < 0.5f ? Team.Attack : Team.Defend);
                LocalPlayer = Spawn("YOU", playerTeam, agent, true, Config.Difficulty);
                var pool = new List<AgentDef>(AgentCatalog.All);
                pool.Remove(agent);
                for (int i = 0; i < Config.TeamSize - 1; i++)
                    Spawn(NextName(), playerTeam, pool[i % pool.Count], false, Config.Difficulty);
                var enemyPool = new List<AgentDef>(AgentCatalog.All);
                for (int i = 0; i < Config.TeamSize; i++)
                    Spawn(NextName(), Other(playerTeam), enemyPool[(i + UnityEngine.Random.Range(0, 4)) % enemyPool.Count], false, Config.Difficulty);
                AttackBrain = new TeamBrain(Team.Attack, this);
                DefendBrain = new TeamBrain(Team.Defend, this);
            }

            WeaponId[] dmGuns = { WeaponId.Talon, WeaponId.Wraith, WeaponId.Talon, WeaponId.Hornet, WeaponId.Wraith, WeaponId.Breaker, WeaponId.Longshot };
            foreach (var c in Players)
            {
                c.Credits = Config.Mode == GameMode.Competitive ? 800 : MaxCredits;
                if (Config.Mode == GameMode.Competitive) continue;
                c.SetArmor(50f);
                if (c.IsLocalPlayer) c.Weapons.Give(WeaponCatalog.Get(WeaponId.Talon));
                else if (Config.Mode == GameMode.Deathmatch) c.Weapons.Give(WeaponCatalog.Get(dmGuns[UnityEngine.Random.Range(0, dmGuns.Length)]));
            }
            MatchEvents.Killed += OnKilledEvent;
            StartRound();
        }

        void OnDisable() => MatchEvents.Killed -= OnKilledEvent;

        public static Team Other(Team t) => t == Team.Attack ? Team.Defend : Team.Attack;

        Combatant Spawn(string displayName, Team team, AgentDef agent, bool local, int difficulty)
        {
            var go = new GameObject((local ? "Player_" : "Bot_") + displayName);
            go.AddComponent<CharacterController>();
            go.AddComponent<CharacterMotor>();
            var c = go.AddComponent<Combatant>();
            c.Init(Players.Count, displayName, team, agent, local, local ? null : BotProfile.Create(difficulty));
            if (local) go.AddComponent<PlayerController>().Init(c, PlayerView.Instance);
            Players.Add(c);
            return c;
        }

        public TeamBrain BrainOf(Team t) => t == Team.Attack ? AttackBrain : DefendBrain;

        public int AliveCount(Team t)
        {
            int n = 0;
            foreach (var c in Players)
                if (c.Alive && c.Team == t) n++;
            return n;
        }

        void SetPhase(MatchPhase p, float time)
        {
            Phase = p;
            PhaseTimeLeft = time;
            PhaseChanged?.Invoke(p);
        }

        void StartRound()
        {
            Round++;
            var map = MapRuntime.Current;
            bool competitive = Config.Mode == GameMode.Competitive;
            if (competitive && Round == HalfRound + 1 && HalfRound > 0)
                SwapSides();

            CharacterBody.ClearCorpses();
            DroppedWeapon.ClearAll();
            AbilityWorld.ClearAll();
            Shop.NewRound();
            FxManager.Instance?.ClearDecals();
            AudioManager.Instance?.StopAllLoops();
            planter = defuser = null;
            plantProgress = defuseProgress = 0f;
            defuseHalf = false;
            firstBloodTaken = false;
            clutchAnnounced = false;
            localRoundKills = 0;
            respawnAt.Clear();

            var used = new HashSet<int>();
            foreach (var c in Players)
            {
                bool wasAlive = c.Alive;
                var pt = PickSpawn(c, used);
                if (!wasAlive) c.Motor.SetEnabled(true);
                if (!wasAlive || Round == 1 || !competitive) c.Respawn(pt.Position, pt.Yaw);
                else RespawnSurvivor(c, pt);
                c.Weapons.RefillAll();
                c.Abilities.OnRoundStart();
                if (!competitive) c.SetArmor(50f);
            }

            if (Spike != null) Destroy(Spike.gameObject);
            Spike = null;
            if (competitive)
            {
                Spike = Spike.Create();
                var attackers = Players.FindAll(p => p.Team == Team.Attack);
                var carrier = attackers.Find(p => !p.IsLocalPlayer) ?? attackers[0];
                if (UnityEngine.Random.value < 0.35f && attackers.Contains(LocalPlayer)) carrier = LocalPlayer;
                Spike.GiveTo(carrier);
                map.SetBarriers(true);
                AttackBrain.OnRoundStart();
                DefendBrain.OnRoundStart();
                bool pistol = Round == 1 || Round == HalfRound + 1;
                SetPhase(MatchPhase.BuyPhase, pistol ? 35f : 25f);
            }
            else
            {
                SetPhase(MatchPhase.Combat, Config.Mode == GameMode.Deathmatch ? DmTime : 0f);
                AudioManager.Instance?.PlayUI("ui_round_start", 0.8f);
            }
        }

        void RespawnSurvivor(Combatant c, MapPoint pt)
        {
            c.Motor.Teleport(pt.Position);
            c.Yaw = pt.Yaw;
            c.Pitch = 0f;
            c.ClearStatus();
            c.Heal(Combatant.MaxHealth);
            c.Weapons.OnRespawn();
            c.Brain?.OnRespawn();
        }

        MapPoint PickSpawn(Combatant c, HashSet<int> used)
        {
            var map = MapRuntime.Current.Data;
            if (Config.Mode == GameMode.Range)
            {
                if (c.IsLocalPlayer) return map.RangeFiringLine;
                int idx = Mathf.Abs(c.Id - 1) % Mathf.Max(1, map.RangeTargets.Count);
                Vector3 p = map.RangeTargets.Count > 0 ? map.RangeTargets[idx] : map.DefendSpawns[0].Position;
                return new MapPoint(p, map.RangeFiringLine.Yaw + 180f);
            }
            if (Config.Mode == GameMode.Deathmatch) return FfaSpawn(c);
            var list = map.Spawns(c.Team);
            for (int i = 0; i < list.Count; i++)
            {
                int k = (c.Id + i) % list.Count + (c.Team == Team.Attack ? 0 : 100);
                if (used.Add(k)) return list[k % 100];
            }
            var basePt = list[c.Id % list.Count];
            return new MapPoint(basePt.Position + new Vector3(UnityEngine.Random.Range(-1.5f, 1.5f), 0f, UnityEngine.Random.Range(-1.5f, 1.5f)), basePt.Yaw);
        }

        MapPoint FfaSpawn(Combatant c)
        {
            var map = MapRuntime.Current.Data;
            var candidates = new List<MapPoint>();
            candidates.AddRange(map.AttackSpawns);
            candidates.AddRange(map.DefendSpawns);
            foreach (var z in map.Zones) candidates.Add(new MapPoint(MapRuntime.OnNav(z.Area.center), UnityEngine.Random.Range(0f, 360f)));
            MapPoint best = candidates[0];
            float bestScore = float.MinValue;
            foreach (var cand in candidates)
            {
                float nearest = 999f;
                foreach (var o in Players)
                    if (o != c && o.Alive) nearest = Mathf.Min(nearest, Vector3.Distance(o.transform.position, cand.Position));
                float s = Mathf.Min(nearest, 40f) + UnityEngine.Random.Range(0f, 12f);
                if (s > bestScore) { bestScore = s; best = cand; }
            }
            return best;
        }

        void SwapSides()
        {
            foreach (var c in Players)
            {
                c.Team = Other(c.Team);
                c.Credits = 800;
                c.SetArmor(0f);
                c.Weapons.Clear(WeaponSlot.Primary);
                c.Weapons.Clear(WeaponSlot.Secondary);
                c.Weapons.HasSpike = false;
            }
            (score[0], score[1]) = (score[1], score[0]);
            (lossStreak[0], lossStreak[1]) = (0, 0);
            AttackBrain = new TeamBrain(Team.Attack, this);
            DefendBrain = new TeamBrain(Team.Defend, this);
            AudioManager.Instance?.PlayUI("ui_switch_sides", 0.9f);
            SidesSwapped?.Invoke();
        }

        void Update()
        {
            float dt = Time.deltaTime;
            switch (Phase)
            {
                case MatchPhase.BuyPhase:
                    PhaseTimeLeft -= dt;
                    if (PhaseTimeLeft <= 0f)
                    {
                        MapRuntime.Current.SetBarriers(false);
                        SetPhase(MatchPhase.Combat, CombatTime);
                        AudioManager.Instance?.PlayUI("ui_round_start", 0.9f);
                        AttackBrain?.OnCombatStart();
                        DefendBrain?.OnCombatStart();
                    }
                    break;

                case MatchPhase.Combat:
                    AttackBrain?.Tick(dt);
                    DefendBrain?.Tick(dt);
                    if (Config.Mode == GameMode.Competitive) UpdateCompetitive(dt);
                    else if (Config.Mode == GameMode.Deathmatch) UpdateDeathmatch(dt);
                    else UpdateRange(dt);
                    break;

                case MatchPhase.RoundEnd:
                    PhaseTimeLeft -= dt;
                    if (PhaseTimeLeft <= 0f)
                    {
                        if (score[0] >= Config.RoundsToWin || score[1] >= Config.RoundsToWin) EndMatch(ScoreOf(LocalTeam) >= Config.RoundsToWin);
                        else StartRound();
                    }
                    break;
            }
            if (Config.Mode != GameMode.Competitive) ProcessRespawns();
        }

        void UpdateCompetitive(float dt)
        {
            if (!SpikePlantedNow)
            {
                PhaseTimeLeft -= dt;
                if (AliveCount(Team.Defend) == 0) { EndRound(Team.Attack, RoundEndReason.Elimination); return; }
                if (AliveCount(Team.Attack) == 0) { EndRound(Team.Defend, RoundEndReason.Elimination); return; }
                if (PhaseTimeLeft <= 0f) { EndRound(Team.Defend, RoundEndReason.TimeExpired); return; }
            }
            else
            {
                PhaseTimeLeft = Spike.Fuse;
                if (AliveCount(Team.Defend) == 0) { EndRound(Team.Attack, RoundEndReason.Elimination); return; }
            }
            CheckClutch();
        }

        void CheckClutch()
        {
            if (clutchAnnounced || LocalPlayer == null || !LocalPlayer.Alive) return;
            if (AliveCount(LocalTeam) == 1 && AliveCount(Other(LocalTeam)) >= 1)
            {
                clutchAnnounced = true;
                AudioManager.Instance?.PlayUI("ui_clutch", 0.9f);
                Clutch?.Invoke(AliveCount(Other(LocalTeam)));
            }
        }

        void UpdateDeathmatch(float dt)
        {
            PhaseTimeLeft -= dt;
            Combatant leader = null;
            foreach (var c in Players)
                if (leader == null || c.Stats.Kills > leader.Stats.Kills) leader = c;
            if (PhaseTimeLeft <= 0f || (leader != null && leader.Stats.Kills >= DmKillTarget))
                EndMatch(leader == LocalPlayer);
        }

        void UpdateRange(float dt)
        {
            if (RangeRunning) RangeClock += dt;
        }

        public void RestartRangeChallenge()
        {
            RangeKills = 0;
            RangeClock = 0f;
            RangeRunning = false;
        }

        void ProcessRespawns()
        {
            if (respawnAt.Count == 0) return;
            foreach (var kv in new List<KeyValuePair<Combatant, float>>(respawnAt))
            {
                if (Time.time < kv.Value) continue;
                respawnAt.Remove(kv.Key);
                var c = kv.Key;
                var pt = PickSpawn(c, new HashSet<int>());
                c.Motor.SetEnabled(true);
                c.Respawn(pt.Position, pt.Yaw);
                c.Weapons.RefillAll();
                c.SetArmor(50f);
                c.SpawnProtection = Config.Mode == GameMode.Deathmatch ? 1.5f : 0f;
            }
        }

        void EndRound(Team winner, RoundEndReason reason)
        {
            if (Phase != MatchPhase.Combat) return;
            score[(int)winner]++;
            Team loser = Other(winner);
            lossStreak[(int)winner] = 0;
            lossStreak[(int)loser] = Mathf.Min(lossStreak[(int)loser] + 1, 3);
            int lossBonus = lossStreak[(int)loser] == 1 ? 1900 : lossStreak[(int)loser] == 2 ? 2400 : 2900;
            foreach (var c in Players)
            {
                int add = c.Team == winner ? 3000 : lossBonus;
                c.Credits = Mathf.Min(MaxCredits, c.Credits + add);
                if (c.Team == winner) c.Stats.Score += 25;
            }
            planter = defuser = null;
            SetPhase(MatchPhase.RoundEnd, RoundEndTime);
            AudioManager.Instance?.PlayUI(winner == LocalTeam ? "ui_round_win" : "ui_round_lose", 0.9f);
            RoundEnded?.Invoke(winner, reason);
        }

        void EndMatch(bool localWon)
        {
            if (Phase == MatchPhase.MatchEnd) return;
            SetPhase(MatchPhase.MatchEnd, 0f);
            var rec = SaveSystem.Records;
            rec.matchesPlayed++;
            if (localWon) rec.matchesWon++;
            if (LocalPlayer != null)
            {
                rec.totalKills += LocalPlayer.Stats.Kills;
                if (Config.Mode == GameMode.Deathmatch) rec.bestDeathmatchKills = Mathf.Max(rec.bestDeathmatchKills, LocalPlayer.Stats.Kills);
                else rec.bestMatchKills = Mathf.Max(rec.bestMatchKills, LocalPlayer.Stats.Kills);
            }
            SaveSystem.SaveRecords();
            AudioManager.Instance?.PlayUI(localWon ? "ui_match_win" : "ui_match_lose", 1f);
            AudioManager.Instance?.PlayMusic(localWon ? "mus_victory" : "mus_defeat", 0.5f);
            MatchEnded?.Invoke(localWon);
        }

        public void OnSpikeDetonated()
        {
            if (Phase == MatchPhase.Combat) EndRound(Team.Attack, RoundEndReason.SpikeDetonated);
        }

        public void DropSpike(Vector3 position)
        {
            if (Spike == null || Spike.State != Spike.SpikeState.Carried) return;
            if (planter != null) planter = null;
            Spike.Drop(position);
        }

        public bool IsInteracting(Combatant c) => c != null && (c == planter || c == defuser);

        /// <summary>Called every frame by controllers with whether the use key is held (plant / defuse progress).</summary>
        public void Interact(Combatant c, bool held)
        {
            if (Spike == null || Phase != MatchPhase.Combat) return;
            float dt = Time.deltaTime;
            if (!held || !c.Alive)
            {
                if (planter == c) { planter = null; plantProgress = 0f; }
                if (defuser == c) { defuser = null; defuseProgress = defuseHalf ? Spike.DefuseTime * 0.5f : 0f; }
                return;
            }
            if (Spike.State == Spike.SpikeState.Carried && Spike.Carrier == c && c.Team == Team.Attack)
            {
                var site = MapRuntime.Current.Data.SiteAt(c.transform.position);
                if (site == null || !c.Motor.Grounded) return;
                if (planter != c)
                {
                    planter = c;
                    plantProgress = 0f;
                    c.Weapons.EquipSpike();
                    AudioManager.Instance?.Play3D("spike_plant_loop", c.transform.position, 0.8f, 0f, 3f, 25f);
                }
                plantProgress += dt;
                if (plantProgress >= Spike.PlantTime)
                {
                    planter = null;
                    Spike.Plant(c, site);
                    c.Stats.Score += 50;
                    c.AddUltPoint();
                    foreach (var p in Players)
                        if (p.Team == Team.Attack) p.Credits = Mathf.Min(MaxCredits, p.Credits + 300);
                    SetPhase(MatchPhase.Combat, Spike.FuseTime);
                    AudioManager.Instance?.PlayUI("ui_spike_alert", 0.9f);
                    MatchEvents.RaiseAnnounce("SPIKE PLANTED");
                    SpikePlanted?.Invoke();
                    AttackBrain?.OnSpikePlanted(site);
                    DefendBrain?.OnSpikePlanted(site);
                }
                return;
            }
            if (Spike.State == Spike.SpikeState.Planted && c.Team == Team.Defend
                && (c.transform.position - Spike.transform.position).sqrMagnitude < 1.9f * 1.9f)
            {
                if (defuser != null && defuser != c) return;
                if (defuser != c)
                {
                    defuser = c;
                    if (!defuseHalf) defuseProgress = 0f;
                    AudioManager.Instance?.Play3D("spike_defuse_loop", Spike.transform.position, 0.8f, 0f, 3f, 25f);
                }
                defuseProgress += dt;
                if (defuseProgress >= Spike.DefuseTime * 0.5f) defuseHalf = true;
                if (defuseProgress >= Spike.DefuseTime)
                {
                    defuser = null;
                    Spike.Defuse();
                    c.Stats.Score += 50;
                    c.AddUltPoint();
                    MatchEvents.RaiseAnnounce("SPIKE DEFUSED");
                    SpikeDefused?.Invoke();
                    EndRound(Team.Defend, RoundEndReason.SpikeDefused);
                }
            }
        }

        public void OnKill(Combatant victim, DamageInfo info, List<Combatant> assists)
        {
            if (planter == victim) { planter = null; plantProgress = 0f; }
            if (defuser == victim) { defuser = null; defuseProgress = defuseHalf ? Spike.DefuseTime * 0.5f : 0f; }
            var killer = info.Attacker;
            if (killer != null && killer != victim && killer.IsEnemy(victim))
            {
                killer.Stats.Kills++;
                killer.Stats.Score += 150 + (info.Zone == HitZone.Head ? 30 : 0);
                if (Config.Mode == GameMode.Competitive) killer.Credits = Mathf.Min(MaxCredits, killer.Credits + 200);
                killer.AddUltPoint();
                killer.Abilities.OnKill();
                if (!firstBloodTaken && Config.Mode == GameMode.Competitive)
                {
                    firstBloodTaken = true;
                    killer.Stats.FirstBloods++;
                }
                if (killer == LocalPlayer)
                {
                    localRoundKills++;
                    MultiKill?.Invoke(killer, Config.Mode == GameMode.Competitive ? localRoundKills : Mathf.Min(5, localRoundKills));
                    if (Config.Mode == GameMode.Competitive && localRoundKills >= Config.TeamSize && Config.TeamSize >= 3)
                    {
                        SaveSystem.Records.aces++;
                        AudioManager.Instance?.PlayUI("ui_ace", 1f);
                    }
                }
                if (Config.Mode == GameMode.Range && killer == LocalPlayer)
                {
                    if (!RangeRunning && RangeKills == 0) RangeRunning = true;
                    RangeKills++;
                    if (RangeKills >= RangeTarget && RangeRunning)
                    {
                        RangeRunning = false;
                        var rec = SaveSystem.Records;
                        if (rec.bestRangeTime <= 0f || RangeClock < rec.bestRangeTime)
                        {
                            rec.bestRangeTime = RangeClock;
                            SaveSystem.SaveRecords();
                        }
                        MatchEvents.RaiseAnnounce($"CHALLENGE COMPLETE  {RangeClock:0.00}s");
                    }
                }
            }
            foreach (var a in assists)
            {
                a.Stats.Assists++;
                a.Stats.Score += 50;
            }
            if (victim == LocalPlayer)
            {
                localRoundKills = Config.Mode == GameMode.Competitive ? localRoundKills : 0;
                PlayerView.Instance.OnLocalDeath(killer);
            }
            if (Config.Mode != GameMode.Competitive)
                respawnAt[victim] = Time.time + (Config.Mode == GameMode.Range ? 1f : 2.5f);
        }

        void OnKilledEvent(Combatant victim, DamageInfo info, Combatant[] assists)
        {
            if (victim.IsLocalPlayer || info.Attacker == null) return;
            BrainOf(victim.Team)?.OnTeammateDied(victim, info);
        }
    }
}
