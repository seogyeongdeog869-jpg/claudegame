using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 발사체: 플레이어 화살 / 아처 화살. 직선 비행, 수명 1.8s. 계약 §5.
    public class Projectile : MonoBehaviour
    {
        public static readonly List<Projectile> All = new List<Projectile>();

        Vector2 dir;
        float speed, damage;
        bool fromPlayer;
        float life = 1.8f;
        SpriteRenderer sr;
        Color color;

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        public static Projectile Fire(Vector2 pos, Vector2 dir, float speed, float damage, bool fromPlayer, Color color)
        {
            var go = new GameObject(fromPlayer ? "arrow" : "shot");
            if (GameManager.I != null && GameManager.I.EntityRoot != null)
                go.transform.SetParent(GameManager.I.EntityRoot, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var p = go.AddComponent<Projectile>();
            p.Init(dir, speed, damage, fromPlayer, color);
            return p;
        }

        void Init(Vector2 dir, float speed, float damage, bool fromPlayer, Color color)
        {
            this.dir = dir.sqrMagnitude > 0.0001f ? dir.normalized : Vector2.right;
            this.speed = speed;
            this.damage = damage;
            this.fromPlayer = fromPlayer;
            this.color = color;

            // 가늘고 긴 사각, 진행 방향으로 회전
            sr = SpriteFactory.NewSR(transform, SpriteFactory.White, Vector2.zero, 1f, 20, color, "body");
            sr.transform.localScale = new Vector3(0.5f / 0.125f, 0.08f / 0.125f, 1f);
            float ang = Mathf.Atan2(this.dir.y, this.dir.x) * Mathf.Rad2Deg;
            transform.rotation = Quaternion.Euler(0f, 0f, ang);
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;

            float dt = Time.deltaTime;
            life -= dt;
            if (life <= 0f) { Destroy(gameObject); return; }

            Vector2 pos = (Vector2)transform.position + dir * speed * dt;
            transform.position = new Vector3(pos.x, pos.y, 0f);
            if (sr != null) sr.sortingOrder = SpriteFactory.SortOrder(pos.y, 20);

            // 월드 밖 소멸
            if (Mathf.Abs(pos.x) > Config.WORLD_W * 0.5f + 1f || Mathf.Abs(pos.y) > Config.WORLD_H * 0.5f + 1f)
            {
                Destroy(gameObject);
                return;
            }

            // Blocking 구조물에 막힘 (구조물 피해 없음)
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s == null || !s.Blocking || s.Hp <= 0f) continue;
                if ((s.Pos - pos).magnitude < s.Radius + 0.1f) { Hit(pos); return; }
            }

            if (fromPlayer)
            {
                // 몬스터
                for (int i = Monster.All.Count - 1; i >= 0; i--)
                {
                    var m = Monster.All[i];
                    if (m == null) continue;
                    if ((m.Pos - pos).magnitude < 0.35f + m.Radius)
                    {
                        m.TakeDamage(damage, pos, 0.8f, false);
                        Hit(pos);
                        return;
                    }
                }
                // 동물
                for (int i = Animal.All.Count - 1; i >= 0; i--)
                {
                    var a = Animal.All[i];
                    if (a == null) continue;
                    if ((a.Pos - pos).magnitude < 0.35f + a.Radius)
                    {
                        a.TakeDamage(damage, pos, 0.8f, false);
                        Hit(pos);
                        return;
                    }
                }
            }
            else
            {
                var pc = PlayerController.I;
                var stats = PlayerStats.I;
                if (pc != null && stats != null && !stats.Dead && (pc.Pos - pos).magnitude < 0.45f)
                {
                    stats.TakeDamage(damage, pos);
                    Hit(pos);
                    return;
                }
            }
        }

        void Hit(Vector2 pos)
        {
            EffectsHost.Burst(pos, color, 5, 2.4f, 0.3f, 0.08f);
            Destroy(gameObject);
        }
    }
}
