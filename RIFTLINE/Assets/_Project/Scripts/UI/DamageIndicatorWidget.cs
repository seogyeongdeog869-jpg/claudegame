using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Red arcs around the crosshair pointing toward whoever hit the local player.</summary>
    public class DamageIndicatorWidget : MonoBehaviour
    {
        const int Count = 6;
        readonly Image[] arrows = new Image[Count];
        readonly Vector3[] sources = new Vector3[Count];
        readonly float[] life = new float[Count];
        int cursor;

        public static DamageIndicatorWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("DamageIndicators", parent);
            UIFactory.Place(rt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(10f, 10f));
            var w = rt.gameObject.AddComponent<DamageIndicatorWidget>();
            for (int i = 0; i < Count; i++)
            {
                var a = UIFactory.Image(rt, "Arrow", new Color(1f, 0.15f, 0.2f, 0f), UISprites.Triangle);
                a.rectTransform.sizeDelta = new Vector2(70f, 34f);
                a.rectTransform.pivot = new Vector2(0.5f, -5.5f);
                w.arrows[i] = a;
            }
            return w;
        }

        public void Show(Vector3 source)
        {
            sources[cursor] = source;
            life[cursor] = 1.6f;
            cursor = (cursor + 1) % Count;
        }

        void Update()
        {
            var m = Match.Current;
            var me = m != null ? m.LocalPlayer : null;
            for (int i = 0; i < Count; i++)
            {
                if (life[i] <= 0f || me == null)
                {
                    arrows[i].enabled = false;
                    continue;
                }
                life[i] -= Time.deltaTime;
                arrows[i].enabled = true;
                Vector3 to = sources[i] - me.transform.position;
                float angle = Mathf.Atan2(to.x, to.z) * Mathf.Rad2Deg - me.Yaw;
                arrows[i].rectTransform.localRotation = Quaternion.Euler(0f, 0f, -angle);
                arrows[i].color = new Color(1f, 0.15f, 0.2f, Mathf.Clamp01(life[i] / 0.8f) * 0.85f);
            }
        }
    }
}
