using UnityEngine;

namespace Nightfall
{
    /// 물리 엔진 없이 쓰는 거리 기반 충돌 유틸. 계약 §4.
    /// 대상: Solid 자원 노드 + Blocking 구조물 + 월드 경계.
    public static class WorldCollision
    {
        /// 원-원 밀어내기(2회 반복) 후 월드 경계 클램프한 위치를 반환.
        public static Vector2 Resolve(Vector2 pos, float radius)
        {
            for (int iter = 0; iter < 2; iter++)
            {
                for (int i = 0; i < ResourceNode.All.Count; i++)
                {
                    var n = ResourceNode.All[i];
                    if (n == null || !n.Solid || n.Hp <= 0) continue;
                    pos = PushOut(pos, radius, n.Pos, n.Radius);
                }
                for (int i = 0; i < Structure.All.Count; i++)
                {
                    var s = Structure.All[i];
                    if (s == null || !s.Blocking || s.Hp <= 0f) continue;
                    pos = PushOut(pos, radius, s.Pos, s.Radius);
                }
            }

            float hw = Config.WORLD_W * 0.5f - radius;
            float hh = Config.WORLD_H * 0.5f - radius;
            pos.x = Mathf.Clamp(pos.x, -hw, hw);
            pos.y = Mathf.Clamp(pos.y, -hh, hh);
            return pos;
        }

        /// 해당 위치가 Solid 노드/Blocking 구조물/경계와 겹치면 true (건설 배치 판정용).
        public static bool Blocked(Vector2 pos, float radius)
        {
            float hw = Config.WORLD_W * 0.5f - radius;
            float hh = Config.WORLD_H * 0.5f - radius;
            if (pos.x < -hw || pos.x > hw || pos.y < -hh || pos.y > hh) return true;

            for (int i = 0; i < ResourceNode.All.Count; i++)
            {
                var n = ResourceNode.All[i];
                if (n == null || !n.Solid || n.Hp <= 0) continue;
                if (Overlap(pos, radius, n.Pos, n.Radius)) return true;
            }
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s == null || !s.Blocking || s.Hp <= 0f) continue;
                if (Overlap(pos, radius, s.Pos, s.Radius)) return true;
            }
            return false;
        }

        static bool Overlap(Vector2 a, float ra, Vector2 b, float rb)
        {
            float r = ra + rb;
            return (a - b).sqrMagnitude < r * r;
        }

        // 겹쳤으면 겹친 만큼 밖으로 밀어낸다
        static Vector2 PushOut(Vector2 pos, float radius, Vector2 center, float otherRadius)
        {
            Vector2 d = pos - center;
            float minDist = radius + otherRadius;
            float sq = d.sqrMagnitude;
            if (sq >= minDist * minDist) return pos;
            float dist = Mathf.Sqrt(sq);
            Vector2 dir = dist > 0.0001f ? d / dist : Vector2.right;
            return center + dir * minDist;
        }
    }
}
