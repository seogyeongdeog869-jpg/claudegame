using UnityEngine;
using UnityEngine.Rendering;

namespace Riftline
{
    /// <summary>
    /// First-person weapon + gloved arms, fully procedural animation: equip, sway, bob, recoil kick, slide/bolt,
    /// reload (magazine out/in), ADS alignment to the sight, knife swings, inspect, spike/ability hands.
    /// The whole rig is scaled down (see <see cref="Scale"/>) so it never clips into walls while looking identical on screen.
    /// </summary>
    public class Viewmodel : MonoBehaviour
    {
        public const float Scale = 0.25f;

        public static Viewmodel Instance { get; private set; }

        Combatant owner;
        Transform pivot, anchor;
        GameObject item;
        Transform muzzle, eject, leftHand, sightCam, mag, slide, bolt;
        Vector3 magRest, slideRest, boltRest;
        Transform forearmR, forearmL;
        WeaponDef def;
        Color accent = Color.cyan;

        Vector2 swayPos, swayVel;
        Vector3 kickPos, kickPosVel, kickRot, kickRotVel;
        float equipT = 1f, equipDur = 0.5f, inspectT = -1f, slashT = -1f, slashSide = 1f, slideT = 1f, bobPhase;
        bool heavySlash;
        Kind kind;

        enum Kind { None, Weapon, Knife, Spike, Ability, Blades }

        public Vector3 MuzzlePosition => muzzle != null ? muzzle.position : transform.position + transform.forward * 0.4f;

        public static Viewmodel Create(Transform camera, Combatant owner)
        {
            var go = new GameObject("Viewmodel");
            go.transform.SetParent(camera, false);
            go.transform.localScale = Vector3.one * Scale;
            var vm = go.AddComponent<Viewmodel>();
            vm.owner = owner;
            vm.accent = owner.Agent != null ? owner.Agent.Color : Color.cyan;
            vm.pivot = new GameObject("Pivot").transform;
            vm.pivot.SetParent(go.transform, false);
            vm.anchor = new GameObject("Anchor").transform;
            vm.anchor.SetParent(vm.pivot, false);
            owner.Weapons.Equipped += vm.OnEquipped;
            owner.Weapons.Fired += vm.OnFired;
            owner.Weapons.ReloadStarted += vm.OnReload;
            Instance = vm;
            vm.OnEquipped(owner.Weapons.Current);
            return vm;
        }

        void OnDestroy()
        {
            if (owner != null)
            {
                owner.Weapons.Equipped -= OnEquipped;
                owner.Weapons.Fired -= OnFired;
                owner.Weapons.ReloadStarted -= OnReload;
            }
            if (Instance == this) Instance = null;
        }

        public void Inspect()
        {
            if (kind == Kind.Weapon || kind == Kind.Knife) inspectT = 0f;
        }

        void Clear()
        {
            if (item != null) Destroy(item);
            item = null;
            muzzle = eject = leftHand = sightCam = mag = slide = bolt = forearmR = forearmL = null;
        }

        void OnEquipped(WeaponInstance w)
        {
            Clear();
            inspectT = -1f;
            var weapons = owner.Weapons;
            if (weapons.SpikeInHand) { BuildSpike(); equipDur = 0.5f; }
            else if (weapons.Holstered) { BuildAbilityHands(); equipDur = 0.25f; }
            else if (w != null)
            {
                def = w.Def;
                equipDur = Mathf.Max(0.25f, def.EquipTime);
                if (def.Class == WeaponClass.Ultimate) BuildBlades();
                else BuildWeapon(def);
            }
            equipT = 0f;
            string snd = kind == Kind.Knife ? "wpn_equip_knife" : def != null && def.Class == WeaponClass.Sidearm ? "wpn_equip_pistol" : "wpn_equip_rifle";
            if (kind == Kind.Weapon || kind == Kind.Knife) AudioManager.Instance?.PlayLocal(snd, 0.6f);
        }

        GameObject Spawn(string model, Transform parent)
        {
            var prefab = AssetLibrary.Model(model);
            if (prefab == null) return null;
            var go = Instantiate(prefab, parent, false);
            foreach (var c in go.GetComponentsInChildren<Collider>()) Destroy(c);
            foreach (var r in go.GetComponentsInChildren<Renderer>())
            {
                MaterialLibrary.Resolve(r, true);
                r.shadowCastingMode = ShadowCastingMode.Off;
                r.receiveShadows = true;
                TintAccent(r);
            }
            return go;
        }

