using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 타격감 연출 허브: 히트스톱 / 흔들림 / 파티클 버스트 / 텍스트 팝업 / 플래시 / 스윙 아크.
    /// 모든 static 메서드는 I == null이면 조용히 무시한다.
    public class EffectsHost : MonoBehaviour
    {
        public static EffectsHost I;

        // 간이 파티클 (EffectsHost가 직접 시뮬레이션)
        class Particle
        {
            public SpriteRenderer sr;
            public Vector2 vel;
            public float life, maxLife;
            public Color baseColor;
        }

        readonly List<Particle> particles = new List<Particle>();
        readonly HashSet<SpriteRenderer> flashing = new HashSet<SpriteRenderer>();
        Coroutine hitStopCo;

        void Awake()
        {
            I = this;
        }

        // 파티클/팝업 부모 (FxRoot 없으면 자기 자신)
        Transform FxParent()
        {
            if (GameManager.I != null && GameManager.I.FxRoot != null) return GameManager.I.FxRoot;
            return transform;
        }

        // ── 파티클 시뮬 ────────────────────────────────
        // 게임플레이 게이트를 걸지 않는다: 일시정지는 timeScale=0으로 자동 정지되고,
        // 게임오버 화면에서도 잔여 파티클이 자연스럽게 사라져야 하기 때문.
        void Update()
        {
            float dt = Time.deltaTime;
            if (dt <= 0f || particles.Count == 0) return;
            for (int i = particles.Count - 1; i >= 0; i--)
            {
                Particle p = particles[i];
                if (p.sr == null) { particles.RemoveAt(i); continue; }
                p.life -= dt;
                if (p.life <= 0f)
                {
                    Destroy(p.sr.gameObject);
                    particles.RemoveAt(i);
                    continue;
                }
                Transform t = p.sr.transform;
                Vector3 pos = t.position;
                pos.x += p.vel.x * dt;
                pos.y += p.vel.y * dt;
                t.position = pos;
                p.vel = p.vel * Mathf.Clamp01(1f - 4.5f * dt);        // 감속
                float a = Mathf.Clamp01(p.life / p.maxLife);          // 페이드
                p.sr.color = new Color(p.baseColor.r, p.baseColor.g, p.baseColor.b, p.baseColor.a * a);
                p.sr.sortingOrder = SpriteFactory.SortOrder(pos.y, 50);
            }
        }

        // ── 히트스톱 ───────────────────────────────────
        /// timeScale 0.05 → duration(실시간) 후 1 복구. Paused면 무시. 중복 호출 시 재시작.
        public static void HitStop(float duration)
        {
            if (I == null) return;
            if (GameManager.I != null && GameManager.I.Paused) return;
            if (I.hitStopCo != null) I.StopCoroutine(I.hitStopCo);
            I.hitStopCo = I.StartCoroutine(I.CoHitStop(duration));
        }

        IEnumerator CoHitStop(float duration)
        {
            Time.timeScale = 0.05f;
            yield return new WaitForSecondsRealtime(duration);
            // 그 사이 일시정지됐으면 timeScale을 건드리지 않는다
            if (GameManager.I == null || !GameManager.I.Paused) Time.timeScale = 1f;
            hitStopCo = null;
        }

        // ── 카메라 흔들림 포워딩 ────────────────────────
        public static void Shake(float strength)
        {
            if (I == null) return;
            if (CameraController.I != null) CameraController.I.Shake(strength);
        }

        // ── 파티클 버스트 ──────────────────────────────
        /// 작은 사각 SR N개를 방사형 랜덤 속도로 뿌리고, 감속+페이드 후 제거.
        public static void Burst(Vector2 pos, Color color, int count, float speed = 3f, float life = 0.5f, float size = 0.12f)
        {
            if (I == null) return;
            Transform parent = I.FxParent();
            float unit = SpriteFactory.White.bounds.size.x; // White 스프라이트 월드 크기 (0.125u)
            for (int i = 0; i < count; i++)
            {
                var go = new GameObject("p");
                go.transform.SetParent(parent, false);
                go.transform.position = new Vector3(pos.x, pos.y, 0f);
                float sz = size * Random.Range(0.7f, 1.4f);
                float sc = unit > 0f ? sz / unit : sz;
                go.transform.localScale = new Vector3(sc, sc, 1f);
                var sr = go.AddComponent<SpriteRenderer>();
                sr.sprite = SpriteFactory.White;
                sr.color = color;
                sr.sortingOrder = SpriteFactory.SortOrder(pos.y, 50);

                float ang = Random.value * Mathf.PI * 2f;
                var p = new Particle();
                p.sr = sr;
                p.vel = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)) * (speed * Random.Range(0.35f, 1.1f));
                p.maxLife = life * Random.Range(0.7f, 1.25f);
                p.life = p.maxLife;
                p.baseColor = color;
                I.particles.Add(p);
            }
        }

        // ── 월드 텍스트 팝업 ────────────────────────────
        /// 위로 떠오르며 페이드(0.8s)되는 TextMesh 팝업.
        public static void Popup(Vector2 pos, string text, Color color, float scale = 1f)
        {
            if (I == null) return;
            var go = new GameObject("popup");
            go.transform.SetParent(I.FxParent(), false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);

            var tm = go.AddComponent<TextMesh>();
            tm.text = text;
            tm.color = color;
            tm.anchor = TextAnchor.MiddleCenter;
            tm.alignment = TextAlignment.Center;
            tm.characterSize = 0.1f;
            tm.fontSize = (int)(48f * scale);

            Font font = UIFactory.DefaultFont();
            if (font != null) tm.font = font;

            var mr = go.GetComponent<MeshRenderer>();
            if (mr == null) mr = go.AddComponent<MeshRenderer>();
            if (mr != null)
            {
                if (font != null && font.material != null) mr.material = font.material;
                mr.sortingOrder = 6000; // 계약 §0-12: 월드 텍스트 팝업
            }
            I.StartCoroutine(I.CoPopup(go.transform, tm, color));
        }

        IEnumerator CoPopup(Transform t, TextMesh tm, Color c)
        {
            float dur = 0.8f;
            float e = 0f;
            while (e < dur)
            {
                if (t == null) yield break;
                e += Time.deltaTime;
                t.position += new Vector3(0f, 1.1f * Time.deltaTime, 0f); // 위로 떠오름
                float k = Mathf.Clamp01(e / dur);
                if (tm != null) tm.color = new Color(c.r, c.g, c.b, c.a * (1f - k * k));
                yield return null;
            }
            if (t != null) Destroy(t.gameObject);
        }

        /// 데미지 숫자: crit이면 노랑+크게, 아니면 흰색.
        public static void PopupDamage(Vector2 pos, int amount, bool crit)
        {
            Vector2 p = pos + new Vector2(Random.Range(-0.2f, 0.2f), 0.35f);
            if (crit) Popup(p, amount + "!", new Color(1f, 0.85f, 0.2f), 1.35f);
            else Popup(p, amount.ToString(), Color.white, 1f);
        }

        // ── 피격 플래시 ────────────────────────────────
        /// sr.color를 잠깐 밝게(흰색 + 짧은 알파 깜빡임) 했다가 원색 복구.
        public static void FlashWhite(SpriteRenderer sr)
        {
            if (I == null || sr == null) return;
            if (I.flashing.Contains(sr)) return; // 중복 플래시 방지 (원색 오염 가드)
            I.flashing.Add(sr);
            I.StartCoroutine(I.CoFlash(sr));
        }

        IEnumerator CoFlash(SpriteRenderer sr)
        {
            Color orig = sr.color;
            sr.color = Color.white; // 틴트 제거 = 밝게
            float e = 0f;
            while (e < 0.05f)
            {
                e += Time.deltaTime;
                yield return null;
                if (sr == null) { flashing.Remove(sr); yield break; }
            }
            // 색이 텍스처에 구워진 스프라이트도 보이도록 짧은 알파 딥
            sr.color = new Color(1f, 1f, 1f, 0.35f);
            e = 0f;
            while (e < 0.05f)
            {
                e += Time.deltaTime;
                yield return null;
                if (sr == null) { flashing.Remove(sr); yield break; }
            }
            sr.color = orig;
            flashing.Remove(sr);
        }

        // ── 근접 스윙 아크 ─────────────────────────────
        /// 원호 스프라이트 1개를 dir 방향으로 깜빡 표시 후 0.12s 내 페이드.
        public static void SlashArc(Vector2 pos, Vector2 dir, float range, Color color)
        {
            if (I == null) return;
            if (dir.sqrMagnitude < 0.0001f) dir = Vector2.right;
            var go = new GameObject("slash");
            go.transform.SetParent(I.FxParent(), false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);
            float ang = Mathf.Atan2(dir.y, dir.x) * Mathf.Rad2Deg;
            go.transform.rotation = Quaternion.Euler(0f, 0f, ang);

            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = SpriteFactory.Arc(Color.white, 90f); // 흰 원호를 sr.color로 착색
            sr.color = color;
            sr.sortingOrder = SpriteFactory.SortOrder(pos.y, 60);
            I.StartCoroutine(I.CoSlash(sr, color, range));
        }

        IEnumerator CoSlash(SpriteRenderer sr, Color c, float range)
        {
            // Arc 스프라이트 반지름 1u → localScale = range로 사거리에 맞춤
            float dur = 0.12f;
            float e = 0f;
            while (e < dur)
            {
                if (sr == null) yield break;
                float t = Mathf.Clamp01(e / dur);
                float s = range * (0.85f + 0.25f * t); // 살짝 퍼지는 느낌
                sr.transform.localScale = new Vector3(s, s, 1f);
                sr.color = new Color(c.r, c.g, c.b, c.a * (1f - t));
                e += Time.deltaTime;
                yield return null;
            }
            if (sr != null) Destroy(sr.gameObject);
        }
    }
}
