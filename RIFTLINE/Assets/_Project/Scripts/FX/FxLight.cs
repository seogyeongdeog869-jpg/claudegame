using UnityEngine;

namespace Riftline
{
    /// <summary>Pooled point light that flashes and fades (muzzle flashes, explosions, ability pops).</summary>
    [RequireComponent(typeof(Light))]
    public class FxLight : MonoBehaviour
    {
        Light lt;
        float peak, duration, timer;

        public bool Busy => timer < duration;

        void Awake()
        {
            lt = GetComponent<Light>();
            lt.type = LightType.Point;
            lt.shadows = LightShadows.None;
            lt.enabled = false;
            timer = duration = 0f;
        }

        public void Flash(Vector3 pos, Color color, float intensity, float range, float time)
        {
            transform.position = pos;
            lt.color = color;
            lt.range = range;
            peak = intensity;
            duration = Mathf.Max(0.01f, time);
            timer = 0f;
            lt.intensity = intensity;
            lt.enabled = true;
        }

        void Update()
        {
            if (!lt.enabled) return;
            timer += Time.deltaTime;
            float k = Mathf.Clamp01(timer / duration);
            lt.intensity = peak * (1f - k) * (1f - k);
            if (k >= 1f) lt.enabled = false;
        }
    }
}
