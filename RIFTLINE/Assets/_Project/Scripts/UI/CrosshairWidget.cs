using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Configurable Valorant-style crosshair with optional firing-error spread and hit markers.</summary>
    public class CrosshairWidget : MonoBehaviour
    {
        readonly Image[] lines = new Image[4];
        readonly Image[] outlines = new Image[4];
        readonly Image[] marks = new Image[4];
        Image dot, dotOutline;
        float spreadPx, hitTimer;
        Color hitColor;

        public static CrosshairWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("Crosshair", parent);
            UIFactory.Place(rt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(10f, 10f));
            var w = rt.gameObject.AddComponent<CrosshairWidget>();
            for (int i = 0; i < 4; i++)
            {
                w.outlines[i] = UIFactory.Image(rt, "Outline" + i, Color.black, UISprites.White);
                w.lines[i] = UIFactory.Image(rt, "Line" + i, Color.white, UISprites.White);
                w.marks[i] = UIFactory.Image(rt, "Hit" + i, Color.white, UISprites.White);
                w.marks[i].rectTransform.localRotation = Quaternion.Euler(0f, 0f, 45f + 90f * i);
            }
            w.dotOutline = UIFactory.Image(rt, "DotOutline", Color.black, UISprites.White);
            w.dot = UIFactory.Image(rt, "Dot", Color.white, UISprites.White);
            w.Refresh();
            return w;
        }

        public void Refresh() => Layout(0f);

        public void SetSpread(float pixels) => spreadPx = pixels;

        public void Hit(bool kill, bool head)
        {
            hitTimer = kill ? 0.45f : 0.22f;
            hitColor = kill ? UITheme.Enemy : head ? UITheme.Gold : Color.white;
        }

        void Layout(float extraGap)
        {
            var s = SaveSystem.Settings;
            ColorUtility.TryParseHtmlString(s.crosshairColor, out var color);
            float t = Mathf.Round(s.crosshairThickness);
            float len = Mathf.Round(s.crosshairLength);
            float gap = Mathf.Round(s.crosshairGap + extraGap);
            for (int i = 0; i < 4; i++)
            {
                bool vertical = i % 2 == 0;
                float sign = i < 2 ? 1f : -1f;
                Vector2 size = vertical ? new Vector2(t, len) : new Vector2(len, t);
                Vector2 pos = vertical ? new Vector2(0f, sign * (gap + len / 2f)) : new Vector2(sign * (gap + len / 2f), 0f);
                var l = lines[i].rectTransform;
                l.sizeDelta = size;
                l.anchoredPosition = pos;
                lines[i].color = color;
                lines[i].enabled = len > 0f;
                var o = outlines[i].rectTransform;
                o.sizeDelta = size + Vector2.one * 2f;
                o.anchoredPosition = pos;
                outlines[i].enabled = len > 0f && s.crosshairOutline;
                outlines[i].color = new Color(0f, 0f, 0f, 0.8f);
            }
            dot.rectTransform.sizeDelta = Vector2.one * Mathf.Max(2f, t);
            dot.color = color;
            dot.enabled = s.crosshairDot;
            dotOutline.rectTransform.sizeDelta = Vector2.one * (Mathf.Max(2f, t) + 2f);
            dotOutline.enabled = s.crosshairDot && s.crosshairOutline;
        }

        void Update()
        {
            Layout(SaveSystem.Settings.crosshairDynamic ? spreadPx : 0f);
            hitTimer = Mathf.Max(0f, hitTimer - Time.unscaledDeltaTime);
            float k = Mathf.Clamp01(hitTimer / 0.22f);
            for (int i = 0; i < 4; i++)
            {
                var m = marks[i];
                m.enabled = hitTimer > 0f;
                if (!m.enabled) continue;
                m.color = new Color(hitColor.r, hitColor.g, hitColor.b, k);
                float dist = 14f + (1f - k) * 6f;
                float a = (45f + 90f * i) * Mathf.Deg2Rad;
                m.rectTransform.anchoredPosition = new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * dist;
                m.rectTransform.sizeDelta = new Vector2(10f, 2.5f);
            }
        }
    }
}
