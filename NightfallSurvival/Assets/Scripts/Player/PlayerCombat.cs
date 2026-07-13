using UnityEngine;
using UnityEngine.EventSystems;

namespace Nightfall
{
    /// 플레이어 전투: 좌클릭 공격 분기(무기/도구/소모품), 부채꼴 근접, 활, 우클릭 막기. 계약 §3.
    public class PlayerCombat : MonoBehaviour
    {
        public static PlayerCombat I;

        public float Cooldown;                    // 남은 쿨다운(초)

        // 맨손 공격 스펙 (임시 ItemDef 없이 수치로 처리, node.Hit에는 null 전달)
        const float FIST_ATK = 3f;
        const float FIST_RANGE = 0.9f;
        const float FIST_ARC = 70f;
        const float FIST_COOLDOWN = 0.5f;

        void Awake()
        {
            I = this;
        }

        void OnDestroy()
        {
            if (I == this) I = null;
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) { SetBlocking(false); return; }

            if (Cooldown > 0f) Cooldown -= Time.deltaTime;

            var stats = PlayerStats.I;
            if (stats == null || stats.Dead) { SetBlocking(false); return; }
            if (GameManager.I.Paused) { SetBlocking(false); return; }

            // UI/모드 게이트
            bool craftOpen = GameHUD.I != null && GameHUD.I.CraftingOpen;
            bool placing = BuildingSystem.I != null && BuildingSystem.I.Placing;
            bool overUI = EventSystem.current != null && EventSystem.current.IsPointerOverGameObject();
            if (craftOpen || placing || overUI) { SetBlocking(false); return; }

            // ── 우클릭 막기: 방패 보유 + 스태미나 지속 소모 성공 시 ──
            if (Input.GetMouseButton(1) && Inventory.I != null && Inventory.I.HasShield)
                SetBlocking(stats.DrainStamina(Config.STAM_BLOCK));
            else
                SetBlocking(false);

            // ── 좌클릭 공격: 소모품은 클릭당 1회, 무기/도구는 홀드 연사 ──
            ItemDef def = Inventory.I != null ? Inventory.I.SelectedDef : null;
            bool consumable = def != null && def.type == ItemType.Consumable;
            bool pressed = consumable ? Input.GetMouseButtonDown(0) : Input.GetMouseButton(0);
            if (pressed && Cooldown <= 0f) TryAttack();
        }

        /// 좌클릭 공격 분기 (내부 Update용)
        public void TryAttack()
        {
            if (PlayerController.I == null || PlayerStats.I == null || PlayerStats.I.Dead) return;

            ItemDef def = Inventory.I != null ? Inventory.I.SelectedDef : null;

            if (def == null)
            {
                // 맨손
                MeleeAttack(null, FIST_ATK, FIST_RANGE, FIST_ARC, 1f, 0f, FIST_COOLDOWN);
                return;
            }

            if (def.type == ItemType.Weapon || def.type == ItemType.Tool)
            {
                if (def.ranged) FireBow(def);
                else MeleeAttack(def, def.atk, def.range, def.arcDeg, def.knockback, def.critBonus, def.cooldown);
                return;
            }

            if (def.type == ItemType.Consumable)
            {
                if (Inventory.I.Consume(def.id, 1)) PlayerStats.I.Eat(def);
                return;
            }

            // Structure는 BuildingSystem 소관 — 아무것도 안 함
        }

        /// 활: 화살 소모 후 발사 (데미지 = def.atk 고정, 크리 없음 — 계약 §8-7)
        void FireBow(ItemDef def)
        {
            string ammo = string.IsNullOrEmpty(def.ammoId) ? "arrow" : def.ammoId;
            if (Inventory.I.Consume(ammo, 1))
            {
                Vector2 pos = PlayerController.I.Pos;
                Vector2 dir = PlayerController.I.AimDir;
                Projectile.Fire(pos + dir * 0.5f, dir, 12f, def.atk, true, new Color(0.95f, 0.85f, 0.3f));
                Cooldown = def.cooldown;
            }
            else
            {
                GameEvents.Notify("화살이 없다!");
                Cooldown = 0.3f;   // 홀드 시 토스트 스팸 방지
            }
        }

        /// 부채꼴 근접 판정: 몬스터/동물 피해 + 자원 노드 채집 동일 스윙 처리
        void MeleeAttack(ItemDef def, float atk, float range, float arcDeg, float knockback, float critBonus, float cooldown)
        {
            // 스태미나 소모 실패(0) 시 쿨다운 1.5배 (공격은 실행)
            bool hasStam = PlayerStats.I.UseStamina(Config.STAM_ATK);

            bool crit = Random.value < Config.CRIT_CHANCE + critBonus;
            float dmg = atk * (crit ? Config.CRIT_MULT : 1f);

            Vector2 pos = PlayerController.I.Pos;
            Vector2 aim = PlayerController.I.AimDir;
            float halfArc = arcDeg * 0.5f;
            bool hit = false;

            // 몬스터
            for (int i = Monster.All.Count - 1; i >= 0; i--)
            {
                var m = Monster.All[i];
                if (m == null) continue;
                Vector2 to = m.Pos - pos;
                if (to.magnitude <= range + m.Radius && Vector2.Angle(aim, to) <= halfArc)
                {
                    m.TakeDamage(dmg, pos, knockback, crit);
                    hit = true;
                }
            }

            // 동물
            for (int i = Animal.All.Count - 1; i >= 0; i--)
            {
                var a = Animal.All[i];
                if (a == null) continue;
                Vector2 to = a.Pos - pos;
                if (to.magnitude <= range + a.Radius && Vector2.Angle(aim, to) <= halfArc)
                {
                    a.TakeDamage(dmg, pos, knockback, crit);
                    hit = true;
                }
            }

            // 자원 노드 채집 (도구별 채집량은 노드가 판정, 맨손이면 def=null)
            for (int i = ResourceNode.All.Count - 1; i >= 0; i--)
            {
                var n = ResourceNode.All[i];
                if (n == null) continue;
                Vector2 to = n.Pos - pos;
                if (to.magnitude <= range + n.Radius && Vector2.Angle(aim, to) <= halfArc)
                {
                    n.Hit(def);
                    hit = true;
                }
            }

            // 이펙트
            Color arcColor = def != null ? def.color : new Color(1f, 1f, 1f, 0.9f);
            EffectsHost.SlashArc(pos, aim, range, arcColor);
            if (hit)
            {
                EffectsHost.HitStop(Config.HIT_STOP);
                EffectsHost.Shake(dmg * 0.04f);
            }

            Cooldown = cooldown * (hasStam ? 1f : 1.5f);
        }

        void SetBlocking(bool on)
        {
            if (PlayerStats.I != null) PlayerStats.I.Blocking = on;
        }
    }
}
