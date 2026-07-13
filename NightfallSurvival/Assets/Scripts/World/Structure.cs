using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 설치형 구조물: 벽/함정/횃불/모닥불/작업대/화로. 계약 §6.
    public class Structure : MonoBehaviour
    {
        public static readonly List<Structure> All = new List<Structure>();

        public string Id;
        public ItemDef Def;
        public float Hp, MaxHp;
        public bool Blocking;
        public float Radius;
        public Vector2 Pos { get { return transform.position; } }

        SpriteRenderer mainSR;
        SpriteRenderer glowSR;         // torch/campfire 전용
        float glowPhase;
        float spikeTick;               // spike_trap 틱 타이머

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        public static Structure Place(string id, Vector2 pos)
        {
            ItemDef def = DB.Item(id);
            if (def == null) return null;
            var go = new GameObject("struct_" + id);
            if (GameManager.I != null && GameManager.I.WorldRoot != null)
                go.transform.SetParent(GameManager.I.WorldRoot, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var s = go.AddComponent<Structure>();
            s.Init(def);
            return s;
        }

        void Init(ItemDef def)
        {
            Def = def;
            Id = def.id;
            MaxHp = def.structHp;
            Hp = MaxHp;
            Blocking = def.blocking;
            Radius = def.structRadius;
            glowPhase = Random.value * 10f;
            BuildVisual();
        }

        void BuildVisual()
        {
            float y = Pos.y;
            if (Id == "wall")
            {
                var back = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.38f, 0.26f, 0.14f), 32, 32),
                    Vector2.zero, 0.98f, SpriteFactory.SortOrder(y, 0), null, "back");
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.52f, 0.36f, 0.20f), 32, 32),
                    Vector2.zero, 0.86f, SpriteFactory.SortOrder(y, 1), null, "body");
            }
            else if (Id == "workbench")
            {
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.58f, 0.42f, 0.24f), 32, 24),
                    new Vector2(0f, -0.05f), 1f, SpriteFactory.SortOrder(y, 0), null, "body");
                SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.72f, 0.55f, 0.32f), 34, 8),
                    new Vector2(0f, 0.32f), 1f, SpriteFactory.SortOrder(y, 1), null, "top");
            }
            else if (Id == "furnace")
            {
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.45f, 0.45f, 0.49f), 30, 32),
                    Vector2.zero, 1f, SpriteFactory.SortOrder(y, 0), null, "body");
                SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.95f, 0.55f, 0.15f), 12),
                    new Vector2(0f, -0.18f), 1f, SpriteFactory.SortOrder(y, 1), null, "mouth");
            }
            else if (Id == "spike_trap")
            {
                // 바닥 함정 (sort 오프셋 -400: 엔티티 아래 깔림)
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.30f, 0.30f, 0.33f), 30, 30),
                    Vector2.zero, 1f, SpriteFactory.SortOrder(y, -400), null, "base");
                var spikeColor = new Color(0.68f, 0.68f, 0.72f);
                SpriteFactory.NewSR(transform, SpriteFactory.Triangle(spikeColor, 10),
                    new Vector2(-0.22f, 0f), 1f, SpriteFactory.SortOrder(y, -399), null, "s1");
                SpriteFactory.NewSR(transform, SpriteFactory.Triangle(spikeColor, 10),
                    new Vector2(0f, 0.06f), 1f, SpriteFactory.SortOrder(y, -399), null, "s2");
                SpriteFactory.NewSR(transform, SpriteFactory.Triangle(spikeColor, 10),
                    new Vector2(0.22f, 0f), 1f, SpriteFactory.SortOrder(y, -399), null, "s3");
            }
            else if (Id == "torch")
            {
                glowSR = SpriteFactory.NewSR(transform, SpriteFactory.Soft(new Color(1f, 0.72f, 0.30f, 0.35f)),
                    Vector2.zero, 3.5f, SpriteFactory.SortOrder(y, -450), null, "glow");
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.48f, 0.34f, 0.18f), 4, 18),
                    Vector2.zero, 1f, SpriteFactory.SortOrder(y, 0), null, "stick");
                SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(1f, 0.72f, 0.25f), 10),
                    new Vector2(0f, 0.32f), 1f, SpriteFactory.SortOrder(y, 1), null, "flame");
            }
            else if (Id == "campfire")
            {
                glowSR = SpriteFactory.NewSR(transform, SpriteFactory.Soft(new Color(1f, 0.62f, 0.22f, 0.4f)),
                    Vector2.zero, 4f, SpriteFactory.SortOrder(y, -450), null, "glow");
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.42f, 0.29f, 0.15f), 26, 7),
                    new Vector2(0f, -0.12f), 1f, SpriteFactory.SortOrder(y, 0), null, "log1");
                var log2 = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.48f, 0.33f, 0.18f), 26, 7),
                    new Vector2(0f, -0.12f), 1f, SpriteFactory.SortOrder(y, 1), null, "log2");
                log2.transform.localRotation = Quaternion.Euler(0f, 0f, 60f);
                SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(1f, 0.78f, 0.25f), 14),
                    new Vector2(0f, 0.08f), 1f, SpriteFactory.SortOrder(y, 2), null, "flame");
            }
            else
            {
                mainSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(Def.color, 30, 30),
                    Vector2.zero, 1f, SpriteFactory.SortOrder(y, 0), null, "body");
            }
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;

            // 횃불/모닥불 글로우 플리커
            if (glowSR != null)
            {
                float a = (Id == "campfire" ? 0.4f : 0.35f) * (0.8f + 0.2f * Mathf.Sin(Time.time * 6f + glowPhase));
                var c = glowSR.color;
                glowSR.color = new Color(c.r, c.g, c.b, a);
            }

            // 뾰족 함정: 0.5초 틱 광역 피해 + 내구도 소모
            if (Id == "spike_trap")
            {
                spikeTick += Time.deltaTime;
                if (spikeTick >= 0.5f)
                {
                    spikeTick = 0f;
                    bool hitAny = false;
                    for (int i = Monster.All.Count - 1; i >= 0; i--)
                    {
                        var m = Monster.All[i];
                        if (m == null) continue;
                        if ((m.Pos - Pos).magnitude < 0.55f)
                        {
                            m.TakeDamage(6f, Pos, 0.2f, false);
                            hitAny = true;
                        }
                    }
                    if (hitAny)
                    {
                        Hp -= 2f;   // 내구도
                        if (Hp <= 0f) BreakSilent();
                    }
                }
            }
        }

        /// torch/campfire가 TORCH_SLOW_RADIUS 내면 TORCH_SLOW_MULT, 아니면 1.
        public static float SlowMultAt(Vector2 pos)
        {
            float sq = Config.TORCH_SLOW_RADIUS * Config.TORCH_SLOW_RADIUS;
            for (int i = 0; i < All.Count; i++)
            {
                var s = All[i];
                if (s == null || s.Hp <= 0f) continue;
                if (s.Id != "torch" && s.Id != "campfire") continue;
                if ((s.Pos - pos).sqrMagnitude < sq) return Config.TORCH_SLOW_MULT;
            }
            return 1f;
        }

        public void TakeDamage(float d, Vector2 fromPos)
        {
            if (Hp <= 0f) return;
            Hp -= d;
            EffectsHost.FlashWhite(mainSR);
            EffectsHost.Burst(Pos, new Color(0.6f, 0.45f, 0.3f), 4, 2f, 0.35f, 0.09f);
            if (Hp <= 0f)
            {
                GameEvents.Notify((Def != null ? Def.name : Id) + " 파괴됨!");
                EffectsHost.Burst(Pos, new Color(0.6f, 0.45f, 0.3f), 12, 3f, 0.5f, 0.12f);
                Destroy(gameObject);
            }
        }

        // 내구도 소진 등 조용한 파괴 (토스트 없음)
        void BreakSilent()
        {
            EffectsHost.Burst(Pos, new Color(0.55f, 0.55f, 0.6f), 8, 2.5f, 0.4f, 0.1f);
            Destroy(gameObject);
        }
    }
}
