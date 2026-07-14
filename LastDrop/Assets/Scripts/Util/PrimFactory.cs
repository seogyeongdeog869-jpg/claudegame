using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    /// 프리미티브/머티리얼/메시 생성 유틸. 에셋 파일 0개 정책의 기반.
    public static class PrimFactory
    {
        static readonly Dictionary<string, Material> mats = new Dictionary<string, Material>();
        static Shader standard;

        static Shader Standard
        {
            get
            {
                if (standard == null) standard = Shader.Find("Standard");
                return standard;
            }
        }

        static string Key(Color c, float metal, float smooth, bool transparent, bool emissive)
        {
            return (int)(c.r * 255) + "," + (int)(c.g * 255) + "," + (int)(c.b * 255) + "," + (int)(c.a * 255)
                + ":" + metal + ":" + smooth + ":" + (transparent ? "t" : "o") + ":" + (emissive ? "e" : "n");
        }

        /// 불투명 스탠다드 머티리얼 (캐시)
        public static Material Mat(Color c, float metallic = 0f, float smoothness = 0.35f)
        {
            string k = Key(c, metallic, smoothness, false, false);
            Material m;
            if (mats.TryGetValue(k, out m)) return m;
            m = new Material(Standard);
            m.color = c;
            m.SetFloat("_Metallic", metallic);
            m.SetFloat("_Glossiness", smoothness);
            mats[k] = m;
            return m;
        }

        /// 반투명 스탠다드 머티리얼 (자기장 벽, 유리 등)
        public static Material TransparentMat(Color c, float smoothness = 0.2f)
        {
            string k = Key(c, 0f, smoothness, true, false);
            Material m;
            if (mats.TryGetValue(k, out m)) return m;
            m = new Material(Standard);
            m.color = c;
            m.SetFloat("_Glossiness", smoothness);
            // Standard 셰이더 Transparent 모드 설정 (공식 레시피)
            m.SetFloat("_Mode", 3f);
            m.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            m.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            m.SetInt("_ZWrite", 0);
            m.DisableKeyword("_ALPHATEST_ON");
            m.EnableKeyword("_ALPHABLEND_ON");
            m.DisableKeyword("_ALPHAPREMULTIPLY_ON");
            m.renderQueue = 3000;
            mats[k] = m;
            return m;
        }

        /// 자체발광 머티리얼 (트레이서, 총구 화염, 룩템 글로우)
        public static Material GlowMat(Color c)
        {
            string k = Key(c, 0f, 0f, false, true);
            Material m;
            if (mats.TryGetValue(k, out m)) return m;
            m = new Material(Standard);
            m.color = c;
            m.EnableKeyword("_EMISSION");
            m.SetColor("_EmissionColor", c * 1.6f);
            mats[k] = m;
            return m;
        }

        // ── 프리미티브 헬퍼 (콜라이더 포함/제외 선택) ──

        public static GameObject Box(Transform parent, Vector3 pos, Vector3 size, Color c, bool collider = true, string name = "box")
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = size;
            go.GetComponent<MeshRenderer>().sharedMaterial = Mat(c);
            if (!collider) Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        public static GameObject Sphere(Transform parent, Vector3 pos, float dia, Color c, bool collider = true, string name = "sphere")
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = new Vector3(dia, dia, dia);
            go.GetComponent<MeshRenderer>().sharedMaterial = Mat(c);
            if (!collider) Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        public static GameObject Cylinder(Transform parent, Vector3 pos, float dia, float height, Color c, bool collider = true, string name = "cyl")
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = new Vector3(dia, height * 0.5f, dia); // 유니티 실린더 기본 높이 2
            go.GetComponent<MeshRenderer>().sharedMaterial = Mat(c);
            if (!collider) Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        public static GameObject Capsule(Transform parent, Vector3 pos, float dia, float height, Color c, bool collider = true, string name = "cap")
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = new Vector3(dia, height * 0.5f, dia);
            go.GetComponent<MeshRenderer>().sharedMaterial = Mat(c);
            if (!collider) Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        public static GameObject Quad(Transform parent, Vector3 pos, Vector2 size, Color c, string name = "quad")
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Quad);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = new Vector3(size.x, size.y, 1f);
            go.GetComponent<MeshRenderer>().sharedMaterial = Mat(c);
            Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        /// 위가 뚫린 원통 벽 메시 (자기장 벽). 안팎 양면.
        public static Mesh TubeMesh(int segments, float height)
        {
            var verts = new List<Vector3>();
            var tris = new List<int>();
            var uvs = new List<Vector2>();
            for (int i = 0; i <= segments; i++)
            {
                float a = (float)i / segments * Mathf.PI * 2f;
                float x = Mathf.Cos(a), z = Mathf.Sin(a);
                verts.Add(new Vector3(x, 0f, z));
                verts.Add(new Vector3(x, height, z));
                uvs.Add(new Vector2((float)i / segments, 0f));
                uvs.Add(new Vector2((float)i / segments, 1f));
            }
            for (int i = 0; i < segments; i++)
            {
                int b = i * 2;
                // 바깥면
                tris.Add(b); tris.Add(b + 1); tris.Add(b + 2);
                tris.Add(b + 2); tris.Add(b + 1); tris.Add(b + 3);
                // 안쪽면 (역방향)
                tris.Add(b); tris.Add(b + 2); tris.Add(b + 1);
                tris.Add(b + 2); tris.Add(b + 3); tris.Add(b + 1);
            }
            var mesh = new Mesh();
            mesh.SetVertices(verts);
            mesh.SetTriangles(tris, 0);
            mesh.SetUVs(0, uvs);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }

        /// 납작한 링 메시 (미니맵 자기장 표시)
        public static Mesh RingMesh(int segments, float innerRatio)
        {
            var verts = new List<Vector3>();
            var tris = new List<int>();
            for (int i = 0; i <= segments; i++)
            {
                float a = (float)i / segments * Mathf.PI * 2f;
                float x = Mathf.Cos(a), z = Mathf.Sin(a);
                verts.Add(new Vector3(x * innerRatio, 0f, z * innerRatio));
                verts.Add(new Vector3(x, 0f, z));
            }
            for (int i = 0; i < segments; i++)
            {
                int b = i * 2;
                tris.Add(b); tris.Add(b + 2); tris.Add(b + 1);
                tris.Add(b + 1); tris.Add(b + 2); tris.Add(b + 3);
            }
            var mesh = new Mesh();
            mesh.SetVertices(verts);
            mesh.SetTriangles(tris, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }

        /// 메시 렌더 GO 생성
        public static GameObject MeshGO(Transform parent, Mesh mesh, Material mat, string name)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            return go;
        }

        public static void SetLayerRecursive(GameObject go, int layer)
        {
            go.layer = layer;
            for (int i = 0; i < go.transform.childCount; i++)
                SetLayerRecursive(go.transform.GetChild(i).gameObject, layer);
        }
    }
}
