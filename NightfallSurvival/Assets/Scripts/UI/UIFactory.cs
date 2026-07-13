using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Nightfall
{
    /// UGUI 코드 생성 헬퍼. 계약 §7.
    public static class UIFactory
    {
        static Font font;
        static bool fontTried;

        /// 내장 폰트 → OS 폰트 폴백 체인 (한글 지원)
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

        /// ScreenSpaceOverlay 캔버스 + 스케일러 + 레이캐스터 (+ EventSystem 보장)
        public static Canvas EnsureCanvas(string name, int sortOrder)
        {
            var go = new GameObject(name);
            var canvas = go.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = sortOrder;
            var scaler = go.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1280f, 720f);
            scaler.matchWidthOrHeight = 0.5f;
            go.AddComponent<GraphicRaycaster>();

            if (Object.FindObjectOfType<EventSystem>() == null)
            {
                var es = new GameObject("EventSystem");
                es.AddComponent<EventSystem>();
                es.AddComponent<StandaloneInputModule>();
            }
            return canvas;
        }

        /// 빈 RectTransform 자식
        public static RectTransform Rect(Transform parent, string name)
        {
            var go = new GameObject(name);
            var rt = go.AddComponent<RectTransform>();
            rt.SetParent(parent, false);
            return rt;
        }

        /// 앵커/오프셋 일괄 설정
        public static void Set(RectTransform rt, Vector2 anchorMin, Vector2 anchorMax, Vector2 offsetMin, Vector2 offsetMax)
        {
            rt.anchorMin = anchorMin;
            rt.anchorMax = anchorMax;
            rt.offsetMin = offsetMin;
            rt.offsetMax = offsetMax;
        }

        /// 단색 박스 (장식용 — raycast 차단 안 함)
        public static Image Box(Transform parent, Color c)
        {
            var go = new GameObject("box");
            var img = go.AddComponent<Image>();
            go.transform.SetParent(parent, false);
            img.color = c;
            img.raycastTarget = false;
            return img;
        }

        /// 텍스트 라벨 (rich text on, 오버플로 허용, raycast 차단 안 함)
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

        /// 배경 + 라벨 버튼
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

        /// 배경 + fill 바. fill은 anchorMax.x(0~1)로 채움 표현.
        public static Image Bar(Transform parent, Color back, Color fill, out Image fillImg)
        {
            var bg = Box(parent, back);
            fillImg = Box(bg.transform, fill);
            Set(fillImg.rectTransform, Vector2.zero, Vector2.one, new Vector2(2f, 2f), new Vector2(-2f, -2f));
            return bg;
        }

        /// fill 바 채움 갱신 (0~1)
        public static void SetBar(Image fillImg, float ratio)
        {
            if (fillImg == null) return;
            fillImg.rectTransform.anchorMax = new Vector2(Mathf.Clamp01(ratio), 1f);
        }

        /// "<color=#..>■</color>" 착색 아이콘 문자열
        public static string IconText(ItemDef def)
        {
            if (def == null) return "";
            return "<color=#" + ColorUtility.ToHtmlStringRGB(def.color) + ">" + def.icon + "</color>";
        }
    }
}
