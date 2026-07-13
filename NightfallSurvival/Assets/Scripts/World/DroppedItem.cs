using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 바닥에 떨어진 아이템: 튀어나옴 → 둥실거림 → 자석 → 획득. 계약 §4.
    public class DroppedItem : MonoBehaviour
    {
        public static readonly List<DroppedItem> All = new List<DroppedItem>();

        public string ItemId;
        public int Count;

        Vector2 vel;               // 스폰 직후 튀는 속도
        float age;
        float bobPhase;
        SpriteRenderer backSR, iconSR;
        float baseY;               // 둥실거림 기준 y (로컬 오프셋용)

        const float NO_MAGNET_TIME = 0.4f;

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        public static void Spawn(string itemId, int count, Vector2 pos)
        {
            var go = new GameObject("drop_" + itemId);
            if (GameManager.I != null && GameManager.I.EntityRoot != null)
                go.transform.SetParent(GameManager.I.EntityRoot, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var d = go.AddComponent<DroppedItem>();
            d.Init(itemId, count);
        }

        void Init(string itemId, int count)
        {
            ItemId = itemId;
            Count = count;
            bobPhase = Random.value * 10f;
            float ang = Random.value * Mathf.PI * 2f;
            vel = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)) * Random.Range(1.2f, 2.4f);

            ItemDef def = DB.Item(itemId);
            Color c = def != null ? def.color : Color.white;

            // 밝은 백 사각(테두리 느낌) + 색 사각 (White 스프라이트 = 0.125u)
            backSR = SpriteFactory.NewSR(transform, SpriteFactory.White, Vector2.zero, 1f, 0,
                new Color(1f, 1f, 1f, 0.85f), "back");
            backSR.transform.localScale = new Vector3(3.36f, 3.36f, 1f);   // 0.42u
            iconSR = SpriteFactory.NewSR(transform, SpriteFactory.White, Vector2.zero, 1f, 1, c, "icon");
            iconSR.transform.localScale = new Vector3(2.8f, 2.8f, 1f);     // 0.35u
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;

            float dt = Time.deltaTime;
            age += dt;
            Vector2 pos = transform.position;

            // 스폰 직후 튀어나오는 연출 (감속)
            if (vel.sqrMagnitude > 0.001f)
            {
                pos += vel * dt;
                vel = vel * Mathf.Clamp01(1f - 6f * dt);
            }

            // 자석 + 획득
            var pc = PlayerController.I;
            if (pc != null && age >= NO_MAGNET_TIME)
            {
                Vector2 to = pc.Pos - pos;
                float dist = to.magnitude;
                if (dist < Config.PICKUP_RADIUS)
                {
                    if (Inventory.I != null) Inventory.I.Add(ItemId, Count);
                    Destroy(gameObject);
                    return;
                }
                if (dist < Config.MAGNET_RADIUS)
                    pos += to.normalized * (7f * (1f - dist / Config.MAGNET_RADIUS) + 1.5f) * dt;
            }

            transform.position = new Vector3(pos.x, pos.y, 0f);

            // 둥실거림(자식 로컬 y) + 정렬
            float bob = Mathf.Sin(Time.time * 3f + bobPhase) * 0.06f;
            if (iconSR != null) iconSR.transform.localPosition = new Vector3(0f, bob, 0f);
            if (backSR != null)
            {
                backSR.transform.localPosition = new Vector3(0f, bob, 0f);
                backSR.sortingOrder = SpriteFactory.SortOrder(pos.y, 0);
            }
            if (iconSR != null) iconSR.sortingOrder = SpriteFactory.SortOrder(pos.y, 1);
        }
    }
}
