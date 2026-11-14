// =====================================================================
//  고어 이펙트 엔진 - 픽셀 파티클(피/안개/뼛조각/이빨/불/연기/불꽃/재/탄피),
//  벽·바닥 혈흔 캔버스(흘러내림 포함), 폭발, 번개, 타격 별, 살점 조각
// =====================================================================
using System.Collections.Generic;
using UnityEngine;

namespace Ttajji
{
    public class GoreFX : MonoBehaviour
    {
        public static GoreFX I;
        public static bool Mild;   // 순한맛 모드 (피 → 솜/컨페티)

        public static readonly Color32 BoneCol = new Color32(236, 228, 206, 255);
        public static readonly Color32 ToothCol = new Color32(252, 252, 244, 255);

        const int CW = Cfg.CanvasW, CH = Cfg.CanvasH;
        const byte T_BLOOD = 0, T_MIST = 1, T_BIT = 2, T_FIRE = 3, T_SMOKE = 4, T_SPARK = 5,
                   T_ASH = 6, T_DRIP = 7, T_CASING = 8, T_EMBER = 9;

        Color32[] roomBase, room, ov;
        Texture2D roomTex, ovTex;
        bool roomDirty;

        struct P
        {
            public Vector2 p, v;
            public float life, max;
            public byte type, size;
            public Color32 c;
            public bool stain;
            public int lx, ly;
        }
        readonly P[] ps = new P[6000];
        int pc;

        struct Boom { public Vector2 c; public float t, r; }
        struct StarFx { public Vector2 c; public float t, life, size; public Color32 col; }
        struct Trail { public Vector2 a, b; public float t; }
        readonly List<Boom> booms = new List<Boom>();
        readonly List<StarFx> stars = new List<StarFx>();
        readonly List<Trail> trails = new List<Trail>();
        readonly List<Vector2> bolts = new List<Vector2>();
        readonly List<GameObject> gibs = new List<GameObject>();

        Color32[] curPx; int curW, curH; Vector2 curPos; bool curOn; int curDY;

        static readonly Color32[] BloodPal =
        {
            new Color32(196, 16, 22, 255), new Color32(160, 10, 16, 255),
            new Color32(222, 32, 32, 255), new Color32(132, 6, 12, 255)
        };
        static readonly Color32[] ConfettiPal =
        {
            new Color32(255, 96, 128, 255), new Color32(255, 214, 64, 255), new Color32(96, 204, 255, 255),
            new Color32(140, 240, 120, 255), new Color32(246, 242, 236, 255), new Color32(204, 128, 255, 255)
        };

        // ---------------- 초기화 ----------------
        public void Setup()
        {
            I = this;
            int floorRow;
            roomBase = PixelArt.Room(CW, CH, out floorRow);
            room = (Color32[])roomBase.Clone();
            roomTex = PixelArt.TexFrom(room, CW, CH);
            var rg = new GameObject("Room");
            var rsr = rg.AddComponent<SpriteRenderer>();
            rsr.sprite = PixelArt.ToSprite(roomTex);
            rsr.sortingOrder = -100;

            ov = new Color32[CW * CH];
            ovTex = PixelArt.TexFrom(ov, CW, CH);
            var og = new GameObject("FX");
            var osr = og.AddComponent<SpriteRenderer>();
            osr.sprite = PixelArt.ToSprite(ovTex);
            osr.sortingOrder = 100;
        }

        public static int CX(float wx) { return Mathf.FloorToInt(wx * Cfg.PPU + CW * 0.5f); }
        public static int CY(float wy) { return Mathf.FloorToInt(wy * Cfg.PPU + CH * 0.5f); }
        public static Vector2 CanvasToWorld(int x, int y)
        {
            return new Vector2((x + 0.5f - CW * 0.5f) / Cfg.PPU, (y + 0.5f - CH * 0.5f) / Cfg.PPU);
        }

        public static Color32 BloodCol()
        {
            return Mild ? ConfettiPal[Random.Range(0, ConfettiPal.Length)] : BloodPal[Random.Range(0, BloodPal.Length)];
        }

