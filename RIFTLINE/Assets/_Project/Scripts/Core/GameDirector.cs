using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Scene orchestrator: builds camera, post-processing, FX, map and UI, runs the cinematic menu,
    /// and switches between menus and matches.
    /// </summary>
    public class GameDirector : MonoBehaviour
    {
        public static GameDirector Instance { get; private set; }

        public RectTransform Screens { get; private set; }
        public ScreenFader Fader { get; private set; }

        MainMenuScreen mainMenu;
        MatchSetupScreen setup;
        SettingsScreen settings;
        PauseMenu pause;
        MatchEndScreen endScreen;
        HUD hud;
        TouchControls touch;
        MenuCamera menuCamera;
        MatchConfig lastConfig;

        public bool InMatch => Match.Current != null;
        public bool Paused { get; private set; }

        void Awake() => Instance = this;

        void Start()
        {
            UIFactory.EnsureEventSystem();
            var view = PlayerView.Create();
            ScreenFx.Create();
            new GameObject("FX").AddComponent<FxManager>();
            MapRuntime.Load("map_hanseong");
            menuCamera = new GameObject("MenuCamera").AddComponent<MenuCamera>();
            menuCamera.Init(view);

            var canvas = UIFactory.Canvas("UI", 10);
            var safe = UIFactory.Rect("Safe", canvas.transform);
            UIFactory.Fill(safe);
            safe.gameObject.AddComponent<SafeAreaFitter>();
            Screens = safe;

            hud = HUD.Create(safe);
            touch = TouchControls.Create(safe);
            mainMenu = MainMenuScreen.Create(safe);
            setup = MatchSetupScreen.Create(safe);
            settings = SettingsScreen.Create(safe);
            pause = PauseMenu.Create(safe);
            endScreen = MatchEndScreen.Create(safe);
            Fader = ScreenFader.Create(canvas.transform);

            AudioManager.Instance.PlayMusic("mus_menu", 2f);
            AudioManager.Instance.PlayAmbience("amb_city_loop", 0.3f);
            ShowMainMenu();
            Fader.FadeTo(0f, 1.2f);
        }

        void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }

        void HideAll()
        {
            mainMenu.Hide();
            setup.Hide();
            settings.Hide();
            pause.Hide();
            endScreen.Hide();
        }

        public void ShowMainMenu()
        {
            HideAll();
            hud.gameObject.SetActive(false);
            touch.gameObject.SetActive(false);
            menuCamera.enabled = true;
            mainMenu.Show();
            GameInput.LockCursor(false);
        }

        public void ShowSetup(GameMode mode)
        {
            HideAll();
            setup.Show(mode);
        }

        public void ShowSettings(System.Action back)
        {
            HideAll();
            settings.Show(back);
        }

        public void StartMatch(MatchConfig config)
        {
            lastConfig = config;
            Fader.Transition(() =>
            {
                HideAll();
                if (Match.Current != null) Destroy(Match.Current.gameObject);
                Time.timeScale = 1f;
                Paused = false;
                menuCamera.enabled = false;
                CameraShake.Clear();
                var m = Match.Begin(config);
                hud.gameObject.SetActive(true);
                hud.Bind(m);
                touch.gameObject.SetActive(GameInput.TouchActive);
                AudioManager.Instance.PlayMusic(config.Mode == GameMode.Competitive ? "mus_buy" : "mus_menu", 1.5f);
                m.MatchEnded += OnMatchEnded;
            });
        }

        public void Rematch()
        {
            if (lastConfig != null) StartMatch(lastConfig);
        }

        public void LeaveMatch()
        {
            Fader.Transition(() =>
            {
                Time.timeScale = 1f;
                Paused = false;
                if (Match.Current != null) Destroy(Match.Current.gameObject);
                hud.Unbind();
                AudioManager.Instance.StopAllLoops();
                AudioManager.Instance.PlayMusic("mus_menu", 2f);
                ShowMainMenu();
            });
        }

        void OnMatchEnded(bool won)
        {
            GameInput.LockCursor(false);
            Tween.Delay(2.2f, () =>
            {
                if (Match.Current != null) endScreen.Show(Match.Current, won);
            });
        }

        public void SetPaused(bool on)
        {
            if (!InMatch || Match.Current.Phase == MatchPhase.MatchEnd) return;
            Paused = on;
            Time.timeScale = on ? 0f : 1f;
            AudioListener.pause = on;
            if (on) pause.Show();
            else pause.Hide();
        }

        void Update()
        {
            bool inMatch = InMatch;
            if (inMatch && GameInput.Pressed(GameAction.Pause))
            {
                if (hud.BuyMenuOpen) hud.CloseBuyMenu();
                else if (settings.Visible) settings.Back();
                else SetPaused(!Paused);
            }
            bool menuOpen = !inMatch || Paused || settings.Visible || endScreen.Visible || hud.BuyMenuOpen;
            GameInput.UIHasFocus = menuOpen;
            if (inMatch && !GameInput.TouchActive) GameInput.LockCursor(!menuOpen);
            if (inMatch) touch.gameObject.SetActive(GameInput.TouchActive && !menuOpen);
        }
    }
}
