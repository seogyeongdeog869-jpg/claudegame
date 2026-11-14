// =====================================================================
//  픽셀 아트 생성기 - 외부 이미지 없이 문자열 맵으로 모든 스프라이트를 만듭니다.
//  캐릭터 '얄밉이'(오리지널), 도구 아이콘, 폭탄, X-ray 뼈대, 방 배경
// =====================================================================
using System.Collections.Generic;
using UnityEngine;

namespace Ttajji
{
    public enum Expr { Smug, Hurt, Scared, Dazed, Dead, Cry }

    public static class PixelArt
    {
        public static readonly Color32 Clear = new Color32(0, 0, 0, 0);
        public static readonly Color32 OutlineCol = new Color32(26, 20, 30, 255);
        static readonly Color32 Dark = new Color32(30, 18, 24, 255);
        static readonly Color32 EyeW = new Color32(250, 250, 248, 255);
        static readonly Color32 MouthIn = new Color32(110, 20, 32, 255);
        static readonly Color32 Tongue = new Color32(235, 95, 115, 255);
        static readonly Color32 Tear = new Color32(120, 190, 255, 255);

        static Dictionary<char, Color32> pal;

        static void InitPal()
        {
            if (pal != null) return;
            pal = new Dictionary<char, Color32>
            {
                { 's', new Color32(242, 198, 160, 255) }, // 피부
                { 'S', new Color32(212, 158, 126, 255) }, // 피부 그림자
                { 'h', new Color32(58, 40, 30, 255) },    // 머리카락
                { 'H', new Color32(104, 74, 52, 255) },   // 머리 하이라이트
                { 'w', new Color32(232, 234, 242, 255) }, // 셔츠
                { 'W', new Color32(182, 188, 206, 255) }, // 셔츠 그림자
                { 't', new Color32(204, 32, 44, 255) },   // 넥타이
                { 'T', new Color32(140, 20, 30, 255) },   // 넥타이 그림자
                { 'p', new Color32(44, 54, 96, 255) },    // 바지
                { 'P', new Color32(30, 36, 66, 255) },    // 바지 그림자
                { 'k', new Color32(22, 22, 26, 255) },    // 검정
                { 'K', new Color32(84, 84, 98, 255) },    // 검정 하이라이트
                { 'b', new Color32(32, 26, 24, 255) },    // 벨트
                { 'g', new Color32(222, 182, 62, 255) },  // 금색
                { 'm', new Color32(168, 174, 186, 255) }, // 금속
                { 'M', new Color32(236, 240, 246, 255) }, // 금속 하이라이트
                { 'n', new Color32(132, 82, 42, 255) },   // 나무
                { 'N', new Color32(90, 56, 30, 255) },    // 나무 그림자
                { 'y', new Color32(255, 222, 70, 255) },  // 노랑
                { 'r', new Color32(222, 52, 30, 255) },   // 빨강
                { 'O', new Color32(255, 146, 34, 255) },  // 주황
                { 'c', new Color32(120, 220, 255, 255) }, // 하늘색
            };
        }

        // ---------------- 기본 유틸 ----------------
        public static Texture2D NewTex(int w, int h)
        {
            var t = new Texture2D(w, h, TextureFormat.RGBA32, false);
            t.filterMode = FilterMode.Point;
            t.wrapMode = TextureWrapMode.Clamp;
            return t;
        }

        public static Texture2D TexFrom(Color32[] px, int w, int h)
        {
            var t = NewTex(w, h);
            t.SetPixels32(px);
            t.Apply(false);
            return t;
        }

        public static Sprite ToSprite(Texture2D t)
        {
            return Sprite.Create(t, new Rect(0, 0, t.width, t.height), new Vector2(0.5f, 0.5f),
                                 Cfg.PPU, 0, SpriteMeshType.FullRect);
        }