        /// <summary>상처 단계별 색 (BodyPart.Compose에서 사용)</summary>
        public static Color32 Wound(int l, Color32 b, int n)
        {
            if (Mild)
            {
                switch (l)
                {
                    case 1: return Color32.Lerp(b, new Color32(150, 140, 220, 255), 0.3f);
                    case 2: return Color32.Lerp(b, new Color32(120, 110, 200, 255), 0.5f);
                    case 3: return n == 0 ? new Color32(255, 214, 90, 255) : (n == 1 ? new Color32(255, 150, 190, 255) : b);
                    case 4: return n < 2 ? new Color32(246, 242, 232, 255) : new Color32(226, 220, 210, 255);
                    case 5: return new Color32(210, 200, 190, 255);
                    default: return new Color32(120, 110, 120, 255);
                }
            }
            switch (l)
            {
                case 1: return Color32.Lerp(b, new Color32(140, 70, 120, 255), 0.45f);
                case 2: return Color32.Lerp(b, new Color32(95, 40, 90, 255), 0.7f);
                case 3:
                    return n == 0 ? new Color32(215, 25, 30, 255) : n == 1 ? new Color32(185, 15, 22, 255) :
                           n == 2 ? new Color32(160, 10, 18, 255) : new Color32(200, 20, 26, 255);
                case 4:
                    return n < 2 ? new Color32(115, 6, 14, 255) : n == 2 ? new Color32(165, 40, 50, 255) : new Color32(95, 0, 8, 255);
                case 5:
                    return n == 0 ? BoneCol : n == 1 ? new Color32(225, 215, 190, 255) :
                           n == 2 ? new Color32(140, 10, 20, 255) : new Color32(175, 50, 60, 255);
                default: return new Color32(35, 0, 4, 255);
            }
        }

        // ---------------- 파티클 생성 API ----------------
        void Add(Vector2 p, Vector2 v, float life, byte type, Color32 c, byte size, bool stain)
        {
            if (pc >= ps.Length) return;
            var q = new P();
            q.p = p; q.v = v; q.life = life; q.max = life; q.type = type; q.c = c; q.size = size; q.stain = stain;
            q.lx = int.MinValue; q.ly = int.MinValue;
            ps[pc++] = q;
        }

        public void Blood(Vector2 pos, Vector2 baseVel, float spread, int n)
        {
            for (int i = 0; i < n; i++)
            {
                Vector2 v = baseVel + Random.insideUnitCircle * spread + Vector2.up * Random.Range(0f, spread * 0.6f);
                bool st = Random.value < 0.35f;
                Add(pos, v, st ? Random.Range(0.15f, 0.7f) : 3f, T_BLOOD, BloodCol(), (byte)(Random.value < 0.25f ? 2 : 1), st);
            }
        }

        public void Stream(Vector2 pos, Vector2 vel, float spreadDeg, int n)
        {
            for (int i = 0; i < n; i++)
            {
                Vector2 v = Quaternion.Euler(0, 0, Random.Range(-spreadDeg, spreadDeg)) * vel * Random.Range(0.8f, 1.15f);
                Add(pos + Random.insideUnitCircle * 0.03f, v, 3f, T_BLOOD, BloodCol(), (byte)(Random.value < 0.3f ? 2 : 1), false);
            }
        }

        /// <summary>뒤쪽 벽에 흩뿌려지는 피 (공중에서 수명이 끝나면 벽에 찍힘)</summary>
        public void BackSpray(Vector2 pos, int n)
        {
            for (int i = 0; i < n; i++)
            {
                Vector2 v = Random.insideUnitCircle * Random.Range(1.5f, 7f);
                Add(pos, v, Random.Range(0.04f, 0.35f), T_BLOOD, BloodCol(), (byte)(Random.value < 0.3f ? 2 : 1), true);
            }
        }

