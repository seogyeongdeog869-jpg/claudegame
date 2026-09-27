using System;
using TMPro;
using UnityEngine;

namespace Riftline
{
    /// <summary>Controls, audio, video, gameplay and crosshair settings with a live crosshair preview.</summary>
    public class SettingsScreen : UIScreen
    {
        static readonly string[] CrosshairColors = { "2BFFB0", "FFFFFF", "00F0FF", "FFE14D", "FF4655", "FF2E88" };
        static readonly string[] CrosshairColorNames = { "MINT", "WHITE", "CYAN", "YELLOW", "RED", "PINK" };

        Action back;
        RectTransform left, right;
        CrosshairWidget preview;

        public static SettingsScreen Create(Transform parent)
        {
            var s = Build<SettingsScreen>(parent, "Settings");
            s.Backdrop(0.8f);
            var R = s.Root;
            var header = UIFactory.Label(R, "Header", "SETTINGS", 64, Color.white, TextAlignmentOptions.TopLeft, UITheme.Display);
            UIFactory.Place(header.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(90f, -40f), new Vector2(600f, 80f));
            header.characterSpacing = 8f;

            var panelL = UIFactory.Image(R, "PanelLeft", UITheme.Panel, UISprites.Rounded);
            UIFactory.Place(panelL.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(90f, -40f), new Vector2(820f, 860f));
            s.left = UIFactory.Rect("List", panelL.transform);
            UIFactory.Fill(s.left, 36, 24, 36, 24);
            UIFactory.VStack(s.left, 4f, TextAnchor.UpperLeft);

            var panelR = UIFactory.Image(R, "PanelRight", UITheme.Panel, UISprites.Rounded);
            UIFactory.Place(panelR.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(940f, -40f), new Vector2(700f, 860f));
            var pv = UIFactory.Image(panelR.transform, "PreviewBox", new Color(0.32f, 0.36f, 0.4f, 1f), UISprites.Rounded);
            UIFactory.Place(pv.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -24f), new Vector2(640f, 250f));
            var pvLabel = UIFactory.Label(pv.transform, "Label", "CROSSHAIR PREVIEW", 20, UITheme.Text, TextAlignmentOptions.Top, UITheme.Bold);
            UIFactory.Fill(pvLabel.rectTransform, 0, 10, 0, 0);
            s.preview = CrosshairWidget.Create(pv.transform);
            s.right = UIFactory.Rect("List", panelR.transform);
            UIFactory.Fill(s.right, 36, 300, 36, 24);
            UIFactory.VStack(s.right, 4f, TextAnchor.UpperLeft);

