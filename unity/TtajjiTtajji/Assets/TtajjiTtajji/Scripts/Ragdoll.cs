// =====================================================================
//  얄밉이 (오리지널 캐릭터) - 래그돌 생성, 자동 기립, 표정/대사,
//  피해 처리, 절단 / 머리 터짐 / 산산조각 / 재로 부서짐
// =====================================================================
using System.Collections.Generic;
using UnityEngine;

namespace Ttajji
{
    public enum Dmg { Blunt, Heavy, Cut, Bullet, Blast, Burn, Shock, Impact }

    public class Ragdoll : MonoBehaviour
    {
        public BodyPart head, torso, armL, armR, legL, legR;
        public readonly List<BodyPart> parts = new List<BodyPart>();

        public bool dead, grabbed, afro;
        public float stun, shockT, shockTotal, spawnTime;
        public string speech;
        public float speechT;

        float standK, exprHold, idleT, lastSay = -10f;
        Expr expr = Expr.Smug;
        static PhysicsMaterial2D mat;

        // ---------------- 대사 ----------------
        static readonly string[] Taunts = { "그게 다야?", "간지러운데~?", "약하다 약해~", "하품 나온다~", "메롱~", "오늘도 야근? ㅋㅋ", "한 대도 안 아프다~", "에이~ 살살 해~" };
        static readonly string[] Light = { "아얏!", "윽!", "웁!", "켁!", "아야!" };
        static readonly string[] Heavy = { "끄아악!", "으억!!", "커헉!", "꾸엑!!" };
        static readonly string[] CryL = { "잘못했어요…", "그만… 제발…", "살려줘…", "엄마아…" };
        static readonly string[] BurnL = { "뜨거!! 뜨거!!", "불이야!!", "앗뜨뜨뜨!!" };
        static readonly string[] ShockL = { "으브브브브브", "찌릿찌릿!!", "끼에에엑!" };
        static readonly string[] ArmLost = { "내 팔!!!", "팔이… 내 팔이!!" };
        static readonly string[] LegLost = { "다리가!!!", "서… 서질 못하겠어!" };
        static readonly string[] GrabL = { "놔! 놔라!", "어어어?!", "내려줘!!" };
        static readonly string[] SpawnL = { "짜잔~ 또 왔지롱", "나 없으니 심심했지?", "부활! 약오르지?", "다시 시작해볼까~?" };

        static string Pick(string[] a) { return a[Random.Range(0, a.Length)]; }
        public static string GrabLine() { return Pick(GrabL); }

        public static bool Alive(BodyPart p) { return p != null && !p.destroyed; }

        // ---------------- 생성 ----------------
        public static Ragdoll Spawn(Vector2 pos)
        {
            var go = new GameObject("Yalmipi");
            var r = go.AddComponent<Ragdoll>();
            r.Build(pos);
            return r;
        }

        void Build(Vector2 p)
        {
            spawnTime = Time.time;
            if (mat == null)
            {
                mat = new PhysicsMaterial2D("TtajjiBody");
                mat.friction = 0.6f;
                mat.bounciness = 0.05f;
            }
            int w, h;
            var tp = PixelArt.Torso(out w, out h);
            torso = MakePart("Torso", PartKind.Torso, tp, w, h, p, Vector2.zero, new Vector2(10, 17), new Vector2(0, -0.5f), 3f, 150f, 10);
            var hp = PixelArt.Head(Expr.Smug, false, out w, out h);
            head = MakePart("Head", PartKind.Head, hp, w, h, p, new Vector2(0, 16), new Vector2(12, 14), Vector2.zero, 1f, 60f, 12);
            var al = PixelArt.Arm(true, out w, out h);
            armL = MakePart("ArmL", PartKind.ArmL, al, w, h, p, new Vector2(-7, -0.5f), new Vector2(4, 16), Vector2.zero, 0.5f, 40f, 11);
            var ar = PixelArt.Arm(false, out w, out h);
            armR = MakePart("ArmR", PartKind.ArmR, ar, w, h, p, new Vector2(7, -0.5f), new Vector2(4, 16), Vector2.zero, 0.5f, 40f, 11);
            var ll = PixelArt.Leg(true, out w, out h);
            legL = MakePart("LegL", PartKind.LegL, ll, w, h, p, new Vector2(-2.5f, -17), new Vector2(5, 18), Vector2.zero, 1f, 50f, 9);
            var lr = PixelArt.Leg(false, out w, out h);
            legR = MakePart("LegR", PartKind.LegR, lr, w, h, p, new Vector2(2.5f, -17), new Vector2(5, 18), Vector2.zero, 1f, 50f, 9);

            MakeJoint(head, new Vector2(0, -7), new Vector2(0, 9), true, -40, 40);
            MakeJoint(armL, new Vector2(0.5f, 7.5f), new Vector2(-6.5f, 7), false, 0, 0);
            MakeJoint(armR, new Vector2(-0.5f, 7.5f), new Vector2(6.5f, 7), false, 0, 0);
            MakeJoint(legL, new Vector2(0, 8.5f), new Vector2(-2.5f, -8.5f), true, -75, 75);
            MakeJoint(legR, new Vector2(0, 8.5f), new Vector2(2.5f, -8.5f), true, -75, 75);

            for (int i = 0; i < parts.Count; i++)
                for (int j = i + 1; j < parts.Count; j++)
                    Physics2D.IgnoreCollision(parts[i].col, parts[j].col);

            Say(Pick(SpawnL), 2.2f, true);
        }