        public void Mist(Vector2 pos, int n)
        {
            for (int i = 0; i < n; i++)
            {
                var c = BloodCol();
                if (!Mild) c = new Color32((byte)Mathf.Min(255, c.r + 30), c.g, c.b, 150);
                Add(pos, Random.insideUnitCircle * Random.Range(1f, 4f), Random.Range(0.2f, 0.6f), T_MIST, c, 2, false);
            }
        }

        public void Drop(Vector2 pos)
        {
            Add(pos, new Vector2(Random.Range(-0.3f, 0.3f), -0.5f), 3f, T_BLOOD, BloodCol(), 1, false);
        }

        public void Bits(Vector2 pos, int n, Color32 c, float speed)
        {
            if (Mild) c = new Color32(246, 242, 232, 255);
            for (int i = 0; i < n; i++)
            {
                Vector2 v = Random.insideUnitCircle * speed + Vector2.up * speed * 0.6f;
                Add(pos, v, Random.Range(2.5f, 4f), T_BIT, c, (byte)(Random.value < 0.4f ? 2 : 1), true);
            }
        }

        public void Fire(Vector2 pos, int n, float spread)
        {
            for (int i = 0; i < n; i++)
            {
                Vector2 v = Random.insideUnitCircle * spread + Vector2.up * Random.Range(1f, 3f);
                Add(pos + Random.insideUnitCircle * 0.1f, v, Random.Range(0.3f, 0.7f), T_FIRE, new Color32(255, 220, 120, 255),
                    (byte)(Random.value < 0.5f ? 2 : 1), false);
            }
        }

        public void Smoke(Vector2 pos, int n)
        {
            for (int i = 0; i < n; i++)
                Add(pos + Random.insideUnitCircle * 0.2f, new Vector2(Random.Range(-0.4f, 0.4f), Random.Range(0.4f, 1.2f)),
                    Random.Range(1f, 2.2f), T_SMOKE, new Color32(70, 70, 76, 170), 2, false);
        }

        public void Sparks(Vector2 pos, int n, Color32 c)
        {
            for (int i = 0; i < n; i++)
                Add(pos, Random.insideUnitCircle * Random.Range(2f, 8f), Random.Range(0.12f, 0.4f), T_SPARK, c, 1, false);
        }

        public void Embers(Vector2 pos, int n)
        {
            for (int i = 0; i < n; i++)
                Add(pos + Random.insideUnitCircle * 0.3f, Random.insideUnitCircle * 3f + Vector2.up * 1.5f,
                    Random.Range(0.5f, 1.3f), T_EMBER, new Color32(255, 140, 40, 255), 1, false);
        }

        public void Ash(Vector2 pos, int n)
        {
            for (int i = 0; i < n; i++)
            {
                byte g = (byte)Random.Range(30, 90);
                Add(pos, Random.insideUnitCircle * 1.2f + Vector2.up * 0.3f, Random.Range(1.5f, 3.5f), T_ASH,
                    new Color32(g, g, g, 255), 1, true);
            }
        }

        public void Casing(Vector2 pos)
        {
            Add(pos, new Vector2(Random.Range(1.5f, 3f), Random.Range(3f, 5f)), 2.5f, T_CASING,
                new Color32(230, 180, 60, 255), 1, true);
        }

        public void Explosion(Vector2 pos, float r)
        {
            var b = new Boom();
            b.c = pos; b.r = r;
            booms.Add(b);
            Fire(pos, 80, 5f);
            Smoke(pos, 30);
            Embers(pos, 40);
            Sparks(pos, 30, new Color32(255, 240, 160, 255));
            Star(pos, 26f, new Color32(255, 255, 220, 255), 0.15f);
        }

        public void Bolt(Vector2 a, Vector2 b) { bolts.Add(a); bolts.Add(b); }

        public void SlashTrail(Vector2 a, Vector2 b)
        {
            var t = new Trail();
            t.a = a; t.b = b;
            trails.Add(t);
        }

        public void Star(Vector2 pos, float size, Color32 col, float life)
        {
            var s = new StarFx();
            s.c = pos; s.size = size; s.col = col; s.life = life;
            stars.Add(s);
        }

