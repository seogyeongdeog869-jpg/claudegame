using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Zero-setup entry point: after any scene loads, create the game root if the scene does not have one.
    /// Even an empty scene therefore plays the full game.
    /// </summary>
    public static class GameBootstrap
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (GameManager.Instance != null) return;
            var go = new GameObject("TheRounds");
            go.AddComponent<GameManager>();
        }
    }
}
