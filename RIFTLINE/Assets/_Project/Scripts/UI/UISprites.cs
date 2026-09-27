using UnityEngine;

namespace Riftline
{
    /// <summary>Procedurally generated UI sprites (no texture assets needed): rounded panels, circles, rings, glows, gradients.</summary>
    public static class UISprites
    {
        static Sprite white, rounded, roundedSmall, roundedOutline, circle, ring, glow, gradientRight, triangle, diamond;

        public static Sprite White => white ? white : white = Make(4, 4, (x, y) => 1f, Vector4.zero);
        public static Sprite Rounded => rounded ? rounded : rounded = RoundedRect(64, 14);
        public static Sprite RoundedSmall => roundedSmall ? roundedSmall : roundedSmall = RoundedRect(32, 5);
        public static Sprite RoundedOutline => roundedOutline ? roundedOutline : roundedOutline = RoundedRect(32, 5, 2f);
        public static Sprite Circle => circle ? circle : circle = Make(128, 128, (x, y) => Disc(x, y, 64f, 62f), Vector4.zero);
        public static Sprite Ring => ring ? ring : ring = Make(128, 128, (x, y) => Disc(x, y, 64f, 62f) * (1f - Disc(x, y, 64f, 52f)), Vector4.zero);
        public static Sprite Glow => glow ? glow : glow = Make(128, 128, (x, y) =>
        {
            float d = Vector2.Distance(new Vector2(x, y), new Vector2(63.5f, 63.5f)) / 64f;
            return Mathf.Pow(Mathf.Clamp01(1f - d), 2.2f);
        }, Vector4.zero);
        public static Sprite GradientRight => gradientRight ? gradientRight : gradientRight = Make(128, 4, (x, y) => x / 127f, Vector4.zero);
        public static Sprite Triangle => triangle ? triangle : triangle = Make(128, 128, (x, y) =>
        {
            float half = (127f - y) * 0.5f;
            float edge = Mathf.Min(x - (63.5f - half), (63.5f + half) - x);
            return Mathf.Clamp01(edge + 0.5f) * Mathf.Clamp01(127.5f - y);
        }, Vector4.zero);
        public static Sprite Diamond => diamond ? diamond : diamond = Make(64, 64, (x, y) =>
            Mathf.Clamp01(32f - (Mathf.Abs(x - 31.5f) + Mathf.Abs(y - 31.5f))), Vector4.zero);

        static float Disc(float x, float y, float c, float r)
        {
            float d = Vector2.Distance(new Vector2(x + 0.5f, y + 0.5f), new Vector2(c, c));
            return Mathf.Clamp01(r - d + 0.5f);
        }

        /// <summary>Rounded rectangle; with outline &gt; 0 only a border of that width is drawn.</summary>
        static Sprite RoundedRect(int size, int radius, float outline = 0f)
        {
            return Make(size, size, (x, y) =>
            {
                float cx = Mathf.Clamp(x + 0.5f, radius, size - radius);
                float cy = Mathf.Clamp(y + 0.5f, radius, size - radius);
                float d = Vector2.Distance(new Vector2(x + 0.5f, y + 0.5f), new Vector2(cx, cy));
                float outer = Mathf.Clamp01(radius - d + 0.5f);
                if (outline <= 0f) return outer;
                float edge = Mathf.Min(Mathf.Min(x + 0.5f, size - x - 0.5f), Mathf.Min(y + 0.5f, size - y - 0.5f));
                float inner = d > 0f ? Mathf.Clamp01(radius - outline - d + 0.5f) : Mathf.Clamp01(edge - outline + 0.5f);
                return outer * (1f - inner);
            }, new Vector4(radius, radius, radius, radius));
        }

        static Sprite Make(int w, int h, System.Func<int, int, float> alpha, Vector4 border)
        {
            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
            var px = new Color32[w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    px[y * w + x] = new Color32(255, 255, 255, (byte)(Mathf.Clamp01(alpha(x, y)) * 255f));
            tex.SetPixels32(px);
            tex.Apply(false, true);
            return Sprite.Create(tex, new Rect(0, 0, w, h), new Vector2(0.5f, 0.5f), 100f, 0, SpriteMeshType.FullRect, border);
        }
    }
}
