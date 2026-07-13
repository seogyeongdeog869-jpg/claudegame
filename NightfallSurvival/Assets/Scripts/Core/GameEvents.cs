using System;

namespace Nightfall
{
    /// 전역 정적 이벤트 버스.
    /// 규칙: 영속 싱글턴(HUD/Spawner 등)만 구독한다. 엔티티는 구독 금지(폴링할 것).
    public static class GameEvents
    {
        public static Action<int> OnDayStart;            // 일차 (1부터)
        public static Action<Phase> OnPhaseChange;       // 페이즈 전환 직후
        public static Action OnPlayerDeath;
        public static Action<string, int> OnItemGained;  // itemId, count
        public static Action OnInventoryChanged;
        public static Action<string> OnNotify;           // 토스트 메시지

        public static void Notify(string msg)
        {
            var h = OnNotify;
            if (h != null) h(msg);
        }

        public static void FireDayStart(int day)
        {
            var h = OnDayStart;
            if (h != null) h(day);
        }

        public static void FirePhaseChange(Phase p)
        {
            var h = OnPhaseChange;
            if (h != null) h(p);
        }

        public static void FirePlayerDeath()
        {
            var h = OnPlayerDeath;
            if (h != null) h();
        }

        public static void FireItemGained(string id, int n)
        {
            var h = OnItemGained;
            if (h != null) h(id, n);
        }

        public static void FireInventoryChanged()
        {
            var h = OnInventoryChanged;
            if (h != null) h();
        }
    }
}
