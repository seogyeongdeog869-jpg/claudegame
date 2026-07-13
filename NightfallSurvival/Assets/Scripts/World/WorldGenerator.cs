using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 월드 생성: 바닥/경계 + 자원 노드 스캐터 + 동물. 새 아침 보충도 담당. 계약 §4.
    public class WorldGenerator : MonoBehaviour
    {
        public static WorldGenerator I;

        readonly List<GameObject> floor = new List<GameObject>();

        void Awake() { I = this; }

        /// 바닥/경계 재생성 + 노드 스캐터 + 동물. 중앙 (0,0) 반경 3u는 비움.
        public void Generate()
        {
            BuildFloor();

            for (int i = 0; i < Config.TREES; i++) SpawnNode("tree", 2f);
            for (int i = 0; i < Config.ROCKS; i++) SpawnNode("rock", 2f);
            for (int i = 0; i < Config.ORES; i++) SpawnOre();
            for (int i = 0; i < Config.BUSHES; i++) SpawnNode("bush", 2f);
            for (int i = 0; i < Config.ANIMALS; i++)
            {
                Vector2 p = FindSpot(2f);
                Animal.Spawn(p);
            }
        }

        /// 새 아침: 나무/돌/광맥/덤불/동물 보충 (계약 §4)
        public void OnNewDay()
        {
            // 부족한 나무 수만큼 각각 30% 확률로 재생성
            int treeCount = CountKind("tree");
            int missing = Config.TREES - treeCount;
            for (int i = 0; i < missing; i++)
                if (Random.value < Config.TREE_RESPAWN_CHANCE) SpawnNode("tree", 2f);

            for (int i = 0; i < Config.ROCKS_PER_DAY; i++) SpawnNode("rock", 2f);
            for (int i = 0; i < Config.ORES_PER_DAY; i++) SpawnOre();

            if (CountKind("bush") < (int)(Config.BUSHES * 0.7f))
                for (int i = 0; i < 5; i++) SpawnNode("bush", 2f);

            int need = Config.ANIMALS - Animal.All.Count;
            for (int i = 0; i < need; i++) Animal.Spawn(FindSpot(2f));
        }

        static int CountKind(string kind)
        {
            int c = 0;
            for (int i = 0; i < ResourceNode.All.Count; i++)
            {
                var n = ResourceNode.All[i];
                if (n != null && n.Kind == kind) c++;
            }
            return c;
        }

        /// 월드 내 랜덤 위치 (경계 margin 안쪽)
        public static Vector2 RandomPos(float margin = 2f)
        {
            float hw = Config.WORLD_W * 0.5f - margin;
            float hh = Config.WORLD_H * 0.5f - margin;
            return new Vector2(Random.Range(-hw, hw), Random.Range(-hh, hh));
        }

        /// 모든 노드/구조물/플레이어와 minDist 이상 떨어져 있으면 true
        public static bool FarFromAll(Vector2 p, float minDist)
        {
            float sq = minDist * minDist;
            for (int i = 0; i < ResourceNode.All.Count; i++)
            {
                var n = ResourceNode.All[i];
                if (n != null && (n.Pos - p).sqrMagnitude < sq) return false;
            }
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s != null && (s.Pos - p).sqrMagnitude < sq) return false;
            }
            if (PlayerController.I != null && (PlayerController.I.Pos - p).sqrMagnitude < sq) return false;
            return true;
        }

        // ── 내부 ──────────────────────────────────────

        // 겹침 회피 + 중앙 3u 제외 스팟 탐색 (최대 30회 시도)
        static Vector2 FindSpot(float margin)
        {
            for (int t = 0; t < 30; t++)
            {
                Vector2 p = RandomPos(margin);
                if (p.sqrMagnitude < 9f) continue;              // 중앙 3u 비움
                if (FarFromAll(p, 1.2f)) return p;
            }
            return RandomPos(margin);
        }

        void SpawnNode(string kind, float margin)
        {
            ResourceNode.Spawn(kind, FindSpot(margin));
        }

        // 광맥: 외곽 30% 밴드에만
        void SpawnOre()
        {
            for (int t = 0; t < 40; t++)
            {
                Vector2 p = RandomPos(2f);
                bool outer = Mathf.Abs(p.x) > Config.WORLD_W * 0.35f || Mathf.Abs(p.y) > Config.WORLD_H * 0.35f;
                if (!outer) continue;
                if (!FarFromAll(p, 1.2f)) continue;
                ResourceNode.Spawn("ore", p);
                return;
            }
        }

        // 바닥 체커(4x4u 패치 두 톤) + 외곽 경계 띠
        void BuildFloor()
        {
            for (int i = floor.Count - 1; i >= 0; i--)
                if (floor[i] != null) Destroy(floor[i]);
            floor.Clear();

            var colA = new Color(0.13f, 0.20f, 0.13f);
            var colB = new Color(0.15f, 0.23f, 0.15f);
            Sprite sA = SpriteFactory.Rect(colA, 32, 32);
            Sprite sB = SpriteFactory.Rect(colB, 32, 32);

            int cols = Mathf.CeilToInt(Config.WORLD_W / 4f);
            int rows = Mathf.CeilToInt(Config.WORLD_H / 4f);
            float x0 = -Config.WORLD_W * 0.5f + 2f;
            float y0 = -Config.WORLD_H * 0.5f + 2f;
            for (int cy = 0; cy < rows; cy++)
            {
                for (int cx = 0; cx < cols; cx++)
                {
                    var sr = SpriteFactory.NewSR(transform, ((cx + cy) % 2 == 0) ? sA : sB,
                        new Vector2(x0 + cx * 4f, y0 + cy * 4f), 4f, 0, null, "floor");
                    sr.sortingOrder = -10000;
                    floor.Add(sr.gameObject);
                }
            }

            // 경계 띠 4개 (어두운 색, 월드 바로 바깥)
            var edge = new Color(0.06f, 0.10f, 0.06f);
            float W = Config.WORLD_W, H = Config.WORLD_H;
            MakeStrip(edge, new Vector2(0f, H * 0.5f + 1f), W + 4f, 2f);
            MakeStrip(edge, new Vector2(0f, -H * 0.5f - 1f), W + 4f, 2f);
            MakeStrip(edge, new Vector2(W * 0.5f + 1f, 0f), 2f, H + 4f);
            MakeStrip(edge, new Vector2(-W * 0.5f - 1f, 0f), 2f, H + 4f);
        }

        void MakeStrip(Color c, Vector2 pos, float w, float h)
        {
            var sr = SpriteFactory.NewSR(transform, SpriteFactory.White, pos, 1f, 0, c, "edge");
            // White = 0.125u → 목표 크기로 스케일
            sr.transform.localScale = new Vector3(w / 0.125f, h / 0.125f, 1f);
            sr.sortingOrder = -9500;
            floor.Add(sr.gameObject);
        }
    }
}
