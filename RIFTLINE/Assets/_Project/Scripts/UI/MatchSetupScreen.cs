using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Agent select + match options, ending with a LOCK IN.</summary>
    public class MatchSetupScreen : UIScreen
    {
        static readonly string[] SideNames = { "ATTACK", "DEFEND", "RANDOM" };
        static readonly int[] RoundOptions = { 3, 5, 9, 13 };

        GameMode mode;
        AgentDef selected;
        Image art;
        TextMeshProUGUI modeLabel, agentName, agentRole, tagline;
        readonly List<(Image icon, TextMeshProUGUI key, TextMeshProUGUI name, TextMeshProUGUI desc)> abilityRows =
            new List<(Image, TextMeshProUGUI, TextMeshProUGUI, TextMeshProUGUI)>();
        readonly List<(AgentDef agent, Image frame)> cards = new List<(AgentDef, Image)>();
        RectTransform options;
        int difficulty, teamSize, roundsIndex, side = 2;

        public static MatchSetupScreen Create(Transform parent)
        {
            var s = Build<MatchSetupScreen>(parent, "MatchSetup");
            s.Backdrop(0.55f);
            var R = s.Root;

            var header = UIFactory.Label(R, "Header", "SELECT YOUR AGENT", 64, Color.white, TextAlignmentOptions.TopLeft, UITheme.Display);
            UIFactory.Place(header.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(90f, -50f), new Vector2(900f, 80f));
            header.characterSpacing = 8f;
            s.modeLabel = UIFactory.Label(R, "Mode", "", 26, UITheme.Accent, TextAlignmentOptions.TopLeft, UITheme.Bold);
            UIFactory.Place(s.modeLabel.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(94f, -128f), new Vector2(900f, 40f));
            s.modeLabel.characterSpacing = 6f;

            s.art = UIFactory.Image(R, "Art", Color.white);
            s.art.preserveAspect = true;
            UIFactory.Place(s.art.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(-40f, 150f), new Vector2(560f, 820f));

            s.agentName = UIFactory.Label(R, "Name", "", 120, Color.white, TextAlignmentOptions.TopLeft, UITheme.Display);
            UIFactory.Place(s.agentName.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(90f, -190f), new Vector2(700f, 130f));
            s.agentRole = UIFactory.Label(R, "Role", "", 28, UITheme.TextDim, TextAlignmentOptions.TopLeft, UITheme.Bold);
            UIFactory.Place(s.agentRole.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(94f, -318f), new Vector2(700f, 40f));
            s.agentRole.characterSpacing = 8f;
            s.tagline = UIFactory.Label(R, "Tagline", "", 26, UITheme.Text, TextAlignmentOptions.TopLeft);
            UIFactory.Place(s.tagline.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(94f, -360f), new Vector2(700f, 40f));

            for (int i = 0; i < 4; i++)
            {
                var row = UIFactory.Image(R, "Ability" + i, UITheme.Panel, UISprites.Rounded);
                UIFactory.Place(row.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(90f, -420f - i * 104f), new Vector2(640f, 92f));
                var icon = UIFactory.Image(row.transform, "Icon", Color.white);
                icon.preserveAspect = true;
                UIFactory.Place(icon.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(16f, 0f), new Vector2(60f, 60f));
                var key = UIFactory.Label(row.transform, "Key", "", 22, UITheme.Gold, TextAlignmentOptions.Center, UITheme.Bold);
                UIFactory.Place(key.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(80f, -8f), new Vector2(40f, 30f));
                var name = UIFactory.Label(row.transform, "Name", "", 26, Color.white, TextAlignmentOptions.TopLeft, UITheme.Bold);
                UIFactory.Place(name.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(122f, -8f), new Vector2(500f, 34f));
                var desc = UIFactory.Label(row.transform, "Desc", "", 19, UITheme.TextDim, TextAlignmentOptions.TopLeft);
                UIFactory.Place(desc.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(82f, -44f), new Vector2(540f, 44f));
                desc.textWrappingMode = TextWrappingModes.Normal;
                s.abilityRows.Add((icon, key, name, desc));
            }

            var strip = UIFactory.Rect("Agents", R);
            UIFactory.Place(strip, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(-40f, 36f), new Vector2(4 * 150f + 3 * 16f, 150f));
            UIFactory.HStack(strip, 16f);
            foreach (var agent in AgentCatalog.All)
            {
                var a = agent;
                var frame = UIFactory.Image(strip, "Card_" + a.Id, UITheme.PanelSoft, UISprites.Rounded, true);
                frame.rectTransform.sizeDelta = new Vector2(150f, 150f);
                var portrait = UIFactory.Image(frame.transform, "Portrait", Color.white, AssetLibrary.Sprite(a.Portrait));
                portrait.preserveAspect = true;
                UIFactory.Fill(portrait.rectTransform, 6, 6, 6, 26);
                var label = UIFactory.Label(frame.transform, "Label", a.Name, 20, a.Color, TextAlignmentOptions.Bottom, UITheme.Bold);
                UIFactory.Fill(label.rectTransform, 0, 0, 0, 4);
                var btn = frame.gameObject.AddComponent<Button>();
                btn.transition = Selectable.Transition.None;
                btn.onClick.AddListener(() =>
                {
                    AudioManager.Instance?.PlayUI("ui_click", 0.8f);
                    s.Select(a);
                });
                s.cards.Add((a, frame));
            }

            s.options = UIFactory.Rect("Options", R);
            UIFactory.Place(s.options, new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), new Vector2(-80f, 60f), new Vector2(560f, 480f));
            UIFactory.VStack(s.options, 18f, TextAnchor.UpperRight);

            var lockIn = UIFactory.Button(R, "LOCK IN", s.LockIn, new Vector2(420f, 96f), 44, true);
            UIFactory.Place((RectTransform)lockIn.transform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-80f, 60f), new Vector2(420f, 96f));
            var back = UIFactory.Button(R, "BACK", () => GameDirector.Instance.ShowMainMenu(), new Vector2(200f, 64f), 26);
            UIFactory.Place((RectTransform)back.transform, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-80f, -60f), new Vector2(200f, 64f));
            return s;
        }

        public void Show(GameMode m)
        {
            mode = m;
            Open();
            var rec = SaveSystem.Records;
            difficulty = rec.lastDifficulty;
            teamSize = rec.lastTeamSize;
            roundsIndex = Mathf.Max(0, System.Array.IndexOf(RoundOptions, rec.lastRoundsToWin));
            modeLabel.text = mode == GameMode.Competitive ? "COMPETITIVE  ·  SPIKE PLANT  ·  VS BOTS"
                : mode == GameMode.Deathmatch ? "DEATHMATCH  ·  FREE FOR ALL  ·  FIRST TO " + Match.DmKillTarget
                : "PRACTICE RANGE  ·  TARGET RUSH: " + Match.RangeTarget + " KILLS";
            BuildOptions();
            Select(AgentCatalog.Get(rec.lastAgent));
        }

        void BuildOptions()
        {
            foreach (Transform c in options) Destroy(c.gameObject);
            var size = new Vector2(560f, 64f);
            if (mode == GameMode.Range) return;
            UIFactory.Stepper(options, "DIFFICULTY", BotProfile.DifficultyNames, difficulty, i => difficulty = i, size);
            if (mode == GameMode.Competitive)
            {
                UIFactory.Stepper(options, "TEAM SIZE", new[] { "1 VS 1", "2 VS 2", "3 VS 3", "4 VS 4", "5 VS 5" }, Mathf.Clamp(teamSize - 1, 0, 4), i => teamSize = i + 1, size);
                UIFactory.Stepper(options, "FIRST TO", new[] { "3 ROUNDS", "5 ROUNDS", "9 ROUNDS", "13 ROUNDS" }, roundsIndex, i => roundsIndex = i, size);
                UIFactory.Stepper(options, "START SIDE", SideNames, side, i => side = i, size);
            }
            else
            {
                UIFactory.Stepper(options, "OPPONENTS", new[] { "3 BOTS", "5 BOTS", "7 BOTS", "9 BOTS" }, Mathf.Clamp(teamSize - 2, 0, 3), i => teamSize = i + 2, size);
            }
        }

        void Select(AgentDef a)
        {
            selected = a;
            art.sprite = AssetLibrary.Sprite(a.FullArt);
            art.enabled = art.sprite != null;
            agentName.text = a.Name;
            agentName.color = Color.white;
            agentRole.text = a.Role.ToString().ToUpper();
            agentRole.color = a.Color;
            tagline.text = a.Tagline;
            string[] keys = { "C", "Q", "E", "X" };
            for (int i = 0; i < 4; i++)
            {
                var ab = a.Abilities[i];
                var row = abilityRows[i];
                row.icon.sprite = AssetLibrary.Sprite(ab.Icon);
                row.icon.color = ab.Color;
                row.key.text = keys[i];
                row.name.text = ab.Name + (ab.Cost > 0 ? $"  <color=#FFC857><size=20>¤{ab.Cost}</size></color>" : ab.Slot == AbilitySlot.X ? $"  <color=#8C95A8><size=20>{ab.UltPoints} PTS</size></color>" : "  <color=#5CFF9D><size=20>FREE</size></color>");
                row.name.richText = true;
                row.desc.text = ab.Description;
            }
            foreach (var (agent, frame) in cards)
            {
                bool on = agent == a;
                frame.color = on ? new Color(a.Color.r, a.Color.g, a.Color.b, 0.35f) : UITheme.PanelSoft;
                if (on) Tween.Punch(frame.transform, 0.08f, 0.25f);
            }
            var artRt = art.rectTransform;
            var baseColor = Color.white;
            art.color = new Color(1f, 1f, 1f, 0f);
            Tween.Value(0.4f, k => { if (art != null) { art.color = new Color(baseColor.r, baseColor.g, baseColor.b, k); artRt.anchoredPosition = new Vector2(Mathf.Lerp(0f, -40f, k), 150f); } }, EaseType.OutCubic, null, art);
        }

        void LockIn()
        {
            AudioManager.Instance?.PlayUI("ui_lockin", 1f);
            var rec = SaveSystem.Records;
            rec.lastAgent = selected.Id;
            rec.lastDifficulty = difficulty;
            rec.lastTeamSize = teamSize;
            rec.lastRoundsToWin = RoundOptions[roundsIndex];
            SaveSystem.SaveRecords();
            var cfg = new MatchConfig
            {
                Mode = mode,
                AgentId = selected.Id,
                Difficulty = difficulty,
                TeamSize = Mathf.Clamp(teamSize, 1, 5),
                RoundsToWin = RoundOptions[roundsIndex],
                Side = side,
            };
            Tween.Punch(art.transform, 0.06f, 0.3f);
            Tween.Delay(0.35f, () => GameDirector.Instance.StartMatch(cfg));
        }
    }
}
