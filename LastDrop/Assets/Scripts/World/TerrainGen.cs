using UnityEngine;

namespace LastDrop
{
    /// 절차 생성 섬 지형: 노이즈 높이맵 메시 + 자동 채색 텍스처 + 콜라이더 + 바다.
    public static class TerrainGen
    {
        const int GRID = 128;                 // 128x128 셀 (16.6k 버텍스)
        static float ox1, oz1, ox2, oz2, ox3, oz3;
        static bool seeded;

        public static void Seed(int seed)
        {
            var rng = new System.Random(seed);
            ox1 = (float)rng.NextDouble() * 1000f; oz1 = (float)rng.NextDouble() * 1000f;
            ox2 = (float)rng.NextDouble() * 1000f; oz2 = (float)rng.NextDouble() * 1000f;
            ox3 = (float)rng.NextDouble() * 1000f; oz3 = (float)rng.NextDouble() * 1000f;
            seeded = true;
        }

        /// 월드 좌표 → 지형 높이. 섬 형태(가장자리는 물 아래로).
        public static float Height(float x, float z)
        {
            if (!seeded) Seed(12345);
            float h = Mathf.PerlinNoise(ox1 + x * 0.008f, oz1 + z * 0.008f) * 24f
                    + Mathf.PerlinNoise(ox2 + x * 0.030f, oz2 + z * 0.030f) * 6f
                    + Mathf.PerlinNoise(ox3 + x * 0.110f, oz3 + z * 0.110f) * 1.6f;
            // 방사형 감쇠 → 섬
            float dist = Mathf.Sqrt(x * x + z * z);
            float t = Mathf.Clamp01(1f - dist / (Config.MAP_SIZE * 0.52f));
            t = t * t * (3f - 2f * t);            // smoothstep
            return h * Mathf.Pow(t, 1.15f) - 5f;  // 가장자리 -5m (물속)
        }

        /// 지면 위 좌표 (y = 지형 높이)
        public static Vector3 SurfacePos(float x, float z)
        {
            return new Vector3(x, Height(x, z), z);
        }

        /// 대략적 경사(도)
        public static float SlopeDeg(float x, float z)
        {
            float e = 1.5f;
            float dx = Height(x + e, z) - Height(x - e, z);
            float dz = Height(x, z + e) - Height(x, z - e);
            float grad = Mathf.Sqrt(dx * dx + dz * dz) / (2f * e);
            return Mathf.Atan(grad) * Mathf.Rad2Deg;
        }

        /// 지형 + 바다 생성
        public static void Build(Transform parent, int seed)
        {
            Seed(seed);

            float size = Config.MAP_SIZE;
            float half = size * 0.5f;
            int vcount = (GRID + 1) * (GRID + 1);
            var verts = new Vector3[vcount];
            var uvs = new Vector2[vcount];

            for (int gz = 0; gz <= GRID; gz++)
            {
                for (int gx = 0; gx <= GRID; gx++)
                {
                    float x = -half + size * gx / GRID;
                    float z = -half + size * gz / GRID;
                    int i = gz * (GRID + 1) + gx;
                    verts[i] = new Vector3(x, Height(x, z), z);
                    uvs[i] = new Vector2((float)gx / GRID, (float)gz / GRID);
                }
            }

            var tris = new int[GRID * GRID * 6];
            int ti = 0;
            for (int gz = 0; gz < GRID; gz++)
            {
                for (int gx = 0; gx < GRID; gx++)
                {
                    int i = gz * (GRID + 1) + gx;
                    tris[ti++] = i; tris[ti++] = i + GRID + 1; tris[ti++] = i + 1;
                    tris[ti++] = i + 1; tris[ti++] = i + GRID + 1; tris[ti++] = i + GRID + 2;
                }
            }

            var mesh = new Mesh();
            mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            mesh.vertices = verts;
            mesh.triangles = tris;
            mesh.uv = uvs;
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();

            var go = new GameObject("Terrain");
            go.transform.SetParent(parent, false);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var mr = go.AddComponent<MeshRenderer>();
            var mat = new Material(Shader.Find("Standard"));
            mat.mainTexture = BakeSplat();
            mat.SetFloat("_Glossiness", 0.12f);
            mr.sharedMaterial = mat;
            go.AddComponent<MeshCollider>().sharedMesh = mesh;

            BuildSea(parent);
        }