        /// <summary>문자열 맵 → 픽셀 배열 (rows[0]이 맨 윗줄, 배열은 y=0이 아래)</summary>
        public static Color32[] FromMap(string[] rows, out int w, out int h)
        {
            InitPal();
            h = rows.Length;
            w = rows[0].Length;
            var px = new Color32[w * h];
            for (int r = 0; r < h; r++)
            {
                string row = rows[r];
                if (row.Length != w) Debug.LogWarning("[Ttajji] 픽셀맵 행 길이 불일치: " + r + " (" + row.Length + "/" + w + ")");
                int y = h - 1 - r;
                for (int x = 0; x < w; x++)
                {
                    char ch = x < row.Length ? row[x] : '.';
                    Color32 c;
                    if (ch == '.' || !pal.TryGetValue(ch, out c)) c = Clear;
                    px[y * w + x] = c;
                }
            }
            return px;
        }

        /// <summary>불투명 영역 바깥 1px에 외곽선</summary>
        public static void Outline(Color32[] px, int w, int h, Color32 col)
        {
            var src = (Color32[])px.Clone();
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    int i = y * w + x;
                    if (src[i].a != 0) continue;
                    bool near = (x > 0 && src[i - 1].a != 0) || (x < w - 1 && src[i + 1].a != 0) ||
                                (y > 0 && src[i - w].a != 0) || (y < h - 1 && src[i + w].a != 0);
                    if (near) px[i] = col;
                }
        }

        static void Set(Color32[] px, int w, int x, int y, Color32 c)
        {
            int h = px.Length / w;
            if (x < 0 || y < 0 || x >= w || y >= h) return;
            px[y * w + x] = c;
        }

        public static int Hash(int x, int y, int seed)
        {
            unchecked
            {
                int h = x * 73856093 ^ y * 19349663 ^ seed * 83492791;
                h ^= h >> 13;
                h *= 0x5bd1e995;
                h ^= h >> 15;
                return h & 0x7fffffff;
            }
        }

        // ---------------- 캐릭터: 얄밉이 ----------------
        // 머리 16x16 (얼굴은 표정 함수가 덧그림)
        static readonly string[] HeadMap =
        {
            "................",
            ".....hhhhhh.....",
            "...hhhhhhHHhh...",
            "..hhhhhhhhHHhh..",
            "..hhhsssssssSh..",
            "..hhssssssssSh..",
            "..hsssssssssSS..",
            ".ssssssssssssSS.",
            ".ssssssssssssSS.",
            ".ssssssssssssSS.",
            "..sssssssssssS..",
            "..sssssssssssS..",
            "...sssssssssS...",
            "....sssssssS....",
            ".....ssssss.....",
            "................",
        };

        static readonly string[] TorsoMap =
        {
            ".....ssss.....",
            ".....sssS.....",
            "..wwwWttWwww..",
            "..wwwwttwwwW..",
            "..wwwwttwwwW..",
            "..wwwwttwwwW..",
            "..wwwwttwwwW..",
            "..wwwttTtwwW..",
            "..wwwttTtwwW..",
            "..wwwttTtwwW..",
            "..wwwtTTtwwW..",
            "..wwwwTTwwwW..",
            "..wwwwwwwwwW..",
            "..wwwwwwwwwW..",
            "..wwwwwwwwwW..",
            "..wwwwwwwwwW..",
            "..bbbbggbbbb..",
            "..pppppppppP..",
            "..pppppppppP..",
            "..............",
        };

        static readonly string[] ArmMap =
        {
            "......",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".wwwW.",
            ".WWWW.",
            ".ssss.",
            ".ssss.",
            ".sssS.",
            "..sS..",
            "......",
        };

        static readonly string[] LegMap =
        {
            ".......",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".ppppP.",
            ".kkkkk.",
            ".kKkkk.",
            ".kkkkk.",
            ".......",
        };

