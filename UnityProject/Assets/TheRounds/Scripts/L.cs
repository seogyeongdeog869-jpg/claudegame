using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Tiny localisation helper. WebGL players have no system fonts, so Korean glyphs only render
    /// when a font is bundled at Resources/Fonts/ui (e.g. ui.ttf). Without it the UI stays English.
    /// </summary>
    public static class L
    {
        static bool initialised;

        /// <summary>Font loaded from Resources/Fonts/ui, or null.</summary>
        public static Font UIFont { get; private set; }

        /// <summary>True when Korean strings are shown.</summary>
        public static bool Korean { get; private set; }

        public static bool CanToggle => UIFont != null;

        public static void Init()
        {
            if (initialised) return;
            initialised = true;
            UIFont = Resources.Load<Font>("Fonts/ui");
            Korean = UIFont != null;
        }

        public static void Toggle()
        {
            if (UIFont != null) Korean = !Korean;
        }

        /// <summary>Pick the Korean or English string.</summary>
        public static string T(string ko, string en)
        {
            return Korean ? ko : en;
        }
    }
}
