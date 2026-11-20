using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace TheRounds
{
    /// <summary>
    /// Procedural unit primitives (cube, cylinder, sphere, quad) plus a helper to spawn a
    /// mesh part. Avoids GameObject.CreatePrimitive so no colliders/default materials are dragged in.
    /// </summary>
    public static class MeshFactory
    {
        static Mesh cube, cylinder, sphere, quad;

        /// <summary>1 x 1 x 1 cube centred at the origin, 0..1 UVs per face.</summary>
        public static Mesh Cube
        {
            get
            {
                if (cube == null)
                {
                    var mb = new MeshBuilder();
                    mb.AddBox(Vector3.zero, Vector3.one, Quaternion.identity);
                    cube = mb.ToMesh("Rounds_Cube");
                }
                return cube;
            }
        }

        /// <summary>1 x 1 quad in the XY plane facing +Z.</summary>
        public static Mesh Quad
        {
            get
            {
                if (quad == null)
                {
                    var mb = new MeshBuilder();
                    mb.AddRect(Vector3.zero, Vector3.forward, Vector3.up, 1f, 1f, new Rect(0, 0, 1, 1));
                    quad = mb.ToMesh("Rounds_Quad");
                }
                return quad;
            }
        }

        /// <summary>Cylinder along Y, radius 0.5, height 1, centred at the origin.</summary>
        public static Mesh Cylinder
        {
            get
            {
                if (cylinder == null) cylinder = BuildCylinder(14);
                return cylinder;
            }
        }

        /// <summary>UV sphere of radius 0.5.</summary>
        public static Mesh Sphere
        {
            get
            {
                if (sphere == null) sphere = BuildSphere(16, 10);
                return sphere;
            }
        }

        static Mesh BuildCylinder(int seg)
        {
            var v = new List<Vector3>();
            var n = new List<Vector3>();
            var uv = new List<Vector2>();
            var t = new List<int>();
            // side
            for (int i = 0; i <= seg; i++)
            {
                float a = i / (float)seg * Mathf.PI * 2f;
                var dir = new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a));
                v.Add(dir * 0.5f + Vector3.down * 0.5f); n.Add(dir); uv.Add(new Vector2(i / (float)seg, 0f));
                v.Add(dir * 0.5f + Vector3.up * 0.5f); n.Add(dir); uv.Add(new Vector2(i / (float)seg, 1f));
            }
            for (int i = 0; i < seg; i++)
            {
                int b = i * 2;
                // Clockwise when seen from outside (Unity front faces).
                t.Add(b); t.Add(b + 1); t.Add(b + 3);
                t.Add(b); t.Add(b + 3); t.Add(b + 2);
            }
            // caps
            for (int cap = 0; cap < 2; cap++)
            {
                float y = cap == 0 ? 0.5f : -0.5f;
                Vector3 nn = cap == 0 ? Vector3.up : Vector3.down;
                int center = v.Count;
                v.Add(new Vector3(0f, y, 0f)); n.Add(nn); uv.Add(new Vector2(0.5f, 0.5f));
                for (int i = 0; i <= seg; i++)
                {
                    float a = i / (float)seg * Mathf.PI * 2f;
                    v.Add(new Vector3(Mathf.Cos(a) * 0.5f, y, Mathf.Sin(a) * 0.5f));
                    n.Add(nn);
                    uv.Add(new Vector2(0.5f + Mathf.Cos(a) * 0.5f, 0.5f + Mathf.Sin(a) * 0.5f));
                }
                for (int i = 0; i < seg; i++)
                {
                    int a0 = center + 1 + i, a1 = center + 2 + i;
                    if (cap == 0) { t.Add(center); t.Add(a1); t.Add(a0); }
                    else { t.Add(center); t.Add(a0); t.Add(a1); }
                }
            }
            var m = new Mesh { name = "Rounds_Cylinder" };
            m.SetVertices(v); m.SetNormals(n); m.SetUVs(0, uv); m.SetTriangles(t, 0);
            FixWinding(m);
            m.RecalculateBounds();
            return m;
        }

        static Mesh BuildSphere(int lon, int lat)
        {
            var v = new List<Vector3>();
            var n = new List<Vector3>();
            var uv = new List<Vector2>();
            var t = new List<int>();
            for (int y = 0; y <= lat; y++)
            {
                float pv = y / (float)lat;
                float theta = pv * Mathf.PI;
                for (int x = 0; x <= lon; x++)
                {
                    float pu = x / (float)lon;
                    float phi = pu * Mathf.PI * 2f;
                    var dir = new Vector3(Mathf.Sin(theta) * Mathf.Cos(phi), Mathf.Cos(theta), Mathf.Sin(theta) * Mathf.Sin(phi));
                    v.Add(dir * 0.5f); n.Add(dir); uv.Add(new Vector2(pu, 1f - pv));
                }
            }
            for (int y = 0; y < lat; y++)
                for (int x = 0; x < lon; x++)
                {
                    int a = y * (lon + 1) + x;
                    int b = a + lon + 1;
                    t.Add(a); t.Add(a + 1); t.Add(b);
                    t.Add(a + 1); t.Add(b + 1); t.Add(b);
                }
            var m = new Mesh { name = "Rounds_Sphere" };
            m.SetVertices(v); m.SetNormals(n); m.SetUVs(0, uv); m.SetTriangles(t, 0);
            FixWinding(m);
            m.RecalculateBounds();
            return m;
        }

        /// <summary>Flip any triangle whose geometric normal points against its vertex normals.</summary>
        static void FixWinding(Mesh m)
        {
            var v = m.vertices;
            var n = m.normals;
            var t = m.triangles;
            for (int i = 0; i < t.Length; i += 3)
            {
                Vector3 a = v[t[i]], b = v[t[i + 1]], c = v[t[i + 2]];
                Vector3 avgN = n[t[i]] + n[t[i + 1]] + n[t[i + 2]];
                Vector3 geo = Vector3.Cross(b - a, c - a);
                if (geo.sqrMagnitude < 1e-12f) continue;
                if (Vector3.Dot(geo, avgN) < 0f)
                {
                    int tmp = t[i + 1];
                    t[i + 1] = t[i + 2];
                    t[i + 2] = tmp;
                }
            }
            m.triangles = t;
        }

        /// <summary>Create a child object rendering <paramref name="mesh"/>.</summary>
        public static GameObject Part(string name, Transform parent, Mesh mesh, Material mat,
            Vector3 localPos, Vector3 localScale, Vector3 localEuler, bool castShadows = true)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localRotation = Quaternion.Euler(localEuler);
            go.transform.localScale = localScale;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = mat;
            r.shadowCastingMode = castShadows ? ShadowCastingMode.On : ShadowCastingMode.Off;
            r.receiveShadows = true;
            return go;
        }

        /// <summary>Static mesh object (used for combined level geometry).</summary>
        public static GameObject MeshObject(string name, Transform parent, Mesh mesh, Material mat, bool castShadows)
        {
            return Part(name, parent, mesh, mat, Vector3.zero, Vector3.one, Vector3.zero, castShadows);
        }

        public static Transform Pivot(string name, Transform parent, Vector3 localPos, Vector3 localEuler)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localRotation = Quaternion.Euler(localEuler);
            return go.transform;
        }
    }
}
