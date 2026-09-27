using UnityEngine;
using UnityEngine.AI;

namespace Riftline
{
    /// <summary>NavMesh path following for a CharacterMotor: corner steering, teammate separation, stuck recovery.</summary>
    public class BotNavigator
    {
        readonly Combatant self;
        readonly NavMeshPath path = new NavMeshPath();
        Vector3[] corners = new Vector3[0];
        int corner;
        Vector3 destination;
        bool hasDestination;
        float repathTimer, stuckTimer;
        Vector3 lastPos;

        public BotNavigator(Combatant self)
        {
            this.self = self;
        }

        public bool Arrived { get; private set; } = true;
        public Vector3 Destination => destination;
        public float RemainingDistance { get; private set; }
        public bool WantsJump { get; private set; }

        public void SetDestination(Vector3 dest, bool force = false)
        {
            if (!force && hasDestination && (dest - destination).sqrMagnitude < 1f) return;
            destination = dest;
            hasDestination = true;
            Arrived = false;
            Repath();
        }

        public void Stop()
        {
            hasDestination = false;
            Arrived = true;
            corners = new Vector3[0];
        }

        void Repath()
        {
            repathTimer = 1.2f;
            var map = MapRuntime.Current;
            if (map == null || !map.NavReady)
            {
                corners = new Vector3[] { destination };
                corner = 0;
                return;
            }
            Vector3 from = MapRuntime.OnNav(self.transform.position, 2f);
            Vector3 to = MapRuntime.OnNav(destination, 4f);
            if (NavMesh.CalculatePath(from, to, NavMesh.AllAreas, path) && path.corners.Length > 0)
            {
                corners = path.corners;
                corner = corners.Length > 1 ? 1 : 0;
            }
            else
            {
                corners = new Vector3[] { destination };
                corner = 0;
            }
        }

        /// <summary>World-space desired move direction (length 0..1).</summary>
        public Vector3 Steer(float dt)
        {
            WantsJump = false;
            if (!hasDestination || Arrived) return Vector3.zero;
            repathTimer -= dt;
            if (repathTimer <= 0f) Repath();

            Vector3 pos = self.transform.position;
            while (corner < corners.Length - 1 && Flat(corners[corner] - pos).sqrMagnitude < 0.35f * 0.35f) corner++;
            Vector3 target = corners.Length > 0 ? corners[Mathf.Min(corner, corners.Length - 1)] : destination;
            Vector3 to = Flat(target - pos);
            RemainingDistance = Flat(destination - pos).magnitude;
            if (RemainingDistance < 0.45f)
            {
                Arrived = true;
                return Vector3.zero;
            }

            Vector3 dir = to.sqrMagnitude > 1e-4f ? to.normalized : Vector3.zero;
            foreach (var other in Combatant.All)
            {
                if (other == self || !other.Alive) continue;
                Vector3 d = Flat(pos - other.transform.position);
                float m = d.magnitude;
                if (m < 1.1f && m > 0.01f) dir += d / m * (1.1f - m) * 1.5f;
            }

            float moved = Flat(pos - lastPos).magnitude;
            lastPos = pos;
            if (self.Motor.MaxSpeed > 0.5f && moved < 0.2f * self.Motor.MaxSpeed * dt)
            {
                stuckTimer += dt;
                if (stuckTimer > 0.8f)
                {
                    WantsJump = true;
                    dir += Vector3.Cross(Vector3.up, dir).normalized * (Random.value < 0.5f ? -0.8f : 0.8f);
                }
                if (stuckTimer > 1.6f)
                {
                    stuckTimer = 0f;
                    Repath();
                }
            }
            else stuckTimer = 0f;

            float slowDown = Mathf.Clamp01(RemainingDistance / 1.2f);
            return Vector3.ClampMagnitude(dir, 1f) * Mathf.Max(0.35f, slowDown);
        }

        static Vector3 Flat(Vector3 v) => new Vector3(v.x, 0f, v.z);
    }
}
