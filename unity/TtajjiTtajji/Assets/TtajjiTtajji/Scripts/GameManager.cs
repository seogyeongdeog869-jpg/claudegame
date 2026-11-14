// =====================================================================
//  게임 매니저 - 픽셀 렌더(320x180 → 정수배 확대), 8가지 도구, 타격감
//  (히트스톱/슬로모션/화면 흔들림/섬광), 스트레스 게이지, UI, 효과음
// =====================================================================
using System.Collections.Generic;
using UnityEngine;

namespace Ttajji
{
    public enum Tool { Punch, Hammer, Knife, Gun, Bomb, Fire, Zap, Grab }

    public class GameManager : MonoBehaviour
    {
        public static GameManager I;
        static readonly string[] ToolNames = { "주먹", "망치", "칼", "권총", "폭탄", "화염", "전기", "잡기" };
        static readonly string[] ToolTips =
        {
            "클릭: 퍽퍽! 연타하면 멍 → 피 → 이빨",
            "클릭: 묵직한 한 방. 뼈가 부서집니다",
            "드래그: 베기. 관절을 빠르게 그으면 절단",
            "클릭/누르기: 연사. 머리는 헤드샷",
            "클릭: 폭탄 투하. 가까이 터지면 산산조각",
            "누르기: 불붙이기. 다 타면 재가 됩니다",
            "누르기: 감전. 뼈가 비치고 머리가 뽀글",
            "드래그: 잡아서 벽에 던지기",
        };

        Camera cam;
        RenderTexture rt;
        GoreFX fx;
        public Ragdoll doll;
        Tool tool = Tool.Punch;

        // 커서 아이콘
        Color32[][] iconPx = new Color32[8][];
        int[] iconW = new int[8], iconH = new int[8];
        Texture2D[] iconTex = new Texture2D[8];
        Color32[] crossPx; int crossW, crossH;

        // 타격감
        float hitstop, slowmo, shake, flash, swingT;
        float baseFixed;

        // 진행
        public float stress = 100f;
        bool stressDone;
        int combo, kills, severs;
        float comboT, helpT = 14f;

        // 입력/도구 상태
        Rect viewRect;
        float scale = 1f;
        Vector2 mouseWorld;
        bool mouseInView, overUI, holding;
        float gunCd, knifeSnd, fireAcc, fireTick, zapTick, squishSnd, lastGibSnd;
        Vector2 knifeLast;
        TargetJoint2D grabJ;
        Ragdoll grabDoll;

        // 오디오
        AudioSource[] srcs;
        int srcI;
        AudioSource fireSrc, zapSrc;

        // UI
        Font font;
        GUIStyle sLabel, sCenter, sBubble, sBtn, sBtnOn;
        Texture2D texWhite, texPanel, texBubble, texBtn, texBtnOn;
        struct Pop { public string text; public Vector2 w; public float t; public Color col; public bool big; }
        readonly List<Pop> pops = new List<Pop>();
        struct Ban { public string text; public Color col; public float dur; }
        readonly List<Ban> banners = new List<Ban>();
        float bannerT;

        // ---------------- 초기화 ----------------
        void Awake()
        {
            if (I != null && I != this) { Destroy(gameObject); return; }
            I = this;
            Application.targetFrameRate = 60;
            baseFixed = 0.02f;
            Time.fixedDeltaTime = baseFixed;
            Physics2D.gravity = new Vector2(0f, Cfg.Gravity);
            Bomb.Count = 0;

            SetupCamera();
            fx = gameObject.AddComponent<GoreFX>();
            fx.Setup();
            BuildRoomColliders();
            Sfx.Init();
            SetupAudio();

            for (int i = 0; i < 8; i++)
            {
                iconPx[i] = PixelArt.Icon(i, out iconW[i], out iconH[i]);
                iconTex[i] = PixelArt.TexFrom(iconPx[i], iconW[i], iconH[i]);
            }
            crossPx = PixelArt.Crosshair(out crossW, out crossH);
            Spawn();
        }

        void SetupCamera()
        {
            cam = Camera.main;
            if (cam == null)
            {
                var cg = new GameObject("Main Camera");
                cg.tag = "MainCamera";
                cam = cg.AddComponent<Camera>();
            }
            cam.orthographic = true;
            cam.orthographicSize = Cfg.ViewH * 0.5f / Cfg.PPU;
            cam.transform.position = new Vector3(0f, 0f, -10f);
            cam.transform.rotation = Quaternion.identity;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.05f, 0.05f, 0.07f);
            rt = new RenderTexture(Cfg.ViewW, Cfg.ViewH, 24);
            rt.filterMode = FilterMode.Point;
            rt.Create();
            cam.targetTexture = rt;
            if (Compat.FindAny<AudioListener>() == null) cam.gameObject.AddComponent<AudioListener>();

            // 화면을 검게 지우는 카메라 (실제 화면은 OnGUI에서 RT를 확대해 그림)
            var sg = new GameObject("ScreenCam");
            var sc = sg.AddComponent<Camera>();
            sc.cullingMask = 0;
            sc.clearFlags = CameraClearFlags.SolidColor;
            sc.backgroundColor = Color.black;
            sc.depth = cam.depth + 10f;
            sc.orthographic = true;
        }

