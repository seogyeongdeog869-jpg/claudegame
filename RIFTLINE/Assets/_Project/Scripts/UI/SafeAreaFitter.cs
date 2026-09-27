using UnityEngine;

namespace Riftline
{
    /// <summary>Keeps a full-screen RectTransform inside Screen.safeArea (notches, rounded corners).</summary>
    [RequireComponent(typeof(RectTransform))]
    public class SafeAreaFitter : MonoBehaviour
    {
        Rect applied;
        Vector2Int size;

        void Update()
        {
            var safe = Screen.safeArea;
            if (safe == applied && size.x == Screen.width && size.y == Screen.height) return;
            applied = safe;
            size = new Vector2Int(Screen.width, Screen.height);
            if (Screen.width <= 0 || Screen.height <= 0) return;
            var rt = (RectTransform)transform;
            rt.anchorMin = new Vector2(safe.xMin / Screen.width, safe.yMin / Screen.height);
            rt.anchorMax = new Vector2(safe.xMax / Screen.width, safe.yMax / Screen.height);
            rt.offsetMin = rt.offsetMax = Vector2.zero;
        }
    }
}
