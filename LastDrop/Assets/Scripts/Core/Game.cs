using UnityEngine;

namespace LastDrop
{
    /// 매치 상태 머신: 로비 → 수송기 → 플레이 → 승리/패배. 월드 구성/조명/재시작.
    public class Game : MonoBehaviour
    {
        public static Game I;

        public MatchState State { get; private set; }
        public bool Paused { get; private set; }
        public int AliveCount { get; private set; }
        public int PlayerRank { get; private set; }
        public int PlayerKills { get; private set; }

        public Transform WorldRoot { get; private set; }
        public Transform EntityRoot { get; private set; }
        public Transform LootRoot { get; private set; }

        Zone zone;
        int matchSeed;
        bool worldBuilt;
        float lobbyOrbitAngle;
        Camera lobbyCam;

        void Awake()
        {
            I = this;
            Application.targetFrameRate = 120;

            WorldRoot = NewChild("World");
            EntityRoot = NewChild("Entities");
            LootRoot = NewChild("Loot");

            SetupLighting();
            Fx.Ensure(transform);
            AudioSynth.Ensure(transform);
            var zoneGo = new GameObject("Zone");
            zoneGo.transform.SetParent(transform, false);
            zone = zoneGo.AddComponent<Zone>();
            Hud.Ensure();

            matchSeed = (int)(System.DateTime.Now.Ticks % 100000);
            BuildWorld();
            EnterLobby();
        }

        Transform NewChild(string name)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            return go.transform;
        }