        void BuildRoomColliders()
        {
            MakeWall("Floor", new Vector2(0f, Cfg.FloorY - 2f), new Vector2(40f, 4f));
            MakeWall("WallL", new Vector2(-Cfg.WallX - 1f, 0f), new Vector2(2f, 30f));
            MakeWall("WallR", new Vector2(Cfg.WallX + 1f, 0f), new Vector2(2f, 30f));
            MakeWall("Ceil", new Vector2(0f, Cfg.CeilY + 1f), new Vector2(40f, 2f));
        }

        void MakeWall(string n, Vector2 pos, Vector2 size)
        {
            var g = new GameObject(n);
            g.transform.position = pos;
            var c = g.AddComponent<BoxCollider2D>();
            c.size = size;
            var m = new PhysicsMaterial2D(n);
            m.friction = 0.7f;
            m.bounciness = 0.1f;
            c.sharedMaterial = m;
            g.AddComponent<EnvSurface>();
        }

        void SetupAudio()
        {
            srcs = new AudioSource[12];
            for (int i = 0; i < srcs.Length; i++)
            {
                srcs[i] = gameObject.AddComponent<AudioSource>();
                srcs[i].playOnAwake = false;
                srcs[i].spatialBlend = 0f;
            }
            fireSrc = gameObject.AddComponent<AudioSource>();
            fireSrc.clip = Sfx.FireLoop; fireSrc.loop = true; fireSrc.volume = 0.5f; fireSrc.playOnAwake = false;
            zapSrc = gameObject.AddComponent<AudioSource>();
            zapSrc.clip = Sfx.ZapLoop; zapSrc.loop = true; zapSrc.volume = 0.35f; zapSrc.playOnAwake = false;
        }

        public void Play(AudioClip c, float vol, float pitchVar)
        {
            if (c == null || srcs == null) return;
            var s = srcs[srcI++ % srcs.Length];
            s.pitch = 1f + Random.Range(-pitchVar, pitchVar);
            s.PlayOneShot(c, vol);
        }

        public void PlayGibSplat()
        {
            if (Time.unscaledTime - lastGibSnd < 0.06f) return;
            lastGibSnd = Time.unscaledTime;
            Play(Sfx.Splat, 0.35f, 0.3f);
        }

        // ---------------- 게임 흐름 ----------------
        void Spawn()
        {
            EndGrab();
            if (doll != null) Destroy(doll.gameObject);
            doll = Ragdoll.Spawn(new Vector2(Random.Range(-2f, 2f), 0.5f));
            Play(Sfx.Spawn, 0.6f, 0.05f);
        }

        void Clean()
        {
            fx.Clean();
            Banner("싹- 청소 완료", new Color(0.6f, 0.9f, 1f), 0.8f);
        }

        void ToggleMild()
        {
            GoreFX.Mild = !GoreFX.Mild;
            if (doll != null) foreach (var p in doll.parts) if (p != null) p.MarkDirty();
            Banner(GoreFX.Mild ? "순한맛 모드 (솜 & 색종이)" : "매운맛 모드", GoreFX.Mild ? new Color(1f, 0.8f, 0.95f) : new Color(1f, 0.3f, 0.3f), 1.2f);
        }

        public void HitStop(float d) { hitstop = Mathf.Max(hitstop, d); }
        public void Shake(float px) { shake = Mathf.Max(shake, px); }

        public void Banner(string text, Color col, float dur)
        {
            var b = new Ban();
            b.text = text; b.col = col; b.dur = dur;
            if (banners.Count >= 3) banners.RemoveAt(banners.Count - 1);
            banners.Add(b);
            if (banners.Count == 1) bannerT = 0f;
        }

        public void OnDamage(float dmg, Vector2 pt, bool popup)
        {
            stress = Mathf.Max(0f, stress - dmg * 0.06f);
            if (stress <= 0f && !stressDone)
            {
                stressDone = true;
                Banner("스트레스 0%!! 개운하다~", new Color(0.5f, 1f, 0.6f), 2.5f);
            }
            if (!popup) return;
            combo++;
            comboT = 1.2f;
            var p = new Pop();
            p.text = "-" + Mathf.Max(1, Mathf.RoundToInt(dmg));
            p.w = pt + Random.insideUnitCircle * 0.2f;
            p.big = dmg >= 20f;
            p.col = p.big ? new Color(1f, 0.35f, 0.2f) : new Color(1f, 0.92f, 0.4f);
            pops.Add(p);
            if (pops.Count > 30) pops.RemoveAt(0);
        }

        public void OnSever(BodyPart p)
        {
            severs++;
            Banner(p.kind == PartKind.Head ? "목이 날아갔다!!" : "절단!!", new Color(1f, 0.25f, 0.25f), 0.9f);
            Play(Sfx.Squish, 1f, 0.15f);
            Play(Sfx.Crack, 0.8f, 0.1f);
            HitStop(0.08f);
            slowmo = Mathf.Max(slowmo, 0.5f);
            Shake(6f);
        }

        public void OnGib(BodyPart p, Vector2 c)
        {
            Banner(p.kind == PartKind.Head ? "머리 펑!!" : (p.kind == PartKind.Torso ? "산산조각!!!" : "박살!!"), new Color(1f, 0.5f, 0.1f), 1f);
            Play(Sfx.Squish, 1f, 0.1f);
            Play(Sfx.Heavy, 0.7f, 0.1f);
            Play(Sfx.Crack, 0.9f, 0.1f);
            HitStop(0.1f);
            slowmo = Mathf.Max(slowmo, 0.6f);
            Shake(9f);
        }

