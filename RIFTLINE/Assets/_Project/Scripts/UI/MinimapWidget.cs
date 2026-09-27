using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>
    /// North-up minimap: player arrow, teammates, enemies seen by the team (the player's own sightings are shared with
    /// the bot teammates too), the spike, and the current callout.
    /// </summary>
    public class MinimapWidget : MonoBehaviour
    {
        const float Size = 320f;

        RectTransform mapRect;
        Image mapImage;
        TextMeshProUGUI callout;
        readonly List<Image> markers = new List<Image>();
        int used;
        float spotTimer;

        public static MinimapWidget Create(Transform parent)
        {
            var frame = UIFactory.Image(parent, "Minimap", new Color(0.02f, 0.03f, 0.05f, 0.6f), UISprites.Rounded);
            UIFactory.Place(frame.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(24f, -24f), new Vector2(Size + 16f, Size + 52f));
            var w = frame.gameObject.AddComponent<MinimapWidget>();
            w.mapImage = UIFactory.Image(frame.transform, "Map", new Color(1f, 1f, 1f, 0.92f));
            w.mapRect = w.mapImage.rectTransform;
            UIFactory.Place(w.mapRect, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -8f), new Vector2(Size, Size));
            w.callout = UIFactory.Label(frame.transform, "Callout", "", 22, UITheme.Text, TextAlignmentOptions.Center, UITheme.Bold);
            UIFactory.Place(w.callout.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 6f), new Vector2(Size, 32f));
            w.callout.characterSpacing = 4f;
            return w;
        }

        public void Bind(MapData data)
        {
            var sprite = string.IsNullOrEmpty(data.MinimapImage) ? null : AssetLibrary.Sprite(data.MinimapImage);
            mapImage.sprite = sprite;
            mapImage.color = sprite != null ? new Color(1f, 1f, 1f, 0.92f) : new Color(0.2f, 0.24f, 0.3f, 0.6f);
        }

        Vector2 ToMap(Vector3 world, MapData d)
        {
            float u = Mathf.InverseLerp(d.MinimapMin.x, d.MinimapMax.x, world.x);
            float v = Mathf.InverseLerp(d.MinimapMin.y, d.MinimapMax.y, world.z);
            return new Vector2((u - 0.5f) * Size, (v - 0.5f) * Size);
        }

        Image Marker(Sprite sprite, Color color, float size)
        {
            Image img;
            if (used < markers.Count) img = markers[used];
            else
            {
                img = UIFactory.Image(mapRect, "Marker", color);
                markers.Add(img);
            }
            used++;
            img.enabled = true;
            img.sprite = sprite;
            img.color = color;
            img.rectTransform.sizeDelta = Vector2.one * size;
            img.rectTransform.localRotation = Quaternion.identity;
            return img;
        }

        void Update()
        {
            var m = Match.Current;
            var map = MapRuntime.Current;
            if (m == null || map == null || m.LocalPlayer == null) return;
            var d = map.Data;
            var me = m.LocalPlayer;
            used = 0;
            spotTimer -= Time.deltaTime;
            bool spot = spotTimer <= 0f;
            if (spot) spotTimer = 0.2f;
            var brain = m.BrainOf(m.LocalTeam);

            foreach (var c in m.Players)
            {
                if (!c.Alive || c == me) continue;
                bool enemy = me.IsEnemy(c);
                if (enemy)
                {
                    bool seenByMe = me.Alive && Vector3.Dot(me.AimForward, (c.CenterMass - me.EyePosition).normalized) > 0.55f
                                    && AbilityWorld.LineOfSight(me.EyePosition, c.CenterMass);
                    if (seenByMe && spot) brain?.Report(c, c.transform.position);
                    bool known = seenByMe || c.Revealed || (brain != null && brain.IsSpotted(c));
                    if (!known) continue;
                    var e = Marker(UISprites.Circle, UITheme.Enemy, 13f);
                    e.rectTransform.anchoredPosition = ToMap(c.transform.position, d);
                }
                else
                {
                    var a = Marker(UISprites.Triangle, UITheme.Ally, 15f);
                    a.rectTransform.anchoredPosition = ToMap(c.transform.position, d);
                    a.rectTransform.localRotation = Quaternion.Euler(0f, 0f, -c.Yaw);
                }
            }

            var spike = m.Spike;
            if (spike != null && spike.State != Spike.SpikeState.Detonated && (m.LocalTeam == Team.Attack || spike.State == Spike.SpikeState.Planted))
            {
                var s = Marker(UISprites.Diamond, UITheme.Spike, spike.State == Spike.SpikeState.Planted ? 20f + Mathf.Sin(Time.time * 8f) * 3f : 15f);
                s.rectTransform.anchoredPosition = ToMap(spike.Position, d);
            }

            var p = Marker(UISprites.Triangle, UITheme.Gold, 20f);
            p.rectTransform.anchoredPosition = ToMap(me.transform.position, d);
            p.rectTransform.localRotation = Quaternion.Euler(0f, 0f, -me.Yaw);

            for (int i = used; i < markers.Count; i++) markers[i].enabled = false;
            callout.text = d.ZoneName(me.transform.position).ToUpper();
        }
    }
}
