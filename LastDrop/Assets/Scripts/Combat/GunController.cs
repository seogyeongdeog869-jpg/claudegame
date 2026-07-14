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

        /// 무기 장착. totalAmmo는 총 보유탄 — 탄창을 채우고 나머지가 예비탄.
        /// (탄창을 공짜로 채우던 탄약 복사 버그 방지: 항상 총량 보존)
        public void Equip(WeaponDef def, int totalAmmo)
        {
            Current = def;
            if (def != null)
            {
                MagAmmo = Mathf.Min(def.mag, totalAmmo);
                Reserve = totalAmmo - MagAmmo;
            }
            else { MagAmmo = 0; Reserve = 0; }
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
            Fx.Shell(mz - dir * 0.35f, transform.right);   // 탄피 배출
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

        // 무기별 고유 실루엣 모델 (개머리판/총열/탄창/가늠쇠/스코프)
        void BuildModel()
        {
            if (gunModel != null) Destroy(gunModel);
            if (Current == null || owner == null || owner.HandAnchor == null) return;

            gunModel = new GameObject("gun_" + Current.id);
            gunModel.transform.SetParent(owner.HandAnchor, false);
            Transform g = gunModel.transform;

            Color body = Current.color;
            Color dark = new Color(0.15f, 0.15f, 0.17f);
            Color metal = new Color(0.30f, 0.31f, 0.34f);
            Color wood = new Color(0.42f, 0.28f, 0.15f);
            float muzzleZ;

            string id = Current.id;
            if (id == "pistol")
            {
                PrimFactory.Box(g, new Vector3(0f, 0.03f, 0.10f), new Vector3(0.06f, 0.09f, 0.34f), metal, false, "slide");
                PrimFactory.Box(g, new Vector3(0f, -0.07f, 0.02f), new Vector3(0.055f, 0.15f, 0.09f), dark, false, "grip");
                PrimFactory.Box(g, new Vector3(0f, -0.02f, 0.12f), new Vector3(0.05f, 0.03f, 0.12f), dark, false, "guard");
                muzzleZ = 0.28f;
            }
            else if (id == "smg")
            {
                PrimFactory.Box(g, new Vector3(0f, 0f, 0.16f), new Vector3(0.07f, 0.11f, 0.52f), body, false, "receiver");
                PrimFactory.Box(g, new Vector3(0f, -0.16f, 0.06f), new Vector3(0.055f, 0.24f, 0.08f), dark, false, "mag");
                PrimFactory.Box(g, new Vector3(0f, -0.08f, -0.06f), new Vector3(0.05f, 0.13f, 0.08f), dark, false, "grip");
                PrimFactory.Box(g, new Vector3(0f, 0.01f, -0.22f), new Vector3(0.05f, 0.07f, 0.20f), metal, false, "stock");
                PrimFactory.Cylinder(g, new Vector3(0f, 0.005f, 0.48f), 0.045f, 0.16f, metal, false, "barrel").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                muzzleZ = 0.56f;
            }
            else if (id == "shotgun")
            {
                PrimFactory.Cylinder(g, new Vector3(0f, 0.02f, 0.35f), 0.06f, 0.75f, metal, false, "barrel").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                PrimFactory.Cylinder(g, new Vector3(0f, -0.05f, 0.30f), 0.055f, 0.45f, wood, false, "pump").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                PrimFactory.Box(g, new Vector3(0f, -0.01f, -0.05f), new Vector3(0.07f, 0.11f, 0.22f), body, false, "receiver");
                PrimFactory.Box(g, new Vector3(0f, -0.06f, -0.26f), new Vector3(0.06f, 0.13f, 0.24f), wood, false, "stock");
                muzzleZ = 0.72f;
            }
            else if (id == "ar")
            {
                PrimFactory.Box(g, new Vector3(0f, 0f, 0.10f), new Vector3(0.07f, 0.12f, 0.46f), body, false, "receiver");
                PrimFactory.Box(g, new Vector3(0f, 0.01f, 0.42f), new Vector3(0.06f, 0.08f, 0.28f), wood, false, "handguard");
                PrimFactory.Cylinder(g, new Vector3(0f, 0.015f, 0.62f), 0.04f, 0.22f, metal, false, "barrel").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                // 곡선 탄창 느낌 (기울인 박스)
                var mag = PrimFactory.Box(g, new Vector3(0f, -0.16f, 0.10f), new Vector3(0.055f, 0.24f, 0.09f), dark, false, "mag");
                mag.transform.localRotation = Quaternion.Euler(-14f, 0f, 0f);
                PrimFactory.Box(g, new Vector3(0f, -0.08f, -0.08f), new Vector3(0.05f, 0.13f, 0.08f), dark, false, "grip");
                PrimFactory.Box(g, new Vector3(0f, 0f, -0.30f), new Vector3(0.055f, 0.10f, 0.26f), wood, false, "stock");
                PrimFactory.Box(g, new Vector3(0f, 0.08f, 0.30f), new Vector3(0.02f, 0.05f, 0.02f), dark, false, "sightF");
                PrimFactory.Box(g, new Vector3(0f, 0.08f, -0.05f), new Vector3(0.04f, 0.04f, 0.03f), dark, false, "sightR");
                muzzleZ = 0.74f;
            }
            else if (id == "dmr")
            {
                PrimFactory.Box(g, new Vector3(0f, 0f, 0.12f), new Vector3(0.065f, 0.11f, 0.55f), body, false, "receiver");
                PrimFactory.Cylinder(g, new Vector3(0f, 0.01f, 0.62f), 0.04f, 0.42f, metal, false, "barrel").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                PrimFactory.Box(g, new Vector3(0f, -0.14f, 0.14f), new Vector3(0.05f, 0.18f, 0.08f), dark, false, "mag");
                PrimFactory.Box(g, new Vector3(0f, -0.03f, -0.30f), new Vector3(0.055f, 0.12f, 0.26f), body * 0.85f, false, "stock");
                var scope = PrimFactory.Cylinder(g, new Vector3(0f, 0.10f, 0.05f), 0.05f, 0.20f, dark, false, "scope");
                scope.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                muzzleZ = 0.84f;
            }
            else // sniper
            {
                PrimFactory.Box(g, new Vector3(0f, 0f, 0.15f), new Vector3(0.07f, 0.11f, 0.60f), body, false, "receiver");
                PrimFactory.Cylinder(g, new Vector3(0f, 0.01f, 0.75f), 0.045f, 0.60f, metal, false, "barrel").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                PrimFactory.Box(g, new Vector3(0f, -0.05f, -0.32f), new Vector3(0.06f, 0.14f, 0.30f), body * 0.8f, false, "stock");
                PrimFactory.Box(g, new Vector3(0.05f, 0.03f, -0.02f), new Vector3(0.05f, 0.03f, 0.10f), metal, false, "bolt");
                var scope = PrimFactory.Cylinder(g, new Vector3(0f, 0.11f, 0.08f), 0.06f, 0.30f, dark, false, "scope");
                scope.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                PrimFactory.Cylinder(g, new Vector3(0f, 0.11f, 0.24f), 0.075f, 0.05f, dark, false, "scopeF").transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
                // 양각대
                PrimFactory.Box(g, new Vector3(-0.05f, -0.10f, 0.55f), new Vector3(0.02f, 0.16f, 0.02f), metal, false, "bipodL").transform.localRotation = Quaternion.Euler(0f, 0f, 20f);
                PrimFactory.Box(g, new Vector3(0.05f, -0.10f, 0.55f), new Vector3(0.02f, 0.16f, 0.02f), metal, false, "bipodR").transform.localRotation = Quaternion.Euler(0f, 0f, -20f);
                muzzleZ = 1.05f;
            }

            var mzGo = new GameObject("muzzle");
            mzGo.transform.SetParent(g, false);
            mzGo.transform.localPosition = new Vector3(0f, 0.02f, muzzleZ);
            muzzle = mzGo.transform;
        }
    }
}
