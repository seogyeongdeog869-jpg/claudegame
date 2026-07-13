using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 몬스터: 추적/공격/원거리 카이팅/벽 부수기/보스 패턴. 계약 §5.
    public class Monster : MonoBehaviour
    {
        public static readonly List<Monster> All = new List<Monster>();

        public MonsterDef Def;
        public float Hp, MaxHp, Atk;
        public float Radius { get { return Def != null ? Def.radius : 0.4f; } }
        public Vector2 Pos { get { return transform.position; } }

        // AI 상태
        float hurtTimer;               // 피격 경직
        float windupTimer;             // 공격 예비 동작 남은 시간
        bool winding;
        float cooldownTimer;           // 공격 쿨다운
        float stuckTime;               // 제자리 누적 (벽 부수기 판정)
        Structure wallTarget;          // 부술 벽
        bool fleeing;                  // 새벽 도주
        float fleeElapsed;
        float alpha = 1f;
        bool enraged;                  // 보스 격노
        float summonTimer;             // 보스 소환 주기
        float zigPhase;
        int spawnDay = 1;
        Vector2 lastPos;

        SpriteRenderer bodySR;
        readonly List<SpriteRenderer> partSRs = new List<SpriteRenderer>();
        Transform hpBarRoot;
        Transform hpFill;
        SpriteRenderer hpFillSR, hpBackSR;
        Vector3 baseBodyScale = Vector3.one;

        void Awake() { All.Add(this); }
        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        /// 일차 스케일 적용 스폰 (계약 §5)
        public static Monster Spawn(string defId, Vector2 pos, int day)
        {
            MonsterDef def = DB.Monster(defId);
            if (def == null) return null;
            var go = new GameObject("mon_" + defId);
            if (GameManager.I != null && GameManager.I.EntityRoot != null)
                go.transform.SetParent(GameManager.I.EntityRoot, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            var m = go.AddComponent<Monster>();
            m.Init(def, day);
            return m;
        }

        void Init(MonsterDef def, int day)
        {
            Def = def;
            spawnDay = day;
            MaxHp = def.hp * (1f + day * Config.HP_MULT_PER_DAY);
            Hp = MaxHp;
            Atk = def.atk * (1f + day * Config.ATK_MULT_PER_DAY);
            summonTimer = 8f;
            zigPhase = Random.value * 10f;
            lastPos = Pos;
            BuildVisual();
        }

        void BuildVisual()
        {
            int px = Mathf.Max(16, Mathf.RoundToInt(Radius * 2f * Config.PPU));
            bodySR = SpriteFactory.NewSR(transform, SpriteFactory.Circle(Def.color, px), Vector2.zero, 1f, 0, null, "body");
            baseBodyScale = bodySR.transform.localScale;
            partSRs.Add(bodySR);

            // 눈 2개
            float ey = Radius * 0.25f;
            var eyeL = SpriteFactory.NewSR(transform, SpriteFactory.Circle(Color.white, 6),
                new Vector2(-Radius * 0.3f, ey), 1f, 1, null, "eyeL");
            var eyeR = SpriteFactory.NewSR(transform, SpriteFactory.Circle(Color.white, 6),
                new Vector2(Radius * 0.3f, ey), 1f, 1, null, "eyeR");
            partSRs.Add(eyeL); partSRs.Add(eyeR);

            if (Def.boss)
            {
                var ring = SpriteFactory.NewSR(transform, SpriteFactory.Ring(new Color(0.9f, 0.4f, 1f, 0.8f), 64, 3),
                    Vector2.zero, Radius * 2.6f, -1, null, "ring");
                partSRs.Add(ring);
            }

            // HP바: 배경 + fill (좌측 기준 스케일)
            var barGo = new GameObject("hpbar");
            barGo.transform.SetParent(transform, false);
            barGo.transform.localPosition = new Vector3(0f, Radius + 0.35f, 0f);
            hpBarRoot = barGo.transform;
            hpBackSR = SpriteFactory.NewSR(hpBarRoot, SpriteFactory.White, Vector2.zero, 1f, 2,
                new Color(0f, 0f, 0f, 0.7f), "back");
            hpBackSR.transform.localScale = new Vector3(0.7f / 0.125f, 0.1f / 0.125f, 1f);
            var fillGo = new GameObject("fillRoot");
            fillGo.transform.SetParent(hpBarRoot, false);
            fillGo.transform.localPosition = new Vector3(-0.35f, 0f, 0f);   // 좌측 끝 기준점
            hpFill = fillGo.transform;
            hpFillSR = SpriteFactory.NewSR(hpFill, SpriteFactory.White, new Vector2(0.35f, 0f), 1f, 3,
                new Color(0.9f, 0.25f, 0.25f), "fill");
            hpFillSR.transform.localScale = new Vector3(0.66f / 0.125f, 0.07f / 0.125f, 1f);
            hpBarRoot.gameObject.SetActive(false);   // 풀피 숨김
        }

        void UpdateHpBar()
        {
            if (hpBarRoot == null) return;
            bool show = Hp < MaxHp && Hp > 0f;
            if (hpBarRoot.gameObject.activeSelf != show) hpBarRoot.gameObject.SetActive(show);
            if (show && hpFill != null)
            {
                float r = Mathf.Clamp01(Hp / MaxHp);
                hpFill.localScale = new Vector3(r, 1f, 1f);
            }
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;
            if (Def == null) return;

            float dt = Time.deltaTime;
            UpdateSort();

            // ── 새벽/낮: 도주 모드 (드롭 없이 소멸) ──
            var cyc = DayNightCycle.I;
            if (!fleeing && cyc != null && (cyc.Phase == Phase.Dawn || cyc.Phase == Phase.Day))
            {
                fleeing = true;
                fleeElapsed = 0f;
            }
            if (fleeing)
            {
                fleeElapsed += dt;
                alpha = Mathf.Clamp01(1f - fleeElapsed / 2f);
                ApplyAlpha();
                Vector2 fp = Pos + FleeDir() * Def.speed * 1.4f * dt;
                transform.position = new Vector3(fp.x, fp.y, 0f);
                if (fleeElapsed >= 2f) Destroy(gameObject);
                return;
            }

            if (hurtTimer > 0f) { hurtTimer -= dt; return; }   // 경직
            if (cooldownTimer > 0f) cooldownTimer -= dt;

            var pc = PlayerController.I;
            var stats = PlayerStats.I;
            if (pc == null || stats == null || stats.Dead) return;

            // ── 보스: 소환 + 격노 ──
            if (Def.boss)
            {
                summonTimer -= dt;
                if (summonTimer <= 0f)
                {
                    summonTimer = 8f;
                    for (int i = 0; i < 2; i++)
                    {
                        float a = Random.value * Mathf.PI * 2f;
                        Monster.Spawn("slime", Pos + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * 1.2f, spawnDay);
                    }
                    EffectsHost.Burst(Pos, new Color(0.7f, 0.3f, 0.9f), 10, 3f, 0.5f, 0.12f);
                }
                if (!enraged && Hp < MaxHp * 0.5f)
                {
                    enraged = true;
                    Atk *= 1.25f;
                    if (bodySR != null) bodySR.color = new Color(0.85f, 0.2f, 0.45f);
                    GameEvents.Notify("나이트로드가 격노했다!");
                }
            }

            // ── 타겟 결정: 벽 타겟 유효하면 벽, 아니면 플레이어 ──
            if (wallTarget != null && (wallTarget.Hp <= 0f || (wallTarget.Pos - Pos).magnitude > 2.2f))
                wallTarget = null;
            bool onWall = wallTarget != null;
            Vector2 targetPos = onWall ? wallTarget.Pos : pc.Pos;
            float targetRadius = onWall ? wallTarget.Radius : 0.4f;
            float dist = (targetPos - Pos).magnitude;
            float atkRange = Def.attackRange + targetRadius;

            // ── 공격 예비/실행 ──
            if (winding)
            {
                windupTimer -= dt;
                if (windupTimer <= 0f)
                {
                    winding = false;
                    if (bodySR != null) bodySR.transform.localScale = baseBodyScale;
                    DoAttack(onWall, targetPos, dist, atkRange);
                }
                return;   // 예비 동작 중 이동 정지
            }

            bool inRange = Def.ranged ? dist <= Def.attackRange : dist <= atkRange;
            if (inRange && cooldownTimer <= 0f && !onWall || (onWall && dist <= atkRange && cooldownTimer <= 0f))
            {
                // 예비 동작 시작 (커지고 밝아짐)
                winding = true;
                windupTimer = Def.ranged ? 0.4f : 0.35f;
                if (bodySR != null)
                    bodySR.transform.localScale = new Vector3(baseBodyScale.x * 1.15f, baseBodyScale.y * 1.15f, 1f);
                return;
            }

            // ── 이동 ──
            Vector2 moveDir = Vector2.zero;
            if (Def.ranged && !onWall)
            {
                // 카이팅: keepDistance 유지
                if (dist > Def.keepDistance + 0.5f) moveDir = (targetPos - Pos).normalized;
                else if (dist < Def.keepDistance - 1f) moveDir = (Pos - targetPos).normalized;
            }
            else if (dist > atkRange * 0.9f)
            {
                moveDir = (targetPos - Pos).normalized;
            }

            if (moveDir.sqrMagnitude > 0.0001f)
            {
                // 지그재그 (박쥐)
                if (Def.zigzag)
                {
                    Vector2 perp = new Vector2(-moveDir.y, moveDir.x);
                    moveDir = (moveDir + perp * Mathf.Sin(Time.time * 8f + zigPhase) * 0.6f).normalized;
                }

                float slow = Structure.SlowMultAt(Pos);
                if (OnSpike()) slow *= 0.7f;                       // 함정 위 30% 감속
                float spd = Def.speed * slow * (enraged ? 1.3f : 1f);

                Vector2 p = Pos + moveDir * spd * dt;

                // 무리 분리 (좀비: 같은 종끼리 밀어내기)
                if (Def.separation) p += Separation() * dt;

                p = WorldCollision.Resolve(p, Radius);
                transform.position = new Vector3(p.x, p.y, 0f);

                // ── 막힘 감지 → 근처 벽 공격 (기대 이동량의 25% 미만이면 막힘) ──
                float moved = (p - lastPos).magnitude;
                if (moved < spd * dt * 0.25f) stuckTime += dt;
                else stuckTime = 0f;

                if (stuckTime > 0.6f && !onWall)
                {
                    stuckTime = 0f;
                    wallTarget = NearestBlockingStructure(1.3f);
                }
            }
            else
            {
                stuckTime = 0f;
            }

            lastPos = Pos;
        }

        // 공격 실행 (예비 동작 종료 시점, 대상이 아직 범위+0.4 안일 때만)
        void DoAttack(bool onWall, Vector2 targetPos, float distAtWindup, float atkRange)
        {
            cooldownTimer = Def.attackCooldown;

            if (Def.ranged && !onWall)
            {
                var pc = PlayerController.I;
                if (pc == null) return;
                Vector2 dir = pc.Pos - Pos;
                if (dir.sqrMagnitude < 0.0001f) return;
                Projectile.Fire(Pos, dir.normalized, 7f, Atk, false, new Color(0.9f, 0.3f, 0.3f));
                return;
            }

            if (onWall)
            {
                if (wallTarget != null && (wallTarget.Pos - Pos).magnitude <= atkRange + 0.4f)
                    wallTarget.TakeDamage(Atk, Pos);
                return;
            }

            var stats = PlayerStats.I;
            var player = PlayerController.I;
            if (stats == null || player == null || stats.Dead) return;
            if ((player.Pos - Pos).magnitude <= atkRange + 0.4f)
                stats.TakeDamage(Atk, Pos);
        }

        // 같은 종끼리 0.6u 내 밀어내기 벡터
        Vector2 Separation()
        {
            Vector2 push = Vector2.zero;
            for (int i = 0; i < All.Count; i++)
            {
                var o = All[i];
                if (o == null || o == this || o.Def == null || o.Def.id != Def.id) continue;
                Vector2 d = Pos - o.Pos;
                float dist = d.magnitude;
                if (dist < 0.6f && dist > 0.0001f)
                    push += d / dist * (0.6f - dist) * 2.5f;
            }
            return push;
        }

        bool OnSpike()
        {
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s == null || s.Id != "spike_trap" || s.Hp <= 0f) continue;
                if ((s.Pos - Pos).magnitude < 0.55f) return true;
            }
            return false;
        }

        Structure NearestBlockingStructure(float maxDist)
        {
            Structure best = null;
            float bestDist = maxDist;
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s == null || !s.Blocking || s.Hp <= 0f) continue;
                float d = (s.Pos - Pos).magnitude - s.Radius;
                if (d < bestDist) { bestDist = d; best = s; }
            }
            return best;
        }

        Vector2 FleeDir()
        {
            // 가장 가까운 월드 가장자리 방향
            float hw = Config.WORLD_W * 0.5f, hh = Config.WORLD_H * 0.5f;
            Vector2 p = Pos;
            float dxr = hw - p.x, dxl = p.x + hw, dyt = hh - p.y, dyb = p.y + hh;
            float m = Mathf.Min(Mathf.Min(dxr, dxl), Mathf.Min(dyt, dyb));
            if (m == dxr) return Vector2.right;
            if (m == dxl) return Vector2.left;
            if (m == dyt) return Vector2.up;
            return Vector2.down;
        }

        public void TakeDamage(float dmg, Vector2 fromPos, float knockback, bool crit)
        {
            if (Hp <= 0f) return;
            Hp -= dmg;

            // 피드백
            EffectsHost.FlashWhite(bodySR);
            EffectsHost.Burst(Pos, Def != null ? Def.color : Color.white, 6, 2.6f, 0.4f, 0.1f);
            EffectsHost.PopupDamage(Pos, Mathf.Max(1, Mathf.RoundToInt(dmg)), crit);

            // 넉백 (보스는 0.25배) + 경직, 예비 동작 취소
            float mass = (Def != null && Def.boss) ? 0.25f : 1f;
            Vector2 away = Pos - fromPos;
            away = away.sqrMagnitude > 0.0001f ? away.normalized : Vector2.up;
            Vector2 p = WorldCollision.Resolve(Pos + away * 0.25f * knockback * mass, Radius);
            transform.position = new Vector3(p.x, p.y, 0f);
            hurtTimer = 0.15f;
            if (winding)
            {
                winding = false;
                if (bodySR != null) bodySR.transform.localScale = baseBodyScale;
            }

            UpdateHpBar();
            if (Hp <= 0f) Die();
        }

        void Die()
        {
            // 드롭
            if (Def != null && Def.drops != null)
            {
                for (int i = 0; i < Def.drops.Length; i++)
                {
                    var drop = Def.drops[i];
                    if (Random.value >= drop.chance) continue;
                    int n = Random.Range(drop.min, drop.max + 1);
                    for (int k = 0; k < n; k++)
                    {
                        float a = Random.value * Mathf.PI * 2f;
                        DroppedItem.Spawn(drop.id, 1, Pos + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * Random.Range(0.2f, 0.5f));
                    }
                }
            }

            EffectsHost.Burst(Pos, Def != null ? Def.color : Color.white, 14, 3.4f, 0.55f, 0.13f);
            if (Def != null && Def.boss)
            {
                EffectsHost.Shake(1.0f);
                GameEvents.Notify("나이트로드를 쓰러뜨렸다!");
            }
            Destroy(gameObject);
        }

        void ApplyAlpha()
        {
            for (int i = 0; i < partSRs.Count; i++)
            {
                var sr = partSRs[i];
                if (sr == null) continue;
                var c = sr.color;
                sr.color = new Color(c.r, c.g, c.b, alpha);
            }
        }

        void UpdateSort()
        {
            float y = Pos.y;
            for (int i = 0; i < partSRs.Count; i++)
                if (partSRs[i] != null) partSRs[i].sortingOrder = SpriteFactory.SortOrder(y, i == 0 ? 0 : 1);
            if (hpBackSR != null) hpBackSR.sortingOrder = SpriteFactory.SortOrder(y, 2);
            if (hpFillSR != null) hpFillSR.sortingOrder = SpriteFactory.SortOrder(y, 3);
        }
    }
}