        public void OnCrumble(BodyPart p)
        {
            Banner("바사삭… 재가 됐다", new Color(0.8f, 0.8f, 0.8f), 1f);
            Play(Sfx.Whoosh, 0.8f, 0.1f);
        }

        public void OnKill()
        {
            kills++;
            Banner("K.O.!!", new Color(1f, 0.9f, 0.2f), 1.4f);
        }

        public void OnImpact(float dmg, Vector2 pt)
        {
            Play(dmg > 10f ? Sfx.Heavy : Sfx.Punch, Mathf.Clamp01(0.4f + dmg * 0.03f), 0.15f);
            if (dmg > 8f) Play(Sfx.Squish, 0.6f, 0.2f);
            Shake(Mathf.Min(8f, 2f + dmg * 0.2f));
            if (dmg > 12f) HitStop(0.05f);
        }

        // ---------------- 매 프레임 ----------------
        void Update()
        {
            float udt = Time.unscaledDeltaTime;
            if (hitstop > 0f) { hitstop -= udt; Time.timeScale = 0.03f; }
            else if (slowmo > 0f) { slowmo -= udt; Time.timeScale = 0.35f; }
            else Time.timeScale = 1f;
            Time.fixedDeltaTime = baseFixed * Time.timeScale;

            shake *= Mathf.Exp(-udt * 9f);
            flash = Mathf.Max(0f, flash - udt * 3f);
            swingT = Mathf.Max(0f, swingT - udt);
            comboT -= udt;
            if (comboT <= 0f) combo = 0;
            helpT -= udt;
            for (int i = pops.Count - 1; i >= 0; i--)
            {
                var p = pops[i];
                p.t += udt;
                if (p.t > 0.9f) { pops.RemoveAt(i); continue; }
                pops[i] = p;
            }
            if (banners.Count > 0)
            {
                bannerT += udt;
                if (bannerT >= banners[0].dur) { banners.RemoveAt(0); bannerT = 0f; }
            }

            ComputeView();
            UpdateMouse();
            HandleKeys();
            HandleTool(udt);
            UpdateCursor();
        }

        void LateUpdate()
        {
            Vector2 o = shake > 0.4f ? Random.insideUnitCircle * shake : Vector2.zero;
            cam.transform.position = new Vector3(Mathf.Round(o.x) / Cfg.PPU, Mathf.Round(o.y) / Cfg.PPU, -10f);
        }

        void ComputeView()
        {
            float s = Mathf.Min(Screen.width / (float)Cfg.ViewW, Screen.height / (float)Cfg.ViewH);
            if (s >= 1f) s = Mathf.Floor(s);
            scale = Mathf.Max(0.25f, s);
            float w = Cfg.ViewW * scale, h = Cfg.ViewH * scale;
            viewRect = new Rect(Mathf.Floor((Screen.width - w) * 0.5f), Mathf.Floor((Screen.height - h) * 0.5f), w, h);
        }

        /// <summary>내부 픽셀 좌표(320x180, 위가 0) → 화면 GUI 좌표</summary>
        Rect V(float x, float y, float w, float h)
        {
            return new Rect(viewRect.x + x * scale, viewRect.y + y * scale, w * scale, h * scale);
        }

        Vector2 WorldToGui(Vector2 w)
        {
            float u = w.x / (Cfg.ViewW / (float)Cfg.PPU) + 0.5f;
            float v = w.y / (Cfg.ViewH / (float)Cfg.PPU) + 0.5f;
            return new Vector2(viewRect.x + u * viewRect.width, viewRect.y + (1f - v) * viewRect.height);
        }

        Rect ToolRect(int i) { return V(73 + i * 22, 157, 20, 20); }
        Rect TopRect(int i) { return V(Cfg.ViewW - 60, 4 + i * 13, 56, 11); }

        void UpdateMouse()
        {
            Vector2 m = In.MousePos;
            float gx = m.x, gy = Screen.height - m.y;
            float u = (gx - viewRect.x) / viewRect.width;
            float v = 1f - (gy - viewRect.y) / viewRect.height;
            mouseInView = u >= 0f && u <= 1f && v >= 0f && v <= 1f;
            mouseWorld = new Vector2((u - 0.5f) * Cfg.ViewW / Cfg.PPU, (v - 0.5f) * Cfg.ViewH / Cfg.PPU);
            var gp = new Vector2(gx, gy);
            overUI = false;
            for (int i = 0; i < 8; i++) if (ToolRect(i).Contains(gp)) overUI = true;
            for (int i = 0; i < 3; i++) if (TopRect(i).Contains(gp)) overUI = true;
        }

        void HandleKeys()
        {
            for (int i = 0; i < 8; i++) if (In.Key((K)i)) SelectTool((Tool)i);
            float sc = In.Scroll;
            if (sc > 0.01f) SelectTool((Tool)(((int)tool + 7) % 8));
            else if (sc < -0.01f) SelectTool((Tool)(((int)tool + 1) % 8));
            if (In.Key(K.R)) Spawn();
            if (In.Key(K.C)) Clean();
            if (In.Key(K.V)) ToggleMild();
            if (In.Key(K.H)) helpT = helpT > 0f ? 0f : 9999f;
        }

