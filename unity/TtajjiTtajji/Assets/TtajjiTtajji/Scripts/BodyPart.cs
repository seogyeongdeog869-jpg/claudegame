// =====================================================================
//  신체 부위 - 체력, 픽셀 단위 상처 페인팅(멍/베임/총상/뼈 노출/그을림),
//  분수 출혈, 화상, 충돌 피해, X-ray 깜빡임
// =====================================================================
using System.Collections.Generic;
using UnityEngine;

namespace Ttajji
{
    public enum PartKind { Head, Torso, ArmL, ArmR, LegL, LegR }

    public class BodyPart : MonoBehaviour
    {
        public Ragdoll owner;
        public PartKind kind;
        public Rigidbody2D rb;
        public SpriteRenderer sr;
        public BoxCollider2D col;
        public HingeJoint2D joint;
        public Vector2 jointLocal;     // 이 부위 쪽 관절 위치 (로컬, 유닛)
        public Vector2 socketOnTorso;  // 몸통 쪽 관절 위치 (몸통 로컬, 유닛)

        public float hp, maxHp;
        public bool detached, destroyed;
        public int w, h;
        public float burning;          // 남은 연소 시간(초)

        Color32[] basePx, outPx;
        byte[] lvl;                    // 상처 단계 0~6
        float[] burn;                  // 그을림 0~1
        Texture2D tex;
        Sprite normalSprite, xraySprite;
        bool dirty, xrayShown;
        int seed;
        float dripAcc, fireAcc, burnTick, emberFlick;

        struct Spurt { public Vector2 local, dir; public float t, dur, power, acc; }
        readonly List<Spurt> spurts = new List<Spurt>();

        public bool IsLimb { get { return kind != PartKind.Head && kind != PartKind.Torso; } }
        public bool IsLeg { get { return kind == PartKind.LegL || kind == PartKind.LegR; } }
        public float HpFrac { get { return Mathf.Clamp01(hp / maxHp); } }
        public bool Attached { get { return !destroyed && !detached; } }

        public void Init(Ragdoll o, PartKind k, Color32[] px, int pw, int ph, float health, int order)
        {
            owner = o; kind = k; w = pw; h = ph;
            maxHp = hp = health;
            seed = (int)k * 977 + Random.Range(0, 99999);
            basePx = px;
            outPx = new Color32[w * h];
            lvl = new byte[w * h];
            burn = new float[w * h];
            tex = PixelArt.NewTex(w, h);
            normalSprite = PixelArt.ToSprite(tex);
            sr = gameObject.AddComponent<SpriteRenderer>();
            sr.sprite = normalSprite;
            sr.sortingOrder = order;
            xraySprite = PixelArt.ToSprite(PixelArt.TexFrom(PixelArt.Xray(k, px, w, h), w, h));
            Compose();
        }

        public void SetBase(Color32[] px) { basePx = px; dirty = true; }
        public void MarkDirty() { dirty = true; }

        // ---------------- 좌표 변환 ----------------
        public Vector2 ToPx(Vector2 world)
        {
            Vector2 l = transform.InverseTransformPoint(world);
            return new Vector2(l.x * Cfg.PPU + w * 0.5f, l.y * Cfg.PPU + h * 0.5f);
        }

        public Vector2 PxToWorld(float x, float y)
        {
            return transform.TransformPoint(new Vector3((x - w * 0.5f) / Cfg.PPU, (y - h * 0.5f) / Cfg.PPU, 0f));
        }

        Vector2 LocalToPx(Vector2 localUnits)
        {
            return new Vector2(localUnits.x * Cfg.PPU + w * 0.5f, localUnits.y * Cfg.PPU + h * 0.5f);
        }

        bool Solid(int x, int y) { return x >= 0 && y >= 0 && x < w && y < h && basePx[y * w + x].a != 0; }

        void Raise(int x, int y, int to)
        {
            if (!Solid(x, y)) return;
            int i = y * w + x;
            if (lvl[i] < to) { lvl[i] = (byte)to; dirty = true; }
        }

        void AddLvl(int x, int y, int add, int cap)
        {
            if (!Solid(x, y)) return;
            int i = y * w + x;
            int v = Mathf.Min(cap, lvl[i] + add);
            if (v > lvl[i]) { lvl[i] = (byte)v; dirty = true; }
        }

        // ---------------- 상처 페인팅 ----------------
        public void PaintBlunt(Vector2 world, float r, int add, int cap)
        {
            Vector2 c = ToPx(world);
            int R = Mathf.CeilToInt(r);
            int cx = Mathf.FloorToInt(c.x), cy = Mathf.FloorToInt(c.y);
            for (int dy = -R; dy <= R; dy++)
                for (int dx = -R; dx <= R; dx++)
                {
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    if (d > r) continue;
                    if (d > r * 0.7f && (PixelArt.Hash(cx + dx, cy + dy, seed) % 3) == 0) continue;
                    AddLvl(cx + dx, cy + dy, d < r * 0.45f ? add + 1 : add, cap);
                }
        }

