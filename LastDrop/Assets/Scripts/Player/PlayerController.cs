using UnityEngine;

namespace LastDrop
{
    /// 플레이어: TPS 이동/카메라, 수송기 강하→낙하산, 사격/ADS/재장전, 파밍, 회복.
    public class PlayerController : MonoBehaviour
    {
        public static PlayerController I;

        public enum Move { InPlane, Freefall, Parachute, Ground }
        public Move MoveState { get; private set; }

        public Combatant C { get; private set; }

        // 인벤 (간단): 무기 2슬롯 + 회복템 수량
        public WeaponDef[] Slots = new WeaponDef[2];
        public int[] SlotReserve = new int[2];
        public int ActiveSlot;
        public int Bandages, Medkits;

        // 회복 채널링
        public bool Healing { get; private set; }
        public float HealProgress { get; private set; }
        float healTime, healDur;
        bool healIsMedkit;

        // 카메라
        Camera cam;
        Transform camPivot;
        float yaw, pitch;
        float recoilKick;
        float shakeAmt;
        public bool Aiming { get; private set; }

        // 물리
        Vector3 vel;
        Transform chute;                 // 낙하산 비주얼
        bool sprinting;
        float bobPhase;
        float stepTimer;                 // 발소리 간격

        public LootItem NearLoot { get; private set; }

        void Awake()
        {
            I = this;
            C = GetComponent<Combatant>();
        }

        void OnDestroy() { if (I == this) I = null; }

        public static PlayerController Create(Transform parent)
        {
            var go = new GameObject("Player");
            go.transform.SetParent(parent, false);
            var c = go.AddComponent<Combatant>();
            var pc = go.AddComponent<PlayerController>();
            c.IsPlayer = true;
            c.DisplayName = "나";
            c.BuildBody(new Color(0.85f, 0.55f, 0.15f));
            pc.SetupCamera();
            return pc;
        }

        void SetupCamera()
        {
            cam = Camera.main;
            if (cam == null)
            {
                var cg = new GameObject("Main Camera");
                cam = cg.AddComponent<Camera>();
                cg.AddComponent<AudioListener>();
            }
            if (cam.GetComponent<AudioListener>() == null) cam.gameObject.AddComponent<AudioListener>();
            cam.fieldOfView = Config.CAM_FOV;
            cam.nearClipPlane = 0.05f;
            cam.farClipPlane = 1200f;
            cam.cullingMask = ~(1 << Config.LAYER_MINIMAP);

            var pv = new GameObject("camPivot");
            pv.transform.SetParent(transform, false);
            pv.transform.localPosition = new Vector3(0f, 1.62f, 0f);
            camPivot = pv.transform;
        }

        /// 수송기 탑승 상태로 시작
        public void BoardPlane()
        {
            MoveState = Move.InPlane;
            C.CC.enabled = false;
            vel = Vector3.zero;
        }

        void Update()
        {
            if (Game.I == null) return;
            var st = Game.I.State;
            if (st != MatchState.Playing && st != MatchState.Plane) return;
            if (C.Dead) return;
            if (Game.I.Paused) return;

            ReadLook();

            switch (MoveState)
            {
                case Move.InPlane: TickPlane(); break;
                case Move.Freefall: TickFall(false); break;
                case Move.Parachute: TickFall(true); break;
                case Move.Ground: TickGround(); break;
            }

            UpdateCamera();
        }

        // ── 시점 ─────────────────────────────────
        void ReadLook()
        {
            yaw += Input.GetAxis("Mouse X") * Config.MOUSE_SENS;
            pitch -= Input.GetAxis("Mouse Y") * Config.MOUSE_SENS;
            pitch = Mathf.Clamp(pitch, -70f, 80f);
            transform.rotation = Quaternion.Euler(0f, yaw, 0f);
        }

