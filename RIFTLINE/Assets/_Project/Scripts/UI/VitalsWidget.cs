using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Health + shield (bottom-left), credits, weapon icon + ammo (bottom-right).</summary>
    public class VitalsWidget : MonoBehaviour
    {
        TextMeshProUGUI hp, armor, ammo, reserve, weaponName, credits;
        Image hpBar, hpBack, weaponIcon, armorIcon;
        float shownHp = 100f;
        int lastAmmo = -1;
        WeaponDef lastDef;
        Combatant owner;

        public static VitalsWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("Vitals", parent);
            UIFactory.Fill(rt);
            var w = rt.gameObject.AddComponent<VitalsWidget>();

            var left = UIFactory.Image(rt, "Left", new Color(0.04f, 0.05f, 0.08f, 0.6f), UISprites.Rounded);
            UIFactory.Place(left.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(24f, 24f), new Vector2(380f, 110f));
            w.hp = UIFactory.Label(left.transform, "HP", "100", 78, Color.white, TextAlignmentOptions.Left, UITheme.Display);
            UIFactory.Place(w.hp.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(110f, 8f), new Vector2(170f, 90f));
            w.armorIcon = UIFactory.Image(left.transform, "ArmorIcon", UITheme.Ally, UISprites.Diamond);
            UIFactory.Place(w.armorIcon.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(22f, 12f), new Vector2(40f, 40f));
            w.armor = UIFactory.Label(left.transform, "Armor", "0", 34, UITheme.Ally, TextAlignmentOptions.Left, UITheme.Display);
            UIFactory.Place(w.armor.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(66f, 12f), new Vector2(60f, 50f));
            w.hpBack = UIFactory.Image(left.transform, "HpBack", new Color(1f, 1f, 1f, 0.12f), UISprites.White);
            UIFactory.Place(w.hpBack.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(22f, 16f), new Vector2(336f, 6f));
            w.hpBar = UIFactory.Image(left.transform, "HpBar", Color.white, UISprites.White);
            UIFactory.Place(w.hpBar.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(22f, 16f), new Vector2(336f, 6f));
            w.credits = UIFactory.Label(rt, "Credits", "", 30, UITheme.Gold, TextAlignmentOptions.Left, UITheme.Display);
            UIFactory.Place(w.credits.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(30f, 140f), new Vector2(300f, 40f));

            var right = UIFactory.Image(rt, "Right", new Color(0.04f, 0.05f, 0.08f, 0.6f), UISprites.Rounded);
            UIFactory.Place(right.rectTransform, new Vector2(1f, 0f), new Vector2(1f, 0f), new Vector2(-24f, 24f), new Vector2(420f, 110f));
            w.weaponIcon = UIFactory.Image(right.transform, "WeaponIcon", new Color(1f, 1f, 1f, 0.85f));
            w.weaponIcon.preserveAspect = true;
            UIFactory.Place(w.weaponIcon.rectTransform, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(16f, 6f), new Vector2(170f, 70f));
            w.ammo = UIFactory.Label(right.transform, "Ammo", "25", 78, Color.white, TextAlignmentOptions.Right, UITheme.Display);
            UIFactory.Place(w.ammo.rectTransform, new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), new Vector2(-96f, 8f), new Vector2(140f, 90f));
            w.reserve = UIFactory.Label(right.transform, "Reserve", "/ 50", 32, UITheme.TextDim, TextAlignmentOptions.Left, UITheme.Display);
            UIFactory.Place(w.reserve.rectTransform, new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), new Vector2(-16f, -6f), new Vector2(80f, 50f));
            w.weaponName = UIFactory.Label(right.transform, "Name", "", 18, UITheme.TextDim, TextAlignmentOptions.BottomLeft, UITheme.Bold);
            UIFactory.Place(w.weaponName.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 0f), new Vector2(18f, 8f), new Vector2(200f, 24f));
            w.weaponName.characterSpacing = 4f;
            return w;
        }

        public void Bind(Combatant c)
        {
            owner = c;
            lastDef = null;
            shownHp = c.Health;
        }

        void Update()
        {
            var m = Match.Current;
            if (owner == null || m == null) return;
            shownHp = Mathf.Lerp(shownHp, owner.Health, 1f - Mathf.Exp(-Time.unscaledDeltaTime * 10f));
            hp.text = Mathf.CeilToInt(owner.Health).ToString();
            float frac = owner.Health / Combatant.MaxHealth;
            hp.color = frac < 0.3f ? UITheme.Enemy : Color.white;
            hpBar.rectTransform.sizeDelta = new Vector2(336f * Mathf.Clamp01(shownHp / Combatant.MaxHealth), 6f);
            hpBar.color = frac < 0.3f ? UITheme.Enemy : frac < 0.6f ? UITheme.Warn : Color.white;
            armor.text = Mathf.CeilToInt(owner.Armor).ToString();
            armor.enabled = armorIcon.enabled = owner.Armor > 0f;
            credits.text = m.Config.Mode == GameMode.Competitive && m.Phase == MatchPhase.BuyPhase ? "¤ " + owner.Credits : "";

            var w = owner.Weapons;
            var cur = w.Current;
            if (cur == null) return;
            var def = w.SpikeInHand ? null : cur.Def;
            if (def != lastDef)
            {
                lastDef = def;
                weaponIcon.sprite = def != null ? AssetLibrary.Sprite(def.KillIcon) : AssetLibrary.Sprite("Icon_P_Spike");
                weaponIcon.enabled = weaponIcon.sprite != null;
                weaponName.text = def != null ? def.Name : "SPIKE";
                Tween.Punch(weaponIcon.transform, 0.12f, 0.25f);
            }
            bool gun = def != null && (def.IsGun || def.Class == WeaponClass.Ultimate);
            ammo.enabled = gun;
            reserve.enabled = gun && def.IsGun;
            if (!gun) return;
            bool infinite = m.Config.Mode != GameMode.Competitive;
            ammo.text = cur.Ammo.ToString();
            reserve.text = infinite ? "/ ∞" : "/ " + cur.Reserve;
            ammo.color = cur.Ammo <= Mathf.Max(1, def.MagSize / 5) ? UITheme.Enemy : Color.white;
            if (lastAmmo != cur.Ammo && cur.Ammo < lastAmmo) ammo.rectTransform.localScale = Vector3.one * 1.12f;
            ammo.rectTransform.localScale = Vector3.Lerp(ammo.rectTransform.localScale, Vector3.one, 1f - Mathf.Exp(-Time.unscaledDeltaTime * 18f));
            lastAmmo = cur.Ammo;
            if (w.Reloading) ammo.text = "<size=40>RELOADING</size>";
        }
    }
}
