using UnityEngine;

namespace LastDrop
{
    /// 빈 씬 어디서든 Play만 누르면 게임이 뜨는 부트스트랩.
    public static class Boot
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Run()
        {
            if (Game.I != null) return;
            new GameObject("LastDrop").AddComponent<Game>();
        }
    }
}
