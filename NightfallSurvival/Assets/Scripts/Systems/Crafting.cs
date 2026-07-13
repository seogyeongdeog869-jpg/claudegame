using UnityEngine;

namespace Nightfall
{
    /// 제작 판정/실행. 계약 §6.
    public static class Crafting
    {
        /// station이 null이면 항상 true. 아니면 해당 구조물이 STATION_RANGE 내에 있어야 한다.
        public static bool NearStation(string station)
        {
            if (string.IsNullOrEmpty(station)) return true;
            if (PlayerController.I == null) return false;
            Vector2 p = PlayerController.I.Pos;
            float sq = Config.STATION_RANGE * Config.STATION_RANGE;
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s == null || s.Hp <= 0f || s.Id != station) continue;
                if ((s.Pos - p).sqrMagnitude <= sq) return true;
            }
            return false;
        }

        public static bool CanCraft(RecipeDef r)
        {
            if (r == null || Inventory.I == null) return false;
            return Inventory.I.Has(r.cost) && NearStation(r.station);
        }

        /// 제작 불가 사유. 제작 가능하면 null. (스테이션 미충족 우선)
        public static string MissingReason(RecipeDef r)
        {
            if (r == null || Inventory.I == null) return "오류";
            if (!NearStation(r.station)) return StationName(r.station) + " 근처에서만";
            if (!Inventory.I.Has(r.cost)) return "재료 부족";
            return null;
        }

        public static string StationName(string station)
        {
            if (station == "workbench") return "작업대";
            if (station == "furnace") return "화로";
            if (station == "campfire") return "모닥불";
            return "";
        }

        public static bool Craft(RecipeDef r)
        {
            if (!CanCraft(r)) return false;
            if (!Inventory.I.ConsumeCost(r.cost)) return false;

            Inventory.I.Add(r.outId, r.outCount);
            ItemDef outDef = DB.Item(r.outId);
            GameEvents.Notify("제작: " + (outDef != null ? outDef.name : r.outId)
                + (r.outCount > 1 ? " x" + r.outCount : ""));
            if (PlayerController.I != null)
                EffectsHost.Burst(PlayerController.I.Pos, new Color(1f, 0.9f, 0.5f), 8, 2.6f, 0.45f, 0.1f);
            return true;
        }
    }
}