        public static Color32[] Head(Expr e, bool afro, out int w, out int h)
        {
            var px = FromMap(HeadMap, out w, out h);
            InitPal();
            if (afro)
            {
                // 감전 후 뽀글머리
                var a1 = new Color32(24, 18, 14, 255);
                var a2 = new Color32(52, 40, 32, 255);
                for (int y = 8; y < h; y++)
                    for (int x = 0; x < w; x++)
                    {
                        float dx = (x + 0.5f - 8f) / 7f, dy = (y + 0.5f - 9.5f) / 5.6f;
                        if (dx * dx + dy * dy > 1f) continue;
                        if ((Hash(x, y, 3) & 7) == 0 && dx * dx + dy * dy > 0.8f) continue; // 삐죽삐죽
                        int i = y * w + x;
                        var c = px[i];
                        bool skin = c.a != 0 && (c.r > 180);
                        if (skin && y < 12) continue;
                        px[i] = (Hash(x, y, 7) & 3) == 0 ? a2 : a1;
                    }
            }
            DrawFace(px, w, e);
            Outline(px, w, h, OutlineCol);
            return px;
        }

        static void DrawFace(Color32[] px, int w, Expr e)
        {
            var S = pal['S'];
            Set(px, w, 7, 5, S); // 코
            switch (e)
            {
                case Expr.Smug: // 반쯤 감은 눈 + 비웃는 입꼬리
                    for (int x = 4; x <= 6; x++) Set(px, w, x, 8, Dark);
                    for (int x = 9; x <= 11; x++) Set(px, w, x, 8, Dark);
                    Set(px, w, 4, 7, EyeW); Set(px, w, 5, 7, EyeW); Set(px, w, 6, 7, Dark);
                    Set(px, w, 9, 7, EyeW); Set(px, w, 10, 7, EyeW); Set(px, w, 11, 7, Dark);
                    for (int x = 4; x <= 6; x++) Set(px, w, x, 9, Dark);
                    for (int x = 9; x <= 11; x++) Set(px, w, x, 10, Dark);
                    Set(px, w, 6, 3, Dark); Set(px, w, 7, 3, Dark); Set(px, w, 8, 3, Dark); Set(px, w, 9, 4, Dark);
                    break;
                case Expr.Hurt: // >_<
                    Set(px, w, 4, 8, Dark); Set(px, w, 5, 7, Dark); Set(px, w, 6, 7, Dark); Set(px, w, 4, 6, Dark);
                    Set(px, w, 11, 8, Dark); Set(px, w, 10, 7, Dark); Set(px, w, 9, 7, Dark); Set(px, w, 11, 6, Dark);
                    for (int x = 6; x <= 9; x++) { Set(px, w, x, 4, Dark); Set(px, w, x, 2, Dark); }
                    Set(px, w, 6, 3, Dark); Set(px, w, 9, 3, Dark);
                    Set(px, w, 7, 3, MouthIn); Set(px, w, 8, 3, MouthIn);
                    Set(px, w, 7, 4, EyeW); Set(px, w, 8, 4, EyeW);
                    break;
                case Expr.Scared:
                case Expr.Cry:
                    for (int y = 6; y <= 8; y++)
                        for (int x = 4; x <= 6; x++) { Set(px, w, x, y, EyeW); Set(px, w, x + 5, y, EyeW); }
                    Set(px, w, 5, 7, Dark); Set(px, w, 10, 7, Dark);
                    Set(px, w, 4, 10, Dark); Set(px, w, 5, 10, Dark); Set(px, w, 6, 9, Dark);
                    Set(px, w, 11, 10, Dark); Set(px, w, 10, 10, Dark); Set(px, w, 9, 9, Dark);
                    Set(px, w, 6, 3, Dark); Set(px, w, 7, 4, Dark); Set(px, w, 8, 3, Dark); Set(px, w, 9, 4, Dark);
                    if (e == Expr.Cry)
                    {
                        Set(px, w, 4, 5, Tear); Set(px, w, 4, 4, Tear); Set(px, w, 3, 3, Tear);
                        Set(px, w, 11, 5, Tear); Set(px, w, 11, 4, Tear); Set(px, w, 12, 3, Tear);
                    }
                    break;
                case Expr.Dazed: // 동그란 멍한 눈
                    for (int x = 4; x <= 6; x++) { Set(px, w, x, 6, Dark); Set(px, w, x, 8, Dark); Set(px, w, x + 5, 6, Dark); Set(px, w, x + 5, 8, Dark); }
                    Set(px, w, 4, 7, Dark); Set(px, w, 6, 7, Dark); Set(px, w, 9, 7, Dark); Set(px, w, 11, 7, Dark);
                    Set(px, w, 5, 7, EyeW); Set(px, w, 10, 7, EyeW);
                    Set(px, w, 6, 3, Dark); Set(px, w, 9, 3, Dark); Set(px, w, 7, 2, Dark); Set(px, w, 8, 2, Dark);
                    Set(px, w, 7, 4, Dark); Set(px, w, 8, 4, Dark); Set(px, w, 7, 3, MouthIn); Set(px, w, 8, 3, MouthIn);
                    break;
                case Expr.Dead: // X_X + 혀
                    int[] xs = { 4, 9 };
                    foreach (int ox in xs)
                    {
                        Set(px, w, ox, 6, Dark); Set(px, w, ox + 2, 6, Dark); Set(px, w, ox + 1, 7, Dark);
                        Set(px, w, ox, 8, Dark); Set(px, w, ox + 2, 8, Dark);
                    }
                    for (int x = 6; x <= 9; x++) Set(px, w, x, 3, Dark);
                    Set(px, w, 8, 2, Tongue); Set(px, w, 9, 2, Tongue); Set(px, w, 8, 1, Tongue);
                    break;
            }
        }

