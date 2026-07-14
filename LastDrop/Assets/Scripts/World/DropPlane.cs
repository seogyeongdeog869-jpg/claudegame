using UnityEngine;

namespace LastDrop
{
    /// 시작 수송기: 맵을 가로질러 비행. 플레이어는 SPACE로 강하.
    public class DropPlane : MonoBehaviour
    {
        public static DropPlane I;

        public Vector3 Velocity { get; private set; }
        public bool Done { get; private set; }        // 맵 통과 완료

        Vector3 dir;

        public static DropPlane Create(Transform parent, int seed)
        {
            Random.InitState(seed * 101 + 3);
            float ang = Random.value * Mathf.PI * 2f;
            Vector3 d = new Vector3(Mathf.Cos(ang), 0f, Mathf.Sin(ang));
            Vector3 start = -d * (Config.MAP_SIZE * 0.62f);
            start.y = Config.PLANE_ALT;

            var go = new GameObject("Plane");
            go.transform.SetParent(parent, false);
            go.transform.position = start;
            go.transform.rotation = Quaternion.LookRotation(d);
            var p = go.AddComponent<DropPlane>();
            p.dir = d;
            p.BuildModel();
            return p;
        }

        void Awake() { I = this; }
        void OnDestroy() { if (I == this) I = null; }

        void BuildModel()
        {
            Color body = new Color(0.35f, 0.38f, 0.42f);
            // 동체 + 날개 + 꼬리
            PrimFactory.Box(transform, Vector3.zero, new Vector3(2.2f, 2.2f, 14f), body, false, "fuselage");
            PrimFactory.Box(transform, new Vector3(0f, 0.4f, 1f), new Vector3(16f, 0.25f, 3f), body, false, "wing");
            PrimFactory.Box(transform, new Vector3(0f, 1.6f, -6.2f), new Vector3(5f, 0.2f, 1.6f), body, false, "tailH");
            PrimFactory.Box(transform, new Vector3(0f, 2.2f, -6.4f), new Vector3(0.2f, 2.2f, 1.6f), body, false, "tailV");
        }

        void Update()
        {
            Velocity = dir * Config.PLANE_SPEED;
            transform.position += Velocity * Time.deltaTime;
            float dist = new Vector2(transform.position.x, transform.position.z).magnitude;
            if (!Done && Vector3.Dot(transform.position, dir) > 0f && dist > Config.MAP_SIZE * 0.62f)
            {
                Done = true;
                Destroy(gameObject, 4f);
            }
        }

        /// 현재 위치가 맵 위(강하 가능 구간)인지
        public bool OverMap()
        {
            return new Vector2(transform.position.x, transform.position.z).magnitude < Config.MAP_SIZE * 0.55f;
        }
    }
}
