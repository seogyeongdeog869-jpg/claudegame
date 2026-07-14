using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    /// 마을(건물)/숲/바위 배치 + 파밍 포인트 산출.
    public static class MapBuilder
    {
        public static readonly List<Vector3> LootPoints = new List<Vector3>();   // 실내 위주 (고급)
        public static readonly List<Vector3> FieldLootPoints = new List<Vector3>(); // 야외 (일반)

        static readonly Color[] WALL_COLORS =
        {
            new Color(0.72f, 0.68f, 0.62f), new Color(0.62f, 0.48f, 0.38f),
            new Color(0.55f, 0.58f, 0.62f), new Color(0.70f, 0.60f, 0.45f),
        };

        public static void Build(Transform parent, int seed)
        {
            LootPoints.Clear();
            FieldLootPoints.Clear();
            Random.InitState(seed * 7919 + 13);

            BuildTowns(parent);
            BuildForests(parent);
            BuildRocks(parent);
            BuildPalms(parent);
            BuildGrass(parent);
            BuildClouds(parent);
        }

        // ── 마을 5~6개 ─────────────────────────────
        static void BuildTowns(Transform parent)
        {
            var centers = new List<Vector3>();
            int want = 6;
            for (int tries = 0; tries < 300 && centers.Count < want; tries++)
            {
                Vector2 p = RandomLand(0.42f);
                if (p == Vector2.zero) continue;
                float h = TerrainGen.Height(p.x, p.y);
                if (h < 3f || h > 14f || TerrainGen.SlopeDeg(p.x, p.y) > 9f) continue;
                bool far = true;
                for (int i = 0; i < centers.Count; i++)
                    if (Vector2.Distance(new Vector2(centers[i].x, centers[i].z), p) < 130f) { far = false; break; }
                if (!far) continue;
                centers.Add(new Vector3(p.x, h, p.y));
            }

            for (int c = 0; c < centers.Count; c++)
            {
                int buildings = Random.Range(4, 9);
                for (int b = 0; b < buildings; b++)
                {
                    float ang = Random.value * Mathf.PI * 2f;
                    float dist = Random.Range(8f, 42f);
                    float bx = centers[c].x + Mathf.Cos(ang) * dist;
                    float bz = centers[c].z + Mathf.Sin(ang) * dist;
                    if (TerrainGen.Height(bx, bz) < 2f) continue;
                    if (Random.value < 0.22f) BuildWarehouse(parent, bx, bz);
                    else BuildHouse(parent, bx, bz);
                }
            }
        }

        // 단칸 가옥: 기초 슬래브 + 벽 4면(문/창 구멍) + 지붕. 실내 파밍 2~4개.
        static void BuildHouse(Transform parent, float cx, float cz)
        {
            float w = Random.Range(9f, 14f);       // x 폭
            float d = Random.Range(8f, 12f);       // z 깊이
            float wallH = 3.2f;
            float yaw = Random.Range(0, 4) * 90f;  // 축 정렬 (콜라이더 단순화)

            // 기초: 네 모서리 중 최고 지형에 맞춤
            float gy = Mathf.Max(
                Mathf.Max(TerrainGen.Height(cx - w / 2, cz - d / 2), TerrainGen.Height(cx + w / 2, cz - d / 2)),
                Mathf.Max(TerrainGen.Height(cx - w / 2, cz + d / 2), TerrainGen.Height(cx + w / 2, cz + d / 2)));

            var root = new GameObject("house");
            root.transform.SetParent(parent, false);
            root.transform.position = new Vector3(cx, gy, cz);
            root.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            Transform rt = root.transform;

            Color wall = WALL_COLORS[Random.Range(0, WALL_COLORS.Length)];
            Color roof = new Color(0.35f, 0.20f, 0.16f);
            float t = 0.3f;                        // 벽 두께
            float doorW = 1.6f, doorH = 2.3f;

            // 바닥 슬래브
            PrimFactory.Box(rt, new Vector3(0f, 0.15f, 0f), new Vector3(w + 0.6f, 0.3f, d + 0.6f),
                new Color(0.55f, 0.55f, 0.55f), true, "floor");

            // 앞벽 (문 구멍): 좌/우 조각 + 문 위 인방
            float sideW = (w - doorW) * 0.5f;
            PrimFactory.Box(rt, new Vector3(-(doorW + sideW) * 0.5f, wallH * 0.5f + 0.3f, -d * 0.5f),
                new Vector3(sideW, wallH, t), wall, true, "wallF1");
            PrimFactory.Box(rt, new Vector3((doorW + sideW) * 0.5f, wallH * 0.5f + 0.3f, -d * 0.5f),
                new Vector3(sideW, wallH, t), wall, true, "wallF2");
            PrimFactory.Box(rt, new Vector3(0f, doorH + (wallH - doorH) * 0.5f + 0.3f, -d * 0.5f),
                new Vector3(doorW, wallH - doorH, t), wall, true, "wallFTop");

            // 뒷벽 (창문: 상하 조각)
            PrimFactory.Box(rt, new Vector3(0f, 0.3f + 0.55f, d * 0.5f), new Vector3(w, 1.1f, t), wall, true, "wallB1");
            PrimFactory.Box(rt, new Vector3(0f, 0.3f + wallH - 0.5f, d * 0.5f), new Vector3(w, 1.0f, t), wall, true, "wallB2");
            PrimFactory.Box(rt, new Vector3(-w * 0.35f, 0.3f + wallH * 0.5f, d * 0.5f), new Vector3(w * 0.3f, wallH, t), wall, true, "wallB3");
            PrimFactory.Box(rt, new Vector3(w * 0.35f, 0.3f + wallH * 0.5f, d * 0.5f), new Vector3(w * 0.3f, wallH, t), wall, true, "wallB4");

            // 좌우 벽
            PrimFactory.Box(rt, new Vector3(-w * 0.5f, wallH * 0.5f + 0.3f, 0f), new Vector3(t, wallH, d), wall, true, "wallL");
            PrimFactory.Box(rt, new Vector3(w * 0.5f, wallH * 0.5f + 0.3f, 0f), new Vector3(t, wallH, d), wall, true, "wallR");

            // 지붕 + 처마 트림
            PrimFactory.Box(rt, new Vector3(0f, wallH + 0.45f, 0f), new Vector3(w + 0.9f, 0.3f, d + 0.9f), roof, true, "roof");
            PrimFactory.Box(rt, new Vector3(0f, wallH + 0.28f, 0f), new Vector3(w + 1.1f, 0.08f, d + 1.1f), roof * 0.75f, false, "trim");

            // 창틀 (뒷벽 창문 구멍 테두리 — 장식)
            Color frame = new Color(0.20f, 0.16f, 0.12f);
            PrimFactory.Box(rt, new Vector3(0f, 0.3f + 1.35f, d * 0.5f + 0.02f), new Vector3(w * 0.42f, 0.08f, t), frame, false, "sillB");
            PrimFactory.Box(rt, new Vector3(0f, 0.3f + wallH - 1.02f, d * 0.5f + 0.02f), new Vector3(w * 0.42f, 0.08f, t), frame, false, "sillT");

            // 현관: 문 위 차양 + 기둥 2개
            PrimFactory.Box(rt, new Vector3(0f, doorH + 0.55f, -d * 0.5f - 0.7f), new Vector3(doorW + 1.4f, 0.14f, 1.5f), roof, false, "porchRoof");
            PrimFactory.Box(rt, new Vector3(-(doorW + 1f) * 0.5f, (doorH + 0.4f) * 0.5f, -d * 0.5f - 1.3f), new Vector3(0.14f, doorH + 0.4f, 0.14f), frame, true, "postL");
            PrimFactory.Box(rt, new Vector3((doorW + 1f) * 0.5f, (doorH + 0.4f) * 0.5f, -d * 0.5f - 1.3f), new Vector3(0.14f, doorH + 0.4f, 0.14f), frame, true, "postR");

            // 굴뚝 (40%)
            if (Random.value < 0.4f)
                PrimFactory.Box(rt, new Vector3(w * 0.3f, wallH + 1.2f, d * 0.25f), new Vector3(0.6f, 1.6f, 0.6f), new Color(0.5f, 0.42f, 0.38f), false, "chimney");

            // 실내 가구 (엄폐물): 테이블/상자
            if (Random.value < 0.7f)
                PrimFactory.Box(rt, new Vector3(Random.Range(-w * 0.25f, w * 0.25f), 0.65f, Random.Range(-d * 0.2f, d * 0.2f)),
                    new Vector3(1.4f, 0.7f, 0.9f), new Color(0.5f, 0.38f, 0.24f), true, "table");
            if (Random.value < 0.6f)
            {
                float cx2 = Random.Range(-w * 0.3f, w * 0.3f);
                float cz2 = d * 0.3f * (Random.value < 0.5f ? 1f : -1f) * 0.8f;
                PrimFactory.Box(rt, new Vector3(cx2, 0.75f, cz2), new Vector3(0.9f, 0.9f, 0.9f), new Color(0.55f, 0.44f, 0.26f), true, "crate");
                PrimFactory.Box(rt, new Vector3(cx2 + 0.3f, 1.55f, cz2 - 0.1f), new Vector3(0.7f, 0.7f, 0.7f), new Color(0.50f, 0.40f, 0.24f), true, "crate2");
            }

            // 실내 파밍 포인트
            int loots = Random.Range(2, 5);
            for (int i = 0; i < loots; i++)
            {
                Vector3 local = new Vector3(Random.Range(-w * 0.32f, w * 0.32f), 0.45f, Random.Range(-d * 0.32f, d * 0.32f));
                LootPoints.Add(rt.TransformPoint(local));
            }
        }

        // 창고: 크고 높은 개방형 건물 — 고급 파밍 다수
        static void BuildWarehouse(Transform parent, float cx, float cz)
        {
            float w = Random.Range(14f, 18f);
            float d = Random.Range(11f, 15f);
            float wallH = 4.6f;
            float yaw = Random.Range(0, 4) * 90f;
            float gy = Mathf.Max(
                Mathf.Max(TerrainGen.Height(cx - w / 2, cz - d / 2), TerrainGen.Height(cx + w / 2, cz - d / 2)),
                Mathf.Max(TerrainGen.Height(cx - w / 2, cz + d / 2), TerrainGen.Height(cx + w / 2, cz + d / 2)));

            var root = new GameObject("warehouse");
            root.transform.SetParent(parent, false);
            root.transform.position = new Vector3(cx, gy, cz);
            root.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            Transform rt = root.transform;

            Color wall = new Color(0.45f, 0.48f, 0.52f);
            Color roof = new Color(0.32f, 0.34f, 0.38f);
            float t = 0.35f;
            float openW = 4.5f;   // 정면 대형 개구부

            PrimFactory.Box(rt, new Vector3(0f, 0.15f, 0f), new Vector3(w + 0.6f, 0.3f, d + 0.6f), new Color(0.4f, 0.4f, 0.42f), true, "floor");
            float sideW = (w - openW) * 0.5f;
            PrimFactory.Box(rt, new Vector3(-(openW + sideW) * 0.5f, wallH * 0.5f + 0.3f, -d * 0.5f), new Vector3(sideW, wallH, t), wall, true, "wallF1");
            PrimFactory.Box(rt, new Vector3((openW + sideW) * 0.5f, wallH * 0.5f + 0.3f, -d * 0.5f), new Vector3(sideW, wallH, t), wall, true, "wallF2");
            PrimFactory.Box(rt, new Vector3(0f, wallH - 0.45f, -d * 0.5f), new Vector3(openW, 1.2f, t), wall, true, "wallFTop");
            PrimFactory.Box(rt, new Vector3(0f, wallH * 0.5f + 0.3f, d * 0.5f), new Vector3(w, wallH, t), wall, true, "wallB");
            PrimFactory.Box(rt, new Vector3(-w * 0.5f, wallH * 0.5f + 0.3f, 0f), new Vector3(t, wallH, d), wall, true, "wallL");
            PrimFactory.Box(rt, new Vector3(w * 0.5f, wallH * 0.5f + 0.3f, 0f), new Vector3(t, wallH, d), wall, true, "wallR");
            PrimFactory.Box(rt, new Vector3(0f, wallH + 0.5f, 0f), new Vector3(w + 1f, 0.35f, d + 1f), roof, true, "roof");

            // 내부 선반/상자 더미 (엄폐)
            for (int i = 0; i < 4; i++)
            {
                float bx = Random.Range(-w * 0.3f, w * 0.3f);
                float bz = Random.Range(-d * 0.28f, d * 0.28f);
                PrimFactory.Box(rt, new Vector3(bx, 0.85f, bz), new Vector3(1.2f, 1.1f, 1.2f), new Color(0.55f, 0.44f, 0.26f), true, "crate");
                if (Random.value < 0.5f)
                    PrimFactory.Box(rt, new Vector3(bx, 1.9f, bz), new Vector3(1f, 1f, 1f), new Color(0.5f, 0.4f, 0.24f), true, "crate2");
            }

            // 고급 파밍 4~6개
            int loots = Random.Range(4, 7);
            for (int i = 0; i < loots; i++)
            {
                Vector3 local = new Vector3(Random.Range(-w * 0.35f, w * 0.35f), 0.45f, Random.Range(-d * 0.35f, d * 0.35f));
                LootPoints.Add(rt.TransformPoint(local));
            }
        }

        // ── 숲 ─────────────────────────────────────
        static void BuildForests(Transform parent)
        {
            int trees = 320;
            for (int i = 0; i < trees; i++)
            {
                Vector2 p = RandomLand(0.48f);
                if (p == Vector2.zero) continue;
                float h = TerrainGen.Height(p.x, p.y);
                if (h < 1.8f || TerrainGen.SlopeDeg(p.x, p.y) > 30f) continue;
                BuildTree(parent, p.x, h, p.y);
                if (Random.value < 0.18f)
                    FieldLootPoints.Add(new Vector3(p.x + Random.Range(-3f, 3f), 0f, p.y + Random.Range(-3f, 3f)));
            }
        }

        static void BuildTree(Transform parent, float x, float y, float z)
        {
            var root = new GameObject("tree");
            root.transform.SetParent(parent, false);
            root.transform.position = new Vector3(x, y, z);
            float s = Random.Range(0.8f, 1.5f);
            Color trunk = new Color(0.36f, 0.25f, 0.14f);

            if (Random.value < 0.5f)
            {
                // 침엽수: 원기둥 + 원뿔 느낌(구 3개 축소 적층)
                Color leaf = new Color(0.12f, 0.34f + Random.value * 0.08f, 0.16f);
                PrimFactory.Cylinder(root.transform, new Vector3(0f, 2.2f * s, 0f), 0.5f * s, 4.4f * s, trunk, true, "trunk");
                PrimFactory.Sphere(root.transform, new Vector3(0f, 4.4f * s, 0f), 3.4f * s, leaf, false);
                PrimFactory.Sphere(root.transform, new Vector3(0f, 5.9f * s, 0f), 2.5f * s, leaf, false);
                PrimFactory.Sphere(root.transform, new Vector3(0f, 7.1f * s, 0f), 1.5f * s, leaf, false);
            }
            else
            {
                // 활엽수: 굵은 줄기 + 큰 수관
                Color leaf = new Color(0.22f, 0.45f + Random.value * 0.1f, 0.18f);
                PrimFactory.Cylinder(root.transform, new Vector3(0f, 1.8f * s, 0f), 0.7f * s, 3.6f * s, trunk, true, "trunk");
                PrimFactory.Sphere(root.transform, new Vector3(0f, 4.6f * s, 0f), 4.2f * s, leaf, false);
                PrimFactory.Sphere(root.transform, new Vector3(1.1f * s, 3.9f * s, 0.5f * s), 2.8f * s, leaf, false);
                PrimFactory.Sphere(root.transform, new Vector3(-1.0f * s, 4.1f * s, -0.5f * s), 2.6f * s, leaf, false);
            }
        }

        // ── 바위 ────────────────────────────────────
        static void BuildRocks(Transform parent)
        {
            for (int i = 0; i < 90; i++)
            {
                Vector2 p = RandomLand(0.48f);
                if (p == Vector2.zero) continue;
                float h = TerrainGen.Height(p.x, p.y);
                if (h < 1.2f) continue;
                float s = Random.Range(1.2f, 4.5f);
                float tone = Random.Range(0.85f, 1.12f);
                Color rock = new Color(0.47f * tone, 0.47f * tone, 0.50f * tone);
                var go = PrimFactory.Box(parent, Vector3.zero, new Vector3(s, s * Random.Range(0.5f, 0.9f), s * Random.Range(0.6f, 1.2f)),
                    rock, true, "rock");
                go.transform.position = new Vector3(p.x, h + s * 0.15f, p.y);
                go.transform.rotation = Quaternion.Euler(Random.Range(-14f, 14f), Random.value * 360f, Random.Range(-14f, 14f));
                if (Random.value < 0.25f)
                    FieldLootPoints.Add(new Vector3(p.x + Random.Range(-3f, 3f), 0f, p.y + Random.Range(-3f, 3f)));
            }
        }

        // ── 해변 야자수 ──────────────────────────────
        static void BuildPalms(Transform parent)
        {
            Color trunk = new Color(0.48f, 0.35f, 0.20f);
            Color frond = new Color(0.20f, 0.52f, 0.24f);
            int placed = 0;
            for (int t = 0; t < 500 && placed < 40; t++)
            {
                Vector2 p = RandomLand(0.5f);
                if (p == Vector2.zero) continue;
                float h = TerrainGen.Height(p.x, p.y);
                if (h < 0.5f || h > 1.6f) continue;   // 모래사장 높이대만
                placed++;

                var root = new GameObject("palm");
                root.transform.SetParent(parent, false);
                root.transform.position = new Vector3(p.x, h, p.y);
                float lean = Random.Range(4f, 14f);
                float yaw = Random.value * 360f;
                root.transform.rotation = Quaternion.Euler(lean, yaw, 0f);
                float s = Random.Range(0.9f, 1.3f);

                PrimFactory.Cylinder(root.transform, new Vector3(0f, 2.6f * s, 0f), 0.28f * s, 5.2f * s, trunk, true, "trunk");
                // 방사형 잎 (납작 늘린 구 6장)
                for (int f = 0; f < 6; f++)
                {
                    float a = f * 60f;
                    var leaf = PrimFactory.Sphere(root.transform, Vector3.zero, 1f, frond, false, "frond");
                    leaf.transform.localPosition = new Vector3(
                        Mathf.Cos(a * Mathf.Deg2Rad) * 1.1f * s, 5.2f * s, Mathf.Sin(a * Mathf.Deg2Rad) * 1.1f * s);
                    leaf.transform.localScale = new Vector3(2.2f * s, 0.16f * s, 0.7f * s);
                    leaf.transform.localRotation = Quaternion.Euler(0f, -a, -12f);
                }
                PrimFactory.Sphere(root.transform, new Vector3(0f, 5.1f * s, 0f), 0.5f * s, trunk * 0.8f, false, "top");
            }
        }

        // ── 풀 무더기 (교차 쿼드 — 그림자 비활성) ─────────
        static void BuildGrass(Transform parent)
        {
            Color[] tones =
            {
                new Color(0.30f, 0.50f, 0.22f), new Color(0.36f, 0.55f, 0.24f), new Color(0.27f, 0.45f, 0.20f),
            };
            int placed = 0;
            for (int t = 0; t < 1500 && placed < 260; t++)
            {
                Vector2 p = RandomLand(0.46f);
                if (p == Vector2.zero) continue;
                float h = TerrainGen.Height(p.x, p.y);
                if (h < 2f || TerrainGen.SlopeDeg(p.x, p.y) > 22f) continue;
                placed++;

                var root = new GameObject("grass");
                root.transform.SetParent(parent, false);
                root.transform.position = new Vector3(p.x, h + 0.25f, p.y);
                root.transform.rotation = Quaternion.Euler(0f, Random.value * 360f, 0f);
                Color c = tones[Random.Range(0, tones.Length)];
                float s = Random.Range(0.5f, 1.0f);
                // 쿼드는 단면이므로 4방향으로 배치해 어느 각도에서든 보이게
                for (int q = 0; q < 4; q++)
                {
                    var quad = PrimFactory.Quad(root.transform, Vector3.zero, new Vector2(0.9f * s, 0.55f * s), c, "g" + q);
                    quad.transform.localRotation = Quaternion.Euler(0f, q * 90f, 0f);
                    DisableShadows(quad);
                }
            }
        }

        // ── 구름 (떠다니는 반투명 덩어리) ─────────────────
        static void BuildClouds(Transform parent)
        {
            var mat = PrimFactory.TransparentMat(new Color(1f, 1f, 1f, 0.72f), 0.05f);
            for (int i = 0; i < 13; i++)
            {
                var root = new GameObject("cloud");
                root.transform.SetParent(parent, false);
                root.transform.position = new Vector3(
                    Random.Range(-Config.MAP_SIZE, Config.MAP_SIZE) * 0.6f,
                    Random.Range(85f, 135f),
                    Random.Range(-Config.MAP_SIZE, Config.MAP_SIZE) * 0.6f);
                int puffs = Random.Range(3, 6);
                float baseS = Random.Range(14f, 26f);
                for (int k = 0; k < puffs; k++)
                {
                    var puff = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                    Object.Destroy(puff.GetComponent<Collider>());
                    puff.transform.SetParent(root.transform, false);
                    puff.transform.localPosition = new Vector3(k * baseS * 0.45f - puffs * baseS * 0.2f,
                        Random.Range(-2f, 2f), Random.Range(-4f, 4f));
                    float ps = baseS * Random.Range(0.6f, 1f);
                    puff.transform.localScale = new Vector3(ps, ps * 0.38f, ps * 0.8f);
                    var mr = puff.GetComponent<MeshRenderer>();
                    mr.sharedMaterial = mat;
                    mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                }
                root.AddComponent<CloudDrift>();
            }
        }

        static void DisableShadows(GameObject go)
        {
            var mr = go.GetComponent<MeshRenderer>();
            if (mr != null) mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        }

        /// 육지 랜덤 지점 (반경 비율 내). 실패 시 Vector2.zero.
        public static Vector2 RandomLand(float radiusRatio)
        {
            for (int t = 0; t < 12; t++)
            {
                float ang = Random.value * Mathf.PI * 2f;
                float r = Mathf.Sqrt(Random.value) * Config.MAP_SIZE * radiusRatio;
                float x = Mathf.Cos(ang) * r, z = Mathf.Sin(ang) * r;
                if (TerrainGen.Height(x, z) > 0.4f) return new Vector2(x, z);
            }
            return Vector2.zero;
        }
    }

    /// 구름 표류: 천천히 흐르고 맵 밖으로 나가면 반대편에서 재진입
    public class CloudDrift : MonoBehaviour
    {
        float speed;
        void Awake() { speed = Random.Range(1.2f, 2.8f); }
        void Update()
        {
            transform.position += Vector3.right * speed * Time.deltaTime;
            if (transform.position.x > Config.MAP_SIZE * 0.75f)
            {
                Vector3 p = transform.position;
                transform.position = new Vector3(-Config.MAP_SIZE * 0.75f, p.y, p.z);
            }
        }
    }
}
