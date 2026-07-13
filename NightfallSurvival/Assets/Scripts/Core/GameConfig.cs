namespace Nightfall
{
    /// 전역 밸런스 상수. DESIGN.md 부록 A 기반. (튜닝 대상)
    public static class Config
    {
        // ── 시간 (초) ──────────────────────────────
        public const float DAY_SEC = 120f;
        public const float DUSK_SEC = 15f;
        public const float NIGHT_BASE = 60f;
        public const float NIGHT_PER_DAY = 6f;
        public const float NIGHT_MAX = 150f;
        public const float DAWN_SEC = 10f;

        // ── 생존 스탯 ──────────────────────────────
        public const float MAX_HP = 100f;
        public const float MAX_HUNGER = 100f;
        public const float MAX_STAMINA = 100f;
        public const float HUNGER_RATE = 0.4f;        // 초당 허기 감소
        public const float STARVE_DPS = 2f;           // 허기 0일 때 초당 HP 감소
        public const float HP_REGEN = 1.0f;           // 허기 충분 시 초당 HP 회복
        public const float HP_REGEN_HUNGER_MIN = 60f;
        public const float STAM_RUN = 12f;            // 달리기 초당
        public const float STAM_ATK = 8f;             // 공격 1회
        public const float STAM_BLOCK = 6f;           // 막기 초당
        public const float STAM_REGEN = 18f;          // 초당 회복

        // ── 이동 (유닛/초) ─────────────────────────
        public const float PLAYER_SPD = 3.4f;
        public const float RUN_MULT = 1.7f;

        // ── 전투 ──────────────────────────────────
        public const float CRIT_CHANCE = 0.10f;
        public const float CRIT_MULT = 1.8f;
        public const float INVULN_TIME = 0.5f;        // 피격 무적
        public const float BLOCK_REDUCE = 0.4f;       // 막는 중 피해 배율
        public const float HIT_STOP = 0.05f;

        // ── 난이도 스케일 (일차 D) ──────────────────
        public const float HP_MULT_PER_DAY = 0.12f;   // 몬스터 HP = base * (1 + D*0.12)
        public const float ATK_MULT_PER_DAY = 0.08f;
        public const int WAVE_BASE = 4;               // 밤 몬스터 수 = 4 + floor(D*1.6)
        public const float WAVE_PER_DAY = 1.6f;
        public const int BOSS_EVERY = 5;

        // ── 월드 ──────────────────────────────────
        public const float WORLD_W = 60f;
        public const float WORLD_H = 40f;
        public const int TREES = 42;
        public const int ROCKS = 26;
        public const int ORES = 8;
        public const int BUSHES = 30;
        public const int ANIMALS = 6;
        public const float TREE_RESPAWN_CHANCE = 0.3f;
        public const int ROCKS_PER_DAY = 6;
        public const int ORES_PER_DAY = 2;

        // ── 상호작용 ───────────────────────────────
        public const float PICKUP_RADIUS = 0.6f;
        public const float MAGNET_RADIUS = 1.8f;
        public const float STATION_RANGE = 2.5f;
        public const float TORCH_SLOW_RADIUS = 1.8f;
        public const float TORCH_SLOW_MULT = 0.7f;

        // ── 렌더 ──────────────────────────────────
        public const int PPU = 32;                    // pixels per unit
    }
}
