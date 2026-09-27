using TMPro;
using UnityEngine;

namespace Riftline
{
    /// <summary>Colours and fonts of the dark-neon tactical UI. Fonts are SDF assets built at runtime from the bundled TTFs.</summary>
    public static class UITheme
    {
        public static readonly Color Bg = Hex("0A0E15");
        public static readonly Color Panel = Hex("111723", 0.92f);
        public static readonly Color PanelSoft = Hex("1A2231", 0.85f);
        public static readonly Color Line = Hex("FFFFFF", 0.12f);
        public static readonly Color Text = Hex("ECE8E1");
        public static readonly Color TextDim = Hex("8C95A8");
        public static readonly Color Accent = Hex("FF4655");
        public static readonly Color Ally = Hex("35E6D0");
        public static readonly Color Enemy = Hex("FF4655");
        public static readonly Color Gold = Hex("FFC857");
        public static readonly Color Spike = Hex("FF2E88");
        public static readonly Color Good = Hex("5CFF9D");
        public static readonly Color Warn = Hex("FFB020");

        static TMP_FontAsset display, body, bold;
        static bool fontsBuilt;

        public static TMP_FontAsset Display { get { BuildFonts(); return display; } }
        public static TMP_FontAsset Body { get { BuildFonts(); return body; } }
        public static TMP_FontAsset Bold { get { BuildFonts(); return bold; } }

        public static Color Hex(string hex, float alpha = 1f)
        {
            ColorUtility.TryParseHtmlString("#" + hex, out var c);
            c.a = alpha;
            return c;
        }

        static void BuildFonts()
        {
            if (fontsBuilt) return;
            fontsBuilt = true;
            var korean = Create("Pretendard-Bold");
            display = Create("BebasNeue-Regular", korean);
            body = Create("BarlowCondensed-SemiBold", korean);
            bold = Create("BarlowCondensed-Bold", korean);
        }

        static TMP_FontAsset Create(string fontName, TMP_FontAsset fallback = null)
        {
            var font = AssetLibrary.Font(fontName);
            if (font == null) return fallback;
            var asset = TMP_FontAsset.CreateFontAsset(font);
            if (asset == null) return fallback;
            asset.name = fontName + " SDF (runtime)";
            if (fallback != null)
            {
                if (asset.fallbackFontAssetTable == null)
                    asset.fallbackFontAssetTable = new System.Collections.Generic.List<TMP_FontAsset>();
                asset.fallbackFontAssetTable.Add(fallback);
            }
            return asset;
        }
    }
}