        void SelectTool(Tool t)
        {
            if (t == tool) return;
            EndGrab();
            holding = false;
            tool = t;
            Play(Sfx.Tick, 0.4f, 0f);
        }

        void HandleTool(float udt)
        {
            bool held = In.Held(0);
            if (In.Down(0) && mouseInView && !overUI)
            {
                holding = true;
                OnPress();
            }
            if (!held) holding = false;

            float dt = Time.deltaTime;
            switch (tool)
            {
                case Tool.Knife:
                    if (holding) DoKnife();
                    break;
                case Tool.Gun:
                    gunCd -= udt;
                    if (holding && gunCd <= 0f && mouseInView) { DoGun(); gunCd = 0.13f; }
                    break;
                case Tool.Fire:
                    if (holding && mouseInView) DoFire(dt);
                    break;
                case Tool.Zap:
                    if (holding && mouseInView) DoZap(dt);
                    break;
                case Tool.Grab:
                    if (grabJ != null)
                    {
                        if (holding) grabJ.target = mouseWorld;
                        else EndGrab();
                    }
                    break;
            }
            SetLoop(fireSrc, tool == Tool.Fire && holding && mouseInView);
            SetLoop(zapSrc, tool == Tool.Zap && holding && mouseInView);
        }

        static void SetLoop(AudioSource s, bool on)
        {
            if (on && !s.isPlaying) s.Play();
            else if (!on && s.isPlaying) s.Stop();
        }

        void OnPress()
        {
            switch (tool)
            {
                case Tool.Punch: DoPunch(); break;
                case Tool.Hammer: DoHammer(); break;
                case Tool.Knife: knifeLast = mouseWorld; break;
                case Tool.Gun: gunCd = 0f; break;
                case Tool.Bomb: DropBomb(); break;
                case Tool.Grab: StartGrab(); break;
            }
        }

        void UpdateCursor()
        {
            bool on = mouseInView && !overUI;
            Cursor.visible = !on;
            int idx = (int)tool;
            if (tool == Tool.Gun) fx.SetCursor(crossPx, crossW, crossH, mouseWorld, on, 0);
            else if (tool == Tool.Grab && grabJ != null) fx.SetCursor(iconPx[0], iconW[0], iconH[0], mouseWorld, on, 0);
            else fx.SetCursor(iconPx[idx], iconW[idx], iconH[idx], mouseWorld, on, swingT > 0f ? -3 : 0);
        }

        // ---------------- 도구 ----------------
        BodyPart Pick(Vector2 p, float r)
        {
            var cols = Physics2D.OverlapCircleAll(p, r);
            BodyPart best = null;
            float bestScore = float.MaxValue;
            foreach (var c in cols)
            {
                var bp = c.GetComponent<BodyPart>();
                if (bp == null || bp.destroyed) continue;
                float d = c.OverlapPoint(p) ? 0f : Vector2.Distance(c.ClosestPoint(p), p);
                float score = d * 10f - bp.sr.sortingOrder * 0.01f;
                if (score < bestScore) { bestScore = score; best = bp; }
            }
            return best;
        }

        void DoPunch()
        {
            swingT = 0.08f;
            var p = Pick(mouseWorld, 0.28f);
            if (p == null)
            {
                Play(Sfx.Whoosh, 0.4f, 0.2f);
                fx.Star(mouseWorld, 3f, new Color32(255, 255, 255, 200), 0.08f);
                return;
            }
            Vector2 dir = ((Vector2)p.transform.position - mouseWorld + Random.insideUnitCircle * 0.3f);
            dir = dir.sqrMagnitude > 0.0001f ? dir.normalized : Vector2.right;
            float dmg = Random.Range(7f, 10f) * (p.kind == PartKind.Head ? 1.3f : 1f);
            p.owner.Hit(p, dmg, Dmg.Blunt, mouseWorld, dir);
            if (!p.destroyed) p.rb.AddForceAtPosition(dir * 5f, mouseWorld, ForceMode2D.Impulse);
            fx.Star(mouseWorld, 6f, new Color32(255, 255, 220, 255), 0.12f);
            Play(Sfx.Punch, 0.9f, 0.15f);
            Shake(2.5f);
            HitStop(0.04f);
        }

        void DoHammer()
        {
            swingT = 0.12f;
            var p = Pick(mouseWorld, 0.45f);
            if (p == null)
            {
                if (mouseWorld.y < Cfg.FloorY + 0.3f)
                {
                    fx.StampScorch(new Vector2(mouseWorld.x, Cfg.FloorY - 0.2f), 3f);
                    fx.Smoke(mouseWorld, 4);
                    Play(Sfx.Heavy, 0.6f, 0.1f);
                    Shake(3f);
                }
                else Play(Sfx.Whoosh, 0.5f, 0.1f);
                return;
            }
            Vector2 dir = ((Vector2)p.transform.position - mouseWorld).normalized * 0.6f + Vector2.down * 0.4f;
            dir.Normalize();
            float dmg = Random.Range(24f, 30f) * (p.kind == PartKind.Head ? 1.35f : 1f);
            p.owner.Hit(p, dmg, Dmg.Heavy, mouseWorld, dir);
            if (!p.destroyed) p.rb.AddForceAtPosition(dir * 16f, mouseWorld, ForceMode2D.Impulse);
            fx.Star(mouseWorld, 11f, new Color32(255, 240, 200, 255), 0.16f);
            Play(Sfx.Heavy, 1f, 0.1f);
            Shake(7f);
            HitStop(0.09f);
        }