        public void SetCursor(Color32[] px, int w, int h, Vector2 pos, bool on, int dy)
        {
            curPx = px; curW = w; curH = h; curPos = pos; curOn = on; curDY = dy;
        }

        // ---------------- 방 캔버스 (영구 혈흔) ----------------
        static bool IsBlood(Color32 c) { return c.r > 90 && c.g < 50 && c.b < 50; }

        void Plot(int x, int y, Color32 c, bool blood)
        {
            if (x < 0 || y < 0 || x >= CW || y >= CH) return;
            int i = y * CW + x;
            var cur = room[i];
            if (blood && !Mild && IsBlood(cur))
                room[i] = new Color32((byte)Mathf.Max(70, cur.r - 18), (byte)(cur.g * 0.8f), (byte)(cur.b * 0.8f), 255);
            else
                room[i] = c;
            roomDirty = true;
        }

        public void StampBlood(Vector2 w, float rPx, bool drips)
        {
            int cx = CX(w.x), cy = CY(w.y);
            bool floor = w.y <= Cfg.FloorY;
            int R = Mathf.CeilToInt(rPx);
            for (int dy = -R; dy <= R; dy++)
                for (int dx = -R; dx <= R; dx++)
                {
                    float ey = floor ? dy * 2.2f : dy;
                    float d = Mathf.Sqrt(dx * dx + ey * ey);
                    if (d > rPx * (0.75f + Random.value * 0.35f)) continue;
                    Plot(cx + dx, cy + dy, BloodCol(), true);
                }
            int sat = (int)(rPx * 1.5f);
            for (int i = 0; i < sat; i++)
            {
                float a = Random.value * Mathf.PI * 2f, d = rPx * Random.Range(1f, 2.2f);
                Plot(cx + Mathf.RoundToInt(Mathf.Cos(a) * d), cy + Mathf.RoundToInt(Mathf.Sin(a) * d * (floor ? 0.45f : 1f)), BloodCol(), true);
            }
            if (drips && !floor && !Mild && rPx >= 1.5f)
            {
                int nd = Random.Range(1, 3 + (int)(rPx * 0.5f));
                for (int i = 0; i < nd; i++) SpawnDrip(CanvasToWorld(cx + Random.Range(-R, R + 1), cy - Random.Range(0, R)));
            }
        }

        void SpawnDrip(Vector2 pos)
        {
            Add(pos, new Vector2(0f, -Random.Range(0.25f, 0.7f)), Random.Range(0.8f, 3.2f), T_DRIP,
                BloodPal[Random.Range(0, BloodPal.Length)], 1, false);
        }

        void StampSmall(Vector2 p, Color32 c, int size, bool blood)
        {
            int x = CX(p.x), y = CY(p.y);
            Plot(x, y, c, blood);
            if (size > 1) { Plot(x + 1, y, c, blood); Plot(x, y + 1, c, blood); }
        }

        void StampWall(Vector2 p, Color32 c, int size)
        {
            if (p.y <= Cfg.FloorY) { StampFloor(p.x, c, size); return; }
            StampSmall(p, c, size, true);
            if (size > 1 && !Mild && Random.value < 0.08f) SpawnDrip(p);
        }

        void StampFloor(float x, Color32 c, int size)
        {
            float y = Cfg.FloorY - Random.Range(0.02f, 0.9f);
            int cx = CX(x), cy = CY(y);
            Plot(cx, cy, c, true);
            Plot(cx + 1, cy, c, true);
            if (size > 1) { Plot(cx - 1, cy, c, true); Plot(cx + 2, cy, c, true); Plot(cx, cy - 1, c, true); }
        }

        public void StampScorch(Vector2 w, float rPx)
        {
            int cx = CX(w.x), cy = CY(w.y);
            int R = Mathf.CeilToInt(rPx);
            for (int dy = -R; dy <= R; dy++)
                for (int dx = -R; dx <= R; dx++)
                {
                    int x = cx + dx, y = cy + dy;
                    if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
                    float d = Mathf.Sqrt(dx * dx + dy * dy) / rPx + (Random.value - 0.5f) * 0.3f;
                    if (d > 1f) continue;
                    float f = 0.25f + 0.75f * d;
                    int i = y * CW + x;
                    var c = room[i];
                    room[i] = new Color32((byte)(c.r * f), (byte)(c.g * f), (byte)(c.b * f), 255);
                }
            roomDirty = true;
        }

