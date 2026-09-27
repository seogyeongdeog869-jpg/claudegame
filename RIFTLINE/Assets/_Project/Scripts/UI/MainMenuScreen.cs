using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Title screen over the live map: modes, settings, records and the featured agent.</summary>
    public class MainMenuScreen : UIScreen
    {
        Image agentArt;
        TextMeshProUGUI records, agentName;
        RectTransform title;

        public static MainMenuScreen Create(Transform parent)
        {
            var s = Build<MainMenuScreen>(parent, "MainMenu");
            s.Backdrop(0.15f);
            var R = s.Root;

            s.agentArt = UIFactory.Image(R, "AgentArt", Color.white);
            s.agentArt.preserveAspect = true;
            UIFactory.Place(s.agentArt.rectTransform, new Vector2(0.72f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 0f), new Vector2(760f, 1060f));
            s.agentName = UIFactory.Label(R, "AgentName", "", 34, UITheme.TextDim, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Place(s.agentName.rectTransform, new Vector2(0.72f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 40f), new Vector2(600f, 50f));
            s.agentName.characterSpacing = 20f;

            s.title = UIFactory.Rect("Title", R);
            UIFactory.Place(s.title, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(110f, -110f), new Vector2(900f, 260f));
            var logo = UIFactory.Label(s.title, "Logo", "RIFTLINE", 190, Color.white, TextAlignmentOptions.TopLeft, UITheme.Display);
            UIFactory.Fill(logo.rectTransform);
            logo.characterSpacing = 12f;
            var sub = UIFactory.Label(s.title, "Sub", "TACTICAL HERO SHOOTER   //   MAP: HANSEONG  한성", 26, UITheme.Accent, TextAlignmentOptions.BottomLeft, UITheme.Bold);
            UIFactory.Place(sub.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(6f, 0f), new Vector2(900f, 40f));
            sub.characterSpacing = 6f;
            var bar = UIFactory.Image(s.title, "Bar", UITheme.Accent, UISprites.White);
            UIFactory.Place(bar.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 1f), new Vector2(6f, -8f), new Vector2(120f, 4f));

            var col = UIFactory.Rect("Buttons", R);
            UIFactory.Place(col, new Vector2(0f, 0.5f), new Vector2(0f, 1f), new Vector2(110f, 90f), new Vector2(460f, 520f));
            UIFactory.VStack(col, 16f, TextAnchor.UpperLeft);
            var size = new Vector2(460f, 78f);
            UIFactory.Button(col, "COMPETITIVE", () => GameDirector.Instance.ShowSetup(GameMode.Competitive), size, 34, true);
            UIFactory.Button(col, "DEATHMATCH", () => GameDirector.Instance.ShowSetup(GameMode.Deathmatch), size, 30);
            UIFactory.Button(col, "PRACTICE RANGE", () => GameDirector.Instance.ShowSetup(GameMode.Range), size, 30);
            UIFactory.Button(col, "SETTINGS", () => GameDirector.Instance.ShowSettings(() => GameDirector.Instance.ShowMainMenu()), size, 30);
            UIFactory.Button(col, "QUIT", Quit, size, 30);

            var card = UIFactory.Image(R, "Records", UITheme.Panel, UISprites.Rounded);
            UIFactory.Place(card.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(110f, 90f), new Vector2(460f, 250f));
            var head = UIFactory.Label(card.transform, "Head", "SERVICE RECORD", 24, UITheme.Accent, TextAlignmentOptions.TopLeft, UITheme.Bold);
            UIFactory.Fill(head.rectTransform, 24, 18, 24, 0);
            head.characterSpacing = 6f;
            s.records = UIFactory.Label(card.transform, "Body", "", 24, UITheme.Text, TextAlignmentOptions.TopLeft);
            UIFactory.Fill(s.records.rectTransform, 24, 58, 24, 16);
            s.records.lineSpacing = 12f;
            s.records.richText = true;

            var mute = UIFactory.Button(R, SaveSystem.Settings.muted ? "SOUND OFF" : "SOUND ON", null, new Vector2(220f, 56f), 22);
            UIFactory.Place((RectTransform)mute.transform, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-40f, -40f), new Vector2(220f, 56f));
            var muteLabel = mute.GetComponentInChildren<TextMeshProUGUI>();
            mute.onClick.AddListener(() => muteLabel.text = AudioManager.Instance.ToggleMute() ? "SOUND OFF" : "SOUND ON");

            var hint = UIFactory.Label(R, "Hint", "WASD MOVE  ·  SHIFT WALK  ·  CTRL CROUCH  ·  C Q E X ABILITIES  ·  B BUY  ·  F PLANT/DEFUSE/PICK UP  ·  TAB SCORES",
                18, UITheme.TextDim, TextAlignmentOptions.Bottom);
            UIFactory.Place(hint.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 20f), new Vector2(1800f, 30f));
            hint.characterSpacing = 2f;
            return s;
        }

        static void Quit()
        {
#if UNITY_EDITOR
            UnityEditor.EditorApplication.isPlaying = false;
#else
            Application.Quit();
#endif
        }

        public void Show()
        {
            Open();
            var rec = SaveSystem.Records;
            string range = rec.bestRangeTime > 0f ? $"{rec.bestRangeTime:0.00}s" : "—";
            records.text =
                $"MATCHES <color=#FFFFFF>{rec.matchesPlayed}</color>    WINS <color=#5CFF9D>{rec.matchesWon}</color>    ACES <color=#FFC857>{rec.aces}</color>\n" +
                $"TOTAL KILLS <color=#FFFFFF>{rec.totalKills}</color>    BEST MATCH <color=#FFFFFF>{rec.bestMatchKills}</color>\n" +
                $"DM BEST <color=#FFFFFF>{rec.bestDeathmatchKills}</color>    RANGE RUSH <color=#35E6D0>{range}</color>";
            var agent = AgentCatalog.Get(rec.lastAgent);
            agentArt.sprite = AssetLibrary.Sprite(agent.FullArt);
            agentArt.enabled = agentArt.sprite != null;
            agentName.text = agent.Name;
            agentName.color = agent.Color;
            var art = agentArt.rectTransform;
            art.anchoredPosition = new Vector2(60f, 0f);
            Tween.Value(0.8f, k => { if (art != null) art.anchoredPosition = new Vector2(Mathf.Lerp(60f, 0f, k), 0f); }, EaseType.OutExpo, null, art);
            title.anchoredPosition = new Vector2(80f, -110f);
            Tween.Value(0.6f, k => { if (title != null) title.anchoredPosition = new Vector2(Mathf.Lerp(80f, 110f, k), -110f); }, EaseType.OutCubic, null, title);
        }
    }
}
