using UnityEngine;
using UnityEngine.Rendering;

namespace TheRounds
{
    /// <summary>
    /// Game root. Configures rendering, owns the audio/UI/retro-render systems, builds the ward from the
    /// ASCII map, and runs the flow Title → Playing ⇄ (Reading | Paused) → Caught → Dead / Won.
    /// Created automatically by <see cref="GameBootstrap"/> if the scene has none.
    /// </summary>
    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        // Presentation constants (design doc §7)
        public static readonly Color FogColor = new Color(0.012f, 0.016f, 0.014f, 1f);
        public const float FogDensity = 0.09f;
        public static readonly Color AmbientColor = new Color(0.032f, 0.04f, 0.036f, 1f);
        public const int FusesNeeded = 4;

        const string PrefSensitivity = "rounds_sensitivity";
        const string PrefVolume = "rounds_volume";
        const string PrefBest = "rounds_best_time";

        public GameState State { get; private set; } = GameState.Title;
        public PlayerController Player { get; private set; }
        public MonsterAI Monster { get; private set; }
        public LevelInfo Level { get; private set; }
        public AudioDirector Audio { get; private set; }
        public GameUI UI { get; private set; }
        public RetroRenderer Retro { get; private set; }

        public int Fuses { get; private set; }
        public bool Enraged => Fuses >= FusesNeeded;
        /// <summary>0..1, from the Rounder's proximity / line of sight / chase.</summary>
        public float Fear { get; private set; }
        public float PlayTime { get; private set; }
        public float BestTime { get; private set; }
        public int OpenNote { get; private set; } = -1;

        float caughtTimer;
        int noteOpenedFrame = -1;
        bool cursorWasLocked;
        float lockGrace;
        Camera screenCamera;

        void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            Time.timeScale = 1f;

            L.Init();
            LoadPrefs();
            ConfigureRendering();
            DisableForeignSceneObjects();

            Audio = gameObject.AddComponent<AudioDirector>();
            Retro = gameObject.AddComponent<RetroRenderer>();
            UI = gameObject.AddComponent<GameUI>();
            CreateScreenCamera();

