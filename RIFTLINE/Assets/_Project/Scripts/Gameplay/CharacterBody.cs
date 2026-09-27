using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Riftline
{
    /// <summary>
    /// Third-person agent visuals: spawns the agent rig, animates it procedurally (gait, crouch, aim, two-bone arm IK
    /// onto the held weapon), owns the hitboxes and turns into a jointed ragdoll on death.
    /// </summary>
    public class CharacterBody : MonoBehaviour
    {
        static readonly Vector3 HeadOffset = new Vector3(0f, 0.12f, 0.025f);
        static readonly Vector3 ShoulderPocket = new Vector3(0.17f, 0.14f, 0.1f);
        const string SpikeModel = "Props/P_Spike";
        static Transform corpseRoot;

        Combatant owner;
        GameObject model;
        readonly Dictionary<string, Transform> joints = new Dictionary<string, Transform>();
        readonly Dictionary<Transform, Quaternion> restRotations = new Dictionary<Transform, Quaternion>();
        readonly List<GameObject> hitboxObjects = new List<GameObject>();
        Transform chestHitbox;
        readonly List<Renderer> renderers = new List<Renderer>();
        Transform hips, spine, chest, neck, head, uArmL, lArmL, handL, uArmR, lArmR, handR, uLegL, lLegL, footL, uLegR, lLegR, footR;
        Vector3 hipsRest;

        Transform weaponPivot;
        GameObject weaponModel;
        Transform weaponLeftHand;
        string heldModel;
        WeaponClass heldClass;
        float phase, moveBlend, airBlend, recoil, visualYaw;
        GameObject corpse;

        public Transform Muzzle { get; private set; }
        public Vector3 HeadCenter => head != null ? head.TransformPoint(HeadOffset) : owner.EyePosition + Vector3.up * 0.1f;
        public GameObject Corpse => corpse;

        public static void ClearCorpses()
        {
            if (corpseRoot != null) Destroy(corpseRoot.gameObject);
            corpseRoot = null;
        }

        public void Init(Combatant c) => owner = c;

        public void BuildModel()
        {
            if (model != null) Destroy(model);
            corpse = null;
            joints.Clear();
            restRotations.Clear();
            hitboxObjects.Clear();
            renderers.Clear();
            weaponModel = null;
            heldModel = null;
            heldClass = WeaponClass.Sidearm;

            var prefab = owner.Agent != null ? AssetLibrary.Model(owner.Agent.Model) : null;
            model = prefab != null ? Instantiate(prefab) : MannequinBuilder.Build(owner.Agent != null ? owner.Agent.Color : Color.white);
            model.name = "Body_" + owner.DisplayName;
            model.transform.SetParent(transform, false);
            model.transform.localPosition = Vector3.zero;
            model.transform.localRotation = Quaternion.identity;
            foreach (var col in model.GetComponentsInChildren<Collider>()) Destroy(col);

            foreach (var t in model.GetComponentsInChildren<Transform>())
                if (!joints.ContainsKey(t.name)) joints[t.name] = t;
            hips = J("Hips"); spine = J("Spine"); chest = J("Chest"); neck = J("Neck"); head = J("Head");
            uArmL = J("UpperArm_L"); lArmL = J("LowerArm_L"); handL = J("Hand_L");
            uArmR = J("UpperArm_R"); lArmR = J("LowerArm_R"); handR = J("Hand_R");
            uLegL = J("UpperLeg_L"); lLegL = J("LowerLeg_L"); footL = J("Foot_L");
            uLegR = J("UpperLeg_R"); lLegR = J("LowerLeg_R"); footR = J("Foot_R");
            hipsRest = hips != null ? hips.localPosition : Vector3.up * 0.95f;
            foreach (var t in new[] { hips, spine, chest, neck, head, uArmL, lArmL, handL, uArmR, lArmR, handR, uLegL, lLegL, footL, uLegR, lLegR, footR })
                if (t != null) restRotations[t] = t.localRotation;

            var localTeam = Match.Current != null ? Match.Current.LocalTeam : Team.Attack;
            bool ally = !Match.IsFfa && owner.Team == localTeam;
            foreach (var r in model.GetComponentsInChildren<Renderer>())
            {
                MaterialLibrary.Resolve(r, ally);
                renderers.Add(r);
            }
            BuildHitboxes();
            weaponPivot = new GameObject("WeaponPivot").transform;
            weaponPivot.SetParent(model.transform, false);
            ApplyVisibility();
        }

        Transform J(string name) => joints.TryGetValue(name, out var t) ? t : null;

        void BuildHitboxes()
        {
            foreach (var part in BodyPart.Rig)
            {
                var joint = J(part.Joint);
                if (joint == null) continue;
                var go = new GameObject("HB_" + part.Joint) { layer = GameLayers.Hitbox };
                go.transform.SetParent(joint, false);
                go.transform.localPosition = part.Center;
                switch (part.Kind)
                {
                    case BodyPart.Shape.Sphere:
                        go.AddComponent<SphereCollider>().radius = part.Size.x;
                        break;
                    case BodyPart.Shape.Box:
                        go.AddComponent<BoxCollider>().size = part.Size;
                        break;
                    default:
                        var cap = go.AddComponent<CapsuleCollider>();
                        cap.radius = part.Size.x;
                        cap.height = part.Size.y;
                        cap.direction = 1;
                        break;
                }
                if (part.Joint == "Chest") chestHitbox = go.transform;
                var hb = go.AddComponent<Hitbox>();
                hb.Owner = owner;
                hb.Zone = part.Zone;
                hitboxObjects.Add(go);
            }
        }

        /// <summary>The local player's own body only casts shadows.</summary>
        void ApplyVisibility()
        {
            var mode = owner.IsLocalPlayer ? ShadowCastingMode.ShadowsOnly : ShadowCastingMode.On;
            foreach (var r in renderers)
                if (r != null) r.shadowCastingMode = mode;
        }

        public void SetWeapon(WeaponDef def) => Hold(def != null ? def.Model : null, def != null ? def.Class : WeaponClass.Sidearm);

        /// <summary>Gun put away: the spike in hand, or an empty hand while an ability is out.</summary>
        public void SetHandsBusy(bool spike) => Hold(spike ? SpikeModel : null, WeaponClass.Melee);

        void Hold(string modelPath, WeaponClass cls)
        {
            if (model == null || (modelPath == heldModel && cls == heldClass)) return;
            heldModel = modelPath;
            heldClass = cls;
            if (weaponModel != null) Destroy(weaponModel);
            weaponModel = null;
            Muzzle = null;
            weaponLeftHand = null;
            if (string.IsNullOrEmpty(modelPath)) return;
            var prefab = AssetLibrary.Model(modelPath);
            if (prefab == null) return;
            weaponModel = Instantiate(prefab, weaponPivot, false);
            foreach (var col in weaponModel.GetComponentsInChildren<Collider>()) Destroy(col);
            foreach (var r in weaponModel.GetComponentsInChildren<Renderer>())
            {
                MaterialLibrary.Resolve(r, true);
                r.shadowCastingMode = owner.IsLocalPlayer ? ShadowCastingMode.ShadowsOnly : ShadowCastingMode.On;
                renderers.Add(r);
            }
            var handle = FindChild(weaponModel.transform, "Handle");
            if (handle != null) weaponModel.transform.localPosition = -handle.localPosition;
            Muzzle = FindChild(weaponModel.transform, "Muzzle");
            weaponLeftHand = FindChild(weaponModel.transform, "LeftHand");
        }

        public static Transform FindChild(Transform root, string name)
        {
            foreach (var t in root.GetComponentsInChildren<Transform>(true))
                if (t.name == name)
                    return t;
            return null;
        }

        public void Kick(float amount) => recoil = Mathf.Min(1f, recoil + amount);

        void LateUpdate()
        {
            if (model == null || corpse != null) return;
            if (!owner.Alive) return;
            float dt = Time.deltaTime;
            var motor = owner.Motor;

            visualYaw = owner.IsLocalPlayer ? owner.Yaw : Mathf.LerpAngle(visualYaw, owner.Yaw, 1f - Mathf.Exp(-dt * 20f));
            model.transform.rotation = Quaternion.Euler(0f, visualYaw, 0f);
            foreach (var kv in restRotations) kv.Key.localRotation = kv.Value;

            Vector3 localVel = Quaternion.Inverse(model.transform.rotation) * motor.Velocity;
            float speed = new Vector2(localVel.x, localVel.z).magnitude;
            moveBlend = Mathf.MoveTowards(moveBlend, Mathf.Clamp01(speed / 5.4f), dt * 6f);
            airBlend = Mathf.MoveTowards(airBlend, motor.Grounded ? 0f : 1f, dt * 8f);
            phase += speed / 1.3f * Mathf.PI * dt;
            float crouch = motor.CrouchAmount;
            recoil = Mathf.MoveTowards(recoil, 0f, dt * 6f);

            if (hips != null)
            {
                float bob = Mathf.Abs(Mathf.Sin(phase)) * 0.035f * moveBlend;
                hips.localPosition = hipsRest + new Vector3(0f, -crouch * 0.36f - bob - airBlend * 0.05f, 0f);
                hips.localRotation = Quaternion.Euler(0f, Mathf.Sin(phase) * 7f * moveBlend, 0f);
            }
            AnimateLegs(localVel, speed, crouch);

            float p = owner.Pitch;
            float breathe = Mathf.Sin(Time.time * 1.7f + owner.Id) * 1.2f * (1f - moveBlend);
            var cls = heldClass;
            float blade = cls == WeaponClass.Sidearm ? 10f : cls == WeaponClass.Melee || cls == WeaponClass.Ultimate ? 15f : 42f;
            Rotate(spine, Quaternion.Euler(-p * 0.25f + crouch * 14f, -Mathf.Sin(phase) * 5f * moveBlend, 0f));
            Rotate(chest, Quaternion.Euler(-p * 0.35f + breathe - recoil * 6f, 0f, 0f) * Quaternion.Euler(0f, blade, 0f));
            Rotate(neck, Quaternion.Euler(-p * 0.15f, -blade, 0f));
            if (chestHitbox != null) chestHitbox.localRotation = Quaternion.Euler(0f, -blade, 0f);
            Rotate(head, Quaternion.Euler(-p * 0.25f - crouch * 14f + recoil * 3f, 0f, 0f));

            PlaceWeaponAndArms(cls, crouch);
        }

        static void Rotate(Transform t, Quaternion q)
        {
            if (t != null) t.localRotation = t.localRotation * q;
        }

        void AnimateLegs(Vector3 localVel, float speed, float crouch)
        {
            Vector3 dir = speed > 0.1f ? new Vector3(localVel.x, 0f, localVel.z) / speed : Vector3.forward;
            Vector3 axis = Vector3.Cross(Vector3.up, dir).normalized;
            float amp = 36f * moveBlend * (1f - airBlend);
            LegPose(uLegL, lLegL, footL, axis, Mathf.Sin(phase) * amp, Mathf.Max(0f, -Mathf.Cos(phase)) * 58f * moveBlend, crouch);
            LegPose(uLegR, lLegR, footR, axis, Mathf.Sin(phase + Mathf.PI) * amp, Mathf.Max(0f, -Mathf.Cos(phase + Mathf.PI)) * 58f * moveBlend, crouch);
        }

        void LegPose(Transform upper, Transform lower, Transform foot, Vector3 axis, float swing, float knee, float crouch)
        {
            if (upper == null) return;
            float thighPitch = -62f * crouch - 28f * airBlend;
            float kneeBend = knee + 118f * crouch + 52f * airBlend;
            Rotate(upper, Quaternion.Euler(thighPitch, 0f, 0f) * Quaternion.AngleAxis(swing, axis));
            Rotate(lower, Quaternion.Euler(kneeBend, 0f, 0f));
            Rotate(foot, Quaternion.Euler(-(thighPitch + kneeBend) * 0.85f, 0f, 0f));
        }

        void PlaceWeaponAndArms(WeaponClass cls, float crouch)
        {
            if (chest == null || weaponPivot == null) return;
            Quaternion aim = owner.AimRotation;
            Vector3 hold;
            switch (cls)
            {
                case WeaponClass.Sidearm: hold = new Vector3(-0.1f, 0.15f, 0.44f); break;
                case WeaponClass.Melee:
                case WeaponClass.Ultimate: hold = new Vector3(0.02f, -0.24f, 0.34f); break;
                case WeaponClass.SMG: hold = new Vector3(0f, 0.09f, 0.25f); break;
                case WeaponClass.Shotgun: hold = new Vector3(0f, 0.09f, 0.27f); break;
                case WeaponClass.Sniper: hold = new Vector3(0f, 0.09f, 0.38f); break;
                default: hold = new Vector3(0f, 0.09f, 0.32f); break;
            }
            hold.z -= recoil * 0.05f;
            weaponPivot.position = chest.TransformPoint(ShoulderPocket) + aim * hold;
            bool melee = cls == WeaponClass.Melee || cls == WeaponClass.Ultimate;
            weaponPivot.rotation = heldModel == SpikeModel ? Quaternion.Euler(0f, owner.Yaw, 0f) : aim * Quaternion.Euler(melee ? 40f : -recoil * 8f, 0f, 0f);

            Quaternion w = weaponPivot.rotation;
            Vector3 rightWrist = weaponPivot.position + w * new Vector3(0.072f, -0.065f, -0.079f);
            SolveArm(uArmR, lArmR, handR, rightWrist, w * new Vector3(1f, -0.6f, -0.3f), w * Quaternion.Euler(-100f, -30f, 0f));
            if (weaponLeftHand != null && !melee)
            {
                bool pistol = cls == WeaponClass.Sidearm;
                Vector3 leftWrist = weaponLeftHand.position + w * (pistol ? new Vector3(-0.048f, 0.017f, -0.064f)
                    : new Vector3(-0.038f, -0.072f, cls == WeaponClass.Sniper ? -0.142f : -0.032f));
                SolveArm(uArmL, lArmL, handL, leftWrist, w * (pistol ? new Vector3(-1f, -1.2f, 0f) : new Vector3(-0.7f, -1f, 0f)),
                    w * (pistol ? Quaternion.Euler(-95f, 10f, 20f) : Quaternion.Euler(0f, -40f, 115f)));
            }
            else if (uArmL != null)
            {
                Rotate(uArmL, Quaternion.Euler(-15f - crouch * 20f, 0f, -8f));
                Rotate(lArmL, Quaternion.Euler(-35f, 0f, 0f));
            }
        }

        static void SolveArm(Transform upper, Transform lower, Transform hand, Vector3 target, Vector3 pole, Quaternion handRotation)
        {
            if (upper == null || lower == null || hand == null) return;
            Vector3 s = upper.position;
            float a = Vector3.Distance(s, lower.position);
            float b = Vector3.Distance(lower.position, hand.position);
            Vector3 toT = target - s;
            float d = Mathf.Clamp(toT.magnitude, 0.05f, a + b - 0.001f);
            Vector3 dir = toT.sqrMagnitude > 1e-6f ? toT.normalized : Vector3.down;
            float cosA = Mathf.Clamp((a * a + d * d - b * b) / (2f * a * d), -1f, 1f);
            Vector3 bend = Vector3.ProjectOnPlane(pole, dir);
            bend = bend.sqrMagnitude > 1e-6f ? bend.normalized : Vector3.Cross(dir, Vector3.right).normalized;
            Vector3 elbow = s + (dir * cosA + bend * Mathf.Sqrt(1f - cosA * cosA)) * a;
            upper.rotation = Quaternion.FromToRotation(lower.position - s, elbow - s) * upper.rotation;
            lower.rotation = Quaternion.FromToRotation(hand.position - lower.position, s + dir * d - lower.position) * lower.rotation;
            hand.rotation = handRotation;
        }

        /// <summary>Detach the rig as a jointed ragdoll and push it with the killing blow.</summary>
        public void Ragdoll(DamageInfo info)
        {
            if (model == null) return;
            if (corpseRoot == null) corpseRoot = new GameObject("Corpses").transform;
            corpse = model;
            model = null;
            corpse.transform.SetParent(corpseRoot, true);
            if (weaponModel != null) Destroy(weaponModel);
            weaponModel = null;
            heldModel = null;
            Muzzle = null;
            foreach (var r in renderers)
                if (r != null) r.shadowCastingMode = ShadowCastingMode.On;

            var bodies = new Dictionary<string, Rigidbody>();
            var colliders = new List<Collider>();
            foreach (var go in hitboxObjects)
            {
                go.layer = GameLayers.Ragdoll;
                Destroy(go.GetComponent<Hitbox>());
                colliders.Add(go.GetComponent<Collider>());
            }
            Vector3 inherit = owner.Motor.Velocity;
            foreach (var part in BodyPart.Rig)
            {
                if (part.Mass <= 0f) continue;
                var joint = J(part.Joint);
                if (joint == null) continue;
                var rb = joint.gameObject.AddComponent<Rigidbody>();
                rb.mass = part.Mass;
                rb.linearDamping = 0.05f;
                rb.angularDamping = 0.6f;
                rb.interpolation = RigidbodyInterpolation.Interpolate;
                rb.maxDepenetrationVelocity = 3f;
                rb.linearVelocity = inherit;
                bodies[part.Joint] = rb;
            }
            foreach (var part in BodyPart.Rig)
            {
                if (part.Parent == null || !bodies.TryGetValue(part.Joint, out var rb) || !bodies.TryGetValue(part.Parent, out var parentRb)) continue;
                var cj = rb.gameObject.AddComponent<CharacterJoint>();
                cj.connectedBody = parentRb;
                cj.axis = Vector3.up;
                cj.swingAxis = Vector3.right;
                cj.enableProjection = true;
                bool knee = part.Joint.StartsWith("Lower");
                cj.lowTwistLimit = new SoftJointLimit { limit = knee ? -5f : -25f };
                cj.highTwistLimit = new SoftJointLimit { limit = knee ? 5f : 25f };
                cj.swing1Limit = new SoftJointLimit { limit = knee ? 75f : 45f };
                cj.swing2Limit = new SoftJointLimit { limit = knee ? 10f : 30f };
            }
            for (int i = 0; i < colliders.Count; i++)
                for (int k = i + 1; k < colliders.Count; k++)
                    if (colliders[i] != null && colliders[k] != null)
                        Physics.IgnoreCollision(colliders[i], colliders[k]);

            Rigidbody hitBody = null;
            float best = float.MaxValue;
            foreach (var rb in bodies.Values)
            {
                float dd = (rb.worldCenterOfMass - info.Point).sqrMagnitude;
                if (dd < best) { best = dd; hitBody = rb; }
            }
            if (hitBody != null)
            {
                float force = info.Kind == DamageKind.Explosion ? 900f : info.Zone == HitZone.Head ? 220f : 160f;
                Vector3 dir = info.Direction.sqrMagnitude > 0.01f ? info.Direction.normalized : -corpse.transform.forward;
                hitBody.AddForceAtPosition((dir + Vector3.up * 0.25f) * force, info.Point, ForceMode.Impulse);
            }
            var freezer = corpse.AddComponent<RagdollFreezer>();
            freezer.Bodies = new List<Rigidbody>(bodies.Values);
            hitboxObjects.Clear();
            renderers.Clear();
        }

        public void DestroyCorpse()
        {
            if (corpse != null) Destroy(corpse);
            corpse = null;
        }
    }
}
