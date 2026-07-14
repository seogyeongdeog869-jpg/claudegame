using System.Collections.Generic;
using UnityEngine;

namespace LastDrop
{
    /// 절차 합성 사운드: 오디오 에셋 0개. 총성/타격/픽업/알람/바람을 PCM으로 생성.
    public static class AudioSynth
    {
        const int SR = 22050;
        static readonly Dictionary<string, AudioClip> cache = new Dictionary<string, AudioClip>();
        static Transform host;
        static AudioSource windSrc;

        public static void Ensure(Transform parent)
        {
            if (host != null) return;
            var go = new GameObject("Audio");
            go.transform.SetParent(parent, false);
            host = go.transform;
        }

        static AudioClip Bake(string key, float seconds, System.Func<float, float> wave)
        {
            AudioClip c;
            if (cache.TryGetValue(key, out c)) return c;
            int n = (int)(SR * seconds);
            var data = new float[n];
            for (int i = 0; i < n; i++) data[i] = Mathf.Clamp(wave((float)i / SR), -1f, 1f);
            c = AudioClip.Create(key, n, 1, SR, false);
            c.SetData(data, 0);
            cache[key] = c;
            return c;
        }

        static float Noise() { return Random.value * 2f - 1f; }

        // ── 클립 정의 ──────────────────────────────

        static AudioClip ShotClip(int kind)
        {
            // kind: 0 pistol, 1 smg, 2 shotgun, 3 ar, 4 dmr, 5 sniper
            float len = kind == 5 ? 0.5f : kind == 2 ? 0.4f : 0.24f;
            float thump = kind == 5 ? 55f : kind == 2 ? 65f : kind == 4 ? 75f : 95f;
            float crackDecay = kind == 1 ? 55f : 38f;
            float bodyDecay = kind == 5 ? 9f : kind == 2 ? 12f : 20f;
            return Bake("shot" + kind, len, t =>
            {
                float crack = Noise() * Mathf.Exp(-t * crackDecay) * 0.9f;
                float body = Noise() * Mathf.Exp(-t * bodyDecay) * 0.45f;
                float boom = Mathf.Sin(2f * Mathf.PI * thump * t) * Mathf.Exp(-t * 16f) * 0.8f;
                return crack + body + boom;
            });
        }

        static AudioClip HitClip()
        {
            return Bake("hit", 0.08f, t => Mathf.Sin(2f * Mathf.PI * 1400f * t) * Mathf.Exp(-t * 70f) * 0.5f
                + Mathf.Sin(2f * Mathf.PI * 2100f * t) * Mathf.Exp(-t * 90f) * 0.3f);
        }

        static AudioClip PickupClip()
        {
            return Bake("pickup", 0.14f, t =>
            {
                float f = t < 0.06f ? 660f : 990f;
                return Mathf.Sin(2f * Mathf.PI * f * t) * Mathf.Exp(-t * 22f) * 0.45f;
            });
        }

        static AudioClip ReloadClip()
        {
            return Bake("reload", 0.16f, t =>
            {
                float click = (t % 0.08f) < 0.012f ? Noise() * 0.6f : 0f;
                return click * Mathf.Exp(-t * 6f);
            });
        }

        static AudioClip AlarmClip()
        {
            return Bake("alarm", 1.2f, t =>
            {
                float seg = t % 0.4f;
                float on = seg < 0.22f ? 1f : 0f;
                return Mathf.Sin(2f * Mathf.PI * 740f * t) * on * 0.30f;
            });
        }

        static AudioClip DeathClip()
        {
            return Bake("death", 0.35f, t => Noise() * Mathf.Exp(-t * 14f) * 0.5f
                + Mathf.Sin(2f * Mathf.PI * 110f * t) * Mathf.Exp(-t * 10f) * 0.5f);
        }

        static AudioClip FootClip()
        {
            return Bake("foot", 0.07f, t => Noise() * Mathf.Exp(-t * 90f) * 0.28f
                + Mathf.Sin(2f * Mathf.PI * 70f * t) * Mathf.Exp(-t * 60f) * 0.25f);
        }

        static AudioClip KillClip()
        {
            // 상승 2음 (처치 확인)
            return Bake("kill", 0.22f, t =>
            {
                float f = t < 0.1f ? 620f : 930f;
                return Mathf.Sin(2f * Mathf.PI * f * t) * Mathf.Exp(-t * 10f) * 0.4f;
            });
        }

        static AudioClip WindClip()
        {
            // 저역 필터 느낌의 루프 노이즈
            return Bake("wind", 2.0f, t =>
            {
                float slow = Mathf.PerlinNoise(t * 3f, 0.5f) - 0.5f;
                float mid = (Mathf.PerlinNoise(t * 30f, 7.7f) - 0.5f) * 0.6f;
                return (slow + mid) * 0.5f;
            });
        }

        // ── 재생 ──────────────────────────────────

        static void PlayAt(AudioClip clip, Vector3 pos, float vol, float pitch, float maxDist, bool spatial)
        {
            if (host == null || clip == null) return;
            var go = new GameObject("sfx");
            go.transform.SetParent(host, false);
            go.transform.position = pos;
            var src = go.AddComponent<AudioSource>();
            src.clip = clip;
            src.volume = vol;
            src.pitch = pitch;
            src.spatialBlend = spatial ? 1f : 0f;
            src.maxDistance = maxDist;
            src.rolloffMode = AudioRolloffMode.Linear;
            src.Play();
            Object.Destroy(go, clip.length / Mathf.Max(0.1f, pitch) + 0.1f);
        }

        public static void PlayShot(int kind, Vector3 pos, bool isPlayer)
        {
            float pitch = Random.Range(0.94f, 1.06f);
            PlayAt(ShotClip(kind), pos, isPlayer ? 0.55f : 0.85f, pitch, 220f, !isPlayer);
        }

        public static void PlayHitMarker() { PlayAt(HitClip(), Vector3.zero, 0.5f, 1f, 10f, false); }
        public static void PlayFootstep() { PlayAt(FootClip(), Vector3.zero, 0.35f, Random.Range(0.9f, 1.1f), 10f, false); }
        public static void PlayKill() { PlayAt(KillClip(), Vector3.zero, 0.6f, 1f, 10f, false); }
        public static void PlayPickup(Vector3 pos) { PlayAt(PickupClip(), pos, 0.5f, Random.Range(0.95f, 1.05f), 30f, false); }
        public static void PlayReload(Vector3 pos) { PlayAt(ReloadClip(), pos, 0.5f, 1f, 25f, true); }
        public static void PlayAlarm() { PlayAt(AlarmClip(), Vector3.zero, 0.5f, 1f, 10f, false); }
        public static void PlayDeath(Vector3 pos) { PlayAt(DeathClip(), pos, 0.8f, Random.Range(0.9f, 1.1f), 120f, true); }

        /// 낙하 중 바람 루프 시작/정지
        public static void SetWind(bool on, float volume)
        {
            if (host == null) return;
            if (on)
            {
                if (windSrc == null)
                {
                    var go = new GameObject("wind");
                    go.transform.SetParent(host, false);
                    windSrc = go.AddComponent<AudioSource>();
                    windSrc.clip = WindClip();
                    windSrc.loop = true;
                    windSrc.spatialBlend = 0f;
                    windSrc.Play();
                }
                windSrc.volume = volume;
            }
            else if (windSrc != null)
            {
                Object.Destroy(windSrc.gameObject);
                windSrc = null;
            }
        }
    }
}