            BuildWorld();
            SetState(GameState.Title);
        }

        void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }

        // ------------------------------------------------------------------ setup
        /// <summary>Fog, ambient and quality settings. The editor Setup step bakes the same values into the scene.</summary>
        public static void ApplyRenderSettings()
        {
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogDensity = FogDensity;
            RenderSettings.fogColor = FogColor;
            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.ambientLight = AmbientColor;
            RenderSettings.ambientIntensity = 1f;
            RenderSettings.skybox = null;
            RenderSettings.sun = null;
            RenderSettings.reflectionIntensity = 0f;
        }

        void ConfigureRendering()
        {
            ApplyRenderSettings();
            var sh = new SphericalHarmonicsL2();
            sh.AddAmbientLight(AmbientColor);
            RenderSettings.ambientProbe = sh;

            // Flickering lamps change light importance every frame; a higher budget avoids
            // lights popping between per-pixel and vertex lighting on the chunked level meshes.
            QualitySettings.pixelLightCount = 8;
            QualitySettings.shadows = ShadowQuality.All;
            QualitySettings.shadowDistance = 22f;
            QualitySettings.shadowResolution = ShadowResolution.Medium;
            QualitySettings.antiAliasing = 0;
        }

        /// <summary>Default scenes come with a camera, light and listener; ours replace them.</summary>
        void DisableForeignSceneObjects()
        {
            foreach (var cam in Camera.allCameras)
                if (cam != null && !cam.transform.IsChildOf(transform)) cam.enabled = false;
            foreach (var al in Resources.FindObjectsOfTypeAll<AudioListener>())
                if (al != null && al.gameObject.scene.IsValid() && !al.transform.IsChildOf(transform)) al.enabled = false;
            foreach (var li in Resources.FindObjectsOfTypeAll<Light>())
                if (li != null && li.gameObject.scene.IsValid() && li.type == LightType.Directional && !li.transform.IsChildOf(transform)) li.enabled = false;
        }

        /// <summary>
        /// The player camera renders into a low-res texture, so a cheap camera clears the back buffer
        /// before IMGUI draws the game image over it.
        /// </summary>
        void CreateScreenCamera()
        {
            var go = new GameObject("ScreenClearCamera");
            go.transform.SetParent(transform, false);
            screenCamera = go.AddComponent<Camera>();
            screenCamera.clearFlags = CameraClearFlags.SolidColor;
            screenCamera.backgroundColor = Color.black;
            screenCamera.cullingMask = 0;
            screenCamera.depth = -100f;
            screenCamera.allowHDR = false;
            screenCamera.allowMSAA = false;
            screenCamera.nearClipPlane = 0.1f;
            screenCamera.farClipPlane = 1f;
        }

        void LoadPrefs()
        {
            try
            {
                PlayerController.MouseSensitivity = PlayerPrefs.GetFloat(PrefSensitivity, 2f);
                AudioListener.volume = PlayerPrefs.GetFloat(PrefVolume, 1f);
                BestTime = PlayerPrefs.GetFloat(PrefBest, 0f);
            }
            catch (System.Exception e)
            {
                Debug.LogWarning("[TheRounds] Could not read PlayerPrefs: " + e.Message);
            }
        }

        void SavePrefs()
        {
            try
            {
                PlayerPrefs.SetFloat(PrefSensitivity, PlayerController.MouseSensitivity);
                PlayerPrefs.SetFloat(PrefVolume, AudioListener.volume);
                PlayerPrefs.SetFloat(PrefBest, BestTime);
                PlayerPrefs.Save();
            }
            catch (System.Exception e)
            {
                Debug.LogWarning("[TheRounds] Could not save PlayerPrefs: " + e.Message);
            }
        }

        /// <summary>(Re)build the ward, player and monster from scratch.</summary>
        void BuildWorld()
        {
            if (Level != null && Level.Root != null)
            {
                Level.Root.gameObject.SetActive(false); // disables the old camera/listener/lights this frame
                Destroy(Level.Root.gameObject);
                foreach (var m in Level.OwnedMeshes) if (m != null) Destroy(m);
            }

            Fuses = 0;
            Fear = 0f;
            PlayTime = 0f;
            OpenNote = -1;
            caughtTimer = 0f;
            FlickerLight.SurgeUntil = 0f;

            Level = LevelBuilder.Build(Audio);
            Player = PlayerController.Spawn(Level.Root, Level.PlayerSpawn, Level.PlayerYaw);
            Monster = MonsterAI.Spawn(Level.Root, Level.MonsterSpawn, Audio);
            Retro.SetCamera(Player.Cam);
            Audio.ResetForNewRun();
            UI.ClearToasts();
            UI.SetObjective(L.T("퓨즈 4개를 찾아 엘리베이터를 복구하라", "Find 4 fuses to restore the elevator"));
        }

        // ------------------------------------------------------------------ flow
        void SetState(GameState s)
        {
            State = s;
            if (UI != null) UI.OnStateChanged(s);
        }

        static void LockCursor(bool locked)
        {
            Cursor.lockState = locked ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !locked;
        }

        public void StartGame()
        {
            SetState(GameState.Playing);
            Time.timeScale = 1f;
            AudioListener.pause = false;
            LockCursor(true);
            cursorWasLocked = false;
            lockGrace = 0.6f;
            Monster.Activate();
            UI.SetObjective(L.T("퓨즈 4개를 찾아 엘리베이터를 복구하라", "Find 4 fuses to restore the elevator"));
            UI.Toast(L.T("정전. 7층 병동이 봉쇄되었다.", "Power failure. Ward 7 is locked down."), 4f);
            UI.Toast(L.T("퓨즈 4개를 찾아 엘리베이터를 복구하라.", "Find 4 fuses to restore the elevator."), 5f);
        }

        public void Restart()
        {
            Time.timeScale = 1f;
            AudioListener.pause = false;
            BuildWorld();
            StartGame();
        }

        public void Pause()
        {
            if (State != GameState.Playing) return;
            SetState(GameState.Paused);
            Time.timeScale = 0f;
            AudioListener.pause = true;
            LockCursor(false);
        }

        public void Resume()
        {
            if (State != GameState.Paused) return;
            SavePrefs();
            SetState(GameState.Playing);
            Time.timeScale = 1f;
            AudioListener.pause = false;
            LockCursor(true);
            cursorWasLocked = false;
            lockGrace = 0.6f;
        }

        void CloseNote()
        {
            OpenNote = -1;
            SetState(GameState.Playing);
            Time.timeScale = 1f;
            LockCursor(true);
        }

        void Update()
        {
            float udt = Time.unscaledDeltaTime;
            switch (State)
            {
                case GameState.Title:
                    if (GameInput.LanguagePressed) L.Toggle();
                    if (GameInput.AnyConfirmPressed) StartGame();
                    break;

                case GameState.Playing:
                    PlayTime += Time.deltaTime;
                    UpdateFear(Time.deltaTime);
                    if (GameInput.PausePressed) { Pause(); break; }
                    // Browsers release pointer lock on Esc without passing the key to the game.
                    lockGrace -= udt;
                    if (Cursor.lockState == CursorLockMode.Locked) cursorWasLocked = true;
                    else if (cursorWasLocked && lockGrace <= 0f) Pause();
                    break;

                case GameState.Reading:
                    // ignore the same E press that opened the note
                    if (Time.frameCount > noteOpenedFrame &&
                        (GameInput.InteractPressed || GameInput.ClickPressed || GameInput.PausePressed)) CloseNote();
                    break;

                case GameState.Paused:
                    if (GameInput.PausePressed) Resume();
                    break;

                case GameState.Caught:
                    UpdateFear(udt);
                    caughtTimer += udt;
                    if (caughtTimer > 1.75f) Die();
                    break;

                case GameState.Dead:
                case GameState.Won:
                    if (GameInput.RetryPressed) Restart();
                    break;
            }
        }

        void UpdateFear(float dt)
        {
            float target = 0f;
            if (Monster != null && Player != null && Monster.Active)
            {
                Vector3 d = Monster.transform.position - Player.transform.position;
                d.y = 0f;
                float dist = d.magnitude;
                float prox = Mathf.Clamp01(1f - (dist - 2f) / 14f);
                bool los = MapData.LineOfSight(Monster.transform.position, Player.transform.position);
                target = prox * (los ? 1f : 0.55f);
                if (Monster.State == MonsterState.Chase) target = Mathf.Max(target, 0.55f) + 0.2f;
                if (Player.IsHidden && dist < 6f) target = Mathf.Max(target, 0.75f);
                target = Mathf.Clamp01(target);
            }
            if (State == GameState.Caught) target = 1f;
            Fear = Mathf.MoveTowards(Fear, target, dt * (target > Fear ? 1.8f : 0.35f));
        }

        // ------------------------------------------------------------------ events
        public void Interact(Interactable it)
        {
            if (it == null || State != GameState.Playing) return;
            switch (it.Kind)
            {
                case InteractKind.Fuse:
                    it.Consume();
                    Fuses = Mathf.Min(FusesNeeded, Fuses + 1);
                    Monster.SetFuseCount(Fuses);
                    Audio.Play2D(Audio.Pickup, 0.85f);
                    UI.Toast(L.T("퓨즈 획득 ", "Fuse found ") + Fuses + " / " + FusesNeeded);
                    if (Fuses >= FusesNeeded) OnPowerRestored();
                    break;

                case InteractKind.Battery:
                    it.Consume();
                    Player.Flashlight.AddBattery(FlashlightController.BatteryPickup);
                    Audio.Play2D(Audio.Click, 0.6f, 1.2f);
                    Audio.Play2D(Audio.Pickup, 0.35f, 1.5f);
                    UI.Toast(L.T("손전등 배터리 +35", "Flashlight battery +35"));
                    break;

                case InteractKind.Note:
                    OpenNote = it.Index;
                    noteOpenedFrame = Time.frameCount;
                    Audio.Play2D(Audio.Paper, 0.9f);
                    SetState(GameState.Reading);
                    Time.timeScale = 0f;
                    break;

                case InteractKind.Locker:
                    if (it.Locker == null) break;
                    Player.EnterLocker(it.Locker);
                    Monster.OnPlayerHid(it.Locker);
                    break;

                case InteractKind.Elevator:
                    if (Fuses < FusesNeeded)
                    {
                        Audio.Play2D(Audio.Click, 0.6f, 0.7f);
                        UI.Toast(L.T("전원이 없다. 퓨즈 ", "No power. Fuses ") + Fuses + " / " + FusesNeeded);
                    }
                    else
                    {
                        Win();
                    }
                    break;
            }
        }

        void OnPowerRestored()
        {
            if (Level.Elevator != null)
            {
                Level.Elevator.SetPowered(true);
                Audio.Play3D(Audio.ElevatorPower, Level.Elevator.transform.position + Vector3.up * 2f, 1f, 1f, 60f);
            }
            Audio.Play2D(Audio.ElevatorPower, 0.35f);
            FlickerLight.SurgeUntil = Time.time + 2.5f;
            // somewhere in the ward, it knows
            if (Monster != null) Audio.Play3D(Audio.Scream, Monster.transform.position + Vector3.up * 2f, 0.55f, 0.55f, 60f);
            UI.Toast(L.T("엘리베이터 전원 복구!", "Elevator power restored!"), 5f);
            UI.Toast(L.T("...무언가가 분노했다. 이제 어디서든 당신을 듣는다.", "...Something is furious. It can hear you anywhere now."), 6f);
            UI.SetObjective(L.T("엘리베이터로 가라", "Get to the elevator"));
        }

        /// <summary>The Rounder reached the player (or tore open the locker they hid in).</summary>
        public void OnCaught(LockerProp fromLocker)
        {
            if (State != GameState.Playing) return;
            SetState(GameState.Caught);
            caughtTimer = 0f;
            if (fromLocker != null) fromLocker.BurstOpen();
            Player.BeginCaught();
            Monster.BeginJumpscare(Player.Cam.transform);
            Audio.OnChaseEnd();
            Audio.Play2D(Audio.Scream, 1f);
            if (fromLocker != null) Audio.Play2D(Audio.Bang, 0.8f, 1.3f);
            UI.Flash(new Color(0.65f, 0f, 0f), 0.55f);
        }

        void Die()
        {
            SetState(GameState.Dead);
            Audio.OnDeath();
            LockCursor(false);
        }

        void Win()
        {
            SetState(GameState.Won);
            if (Level.Elevator != null) Level.Elevator.Open();
            Audio.OnChaseEnd();
            Audio.Play2D(Audio.ElevatorPower, 0.6f, 1.1f);
            if (BestTime <= 0f || PlayTime < BestTime) BestTime = PlayTime;
            SavePrefs();
            LockCursor(false);
        }

        void OnApplicationFocus(bool focus)
        {
            if (!focus && State == GameState.Playing) Pause();
        }
    }
}
