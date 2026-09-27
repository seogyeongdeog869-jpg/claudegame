using System;
using UnityEngine;
using UnityEngine.EventSystems;

namespace Riftline
{
    /// <summary>Left/right click routing for buy menu cards.</summary>
    public class BuyCardClick : MonoBehaviour, IPointerClickHandler
    {
        public Action OnLeft;
        public Action OnRight;

        public void OnPointerClick(PointerEventData e)
        {
            if (e.button == PointerEventData.InputButton.Right) OnRight?.Invoke();
            else OnLeft?.Invoke();
        }
    }
}
