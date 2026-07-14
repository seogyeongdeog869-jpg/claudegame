using UnityEngine;

namespace LastDrop
{
    /// 봇 AI: 낙하 → 파밍 → 교전(스트레이프+오조준 사격) → 자기장 이동 → 회복.
    /// 봇끼리도 서로 싸운다 (킬피드에 등장).
    public class Bot : MonoBehaviour
    {
        enum State { Drop, Loot, Fight, MoveToZone, Wander }

        static readonly string[] NAMES =
        {
            "김치전사", "헤드샷장인", "치킨헌터", "은신고수", "샷건아재", "프라이팬맨",
            "엄폐의달인", "존버왕", "핫드랍러", "구급상자", "저격수아저씨", "돌격대장",
            "패시브파머", "지붕캠퍼", "수풀속생물", "람보삼촌", "야매저격수", "만년2등",
            "이슬만먹음", "총알피하기", "달리기선수", "마지막한발", "겁쟁이용사"
        };
        static int nameCursor;

        Combatant c;
        State state;
        float alt;                      // 낙하 고도 (지면 기준)
        bool chuteOpen;
        Transform chute;

        Combatant target;
        LootItem lootTarget;
        float lootTimer;                // 파밍 포기 타이머
        Vector3 wanderGoal;
        float thinkTimer;               // 0.2s 판단 주기
        float reactTimer;               // 적 발견 후 사격까지 반응 지연
        float strafeDir = 1f;
        float strafeTimer;
        float aimSkill;                 // 0.5(허접)~1(고수)
        float loseTargetTimer;

        public static Bot Create(Transform parent, Vector3 dropXZ, int seed)
        {
            var go = new GameObject("Bot");
            go.transform.SetParent(parent, false);
            var c = go.AddComponent<Combatant>();
            var b = go.AddComponent<Bot>();
            c.IsPlayer = false;
            c.DisplayName = NAMES[nameCursor % NAMES.Length] + (nameCursor >= NAMES.Length ? "_" + (nameCursor / NAMES.Length + 1) : "");
            nameCursor++;

            // 랜덤 복장색
            Color outfit = Color.Lerp(
                new Color(Random.value, Random.value, Random.value),
                new Color(0.5f, 0.5f, 0.5f), 0.35f);
            c.BuildBody(outfit);

            go.transform.position = new Vector3(dropXZ.x, Config.PLANE_ALT * Random.Range(0.85f, 1f), dropXZ.z);
            b.state = State.Drop;
            b.c.CC.enabled = false;
            b.aimSkill = Random.Range(0.45f, 1f);
            return b;
        }

        public static void ResetNames() { nameCursor = 0; }

        void Awake() { c = GetComponent<Combatant>(); }

        void Update()
        {
            if (Game.I == null || Game.I.Paused) return;
            // 플레이어가 아직 수송기에 있어도 봇은 낙하/파밍을 시작한다
            if (Game.I.State != MatchState.Playing && Game.I.State != MatchState.Plane) return;
            if (c == null || c.Dead) return;

            if (state == State.Drop) { TickDrop(); return; }

            thinkTimer -= Time.deltaTime;
            if (thinkTimer <= 0f)
            {
                thinkTimer = 0.2f;
                Think();
            }
            Act();

            // 자기장 피해
            if (Zone.I != null && !Zone.I.IsInside(transform.position))
                c.TakeEnvDamage(Zone.I.DamagePerSec * Time.deltaTime);
        }

        // ── 낙하 ─────────────────────────────────
        void TickDrop()
        {
            float ground = TerrainGen.Height(transform.position.x, transform.position.z);
            alt = transform.position.y - ground;
            float fall = chuteOpen ? Config.PARA_FALL : Config.FREEFALL_SPEED;
            transform.position += Vector3.down * fall * Time.deltaTime;

            if (!chuteOpen && alt < Config.PARA_AUTO_ALT + Random.Range(-8f, 20f))
            {
                chuteOpen = true;
                var root = new GameObject("chute");
                root.transform.SetParent(transform, false);
                root.transform.localPosition = new Vector3(0f, 3.2f, 0f);
                var canopy = PrimFactory.Sphere(root.transform, Vector3.zero, 3.6f,
                    new Color(Random.value * 0.5f + 0.4f, Random.value * 0.5f + 0.2f, 0.25f), false, "canopy");
                canopy.transform.localScale = new Vector3(3.6f, 1.3f, 3.6f);
                chute = root.transform;
            }

            if (alt <= 0.3f)
            {
                transform.position = new Vector3(transform.position.x, ground + 0.05f, transform.position.z);
                if (chute != null) Destroy(chute.gameObject);
                c.CC.enabled = true;
                state = State.Loot;
                Fx.LandDust(transform.position);
            }
        }

