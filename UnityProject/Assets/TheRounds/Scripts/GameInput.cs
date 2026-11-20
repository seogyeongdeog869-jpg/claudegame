using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace TheRounds
{
    /// <summary>
    /// Input adapter. Uses the Input System package when the project enables it
    /// (ENABLE_INPUT_SYSTEM), otherwise the legacy Input Manager.
    /// The shipped project uses the legacy path (no Input System package in the manifest).
    /// </summary>
    public static class GameInput
    {
        // Legacy "Mouse X" is roughly pixels * 0.1; the Input System branch is scaled to match.
        const float InputSystemMouseScale = 0.1f;

#if !ENABLE_INPUT_SYSTEM
        static bool mouseAxesBroken;
#endif

        /// <summary>WASD / arrow keys, x = strafe, y = forward.</summary>
        public static Vector2 Move
        {
            get
            {
                float x = 0f, y = 0f;
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                if (kb == null) return Vector2.zero;
                if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) x += 1f;
                if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) x -= 1f;
                if (kb.wKey.isPressed || kb.upArrowKey.isPressed) y += 1f;
                if (kb.sKey.isPressed || kb.downArrowKey.isPressed) y -= 1f;
#else
                if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) x += 1f;
                if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) x -= 1f;
                if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)) y += 1f;
                if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) y -= 1f;
#endif
                var v = new Vector2(x, y);
                return v.sqrMagnitude > 1f ? v.normalized : v;
            }
        }

        /// <summary>Mouse movement this frame (legacy axis units).</summary>
        public static Vector2 Look
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var m = Mouse.current;
                if (m == null) return Vector2.zero;
                return m.delta.ReadValue() * InputSystemMouseScale;
#else
                if (mouseAxesBroken) return Vector2.zero;
                try
                {
                    return new Vector2(Input.GetAxisRaw("Mouse X"), Input.GetAxisRaw("Mouse Y"));
                }
                catch (System.ArgumentException)
                {
                    // Input Manager without the default mouse axes.
                    mouseAxesBroken = true;
                    Debug.LogWarning("[TheRounds] 'Mouse X'/'Mouse Y' axes are missing in the Input Manager.");
                    return Vector2.zero;
                }
#endif
            }
        }

        public static bool Sprint
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                return kb != null && (kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed);
#else
                return Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
#endif
            }
        }

        /// <summary>C (and Ctrl outside of browsers, where Ctrl+W would close the tab).</summary>
        public static bool Crouch
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                if (kb == null) return false;
                if (kb.cKey.isPressed) return true;
#if !(UNITY_WEBGL && !UNITY_EDITOR)
                if (kb.leftCtrlKey.isPressed || kb.rightCtrlKey.isPressed) return true;
#endif
                return false;
#else
                if (Input.GetKey(KeyCode.C)) return true;
#if !(UNITY_WEBGL && !UNITY_EDITOR)
                if (Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.RightControl)) return true;
#endif
                return false;
#endif
            }
        }

        public static bool FlashlightPressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                return kb != null && kb.fKey.wasPressedThisFrame;
#else
                return Input.GetKeyDown(KeyCode.F);
#endif
            }
        }

        public static bool InteractPressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                return kb != null && kb.eKey.wasPressedThisFrame;
#else
                return Input.GetKeyDown(KeyCode.E);
#endif
            }
        }

        public static bool PausePressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                return kb != null && (kb.escapeKey.wasPressedThisFrame || kb.pKey.wasPressedThisFrame);
#else
                return Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.P);
#endif
            }
        }

        public static bool RetryPressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                return kb != null && kb.rKey.wasPressedThisFrame;
#else
                return Input.GetKeyDown(KeyCode.R);
#endif
            }
        }

        public static bool LanguagePressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                return kb != null && kb.lKey.wasPressedThisFrame;
#else
                return Input.GetKeyDown(KeyCode.L);
#endif
            }
        }

        public static bool ClickPressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var m = Mouse.current;
                return m != null && m.leftButton.wasPressedThisFrame;
#else
                return Input.GetMouseButtonDown(0);
#endif
            }
        }

        public static bool AnyConfirmPressed
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = Keyboard.current;
                bool keys = kb != null && (kb.spaceKey.wasPressedThisFrame || kb.enterKey.wasPressedThisFrame);
                return keys || ClickPressed;
#else
                return ClickPressed || Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.Return);
#endif
            }
        }
    }
}
