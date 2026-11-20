using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// All textures are generated at runtime (no image assets). Results are cached for the session.
    /// </summary>
    public static class ProcTextures
    {
        static Color C(int r, int g, int b) { return new Color(r / 255f, g / 255f, b / 255f, 1f); }
        static float R(System.Random rng) { return (float)rng.NextDouble(); }
        static float R(System.Random rng, float a, float b) { return a + (b - a) * (float)rng.NextDouble(); }

        static readonly Color Blood = C(92, 9, 11);
        static readonly Color BloodDark = C(52, 6, 8);

        // ------------------------------------------------------------------ cache
        static Texture2D wallAtlas, wallBlood, floor, ceiling, decals, lockerDoor, lockerBody, metal,
            skin, cloth, fabric, paper, battery, vignette, slits, notePaper, cookie;
        static Texture2D[] grain;

        public const int WallPanels = 4;

        /// <summary>4 wall panels side by side (512x128). Each panel covers one 3 m x 3 m wall face.</summary>
        public static Texture2D WallAtlas { get { if (wallAtlas == null) wallAtlas = MakeWallAtlas(); return wallAtlas; } }
        public static Texture2D WallBlood { get { if (wallBlood == null) wallBlood = MakeWallBlood(); return wallBlood; } }
        /// <summary>Worn checker floor covering 2x2 cells (6 m).</summary>
        public static Texture2D Floor { get { if (floor == null) floor = MakeFloor(); return floor; } }
        /// <summary>Acoustic ceiling tiles covering 2x2 cells (6 m).</summary>
        public static Texture2D Ceiling { get { if (ceiling == null) ceiling = MakeCeiling(); return ceiling; } }
        /// <summary>Handprints, splatters and graffiti (512x512, alpha cut-out).</summary>
        public static Texture2D Decals { get { if (decals == null) decals = MakeDecals(); return decals; } }
        public static Texture2D LockerDoor { get { if (lockerDoor == null) lockerDoor = MakeLockerDoor(); return lockerDoor; } }
        public static Texture2D LockerBody { get { if (lockerBody == null) lockerBody = MakeLockerBody(); return lockerBody; } }
        public static Texture2D Metal { get { if (metal == null) metal = MakeMetal(); return metal; } }
        public static Texture2D Skin { get { if (skin == null) skin = MakeSkin(); return skin; } }
        public static Texture2D Cloth { get { if (cloth == null) cloth = MakeCloth(); return cloth; } }
        public static Texture2D Fabric { get { if (fabric == null) fabric = MakeFabric(); return fabric; } }
        public static Texture2D Paper { get { if (paper == null) paper = MakePaper(); return paper; } }
        public static Texture2D Battery { get { if (battery == null) battery = MakeBattery(); return battery; } }
        public static Texture2D Vignette { get { if (vignette == null) vignette = MakeVignette(); return vignette; } }
        public static Texture2D LockerSlits { get { if (slits == null) slits = MakeSlits(); return slits; } }
        public static Texture2D NotePaper { get { if (notePaper == null) notePaper = MakeNotePaper(); return notePaper; } }
        public static Texture2D FlashlightCookie { get { if (cookie == null) cookie = MakeCookie(); return cookie; } }
        public static Texture2D[] Grain { get { if (grain == null || grain[0] == null) grain = MakeGrain(4, 128); return grain; } }

        // ------------------------------------------------------------------ decal atlas layout
        // Texture y grows upward. Row 0 (top) holds prints/splatters, then the three graffiti strips.
        public static Rect DecalHandA => PxRect(0, 384, 128, 128);
        public static Rect DecalHandB => PxRect(128, 384, 128, 128);
        public static Rect DecalSplatter => PxRect(256, 384, 128, 128);
        public static Rect DecalSmear => PxRect(384, 384, 128, 128);
        public static Rect DecalDontLookBack => PxRect(0, 256, 512, 128);
        public static Rect DecalDontRun => PxRect(0, 128, 512, 128);
        public static Rect DecalLightsOff => PxRect(0, 0, 512, 128);

        static Rect PxRect(int x, int y, int w, int h)
        {
            const float s = 512f;
            // half-texel inset avoids bleeding between atlas cells
            return new Rect((x + 0.5f) / s, (y + 0.5f) / s, (w - 1f) / s, (h - 1f) / s);
        }

        // ------------------------------------------------------------------ walls
        static readonly Color Paint = C(150, 166, 140);
        static readonly Color TileCol = C(54, 82, 70);

        static Texture2D MakeWallAtlas()
        {
            var c = new TexCanvas(128 * WallPanels, 128, Color.black, false);
            for (int i = 0; i < WallPanels; i++)
            {
                c.Clip = new RectInt(i * 128, 0, 128, 128);
                PaintWallPanel(c, i * 128, 1000 + i * 77);
            }
            return c.ToTexture("Rounds_WallAtlas", FilterMode.Point, TextureWrapMode.Clamp, true);
        }

        static Texture2D MakeWallBlood()
        {
            var c = new TexCanvas(128, 128, Color.black, true);
            PaintWallPanel(c, 0, 4242);
            var rng = new System.Random(77);
            c.Wrap = false;
            c.Clip = new RectInt(0, 0, 128, 128);
            // smeared handprints sliding down the wall
            DrawHandprint(c, 46, 86, 13f, -8f, Blood, rng, 34f, 11);
            DrawHandprint(c, 84, 78, 12f, 12f, BloodDark, rng, 22f, 12);
            DrawSplatter(c, 92, 100, 11f, Blood, rng, 13, true);
            // pooled blood on the tiles
            for (int y = 0; y < 14; y++)
                for (int x = 20; x < 110; x++)
                {
                    float n = Noise.Fbm(x / 128f, y / 128f, 8, 3, 99);
                    float edge = (14 - y) / 14f;
                    float a = Mathf.Clamp01((n * 1.4f - 0.45f) * 3f) * edge;
                    c.Blend(x, y, BloodDark, a * 0.9f);
                }
            return c.ToTexture("Rounds_WallBlood", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        /// <summary>One 128x128 wall panel: dark tiles, hand rail, grimy pale-green paint.</summary>
        static void PaintWallPanel(TexCanvas c, int ox, int seed)
        {
            var rng = new System.Random(seed);
            const int tileTop = 39, railTop = 45;
            for (int y = 0; y < 128; y++)
                for (int x = 0; x < 128; x++)
                {
                    float u = x / 128f, v = y / 128f;
                    Color col;
                    if (y <= tileTop)
                    {
                        int tx = x / 16, ty = y / 13;
                        int lx = x % 16, ly = y % 13;
                        if (lx == 0 || ly == 0) col = C(30, 38, 34);
                        else
                        {
                            float tv = 0.84f + 0.24f * Noise.Hash(tx, ty, seed);
                            float fine = 0.9f + 0.16f * Noise.Fbm(u, v, 16, 2, seed + 3);
                            col = TileCol * tv * fine;
                            if (ly == 12 || lx == 1) col *= 1.14f;
                            if (Noise.Hash(tx, ty, seed + 9) > 0.93f)
                                col = Color.Lerp(col, C(92, 92, 86), 0.75f * Noise.Fbm(u, v, 32, 2, seed + 4) + 0.2f);
                        }
                        if (y < 7) col *= 0.55f + 0.065f * y;              // floor grime
                        if (y == tileTop) col *= 0.7f;                       // shadow under the rail
                    }
                    else if (y < railTop)
                    {
                        if (y == tileTop + 1) col = C(22, 26, 24);
                        else if (y == railTop - 1) col = C(28, 32, 30);
                        else if (y == railTop - 2) col = C(98, 112, 104);
                        else col = C(70, 84, 78);
                        col *= 0.9f + 0.2f * Noise.Fbm(u, v, 32, 2, seed + 5);
                    }
                    else
                    {
                        float n = Noise.Fbm(u, v, 4, 4, seed);
                        col = Paint * (0.8f + 0.28f * n);
                        float t = (y - railTop) / (127f - railTop);
                        col *= 1f - 0.22f * t * t;                           // soot toward the ceiling
                        if (y < railTop + 6) col *= 0.82f + 0.03f * (y - railTop);
                        float grime = Noise.Fbm(u, v, 16, 3, seed + 21);
                        if (grime > 0.62f) col *= 1f - (grime - 0.62f) * 1.4f;
                        if (x == 0 || x == 127) col *= 0.72f;                  // panel joint
                    }
                    col.a = 1f;
                    c.Set(ox + x, y, col);
                }

            // water stains running down from the ceiling
            int streaks = 3 + rng.Next(4);
            for (int s = 0; s < streaks; s++)
            {
                float sx = R(rng, 6, 122);
                int len = 22 + rng.Next(60);
                float w = R(rng, 1.5f, 4.5f);
                Color stain = C(96, 86, 58);
                for (int i = 0; i < len; i++)
                {
                    float t = i / (float)len;
                    float xx = sx + Mathf.Sin(i * 0.21f + s) * 1.2f;
                    float a = 0.42f * Mathf.Pow(1f - t, 0.7f);
                    for (int k = -3; k <= 3; k++)
                    {
                        float fall = Mathf.Clamp01(1f - Mathf.Abs(k) / (w * (1f - 0.5f * t) + 0.5f));
                        c.Blend(ox + Mathf.RoundToInt(xx) + k, 127 - i, stain, a * fall);
                    }
                }
                c.Stamp(ox + sx, 127 - len, w * 0.8f, C(70, 62, 40), 0.35f);
            }

            // mould blotches near the top
            int molds = 1 + rng.Next(3);
            for (int m = 0; m < molds; m++)
            {
                float mx = R(rng, 0, 128), my = R(rng, 104, 128), mr = R(rng, 7, 18);
                for (int y = (int)(my - mr - 2); y < my + mr + 2; y++)
                    for (int x = (int)(mx - mr - 2); x < mx + mr + 2; x++)
                    {
                        if (x < 0 || x >= 128 || y < railTop || y >= 128) continue;
                        float d = Mathf.Sqrt((x - mx) * (x - mx) + (y - my) * (y - my)) / mr;
                        d += (Noise.Value(x * 0.3f, y * 0.3f, 4096, seed + m) - 0.5f) * 0.8f;
                        if (d < 1f)
                        {
                            float speck = Noise.Hash(x, y, seed + 50 + m) > 0.5f ? 1f : 0.7f;
                            c.Blend(ox + x, y, C(36, 46, 30), (1f - d) * 0.9f * speck);
                        }
                    }
            }

            // peeling paint
            int peels = 2 + rng.Next(3);
            for (int p = 0; p < peels; p++)
            {
                int px = rng.Next(4, 118), py = rng.Next(railTop + 6, 118);
                int pw = 3 + rng.Next(7), ph = 2 + rng.Next(5);
                for (int y = 0; y < ph; y++)
                    for (int x = 0; x < pw; x++)
                    {
                        if (Noise.Hash(px + x, py + y, seed + 70) < 0.25f) continue;
                        c.Blend(ox + px + x, py + y, C(170, 178, 160), 0.55f);
                    }
                for (int x = 0; x < pw; x++) c.Shade(ox + px + x, py - 1, 0.55f);
                for (int y = 0; y < ph; y++) c.Shade(ox + px + pw, py + y, 0.6f);
            }

            // plaster cracks
            int cracks = rng.Next(3);
            for (int k = 0; k < cracks; k++)
            {
                float x = R(rng, 10, 118), y = R(rng, 60, 120);
                float ang = R(rng, 0, Mathf.PI * 2f);
                int len = 18 + rng.Next(30);
                for (int i = 0; i < len; i++)
                {
                    ang += R(rng, -0.6f, 0.6f);
                    x += Mathf.Cos(ang);
                    y += Mathf.Sin(ang) * 0.8f - 0.25f;
                    if (y < railTop) break;
                    c.Blend(ox + Mathf.RoundToInt(x), Mathf.RoundToInt(y), C(40, 44, 38), 0.8f);
                }
            }

            // scratches
            int scratches = 3 + rng.Next(5);
            for (int k = 0; k < scratches; k++)
            {
                float x = R(rng, 8, 120), y = R(rng, 50, 100);
                float dx = R(rng, -1f, 1f), dy = R(rng, -0.4f, 0.4f);
                int len = 5 + rng.Next(12);
                for (int i = 0; i < len; i++)
                    c.Blend(ox + Mathf.RoundToInt(x + dx * i), Mathf.RoundToInt(y + dy * i), C(186, 190, 172), 0.45f);
            }
        }

        // ------------------------------------------------------------------ floor / ceiling
        static Texture2D MakeFloor()
        {
            const int S = 256;
            var c = new TexCanvas(S, S, Color.black, true);
            var rng = new System.Random(31);
            Color light = C(146, 148, 136), dark = C(56, 68, 60);
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++)
                {
                    float u = x / (float)S, v = y / (float)S;
                    int tx = x / 16, ty = y / 16, lx = x % 16, ly = y % 16;
                    Color col = ((tx + ty) & 1) == 0 ? light : dark;
                    col *= 0.9f + 0.18f * Noise.Hash(tx, ty, 5);
                    float wear = Noise.Fbm(u, v, 4, 3, 17);
                    col *= 0.82f + 0.3f * wear;
                    float grime = Noise.Fbm(u, v, 32, 2, 23);
                    if (grime > 0.6f) col *= 1f - (grime - 0.6f) * 1.2f;
                    if (lx == 0 || ly == 0) col = C(38, 42, 38) * (0.8f + 0.4f * wear);
                    else if (lx == 1 || ly == 1) col *= 0.9f;
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            // stains
            for (int s = 0; s < 6; s++)
            {
                float sx = R(rng, 0, S), sy = R(rng, 0, S), sr = R(rng, 8, 24);
                for (int y = (int)(sy - sr - 3); y < sy + sr + 3; y++)
                    for (int x = (int)(sx - sr - 3); x < sx + sr + 3; x++)
                    {
                        float d = Mathf.Sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy)) / sr;
                        d += (Noise.Value(x * 0.2f, y * 0.2f, 4096, s * 7) - 0.5f) * 0.7f;
                        if (d < 1f) c.Blend(x, y, C(70, 56, 38), 0.3f * (1f - d * d) + (d > 0.85f ? 0.15f : 0f));
                    }
            }
            // scuffs
            for (int s = 0; s < 26; s++)
            {
                float x = R(rng, 0, S), y = R(rng, 0, S), a = R(rng, 0, Mathf.PI);
                int len = 4 + rng.Next(12);
                for (int i = 0; i < len; i++)
                {
                    a += 0.08f;
                    x += Mathf.Cos(a); y += Mathf.Sin(a);
                    c.Blend(Mathf.RoundToInt(x), Mathf.RoundToInt(y), C(24, 24, 22), 0.35f);
                }
            }
            // cracked tiles
            for (int s = 0; s < 8; s++)
            {
                float x = R(rng, 0, S), y = R(rng, 0, S), a = R(rng, 0, Mathf.PI * 2f);
                int len = 10 + rng.Next(18);
                for (int i = 0; i < len; i++)
                {
                    a += R(rng, -0.7f, 0.7f);
                    x += Mathf.Cos(a); y += Mathf.Sin(a);
                    c.Blend(Mathf.RoundToInt(x), Mathf.RoundToInt(y), C(20, 22, 20), 0.75f);
                }
            }
            // debris specks
            for (int s = 0; s < 260; s++)
                c.Blend(rng.Next(S), rng.Next(S), C(30, 30, 26), R(rng, 0.3f, 0.8f));
            return c.ToTexture("Rounds_Floor", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        static Texture2D MakeCeiling()
        {
            const int S = 256;
            var c = new TexCanvas(S, S, Color.black, true);
            var rng = new System.Random(57);
            Color tile = C(122, 124, 116);
            int missingX = rng.Next(8), missingY = rng.Next(8);
            int sagX = (missingX + 3) % 8, sagY = (missingY + 5) % 8;
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++)
                {
                    float u = x / (float)S, v = y / (float)S;
                    int tx = x / 32, ty = y / 32, lx = x % 32, ly = y % 32;
                    Color col;
                    if (lx < 2 || ly < 2) col = C(136, 138, 132) * (0.85f + 0.2f * Noise.Fbm(u, v, 32, 2, 3));
                    else if (lx == 2 || ly == 2) col = C(58, 60, 56);
                    else
                    {
                        col = tile * (0.86f + 0.16f * Noise.Fbm(u, v, 8, 3, 9));
                        col *= 0.93f + 0.07f * Noise.Hash(tx, ty, 2);
                        if (Noise.Hash(x, y, 77) < 0.13f) col *= 0.72f;      // pores
                        if (tx == sagX && ty == sagY) col *= 0.6f;
                        if (tx == missingX && ty == missingY) col = C(7, 7, 7);
                    }
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            // water stains (brown rings)
            for (int s = 0; s < 4; s++)
            {
                float sx = R(rng, 0, S), sy = R(rng, 0, S), sr = R(rng, 10, 30);
                for (int y = (int)(sy - sr - 3); y < sy + sr + 3; y++)
                    for (int x = (int)(sx - sr - 3); x < sx + sr + 3; x++)
                    {
                        float d = Mathf.Sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy)) / sr;
                        d += (Noise.Value(x * 0.15f, y * 0.15f, 4096, 40 + s) - 0.5f) * 0.5f;
                        if (d < 1f)
                        {
                            float ring = d > 0.86f ? 0.45f : 0f;
                            c.Blend(x, y, C(104, 86, 56), 0.28f + ring);
                        }
                    }
            }
            return c.ToTexture("Rounds_Ceiling", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        // ------------------------------------------------------------------ decals
        static Texture2D MakeDecals()
        {
            var c = new TexCanvas(512, 512, new Color(0.3f, 0.02f, 0.02f, 0f), false);
            var rng = new System.Random(666);

            c.Clip = new RectInt(0, 384, 128, 128);
            DrawHandprint(c, 64, 428, 34f, -6f, Blood, rng, 0f, 1);
            c.Clip = new RectInt(128, 384, 128, 128);
            DrawHandprint(c, 192, 448, 30f, 14f, BloodDark, rng, 44f, 2);
            c.Clip = new RectInt(256, 384, 128, 128);
            DrawSplatter(c, 320, 452, 22f, Blood, rng, 3, true);
            c.Clip = new RectInt(384, 384, 128, 128);
            DrawDragSmear(c, 448, 448, rng, 4);

            c.Clip = new RectInt(0, 256, 512, 128);
            DrawGraffiti(c, "DON'T LOOK BACK", 256, 320, 5f, rng, 5);
            c.Clip = new RectInt(0, 128, 512, 128);
            DrawGraffiti(c, "DON'T RUN", 128, 192, 7f, rng, 6);
            c.Clip = new RectInt(0, 0, 512, 128);
            DrawGraffiti(c, "LIGHTS OFF", 0, 64, 7f, rng, 7);

            return c.ToTexture("Rounds_Decals", FilterMode.Point, TextureWrapMode.Clamp, true);
        }

        static void DrawGraffiti(TexCanvas c, string text, int rowY, float centerY, float scale, System.Random rng, int seed)
        {
            float w = PixelFont.MeasureScrawl(text, scale);
            float x0 = (512f - w) * 0.5f;
            float yTop = centerY + PixelFont.GlyphH * scale * 0.5f + 8f;
            Color col = Color.Lerp(Blood, C(120, 14, 12), 0.4f);
            PixelFont.DrawScrawl(c, text, x0, yTop, scale, col, rng, seed);
        }

        /// <summary>Bloody handprint (fingers up). smear &gt; 0 drags streaks downward.</summary>
        static void DrawHandprint(TexCanvas c, float cx, float cy, float s, float angleDeg, Color col,
            System.Random rng, float smear, int seed)
        {
            float ang = angleDeg * Mathf.Deg2Rad;
            float ca = Mathf.Cos(ang), sa = Mathf.Sin(ang);
            Vector2[] a = { new Vector2(-0.27f, 0.42f), new Vector2(-0.08f, 0.48f), new Vector2(0.12f, 0.46f), new Vector2(0.3f, 0.36f), new Vector2(-0.4f, 0.0f) };
            Vector2[] b = { new Vector2(-0.36f, 1.22f), new Vector2(-0.1f, 1.36f), new Vector2(0.16f, 1.26f), new Vector2(0.42f, 0.98f), new Vector2(-0.84f, 0.5f) };
            float[] rad = { 0.1f, 0.105f, 0.1f, 0.085f, 0.12f };
            int ext = Mathf.CeilToInt(s * 1.7f) + 3;

            for (int py = (int)cy - ext; py <= cy + ext; py++)
                for (int px = (int)cx - ext; px <= cx + ext; px++)
                {
                    float dx = px + 0.5f - cx, dy = py + 0.5f - cy;
                    float lx = (dx * ca + dy * sa) / s;
                    float ly = (-dx * sa + dy * ca) / s;
                    float ex = lx / 0.42f, ey = (ly + 0.02f) / 0.5f;
                    float d = (Mathf.Sqrt(ex * ex + ey * ey) - 1f) * 0.45f;
                    for (int k = 0; k < 5; k++) d = Mathf.Min(d, SegDist(new Vector2(lx, ly), a[k], b[k]) - rad[k]);
                    d += (Noise.Value(px * 0.45f, py * 0.45f, 4096, seed) - 0.5f) * 0.09f;
                    if (d >= 0f) continue;
                    float cover = Mathf.Clamp01(-d * s * 0.7f);
                    float patch = Noise.Value(px * 0.3f, py * 0.3f, 4096, seed + 9);
                    cover *= Mathf.Clamp01(0.45f + patch * 0.9f);
                    c.Blend(px, py, col * (0.8f + 0.35f * patch), cover);
                }

            if (smear > 0f)
            {
                // the hand slid down: streaks from fingertips and palm heel
                for (int k = 0; k < 5; k++)
                {
                    Vector2 tip = k < 4 ? b[k] : new Vector2(-0.1f + k * 0.05f, -0.4f);
                    float sx = cx + (tip.x * ca - tip.y * sa) * s;
                    float sy = cy + (tip.x * sa + tip.y * ca) * s;
                    float len = smear * R(rng, 0.6f, 1.1f);
                    float w = s * R(rng, 0.07f, 0.12f);
                    for (int i = 0; i < len; i++)
                    {
                        float t = i / len;
                        c.StampMax(sx + Mathf.Sin(i * 0.15f + k) * 0.8f, sy - i, w * (1f - 0.5f * t), col, 0.95f * (1f - t * t), 0.9f);
                    }
                }
            }
        }

        static float SegDist(Vector2 p, Vector2 a, Vector2 b)
        {
            Vector2 ab = b - a;
            float t = Mathf.Clamp01(Vector2.Dot(p - a, ab) / Mathf.Max(1e-5f, ab.sqrMagnitude));
            return Vector2.Distance(p, a + ab * t);
        }

        static void DrawSplatter(TexCanvas c, float cx, float cy, float r, Color col, System.Random rng, int seed, bool drips)
        {
            int ext = Mathf.CeilToInt(r * 1.3f);
            for (int py = (int)(cy - ext); py <= cy + ext; py++)
                for (int px = (int)(cx - ext); px <= cx + ext; px++)
                {
                    float dx = px - cx, dy = py - cy;
                    float dist = Mathf.Sqrt(dx * dx + dy * dy);
                    float ang = Mathf.Atan2(dy, dx);
                    float rr = r * (0.62f + 0.45f * Noise.Value(ang * 2.2f + 10f, 3.3f, 4096, seed));
                    if (dist < rr) c.Blend(px, py, col * (0.85f + 0.3f * Noise.Hash(px, py, seed)), Mathf.Clamp01((rr - dist) * 0.8f));
                }
            int drops = 22 + rng.Next(14);
            for (int i = 0; i < drops; i++)
            {
                float a = R(rng, 0, Mathf.PI * 2f);
                float d = r * R(rng, 0.9f, 2.4f);
                float dr = Mathf.Lerp(r * 0.16f, r * 0.04f, (d / r - 0.9f) / 1.5f) + 0.4f;
                float x = cx + Mathf.Cos(a) * d, y = cy + Mathf.Sin(a) * d;
                if (rng.NextDouble() < 0.4)
                    c.Line(cx + Mathf.Cos(a) * r * 0.7f, cy + Mathf.Sin(a) * r * 0.7f, x, y, dr * 0.5f, col, 0.9f, 0.8f);
                c.StampMax(x, y, dr, col, 1f, 0.8f);
            }
            if (!drips) return;
            int n = 3 + rng.Next(4);
            for (int i = 0; i < n; i++)
            {
                float x = cx + R(rng, -r * 0.6f, r * 0.6f);
                float y = cy - r * R(rng, 0.2f, 0.5f);
                float len = r * R(rng, 0.6f, 2.6f);
                float w = R(rng, 0.9f, 2.2f);
                for (int k = 0; k < len; k++)
                    c.StampMax(x + Mathf.Sin(k * 0.2f + i) * 0.4f, y - k, w * (1f - 0.4f * k / len), col, 1f, 0.7f);
                c.StampMax(x, y - len, w * 1.2f, col, 1f, 0.7f);
            }
        }

        static void DrawDragSmear(TexCanvas c, float cx, float cy, System.Random rng, int seed)
        {
            // wide vertical smear, like something was dragged down the wall
            for (int py = (int)cy - 60; py <= cy + 60; py++)
                for (int px = (int)cx - 40; px <= cx + 40; px++)
                {
                    float t = (cy + 60 - py) / 120f; // 0 at top
                    float halfW = Mathf.Lerp(30f, 14f, t) + (Noise.Value(py * 0.1f, 1f, 4096, seed) - 0.5f) * 10f;
                    float dx = Mathf.Abs(px - cx - Mathf.Sin(py * 0.04f) * 6f);
                    if (dx > halfW) continue;
                    float streak = Noise.Value(px * 0.5f, py * 0.04f, 4096, seed + 1);
                    float a = Mathf.Clamp01((halfW - dx) * 0.4f) * Mathf.Clamp01(streak * 1.6f - 0.15f) * (1f - t * 0.6f);
                    c.Blend(px, py, Color.Lerp(Blood, BloodDark, streak), a);
                }
        }

        // ------------------------------------------------------------------ props
        static Texture2D MakeLockerDoor()
        {
            var c = new TexCanvas(64, 128, Color.black, true);
            var rng = new System.Random(88);
            Color paint = C(68, 84, 92);
            for (int y = 0; y < 128; y++)
                for (int x = 0; x < 64; x++)
                {
                    float u = x / 64f, v = y / 128f;
                    Color col = paint * (0.85f + 0.22f * Noise.Fbm(u, v, 4, 3, 5));
                    if (x < 2 || x > 61 || y < 2 || y > 125) col *= 0.7f;
                    float rust = Noise.Fbm(u, v, 8, 3, 9) + (y < 20 ? 0.25f : 0f) - (y > 30 ? 0.1f : 0f);
                    if (rust > 0.66f) col = Color.Lerp(col, C(92, 52, 30), Mathf.Clamp01((rust - 0.66f) * 4f));
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            // vents (top and bottom)
            for (int k = 0; k < 6; k++) Vent(c, 14, 50, 98 + k * 4);
            for (int k = 0; k < 4; k++) Vent(c, 14, 50, 10 + k * 4);
            // handle + latch
            c.FillRect(52, 58, 4, 15, C(36, 36, 38));
            c.FillRect(52, 72, 4, 1, C(120, 120, 124));
            // name label
            c.FillRect(24, 84, 16, 6, C(170, 164, 138));
            c.FillRect(26, 86, 9, 1, C(60, 60, 60));
            for (int s = 0; s < 14; s++)
            {
                int x = rng.Next(4, 60), y = rng.Next(4, 124), len = 3 + rng.Next(8);
                for (int i = 0; i < len; i++) c.Blend(x + i, y + (i / 3), C(140, 150, 156), 0.5f);
            }
            for (int d = 0; d < 3; d++) c.Stamp(rng.Next(8, 56), rng.Next(30, 80), R(rng, 2f, 4f), C(30, 36, 40), 0.35f, 2f);
            return c.ToTexture("Rounds_LockerDoor", FilterMode.Point, TextureWrapMode.Clamp, true);
        }

        static void Vent(TexCanvas c, int x0, int x1, int y)
        {
            for (int x = x0; x < x1; x++)
            {
                c.Set(x, y, C(10, 10, 10));
                c.Set(x, y + 1, C(14, 14, 14));
                c.Blend(x, y - 1, C(130, 142, 150), 0.6f);
                c.Blend(x, y + 2, C(26, 30, 32), 0.6f);
            }
        }

        static Texture2D MakeLockerBody()
        {
            var c = new TexCanvas(64, 64, Color.black, true);
            var rng = new System.Random(89);
            Color paint = C(64, 78, 86);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    float u = x / 64f, v = y / 64f;
                    Color col = paint * (0.84f + 0.24f * Noise.Fbm(u, v, 4, 3, 15));
                    float rust = Noise.Fbm(u, v, 8, 3, 19);
                    if (rust > 0.68f) col = Color.Lerp(col, C(92, 52, 30), Mathf.Clamp01((rust - 0.68f) * 4f));
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            for (int s = 0; s < 10; s++)
            {
                int x = rng.Next(64), y = rng.Next(64), len = 3 + rng.Next(9);
                for (int i = 0; i < len; i++) c.Blend(x + i, y - (i / 4), C(130, 140, 146), 0.45f);
            }
            return c.ToTexture("Rounds_LockerBody", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        static Texture2D MakeMetal()
        {
            var c = new TexCanvas(64, 64, Color.black, true);
            var rng = new System.Random(91);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    float u = x / 64f, v = y / 64f;
                    float streak = Noise.Value(x * 1.0f, y * 0.06f, 64, 3) * 0.6f + Noise.Value(x * 0.3f, y * 0.02f, 64, 4) * 0.4f;
                    Color col = C(92, 94, 98) * (0.78f + 0.3f * streak);
                    float grime = Noise.Fbm(u, v, 4, 3, 7);
                    col *= 1f - Mathf.Clamp01(grime - 0.55f) * 1.1f;
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            for (int s = 0; s < 12; s++)
            {
                int x = rng.Next(64), y = rng.Next(64), len = 3 + rng.Next(10);
                for (int i = 0; i < len; i++) c.Blend(x + i, y + (i / 2), C(160, 162, 166), 0.4f);
            }
            return c.ToTexture("Rounds_Metal", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        static Texture2D MakeSkin()
        {
            var c = new TexCanvas(64, 64, Color.black, true);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    float u = x / 64f, v = y / 64f;
                    Color col = C(178, 170, 150);
                    float m = Noise.Fbm(u, v, 4, 3, 33);
                    col = Color.Lerp(col, C(128, 116, 126), Mathf.Clamp01((m - 0.45f) * 2.2f));
                    float vein = Mathf.Abs(Noise.Fbm(u, v, 8, 3, 34) - 0.5f);
                    if (vein < 0.025f) col = Color.Lerp(col, C(78, 66, 98), 0.65f * (1f - vein / 0.025f));
                    float bruise = Noise.Fbm(u, v, 4, 2, 35);
                    if (bruise > 0.7f) col = Color.Lerp(col, C(70, 60, 54), (bruise - 0.7f) * 2.5f);
                    col *= 0.92f + 0.12f * Noise.Hash(x, y, 36);
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            return c.ToTexture("Rounds_Skin", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        static Texture2D MakeCloth()
        {
            var c = new TexCanvas(64, 64, Color.black, true);
            var rng = new System.Random(101);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    float u = x / 64f, v = y / 64f;
                    Color col = C(118, 134, 140) * (((x + y) & 1) == 0 ? 1f : 0.93f);
                    if (((x + 4) % 8 + (y % 8)) == 4 || Mathf.Abs((x + 4) % 8 - 4) + Mathf.Abs(y % 8 - 4) == 1) col *= 0.8f; // gown print
                    col *= 0.86f + 0.2f * Noise.Fbm(u, v, 4, 3, 41);
                    float stain = Noise.Fbm(u, v, 4, 3, 42);
                    if (stain > 0.6f) col = Color.Lerp(col, C(120, 100, 60), Mathf.Clamp01((stain - 0.6f) * 3f));
                    float blood = Noise.Fbm(u, v, 4, 3, 43) + (1f - v) * 0.25f;
                    if (blood > 0.78f) col = Color.Lerp(col, C(88, 14, 14), Mathf.Clamp01((blood - 0.78f) * 5f));
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            // holes
            int holes = 4 + rng.Next(3);
            for (int h = 0; h < holes; h++)
            {
                float hx = R(rng, 4, 60), hy = R(rng, 10, 58), hr = R(rng, 1.5f, 4.5f);
                for (int y = (int)(hy - hr - 2); y < hy + hr + 2; y++)
                    for (int x = (int)(hx - hr - 2); x < hx + hr + 2; x++)
                    {
                        float d = Mathf.Sqrt((x - hx) * (x - hx) + (y - hy) * (y - hy));
                        d += (Noise.Hash(x, y, 200 + h) - 0.5f) * 2f;
                        if (d < hr) { var p = c.Get(x, y); p.a = 0f; c.Set(x, y, p); }
                        else if (d < hr + 1.2f) c.Shade(x, y, 0.55f);
                    }
            }
            // torn, jagged hem
            for (int x = 0; x < 64; x++)
            {
                int cut = 3 + Mathf.RoundToInt(7f * Noise.Value(x * 0.35f, 0.5f, 4096, 7) + 3f * Noise.Hash(x, 0, 8));
                for (int y = 0; y < cut; y++) { var p = c.Get(x, y); p.a = 0f; c.Set(x, y, p); }
                c.Shade(x, cut, 0.6f);
            }
            return c.ToTexture("Rounds_Cloth", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        static Texture2D MakeFabric()
        {
            var c = new TexCanvas(64, 64, Color.black, true);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    float u = x / 64f, v = y / 64f;
                    float fold = 0.5f + 0.5f * Mathf.Sin((u * 3f + Noise.Fbm(u, v, 2, 2, 51) * 1.5f) * Mathf.PI * 2f);
                    Color col = C(150, 150, 140) * (0.78f + 0.2f * fold) * (0.9f + 0.12f * Noise.Fbm(u, v, 8, 2, 52));
                    float stain = Noise.Fbm(u, v, 4, 3, 53);
                    if (stain > 0.64f) col = Color.Lerp(col, C(124, 104, 66), Mathf.Clamp01((stain - 0.64f) * 3f));
                    float blood = Noise.Fbm(u, v, 4, 3, 54);
                    if (blood > 0.74f) col = Color.Lerp(col, C(84, 12, 12), Mathf.Clamp01((blood - 0.74f) * 5f));
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            return c.ToTexture("Rounds_Fabric", FilterMode.Point, TextureWrapMode.Repeat, true);
        }

        static Texture2D MakePaper()
        {
            var c = new TexCanvas(64, 64, Color.black, true);
            var rng = new System.Random(61);
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++)
                {
                    Color col = C(186, 180, 156) * (0.9f + 0.12f * Noise.Fbm(x / 64f, y / 64f, 4, 3, 62));
                    if (y % 6 == 0 && y < 56) col = Color.Lerp(col, C(126, 136, 160), 0.35f);
                    col.a = 1f;
                    c.Set(x, y, col);
                }
            for (int line = 0; line < 8; line++)
            {
                float y = 52 - line * 6 + 2;
                float x = 6;
                float end = R(rng, 30, 58);
                while (x < end)
                {
                    c.Blend(Mathf.RoundToInt(x), Mathf.RoundToInt(y + R(rng, -1f, 1f)), C(36, 36, 46), 0.85f);
                    x += R(rng, 0.6f, 1.6f);
                }
            }
            c.Stamp(44, 14, 6, C(110, 80, 50), 0.25f, 2f);
            return c.ToTexture("Rounds_Paper", FilterMode.Point, TextureWrapMode.Clamp, true);
        }

        static Texture2D MakeBattery()
        {
            var c = new TexCanvas(32, 32, C(24, 24, 28), true);
            for (int y = 10; y < 22; y++)
                for (int x = 0; x < 32; x++)
                    c.Set(x, y, C(196, 162, 36) * (0.9f + 0.15f * Noise.Hash(x, y, 3)));
            c.FillRect(4, 14, 10, 2, C(30, 30, 30));
            c.FillRect(18, 14, 6, 4, C(30, 30, 30));
            for (int x = 0; x < 32; x++) { c.Shade(x, 0, 0.6f); c.Shade(x, 31, 0.6f); }
            return c.ToTexture("Rounds_Battery", FilterMode.Point, TextureWrapMode.Repeat, false);
        }

        // ------------------------------------------------------------------ screen overlays
        static Texture2D[] MakeGrain(int frames, int size)
        {
            var arr = new Texture2D[frames];
            for (int f = 0; f < frames; f++)
            {
                var rng = new System.Random(900 + f);
                var c = new TexCanvas(size, size, Color.clear, true);
                for (int i = 0; i < c.Px.Length; i++)
                {
                    float n = (R(rng) + R(rng) + R(rng)) / 1.5f - 1f; // ~gaussian in [-1,1]
                    c.Px[i] = n < 0f ? new Color(0f, 0f, 0f, -n * 0.32f) : new Color(1f, 1f, 1f, n * 0.11f);
                }
                // occasional vertical scratch
                if (rng.NextDouble() < 0.6)
                {
                    int x = rng.Next(size);
                    for (int y = 0; y < size; y++) c.Px[y * size + x] = new Color(1f, 1f, 1f, 0.05f);
                }
                arr[f] = c.ToTexture("Rounds_Grain" + f, FilterMode.Point, TextureWrapMode.Repeat, false);
            }
            return arr;
        }

        static Texture2D MakeVignette()
        {
            const int S = 128;
            var c = new TexCanvas(S, S, Color.clear, false);
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++)
                {
                    float u = (x + 0.5f) / S * 2f - 1f, v = (y + 0.5f) / S * 2f - 1f;
                    float r = Mathf.Sqrt(u * u + v * v);
                    float a = Mathf.Pow(Mathf.Clamp01((r - 0.5f) / 0.9f), 1.6f);
                    c.Px[y * S + x] = new Color(1f, 1f, 1f, a); // white: tinted by GUI.color
                }
            return c.ToTexture("Rounds_Vignette", FilterMode.Bilinear, TextureWrapMode.Clamp, false);
        }

        /// <summary>Black overlay with horizontal slits: the view from inside a locker.</summary>
        static Texture2D MakeSlits()
        {
            const int W = 64, H = 256;
            var c = new TexCanvas(W, H, Color.clear, false);
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    float v = y / (float)H;
                    float open = 0f;
                    for (int k = 0; k < 6; k++)
                    {
                        float center = 0.36f + k * 0.055f;
                        float d = Mathf.Abs(v - center) * H;
                        open = Mathf.Max(open, Mathf.Clamp01((3.2f - d) / 1.6f));
                    }
                    float edge = Mathf.Clamp01(Mathf.Min(x - 6, W - 7 - x) / 6f);
                    open *= edge;
                    c.Px[y * W + x] = new Color(0.01f, 0.012f, 0.012f, 1f - open * 0.97f);
                }
            return c.ToTexture("Rounds_Slits", FilterMode.Bilinear, TextureWrapMode.Clamp, false);
        }

        static Texture2D MakeNotePaper()
        {
            const int W = 256, H = 320;
            var c = new TexCanvas(W, H, Color.clear, false);
            var rng = new System.Random(321);
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    float u = x / (float)W, v = y / (float)H;
                    Color col = C(200, 192, 160) * (0.86f + 0.16f * Noise.Fbm(u, v, 4, 4, 70));
                    float edge = Mathf.Min(Mathf.Min(x, W - 1 - x), Mathf.Min(y, H - 1 - y));
                    if (edge < 12) col *= 0.8f + 0.0166f * edge;
                    if (y % 22 == 0 && y > 20 && y < H - 30) col = Color.Lerp(col, C(130, 140, 170), 0.3f);
                    if (Mathf.Abs(x - W / 2) < 1) col *= 0.9f; // fold
                    col.a = 1f;
                    // torn top edge
                    float tear = 8f + 7f * Noise.Value(x * 0.12f, 0.5f, 4096, 71) + 3f * Noise.Hash(x, 1, 72);
                    if (y > H - tear) col.a = 0f;
                    c.Px[y * W + x] = col;
                }
            // coffee ring
            float rx = 190, ry = 60, rr = 26;
            for (int y = 20; y < 110; y++)
                for (int x = 150; x < 240; x++)
                {
                    float d = Mathf.Abs(Mathf.Sqrt((x - rx) * (x - rx) + (y - ry) * (y - ry)) - rr);
                    if (d < 2.5f) c.Blend(x, y, C(120, 84, 48), 0.35f * (1f - d / 2.5f));
                }
            DrawSplatter(c, R(rng, 30, 60), R(rng, 30, 60), 6f, BloodDark, rng, 9, false);
            return c.ToTexture("Rounds_NotePaper", FilterMode.Bilinear, TextureWrapMode.Clamp, false);
        }

        /// <summary>Spot light cookie: hot core, faint ring, smudges, black edges.</summary>
        static Texture2D MakeCookie()
        {
            const int S = 128;
            var c = new TexCanvas(S, S, Color.black, false);
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++)
                {
                    float u = (x + 0.5f) / S * 2f - 1f, v = (y + 0.5f) / S * 2f - 1f;
                    float r = Mathf.Sqrt(u * u + v * v);
                    float core = Mathf.Clamp01(1f - r / 0.95f);
                    float i = Mathf.Pow(core, 0.55f) * 0.85f + Mathf.Exp(-r * r * 18f) * 0.3f;
                    i += Mathf.Exp(-(r - 0.6f) * (r - 0.6f) * 160f) * 0.12f;
                    i *= 0.88f + 0.18f * Noise.Fbm(x / (float)S, y / (float)S, 4, 3, 81);
                    if (r > 0.94f) i = 0f;
                    i = Mathf.Clamp01(i);
                    c.Px[y * S + x] = new Color(i, i, i, i);
                }
            return c.ToTexture("Rounds_Cookie", FilterMode.Bilinear, TextureWrapMode.Clamp, false);
        }
    }
}
