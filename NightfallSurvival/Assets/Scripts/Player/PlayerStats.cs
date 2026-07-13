using UnityEngine;

namespace Nightfall
{
    /// 플레이어 생존 스탯: HP/허기/스태미나, 피격/아사/재생. 계약 §3.
    public class PlayerStats : MonoBehaviour
    {
        public static PlayerStats I;

        public float Hp, Hunger, Stamina;
        public bool Dead { get; private set; }
        public bool Blocking;                     // PlayerCombat이 설정
        public float InvulnTimer;                 // 피격 무적 남은 시간

        const float STAM_REGEN_DELAY = 0.7f;      // 마지막 소모 후 회복 대기
        float lastStamUse = -999f;

        void Awake()
        {
            I = this;
            Hp = Config.MAX_HP;
            Hunger = Config.MAX_HUNGER;
            Stamina = Config.MAX_STAMINA;
        }

        void OnDestroy()
        {
            if (I == this) I = null;
        }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;
            if (Dead) return;

            float dt = Time.deltaTime;

            // ── 허기 감소 ──
            Hunger = Mathf.Max(0f, Hunger - Config.HUNGER_RATE * dt);

            if (Hunger <= 0f)
            {
                // 아사 피해
                Hp -= Config.STARVE_DPS * dt;
                if (Hp <= 0f) { Die(); return; }
            }
            else if (Hunger >= Config.HP_REGEN_HUNGER_MIN)
            {
                // 허기 충분 시 HP 재생
                Hp = Mathf.Min(Config.MAX_HP, Hp + Config.HP_REGEN * dt);
            }

            // ── 스태미나: 최근 0.7초간 소모 없으면 회복 ──
            if (Time.time - lastStamUse >= STAM_REGEN_DELAY)
                Stamina = Mathf.Min(Config.MAX_STAMINA, Stamina + Config.STAM_REGEN * dt);

            if (InvulnTimer > 0f) InvulnTimer -= dt;
        }

        /// 즉발 소모. Stamina<=0이면 false. 부족해도 있는 만큼 소모하고 true.
        public bool UseStamina(float amount)
        {
            if (Stamina <= 0f) return false;
            Stamina = Mathf.Max(0f, Stamina - amount);
            lastStamUse = Time.time;
            return true;
        }

        /// 지속 소모(달리기/막기). Stamina<=0이면 false.
        public bool DrainStamina(float perSec)
        {
            if (Stamina <= 0f) return false;
            Stamina = Mathf.Max(0f, Stamina - perSec * Time.deltaTime);
            lastStamUse = Time.time;
            return true;
        }

        public void TakeDamage(float raw, Vector2 fromPos)
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;
            if (Dead || InvulnTimer > 0f) return;

            // 피해 = max(1, raw - 방어) → 막는 중이면 감소 배율
            float dmg = Mathf.Max(1f, raw - (Inventory.I != null ? Inventory.I.ArmorDefense : 0));
            if (Blocking) dmg *= Config.BLOCK_REDUCE;

            Hp -= dmg;
            InvulnTimer = Config.INVULN_TIME;

            // 넉백: fromPos 반대 방향 0.35u 직접 이동 후 충돌 보정
            Vector2 pos = transform.position;
            Vector2 away = pos - fromPos;
            away = away.sqrMagnitude > 0.0001f ? away.normalized : Vector2.up;
            pos = WorldCollision.Resolve(pos + away * 0.35f, 0.4f);
            transform.position = new Vector3(pos.x, pos.y, 0f);

            // 피드백
            EffectsHost.Shake(dmg * 0.06f);
            if (PlayerController.I != null) EffectsHost.FlashWhite(PlayerController.I.BodySR);
            if (GameHUD.I != null) GameHUD.I.DamageFlash();
            EffectsHost.PopupDamage(pos, Mathf.Max(1, Mathf.RoundToInt(dmg)), false);

            if (Hp <= 0f) Die();
        }

        public void Heal(float hp)
        {
            if (Dead) return;
            Hp = Mathf.Min(Config.MAX_HP, Hp + hp);
        }

        /// 소모품 섭취: healHp/healHunger 적용(클램프)
        public void Eat(ItemDef def)
        {
            if (def == null || Dead) return;
            Hp = Mathf.Clamp(Hp + def.healHp, 0f, Config.MAX_HP);
            Hunger = Mathf.Clamp(Hunger + def.healHunger, 0f, Config.MAX_HUNGER);
            Vector2 pos = transform.position;
            EffectsHost.Popup(pos + Vector2.up * 0.8f, "+회복", new Color(0.5f, 0.95f, 0.5f));
            if (Hp <= 0f) Die();   // 썩은 고기 등 음수 회복 대비
        }

        void Die()
        {
            if (Dead) return;
            Dead = true;
            Hp = 0f;
            Blocking = false;
            GameEvents.FirePlayerDeath();
            if (GameManager.I != null) GameManager.I.GameOver();
        }
    }
}
