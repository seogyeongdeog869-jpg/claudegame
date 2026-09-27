using TMPro;
using UnityEngine;

namespace Riftline
{
    /// <summary>VICTORY / DEFEAT results with score, MVP and the full table.</summary>
    public class MatchEndScreen : UIScreen
    {
        TextMeshProUGUI verdict, scoreLine, mvp;
        ScoreTable table;

        public static MatchEndScreen Create(Transform parent)
        {
            var s = Build<MatchEndScreen>(parent, "MatchEnd");
            s.Backdrop(0.7f);
            s.verdict = UIFactory.Label(s.Root, "Verdict", "", 190, Color.white, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Place(s.verdict.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -40f), new Vector2(1400f, 210f));
            s.verdict.characterSpacing = 24f;
            s.scoreLine = UIFactory.Label(s.Root, "Score", "", 44, Color.white, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Place(s.scoreLine.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -250f), new Vector2(1000f, 60f));
            s.scoreLine.richText = true;
            s.mvp = UIFactory.Label(s.Root, "Mvp", "", 28, UITheme.Gold, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Place(s.mvp.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -312f), new Vector2(1000f, 40f));
            s.mvp.characterSpacing = 4f;
            s.table = ScoreTable.Create(s.Root, new Vector2(1200f, 560f));
            UIFactory.Place((RectTransform)s.table.transform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -370f), new Vector2(1200f, 560f));
            var row = UIFactory.Rect("Buttons", s.Root);
            UIFactory.Place(row, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 40f), new Vector2(900f, 80f));
            UIFactory.HStack(row, 24f);
            UIFactory.Button(row, "PLAY AGAIN", () => GameDirector.Instance.Rematch(), new Vector2(380f, 76f), 32, true);
            UIFactory.Button(row, "MAIN MENU", () => GameDirector.Instance.LeaveMatch(), new Vector2(380f, 76f), 30);
            return s;
        }

        public void Show(Match m, bool won)
        {
            Open();
            verdict.text = won ? "VICTORY" : "DEFEAT";
            verdict.color = won ? UITheme.Ally : UITheme.Enemy;
            if (m.FreeForAll || m.Config.Mode == GameMode.Range)
                scoreLine.text = $"YOUR KILLS  <color=#FFC857>{m.LocalPlayer.Stats.Kills}</color>";
            else
                scoreLine.text = $"<color=#35E6D0>{m.ScoreOf(m.LocalTeam)}</color>  :  <color=#FF4655>{m.ScoreOf(Match.Other(m.LocalTeam))}</color>";
            Combatant best = null;
            foreach (var p in m.Players)
                if (best == null || p.Stats.Score > best.Stats.Score) best = p;
            mvp.text = best != null ? $"MATCH MVP  ·  {best.DisplayName}  ·  {best.Agent.Name}  ·  {best.Stats.Kills} / {best.Stats.Deaths} / {best.Stats.Assists}" : "";
            ScoreTable.SetHeight(table, Mathf.Min(560f, ScoreTable.HeightFor(m.Players.Count)));
            table.Refresh(m);
            var v = verdict.transform;
            v.localScale = Vector3.one * 1.6f;
            Tween.Value(0.6f, k => { if (v != null) v.localScale = Vector3.one * Mathf.Lerp(1.6f, 1f, k); }, EaseType.OutBack, null, v);
        }
    }
}
