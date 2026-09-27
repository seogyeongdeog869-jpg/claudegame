using System.Collections.Generic;
using TMPro;
using UnityEngine;

namespace Riftline
{
    /// <summary>Teammate name tags above their heads (hidden behind walls, fade with distance).</summary>
    public class NameplatesWidget : MonoBehaviour
    {
        RectTransform rect;
        readonly List<TextMeshProUGUI> labels = new List<TextMeshProUGUI>();

        public static NameplatesWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("Nameplates", parent);
            UIFactory.Fill(rt);
            var w = rt.gameObject.AddComponent<NameplatesWidget>();
            w.rect = rt;
            return w;
        }

        TextMeshProUGUI Label(int i)
        {
            while (labels.Count <= i)
            {
                var l = UIFactory.Label(rect, "Nameplate", "", 20, UITheme.Ally, TextAlignmentOptions.Center, UITheme.Bold);
                l.rectTransform.sizeDelta = new Vector2(220f, 30f);
                l.characterSpacing = 3f;
                labels.Add(l);
            }
            return labels[i];
        }

        void LateUpdate()
        {
            var m = Match.Current;
            var cam = PlayerView.Instance != null ? PlayerView.Instance.Cam : null;
            int used = 0;
            if (m != null && cam != null && m.LocalPlayer != null && !m.FreeForAll)
            {
                var me = m.LocalPlayer;
                Vector3 camPos = cam.transform.position;
                foreach (var c in m.Players)
                {
                    if (c == me || !c.Alive || c.Team != me.Team) continue;
                    Vector3 head = c.HeadPosition + Vector3.up * 0.38f;
                    Vector3 sp = cam.WorldToScreenPoint(head);
                    float dist = Vector3.Distance(camPos, head);
                    if (sp.z < 0.2f || dist > 60f) continue;
                    if (Physics.Linecast(camPos, head, GameLayers.SolidMask, QueryTriggerInteraction.Ignore)) continue;
                    RectTransformUtility.ScreenPointToLocalPointInRectangle(rect, sp, null, out var local);
                    var l = Label(used++);
                    l.enabled = true;
                    l.text = c.DisplayName;
                    l.rectTransform.anchoredPosition = local;
                    l.color = new Color(UITheme.Ally.r, UITheme.Ally.g, UITheme.Ally.b, Mathf.Clamp01(1.3f - dist / 60f));
                }
            }
            for (int i = used; i < labels.Count; i++) labels[i].enabled = false;
        }
    }
}
