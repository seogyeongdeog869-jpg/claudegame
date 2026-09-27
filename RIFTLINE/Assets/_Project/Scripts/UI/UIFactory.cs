using System;
using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem.UI;
#endif

namespace Riftline
{
    /// <summary>Code-built uGUI helpers (no prefabs needed). Reference resolution 1920x1080.</summary>
    public static class UIFactory
    {
        public static readonly Vector2 Reference = new Vector2(1920f, 1080f);

        public static Canvas Canvas(string name, int sortOrder, Transform parent = null)
        {
            var go = new GameObject(name, typeof(RectTransform));
            if (parent != null) go.transform.SetParent(parent, false);
            var canvas = go.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = sortOrder;
            canvas.pixelPerfect = false;
            var scaler = go.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = Reference;
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            scaler.matchWidthOrHeight = 0.5f;
            go.AddComponent<GraphicRaycaster>();
            return canvas;
        }

        public static void EnsureEventSystem()
        {
            if (EventSystem.current != null) return;
            var go = new GameObject("EventSystem");
            go.AddComponent<EventSystem>();
#if ENABLE_INPUT_SYSTEM
            go.AddComponent<InputSystemUIInputModule>().AssignDefaultActions();
#else
            go.AddComponent<StandaloneInputModule>();
#endif
        }

        public static RectTransform Rect(string name, Transform parent)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.layer = 5;
            var rt = (RectTransform)go.transform;
            rt.SetParent(parent, false);
            return rt;
        }

        public static RectTransform Fill(RectTransform rt, float left = 0, float top = 0, float right = 0, float bottom = 0)
        {
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.pivot = new Vector2(0.5f, 0.5f);
            rt.offsetMin = new Vector2(left, bottom);
            rt.offsetMax = new Vector2(-right, -top);
            return rt;
        }

        /// <summary>Anchor at one point (0..1 of parent), pivot, anchored position and size.</summary>
        public static RectTransform Place(RectTransform rt, Vector2 anchor, Vector2 pivot, Vector2 pos, Vector2 size)
        {
            rt.anchorMin = rt.anchorMax = anchor;
            rt.pivot = pivot;
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            return rt;
        }

        public static Image Image(Transform parent, string name, Color color, Sprite sprite = null, bool raycast = false)
        {
            var rt = Rect(name, parent);
            var img = rt.gameObject.AddComponent<Image>();
            img.sprite = sprite;
            img.color = color;
            img.raycastTarget = raycast;
            if (sprite != null && sprite.border != Vector4.zero) img.type = UnityEngine.UI.Image.Type.Sliced;
            return img;
        }

        public static TextMeshProUGUI Label(Transform parent, string name, string text, float size, Color color,
            TextAlignmentOptions align = TextAlignmentOptions.Center, TMP_FontAsset font = null)
        {
            var rt = Rect(name, parent);
            var t = rt.gameObject.AddComponent<TextMeshProUGUI>();
            var f = font != null ? font : UITheme.Body;
            if (f != null) t.font = f;
            t.text = text;
            t.fontSize = size;
            t.color = color;
            t.alignment = align;
            t.raycastTarget = false;
            t.textWrappingMode = TextWrappingModes.NoWrap;
            t.overflowMode = TextOverflowModes.Overflow;
            return t;
        }

        public static CanvasGroup Group(Component c)
        {
            var g = c.GetComponent<CanvasGroup>();
            return g != null ? g : c.gameObject.AddComponent<CanvasGroup>();
        }

        /// <summary>Valorant-style button: dark plate, thin outline, sliding accent fill on hover.</summary>
        public static Button Button(Transform parent, string label, Action onClick, Vector2 size, float fontSize = 30f,
            bool primary = false)
        {
            var bg = Image(parent, "Btn_" + label, primary ? UITheme.Accent : UITheme.PanelSoft, UISprites.RoundedSmall, true);
            bg.rectTransform.sizeDelta = size;
            var outline = Image(bg.transform, "Outline", UITheme.Line, UISprites.RoundedOutline);
            Fill(outline.rectTransform);
            var fill = Image(bg.transform, "Fill", primary ? Color.white : UITheme.Accent, UISprites.RoundedSmall);
            Fill(fill.rectTransform);
            fill.rectTransform.pivot = new Vector2(0f, 0.5f);
            fill.rectTransform.localScale = new Vector3(0f, 1f, 1f);
            var text = Label(bg.transform, "Label", label, fontSize, primary ? Color.white : UITheme.Text, TextAlignmentOptions.Center, UITheme.Bold);
            Fill(text.rectTransform, 12, 0, 12, 0);
            text.characterSpacing = 4f;
            var button = bg.gameObject.AddComponent<Button>();
            button.transition = Selectable.Transition.None;
            button.targetGraphic = bg;
            button.onClick.AddListener(() =>
            {
                AudioManager.Instance?.PlayUI("ui_click", 0.8f);
                onClick?.Invoke();
            });
            var fx = bg.gameObject.AddComponent<UIButtonFx>();
            fx.Fill = fill;
            fx.Label = text;
            fx.LabelNormal = primary ? Color.white : UITheme.Text;
            fx.LabelHover = primary ? UITheme.Accent : Color.white;
            return button;
        }

