using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace LastDrop
{
    /// 전체 UI: 로비/HUD(체력·탄약·자기장·킬피드·미니맵·크로스헤어)/승리/패배.
    public class Hud : MonoBehaviour
    {
        public static Hud I;

        // 패널
        GameObject lobbyPanel, matchPanel, victoryPanel, defeatPanel, planePanel, pausePanel;
        Text victorySub, defeatSub;
        Text startBtnText;               // 출격 버튼 라벨 (섬 생성 중 표시)

        // 매치 HUD
        Image hpFill, armorFill;
        Text hpText, aliveText, killsText, zoneText, ammoText, weaponText, healItemText;
        Text interactText, notifyText, healChannelText;
        Image healChannelFill;
        GameObject healChannelBar;

        // 크로스헤어 / 히트마커 / 피격 방향
        RectTransform crossUp, crossDown, crossLeft, crossRight;
        Image hitMarker;
        float hitMarkerT;
        Image damageVignette;
        float vignetteA;
        RectTransform damageArrow;
        float damageArrowT;
        Vector3 lastDamageFrom;

        // 킬피드 / 알림
        readonly List<string> feed = new List<string>();
        readonly List<float> feedTimes = new List<float>();
        Text feedText;
        readonly List<string> notes = new List<string>();
        readonly List<float> noteTimes = new List<float>();

        // 미니맵
        Camera mapCam;
        RenderTexture mapRT;
        RawImage mapImage;
        RectTransform mapPlayerDot;

        // 스코프 오버레이 / 처치 팝업
        GameObject scopeOverlay;
        Text killPopup;
        float killPopupT;

        public static void Ensure()
        {
            if (I != null) return;
            var canvas = UiKit.EnsureCanvas("HUD", 10);
            canvas.gameObject.AddComponent<Hud>();
        }

        void Awake()
        {
            I = this;
            Build();
            Events.OnKill += OnKill;
            Events.OnNotify += OnNotify;
            Events.OnPlayerHit += OnPlayerHit;
        }

        void OnDestroy()
        {
            Events.OnKill -= OnKill;
            Events.OnNotify -= OnNotify;
            Events.OnPlayerHit -= OnPlayerHit;
            if (I == this) I = null;
        }

        // ────────────────── 구성 ──────────────────
        void Build()
        {
            Transform root = transform;
            lobbyPanel = BuildLobby(root);
            planePanel = BuildPlaneHint(root);
            matchPanel = BuildMatch(root);
            victoryPanel = BuildEnd(root, true);
            defeatPanel = BuildEnd(root, false);
            pausePanel = BuildPause(root);
            BuildMinimap(root);
            BuildScope(root);

            // 처치 팝업 (중앙 상단)
            killPopup = UiKit.Label(root, "", 30, TextAnchor.MiddleCenter, new Color(1f, 0.55f, 0.2f));
            killPopup.fontStyle = FontStyle.Bold;
            UiKit.Set(killPopup.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-300f, 100f), new Vector2(300f, 160f));
        }

        // 스나이퍼 정조준 시 원형 스코프 (검은 마스크 4장 + 십자선)
        void BuildScope(Transform root)
        {
            var p = UiKit.Rect(root, "scope");
            UiKit.Set(p, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            float hole = 260f;   // 중앙 원 반경(px, 1600x900 기준)

            var top = UiKit.Box(p, Color.black);
            UiKit.Set(top.rectTransform, new Vector2(0f, 0.5f), new Vector2(1f, 1f), new Vector2(0f, hole), new Vector2(0f, 0f));
            var bottom = UiKit.Box(p, Color.black);
            UiKit.Set(bottom.rectTransform, new Vector2(0f, 0f), new Vector2(1f, 0.5f), new Vector2(0f, 0f), new Vector2(0f, -hole));
            var left = UiKit.Box(p, Color.black);
            UiKit.Set(left.rectTransform, new Vector2(0f, 0f), new Vector2(0.5f, 1f), new Vector2(0f, 0f), new Vector2(-hole, 0f));
            var right = UiKit.Box(p, Color.black);
            UiKit.Set(right.rectTransform, new Vector2(0.5f, 0f), new Vector2(1f, 1f), new Vector2(hole, 0f), new Vector2(0f, 0f));

            // 원형 렌즈 테두리
            var lens = UiKit.Box(p, new Color(0f, 0f, 0f, 0.35f));
            lens.sprite = UiKit.CircleSprite();
            UiKit.Set(lens.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-hole - 20f, -hole - 20f), new Vector2(hole + 20f, hole + 20f));
            lens.color = new Color(0.05f, 0.05f, 0.06f, 0.25f);

            // 십자선
            var h = UiKit.Box(p, new Color(0f, 0f, 0f, 0.9f));
            UiKit.Set(h.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-hole, -1f), new Vector2(hole, 1f));
            var v = UiKit.Box(p, new Color(0f, 0f, 0f, 0.9f));
            UiKit.Set(v.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-1f, -hole), new Vector2(1f, hole));

            scopeOverlay = p.gameObject;
            scopeOverlay.SetActive(false);
        }

        GameObject BuildLobby(Transform root)
        {
            var p = UiKit.Rect(root, "lobby");
            UiKit.Set(p, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var bg = UiKit.Box(p, new Color(0.03f, 0.05f, 0.09f, 0.92f));
            UiKit.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            bg.raycastTarget = true;

            var title = UiKit.Label(p, "LAST DROP", 84, TextAnchor.MiddleCenter, new Color(1f, 0.8f, 0.25f));
            title.fontStyle = FontStyle.Bold;
            UiKit.Set(title.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-600f, 130f), new Vector2(600f, 270f));

            var sub = UiKit.Label(p, "24인 배틀로얄 — 마지막 1인이 될 때까지", 24, TextAnchor.MiddleCenter, new Color(0.8f, 0.85f, 0.9f));
            UiKit.Set(sub.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-500f, 80f), new Vector2(500f, 130f));

            var controls = UiKit.Label(p,
                "WASD 이동 · Shift 질주 · SPACE 점프/강하/낙하산 · 마우스 조준\n" +
                "좌클릭 사격 · 우클릭 정조준 · R 재장전 · E 줍기 · 1/2 무기 · 3 붕대 · 4 구급상자 · ESC 일시정지",
                17, TextAnchor.MiddleCenter, new Color(0.6f, 0.66f, 0.72f));
            UiKit.Set(controls.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-620f, -30f), new Vector2(620f, 70f));

            var start = UiKit.TextButton(p, "출격", 30, new Color(0.85f, 0.5f, 0.1f), Color.white,
                () => { if (Game.I != null) Game.I.StartMatch(); });
            UiKit.Set((RectTransform)start.transform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-130f, -140f), new Vector2(130f, -70f));
            startBtnText = start.GetComponentInChildren<Text>();

            return p.gameObject;
        }

        GameObject BuildPlaneHint(Transform root)
        {
            var p = UiKit.Rect(root, "planeHint");
            UiKit.Set(p, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var t = UiKit.Label(p, "SPACE — 강하!", 40, TextAnchor.MiddleCenter, new Color(1f, 0.9f, 0.4f));
            t.fontStyle = FontStyle.Bold;
            UiKit.Set(t.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-400f, -220f), new Vector2(400f, -140f));
            p.gameObject.SetActive(false);
            return p.gameObject;
        }

        GameObject BuildMatch(Transform root)
        {
            var p = UiKit.Rect(root, "match");
            UiKit.Set(p, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            // 좌하단: 체력/방어구 바
            var hpBg = UiKit.Bar(p, new Color(0f, 0f, 0f, 0.6f), new Color(0.9f, 0.28f, 0.25f), out hpFill);
            UiKit.Set(hpBg.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(24f, 26f), new Vector2(360f, 52f));
            hpText = UiKit.Label(hpBg.transform, "100", 16, TextAnchor.MiddleCenter, Color.white);
            UiKit.Set(hpText.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            var armBg = UiKit.Bar(p, new Color(0f, 0f, 0f, 0.55f), new Color(0.45f, 0.62f, 0.9f), out armorFill);
            UiKit.Set(armBg.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(24f, 56f), new Vector2(360f, 70f));

            // 우하단: 무기/탄약/회복템
            weaponText = UiKit.Label(p, "", 22, TextAnchor.LowerRight, Color.white);
            UiKit.Set(weaponText.rectTransform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-420f, 62f), new Vector2(-24f, 96f));
            ammoText = UiKit.Label(p, "", 38, TextAnchor.LowerRight, new Color(1f, 0.95f, 0.8f));
            ammoText.fontStyle = FontStyle.Bold;
            UiKit.Set(ammoText.rectTransform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-420f, 20f), new Vector2(-24f, 64f));
            healItemText = UiKit.Label(p, "", 16, TextAnchor.LowerRight, new Color(0.8f, 0.9f, 0.8f));
            UiKit.Set(healItemText.rectTransform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-420f, 98f), new Vector2(-24f, 122f));

            // 상단 중앙: 생존자/자기장
            aliveText = UiKit.Label(p, "", 26, TextAnchor.UpperCenter, Color.white);
            aliveText.fontStyle = FontStyle.Bold;
            UiKit.Set(aliveText.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(-200f, -56f), new Vector2(200f, -14f));
            zoneText = UiKit.Label(p, "", 18, TextAnchor.UpperCenter, new Color(0.65f, 0.8f, 1f));
            UiKit.Set(zoneText.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(-300f, -84f), new Vector2(300f, -56f));
            killsText = UiKit.Label(p, "", 18, TextAnchor.UpperCenter, new Color(1f, 0.75f, 0.4f));
            UiKit.Set(killsText.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(-200f, -110f), new Vector2(200f, -84f));

            // 우상단: 킬피드
            feedText = UiKit.Label(p, "", 16, TextAnchor.UpperRight, new Color(0.95f, 0.95f, 0.95f));
            UiKit.Set(feedText.rectTransform, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-520f, -220f), new Vector2(-24f, -20f));

            // 하단 중앙: 알림
            notifyText = UiKit.Label(p, "", 20, TextAnchor.LowerCenter, new Color(1f, 0.95f, 0.7f));
            UiKit.Set(notifyText.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(-400f, 120f), new Vector2(400f, 210f));

            // 줍기 안내
            interactText = UiKit.Label(p, "", 20, TextAnchor.MiddleCenter, Color.white);
            UiKit.Set(interactText.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-300f, -120f), new Vector2(300f, -80f));

            // 회복 채널 바
            var hcRt = UiKit.Rect(p, "healBar");
            UiKit.Set(hcRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-140f, -180f), new Vector2(140f, -156f));
            var hcBg = UiKit.Bar(hcRt, new Color(0f, 0f, 0f, 0.65f), new Color(0.4f, 0.9f, 0.45f), out healChannelFill);
            UiKit.Set(hcBg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            healChannelText = UiKit.Label(hcRt, "회복 중...", 14, TextAnchor.MiddleCenter, Color.white);
            UiKit.Set(healChannelText.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            healChannelBar = hcRt.gameObject;
            healChannelBar.SetActive(false);

            // 크로스헤어 (4선분, 산탄 반영)
            crossUp = CrossPart(p); crossDown = CrossPart(p); crossLeft = CrossPart(p); crossRight = CrossPart(p);

            // 히트마커
            hitMarker = UiKit.Box(p, new Color(1f, 1f, 1f, 0f));
            UiKit.Set(hitMarker.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-9f, -9f), new Vector2(9f, 9f));
            hitMarker.rectTransform.localRotation = Quaternion.Euler(0f, 0f, 45f);

            // 피격 비네트 + 방향 화살표
            damageVignette = UiKit.Box(p, new Color(0.85f, 0.1f, 0.1f, 0f));
            UiKit.Set(damageVignette.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var arrowRt = UiKit.Rect(p, "dmgArrow");
            UiKit.Set(arrowRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-20f, 120f), new Vector2(20f, 150f));
            var arrowImg = UiKit.Box(arrowRt, new Color(1f, 0.25f, 0.2f, 0.9f));
            UiKit.Set(arrowImg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            damageArrow = arrowRt;
            damageArrow.gameObject.SetActive(false);

            p.gameObject.SetActive(false);
            return p.gameObject;
        }

        RectTransform CrossPart(Transform parent)
        {
            var img = UiKit.Box(parent, new Color(1f, 1f, 1f, 0.85f));
            UiKit.Set(img.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-1.5f, -8f), new Vector2(1.5f, 8f));
            return img.rectTransform;
        }

        GameObject BuildEnd(Transform root, bool victory)
        {
            var p = UiKit.Rect(root, victory ? "victory" : "defeat");
            UiKit.Set(p, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var bg = UiKit.Box(p, victory ? new Color(0.05f, 0.07f, 0.03f, 0.9f) : new Color(0.08f, 0.02f, 0.02f, 0.9f));
            UiKit.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            bg.raycastTarget = true;

            var head = UiKit.Label(p,
                victory ? "WINNER WINNER\n오늘 저녁은 치킨!" : "탈락...",
                victory ? 56 : 64, TextAnchor.MiddleCenter,
                victory ? new Color(1f, 0.85f, 0.25f) : new Color(0.95f, 0.35f, 0.3f));
            head.fontStyle = FontStyle.Bold;
            UiKit.Set(head.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-500f, 40f), new Vector2(500f, 220f));

            var sub = UiKit.Label(p, "", 26, TextAnchor.MiddleCenter, Color.white);
            UiKit.Set(sub.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-400f, -40f), new Vector2(400f, 30f));
            if (victory) victorySub = sub; else defeatSub = sub;

            var retry = UiKit.TextButton(p, "다시 출격", 24, new Color(0.75f, 0.4f, 0.1f), Color.white,
                () => { if (Game.I != null) Game.I.StartMatch(); });
            UiKit.Set((RectTransform)retry.transform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-120f, -140f), new Vector2(120f, -80f));

            p.gameObject.SetActive(false);
            return p.gameObject;
        }

        GameObject BuildPause(Transform root)
        {
            var p = UiKit.Rect(root, "pause");
            UiKit.Set(p, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var bg = UiKit.Box(p, new Color(0f, 0f, 0f, 0.6f));
            UiKit.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var t = UiKit.Label(p, "일시정지\n\n<size=20>ESC — 계속</size>", 46, TextAnchor.MiddleCenter, Color.white);
            UiKit.Set(t.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            p.gameObject.SetActive(false);
            return p.gameObject;
        }

        void BuildMinimap(Transform root)
        {
            // 미니맵 카메라 (탑다운, RenderTexture)
            mapRT = new RenderTexture(256, 256, 16);
            var camGo = new GameObject("MinimapCam");
            mapCam = camGo.AddComponent<Camera>();
            mapCam.orthographic = true;
            mapCam.orthographicSize = 110f;
            mapCam.targetTexture = mapRT;
            mapCam.clearFlags = CameraClearFlags.SolidColor;
            mapCam.backgroundColor = new Color(0.05f, 0.12f, 0.18f);
            mapCam.cullingMask = ~0;   // 전부 (미니맵 링 포함)
            camGo.transform.rotation = Quaternion.Euler(90f, 0f, 0f);

            // 우상단 원형 미니맵... (사각으로 배치, 심플)
            var frame = UiKit.Box(transform, new Color(0f, 0f, 0f, 0.55f));
            UiKit.Set(frame.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(18f, -246f), new Vector2(246f, -18f));
            var mapGo = new GameObject("map");
            mapImage = mapGo.AddComponent<RawImage>();
            mapGo.transform.SetParent(frame.transform, false);
            mapImage.texture = mapRT;
            mapImage.raycastTarget = false;
            UiKit.Set((RectTransform)mapImage.transform, Vector2.zero, Vector2.one, new Vector2(4f, 4f), new Vector2(-4f, -4f));

            // 플레이어 점 (맵 중앙 고정 — 카메라가 따라가므로)
            var dot = UiKit.Box(frame.transform, new Color(1f, 0.85f, 0.2f));
            UiKit.Set(dot.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-4f, -4f), new Vector2(4f, 4f));
            mapPlayerDot = dot.rectTransform;
        }

        // ────────────────── 이벤트 ──────────────────
        void OnKill(string killer, string victim, string weapon)
        {
            string entry = "<color=#ffcc55>" + killer + "</color>  ▶  " + victim + "  <color=#8899aa>(" + weapon + ")</color>";
            feed.Add(entry);
            feedTimes.Add(Time.time);
            while (feed.Count > 6) { feed.RemoveAt(0); feedTimes.RemoveAt(0); }

            // 내가 처치했으면 팝업 + 사운드
            if (killer == "나")
            {
                if (killPopup != null) killPopup.text = "처치  " + victim;
                killPopupT = 1.4f;
                AudioSynth.PlayKill();
            }
        }

        void OnNotify(string msg)
        {
            notes.Add(msg);
            noteTimes.Add(Time.time);
            while (notes.Count > 3) { notes.RemoveAt(0); noteTimes.RemoveAt(0); }
        }

        void OnPlayerHit() { hitMarkerT = 0.18f; }

        public void DamageFrom(Vector3 worldPos)
        {
            vignetteA = 0.34f;
            lastDamageFrom = worldPos;
            damageArrowT = 1.2f;
        }

        // ────────────────── 갱신 ──────────────────
        void Update()
        {
            var gm = Game.I;
            if (gm == null) return;

            SetActive(lobbyPanel, gm.State == MatchState.Lobby);
            SetActive(matchPanel, gm.State == MatchState.Playing || gm.State == MatchState.Plane);
            SetActive(victoryPanel, gm.State == MatchState.Victory);
            SetActive(defeatPanel, gm.State == MatchState.Defeat);
            SetActive(pausePanel, gm.Paused);

            // 출격 버튼: 섬 생성 완료 전엔 안내 표시
            if (gm.State == MatchState.Lobby && startBtnText != null)
                startBtnText.text = gm.WorldReady ? "출격" : "섬 생성 중...";

            var pc = PlayerController.I;
            SetActive(planePanel, gm.State == MatchState.Plane
                || (pc != null && (pc.MoveState == PlayerController.Move.InPlane)));

            if (gm.State == MatchState.Victory && victorySub != null)
                victorySub.text = "처치 " + gm.PlayerKills + "  ·  생존 " + Game.I.AliveCount + "명 중 1위";
            if (gm.State == MatchState.Defeat && defeatSub != null)
                defeatSub.text = "#" + gm.PlayerRank + " / " + Config.PLAYER_COUNT + "   ·   처치 " + gm.PlayerKills;

            if (gm.State != MatchState.Playing && gm.State != MatchState.Plane) return;
            if (pc == null || pc.C == null) return;

            // 체력/방어구
            UiKit.SetBar(hpFill, pc.C.Hp / Config.MAX_HP);
            UiKit.SetBar(armorFill, pc.C.Armor / 120f);
            if (hpText != null) hpText.text = Mathf.CeilToInt(pc.C.Hp).ToString();

            // 상단
            if (aliveText != null) aliveText.text = "생존  " + gm.AliveCount;
            if (zoneText != null && Zone.I != null) zoneText.text = Zone.I.StatusText();
            if (killsText != null) killsText.text = "처치  " + pc.C.Kills;

            // 무기/탄약
            var gun = pc.C.Gun;
            if (gun != null && gun.Current != null)
            {
                weaponText.text = gun.Current.name + (pc.Slots[1 - pc.ActiveSlot] != null ? "   <color=#667788>[" + pc.Slots[1 - pc.ActiveSlot].name + "]</color>" : "");
                ammoText.text = gun.Reloading ? "재장전..." : gun.MagAmmo + " <size=22>/ " + gun.Reserve + "</size>";
            }
            else
            {
                weaponText.text = "<color=#99aabb>맨손 — 무기를 찾아라</color>";
                ammoText.text = "";
            }
            healItemText.text = "붕대[3] x" + pc.Bandages + "   구급상자[4] x" + pc.Medkits;

            // 줍기 안내
            interactText.text = pc.NearLoot != null ? "[E]  " + pc.NearLoot.Label : "";

            // 회복 채널
            SetActive(healChannelBar, pc.Healing);
            if (pc.Healing) UiKit.SetBar(healChannelFill, pc.HealProgress);

            // 스코프 (저격총 정조준)
            bool scoped = pc.Aiming && gun != null && gun.Current != null && gun.Current.id == "sniper";
            SetActive(scopeOverlay, scoped);

            // 처치 팝업 페이드
            killPopupT -= Time.deltaTime;
            if (killPopup != null)
            {
                var kc = killPopup.color;
                killPopup.color = new Color(kc.r, kc.g, kc.b, Mathf.Clamp01(killPopupT * 1.5f));
            }

            // 크로스헤어 (ADS 시 좁아짐, 스코프 중엔 숨김)
            float gap = pc.Aiming ? 6f : 16f;
            if (crossUp != null)
            {
                bool showCross = pc.MoveState == PlayerController.Move.Ground && !scoped;
                crossUp.gameObject.SetActive(showCross);
                crossDown.gameObject.SetActive(showCross);
                crossLeft.gameObject.SetActive(showCross);
                crossRight.gameObject.SetActive(showCross);
                crossUp.anchoredPosition = new Vector2(0f, gap);
                crossDown.anchoredPosition = new Vector2(0f, -gap);
                crossLeft.anchoredPosition = new Vector2(-gap, 0f);
                crossLeft.localRotation = Quaternion.Euler(0f, 0f, 90f);
                crossRight.anchoredPosition = new Vector2(gap, 0f);
                crossRight.localRotation = Quaternion.Euler(0f, 0f, 90f);
            }

            // 히트마커/비네트/피격 방향
            hitMarkerT -= Time.deltaTime;
            if (hitMarker != null)
                hitMarker.color = new Color(1f, 1f, 1f, hitMarkerT > 0f ? 0.9f : 0f);

            vignetteA = Mathf.MoveTowards(vignetteA, 0f, Time.deltaTime * 0.5f);
            if (damageVignette != null)
                damageVignette.color = new Color(0.85f, 0.1f, 0.1f, vignetteA);

            damageArrowT -= Time.deltaTime;
            if (damageArrow != null)
            {
                bool show = damageArrowT > 0f;
                if (damageArrow.gameObject.activeSelf != show) damageArrow.gameObject.SetActive(show);
                if (show && Camera.main != null)
                {
                    Vector3 to = lastDamageFrom - pc.transform.position;
                    float worldAng = Mathf.Atan2(to.x, to.z) * Mathf.Rad2Deg;
                    float camAng = Camera.main.transform.eulerAngles.y;
                    float rel = worldAng - camAng;
                    damageArrow.localRotation = Quaternion.Euler(0f, 0f, -rel);
                    float rad = 135f;
                    float rr = rel * Mathf.Deg2Rad;
                    damageArrow.anchoredPosition = new Vector2(Mathf.Sin(rr) * rad, Mathf.Cos(rr) * rad);
                }
            }

            // 킬피드/알림 수명
            for (int i = feed.Count - 1; i >= 0; i--)
                if (Time.time - feedTimes[i] > 6f) { feed.RemoveAt(i); feedTimes.RemoveAt(i); }
            if (feedText != null) feedText.text = string.Join("\n", feed.ToArray());

            for (int i = notes.Count - 1; i >= 0; i--)
                if (Time.time - noteTimes[i] > 3f) { notes.RemoveAt(i); noteTimes.RemoveAt(i); }
            if (notifyText != null) notifyText.text = string.Join("\n", notes.ToArray());

            // 미니맵 카메라 추적
            if (mapCam != null)
            {
                Vector3 pp = pc.transform.position;
                mapCam.transform.position = new Vector3(pp.x, 220f, pp.z);
            }
        }

        static void SetActive(GameObject go, bool on)
        {
            if (go != null && go.activeSelf != on) go.SetActive(on);
        }

        // ── 비상 폴백 UI (IMGUI) ─────────────────────
        // 폰트 로드 실패 등으로 UGUI 텍스트가 전부 안 보여도, 최소한의 조작이 가능하도록.
        void OnGUI()
        {
            if (UiKit.DefaultFont() != null) return;   // 정상이면 미사용
            var gm = Game.I;
            if (gm == null) return;

            GUI.Box(new Rect(10, 10, 320, 24), "LAST DROP (font fallback mode)");
            if (gm.State == MatchState.Lobby)
            {
                string label = gm.WorldReady ? "START (출격)" : "Generating island...";
                if (GUI.Button(new Rect(Screen.width / 2 - 90, Screen.height / 2 - 25, 180, 50), label))
                    gm.StartMatch();
            }
            else if (gm.State == MatchState.Victory || gm.State == MatchState.Defeat)
            {
                if (GUI.Button(new Rect(Screen.width / 2 - 90, Screen.height / 2 + 40, 180, 50), "RESTART (R)"))
                    gm.StartMatch();
            }
        }
    }
}
