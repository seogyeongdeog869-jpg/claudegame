using UnityEngine;

namespace Riftline
{
    /// <summary>Capsule (segment + radius) that blocks sight lines while alive (smokes, fire walls).</summary>
    public class VisionBlocker
    {
        public Vector3 A;
        public Vector3 B;
        public float Radius;
        public float Until;

        public bool Alive => Time.time < Until;

        /// <summary>True if the segment from→to passes through the capsule.</summary>
        public bool Intersects(Vector3 from, Vector3 to)
        {
            SegmentClosest(from, to, A, B, out var p, out var q);
            return (p - q).sqrMagnitude < Radius * Radius;
        }

        public bool Contains(Vector3 p)
        {
            Vector3 ab = B - A;
            float t = ab.sqrMagnitude < 1e-6f ? 0f : Mathf.Clamp01(Vector3.Dot(p - A, ab) / ab.sqrMagnitude);
            return (A + ab * t - p).sqrMagnitude < Radius * Radius;
        }

        static void SegmentClosest(Vector3 p1, Vector3 q1, Vector3 p2, Vector3 q2, out Vector3 c1, out Vector3 c2)
        {
            Vector3 d1 = q1 - p1, d2 = q2 - p2, r = p1 - p2;
            float a = Vector3.Dot(d1, d1), e = Vector3.Dot(d2, d2), f = Vector3.Dot(d2, r);
            float s, t;
            if (a <= 1e-6f && e <= 1e-6f) { c1 = p1; c2 = p2; return; }
            if (a <= 1e-6f) { s = 0f; t = Mathf.Clamp01(f / e); }
            else
            {
                float c = Vector3.Dot(d1, r);
                if (e <= 1e-6f) { t = 0f; s = Mathf.Clamp01(-c / a); }
                else
                {
                    float b = Vector3.Dot(d1, d2), denom = a * e - b * b;
                    s = denom > 1e-6f ? Mathf.Clamp01((b * f - c * e) / denom) : 0f;
                    t = (b * s + f) / e;
                    if (t < 0f) { t = 0f; s = Mathf.Clamp01(-c / a); }
                    else if (t > 1f) { t = 1f; s = Mathf.Clamp01((b - c) / a); }
                }
            }
            c1 = p1 + d1 * s;
            c2 = p2 + d2 * t;
        }
    }
}
