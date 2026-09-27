using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace Riftline
{
    /// <summary>
    /// Unified input: keyboard/mouse, gamepad and on-screen touch controls (virtual inputs).
    /// Uses the Input System package when its backend is enabled, otherwise the legacy Input Manager.
    /// </summary>
    public static class GameInput
    {
        const int ActionCount = (int)GameAction.Inspect + 1;
        const float ValorantYawPerCount = 0.07f;
        const float StickDegreesPerSecond = 240f;

        static readonly bool[] virtualHeld = new bool[ActionCount];
        static readonly bool[] prevHeld = new bool[ActionCount];
        static readonly bool[] held = new bool[ActionCount];
        static Vector2 virtualMove;
        static Vector2 virtualLook;
        static int lastUpdateFrame = -1;

        /// <summary>True while a menu/overlay needs the cursor; gameplay input is suppressed.</summary>
        public static bool UIHasFocus { get; set; }

        public static bool TouchActive { get; private set; }

        public static void SetVirtual(GameAction action, bool isHeld) => virtualHeld[(int)action] = isHeld;
        public static void SetVirtualMove(Vector2 move) => virtualMove = Vector2.ClampMagnitude(move, 1f);
        public static void AddVirtualLook(Vector2 degrees) => virtualLook += degrees;

        /// <summary>Call once per frame before gameplay reads input (InputUpdater does this).</summary>
        public static void Update()
        {
            if (lastUpdateFrame == Time.frameCount) return;
            lastUpdateFrame = Time.frameCount;
            for (int i = 0; i < ActionCount; i++)
            {
                prevHeld[i] = held[i];
                held[i] = virtualHeld[i] || DeviceHeld((GameAction)i);
            }
            TouchActive = DetectTouch();
        }

        /// <summary>Clears per-frame accumulators. Called at the end of the frame by InputUpdater.</summary>
        public static void EndFrame() => virtualLook = Vector2.zero;

        public static bool Held(GameAction a) => held[(int)a];
        public static bool Pressed(GameAction a) => held[(int)a] && !prevHeld[(int)a];

        public static Vector2 Move()
        {
            Vector2 m = virtualMove;
#if ENABLE_INPUT_SYSTEM
            var kb = Keyboard.current;
            if (kb != null)
            {
                if (kb[Key.W].isPressed) m.y += 1f;
                if (kb[Key.S].isPressed) m.y -= 1f;
                if (kb[Key.D].isPressed) m.x += 1f;
                if (kb[Key.A].isPressed) m.x -= 1f;
            }
            var gp = Gamepad.current;
            if (gp != null)
            {
                Vector2 stick = gp.leftStick.ReadValue();
                if (stick.sqrMagnitude > 0.02f) m += stick;
            }
#else
            if (Input.GetKey(KeyCode.W)) m.y += 1f;
            if (Input.GetKey(KeyCode.S)) m.y -= 1f;
            if (Input.GetKey(KeyCode.D)) m.x += 1f;
            if (Input.GetKey(KeyCode.A)) m.x -= 1f;
#endif
            return Vector2.ClampMagnitude(m, 1f);
        }

        /// <summary>Look delta this frame in degrees (x = yaw, y = pitch up), sensitivity applied.</summary>
        public static Vector2 LookDegrees(float sensitivityScale)
        {
            var s = SaveSystem.Settings;
            Vector2 counts = Vector2.zero;
            Vector2 stickDegrees = Vector2.zero;
#if ENABLE_INPUT_SYSTEM
            if (Mouse.current != null && Cursor.lockState == CursorLockMode.Locked)
                counts = Mouse.current.delta.ReadValue();
            var gp = Gamepad.current;
            if (gp != null)
            {
                Vector2 stick = gp.rightStick.ReadValue();
                float mag = stick.magnitude;
                if (mag > 0.12f)
                    stickDegrees = stick / mag * (Mathf.Pow((mag - 0.12f) / 0.88f, 2f) * StickDegreesPerSecond * Time.unscaledDeltaTime);
            }
#else
            if (Cursor.lockState == CursorLockMode.Locked)
                counts = new Vector2(Input.GetAxisRaw("Mouse X"), Input.GetAxisRaw("Mouse Y")) * 10f;
#endif
            Vector2 deg = counts * (s.sensitivity * ValorantYawPerCount) + stickDegrees * s.sensitivity * 2.5f;
            deg *= sensitivityScale;
            deg += virtualLook * s.touchSensitivity * sensitivityScale;
            if (s.invertY) deg.y = -deg.y;
            return deg;
        }

        public static float ScrollDelta()
        {
#if ENABLE_INPUT_SYSTEM
            return Mouse.current != null ? Mouse.current.scroll.ReadValue().y : 0f;
#else
            return Input.mouseScrollDelta.y;
#endif
        }

        public static void LockCursor(bool locked)
        {
            Cursor.lockState = locked ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !locked;
        }

        static bool DetectTouch()
        {
            int mode = SaveSystem.Settings.touchMode;
            if (mode == 1) return true;
            if (mode == 2) return false;
#if ENABLE_INPUT_SYSTEM
            return Touchscreen.current != null && Application.isMobilePlatform;
#else
            return Input.touchSupported && Application.isMobilePlatform;
#endif
        }

#if ENABLE_INPUT_SYSTEM
        static bool DeviceHeld(GameAction a)
        {
            var kb = Keyboard.current;
            var mouse = Mouse.current;
            var gp = Gamepad.current;
            bool k(Key key) => kb != null && kb[key].isPressed;
            switch (a)
            {
                case GameAction.Fire: return (mouse != null && mouse.leftButton.isPressed) || (gp != null && gp.rightTrigger.isPressed);
                case GameAction.AltFire: return (mouse != null && mouse.rightButton.isPressed) || (gp != null && gp.leftTrigger.isPressed);
                case GameAction.Jump: return k(Key.Space) || (gp != null && gp.buttonSouth.isPressed);
                case GameAction.Crouch: return k(Key.LeftCtrl) || (gp != null && gp.buttonEast.isPressed);
                case GameAction.Walk: return k(Key.LeftShift) || (gp != null && gp.leftStickButton.isPressed);
                case GameAction.Reload: return k(Key.R) || (gp != null && gp.buttonWest.isPressed);
                case GameAction.Interact: return k(Key.F) || (gp != null && gp.dpad.right.isPressed);
                case GameAction.AbilityC: return k(Key.C) || (gp != null && gp.dpad.left.isPressed);
                case GameAction.AbilityQ: return k(Key.Q) || (gp != null && gp.leftShoulder.isPressed);
                case GameAction.AbilityE: return k(Key.E) || (gp != null && gp.rightShoulder.isPressed);
                case GameAction.Ultimate: return k(Key.X) || (gp != null && gp.dpad.up.isPressed);
                case GameAction.Primary: return k(Key.Digit1);
                case GameAction.Secondary: return k(Key.Digit2);
                case GameAction.Melee: return k(Key.Digit3);
                case GameAction.Spike: return k(Key.Digit4);
                case GameAction.CycleWeapon: return gp != null && gp.buttonNorth.isPressed;
                case GameAction.Buy: return k(Key.B) || (gp != null && gp.dpad.down.isPressed);
                case GameAction.Scoreboard: return k(Key.Tab) || (gp != null && gp.selectButton.isPressed);
                case GameAction.Pause: return k(Key.Escape) || (gp != null && gp.startButton.isPressed);
                case GameAction.Drop: return k(Key.G);
                case GameAction.Inspect: return k(Key.Y);
                default: return false;
            }
        }
#else
        static bool DeviceHeld(GameAction a)
        {
            switch (a)
            {
                case GameAction.Fire: return Input.GetMouseButton(0);
                case GameAction.AltFire: return Input.GetMouseButton(1);
                case GameAction.Jump: return Input.GetKey(KeyCode.Space);
                case GameAction.Crouch: return Input.GetKey(KeyCode.LeftControl);
                case GameAction.Walk: return Input.GetKey(KeyCode.LeftShift);
                case GameAction.Reload: return Input.GetKey(KeyCode.R);
                case GameAction.Interact: return Input.GetKey(KeyCode.F);
                case GameAction.AbilityC: return Input.GetKey(KeyCode.C);
                case GameAction.AbilityQ: return Input.GetKey(KeyCode.Q);
                case GameAction.AbilityE: return Input.GetKey(KeyCode.E);
                case GameAction.Ultimate: return Input.GetKey(KeyCode.X);
                case GameAction.Primary: return Input.GetKey(KeyCode.Alpha1);
                case GameAction.Secondary: return Input.GetKey(KeyCode.Alpha2);
                case GameAction.Melee: return Input.GetKey(KeyCode.Alpha3);
                case GameAction.Spike: return Input.GetKey(KeyCode.Alpha4);
                case GameAction.Buy: return Input.GetKey(KeyCode.B);
                case GameAction.Scoreboard: return Input.GetKey(KeyCode.Tab);
                case GameAction.Pause: return Input.GetKey(KeyCode.Escape);
                case GameAction.Drop: return Input.GetKey(KeyCode.G);
                case GameAction.Inspect: return Input.GetKey(KeyCode.Y);
                default: return false;
            }
        }
#endif
    }
}