        public void BulletHole(Vector2 w)
        {
            int x = CX(w.x), y = CY(w.y);
            var dark = new Color32(18, 16, 20, 255);
            var rim = new Color32(110, 110, 120, 255);
            Plot(x, y, dark, false);
            if (Random.value < 0.5f) Plot(x + 1, y, dark, false);
            Plot(x - 1, y + 1, rim, false);
            Plot(x + 1, y - 1, rim, false);
            Smoke(w, 2);
        }

        // ---------------- 살점 조각 ----------------
        public void SpawnGibs(BodyPart p, Vector2 dir, float power)
        {
            var px = p.Composed();
            int w = p.w, h = p.h;
            const int bs = 3;
            Vector2 baseV = p.rb != null ? p.rb.Vel() : Vector2.zero;
            for (int by = 0; by < h; by += bs)
                for (int bx = 0; bx < w; bx += bs)
                {
                    var arr = new Color32[bs * bs];
                    int cnt = 0;
                    for (int y = 0; y < bs; y++)
                        for (int x = 0; x < bs; x++)
                        {
                            int sx = bx + x, sy = by + y;
                            if (sx >= w || sy >= h) continue;
                            var c = px[sy * w + sx];
                            if (c.a == 0) continue;
                            cnt++;
                            if (Random.value < 0.35f)
                                c = Mild ? new Color32(246, 242, 232, 255) : (Random.value < 0.5f ? new Color32(150, 20, 30, 255) : new Color32(200, 90, 100, 255));
                            arr[y * bs + x] = c;
                        }
                    if (cnt < 3) continue;
                    var go = new GameObject("Gib");
                    go.transform.position = p.PxToWorld(bx + bs * 0.5f, by + bs * 0.5f);
                    go.transform.rotation = p.transform.rotation;
                    var sr = go.AddComponent<SpriteRenderer>();
                    sr.sprite = PixelArt.ToSprite(PixelArt.TexFrom(arr, bs, bs));
                    sr.sortingOrder = 15;
                    var rb = go.AddComponent<Rigidbody2D>();
                    rb.mass = 0.05f;
                    rb.interpolation = RigidbodyInterpolation2D.Interpolate;
                    rb.SetVel(baseV + dir.normalized * power * Random.Range(0.3f, 1f) + Random.insideUnitCircle * power);
                    rb.angularVelocity = Random.Range(-720f, 720f);
                    var col = go.AddComponent<BoxCollider2D>();
                    col.size = new Vector2(bs * 0.8f / Cfg.PPU, bs * 0.8f / Cfg.PPU);
                    var g = go.AddComponent<Gib>();
                    g.bleed = Mild ? 0f : Random.Range(1f, 3f);
                    gibs.Add(go);
                }
            while (gibs.Count > 260)
            {
                if (gibs[0] != null) Destroy(gibs[0]);
                gibs.RemoveAt(0);
            }
        }

        public void Clean()
        {
            System.Array.Copy(roomBase, room, room.Length);
            roomDirty = true;
            foreach (var g in gibs) if (g != null) Destroy(g);
            gibs.Clear();
            pc = 0;
        }

        // ---------------- 갱신 & 그리기 ----------------
        void LateUpdate()
        {
            float dt = Time.deltaTime;
            UpdateParticles(dt);
            System.Array.Clear(ov, 0, ov.Length);
            DrawBooms(dt);
            DrawParticles();
            DrawTrails(Time.unscaledDeltaTime);
            DrawBolts();
            DrawStars(dt);
            DrawCursor();
            ovTex.SetPixels32(ov);
            ovTex.Apply(false);
            if (roomDirty)
            {
                roomTex.SetPixels32(room);
                roomTex.Apply(false);
                roomDirty = false;
            }
        }