        void DoKnife()
        {
            Vector2 a = knifeLast, b = mouseWorld;
            Vector2 seg = b - a;
            float len = seg.magnitude;
            if (len < 0.05f) return;
            knifeLast = b;
            fx.SlashTrail(a, b);
            if (len > 0.3f && Time.unscaledTime - knifeSnd > 0.09f)
            {
                knifeSnd = Time.unscaledTime;
                Play(Sfx.Slash, 0.5f, 0.2f);
            }
            var hits = Physics2D.LinecastAll(a, b);
            Vector2 perp = new Vector2(-seg.y, seg.x).normalized;
            foreach (var hit in hits)
            {
                var p = hit.collider.GetComponent<BodyPart>();
                if (p == null || p.destroyed) continue;
                p.PaintCut(a, b);
                float dmg = Mathf.Clamp(len * 24f, 1f, 20f) * (p.kind == PartKind.Head ? 1.2f : 1f);
                // 관절을 빠르게 그으면 한 번에 절단
                if (p.joint != null && len > 0.25f && p.HpFrac < 0.65f)
                {
                    Vector2 jw = p.transform.TransformPoint(p.jointLocal);
                    if (DistToSeg(jw, a, b) < 0.28f) dmg = Mathf.Max(dmg, p.hp + 1f);
                }
                p.owner.Hit(p, dmg, Dmg.Cut, hit.point, perp * (Random.value < 0.5f ? 1f : -1f), dmg > 4f);
                if (!p.destroyed) p.rb.AddForceAtPosition(seg.normalized * 0.8f, hit.point, ForceMode2D.Impulse);
                if (dmg > 3f && Time.unscaledTime - squishSnd > 0.07f)
                {
                    squishSnd = Time.unscaledTime;
                    Play(Sfx.Squish, 0.45f, 0.25f);
                }
                if (dmg > 10f) HitStop(0.025f);
                if (len > 0.3f) Shake(1.5f);
            }
        }

        static float DistToSeg(Vector2 p, Vector2 a, Vector2 b)
        {
            Vector2 ab = b - a;
            float t = Mathf.Clamp01(Vector2.Dot(p - a, ab) / Mathf.Max(0.0001f, ab.sqrMagnitude));
            return Vector2.Distance(p, a + ab * t);
        }

        void DoGun()
        {
            Play(Sfx.Gun, 0.7f, 0.08f);
            Shake(3f);
            fx.Star(mouseWorld, 5f, new Color32(255, 230, 150, 255), 0.05f);
            fx.Casing(mouseWorld + new Vector2(0.3f, 0.2f));
            var p = Pick(mouseWorld, 0.06f);
            if (p == null)
            {
                fx.BulletHole(mouseWorld);
                fx.Sparks(mouseWorld, 5, new Color32(255, 220, 120, 255));
                return;
            }
            bool headshot = p.kind == PartKind.Head;
            float dmg = headshot ? Random.Range(40f, 50f) : Random.Range(18f, 25f);
            Vector2 dir = Random.insideUnitCircle.normalized;
            if (dir.sqrMagnitude < 0.01f) dir = Vector2.right;
            p.owner.Hit(p, dmg, Dmg.Bullet, mouseWorld, dir);
            if (!p.destroyed) p.rb.AddForceAtPosition(dir * 2.5f, mouseWorld, ForceMode2D.Impulse);
            if (headshot) Banner("헤드샷!", new Color(1f, 0.4f, 0.4f), 0.6f);
            Play(Sfx.Squish, 0.5f, 0.2f);
            HitStop(0.03f);
        }

        void DropBomb()
        {
            if (Bomb.Count >= 6) { Banner("폭탄은 6개까지!", Color.white, 0.6f); return; }
            Bomb.Create(mouseWorld);
            Play(Sfx.Tick, 0.6f, 0f);
        }

        public void Explode(Vector2 pos)
        {
            const float R = 3f;
            fx.Explosion(pos, R);
            fx.StampScorch(pos, 18f);
            Play(Sfx.Boom, 1f, 0.1f);
            Shake(14f);
            HitStop(0.07f);
            slowmo = Mathf.Max(slowmo, 0.25f);
            flash = 0.6f;

            var cols = Physics2D.OverlapCircleAll(pos, R);
            var done = new HashSet<Rigidbody2D>();
            var hitParts = new List<BodyPart>();
            foreach (var c in cols)
            {
                var rb = c.attachedRigidbody;
                if (rb == null || done.Contains(rb)) continue;
                done.Add(rb);
                var bomb = c.GetComponent<Bomb>();
                if (bomb != null) { bomb.Chain(); continue; }
                var bp = c.GetComponent<BodyPart>();
                if (bp != null) { hitParts.Add(bp); continue; }
                Vector2 d = rb.position - pos;
                float f = 1f - Mathf.Clamp01(d.magnitude / R);
                rb.AddForce((d.normalized * 10f * f + Vector2.up * 2f) * rb.mass, ForceMode2D.Impulse);
            }
            foreach (var bp in hitParts)
            {
                if (bp == null || bp.destroyed) continue;
                Vector2 cp = bp.col.ClosestPoint(pos);
                Vector2 d = (Vector2)bp.transform.position - pos;
                float f = 1f - Mathf.Clamp01((cp - pos).magnitude / R);
                Vector2 dir = d.sqrMagnitude > 0.0001f ? d.normalized : Vector2.up;
                float dmg = 20f + 150f * f * f;
                bp.AddBurn(cp, 5f, f * 0.8f);
                if (f > 0.35f) bp.burning = Mathf.Max(bp.burning, 2.5f);
                bp.owner.Hit(bp, dmg, Dmg.Blast, cp, dir, true);
                if (!bp.destroyed) bp.rb.AddForce(dir * (6f + 18f * f) * bp.rb.mass, ForceMode2D.Impulse);
            }
        }