        void UpdateCamera()
        {
            if (cam == null || camPivot == null) return;

            // 반동 복귀 + 흔들림 감쇠
            recoilKick = Mathf.MoveTowards(recoilKick, 0f, Time.deltaTime * 8f);
            shakeAmt = Mathf.MoveTowards(shakeAmt, 0f, Time.deltaTime * 3f);

            float usePitch = pitch - recoilKick * 3.5f;
            Quaternion rot = Quaternion.Euler(usePitch, yaw, 0f);

            float dist = MoveState == Move.Ground ? Config.CAM_DIST : 6.5f;
            if (Aiming) dist = 1.6f;

            Vector3 pivot = camPivot.position;
            Vector3 back = rot * Vector3.back;
            Vector3 shoulder = rot * Vector3.right * (Aiming ? 0.55f : 0.42f);

            // 카메라 벽 통과 방지
            Vector3 wantPos = pivot + back * dist + shoulder;
            RaycastHit hit;
            if (Physics.SphereCast(pivot, 0.22f, (wantPos - pivot).normalized, out hit, dist + 0.3f))
                wantPos = pivot + (wantPos - pivot).normalized * Mathf.Max(0.4f, hit.distance - 0.15f);

            // 흔들림
            if (shakeAmt > 0.001f)
                wantPos += new Vector3(Random.Range(-1f, 1f), Random.Range(-1f, 1f), 0f) * shakeAmt * 0.05f;

            cam.transform.position = wantPos;
            cam.transform.rotation = rot;

            // 헤드밥 (지상 이동 시 카메라 피벗 미세 상하)
            float moveSpd = new Vector2(vel.x, vel.z).magnitude;
            if (MoveState == Move.Ground && moveSpd > 1f && C.CC.isGrounded)
            {
                bobPhase += Time.deltaTime * (sprinting ? 13f : 9f);
                camPivot.localPosition = new Vector3(0f, 1.62f + Mathf.Sin(bobPhase) * (sprinting ? 0.05f : 0.028f), 0f);
            }
            else
                camPivot.localPosition = Vector3.Lerp(camPivot.localPosition, new Vector3(0f, 1.62f, 0f), Time.deltaTime * 6f);

            // ADS/질주 FOV
            float targetFov = Aiming && ActiveDef() != null ? ActiveDef().adsFov
                : Config.CAM_FOV + (sprinting ? 7f : 0f);
            cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, targetFov, Time.deltaTime * 10f);

            // 캐릭터 모델에 조준 피치 반영 (총이 위아래로)
            if (C != null) C.SetAimPitch(pitch);
        }

        public void Shake(float amt) { shakeAmt = Mathf.Min(1f, shakeAmt + amt); }

        // ── 수송기 / 낙하 ─────────────────────────
        void TickPlane()
        {
            var plane = DropPlane.I;
            if (plane == null) { StartFreefall(); return; }
            transform.position = plane.transform.position + Vector3.down * 1f;

            if (plane.Done) { StartFreefall(); return; }
            if (Input.GetKeyDown(KeyCode.Space) && plane.OverMap())
                StartFreefall();
        }

        void StartFreefall()
        {
            MoveState = Move.Freefall;
            vel = DropPlane.I != null ? DropPlane.I.Velocity * 0.4f : Vector3.zero;
            AudioSynth.SetWind(true, 0.6f);
            Events.Notify("강하! (SPACE: 낙하산)");
        }

        void TickFall(bool para)
        {
            float ground = TerrainGen.Height(transform.position.x, transform.position.z);
            float alt = transform.position.y - ground;

            // 조종
            Vector3 fwd = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
            Vector3 right = Quaternion.Euler(0f, yaw, 0f) * Vector3.right;
            float ix = Input.GetAxisRaw("Horizontal");
            float iz = Input.GetAxisRaw("Vertical");
            float glide = para ? Config.PARA_GLIDE : Config.FREEFALL_GLIDE;
            Vector3 hVel = (fwd * iz + right * ix).normalized * glide;
            float fall = para ? Config.PARA_FALL : Config.FREEFALL_SPEED;

            vel = Vector3.Lerp(vel, hVel + Vector3.down * fall, Time.deltaTime * 2.2f);
            transform.position += vel * Time.deltaTime;

            AudioSynth.SetWind(true, para ? 0.25f : 0.6f);

            // 낙하산 전개
            if (!para && (Input.GetKeyDown(KeyCode.Space) || alt <= Config.PARA_AUTO_ALT))
                OpenChute();

            // 착지
            if (alt <= 0.2f)
            {
                transform.position = new Vector3(transform.position.x, ground + 0.05f, transform.position.z);
                Land();
            }
        }

