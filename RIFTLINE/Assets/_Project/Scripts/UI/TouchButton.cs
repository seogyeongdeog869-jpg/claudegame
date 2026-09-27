using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>On-screen button that holds a GameAction while pressed (multi-touch safe).</summary>
    public class TouchButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IDragHandler
    {
        public GameAction Action;
        /// <summary>Fire button also steers the camera while held (drag to aim + shoot).</summary>
        public bool LookWhileHeld;
        Image image;
        Color baseColor;

        void Awake()
        {
            image = GetComponent<Image>();
            baseColor = image.color;
        }

        public void OnPointerDown(PointerEventData e)
        {
            GameInput.SetVirtual(Action, true);
            image.color = new Color(baseColor.r, baseColor.g, baseColor.b, Mathf.Min(1f, baseColor.a + 0.35f));
            transform.localScale = Vector3.one * 0.92f;
        }

        public void OnPointerUp(PointerEventData e)
        {
            GameInput.SetVirtual(Action, false);
            image.color = baseColor;
            transform.localScale = Vector3.one;
        }

        public void OnDrag(PointerEventData e)
        {
            if (LookWhileHeld) GameInput.AddVirtualLook(e.delta * TouchControls.LookScale);
        }

        void OnDisable() => GameInput.SetVirtual(Action, false);
    }
}
