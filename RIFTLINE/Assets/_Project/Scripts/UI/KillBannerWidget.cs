using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>
    /// Valorant-style kill counter above the ability bar: one emblem per kill this round with an escalating
    /// sound and punch, plus DOUBLE / TRIPLE / QUADRA / ACE callouts.
    /// </summary>
    public class KillBannerWidget : MonoBehaviour
    {
        static readonly string[] Titles = { "", "", "DOUBLE KILL", "TRIPLE KILL", "QUADRA KILL", "ACE" };

        RectTransform row;
        TextMeshProUGUI title;
        CanvasGroup group;
        readonly List<Image> emblems = new List<Image>();
        float hideTimer;

        public static KillBannerWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("KillBanner", parent);
            UIFactory.Place(rt, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 190f), new Vector2(700f, 150f));
            var w = rt.gameObject.AddComponent<KillBannerWidget>();
            w.group = UIFactory.Group(rt);
            w.group.alpha = 0f;
            w.row = UIFactory.Rect("Row", rt);
            UIFactory.Place(w.row, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), Vector2.zero, new Vector2(700f, 80f));
            UIFactory.HStack(w.row, 10f);
            w.title = UIFactory.Label(rt, "Title", "", 40, Color.white, TextAlignmentOptions.Bottom, UITheme.Display);
            UIFactory.Place(w.title.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 86f), new Vector2(700f, 56f));
            w.title.characterSpacing = 16f;
            return w;
        }

        public void ResetRound()
        {
            foreach (var e in emblems) Destroy(e.gameObject);
            emblems.Clear();
            group.alpha = 0f;
        }

        public void OnKill(int count, bool headshot)
        {
            count = Mathf.Clamp(count, 1, 5);
            while (emblems.Count < count)
            {
                var e = UIFactory.Image(row, "Emblem", Color.white, UISprites.Diamond);
                e.rectTransform.sizeDelta = new Vector2(62f, 62f);
                var inner = UIFactory.Image(e.transform, "Inner", UITheme.Enemy, UISprites.Diamond);
                UIFactory.Fill(inner.rectTransform, 10, 10, 10, 10);
                emblems.Add(e);
            }
            var last = emblems[count - 1];
            last.color = headshot ? UITheme.Gold : Color.white;
            last.rectTransform.localScale = Vector3.one * 2.2f;
            var lt = last.transform;
            Tween.Value(0.35f, k => { if (lt != null) lt.localScale = Vector3.one * Mathf.Lerp(2.2f, 1f, k); }, EaseType.OutBack, null, lt);
            foreach (var e in emblems) Tween.Punch(e.transform, 0.12f, 0.25f);
            title.text = Titles[count];
            title.color = count >= 5 ? UITheme.Gold : Color.white;
            Tween.Punch(title.transform, 0.3f, 0.4f);
            group.alpha = 1f;
            hideTimer = 3.5f;
            AudioManager.Instance?.PlayUI("ui_kill_" + count, 1f);
            if (headshot) AudioManager.Instance?.PlayUI("ui_headshot_ding", 0.7f);
            if (count >= 3) CameraShake.Add(0.08f * count);
        }

        void Update()
        {
            if (hideTimer <= 0f) return;
            hideTimer -= Time.unscaledDeltaTime;
            if (hideTimer < 0.6f) group.alpha = Mathf.Clamp01(hideTimer / 0.6f);
        }
    }
}
