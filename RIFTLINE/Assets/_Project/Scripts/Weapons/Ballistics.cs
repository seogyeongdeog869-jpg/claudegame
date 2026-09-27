using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Hitscan shots with wall penetration, damage falloff, hit zones, impacts and bullet whizz.</summary>
    public static class Ballistics
    {
        const int MaxPenetrations = 2;
        static readonly RaycastHit[] hits = new RaycastHit[48];
        static readonly Comparer<RaycastHit> byDistance = Comparer<RaycastHit>.Create((a, b) => a.distance.CompareTo(b.distance));

        /// <summary>Fire one ray. Returns the end point (for tracers).</summary>
        public static Vector3 Hitscan(Combatant shooter, WeaponDef def, Vector3 origin, Vector3 dir, float damageScale = 1f)
        {
            float range = def.Range;
            Vector3 end = origin + dir * range;
            int n = Physics.RaycastNonAlloc(origin, dir, hits, range, GameLayers.ShotMask, QueryTriggerInteraction.Ignore);
            System.Array.Sort(hits, 0, n, byDistance);
            float mult = damageScale;
            int pens = 0;
            float passedUntil = -1f;
            for (int i = 0; i < n; i++)
            {
                var h = hits[i];
                if (h.distance < passedUntil) continue;
                var hb = h.collider.GetComponent<Hitbox>();
                if (hb != null)
                {
                    var victim = hb.Owner;
                    if (victim == null || victim == shooter || !victim.Alive || !shooter.IsEnemy(victim)) continue;
                    var band = def.BandAt(h.distance);
                    var info = new DamageInfo
                    {
                        Attacker = shooter,
                        Amount = band.For(hb.Zone) * mult,
                        Zone = hb.Zone,
                        Kind = DamageKind.Bullet,
                        Point = h.point,
                        Direction = dir,
                        Source = def.KillIcon,
                        Penetrated = pens > 0,
                    };
                    victim.TakeDamage(info);
                    var fx = FxManager.Instance;
                    if (fx != null)
                    {
                        fx.Play(hb.Zone == HitZone.Head ? FxType.ImpactHead : FxType.ImpactBody, h.point, Quaternion.LookRotation(-dir));
                    }
                    AudioManager.Instance?.Play3D(hb.Zone == HitZone.Head ? "imp_head" : "imp_body_" + Random.Range(1, 4), h.point, 0.9f, 0.06f, 2f, 40f);
                    return h.point;
                }

                string surface = SurfaceInfo.Of(h.collider);
                Impact(h.point, h.normal, surface, h.collider.gameObject.layer == GameLayers.World);
                var breakable = h.collider.GetComponentInParent<Breakable>();
                if (breakable != null) breakable.Damage(def.BandAt(h.distance).Body * mult * 2f, shooter);

                float thickness = Thickness(h, dir, def.Penetration);
                if (thickness < 0f || pens >= MaxPenetrations)
                {
                    end = h.point;
                    WhizzLocalPlayer(shooter, origin, end);
                    return end;
                }
                pens++;
                mult *= Mathf.Lerp(0.75f, 0.35f, thickness / Mathf.Max(0.01f, def.Penetration));
                passedUntil = h.distance + thickness;
                Vector3 exit = h.point + dir * thickness;
                FxManager.Instance?.Play(FxManager.ImpactFor(surface), exit, Quaternion.LookRotation(dir), 0.7f);
            }
            WhizzLocalPlayer(shooter, origin, end);
            return end;
        }

        public static void Impact(Vector3 point, Vector3 normal, string surface, bool decal)
        {
            var fx = FxManager.Instance;
            if (fx != null)
            {
                fx.Play(FxManager.ImpactFor(surface), point, Quaternion.LookRotation(normal));
                if (decal) fx.Decal(point, normal, Random.Range(0.07f, 0.1f), false);
            }
            AudioManager.Instance?.Play3D(SurfaceInfo.ImpactSound(surface), point, 0.55f, 0.1f, 1.5f, 30f);
        }

        static float Thickness(RaycastHit h, Vector3 dir, float maxPen)
        {
            if (maxPen <= 0f) return -1f;
            var back = new Ray(h.point + dir * maxPen, -dir);
            return h.collider.Raycast(back, out var exit, maxPen) ? maxPen - exit.distance : -1f;
        }

        static void WhizzLocalPlayer(Combatant shooter, Vector3 from, Vector3 to)
        {
            var local = Match.Current != null ? Match.Current.LocalPlayer : null;
            if (local == null || local == shooter || !local.Alive || !shooter.IsEnemy(local)) return;
            Vector3 head = local.EyePosition;
            Vector3 seg = to - from;
            float t = Mathf.Clamp01(Vector3.Dot(head - from, seg) / Mathf.Max(seg.sqrMagnitude, 0.001f));
            Vector3 closest = from + seg * t;
            if (t > 0.02f && t < 0.98f && (closest - head).sqrMagnitude < 2.2f)
                AudioManager.Instance?.Play3D("bullet_whiz_" + Random.Range(1, 3), closest, 0.8f, 0.1f, 1f, 8f);
        }

        /// <summary>Knife strike: short sphere sweep, backstabs deal triple damage.</summary>
        public static bool Melee(Combatant attacker, WeaponDef def, bool heavy)
        {
            Vector3 origin = attacker.EyePosition;
            Vector3 dir = attacker.AimForward;
            int n = Physics.SphereCastNonAlloc(origin, 0.3f, dir, hits, def.Range, GameLayers.ShotMask, QueryTriggerInteraction.Ignore);
            System.Array.Sort(hits, 0, n, byDistance);
            for (int i = 0; i < n; i++)
            {
                var h = hits[i];
                var hb = h.collider.GetComponent<Hitbox>();
                if (hb != null)
                {
                    var victim = hb.Owner;
                    if (victim == null || victim == attacker || !victim.Alive || !attacker.IsEnemy(victim)) continue;
                    bool back = Vector3.Dot(victim.AimForward, (victim.transform.position - attacker.transform.position).normalized) > 0.45f;
                    float dmg = (heavy ? 75f : 50f) * (back ? 3f : 1f);
                    Vector3 point = h.point == Vector3.zero ? victim.CenterMass : h.point;
                    victim.TakeDamage(new DamageInfo
                    {
                        Attacker = attacker, Amount = dmg, Zone = HitZone.Body, Kind = DamageKind.Melee,
                        Point = point, Direction = dir, Source = def.KillIcon,
                    });
                    FxManager.Instance?.Play(FxType.ImpactBody, point, Quaternion.LookRotation(-dir));
                    AudioManager.Instance?.Play3D("wpn_knife_hit", point, 1f, 0.08f, 2f, 25f);
                    return true;
                }
                if (h.distance <= 0f) continue;
                Impact(h.point, h.normal, SurfaceInfo.Of(h.collider), false);
                return true;
            }
            return false;
        }
    }
}