        public void PaintSplash(Vector2 world, float r, float chance)
        {
            Vector2 c = ToPx(world);
            int R = Mathf.CeilToInt(r);
            int cx = Mathf.FloorToInt(c.x), cy = Mathf.FloorToInt(c.y);
            for (int dy = -R; dy <= R; dy++)
                for (int dx = -R; dx <= R; dx++)
                    if (dx * dx + dy * dy <= r * r && Random.value < chance) Raise(cx + dx, cy + dy, 3);
        }

        public void PaintCut(Vector2 aWorld, Vector2 bWorld)
        {
            Vector2 a = ToPx(aWorld), b = ToPx(bWorld);
            int x0 = Mathf.FloorToInt(a.x), y0 = Mathf.FloorToInt(a.y);
            int x1 = Mathf.FloorToInt(b.x), y1 = Mathf.FloorToInt(b.y);
            int dx = Mathf.Abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
            int dy = -Mathf.Abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
            int err = dx + dy, guard = 0;
            while (guard++ < 400)
            {
                Raise(x0, y0, 4);
                if (Random.value < 0.5f) Raise(x0, y0 - 1, 3);
                if (Random.value < 0.12f) Trickle(x0, y0 - 1, Random.Range(2, 6));
                if (x0 == x1 && y0 == y1) break;
                int e2 = 2 * err;
                if (e2 >= dy) { err += dy; x0 += sx; }
                if (e2 <= dx) { err += dx; y0 += sy; }
            }
        }

        void Trickle(int x, int y, int len)
        {
            for (int i = 0; i < len; i++)
            {
                Raise(x, y - i, 3);
                if (Random.value < 0.25f) x += Random.value < 0.5f ? -1 : 1;
            }
        }

        public void PaintHole(Vector2 world)
        {
            Vector2 c = ToPx(world);
            int cx = Mathf.FloorToInt(c.x), cy = Mathf.FloorToInt(c.y);
            Raise(cx, cy, 6);
            Raise(cx + 1, cy, 4); Raise(cx - 1, cy, 4); Raise(cx, cy + 1, 4); Raise(cx, cy - 1, 4);
            if (Random.value < 0.6f) Raise(cx + 1, cy + 1, 3);
            if (Random.value < 0.6f) Raise(cx - 1, cy - 1, 3);
            Trickle(cx, cy - 2, Random.Range(2, 7));
        }

        public void PaintStump(Vector2 localUnits, float r)
        {
            Vector2 c = LocalToPx(localUnits);
            int R = Mathf.CeilToInt(r);
            int cx = Mathf.FloorToInt(c.x), cy = Mathf.FloorToInt(c.y);
            for (int dy = -R; dy <= R; dy++)
                for (int dx = -R; dx <= R; dx++)
                {
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    if (d > r) continue;
                    Raise(cx + dx, cy + dy, d < r * 0.45f ? 5 : 4);
                }
            for (int i = 0; i < 3; i++) Trickle(cx + Random.Range(-2, 3), cy - 1, Random.Range(2, 6));
        }

        public void AddBurn(Vector2 world, float r, float amt)
        {
            Vector2 c = ToPx(world);
            int R = Mathf.CeilToInt(r);
            int cx = Mathf.FloorToInt(c.x), cy = Mathf.FloorToInt(c.y);
            for (int dy = -R; dy <= R; dy++)
                for (int dx = -R; dx <= R; dx++)
                {
                    int x = cx + dx, y = cy + dy;
                    if (!Solid(x, y)) continue;
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    if (d > r) continue;
                    int i = y * w + x;
                    burn[i] = Mathf.Min(1f, burn[i] + amt * (1f - d / (r + 0.01f)) * (0.6f + 0.4f * Random.value));
                    dirty = true;
                }
        }

        public void BurnRandom(float amt)
        {
            for (int n = 0; n < 10; n++)
            {
                int x = Random.Range(0, w), y = Random.Range(0, h);
                if (!Solid(x, y)) continue;
                int i = y * w + x;
                burn[i] = Mathf.Min(1f, burn[i] + amt * 3f);
                // 주변으로 번짐
                if (Solid(x + 1, y)) burn[i + 1] = Mathf.Min(1f, burn[i + 1] + amt);
                if (Solid(x, y + 1)) burn[i + w] = Mathf.Min(1f, burn[i + w] + amt);
                dirty = true;
            }
        }

        public float BurnAvg()
        {
            float s = 0; int n = 0;
            for (int i = 0; i < burn.Length; i++)
                if (basePx[i].a != 0) { s += burn[i]; n++; }
            return n > 0 ? s / n : 0f;
        }

        bool TryWoundPoint(out Vector2 world)
        {
            for (int t = 0; t < 8; t++)
            {
                int x = Random.Range(0, w), y = Random.Range(0, h);
                if (lvl[y * w + x] >= 3) { world = PxToWorld(x + 0.5f, y + 0.5f); return true; }
            }
            world = Vector2.zero;
            return false;
        }

        public Vector2 RandomSolidPoint()
        {
            for (int t = 0; t < 12; t++)
            {
                int x = Random.Range(0, w), y = Random.Range(0, h);
                if (Solid(x, y)) return PxToWorld(x + 0.5f, y + 0.5f);
            }
            return transform.position;
        }

