using UnityEngine;

namespace LastDrop
{
    /// 총기 로직 공용부: 장착/발사(히트스캔)/재장전/총 모델. 플레이어와 봇이 함께 사용.
    public class GunController : MonoBehaviour
    {
        public WeaponDef Current { get; private set; }
        public int MagAmmo { get; private set; }
        public int Reserve { get; private set; }
        public bool Reloading { get; private set; }
        public float ReloadProgress { get; private set; }

        Combatant owner;
        GameObject gunModel;
        Transform muzzle;
        float fireTimer;
        float reloadTimer;

        void Awake() { owner = GetComponent<Combatant>(); }

        void Update()
        {
            if (fireTimer > 0f) fireTimer -= Time.deltaTime;
            if (Reloading)
            {
                reloadTimer -= Time.deltaTime;
                ReloadProgress = Current != null ? 1f - Mathf.Clamp01(reloadTimer / Current.reload) : 0f;
                if (reloadTimer <= 0f)
                {
                    Reloading = false;
                    int need = Current.mag - MagAmmo;
                    int take = Mathf.Min(need, Reserve);
                    MagAmmo += take;
                    Reserve -= take;
                }
            }
        }

        /// 무기 장착 (기존 무기는 호출자가 드롭 처리)
        public void Equip(WeaponDef def, int reserveAmmo)
        {
            Current = def;
            MagAmmo = def != null ? def.mag : 0;
            Reserve = reserveAmmo;
            Reloading = false;
            fireTimer = 0f;
            BuildModel();
        }

        public void AddReserve(int n) { Reserve += n; }

        public bool CanFire { get { return Current != null && !Reloading && MagAmmo > 0 && fireTimer <= 0f; } }
        public bool NeedsReload { get { return Current != null && MagAmmo <= 0 && Reserve > 0; } }

        public void StartReload()
        {
            if (Current == null || Reloading || MagAmmo >= Current.mag || Reserve <= 0) return;
            Reloading = true;
            reloadTimer = Current.reload;
            ReloadProgress = 0f;
            AudioSynth.PlayReload(transform.position);
        }

        /// 발사. dir은 정규화된 조준 방향, spreadDeg는 최종 산탄각.
        /// 성공 시 true (탄 소모/이펙트/판정 포함).
        public bool Fire(Vector3 origin, Vector3 dir, float spreadDeg)
        {
            if (!CanFire) return false;
            fireTimer = Current.rof;
            MagAmmo--;

            for (int p = 0; p < Current.pellets; p++)
            {
                Vector3 d = ApplySpread(dir, spreadDeg);
                FireRay(origin, d);
            }

            Vector3 mz = muzzle != null ? muzzle.position : origin + dir * 0.8f;
            Fx.MuzzleFlash(mz, dir);
            AudioSynth.PlayShot(Current.soundKind, mz, owner != null && owner.IsPlayer);
            return true;
        }

        void FireRay(Vector3 origin, Vector3 dir)
        {
            Vector3 end = origin + dir * Current.range;
            RaycastHit[] hits = Physics.RaycastAll(origin, dir, Current.range);
            // 가장 가까운 유효 히트 (자기 자신 제외 — Combatant 컴포넌트로 판별)
            float best = float.MaxValue;
            RaycastHit bestHit = new RaycastHit();
            bool found = false;
            for (int i = 0; i < hits.Length; i++)
            {
                if (hits[i].collider == null) continue;
                var hitC = hits[i].collider.GetComponentInParent<Combatant>();
                if (hitC != null && hitC == owner) continue;   // 자기 몸
                if (hits[i].distance < best)
                {
                    best = hits[i].distance;
                    bestHit = hits[i];
                    found = true;
                }
            }

            if (found)
            {
                end = bestHit.point;
                var target = bestHit.collider.GetComponentInParent<Combatant>();
                if (target != null && !target.Dead)
                {
                    // 캡슐 상단 22% = 헤드샷
                    float localY = bestHit.point.y - target.transform.position.y;
                    bool headshot = localY > target.BodyHeight * 0.78f;
                    target.TakeDamage(Current.dmg, owner, Current.name, headshot, bestHit.point);
                }
                else
                {
                    Fx.Impact(bestHit.point, bestHit.normal);
                }
            }

            Vector3 mz = muzzle != null ? muzzle.position : origin + dir * 0.8f;
            Fx.Tracer(mz, end);
        }

        static Vector3 ApplySpread(Vector3 dir, float spreadDeg)
        {
            if (spreadDeg <= 0.001f) return dir;
            Vector3 rnd = Random.insideUnitSphere;
            Vector3 axis = Vector3.Cross(dir, rnd);
            if (axis.sqrMagnitude < 0.0001f) axis = Vector3.up;
            float ang = Random.Range(0f, spreadDeg);
            return Quaternion.AngleAxis(ang, axis.normalized) * dir;
        }

        // 간단한 총 모델 (본체 + 총열 + 탄창)
        void BuildModel()
        {
            if (gunModel != null) Destroy(gunModel);
            if (Current == null || owner == null || owner.HandAnchor == null) return;

            gunModel = new GameObject("gun_" + Current.id);
            gunModel.transform.SetParent(owner.HandAnchor, false);
            Transform g = gunModel.transform;

            float len = Current.id == "sniper" ? 1.1f : Current.id == "pistol" ? 0.35f : 0.75f;
            PrimFactory.Box(g, new Vector3(0f, 0f, len * 0.25f), new Vector3(0.09f, 0.14f, len), Current.color, false, "body");
            PrimFactory.Box(g, new Vector3(0f, -0.10f, 0.05f), new Vector3(0.07f, 0.16f, 0.09f), Current.color * 0.7f, false, "grip");
            PrimFactory.Box(g, new Vector3(0f, -0.12f, len * 0.35f), new Vector3(0.06f, 0.14f, 0.07f), new Color(0.2f, 0.2f, 0.2f), false, "mag");
            var mzGo = new GameObject("muzzle");
            mzGo.transform.SetParent(g, false);
            mzGo.transform.localPosition = new Vector3(0f, 0.02f, len * 0.78f);
            muzzle = mzGo.transform;
        }
    }
}