        void DoFire(float dt)
        {
            fireAcc += dt * 160f;
            int n = (int)fireAcc;
            fireAcc -= n;
            fx.Fire(mouseWorld, n, 1.2f);
            fireTick += dt;
            if (fireTick < 0.1f) return;
            fireTick = 0f;
            var cols = Physics2D.OverlapCircleAll(mouseWorld, 0.7f);
            var seen = new HashSet<BodyPart>();
            foreach (var c in cols)
            {
                var bp = c.GetComponent<BodyPart>();
                if (bp == null || bp.destroyed || seen.Contains(bp)) continue;
                seen.Add(bp);
                bp.burning = Mathf.Max(bp.burning, 4f);
                bp.AddBurn(mouseWorld, 6f, 0.25f);
                bp.owner.Hit(bp, 2.5f, Dmg.Burn, mouseWorld, Vector2.up, false);
            }
        }

        void DoZap(float dt)
        {
            BodyPart target = null;
            float best = 1.6f;
            foreach (var c in Physics2D.OverlapCircleAll(mouseWorld, 1.6f))
            {
                var bp = c.GetComponent<BodyPart>();
                if (bp == null || bp.destroyed) continue;
                float d = Vector2.Distance(c.ClosestPoint(mouseWorld), mouseWorld);
                if (d < best) { best = d; target = bp; }
            }
            flash = Mathf.Max(flash, Random.value < 0.3f ? 0.12f : 0f);
            if (target == null)
            {
                for (int i = 0; i < 2; i++) fx.Bolt(mouseWorld, mouseWorld + Random.insideUnitCircle.normalized * Random.Range(0.5f, 1.2f));
                return;
            }
            var owner = target.owner;
            Vector2 tp = target.col.ClosestPoint(mouseWorld);
            fx.Bolt(mouseWorld, tp);
            // 몸을 타고 흐르는 전류
            int extra = 0;
            foreach (var o in owner.parts)
            {
                if (o == target || !o.Attached || !target.Attached || Random.value < 0.5f) continue;
                fx.Bolt(tp, o.RandomSolidPoint());
                if (++extra >= 2) break;
            }
            fx.Sparks(tp, 2, new Color32(160, 220, 255, 255));
            owner.shockT = 0.25f;
            owner.shockTotal += dt;
            if (owner.shockTotal > 1.2f) owner.SetAfro();
            zapTick += dt;
            if (zapTick >= 0.1f)
            {
                zapTick = 0f;
                owner.Hit(target, 2.4f, Dmg.Shock, tp, Vector2.up, false);
                if (!target.destroyed)
                {
                    target.AddBurn(tp, 3f, 0.1f);
                    target.BurnRandom(0.02f);
                    if (Random.value < 0.4f) fx.Smoke(target.transform.position, 1);
                }
            }
        }

        void StartGrab()
        {
            Rigidbody2D rb = null;
            float best = 0.35f;
            foreach (var c in Physics2D.OverlapCircleAll(mouseWorld, 0.35f))
            {
                if (c.attachedRigidbody == null || c.GetComponent<EnvSurface>() != null) continue;
                float d = c.OverlapPoint(mouseWorld) ? 0f : Vector2.Distance(c.ClosestPoint(mouseWorld), mouseWorld);
                if (d < best) { best = d; rb = c.attachedRigidbody; }
            }
            if (rb == null) return;
            grabJ = rb.gameObject.AddComponent<TargetJoint2D>();
            grabJ.autoConfigureTarget = false;
            grabJ.anchor = rb.transform.InverseTransformPoint(mouseWorld);
            grabJ.target = mouseWorld;
            grabJ.maxForce = 3000f;
            grabJ.frequency = 7f;
            grabJ.dampingRatio = 0.6f;
            var bp = rb.GetComponent<BodyPart>();
            if (bp != null && bp.owner != null)
            {
                grabDoll = bp.owner;
                grabDoll.grabbed = true;
                grabDoll.Say(Ragdoll.GrabLine(), 1.4f);
            }
            Play(Sfx.Whoosh, 0.4f, 0.1f);
        }

        void EndGrab()
        {
            if (grabJ != null) Destroy(grabJ);
            grabJ = null;
            if (grabDoll != null)
            {
                grabDoll.grabbed = false;
                grabDoll.stun = Mathf.Max(grabDoll.stun, 1.2f);
            }
            grabDoll = null;
        }

