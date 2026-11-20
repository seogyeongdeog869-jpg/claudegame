using System.Collections.Generic;
using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// All screen output, drawn with IMGUI: the low-res world image, colour grade, fake chromatic ghosting,
    /// locker slits, vignette, heartbeat pulse, film grain, flashes, HUD and every menu screen.
    /// </summary>
    public class GameUI : MonoBehaviour
    {
        struct ToastMsg
        {
            public string Text;
            public float Start;
            public float Duration;
        }

        GameManager gm;
        readonly List<ToastMsg> toasts = new List<ToastMsg>();
        string objective = "";
        float objectiveTime = -100f;
        float flashA;
        Color flashC = new Color(0.6f, 0f, 0f);
        float blinkA;
        float blinkRate = 3f;
        float stateTime;
        Vector2 grainOffset;
        float grainTimer;

        GUIStyle sTitle, sSub, sBody, sSmall, sHud, sPrompt, sButton, sNoteTitle, sNoteBody, sToast, sBig;
        Texture2D btnNormal, btnHover;
        int styleHeight = -1;
        bool styleKorean;
        float u = 1f;

        static readonly Color Amber = new Color(1f, 0.62f, 0.22f);
        static readonly Color Bone = new Color(0.86f, 0.88f, 0.82f);
        static readonly Color BloodRed = new Color(0.72f, 0.05f, 0.04f);

        void Awake()
        {
            gm = GetComponent<GameManager>();
            useGUILayout = false; // only GUI.* calls are used: skip the Layout pass
        }

        // ------------------------------------------------------------------ API
        public void Toast(string text, float duration = 3.5f)
        {
            toasts.Add(new ToastMsg { Text = text, Start = Time.unscaledTime, Duration = duration });
            if (toasts.Count > 4) toasts.RemoveAt(0);
        }

        public void ClearToasts() { toasts.Clear(); }

        public void Flash(Color c, float alpha)
        {
            flashC = c;
            flashA = Mathf.Max(flashA, alpha);
        }

        /// <summary>Short fade from black that hides a camera cut (entering / leaving lockers).</summary>
        public void Blink(float duration)
        {
            blinkA = 1f;
            blinkRate = 1f / Mathf.Max(0.05f, duration);
        }

        public void SetObjective(string text)
        {
            objective = text;
            objectiveTime = Time.unscaledTime;
        }

        public void OnStateChanged(GameState s)
        {
            stateTime = Time.unscaledTime;
        }

        void Update()
        {
            float dt = Time.unscaledDeltaTime;
            flashA = Mathf.MoveTowards(flashA, 0f, dt * 0.9f);
            blinkA = Mathf.MoveTowards(blinkA, 0f, dt * blinkRate);
            grainTimer -= dt;
            if (grainTimer <= 0f)
            {
                grainTimer = 1f / 24f;
                grainOffset = new Vector2(Random.value, Random.value);
            }
        }

        // ------------------------------------------------------------------ styles
        void EnsureStyles()
        {
            if (styleHeight == Screen.height && styleKorean == L.Korean && sBody != null) return;
            styleHeight = Screen.height;
            styleKorean = L.Korean;
            u = Mathf.Max(0.5f, Screen.height / 720f);
            Font f = L.Korean ? L.UIFont : null;

            sBody = Make(f, 19, FontStyle.Normal, TextAnchor.UpperCenter, true);
            sTitle = Make(f, 78, FontStyle.Bold, TextAnchor.MiddleCenter, false);
            sSub = Make(f, 22, FontStyle.Normal, TextAnchor.MiddleCenter, false);
            sSmall = Make(f, 15, FontStyle.Normal, TextAnchor.MiddleCenter, true);
            sHud = Make(f, 18, FontStyle.Bold, TextAnchor.UpperLeft, false);
            sPrompt = Make(f, 20, FontStyle.Bold, TextAnchor.MiddleCenter, false);
            sToast = Make(f, 20, FontStyle.Normal, TextAnchor.MiddleCenter, true);
            sBig = Make(f, 58, FontStyle.Bold, TextAnchor.MiddleCenter, false);
            sNoteTitle = Make(f, 24, FontStyle.Bold, TextAnchor.UpperLeft, true);
            sNoteBody = Make(f, 20, FontStyle.Normal, TextAnchor.UpperLeft, true);

            if (btnNormal == null)
            {
                btnNormal = Solid(new Color(0.08f, 0.09f, 0.085f, 0.92f));
                btnHover = Solid(new Color(0.32f, 0.05f, 0.04f, 0.95f));
            }
            sButton = new GUIStyle(GUI.skin.button)
            {
                font = f,
                fontSize = Mathf.RoundToInt(20 * u),
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.MiddleCenter
            };
            sButton.normal.background = btnNormal;
            sButton.hover.background = btnHover;
            sButton.active.background = btnHover;
            sButton.focused.background = btnNormal;
            sButton.normal.textColor = Bone;
            sButton.hover.textColor = Color.white;
            sButton.active.textColor = Color.white;
            sButton.focused.textColor = Bone;
            sButton.border = new RectOffset(0, 0, 0, 0);
        }

        GUIStyle Make(Font f, int size, FontStyle fs, TextAnchor a, bool wrap)
        {
            var s = new GUIStyle(GUI.skin.label)
            {
                font = f,
                fontSize = Mathf.RoundToInt(size * u),
                fontStyle = fs,
                alignment = a,
                wordWrap = wrap,
                richText = false
            };
            s.normal.textColor = Color.white;
            return s;
        }

        static Texture2D Solid(Color c)
        {
            var t = new Texture2D(1, 1, TextureFormat.RGBA32, false);
            t.SetPixel(0, 0, c);
            t.Apply();
            return t;
        }

        // ------------------------------------------------------------------ drawing helpers
        static void Fill(Rect r, Color c)
        {
            var old = GUI.color;
            GUI.color = c;
            GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = old;
        }

        void Text(Rect r, string text, GUIStyle s, Color c, float shadow = 2f)
        {
            var old = GUI.color;
            if (shadow > 0f)
            {
                GUI.color = new Color(0f, 0f, 0f, c.a * 0.85f);
                GUI.Label(new Rect(r.x + shadow * u, r.y + shadow * u, r.width, r.height), text, s);
            }
            GUI.color = c;
            GUI.Label(r, text, s);
            GUI.color = old;
        }

        Rect Centered(float y, float w, float h)
        {
            return new Rect((Screen.width - w * u) * 0.5f, y * u, w * u, h * u);
        }

        static string FormatTime(float t)
        {
            int s = Mathf.FloorToInt(t);
            return (s / 60).ToString("00") + ":" + (s % 60).ToString("00");
        }

        // ------------------------------------------------------------------ main
        void OnGUI()
        {
            if (gm == null) return;
            EnsureStyles();
            GUI.depth = 0;

            if (Event.current.type == EventType.Repaint) DrawWorld();

            switch (gm.State)
            {
                case GameState.Title: DrawTitle(); break;
                case GameState.Playing: DrawHud(); break;
                case GameState.Reading: DrawHud(); DrawNote(); break;
                case GameState.Paused: DrawPause(); break;
                case GameState.Caught: break;
                case GameState.Dead: DrawDead(); break;
                case GameState.Won: DrawWon(); break;
            }
            GUI.color = Color.white;
        }

        void DrawWorld()
        {
            var full = new Rect(0f, 0f, Screen.width, Screen.height);
            var rt = gm.Retro != null ? gm.Retro.Texture : null;
            float fear = gm.Fear;
            bool caught = gm.State == GameState.Caught;

            Vector2 shake = caught ? Random.insideUnitCircle * 9f * u : Vector2.zero;
            Rect img = new Rect(full.x + shake.x, full.y + shake.y, full.width, full.height);
            if (rt != null)
            {
                // sickly green grade
                GUI.color = new Color(0.84f, 1f, 0.88f, 1f);
                GUI.DrawTexture(img, rt, ScaleMode.StretchToFill, false);

                // fake chromatic aberration: tinted ghost copies with fear
                float ca = Mathf.Clamp01((fear - 0.35f) / 0.65f) + (caught ? 0.7f : 0f);
                if (ca > 0.01f)
                {
                    float px = (2f + 6f * ca) * u;
                    GUI.color = new Color(1f, 0.1f, 0.1f, 0.2f * Mathf.Min(1f, ca));
                    GUI.DrawTexture(new Rect(img.x + px, img.y, img.width, img.height), rt, ScaleMode.StretchToFill, true);
                    GUI.color = new Color(0.1f, 0.9f, 1f, 0.14f * Mathf.Min(1f, ca));
                    GUI.DrawTexture(new Rect(img.x - px, img.y, img.width, img.height), rt, ScaleMode.StretchToFill, true);
                }
            }
            else
            {
                Fill(full, Color.black);
            }

            // view through the locker vents
            if (gm.Player != null && gm.Player.IsHidden && !caught)
            {
                GUI.color = Color.white;
                GUI.DrawTexture(full, ProcTextures.LockerSlits, ScaleMode.StretchToFill, true);
            }

            // vignette (stronger with fear)
            float vig = 0.6f + 0.4f * fear;
            GUI.color = new Color(0f, 0f, 0f, vig);
            GUI.DrawTexture(full, ProcTextures.Vignette, ScaleMode.StretchToFill, true);
            if (fear > 0.4f)
            {
                GUI.color = new Color(0f, 0f, 0f, (fear - 0.4f) * 1.2f);
                GUI.DrawTexture(full, ProcTextures.Vignette, ScaleMode.StretchToFill, true);
            }

            // red pulse on each heartbeat when it is close
            if (gm.Audio != null)
            {
                float beat = Mathf.Exp(-(Time.unscaledTime - gm.Audio.LastBeatTime) * 6f);
                float pulse = beat * Mathf.Clamp01((fear - 0.45f) / 0.55f);
                if (pulse > 0.01f)
                {
                    GUI.color = new Color(0.55f, 0f, 0f, 0.55f * pulse);
                    GUI.DrawTexture(full, ProcTextures.Vignette, ScaleMode.StretchToFill, true);
                }
            }

            // film grain, one noise texel per low-res pixel
            var grain = ProcTextures.Grain;
            var g = grain[Mathf.FloorToInt(Time.unscaledTime * 24f) % grain.Length];
            float tx = rt != null ? rt.width / 128f : Screen.width / 256f;
            float ty = rt != null ? rt.height / 128f : Screen.height / 256f;
            GUI.color = new Color(1f, 1f, 1f, 0.85f + 0.15f * fear);
            GUI.DrawTextureWithTexCoords(full, g, new Rect(grainOffset.x, grainOffset.y, tx, ty), true);

            if (flashA > 0.001f) Fill(full, new Color(flashC.r, flashC.g, flashC.b, Mathf.Clamp01(flashA)));
            if (blinkA > 0.001f) Fill(full, new Color(0f, 0f, 0f, Mathf.Clamp01(blinkA)));
            if (caught)
            {
                float k = Mathf.Clamp01((Time.unscaledTime - stateTime - 1.2f) / 0.5f);
                if (k > 0f) Fill(full, new Color(0.25f, 0f, 0f, k));
            }
            GUI.color = Color.white;
        }

        // ------------------------------------------------------------------ HUD
        void DrawHud()
        {
            var p = gm.Player;
            if (p == null) return;
            float m = 22f * u;

            // fuses
            Text(new Rect(m, m, 400f * u, 30f * u), L.T("퓨즈  ", "FUSES  ") + gm.Fuses + " / " + GameManager.FusesNeeded, sHud, Bone);
            for (int i = 0; i < GameManager.FusesNeeded; i++)
            {
                var r = new Rect(m + i * 22f * u, m + 30f * u, 16f * u, 8f * u);
                Fill(new Rect(r.x - u, r.y - u, r.width + 2f * u, r.height + 2f * u), new Color(0f, 0f, 0f, 0.7f));
                Fill(r, i < gm.Fuses ? Amber : new Color(0.2f, 0.2f, 0.18f, 0.8f));
            }

            // objective (bright for a few seconds after it changes)
            if (!string.IsNullOrEmpty(objective))
            {
                float age = Time.unscaledTime - objectiveTime;
                float a = age < 6f ? 1f : 0.45f;
                Text(new Rect(m, m + 46f * u, 560f * u, 26f * u), objective, sHud, new Color(Bone.r, Bone.g, Bone.b, a));
            }

            // battery
            float barW = 170f * u, barH = 9f * u;
            float y = Screen.height - m - 52f * u;
            var fl = p.Flashlight;
            float bat = fl != null ? fl.Battery / FlashlightController.MaxBattery : 0f;
            Text(new Rect(m, y - 22f * u, 300f * u, 22f * u), L.T("손전등", "FLASHLIGHT") + (fl != null && fl.On && fl.Battery > 0f ? "" : L.T("  (꺼짐)", "  (OFF)")), sHud, Bone);
            Bar(new Rect(m, y, barW, barH), bat, bat < 0.2f ? (Mathf.Repeat(Time.unscaledTime, 0.6f) < 0.3f ? BloodRed : new Color(0.4f, 0.05f, 0.04f)) : Color.Lerp(BloodRed, new Color(0.85f, 0.85f, 0.6f), bat));

            // stamina (only when not full)
            if (p.Stamina < PlayerController.StaminaMax - 0.5f || p.IsSprinting)
            {
                float sy = y + 30f * u;
                Text(new Rect(m, sy - 20f * u, 300f * u, 22f * u), L.T("체력", "STAMINA"), sHud, Bone);
                Color sc = p.Exhausted ? (Mathf.Repeat(Time.unscaledTime, 0.5f) < 0.25f ? BloodRed : new Color(0.35f, 0.05f, 0.05f)) : new Color(0.75f, 0.8f, 0.78f);
                Bar(new Rect(m, sy, barW, barH), p.Stamina / PlayerController.StaminaMax, sc);
            }

            // crosshair + prompt
            float cx = Screen.width * 0.5f, cy = Screen.height * 0.5f;
            if (!p.IsHidden)
            {
                bool focus = p.Focus != null;
                float s = (focus ? 6f : 3f) * u;
                Fill(new Rect(cx - s * 0.5f, cy - s * 0.5f, s, s), new Color(1f, 1f, 1f, focus ? 0.9f : 0.35f));
                if (focus) Text(new Rect(cx - 300f * u, cy + 24f * u, 600f * u, 30f * u), p.Focus.Prompt, sPrompt, Bone);
            }
            else
            {
                Text(new Rect(cx - 300f * u, Screen.height - 70f * u, 600f * u, 30f * u), L.T("숨는 중 — [E] 나가기 · [F] 손전등", "Hiding — [E] leave · [F] flashlight"), sPrompt, new Color(Bone.r, Bone.g, Bone.b, 0.75f));
            }

            DrawToasts();
        }

        void Bar(Rect r, float v, Color c)
        {
            Fill(new Rect(r.x - u, r.y - u, r.width + 2f * u, r.height + 2f * u), new Color(0f, 0f, 0f, 0.75f));
            Fill(r, new Color(0.12f, 0.12f, 0.11f, 0.8f));
            Fill(new Rect(r.x, r.y, r.width * Mathf.Clamp01(v), r.height), c);
        }

        void DrawToasts()
        {
            float now = Time.unscaledTime;
            toasts.RemoveAll(t => now - t.Start > t.Duration);
            float y = Screen.height * 0.68f;
            for (int i = toasts.Count - 1; i >= 0; i--)
            {
                var t = toasts[i];
                float age = now - t.Start;
                float a = Mathf.Clamp01(age / 0.25f) * Mathf.Clamp01((t.Duration - age) / 0.7f);
                Text(new Rect(Screen.width * 0.5f - 420f * u, y, 840f * u, 30f * u), t.Text, sToast, new Color(Bone.r, Bone.g, Bone.b, a));
                y -= 32f * u;
            }
        }

        // ------------------------------------------------------------------ screens
        void DrawTitle()
        {
            Fill(new Rect(0, 0, Screen.width, Screen.height), new Color(0f, 0f, 0f, 0.62f));
            float t = Time.unscaledTime;
            float flick = (Mathf.PerlinNoise(t * 7f, 0.3f) > 0.18f) ? 1f : 0.35f;

            if (L.Korean) Text(Centered(60f, 900f, 60f), "회 진", sSub, new Color(0.8f, 0.8f, 0.75f, 0.9f));
            Text(Centered(100f, 1000f, 100f), "THE ROUNDS", sTitle, new Color(BloodRed.r * flick + 0.1f, BloodRed.g, BloodRed.b, 1f), 4f);
            Text(Centered(190f, 900f, 30f), L.T("청운병원 7층 · 새벽 2시 13분", "Cheongun Hospital · Ward 7 · 02:13 AM"), sSub, new Color(0.7f, 0.74f, 0.7f, 0.9f));

            string story = L.T(
                "당신은 야간 경비원이다. 정전으로 엘리베이터는 멈췄고 병동 출입문은 잠겼다.\n흩어진 퓨즈 4개를 찾아 엘리베이터를 살려 탈출하라.\n\n오늘 밤도 무언가가 회진을 돌고 있다. 들키지 마라.",
                "You are the night guard. The power is out, the elevator is dead and the ward doors are sealed.\nFind the 4 scattered fuses, restore the elevator and get out.\n\nSomething is making its rounds tonight. Do not let it find you.");
            Text(Centered(240f, 820f, 140f), story, sBody, new Color(0.82f, 0.84f, 0.8f, 1f));

#if UNITY_WEBGL && !UNITY_EDITOR
            string crouchKey = "C";
#else
            string crouchKey = "C / Ctrl";
#endif
            string controls = L.T(
                "WASD 이동   ·   마우스 시점   ·   Shift 달리기   ·   " + crouchKey + " 웅크리기\nF 손전등   ·   E 줍기 / 숨기 / 읽기 / 엘리베이터   ·   Esc 일시정지",
                "WASD move   ·   Mouse look   ·   Shift sprint   ·   " + crouchKey + " crouch\nF flashlight   ·   E take / hide / read / elevator   ·   Esc pause");
            Text(Centered(400f, 900f, 60f), controls, sSmall, new Color(0.62f, 0.66f, 0.62f, 1f), 1f);

            float blink = 0.55f + 0.45f * Mathf.Sin(t * 3f);
            Text(Centered(500f, 800f, 40f), L.T("클릭하여 시작", "CLICK TO BEGIN"), sPrompt, new Color(Bone.r, Bone.g, Bone.b, blink));

            string foot = L.T("헤드폰 권장", "Headphones recommended");
            if (gm.BestTime > 0f) foot += "   ·   " + L.T("최고 기록 ", "Best escape ") + FormatTime(gm.BestTime);
            if (L.CanToggle) foot += "   ·   [L] English / 한국어";
            Text(Centered(650f, 900f, 30f), foot, sSmall, new Color(0.5f, 0.52f, 0.5f, 1f), 1f);
        }

        void DrawNote()
        {
            Fill(new Rect(0, 0, Screen.width, Screen.height), new Color(0f, 0f, 0f, 0.6f));
            float w = 500f * u, h = 625f * u;
            var r = new Rect((Screen.width - w) * 0.5f, (Screen.height - h) * 0.5f, w, h);
            GUI.color = Color.white;
            GUI.DrawTexture(r, ProcTextures.NotePaper, ScaleMode.StretchToFill, true);
            Color ink = new Color(0.12f, 0.1f, 0.1f, 1f);
            int i = Mathf.Clamp(gm.OpenNote, 0, Notes.Count - 1);
            Text(new Rect(r.x + 44f * u, r.y + 60f * u, w - 88f * u, 70f * u), Notes.Title(i), sNoteTitle, ink, 0f);
            Text(new Rect(r.x + 44f * u, r.y + 130f * u, w - 88f * u, h - 200f * u), Notes.Body(i), sNoteBody, new Color(0.16f, 0.14f, 0.16f, 1f), 0f);
            Text(new Rect(r.x, r.yMax + 12f * u, w, 28f * u), L.T("[E] / 클릭 — 닫기", "[E] / click — close"), sSmall, Bone, 1f);
        }

        void DrawPause()
        {
            Fill(new Rect(0, 0, Screen.width, Screen.height), new Color(0f, 0f, 0f, 0.72f));
            Text(Centered(120f, 800f, 70f), L.T("일시정지", "PAUSED"), sBig, Bone, 3f);

            if (GUI.Button(Centered(230f, 300f, 50f), L.T("계속하기", "Resume"), sButton)) gm.Resume();

            Text(Centered(310f, 400f, 26f), L.T("마우스 감도  ", "Mouse sensitivity  ") + PlayerController.MouseSensitivity.ToString("0.0"), sSmall, Bone, 1f);
            float sens = GUI.HorizontalSlider(Centered(340f, 360f, 20f), PlayerController.MouseSensitivity, 0.3f, 6f);
            if (!Mathf.Approximately(sens, PlayerController.MouseSensitivity)) PlayerController.MouseSensitivity = sens;

            Text(Centered(375f, 400f, 26f), L.T("음량  ", "Volume  ") + Mathf.RoundToInt(AudioListener.volume * 100f) + "%", sSmall, Bone, 1f);
            float vol = GUI.HorizontalSlider(Centered(405f, 360f, 20f), AudioListener.volume, 0f, 1f);
            if (!Mathf.Approximately(vol, AudioListener.volume)) AudioListener.volume = vol;

            if (GUI.Button(Centered(450f, 300f, 46f), L.T("처음부터 다시", "Restart"), sButton)) gm.Restart();
            if (L.CanToggle && GUI.Button(Centered(506f, 300f, 40f), L.Korean ? "English" : "한국어", sButton)) L.Toggle();

            Text(Centered(600f, 900f, 50f), L.T("클릭하면 마우스가 다시 잠긴다 (브라우저에서는 Esc가 잠금을 해제함)", "Clicking Resume re-locks the mouse (Esc releases it in browsers)"), sSmall, new Color(0.55f, 0.57f, 0.55f, 1f), 1f);
        }

        void DrawDead()
        {
            float age = Time.unscaledTime - stateTime;
            Fill(new Rect(0, 0, Screen.width, Screen.height), new Color(0.03f, 0f, 0f, Mathf.Clamp01(0.75f + age)));
            GUI.color = new Color(0.45f, 0f, 0f, 0.8f);
            GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), ProcTextures.Vignette, ScaleMode.StretchToFill, true);
            float a = Mathf.Clamp01((age - 0.4f) / 1.2f);
            float jitter = age < 2f ? Random.Range(-2f, 2f) * u : 0f;
            var tr = Centered(170f, 1000f, 100f);
            tr.x += jitter;
            Text(tr, L.T("들켰다", "YOU WERE FOUND"), sTitle, new Color(BloodRed.r, BloodRed.g, BloodRed.b, a), 4f);
            Text(Centered(280f, 900f, 30f), L.T("회진하는 자가 오늘 밤의 회진을 마쳤다.", "The Rounder has finished tonight's rounds."), sSub, new Color(0.75f, 0.7f, 0.68f, a));
            Text(Centered(330f, 900f, 30f), L.T("퓨즈 ", "Fuses ") + gm.Fuses + "/" + GameManager.FusesNeeded + "   ·   " + L.T("생존 시간 ", "Survived ") + FormatTime(gm.PlayTime), sSmall, new Color(0.6f, 0.58f, 0.56f, a), 1f);
            if (age > 1.2f)
            {
                if (GUI.Button(Centered(420f, 300f, 54f), L.T("다시 하기", "Retry"), sButton)) gm.Restart();
                Text(Centered(484f, 400f, 26f), "[R]", sSmall, new Color(0.5f, 0.5f, 0.5f, 1f), 1f);
            }
        }

        void DrawWon()
        {
            float age = Time.unscaledTime - stateTime;
            float fade = Mathf.Clamp01((age - 1.2f) / 1.6f);
            Fill(new Rect(0, 0, Screen.width, Screen.height), new Color(0f, 0f, 0f, fade));
            if (age < 2.6f) return;
            float a = Mathf.Clamp01((age - 2.6f) / 1f);
            Text(Centered(170f, 1000f, 100f), L.T("탈출 성공", "YOU ESCAPED"), sTitle, new Color(Bone.r, Bone.g, Bone.b, a), 4f);
            Text(Centered(280f, 900f, 30f), L.T("엘리베이터 문이 닫혔다. 7층의 불빛이 멀어진다.", "The doors close. Ward 7's lights sink away beneath you."), sSub, new Color(0.7f, 0.74f, 0.7f, a));
            string line = L.T("탈출 시간 ", "Escape time ") + FormatTime(gm.PlayTime);
            if (gm.BestTime > 0f) line += "   ·   " + L.T("최고 기록 ", "Best ") + FormatTime(gm.BestTime);
            Text(Centered(330f, 900f, 30f), line, sSmall, new Color(0.6f, 0.62f, 0.6f, a), 1f);
            if (age > 3.2f)
            {
                if (GUI.Button(Centered(420f, 300f, 54f), L.T("다시 하기", "Play again"), sButton)) gm.Restart();
                Text(Centered(484f, 400f, 26f), "[R]", sSmall, new Color(0.5f, 0.5f, 0.5f, 1f), 1f);
            }
        }
    }
}
