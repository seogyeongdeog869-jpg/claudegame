// =====================================================================
//  폭탄 - 떨어뜨리면 1.6초 뒤 폭발 (근처 폭탄은 연쇄 폭발)
// =====================================================================
using UnityEngine;

namespace Ttajji
{
    public class Bomb : MonoBehaviour
    {
        public static int Count;
        float fuse = 1.6f, tickT;
        SpriteRenderer sr;
        bool exploded;

        public static Bomb Create(Vector2 pos)
        {
            var go = new GameObject("Bomb");
            go.transform.position = pos;
            var b = go.AddComponent<Bomb>();
            int w, h;
            var px = PixelArt.Bomb(out w, out h);
            b.sr = go.AddComponent<SpriteRenderer>();
            b.sr.sprite = PixelArt.ToSprite(PixelArt.TexFrom(px, w, h));
            b.sr.sortingOrder = 20;
            var rb = go.AddComponent<Rigidbody2D>();
            rb.mass = 0.6f;
            rb.interpolation = RigidbodyInterpolation2D.Interpolate;
            var col = go.AddComponent<CircleCollider2D>();
            col.radius = 3.5f / Cfg.PPU;
            col.offset = new Vector2(0f, -0.5f / Cfg.PPU);
            Count++;
            return b;
        }

        public void Chain() { fuse = Mathf.Min(fuse, 0.12f); }

        void Update()
        {
            if (exploded) return;
            fuse -= Time.deltaTime;
            tickT -= Time.deltaTime;
            float rate = Mathf.Lerp(0.07f, 0.35f, Mathf.Clamp01(fuse / 1.6f));
            if (tickT <= 0f)
            {
                tickT = rate;
                if (GameManager.I != null) GameManager.I.Play(Sfx.Tick, 0.5f, 0f);
            }
            sr.color = ((int)(fuse / rate * 2f) % 2 == 0) ? Color.white : new Color(1f, 0.45f, 0.45f);
            if (GoreFX.I != null && Random.value < 0.6f)
                GoreFX.I.Sparks(transform.TransformPoint(new Vector3(3f / Cfg.PPU, 4f / Cfg.PPU, 0f)), 1, new Color32(255, 220, 90, 255));
            if (fuse <= 0f)
            {
                exploded = true;
                if (GameManager.I != null) GameManager.I.Explode(transform.position);
                Destroy(gameObject);
            }
        }

        void OnDestroy() { Count = Mathf.Max(0, Count - 1); }
    }
}
