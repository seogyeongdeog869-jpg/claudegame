using System.Collections.Generic;
using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// A hand-made 5x7 pixel font used to paint scrawled wall graffiti into decal textures
    /// (no font assets needed).
    /// </summary>
    public static class PixelFont
    {
        public const int GlyphW = 5;
        public const int GlyphH = 7;

        static Dictionary<char, string> glyphs;

        static void Add(char c, params string[] rows)
        {
            glyphs[c] = string.Concat(rows);
        }

        static void Init()
        {
            if (glyphs != null) return;
            glyphs = new Dictionary<char, string>();
            Add('A', ".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#");
            Add('B', "####.", "#...#", "#...#", "####.", "#...#", "#...#", "####.");
            Add('C', ".###.", "#...#", "#....", "#....", "#....", "#...#", ".###.");
            Add('D', "####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####.");
            Add('E', "#####", "#....", "#....", "####.", "#....", "#....", "#####");
            Add('F', "#####", "#....", "#....", "####.", "#....", "#....", "#....");
            Add('G', ".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####");
            Add('H', "#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#");
            Add('I', ".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###.");
            Add('J', "..###", "...#.", "...#.", "...#.", "#..#.", "#..#.", ".##..");
            Add('K', "#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#");
            Add('L', "#....", "#....", "#....", "#....", "#....", "#....", "#####");
            Add('M', "#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#");
            Add('N', "#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#");
            Add('O', ".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###.");
            Add('P', "####.", "#...#", "#...#", "####.", "#....", "#....", "#....");
            Add('Q', ".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#");
            Add('R', "####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#");
            Add('S', ".####", "#....", "#....", ".###.", "....#", "....#", "####.");
            Add('T', "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..");
            Add('U', "#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###.");
            Add('V', "#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#..");
            Add('W', "#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#.");
            Add('X', "#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#");
            Add('Y', "#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#..");
            Add('Z', "#####", "....#", "...#.", "..#..", ".#...", "#....", "#####");
            Add('0', ".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###.");
            Add('1', "..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###.");
            Add('2', ".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####");
            Add('3', "####.", "....#", "....#", ".###.", "....#", "....#", "####.");
            Add('4', "...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#.");
            Add('5', "#####", "#....", "####.", "....#", "....#", "#...#", ".###.");
            Add('6', "..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###.");
            Add('7', "#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#...");
            Add('8', ".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###.");
            Add('9', ".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##..");
            Add('\'', "..#..", "..#..", ".#...", ".....", ".....", ".....", ".....");
            Add('!', "..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#..");
            Add('.', ".....", ".....", ".....", ".....", ".....", ".....", "..#..");
            Add('-', ".....", ".....", ".....", ".###.", ".....", ".....", ".....");
        }

        /// <summary>35-char row-major glyph ('#' = ink), or null if unknown.</summary>
        public static string Glyph(char c)
        {
            Init();
            c = char.ToUpperInvariant(c);
            string g;
            return glyphs.TryGetValue(c, out g) ? g : null;
        }

        static bool Ink(string g, int gx, int gy)
        {
            if (gx < 0 || gy < 0 || gx >= GlyphW || gy >= GlyphH) return false;
            return g[gy * GlyphW + gx] == '#';
        }

        /// <summary>Width in pixels of text drawn with <see cref="DrawScrawl"/>.</summary>
        public static float MeasureScrawl(string text, float scale)
        {
            float w = 0f;
            foreach (char ch in text) w += ch == ' ' ? scale * 4f : scale * 6f;
            return w;
        }

        /// <summary>
        /// Paints text like a hurried finger/brush scrawl: jittered, slanted glyphs with connected
        /// strokes and paint drips running down. yTop is the top edge (texture y grows upward).
        /// </summary>
        public static void DrawScrawl(TexCanvas c, string text, float x0, float yTop, float scale,
            Color col, System.Random rng, int seed)
        {
            float x = x0;
            foreach (char ch in text)
            {
                if (ch == ' ') { x += scale * 4f; continue; }
                string g = Glyph(ch);
                if (g == null) { x += scale * 6f; continue; }

                float sc = scale * (0.9f + (float)rng.NextDouble() * 0.22f);
                float jy = ((float)rng.NextDouble() - 0.5f) * scale * 1.1f;
                float jx = ((float)rng.NextDouble() - 0.5f) * scale * 0.5f;
                float slant = 0.08f + (float)rng.NextDouble() * 0.22f;
                float brush = sc * (0.55f + (float)rng.NextDouble() * 0.12f);

                System.Func<int, int, Vector2> P = (gx, gy) => new Vector2(
                    x + jx + gx * sc + (GlyphH - 1 - gy) * slant * sc * 0.5f + sc * 0.5f,
                    yTop - gy * sc + jy - sc * 0.5f);

                for (int gy = 0; gy < GlyphH; gy++)
                    for (int gx = 0; gx < GlyphW; gx++)
                    {
                        if (!Ink(g, gx, gy)) continue;
                        Vector2 p = P(gx, gy);
                        float a = 0.8f + 0.2f * Noise.Value(p.x * 0.4f, p.y * 0.4f, 4096, seed);
                        c.StampMax(p.x, p.y, brush, col, a, 1.2f);
                        if (Ink(g, gx + 1, gy)) { var q = P(gx + 1, gy); c.Line(p.x, p.y, q.x, q.y, brush * 0.9f, col, a, 1.2f); }
                        if (Ink(g, gx, gy + 1)) { var q = P(gx, gy + 1); c.Line(p.x, p.y, q.x, q.y, brush * 0.9f, col, a, 1.2f); }
                        bool right = Ink(g, gx + 1, gy), down = Ink(g, gx, gy + 1), left = Ink(g, gx - 1, gy);
                        if (Ink(g, gx + 1, gy + 1) && !right && !down) { var q = P(gx + 1, gy + 1); c.Line(p.x, p.y, q.x, q.y, brush * 0.85f, col, a, 1.2f); }
                        if (Ink(g, gx - 1, gy + 1) && !left && !down) { var q = P(gx - 1, gy + 1); c.Line(p.x, p.y, q.x, q.y, brush * 0.85f, col, a, 1.2f); }
                    }

                // Drips from the lowest ink pixel of some columns.
                for (int gx = 0; gx < GlyphW; gx++)
                {
                    int low = -1;
                    for (int gy = GlyphH - 1; gy >= 0; gy--) if (Ink(g, gx, gy)) { low = gy; break; }
                    if (low < 0 || rng.NextDouble() > 0.33) continue;
                    Vector2 p = P(gx, low);
                    float len = sc * (1.5f + (float)rng.NextDouble() * 5f);
                    float w0 = brush * 0.55f;
                    int steps = Mathf.CeilToInt(len);
                    for (int i = 0; i < steps; i++)
                    {
                        float t = i / (float)steps;
                        c.StampMax(p.x + Mathf.Sin(t * 3f + gx) * 0.6f, p.y - i, Mathf.Lerp(w0, w0 * 0.45f, t), col, 0.95f, 0.8f);
                    }
                    c.StampMax(p.x, p.y - len, w0 * 0.9f, col, 1f, 0.8f);
                }

                x += scale * 6f;
            }
        }
    }
}
