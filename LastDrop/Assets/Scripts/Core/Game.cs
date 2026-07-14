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
        public bool WorldReady { get; private set; }   // 섬 생성 완료 여부

        Zone zone;
        int matchSeed;
        int matchCount;
        bool worldBuilt;
        float lobbyOrbitAngle;
        Camera lobbyCam;

        void Awake()
        {
            I = this;
            Debug.Log("[LastDrop] Boot OK — 초기화 시작");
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
            EnterLobby();
            // 무거운 섬 생성은 로비가 뜬 뒤 백그라운드로 (에디터 멈춤 방지)
            StartCoroutine(CoBuildWorldStaged());
        }

        System.Collections.IEnumerator CoBuildWorldStaged()
        {
            yield return null;   // 로비 첫 프레임 먼저 렌더
            Debug.Log("[LastDrop] 섬 생성 중...");
            TerrainGen.Build(WorldRoot, matchSeed);
            yield return null;
            MapBuilder.Build(WorldRoot, matchSeed);
            worldBuilt = true;
            WorldReady = true;
            Debug.Log("[LastDrop] 섬 생성 완료 — 출격 가능");
        }

        Transform NewChild(string name)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            return go.transform;
        }

        // ── 조명/대기 (골든아워 세팅 + 보조광 + MSAA) ──
        void SetupLighting()
        {
            var sunGo = new GameObject("Sun");
            sunGo.transform.SetParent(transform, false);
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1f, 0.93f, 0.80f);        // 따뜻한 늦은 오후 태양
            sun.intensity = 1.35f;
            sun.shadows = LightShadows.Soft;
            sunGo.transform.rotation = Quaternion.Euler(40f, 150f, 0f);

            // 보조광 (그림자 없는 차가운 필 라이트 — 모델 입체감)
            var fillGo = new GameObject("FillLight");
            fillGo.transform.SetParent(transform, false);
            var fill = fillGo.AddComponent<Light>();
            fill.type = LightType.Directional;
            fill.color = new Color(0.55f, 0.65f, 0.85f);
            fill.intensity = 0.35f;
            fill.shadows = LightShadows.None;
            fillGo.transform.rotation = Quaternion.Euler(35f, -35f, 0f);

            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.66f, 0.74f, 0.88f);
            RenderSettings.ambientEquatorColor = new Color(0.52f, 0.53f, 0.52f);
            RenderSettings.ambientGroundColor = new Color(0.30f, 0.27f, 0.22f);

            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.74f, 0.80f, 0.90f);
            RenderSettings.fogStartDistance = 140f;
            RenderSettings.fogEndDistance = 800f;

            var sky = Shader.Find("Skybox/Procedural");
            if (sky != null)
            {
                var m = new Material(sky);
                m.SetFloat("_SunSize", 0.05f);
                m.SetFloat("_AtmosphereThickness", 1.05f);
                m.SetFloat("_Exposure", 1.3f);
                RenderSettings.skybox = m;
                RenderSettings.sun = sun;
            }

            QualitySettings.shadowDistance = 250f;
            QualitySettings.antiAliasing = 4;               // MSAA 4x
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

        /// 매치 시작 (로비/재시작 공용). 섬은 유지, 자기장/파밍/봇만 재배치.
        public void StartMatch()
        {
            if (!WorldReady) return;   // 섬 생성 전 클릭 무시

            // 정리
            Combatant.ClearAll();
            LootItem.ClearAll();
            Bot.ResetNames();
            if (DropPlane.I != null) Destroy(DropPlane.I.gameObject);
            Paused = false;
            Time.timeScale = 1f;
            PlayerKills = 0;

            matchCount++;
            zone.Begin(matchSeed + matchCount * 77);
            LootItem.SpawnWorldLoot(LootRoot);
            Debug.Log("[LastDrop] 매치 시작 #" + matchCount);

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
