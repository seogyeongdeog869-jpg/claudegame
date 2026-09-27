using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Ticking area (sphere or capsule segment): damages enemies, heals its owner and/or slows everyone inside.
    /// Used by fire zones, the fire wall, slow fields and the orbital lance.
    /// </summary>
    public class AreaEffect : MonoBehaviour
    {
        const float Tick = 0.2f;

        public Combatant Owner;
        public Vector3 A, B;
        public float Radius;
        public float Height = 3f;
        public float DamagePerSecond;
        public float OwnerHealPerSecond;
        public float SlowFactor = 1f;
        public string Icon;
        public float Duration;
        public float Delay;
        public GameObject Visual;
        public AudioLoop Loop;

        float timer, tickTimer;

        void Update()
        {
            float dt = Time.deltaTime;
            timer += dt;
            if (timer < Delay) return;
            if (timer >= Delay + Duration)
            {
                Visual.StopEmitting();
                if (Visual != null) Destroy(Visual, 3f);
                Loop?.Stop(0.5f);
                Destroy(gameObject);
                return;
            }
            tickTimer -= dt;
            if (tickTimer > 0f) return;
            tickTimer = Tick;
            foreach (var c in new List<Combatant>(Combatant.All))
            {
                if (!c.Alive || !Inside(c.transform.position)) continue;
                if (SlowFactor < 1f) c.Slow(SlowFactor, Tick + 0.1f);
                if (c == Owner)
                {
                    if (OwnerHealPerSecond > 0f) c.Heal(OwnerHealPerSecond * Tick);
                    continue;
                }
                if (DamagePerSecond > 0f && Owner != null && Owner.IsEnemy(c))
                {
                    c.TakeDamage(new DamageInfo
                    {
                        Attacker = Owner, Amount = DamagePerSecond * Tick, Kind = DamageKind.Ability,
                        Point = c.CenterMass, Direction = Vector3.up, Source = Icon,
                    });
                }
            }
        }

        public bool Inside(Vector3 feet)
        {
            Vector3 ab = B - A;
            float t = ab.sqrMagnitude < 1e-6f ? 0f : Mathf.Clamp01(Vector3.Dot(feet - A, ab) / ab.sqrMagnitude);
            Vector3 c = A + ab * t;
            Vector2 flat = new Vector2(feet.x - c.x, feet.z - c.z);
            return flat.sqrMagnitude < Radius * Radius && feet.y > c.y - 1.5f && feet.y < c.y + Height;
        }

        public static AreaEffect Create(Combatant owner, Vector3 a, Vector3 b, float radius, float duration)
        {
            var go = new GameObject("AreaEffect");
            go.transform.position = (a + b) * 0.5f;
            var e = go.AddComponent<AreaEffect>();
            e.Owner = owner;
            e.A = a;
            e.B = b;
            e.Radius = radius;
            e.Duration = duration;
            AbilityWorld.Track(go);
            return e;
        }
    }
}
