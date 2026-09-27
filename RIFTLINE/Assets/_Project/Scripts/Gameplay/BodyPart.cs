using UnityEngine;

namespace Riftline
{
    /// <summary>Hitbox + ragdoll shape attached to a named joint of the agent rig.</summary>
    public readonly struct BodyPart
    {
        public enum Shape { Sphere, Box, Capsule }

        public readonly string Joint;
        public readonly string Parent;
        public readonly HitZone Zone;
        public readonly Shape Kind;
        public readonly Vector3 Center;
        public readonly Vector3 Size;
        public readonly float Mass;

        BodyPart(string joint, string parent, HitZone zone, Shape kind, Vector3 center, Vector3 size, float mass)
        {
            Joint = joint;
            Parent = parent;
            Zone = zone;
            Kind = kind;
            Center = center;
            Size = size;
            Mass = mass;
        }

        static BodyPart Box(string j, string p, HitZone z, Vector3 c, Vector3 s, float m) => new BodyPart(j, p, z, Shape.Box, c, s, m);
        /// <summary>Capsule along local Y: size.x = radius, size.y = height.</summary>
        static BodyPart Cap(string j, string p, HitZone z, Vector3 c, float r, float h, float m) => new BodyPart(j, p, z, Shape.Capsule, c, new Vector3(r, h, 0f), m);

        public static readonly BodyPart[] Rig =
        {
            Box("Hips", null, HitZone.Body, new Vector3(0f, -0.02f, 0f), new Vector3(0.34f, 0.22f, 0.24f), 12f),
            Box("Spine", "Hips", HitZone.Body, new Vector3(0f, 0.1f, 0f), new Vector3(0.32f, 0.24f, 0.22f), 10f),
            Box("Chest", "Spine", HitZone.Body, new Vector3(0f, 0.08f, 0f), new Vector3(0.44f, 0.34f, 0.26f), 14f),
            Box("Neck", null, HitZone.Body, new Vector3(0f, 0.04f, 0f), new Vector3(0.14f, 0.1f, 0.14f), 0f),
            new BodyPart("Head", "Chest", HitZone.Head, Shape.Sphere, new Vector3(0f, 0.12f, 0.025f), new Vector3(0.15f, 0f, 0f), 5f),
            Cap("UpperArm_L", "Chest", HitZone.Body, new Vector3(0f, -0.14f, 0f), 0.06f, 0.32f, 3f),
            Cap("LowerArm_L", "UpperArm_L", HitZone.Body, new Vector3(0f, -0.15f, 0f), 0.055f, 0.36f, 2f),
            Cap("UpperArm_R", "Chest", HitZone.Body, new Vector3(0f, -0.14f, 0f), 0.06f, 0.32f, 3f),
            Cap("LowerArm_R", "UpperArm_R", HitZone.Body, new Vector3(0f, -0.15f, 0f), 0.055f, 0.36f, 2f),
            Cap("UpperLeg_L", "Hips", HitZone.Legs, new Vector3(0f, -0.21f, 0f), 0.085f, 0.46f, 8f),
            Cap("LowerLeg_L", "UpperLeg_L", HitZone.Legs, new Vector3(0f, -0.23f, 0.02f), 0.07f, 0.5f, 5f),
            Cap("UpperLeg_R", "Hips", HitZone.Legs, new Vector3(0f, -0.21f, 0f), 0.085f, 0.46f, 8f),
            Cap("LowerLeg_R", "UpperLeg_R", HitZone.Legs, new Vector3(0f, -0.23f, 0.02f), 0.07f, 0.5f, 5f),
        };
    }
}
