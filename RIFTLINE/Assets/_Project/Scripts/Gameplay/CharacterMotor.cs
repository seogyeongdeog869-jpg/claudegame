using System;
using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Valorant-feel movement on a CharacterController: snappy acceleration, near-instant counter-strafe stops,
    /// shift-walk and crouch (silent), jump, dash/launch impulses, footsteps and landing events.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class CharacterMotor : MonoBehaviour
    {
        public const float Radius = 0.35f;
        public const float StandHeight = 1.8f;
        public const float CrouchHeight = 1.25f;
        const float StandEye = 1.6f;
        const float CrouchEye = 1.08f;
        const float Gravity = 18.5f;
        const float JumpVelocity = 5.6f;
        const float GroundAccel = 52f;
        const float GroundDecel = 44f;
        const float AirAccel = 9f;
        const float WalkMultiplier = 0.54f;
        const float CrouchMultiplier = 0.42f;
        const float StrideLength = 2.3f;
        public const float AudibleSpeed = 3.9f;

        CharacterController cc;
        Vector3 velocity;
        Vector3 dashVelocity;
        float dashTimer;
        float strideDistance;
        bool wasGrounded = true;
        float airTime;

        public Vector3 Velocity => velocity;
        public float HorizontalSpeed => new Vector2(velocity.x, velocity.z).magnitude;
        public bool Grounded { get; private set; } = true;
        public bool Crouched { get; private set; }
        public bool Walking { get; private set; }
        public float CrouchAmount { get; private set; }
        public float EyeHeight => Mathf.Lerp(StandEye, CrouchEye, CrouchAmount);
        public float MaxSpeed { get; set; } = 5.4f;
        public string GroundSurface { get; private set; } = "Concrete";

        /// <summary>Fall speed (m/s) when landing.</summary>
        public event Action<float> Landed;
        /// <summary>Footstep position and whether it is loud (running).</summary>
        public event Action<Vector3, bool> Footstep;
        public event Action Jumped;

        void Awake()
        {
            cc = GetComponent<CharacterController>();
            cc.radius = Radius;
            cc.height = StandHeight;
            cc.center = new Vector3(0f, StandHeight / 2f, 0f);
            cc.stepOffset = 0.42f;
            cc.slopeLimit = 46f;
            cc.skinWidth = 0.03f;
            cc.minMoveDistance = 0f;
            gameObject.layer = GameLayers.Character;
        }

        public void SetEnabled(bool on)
        {
            cc.enabled = on;
            if (!on) velocity = Vector3.zero;
        }

        public void Teleport(Vector3 position)
        {
            cc.enabled = false;
            transform.position = position;
            cc.enabled = true;
            velocity = Vector3.zero;
            dashTimer = 0f;
            Crouched = false;
            CrouchAmount = 0f;
            SetHeight(StandHeight);
        }

        public void Launch(float upVelocity)
        {
            velocity.y = upVelocity;
            Grounded = false;
        }

        public void Dash(Vector3 direction, float distance, float duration)
        {
            direction.y = 0f;
            if (direction.sqrMagnitude < 0.01f) direction = transform.forward;
            dashVelocity = direction.normalized * (distance / duration);
            dashTimer = duration;
        }

        /// <summary>Advance movement. wish is a world-space horizontal direction (length 0..1).</summary>
        public void Tick(Vector3 wish, bool walk, bool crouch, bool jump, float dt)
        {
            if (!cc.enabled) return;
            UpdateCrouch(crouch, dt);
            Walking = walk && !Crouched;

            float speed = MaxSpeed * (Crouched ? CrouchMultiplier : Walking ? WalkMultiplier : 1f);
            wish.y = 0f;
            if (wish.sqrMagnitude > 1f) wish.Normalize();
            Vector3 horizontal = new Vector3(velocity.x, 0f, velocity.z);

            if (dashTimer > 0f)
            {
                dashTimer -= dt;
                horizontal = dashVelocity;
                velocity.y = Mathf.Max(velocity.y, 0f);
                if (dashTimer <= 0f) horizontal = dashVelocity.normalized * Mathf.Min(dashVelocity.magnitude, MaxSpeed);
            }
            else if (Grounded)
            {
                Vector3 target = wish * speed;
                bool reversing = Vector3.Dot(target, horizontal) < 0f;
                float rate = target.sqrMagnitude < 0.01f || reversing ? GroundDecel + (reversing ? GroundAccel : 0f) : GroundAccel;
                horizontal = Vector3.MoveTowards(horizontal, target, rate * dt);
            }
            else
            {
                horizontal += wish * (AirAccel * dt);
                float cap = Mathf.Max(speed, new Vector2(velocity.x, velocity.z).magnitude);
                horizontal = Vector3.ClampMagnitude(horizontal, cap);
            }

            if (Grounded && jump)
            {
                velocity.y = JumpVelocity;
                Grounded = false;
                Jumped?.Invoke();
            }
            else if (Grounded && velocity.y <= 0f)
            {
                velocity.y = -3f;
            }
            else
            {
                velocity.y -= Gravity * dt;
            }

            velocity.x = horizontal.x;
            velocity.z = horizontal.z;
            float fallSpeed = -velocity.y;
            var flags = cc.Move(velocity * dt);
            if ((flags & CollisionFlags.Above) != 0 && velocity.y > 0f) velocity.y = 0f;
            Grounded = cc.isGrounded;

            if (Grounded)
            {
                if (!wasGrounded && airTime > 0.12f)
                {
                    Landed?.Invoke(fallSpeed);
                    strideDistance = StrideLength * 0.5f;
                }
                airTime = 0f;
                UpdateFootsteps(dt);
            }
            else
            {
                airTime += dt;
            }
            wasGrounded = Grounded;
        }

        void UpdateFootsteps(float dt)
        {
            float hs = HorizontalSpeed;
            if (hs < 0.5f) return;
            strideDistance += hs * dt;
            if (strideDistance < StrideLength) return;
            strideDistance = 0f;
            bool loud = hs > AudibleSpeed && !Walking && !Crouched;
            if (Physics.Raycast(transform.position + Vector3.up * 0.3f, Vector3.down, out var hit, 0.8f, GameLayers.SolidMask, QueryTriggerInteraction.Ignore))
                GroundSurface = SurfaceInfo.Of(hit.collider);
            Footstep?.Invoke(transform.position, loud);
        }

        void UpdateCrouch(bool wantCrouch, float dt)
        {
            if (!wantCrouch && Crouched)
            {
                // stand up only if there is headroom
                Vector3 bottom = transform.position + Vector3.up * (Radius + 0.05f);
                Vector3 top = transform.position + Vector3.up * (StandHeight - Radius);
                if (Physics.CheckCapsule(bottom, top, Radius * 0.95f, GameLayers.SolidMask, QueryTriggerInteraction.Ignore))
                    wantCrouch = true;
            }
            Crouched = wantCrouch;
            CrouchAmount = Mathf.MoveTowards(CrouchAmount, Crouched ? 1f : 0f, dt * 7f);
            SetHeight(Mathf.Lerp(StandHeight, CrouchHeight, CrouchAmount));
        }

        void SetHeight(float h)
        {
            cc.height = h;
            cc.center = new Vector3(0f, h / 2f, 0f);
        }
    }
}
