using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Bot senses: view cone + line of sight (walls, smokes), flash/nearsight, hearing, damage, team intel, memory.</summary>
    public class BotPerception
    {
        const float ViewCos = 0.57f;
        const float Memory = 10f;

        readonly Combatant self;
        readonly BotProfile profile;
        readonly Dictionary<Combatant, BotContact> contacts = new Dictionary<Combatant, BotContact>();
        float scanTimer;

        public BotPerception(Combatant self, BotProfile profile)
        {
            this.self = self;
            this.profile = profile;
        }

        public Combatant BestVisible { get; private set; }

        public void Clear()
        {
            contacts.Clear();
            BestVisible = null;
        }

        BotContact Get(Combatant e)
        {
            if (!contacts.TryGetValue(e, out var c)) contacts[e] = c = new BotContact { Enemy = e };
            return c;
        }

        public void Tick(float dt)
        {
            scanTimer -= dt;
            if (scanTimer > 0f) return;
            scanTimer = 0.1f;
            BestVisible = null;
            float best = float.MaxValue;
            float range = self.Nearsighted ? 5f : 85f;
            bool blind = self.Blindness > 0.35f;
            var brain = Match.Current != null ? Match.Current.BrainOf(self.Team) : null;
            foreach (var e in Combatant.All)
            {
                if (!self.IsEnemy(e)) continue;
                if (!e.Alive)
                {
                    contacts.Remove(e);
                    continue;
                }
                bool vis = !blind && CanSee(e, range);
                if (vis)
                {
                    var c = Get(e);
                    if (!c.Visible) c.VisibleSince = Time.time;
                    c.Visible = true;
                    c.Position = e.transform.position;
                    c.LastKnown = Time.time;
                    brain?.Report(e, e.transform.position);
                    float score = Vector3.Distance(self.transform.position, e.transform.position);
                    if (Vector3.Dot(e.AimForward, (self.EyePosition - e.EyePosition).normalized) > 0.95f) score *= 0.6f;
                    if (score < best) { best = score; BestVisible = e; }
                }
                else if (contacts.TryGetValue(e, out var c))
                {
                    c.Visible = false;
                }
                if (!vis && e.Revealed)
                {
                    var c = Get(e);
                    c.Position = e.transform.position;
                    c.LastKnown = Time.time;
                }
            }
            var stale = new List<Combatant>();
            foreach (var kv in contacts)
                if (!kv.Value.Visible && kv.Value.Age > Memory) stale.Add(kv.Key);
            foreach (var s in stale) contacts.Remove(s);
        }

        bool CanSee(Combatant e, float range)
        {
            Vector3 eye = self.EyePosition;
            Vector3 chest = e.CenterMass;
            Vector3 to = chest - eye;
            float d = to.magnitude;
            if (d > range) return false;
            float cos = Vector3.Dot(self.AimForward, to / d);
            bool inView = cos > ViewCos || d < 3.5f;
            if (!inView && cos > 0.1f && d < 25f) inView = Random.value < profile.Awareness * 0.15f;
            if (!inView) return false;
            return AbilityWorld.LineOfSight(eye, e.HeadPosition) || AbilityWorld.LineOfSight(eye, chest);
        }

        public void Hear(Vector3 pos, float radius, Combatant source)
        {
            if (source == null || !self.IsEnemy(source) || !source.Alive) return;
            float d = Vector3.Distance(self.transform.position, pos);
            if (d > radius * profile.Awareness) return;
            var c = Get(source);
            if (c.Visible) return;
            c.Position = pos + Random.insideUnitSphere * (d * 0.12f);
            c.LastKnown = Time.time;
        }

        public void Share(Combatant enemy, Vector3 pos)
        {
            var c = Get(enemy);
            if (c.Visible) return;
            c.Position = pos;
            c.LastKnown = Time.time;
        }

        /// <summary>Most recent non-visible contact within maxAge seconds.</summary>
        public BotContact Freshest(float maxAge)
        {
            BotContact best = null;
            foreach (var c in contacts.Values)
                if (!c.Visible && c.Age < maxAge && (best == null || c.LastKnown > best.LastKnown)) best = c;
            return best;
        }

        public int VisibleCount
        {
            get
            {
                int n = 0;
                foreach (var c in contacts.Values) if (c.Visible) n++;
                return n;
            }
        }
    }
}
