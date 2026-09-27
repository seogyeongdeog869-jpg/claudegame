using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// Builds a primitive robot with the exact agent joint hierarchy. Used when an agent FBX is missing,
    /// so gameplay never breaks because of an asset import problem.
    /// </summary>
    public static class MannequinBuilder
    {
        public static GameObject Build(Color accent)
        {
            var root = new GameObject("A_Mannequin");
            var body = MaterialLibrary.Lit("Mannequin_Body", UITheme.Hex("2B3140"), 0.3f, 0.45f);
            var plate = MaterialLibrary.Lit("Mannequin_Plate", UITheme.Hex("C9CED8"), 0.1f, 0.55f);
            var glow = MaterialLibrary.Emissive("Mannequin_Glow_" + ColorUtility.ToHtmlStringRGB(accent), accent, 4f);

            Transform J(string name, Transform parent, Vector3 worldPos)
            {
                var t = new GameObject(name).transform;
                t.SetParent(parent, false);
                t.position = root.transform.position + worldPos;
                return t;
            }

            void Part(Transform joint, PrimitiveType type, Vector3 localPos, Vector3 scale, Material m)
            {
                var p = GameObject.CreatePrimitive(type);
                var col = p.GetComponent<Collider>();
                col.enabled = false;
                Object.Destroy(col);
                p.transform.SetParent(joint, false);
                p.transform.localPosition = localPos;
                p.transform.localScale = scale;
                p.GetComponent<Renderer>().sharedMaterial = m;
            }

            var hips = J("Hips", root.transform, new Vector3(0f, 0.95f, 0f));
            var spine = J("Spine", hips, new Vector3(0f, 1.05f, 0f));
            var chest = J("Chest", spine, new Vector3(0f, 1.28f, 0f));
            var neck = J("Neck", chest, new Vector3(0f, 1.5f, 0f));
            var head = J("Head", neck, new Vector3(0f, 1.58f, 0f));
            Part(hips, PrimitiveType.Cube, new Vector3(0f, -0.02f, 0f), new Vector3(0.34f, 0.2f, 0.22f), body);
            Part(spine, PrimitiveType.Cube, new Vector3(0f, 0.1f, 0f), new Vector3(0.3f, 0.22f, 0.2f), body);
            Part(chest, PrimitiveType.Cube, new Vector3(0f, 0.08f, 0.01f), new Vector3(0.44f, 0.32f, 0.26f), plate);
            Part(chest, PrimitiveType.Cube, new Vector3(0f, 0.1f, 0.135f), new Vector3(0.06f, 0.2f, 0.01f), glow);
            Part(neck, PrimitiveType.Cylinder, new Vector3(0f, 0.04f, 0f), new Vector3(0.1f, 0.05f, 0.1f), body);
            Part(head, PrimitiveType.Sphere, new Vector3(0f, 0.12f, 0.02f), new Vector3(0.24f, 0.27f, 0.26f), plate);
            Part(head, PrimitiveType.Cube, new Vector3(0f, 0.13f, 0.13f), new Vector3(0.18f, 0.05f, 0.04f), glow);

            for (int side = -1; side <= 1; side += 2)
            {
                string s = side < 0 ? "L" : "R";
                var ua = J("UpperArm_" + s, chest, new Vector3(0.19f * side, 1.44f, 0f));
                var la = J("LowerArm_" + s, ua, new Vector3(0.21f * side, 1.16f, 0f));
                var hand = J("Hand_" + s, la, new Vector3(0.22f * side, 0.9f, 0f));
                Part(ua, PrimitiveType.Sphere, Vector3.zero, Vector3.one * 0.15f, plate);
                Part(ua, PrimitiveType.Capsule, new Vector3(0f, -0.14f, 0f), new Vector3(0.11f, 0.15f, 0.11f), body);
                Part(la, PrimitiveType.Capsule, new Vector3(0f, -0.13f, 0f), new Vector3(0.1f, 0.14f, 0.1f), body);
                Part(hand, PrimitiveType.Cube, new Vector3(0f, -0.07f, 0f), new Vector3(0.07f, 0.14f, 0.1f), plate);

                var ul = J("UpperLeg_" + s, hips, new Vector3(0.1f * side, 0.92f, 0f));
                var ll = J("LowerLeg_" + s, ul, new Vector3(0.1f * side, 0.5f, 0f));
                var foot = J("Foot_" + s, ll, new Vector3(0.1f * side, 0.08f, 0f));
                Part(ul, PrimitiveType.Capsule, new Vector3(0f, -0.21f, 0f), new Vector3(0.16f, 0.23f, 0.16f), body);
                Part(ll, PrimitiveType.Capsule, new Vector3(0f, -0.21f, 0f), new Vector3(0.13f, 0.22f, 0.13f), plate);
                Part(foot, PrimitiveType.Cube, new Vector3(0f, -0.04f, 0.06f), new Vector3(0.12f, 0.08f, 0.26f), body);
            }
            return root;
        }
    }
}
