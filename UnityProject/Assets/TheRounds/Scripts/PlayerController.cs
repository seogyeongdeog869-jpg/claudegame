using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// First-person night guard: CharacterController movement, mouse look, stamina, head bob, footsteps,
    /// noise emission for the Rounder, the 2.5 m interaction ray and hiding in lockers (design doc §2-3).
    /// </summary>
    public class PlayerController : MonoBehaviour
    {
        public const float WalkSpeed = 2.8f, SprintSpeed = 5.0f, CrouchSpeed = 1.5f;
        public const float EyeStand = 1.6f, EyeCrouch = 1.0f, Radius = 0.35f;
        public const float StaminaMax = 100f, StaminaDrain = 22f, StaminaRegen = 14f, RegenDelay = 1f;
        public const float NoiseWalk = 7f, NoiseSprint = 16f, NoiseCrouch = 2f;
        public const float InteractRange = 2.5f;

        /// <summary>Degrees per legacy mouse-axis unit. Persisted by the GameManager.</summary>
        public static float MouseSensitivity = 2f;

        public Camera Cam { get; private set; }
        public Transform Head { get; private set; }
        public FlashlightController Flashlight { get; private set; }

        public float Stamina { get; private set; } = StaminaMax;
        public bool Exhausted { get; private set; }
        public bool IsCrouching { get; private set; }
        public bool IsSprinting { get; private set; }
        public float NoiseRadius { get; private set; }
        public float HorizontalSpeed { get; private set; }
        public LockerProp HiddenIn { get; private set; }
        public bool IsHidden => HiddenIn != null;
        /// <summary>Time.time when the player last entered a locker.</summary>
        public float HiddenSince { get; private set; }
        public Interactable Focus { get; private set; }

        CharacterController cc;
        float yaw, pitch;
        float eyeHeight = EyeStand;
        Vector3 velocity;
        float verticalVel;
        float sinceSprint = 10f;
        float stepDist, stride = 1.45f;
        int stepCount;
        float bobAmp;
        float lockerYaw;
        bool caught;
        float caughtShake;

        public static PlayerController Spawn(Transform parent, Vector3 position, float yawDeg)
        {
            var go = new GameObject("Player");
            go.transform.SetParent(parent, false);
            go.transform.position = position;
            go.transform.rotation = Quaternion.Euler(0f, yawDeg, 0f);

            var cc = go.AddComponent<CharacterController>();
            cc.radius = Radius;
            cc.height = EyeStand + 0.2f;
            cc.center = new Vector3(0f, cc.height * 0.5f, 0f);
            cc.stepOffset = 0.3f;
            cc.skinWidth = 0.03f;
            cc.slopeLimit = 50f;
            cc.minMoveDistance = 0f;

            var head = MeshFactory.Pivot("Head", go.transform, new Vector3(0f, EyeStand, 0f), Vector3.zero);

            var camGo = new GameObject("PlayerCamera");
            camGo.transform.SetParent(head, false);
            var cam = camGo.AddComponent<Camera>();
            cam.fieldOfView = 70f;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 45f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = GameManager.FogColor;
            cam.depth = 0f;
            cam.allowHDR = false;
            cam.allowMSAA = false;
            camGo.AddComponent<AudioListener>();

            var flashGo = new GameObject("Flashlight");
            flashGo.transform.SetParent(go.transform, false);
            flashGo.transform.localPosition = new Vector3(0.18f, EyeStand - 0.16f, 0.1f);
            var spot = flashGo.AddComponent<Light>();
            spot.type = LightType.Spot;
            spot.range = 18f;
            spot.spotAngle = 58f;
            spot.innerSpotAngle = 26f;
            spot.intensity = FlashlightController.BaseIntensity;
            spot.color = new Color(1f, 0.94f, 0.82f);
            spot.shadows = LightShadows.Soft;
            spot.shadowStrength = 0.9f;
            spot.shadowBias = 0.04f;
            spot.shadowNormalBias = 0.4f;
            spot.shadowNearPlane = 0.2f;
            spot.renderMode = LightRenderMode.ForcePixel;
            spot.cookie = ProcTextures.FlashlightCookie;

            var fc = flashGo.AddComponent<FlashlightController>();
            fc.Spot = spot;
            fc.Follow = camGo.transform;

            var pc = go.AddComponent<PlayerController>();
            pc.cc = cc;
            pc.Head = head;
            pc.Cam = cam;
            pc.Flashlight = fc;
            pc.yaw = yawDeg;
            flashGo.transform.rotation = camGo.transform.rotation;
            return pc;
        }

        void Update()
        {
            var gm = GameManager.Instance;
            if (gm == null) return;
            if (gm.State != GameState.Playing)
            {
                NoiseRadius = 0f;
                Focus = null;
                return;
            }

            float dt = Time.deltaTime;
            Look();
            if (IsHidden)
            {
                UpdateHidden(gm, dt);
                return;
            }
            Move(gm, dt);
            UpdateInteraction(gm);
            if (GameInput.FlashlightPressed) Flashlight.Toggle();
        }

        void Look()
        {
            // clamp: browsers can report one huge delta right after pointer lock engages
            Vector2 d = Vector2.ClampMagnitude(GameInput.Look * MouseSensitivity, 45f);
            yaw += d.x;
            pitch = Mathf.Clamp(pitch - d.y, -85f, 85f);
            if (IsHidden)
            {
                yaw = lockerYaw + Mathf.Clamp(Mathf.DeltaAngle(lockerYaw, yaw), -40f, 40f);
                pitch = Mathf.Clamp(pitch, -25f, 25f);
            }
            transform.rotation = Quaternion.Euler(0f, yaw, 0f);
        }

        void Move(GameManager gm, float dt)
        {
            Vector2 mv = GameInput.Move;
            IsCrouching = GameInput.Crouch;
            if (Exhausted && Stamina >= 25f) Exhausted = false;
            bool wantSprint = GameInput.Sprint && mv.y > 0.1f && !IsCrouching && !Exhausted && Stamina > 0f;
            float speed = IsCrouching ? CrouchSpeed : (wantSprint ? SprintSpeed : WalkSpeed);

            Vector3 wish = (transform.right * mv.x + transform.forward * mv.y) * speed;
            float accel = wish.sqrMagnitude > velocity.sqrMagnitude ? 14f : 20f;
            velocity = Vector3.MoveTowards(velocity, wish, accel * dt);

            if (cc.isGrounded && verticalVel < 0f) verticalVel = -2f;
            else verticalVel -= 9.81f * dt;
            cc.Move((velocity + Vector3.up * verticalVel) * dt);

            Vector3 hv = cc.velocity;
            hv.y = 0f;
            HorizontalSpeed = hv.magnitude;
            IsSprinting = wantSprint && HorizontalSpeed > 1f;

            // stamina: -22/s sprinting, +14/s starting 1 s after the sprint stops
            if (IsSprinting)
            {
                Stamina = Mathf.Max(0f, Stamina - StaminaDrain * dt);
                sinceSprint = 0f;
                if (Stamina <= 0f && !Exhausted)
                {
                    Exhausted = true;
                    if (gm.Audio != null) gm.Audio.Play2D(gm.Audio.Pant, 0.7f);
                }
            }
            else
            {
                sinceSprint += dt;
                if (sinceSprint >= RegenDelay) Stamina = Mathf.Min(StaminaMax, Stamina + StaminaRegen * dt);
            }

            bool moving = HorizontalSpeed > 0.3f;
            NoiseRadius = !moving ? 0f : (IsCrouching ? NoiseCrouch : (IsSprinting ? NoiseSprint : NoiseWalk));

            // crouch height
            eyeHeight = Mathf.MoveTowards(eyeHeight, IsCrouching ? EyeCrouch : EyeStand, 3.5f * dt);
            cc.height = eyeHeight + 0.2f;
            cc.center = new Vector3(0f, cc.height * 0.5f, 0f);

            // footsteps + head bob
            float targetAmp = 0f;
            if (moving)
            {
                stride = IsSprinting ? 1.8f : (IsCrouching ? 1.1f : 1.45f);
                targetAmp = IsSprinting ? 0.065f : (IsCrouching ? 0.022f : 0.038f);
                stepDist += HorizontalSpeed * dt;
                if (stepDist >= stride)
                {
                    stepDist -= stride;
                    stepCount++;
                    float vol = IsSprinting ? 0.85f : (IsCrouching ? 0.14f : 0.42f);
                    if (gm.Audio != null) gm.Audio.PlayFootstep(vol);
                }
            }
            bobAmp = Mathf.MoveTowards(bobAmp, targetAmp, dt * 0.25f);
        }

        void UpdateInteraction(GameManager gm)
        {
            Focus = null;
            var ct = Cam.transform;
            RaycastHit hit;
            if (Physics.Raycast(new Ray(ct.position, ct.forward), out hit, InteractRange, ~0, QueryTriggerInteraction.Collide))
            {
                var it = hit.collider.GetComponentInParent<Interactable>();
                if (it != null && !it.Consumed && it.isActiveAndEnabled) Focus = it;
            }
            if (Focus == null) Focus = AngularPick(gm, ct);
            if (Focus != null && GameInput.InteractPressed) gm.Interact(Focus);
        }

        /// <summary>Forgiving fallback: small items roughly under the crosshair also count.</summary>
        Interactable AngularPick(GameManager gm, Transform ct)
        {
            if (gm.Level == null) return null;
            Interactable best = null;
            float bestAngle = 999f;
            foreach (var it in gm.Level.Pickups)
            {
                if (it == null || it.Consumed || !it.isActiveAndEnabled) continue;
                Vector3 p = it.transform.position + Vector3.up * (it.Kind == InteractKind.Note ? 0.8f : 0.1f);
                Vector3 to = p - ct.position;
                float dist = to.magnitude;
                if (dist > InteractRange) continue;
                float allowed = Mathf.Max(6f, Mathf.Atan2(0.32f, dist) * Mathf.Rad2Deg);
                float ang = Vector3.Angle(ct.forward, to);
                if (ang > allowed || ang >= bestAngle) continue;
                if (!MapData.LineOfSight(ct.position, p)) continue;
                best = it;
                bestAngle = ang;
            }
            return best;
        }

        void UpdateHidden(GameManager gm, float dt)
        {
            NoiseRadius = 0f;
            HorizontalSpeed = 0f;
            IsSprinting = false;
            Focus = null;
            sinceSprint += dt;
            if (sinceSprint >= RegenDelay) Stamina = Mathf.Min(StaminaMax, Stamina + StaminaRegen * dt);
            if (GameInput.InteractPressed) ExitLocker();
            else if (GameInput.FlashlightPressed) Flashlight.Toggle();
        }

        public void EnterLocker(LockerProp locker)
        {
            var gm = GameManager.Instance;
            HiddenIn = locker;
            HiddenSince = Time.time;
            cc.enabled = false;
            velocity = Vector3.zero;
            lockerYaw = locker.Yaw;
            yaw = lockerYaw;
            pitch = 0f;
            eyeHeight = EyeStand;
            IsCrouching = false;
            transform.position = locker.InsideEye - Vector3.up * EyeStand;
            transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            locker.Swing();
            locker.SetOccupied(true);
            if (gm != null)
            {
                if (gm.Audio != null) gm.Audio.Play3D(gm.Audio.Creak, locker.transform.position + Vector3.up, 0.8f, Random.Range(0.95f, 1.05f), 14f);
                if (gm.UI != null) gm.UI.Blink(0.35f);
            }
        }

        public void ExitLocker()
        {
            var gm = GameManager.Instance;
            var locker = HiddenIn;
            if (locker == null) return;
            HiddenIn = null;
            locker.SetOccupied(false);
            locker.Swing();
            transform.position = locker.ExitPoint;
            yaw = lockerYaw;
            transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            cc.enabled = true;
            if (gm != null)
            {
                if (gm.Audio != null) gm.Audio.Play3D(gm.Audio.Creak, locker.transform.position + Vector3.up, 0.8f, Random.Range(0.9f, 1.0f), 14f);
                if (gm.UI != null) gm.UI.Blink(0.3f);
                if (gm.Monster != null) gm.Monster.OnPlayerLeftLocker();
            }
        }

        /// <summary>Jumpscare: controls off, beam forced on, view dragged toward the monster's face.</summary>
        public void BeginCaught()
        {
            caught = true;
            caughtShake = 1f;
            NoiseRadius = 0f;
            Flashlight.ForceOn = true;
        }

        void LateUpdate()
        {
            float dt = Time.deltaTime;
            var gm = GameManager.Instance;

            if (caught && gm != null && gm.Monster != null)
            {
                Vector3 dir = gm.Monster.FacePosition - Cam.transform.position;
                if (dir.sqrMagnitude > 0.0001f)
                {
                    float ty = Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg;
                    float tp = -Mathf.Asin(Mathf.Clamp(dir.normalized.y, -1f, 1f)) * Mathf.Rad2Deg;
                    float k = 1f - Mathf.Exp(-dt * 16f);
                    yaw = Mathf.LerpAngle(yaw, ty, k);
                    pitch = Mathf.LerpAngle(pitch, tp, k);
                    transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                }
            }

            Head.localPosition = new Vector3(0f, eyeHeight, 0f);
            Head.localRotation = Quaternion.Euler(pitch, 0f, 0f);

            // head bob: lowest at each footfall, sway alternates per step
            float t = stride > 0f ? stepDist / stride : 0f;
            float bobY = IsHidden ? 0f : -bobAmp * (1f - Mathf.Abs(Mathf.Sin(Mathf.PI * t)));
            float swayX = IsHidden ? 0f : bobAmp * 0.5f * Mathf.Sin(Mathf.PI * (stepCount + t));
            Cam.transform.localPosition = new Vector3(swayX, bobY, 0f);

            // fear tremor / jumpscare shake
            float fear = gm != null ? gm.Fear : 0f;
            float amp = fear * fear * 0.6f + caughtShake * 3.5f;
            float time = Time.time * 23f;
            float sx = (Mathf.PerlinNoise(time, 0.3f) - 0.5f) * 2f * amp;
            float sy = (Mathf.PerlinNoise(0.7f, time) - 0.5f) * 2f * amp;
            float roll = swayX * 12f + (Mathf.PerlinNoise(time * 0.5f, 5.1f) - 0.5f) * amp;
            Cam.transform.localRotation = Quaternion.Euler(sx, sy, roll);
            if (caught) caughtShake = Mathf.MoveTowards(caughtShake, 0.35f, dt * 0.6f);
        }
    }
}
