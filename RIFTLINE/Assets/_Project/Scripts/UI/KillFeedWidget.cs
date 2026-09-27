using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Top-right kill feed: killer [weapon icon] victim, headshot/wallbang markers, team colours.</summary>
    public class KillFeedWidget : MonoBehaviour
    {
        const int Max = 6;
        const float Life = 6f;
        readonly List<(RectTransform rt, float born)> entries = new List<(RectTransform, float)>();

        public static KillFeedWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("KillFeed", parent);
            UIFactory.Place(rt, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-30f, -30f), new Vector2(620f, 400f));
            return rt.gameObject.AddComponent<KillFeedWidget>();
        }

        public void Add(Combatant victim, DamageInfo info, Team localTeam, bool ffa)
        {
            var killer = info.Attacker;
            bool involvesMe = victim.IsLocalPlayer || (killer != null && killer.IsLocalPlayer);
            var bg = UIFactory.Image(transform, "Entry", involvesMe ? new Color(1f, 0.78f, 0.34f, 0.28f) : new Color(0.05f, 0.07f, 0.1f, 0.72f), UISprites.RoundedSmall);
            var rt = bg.rectTransform;
            rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(1f, 1f);
            Color KillerColor(Combatant c) => c == null ? UITheme.TextDim : c.IsLocalPlayer ? UITheme.Gold : ffa ? UITheme.Enemy : c.Team == localTeam ? UITheme.Ally : UITheme.Enemy;

            float x = -12f;
            var vName = UIFactory.Label(rt, "Victim", victim.DisplayName, 26, KillerColor(victim), TextAlignmentOptions.Right, UITheme.Bold);
            x = PlaceRight(vName.rectTransform, x, vName.preferredWidth);
            var vIcon = UIFactory.Image(rt, "VictimAgent", Color.white, AssetLibrary.Sprite(victim.Agent.Portrait));
            vIcon.preserveAspect = true;
            x = PlaceRight(vIcon.rectTransform, x - 6f, 38f);
            if (info.Zone == HitZone.Head && info.Kind == DamageKind.Bullet)
            {
                var hs = UIFactory.Image(rt, "HS", Color.white, UISprites.Ring);
                x = PlaceRight(hs.rectTransform, x - 8f, 22f);
                hs.rectTransform.sizeDelta = new Vector2(22f, 22f);
            }
            if (info.Penetrated)
            {
                var wb = UIFactory.Label(rt, "WB", "WB", 18, UITheme.TextDim, TextAlignmentOptions.Center, UITheme.Bold);
                x = PlaceRight(wb.rectTransform, x - 6f, 30f);
            }
            var weapon = UIFactory.Image(rt, "Weapon", Color.white, AssetLibrary.Sprite(info.Source ?? ""));
            weapon.preserveAspect = true;
            x = PlaceRight(weapon.rectTransform, x - 10f, 120f);
            if (killer != null && killer != victim)
            {
                var kIcon = UIFactory.Image(rt, "KillerAgent", Color.white, AssetLibrary.Sprite(killer.Agent.Portrait));
                kIcon.preserveAspect = true;
                x = PlaceRight(kIcon.rectTransform, x - 10f, 38f);
                var kName = UIFactory.Label(rt, "Killer", killer.DisplayName, 26, KillerColor(killer), TextAlignmentOptions.Right, UITheme.Bold);
                x = PlaceRight(kName.rectTransform, x - 6f, kName.preferredWidth);
            }
            rt.sizeDelta = new Vector2(-x + 12f, 46f);
            entries.Insert(0, (rt, Time.unscaledTime));
            while (entries.Count > Max)
            {
                Destroy(entries[entries.Count - 1].rt.gameObject);
                entries.RemoveAt(entries.Count - 1);
            }
            rt.localScale = new Vector3(1f, 0f, 1f);
            Tween.Value(0.2f, k => { if (rt != null) rt.localScale = new Vector3(1f, k, 1f); }, EaseType.OutBack, null, rt);
        }

        static float PlaceRight(RectTransform r, float x, float width)
        {
            r.anchorMin = r.anchorMax = new Vector2(1f, 0.5f);
            r.pivot = new Vector2(1f, 0.5f);
            r.anchoredPosition = new Vector2(x, 0f);
            r.sizeDelta = new Vector2(width, 38f);
            return x - width;
        }

        public void Clear()
        {
            foreach (var e in entries) if (e.rt != null) Destroy(e.rt.gameObject);
            entries.Clear();
        }

        void Update()
        {
            for (int i = entries.Count - 1; i >= 0; i--)
            {
                var (rt, born) = entries[i];
                if (rt == null) { entries.RemoveAt(i); continue; }
                float age = Time.unscaledTime - born;
                rt.anchoredPosition = Vector2.Lerp(rt.anchoredPosition, new Vector2(0f, -i * 52f), 1f - Mathf.Exp(-Time.unscaledDeltaTime * 14f));
                if (age > Life)
                {
                    Destroy(rt.gameObject);
                    entries.RemoveAt(i);
                }
                else if (age > Life - 0.5f)
                {
                    UIFactory.Group(rt).alpha = (Life - age) / 0.5f;
                }
            }
        }
    }
}
