using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    /// 전투 이펙트: 트레이서/총구화염/피탄/혈흔/간이 파티클. 정적 API, 내부 싱글턴 호스트.
    public class Fx : MonoBehaviour
    {
        public static Fx I;

        class Particle
        {
            public Transform tf;
            public MeshRenderer mr;
            public Vector3 vel;
            public float life, maxLife;
            public Color color;
            public bool gravity;
        }

        readonly List<Particle> particles = new List<Particle>();

        public static void Ensure(Transform parent)
        {
            if (I != null) return;
            var go = new GameObject("Fx");
            go.transform.SetParent(parent, false);
            I = go.AddComponent<Fx>();
        }

        void Update()
        {
            float dt = Time.deltaTime;
            for (int i = particles.Count - 1; i >= 0; i--)
            {
                var p = particles[i];
                if (p.tf == null) { particles.RemoveAt(i); continue; }
                p.life -= dt;
                if (p.life <= 0f) { Destroy(p.tf.gameObject); particles.RemoveAt(i); continue; }
                if (p.gravity) p.vel += Vector3.down * 12f * dt;
                p.tf.position += p.vel * dt;
                float a = Mathf.Clamp01(p.life / p.maxLife);
                p.tf.localScale = Vector3.one * (0.06f + 0.1f * a);
                if (p.mr != null) p.mr.sharedMaterial = PrimFactory.GlowMat(p.color * (0.4f + 0.6f * a));
            }
        }

        void Spawn(Vector3 pos, Vector3 vel, Color c, float life, bool gravity)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(transform, false);
            go.transform.position = pos;
            go.transform.localScale = Vector3.one * 0.12f;
            var mr = go.GetComponent<MeshRenderer>();
            mr.sharedMaterial = PrimFactory.GlowMat(c);
            var p = new Particle();
            p.tf = go.transform;
            p.mr = mr;
            p.vel = vel;
            p.maxLife = life;
            p.life = life;
            p.color = c;
            p.gravity = gravity;
            particles.Add(p);
        }

        // ── 공개 API ────────────────────────────────

        /// 총알 궤적 (LineRenderer, 0.07s 페이드)
        public static void Tracer(Vector3 from, Vector3 to)
        {
            if (I == null) return;
            var go = new GameObject("tracer");
            go.transform.SetParent(I.transform, false);
            var lr = go.AddComponent<LineRenderer>();
            lr.positionCount = 2;
            lr.SetPosition(0, from);
            lr.SetPosition(1, to);
            lr.startWidth = 0.035f;
            lr.endWidth = 0.015f;
            lr.material = PrimFactory.GlowMat(new Color(1f, 0.85f, 0.45f));
            lr.useWorldSpace = true;
            I.StartCoroutine(I.CoKill(go, 0.07f));
        }

        /// 총구 화염: 포인트 라이트 + 글로우 박스 한 프레임
        public static void MuzzleFlash(Vector3 pos, Vector3 dir)
        {
            if (I == null) return;
            var go = new GameObject("flash");
            go.transform.SetParent(I.transform, false);
            go.transform.position = pos;
            var light = go.AddComponent<Light>();
            light.type = LightType.Point;
            light.color = new Color(1f, 0.8f, 0.4f);
            light.intensity = 2.6f;
            light.range = 7f;
            var box = PrimFactory.Box(go.transform, Vector3.zero, new Vector3(0.16f, 0.16f, 0.34f),
                new Color(1f, 0.85f, 0.4f), false, "glow");
            box.GetComponent<MeshRenderer>().sharedMaterial = PrimFactory.GlowMat(new Color(1f, 0.85f, 0.4f));
            go.transform.rotation = Quaternion.LookRotation(dir);
            I.StartCoroutine(I.CoKill(go, 0.05f));
        }

        /// 피탄 스파크 (지형/벽)
        public static void Impact(Vector3 pos, Vector3 normal)
        {
            if (I == null) return;
            for (int i = 0; i < 5; i++)
            {
                Vector3 v = (normal + Random.insideUnitSphere * 0.8f).normalized * Random.Range(2f, 5f);
                I.Spawn(pos, v, new Color(0.9f, 0.85f, 0.6f), Random.Range(0.15f, 0.35f), true);
            }
        }

        /// 혈흔
        public static void Blood(Vector3 pos)
        {
            if (I == null) return;
            for (int i = 0; i < 7; i++)
            {
                Vector3 v = Random.insideUnitSphere * Random.Range(1.5f, 4f) + Vector3.up * 1.5f;
                I.Spawn(pos, v, new Color(0.7f, 0.08f, 0.08f), Random.Range(0.25f, 0.5f), true);
            }
        }

        /// 탄피 배출 (오른쪽으로 튀어 포물선 낙하)
        public static void Shell(Vector3 pos, Vector3 rightDir)
        {
            if (I == null) return;
            Vector3 v = (rightDir + Vector3.up * 1.6f + Random.insideUnitSphere * 0.4f) * Random.Range(1.4f, 2.2f);
            I.Spawn(pos, v, new Color(0.85f, 0.7f, 0.25f), Random.Range(0.5f, 0.8f), true);
        }

        /// 착지 먼지
        public static void LandDust(Vector3 pos)
        {
            if (I == null) return;
            for (int i = 0; i < 8; i++)
            {
                Vector3 v = new Vector3(Random.Range(-1f, 1f), Random.Range(0.5f, 1.5f), Random.Range(-1f, 1f)) * 2f;
                I.Spawn(pos, v, new Color(0.7f, 0.65f, 0.55f), Random.Range(0.3f, 0.6f), false);
            }
        }

        IEnumerator CoKill(GameObject go, float t)
        {
            yield return new WaitForSeconds(t);
            if (go != null) Destroy(go);
        }
    }
}
