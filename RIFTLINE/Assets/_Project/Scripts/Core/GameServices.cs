using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem.EnhancedTouch;
#endif

namespace Riftline
{
    /// <summary>Creates the persistent service objects before the first scene loads, whatever scene is opened.</summary>
    public static class GameServices
    {
        static GameObject root;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        static void Initialize()
        {
            if (root != null) return;
            SaveSystem.Load();
            GameLayers.ConfigurePhysics();
            QualityApplier.Apply(SaveSystem.Settings.quality);
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = Application.isMobilePlatform ? 60 : 240;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
#if ENABLE_INPUT_SYSTEM
            EnhancedTouchSupport.Enable();
#endif
            root = new GameObject("RIFTLINE_Services");
            Object.DontDestroyOnLoad(root);
            root.AddComponent<InputUpdater>();
            root.AddComponent<AudioManager>();
        }

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void EnsureDirector()
        {
            if (Object.FindAnyObjectByType<GameDirector>() == null && Object.FindAnyObjectByType<BootLoader>() == null)
                new GameObject("GameDirector").AddComponent<GameDirector>();
        }
    }
}
