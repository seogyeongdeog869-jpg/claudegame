using UnityEngine;
using UnityEngine.Rendering.Universal;

namespace Riftline
{
    /// <summary>
    /// The one gameplay camera: first-person view (103° horizontal FOV like Valorant, zoom, recoil view kick,
    /// landing dip, shake), death cam and teammate spectating. Menu shots are driven through <see cref="SetFree"/>.
    /// </summary>
    [RequireComponent(typeof(Camera))]
    public class PlayerView : MonoBehaviour
    {
        public const float HorizontalFov = 103f;

        public static PlayerView Instance { get; private set; }
        public Camera Cam { get; private set; }

        enum Mode { Free, FirstPerson, Spectate }

        Mode mode = Mode.Free;
        Combatant player;
        Combatant spectated;
        float landDip, landVel, bobPhase, hitPunch, zoomSmooth = 1f;
        float spectateYaw, spectatePitch = 12f, deathTimer;
        Vector3 freePos;
        Quaternion freeRot = Quaternion.identity;
        float freeFov = 55f;

        public Combatant Spectated => mode == Mode.Spectate ? spectated : null;

        public static PlayerView Create()
        {
            var go = new GameObject("MainCamera") { tag = "MainCamera" };
            var cam = go.AddComponent<Camera>();
            cam.nearClipPlane = 0.015f;
            cam.farClipPlane = 900f;
            cam.fieldOfView = 60f;
            go.AddComponent<AudioListener>();
            var data = cam.GetUniversalAdditionalCameraData();
            if (data != null)
            {
                data.renderPostProcessing = true;
                data.antialiasing = QualityApplier.CameraAA;
                data.antialiasingQuality = AntialiasingQuality.High;
                data.renderShadows = true;
                data.stopNaN = true;
                data.dithering = true;
            }
            var view = go.AddComponent<PlayerView>();
            view.Cam = cam;
            Instance = view;
            AudioManager.Instance.Listener = go.transform;
            return view;
        }

        void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }

        public void SetFree(Vector3 pos, Quaternion rot, float fov)
        {
            mode = Mode.Free;
            freePos = pos;
            freeRot = rot;
            freeFov = fov;
        }

        public void AttachTo(Combatant c)
        {
            if (player != null)
            {
                player.Motor.Landed -= OnLanded;
            }
            player = c;
            mode = Mode.FirstPerson;
            spectated = null;
            c.Motor.Landed += OnLanded;
        }

        public void OnLocalDeath(Combatant killer)
        {
            mode = Mode.Spectate;
            spectated = killer != null && killer.Alive ? killer : null;
            deathTimer = 2.2f;
            spectateYaw = player != null ? player.Yaw : 0f;
        }

        public void ResumeFirstPerson()
        {
            if (player != null) mode = Mode.FirstPerson;
        }

        void OnLanded(float fallSpeed)
        {
            landVel -= Mathf.Clamp(fallSpeed / 9f, 0.2f, 1.2f) * 0.9f;
        }

        public void HitPunch(float amount) => hitPunch = Mathf.Min(hitPunch + amount, 4f);

        public void CycleSpectate(int dir)
        {
            if (player == null) return;
            var mates = Combatant.All.FindAll(c => c.Alive && c.Team == player.Team && c != player);
            if (mates.Count == 0) { spectated = null; return; }
            int i = mates.IndexOf(spectated);
            spectated = mates[((i + dir) % mates.Count + mates.Count) % mates.Count];
            deathTimer = 0f;
        }

        void LateUpdate()
        {
            float dt = Time.deltaTime;
            Vector3 shake = CameraShake.Sample(Time.unscaledDeltaTime);
            float aspect = Mathf.Max(0.5f, Cam.aspect);
            float baseV = Camera.HorizontalToVerticalFieldOfView(HorizontalFov, aspect);

            switch (mode)
            {
                case Mode.Free:
                    transform.SetPositionAndRotation(freePos, freeRot * Quaternion.Euler(shake * 0.3f));
                    Cam.fieldOfView = freeFov;
                    break;

                case Mode.FirstPerson:
                {
                    var w = player.Weapons;
                    var def = w.Current != null ? w.Current.Def : null;
                    // spring-damped landing dip
                    landVel += (-landDip * 90f - landVel * 14f) * dt;
                    landDip += landVel * dt;
                    hitPunch = Mathf.MoveTowards(hitPunch, 0f, dt * 12f);
                    float speed = player.Motor.Grounded ? player.Motor.HorizontalSpeed : 0f;
                    bobPhase += speed * dt * 2.1f;
                    float bobAmt = Mathf.Clamp01(speed / 6.75f) * (player.Motor.Walking ? 0.4f : 1f) * (1f - w.AdsBlend * 0.8f);
                    Vector3 pos = player.EyePosition + Vector3.up * (landDip * 0.06f + Mathf.Sin(bobPhase * 2f) * 0.012f * bobAmt);
                    Vector2 kick = def != null ? w.Recoil * def.ViewKickRatio : Vector2.zero;
                    var rot = Quaternion.Euler(-player.Pitch - kick.y - hitPunch, player.Yaw + kick.x, Mathf.Sin(bobPhase) * 0.25f * bobAmt)
                              * Quaternion.Euler(shake);
                    transform.SetPositionAndRotation(pos, rot);
                    zoomSmooth = Mathf.Lerp(zoomSmooth, w.ZoomFactor, 1f - Mathf.Exp(-dt * 18f));
                    Cam.fieldOfView = 2f * Mathf.Atan(Mathf.Tan(baseV * 0.5f * Mathf.Deg2Rad) / zoomSmooth) * Mathf.Rad2Deg;
                    break;
                }

                case Mode.Spectate:
                {
                    if (deathTimer > 0f) deathTimer -= dt;
                    if ((spectated == null || !spectated.Alive) && deathTimer <= 0f) CycleSpectate(1);
                    Vector3 focus;
                    float yawTarget;
                    if (spectated != null && spectated.Alive)
                    {
                        focus = spectated.EyePosition;
                        yawTarget = spectated.Yaw;
                    }
                    else
                    {
                        focus = player != null ? player.DeathPosition + Vector3.up * 1.2f : transform.position;
                        yawTarget = spectateYaw + dt * 12f;
                    }
                    spectateYaw = Mathf.LerpAngle(spectateYaw, yawTarget, 1f - Mathf.Exp(-dt * 5f));
                    var orbit = Quaternion.Euler(spectatePitch, spectateYaw, 0f);
                    Vector3 desired = focus - orbit * Vector3.forward * 3.2f + Vector3.up * 0.4f;
                    if (Physics.SphereCast(focus, 0.2f, (desired - focus).normalized, out var hit, 3.4f, GameLayers.SolidMask, QueryTriggerInteraction.Ignore))
                        desired = focus + (desired - focus).normalized * Mathf.Max(0.3f, hit.distance - 0.1f);
                    transform.SetPositionAndRotation(Vector3.Lerp(transform.position, desired, 1f - Mathf.Exp(-dt * 10f)),
                        Quaternion.LookRotation(focus + orbit * Vector3.forward * 4f - desired) * Quaternion.Euler(shake));
                    Cam.fieldOfView = Mathf.Lerp(Cam.fieldOfView, baseV * 0.9f, 1f - Mathf.Exp(-dt * 6f));
                    break;
                }
            }
        }
    }
}