        BodyPart MakePart(string name, PartKind k, Color32[] px, int w, int h, Vector2 origin, Vector2 offPx,
                          Vector2 colPx, Vector2 colOffPx, float mass, float health, int order)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            go.transform.position = origin + offPx / Cfg.PPU;
            var bp = go.AddComponent<BodyPart>();
            var rb = go.AddComponent<Rigidbody2D>();
            rb.mass = mass;
            rb.interpolation = RigidbodyInterpolation2D.Interpolate;
            rb.collisionDetectionMode = CollisionDetectionMode2D.Continuous;
            rb.SetDamping(0.1f, 0.6f);
            var col = go.AddComponent<BoxCollider2D>();
            col.size = colPx / Cfg.PPU;
            col.offset = colOffPx / Cfg.PPU;
            col.sharedMaterial = mat;
            bp.rb = rb;
            bp.col = col;
            bp.Init(this, k, px, w, h, health, order);
            parts.Add(bp);
            return bp;
        }

        void MakeJoint(BodyPart p, Vector2 localPx, Vector2 torsoPx, bool limit, float min, float max)
        {
            var j = p.gameObject.AddComponent<HingeJoint2D>();
            j.connectedBody = torso.rb;
            j.autoConfigureConnectedAnchor = false;
            j.anchor = localPx / Cfg.PPU;
            j.connectedAnchor = torsoPx / Cfg.PPU;
            j.enableCollision = false;
            if (limit)
            {
                j.useLimits = true;
                var lim = new JointAngleLimits2D();
                lim.min = min;
                lim.max = max;
                j.limits = lim;
            }
            p.joint = j;
            p.jointLocal = j.anchor;
            p.socketOnTorso = j.connectedAnchor;
        }

        // ---------------- 상태 ----------------
        bool HasLeg()
        {
            return (Alive(legL) && !legL.detached) || (Alive(legR) && !legR.detached);
        }

        public float TotalFrac()
        {
            float hp = 0, mx = 0;
            if (Alive(head)) { hp += Mathf.Max(0, head.hp); mx += head.maxHp; }
            if (Alive(torso)) { hp += Mathf.Max(0, torso.hp); mx += torso.maxHp; }
            return mx > 0 ? hp / mx : 0f;
        }

        public void Say(string s, float dur = 1.8f, bool force = false)
        {
            if (dead || !Alive(head) || head.detached) return;
            if (!force && Time.unscaledTime - lastSay < 0.7f) return;
            speech = s;
            speechT = dur;
            lastSay = Time.unscaledTime;
        }

        public void SetExpr(Expr e, float hold)
        {
            exprHold = hold;
            ApplyExpr(e);
        }

        void ApplyExpr(Expr e)
        {
            if (e == expr || !Alive(head)) return;
            expr = e;
            int w, h;
            head.SetBase(PixelArt.Head(e, afro, out w, out h));
        }

        public void SetAfro()
        {
            if (afro || !Alive(head)) return;
            afro = true;
            int w, h;
            head.SetBase(PixelArt.Head(expr, true, out w, out h));
            if (GoreFX.I != null) GoreFX.I.Smoke(head.transform.position, 12);
        }

