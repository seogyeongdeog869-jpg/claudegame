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
        Transform shoulderPivot;          // 조준 피치에 따라 총/팔이 위아래로
        float walkPhase;
        float aimPitch;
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

        /// 프리미티브 휴머노이드 바디 v2: 조끼/벨트/헬멧/배낭/부츠 + 조준 피치 어깨 피벗
        public void BuildBody(Color outfitColor)
        {
            outfit = outfitColor;
            bodyRoot = new GameObject("body").transform;
            bodyRoot.SetParent(transform, false);

            Color skin = new Color(0.9f, 0.75f, 0.6f);
            Color skinDark = skin * 0.85f;
            Color pants = outfitColor * 0.50f; pants.a = 1f;
            Color vest = Color.Lerp(outfitColor, new Color(0.18f, 0.18f, 0.2f), 0.55f);
            Color gear = new Color(0.22f, 0.22f, 0.24f);
            Color boots = new Color(0.16f, 0.13f, 0.10f);

            // 골반/몸통/조끼
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 0.90f, 0f), new Vector3(0.44f, 0.18f, 0.28f), pants, false, "hips"));
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.20f, 0f), new Vector3(0.50f, 0.48f, 0.28f), outfitColor, false, "torso"));
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.24f, -0.01f), new Vector3(0.56f, 0.40f, 0.34f), vest, false, "vest"));
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 0.99f, 0f), new Vector3(0.52f, 0.07f, 0.31f), gear, false, "belt"));
            // 어깨 패드
            Track(PrimFactory.Box(bodyRoot, new Vector3(-0.30f, 1.42f, 0f), new Vector3(0.16f, 0.10f, 0.24f), vest, false, "padL"));
            Track(PrimFactory.Box(bodyRoot, new Vector3(0.30f, 1.42f, 0f), new Vector3(0.16f, 0.10f, 0.24f), vest, false, "padR"));
            // 배낭
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.22f, -0.24f), new Vector3(0.38f, 0.42f, 0.16f), outfitColor * 0.7f, false, "pack"));

            // 목/머리/헬멧/고글
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.50f, 0f), new Vector3(0.14f, 0.10f, 0.14f), skinDark, false, "neck"));
            Track(PrimFactory.Sphere(bodyRoot, new Vector3(0f, 1.66f, 0f), 0.32f, skin, false, "head"));
            var helmet = PrimFactory.Sphere(bodyRoot, new Vector3(0f, 1.72f, -0.01f), 0.36f, outfitColor * 0.75f, false, "helmet");
            helmet.transform.localScale = new Vector3(0.36f, 0.26f, 0.36f);
            Track(helmet);
            Track(PrimFactory.Box(bodyRoot, new Vector3(0f, 1.68f, 0.145f), new Vector3(0.26f, 0.07f, 0.06f), new Color(0.1f, 0.1f, 0.12f), false, "visor"));

            // 팔 (어깨 피벗 아래 — 조준 피치 반영)
            var sp = new GameObject("shoulder");
            sp.transform.SetParent(bodyRoot, false);
            sp.transform.localPosition = new Vector3(0f, 1.38f, 0.02f);
            shoulderPivot = sp.transform;
            armL = PrimFactory.Box(shoulderPivot, new Vector3(-0.34f, -0.24f, 0.02f), new Vector3(0.15f, 0.50f, 0.15f), outfitColor, false, "armL").transform;
            armR = PrimFactory.Box(shoulderPivot, new Vector3(0.34f, -0.24f, 0.02f), new Vector3(0.15f, 0.50f, 0.15f), outfitColor, false, "armR").transform;
            Track(armL.gameObject); Track(armR.gameObject);
            // 손
            Track(PrimFactory.Box(armL, new Vector3(0f, -0.55f, 0f), new Vector3(0.8f, 0.22f, 0.8f), skin, false, "handL"));
            Track(PrimFactory.Box(armR, new Vector3(0f, -0.55f, 0f), new Vector3(0.8f, 0.22f, 0.8f), skin, false, "handR"));

            // 다리/부츠
            legL = PrimFactory.Box(bodyRoot, new Vector3(-0.14f, 0.44f, 0f), new Vector3(0.19f, 0.78f, 0.19f), pants, false, "legL").transform;
            legR = PrimFactory.Box(bodyRoot, new Vector3(0.14f, 0.44f, 0f), new Vector3(0.19f, 0.78f, 0.19f), pants, false, "legR").transform;
            Track(legL.gameObject); Track(legR.gameObject);
            Track(PrimFactory.Box(legL, new Vector3(0f, -0.52f, 0.1f), new Vector3(1.05f, 0.16f, 1.6f), boots, false, "bootL"));
            Track(PrimFactory.Box(legR, new Vector3(0f, -0.52f, 0.1f), new Vector3(1.05f, 0.16f, 1.6f), boots, false, "bootR"));

            // 총 부착점 (어깨 피벗 하위 → 조준 피치 따라 총이 오르내림)
            var hand = new GameObject("hand");
            hand.transform.SetParent(shoulderPivot, false);
            hand.transform.localPosition = new Vector3(0.26f, -0.06f, 0.38f);
            HandAnchor = hand.transform;
        }

        /// 조준 피치(위 -, 아래 + 카메라 기준 각도)를 어깨/팔/총에 반영
        public void SetAimPitch(float pitchDeg)
        {
            aimPitch = Mathf.Clamp(pitchDeg, -60f, 70f);
            if (shoulderPivot != null)
                shoulderPivot.localRotation = Quaternion.Euler(aimPitch * 0.85f, 0f, 0f);
        }

        void Track(GameObject go) { parts.Add(go.transform); }

        /// 이동 애니메이션. 무장 시 팔은 총을 두 손으로 파지(전방), 다리만 스윙.
        public void SetMoveAnim(float speedNormalized)
        {
            if (legL == null) return;
            bool armed = Gun != null && Gun.Current != null;

            // 다리 스윙 + 몸통 기울기(질주감)
            if (speedNormalized > 0.05f)
            {
                walkPhase += Time.deltaTime * (7f + speedNormalized * 7f);
                float s = Mathf.Sin(walkPhase) * 30f * Mathf.Clamp01(speedNormalized);
                legL.localRotation = Quaternion.Euler(s, 0f, 0f);
                legR.localRotation = Quaternion.Euler(-s, 0f, 0f);
                if (bodyRoot != null)
                    bodyRoot.localRotation = Quaternion.Lerp(bodyRoot.localRotation,
                        Quaternion.Euler(Mathf.Clamp01(speedNormalized) * 7f, 0f, 0f), 8f * Time.deltaTime);
            }
            else
            {
                legL.localRotation = Quaternion.Lerp(legL.localRotation, Quaternion.identity, 10f * Time.deltaTime);
                legR.localRotation = Quaternion.Lerp(legR.localRotation, Quaternion.identity, 10f * Time.deltaTime);
                if (bodyRoot != null)
                    bodyRoot.localRotation = Quaternion.Lerp(bodyRoot.localRotation, Quaternion.identity, 8f * Time.deltaTime);
            }

            // 팔: 무장 = 전방 파지 / 비무장 = 스윙
            if (armed)
            {
                armL.localRotation = Quaternion.Lerp(armL.localRotation, Quaternion.Euler(-72f, 18f, 0f), 12f * Time.deltaTime);
                armR.localRotation = Quaternion.Lerp(armR.localRotation, Quaternion.Euler(-78f, -6f, 0f), 12f * Time.deltaTime);
            }
            else if (speedNormalized > 0.05f)
            {
                float s = Mathf.Sin(walkPhase) * 24f * Mathf.Clamp01(speedNormalized);
                armL.localRotation = Quaternion.Euler(-s, 0f, 0f);
                armR.localRotation = Quaternion.Euler(s, 0f, 0f);
            }
            else
            {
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
