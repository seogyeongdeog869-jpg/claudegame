using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Human-like aim: finite turn speed with a flick-then-settle response, an initial placement error that
    /// shrinks while tracking, and recoil compensation proportional to skill.
    /// </summary>
    public class BotAim
    {
        readonly Combatant self;
        readonly BotProfile profile;
        Vector3 error;
        float settle;
        Combatant lastTarget;

        public BotAim(Combatant self, BotProfile profile)
        {
            this.self = self;
            this.profile = profile;
        }

        public void ResetTarget() => lastTarget = null;

        /// <summary>Turn toward a point. Returns the remaining angular error in degrees.</summary>
        public float TrackPoint(Vector3 point, float dt, float speedScale = 1f)
        {
            Vector3 dir = point - self.EyePosition;
            if (dir.sqrMagnitude < 0.01f) return 0f;
            float yaw = Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg;
            float pitch = Mathf.Asin(Mathf.Clamp(dir.normalized.y, -1f, 1f)) * Mathf.Rad2Deg;
            Vector2 recoil = self.Weapons.Recoil;
            yaw -= recoil.x * profile.SprayControl;
            pitch -= recoil.y * profile.SprayControl;
            float dy = Mathf.DeltaAngle(self.Yaw, yaw);
            float dp = pitch - self.Pitch;
            float k = 1f - Mathf.Exp(-dt * 12f);
            float max = profile.TurnSpeed * speedScale * dt;
            float sy = Mathf.Clamp(dy * k + Mathf.Sign(dy) * Mathf.Min(Mathf.Abs(dy), 20f) * dt, -max, max);
            float sp = Mathf.Clamp(dp * k, -max, max);
            self.Yaw += sy;
            self.Pitch += sp;
            return new Vector2(dy - sy, dp - sp).magnitude;
        }

        /// <summary>Aim at an enemy's head or body with a decaying placement error. Returns angle off the true point.</summary>
        public float TrackTarget(Combatant target, bool head, float dt)
        {
            Vector3 truePoint = head ? target.HeadPosition : target.CenterMass;
            float dist = Vector3.Distance(self.EyePosition, truePoint);
            if (target != lastTarget)
            {
                lastTarget = target;
                settle = 0f;
                float err = profile.AimError * Random.Range(0.6f, 1.4f);
                error = Random.insideUnitSphere * Mathf.Tan(err * Mathf.Deg2Rad) * dist * 2.2f;
            }
            settle = Mathf.MoveTowards(settle, 1f, dt / Mathf.Max(0.15f, profile.Reaction * 1.4f));
            float moving = Mathf.Clamp01(target.Motor.HorizontalSpeed / 5f);
            Vector3 residual = error * Mathf.Lerp(1f, 0.25f + moving * 0.4f, settle);
            TrackPoint(truePoint + residual, dt);
            Vector3 aimDir = self.AimRotation * Vector3.forward;
            return Vector3.Angle(aimDir, truePoint - self.EyePosition);
        }

        /// <summary>Angle (deg) under which a hit zone of the given radius is seen from the eye.</summary>
        public float ToleranceFor(Combatant target, bool head)
        {
            float dist = Mathf.Max(1f, Vector3.Distance(self.EyePosition, target.CenterMass));
            float radius = head ? 0.12f : 0.24f;
            return Mathf.Atan(radius / dist) * Mathf.Rad2Deg;
        }
    }
}
