using UnityEngine;

namespace TheRounds
{
    /// <summary>Simple CPU paint surface used by the procedural texture generators.</summary>
    public class TexCanvas
    {
        public readonly int W;
        public readonly int H;
        public readonly Color[] Px;

        /// <summary>When true, painting wraps around the edges (for tiling textures).</summary>
        public bool Wrap;

        /// <summary>When Wrap is false, painting outside this rect is discarded (atlas cells).</summary>
        public RectInt Clip;

        public TexCanvas(int w, int h, Color fill, bool wrap)
        {
            W = w;
            H = h;
            Px = new Color[w * h];
            for (int i = 0; i < Px.Length; i++) Px[i] = fill;
            Wrap = wrap;
            Clip = new RectInt(0, 0, w, h);
        }

        bool Resolve(ref int x, ref int y)
        {
            if (Wrap)
            {
                x = ((x % W) + W) % W;
                y = ((y % H) + H) % H;
                return true;
            }
            return x >= Clip.xMin && x < Clip.xMax && y >= Clip.yMin && y < Clip.yMax;
        }

        public Color Get(int x, int y)
        {
            if (!Resolve(ref x, ref y)) return Color.clear;
            return Px[y * W + x];
        }

        public void Set(int x, int y, Color c)
        {
            if (!Resolve(ref x, ref y)) return;
            Px[y * W + x] = c;
        }

        /// <summary>Alpha-over blend. RGB lerps by a; destination alpha accumulates.</summary>
        public void Blend(int x, int y, Color c, float a)
        {
            if (a <= 0f) return;
            if (!Resolve(ref x, ref y)) return;
            int i = y * W + x;
            Color d = Px[i];
            a = Mathf.Clamp01(a);
            Color o;
            if (d.a <= 0.001f)
            {
                o = c;
                o.a = a;
            }
            else
            {
                o = Color.Lerp(d, c, a);
                o.a = 1f - (1f - d.a) * (1f - a);
            }
            Px[i] = o;
        }

        /// <summary>Multiply RGB at a pixel (keeps alpha).</summary>
        public void Shade(int x, int y, float k)
        {
            if (!Resolve(ref x, ref y)) return;
            int i = y * W + x;
            Color d = Px[i];
            Px[i] = new Color(d.r * k, d.g * k, d.b * k, d.a);
        }

        public void FillRect(int x0, int y0, int w, int h, Color c, float a = 1f)
        {
            for (int y = y0; y < y0 + h; y++)
                for (int x = x0; x < x0 + w; x++)
                    Blend(x, y, c, a);
        }

        /// <summary>Soft round brush stamp.</summary>
        public void Stamp(float cx, float cy, float r, Color c, float a, float softness = 1f)
        {
            int x0 = Mathf.FloorToInt(cx - r - 1), x1 = Mathf.CeilToInt(cx + r + 1);
            int y0 = Mathf.FloorToInt(cy - r - 1), y1 = Mathf.CeilToInt(cy + r + 1);
            for (int y = y0; y <= y1; y++)
                for (int x = x0; x <= x1; x++)
                {
                    float d = Mathf.Sqrt((x + 0.5f - cx) * (x + 0.5f - cx) + (y + 0.5f - cy) * (y + 0.5f - cy));
                    float k = Mathf.Clamp01((r - d) / Mathf.Max(0.25f, softness));
                    if (k > 0f) Blend(x, y, c, a * k);
                }
        }

        /// <summary>Thick line made of stamps.</summary>
        public void Line(float x0, float y0, float x1, float y1, float r, Color c, float a, float softness = 1f)
        {
            float len = Mathf.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
            int steps = Mathf.Max(1, Mathf.CeilToInt(len / Mathf.Max(0.5f, r * 0.5f)));
            for (int i = 0; i <= steps; i++)
            {
                float t = i / (float)steps;
                StampMax(Mathf.Lerp(x0, x1, t), Mathf.Lerp(y0, y1, t), r, c, a, softness);
            }
        }

        /// <summary>Stamp that never lowers coverage already painted with the same colour (avoids streaky overlaps).</summary>
        public void StampMax(float cx, float cy, float r, Color c, float a, float softness = 1f)
        {
            int x0 = Mathf.FloorToInt(cx - r - 1), x1 = Mathf.CeilToInt(cx + r + 1);
            int y0 = Mathf.FloorToInt(cy - r - 1), y1 = Mathf.CeilToInt(cy + r + 1);
            for (int y = y0; y <= y1; y++)
                for (int x = x0; x <= x1; x++)
                {
                    float d = Mathf.Sqrt((x + 0.5f - cx) * (x + 0.5f - cx) + (y + 0.5f - cy) * (y + 0.5f - cy));
                    float k = Mathf.Clamp01((r - d) / Mathf.Max(0.25f, softness)) * a;
                    if (k <= 0f) continue;
                    int xx = x, yy = y;
                    if (!Resolve(ref xx, ref yy)) continue;
                    int i = yy * W + xx;
                    Color dcol = Px[i];
                    if (dcol.a <= 0.001f)
                    {
                        Px[i] = new Color(c.r, c.g, c.b, k);
                    }
                    else
                    {
                        Color o = Color.Lerp(dcol, c, k * 0.5f);
                        o.a = Mathf.Max(dcol.a, k);
                        Px[i] = o;
                    }
                }
        }

        public Texture2D ToTexture(string name, FilterMode filter, TextureWrapMode wrap, bool mipmaps)
        {
            var t = new Texture2D(W, H, TextureFormat.RGBA32, mipmaps);
            t.name = name;
            t.filterMode = filter;
            t.wrapMode = wrap;
            t.anisoLevel = 0;
            t.SetPixels(Px);
            t.Apply(mipmaps, true);
            return t;
        }
    }

    /// <summary>Hash-based tileable value noise.</summary>
    public static class Noise
    {
        public static float Hash(int x, int y, int seed)
        {
            unchecked
            {
                uint h = (uint)x * 374761393u + (uint)y * 668265263u + (uint)seed * 2246822519u;
                h = (h ^ (h >> 13)) * 1274126177u;
                h ^= h >> 16;
                return (h & 0x00FFFFFFu) / 16777215f;
            }
        }

        static int Mod(int a, int m) { return ((a % m) + m) % m; }

        /// <summary>Value noise in [0,1]. Lattice wraps with the given period.</summary>
        public static float Value(float x, float y, int period, int seed)
        {
            int x0 = Mathf.FloorToInt(x), y0 = Mathf.FloorToInt(y);
            float fx = x - x0, fy = y - y0;
            int px0 = Mod(x0, period), px1 = Mod(x0 + 1, period);
            int py0 = Mod(y0, period), py1 = Mod(y0 + 1, period);
            float u = fx * fx * (3f - 2f * fx);
            float v = fy * fy * (3f - 2f * fy);
            float a = Hash(px0, py0, seed), b = Hash(px1, py0, seed);
            float c = Hash(px0, py1, seed), d = Hash(px1, py1, seed);
            return Mathf.Lerp(Mathf.Lerp(a, b, u), Mathf.Lerp(c, d, u), v);
        }

        /// <summary>Fractal noise over texture coordinates u,v in [0,1). Tiles seamlessly.</summary>
        public static float Fbm(float u, float v, int basePeriod, int octaves, int seed)
        {
            float sum = 0f, amp = 0.5f, norm = 0f;
            int p = basePeriod;
            for (int o = 0; o < octaves; o++)
            {
                sum += amp * Value(u * p, v * p, p, seed + o * 131);
                norm += amp;
                amp *= 0.5f;
                p *= 2;
            }
            return sum / norm;
        }
    }
}
