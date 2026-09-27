using System.Collections.Generic;
using TMPro;
using UnityEngine;

namespace Riftline
{
    /// <summary>Floating damage numbers at hit points (gold + larger on headshots, red on kills).</summary>
    public class DamageNumbersWidget : MonoBehaviour
    {
        const int Pool = 24;

        class Number
        {
            public TextMeshProUGUI Label;
            public Vector3 World;
            public float Age, Life;
            public Vector2 Drift;
        }

        readonly List<Number> numbers = new List<Number>();
        RectTransform rect;
        int cursor;

        public static DamageNumbersWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("DamageNumbers", parent);
            UIFactory.Fill(rt);
            var w = rt.gameObject.AddComponent<DamageNumbersWidget>();
            w.rect = rt;
            for (int i = 0; i < Pool; i++)
            {
                var l = UIFactory.Label(rt, "Num", "", 30, Color.white, TextAlignmentOptions.Center, UITheme.Display);
                l.rectTransform.sizeDelta = new Vector2(160f, 60f);
                l.enabled = false;
                l.outlineWidth = 0.18f;
                l.outlineColor = new Color32(0, 0, 0, 200);
                w.numbers.Add(new Number { Label = l });
            }
            return w;
        }

        public void Spawn(Vector3 world, float amount, bool head, bool kill)
        {
            if (!SaveSystem.Settings.damageNumbers) return;
            var n = numbers[cursor];
            cursor = (cursor + 1) % Pool;
            n.World = world;
            n.Age = 0f;
            n.Life = kill ? 1.1f : 0.8f;
            n.Drift = new Vector2(Random.Range(-40f, 40f), Random.Range(50f, 80f));
            n.Label.enabled = true;
            n.Label.text = Mathf.RoundToInt(amount).ToString();
            n.Label.color = kill ? UITheme.Enemy : head ? UITheme.Gold : Color.white;
            n.Label.fontSize = head || kill ? 46f : 32f;
        }

        void LateUpdate()
        {
            var cam = PlayerView.Instance != null ? PlayerView.Instance.Cam : null;
            if (cam == null) return;
            foreach (var n in numbers)
            {
                if (!n.Label.enabled) continue;
                n.Age += Time.unscaledDeltaTime;
                if (n.Age >= n.Life)
                {
                    n.Label.enabled = false;
                    continue;
                }
                Vector3 sp = cam.WorldToScreenPoint(n.World);
                if (sp.z < 0.1f)
                {
                    n.Label.enabled = false;
                    continue;
                }
                RectTransformUtility.ScreenPointToLocalPointInRectangle(rect, sp, null, out var local);
                float t = n.Age / n.Life;
                float pop = t < 0.15f ? Mathf.Lerp(1.6f, 1f, t / 0.15f) : 1f;
                n.Label.rectTransform.anchoredPosition = local + n.Drift * Ease.Evaluate(EaseType.OutCubic, t);
                n.Label.rectTransform.localScale = Vector3.one * pop;
                var c = n.Label.color;
                n.Label.color = new Color(c.r, c.g, c.b, 1f - Mathf.Clamp01((t - 0.6f) / 0.4f));
            }
        }
    }
}