        // ── 조명/대기 ─────────────────────────────
        void SetupLighting()
        {
            var sunGo = new GameObject("Sun");
            sunGo.transform.SetParent(transform, false);
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1f, 0.96f, 0.88f);
            sun.intensity = 1.25f;
            sun.shadows = LightShadows.Soft;
            sunGo.transform.rotation = Quaternion.Euler(48f, 145f, 0f);

            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.62f, 0.72f, 0.85f);
            RenderSettings.ambientEquatorColor = new Color(0.48f, 0.52f, 0.55f);
            RenderSettings.ambientGroundColor = new Color(0.25f, 0.24f, 0.22f);

            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.70f, 0.78f, 0.88f);
            RenderSettings.fogStartDistance = 120f;
            RenderSettings.fogEndDistance = 750f;

            var sky = Shader.Find("Skybox/Procedural");
            if (sky != null)
            {
                var m = new Material(sky);
                m.SetFloat("_SunSize", 0.045f);
                m.SetFloat("_AtmosphereThickness", 0.95f);
                m.SetFloat("_Exposure", 1.25f);
                RenderSettings.skybox = m;
                RenderSettings.sun = sun;
            }

            QualitySettings.shadowDistance = 220f;
        }

        void BuildWorld()
        {
            // 기존 월드 제거
            for (int i = WorldRoot.childCount - 1; i >= 0; i--)
                Destroy(WorldRoot.GetChild(i).gameObject);

            TerrainGen.Build(WorldRoot, matchSeed);
            MapBuilder.Build(WorldRoot, matchSeed);
            worldBuilt = true;
        }

        // ── 로비 ─────────────────────────────────
        void EnterLobby()
        {
            State = MatchState.Lobby;
            Events.FireState(State);
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;

            lobbyCam = Camera.main;
            if (lobbyCam == null)
            {
                var cg = new GameObject("Main Camera");
                cg.tag = "MainCamera";
                lobbyCam = cg.AddComponent<Camera>();
                cg.AddComponent<AudioListener>();
            }
            lobbyCam.fieldOfView = 60f;
            lobbyCam.farClipPlane = 1500f;
            lobbyCam.cullingMask = ~(1 << Config.LAYER_MINIMAP);
        }

        /// 매치 시작 (로비/재시작 공용)
        public void StartMatch()
        {
            // 정리
            Combatant.ClearAll();
            LootItem.ClearAll();
            Bot.ResetNames();
            if (DropPlane.I != null) Destroy(DropPlane.I.gameObject);
            Paused = false;
            Time.timeScale = 1f;
            PlayerKills = 0;

            // 새 시드 월드 (재시작마다 새 섬)
            matchSeed = matchSeed * 31 + 17;
            BuildWorld();
            zone.Begin(matchSeed);
            LootItem.SpawnWorldLoot(LootRoot);

            // 수송기 + 플레이어
            DropPlane.Create(EntityRoot, matchSeed);
            var pc = PlayerController.Create(EntityRoot);
            pc.BoardPlane();

            // 봇: 수송기 경로 주변 랜덤 강하 지점
            for (int i = 0; i < Config.PLAYER_COUNT - 1; i++)
            {
                Vector2 p = MapBuilder.RandomLand(0.45f);
                if (p == Vector2.zero) p = new Vector2(Random.Range(-100f, 100f), Random.Range(-100f, 100f));
                Bot.Create(EntityRoot, new Vector3(p.x, 0f, p.y), matchSeed + i);
            }

            AliveCount = Config.PLAYER_COUNT;
            State = MatchState.Plane;
            Events.FireState(State);
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }

        void Update()
        {
            // 로비: 섬을 도는 시네마틱 카메라
            if (State == MatchState.Lobby && lobbyCam != null && worldBuilt)
            {
                lobbyOrbitAngle += Time.deltaTime * 4f;
                float r = 330f;
                Vector3 pos = new Vector3(Mathf.Cos(lobbyOrbitAngle * Mathf.Deg2Rad) * r, 150f,
                                          Mathf.Sin(lobbyOrbitAngle * Mathf.Deg2Rad) * r);
                lobbyCam.transform.position = pos;
                lobbyCam.transform.rotation = Quaternion.LookRotation(new Vector3(0f, 10f, 0f) - pos);
            }

            // 수송기 탑승 → 플레이 전환 (플레이어가 강하하면)
            if (State == MatchState.Plane && PlayerController.I != null
                && PlayerController.I.MoveState != PlayerController.Move.InPlane)
            {
                State = MatchState.Playing;
                Events.FireState(State);
            }
            // 수송기가 맵을 다 지나도록 강하 안 했으면 강제 강하
            if (State == MatchState.Plane && DropPlane.I != null && DropPlane.I.Done)
            {
                State = MatchState.Playing;
                Events.FireState(State);
            }

            // 일시정지
            if (Input.GetKeyDown(KeyCode.Escape) && (State == MatchState.Playing || State == MatchState.Plane))
                TogglePause();

            // 종료 화면에서 R
            if ((State == MatchState.Victory || State == MatchState.Defeat) && Input.GetKeyDown(KeyCode.R))
                StartMatch();

            // F12: 스크린샷 (프로젝트 폴더에 PNG 저장, 2배 해상도)
            if (Input.GetKeyDown(KeyCode.F12))
            {
                string file = "screenshot_" + System.DateTime.Now.ToString("MMdd_HHmmss") + ".png";
                ScreenCapture.CaptureScreenshot(file, 2);
                Events.Notify("스크린샷 저장됨: " + file + " (LastDrop 폴더)");
            }
        }

        public void TogglePause()
        {
            Paused = !Paused;
            Time.timeScale = Paused ? 0f : 1f;
            Cursor.lockState = Paused ? CursorLockMode.None : CursorLockMode.Locked;
            Cursor.visible = Paused;
        }

        /// Combatant 사망 보고 (Combatant.Die에서 호출)
        public void ReportDeath(Combatant victim, Combatant killer, string weaponName)
        {
            AliveCount = Mathf.Max(1, AliveCount - 1);
            string killerName = killer != null ? killer.DisplayName : "자기장";
            Events.FireKill(killerName, victim.DisplayName, weaponName);

            if (victim.IsPlayer)
            {
                PlayerRank = AliveCount + 1;
                PlayerKills = victim.Kills;
                EndMatch(false);
                return;
            }

            // 마지막 생존자 = 플레이어?
            if (AliveCount <= 1 && PlayerController.I != null && !PlayerController.I.C.Dead)
            {
                PlayerKills = PlayerController.I.C.Kills;
                EndMatch(true);
            }
        }

        void EndMatch(bool victory)
        {
            State = victory ? MatchState.Victory : MatchState.Defeat;
            Events.FireState(State);
            Time.timeScale = 1f;
            Paused = false;
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;
            AudioSynth.SetWind(false, 0f);
        }
    }
}
