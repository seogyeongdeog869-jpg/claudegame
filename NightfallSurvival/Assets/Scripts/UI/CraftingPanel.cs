using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Nightfall
{
    /// 우측 제작 패널: 전체 레시피 스크롤 리스트 + 재료 상태 + 제작 버튼. 계약 §7.
    public class CraftingPanel : MonoBehaviour
    {
        class Row
        {
            public RecipeDef recipe;
            public Text costText;
            public Text buttonLabel;
            public Button button;
            public Image buttonBg;
        }

        readonly List<Row> rows = new List<Row>();
        Text stationText;
        float refreshTimer;
        bool open;

        const float ROW_H = 66f;

        public static CraftingPanel Create(Transform parent)
        {
            var rt = UIFactory.Rect(parent, "crafting");
            UIFactory.Set(rt, new Vector2(1f, 0f), new Vector2(1f, 1f), new Vector2(-400f, 80f), new Vector2(-8f, -80f));
            var panel = rt.gameObject.AddComponent<CraftingPanel>();
            panel.Build();
            rt.gameObject.SetActive(false);
            return panel;
        }

        void Awake()
        {
            GameEvents.OnInventoryChanged += OnInventoryChanged;
        }

        void OnDestroy()
        {
            GameEvents.OnInventoryChanged -= OnInventoryChanged;
        }

        void OnInventoryChanged()
        {
            if (open) Refresh();
        }

        void Build()
        {
            // 배경
            var bg = UIFactory.Box(transform, new Color(0.05f, 0.06f, 0.1f, 0.92f));
            UIFactory.Set(bg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            bg.raycastTarget = true;   // 패널 뒤 월드 클릭 차단

            // 제목 + 스테이션 상태
            var title = UIFactory.Label(transform, "제작", 24, TextAnchor.UpperLeft, new Color(1f, 0.9f, 0.6f));
            title.fontStyle = FontStyle.Bold;
            UIFactory.Set(title.rectTransform, new Vector2(0f, 1f), new Vector2(1f, 1f), new Vector2(14f, -40f), new Vector2(-14f, -8f));

            stationText = UIFactory.Label(transform, "", 13, TextAnchor.UpperLeft, new Color(0.7f, 0.75f, 0.8f));
            UIFactory.Set(stationText.rectTransform, new Vector2(0f, 1f), new Vector2(1f, 1f), new Vector2(14f, -64f), new Vector2(-14f, -42f));

            // 스크롤 영역
            var scrollRt = UIFactory.Rect(transform, "scroll");
            UIFactory.Set(scrollRt, Vector2.zero, Vector2.one, new Vector2(6f, 8f), new Vector2(-6f, -70f));
            var scroll = scrollRt.gameObject.AddComponent<ScrollRect>();
            scroll.horizontal = false;
            scroll.vertical = true;
            scroll.movementType = ScrollRect.MovementType.Clamped;
            scroll.scrollSensitivity = 30f;

            var viewportRt = UIFactory.Rect(scrollRt, "viewport");
            UIFactory.Set(viewportRt, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var vpImg = viewportRt.gameObject.AddComponent<Image>();
            vpImg.color = new Color(0f, 0f, 0f, 0.25f);
            vpImg.raycastTarget = true;   // 스크롤 드래그용
            viewportRt.gameObject.AddComponent<RectMask2D>();

            var contentRt = UIFactory.Rect(viewportRt, "content");
            contentRt.anchorMin = new Vector2(0f, 1f);
            contentRt.anchorMax = new Vector2(1f, 1f);
            contentRt.pivot = new Vector2(0.5f, 1f);
            contentRt.offsetMin = new Vector2(0f, 0f);
            contentRt.offsetMax = new Vector2(0f, 0f);
            contentRt.sizeDelta = new Vector2(0f, DB.Recipes.Count * ROW_H + 8f);

            scroll.viewport = viewportRt;
            scroll.content = contentRt;

            // 레시피 행
            for (int i = 0; i < DB.Recipes.Count; i++)
                BuildRow(contentRt, DB.Recipes[i], i);
        }

        void BuildRow(RectTransform content, RecipeDef r, int index)
        {
            ItemDef outDef = DB.Item(r.outId);
            if (outDef == null) return;

            var rowRt = UIFactory.Rect(content, "row_" + r.id);
            rowRt.anchorMin = new Vector2(0f, 1f);
            rowRt.anchorMax = new Vector2(1f, 1f);
            rowRt.pivot = new Vector2(0.5f, 1f);
            rowRt.offsetMin = new Vector2(4f, -(index + 1) * ROW_H + 2f);
            rowRt.offsetMax = new Vector2(-4f, -index * ROW_H - 2f);

            var rowBg = UIFactory.Box(rowRt, new Color(1f, 1f, 1f, 0.05f));
            UIFactory.Set(rowBg.rectTransform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            // 아이콘
            var icon = UIFactory.Label(rowRt, UIFactory.IconText(outDef), 24, TextAnchor.MiddleCenter, Color.white);
            UIFactory.Set(icon.rectTransform, new Vector2(0f, 0f), new Vector2(0f, 1f), new Vector2(4f, 0f), new Vector2(42f, 0f));

            // 이름 (+수량, 스테이션 태그)
            string nameStr = outDef.name + (r.outCount > 1 ? " x" + r.outCount : "");
            string station = Crafting.StationName(r.station);
            if (station.Length > 0) nameStr += "  <size=11><color=#8899aa>[" + station + "]</color></size>";
            var name = UIFactory.Label(rowRt, nameStr, 15, TextAnchor.UpperLeft, Color.white);
            UIFactory.Set(name.rectTransform, new Vector2(0f, 0f), new Vector2(1f, 1f), new Vector2(46f, 28f), new Vector2(-84f, -6f));

            // 재료 상태
            var cost = UIFactory.Label(rowRt, "", 12, TextAnchor.LowerLeft, Color.white);
            UIFactory.Set(cost.rectTransform, new Vector2(0f, 0f), new Vector2(1f, 1f), new Vector2(46f, 6f), new Vector2(-84f, -34f));

            // 제작 버튼
            var row = new Row();
            row.recipe = r;
            row.costText = cost;
            var btn = UIFactory.TextButton(rowRt, "제작", 14, new Color(0.25f, 0.45f, 0.25f), Color.white,
                () => { if (Crafting.Craft(row.recipe)) Refresh(); });
            UIFactory.Set((RectTransform)btn.transform, new Vector2(1f, 0.5f), new Vector2(1f, 0.5f), new Vector2(-78f, -16f), new Vector2(-6f, 16f));
            row.button = btn;
            row.buttonBg = btn.GetComponent<Image>();
            row.buttonLabel = btn.GetComponentInChildren<Text>();
            rows.Add(row);
        }

        public void SetOpen(bool o)
        {
            open = o;
            gameObject.SetActive(o);
            if (o) Refresh();
        }

        void Update()
        {
            if (!open) return;
            // 스테이션 근접 변화 반영 (0.5s 주기)
            refreshTimer += Time.deltaTime;
            if (refreshTimer >= 0.5f)
            {
                refreshTimer = 0f;
                Refresh();
            }
        }

        public void Refresh()
        {
            var inv = Inventory.I;
            if (inv == null) return;

            // 근처 스테이션 표기
            if (stationText != null)
            {
                var near = new List<string>();
                if (Crafting.NearStation("workbench")) near.Add("작업대");
                if (Crafting.NearStation("furnace")) near.Add("화로");
                if (Crafting.NearStation("campfire")) near.Add("모닥불");
                stationText.text = near.Count > 0 ? "근처 스테이션: " + string.Join(", ", near.ToArray()) : "근처 스테이션: 없음";
            }

            for (int i = 0; i < rows.Count; i++)
            {
                var row = rows[i];
                if (row.costText != null) row.costText.text = CostString(row.recipe, inv);

                bool can = Crafting.CanCraft(row.recipe);
                if (row.button != null) row.button.interactable = can;
                if (row.buttonBg != null)
                    row.buttonBg.color = can ? new Color(0.25f, 0.5f, 0.25f) : new Color(0.2f, 0.2f, 0.24f);
                if (row.buttonLabel != null)
                {
                    string reason = Crafting.MissingReason(row.recipe);
                    row.buttonLabel.text = reason == null ? "제작"
                        : (reason == "재료 부족" ? "재료" : Crafting.StationName(row.recipe.station));
                    row.buttonLabel.fontSize = reason == null ? 14 : 12;
                }
            }
        }

        static string CostString(RecipeDef r, Inventory inv)
        {
            var sb = new System.Text.StringBuilder();
            bool first = true;
            foreach (var kv in r.cost)
            {
                ItemDef d = DB.Item(kv.Key);
                if (d == null) continue;
                if (!first) sb.Append("   ");
                first = false;
                int have = inv.Count(kv.Key);
                bool enough = have >= kv.Value;
                sb.Append(enough ? "<color=#ffffff>" : "<color=#ff6666>");
                sb.Append(d.name).Append(" ").Append(have).Append("/").Append(kv.Value);   // 보유/필요
                sb.Append("</color>");
            }
            return sb.ToString();
        }
    }
}