            var backBtn = UIFactory.Button(R, "BACK", s.Back, new Vector2(260f, 70f), 30, true);
            UIFactory.Place((RectTransform)backBtn.transform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-100f, 60f), new Vector2(260f, 70f));
            return s;
        }

        public void Show(Action onBack)
        {
            back = onBack;
            Open();
            Rebuild();
        }

        public void Back()
        {
            SaveSystem.SaveSettings();
            QualityApplier.Apply(SaveSystem.Settings.quality);
            Hide();
            back?.Invoke();
        }

        static void Section(Transform list, string title, float width)
        {
            var t = UIFactory.Label(list, "Section_" + title, title, 24, UITheme.Accent, TextAlignmentOptions.BottomLeft, UITheme.Bold);
            t.rectTransform.sizeDelta = new Vector2(width, 40f);
            t.characterSpacing = 6f;
        }

        void Rebuild()
        {
            foreach (Transform c in left) Destroy(c.gameObject);
            foreach (Transform c in right) Destroy(c.gameObject);
            var st = SaveSystem.Settings;
            var row = new Vector2(748f, 40f);
            var rowR = new Vector2(628f, 40f);
            string Pct(float v) => Mathf.RoundToInt(v * 100f) + "%";
            string[] offOn = { "OFF", "ON" };

            Section(left, "CONTROLS", row.x);
            UIFactory.Slider(left, "Sensitivity", 0.05f, 2f, st.sensitivity, v => st.sensitivity = v, v => v.ToString("0.000"), row);
            UIFactory.Slider(left, "Scoped sensitivity", 0.2f, 2f, st.scopedSensitivity, v => st.scopedSensitivity = v, v => v.ToString("0.00"), row);
            UIFactory.Slider(left, "Touch look speed", 0.3f, 3f, st.touchSensitivity, v => st.touchSensitivity = v, v => v.ToString("0.00"), row);
            UIFactory.Stepper(left, "Invert Y", offOn, st.invertY ? 1 : 0, i => st.invertY = i == 1, row);
            UIFactory.Stepper(left, "Touch controls", new[] { "AUTO", "ON", "OFF" }, st.touchMode, i => st.touchMode = i, row);

            Section(left, "AUDIO", row.x);
            UIFactory.Stepper(left, "Mute all", offOn, st.muted ? 1 : 0, i => { st.muted = i == 1; AudioManager.Instance?.ApplyVolumes(); }, row);
            UIFactory.Slider(left, "Master", 0f, 1f, st.masterVolume, v => { st.masterVolume = v; AudioManager.Instance?.ApplyVolumes(); }, Pct, row);
            UIFactory.Slider(left, "Effects", 0f, 1f, st.sfxVolume, v => { st.sfxVolume = v; AudioManager.Instance?.ApplyVolumes(); }, Pct, row);
            UIFactory.Slider(left, "Music", 0f, 1f, st.musicVolume, v => { st.musicVolume = v; AudioManager.Instance?.ApplyVolumes(); }, Pct, row);
            UIFactory.Slider(left, "Interface", 0f, 1f, st.uiVolume, v => { st.uiVolume = v; AudioManager.Instance?.ApplyVolumes(); }, Pct, row);

            Section(left, "VIDEO & GAMEPLAY", row.x);
            UIFactory.Stepper(left, "Graphics quality", QualityApplier.Names, st.quality, i => { st.quality = i; QualityApplier.Apply(i); }, row);
            UIFactory.Stepper(left, "Show FPS", offOn, st.showFps ? 1 : 0, i => st.showFps = i == 1, row);
            UIFactory.Stepper(left, "Damage numbers", offOn, st.damageNumbers ? 1 : 0, i => st.damageNumbers = i == 1, row);
            UIFactory.Stepper(left, "Kill hit-stop", offOn, st.hitStop ? 1 : 0, i => st.hitStop = i == 1, row);
            UIFactory.Slider(left, "Screen shake", 0f, 1.5f, st.screenShake, v => st.screenShake = v, Pct, row);

            Section(right, "CROSSHAIR", rowR.x);
            int ci = Mathf.Max(0, Array.IndexOf(CrosshairColors, st.crosshairColor.TrimStart('#').ToUpper()));
            UIFactory.Stepper(right, "Color", CrosshairColorNames, ci, i => { st.crosshairColor = "#" + CrosshairColors[i]; preview.Refresh(); }, rowR);
            UIFactory.Slider(right, "Thickness", 1f, 6f, st.crosshairThickness, v => { st.crosshairThickness = v; preview.Refresh(); }, v => v.ToString("0"), rowR, true);
            UIFactory.Slider(right, "Line length", 0f, 20f, st.crosshairLength, v => { st.crosshairLength = v; preview.Refresh(); }, v => v.ToString("0"), rowR, true);
            UIFactory.Slider(right, "Gap", 0f, 20f, st.crosshairGap, v => { st.crosshairGap = v; preview.Refresh(); }, v => v.ToString("0"), rowR, true);
            UIFactory.Stepper(right, "Center dot", offOn, st.crosshairDot ? 1 : 0, i => { st.crosshairDot = i == 1; preview.Refresh(); }, rowR);
            UIFactory.Stepper(right, "Outline", offOn, st.crosshairOutline ? 1 : 0, i => { st.crosshairOutline = i == 1; preview.Refresh(); }, rowR);
            UIFactory.Stepper(right, "Firing error", offOn, st.crosshairDynamic ? 1 : 0, i => st.crosshairDynamic = i == 1, rowR);
            preview.Refresh();
        }
    }
}
