using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    public enum LootKind { Weapon, Ammo, Heal, Armor }

    /// 바닥 파밍 아이템: 둥실+회전 + 글로우. 플레이어 E 획득, 봇 접촉 획득.
    public class LootItem : MonoBehaviour
    {
        public static readonly List<LootItem> All = new List<LootItem>();

        public LootKind Kind;
        public string Id;            // weapon id | "ammo" | "bandage"/"medkit" | "armor1~3"
        public string Label;         // 표시명
        float bobPhase;
        Transform visual;

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        /// 월드 전체 파밍 배치 (매치 시작 시)
        public static void SpawnWorldLoot(Transform parent)
        {
            // 실내 포인트: 확정 스폰 (고급 확률 ↑)
            for (int i = 0; i < MapBuilder.LootPoints.Count; i++)
            {
                Vector3 p = MapBuilder.LootPoints[i];
                SpawnRandom(parent, p, true);
            }
            // 야외 포인트: 70% 확률
            for (int i = 0; i < MapBuilder.FieldLootPoints.Count; i++)
            {
                if (Random.value > 0.7f) continue;
                Vector3 p = MapBuilder.FieldLootPoints[i];
                p.y = TerrainGen.Height(p.x, p.z) + 0.45f;
                SpawnRandom(parent, p, false);
            }
        }

        static void SpawnRandom(Transform parent, Vector3 pos, bool indoor)
        {
            float r = Random.value;
            if (r < (indoor ? 0.45f : 0.38f))
            {
                Spawn(pos, LootKind.Weapon, WeaponDefs.RandomWeaponId());
            }
            else if (r < 0.65f)
            {
                Spawn(pos, LootKind.Ammo, "ammo");
            }
            else if (r < 0.85f)
            {
                Spawn(pos, LootKind.Heal, Random.value < 0.7f ? "bandage" : "medkit");
            }
            else
            {
                int lv = Random.value < 0.6f ? 1 : (Random.value < 0.8f ? 2 : 3);
                Spawn(pos, LootKind.Armor, "armor" + lv);
            }
        }

        public static LootItem Spawn(Vector3 pos, LootKind kind, string id)
        {
            var go = new GameObject("loot_" + id);
            if (Game.I != null && Game.I.LootRoot != null) go.transform.SetParent(Game.I.LootRoot, false);
            go.transform.position = pos;
            var item = go.AddComponent<LootItem>();
            item.Init(kind, id);
            return item;
        }

        void Init(LootKind kind, string id)
        {
            Kind = kind;
            Id = id;
            bobPhase = Random.value * 10f;

            Color c;
            Vector3 size;
            if (kind == LootKind.Weapon)
            {
                var def = WeaponDefs.Get(id);
                Label = def != null ? def.name : id;
                c = def != null && def.tier >= 3 ? new Color(1f, 0.75f, 0.2f)
                  : def != null && def.tier == 2 ? new Color(0.55f, 0.75f, 1f)
                  : new Color(0.8f, 0.8f, 0.8f);
                size = new Vector3(0.65f, 0.18f, 0.14f);
            }
            else if (kind == LootKind.Ammo)
            {
                Label = "탄약 x30";
                c = new Color(0.9f, 0.85f, 0.4f);
                size = new Vector3(0.3f, 0.2f, 0.3f);
            }
            else if (kind == LootKind.Heal)
            {
                Label = id == "medkit" ? "구급상자" : "붕대";
                c = id == "medkit" ? new Color(0.95f, 0.3f, 0.3f) : new Color(0.95f, 0.95f, 0.95f);
                size = new Vector3(0.34f, 0.24f, 0.34f);
            }
            else
            {
                int lv = ArmorLevel();
                Label = "방탄복 Lv" + lv;
                c = lv >= 3 ? new Color(0.35f, 0.35f, 0.4f) : lv == 2 ? new Color(0.4f, 0.5f, 0.65f) : new Color(0.6f, 0.6f, 0.6f);
                size = new Vector3(0.42f, 0.34f, 0.2f);
            }

            var root = new GameObject("vis");
            root.transform.SetParent(transform, false);
            visual = root.transform;
            var box = PrimFactory.Box(visual, Vector3.zero, size, c, false, "item");
            box.GetComponent<MeshRenderer>().sharedMaterial = PrimFactory.GlowMat(c);

            // 바닥 글로우 링
            var ring = PrimFactory.MeshGO(visual, PrimFactory.RingMesh(24, 0.75f),
                PrimFactory.TransparentMat(new Color(c.r, c.g, c.b, 0.35f)), "glowRing");
            ring.transform.localPosition = new Vector3(0f, -0.3f, 0f);
            ring.transform.localScale = new Vector3(0.55f, 1f, 0.55f);
        }

        public int ArmorLevel()
        {
            if (Kind != LootKind.Armor) return 0;
            return Id == "armor3" ? 3 : Id == "armor2" ? 2 : 1;
        }

        void Update()
        {
            if (visual != null)
            {
                visual.localPosition = new Vector3(0f, Mathf.Sin(Time.time * 2.2f + bobPhase) * 0.08f, 0f);
                visual.localRotation = Quaternion.Euler(0f, Time.time * 55f + bobPhase * 30f, 0f);
            }
        }

        /// 획득 처리. 성공 시 true → 아이템 소멸.
        public bool GiveTo(Combatant c)
        {
            if (c == null || c.Dead) return false;
            if (Kind == LootKind.Weapon)
            {
                var def = WeaponDefs.Get(Id);
                if (def == null) return false;
                // 기존 무기 드롭은 호출자(플레이어 슬롯 로직/봇)가 판단 — 봇은 그냥 교체
                c.Gun.Equip(def, def.mag * 3);
            }
            else if (Kind == LootKind.Ammo)
            {
                if (c.Gun.Current == null) return false;
                c.Gun.AddReserve(30);
            }
            else if (Kind == LootKind.Heal)
            {
                // 봇/즉시 사용 경로: 플레이어는 인벤 보관 (PlayerController가 별도 처리)
                c.Heal(Id == "medkit" ? 100f : 25f);
            }
            else if (Kind == LootKind.Armor)
            {
                if (!c.EquipArmor(ArmorLevel())) return false;
            }
            AudioSynth.PlayPickup(transform.position);
            Destroy(gameObject);
            return true;
        }
    }
}
