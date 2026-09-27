using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Center-screen round banners (BUY PHASE, ROUND WON, SPIKE PLANTED, ...) with a slam-in animation.</summary>
    public class BannerWidget : MonoBehaviour
    {
        TextMeshProUGUI title, subtitle;
        Image stripe;
        CanvasGroup group;
        float timer;

        public static BannerWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("Banner", parent);
            UIFactory.Place(rt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 230f), new Vector2(1600f, 220f));
            var w = rt.gameObject.AddComponent<BannerWidget>();
            w.group = UIFactory.Group(rt);
            w.group.alpha = 0f;
            w.stripe = UIFactory.Image(rt, "Stripe", new Color(0f, 0f, 0f, 0.45f), UISprites.White);
            UIFactory.Place(w.stripe.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 10f), new Vector2(1600f, 150f));
            w.title = UIFactory.Label(rt, "Title", "", 110, Color.white, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Place(w.title.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 26f), new Vector2(1600f, 130f));
            w.subtitle = UIFactory.Label(rt, "Sub", "", 30, UITheme.Text, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Place(w.subtitle.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -54f), new Vector2(1600f, 44f));
            w.subtitle.characterSpacing = 8f;
            return w;
        }

        public void Show(string text, string sub, Color color, float duration = 2.4f)
        {
            title.text = text;
            title.color = color;
            subtitle.text = sub;
            stripe.color = new Color(color.r * 0.2f, color.g * 0.2f, color.b * 0.2f, 0.55f);
            timer = duration;
            group.alpha = 1f;
            var t = title.transform;
            t.localScale = Vector3.one * 1.8f;
            Tween.Value(0.35f, k => { if (t != null) t.localScale = Vector3.one * Mathf.Lerp(1.8f, 1f, k); }, EaseType.OutBack, null, t);
            title.characterSpacing = 60f;
            Tween.Value(0.6f, k => { if (title != null) title.characterSpacing = Mathf.Lerp(60f, 14f, k); }, EaseType.OutExpo, null, title);
            var s = stripe.rectTransform;
            s.localScale = new Vector3(0f, 1f, 1f);
            Tween.Value(0.4f, k => { if (s != null) s.localScale = new Vector3(k, 1f, 1f); }, EaseType.OutCubic, null, s);
        }

        void Update()
        {
            if (timer <= 0f) return;
            timer -= Time.unscaledDeltaTime;
            if (timer < 0.5f) group.alpha = Mathf.Clamp01(timer / 0.5f);
        }
    }
}