        // ---------------- UI ----------------
        static Texture2D Solid(Color c)
        {
            var t = new Texture2D(1, 1);
            t.SetPixel(0, 0, c);
            t.Apply();
            return t;
        }

        static Texture2D Boxed(Color fill, Color border)
        {
            var t = new Texture2D(3, 3);
            t.filterMode = FilterMode.Point;
            for (int y = 0; y < 3; y++)
                for (int x = 0; x < 3; x++)
                    t.SetPixel(x, y, (x == 1 && y == 1) ? fill : border);
            t.Apply();
            return t;
        }

        void EnsureStyles()
        {
            if (sLabel != null) return;
            try
            {
                font = Font.CreateDynamicFontFromOSFont(new[]
                {
                    "Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "AppleGothic",
                    "NanumGothic", "Noto Sans CJK KR", "Noto Sans KR", "Arial"
                }, 16);
            }
            catch (System.Exception e)
            {
                Debug.LogWarning("[Ttajji] 한글 폰트 로드 실패, 기본 폰트 사용: " + e.Message);
                font = null;
            }
            texWhite = Solid(Color.white);
            texPanel = Boxed(new Color(0.08f, 0.07f, 0.1f, 0.85f), new Color(0f, 0f, 0f, 1f));
            texBubble = Boxed(new Color(1f, 1f, 1f, 0.97f), new Color(0.1f, 0.08f, 0.1f, 1f));
            texBtn = Boxed(new Color(0.16f, 0.15f, 0.2f, 0.92f), new Color(0.03f, 0.03f, 0.04f, 1f));
            texBtnOn = Boxed(new Color(0.85f, 0.2f, 0.3f, 0.95f), new Color(1f, 0.9f, 0.5f, 1f));

            sLabel = new GUIStyle(GUI.skin.label);
            if (font != null) sLabel.font = font;
            sLabel.fontStyle = FontStyle.Bold;
            sLabel.alignment = TextAnchor.MiddleLeft;
            sLabel.wordWrap = false;
            sLabel.clipping = TextClipping.Overflow;

            sCenter = new GUIStyle(sLabel);
            sCenter.alignment = TextAnchor.MiddleCenter;

            sBubble = new GUIStyle(sCenter);
            sBubble.normal.background = texBubble;
            sBubble.normal.textColor = new Color(0.1f, 0.08f, 0.1f);
            sBubble.border = new RectOffset(1, 1, 1, 1);

            sBtn = new GUIStyle(GUI.skin.button);
            if (font != null) sBtn.font = font;
            sBtn.fontStyle = FontStyle.Bold;
            sBtn.normal.background = texBtn;
            sBtn.hover.background = texBtn;
            sBtn.active.background = texBtnOn;
            sBtn.normal.textColor = Color.white;
            sBtn.hover.textColor = new Color(1f, 0.9f, 0.5f);
            sBtn.border = new RectOffset(1, 1, 1, 1);

            sBtnOn = new GUIStyle(sBtn);
            sBtnOn.normal.background = texBtnOn;
            sBtnOn.hover.background = texBtnOn;
        }

        void Shadow(Rect r, string t, GUIStyle s, Color c)
        {
            float o = Mathf.Max(1f, scale * 0.5f);
            s.normal.textColor = new Color(0f, 0f, 0f, c.a * 0.9f);
            GUI.Label(new Rect(r.x + o, r.y + o, r.width, r.height), t, s);
            s.normal.textColor = c;
            GUI.Label(r, t, s);
        }

        void OnGUI()
        {
            ComputeView();
            if (Event.current.type == EventType.Repaint && rt != null)
            {
                GUI.DrawTexture(viewRect, rt, ScaleMode.StretchToFill, false);
                if (flash > 0f)
                {
                    GUI.color = new Color(1f, 1f, 1f, flash);
                    GUI.DrawTexture(viewRect, Texture2D.whiteTexture);
                    GUI.color = Color.white;
                }
            }
            EnsureStyles();
            int fs = Mathf.Max(10, Mathf.RoundToInt(scale * 4.6f));
            sLabel.fontSize = fs;
            sCenter.fontSize = fs;
            sBubble.fontSize = fs;
            sBtn.fontSize = Mathf.Max(9, Mathf.RoundToInt(scale * 3.8f));
            sBtnOn.fontSize = sBtn.fontSize;

            DrawSpeech();
            DrawPops();
            DrawHud();
            DrawToolbar();
            DrawTopButtons();
            DrawBanner();
            DrawHelp();
        }

        void DrawSpeech()
        {
            if (doll == null || doll.speechT <= 0f || string.IsNullOrEmpty(doll.speech) || !Ragdoll.Alive(doll.head)) return;
            Vector2 g = WorldToGui((Vector2)doll.head.transform.position + new Vector2(0f, 1.05f));
            var content = new GUIContent(doll.speech);
            Vector2 size = sBubble.CalcSize(content);
            size.x += scale * 6f;
            size.y += scale * 2f;
            var r = new Rect(g.x - size.x * 0.5f, g.y - size.y, size.x, size.y);
            r.x = Mathf.Clamp(r.x, viewRect.x + 2, viewRect.xMax - r.width - 2);
            r.y = Mathf.Max(viewRect.y + 2, r.y);
            GUI.Label(r, content, sBubble);
        }

