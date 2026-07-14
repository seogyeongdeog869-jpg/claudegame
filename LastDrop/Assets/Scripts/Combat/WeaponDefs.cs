using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    public class WeaponDef
    {
        public string id;
        public string name;
        public float dmg;             // 발당 (샷건은 펠릿당)
        public float rof;             // 발사 간격(초)
        public int mag;               // 탄창
        public float reload;          // 재장전(초)
        public float spreadHip;       // 지향 사격 산탄(도)
        public float spreadAds;       // 조준 사격 산탄(도)
        public int pellets = 1;       // 샷건 펠릿
        public bool auto;             // 자동 연사
        public float adsFov = 45f;    // 조준 시 FOV
        public float recoil = 1f;     // 반동(카메라 킥 배율)
        public float range = 350f;
        public int tier;              // 1=흔함 2=고급 3=희귀
        public Color color = Color.white;
        public int soundKind;         // AudioSynth 총성 종류
    }

    public static class WeaponDefs
    {
        public static readonly Dictionary<string, WeaponDef> Defs = new Dictionary<string, WeaponDef>();

        public static WeaponDef Get(string id)
        {
            WeaponDef d;
            return id != null && Defs.TryGetValue(id, out d) ? d : null;
        }

        static void Add(WeaponDef d) { Defs[d.id] = d; }

        static WeaponDefs()
        {
            Add(new WeaponDef
            {
                id = "pistol", name = "P92", dmg = 22f, rof = 0.19f, mag = 15, reload = 1.4f,
                spreadHip = 1.6f, spreadAds = 0.7f, auto = false, adsFov = 55f, recoil = 0.6f,
                tier = 1, color = new Color(0.35f, 0.35f, 0.38f), soundKind = 0
            });
            Add(new WeaponDef
            {
                id = "smg", name = "UZ-9", dmg = 15f, rof = 0.075f, mag = 32, reload = 1.9f,
                spreadHip = 2.2f, spreadAds = 1.1f, auto = true, adsFov = 55f, recoil = 0.5f,
                tier = 1, color = new Color(0.25f, 0.25f, 0.30f), soundKind = 1
            });
            Add(new WeaponDef
            {
                id = "shotgun", name = "S-12", dmg = 9f, rof = 0.9f, mag = 5, reload = 2.6f,
                spreadHip = 5.5f, spreadAds = 4f, pellets = 8, auto = false, adsFov = 58f, recoil = 2.2f,
                tier = 1, color = new Color(0.45f, 0.30f, 0.15f), soundKind = 2
            });
            Add(new WeaponDef
            {
                id = "ar", name = "AK-4", dmg = 27f, rof = 0.105f, mag = 30, reload = 2.2f,
                spreadHip = 1.9f, spreadAds = 0.55f, auto = true, adsFov = 48f, recoil = 1.0f,
                tier = 2, color = new Color(0.40f, 0.28f, 0.14f), soundKind = 3
            });
            Add(new WeaponDef
            {
                id = "dmr", name = "SK-14", dmg = 44f, rof = 0.35f, mag = 12, reload = 2.5f,
                spreadHip = 1.4f, spreadAds = 0.25f, auto = false, adsFov = 32f, recoil = 1.6f,
                tier = 2, color = new Color(0.30f, 0.34f, 0.28f), soundKind = 4
            });
            Add(new WeaponDef
            {
                id = "sniper", name = "M24", dmg = 82f, rof = 1.7f, mag = 5, reload = 3.4f,
                spreadHip = 3.5f, spreadAds = 0.05f, auto = false, adsFov = 18f, recoil = 3f,
                tier = 3, color = new Color(0.12f, 0.20f, 0.14f), soundKind = 5
            });
        }

        /// 등급 가중 랜덤 무기 (tier1 흔함 → tier3 희귀)
        public static string RandomWeaponId()
        {
            float r = Random.value;
            if (r < 0.05f) return "sniper";
            if (r < 0.18f) return "dmr";
            if (r < 0.45f) return "ar";
            float r2 = Random.value;
            if (r2 < 0.4f) return "smg";
            if (r2 < 0.7f) return "shotgun";
            return "pistol";
        }
    }
}
