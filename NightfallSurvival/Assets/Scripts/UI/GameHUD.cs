using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Nightfall
{
    /// 메인 HUD: 타이틀/게임오버/상태바/핫바/자원/배너/토스트/제작 토글. 계약 §7.
    public class GameHUD : MonoBehaviour
    {
        public static GameHUD I;

        public bool CraftingOpen { get; private set; }

        // 패널
        GameObject titlePanel, gameOverPanel, pausePanel;
        Text titleBestText, gameOverText, gameOverBestText;

        // 좌상단
        Text dayText, timeText;
        Image hpFill, hungerFill, stamFill;
        Text hpText, hungerText, stamText;

        // 핫바
        Image[] slotBg = new Image[9];
        Image[] slotSel = new Image[9];
        Text[] slotIcon = new Text[9];
        Text[] slotCount = new Text[9];
        string[] slotIconCache = new string[9];
        string[] slotCountCache = new string[9];

        // 자원 스트립 / 획득 알림 / 토스트
        Text resourceText;
        string resourceCache = "";
        Text gainedText;
        readonly List<string> gains = new List<string>();
        readonly List<float> gainTimes = new List<float>();
        Text toastText;
        readonly List<string> toasts = new List<string>();
        readonly List<float> toastTimes = new List<float>();

        // 배너 / 피격 비네트
        Text bannerText;
        Coroutine bannerCo;
        Image damageImg;
        float damageAlpha;

        CraftingPanel craftPanel;

        // 자원 스트립 표시 순서
        static readonly string[] ResourceOrder = { "wood", "stone", "iron", "ingot", "fiber", "hide", "meat", "bone", "arrow", "boss_core" };

        public static void Ensure()
        {
            if (I != null) return;
            var canvas = UIFactory.EnsureCanvas("HUD", 10);
            canvas.gameObject.AddComponent<GameHUD>();
        }

        void Awake()
        {
            I = this;
            BuildUI();
            GameEvents.OnPhaseChange += OnPhaseChange;
            GameEvents.OnDayStart += OnDayStart;
            GameEvents.OnNotify += Toast;
            GameEvents.OnItemGained += OnItemGained;
        }

        void OnDestroy()
        {
            GameEvents.OnPhaseChange -= OnPhaseChange;
            GameEvents.OnDayStart -= OnDayStart;
            GameEvents.OnNotify -= Toast;
            GameEvents.OnItemGained -= OnItemGained;
            if (I == this) I = null;
        }

        // ────────────────────── UI 구성 ──────────────────────

        void BuildUI()
        {
            Transform root = transform;

            // ── 좌상단: Day/시간 ──
            dayText = UIFactory.Label(root, "DAY 1", 28, TextAnchor.UpperLeft, Color.white);
            UIFactory.Set(dayText.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(14f, -46f), new Vector2(300f, -10f));
            timeText = UIFactory.Label(root, "", 16, TextAnchor.UpperLeft, new Color(0.9f, 0.9f, 0.9f));
            UIFactory.Set(timeText.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(14f, -72f), new Vector2(300f, -46f));

            // ── 상태 바 3개 ──
            hpFill = MakeBar(root, -86f, new Color(0.85f, 0.25f, 0.25f), out hpText);
            hungerFill = MakeBar(root, -108f, new Color(0.9f, 0.6f, 0.2f), out hungerText);
            stamFill = MakeBar(root, -130f, new Color(0.35f, 0.8f, 0.4f), out stamText);

            // ── 핫바 (하단 중앙, 9칸 x 56px + 4 간격) ──
            for (int i = 0; i < 9; i++)
            {
                int idx = i;
                float x = (i - 4) * 60f;

                var sel = UIFactory.Box(root, new Color(1f, 0.9f, 0.3f, 0.35f));
                UIFactory.Set(sel.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f),
                    new Vector2(x - 31f, 9f), new Vector2(x + 31f, 71f));
                slotSel[i] = sel;

                var bg = UIFactory.Box(root, new Color(0.08f, 0.08f, 0.12f, 0.85f));
                UIFactory.Set(bg.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f),
                    new Vector2(x - 28f, 12f), new Vector2(x + 28f, 68f));
                bg.raycastTarget = true;
                var btn = bg.gameObject.AddComponent<Button>();
                btn.targetGraphic = bg;
                btn.onClick.AddListener(() => { if (Inventory.I != null) Inventory.I.SelectSlot(idx); });
                slotBg[i] = bg;

                var num = UIFactory.Label(bg.transform, (i + 1).ToString(), 10, TextAnchor.UpperLeft, new Color(0.6f, 0.6f, 0.65f));
                UIFactory.Set(num.rectTransform, Vector2.zero, Vector2.one, new Vector2(4f, 0f), new Vector2(0f, -2f));

                var icon = UIFactory.Label(bg.transform, "", 24, TextAnchor.MiddleCenter, Color.white);
                UIFactory.Set(icon.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
                slotIcon[i] = icon;

                var cnt = UIFactory.Label(bg.transform, "", 13, TextAnchor.LowerRight, Color.white);
                UIFactory.Set(cnt.rectTransform, Vector2.zero, Vector2.one, new Vector2(0f, 2f), new Vector2(-4f, 0f));
                slotCount[i] = cnt;
            }

            // ── 좌하단 자원 스트립 ──
            resourceText = UIFactory.Label(root, "", 15, TextAnchor.LowerLeft, Color.white);
            UIFactory.Set(resourceText.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(14f, 12f), new Vector2(330f, 260f));

            // ── 우하단: 제작 버튼 + 획득 알림 ──
            var craftBtn = UIFactory.TextButton(root, "제작 [E]", 17, new Color(0.15f, 0.15f, 0.22f, 0.9f), Color.white,
                () => SetCraftingOpen(!CraftingOpen));
            UIFactory.Set(((RectTransform)craftBtn.transform), new Vector2(1f, 0f), new Vector2(1f, 0f),
                new Vector2(-136f, 12f), new Vector2(-14f, 54f));

            gainedText = UIFactory.Label(root, "", 14, TextAnchor.LowerRight, new Color(1f, 1f, 0.8f));
            UIFactory.Set(gainedText.rectTransform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-320f, 60f), new Vector2(-14f, 220f));

            // ── 토스트 (하단 중앙, 핫바 위) ──
            toastText = UIFactory.Label(root, "", 16, TextAnchor.LowerCenter, new Color(1f, 0.95f, 0.8f));
            UIFactory.Set(toastText.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(-300f, 80f), new Vector2(300f, 190f));

            // ── 배너 (중앙 대형) ──
            bannerText = UIFactory.Label(root, "", 44, TextAnchor.MiddleCenter, Color.white);
            UIFactory.Set(bannerText.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-400f, 60f), new Vector2(400f, 160f));
            bannerText.fontStyle = FontStyle.Bold;
            SetAlpha(bannerText, 0f);

            // ── 피격 비네트 (풀스크린, 클릭 통과) ──
            damageImg = UIFactory.Box(root, new Color(0.9f, 0.1f, 0.1f, 0f));
            UIFactory.Set(damageImg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            // ── 제작 패널 ──
            craftPanel = CraftingPanel.Create(root);

            // ── 일시정지 오버레이 ──
            pausePanel = BuildPausePanel(root);

            // ── 타이틀 / 게임오버 ──
            titlePanel = BuildTitlePanel(root);
            gameOverPanel = BuildGameOverPanel(root);
        }

        Image MakeBar(Transform root, float y, Color fillColor, out Text label)
        {
            Image fill;
            var bg = UIFactory.Bar(root, new Color(0f, 0f, 0f, 0.6f), fillColor, out fill);
            UIFactory.Set(bg.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f),
                new Vector2(14f, y - 16f), new Vector2(204f, y));
            label = UIFactory.Label(bg.transform, "", 11, TextAnchor.MiddleCenter, Color.white);
            UIFactory.Set(label.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            return fill;
        }

        GameObject BuildPausePanel(Transform root)
        {
            var panel = UIFactory.Rect(root, "pause");
            UIFactory.Set(panel, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var bg = UIFactory.Box(panel, new Color(0f, 0f, 0f, 0.55f));
            UIFactory.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var t = UIFactory.Label(panel, "일시정지\n\n<size=18>ESC — 계속하기</size>", 40, TextAnchor.MiddleCenter, Color.white);
            UIFactory.Set(t.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            panel.gameObject.SetActive(false);
            return panel.gameObject;
        }

        GameObject BuildTitlePanel(Transform root)
        {
            var panel = UIFactory.Rect(root, "title");
            UIFactory.Set(panel, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            var bg = UIFactory.Box(panel, new Color(0.02f, 0.03f, 0.08f, 0.96f));
            UIFactory.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            bg.raycastTarget = true; // 월드 클릭 차단

            var title = UIFactory.Label(panel, "NIGHTFALL SURVIVAL", 56, TextAnchor.MiddleCenter, new Color(1f, 0.85f, 0.4f));
            title.fontStyle = FontStyle.Bold;
            UIFactory.Set(title.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-500f, 120f), new Vector2(500f, 220f));

            var sub = UIFactory.Label(panel, "낮에 모으고, 만들고, 밤을 버텨라", 20, TextAnchor.MiddleCenter, new Color(0.85f, 0.85f, 0.9f));
            UIFactory.Set(sub.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-400f, 78f), new Vector2(400f, 118f));

            var controls = UIFactory.Label(panel,
                "WASD 이동  ·  Shift 달리기  ·  좌클릭 공격/채집  ·  우클릭 막기\n1~9 핫바  ·  E 제작  ·  구조물 선택 후 클릭 설치  ·  ESC 일시정지",
                15, TextAnchor.MiddleCenter, new Color(0.65f, 0.68f, 0.75f));
            UIFactory.Set(controls.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-500f, -20f), new Vector2(500f, 60f));

            var start = UIFactory.TextButton(panel, "게임 시작", 22, new Color(0.85f, 0.55f, 0.15f), Color.white,
                () => { if (GameManager.I != null) GameManager.I.StartGame(); });
            UIFactory.Set((RectTransform)start.transform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-110f, -110f), new Vector2(110f, -54f));

            titleBestText = UIFactory.Label(panel, "", 16, TextAnchor.MiddleCenter, new Color(0.7f, 0.7f, 0.75f));
            UIFactory.Set(titleBestText.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-300f, -160f), new Vector2(300f, -120f));

            return panel.gameObject;
        }

        GameObject BuildGameOverPanel(Transform root)
        {
            var panel = UIFactory.Rect(root, "gameover");
            UIFactory.Set(panel, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            var bg = UIFactory.Box(panel, new Color(0.08f, 0.01f, 0.02f, 0.93f));
            UIFactory.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            bg.raycastTarget = true;

            var head = UIFactory.Label(panel, "밤을 넘기지 못했다", 46, TextAnchor.MiddleCenter, new Color(0.95f, 0.3f, 0.3f));
            head.fontStyle = FontStyle.Bold;
            UIFactory.Set(head.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-500f, 90f), new Vector2(500f, 180f));

            gameOverText = UIFactory.Label(panel, "", 24, TextAnchor.MiddleCenter, Color.white);
            UIFactory.Set(gameOverText.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-400f, 20f), new Vector2(400f, 80f));

            gameOverBestText = UIFactory.Label(panel, "", 16, TextAnchor.MiddleCenter, new Color(0.75f, 0.75f, 0.8f));
            UIFactory.Set(gameOverBestText.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-300f, -20f), new Vector2(300f, 16f));

            var retry = UIFactory.TextButton(panel, "다시 시작 (R)", 20, new Color(0.7f, 0.2f, 0.2f), Color.white,
                () => { if (GameManager.I != null) GameManager.I.StartGame(); });
            UIFactory.Set((RectTransform)retry.transform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-110f, -100f), new Vector2(110f, -48f));

            panel.gameObject.SetActive(false);
            return panel.gameObject;
        }

        // ────────────────────── 공개 API ──────────────────────

        public void ShowBanner(string text, Color color, float dur = 2.2f)
        {
            if (bannerText == null) return;
            if (bannerCo != null) StopCoroutine(bannerCo);
            bannerCo = StartCoroutine(CoBanner(text, color, dur));
        }

        IEnumerator CoBanner(string text, Color color, float dur)
        {
            bannerText.text = text;
            float fade = 0.25f;
            float e = 0f;
            while (e < fade)
            {
                e += Time.deltaTime;
                bannerText.color = new Color(color.r, color.g, color.b, Mathf.Clamp01(e / fade));
                yield return null;
            }
            e = 0f;
            float hold = Mathf.Max(0.5f, dur - fade * 2f);
            while (e < hold) { e += Time.deltaTime; yield return null; }
            e = 0f;
            while (e < fade)
            {
                e += Time.deltaTime;
                bannerText.color = new Color(color.r, color.g, color.b, 1f - Mathf.Clamp01(e / fade));
                yield return null;
            }
            SetAlpha(bannerText, 0f);
            bannerCo = null;
        }

        public void Toast(string msg)
        {
            toasts.Add(msg);
            toastTimes.Add(Time.time);
            while (toasts.Count > 4) { toasts.RemoveAt(0); toastTimes.RemoveAt(0); }
        }

        public void DamageFlash()
        {
            damageAlpha = 0.28f;
        }

        public void SetCraftingOpen(bool open)
        {
            CraftingOpen = open;
            if (craftPanel != null) craftPanel.SetOpen(open);
        }

        // ────────────────────── 이벤트 ──────────────────────

        void OnPhaseChange(Phase p)
        {
            if (p == Phase.Dusk) ShowBanner("해가 저물고 있다...", new Color(1f, 0.6f, 0.25f));
            else if (p == Phase.Night) ShowBanner("밤이 왔다 — 살아남아라", new Color(1f, 0.25f, 0.25f), 2.6f);
            else if (p == Phase.Dawn) ShowBanner("동이 튼다", new Color(0.6f, 0.8f, 1f));
        }

        void OnDayStart(int day)
        {
            ShowBanner("DAY " + day, Color.white);
        }

        void OnItemGained(string id, int n)
        {
            ItemDef def = DB.Item(id);
            gains.Add("+" + n + " " + (def != null ? def.name : id));
            gainTimes.Add(Time.time);
            while (gains.Count > 6) { gains.RemoveAt(0); gainTimes.RemoveAt(0); }
        }

        // ────────────────────── 매 프레임 갱신 ──────────────────────

        void Update()
        {
            var gm = GameManager.I;
            if (gm == null) return;

            SetActiveIfChanged(titlePanel, gm.State == GameState.Title);
            SetActiveIfChanged(gameOverPanel, gm.State == GameState.GameOver);
            SetActiveIfChanged(pausePanel, gm.State == GameState.Playing && gm.Paused);

            if (gm.State == GameState.Title)
            {
                if (titleBestText != null)
                    titleBestText.text = gm.BestDay > 0 ? "최고 기록: DAY " + gm.BestDay : "Enter 또는 버튼으로 시작";
                return;
            }
            if (gm.State == GameState.GameOver)
            {
                if (gameOverText != null) gameOverText.text = "DAY " + gm.Day + " 에서 쓰러졌다";
                if (gameOverBestText != null) gameOverBestText.text = "최고 기록: DAY " + gm.BestDay;
                if (CraftingOpen) SetCraftingOpen(false);
                return;
            }

            // ── Playing ──
            // E/Tab 제작 토글
            if (!gm.Paused && (Input.GetKeyDown(KeyCode.E) || Input.GetKeyDown(KeyCode.Tab)))
                SetCraftingOpen(!CraftingOpen);

            // Day/시간 (밤엔 붉은 톤)
            var cyc = DayNightCycle.I;
            if (dayText != null) dayText.text = "DAY " + gm.Day;
            if (timeText != null && cyc != null)
            {
                timeText.text = cyc.Label();
                timeText.color = cyc.IsNight ? new Color(1f, 0.55f, 0.55f) : new Color(0.9f, 0.9f, 0.9f);
            }

            // 상태 바
            var stats = PlayerStats.I;
            if (stats != null)
            {
                UIFactory.SetBar(hpFill, stats.Hp / Config.MAX_HP);
                UIFactory.SetBar(hungerFill, stats.Hunger / Config.MAX_HUNGER);
                UIFactory.SetBar(stamFill, stats.Stamina / Config.MAX_STAMINA);
                if (hpText != null) hpText.text = "HP " + Mathf.CeilToInt(stats.Hp) + "/" + (int)Config.MAX_HP;
                if (hungerText != null) hungerText.text = "허기 " + Mathf.CeilToInt(stats.Hunger) + "/" + (int)Config.MAX_HUNGER;
                if (stamText != null) stamText.text = "스태미나 " + Mathf.CeilToInt(stats.Stamina) + "/" + (int)Config.MAX_STAMINA;
            }

            RefreshHotbar();
            RefreshResources();
            RefreshToasts();
            RefreshGains();

            // 피격 비네트 페이드
            if (damageImg != null)
            {
                damageAlpha = Mathf.MoveTowards(damageAlpha, 0f, Time.deltaTime * 0.7f);
                var c = damageImg.color;
                if (Mathf.Abs(c.a - damageAlpha) > 0.001f)
                    damageImg.color = new Color(c.r, c.g, c.b, damageAlpha);
            }
        }

        void RefreshHotbar()
        {
            var inv = Inventory.I;
            if (inv == null) return;
            for (int i = 0; i < 9; i++)
            {
                string id = inv.Hotbar[i];
                ItemDef def = DB.Item(id);

                string iconStr = "";
                string countStr = "";
                if (def != null)
                {
                    int count = inv.Count(id);
                    bool depleted = (def.type == ItemType.Consumable || def.type == ItemType.Structure) && count <= 0;
                    string hex = ColorUtility.ToHtmlStringRGB(depleted ? def.color * 0.35f : def.color);
                    iconStr = "<color=#" + hex + ">" + def.icon + "</color>";
                    if (def.type == ItemType.Consumable || def.type == ItemType.Structure || def.type == ItemType.Resource)
                        countStr = count.ToString();
                }

                if (slotIconCache[i] != iconStr) { slotIconCache[i] = iconStr; if (slotIcon[i] != null) slotIcon[i].text = iconStr; }
                if (slotCountCache[i] != countStr) { slotCountCache[i] = countStr; if (slotCount[i] != null) slotCount[i].text = countStr; }
                if (slotSel[i] != null && slotSel[i].gameObject.activeSelf != (i == inv.Selected))
                    slotSel[i].gameObject.SetActive(i == inv.Selected);
            }
        }

        void RefreshResources()
        {
            var inv = Inventory.I;
            if (inv == null || resourceText == null) return;
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < ResourceOrder.Length; i++)
            {
                string id = ResourceOrder[i];
                int n = inv.Count(id);
                if (n <= 0) continue;
                ItemDef def = DB.Item(id);
                if (def == null) continue;
                if (sb.Length > 0) sb.Append("\n");
                sb.Append(UIFactory.IconText(def)).Append(" ").Append(def.name).Append(" ").Append(n);
            }
            string s = sb.ToString();
            if (s != resourceCache) { resourceCache = s; resourceText.text = s; }
        }

        void RefreshToasts()
        {
            if (toastText == null) return;
            for (int i = toasts.Count - 1; i >= 0; i--)
                if (Time.time - toastTimes[i] > 2.5f) { toasts.RemoveAt(i); toastTimes.RemoveAt(i); }
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < toasts.Count; i++)
            {
                if (i > 0) sb.Append("\n");
                sb.Append(toasts[i]);
            }
            toastText.text = sb.ToString();
        }

        void RefreshGains()
        {
            if (gainedText == null) return;
            for (int i = gains.Count - 1; i >= 0; i--)
                if (Time.time - gainTimes[i] > 1.2f) { gains.RemoveAt(i); gainTimes.RemoveAt(i); }
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < gains.Count; i++)
            {
                if (i > 0) sb.Append("\n");
                sb.Append(gains[i]);
            }
            gainedText.text = sb.ToString();
        }

        static void SetActiveIfChanged(GameObject go, bool active)
        {
            if (go != null && go.activeSelf != active) go.SetActive(active);
        }

        static void SetAlpha(Text t, float a)
        {
            if (t == null) return;
            var c = t.color;
            t.color = new Color(c.r, c.g, c.b, a);
        }
    }
}