        void OpenChute()
        {
            MoveState = Move.Parachute;
            if (chute == null)
            {
                var root = new GameObject("chute");
                root.transform.SetParent(transform, false);
                root.transform.localPosition = new Vector3(0f, 3.6f, 0f);
                var canopy = PrimFactory.Sphere(root.transform, Vector3.zero, 4.2f, new Color(0.9f, 0.35f, 0.2f), false, "canopy");
                canopy.transform.localScale = new Vector3(4.2f, 1.6f, 4.2f);
                chute = root.transform;
            }
        }

        void Land()
        {
            MoveState = Move.Ground;
            if (chute != null) { Destroy(chute.gameObject); chute = null; }
            vel = Vector3.zero;
            C.CC.enabled = true;
            AudioSynth.SetWind(false, 0f);
            Fx.LandDust(transform.position);
            Events.Notify("착지 — 무기를 찾아라!");
        }

        // ── 지상 ─────────────────────────────────
        void TickGround()
        {
            float dt = Time.deltaTime;

            // 이동
            float ix = Input.GetAxisRaw("Horizontal");
            float iz = Input.GetAxisRaw("Vertical");
            Vector3 fwd = transform.forward, right = transform.right;
            Vector3 wish = (fwd * iz + right * ix);
            if (wish.sqrMagnitude > 1f) wish.Normalize();

            Aiming = Input.GetMouseButton(1) && ActiveDef() != null && !Healing;
            sprinting = Input.GetKey(KeyCode.LeftShift) && iz > 0.1f && !Aiming && !Healing;
            float speed = Healing ? Config.ADS_SPEED * 0.7f : Aiming ? Config.ADS_SPEED : sprinting ? Config.SPRINT_SPEED : Config.WALK_SPEED;

            if (C.CC.isGrounded)
            {
                vel.x = wish.x * speed;
                vel.z = wish.z * speed;
                vel.y = -2f;
                if (Input.GetKeyDown(KeyCode.Space) && !Healing) vel.y = Config.JUMP_VEL;
            }
            else
            {
                vel.y -= Config.GRAVITY * dt;
                vel.x = Mathf.Lerp(vel.x, wish.x * speed, dt * 3f);
                vel.z = Mathf.Lerp(vel.z, wish.z * speed, dt * 3f);
            }
            C.CC.Move(vel * dt);
            float spdNorm = new Vector2(vel.x, vel.z).magnitude / Config.SPRINT_SPEED;
            C.SetMoveAnim(spdNorm);

            // 발소리
            if (C.CC.isGrounded && spdNorm > 0.25f)
            {
                stepTimer -= dt;
                if (stepTimer <= 0f)
                {
                    stepTimer = sprinting ? 0.32f : 0.46f;
                    AudioSynth.PlayFootstep();
                }
            }

            // 무기 슬롯
            if (Input.GetKeyDown(KeyCode.Alpha1)) SwitchSlot(0);
            if (Input.GetKeyDown(KeyCode.Alpha2)) SwitchSlot(1);

            // 사격
            var def = ActiveDef();
            if (def != null && !Healing)
            {
                bool trigger = def.auto ? Input.GetMouseButton(0) : Input.GetMouseButtonDown(0);
                if (trigger && C.Gun.CanFire) FireOnce(def);
                if (Input.GetKeyDown(KeyCode.R) || (C.Gun.NeedsReload && Input.GetMouseButtonDown(0)))
                    C.Gun.StartReload();
            }

            // 파밍
            ScanLoot();
            if (Input.GetKeyDown(KeyCode.E) && NearLoot != null) PickUp(NearLoot);

            // 회복
            if (Input.GetKeyDown(KeyCode.Alpha3) && Bandages > 0 && !Healing) StartHeal(false);
            if (Input.GetKeyDown(KeyCode.Alpha4) && Medkits > 0 && !Healing) StartHeal(true);
            if (Healing) TickHeal(dt);

            // 자기장 피해
            if (Zone.I != null && !Zone.I.IsInside(transform.position))
                C.TakeEnvDamage(Zone.I.DamagePerSec * dt);
        }

        WeaponDef ActiveDef() { return Slots[ActiveSlot]; }