        void DrawPops()
        {
            int baseFs = sCenter.fontSize;
            foreach (var p in pops)
            {
                Vector2 g = WorldToGui(p.w + new Vector2(0f, p.t * 1.1f));
                var c = p.col;
                c.a = 1f - Mathf.Clamp01((p.t - 0.5f) / 0.4f);
                sCenter.fontSize = p.big ? Mathf.RoundToInt(baseFs * 1.5f) : baseFs;
                Shadow(new Rect(g.x - 60, g.y - 20, 120, 40), p.text, sCenter, c);
            }
            sCenter.fontSize = baseFs;
        }

        void DrawHud()
        {
            GUI.DrawTexture(V(4, 4, 96, 34), texPanel);
            Shadow(V(8, 5, 90, 9), "스트레스 " + Mathf.CeilToInt(stress) + "%", sLabel, Color.white);
            GUI.DrawTexture(V(8, 15, 88, 5), texWhite, ScaleMode.StretchToFill, false, 0, new Color(0.15f, 0.15f, 0.18f), 0, 0);
            Color bar = Color.Lerp(new Color(0.3f, 1f, 0.45f), new Color(1f, 0.2f, 0.25f), stress / 100f);
            GUI.DrawTexture(V(8, 15, 88f * stress / 100f, 5), texWhite, ScaleMode.StretchToFill, false, 0, bar, 0, 0);
            Shadow(V(8, 25, 90, 9), "처치 " + kills + "  ·  절단 " + severs, sLabel, new Color(0.85f, 0.85f, 0.9f));
            if (combo >= 3)
            {
                int fs = sLabel.fontSize;
                sLabel.fontSize = Mathf.RoundToInt(fs * (1.3f + 0.15f * Mathf.Sin(Time.unscaledTime * 20f)));
                Shadow(V(8, 40, 120, 14), combo + " COMBO!", sLabel, new Color(1f, 0.85f, 0.2f));
                sLabel.fontSize = fs;
            }
        }

        void DrawToolbar()
        {
            for (int i = 0; i < 8; i++)
            {
                var r = ToolRect(i);
                if (GUI.Button(r, GUIContent.none, i == (int)tool ? sBtnOn : sBtn)) SelectTool((Tool)i);
                if (Event.current.type == EventType.Repaint)
                {
                    float isz = 12 * scale;
                    GUI.DrawTexture(new Rect(r.x + (r.width - isz) * 0.5f, r.y + 1.5f * scale, isz, isz), iconTex[i]);
                }
                int fs = sCenter.fontSize;
                sCenter.fontSize = Mathf.Max(8, Mathf.RoundToInt(scale * 3.2f));
                Shadow(new Rect(r.x, r.y + 13.5f * scale, r.width, 6 * scale), ToolNames[i], sCenter, Color.white);
                sLabel.fontSize = Mathf.Max(8, Mathf.RoundToInt(scale * 3f));
                Shadow(new Rect(r.x + 1.5f * scale, r.y + 0.5f * scale, 6 * scale, 5 * scale), (i + 1).ToString(), sLabel, new Color(1f, 1f, 1f, 0.7f));
                sLabel.fontSize = fs;
                sCenter.fontSize = fs;
            }
            Shadow(V(0, 148, Cfg.ViewW, 8), ToolTips[(int)tool], sCenter, new Color(1f, 1f, 1f, 0.85f));
        }

        void DrawTopButtons()
        {
            if (GUI.Button(TopRect(0), "새 녀석 [R]", sBtn)) Spawn();
            if (GUI.Button(TopRect(1), "청소 [C]", sBtn)) Clean();
            if (GUI.Button(TopRect(2), GoreFX.Mild ? "순한맛 [V]" : "매운맛 [V]", GoreFX.Mild ? sBtn : sBtnOn)) ToggleMild();
            if (doll != null && doll.dead && Mathf.Repeat(Time.unscaledTime, 1f) < 0.7f)
                Shadow(V(0, 128, Cfg.ViewW, 12), "[R] 다음 얄밉이 소환!", sCenter, new Color(1f, 0.9f, 0.3f));
        }

        void DrawBanner()
        {
            if (banners.Count == 0) return;
            var b = banners[0];
            float t = bannerT;
            float k = t < 0.12f ? Mathf.Lerp(1.8f, 1f, t / 0.12f) : 1f;
            var c = b.col;
            c.a = 1f - Mathf.Clamp01((t - (b.dur - 0.25f)) / 0.25f);
            int fs = sCenter.fontSize;
            sCenter.fontSize = Mathf.RoundToInt(scale * 9f * k);
            Shadow(V(0, 52, Cfg.ViewW, 20), b.text, sCenter, c);
            sCenter.fontSize = fs;
        }

        void DrawHelp()
        {
            if (helpT <= 0f) return;
            int fs = sCenter.fontSize;
            sCenter.fontSize = Mathf.Max(9, Mathf.RoundToInt(scale * 3.4f));
            Shadow(V(0, 139, Cfg.ViewW, 7), "1~8 / 휠: 도구   R: 새 녀석   C: 청소   V: 순한맛   H: 도움말", sCenter, new Color(1f, 1f, 1f, 0.8f));
            sCenter.fontSize = fs;
        }
    }
}
