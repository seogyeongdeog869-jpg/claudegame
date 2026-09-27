using UnityEngine;

namespace Riftline
{
    /// <summary>Base for full-screen menus: fade/scale-in on open.</summary>
    public abstract class UIScreen : MonoBehaviour
    {
        protected RectTransform Root;
        protected CanvasGroup Group;

        public bool Visible => gameObject.activeSelf;

        protected static T Build<T>(Transform parent, string name) where T : UIScreen
        {
            var rt = UIFactory.Rect(name, parent);
            UIFactory.Fill(rt);
            var s = rt.gameObject.AddComponent<T>();
            s.Root = rt;
            s.Group = UIFactory.Group(rt);
            rt.gameObject.SetActive(false);
            return s;
        }

        protected void Open()
        {
            gameObject.SetActive(true);
            transform.SetAsLastSibling();
            Group.alpha = 0f;
            Tween.Fade(Group, 1f, 0.25f);
            Root.localScale = Vector3.one * 1.03f;
            Tween.Value(0.35f, k => { if (Root != null) Root.localScale = Vector3.one * Mathf.Lerp(1.03f, 1f, k); }, EaseType.OutCubic, null, this);
        }

        public void Hide() => gameObject.SetActive(false);

        /// <summary>Dark translucent full-screen backdrop with a left-to-right gradient for readability over the 3D scene.</summary>
        protected void Backdrop(float alpha)
        {
            var bg = UIFactory.Image(Root, "Backdrop", new Color(0.03f, 0.04f, 0.07f, alpha), UISprites.White, true);
            UIFactory.Fill(bg.rectTransform);
            var grad = UIFactory.Image(Root, "Gradient", new Color(0.02f, 0.02f, 0.05f, 0.85f), UISprites.GradientRight);
            UIFactory.Fill(grad.rectTransform);
            grad.rectTransform.localScale = new Vector3(-1f, 1f, 1f);
        }
    }
}
