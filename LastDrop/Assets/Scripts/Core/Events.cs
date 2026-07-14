using System;

namespace LastDrop
{
    public enum MatchState { Lobby, Plane, Playing, Victory, Defeat }

    /// 전역 이벤트 버스 (영속 싱글턴만 구독)
    public static class Events
    {
        public static Action<string, string, string> OnKill;   // killer, victim, weaponName
        public static Action<MatchState> OnStateChange;
        public static Action<string> OnNotify;
        public static Action OnPlayerHit;                       // 히트마커용

        public static void Notify(string msg)
        {
            var h = OnNotify;
            if (h != null) h(msg);
        }

        public static void FireKill(string killer, string victim, string weapon)
        {
            var h = OnKill;
            if (h != null) h(killer, victim, weapon);
        }

        public static void FireState(MatchState s)
        {
            var h = OnStateChange;
            if (h != null) h(s);
        }

        public static void FirePlayerHit()
        {
            var h = OnPlayerHit;
            if (h != null) h();
        }
    }
}
