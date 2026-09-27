using TMPro;
using UnityEngine;

namespace Riftline
{
    public class PauseMenu : UIScreen
    {
        public static PauseMenu Create(Transform parent)
        {
            var s = Build<PauseMenu>(parent, "Pause");
            s.Backdrop(0.65f);
            var title = UIFactory.Label(s.Root, "Title", "PAUSED", 110, Color.white, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Place(title.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 230f), new Vector2(800f, 140f));
            title.characterSpacing = 20f;
            var col = UIFactory.Rect("Buttons", s.Root);
            UIFactory.Place(col, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 1f), new Vector2(0f, 120f), new Vector2(460f, 400f));
            UIFactory.VStack(col, 16f);
            var size = new Vector2(460f, 76f);
            UIFactory.Button(col, "RESUME", () => GameDirector.Instance.SetPaused(false), size, 32, true);
            UIFactory.Button(col, "SETTINGS", () =>
            {
                s.Hide();
                GameDirector.Instance.ShowSettings(() => s.Show());
            }, size, 30);
            var mute = UIFactory.Button(col, SaveSystem.Settings.muted ? "SOUND OFF" : "SOUND ON", null, size, 30);
            var muteLabel = mute.GetComponentInChildren<TextMeshProUGUI>();
            mute.onClick.AddListener(() => muteLabel.text = AudioManager.Instance.ToggleMute() ? "SOUND OFF" : "SOUND ON");
            UIFactory.Button(col, "LEAVE MATCH", () => GameDirector.Instance.LeaveMatch(), size, 30);
            return s;
        }

        public void Show() => Open();
    }
}
