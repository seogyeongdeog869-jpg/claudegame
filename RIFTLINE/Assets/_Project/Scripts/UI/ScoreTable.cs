using System.Collections.Generic;
using TMPro;
using UnityEngine;

namespace Riftline
{
    /// <summary>Player table (agent, name, K / D / A, score, credits) grouped by team; used by the Tab scoreboard and results.</summary>
    public class ScoreTable : MonoBehaviour
    {
        const float RowH = 50f;
        RectTransform rows;
        readonly List<GameObject> pool = new List<GameObject>();

        public static ScoreTable Create(Transform parent, Vector2 size)
        {
            var panel = UIFactory.Image(parent, "ScoreTable", UITheme.Panel, UISprites.Rounded);
            panel.rectTransform.sizeDelta = size;
            var t = panel.gameObject.AddComponent<ScoreTable>();
            var header = UIFactory.Rect("Header", panel.transform);
            UIFactory.Place(header, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, -10f), new Vector2(size.x, 36f));
            t.Cell(header, "AGENT", 20, 0.02f, 0.3f, UITheme.TextDim, TextAlignmentOptions.Left);
            t.Cell(header, "K", 20, 0.4f, 0.07f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.Cell(header, "D", 20, 0.47f, 0.07f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.Cell(header, "A", 20, 0.54f, 0.07f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.Cell(header, "HS%", 20, 0.61f, 0.09f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.Cell(header, "FB", 20, 0.7f, 0.06f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.Cell(header, "SCORE", 20, 0.76f, 0.11f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.Cell(header, "CREDITS", 20, 0.87f, 0.12f, UITheme.TextDim, TextAlignmentOptions.Center);
            t.rows = UIFactory.Rect("Rows", panel.transform);
            UIFactory.Fill(t.rows, 12, 50, 12, 10);
            UIFactory.VStack(t.rows, 4f, TextAnchor.UpperCenter);
            return t;
        }

        TextMeshProUGUI Cell(Transform row, string text, float size, float x, float w, Color c, TextAlignmentOptions align)
        {
            var l = UIFactory.Label(row, "Cell", text, size, c, align, UITheme.Bold);
            var rt = l.rectTransform;
            rt.anchorMin = new Vector2(x, 0f);
            rt.anchorMax = new Vector2(x + w, 1f);
            rt.offsetMin = rt.offsetMax = Vector2.zero;
            return l;
        }

        public void Refresh(Match m)
        {
            foreach (var go in pool) Destroy(go);
            pool.Clear();
            var players = new List<Combatant>(m.Players);
            var local = m.LocalTeam;
            players.Sort((a, b) =>
            {
                int ta = m.FreeForAll ? 0 : (a.Team == local ? 0 : 1);
                int tb = m.FreeForAll ? 0 : (b.Team == local ? 0 : 1);
                return ta != tb ? ta.CompareTo(tb) : b.Stats.Score.CompareTo(a.Stats.Score);
            });
            float width = ((RectTransform)transform).sizeDelta.x - 24f;
            foreach (var p in players)
            {
                bool ally = !m.FreeForAll && p.Team == local;
                Color tint = p.IsLocalPlayer ? UITheme.Gold : ally ? UITheme.Ally : UITheme.Enemy;
                var bg = UIFactory.Image(rows, "Row", new Color(tint.r, tint.g, tint.b, p.IsLocalPlayer ? 0.2f : 0.1f), UISprites.RoundedSmall);
                bg.rectTransform.sizeDelta = new Vector2(width, RowH);
                pool.Add(bg.gameObject);
                var icon = UIFactory.Image(bg.transform, "Icon", Color.white, AssetLibrary.Sprite(p.Agent.Portrait));
                icon.preserveAspect = true;
                UIFactory.Place(icon.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(6f, 0f), new Vector2(42f, 42f));
                if (!p.Alive && m.Config.Mode == GameMode.Competitive) icon.color = new Color(1f, 1f, 1f, 0.3f);
                var name = Cell(bg.transform, p.DisplayName, 24, 0.06f, 0.34f, p.Alive ? Color.white : UITheme.TextDim, TextAlignmentOptions.Left);
                name.fontStyle = p.IsLocalPlayer ? FontStyles.Bold : FontStyles.Normal;
                Cell(bg.transform, p.Stats.Kills.ToString(), 24, 0.4f, 0.07f, Color.white, TextAlignmentOptions.Center);
                Cell(bg.transform, p.Stats.Deaths.ToString(), 24, 0.47f, 0.07f, Color.white, TextAlignmentOptions.Center);
                Cell(bg.transform, p.Stats.Assists.ToString(), 24, 0.54f, 0.07f, Color.white, TextAlignmentOptions.Center);
                Cell(bg.transform, p.Stats.HeadshotPercent + "%", 22, 0.61f, 0.09f, UITheme.TextDim, TextAlignmentOptions.Center);
                Cell(bg.transform, p.Stats.FirstBloods.ToString(), 22, 0.7f, 0.06f, UITheme.TextDim, TextAlignmentOptions.Center);
                Cell(bg.transform, p.Stats.Score.ToString(), 24, 0.76f, 0.11f, Color.white, TextAlignmentOptions.Center);
                bool showCredits = m.Config.Mode == GameMode.Competitive && (ally || p.IsLocalPlayer);
                Cell(bg.transform, showCredits ? "¤" + p.Credits : "", 22, 0.87f, 0.12f, UITheme.Gold, TextAlignmentOptions.Center);
            }
        }

        public static void SetHeight(Component c, float height)
        {
            var rt = (RectTransform)c.transform;
            rt.sizeDelta = new Vector2(rt.sizeDelta.x, height);
        }

        public static float HeightFor(int players) => 70f + players * (RowH + 4f);
    }
}
