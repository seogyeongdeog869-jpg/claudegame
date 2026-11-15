// =====================================================================
//  효과음 합성기 - 오디오 파일 없이 코드로 타격음/절단음/총성/폭발음 생성
// =====================================================================
using UnityEngine;

namespace Ttajji
{
    public static class Sfx
    {
        public static AudioClip Punch, Heavy, Squish, Slash, Gun, Boom, Crack, FireLoop, ZapLoop, Tick, Spawn, Whoosh, Splat;
        const int SR = 44100;
        static System.Random rng = new System.Random(7);
        static float N() { return (float)(rng.NextDouble() * 2.0 - 1.0); }

        delegate float Synth(float t);

        static AudioClip Gen(string name, float dur, Synth f)
        {
            int n = Mathf.Max(1, (int)(dur * SR));
            var d = new float[n];
            for (int i = 0; i < n; i++) d[i] = Mathf.Clamp(f(i / (float)SR), -1f, 1f);
            var c = AudioClip.Create(name, n, 1, SR, false);
            c.SetData(d, 0);
            return c;
        }

        public static void Init()
        {
            if (Punch != null) return;
            const float TAU = Mathf.PI * 2f;

            float ph1 = 0, lp1 = 0;
            Punch = Gen("punch", 0.22f, t =>
            {
                float f = 45f + 110f * Mathf.Exp(-t * 30f);
                ph1 += TAU * f / SR;
                lp1 += (N() - lp1) * 0.3f;
                return Mathf.Sin(ph1) * Mathf.Exp(-t * 18f) * 0.95f + lp1 * Mathf.Exp(-t * 50f) * 0.9f;
            });

            float ph2 = 0, lp2 = 0;
            Heavy = Gen("heavy", 0.4f, t =>
            {
                float f = 35f + 90f * Mathf.Exp(-t * 20f);
                ph2 += TAU * f / SR;
                lp2 += (N() - lp2) * 0.2f;
                return Mathf.Sin(ph2) * Mathf.Exp(-t * 9f) + N() * Mathf.Exp(-t * 90f) * 0.8f + lp2 * Mathf.Exp(-t * 14f) * 0.6f;
            });

            float lp3 = 0;
            Squish = Gen("squish", 0.32f, t =>
            {
                lp3 += (N() - lp3) * 0.12f;
                float env = t < 0.015f ? t / 0.015f : Mathf.Exp(-(t - 0.015f) * 9f);
                return lp3 * env * (0.6f + 0.4f * Mathf.Sin(TAU * 23f * t)) * 3.2f;
            });

            float prev = 0;
            Slash = Gen("slash", 0.16f, t =>
            {
                float n = N();
                float hp = n - prev;
                prev = n;
                float e = Mathf.Sin(Mathf.PI * t / 0.16f);
                return hp * e * e * 0.45f;
            });

            float ph4 = 0, lp4 = 0;
            Gun = Gen("gun", 0.45f, t =>
            {
                ph4 += TAU * 55f / SR;
                lp4 += (N() - lp4) * 0.1f;
                return N() * Mathf.Exp(-t * 35f) + Mathf.Sin(ph4) * Mathf.Exp(-t * 12f) * 0.8f + lp4 * Mathf.Exp(-t * 8f) * 1.2f;
            });

            float ph5 = 0, lp5 = 0;
            Boom = Gen("boom", 1.6f, t =>
            {
                lp5 += (N() - lp5) * 0.04f;
                ph5 += TAU * (30f + 30f * Mathf.Exp(-t * 5f)) / SR;
                return lp5 * Mathf.Exp(-t * 2.5f) * 5f + Mathf.Sin(ph5) * Mathf.Exp(-t * 3f) * 0.8f + N() * Mathf.Exp(-t * 40f) * 0.8f;
            });

            Crack = Gen("crack", 0.1f, t =>
                N() * Mathf.Exp(-t * 150f) + (t > 0.03f ? N() * Mathf.Exp(-(t - 0.03f) * 150f) * 0.7f : 0f));

            float lp6 = 0, pop = 0;
            FireLoop = Gen("fire", 1.5f, t =>
            {
                lp6 += (N() - lp6) * 0.2f;
                if (rng.NextDouble() < 0.0008) pop = 1f;
                pop *= 0.995f;
                return lp6 * 0.7f + N() * pop * 0.6f;
            });

            ZapLoop = Gen("zap", 0.6f, t =>
            {
                float sq = Mathf.Sign(Mathf.Sin(TAU * 90f * t)) * 0.22f;
                float gate = 0.5f + 0.5f * Mathf.Sign(Mathf.Sin(TAU * 13f * t));
                return sq + N() * 0.35f * gate;
            });

            Tick = Gen("tick", 0.06f, t => Mathf.Sin(TAU * 1500f * t) * Mathf.Exp(-t * 60f) * 0.5f);

            float ph7 = 0;
            Spawn = Gen("spawn", 0.35f, t =>
            {
                ph7 += TAU * (200f + 1600f * t) * (1f + 0.1f * Mathf.Sin(TAU * 20f * t)) / SR;
                return Mathf.Sin(ph7) * Mathf.Exp(-t * 5f) * 0.5f;
            });

            float lp8 = 0;
            Whoosh = Gen("whoosh", 0.2f, t =>
            {
                lp8 += (N() - lp8) * 0.1f;
                return lp8 * Mathf.Sin(Mathf.PI * t / 0.2f) * 2f;
            });

            float lp9 = 0;
            Splat = Gen("splat", 0.12f, t =>
            {
                lp9 += (N() - lp9) * 0.25f;
                return lp9 * Mathf.Exp(-t * 25f) * 1.6f;
            });
        }
    }
}