        void UpdateParticles(float dt)
        {
            float floor = Cfg.FloorY;
            int i = 0;
            while (i < pc)
            {
                P p = ps[i];
                bool kill = false;
                p.life -= dt;
                switch (p.type)
                {
                    case T_BLOOD:
                        p.v.y -= 28f * dt;
                        p.v *= 1f - 0.6f * dt;
                        p.p += p.v * dt;
                        if (p.p.y <= floor) { StampFloor(p.p.x, p.c, p.size); kill = true; }
                        else if (p.p.x < -Cfg.WallX || p.p.x > Cfg.WallX) { StampSmall(p.p, p.c, p.size, true); kill = true; }
                        else if (p.life <= 0f) { if (p.stain) StampWall(p.p, p.c, p.size); kill = true; }
                        break;
                    case T_MIST:
                        p.v.y -= 4f * dt;
                        p.v *= 1f - 2.5f * dt;
                        p.p += p.v * dt;
                        kill = p.life <= 0f;
                        break;
                    case T_BIT:
                    case T_CASING:
                        p.v.y -= 30f * dt;
                        p.p += p.v * dt;
                        if (p.p.y <= floor - 0.05f)
                        {
                            p.p.y = floor - 0.05f;
                            p.v.y = -p.v.y * 0.4f;
                            p.v.x *= 0.7f;
                        }
                        if (p.p.x < -Cfg.WallX || p.p.x > Cfg.WallX) p.v.x = -p.v.x * 0.5f;
                        if (p.life <= 0f)
                        {
                            if (p.stain)
                            {
                                Vector2 q = p.p;
                                q.y = Mathf.Min(q.y, floor - Random.Range(0.02f, 0.5f));
                                StampSmall(q, p.c, 1, false);
                            }
                            kill = true;
                        }
                        break;
                    case T_FIRE:
                        p.v.y += 6f * dt;
                        p.v *= 1f - 2f * dt;
                        p.p += p.v * dt;
                        if (p.life <= 0f)
                        {
                            if (Random.value < 0.2f) Smoke(p.p, 1);
                            kill = true;
                        }
                        break;
                    case T_SMOKE:
                        p.v.y += 0.8f * dt;
                        p.v.x += Random.Range(-1f, 1f) * dt;
                        p.p += p.v * dt;
                        kill = p.life <= 0f;
                        break;
                    case T_SPARK:
                        p.v.y -= 20f * dt;
                        p.p += p.v * dt;
                        kill = p.life <= 0f || p.p.y < floor;
                        break;
                    case T_EMBER:
                        p.v.y += 1f * dt;
                        p.v *= 1f - 1.5f * dt;
                        p.p += p.v * dt;
                        kill = p.life <= 0f;
                        break;
                    case T_ASH:
                        p.v.y -= 3f * dt;
                        p.v.x += Random.Range(-2f, 2f) * dt;
                        p.p += p.v * dt;
                        if (p.p.y <= floor)
                        {
                            StampSmall(new Vector2(p.p.x, floor - Random.Range(0.02f, 0.6f)), p.c, 1, false);
                            kill = true;
                        }
                        else kill = p.life <= 0f;
                        break;
                    case T_DRIP:
                        p.p += p.v * dt;
                        {
                            int x = CX(p.p.x), y = CY(p.p.y);
                            if (x != p.lx || y != p.ly)
                            {
                                Plot(x, y, new Color32((byte)(p.c.r * 0.85f), p.c.g, p.c.b, 255), false);
                                p.lx = x; p.ly = y;
                            }
                        }
                        if (p.p.y <= floor) kill = true;
                        else if (p.life <= 0f)
                        {
                            StampSmall(p.p, p.c, 2, true);
                            kill = true;
                        }
                        break;
                    default:
                        kill = true;
                        break;
                }
                if (kill) { ps[i] = ps[--pc]; continue; }
                ps[i] = p;
                i++;
            }
        }

