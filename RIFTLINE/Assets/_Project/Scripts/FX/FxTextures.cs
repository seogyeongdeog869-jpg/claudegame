using UnityEngine;

namespace Riftline
{
    /// <summary>Procedural FX textures generated once at runtime (no texture assets required).</summary>
    public static class FxTextures
    {
        static Texture2D softDot, smoke, flare, ring, bulletHole, scorch, hex, streak;

        public static Texture2D SoftDot => softDot ? softDot : softDot = Make(64, (u, v) =>
        {
            float d = Mathf.Sqrt(u * u + v * v);
            return new Color(1f, 1f, 1f, Mathf.Pow(Mathf.Clamp01(1f - d), 2.4f));
        });

        public static Texture2D Smoke => smoke ? smoke : smoke = Make(128, (u, v) =>
        {
            float d = Mathf.Sqrt(u * u + v * v);
            float n = Mathf.PerlinNoise(u * 3.1f + 7.3f, v * 3.1f + 1.7f) * 0.6f + Mathf.PerlinNoise(u * 7f + 3f, v * 7f + 9f) * 0.4f;
            float a = Mathf.Clamp01(1f - d) * Mathf.Clamp01(0.35f + n);
            return new Color(1f, 1f, 1f, Mathf.SmoothStep(0f, 1f, a));
        });

        public static Texture2D Flare => flare ? flare : flare = Make(128, (u, v) =>
        {
            float d = Mathf.Sqrt(u * u + v * v);
            float core = Mathf.Pow(Mathf.Clamp01(1f - d * 1.6f), 3f);
            float rays = Mathf.Pow(Mathf.Clamp01(1f - Mathf.Abs(u) * 14f), 2f) * Mathf.Clamp01(1f - Mathf.Abs(v))
                       + Mathf.Pow(Mathf.Clamp01(1f - Mathf.Abs(v) * 14f), 2f) * Mathf.Clamp01(1f - Mathf.Abs(u)) * 0.6f;
            return new Color(1f, 1f, 1f, Mathf.Clamp01(core + rays * 0.9f));
        });

        public static Texture2D Ring => ring ? ring : ring = Make(128, (u, v) =>
        {
            float d = Mathf.Sqrt(u * u + v * v);
            return new Color(1f, 1f, 1f, Mathf.Clamp01(1f - Mathf.Abs(d - 0.85f) * 12f));
        });

        public static Texture2D Streak => streak ? streak : streak = Make(64, (u, v) =>
        {
            float a = Mathf.Clamp01(1f - Mathf.Abs(v) * 1.2f) * Mathf.Pow(Mathf.Clamp01(1f - Mathf.Abs(u)), 0.6f);
            return new Color(1f, 1f, 1f, a * a);
        });

        public static Texture2D BulletHole => bulletHole ? bulletHole : bulletHole = Make(64, (u, v) =>
        {
            float d = Mathf.Sqrt(u * u + v * v);
            float ang = Mathf.Atan2(v, u);
            float crack = Mathf.Clamp01(1f - Mathf.Abs(Mathf.Sin(ang * 5f + 1.3f)) * 8f) * Mathf.Clamp01(0.9f - d) * 0.8f;
            float hole = Mathf.Clamp01((0.28f - d) * 20f);
            float ring = Mathf.Clamp01(1f - Mathf.Abs(d - 0.34f) * 10f) * 0.55f;
            float a = Mathf.Max(hole, Mathf.Max(ring, crack));
            float shade = Mathf.Lerp(0.35f, 0.02f, hole);
            return new Color(shade, shade, shade, a);
        });

        public static Texture2D Scorch => scorch ? scorch : scorch = Make(128, (u, v) =>
        {
            float d = Mathf.Sqrt(u * u + v * v);
            float n = Mathf.PerlinNoise(u * 4f + 11f, v * 4f + 5f);
            return new Color(0.05f, 0.04f, 0.04f, Mathf.Clamp01((1f - d) * 1.6f * (0.5f + n)) * 0.9f);
        });

        public static Texture2D Hex => hex ? hex : hex = MakeHex(128);

        static Texture2D Make(int size, System.Func<float, float, Color> f)
        {
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color[size * size];
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                    px[y * size + x] = f((x + 0.5f) / size * 2f - 1f, (y + 0.5f) / size * 2f - 1f);
            tex.SetPixels(px);
            tex.Apply(true, true);
            return tex;
        }

        static Texture2D MakeHex(int size)
        {
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Repeat };
            var px = new Color[size * size];
            const float s = 0.25f;
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float u = (float)x / size, v = (float)y / size * 0.866f;
                    float best = 9f, second = 9f;
                    for (int j = -1; j <= 4; j++)
                        for (int i = -1; i <= 5; i++)
                        {
                            float cx = i * s + (j % 2 == 0 ? 0f : s * 0.5f);
                            float cy = j * s * 0.866f;
                            float d = (u - cx) * (u - cx) + (v - cy) * (v - cy);
                            if (d < best) { second = best; best = d; }
                            else if (d < second) second = d;
                        }
                    float edge = Mathf.Sqrt(second) - Mathf.Sqrt(best);
                    float a = Mathf.Clamp01(1f - edge * 40f) * 0.9f + 0.1f;
                    px[y * size + x] = new Color(1f, 1f, 1f, a);
                }
            tex.SetPixels(px);
            tex.Apply(true, true);
            return tex;
        }
    }
}
