using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Handheld flashlight: spot light that lags slightly behind the view, drains 0.6/s while on,
    /// flickers below 20% and dies at 0. Also stutters when the Rounder is close.
    /// </summary>
    [DefaultExecutionOrder(100)] // after PlayerController has placed the camera
    public class FlashlightController : MonoBehaviour
    {
        public const float MaxBattery = 100f;
        public const float DrainPerSecond = 0.6f;
        public const float LowThreshold = 20f;
        public const float BatteryPickup = 35f;
        public const float BaseIntensity = 2.6f;

        public Light Spot;
        public Transform Follow;      // camera transform to follow (with lag)
        public float Battery = MaxBattery;
        public bool On = true;
        /// <summary>Forces the beam on (jumpscare lighting).</summary>
        public bool ForceOn;

        float flicker;
        float flickerTimer;

        public bool EffectiveOn => ForceOn || (On && Battery > 0f);

        public void Toggle()
        {
            var gm = GameManager.Instance;
            if (gm != null && gm.Audio != null) gm.Audio.Play2D(gm.Audio.Click, 0.55f, Random.Range(0.95f, 1.05f));
            if (Battery <= 0f)
            {
                On = false;
                if (gm != null && gm.UI != null) gm.UI.Toast(L.T("배터리가 다 됐다.", "The battery is dead."));
                return;
            }
            On = !On;
        }

        public void AddBattery(float amount)
        {
            Battery = Mathf.Min(MaxBattery, Battery + amount);
        }

        void LateUpdate()
        {
            if (Follow != null)
            {
                // lazy follow gives the beam a hand-held feel
                transform.position = Follow.TransformPoint(new Vector3(0.18f, -0.16f, 0.1f));
                transform.rotation = Quaternion.Slerp(transform.rotation, Follow.rotation, 1f - Mathf.Exp(-Time.deltaTime * 14f));
            }

            var gm = GameManager.Instance;
            bool playing = gm != null && gm.State == GameState.Playing;
            if (playing && On && Battery > 0f)
            {
                Battery = Mathf.Max(0f, Battery - DrainPerSecond * Time.deltaTime);
                if (Battery <= 0f)
                {
                    On = false;
                    if (gm.Audio != null) gm.Audio.Play2D(gm.Audio.Click, 0.5f, 0.8f);
                    if (gm.UI != null) gm.UI.Toast(L.T("손전등이 꺼졌다...", "The flashlight died..."));
                }
            }

            if (Spot == null) return;
            float intensity = BaseIntensity;
            float fear = gm != null ? gm.Fear : 0f;

            // flicker when the battery is low, or when something is very close
            flickerTimer -= Time.deltaTime;
            bool low = Battery < LowThreshold && !ForceOn;
            if (flickerTimer <= 0f)
            {
                flickerTimer = Random.Range(0.03f, 0.12f);
                flicker = 1f;
                if (low && Random.value < 0.22f) flicker = Random.Range(0f, 0.35f);
                if (fear > 0.75f && Random.value < (fear - 0.7f) * 0.6f) flicker = Random.Range(0f, 0.25f);
                if (ForceOn && Random.value < 0.35f) flicker = Random.Range(0.2f, 0.6f);
            }
            if (low) intensity *= 0.55f + 0.45f * (Battery / LowThreshold);
            intensity *= flicker;

            Spot.enabled = EffectiveOn && intensity > 0.02f;
            Spot.intensity = intensity;
        }
    }
}