        void Put(int x, int y, Color32 c)
        {
            if (x < 0 || y < 0 || x >= CW || y >= CH) return;
            ov[y * CW + x] = c;
        }

        void Line(int x0, int y0, int x1, int y1, Color32 c)
        {
            int dx = Mathf.Abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
            int dy = -Mathf.Abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
            int err = dx + dy, guard = 0;
            while (guard++ < 2000)
            {
                Put(x0, y0, c);
                if (x0 == x1 && y0 == y1) break;
                int e2 = 2 * err;
                if (e2 >= dy) { err += dy; x0 += sx; }
                if (e2 <= dx) { err += dx; y0 += sy; }
            }
        }

        void DrawParticles()
        {
            for (int i = 0; i < pc; i++)
            {
                var p = ps[i];
                int x = CX(p.p.x), y = CY(p.p.y);
                Color32 c = p.c;
                float k = p.max > 0 ? p.life / p.max : 0f;
                if (p.type == T_FIRE)
                {
                    c = k > 0.7f ? new Color32(255, 244, 190, 255) : k > 0.45f ? new Color32(255, 186, 40, 255) :
                        k > 0.22f ? new Color32(240, 92, 20, 255) : new Color32(130, 30, 10, 220);
                }
                else if (p.type == T_SMOKE)
                {
                    c.a = (byte)(170 * Mathf.Clamp01(k * 1.5f));
                }
                else if (p.type == T_SPARK)
                {
                    if ((i + Time.frameCount) % 3 == 0) c = new Color32(255, 255, 255, 255);
                }
                else if (p.type == T_EMBER)
                {
                    c.a = (byte)(255 * Mathf.Clamp01(k * 2f));
                }
                else if (p.type == T_DRIP) continue;
                Put(x, y, c);
                if (p.size > 1) { Put(x + 1, y, c); Put(x, y + 1, c); Put(x + 1, y + 1, c); }
            }
        }

        void DrawBooms(float dt)
        {
            for (int i = booms.Count - 1; i >= 0; i--)
            {
                var b = booms[i];
                b.t += dt;
                if (b.t > 0.6f) { booms.RemoveAt(i); continue; }
                booms[i] = b;
                int cx = CX(b.c.x), cy = CY(b.c.y);
                float rpx = b.r * Cfg.PPU;
                float k = b.t / 0.6f;
                float fr = rpx * Mathf.Lerp(0.35f, 0.75f, Mathf.Sqrt(k)) * (1f - k * 0.4f);
                int ir = Mathf.CeilToInt(fr);
                for (int dy = -ir; dy <= ir; dy++)
                    for (int dx = -ir; dx <= ir; dx++)
                    {
                        float d = Mathf.Sqrt(dx * dx + dy * dy);
                        float nd = d / fr + (Random.value - 0.5f) * 0.35f;
                        if (nd > 1f) continue;
                        Color32 c;
                        if (k < 0.12f) c = new Color32(255, 255, 232, 255);
                        else if (nd < 0.4f - k * 0.4f) c = new Color32(255, 232, 120, 255);
                        else if (nd < 0.72f - k * 0.3f) c = new Color32(255, 140, 30, 255);
                        else if (k > 0.45f) c = new Color32(64, 56, 56, 210);
                        else c = new Color32(204, 52, 20, 255);
                        Put(cx + dx, cy + dy, c);
                    }
                if (k < 0.5f)
                {
                    float rr = rpx * (0.3f + k * 1.6f);
                    int steps = (int)(rr * 6f) + 8;
                    var rc = new Color32(255, 255, 255, (byte)(255 * (1f - k * 2f)));
                    for (int s = 0; s < steps; s++)
                    {
                        float a = s / (float)steps * Mathf.PI * 2f;
                        Put(cx + Mathf.RoundToInt(Mathf.Cos(a) * rr), cy + Mathf.RoundToInt(Mathf.Sin(a) * rr), rc);
                    }
                }
            }
        }

