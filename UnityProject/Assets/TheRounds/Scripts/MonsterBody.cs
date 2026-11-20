using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// The Rounder's body: a 2.6 m gaunt figure in a torn patient gown, arms hanging to the knees,
    /// an elongated faceless head tilted at a wrong angle with two pin-prick glowing eyes, and a mouth
    /// that only exists when it opens. Built from primitives and animated procedurally.
    /// </summary>
    public class MonsterBody : MonoBehaviour
    {
        Transform hips, spine, neck, head, mouthRig, mouth;
        Transform shoulderL, shoulderR, elbowL, elbowR, wristL, wristR;
        Transform legL, legR, kneeL, kneeR;
        Renderer[] eyes;
        Transform[] teeth;
        MaterialPropertyBlock mpb;

        float phase;
        float lastSin;
        Vector3 twitch, twitchTarget;
        float twitchTimer;
        float mouthOpen;

        /// <summary>0 = closed (invisible), 1 = gaping.</summary>
        public float MouthTarget;
        /// <summary>Lunge pose with violent shaking.</summary>
        public bool Jumpscare;
        /// <summary>Called on every footfall.</summary>
        public System.Action OnFootstep;

        static readonly Color EyeColor = new Color(1f, 0.93f, 0.72f);

        /// <summary>World position of the (faceless) face, roughly between the eyes.</summary>
        public Vector3 FacePosition => head != null ? head.TransformPoint(new Vector3(0f, 0.15f, 0.11f)) : transform.position + Vector3.up * 2.4f;

        public void Build()
        {
            var t = transform;
            var skin = MaterialLibrary.Get(MatId.MonsterSkin);
            var cloth = MaterialLibrary.Get(MatId.MonsterCloth);
            var mouthM = MaterialLibrary.Get(MatId.MonsterMouth);
            var teethM = MaterialLibrary.Get(MatId.MonsterTeeth);
            var eyeM = MaterialLibrary.Get(MatId.MonsterEye);
            Mesh cube = MeshFactory.Cube, cyl = MeshFactory.Cylinder, sph = MeshFactory.Sphere;

            hips = MeshFactory.Pivot("Hips", t, new Vector3(0f, 1.18f, 0f), Vector3.zero);
            MeshFactory.Part("Pelvis", hips, cube, skin, Vector3.zero, new Vector3(0.3f, 0.14f, 0.18f), Vector3.zero);

            BuildLeg(hips, -0.11f, skin, cube, cyl, out legL, out kneeL);
            BuildLeg(hips, 0.11f, skin, cube, cyl, out legR, out kneeR);

            spine = MeshFactory.Pivot("Spine", hips, new Vector3(0f, 0.05f, 0f), new Vector3(14f, 0f, 0f));
            MeshFactory.Part("Torso", spine, cube, skin, new Vector3(0f, 0.42f, 0f), new Vector3(0.3f, 0.8f, 0.17f), Vector3.zero);
            MeshFactory.Part("Ribs", spine, cube, skin, new Vector3(0f, 0.55f, 0.07f), new Vector3(0.26f, 0.36f, 0.06f), new Vector3(-6f, 0f, 0f));
            MeshFactory.Part("Gown", spine, cube, cloth, new Vector3(0f, 0.3f, 0f), new Vector3(0.4f, 1.12f, 0.25f), Vector3.zero);
            MeshFactory.Part("GownFlap", spine, cube, cloth, new Vector3(0.05f, -0.1f, 0.13f), new Vector3(0.28f, 0.5f, 0.02f), new Vector3(8f, 0f, -4f));
            MeshFactory.Part("KnobL", spine, sph, skin, new Vector3(-0.22f, 0.83f, 0f), new Vector3(0.12f, 0.1f, 0.12f), Vector3.zero);
            MeshFactory.Part("KnobR", spine, sph, skin, new Vector3(0.22f, 0.83f, 0f), new Vector3(0.12f, 0.1f, 0.12f), Vector3.zero);

            BuildArm(spine, -1f, skin, cube, cyl, out shoulderL, out elbowL, out wristL);
            BuildArm(spine, 1f, skin, cube, cyl, out shoulderR, out elbowR, out wristR);

            neck = MeshFactory.Pivot("Neck", spine, new Vector3(0f, 0.86f, 0.02f), new Vector3(20f, 0f, 0f));
            MeshFactory.Part("NeckSeg", neck, cyl, skin, new Vector3(0f, 0.15f, 0f), new Vector3(0.06f, 0.32f, 0.06f), Vector3.zero);
            head = MeshFactory.Pivot("Head", neck, new Vector3(0f, 0.3f, 0f), Vector3.zero);
            MeshFactory.Part("Skull", head, sph, skin, new Vector3(0f, 0.17f, 0.02f), new Vector3(0.2f, 0.36f, 0.23f), Vector3.zero);

            var eL = MeshFactory.Part("EyeL", head, sph, eyeM, new Vector3(-0.042f, 0.21f, 0.115f), Vector3.one * 0.026f, Vector3.zero, false);
            var eR = MeshFactory.Part("EyeR", head, sph, eyeM, new Vector3(0.042f, 0.21f, 0.115f), Vector3.one * 0.026f, Vector3.zero, false);
            eyes = new[] { eL.GetComponent<Renderer>(), eR.GetComponent<Renderer>() };

            mouthRig = MeshFactory.Pivot("MouthRig", head, new Vector3(0f, 0.08f, 0.1f), Vector3.zero);
            mouth = MeshFactory.Part("Mouth", mouthRig, sph, mouthM, new Vector3(0f, 0f, 0.005f), Vector3.one * 0.001f, Vector3.zero, false).transform;
            teeth = new Transform[14];
            for (int i = 0; i < teeth.Length; i++)
            {
                teeth[i] = MeshFactory.Part("Tooth", mouthRig, cube, teethM, Vector3.zero, new Vector3(0.007f, 0.045f, 0.007f), Vector3.zero, false).transform;
                teeth[i].gameObject.SetActive(false);
            }
            mpb = new MaterialPropertyBlock();
        }

        static void BuildLeg(Transform hips, float x, Material skin, Mesh cube, Mesh cyl, out Transform leg, out Transform knee)
        {
            leg = MeshFactory.Pivot("Leg", hips, new Vector3(x, -0.04f, 0f), Vector3.zero);
            MeshFactory.Part("Thigh", leg, cyl, skin, new Vector3(0f, -0.3f, 0f), new Vector3(0.1f, 0.6f, 0.1f), Vector3.zero);
            knee = MeshFactory.Pivot("Knee", leg, new Vector3(0f, -0.6f, 0f), Vector3.zero);
            MeshFactory.Part("Shin", knee, cyl, skin, new Vector3(0f, -0.27f, 0f), new Vector3(0.075f, 0.54f, 0.075f), Vector3.zero);
            MeshFactory.Part("Foot", knee, cube, skin, new Vector3(0f, -0.53f, 0.06f), new Vector3(0.09f, 0.05f, 0.25f), Vector3.zero);
        }

        static void BuildArm(Transform spine, float side, Material skin, Mesh cube, Mesh cyl,
            out Transform shoulder, out Transform elbow, out Transform wrist)
        {
            shoulder = MeshFactory.Pivot("Shoulder", spine, new Vector3(0.25f * side, 0.8f, 0f), Vector3.zero);
            MeshFactory.Part("UpperArm", shoulder, cyl, skin, new Vector3(0f, -0.3f, 0f), new Vector3(0.065f, 0.6f, 0.065f), Vector3.zero);
            elbow = MeshFactory.Pivot("Elbow", shoulder, new Vector3(0f, -0.6f, 0f), Vector3.zero);
            MeshFactory.Part("Forearm", elbow, cyl, skin, new Vector3(0f, -0.32f, 0f), new Vector3(0.055f, 0.64f, 0.055f), Vector3.zero);
            wrist = MeshFactory.Pivot("Wrist", elbow, new Vector3(0f, -0.64f, 0f), Vector3.zero);
            MeshFactory.Part("Palm", wrist, cube, skin, new Vector3(0f, -0.06f, 0f), new Vector3(0.03f, 0.12f, 0.08f), Vector3.zero);
            for (int k = 0; k < 4; k++)
            {
                float z = -0.03f + k * 0.02f;
                MeshFactory.Part("Finger", wrist, cube, skin, new Vector3(0f, -0.22f, z), new Vector3(0.012f, 0.22f, 0.012f), new Vector3((k - 1.5f) * 4f, 0f, side * 3f));
            }
            MeshFactory.Part("Thumb", wrist, cube, skin, new Vector3(-0.02f * side, -0.14f, 0.045f), new Vector3(0.012f, 0.14f, 0.012f), new Vector3(-25f, 0f, 0f));
        }

        /// <summary>Procedural animation. speed in m/s.</summary>
        public void Animate(float speed, MonsterState state, float dt)
        {
            if (hips == null) return;
            float time = Time.time;
            bool chase = state == MonsterState.Chase || Jumpscare;
            float move = Mathf.Clamp01(speed / 1.7f);

            phase += dt * speed / 1.8f * Mathf.PI * 2f;
            float s = Mathf.Sin(phase);
            if (speed > 0.1f && (s >= 0f) != (lastSin >= 0f) && OnFootstep != null) OnFootstep();
            lastSin = s;

            float stride = Mathf.Lerp(18f, 34f, Mathf.Clamp01((speed - 1.7f) / 2.7f)) * move;
            legL.localRotation = Quaternion.Euler(-s * stride, 0f, 0f);
            legR.localRotation = Quaternion.Euler(s * stride, 0f, 0f);
            float c = Mathf.Cos(phase);
            kneeL.localRotation = Quaternion.Euler(Mathf.Max(0f, c) * 45f * move + 4f, 0f, 0f);
            kneeR.localRotation = Quaternion.Euler(Mathf.Max(0f, -c) * 45f * move + 4f, 0f, 0f);

            float breathe = Mathf.Sin(time * 1.4f) * 0.012f;
            hips.localPosition = new Vector3(s * 0.035f * move, 1.18f - Mathf.Abs(c) * 0.05f * move + breathe, 0f);
            hips.localRotation = Quaternion.Euler(0f, s * 7f * move, -s * 4f * move);

            float lean = chase ? 30f : 14f;
            spine.localRotation = Quaternion.Slerp(spine.localRotation, Quaternion.Euler(lean + Mathf.Sin(time * 1.3f) * 1.5f, 0f, Mathf.Sin(time * 0.7f) * 2f), 1f - Mathf.Exp(-dt * 6f));

            // limp, swinging arms; reaching forward when it hunts
            float swing = chase ? 30f : 12f;
            float fwd = Jumpscare ? -85f : (chase ? -50f : -4f);
            float idleL = Mathf.Sin(time * 0.9f) * 4f, idleR = Mathf.Sin(time * 0.83f + 1f) * 4f;
            Quaternion sl = Quaternion.Euler(fwd + s * swing * move + idleL, 0f, -6f + Mathf.Sin(time * 1.1f) * 2f);
            Quaternion sr = Quaternion.Euler(fwd - s * swing * move + idleR, 0f, 6f - Mathf.Sin(time * 1.2f) * 2f);
            float armK = 1f - Mathf.Exp(-dt * (Jumpscare ? 30f : 10f));
            shoulderL.localRotation = Quaternion.Slerp(shoulderL.localRotation, sl, armK);
            shoulderR.localRotation = Quaternion.Slerp(shoulderR.localRotation, sr, armK);
            float elbow = Jumpscare ? -20f : (chase ? -35f : -10f - 5f * move);
            elbowL.localRotation = Quaternion.Euler(elbow, 0f, 0f);
            elbowR.localRotation = Quaternion.Euler(elbow, 0f, 0f);
            wristL.localRotation = Quaternion.Euler(Mathf.Sin(time * 7f) * 3f, 0f, 0f);
            wristR.localRotation = Quaternion.Euler(Mathf.Sin(time * 6.3f) * 3f, 0f, 0f);

            // the head: tilted far to one side, snapping between poses
            twitchTimer -= dt;
            if (twitchTimer <= 0f)
            {
                if (chase)
                {
                    twitchTimer = Random.Range(0.06f, 0.22f);
                    twitchTarget = new Vector3(Random.Range(-4f, 4f), Random.Range(-6f, 6f), 9f + Random.Range(-5f, 5f));
                }
                else
                {
                    twitchTimer = Random.Range(0.35f, 2.2f);
                    float wild = Random.value < 0.3f ? 1.7f : 1f;
                    twitchTarget = new Vector3(Random.Range(-12f, 10f), Random.Range(-25f, 25f) * wild, 28f + Random.Range(-20f, 20f) * wild);
                }
            }
            twitch = Vector3.Lerp(twitch, twitchTarget, 1f - Mathf.Exp(-dt * 30f));
            Vector3 he = twitch;
            if (Jumpscare) he = new Vector3(Random.Range(-10f, 10f), Random.Range(-10f, 10f), Random.Range(-14f, 14f));
            neck.localRotation = Quaternion.Euler(chase ? 32f : 20f, 0f, 0f);
            head.localRotation = Quaternion.Euler(-(lean + (chase ? 32f : 20f)) + 4f + he.x, he.y, he.z);

            // eyes and mouth
            if (mpb != null && eyes != null)
            {
                float glow = (chase ? 1.6f : 1f) * (0.85f + 0.15f * Mathf.Sin(time * 13f));
                foreach (var e in eyes) MaterialLibrary.SetEmission(e, mpb, EyeColor * glow);
            }
            mouthOpen = Mathf.MoveTowards(mouthOpen, MouthTarget, dt * 7f);
            UpdateMouth();
        }

        void UpdateMouth()
        {
            float o = mouthOpen;
            mouth.localScale = o < 0.02f ? Vector3.one * 0.001f : new Vector3(Mathf.Lerp(0.03f, 0.13f, o), Mathf.Lerp(0.01f, 0.2f, o), Mathf.Lerp(0.02f, 0.07f, o));
            mouth.localPosition = new Vector3(0f, -0.03f * o, 0.005f);
            bool show = o > 0.15f;
            float rx = 0.058f * o, ry = 0.092f * o;
            for (int i = 0; i < teeth.Length; i++)
            {
                if (teeth[i].gameObject.activeSelf != show) teeth[i].gameObject.SetActive(show);
                if (!show) continue;
                float a = i / (float)teeth.Length * Mathf.PI * 2f;
                teeth[i].localPosition = new Vector3(Mathf.Cos(a) * rx, Mathf.Sin(a) * ry - 0.03f * o, 0.035f);
                // point each needle tooth toward the centre of the mouth
                teeth[i].localRotation = Quaternion.Euler(0f, 0f, a * Mathf.Rad2Deg + 90f);
            }
        }
    }
}