        void FireOnce(WeaponDef def)
        {
            // 조준점: 화면 중앙 레이 → 원거리 목표점
            Vector3 origin = C.AimOrigin;
            Vector3 aimDir = cam != null ? cam.transform.forward : transform.forward;
            // 카메라와 총구 시차 보정: 카메라 레이가 향하는 지점을 향해 발사
            Vector3 target = (cam != null ? cam.transform.position : origin) + aimDir * def.range;
            Vector3 dir = (target - origin).normalized;

            float spread = Aiming ? def.spreadAds : def.spreadHip;
            if (new Vector2(vel.x, vel.z).magnitude > 6f) spread *= 1.6f;   // 달리며 쏘면 부정확

            if (C.Gun.Fire(origin, dir, spread))
            {
                recoilKick = Mathf.Min(3f, recoilKick + def.recoil * 0.5f);
                pitch -= def.recoil * Random.Range(0.5f, 0.9f);
                yaw += Random.Range(-0.4f, 0.4f) * def.recoil;
                Shake(def.recoil * 0.25f);
            }
        }

        void SwitchSlot(int i)
        {
            if (i == ActiveSlot || Slots[i] == null) return;
            SaveActiveAmmo();
            ActiveSlot = i;
            C.Gun.Equip(Slots[i], SlotReserve[i]);
        }

        void SaveActiveAmmo()
        {
            if (Slots[ActiveSlot] != null) SlotReserve[ActiveSlot] = C.Gun.Reserve + C.Gun.MagAmmo;
        }

        void ScanLoot()
        {
            NearLoot = null;
            float best = 2.3f;
            for (int i = 0; i < LootItem.All.Count; i++)
            {
                var l = LootItem.All[i];
                if (l == null) continue;
                float d = Vector3.Distance(l.transform.position, transform.position);
                if (d < best) { best = d; NearLoot = l; }
            }
        }

        void PickUp(LootItem loot)
        {
            if (loot.Kind == LootKind.Weapon)
            {
                var def = WeaponDefs.Get(loot.Id);
                if (def == null) return;
                // 빈 슬롯 우선, 없으면 현재 슬롯 교체(기존 무기 드롭)
                int slot = Slots[0] == null ? 0 : Slots[1] == null ? 1 : ActiveSlot;
                if (Slots[slot] != null)
                    LootItem.Spawn(transform.position + transform.forward * 0.8f + Vector3.up * 0.4f, LootKind.Weapon, Slots[slot].id);
                SaveActiveAmmo();
                Slots[slot] = def;
                SlotReserve[slot] = def.mag * 3;   // 총 보유탄 (탄창 1 + 예비 2)
                ActiveSlot = slot;
                C.Gun.Equip(def, SlotReserve[slot]);
                AudioSynth.PlayPickup(transform.position);
                Destroy(loot.gameObject);
            }
            else if (loot.Kind == LootKind.Ammo)
            {
                C.Gun.AddReserve(30);
                AudioSynth.PlayPickup(transform.position);
                Destroy(loot.gameObject);
            }
            else if (loot.Kind == LootKind.Heal)
            {
                if (loot.Id == "medkit") Medkits++; else Bandages++;
                AudioSynth.PlayPickup(transform.position);
                Destroy(loot.gameObject);
            }
            else if (loot.Kind == LootKind.Armor)
            {
                if (C.EquipArmor(loot.ArmorLevel()))
                {
                    Events.Notify("방탄복 Lv" + C.ArmorLevel + " 장착");
                    AudioSynth.PlayPickup(transform.position);
                    Destroy(loot.gameObject);
                }
                else Events.Notify("이미 더 좋은 방탄복 착용 중");
            }
        }

        void StartHeal(bool medkit)
        {
            Healing = true;
            healIsMedkit = medkit;
            healDur = medkit ? 6f : 3f;
            healTime = 0f;
        }

        void TickHeal(float dt)
        {
            healTime += dt;
            HealProgress = healTime / healDur;
            if (healTime >= healDur)
            {
                Healing = false;
                if (healIsMedkit) { Medkits--; C.Heal(100f); }
                else { Bandages--; C.Heal(25f); }
                AudioSynth.PlayPickup(transform.position);
            }
        }
    }
}
