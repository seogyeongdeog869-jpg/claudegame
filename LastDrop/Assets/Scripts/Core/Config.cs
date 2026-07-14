using UnityEngine;

namespace LastDrop
{
    /// 전역 밸런스/월드 상수
    public static class Config
    {
        // ── 매치 ─────────────────────────────
        public const int PLAYER_COUNT = 24;          // 나 + 봇 23
        public const float MAP_SIZE = 600f;          // 한 변 (m)
        public const float WATER_Y = 0f;             // 해수면

        // ── 수송기 / 낙하 ─────────────────────
        public const float PLANE_ALT = 150f;
        public const float PLANE_SPEED = 55f;
        public const float FREEFALL_SPEED = 28f;     // 자유낙하 하강
        public const float FREEFALL_GLIDE = 16f;     // 자유낙하 수평 조종
        public const float PARA_FALL = 6.5f;         // 낙하산 하강
        public const float PARA_GLIDE = 11f;         // 낙하산 수평 조종
        public const float PARA_AUTO_ALT = 35f;      // 자동 개산 고도 (지면 기준)

        // ── 플레이어 ──────────────────────────
        public const float WALK_SPEED = 5.2f;
        public const float SPRINT_SPEED = 8.2f;
        public const float ADS_SPEED = 3.2f;
        public const float JUMP_VEL = 5.4f;
        public const float GRAVITY = 20f;
        public const float MAX_HP = 100f;

        // ── 카메라 ────────────────────────────
        public const float CAM_DIST = 3.4f;
        public const float CAM_FOV = 70f;
        public const float MOUSE_SENS = 2.6f;

        // ── 봇 ────────────────────────────────
        public const float BOT_VIEW_DIST = 130f;
        public const float BOT_FOV = 150f;
        public const float BOT_DMG_MULT = 0.65f;     // 봇→플레이어 피해 배율 (재미 보정)

        // ── 자기장 페이즈: {대기, 축소시간, 초당피해, 목표반경} ──
        public static readonly float[][] ZONE_PHASES = new float[][]
        {
            new float[] { 50f, 30f, 1f,  170f },
            new float[] { 40f, 25f, 2f,  110f },
            new float[] { 30f, 20f, 4f,   70f },
            new float[] { 25f, 15f, 7f,   40f },
            new float[] { 20f, 12f, 10f,  22f },
            new float[] { 15f, 10f, 15f,  10f },
            new float[] { 12f,  8f, 22f,   3f },
        };
        public const float ZONE_START_RADIUS = 260f;

        // ── 레이어 ────────────────────────────
        public const int LAYER_MINIMAP = 30;         // 미니맵 전용 오브젝트
    }
}
