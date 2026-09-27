using System;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Full-screen black fade used between menu and match.</summary>
    public class ScreenFader : MonoBehaviour
    {
        CanvasGroup group;

        public static ScreenFader Create(Transform canvas)
        {
            var img = UIFactory.Image(canvas, "Fader", Color.black, UISprites.White, true);
            UIFactory.Fill(img.rectTransform);
            var f = img.gameObject.AddComponent<ScreenFader>();
            f.group = UIFactory.Group(img);
            f.group.alpha = 1f;
            f.group.blocksRaycasts = false;
            img.transform.SetAsLastSibling();
            return f;
        }

        public void FadeTo(float alpha, float time, Action done = null)
        {
            transform.SetAsLastSibling();
            group.blocksRaycasts = alpha > 0.5f;
            Tween.Fade(group, alpha, time, done);
        }

        /// <summary>Fade to black, run the action, fade back in.</summary>
        public void Transition(Action middle, float time = 0.35f)
        {
            FadeTo(1f, time, () =>
            {
                middle?.Invoke();
                FadeTo(0f, time * 1.4f);
            });
        }
    }
}
