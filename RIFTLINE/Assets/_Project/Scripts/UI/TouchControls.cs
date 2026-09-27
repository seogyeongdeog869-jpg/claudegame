using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Mobile layout: floating move stick (left), drag-to-look (right), fire/ADS/jump/crouch/reload/use,
    /// abilities, weapon swap, buy and pause.</summary>
    public class TouchControls : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IDragHandler
    {
        public const float LookScale = 0.12f;
        const float StickRadius = 110f;

        RectTransform stickBase, stickKnob, rect;
        int stickPointer = -1, lookPointer = -1;
        Vector2 stickOrigin;

        public static TouchControls Create(Transform parent)
        {
            var rt = UIFactory.Rect("TouchControls", parent);
            UIFactory.Fill(rt);
            var area = rt.gameObject.AddComponent<Image>();
            area.color = new Color(0f, 0f, 0f, 0f);
            area.raycastTarget = true;
            var t = rt.gameObject.AddComponent<TouchControls>();
            t.rect = rt;
            t.stickBase = UIFactory.Image(rt, "StickBase", new Color(1f, 1f, 1f, 0.12f), UISprites.Ring).rectTransform;
            UIFactory.Place(t.stickBase, new Vector2(0f, 0f), new Vector2(0.5f, 0.5f), new Vector2(260f, 260f), new Vector2(StickRadius * 2f, StickRadius * 2f));
            t.stickKnob = UIFactory.Image(t.stickBase, "Knob", new Color(1f, 1f, 1f, 0.35f), UISprites.Circle).rectTransform;
            UIFactory.Place(t.stickKnob, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(90f, 90f));

            t.Button(rt, "FIRE", GameAction.Fire, new Vector2(-230f, 300f), 150f, UITheme.Accent, true);
            t.Button(rt, "FIRE", GameAction.Fire, new Vector2(-1500f, 560f), 96f, UITheme.Accent, true);
            t.Button(rt, "ADS", GameAction.AltFire, new Vector2(-90f, 470f), 92f, UITheme.Ally);
            t.Button(rt, "JUMP", GameAction.Jump, new Vector2(-90f, 160f), 100f, Color.white);
            t.Button(rt, "CROUCH", GameAction.Crouch, new Vector2(-230f, 110f), 90f, Color.white);
            t.Button(rt, "RELOAD", GameAction.Reload, new Vector2(-400f, 150f), 84f, Color.white);
            t.Button(rt, "USE", GameAction.Interact, new Vector2(-420f, 330f), 84f, UITheme.Spike);
            t.Button(rt, "SWAP", GameAction.CycleWeapon, new Vector2(-400f, 520f), 84f, Color.white);
            t.Button(rt, "C", GameAction.AbilityC, new Vector2(-620f, 110f), 76f, UITheme.Gold);
            t.Button(rt, "Q", GameAction.AbilityQ, new Vector2(-710f, 110f), 76f, UITheme.Gold);
            t.Button(rt, "E", GameAction.AbilityE, new Vector2(-800f, 110f), 76f, UITheme.Gold);
            t.Button(rt, "X", GameAction.Ultimate, new Vector2(-890f, 110f), 76f, UITheme.Gold);
            t.TopButton(rt, "BUY", GameAction.Buy, new Vector2(-300f, -40f));
            t.TopButton(rt, "II", GameAction.Pause, new Vector2(-190f, -40f));
            t.TopButton(rt, "TAB", GameAction.Scoreboard, new Vector2(-410f, -40f));
            return t;
        }

        void Button(RectTransform parent, string label, GameAction action, Vector2 fromBottomRight, float size, Color color, bool look = false)
        {
            var img = UIFactory.Image(parent, "Btn_" + label, new Color(color.r, color.g, color.b, 0.28f), UISprites.Circle, true);
            UIFactory.Place(img.rectTransform, new Vector2(1f, 0f), new Vector2(0.5f, 0.5f), fromBottomRight, new Vector2(size, size));
            var text = UIFactory.Label(img.transform, "Label", label, size * 0.22f, Color.white, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Fill(text.rectTransform);
            var b = img.gameObject.AddComponent<TouchButton>();
            b.Action = action;
            b.LookWhileHeld = look;
        }

        void TopButton(RectTransform parent, string label, GameAction action, Vector2 fromTopRight)
        {
            var img = UIFactory.Image(parent, "Btn_" + label, new Color(1f, 1f, 1f, 0.18f), UISprites.RoundedSmall, true);
            UIFactory.Place(img.rectTransform, new Vector2(1f, 1f), new Vector2(0.5f, 1f), fromTopRight, new Vector2(96f, 60f));
            var text = UIFactory.Label(img.transform, "Label", label, 22, Color.white, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Fill(text.rectTransform);
            img.gameObject.AddComponent<TouchButton>().Action = action;
        }

        public void OnPointerDown(PointerEventData e)
        {
            RectTransformUtility.ScreenPointToLocalPointInRectangle(rect, e.position, null, out var local);
            bool leftHalf = e.position.x < Screen.width * 0.42f;
            if (leftHalf && stickPointer < 0)
            {
                stickPointer = e.pointerId;
                stickOrigin = local;
                stickBase.anchorMin = stickBase.anchorMax = new Vector2(0.5f, 0.5f);
                stickBase.anchoredPosition = local;
                stickKnob.anchoredPosition = Vector2.zero;
            }
            else if (!leftHalf && lookPointer < 0)
            {
                lookPointer = e.pointerId;
            }
        }

        public void OnDrag(PointerEventData e)
        {
            if (e.pointerId == stickPointer)
            {
                RectTransformUtility.ScreenPointToLocalPointInRectangle(rect, e.position, null, out var local);
                Vector2 d = Vector2.ClampMagnitude(local - stickOrigin, StickRadius);
                stickKnob.anchoredPosition = d;
                GameInput.SetVirtualMove(d / StickRadius);
            }
            else if (e.pointerId == lookPointer)
            {
                GameInput.AddVirtualLook(e.delta * LookScale);
            }
        }

        public void OnPointerUp(PointerEventData e)
        {
            if (e.pointerId == stickPointer)
            {
                stickPointer = -1;
                stickKnob.anchoredPosition = Vector2.zero;
                GameInput.SetVirtualMove(Vector2.zero);
            }
            if (e.pointerId == lookPointer) lookPointer = -1;
        }

        void OnDisable()
        {
            stickPointer = lookPointer = -1;
            GameInput.SetVirtualMove(Vector2.zero);
        }
    }
}
