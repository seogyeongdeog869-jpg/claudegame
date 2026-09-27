using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Full-screen gameplay overlays: flash white-out, nearsight darkness, sniper scope, interaction prompt,
    /// plant/defuse progress, spectator label and FPS counter.</summary>
    public class OverlayWidget : MonoBehaviour
    {
        Image flash, nearsight, scopeMask, progressBack, progressFill;
        RectTransform scope;
        TextMeshProUGUI prompt, progressLabel, spectate, fps;
        float fpsTimer, fpsAccum;
        int fpsFrames;

        public static OverlayWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("Overlays", parent);
            UIFactory.Fill(rt);
            var w = rt.gameObject.AddComponent<OverlayWidget>();

            w.scope = UIFactory.Rect("Scope", rt);
            UIFactory.Fill(w.scope);
            w.scopeMask = UIFactory.Image(w.scope, "Lens", Color.black, ScopeSprite());
            var lens = w.scopeMask.rectTransform;
            lens.anchorMin = new Vector2(0.5f, 0f);
            lens.anchorMax = new Vector2(0.5f, 1f);
            lens.offsetMin = lens.offsetMax = Vector2.zero;
            var fitter = lens.gameObject.AddComponent<AspectRatioFitter>();
            fitter.aspectMode = AspectRatioFitter.AspectMode.HeightControlsWidth;
            fitter.aspectRatio = 1f;
            var leftBar = UIFactory.Image(lens, "L", Color.black, UISprites.White);
            UIFactory.Place(leftBar.rectTransform, new Vector2(0f, 0.5f), new Vector2(1f, 0.5f), new Vector2(1f, 0f), new Vector2(4000f, 4000f));
            var rightBar = UIFactory.Image(lens, "R", Color.black, UISprites.White);
            UIFactory.Place(rightBar.rectTransform, new Vector2(1f, 0.5f), new Vector2(0f, 0.5f), new Vector2(-1f, 0f), new Vector2(4000f, 4000f));
            var h = UIFactory.Image(lens, "H", new Color(0f, 0f, 0f, 0.9f), UISprites.White);
            h.rectTransform.anchorMin = new Vector2(0f, 0.5f);
            h.rectTransform.anchorMax = new Vector2(1f, 0.5f);
            h.rectTransform.sizeDelta = new Vector2(0f, 2f);
            var v = UIFactory.Image(lens, "V", new Color(0f, 0f, 0f, 0.9f), UISprites.White);
            v.rectTransform.anchorMin = new Vector2(0.5f, 0f);
            v.rectTransform.anchorMax = new Vector2(0.5f, 1f);
            v.rectTransform.sizeDelta = new Vector2(2f, 0f);
            var dot = UIFactory.Image(lens, "Dot", UITheme.Enemy, UISprites.Circle);
            UIFactory.Place(dot.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(6f, 6f));
            w.scope.gameObject.SetActive(false);

            w.nearsight = UIFactory.Image(rt, "Nearsight", new Color(0.03f, 0f, 0.06f, 0f), UISprites.Glow);
            UIFactory.Fill(w.nearsight.rectTransform, -900, -900, -900, -900);
            w.flash = UIFactory.Image(rt, "Flash", new Color(1f, 1f, 1f, 0f), UISprites.White);
            UIFactory.Fill(w.flash.rectTransform);

            w.prompt = UIFactory.Label(rt, "Prompt", "", 28, Color.white, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Place(w.prompt.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -140f), new Vector2(900f, 40f));
            w.prompt.characterSpacing = 4f;
            w.progressBack = UIFactory.Image(rt, "ProgressBack", new Color(0f, 0f, 0f, 0.55f), UISprites.RoundedSmall);
            UIFactory.Place(w.progressBack.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -190f), new Vector2(420f, 18f));
            w.progressFill = UIFactory.Image(w.progressBack.transform, "Fill", UITheme.Spike, UISprites.RoundedSmall);
            UIFactory.Fill(w.progressFill.rectTransform);
            w.progressFill.rectTransform.pivot = new Vector2(0f, 0.5f);
            w.progressLabel = UIFactory.Label(rt, "ProgressLabel", "", 22, UITheme.Text, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Place(w.progressLabel.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -218f), new Vector2(420f, 30f));

            w.spectate = UIFactory.Label(rt, "Spectate", "", 26, UITheme.Text, TextAlignmentOptions.Bottom, UITheme.Bold);
            UIFactory.Place(w.spectate.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 170f), new Vector2(900f, 40f));
            w.spectate.characterSpacing = 4f;
            w.fps = UIFactory.Label(rt, "Fps", "", 18, UITheme.Good, TextAlignmentOptions.TopRight, UITheme.Bold);
            UIFactory.Place(w.fps.rectTransform, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-12f, -4f), new Vector2(160f, 24f));
            return w;
        }

        static Sprite ScopeSprite()
        {
            const int n = 256;
            var tex = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[n * n];
            for (int y = 0; y < n; y++)
                for (int x = 0; x < n; x++)
                {
                    float d = Vector2.Distance(new Vector2(x + 0.5f, y + 0.5f), new Vector2(n / 2f, n / 2f)) / (n / 2f);
                    float a = Mathf.Clamp01((d - 0.93f) * 40f) + Mathf.Clamp01((d - 0.7f) / 0.3f) * 0.25f;
                    px[y * n + x] = new Color32(0, 0, 0, (byte)(Mathf.Clamp01(a) * 255f));
                }
            tex.SetPixels32(px);
            tex.Apply();
            return Sprite.Create(tex, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f));
        }

        void Update()
        {
            var m = Match.Current;
            fpsAccum += Time.unscaledDeltaTime;
            fpsFrames++;
            fpsTimer -= Time.unscaledDeltaTime;
            if (fpsTimer <= 0f)
            {
                fps.text = SaveSystem.Settings.showFps ? Mathf.RoundToInt(fpsFrames / Mathf.Max(0.001f, fpsAccum)) + " FPS" : "";
                fpsTimer = 0.5f;
                fpsAccum = 0f;
                fpsFrames = 0;
            }
            if (m == null || m.LocalPlayer == null) return;
            var me = m.LocalPlayer;
            flash.color = new Color(1f, 1f, 1f, me.Alive ? Mathf.Clamp01(me.Blindness * 1.1f) : 0f);
            nearsight.color = new Color(0.03f, 0f, 0.06f, Mathf.MoveTowards(nearsight.color.a, me.Alive && me.Nearsighted ? 0.97f : 0f, Time.deltaTime * 4f));

            var w = me.Weapons;
            bool scoped = me.Alive && w.Current != null && w.Current.Def.Scoped && w.AdsBlend > 0.85f && !w.SpikeInHand;
            scope.gameObject.SetActive(scoped);

            var view = PlayerView.Instance;
            var watched = view != null ? view.Spectated : null;
            spectate.text = !me.Alive && m.Config.Mode == GameMode.Competitive
                ? (watched != null ? $"SPECTATING  <color=#35E6D0>{watched.DisplayName}</color>  ·  CLICK TO SWITCH" : "YOU DIED")
                : "";
            spectate.richText = true;

            string p = "";
            float progress = -1f;
            string progressText = "";
            if (me.Alive && m.Config.Mode == GameMode.Competitive)
            {
                if (m.LocalPlanting)
                {
                    progress = m.PlantFraction;
                    progressText = "PLANTING";
                }
                else if (m.LocalDefusing)
                {
                    progress = m.DefuseFraction;
                    progressText = m.DefuseFraction >= 0.5f ? "DEFUSING  ·  HALF" : "DEFUSING";
                }
                else if (w.HasSpike && m.Phase == MatchPhase.Combat && MapRuntime.Current.Data.SiteAt(me.transform.position) != null)
                    p = "HOLD <color=#FF2E88>F</color> TO PLANT THE SPIKE";
                else if (m.SpikePlantedNow && me.Team == Team.Defend && (me.transform.position - m.Spike.transform.position).sqrMagnitude < 4f)
                    p = "HOLD <color=#35E6D0>F</color> TO DEFUSE";
            }
            if (p.Length == 0 && me.Alive)
            {
                foreach (var d in DroppedWeapon.All)
                {
                    Vector3 to = d.transform.position - me.EyePosition;
                    if (to.sqrMagnitude < 2.6f * 2.6f && Vector3.Dot(to.normalized, me.AimForward) > 0.8f)
                    {
                        p = $"<color=#FFC857>F</color>  PICK UP {d.Weapon.Def.Name}";
                        break;
                    }
                }
            }
            prompt.richText = true;
            prompt.text = p;
            bool showBar = progress >= 0f;
            progressBack.enabled = progressFill.enabled = showBar;
            progressLabel.text = showBar ? progressText : "";
            if (showBar)
            {
                progressFill.rectTransform.localScale = new Vector3(Mathf.Clamp01(progress), 1f, 1f);
                progressFill.color = m.LocalDefusing ? UITheme.Ally : UITheme.Spike;
            }
        }
    }
}
