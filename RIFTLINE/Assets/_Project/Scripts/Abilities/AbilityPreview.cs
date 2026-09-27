using UnityEngine;

namespace Riftline
{
    /// <summary>Ground marker showing where a targeted ability (smoke, orbital, wall, fire wall) will land.</summary>
    public class AbilityPreview : MonoBehaviour
    {
        const int Segments = 48;
        LineRenderer ring, line;
        float radius, halfWidth;

        public static AbilityPreview Create(AbilityDef def)
        {
            var go = new GameObject("AbilityPreview");
            var p = go.AddComponent<AbilityPreview>();
            var mat = MaterialLibrary.Particle("fx_preview", FxTextures.SoftDot, true, Color.white);
            p.ring = p.MakeLine("Ring", mat, def.Color, Segments + 1);
            p.line = p.MakeLine("Line", mat, def.Color, 2);
            p.radius = def.Kind == AbilityKind.Barrier || def.Kind == AbilityKind.FireWall ? 0f : def.Radius;
            p.halfWidth = def.Kind == AbilityKind.Barrier ? 3.75f : 0f;
            return p;
        }

        LineRenderer MakeLine(string name, Material mat, Color color, int count)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            var lr = go.AddComponent<LineRenderer>();
            lr.sharedMaterial = mat;
            lr.positionCount = count;
            lr.startWidth = lr.endWidth = 0.08f;
            lr.startColor = lr.endColor = new Color(color.r, color.g, color.b, 0.9f) * 1.6f;
            lr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            lr.useWorldSpace = true;
            return lr;
        }

        /// <summary>Update the marker. lineFrom: draw a line from this point to the target (fire wall).</summary>
        public void Show(Vector3 target, float yaw, Vector3? lineFrom)
        {
            Vector3 up = Vector3.up * 0.06f;
            ring.enabled = radius > 0f;
            if (ring.enabled)
                for (int i = 0; i <= Segments; i++)
                {
                    float a = i / (float)Segments * Mathf.PI * 2f;
                    ring.SetPosition(i, target + up + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * radius);
                }
            line.enabled = halfWidth > 0f || lineFrom.HasValue;
            if (halfWidth > 0f)
            {
                Vector3 side = Quaternion.Euler(0f, yaw, 0f) * Vector3.right * halfWidth;
                line.SetPosition(0, target + up - side);
                line.SetPosition(1, target + up + side);
            }
            else if (lineFrom.HasValue)
            {
                Vector3 from = lineFrom.Value + up;
                Vector3 dir = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
                line.SetPosition(0, from + dir * 1.2f);
                line.SetPosition(1, from + dir * 14f);
            }
        }
    }
}