        void TintAccent(Renderer r)
        {
            var mats = r.sharedMaterials;
            for (int i = 0; i < mats.Length; i++)
            {
                if (mats[i] == null || !mats[i].name.StartsWith("M_FP_Accent")) continue;
                var m = new Material(mats[i]);
                MaterialLibrary.SetEmission(m, accent, 4f);
                mats[i] = m;
            }
            r.sharedMaterials = mats;
        }

        void AttachArms(bool left)
        {
            var arm = Spawn("FP/FP_Arm_R", item.transform);
            if (arm != null) forearmR = CharacterBody.FindChild(arm.transform, "Forearm");
            if (!left) return;
            var lArm = Spawn("FP/FP_Arm_L", leftHand != null ? leftHand : item.transform);
            if (lArm != null)
            {
                if (leftHand == null) lArm.transform.localPosition = new Vector3(0f, 0.03f, 0.28f);
                forearmL = CharacterBody.FindChild(lArm.transform, "Forearm");
            }
        }

        void BuildWeapon(WeaponDef d)
        {
            item = new GameObject("VM_" + d.Name);
            item.transform.SetParent(anchor, false);
            var model = Spawn(d.Model, item.transform);
            kind = d.Class == WeaponClass.Melee ? Kind.Knife : Kind.Weapon;
            if (model != null)
            {
                var t = model.transform;
                muzzle = CharacterBody.FindChild(t, "Muzzle");
                eject = CharacterBody.FindChild(t, "Eject");
                leftHand = CharacterBody.FindChild(t, "LeftHand");
                sightCam = CharacterBody.FindChild(t, "SightCam");
                mag = CharacterBody.FindChild(t, "Mag");
                slide = CharacterBody.FindChild(t, "Slide");
                bolt = CharacterBody.FindChild(t, "Bolt");
                if (mag != null) magRest = mag.localPosition;
                if (slide != null) slideRest = slide.localPosition;
                if (bolt != null) boltRest = bolt.localPosition;
            }
            AttachArms(kind == Kind.Weapon);
        }

        void BuildSpike()
        {
            kind = Kind.Spike;
            item = new GameObject("VM_Spike");
            item.transform.SetParent(anchor, false);
            var spike = Spawn("Props/P_Spike", item.transform);
            if (spike != null)
            {
                var handle = CharacterBody.FindChild(spike.transform, "Handle");
                if (handle != null) spike.transform.localPosition = -handle.localPosition;
            }
            AttachArms(false);
        }

        void BuildAbilityHands()
        {
            kind = Kind.Ability;
            item = new GameObject("VM_Ability");
            item.transform.SetParent(anchor, false);
            var ab = owner.Abilities.Equipped;
            var color = ab != null ? ab.Color : accent;
            var orb = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            Destroy(orb.GetComponent<Collider>());
            orb.transform.SetParent(item.transform, false);
            orb.transform.localPosition = new Vector3(-0.03f, 0.03f, 0.055f);
            orb.transform.localScale = Vector3.one * 0.075f;
            var r = orb.GetComponent<Renderer>();
            r.sharedMaterial = MaterialLibrary.Emissive("AbilityOrb_" + ColorUtility.ToHtmlStringRGB(color), color, 6f);
            r.shadowCastingMode = ShadowCastingMode.Off;
            AttachArms(false);
        }

        void BuildBlades()
        {
            kind = Kind.Blades;
            item = new GameObject("VM_Blades");
            item.transform.SetParent(anchor, false);
            var mat = MaterialLibrary.Emissive("VoltBlade", UITheme.Hex("00E5FF"), 7f);
            for (int i = 0; i < 3; i++)
            {
                var b = GameObject.CreatePrimitive(PrimitiveType.Cube);
                Destroy(b.GetComponent<Collider>());
                b.transform.SetParent(item.transform, false);
                b.transform.localPosition = new Vector3((i - 1) * 0.03f, 0.052f, 0.052f);
                b.transform.localRotation = Quaternion.Euler(30f, 0f, (i - 1) * -22f);
                b.transform.localScale = new Vector3(0.012f, 0.16f, 0.004f);
                var r = b.GetComponent<Renderer>();
                r.sharedMaterial = mat;
                r.shadowCastingMode = ShadowCastingMode.Off;
            }
            AttachArms(false);
        }