        /// <summary>현재 보이는 픽셀(상처 포함) - 살점 조각 생성용</summary>
        public Color32[] Composed() { if (dirty) Compose(); return outPx; }

        public void AddSpurt(Vector2 local, Vector2 dirLocal, float dur, float power)
        {
            var s = new Spurt();
            s.local = local;
            s.dir = dirLocal.sqrMagnitude > 0.0001f ? dirLocal.normalized : Vector2.up;
            s.dur = dur; s.power = power;
            spurts.Add(s);
        }

        // ---------------- 매 프레임 ----------------
        void Update()
        {
            if (destroyed) return;
            float dt = Time.deltaTime;
            var fx = GoreFX.I;
            if (fx == null) return;

            // 분수 출혈 (심장 박동처럼 맥동)
            for (int i = spurts.Count - 1; i >= 0; i--)
            {
                var s = spurts[i];
                s.t += dt;
                if (s.t >= s.dur) { spurts.RemoveAt(i); continue; }
                float k = 1f - s.t / s.dur;
                float phase = (s.t % 0.55f) / 0.55f;
                bool beat = phase < 0.3f;
                float rate = (beat ? 260f : 30f) * k * s.power;
                s.acc += rate * dt;
                int n = (int)s.acc;
                s.acc -= n;
                if (n > 0)
                {
                    Vector2 p = transform.TransformPoint(s.local);
                    Vector2 d = transform.TransformDirection(s.dir);
                    float sp = (beat ? 6.5f : 2.5f) * (0.5f + 0.5f * k) * s.power;
                    fx.Stream(p, d * sp, 14f, n);
                }
                spurts[i] = s;
            }

            // 상처에서 뚝뚝 떨어지는 피
            if (hp < maxHp * 0.75f)
            {
                dripAcc += dt * (0.5f + (1f - HpFrac) * 5f);
                while (dripAcc >= 1f)
                {
                    dripAcc -= 1f;
                    Vector2 wp;
                    if (TryWoundPoint(out wp)) fx.Drop(wp);
                }
            }

            // 불타는 중
            if (burning > 0f)
            {
                burning -= dt;
                fireAcc += dt * 45f;
                while (fireAcc >= 1f)
                {
                    fireAcc -= 1f;
                    fx.Fire(RandomSolidPoint(), 1, 0.6f);
                    if (Random.value < 0.15f) fx.Smoke(RandomSolidPoint(), 1);
                }
                emberFlick += dt;
                if (emberFlick > 0.09f) { emberFlick = 0f; dirty = true; }
                burnTick += dt;
                if (burnTick >= 0.25f)
                {
                    burnTick -= 0.25f;
                    BurnRandom(0.07f);
                    if (owner != null)
                    {
                        owner.Hit(this, 2.6f, Dmg.Burn, transform.position, Vector2.up, false);
                        if (!destroyed && Random.value < 0.12f) owner.SpreadFire(this);
                    }
                }
                if (burning <= 0f) dirty = true;
            }
        }

        void LateUpdate()
        {
            if (destroyed) return;
            bool want = owner != null && owner.shockT > 0f && Attached &&
                        (((int)(Time.unscaledTime * 18f) + (int)kind) % 2 == 0);
            if (want != xrayShown)
            {
                xrayShown = want;
                sr.sprite = want ? xraySprite : normalSprite;
            }
            if (dirty) Compose();
        }

        void Compose()
        {
            bool flick = (Time.frameCount / 5) % 2 == 0;
            var charC = new Color32(28, 20, 18, 255);
            var ember = new Color32(255, 96, 24, 255);
            for (int i = 0; i < outPx.Length; i++)
            {
                var b = basePx[i];
                if (b.a == 0) { outPx[i] = b; continue; }
                int x = i % w, y = i / w;
                int n = PixelArt.Hash(x, y, seed) & 3;
                Color32 c = lvl[i] == 0 ? b : GoreFX.Wound(lvl[i], b, n);
                float bu = burn[i];
                if (bu > 0.01f)
                {
                    c = Color32.Lerp(c, charC, bu * 0.92f);
                    if (burning > 0f && bu > 0.55f && ((n == 0) ^ flick) && n < 2) c = ember;
                }
                outPx[i] = c;
            }
            tex.SetPixels32(outPx);
            tex.Apply(false);
            dirty = false;
        }

        // ---------------- 벽/바닥에 부딪힘 ----------------
        void OnCollisionEnter2D(Collision2D c)
        {
            if (destroyed || owner == null) return;
            if (c.collider.GetComponent<EnvSurface>() == null) return;
            if (Time.time - owner.spawnTime < 1.5f) return;
            float v = c.relativeVelocity.magnitude;
            if (v < 7.5f || c.contactCount == 0) return;
            var cp = c.GetContact(0);
            float dmg = (v - 7.5f) * 3.2f * (kind == PartKind.Head ? 1.4f : 1f);
            owner.Hit(this, dmg, Dmg.Impact, cp.point, cp.normal, dmg >= 3f);
            if (GameManager.I != null) GameManager.I.OnImpact(dmg, cp.point);
        }
    }
}
