using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Hover/press juice for buttons: sliding accent fill, label tint, scale punch and UI sounds.</summary>
    public class UIButtonFx : MonoBehaviour, IPointerEnterHandler, IPointerExitHandler, IPointerDownHandler, ISelectHandler, IDeselectHandler
    {
        public Image Fill;
        public TMP_Text Label;
        public Color LabelNormal = UITheme.Text;
        public Color LabelHover = Color.white;
        public bool Selected;

        float hover;
        float target;
        Button button;

        void Awake() => button = GetComponent<Button>();

        void OnDisable()
        {
            target = hover = 0f;
            Apply();
        }

        public void OnPointerEnter(PointerEventData e) => Enter();
        public void OnPointerExit(PointerEventData e) => target = 0f;
        public void OnSelect(BaseEventData e) => Enter();
        public void OnDeselect(BaseEventData e) => target = 0f;

        public void OnPointerDown(PointerEventData e)
        {
            if (button != null && !button.interactable)
            {
                AudioManager.Instance?.PlayUI("ui_deny", 0.7f);
                return;
            }
            Tween.Punch(transform, -0.06f, 0.2f);
        }

        void Enter()
        {
            if (button != null && !button.interactable) return;
            target = 1f;
            AudioManager.Instance?.PlayUI("ui_hover", 0.35f, Random.Range(0.97f, 1.05f));
        }

        void Update()
        {
            float goal = Selected ? 1f : target;
            if (Mathf.Approximately(hover, goal)) return;
            hover = Mathf.MoveTowards(hover, goal, Time.unscaledDeltaTime * 7f);
            Apply();
        }

        void Apply()
        {
            float k = Ease.Evaluate(EaseType.OutCubic, hover);
            if (Fill != null) Fill.rectTransform.localScale = new Vector3(k, 1f, 1f);
            if (Label != null) Label.color = Color.Lerp(LabelNormal, LabelHover, k);
        }
    }
}
