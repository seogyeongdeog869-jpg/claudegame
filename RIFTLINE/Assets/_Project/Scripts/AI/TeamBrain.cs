using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Team strategy. Attack: pick a site, group at staging, execute with utility, plant, hold post-plant.
    /// Defense: spread across sites and mid, rotate on intel, regroup and retake after a plant.
    /// Also the team's shared memory of spotted enemies (minimap + callouts).
    /// </summary>
    public class TeamBrain
    {
        readonly Team team;
        readonly Match match;
        readonly Dictionary<Combatant, float> spottedUntil = new Dictionary<Combatant, float>();
        readonly Dictionary<Combatant, Vector3> lastSeen = new Dictionary<Combatant, Vector3>();
        SiteData target;
        SiteData planted;
        SiteData rotatedTo;
        float clock, executeAt, thinkTimer;
        bool executing, retakePush;

        public TeamBrain(Team team, Match match)
        {
            this.team = team;
            this.match = match;
        }

        MapData Map => MapRuntime.Current.Data;

        List<Combatant> Bots()
        {
            var l = new List<Combatant>();
            foreach (var p in match.Players)
                if (p.Team == team && p.Brain != null && p.Alive) l.Add(p);
            return l;
        }

        public bool IsSpotted(Combatant enemy) => spottedUntil.TryGetValue(enemy, out var t) && Time.time < t;

        public void Report(Combatant enemy, Vector3 pos)
        {
            bool fresh = !IsSpotted(enemy);
            spottedUntil[enemy] = Time.time + 2.5f;
            lastSeen[enemy] = pos;
            if (!fresh) return;
            foreach (var p in match.Players)
                if (p.Team == team && p.Brain != null && p.Alive) p.Brain.Perception.Share(enemy, pos);
        }

        public void OnTeammateDied(Combatant victim, DamageInfo info)
        {
            if (info.Attacker != null && info.Attacker.Alive && info.Attacker.Team != team)
                Report(info.Attacker, info.Attacker.transform.position);
        }

        public void OnRoundStart()
        {
            executing = retakePush = false;
            planted = rotatedTo = null;
            clock = 0f;
            spottedUntil.Clear();
            lastSeen.Clear();
            BotBuyer.BuyForTeam(team, match);
            if (team == Team.Attack)
            {
                target = Map.Sites[Random.Range(0, Map.Sites.Count)];
                executeAt = Random.Range(16f, 42f);
            }
            AssignInitial();
        }

        public void OnCombatStart() => AssignInitial();

        void AssignInitial()
        {
            var bots = Bots();
            if (bots.Count == 0) return;
            if (team == Team.Attack)
            {
                int lurker = bots.Count >= 4 ? Random.Range(0, bots.Count) : -1;
                for (int i = 0; i < bots.Count; i++)
                {
                    var b = bots[i];
                    if (i == lurker && b.Weapons.HasSpike == false && Map.LurkSpots.Count > 0)
                    {
                        var lp = Map.LurkSpots[Random.Range(0, Map.LurkSpots.Count)];
                        b.Brain.SetOrder(BotOrder.At(BotMode.Lurk, Jitter(lp.Position, 1f), lp.Yaw, target, true));
                        continue;
                    }
                    var st = target.AttackerStaging.Count > 0 ? target.AttackerStaging[i % target.AttackerStaging.Count] : target.Center;
                    b.Brain.SetOrder(BotOrder.At(BotMode.Move, Jitter(st, 2f), Yaw(st, target.Center), target));
                }
            }
            else
            {
                var plan = new List<int>();
                for (int i = 0; i < bots.Count; i++) plan.Add(i % 3);
                for (int i = 0; i < bots.Count; i++)
                {
                    int slot = plan[i];
                    if (slot == 2 && Map.MidHolds.Count > 0)
                    {
                        var mh = Map.MidHolds[Random.Range(0, Map.MidHolds.Count)];
                        bots[i].Brain.SetOrder(BotOrder.At(BotMode.Hold, Jitter(mh.Position, 0.8f), mh.Yaw));
                        continue;
                    }
                    var site = Map.Sites[slot % Map.Sites.Count];
                    HoldAt(bots[i], site, i);
                }
            }
        }

        void HoldAt(Combatant b, SiteData site, int index)
        {
            if (site.DefenderHolds.Count == 0)
            {
                b.Brain.SetOrder(BotOrder.At(BotMode.Hold, site.Center, 180f, site));
                return;
            }
            var h = site.DefenderHolds[(index + Random.Range(0, site.DefenderHolds.Count)) % site.DefenderHolds.Count];
            b.Brain.SetOrder(BotOrder.At(BotMode.Hold, Jitter(h.Position, 0.6f), h.Yaw, site));
        }

        public void OnSpikePlanted(SiteData site)
        {
            planted = site;
            retakePush = false;
            var bots = Bots();
            for (int i = 0; i < bots.Count; i++)
            {
                var b = bots[i];
                if (team == Team.Attack)
                {
                    var pp = site.PostPlant.Count > 0 ? site.PostPlant[i % site.PostPlant.Count] : new MapPoint(site.Center, 0f);
                    b.Brain.SetOrder(BotOrder.At(BotMode.PostPlant, Jitter(pp.Position, 1f), pp.Yaw, site));
                }
                else
                {
                    var rs = site.RetakeStaging.Count > 0 ? site.RetakeStaging[i % site.RetakeStaging.Count] : site.Center;
                    b.Brain.SetOrder(BotOrder.At(BotMode.Retake, Jitter(rs, 1.5f), Yaw(rs, site.Center), site));
                }
            }
        }

        public void Tick(float dt)
        {
            clock += dt;
            thinkTimer -= dt;
            if (thinkTimer > 0f) return;
            thinkTimer = 0.5f;
            if (team == Team.Attack) TickAttack();
            else TickDefense();
        }

        void TickAttack()
        {
            if (planted != null) return;
            var spike = match.Spike;
            var bots = Bots();
            if (bots.Count == 0 || spike == null) return;

            if (spike.State == Spike.SpikeState.Dropped)
            {
                Combatant nearest = null;
                float best = float.MaxValue;
                foreach (var b in bots)
                {
                    float d = Vector3.Distance(b.transform.position, spike.transform.position);
                    if (d < best) { best = d; nearest = b; }
                }
                if (nearest != null && (nearest.Brain.Order.Mode != BotMode.Move || (nearest.Brain.Order.Goal - spike.transform.position).sqrMagnitude > 4f))
                    nearest.Brain.SetOrder(BotOrder.At(BotMode.Move, spike.transform.position, nearest.Yaw, target));
            }

            if (!executing)
            {
                int arrived = 0;
                foreach (var b in bots)
                    if (b.Brain.Order.Mode == BotMode.Move && Vector3.Distance(b.transform.position, b.Brain.Order.Goal) < 5f) arrived++;
                bool timeUp = match.PhaseTimeLeft < 40f;
                if (clock >= executeAt || timeUp || arrived >= Mathf.Max(1, Mathf.CeilToInt(bots.Count * 0.6f)))
                    Execute(bots);
                return;
            }

            var carrier = spike.State == Spike.SpikeState.Carried ? spike.Carrier : null;
            if (carrier != null && carrier.Brain != null && carrier.Brain.Order.Mode != BotMode.Plant)
            {
                var spot = target.PlantSpots[Random.Range(0, target.PlantSpots.Count)];
                carrier.Brain.SetOrder(BotOrder.At(BotMode.Plant, spot, Yaw(spot, target.Center), target));
            }
        }

        void Execute(List<Combatant> bots)
        {
            executing = true;
            var spots = new List<Vector3>(target.PlantSpots);
            foreach (var h in target.DefenderHolds) spots.Add(h.Position);
            for (int i = 0; i < bots.Count; i++)
            {
                var b = bots[i];
                if (b.Brain.Order.Mode == BotMode.Lurk && Random.value < 0.5f) continue;
                if (b.Weapons.HasSpike)
                {
                    var spot = target.PlantSpots[Random.Range(0, target.PlantSpots.Count)];
                    b.Brain.SetOrder(BotOrder.At(BotMode.Plant, spot, Yaw(spot, target.Center), target));
                    continue;
                }
                var g = spots[(i + 1) % spots.Count];
                b.Brain.SetOrder(BotOrder.At(BotMode.Execute, Jitter(g, 1.5f), Yaw(b.transform.position, target.Center), target));
            }
        }

        void TickDefense()
        {
            var bots = Bots();
            if (bots.Count == 0) return;
            var spike = match.Spike;
            if (planted != null && spike != null && spike.State == Spike.SpikeState.Planted)
            {
                if (!retakePush)
                {
                    int arrived = 0;
                    foreach (var b in bots)
                        if (Vector3.Distance(b.transform.position, b.Brain.Order.Goal) < 5f) arrived++;
                    if (arrived >= Mathf.CeilToInt(bots.Count * 0.5f) || spike.Fuse < 24f) retakePush = true;
                    else return;
                }
                Combatant defuser = null;
                float best = float.MaxValue;
                foreach (var b in bots)
                {
                    float d = Vector3.Distance(b.transform.position, spike.transform.position);
                    if (d < best) { best = d; defuser = b; }
                }
                foreach (var b in bots)
                {
                    if (b == defuser)
                    {
                        if (b.Brain.Order.Mode != BotMode.Defuse)
                            b.Brain.SetOrder(BotOrder.At(BotMode.Defuse, spike.transform.position, b.Yaw, planted));
                    }
                    else if (b.Brain.Order.Mode != BotMode.Execute)
                    {
                        var g = planted.PlantSpots[Random.Range(0, planted.PlantSpots.Count)];
                        b.Brain.SetOrder(BotOrder.At(BotMode.Execute, Jitter(g, 3f), Yaw(g, spike.transform.position), planted));
                    }
                }
                return;
            }

            if (rotatedTo != null) return;
            foreach (var site in Map.Sites)
            {
                int heat = 0;
                bool spikeSeen = false;
                foreach (var kv in lastSeen)
                {
                    if (!IsSpotted(kv.Key) || Vector3.Distance(kv.Value, site.Center) > 30f) continue;
                    heat++;
                    if (kv.Key.Weapons.HasSpike) spikeSeen = true;
                }
                if (heat < 2 && !spikeSeen) continue;
                rotatedTo = site;
                int i = 0;
                foreach (var b in bots)
                {
                    if (b.Brain.Order.Site == site) continue;
                    if (Random.value < 0.35f && b.Brain.Order.Site == null) continue;
                    var rs = site.RetakeStaging.Count > 0 ? site.RetakeStaging[i++ % site.RetakeStaging.Count] : site.Center;
                    b.Brain.SetOrder(BotOrder.At(BotMode.Hold, Jitter(rs, 1.5f), Yaw(rs, site.Center), site));
                }
                break;
            }
        }

        static Vector3 Jitter(Vector3 p, float r)
        {
            Vector2 j = Random.insideUnitCircle * r;
            return MapRuntime.OnNav(p + new Vector3(j.x, 0f, j.y), 2f);
        }

        static float Yaw(Vector3 from, Vector3 to)
        {
            Vector3 d = to - from;
            return Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg;
        }
    }
}
