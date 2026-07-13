using UnityEngine;

namespace Nightfall
{
    /// 낮/황혼/밤/새벽 페이즈 타이머. 하늘색·화면 틴트 색도 여기서 계산한다.
    public class DayNightCycle : MonoBehaviour
    {
        public static DayNightCycle I;

        public Phase Phase { get; private set; }
        public float PhaseElapsed { get; private set; }
        public float PhaseDuration { get; private set; }
        public float PhaseRemaining { get { return Mathf.Max(0f, PhaseDuration - PhaseElapsed); } }
        public bool IsNight { get { return Phase == Nightfall.Phase.Night; } }

        void Awake()
        {
            I = this;
            Phase = Nightfall.Phase.Day;
            PhaseElapsed = 0f;
            PhaseDuration = Config.DAY_SEC;
        }

        /// 일차별 밤 길이 (상한 있음)
        public static float NightLength(int day)
        {
            return Mathf.Min(Config.NIGHT_MAX, Config.NIGHT_BASE + day * Config.NIGHT_PER_DAY);
        }

        /// 게임 (재)시작 시 낮으로 리셋. Day 카운트는 건드리지 않는다.
        public void ResetToDay()
        {
            Phase = Nightfall.Phase.Day;
            PhaseElapsed = 0f;
            PhaseDuration = Config.DAY_SEC;
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;
            PhaseElapsed += Time.deltaTime;
            if (PhaseElapsed >= PhaseDuration) Advance();
        }

        // 다음 페이즈로 전환
        void Advance()
        {
            switch (Phase)
            {
                case Nightfall.Phase.Day:
                    SetPhase(Nightfall.Phase.Dusk, Config.DUSK_SEC);
                    break;
                case Nightfall.Phase.Dusk:
                {
                    int day = GameManager.I != null ? GameManager.I.Day : 1;
                    SetPhase(Nightfall.Phase.Night, NightLength(day));
                    break;
                }
                case Nightfall.Phase.Night:
                    SetPhase(Nightfall.Phase.Dawn, Config.DAWN_SEC);
                    break;
                default: // Dawn 종료 → 다음 날 낮
                    if (GameManager.I != null) GameManager.I.NextDay();
                    SetPhase(Nightfall.Phase.Day, Config.DAY_SEC);
                    break;
            }
        }

        void SetPhase(Phase next, float duration)
        {
            Phase = next;
            PhaseElapsed = 0f;
            PhaseDuration = duration;
            GameEvents.FirePhaseChange(next);
        }

        // ── 색 계산 ─────────────────────────────────

        static Color SkyOf(Phase p)
        {
            if (p == Nightfall.Phase.Day) return new Color(0.42f, 0.65f, 0.83f);
            if (p == Nightfall.Phase.Dusk) return new Color(0.75f, 0.42f, 0.30f);
            if (p == Nightfall.Phase.Night) return new Color(0.06f, 0.06f, 0.14f);
            return new Color(0.45f, 0.35f, 0.55f); // Dawn
        }

        static Color OverlayOf(Phase p)
        {
            if (p == Nightfall.Phase.Day) return new Color(0.04f, 0.03f, 0.15f, 0f);
            if (p == Nightfall.Phase.Dusk) return new Color(0.30f, 0.10f, 0.15f, 0.18f);
            if (p == Nightfall.Phase.Night) return new Color(0.04f, 0.03f, 0.15f, 0.45f);
            return new Color(0.20f, 0.12f, 0.30f, 0.22f); // Dawn
        }

        static Phase NextOf(Phase p)
        {
            if (p == Nightfall.Phase.Day) return Nightfall.Phase.Dusk;
            if (p == Nightfall.Phase.Dusk) return Nightfall.Phase.Night;
            if (p == Nightfall.Phase.Night) return Nightfall.Phase.Dawn;
            return Nightfall.Phase.Day;
        }

        // 페이즈 마지막 20% 구간에서 다음 페이즈 색으로 넘어가는 보간 계수
        float BlendT()
        {
            if (PhaseDuration <= 0f) return 0f;
            float t = Mathf.Clamp01(PhaseElapsed / PhaseDuration);
            if (t < 0.8f) return 0f;
            return (t - 0.8f) / 0.2f;
        }

        /// 현재 하늘색 (카메라 배경)
        public Color SkyColor()
        {
            return Color.Lerp(SkyOf(Phase), SkyOf(NextOf(Phase)), BlendT());
        }

        /// 화면 틴트 오버레이 색 (낮 alpha 0 → 밤 (0.04,0.03,0.15,0.45))
        public Color OverlayColor()
        {
            return Color.Lerp(OverlayOf(Phase), OverlayOf(NextOf(Phase)), BlendT());
        }

        /// "☀ 낮 01:23" 형식 (남은 시간 mm:ss)
        public string Label()
        {
            int total = Mathf.CeilToInt(PhaseRemaining);
            if (total < 0) total = 0;
            int m = total / 60;
            int s = total % 60;
            string head;
            if (Phase == Nightfall.Phase.Day) head = "☀ 낮";
            else if (Phase == Nightfall.Phase.Dusk) head = "☀ 황혼";
            else if (Phase == Nightfall.Phase.Night) head = "☾ 밤";
            else head = "☾ 새벽";
            return string.Format("{0} {1:00}:{2:00}", head, m, s);
        }
    }
}