        void DrawTrails(float udt)
        {
            for (int i = trails.Count - 1; i >= 0; i--)
            {
                var t = trails[i];
                t.t += udt;
                if (t.t > 0.12f) { trails.RemoveAt(i); continue; }
                trails[i] = t;
                byte a = (byte)(255 * (1f - t.t / 0.12f));
                Line(CX(t.a.x), CY(t.a.y), CX(t.b.x), CY(t.b.y), new Color32(255, 255, 255, a));
            }
        }

        void DrawBolts()
        {
            var core = new Color32(255, 255, 255, 255);
            var glow = new Color32(120, 200, 255, 200);
            for (int i = 0; i + 1 < bolts.Count; i += 2)
            {
                Vector2 a = bolts[i], b = bolts[i + 1];
                float len = (b - a).magnitude * Cfg.PPU;
                int segs = Mathf.Max(3, (int)(len / 5f));
                Vector2 perp = new Vector2(-(b - a).y, (b - a).x).normalized;
                int px = CX(a.x), py = CY(a.y);
                for (int s = 1; s <= segs; s++)
                {
                    float t = s / (float)segs;
                    Vector2 q = Vector2.Lerp(a, b, t);
                    if (s < segs) q += perp * Random.Range(-3f, 3f) * Mathf.Sin(t * Mathf.PI) / Cfg.PPU;
                    int qx = CX(q.x), qy = CY(q.y);
                    Line(px + 1, py, qx + 1, qy, glow);
                    Line(px - 1, py, qx - 1, qy, glow);
                    Line(px, py, qx, qy, core);
                    px = qx; py = qy;
                }
            }
            bolts.Clear();
        }

        void DrawStars(float dt)
        {
            for (int i = stars.Count - 1; i >= 0; i--)
            {
                var s = stars[i];
                s.t += Mathf.Max(dt, Time.unscaledDeltaTime * 0.3f);
                if (s.t >= s.life) { stars.RemoveAt(i); continue; }
                stars[i] = s;
                float k = 1f - s.t / s.life;
                int cx = CX(s.c.x), cy = CY(s.c.y);
                int L = Mathf.Max(1, Mathf.RoundToInt(s.size * k));
                int Ld = Mathf.Max(1, (int)(L * 0.6f));
                for (int r = 1; r <= L; r++)
                {
                    Put(cx + r, cy, s.col); Put(cx - r, cy, s.col); Put(cx, cy + r, s.col); Put(cx, cy - r, s.col);
                    if (r <= Ld) { Put(cx + r, cy + r, s.col); Put(cx - r, cy + r, s.col); Put(cx + r, cy - r, s.col); Put(cx - r, cy - r, s.col); }
                }
                Put(cx, cy, new Color32(255, 255, 255, 255));
            }
        }

        void DrawCursor()
        {
            if (!curOn || curPx == null) return;
            int ox = CX(curPos.x) - curW / 2, oy = CY(curPos.y) - curH / 2 + curDY;
            for (int y = 0; y < curH; y++)
                for (int x = 0; x < curW; x++)
                {
                    var c = curPx[y * curW + x];
                    if (c.a != 0) Put(ox + x, oy + y, c);
                }
        }
    }

    /// <summary>살점 조각 - 잠시 피를 흘리고, 부딪히면 혈흔을 남김</summary>
    public class Gib : MonoBehaviour
    {
        public float bleed;
        float acc, lastSplat;

        void Update()
        {
            if (bleed <= 0f || GoreFX.Mild || GoreFX.I == null) return;
            bleed -= Time.deltaTime;
            acc += Time.deltaTime * 6f;
            while (acc >= 1f) { acc -= 1f; GoreFX.I.Drop(transform.position); }
        }

        void OnCollisionEnter2D(Collision2D c)
        {
            if (c.relativeVelocity.magnitude < 3f || Time.time - lastSplat < 0.2f || c.contactCount == 0) return;
            lastSplat = Time.time;
            if (!GoreFX.Mild && GoreFX.I != null) GoreFX.I.StampBlood(c.GetContact(0).point, 1.2f, false);
            if (GameManager.I != null) GameManager.I.PlayGibSplat();
        }
    }
}
