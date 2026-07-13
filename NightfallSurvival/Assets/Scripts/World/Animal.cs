using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 야생 동물(토끼): 낮 배회, 피격 시 도주, 밤 자연 소멸. 계약 §4.
    public class Animal : MonoBehaviour
    {
        public static readonly List<Animal> All = new List<Animal>();

        public float Hp = 24f;
        public float Radius = 0.4f;
        public Vector2 Pos { get { return transform.position; } }

        Vector2 wanderDir;
        float wanderTimer;             // 다음 방향 전환까지
        float fleeTimer;               // 도주 남은 시간
        Vector2 fleeDir;
        bool despawning;
        float alpha = 1f;
        SpriteRenderer bodySR, earSR, dotSR;

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        public static Animal Spawn(Vector2 pos)
        {
            var go = new GameObject("animal");
            if (GameManager.I != null && GameManager.I.EntityRoot != null)
                go.transform.SetParent(GameManager.I.EntityRoot, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var a = go.AddComponent<Animal>();
            a.BuildVisual();
            return a;
        }

        void BuildVisual()
        {
            bodySR = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.92f, 0.90f, 0.86f), 22),
                Vector2.zero, 0.8f, 0, null, "body");
            earSR = SpriteFactory.NewSR(transform, SpriteFactory.Rect(new Color(0.92f, 0.90f, 0.86f), 5, 12),
                new Vector2(0.1f, 0.32f), 1f, 1, null, "ear");
            dotSR = SpriteFactory.NewSR(transform, SpriteFactory.Circle(new Color(0.55f, 0.40f, 0.30f), 6),
                new Vector2(-0.08f, 0.05f), 1f, 1, null, "dot");
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;

            float dt = Time.deltaTime;

            // 황혼/밤 → 페이드아웃 후 소멸 (드롭 없음)
            var cyc = DayNightCycle.I;
            if (!despawning && cyc != null && (cyc.Phase == Phase.Dusk || cyc.Phase == Phase.Night))
                despawning = true;
            if (despawning)
            {
                alpha -= dt * 1.2f;
                if (alpha <= 0f) { Destroy(gameObject); return; }
                ApplyAlpha();
            }

            // 이동: 도주 > 배회
            Vector2 pos = transform.position;
            if (fleeTimer > 0f)
            {
                fleeTimer -= dt;
                if (PlayerController.I != null)
                {
                    Vector2 away = pos - PlayerController.I.Pos;
                    if (away.sqrMagnitude > 0.0001f) fleeDir = away.normalized;
                }
                pos += fleeDir * 2.6f * dt;
            }
            else
            {
                wanderTimer -= dt;
                if (wanderTimer <= 0f)
                {
                    wanderTimer = Random.Range(1f, 2f);
                    // 절반 확률로 멈춤
                    if (Random.value < 0.5f) wanderDir = Vector2.zero;
                    else
                    {
                        float ang = Random.value * Mathf.PI * 2f;
                        wanderDir = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang));
                    }
                }
                pos += wanderDir * 1.2f * dt;
            }

            pos = WorldCollision.Resolve(pos, Radius);
            transform.position = new Vector3(pos.x, pos.y, 0f);

            // 정렬
            if (bodySR != null) bodySR.sortingOrder = SpriteFactory.SortOrder(pos.y, 0);
            if (earSR != null) earSR.sortingOrder = SpriteFactory.SortOrder(pos.y, 1);
            if (dotSR != null) dotSR.sortingOrder = SpriteFactory.SortOrder(pos.y, 1);
        }

        void ApplyAlpha()
        {
            float a = Mathf.Clamp01(alpha);
            if (bodySR != null) { var c = bodySR.color; bodySR.color = new Color(c.r, c.g, c.b, a); }
            if (earSR != null) { var c = earSR.color; earSR.color = new Color(c.r, c.g, c.b, a); }
            if (dotSR != null) { var c = dotSR.color; dotSR.color = new Color(c.r, c.g, c.b, a); }
        }

        public void TakeDamage(float dmg, Vector2 fromPos, float knockback, bool crit)
        {
            if (Hp <= 0f) return;
            Hp -= dmg;

            // 피드백 + 도주
            EffectsHost.FlashWhite(bodySR);
            EffectsHost.Burst(Pos, new Color(0.9f, 0.4f, 0.4f), 4, 2.2f, 0.35f, 0.09f);
            EffectsHost.PopupDamage(Pos, Mathf.Max(1, Mathf.RoundToInt(dmg)), crit);

            Vector2 away = Pos - fromPos;
            fleeDir = away.sqrMagnitude > 0.0001f ? away.normalized : Vector2.up;
            fleeTimer = 3f;

            Vector2 pos = WorldCollision.Resolve(Pos + fleeDir * 0.25f * knockback, Radius);
            transform.position = new Vector3(pos.x, pos.y, 0f);

            if (Hp <= 0f) Die();
        }

        void Die()
        {
            // 처치 드롭: 고기 2, 가죽 1
            DroppedItem.Spawn("meat", 1, Pos + new Vector2(-0.2f, 0.1f));
            DroppedItem.Spawn("meat", 1, Pos + new Vector2(0.2f, -0.1f));
            DroppedItem.Spawn("hide", 1, Pos + new Vector2(0f, 0.25f));
            EffectsHost.Burst(Pos, new Color(0.9f, 0.5f, 0.5f), 10, 2.8f, 0.45f, 0.11f);
            Destroy(gameObject);
        }
    }
}
