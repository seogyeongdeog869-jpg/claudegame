using UnityEngine;

namespace Nightfall
{
    /// 플레이어 이동/조준/비주얼. 계약 §3.
    public class PlayerController : MonoBehaviour
    {
        public static PlayerController I;

        public Vector2 Pos { get { return transform.position; } }
        public Vector2 AimDir = Vector2.right;          // 마우스 방향 정규화
        public bool Running { get; private set; }

        /// 몸통 SR (PlayerStats의 FlashWhite용)
        public SpriteRenderer BodySR;

        const float RADIUS = 0.4f;                      // 충돌 반경

        SpriteRenderer shadowSR;
        Transform aimTf;

        /// GO "Player" 생성 + 컴포넌트/비주얼 구성
        public static PlayerController Create(Vector2 pos, Transform parent)
        {
            var go = new GameObject("Player");
            go.transform.SetParent(parent, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var pc = go.AddComponent<PlayerController>();
            go.AddComponent<PlayerStats>();
            go.AddComponent<PlayerCombat>();
            return pc;
        }

        void Awake()
        {
            I = this;
            BuildVisual();
        }

        void OnDestroy()
        {
            if (I == this) I = null;
        }

        void BuildVisual()
        {
            // 그림자: 검은 반투명 타원 (발밑, -500 오프셋)
            shadowSR = SpriteFactory.NewSR(transform, SpriteFactory.Soft(new Color(0f, 0f, 0f, 0.5f)),
                new Vector2(0f, -0.35f), 1f, -500, null, "shadow");
            shadowSR.transform.localScale = new Vector3(0.42f, 0.22f, 1f);

            // 몸통: 살구색 원 0.85u
            BodySR = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.95f, 0.79f, 0.63f)),
                Vector2.zero, 0.85f, 0, null, "body");

            // 조준 지시자: 작은 Rect, AimDir 방향 0.55u 지점 (White=0.125u → 0.3u x 0.08u)
            var aimSR = SpriteFactory.NewSR(transform, SpriteFactory.White,
                new Vector2(0.55f, 0f), 1f, 2, new Color(1f, 0.95f, 0.7f, 0.9f), "aim");
            aimSR.transform.localScale = new Vector3(2.4f, 0.64f, 1f);
            aimTf = aimSR.transform;
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) { Running = false; return; }

            UpdateSort();

            // 사망 시 이동/조준 전부 정지
            if (PlayerStats.I == null || PlayerStats.I.Dead) { Running = false; return; }

            float dt = Time.deltaTime;

            // ── 이동 입력 (WASD + 화살표) ──
            float mx = 0f, my = 0f;
            if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)) my += 1f;
            if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) my -= 1f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) mx -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) mx += 1f;
            var move = new Vector2(mx, my);
            if (move.sqrMagnitude > 1f) move.Normalize();

            // ── 달리기: Shift + 이동 중 + 스태미나 지속 소모 성공 ──
            Running = false;
            bool shift = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            if (shift && move.sqrMagnitude > 0.0001f && PlayerStats.I.DrainStamina(Config.STAM_RUN))
                Running = true;

            float speedMult = Inventory.I != null ? Inventory.I.ArmorSpeedMult : 1f;
            float spd = Config.PLAYER_SPD * speedMult * (Running ? Config.RUN_MULT : 1f);

            // ── 이동 + 충돌 해결 + 경계 클램프 ──
            Vector2 p = Pos + move * spd * dt;
            p = WorldCollision.Resolve(p, RADIUS);
            float hw = Config.WORLD_W * 0.5f - RADIUS;
            float hh = Config.WORLD_H * 0.5f - RADIUS;
            p.x = Mathf.Clamp(p.x, -hw, hw);
            p.y = Mathf.Clamp(p.y, -hh, hh);
            transform.position = new Vector3(p.x, p.y, 0f);

            // ── 조준: 마우스 방향 ──
            if (CameraController.I != null)
            {
                Vector2 d = CameraController.MouseWorld - Pos;
                if (d.sqrMagnitude > 0.0001f) AimDir = d.normalized;
            }
            if (aimTf != null)
            {
                aimTf.localPosition = new Vector3(AimDir.x * 0.55f, AimDir.y * 0.55f, 0f);
                aimTf.localRotation = Quaternion.Euler(0f, 0f, Mathf.Atan2(AimDir.y, AimDir.x) * Mathf.Rad2Deg);
            }

            UpdateSort();
        }

        /// y 기반 렌더 정렬 갱신 (매 프레임)
        void UpdateSort()
        {
            float y = Pos.y;
            if (BodySR != null) BodySR.sortingOrder = SpriteFactory.SortOrder(y);
            if (shadowSR != null) shadowSR.sortingOrder = SpriteFactory.SortOrder(y, -500);
            if (aimTf != null)
            {
                var sr = aimTf.GetComponent<SpriteRenderer>();
                if (sr != null) sr.sortingOrder = SpriteFactory.SortOrder(y, 2);
            }
        }
    }
}
