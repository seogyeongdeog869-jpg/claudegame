using UnityEngine;

namespace Riftline
{
    /// <summary>Trauma-based camera shake (squared trauma, Perlin noise), scaled by the screen-shake setting.</summary>
    public static class CameraShake
    {
        static float trauma;
        const float Seed = 17.3f;

        public static void Add(float amount) => trauma = Mathf.Clamp01(trauma + amount * SaveSystem.Settings.screenShake);

        /// <summary>Adds shake falling off with distance from the listener.</summary>
        public static void AddAt(Vector3 source, Vector3 listener, float amount, float radius)
        {
            float d = Vector3.Distance(source, listener);
            if (d < radius) Add(amount * (1f - d / radius));
        }

        public static void Clear() => trauma = 0f;

        /// <summary>Returns rotation (pitch, yaw, roll degrees) and advances decay.</summary>
        public static Vector3 Sample(float dt)
        {
            if (trauma <= 0f) return Vector3.zero;
            float t = Time.unscaledTime * 22f;
            float k = trauma * trauma;
            var r = new Vector3(
                (Mathf.PerlinNoise(Seed, t) * 2f - 1f) * 4f * k,
                (Mathf.PerlinNoise(Seed + 5f, t) * 2f - 1f) * 4f * k,
                (Mathf.PerlinNoise(Seed + 9f, t) * 2f - 1f) * 6f * k);
            trauma = Mathf.Max(0f, trauma - dt * 1.6f);
            return r;
        }
    }
}