        // ── 판단 (0.2초 주기) ──────────────────────
        void Think()
        {
            // 1) 적 탐지
            Combatant seen = ScanEnemy();
            if (seen != null)
            {
                if (target != seen) reactTimer = Random.Range(0.35f, 0.9f) * (2f - aimSkill);
                target = seen;
                loseTargetTimer = 3.5f;
                if (c.Gun.Current != null) state = State.Fight;
                else state = State.MoveToZone;    // 비무장 → 도망
                return;
            }
            if (target != null)
            {
                loseTargetTimer -= 0.2f;
                if (loseTargetTimer <= 0f || target.Dead) target = null;
                else if (c.Gun.Current != null) { state = State.Fight; return; }
            }

            // 2) 자기장 밖이면 안으로
            if (Zone.I != null)
            {
                Vector3 safeCenter = Zone.I.Shrinking || !Zone.I.IsInside(transform.position) ? Zone.I.NextCenter : Zone.I.Center;
                Vector2 d = new Vector2(transform.position.x - safeCenter.x, transform.position.z - safeCenter.z);
                float safeR = Zone.I.Shrinking ? Zone.I.NextRadius : Zone.I.Radius;
                if (d.magnitude > safeR * 0.8f) { state = State.MoveToZone; return; }
            }

            // 3) 무기 없음 / 탄약 소진 / 저체력이면 파밍
            bool noAmmo = c.Gun.Current != null && c.Gun.MagAmmo <= 0 && c.Gun.Reserve <= 0;
            if (c.Gun.Current == null || noAmmo || (c.Hp < 70f && Random.value < 0.3f))
            {
                if (lootTarget == null) lootTarget = FindLoot();
                if (lootTarget != null) { state = State.Loot; return; }
            }

            // 4) 배회
            if (state != State.Wander || Vector3.Distance(transform.position, wanderGoal) < 4f)
            {
                Vector2 p = MapBuilder.RandomLand(0.35f);
                if (Zone.I != null)
                {
                    float ang = Random.value * Mathf.PI * 2f;
                    float r = Random.value * Zone.I.Radius * 0.7f;
                    p = new Vector2(Zone.I.Center.x + Mathf.Cos(ang) * r, Zone.I.Center.z + Mathf.Sin(ang) * r);
                }
                wanderGoal = new Vector3(p.x, 0f, p.y);
                state = State.Wander;
            }
        }

        Combatant ScanEnemy()
        {
            Combatant best = null;
            float bestDist = Config.BOT_VIEW_DIST;
            for (int i = 0; i < Combatant.All.Count; i++)
            {
                var o = Combatant.All[i];
                if (o == null || o == c || o.Dead) continue;
                if (o.CC != null && !o.CC.enabled) continue;   // 아직 강하 중 — 못 맞히므로 무시
                Vector3 to = o.transform.position - transform.position;
                float d = to.magnitude;
                if (d > bestDist) continue;
                // 시야각
                if (d > 8f && Vector3.Angle(transform.forward, to) > Config.BOT_FOV * 0.5f) continue;
                // 시선 차단 확인
                if (!HasLineOfSight(o)) continue;
                bestDist = d;
                best = o;
            }
            return best;
        }

        bool HasLineOfSight(Combatant o)
        {
            Vector3 from = c.AimOrigin;
            Vector3 to = o.AimOrigin;
            Vector3 dir = to - from;
            RaycastHit[] hits = Physics.RaycastAll(from, dir.normalized, dir.magnitude);
            for (int i = 0; i < hits.Length; i++)
            {
                if (hits[i].collider == null) continue;
                // 사람(Combatant)은 장애물로 안 침 — 지형/벽/바위만 시야 차단
                if (hits[i].collider.GetComponentInParent<Combatant>() != null) continue;
                return false;   // 중간 장애물
            }
            return true;
        }

        LootItem FindLoot()
        {
            LootItem best = null;
            float bestDist = 90f;
            for (int i = 0; i < LootItem.All.Count; i++)
            {
                var l = LootItem.All[i];
                if (l == null) continue;
                // 무기 없으면 무기 우선
                if (c.Gun.Current == null && l.Kind != LootKind.Weapon) continue;
                // 이미 무기 있으면 하위 등급 무기는 무시 (다운그레이드 방지)
                if (l.Kind == LootKind.Weapon && c.Gun.Current != null)
                {
                    var d0 = WeaponDefs.Get(l.Id);
                    if (d0 == null || d0.tier <= c.Gun.Current.tier) continue;
                }
                float d = Vector3.Distance(l.transform.position, transform.position);
                if (d < bestDist) { bestDist = d; best = l; }
            }
            return best;
        }