        void OnFired(WeaponDef d)
        {
            if (d.Class == WeaponClass.Melee)
            {
                slashT = 0f;
                slashSide = -slashSide;
                heavySlash = owner.Weapons.AltHeld;
                return;
            }
            float k = owner.Weapons.Aiming ? 0.5f : 1f;
            kickPosVel += new Vector3(Random.Range(-0.1f, 0.1f), 0.05f, -1f) * (d.KickBack * 38f * k);
            kickRotVel += new Vector3(-d.KickPitch * 30f * k, Random.Range(-1f, 1f) * d.KickPitch * 6f, Random.Range(-1f, 1f) * d.KickPitch * 8f);
            slideT = 0f;
            inspectT = -1f;
            var fx = FxManager.Instance;
            if (fx == null || muzzle == null) return;
            if (d.Class == WeaponClass.Ultimate) return;
            fx.Play(d.Silenced ? FxType.MuzzleSilenced : FxType.MuzzleFlash, muzzle.position, muzzle.rotation, Scale * 0.8f);
            if (!d.Silenced) fx.Light(muzzle.position + muzzle.forward * 0.05f, new Color(1f, 0.72f, 0.4f), 2.2f, 5f, 0.05f);
            if (eject != null && d.Class != WeaponClass.Shotgun)
                fx.Play(FxType.ShellEject, eject.position, Quaternion.LookRotation(eject.right * -1f + eject.up * 0.6f), Scale);
            CameraShake.Add(d.ShakeOnFire);
            if (d.Class != WeaponClass.Shotgun && Random.value < 0.35f)
                Tween.Delay(0.45f, () => AudioManager.Instance?.PlayLocal("wpn_shell_" + Random.Range(1, 4), 0.25f, 0.1f));
        }

        void OnReload(WeaponDef d)
        {
            inspectT = -1f;
            AudioManager.Instance?.PlayLocal("wpn_mag_out", 0.8f);
            Tween.Delay(d.ReloadTime * 0.55f, () => { if (this != null) AudioManager.Instance?.PlayLocal("wpn_mag_in", 0.8f); });
            string end = d.Class == WeaponClass.Sidearm ? "wpn_slide_rack" : d.Class == WeaponClass.Sniper ? "wpn_sniper_bolt" : "wpn_bolt_release";
            Tween.Delay(d.ReloadTime * 0.85f, () => { if (this != null) AudioManager.Instance?.PlayLocal(end, 0.8f); });
        }

        public void AddSway(Vector2 lookDegrees)
        {
            swayVel -= lookDegrees * 0.9f;
        }

        void LateUpdate()
        {
            if (owner == null || item == null) return;
            float dt = Time.deltaTime;
            var w = owner.Weapons;
            bool hidden = !owner.Alive || (def != null && def.Scoped && w.AdsBlend > 0.85f && kind == Kind.Weapon);
            item.SetActive(!hidden);
            if (hidden) return;

            equipT = Mathf.Min(1f, equipT + dt / equipDur);
            float e = Ease.Evaluate(EaseType.OutCubic, equipT);

            // springs
            swayVel += (-swayPos * 60f - swayVel * 11f) * dt;
            swayPos += swayVel * dt;
            swayPos = Vector2.ClampMagnitude(swayPos, 6f);
            kickPosVel += (-kickPos * 260f - kickPosVel * 22f) * dt;
            kickPos += kickPosVel * dt;
            kickRotVel += (-kickRot * 230f - kickRotVel * 20f) * dt;
            kickRot += kickRotVel * dt;

            var m = owner.Motor;
            float speed = m.Grounded ? m.HorizontalSpeed : 0f;
            bobPhase += speed * dt * 2.2f;
            float ads = w.AdsBlend;
            float bob = Mathf.Clamp01(speed / 6.75f) * (1f - ads * 0.85f);
            float breathe = Mathf.Sin(Time.time * 1.6f) * 0.004f * (1f - ads);

            bool held = def != null && kind != Kind.Spike && kind != Kind.Ability;
            Vector3 hip = held ? def.HipPosition : kind == Kind.Spike ? new Vector3(0.26f, -0.18f, 0.44f) : new Vector3(0.19f, -0.17f, 0.36f);
            Quaternion hipRot = held ? Quaternion.Slerp(Quaternion.Euler(def.HipEuler), Quaternion.identity, ads) : Quaternion.identity;
            Vector3 adsPos = sightCam != null ? -sightCam.localPosition : new Vector3(0f, -0.07f, 0.24f);
            Vector3 pos = Vector3.Lerp(hip, adsPos, ads);
            pos += new Vector3(Mathf.Sin(bobPhase) * 0.012f, -Mathf.Abs(Mathf.Cos(bobPhase)) * 0.014f + breathe, 0f) * (bob + 0.0001f);
            pos += new Vector3(swayPos.x * 0.004f, swayPos.y * 0.004f, 0f) * (1f - ads * 0.7f);
            pos += new Vector3(0f, -0.04f * m.CrouchAmount, 0f) * (1f - ads);
            pos += kickPos * 0.01f;
            Quaternion rot = hipRot * Quaternion.Euler(kickRot.x * 0.1f - swayPos.y * 1.2f, kickRot.y * 0.1f + swayPos.x * 1.4f, kickRot.z * 0.1f + swayPos.x * 2f);

            // equip: rise from below
            pos += new Vector3(0f, -0.28f, -0.1f) * (1f - e);
            rot = Quaternion.Euler(45f * (1f - e), 0f, -20f * (1f - e)) * rot;

            if (w.Reloading) ApplyReload(ref pos, ref rot, w.ReloadProgress);
            else ResetMag();
            if (slashT >= 0f) ApplySlash(ref pos, ref rot, dt);
            if (inspectT >= 0f) ApplyInspect(ref pos, ref rot, dt);
            if (kind == Kind.Ability) pos += new Vector3(0f, Mathf.Sin(Time.time * 3f) * 0.006f, 0f);

            slideT = Mathf.Min(1f, slideT + dt * 14f);
            float sk = Mathf.Sin(Mathf.Clamp01(slideT) * Mathf.PI);
            if (slide != null) slide.localPosition = slideRest + Vector3.back * (0.03f * sk);
            if (bolt != null && def != null && def.Class != WeaponClass.Sniper) bolt.localPosition = boltRest + Vector3.back * (0.04f * sk);

            anchor.localPosition = pos;
            anchor.localRotation = rot;
            AimForearms();
        }

