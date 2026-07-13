using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 런타임 절차적 스프라이트 생성기. 에셋 파일 없이 모든 비주얼을 만든다.
    /// 모든 스프라이트: PPU = Config.PPU, pivot 중앙, 캐시됨.
    public static class SpriteFactory
    {
        static readonly Dictionary<string, Sprite> cache = new Dictionary<string, Sprite>();

        static Sprite white;
        /// 4x4 순백 사각형 (틴트용 만능 스프라이트)
        public static Sprite White
        {
            get
            {
                if (white == null) white = Rect(Color.white, 4, 4);
                return white;
            }
        }

        /// y 기반 렌더 정렬 (아래에 있을수록 앞) — 계약 §0-12
        public static int SortOrder(float y, int offset = 0)
        {
            return -(int)(y * 10f) + offset;
        }

        static Sprite Bake(string key, int w, int h, System.Func<int, int, Color> pixel)
        {
            Sprite s;
            if (cache.TryGetValue(key, out s)) return s;
            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false);
            tex.filterMode = FilterMode.Point;
            tex.wrapMode = TextureWrapMode.Clamp;
            var px = new Color[w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    px[y * w + x] = pixel(x, y);
            tex.SetPixels(px);
            tex.Apply();
            s = Sprite.Create(tex, new Rect(0, 0, w, h), new Vector2(0.5f, 0.5f), Config.PPU);
            cache[key] = s;
            return s;
        }

        static string ColKey(Color c)
        {
            return ((int)(c.r * 255)) + "," + ((int)(c.g * 255)) + "," + ((int)(c.b * 255)) + "," + ((int)(c.a * 255));
        }

        /// 단색 원 (지름 = size px)
        public static Sprite Circle(Color c, int size = 32)
        {
            string key = "circle:" + size + ":" + ColKey(c);
            float r = size * 0.5f - 0.5f, cx = (size - 1) * 0.5f, cy = (size - 1) * 0.5f;
            return Bake(key, size, size, (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                if (d > r) return Color.clear;
                // 가장자리 살짝 어둡게 (입체감)
                float t = d / Mathf.Max(1f, r);
                float shade = 1f - t * t * 0.25f;
                return new Color(c.r * shade, c.g * shade, c.b * shade, c.a);
            });
        }

        /// 단색 사각형
        public static Sprite Rect(Color c, int w = 32, int h = 32)
        {
            string key = "rect:" + w + "x" + h + ":" + ColKey(c);
            return Bake(key, w, h, (x, y) => c);
        }

        /// 위쪽이 뾰족한 삼각형
        public static Sprite Triangle(Color c, int size = 32)
        {
            string key = "tri:" + size + ":" + ColKey(c);
            return Bake(key, size, size, (x, y) =>
            {
                // y=0 바닥(가득) → y=top 꼭짓점
                float t = (float)y / (size - 1);
                float half = (1f - t) * 0.5f * size;
                float cx = (size - 1) * 0.5f;
                return Mathf.Abs(x - cx) <= half ? c : Color.clear;
            });
        }

        /// 불규칙한 바위 느낌 덩어리 (seed로 모양 고정)
        public static Sprite Blob(Color c, int seed, int size = 32)
        {
            string key = "blob:" + size + ":" + seed + ":" + ColKey(c);
            // 시드 기반 유사 랜덤 반경 (8방향 보간)
            float[] radii = new float[8];
            uint s = (uint)(seed * 2654435761u + 12345u);
            for (int i = 0; i < 8; i++)
            {
                s = s * 1664525u + 1013904223u;
                radii[i] = 0.68f + ((s >> 16) % 1000) / 1000f * 0.30f; // 0.68~0.98
            }
            float cx = (size - 1) * 0.5f, cy = (size - 1) * 0.5f, maxR = size * 0.5f - 0.5f;
            return Bake(key, size, size, (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                float ang = Mathf.Atan2(dy, dx);
                if (ang < 0) ang += Mathf.PI * 2f;
                float fi = ang / (Mathf.PI * 2f) * 8f;
                int i0 = (int)fi % 8, i1 = (i0 + 1) % 8;
                float rr = Mathf.Lerp(radii[i0], radii[i1], fi - (int)fi) * maxR;
                if (d > rr) return Color.clear;
                float t = d / Mathf.Max(1f, rr);
                float shade = 1f - t * t * 0.3f;
                return new Color(c.r * shade, c.g * shade, c.b * shade, c.a);
            });
        }

        /// 링 (테두리 원)
        public static Sprite Ring(Color c, int size = 48, int thickness = 3)
        {
            string key = "ring:" + size + ":" + thickness + ":" + ColKey(c);
            float r = size * 0.5f - 0.5f, cx = (size - 1) * 0.5f, cy = (size - 1) * 0.5f;
            return Bake(key, size, size, (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                return (d <= r && d >= r - thickness) ? c : Color.clear;
            });
        }

        /// 중심에서 부드럽게 사라지는 글로우 (빛/그림자용)
        public static Sprite Soft(Color c, int size = 64)
        {
            string key = "soft:" + size + ":" + ColKey(c);
            float r = size * 0.5f - 0.5f, cx = (size - 1) * 0.5f, cy = (size - 1) * 0.5f;
            return Bake(key, size, size, (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                float d = Mathf.Sqrt(dx * dx + dy * dy) / Mathf.Max(1f, r);
                if (d > 1f) return Color.clear;
                float a = (1f - d) * (1f - d);
                return new Color(c.r, c.g, c.b, c.a * a);
            });
        }

        /// 부채꼴 원호 (근접 스윙 이펙트용). 오른쪽(+x)을 향한 arcDeg 부채꼴.
        public static Sprite Arc(Color c, float arcDeg, int size = 64)
        {
            string key = "arc:" + size + ":" + (int)arcDeg + ":" + ColKey(c);
            float r = size * 0.5f - 0.5f, cx = (size - 1) * 0.5f, cy = (size - 1) * 0.5f;
            float half = arcDeg * 0.5f * Mathf.Deg2Rad;
            return Bake(key, size, size, (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                if (d > r || d < r * 0.45f) return Color.clear;
                float ang = Mathf.Atan2(dy, dx);
                if (Mathf.Abs(ang) > half) return Color.clear;
                float edge = 1f - (d - r * 0.45f) / (r * 0.55f);
                return new Color(c.r, c.g, c.b, c.a * (0.35f + 0.65f * edge));
            });
        }

        /// 자식 SpriteRenderer 생성 헬퍼
        public static SpriteRenderer NewSR(Transform parent, Sprite s, Vector2 localPos, float scale, int sortOffset, Color? tint = null, string name = "spr")
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = new Vector3(localPos.x, localPos.y, 0f);
            go.transform.localScale = new Vector3(scale, scale, 1f);
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = s;
            if (tint.HasValue) sr.color = tint.Value;
            sr.sortingOrder = sortOffset;
            return sr;
        }
    }
}
