using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Bottom-center ability slots (C Q E X): icons, charges, cooldown sweep, ultimate points.</summary>
    public class AbilityBarWidget : MonoBehaviour
    {
        static readonly string[] Keys = { "C", "Q", "E", "X" };

        class Slot
        {
            public Image Bg, Icon, Cooldown, Glow;
            public TextMeshProUGUI Key, Count;
            public readonly List<Image> Pips = new List<Image>();
            public int LastCharges = -1;
        }

        readonly Slot[] slots = new Slot[4];
        Combatant owner;

        public static AbilityBarWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("Abilities", parent);
            UIFactory.Place(rt, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 26f), new Vector2(4 * 96f + 3 * 12f, 120f));
            var w = rt.gameObject.AddComponent<AbilityBarWidget>();
            for (int i = 0; i < 4; i++)
            {
                var s = new Slot();
                s.Bg = UIFactory.Image(rt, "Slot" + i, new Color(0.04f, 0.05f, 0.08f, 0.7f), UISprites.Rounded);
                UIFactory.Place(s.Bg.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(i * 108f, 18f), new Vector2(96f, 96f));
                s.Glow = UIFactory.Image(s.Bg.transform, "Glow", new Color(1f, 1f, 1f, 0f), UISprites.Glow);
                UIFactory.Fill(s.Glow.rectTransform, -30, -30, -30, -30);
                s.Icon = UIFactory.Image(s.Bg.transform, "Icon", Color.white);
                s.Icon.preserveAspect = true;
                UIFactory.Fill(s.Icon.rectTransform, 18, 14, 18, 22);
                s.Cooldown = UIFactory.Image(s.Bg.transform, "Cooldown", new Color(0f, 0f, 0f, 0.6f), UISprites.Rounded);
                UIFactory.Fill(s.Cooldown.rectTransform);
                s.Cooldown.type = Image.Type.Filled;
                s.Cooldown.fillMethod = Image.FillMethod.Radial360;
                s.Cooldown.fillOrigin = 2;
                s.Key = UIFactory.Label(s.Bg.transform, "Key", Keys[i], 20, UITheme.TextDim, TextAlignmentOptions.TopLeft, UITheme.Bold);
                UIFactory.Fill(s.Key.rectTransform, 8, 4, 0, 0);
                s.Count = UIFactory.Label(s.Bg.transform, "Count", "", 18, Color.white, TextAlignmentOptions.BottomRight, UITheme.Bold);
                UIFactory.Fill(s.Count.rectTransform, 0, 0, 8, 4);
                w.slots[i] = s;
            }
            return w;
        }

        public void Bind(Combatant c)
        {
            owner = c;
            for (int i = 0; i < 4; i++)
            {
                var s = slots[i];
                var def = c.Agent.Abilities[i];
                s.Icon.sprite = AssetLibrary.Sprite(def.Icon);
                s.Icon.color = Color.white;
                foreach (var p in s.Pips) Destroy(p.gameObject);
                s.Pips.Clear();
                int pips = i == 3 ? def.UltPoints : def.MaxCharges;
                float spacing = i == 3 ? 11f : 14f;
                for (int k = 0; k < pips; k++)
                {
                    var pip = UIFactory.Image(s.Bg.transform, "Pip", Color.white, i == 3 ? UISprites.Diamond : UISprites.Circle);
                    UIFactory.Place(pip.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0.5f), new Vector2((k - (pips - 1) / 2f) * spacing, -10f), new Vector2(9f, 9f));
                    s.Pips.Add(pip);
                }
                s.LastCharges = -1;
            }
        }

        void Update()
        {
            if (owner == null) return;
            var ab = owner.Abilities;
            for (int i = 0; i < 4; i++)
            {
                var s = slots[i];
                var slot = (AbilitySlot)i;
                var def = owner.Agent.Abilities[i];
                int charges = ab.Charges(slot);
                bool ready = i == 3 ? ab.UltReady : charges > 0;
                s.Icon.color = ready ? Color.white : new Color(1f, 1f, 1f, 0.3f);
                s.Cooldown.fillAmount = ab.CooldownFraction(slot);
                bool equipped = ab.Equipped == def;
                s.Bg.color = equipped ? new Color(def.Color.r, def.Color.g, def.Color.b, 0.45f) : new Color(0.04f, 0.05f, 0.08f, 0.7f);
                if (i == 3)
                {
                    for (int k = 0; k < s.Pips.Count; k++)
                        s.Pips[k].color = k < owner.UltPoints ? def.Color : new Color(1f, 1f, 1f, 0.2f);
                    float glow = ab.UltReady ? 0.35f + Mathf.Sin(Time.unscaledTime * 4f) * 0.2f : 0f;
                    s.Glow.color = new Color(def.Color.r, def.Color.g, def.Color.b, glow);
                    s.Count.text = "";
                }
                else
                {
                    for (int k = 0; k < s.Pips.Count; k++)
                        s.Pips[k].color = k < charges ? Color.white : new Color(1f, 1f, 1f, 0.2f);
                    s.Glow.color = Color.clear;
                    s.Count.text = def.Cost > 0 ? "" : "SIG";
                }
                if (s.LastCharges >= 0 && charges > s.LastCharges) Tween.Punch(s.Bg.transform, 0.18f, 0.3f);
                s.LastCharges = charges;
            }
        }
    }
}
