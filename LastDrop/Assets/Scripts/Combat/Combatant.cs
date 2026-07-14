using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    /// 플레이어/봇 공통: 체력·방어구·피격·사망(파츠 래그돌), 프리미티브 휴머노이드 바디.
    public class Combatant : MonoBehaviour
    {
        public static readonly List<Combatant> All = new List<Combatant>();

        public string DisplayName = "Unknown";
        public bool IsPlayer;
        public float Hp = Config.MAX_HP;
        public float Armor;                       // 방어구 내구도 풀
        public int ArmorLevel;                    // 0~3
        public bool Dead { get; private set; }
        public int Kills;
        public CharacterController CC { get; private set; }
        public GunController Gun { get; private set; }

        public Transform HandAnchor { get; private set; }   // 총 부착점
        public Vector3 AimOrigin { get { return transform.position + Vector3.up * 1.55f; } }
        public float BodyHeight = 1.8f;

        Transform bodyRoot;
        readonly List<Transform> parts = new List<Transform>();
        Transform legL, legR, armL, armR;
        float walkPhase;
        Color outfit;

        void Awake()
        {
            All.Add(this);
            CC = gameObject.AddComponent<CharacterController>();
            CC.height = 1.8f;
            CC.radius = 0.36f;
            CC.center = new Vector3(0f, 0.9f, 0f);
            Gun = gameObject.AddComponent<GunController>();
        }

        void OnDestroy() { All.Remove(this); }

        public static void ClearAll()
        {
            for (int i = All.Count - 1; i >= 0; i--)
                if (All[i] != null) Object.Destroy(All[i].gameObject);
            All.Clear();
        }

        /// 프리미티브 휴머노이드 바디 구성
        public void BuildBody(Color outfitColor)
        {
            outfit = outfitColor;
            bodyRoot = new GameObject("body").transform;
            bodyRoot.SetParent(transform, false);

            Color skin = new Color(0.9f, 0.75f, 0.6f);
            Color pants = outfitColor * 0.55f;
            pants.a = 1f;

            // 몸통/머리
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.15f, 0f), new Vector3(0.52f, 0.62f, 0.30f), outfitColor, false, "torso"));
            Track(PrimFactory.Sphere(bodyRoot, new Vector3(0f, 1.68f, 0f), 0.34f, skin, false, "head"));
            // 헬멧 느낌 (레벨업 시 색 변화용은 생략 — 통일감)
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.78f, 0f), new Vector3(0.36f, 0.14f, 0.36f), outfitColor * 0.8f, false, "cap"));

            // 팔다리
            armL = PrimFactory.Box(bodyRoot, new Vector3(-0.36f, 1.12f, 0f), new Vector3(0.16f, 0.55f, 0.16f), outfitColor, false, "armL").transform;
            armR = PrimFactory.Box(bodyRoot, new Vector3(0.36f, 1.12f, 0f), new Vector3(0.16f, 0.55f, 0.16f), outfitColor, false, "armR").transform;
            legL = PrimFactory.Box(bodyRoot, new Vector3(-0.15f, 0.42f, 0f), new Vector3(0.20f, 0.84f, 0.20f), pants, false, "legL").transform;
            legR = PrimFactory.Box(bodyRoot, new Vector3(0.15f, 0.42f, 0f), new Vector3(0.20f, 0.84f, 0.20f), pants, false, "legR").transform;
            Track(armL.gameObject); Track(armR.gameObject); Track(legL.gameObject); Track(legR.gameObject);

            // 총 부착점 (오른손 앞)
            var hand = new GameObject("hand");
            hand.transform.SetParent(bodyRoot, false);
            hand.transform.localPosition = new Vector3(0.28f, 1.35f, 0.35f);
            HandAnchor = hand.transform;
        }

        void Track(GameObject go) { parts.Add(go.transform); }

        /// 이동 애니메이션(팔다리 흔들기). 소유 컨트롤러가 매 프레임 호출.
        public void SetMoveAnim(float speedNormalized)
        {
            if (legL == null) return;
            if (speedNormalized > 0.05f)
            {
                walkPhase += Time.deltaTime * (7f + speedNormalized * 7f);
                float s = Mathf.Sin(walkPhase) * 28f * Mathf.Clamp01(speedNormalized);
                legL.localRotation = Quaternion.Euler(s, 0f, 0f);
                legR.localRotation = Quaternion.Euler(-s, 0f, 0f);
                armL.localRotation = Quaternion.Euler(-s * 0.7f, 0f, 0f);
                armR.localRotation = Quaternion.Euler(s * 0.7f, 0f, 0f);
            }
            else
            {
                legL.localRotation = Quaternion.Lerp(legL.localRotation, Quaternion.identity, 10f * Time.deltaTime);
                legR.localRotation = Quaternion.Lerp(legR.localRotation, Quaternion.identity, 10f * Time.deltaTime);
                armL.localRotation = Quaternion.Lerp(armL.localRotation, Quaternion.identity, 10f * Time.deltaTime);
                armR.localRotation = Quaternion.Lerp(armR.localRotation, Quaternion.identity, 10f * Time.deltaTime);
            }
        }

        /// 방어구 장착 (상위만)
        public bool EquipArmor(int level)
        {
            if (level <= ArmorLevel) return false;
            ArmorLevel = level;
            Armor = level * 40f;
            return true;
        }

        /// 피격. headshot이면 1.8배. 방어구가 피해 50% 흡수.
        public void TakeDamage(float dmg, Combatant attacker, string weaponName, bool headshot, Vector3 hitPoint)
        {
            if (Dead) return;
            if (headshot) dmg *= 1.8f;
            if (attacker != null && !attacker.IsPlayer && IsPlayer) dmg *= Config.BOT_DMG_MULT;

            if (Armor > 0f)
            {
                float absorb = Mathf.Min(Armor, dmg * 0.5f);
                Armor -= absorb;
                dmg -= absorb;
                if (Armor <= 0f) ArmorLevel = 0;
            }
            Hp -= dmg;

            Fx.Blood(hitPoint);
            if (attacker != null && attacker.IsPlayer)
            {
                Events.FirePlayerHit();               // 히트마커
                AudioSynth.PlayHitMarker();
            }
            if (IsPlayer && Hud.I != null) Hud.I.DamageFrom(attacker != null ? attacker.transform.position : hitPoint);

            if (Hp <= 0f) Die(attacker, weaponName);
        }

        /// 자기장 등 환경 피해 (방어구 무시)
        public void TakeEnvDamage(float dmg)
        {
            if (Dead) return;
            Hp -= dmg;
            if (Hp <= 0f) Die(null, "자기장");
        }

        public void Heal(float amount)
        {
            if (Dead) return;
            Hp = Mathf.Min(Config.MAX_HP, Hp + amount);
        }

        void Die(Combatant killer, string weaponName)
        {
            if (Dead) return;
            Dead = true;
            Hp = 0f;
            if (killer != null && killer != this) killer.Kills++;

            RagdollBurst();
            AudioSynth.PlayDeath(transform.position);
            if (Game.I != null) Game.I.ReportDeath(this, killer, weaponName);

            // 사망 시 들고 있던 무기 드롭
            if (Gun != null && Gun.Current != null)
                LootItem.Spawn(transform.position + Vector3.up * 0.5f, LootKind.Weapon, Gun.Current.id);

            Destroy(gameObject);
        }

        // 파츠가 사방으로 튀는 로우폴리 래그돌
        void RagdollBurst()
        {
            if (bodyRoot == null) return;
            for (int i = 0; i < parts.Count; i++)
            {
                var p = parts[i];
                if (p == null) continue;
                p.SetParent(null);
                var col = p.gameObject.GetComponent<Collider>();
                if (col == null)
                {
                    var bc = p.gameObject.AddComponent<BoxCollider>();
                    bc.size = Vector3.one * 0.9f;
                }
                var rb = p.gameObject.AddComponent<Rigidbody>();
                rb.mass = 3f;
                Vector3 dir = (p.position - transform.position + Vector3.up * 0.8f).normalized;
                rb.AddForce(dir * Random.Range(2.5f, 6f), ForceMode.Impulse);
                rb.AddTorque(Random.insideUnitSphere * 8f, ForceMode.Impulse);
                Object.Destroy(p.gameObject, 8f);
            }
            parts.Clear();
        }
    }
}