        void ApplyReload(ref Vector3 pos, ref Quaternion rot, float t)
        {
            float lower = Mathf.Sin(Mathf.Clamp01(t) * Mathf.PI);
            pos += new Vector3(-0.02f, -0.05f, -0.03f) * lower;
            rot *= Quaternion.Euler(-12f * lower, 8f * lower, 28f * lower);
            if (mag == null) return;
            float o = Mathf.Clamp01((t - 0.1f) / 0.2f) - Mathf.Clamp01((t - 0.55f) / 0.2f);
            mag.localPosition = magRest + new Vector3(0f, -0.22f, 0.02f) * Ease.Evaluate(EaseType.InOutCubic, o);
            if (bolt != null && def != null && def.Class == WeaponClass.Sniper)
                bolt.localPosition = boltRest + Vector3.back * (0.08f * Mathf.Clamp01((t - 0.8f) / 0.1f) * Mathf.Clamp01((1f - t) / 0.08f));
        }

        void ResetMag()
        {
            if (mag != null) mag.localPosition = magRest;
        }

        void ApplySlash(ref Vector3 pos, ref Quaternion rot, float dt)
        {
            slashT += dt / (heavySlash ? 0.55f : 0.35f);
            if (slashT >= 1f) { slashT = -1f; return; }
            float s = Mathf.Sin(slashT * Mathf.PI);
            if (heavySlash)
            {
                pos += new Vector3(-0.06f, 0.02f, 0.14f) * s;
                rot *= Quaternion.Euler(-30f * s, 0f, 0f);
            }
            else
            {
                float a = Mathf.Lerp(-1f, 1f, Ease.Evaluate(EaseType.InOutCubic, slashT)) * slashSide;
                pos += new Vector3(-0.12f * a, 0.03f * s, 0.06f * s);
                rot *= Quaternion.Euler(0f, 40f * a, -35f * a);
            }
        }

        void ApplyInspect(ref Vector3 pos, ref Quaternion rot, float dt)
        {
            inspectT += dt / 2.4f;
            if (inspectT >= 1f) { inspectT = -1f; return; }
            float k = Ease.Evaluate(EaseType.InOutCubic, Mathf.Clamp01(inspectT * 3f)) - Ease.Evaluate(EaseType.InOutCubic, Mathf.Clamp01((inspectT - 0.66f) * 3f));
            pos += new Vector3(-0.08f, 0.04f, 0.02f) * k;
            rot *= Quaternion.Euler(-10f * k, -55f * k, 38f * k * Mathf.Sin(inspectT * Mathf.PI));
        }

        void AimForearms()
        {
            // shoulders sit below/behind the camera; forearms point from the wrist toward them
            if (forearmR != null) Aim(forearmR, transform.TransformPoint(new Vector3(0.32f, -0.42f, -0.15f)));
            if (forearmL != null) Aim(forearmL, transform.TransformPoint(new Vector3(-0.15f, -0.7f, 0.05f)));
        }

        void Aim(Transform forearm, Vector3 shoulder)
        {
            Vector3 dir = forearm.position - shoulder;
            if (dir.sqrMagnitude > 1e-6f) forearm.rotation = Quaternion.LookRotation(dir, transform.up);
        }
    }
}