        // ── 행동 (매 프레임) ────────────────────────
        void Act()
        {
            switch (state)
            {
                case State.Loot: ActLoot(); break;
                case State.Fight: ActFight(); break;
                case State.MoveToZone: ActMoveToZone(); break;
                case State.Wander: MoveTowards(wanderGoal, Config.WALK_SPEED); break;
            }
        }

        void ActLoot()
        {
            if (lootTarget == null) { state = State.Wander; return; }
            lootTimer += Time.deltaTime;
            if (lootTimer > 14f) { lootTimer = 0f; lootTarget = null; state = State.Wander; return; }   // 못 가면 포기
            Vector3 lp = lootTarget.transform.position;
            MoveTowards(lp, Config.SPRINT_SPEED * 0.85f);
            if (Vector3.Distance(transform.position, lp) < 1.6f)
            {
                lootTarget.GiveTo(c);
                lootTarget = null;
                lootTimer = 0f;
            }
        }

        void ActMoveToZone()
        {
            Vector3 goal = Zone.I != null ? Zone.I.NextCenter : Vector3.zero;
            MoveTowards(goal, Config.SPRINT_SPEED * 0.9f);
        }

        void ActFight()
        {
            if (target == null || target.Dead || c.Gun.Current == null) { state = State.Wander; return; }

            Vector3 tp = target.transform.position;
            Vector3 to = tp - transform.position;
            float dist = to.magnitude;

            // 바라보기
            Vector3 flatTo = new Vector3(to.x, 0f, to.z);
            if (flatTo.sqrMagnitude > 0.01f)
                transform.rotation = Quaternion.Slerp(transform.rotation,
                    Quaternion.LookRotation(flatTo), Time.deltaTime * 7f);

            // 거리 유지 + 스트레이프
            strafeTimer -= Time.deltaTime;
            if (strafeTimer <= 0f) { strafeTimer = Random.Range(0.7f, 1.6f); strafeDir = -strafeDir; }

            float wantDist = c.Gun.Current.id == "shotgun" || c.Gun.Current.id == "smg" ? 12f : 26f;
            Vector3 move = Vector3.zero;
            if (dist > wantDist + 6f) move += flatTo.normalized;
            else if (dist < wantDist - 6f) move -= flatTo.normalized;
            move += Vector3.Cross(Vector3.up, flatTo.normalized) * strafeDir * 0.8f;
            Move(move.normalized * Config.WALK_SPEED);

            // 사격 (반응 지연 + 실력 기반 오조준)
            reactTimer -= Time.deltaTime;
            if (reactTimer > 0f) return;
            if (c.Gun.NeedsReload) { c.Gun.StartReload(); return; }
            if (!c.Gun.CanFire) return;
            if (!HasLineOfSight(target)) return;

            Vector3 aimPoint = target.AimOrigin + Random.insideUnitSphere * (dist * 0.035f * (2f - aimSkill));
            Vector3 dir = (aimPoint - c.AimOrigin).normalized;
            // 총 모델도 목표를 향해 위아래로 (시각적 조준)
            c.SetAimPitch(-Mathf.Asin(Mathf.Clamp(dir.y, -1f, 1f)) * Mathf.Rad2Deg);
            float spread = c.Gun.Current.spreadHip * (1.4f - aimSkill * 0.5f);
            c.Gun.Fire(c.AimOrigin, dir, spread);

            // 간헐적 사격 멈춤 (버스트 느낌)
            if (Random.value < 0.25f) reactTimer = Random.Range(0.2f, 0.6f);
        }

        void MoveTowards(Vector3 goal, float speed)
        {
            Vector3 to = goal - transform.position;
            to.y = 0f;
            if (to.sqrMagnitude < 0.04f) return;
            Vector3 dir = to.normalized;

            // 장애물 회피: 전방 막히면 좌/우로 틀기
            RaycastHit hit;
            Vector3 eye = transform.position + Vector3.up * 1.2f;
            if (Physics.Raycast(eye, dir, out hit, 3f))
            {
                if (hit.collider.GetComponentInParent<Combatant>() == null)
                {
                    Vector3 left = Quaternion.Euler(0f, -50f, 0f) * dir;
                    Vector3 rightD = Quaternion.Euler(0f, 50f, 0f) * dir;
                    dir = Physics.Raycast(eye, left, 3f) ? rightD : left;
                }
            }

            transform.rotation = Quaternion.Slerp(transform.rotation,
                Quaternion.LookRotation(dir), Time.deltaTime * 6f);
            Move(dir * speed);
        }

        void Move(Vector3 velocity)
        {
            if (c.CC == null || !c.CC.enabled) return;
            c.CC.SimpleMove(velocity);
            c.SetMoveAnim(velocity.magnitude / Config.SPRINT_SPEED);
        }
    }
}
