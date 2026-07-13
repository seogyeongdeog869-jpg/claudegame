using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    public enum Phase { Day, Dusk, Night, Dawn }

    public enum ItemType { Resource, Tool, Weapon, Armor, Shield, Consumable, Structure }

    /// 아이템 정의. 타입별로 관련 필드만 사용한다.
    public class ItemDef
    {
        public string id;
        public string name;
        public string icon = "■";           // 폰트 안전 도형 문자 (이모지 금지)
        public ItemType type;
        public Color color = Color.white;
        public string desc = "";

        // Weapon / Tool 공격
        public float atk;
        public float range = 1.1f;           // 근접 사거리 (유닛)
        public float arcDeg = 80f;           // 부채꼴 각도
        public float knockback = 1f;
        public float cooldown = 0.45f;       // 공격 간격 (초)
        public float critBonus;              // 추가 크리 확률
        public bool ranged;
        public string ammoId;                // ranged 전용

        // Tool
        public string toolKind = "";         // "axe" | "pickaxe" | ""
        public int toolTier;                 // 1=석기, 2=철

        // Armor / Shield
        public int defense;
        public float speedMult = 1f;

        // Consumable
        public float healHp;
        public float healHunger;

        // Structure
        public float structHp;
        public bool blocking;
        public float structRadius = 0.45f;
    }

    public class RecipeDef
    {
        public string id;                    // 보통 outId와 동일
        public string outId;
        public int outCount = 1;
        public string station;               // null | "workbench" | "furnace" | "campfire"
        public Dictionary<string, int> cost;
        public string desc = "";
    }

    public class Drop
    {
        public string id;
        public float chance;                 // 0~1
        public int min = 1, max = 1;
        public Drop(string id, float chance, int min, int max)
        { this.id = id; this.chance = chance; this.min = min; this.max = max; }
    }

    public class MonsterDef
    {
        public string id;
        public string name;
        public float hp, speed, atk;
        public float attackRange = 0.85f;
        public float attackCooldown = 1.2f;
        public bool ranged;
        public float keepDistance;           // ranged 전용 (유지 거리)
        public float radius = 0.4f;
        public int minDay = 1;
        public Color color = Color.white;
        public bool zigzag;                  // 박쥐: 사인 지그재그
        public bool separation;              // 좀비: 무리 밀어내기
        public bool boss;
        public Drop[] drops = new Drop[0];
    }

    /// 정적 데이터베이스. 아이템/레시피/몬스터 테이블의 단일 출처.
    public static class DB
    {
        public static readonly Dictionary<string, ItemDef> Items = new Dictionary<string, ItemDef>();
        public static readonly List<RecipeDef> Recipes = new List<RecipeDef>();
        public static readonly Dictionary<string, MonsterDef> Monsters = new Dictionary<string, MonsterDef>();

        public static ItemDef Item(string id)
        {
            ItemDef d;
            return id != null && Items.TryGetValue(id, out d) ? d : null;
        }

        public static MonsterDef Monster(string id)
        {
            MonsterDef d;
            return Monsters.TryGetValue(id, out d) ? d : null;
        }

        /// 일차별 몬스터 스폰 가중치 (DESIGN.md §6.2)
        public static List<KeyValuePair<string, float>> SpawnWeights(int day)
        {
            var list = new List<KeyValuePair<string, float>>();
            list.Add(new KeyValuePair<string, float>("slime", Mathf.Max(1f, 10f - day)));
            if (day >= 2) list.Add(new KeyValuePair<string, float>("bat", 6f));
            if (day >= 3) list.Add(new KeyValuePair<string, float>("skeleton", 5f));
            if (day >= 4) list.Add(new KeyValuePair<string, float>("zombie", 4f));
            if (day >= 6) list.Add(new KeyValuePair<string, float>("archer", 3f));
            return list;
        }

        static Dictionary<string, int> C(params object[] kv)
        {
            var d = new Dictionary<string, int>();
            for (int i = 0; i < kv.Length; i += 2) d[(string)kv[i]] = (int)kv[i + 1];
            return d;
        }

        static void AddItem(ItemDef d) { Items[d.id] = d; }
        static void AddRecipe(RecipeDef r) { r.id = r.id ?? r.outId; Recipes.Add(r); }

        static Color Col(float r, float g, float b) { return new Color(r, g, b, 1f); }

        static DB()
        {
            // ────────────────── 자원 ──────────────────
            AddItem(new ItemDef { id = "wood",   name = "목재",   icon = "█", type = ItemType.Resource, color = Col(0.55f, 0.38f, 0.20f), desc = "나무를 베어 얻는다" });
            AddItem(new ItemDef { id = "stone",  name = "돌",     icon = "●", type = ItemType.Resource, color = Col(0.62f, 0.62f, 0.65f), desc = "돌무더기에서 캔다 (곡괭이)" });
            AddItem(new ItemDef { id = "iron",   name = "철광석", icon = "◆", type = ItemType.Resource, color = Col(0.78f, 0.55f, 0.40f), desc = "외곽 광맥에서 캔다" });
            AddItem(new ItemDef { id = "ingot",  name = "철괴",   icon = "▬", type = ItemType.Resource, color = Col(0.80f, 0.82f, 0.88f), desc = "화로에서 제련한 철" });
            AddItem(new ItemDef { id = "fiber",  name = "섬유",   icon = "≈", type = ItemType.Resource, color = Col(0.55f, 0.75f, 0.35f), desc = "덤불에서 얻는다" });
            AddItem(new ItemDef { id = "hide",   name = "가죽",   icon = "▪", type = ItemType.Resource, color = Col(0.65f, 0.45f, 0.28f), desc = "동물/박쥐가 떨군다" });
            AddItem(new ItemDef { id = "meat",   name = "생고기", icon = "▲", type = ItemType.Resource, color = Col(0.85f, 0.35f, 0.35f), desc = "구워야 먹을 수 있다" });
            AddItem(new ItemDef { id = "bone",   name = "뼈",     icon = "|",  type = ItemType.Resource, color = Col(0.92f, 0.90f, 0.82f), desc = "스켈레톤이 떨군다" });
            AddItem(new ItemDef { id = "arrow",  name = "화살",   icon = "»", type = ItemType.Resource, color = Col(0.85f, 0.80f, 0.55f), desc = "활의 탄약" });
            AddItem(new ItemDef { id = "boss_core", name = "보스 코어", icon = "★", type = ItemType.Resource, color = Col(0.85f, 0.30f, 0.90f), desc = "나이트로드의 심장" });

            // ────────────────── 소모품 ──────────────────
            AddItem(new ItemDef { id = "berry", name = "열매", icon = "•", type = ItemType.Consumable, color = Col(0.55f, 0.30f, 0.75f), healHunger = 10f, healHp = 2f, desc = "허기 +10" });
            AddItem(new ItemDef { id = "jelly", name = "젤리", icon = "●", type = ItemType.Consumable, color = Col(0.40f, 0.85f, 0.45f), healHunger = 8f, desc = "슬라임의 흔적. 허기 +8" });
            AddItem(new ItemDef { id = "rotten_meat", name = "썩은 고기", icon = "▼", type = ItemType.Consumable, color = Col(0.45f, 0.50f, 0.30f), healHunger = 10f, healHp = -5f, desc = "허기 +10, HP -5" });
            AddItem(new ItemDef { id = "cooked_meat", name = "구운고기", icon = "▲", type = ItemType.Consumable, color = Col(0.75f, 0.48f, 0.22f), healHunger = 40f, healHp = 15f, desc = "허기 +40, HP +15" });
            AddItem(new ItemDef { id = "bandage", name = "붕대", icon = "+", type = ItemType.Consumable, color = Col(0.95f, 0.95f, 0.95f), healHp = 30f, desc = "HP +30" });

            // ────────────────── 도구 ──────────────────
            AddItem(new ItemDef { id = "stone_axe",     name = "돌도끼",   icon = "Γ", type = ItemType.Tool, color = Col(0.70f, 0.70f, 0.72f), toolKind = "axe",     toolTier = 1, atk = 10f, range = 1.05f, arcDeg = 75f, cooldown = 0.5f,  desc = "벌목 3배속" });
            AddItem(new ItemDef { id = "stone_pickaxe", name = "돌곡괭이", icon = "Γ", type = ItemType.Tool, color = Col(0.60f, 0.60f, 0.66f), toolKind = "pickaxe", toolTier = 1, atk = 6f,  range = 1.05f, arcDeg = 70f, cooldown = 0.5f,  desc = "채석/광맥 채굴" });
            AddItem(new ItemDef { id = "iron_axe",      name = "철도끼",   icon = "Γ", type = ItemType.Tool, color = Col(0.85f, 0.87f, 0.92f), toolKind = "axe",     toolTier = 2, atk = 18f, range = 1.1f,  arcDeg = 80f, cooldown = 0.45f, desc = "벌목 5배속, 드롭 +1" });
            AddItem(new ItemDef { id = "iron_pickaxe",  name = "철곡괭이", icon = "Γ", type = ItemType.Tool, color = Col(0.80f, 0.83f, 0.90f), toolKind = "pickaxe", toolTier = 2, atk = 12f, range = 1.1f,  arcDeg = 75f, cooldown = 0.45f, desc = "채굴 2배속, 드롭 +1" });

            // ────────────────── 무기 ──────────────────
            AddItem(new ItemDef { id = "wood_club",   name = "나무몽둥이",   icon = "/", type = ItemType.Weapon, color = Col(0.60f, 0.42f, 0.22f), atk = 8f,  range = 1.05f, arcDeg = 80f,  knockback = 1.0f, cooldown = 0.45f, desc = "시작 무기" });
            AddItem(new ItemDef { id = "stone_sword", name = "돌검",         icon = "/", type = ItemType.Weapon, color = Col(0.72f, 0.72f, 0.76f), atk = 15f, range = 1.15f, arcDeg = 90f,  knockback = 1.1f, cooldown = 0.42f, desc = "든든한 한 자루" });
            AddItem(new ItemDef { id = "iron_sword",  name = "철검",         icon = "/", type = ItemType.Weapon, color = Col(0.88f, 0.90f, 0.96f), atk = 28f, range = 1.25f, arcDeg = 95f,  knockback = 1.6f, cooldown = 0.40f, desc = "넉백 강화" });
            AddItem(new ItemDef { id = "bow",         name = "활",           icon = ")", type = ItemType.Weapon, color = Col(0.55f, 0.40f, 0.25f), atk = 20f, cooldown = 0.55f, ranged = true, ammoId = "arrow", desc = "화살 소모" });
            AddItem(new ItemDef { id = "night_blade", name = "나이트블레이드", icon = "/", type = ItemType.Weapon, color = Col(0.75f, 0.35f, 0.95f), atk = 50f, range = 1.3f, arcDeg = 100f, knockback = 1.8f, cooldown = 0.38f, critBonus = 0.15f, desc = "어둠을 가르는 검" });

            // ────────────────── 방어구 ──────────────────
            AddItem(new ItemDef { id = "leather_armor", name = "가죽갑옷", icon = "▣", type = ItemType.Armor, color = Col(0.62f, 0.44f, 0.26f), defense = 5,  speedMult = 1.0f,  desc = "방어 +5" });
            AddItem(new ItemDef { id = "iron_armor",    name = "철갑옷",   icon = "▣", type = ItemType.Armor, color = Col(0.80f, 0.83f, 0.90f), defense = 12, speedMult = 0.92f, desc = "방어 +12, 속도 -8%" });
            AddItem(new ItemDef { id = "shield",        name = "방패",     icon = "◎", type = ItemType.Shield, color = Col(0.55f, 0.58f, 0.66f), desc = "우클릭 막기: 피해 60% 감소" });

            // ────────────────── 구조물 ──────────────────
            AddItem(new ItemDef { id = "wall",       name = "나무벽",     icon = "#", type = ItemType.Structure, color = Col(0.52f, 0.36f, 0.20f), structHp = 80f, blocking = true,  structRadius = 0.5f,  desc = "몬스터를 막는다" });
            AddItem(new ItemDef { id = "spike_trap", name = "뾰족 함정",  icon = "^", type = ItemType.Structure, color = Col(0.58f, 0.58f, 0.62f), structHp = 40f, blocking = false, structRadius = 0.5f,  desc = "밟은 적에게 피해" });
            AddItem(new ItemDef { id = "torch",      name = "횃불",       icon = "!", type = ItemType.Structure, color = Col(0.95f, 0.70f, 0.30f), structHp = 25f, blocking = false, structRadius = 0.25f, desc = "빛. 몬스터 감속" });
            AddItem(new ItemDef { id = "campfire",   name = "모닥불",     icon = "~", type = ItemType.Structure, color = Col(0.90f, 0.50f, 0.20f), structHp = 40f, blocking = false, structRadius = 0.4f,  desc = "요리 스테이션" });
            AddItem(new ItemDef { id = "workbench",  name = "작업대",     icon = "≡", type = ItemType.Structure, color = Col(0.70f, 0.52f, 0.30f), structHp = 60f, blocking = true,  structRadius = 0.5f,  desc = "제작 스테이션" });
            AddItem(new ItemDef { id = "furnace",    name = "화로",       icon = "田", type = ItemType.Structure, color = Col(0.50f, 0.50f, 0.54f), structHp = 80f, blocking = true,  structRadius = 0.5f,  desc = "제련 스테이션" });

            // ────────────────── 레시피 ──────────────────
            // 맨손 (스테이션 불필요)
            AddRecipe(new RecipeDef { outId = "stone_axe",     cost = C("wood", 5, "stone", 3) });
            AddRecipe(new RecipeDef { outId = "stone_pickaxe", cost = C("wood", 5, "stone", 3) });
            AddRecipe(new RecipeDef { outId = "wood_club",     cost = C("wood", 6) });
            AddRecipe(new RecipeDef { outId = "bandage",       cost = C("fiber", 3) });
            AddRecipe(new RecipeDef { outId = "torch",         cost = C("wood", 2, "fiber", 1) });
            AddRecipe(new RecipeDef { outId = "campfire",      cost = C("wood", 8) });
            AddRecipe(new RecipeDef { outId = "wall",          cost = C("wood", 4) });
            AddRecipe(new RecipeDef { outId = "workbench",     cost = C("wood", 20) });

            // 작업대
            AddRecipe(new RecipeDef { outId = "stone_sword",   cost = C("wood", 4, "stone", 6),           station = "workbench" });
            AddRecipe(new RecipeDef { outId = "bow",           cost = C("wood", 8, "fiber", 6),           station = "workbench" });
            AddRecipe(new RecipeDef { outId = "arrow", outCount = 10, cost = C("wood", 2, "stone", 1, "fiber", 1), station = "workbench" });
            AddRecipe(new RecipeDef { outId = "spike_trap",    cost = C("wood", 3, "stone", 2),           station = "workbench" });
            AddRecipe(new RecipeDef { outId = "leather_armor", cost = C("hide", 6, "fiber", 4),           station = "workbench" });
            AddRecipe(new RecipeDef { outId = "shield",        cost = C("wood", 6, "ingot", 2),           station = "workbench" });
            AddRecipe(new RecipeDef { outId = "furnace",       cost = C("stone", 20),                     station = "workbench" });

            // 화로
            AddRecipe(new RecipeDef { outId = "ingot",         cost = C("iron", 2),                       station = "furnace", desc = "제련" });
            AddRecipe(new RecipeDef { outId = "iron_axe",      cost = C("wood", 5, "ingot", 3),           station = "furnace" });
            AddRecipe(new RecipeDef { outId = "iron_pickaxe",  cost = C("wood", 5, "ingot", 3),           station = "furnace" });
            AddRecipe(new RecipeDef { outId = "iron_sword",    cost = C("wood", 4, "ingot", 5),           station = "furnace" });
            AddRecipe(new RecipeDef { outId = "iron_armor",    cost = C("ingot", 8, "hide", 2),           station = "furnace" });
            AddRecipe(new RecipeDef { outId = "night_blade",   cost = C("ingot", 8, "boss_core", 1),      station = "furnace" });

            // 모닥불
            AddRecipe(new RecipeDef { outId = "cooked_meat",   cost = C("meat", 1),                       station = "campfire", desc = "요리" });

            // ────────────────── 몬스터 ──────────────────
            Monsters["slime"] = new MonsterDef
            {
                id = "slime", name = "슬라임", hp = 20f, speed = 1.0f, atk = 8f,
                attackRange = 0.85f, attackCooldown = 1.3f, radius = 0.4f, minDay = 1,
                color = Col(0.35f, 0.80f, 0.40f),
                drops = new Drop[] { new Drop("jelly", 0.8f, 1, 2) }
            };
            Monsters["bat"] = new MonsterDef
            {
                id = "bat", name = "박쥐", hp = 14f, speed = 2.3f, atk = 6f,
                attackRange = 0.75f, attackCooldown = 1.0f, radius = 0.32f, minDay = 2,
                color = Col(0.45f, 0.35f, 0.60f), zigzag = true,
                drops = new Drop[] { new Drop("hide", 0.5f, 1, 1) }
            };
            Monsters["skeleton"] = new MonsterDef
            {
                id = "skeleton", name = "스켈레톤", hp = 40f, speed = 1.35f, atk = 14f,
                attackRange = 0.9f, attackCooldown = 1.2f, radius = 0.42f, minDay = 3,
                color = Col(0.85f, 0.85f, 0.80f),
                drops = new Drop[] { new Drop("bone", 0.7f, 1, 2), new Drop("stone", 0.4f, 1, 2) }
            };
            Monsters["zombie"] = new MonsterDef
            {
                id = "zombie", name = "좀비", hp = 70f, speed = 0.8f, atk = 20f,
                attackRange = 0.9f, attackCooldown = 1.4f, radius = 0.48f, minDay = 4,
                color = Col(0.45f, 0.60f, 0.35f), separation = true,
                drops = new Drop[] { new Drop("rotten_meat", 0.7f, 1, 2), new Drop("hide", 0.3f, 1, 1) }
            };
            Monsters["archer"] = new MonsterDef
            {
                id = "archer", name = "다크아처", hp = 30f, speed = 1.4f, atk = 12f,
                attackRange = 6f, attackCooldown = 1.6f, radius = 0.4f, minDay = 6,
                color = Col(0.35f, 0.30f, 0.42f), ranged = true, keepDistance = 5f,
                drops = new Drop[] { new Drop("arrow", 0.8f, 2, 4), new Drop("fiber", 0.5f, 1, 2) }
            };
            Monsters["night_lord"] = new MonsterDef
            {
                id = "night_lord", name = "나이트로드", hp = 300f, speed = 1.15f, atk = 30f,
                attackRange = 1.2f, attackCooldown = 1.5f, radius = 0.8f, minDay = 5,
                color = Col(0.55f, 0.15f, 0.65f), boss = true,
                drops = new Drop[] { new Drop("boss_core", 1f, 1, 1), new Drop("ingot", 1f, 2, 3), new Drop("hide", 1f, 2, 3) }
            };
        }
    }
}
