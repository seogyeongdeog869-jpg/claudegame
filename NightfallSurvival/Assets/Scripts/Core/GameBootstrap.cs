using UnityEngine;

namespace Nightfall
{
    /// 빈 씬 어디서든 Play만 누르면 게임이 뜨게 하는 부트스트랩.
    public static class GameBootstrap
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (GameManager.I != null) return;
            new GameObject("Nightfall").AddComponent<GameManager>();
        }
    }
}