        void Update()
        {
            float dt = Time.deltaTime;
            if (speechT > 0f) speechT -= Time.unscaledDeltaTime;
            if (shockT > 0f) shockT -= dt;
            if (exprHold > 0f) exprHold -= dt;

            if (exprHold <= 0f)
            {
                Expr e;
                if (dead) e = Expr.Dead;
                else if (shockT > 0f) e = Expr.Hurt;
                else if (stun > 0.6f) e = Expr.Dazed;
                else if (TotalFrac() < 0.4f) e = Expr.Cry;
                else e = Expr.Smug;
                ApplyExpr(e);
            }

            if (!dead)
            {
                idleT += dt;
                if (idleT > 3.5f && speechT <= 0f)
                {
                    idleT = 0f;
                    Say(TotalFrac() < 0.4f ? Pick(CryL) : Pick(Taunts));
                }
            }
        }

        void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;
            if (stun > 0f) stun -= dt;

            // 감전 경련
            if (shockT > 0f)
            {
                foreach (var p in parts)
                {
                    if (!p.Attached) continue;
                    p.rb.angularVelocity += Random.Range(-260f, 260f);
                    p.rb.SetVel(p.rb.Vel() + Random.insideUnitCircle * 0.6f);
                }
            }

            bool canStand = !dead && Alive(torso) && stun <= 0f && !grabbed && shockT <= 0f && HasLeg();
            standK = canStand ? Mathf.MoveTowards(standK, 1f, dt * 1.5f) : 0f;
            if (standK <= 0f) return;

            // 오뚝이처럼 벌떡 일어남 (속도 서보)
            var trb = torso.rb;
            float ang = Mathf.DeltaAngle(0f, trb.rotation);
            trb.angularVelocity = Mathf.Lerp(trb.angularVelocity, -ang * 8f, standK * 0.25f);

            Vector2 v = trb.Vel();
            v.y -= Cfg.Gravity * dt * standK; // 중력 보정
            float dy = (Cfg.FloorY + Cfg.StandHeight) - trb.position.y;
            float vy = Mathf.Clamp(dy * 6f, -6f, 8f);
            float vx = v.x * 0.9f;
            if (Mathf.Abs(trb.position.x) > 6f) vx = -Mathf.Sign(trb.position.x) * 1.5f;
            trb.SetVel(Vector2.Lerp(v, new Vector2(vx, vy), standK * 0.2f));