        public static Color32[] Torso(out int w, out int h)
        {
            var px = FromMap(TorsoMap, out w, out h);
            Outline(px, w, h, OutlineCol);
            return px;
        }

        public static Color32[] Arm(bool mirror, out int w, out int h)
        {
            var px = FromMap(ArmMap, out w, out h);
            if (mirror) Mirror(px, w, h);
            Outline(px, w, h, OutlineCol);
            return px;
        }

        public static Color32[] Leg(bool mirror, out int w, out int h)
        {
            var px = FromMap(LegMap, out w, out h);
            if (mirror) Mirror(px, w, h);
            Outline(px, w, h, OutlineCol);
            return px;
        }

        static void Mirror(Color32[] px, int w, int h)
        {
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w / 2; x++)
                {
                    int a = y * w + x, b = y * w + (w - 1 - x);
                    var t = px[a]; px[a] = px[b]; px[b] = t;
                }
        }

        // ---------------- X-ray 뼈대 (감전 연출) ----------------
        public static Color32[] Xray(PartKind k, Color32[] basePx, int w, int h)
        {
            var bg = new Color32(40, 72, 150, 255);
            var bone = new Color32(222, 236, 255, 255);
            var hole = new Color32(16, 26, 70, 255);
            var px = new Color32[w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    int i = y * w + x;
                    if (basePx[i].a == 0) { px[i] = Clear; continue; }
                    Color32 c = bg;
                    switch (k)
                    {
                        case PartKind.Head:
                            {
                                float dx = (x + 0.5f - 8f) / 5.2f, dy = (y + 0.5f - 8f) / 6.2f;
                                if (dx * dx + dy * dy <= 1f) c = bone;
                                if (y >= 6 && y <= 8 && ((x >= 4 && x <= 6) || (x >= 9 && x <= 11))) c = hole;
                                if ((x == 7 || x == 8) && (y == 4 || y == 5)) c = hole;
                                if (y == 2 && x >= 5 && x <= 10 && (x & 1) == 1) c = hole;
                                break;
                            }
                        case PartKind.Torso:
                            if (x == 6 || x == 7) { if (y >= 2 && y <= 18) c = bone; }
                            else if (x >= 3 && x <= 10 && (y == 8 || y == 10 || y == 12 || y == 14)) c = bone;
                            if (y == 16 && x >= 2 && x <= 11) c = bone;
                            if (y >= 1 && y <= 3 && x >= 3 && x <= 10 && (y == 3 || x == 3 || x == 10)) c = bone;
                            break;
                        case PartKind.ArmL:
                        case PartKind.ArmR:
                            if ((x == 2 || x == 3) && y >= 5 && y <= 16) c = bone;
                            if (y >= 1 && y <= 4 && ((x + y) & 1) == 0) c = bone;
                            break;
                        default:
                            if ((x == 2 || x == 3) && y >= 4 && y <= 18) c = bone;
                            if (y >= 1 && y <= 2 && x >= 1 && x <= 5 && (x & 1) == 1) c = bone;
                            break;
                    }
                    px[i] = c;
                }
            return px;
        }

        // ---------------- 도구 아이콘 (12x12) ----------------
        static readonly string[][] IconMaps =
        {
            new[] { // 주먹
                "............",
                "............",
                "...ss.ss....",
                "..sssssss...",
                "..sssssssss.",
                "..sSsSsSsss.",
                "..sssssssss.",
                "..ssssssss..",
                "...ssssss...",
                "....wwww....",
                "....wwww....",
                "............" },
            new[] { // 망치
                "............",
                ".mmmmmmmM...",
                ".mmmmmmmmM..",
                ".mmmmmmmM...",
                "....nn......",
                "....nn......",
                "....nn......",
                "....nn......",
                "....nn......",
                "....nn......",
                "....NN......",
                "............" },
            new[] { // 칼
                "............",
                "..........M.",
                ".........mM.",
                "........mm..",
                ".......mm...",
                "......mm....",
                "..g..mm.....",
                "...gmm......",
                "...kg.......",
                "..kk........",
                ".kk.........",
                "............" },
            new[] { // 권총
                "............",
                "............",
                ".mmmmmmmmmm.",
                ".mmmmmmmmMm.",
                ".kkkkkkk....",
                ".kkkkkk.....",
                ".kk..k......",
                ".kk.........",
                ".kkk........",
                ".kkk........",
                "............",
                "............" },
            new[] { // 폭탄
                "........y...",
                ".......yny..",
                "......n.y...",
                ".....n......",
                "...kkkk.....",
                "..kkkkkk....",
                ".kKkkkkkk...",
                ".kKkkkkkk...",
                ".kkkkkkkk...",
                "..kkkkkk....",
                "...kkkk.....",
                "............" },
            new[] { // 화염
                "............",
                ".....r......",
                "....rr......",
                "....rOr..r..",
                "...rOOr.rr..",
                "...rOyOrrr..",
                "..rOyyOOr...",
                "..rOyyyOOr..",
                "..rOyyyyOr..",
                "..rOOyyOOr..",
                "...rOOOOr...",
                "............" },
            new[] { // 전기
                "............",
                "......yy....",
                ".....yy.....",
                "....yy......",
                "...yyyyyy...",
                "......yy....",
                ".....yy.....",
                "....yy......",
                "...yy.......",
                "...y........",
                "............",
                "............" },
            new[] { // 잡기
                "............",
                "...s.s.s....",
                "...s.s.s.s..",
                "...s.s.s.s..",
                "...sssssss..",
                ".s.sssssss..",
                ".ssssssss...",
                "..sssssss...",
                "...sssss....",
                "....wwww....",
                "....wwww....",
                "............" },
        };

        static readonly string[] CrossMap =
        {
            "....r....",
            "....r....",
            ".........",
            ".........",
            "rr..y..rr",
            ".........",
            ".........",
            "....r....",
            "....r....",
        };

        public static Color32[] Icon(int idx, out int w, out int h)
        {
            var px = FromMap(IconMaps[idx], out w, out h);
            Outline(px, w, h, OutlineCol);
            return px;
        }

        public static Color32[] Crosshair(out int w, out int h)
        {
            return FromMap(CrossMap, out w, out h);
        }

        static readonly string[] BombMap =
        {
            ".......y.",
            "......n..",
            "...kkn...",
            "..kkkkk..",
            ".kKkkkkk.",
            ".kKkkkkk.",
            ".kkkkkkk.",
            "..kkkkk..",
            "...kkk...",
        };

        public static Color32[] Bomb(out int w, out int h)
        {
            return FromMap(BombMap, out w, out h);
        }

        // ---------------- 방 배경 (혈흔이 그려질 캔버스) ----------------
        public static Color32[] Room(int W, int H, out int floorRow)
        {
            var px = new Color32[W * H];
            floorRow = Mathf.FloorToInt(Cfg.FloorY * Cfg.PPU + H * 0.5f);
            int lampX = W / 2;
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    int n = Hash(x, y, 11) % 9 - 4;
                    float r, g, b;
                    if (y < floorRow)
                    {
                        int band = floorRow - 1 - y;
                        int plank = band / 6;
                        bool seam = band % 6 == 5 || (x + plank * 23) % 44 == 0;
                        r = 64; g = 48; b = 40;
                        if (seam) { r = 40; g = 30; b = 26; }
                        float f = 0.55f + 0.45f * (y / (float)floorRow);
                        r *= f; g *= f; b *= f;
                    }
                    else if (y < floorRow + 3)
                    {
                        bool edge = y == floorRow + 2;
                        r = edge ? 70 : 34; g = edge ? 64 : 30; b = edge ? 74 : 38;
                    }
                    else
                    {
                        int wy = y - (floorRow + 3);
                        int row = wy / 7;
                        int off = (row % 2) * 9;
                        bool mortar = wy % 7 == 6 || (x + off) % 18 == 17;
                        r = mortar ? 38 : 62; g = mortar ? 40 : 66; b = mortar ? 50 : 82;
                        // 전등 빛
                        float dx = (x - lampX) / 90f;
                        float dy = (H - y) / 160f;
                        float light = 0.75f + 0.45f * Mathf.Exp(-dx * dx) * Mathf.Clamp01(1.1f - dy);
                        r *= light; g *= light; b *= light;
                    }
                    // 비네팅
                    float vx = (x - W * 0.5f) / (W * 0.5f);
                    float vig = 1f - 0.35f * vx * vx;
                    r = r * vig + n; g = g * vig + n; b = b * vig + n;
                    px[y * W + x] = new Color32((byte)Mathf.Clamp(r, 0, 255), (byte)Mathf.Clamp(g, 0, 255), (byte)Mathf.Clamp(b, 0, 255), 255);
                }

            // 천장 전등
            int top = H - Cfg.Margin - 1;
            for (int y = top - 8; y <= top; y++) Set(px, W, lampX, y, new Color32(20, 20, 24, 255));
            for (int x = lampX - 5; x <= lampX + 5; x++)
            {
                Set(px, W, x, top - 9, new Color32(30, 30, 36, 255));
                if (x > lampX - 5 && x < lampX + 5) Set(px, W, x, top - 10, new Color32(46, 46, 54, 255));
            }
            for (int x = lampX - 2; x <= lampX + 2; x++) Set(px, W, x, top - 11, new Color32(255, 240, 180, 255));

            // 오른쪽 벽: 과녁 포스터
            int tx = (int)(W * 0.80f), ty = floorRow + 62;
            for (int y = -13; y <= 13; y++)
                for (int x = -11; x <= 11; x++)
                {
                    bool frame = Mathf.Abs(x) == 11 || Mathf.Abs(y) == 13;
                    Color32 c = frame ? new Color32(30, 26, 22, 255) : new Color32(214, 204, 180, 255);
                    float d = Mathf.Sqrt(x * x + y * y);
                    if (!frame && d < 9.5f) c = ((int)(d / 2f) % 2 == 0) ? new Color32(196, 40, 40, 255) : new Color32(236, 228, 210, 255);
                    Set(px, W, tx + x, ty + y, c);
                }

            // 왼쪽 벽: 시계
            int cx = (int)(W * 0.20f), cy = floorRow + 74;
            for (int y = -7; y <= 7; y++)
                for (int x = -7; x <= 7; x++)
                {
                    float d = Mathf.Sqrt(x * x + y * y);
                    if (d > 7.2f) continue;
                    Color32 c = d > 6.1f ? new Color32(28, 24, 26, 255) : new Color32(226, 222, 210, 255);
                    Set(px, W, cx + x, cy + y, c);
                }
            for (int i = 0; i <= 4; i++) Set(px, W, cx, cy + i, Dark);
            for (int i = 0; i <= 3; i++) Set(px, W, cx + i, cy - i / 2, Dark);
            return px;
        }
    }
}
