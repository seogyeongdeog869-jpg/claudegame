using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Valorant-style buy menu: weapons by class, shields, ability charges. Right-click (or click again) sells.</summary>
    public class BuyMenu : MonoBehaviour
    {
        class Card
        {
            public Image Bg;
            public TextMeshProUGUI Cost;
            public System.Func<bool> Owned;
            public System.Func<int> Price;
        }

        readonly List<Card> cards = new List<Card>();
        readonly Card[] abilityCards = new Card[2];
        TextMeshProUGUI credits, team;
        Combatant owner;

        public static BuyMenu Create(Transform parent)
        {
            var rt = UIFactory.Rect("BuyMenu", parent);
            UIFactory.Fill(rt);
            var m = rt.gameObject.AddComponent<BuyMenu>();
            var bg = UIFactory.Image(rt, "Dim", new Color(0.02f, 0.03f, 0.05f, 0.82f), UISprites.White, true);
            UIFactory.Fill(bg.rectTransform);
            var title = UIFactory.Label(rt, "Title", "ARMORY", 72, Color.white, TextAlignmentOptions.TopLeft, UITheme.Display);
            UIFactory.Place(title.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(80f, -40f), new Vector2(600f, 90f));
            title.characterSpacing = 10f;
            m.credits = UIFactory.Label(rt, "Credits", "", 54, UITheme.Gold, TextAlignmentOptions.TopRight, UITheme.Display);
            UIFactory.Place(m.credits.rectTransform, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-80f, -44f), new Vector2(500f, 70f));
            m.team = UIFactory.Label(rt, "Team", "", 20, UITheme.TextDim, TextAlignmentOptions.TopRight, UITheme.Bold);
            UIFactory.Place(m.team.rectTransform, new Vector2(1f, 1f), new Vector2(1f, 1f), new Vector2(-80f, -110f), new Vector2(900f, 30f));
            m.team.richText = true;
            var hint = UIFactory.Label(rt, "Hint", "CLICK BUY  ·  CLICK AGAIN / RIGHT CLICK SELL  ·  B CLOSE", 20, UITheme.TextDim, TextAlignmentOptions.Bottom, UITheme.Bold);
            UIFactory.Place(hint.rectTransform, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 30f), new Vector2(1200f, 30f));

            float x = 80f;
            m.Column(rt, "SIDEARMS", x, new[] { WeaponId.Dart, WeaponId.Warden });
            m.Column(rt, "SMG / SHOTGUN", x += 330f, new[] { WeaponId.Hornet, WeaponId.Breaker });
            m.Column(rt, "RIFLES", x += 330f, new[] { WeaponId.Talon, WeaponId.Wraith });
            m.Column(rt, "SNIPER", x += 330f, new[] { WeaponId.Longshot });
            m.Gear(rt, x + 330f);
            return m;
        }

        TextMeshProUGUI Header(Transform parent, string text, float x)
        {
            var h = UIFactory.Label(parent, "Header_" + text, text, 24, UITheme.Accent, TextAlignmentOptions.TopLeft, UITheme.Bold);
            UIFactory.Place(h.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(x, -170f), new Vector2(300f, 30f));
            h.characterSpacing = 6f;
            return h;
        }

        Card MakeCard(Transform parent, float x, float y, Vector2 size, Sprite icon, string name, System.Action buy, string sellKey)
        {
            var bg = UIFactory.Image(parent, "Card_" + name, UITheme.PanelSoft, UISprites.Rounded, true);
            UIFactory.Place(bg.rectTransform, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(x, y), size);
            var img = UIFactory.Image(bg.transform, "Icon", Color.white, icon);
            img.preserveAspect = true;
            UIFactory.Fill(img.rectTransform, 18, 34, 18, 38);
            var label = UIFactory.Label(bg.transform, "Name", name, 24, Color.white, TextAlignmentOptions.BottomLeft, UITheme.Bold);
            UIFactory.Fill(label.rectTransform, 14, 0, 0, 8);
            label.characterSpacing = 3f;
            var cost = UIFactory.Label(bg.transform, "Cost", "", 24, UITheme.Gold, TextAlignmentOptions.TopRight, UITheme.Bold);
            UIFactory.Fill(cost.rectTransform, 0, 8, 14, 0);
            var click = bg.gameObject.AddComponent<BuyCardClick>();
            click.OnLeft = () =>
            {
                if (Shop.BoughtThisRound(owner, sellKey)) Sell(sellKey);
                else buy();
                Tween.Punch(bg.transform, 0.06f, 0.2f);
            };
            click.OnRight = () => Sell(sellKey);
            var fx = bg.gameObject.AddComponent<UIButtonFx>();
            fx.Label = label;
            var card = new Card { Bg = bg, Cost = cost };
            cards.Add(card);
            return card;
        }

        void Column(Transform parent, string title, float x, WeaponId[] ids)
        {
            Header(parent, title, x);
            float y = -210f;
            foreach (var id in ids)
            {
                var def = WeaponCatalog.Get(id);
                var card = MakeCard(parent, x, y, new Vector2(310f, 190f), AssetLibrary.Sprite(def.KillIcon), def.Name,
                    () => Buy(Shop.BuyWeapon(owner, id)), "W:" + id);
                card.Owned = () => Shop.Owns(owner, id);
                card.Price = () => def.Cost;
                y -= 210f;
            }
        }

        void Gear(Transform parent, float x)
        {
            Header(parent, "SHIELDS", x);
            var light = MakeCard(parent, x, -210f, new Vector2(300f, 120f), UISprites.Diamond, "LIGHT SHIELD",
                () => Buy(Shop.BuyShield(owner, false)), "S:25");
            light.Owned = () => owner.ArmorCapacity >= 25f && owner.Armor >= 25f;
            light.Price = () => Shop.LightShieldCost;
            var heavy = MakeCard(parent, x, -345f, new Vector2(300f, 120f), UISprites.Diamond, "HEAVY SHIELD",
                () => Buy(Shop.BuyShield(owner, true)), "S:50");
            heavy.Owned = () => owner.Armor >= 50f;
            heavy.Price = () => Shop.HeavyShieldCost;
            Header(parent, "ABILITIES", x).rectTransform.anchoredPosition = new Vector2(x, -490f);
            for (int i = 0; i < 2; i++)
            {
                var slot = (AbilitySlot)i;
                var c = MakeCard(parent, x, -530f - i * 150f, new Vector2(300f, 136f), null, slot.ToString(),
                    () => Buy(Shop.BuyAbility(owner, slot)), "A:" + slot);
                c.Owned = () => owner != null && !owner.Abilities.CanBuy(slot);
                c.Price = () => owner != null ? owner.Agent.Get(slot).Cost : 0;
                abilityCards[i] = c;
            }
        }

        void Buy(bool ok)
        {
            AudioManager.Instance?.PlayUI(ok ? "ui_buy" : "ui_deny", ok ? 0.9f : 0.6f);
            if (ok) Tween.Punch(credits.transform, 0.1f, 0.2f);
        }

        void Sell(string key)
        {
            if (Shop.Sell(owner, key)) AudioManager.Instance?.PlayUI("ui_back", 0.8f);
        }

        public void Open(Combatant c)
        {
            owner = c;
            gameObject.SetActive(true);
            for (int i = 0; i < 2; i++)
            {
                var def = c.Agent.Get((AbilitySlot)i);
                var icon = abilityCards[i].Bg.transform.Find("Icon").GetComponent<Image>();
                icon.sprite = AssetLibrary.Sprite(def.Icon);
                icon.color = def.Color;
                abilityCards[i].Bg.transform.Find("Name").GetComponent<TextMeshProUGUI>().text = $"{(AbilitySlot)i}  {def.Name}";
            }
            var g = UIFactory.Group(this);
            g.alpha = 0f;
            Tween.Fade(g, 1f, 0.15f);
        }

        public void Close() => gameObject.SetActive(false);

        void Update()
        {
            var m = Match.Current;
            if (owner == null || m == null) return;
            bool free = m.Config.Mode != GameMode.Competitive;
            credits.text = free ? "FREE" : "¤ " + owner.Credits;
            string mates = "";
            if (!free)
                foreach (var p in m.Players)
                    if (p.Team == owner.Team && p != owner) mates += $"{p.DisplayName} <color=#FFC857>{p.Credits}</color>    ";
            team.text = mates;
            foreach (var c in cards)
            {
                if (c.Owned == null) continue;
                bool owned = c.Owned();
                int price = c.Price();
                bool afford = free || owner.Credits >= price;
                c.Bg.color = owned ? new Color(UITheme.Ally.r, UITheme.Ally.g, UITheme.Ally.b, 0.3f) : afford ? UITheme.PanelSoft : new Color(0.1f, 0.1f, 0.12f, 0.6f);
                c.Cost.text = owned ? "OWNED" : free ? "" : "¤" + price;
                c.Cost.color = owned ? UITheme.Ally : afford ? UITheme.Gold : UITheme.Enemy;
            }
        }
    }
}
