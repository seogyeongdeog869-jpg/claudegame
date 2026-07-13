using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 인벤토리: 자원 카운트 + 핫바 9칸 + 방어구 자동 장착. 계약 §6.
    public class Inventory : MonoBehaviour
    {
        public static Inventory I;

        readonly Dictionary<string, int> counts = new Dictionary<string, int>();

        public string[] Hotbar = new string[9];    // 아이템 id 또는 null
        public int Selected;                       // 0~8
        public string ArmorId { get; private set; }

        void Awake() { I = this; }

        /// 선택 슬롯의 ItemDef. 빈 슬롯이거나 소모품/구조물 수량 0이면 null.
        public ItemDef SelectedDef
        {
            get
            {
                if (Selected < 0 || Selected >= Hotbar.Length) return null;
                string id = Hotbar[Selected];
                if (id == null) return null;
                ItemDef def = DB.Item(id);
                if (def == null) return null;
                if ((def.type == ItemType.Consumable || def.type == ItemType.Structure) && Count(id) <= 0)
                    return null;
                return def;
            }
        }

        public int ArmorDefense
        {
            get
            {
                ItemDef d = DB.Item(ArmorId);
                return d != null ? d.defense : 0;
            }
        }

        public float ArmorSpeedMult
        {
            get
            {
                ItemDef d = DB.Item(ArmorId);
                return d != null ? d.speedMult : 1f;
            }
        }

        public bool HasShield { get { return Count("shield") > 0; } }

        public int Count(string id)
        {
            int n;
            return id != null && counts.TryGetValue(id, out n) ? n : 0;
        }

        public bool Has(Dictionary<string, int> cost)
        {
            if (cost == null) return true;
            foreach (var kv in cost)
                if (Count(kv.Key) < kv.Value) return false;
            return true;
        }

        public void Add(string id, int n)
        {
            if (n <= 0 || DB.Item(id) == null) return;
            counts[id] = Count(id) + n;

            ItemDef def = DB.Item(id);

            // 핫바 자동 배치 (사용 가능한 타입 + 미배치 + 빈 슬롯)
            if (IsHotbarType(def.type) && !InHotbar(id))
            {
                for (int i = 0; i < Hotbar.Length; i++)
                {
                    if (Hotbar[i] == null) { Hotbar[i] = id; break; }
                }
            }

            // 방어구: 더 강하면 자동 장착
            if (def.type == ItemType.Armor)
            {
                ItemDef cur = DB.Item(ArmorId);
                if (cur == null || def.defense > cur.defense)
                {
                    ArmorId = id;
                    GameEvents.Notify(def.name + " 장착");
                }
            }

            GameEvents.FireItemGained(id, n);
            GameEvents.FireInventoryChanged();
        }

        public bool Consume(string id, int n)
        {
            if (Count(id) < n) return false;
            counts[id] = Count(id) - n;
            GameEvents.FireInventoryChanged();
            return true;
        }

        public bool ConsumeCost(Dictionary<string, int> cost)
        {
            if (!Has(cost)) return false;
            foreach (var kv in cost)
                counts[kv.Key] = Count(kv.Key) - kv.Value;
            GameEvents.FireInventoryChanged();
            return true;
        }

        /// 표시용 사본
        public List<KeyValuePair<string, int>> AllCounts()
        {
            var list = new List<KeyValuePair<string, int>>();
            foreach (var kv in counts)
                if (kv.Value > 0) list.Add(kv);
            return list;
        }

        /// 게임 (재)시작 초기화: 시작 무기 나무몽둥이만
        public void ResetAll()
        {
            counts.Clear();
            for (int i = 0; i < Hotbar.Length; i++) Hotbar[i] = null;
            ArmorId = null;
            Selected = 0;
            Add("wood_club", 1);
            Selected = 0;
        }

        public void SelectSlot(int i)
        {
            if (i < 0 || i >= Hotbar.Length) return;
            Selected = i;
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;
            if (GameManager.I.Paused) return;

            // 숫자키 1~9
            for (int i = 0; i < 9; i++)
                if (Input.GetKeyDown(KeyCode.Alpha1 + i)) SelectSlot(i);

            // 휠 순환 (제작 패널 열림 중엔 스크롤과 충돌하므로 무시)
            bool craftOpen = GameHUD.I != null && GameHUD.I.CraftingOpen;
            if (!craftOpen)
            {
                float wheel = Input.mouseScrollDelta.y;
                if (wheel > 0.01f) SelectSlot((Selected + Hotbar.Length - 1) % Hotbar.Length);
                else if (wheel < -0.01f) SelectSlot((Selected + 1) % Hotbar.Length);
            }
        }

        static bool IsHotbarType(ItemType t)
        {
            return t == ItemType.Tool || t == ItemType.Weapon || t == ItemType.Consumable
                || t == ItemType.Structure || t == ItemType.Shield;
        }

        bool InHotbar(string id)
        {
            for (int i = 0; i < Hotbar.Length; i++)
                if (Hotbar[i] == id) return true;
            return false;
        }
    }
}
