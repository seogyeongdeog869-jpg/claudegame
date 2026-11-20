using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace TheRounds
{
    /// <summary>Accumulates quads/boxes into a single mesh. Winding is fixed up automatically from the normal.</summary>
    public class MeshBuilder
    {
        readonly List<Vector3> verts = new List<Vector3>();
        readonly List<Vector3> normals = new List<Vector3>();
        readonly List<Vector2> uvs = new List<Vector2>();
        readonly List<int> tris = new List<int>();

        public int VertexCount => verts.Count;
        public bool IsEmpty => verts.Count == 0;

        /// <summary>
        /// Adds a quad a-b-c-d (a = bottom-left, b = top-left, c = top-right, d = bottom-right when
        /// seen from the front). If the winding disagrees with <paramref name="n"/> it is flipped.
        /// </summary>
        public void AddQuad(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Vector3 n,
            Vector2 ua, Vector2 ub, Vector2 uc, Vector2 ud)
        {
            int i = verts.Count;
            verts.Add(a); verts.Add(b); verts.Add(c); verts.Add(d);
            normals.Add(n); normals.Add(n); normals.Add(n); normals.Add(n);
            uvs.Add(ua); uvs.Add(ub); uvs.Add(uc); uvs.Add(ud);
            bool flip = Vector3.Dot(Vector3.Cross(b - a, c - a), n) < 0f;
            if (!flip)
            {
                tris.Add(i); tris.Add(i + 1); tris.Add(i + 2);
                tris.Add(i); tris.Add(i + 2); tris.Add(i + 3);
            }
            else
            {
                tris.Add(i); tris.Add(i + 2); tris.Add(i + 1);
                tris.Add(i); tris.Add(i + 3); tris.Add(i + 2);
            }
        }

        /// <summary>Vertical/horizontal rectangle facing <paramref name="n"/>, centred at c.</summary>
        public void AddRect(Vector3 c, Vector3 n, Vector3 up, float width, float height, Rect uv)
        {
            Vector3 right = Vector3.Cross(up, -n).normalized;
            Vector3 bl = c - right * (width * 0.5f) - up * (height * 0.5f);
            Vector3 tl = bl + up * height;
            Vector3 tr = tl + right * width;
            Vector3 br = bl + right * width;
            AddQuad(bl, tl, tr, br, n,
                new Vector2(uv.xMin, uv.yMin), new Vector2(uv.xMin, uv.yMax),
                new Vector2(uv.xMax, uv.yMax), new Vector2(uv.xMax, uv.yMin));
        }

        static readonly Vector3[] faceN =
        {
            Vector3.right, Vector3.left, Vector3.forward, Vector3.back, Vector3.up, Vector3.down
        };
        static readonly Vector3[] faceUp =
        {
            Vector3.up, Vector3.up, Vector3.up, Vector3.up, Vector3.forward, Vector3.back
        };

        /// <summary>
        /// Axis-aligned (then rotated) box. uvPerMeter &gt; 0 tiles UVs by world size, otherwise each face gets 0..1.
        /// </summary>
        public void AddBox(Vector3 center, Vector3 size, Quaternion rot, float uvPerMeter = 0f)
        {
            Vector3 half = size * 0.5f;
            for (int f = 0; f < 6; f++)
            {
                Vector3 n = faceN[f];
                Vector3 up = faceUp[f];
                Vector3 right = Vector3.Cross(up, -n);
                float w = Mathf.Abs(Vector3.Dot(right, size));
                float h = Mathf.Abs(Vector3.Dot(up, size));
                float depth = Mathf.Abs(Vector3.Dot(n, half));
                Vector3 fc = n * depth;
                Vector3 bl = fc - right * (w * 0.5f) - up * (h * 0.5f);
                Vector3 tl = bl + up * h;
                Vector3 tr = tl + right * w;
                Vector3 br = bl + right * w;
                float uMax = uvPerMeter > 0f ? w * uvPerMeter : 1f;
                float vMax = uvPerMeter > 0f ? h * uvPerMeter : 1f;
                Vector3 wn = rot * n;
                AddQuad(center + rot * bl, center + rot * tl, center + rot * tr, center + rot * br, wn,
                    new Vector2(0f, 0f), new Vector2(0f, vMax), new Vector2(uMax, vMax), new Vector2(uMax, 0f));
            }
        }

        public Mesh ToMesh(string name)
        {
            var m = new Mesh { name = name };
            if (verts.Count > 65000) m.indexFormat = IndexFormat.UInt32;
            m.SetVertices(verts);
            m.SetNormals(normals);
            m.SetUVs(0, uvs);
            m.SetTriangles(tris, 0);
            m.RecalculateBounds();
            return m;
        }

        public void Clear()
        {
            verts.Clear(); normals.Clear(); uvs.Clear(); tris.Clear();
        }
    }
}
