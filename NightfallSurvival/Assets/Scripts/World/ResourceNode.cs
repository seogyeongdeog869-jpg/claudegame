using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 채집 노드: tree / rock / ore / bush. 계약 §4.
    public class ResourceNode : MonoBehaviour
    {
        public static readonly List<ResourceNode> All = new List<ResourceNode>();

        public string Kind;            // "tree" | "rock" | "ore" | "bush"
        public int Hp, MaxHp;
        public float Radius;
        public bool Solid;             // bush만 false
        public Vector2 Pos { get { return transform.position; } }

        SpriteRenderer mainSR;         // 대표 SR (플래시/파괴 연출용)
        readonly List<SpriteRenderer> srs = new List<SpriteRenderer>();
        Vector3 baseScale = Vector3.one;
        Coroutine punchCo;

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        public static ResourceNode Spawn(string kind, Vector2 pos)
        {
            var go = new GameObject("node_" + kind);
            if (GameManager.I != null && GameManager.I.WorldRoot != null)
                go.transform.SetParent(GameManager.I.WorldRoot, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var n = go.AddComponent<ResourceNode>();
            n.Init(kind);
            return n;
        }

        void Init(string kind)
        {
            Kind = kind;
            if (kind == "tree") { MaxHp = 5; Radius = 0.5f; Solid = true; }
            else if (kind == "rock") { MaxHp = 4; Radius = 0.5f; Solid = true; }
            else if (kind == "ore") { MaxHp = 6; Radius = 0.55f; Solid = true; }
            else { MaxHp = 2; Radius = 0.3f; Solid = false; } // bush
            Hp = MaxHp;
            BuildVisual();
        }

        void BuildVisual()
        {
            int seed = (int)(Pos.x * 131f + Pos.y * 17f);
            if (Kind == "tree")
            {
                // 줄기 + 수관 (수관은 위쪽, 몸통보다 앞순서 위 오프셋)
                var trunk = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.45f, 0.30f, 0.16f), 10, 24),
                    new Vector2(0f, 0.1f), 1f, 0, null, "trunk");
                var canopy = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.22f, 0.50f, 0.24f), 40),
                    new Vector2(0f, 0.75f), 1f, 1, null, "canopy");
                var canopy2 = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.28f, 0.58f, 0.28f), 28),
                    new Vector2(-0.18f, 0.95f), 1f, 2, null, "canopy2");
                mainSR = canopy;
                srs.Add(trunk); srs.Add(canopy); srs.Add(canopy2);
            }
            else if (Kind == "rock")
            {
                var body = SpriteFactory.NewSR(transform, SpriteFactory.Blob(new Color(0.55f, 0.55f, 0.58f), seed, 34),
                    Vector2.zero, 1f, 0, null, "body");
                mainSR = body;
                srs.Add(body);
            }
            else if (Kind == "ore")
            {
                var body = SpriteFactory.NewSR(transform, SpriteFactory.Blob(new Color(0.45f, 0.44f, 0.48f), seed, 36),
                    Vector2.zero, 1f, 0, null, "body");
                var dot1 = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.85f, 0.55f, 0.30f), 8),
                    new Vector2(-0.12f, 0.08f), 1f, 1, null, "dot1");
                var dot2 = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.85f, 0.55f, 0.30f), 6),
                    new Vector2(0.14f, -0.1f), 1f, 1, null, "dot2");
                mainSR = body;
                srs.Add(body); srs.Add(dot1); srs.Add(dot2);
            }
            else // bush
            {
                var body = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.16f, 0.40f, 0.18f), 24),
                    Vector2.zero, 0.85f, 0, null, "body");
                var berry = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.55f, 0.30f, 0.75f), 6),
                    new Vector2(0.1f, 0.1f), 1f, 1, null, "berry");
                mainSR = body;
                srs.Add(body); srs.Add(berry);
            }

            baseScale = transform.localScale;
            UpdateSort();
        }

        void UpdateSort()
        {
            // 정적 노드 — 1회 설정으로 충분
            for (int i = 0; i < srs.Count; i++)
                if (srs[i] != null) srs[i].sortingOrder = SpriteFactory.SortOrder(Pos.y, i);
        }

        // 도구별 노드 데미지 (계약 §4 표)
        int DamageFor(ItemDef tool)
        {
            string kind = tool != null ? tool.toolKind : "";
            int tier = tool != null ? tool.toolTier : 0;
            if (Kind == "tree")
            {
                if (kind == "axe") return tier >= 2 ? 5 : 3;
                return 1;
            }
            if (Kind == "rock")
            {
                // 곡괭이가 빠르지만, 초반 데드락 방지를 위해 맨손/무기로도 천천히 캘 수 있다
                if (kind == "pickaxe") return tier >= 2 ? 3 : 2;
                return 1;
            }
            if (Kind == "ore")
            {
                if (kind == "pickaxe") return tier >= 2 ? 2 : 1;
                return 0;
            }
            return 1; // bush: 아무거나 1
        }

        /// 채집 타격. tool은 null 가능(맨손).
        public void Hit(ItemDef tool)
        {
            if (Hp <= 0) return;

            int dmg = DamageFor(tool);
            if (dmg <= 0)
            {
                GameEvents.Notify("곡괭이가 필요하다!");
                return;
            }

            Hp -= dmg;

            // 타격 피드백: 파편 + 흔들림(스케일 펀치)
            Color chip = Kind == "tree" ? new Color(0.45f, 0.30f, 0.16f)
                       : Kind == "bush" ? new Color(0.25f, 0.50f, 0.25f)
                       : new Color(0.6f, 0.6f, 0.62f);
            EffectsHost.Burst(Pos, chip, 5, 2.2f, 0.4f, 0.1f);
            if (punchCo != null) StopCoroutine(punchCo);
            punchCo = StartCoroutine(CoPunch());

            if (Hp <= 0) Break(tool);
        }

        IEnumerator CoPunch()
        {
            transform.localScale = new Vector3(baseScale.x * 1.12f, baseScale.y * 0.92f, 1f);
            float e = 0f;
            while (e < 0.1f) { e += Time.deltaTime; yield return null; }
            transform.localScale = baseScale;
            punchCo = null;
        }

        // 파괴: 드롭 산포 (tier2 도구로 파괴 시 +1)
        void Break(ItemDef tool)
        {
            int bonus = 0;
            string kind = tool != null ? tool.toolKind : "";
            int tier = tool != null ? tool.toolTier : 0;
            if (tier >= 2 && ((Kind == "tree" && kind == "axe") || ((Kind == "rock" || Kind == "ore") && kind == "pickaxe")))
                bonus = 1;

            if (Kind == "tree") Scatter("wood", Random.Range(3, 6) + bonus);
            else if (Kind == "rock") Scatter("stone", Random.Range(2, 5) + bonus);
            else if (Kind == "ore") Scatter("iron", Random.Range(1, 3) + bonus);
            else { Scatter("fiber", 2); Scatter("berry", 1); }

            Color chip = Kind == "tree" ? new Color(0.35f, 0.55f, 0.28f) : new Color(0.6f, 0.6f, 0.62f);
            EffectsHost.Burst(Pos, chip, 12, 3f, 0.5f, 0.13f);
            Destroy(gameObject);
        }

        void Scatter(string itemId, int count)
        {
            for (int i = 0; i < count; i++)
            {
                float ang = Random.value * Mathf.PI * 2f;
                float r = Random.Range(0.3f, 0.6f);
                DroppedItem.Spawn(itemId, 1, Pos + new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)) * r);
            }
        }
    }
}