        // 높이/경사 기반 자동 채색 텍스처 (모래/풀/흙/바위)
        // 최적화: 높이를 그리드에 1회만 굽고, 경사는 이웃 픽셀 차분으로 계산 (Height 재호출 없음)
        static Texture2D BakeSplat()
        {
            const int T = 512;
            var tex = new Texture2D(T, T, TextureFormat.RGB24, true);
            var px = new Color[T * T];
            float size = Config.MAP_SIZE, half = size * 0.5f;
            float step = size / (T - 1);

            // 1) 높이 그리드
            var hg = new float[T * T];
            for (int py = 0; py < T; py++)
            {
                float z = -half + size * py / (T - 1);
                for (int pxi = 0; pxi < T; pxi++)
                    hg[py * T + pxi] = Height(-half + size * pxi / (T - 1), z);
            }

            Color sand = new Color(0.78f, 0.71f, 0.50f);
            Color grassA = new Color(0.32f, 0.48f, 0.22f);
            Color grassB = new Color(0.40f, 0.55f, 0.26f);
            Color dirt = new Color(0.48f, 0.38f, 0.24f);
            Color rock = new Color(0.46f, 0.46f, 0.48f);
            Color deep = new Color(0.10f, 0.24f, 0.32f);   // 물밑

            // 2) 채색
            for (int py = 0; py < T; py++)
            {
                float z = -half + size * py / (T - 1);
                for (int pxi = 0; pxi < T; pxi++)
                {
                    float x = -half + size * pxi / (T - 1);
                    int i = py * T + pxi;
                    float h = hg[i];

                    // 이웃 차분 경사
                    int xl = pxi > 0 ? i - 1 : i, xr = pxi < T - 1 ? i + 1 : i;
                    int yd = py > 0 ? i - T : i, yu = py < T - 1 ? i + T : i;
                    float dx = (hg[xr] - hg[xl]) / (2f * step);
                    float dz = (hg[yu] - hg[yd]) / (2f * step);
                    float slope = Mathf.Atan(Mathf.Sqrt(dx * dx + dz * dz)) * Mathf.Rad2Deg;

                    float n = Mathf.PerlinNoise(ox2 + x * 0.05f, oz2 + z * 0.05f);

                    Color c;
                    if (h < 0.2f) c = deep;
                    else if (h < 1.6f) c = sand;
                    else
                    {
                        c = Color.Lerp(grassA, grassB, n);
                        if (n > 0.62f && h > 4f) c = Color.Lerp(c, dirt, (n - 0.62f) * 2.2f);
                        if (slope > 26f) c = Color.Lerp(c, rock, Mathf.Clamp01((slope - 26f) / 14f));
                        if (h > 17f) c = Color.Lerp(c, rock, Mathf.Clamp01((h - 17f) / 6f));
                    }
                    // 미세 명암
                    float shade = 0.92f + Mathf.PerlinNoise(x * 0.3f, z * 0.3f) * 0.16f;
                    px[i] = new Color(c.r * shade, c.g * shade, c.b * shade);
                }
            }
            tex.SetPixels(px);
            tex.Apply(true);
            tex.wrapMode = TextureWrapMode.Clamp;
            return tex;
        }

        static void BuildSea(Transform parent)
        {
            var sea = GameObject.CreatePrimitive(PrimitiveType.Plane); // 10x10 기본
            sea.name = "Sea";
            sea.transform.SetParent(parent, false);
            sea.transform.localPosition = new Vector3(0f, Config.WATER_Y, 0f);
            sea.transform.localScale = new Vector3(Config.MAP_SIZE * 0.25f, 1f, Config.MAP_SIZE * 0.25f);
            var m = PrimFactory.TransparentMat(new Color(0.12f, 0.35f, 0.50f, 0.82f), 0.9f);
            sea.GetComponent<MeshRenderer>().sharedMaterial = m;
            Object.Destroy(sea.GetComponent<Collider>());
            sea.AddComponent<SeaWave>();
        }
    }

    /// 바다 미세 물결 (느린 상하 요동 — 해안선이 살아 보이게)
    public class SeaWave : MonoBehaviour
    {
        void Update()
        {
            transform.position = new Vector3(0f,
                Config.WATER_Y + Mathf.Sin(Time.time * 0.45f) * 0.14f + Mathf.Sin(Time.time * 1.3f) * 0.05f,
                0f);
        }
    }
}
