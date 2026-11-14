// =====================================================================
//  때찌때찌: 얄밉이  -  공통 설정 / 버전 호환 / 입력 래퍼 / 자동 부트스트랩
//  - 빈 씬에서 Play만 누르면 Bootstrap이 게임 전체를 코드로 생성합니다.
//  - Unity 2021.3 LTS ~ Unity 6 / Built-in · URP / 구·신 Input System 모두 대응
// =====================================================================
using UnityEngine;

namespace Ttajji
{
    /// <summary>게임 전역 상수 (픽셀 해상도, 방 크기 등)</summary>
    public static class Cfg
    {
        public const int PPU = 16;                 // 1 유닛 = 16 픽셀
        public const int ViewW = 320, ViewH = 180; // 내부 렌더 해상도 (픽셀 아트 캔버스)
        public const int Margin = 16;              // 화면 흔들림 대비 여백
        public const int CanvasW = ViewW + Margin * 2;
        public const int CanvasH = ViewH + Margin * 2;

        public const float FloorY = -4.375f;       // 바닥 윗면 (월드 좌표)
        public const float WallX = 9.75f;          // 좌우 벽
        public const float CeilY = 5.625f;         // 천장
        public const float StandHeight = 1.70f;    // 서 있을 때 몸통 중심 높이(바닥 기준)
        public const float Gravity = -18f;

        public static float HalfViewW { get { return ViewW * 0.5f / PPU; } }
        public static float HalfViewH { get { return ViewH * 0.5f / PPU; } }
    }

    /// <summary>Unity 버전별 API 차이를 흡수</summary>
    public static class Compat
    {
        public static Vector2 Vel(this Rigidbody2D rb)
        {
#if UNITY_6000_0_OR_NEWER
            return rb.linearVelocity;
#else
            return rb.velocity;
#endif
        }

        public static void SetVel(this Rigidbody2D rb, Vector2 v)
        {
#if UNITY_6000_0_OR_NEWER
            rb.linearVelocity = v;
#else
            rb.velocity = v;
#endif
        }

        public static void SetDamping(this Rigidbody2D rb, float linear, float angular)
        {
#if UNITY_6000_0_OR_NEWER
            rb.linearDamping = linear;
            rb.angularDamping = angular;
#else
            rb.drag = linear;
            rb.angularDrag = angular;
#endif
        }

        public static T FindAny<T>() where T : Object
        {
#if UNITY_2022_2_OR_NEWER
            return Object.FindFirstObjectByType<T>();
#else
            return Object.FindObjectOfType<T>();
#endif
        }
    }

    public enum K { D1, D2, D3, D4, D5, D6, D7, D8, R, C, V, H }

    /// <summary>구 Input Manager / 신 Input System 어느 쪽이든 동작하는 입력 래퍼</summary>
    public static class In
    {
#if ENABLE_LEGACY_INPUT_MANAGER || !ENABLE_INPUT_SYSTEM || !TTAJJI_INPUTSYSTEM
        static readonly KeyCode[] map =
        {
            KeyCode.Alpha1, KeyCode.Alpha2, KeyCode.Alpha3, KeyCode.Alpha4,
            KeyCode.Alpha5, KeyCode.Alpha6, KeyCode.Alpha7, KeyCode.Alpha8,
            KeyCode.R, KeyCode.C, KeyCode.V, KeyCode.H
        };
        public static Vector2 MousePos { get { return Input.mousePosition; } }
        public static bool Held(int b) { return Input.GetMouseButton(b); }
        public static bool Down(int b) { return Input.GetMouseButtonDown(b); }
        public static float Scroll { get { return Input.mouseScrollDelta.y; } }
        public static bool Key(K k) { return Input.GetKeyDown(map[(int)k]); }
#else
        static readonly UnityEngine.InputSystem.Key[] map =
        {
            UnityEngine.InputSystem.Key.Digit1, UnityEngine.InputSystem.Key.Digit2,
            UnityEngine.InputSystem.Key.Digit3, UnityEngine.InputSystem.Key.Digit4,
            UnityEngine.InputSystem.Key.Digit5, UnityEngine.InputSystem.Key.Digit6,
            UnityEngine.InputSystem.Key.Digit7, UnityEngine.InputSystem.Key.Digit8,
            UnityEngine.InputSystem.Key.R, UnityEngine.InputSystem.Key.C,
            UnityEngine.InputSystem.Key.V, UnityEngine.InputSystem.Key.H
        };
        static UnityEngine.InputSystem.Mouse M { get { return UnityEngine.InputSystem.Mouse.current; } }
        static UnityEngine.InputSystem.Controls.ButtonControl Btn(int b)
        {
            return b == 0 ? M.leftButton : (b == 1 ? M.rightButton : M.middleButton);
        }
        public static Vector2 MousePos { get { return M != null ? M.position.ReadValue() : Vector2.zero; } }
        public static bool Held(int b) { return M != null && Btn(b).isPressed; }
        public static bool Down(int b) { return M != null && Btn(b).wasPressedThisFrame; }
        public static float Scroll { get { return M != null ? M.scroll.ReadValue().y : 0f; } }
        public static bool Key(K k)
        {
            var kb = UnityEngine.InputSystem.Keyboard.current;
            return kb != null && kb[map[(int)k]].wasPressedThisFrame;
        }
#endif
    }

    /// <summary>벽/바닥/천장 표시용 마커 (충돌 피해 판정에 사용)</summary>
    public class EnvSurface : MonoBehaviour { }

    /// <summary>씬에 아무것도 없어도 Play 시 게임을 자동 생성</summary>
    public static class Bootstrap
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (Compat.FindAny<GameManager>() != null) return;
            var go = new GameObject("TtajjiGame");
            go.AddComponent<GameManager>();
        }
    }
}