        /// <summary>Label + horizontal slider + value readout, laid out in a row of the given size.</summary>
        public static Slider Slider(Transform parent, string label, float min, float max, float value,
            Action<float> onChange, Func<float, string> format, Vector2 size, bool whole = false)
        {
            var row = Rect("Row_" + label, parent);
            row.sizeDelta = size;
            var name = Label(row, "Name", label, 26, UITheme.Text, TextAlignmentOptions.Left);
            Place(name.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), Vector2.zero, new Vector2(size.x * 0.38f, size.y));
            var readout = Label(row, "Value", format(value), 26, UITheme.Ally, TextAlignmentOptions.Right, UITheme.Bold);
            Place(readout.rectTransform, new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), Vector2.zero, new Vector2(size.x * 0.14f, size.y));

            var sliderRt = Rect("Slider", row);
            Place(sliderRt, new Vector2(0.4f, 0.5f), new Vector2(0f, 0.5f), Vector2.zero, new Vector2(size.x * 0.44f, 28f));
            var track = Image(sliderRt, "Track", UITheme.Line, UISprites.RoundedSmall, true);
            Fill(track.rectTransform, 0, 10, 0, 10);
            var fillArea = Rect("FillArea", sliderRt);
            Fill(fillArea, 0, 10, 0, 10);
            var fill = Image(fillArea, "Fill", UITheme.Accent, UISprites.RoundedSmall);
            Fill(fill.rectTransform);
            var handleArea = Rect("HandleArea", sliderRt);
            Fill(handleArea, 10, 0, 10, 0);
            var handle = Image(handleArea, "Handle", Color.white, UISprites.Circle, true);
            handle.rectTransform.sizeDelta = new Vector2(26f, 0f);
            var slider = sliderRt.gameObject.AddComponent<Slider>();
            slider.fillRect = fill.rectTransform;
            slider.handleRect = handle.rectTransform;
            slider.targetGraphic = handle;
            slider.direction = UnityEngine.UI.Slider.Direction.LeftToRight;
            slider.minValue = min;
            slider.maxValue = max;
            slider.wholeNumbers = whole;
            slider.value = value;
            slider.onValueChanged.AddListener(v =>
            {
                readout.text = format(v);
                onChange(v);
            });
            return slider;
        }

        /// <summary>Label + "&lt; value &gt;" cycling selector. Returns a setter to refresh the displayed option.</summary>
        public static Action<int> Stepper(Transform parent, string label, string[] options, int index, Action<int> onChange, Vector2 size)
        {
            var row = Rect("Row_" + label, parent);
            row.sizeDelta = size;
            var name = Label(row, "Name", label, 26, UITheme.Text, TextAlignmentOptions.Left);
            Place(name.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), Vector2.zero, new Vector2(size.x * 0.4f, size.y));
            var value = Label(row, "Value", options[index], 26, UITheme.Ally, TextAlignmentOptions.Center, UITheme.Bold);
            Place(value.rectTransform, new Vector2(0.72f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(size.x * 0.3f, size.y));
            int current = index;
            void Set(int i)
            {
                current = (i % options.Length + options.Length) % options.Length;
                value.text = options[current];
                Tween.Punch(value.transform, 0.15f, 0.2f);
            }
            var left = Button(row, "<", () => { Set(current - 1); onChange(current); }, new Vector2(56f, 48f), 28f);
            Place((RectTransform)left.transform, new Vector2(0.5f, 0.5f), new Vector2(0f, 0.5f), new Vector2(size.x * 0.05f, 0f), new Vector2(56f, 48f));
            var right = Button(row, ">", () => { Set(current + 1); onChange(current); }, new Vector2(56f, 48f), 28f);
            Place((RectTransform)right.transform, new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), Vector2.zero, new Vector2(56f, 48f));
            return Set;
        }

        public static VerticalLayoutGroup VStack(RectTransform rt, float spacing, TextAnchor align = TextAnchor.UpperCenter)
        {
            var v = rt.gameObject.AddComponent<VerticalLayoutGroup>();
            v.spacing = spacing;
            v.childAlignment = align;
            v.childControlWidth = false;
            v.childControlHeight = false;
            v.childForceExpandWidth = false;
            v.childForceExpandHeight = false;
            return v;
        }

        public static HorizontalLayoutGroup HStack(RectTransform rt, float spacing, TextAnchor align = TextAnchor.MiddleCenter)
        {
            var h = rt.gameObject.AddComponent<HorizontalLayoutGroup>();
            h.spacing = spacing;
            h.childAlignment = align;
            h.childControlWidth = false;
            h.childControlHeight = false;
            h.childForceExpandWidth = false;
            h.childForceExpandHeight = false;
            return h;
        }
    }
}
