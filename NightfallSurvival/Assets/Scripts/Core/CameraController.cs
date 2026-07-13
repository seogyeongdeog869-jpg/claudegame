using UnityEngine;

namespace Nightfall
{
    /// 카메라: 플레이어 추적 + 월드 경계 클램프 + 흔들림 + 하늘색/밤 틴트 오버레이.
    public class CameraController : MonoBehaviour
    {
        public static CameraController I;
        public Camera Cam;

        Vector3 basePos;            // 흔들림을 제외한 카메라 기준 위치
        float shake;                // 남은 흔들림 강도 (누적)
        SpriteRenderer overlay;     // 밤 틴트 (카메라 자식, 뷰 전체 커버)

        /// Camera.main 있으면 재사용, 없으면 생성. 중복 호출 안전.
        public static void Ensure()
        {
            if (I != null) return;
            Camera cam = Camera.main;
            if (cam == null)
            {
                var go = new GameObject("Main Camera");
                try { go.tag = "MainCamera"; } catch (System.Exception) { } // 태그 미등록 환경 대비
                cam = go.AddComponent<Camera>();
                go.transform.position = new Vector3(0f, 0f, -10f);
            }
            cam.orthographic = true;
            cam.orthographicSize = 7f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.42f, 0.65f, 0.83f);
            if (cam.GetComponent<CameraController>() == null)
                cam.gameObject.AddComponent<CameraController>();
        }

        void Awake()
        {
            I = this;
            Cam = GetComponent<Camera>();
            Vector3 p = transform.position;
            basePos = new Vector3(p.x, p.y, -10f);
            transform.position = basePos;
            BuildOverlay();
        }

        // 밤 틴트 오버레이 (계약 §0-12: order 5000)
        void BuildOverlay()
        {
            var go = new GameObject("NightTint");
            go.transform.SetParent(transform, false);
            go.transform.localPosition = new Vector3(0f, 0f, 10f); // 카메라 앞 (월드 z≈0)
            overlay = go.AddComponent<SpriteRenderer>();
            overlay.sprite = SpriteFactory.White;
            overlay.color = new Color(0f, 0f, 0f, 0f);
            overlay.sortingOrder = 5000;
        }

        /// 흔들림 누적 (LateUpdate에서 감쇠)
        public void Shake(float strength)
        {
            if (strength <= 0f) return;
            shake = Mathf.Min(shake + strength, 1.2f);
        }

        public static Vector2 MouseWorld
        {
            get
            {
                if (I == null || I.Cam == null) return Vector2.zero;
                Vector3 p = I.Cam.ScreenToWorldPoint(Input.mousePosition);
                return new Vector2(p.x, p.y);
            }
        }

        void LateUpdate()
        {
            if (Cam == null) return;

            // 플레이어 추적 (없으면 현 위치 유지)
            if (PlayerController.I != null)
            {
                Vector2 tp = PlayerController.I.Pos;
                Vector3 target = new Vector3(tp.x, tp.y, basePos.z);
                basePos = Vector3.Lerp(basePos, target, Mathf.Clamp01(Time.deltaTime * 6f));
            }

            // 월드 경계 클램프 (뷰 반너비 고려, 월드가 더 작으면 중앙 고정)
            float halfH = Cam.orthographicSize;
            float halfW = halfH * Cam.aspect;
            basePos.x = ClampAxis(basePos.x, Config.WORLD_W * 0.5f, halfW);
            basePos.y = ClampAxis(basePos.y, Config.WORLD_H * 0.5f, halfH);

            // 흔들림 감쇠 + 오프셋 (일시정지 중에는 정지)
            Vector2 off = Vector2.zero;
            if (Time.deltaTime > 0f && shake > 0.001f)
            {
                shake = Mathf.MoveTowards(shake, 0f, Time.deltaTime * 3f);
                off = new Vector2(Random.Range(-1f, 1f), Random.Range(-1f, 1f)) * (shake * 0.12f);
            }
            transform.position = new Vector3(basePos.x + off.x, basePos.y + off.y, basePos.z);

            // 하늘색 / 밤 틴트
            if (DayNightCycle.I != null)
            {
                Cam.backgroundColor = DayNightCycle.I.SkyColor();
                if (overlay != null) overlay.color = DayNightCycle.I.OverlayColor();
            }

            // 오버레이가 항상 뷰 전체를 덮도록 스케일 갱신
            if (overlay != null && overlay.sprite != null)
            {
                float u = overlay.sprite.bounds.size.x; // White = 0.125u
                if (u > 0f)
                    overlay.transform.localScale = new Vector3((halfW * 2f + 1f) / u, (halfH * 2f + 1f) / u, 1f);
            }
        }

        static float ClampAxis(float v, float worldHalf, float viewHalf)
        {
            float m = worldHalf - viewHalf;
            if (m <= 0f) return 0f; // 월드가 뷰보다 작으면 중앙
            return Mathf.Clamp(v, -m, m);
        }
    }
}