            Upright(head, 5f, 0.2f);
            Upright(legL, 6f, 0.25f);
            Upright(legR, 6f, 0.25f);
        }

        void Upright(BodyPart p, float gain, float blend)
        {
            if (!Alive(p) || p.detached) return;
            float a = Mathf.DeltaAngle(torso.rb.rotation, p.rb.rotation);
            float target = -a * gain + torso.rb.angularVelocity;
            p.rb.angularVelocity = Mathf.Lerp(p.rb.angularVelocity, target, blend * standK);
        }

        // ---------------- 피해 ----------------
        public void Hit(BodyPart p, float dmg, Dmg type, Vector2 pt, Vector2 dir, bool popup = true)
        {
            if (!Alive(p)) return;
            var fx = GoreFX.I;
            var gm = GameManager.I;
            p.hp -= dmg;
            idleT = 0f;
            if (gm != null) gm.OnDamage(dmg, pt, popup);
            float low = 1f - p.HpFrac;

            switch (type)
            {
                case Dmg.Blunt:
                    p.PaintBlunt(pt, 1.6f + dmg * 0.05f, 1, p.HpFrac < 0.35f ? 5 : 3);
                    if (p.HpFrac < 0.8f) fx.Blood(pt, dir * 3f, 2.5f, 3 + (int)(low * 10));
                    if (p.kind == PartKind.Head && p.HpFrac < 0.85f && Random.value < 0.3f) fx.Bits(pt, 1, GoreFX.ToothCol, 5f);
                    break;
                case Dmg.Heavy:
                    p.PaintBlunt(pt, 2.5f + dmg * 0.06f, 2, p.HpFrac < 0.5f ? 5 : 4);
                    fx.Blood(pt, dir * 4f, 4f, 8 + (int)(low * 25));
                    fx.BackSpray(pt, 6 + (int)(low * 14));
                    if (p.HpFrac < 0.6f)
                    {
                        fx.Bits(pt, Random.Range(1, 4), GoreFX.BoneCol, 6f);
                        if (gm != null) gm.Play(Sfx.Crack, 0.8f, 0.15f);
                    }
                    if (p.kind == PartKind.Head && Random.value < 0.5f) fx.Bits(pt, Random.Range(1, 3), GoreFX.ToothCol, 6f);
                    break;
                case Dmg.Cut:
                    fx.Blood(pt, dir * 5f, 3f, 4 + (int)(dmg * 0.8f));
                    fx.BackSpray(pt, 3);
                    break;
                case Dmg.Bullet:
                    p.PaintHole(pt);
                    fx.Blood(pt, Random.insideUnitCircle * 2f, 3f, 6);
                    fx.BackSpray(pt, 26);
                    if (Random.value < 0.4f) fx.Bits(pt, 1, GoreFX.BoneCol, 4f);
                    break;
                case Dmg.Blast:
                    p.PaintBlunt(pt, 4f, 2, 5);
                    p.PaintSplash(pt, 6f, 0.5f);
                    fx.Blood(pt, dir * 6f, 5f, 20);
                    break;
                case Dmg.Impact:
                    p.PaintBlunt(pt, 2f + dmg * 0.06f, 1, 4);
                    if (dmg > 6f) fx.StampBlood(pt, 1.5f + dmg * 0.08f, true);
                    fx.Blood(pt, dir * 3f, 3f, (int)(dmg * 0.8f));
                    break;
            }

            if (!dead && !p.detached)
            {
                stun = Mathf.Max(stun, StunFor(type, dmg));
                React(type, dmg);
            }
            CheckBreak(p, type, dir);
        }

        static float StunFor(Dmg t, float dmg)
        {
            switch (t)
            {
                case Dmg.Blunt: return 0.35f + dmg * 0.01f;
                case Dmg.Heavy: return 1.3f;
                case Dmg.Cut: return 0.25f;
                case Dmg.Bullet: return 0.5f;
                case Dmg.Blast: return 3f;
                case Dmg.Impact: return Mathf.Min(2f, dmg * 0.08f);
                default: return 0f;
            }
        }

        void React(Dmg type, float dmg)
        {
            if (type == Dmg.Burn) { SetExpr(Expr.Scared, 0.6f); Say(Pick(BurnL), 1.2f); return; }
            if (type == Dmg.Shock) { SetExpr(Expr.Hurt, 0.3f); Say(Pick(ShockL), 1.0f); return; }
            bool big = dmg >= 15f;
            SetExpr(big ? Expr.Dazed : Expr.Hurt, big ? 1.0f : 0.45f);
            if (Random.value < (big ? 0.6f : 0.3f))
                Say(TotalFrac() < 0.4f ? Pick(CryL) : (big ? Pick(Heavy) : Pick(Light)));
        }

        void CheckBreak(BodyPart p, Dmg type, Vector2 dir)
        {
            if (!Alive(p)) return;
            if (type == Dmg.Burn)
            {
                if (p.hp <= 0f && p.BurnAvg() > 0.45f) Crumble(p);
                else if (p.hp <= 0f && (p == head || p == torso)) Die();
                return;
            }
            if (p == head)
            {
                if (p.hp > 0f) return;
                if (type == Dmg.Cut) Sever(p, dir);
                else if (type == Dmg.Shock) Die();
                else Gib(p, dir, 6f);
                Die();
            }
            else if (p == torso)
            {
                if (p.hp <= 0f) Die();
                if (type == Dmg.Blast && p.hp <= -p.maxHp * 0.4f) GibAll(dir);
                else if (type == Dmg.Heavy && p.hp <= -p.maxHp * 0.8f) GibAll(dir);
            }
            else
            {
                if (p.detached)
                {
                    if (p.hp <= -p.maxHp && (type == Dmg.Blast || type == Dmg.Heavy || type == Dmg.Bullet)) Gib(p, dir, 4f);
                    return;
                }
                bool sharp = type == Dmg.Cut || type == Dmg.Bullet || type == Dmg.Blast;
                if ((sharp && p.hp <= 0f) || p.hp <= -p.maxHp * 0.5f) Sever(p, dir);
            }
        }

        // ---------------- 절단 ----------------
        public void Sever(BodyPart p, Vector2 dir)
        {
            if (!Alive(p) || p.detached || p == torso) return;
            var fx = GoreFX.I;
            var gm = GameManager.I;
            Vector2 sock = Alive(torso) ? (Vector2)torso.transform.TransformPoint(p.socketOnTorso) : (Vector2)p.transform.position;
            if (p.joint != null) Destroy(p.joint);
            p.joint = null;
            p.detached = true;

            p.PaintStump(p.jointLocal, 2.6f);
            p.AddSpurt(p.jointLocal, p.jointLocal, 3.5f, 0.7f);
            if (Alive(torso))
            {
                torso.PaintStump(p.socketOnTorso, 2.4f);
                torso.AddSpurt(p.socketOnTorso, p.socketOnTorso, p == head ? 8f : 7f, p == head ? 1.3f : 1f);
            }
            if (dir.sqrMagnitude < 0.01f) dir = Random.insideUnitCircle.normalized;
            p.rb.AddForce((dir.normalized * 5f + Vector2.up * 3f) * p.rb.mass, ForceMode2D.Impulse);
            p.rb.angularVelocity += Random.Range(-600f, 600f);

            fx.Blood(sock, dir * 4f, 5f, 40);
            fx.BackSpray(sock, 20);
            fx.Bits(sock, 2, GoreFX.BoneCol, 6f);
            if (gm != null) gm.OnSever(p);

            if (p == head) Die();
            else if (!dead)
            {
                stun = Mathf.Max(stun, 1.6f);
                SetExpr(Expr.Scared, 2f);
                Say(p.IsLeg ? Pick(LegLost) : Pick(ArmLost), 2f, true);
            }
        }

        // ---------------- 산산조각 ----------------
        public void Gib(BodyPart p, Vector2 dir, float power)
        {
            if (!Alive(p)) return;
            var fx = GoreFX.I;
            var gm = GameManager.I;
            Vector2 c = p.transform.position;

            if (p == torso)
            {
                foreach (var o in parts)
                {
                    if (o == torso || !o.Attached) continue;
                    if (o.joint != null) Destroy(o.joint);
                    o.joint = null;
                    o.detached = true;
                    o.PaintStump(o.jointLocal, 2.6f);
                    o.AddSpurt(o.jointLocal, o.jointLocal, 3f, 0.8f);
                }
            }
            else if (!p.detached && Alive(torso))
            {
                torso.PaintStump(p.socketOnTorso, 2.6f);
                bool hd = p == head;
                torso.AddSpurt(p.socketOnTorso, p.socketOnTorso, hd ? 8f : 6f, hd ? 1.4f : 1f);
            }

            fx.SpawnGibs(p, dir, power);
            fx.Blood(c, dir * 3f, 7f, 70);
            fx.BackSpray(c, 40);
            fx.Mist(c, 30);
            fx.Bits(c, 6, GoreFX.BoneCol, 8f);
            if (p == head) fx.Bits(c, 4, GoreFX.ToothCol, 8f);

            p.destroyed = true;
            p.detached = true;
            if (p.joint != null) Destroy(p.joint);
            parts.Remove(p);
            Destroy(p.gameObject);
            if (gm != null) gm.OnGib(p, c);
            if (p == head || p == torso) Die();
        }

        public void GibAll(Vector2 dir)
        {
            var copy = parts.ToArray();
            foreach (var p in copy)
                if (p != torso) Gib(p, dir, 7f);
            Gib(torso, dir, 7f);
        }

        // ---------------- 재가 되어 부서짐 ----------------
        public void Crumble(BodyPart p)
        {
            if (!Alive(p)) return;
            var fx = GoreFX.I;
            if (p == torso)
            {
                foreach (var o in parts)
                {
                    if (o == torso || !o.Attached) continue;
                    if (o.joint != null) Destroy(o.joint);
                    o.joint = null;
                    o.detached = true;
                }
            }
            else if (!p.detached && Alive(torso))
            {
                torso.AddBurn(torso.transform.TransformPoint(p.socketOnTorso), 3f, 1f);
            }
            for (int i = 0; i < 60; i++) fx.Ash(p.RandomSolidPoint(), 1);
            fx.Smoke(p.transform.position, 10);
            fx.Embers(p.transform.position, 12);
            p.destroyed = true;
            p.detached = true;
            if (p.joint != null) Destroy(p.joint);
            parts.Remove(p);
            Destroy(p.gameObject);
            if (GameManager.I != null) GameManager.I.OnCrumble(p);
            if (p == head || p == torso) Die();
        }

        public void SpreadFire(BodyPart from)
        {
            var cands = new List<BodyPart>();
            foreach (var p in parts)
            {
                if (p == from || !p.Attached || p.burning > 0f) continue;
                if (from == torso || p == torso) cands.Add(p);
            }
            if (cands.Count == 0 || from.detached) return;
            cands[Random.Range(0, cands.Count)].burning = 3f;
        }

        public void Die()
        {
            if (dead) return;
            dead = true;
            stun = 999f;
            speech = null;
            exprHold = 0f;
            ApplyExpr(Expr.Dead);
            if (GameManager.I != null) GameManager.I.OnKill();
        }
    }
}
