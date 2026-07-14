using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace LastDrop
{
    /// UGUI 코드 생성 헬퍼 (에셋 0개, 한글 OS 폰트 폴백)
    public static class UiKit
    {
        static Font font;
        static bool fontTried;
        static Sprite circleSprite;

        public static Font DefaultFont()
        {
            if (fontTried) return font;
            fontTried = true;
            try { font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf"); }
            catch (System.Exception) { font = null; }
            if (font == null)
            {
                try { font = Resources.GetBuiltinResource<Font>("Arial.ttf"); }
                catch (System.Exception) { font = null; }
            }
            if (font == null)
            {
                try
                {
                    font = Font.CreateDynamicFontFromOSFont(
                        new string[] { "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Arial" }, 16);
                }
                catch (System.Exception) { font = null; }
            }
            return font;
        }

        public static Canvas EnsureCanvas(string name, int sortOrder)
        {
            var go = new GameObject(name);
            var canvas = go.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = sortOrder;
            var scaler = go.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1600f, 900f);
            scaler.matchWidthOrHeight = 0.5f;
            go.AddComponent<GraphicRaycaster>();

            // FindObjectOfType는 Unity 6에서 폐기 예정 → current로 판단
            if (EventSystem.current == null)
            {
                var es = new GameObject("EventSystem");
                es.AddComponent<EventSystem>();
                es.AddComponent<StandaloneInputModule>();
            }
            return canvas;
        }

        public static RectTransform Rect(Transform parent, string name)
        {
            var go = new GameObject(name);
            var rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            return rt;
        }

        public static void Set(RectTransform rt, Vector2 anchorMin, Vector2 anchorMax, Vector2 offsetMin, Vector2 offsetMax)
        {
            rt.anchorMin = anchorMin;
            rt.anchorMax = anchorMax;
            rt.offsetMin = offsetMin;
            rt.offsetMax = offsetMax;
        }

        public static Image Box(Transform parent, Color c)
        {
            var go = new GameObject("box");
            var img = go.AddComponent<Image>();
            go.transform.SetParent(parent, false);
            img.color = c;
            img.raycastTarget = false;
            return img;
        }

        public static Text Label(Transform parent, string text, int size, TextAnchor align, Color color)
        {
            var go = new GameObject("label");
            var t = go.AddComponent<Text>();
            go.transform.SetParent(parent, false);
            t.font = DefaultFont();
            t.text = text;
            t.fontSize = size;
            t.alignment = align;
            t.color = color;
            t.supportRichText = true;
            t.horizontalOverflow = HorizontalWrapMode.Overflow;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            t.raycastTarget = false;
            return t;
        }

        public static Button TextButton(Transform parent, string label, int fontSize, Color bg, Color fg, UnityEngine.Events.UnityAction onClick)
        {
            var go = new GameObject("button");
            var img = go.AddComponent<Image>();
            go.transform.SetParent(parent, false);
            img.color = bg;
            img.raycastTarget = true;
            var btn = go.AddComponent<Button>();
            btn.targetGraphic = img;
            if (onClick != null) btn.onClick.AddListener(onClick);
            var t = Label(go.transform, label, fontSize, TextAnchor.MiddleCenter, fg);
            Set(t.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            return btn;
        }

        public static Image Bar(Transform parent, Color back, Color fill, out Image fillImg)
        {
            var bg = Box(parent, back);
            fillImg = Box(bg.transform, fill);
            Set(fillImg.rectTransform, Vector2.zero, Vector2.one, new Vector2(2f, 2f), new Vector2(-2f, -2f));
            return bg;
        }

        public static void SetBar(Image fillImg, float ratio)
        {
            if (fillImg == null) return;
            fillImg.rectTransform.anchorMax = new Vector2(Mathf.Clamp01(Mathf.Max(0.001f, ratio)), 1f);
        }

        /// 원형 스프라이트 (미니맵 마스크/점)
        public static Sprite CircleSprite()
        {
            if (circleSprite != null) return circleSprite;
            const int S = 128;
            var tex = new Texture2D(S, S, TextureFormat.RGBA32, false);
            var px = new Color[S * S];
            float c = (S - 1) * 0.5f, r = S * 0.5f - 1f;
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++)
                {
                    float dx = x - c, dy = y - c;
                    px[y * S + x] = (dx * dx + dy * dy) <= r * r ? Color.white : Color.clear;
                }
            tex.SetPixels(px);
            tex.Apply();
            circleSprite = Sprite.Create(tex, new Rect(0, 0, S, S), new Vector2(0.5f, 0.5f), 100f);
            return circleSprite;
        }
    }
}
