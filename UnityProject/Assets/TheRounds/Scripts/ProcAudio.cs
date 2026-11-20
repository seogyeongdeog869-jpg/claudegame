using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Every sound in the game is synthesised here from float arrays (AudioClip.Create), so there are no
    /// audio assets to import. Mono, 22.05 kHz: grimy, light on memory, fine for WebGL.
    /// </summary>
    public static class ProcAudio
    {
        public const int SR = 22050;
        const float TAU = Mathf.PI * 2f;

        // ------------------------------------------------------------------ helpers
        struct Biquad
        {
            float b0, b1, b2, a1, a2, x1, x2, y1, y2;

            public static Biquad LowPass(float fc, float q) { var f = new Biquad(); f.SetLowPass(fc, q); return f; }
            public static Biquad HighPass(float fc, float q) { var f = new Biquad(); f.SetHighPass(fc, q); return f; }
            public static Biquad BandPass(float fc, float q) { var f = new Biquad(); f.SetBandPass(fc, q); return f; }

            void Norm(float a0, float nb0, float nb1, float nb2, float na1, float na2)
            {
                b0 = nb0 / a0; b1 = nb1 / a0; b2 = nb2 / a0; a1 = na1 / a0; a2 = na2 / a0;
            }

            public void SetLowPass(float fc, float q)
            {
                float w = TAU * Mathf.Clamp(fc, 10f, SR * 0.45f) / SR, cw = Mathf.Cos(w), al = Mathf.Sin(w) / (2f * q);
                Norm(1f + al, (1f - cw) * 0.5f, 1f - cw, (1f - cw) * 0.5f, -2f * cw, 1f - al);
            }

            public void SetHighPass(float fc, float q)
            {
                float w = TAU * Mathf.Clamp(fc, 10f, SR * 0.45f) / SR, cw = Mathf.Cos(w), al = Mathf.Sin(w) / (2f * q);
                Norm(1f + al, (1f + cw) * 0.5f, -(1f + cw), (1f + cw) * 0.5f, -2f * cw, 1f - al);
            }

            public void SetBandPass(float fc, float q)
            {
                float w = TAU * Mathf.Clamp(fc, 10f, SR * 0.45f) / SR, cw = Mathf.Cos(w), al = Mathf.Sin(w) / (2f * q);
                Norm(1f + al, al, 0f, -al, -2f * cw, 1f - al);
            }

            public float Process(float x)
            {
                float y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
                x2 = x1; x1 = x; y2 = y1; y1 = y;
                return y;
            }
        }

        static float Noise(System.Random r) { return (float)r.NextDouble() * 2f - 1f; }
        static float Saw(float phase) { return 2f * (phase - Mathf.Floor(phase)) - 1f; }
        static int N(float seconds) { return Mathf.Max(1, Mathf.RoundToInt(seconds * SR)); }

        static void Normalize(float[] d, float peak)
        {
            float m = 0f;
            for (int i = 0; i < d.Length; i++) m = Mathf.Max(m, Mathf.Abs(d[i]));
            if (m < 1e-6f) return;
            float k = peak / m;
            for (int i = 0; i < d.Length; i++) d[i] *= k;
        }

        static void FadeEdges(float[] d, float inSec, float outSec)
        {
            int a = N(inSec), b = N(outSec);
            for (int i = 0; i < a && i < d.Length; i++) d[i] *= i / (float)a;
            for (int i = 0; i < b && i < d.Length; i++) d[d.Length - 1 - i] *= i / (float)b;
        }

        /// <summary>Cheap multi-tap echo, gives the hollow hospital-corridor feel.</summary>
        static void Echo(float[] d, float delaySec, float feedback, int taps)
        {
            int dl = N(delaySec);
            for (int t = 1; t <= taps; t++)
            {
                float g = Mathf.Pow(feedback, t);
                int off = dl * t;
                for (int i = d.Length - 1; i >= off; i--) d[i] += d[i - off] * g * 0.6f;
            }
        }

        static float SoftClip(float x) { return (float)System.Math.Tanh(x); }

        /// <summary>Wraps samples in a clip. One-shots get a 30 ms fade-out so they never end with a click.</summary>
        static AudioClip Make(string name, float[] data, bool loop = false)
        {
            if (!loop) FadeEdges(data, 0f, 0.03f);
            var c = AudioClip.Create(name, data.Length, 1, SR, false);
            c.SetData(data, 0);
            return c;
        }

        /// <summary>
        /// Renders a periodic generator twice and keeps the second pass, so filter states have settled
        /// and the clip loops without a click.
        /// </summary>
        static float[] RenderLoop(float seconds, System.Func<float, float> gen)
        {
            int n = N(seconds);
            var d = new float[n];
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < n; i++)
                {
                    float v = gen((i + pass * n) / (float)SR);
                    if (pass == 1) d[i] = v;
                }
            return d;
        }

        // ------------------------------------------------------------------ ambience
        /// <summary>10 s seamless low drone: beating sub tones + brown-noise rumble + faint metal shimmer.</summary>
        public static AudioClip Drone()
        {
            const float T = 10f;
            var rng = new System.Random(1);
            int n = N(T), fade = N(1.5f);
            // noise layer (crossfaded for a seamless loop)
            var noise = new float[n + fade];
            float brown = 0f;
            var lp = Biquad.LowPass(140f, 0.7f);
            for (int i = 0; i < noise.Length; i++)
            {
                brown = brown * 0.996f + Noise(rng) * 0.03f;
                noise[i] = lp.Process(brown);
            }
            var d = new float[n];
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float nz = i < fade ? Mathf.Lerp(noise[n + i], noise[i], i / (float)fade) : noise[i];
                float lfo = 0.5f + 0.5f * Mathf.Sin(TAU * 0.1f * t);
                float s = 0.32f * Mathf.Sin(TAU * 41f * t)
                        + 0.28f * Mathf.Sin(TAU * 41.5f * t)
                        + 0.12f * Mathf.Sin(TAU * 61.6f * t + 0.4f * Mathf.Sin(TAU * 0.2f * t))
                        + 0.05f * Mathf.Sin(TAU * 123f * t) * lfo
                        + 0.018f * Mathf.Sin(TAU * 523.3f * t) * (0.5f + 0.5f * Mathf.Sin(TAU * 0.3f * t))
                        + 0.012f * Mathf.Sin(TAU * 739.9f * t) * (0.5f - 0.5f * Mathf.Sin(TAU * 0.2f * t));
                d[i] = s + nz * 3.5f;
            }
            Normalize(d, 0.8f);
            return Make("Rounds_Drone", d, true);
        }

        /// <summary>1 s fluorescent tube buzz loop.</summary>
        public static AudioClip Hum()
        {
            var rng = new System.Random(2);
            var hp = Biquad.HighPass(90f, 0.7f);
            var d = RenderLoop(1f, t =>
            {
                float b = Mathf.Sin(TAU * 120f * t);
                float s = 0.45f * b + 0.22f * Mathf.Sin(TAU * 240f * t) + 0.14f * Mathf.Sin(TAU * 360f * t)
                          + 0.1f * Mathf.Sign(b) * 0.5f + 0.04f * Noise(rng);
                return hp.Process(s);
            });
            Normalize(d, 0.6f);
            return Make("Rounds_Hum", d, true);
        }

        /// <summary>Chase music layer: 4 s loop, pulsing bass ostinato and tremolo strings.</summary>
        public static AudioClip ChaseLoop()
        {
            var rng = new System.Random(3);
            var lpB = Biquad.LowPass(320f, 0.9f);
            var lpS = Biquad.LowPass(1600f, 0.7f);
            var hpT = Biquad.HighPass(3000f, 0.7f);
            var d = RenderLoop(4f, t =>
            {
                float pulse = Mathf.Exp(-(t * 4f - Mathf.Floor(t * 4f)) / 0.12f);
                float bass = lpB.Process(Saw(55f * t) + 0.5f * Saw(27.5f * t)) * (0.35f + 0.65f * pulse);
                float trem = 0.5f + 0.5f * Mathf.Sin(TAU * 8f * t);
                float strings = lpS.Process(Saw(196f * t) + Saw(207.5f * t) + 0.5f * Saw(311.25f * t)) * trem * 0.18f;
                float tickEnv = Mathf.Exp(-(t * 2f - Mathf.Floor(t * 2f)) / 0.015f);
                float tick = hpT.Process(Noise(rng)) * tickEnv * 0.25f;
                return bass * 0.55f + strings + tick;
            });
            Normalize(d, 0.75f);
            return Make("Rounds_ChaseLoop", d, true);
        }

        // ------------------------------------------------------------------ footsteps
        public static AudioClip[] PlayerSteps()
        {
            var arr = new AudioClip[4];
            for (int k = 0; k < arr.Length; k++)
            {
                var rng = new System.Random(10 + k);
                int n = N(0.3f);
                var d = new float[n];
                var lp = Biquad.LowPass(900f + 450f * (float)rng.NextDouble(), 0.8f);
                var hp = Biquad.HighPass(2500f, 0.7f);
                float heel = 0.05f + 0.02f * (float)rng.NextDouble();
                for (int i = 0; i < n; i++)
                {
                    float t = i / (float)SR;
                    float env = t < 0.003f ? t / 0.003f : Mathf.Exp(-(t - 0.003f) / 0.035f);
                    float t2 = t - heel;
                    float env2 = t2 < 0f ? 0f : (t2 < 0.003f ? t2 / 0.003f : Mathf.Exp(-(t2 - 0.003f) / 0.03f)) * 0.45f;
                    float nz = Noise(rng);
                    float body = lp.Process(nz) * (env + env2) * 1.4f;
                    float thump = Mathf.Sin(TAU * (55f + 35f * Mathf.Exp(-t / 0.02f)) * t) * Mathf.Exp(-t / 0.05f) * 0.6f;
                    float click = hp.Process(nz) * Mathf.Exp(-t / 0.005f) * 0.35f;
                    d[i] = body + thump + click;
                }
                Echo(d, 0.07f, 0.3f, 2);
                Normalize(d, 0.9f);
                arr[k] = Make("Rounds_Step" + k, d);
            }
            return arr;
        }

        /// <summary>Heavy, wet, dragging steps of the Rounder.</summary>
        public static AudioClip[] MonsterSteps()
        {
            var arr = new AudioClip[3];
            for (int k = 0; k < arr.Length; k++)
            {
                var rng = new System.Random(20 + k);
                int n = N(0.65f);
                var d = new float[n];
                var slap = Biquad.BandPass(700f + 300f * k, 1.2f);
                var crack = Biquad.BandPass(2200f, 3f);
                var scrape = Biquad.BandPass(500f, 2f);
                for (int i = 0; i < n; i++)
                {
                    float t = i / (float)SR;
                    float nz = Noise(rng);
                    float thump = Mathf.Sin(TAU * (38f + 30f * Mathf.Exp(-t / 0.03f)) * t) * Mathf.Exp(-t / 0.09f);
                    float wet = slap.Process(nz) * Mathf.Exp(-t / 0.04f) * 1.6f;
                    float bone = crack.Process(nz) * Mathf.Exp(-Mathf.Max(0f, t - 0.01f) / 0.012f) * (k == 1 ? 2.2f : 0.8f);
                    scrape.SetBandPass(400f + 600f * Mathf.Clamp01((t - 0.12f) / 0.4f), 2f);
                    float drag = scrape.Process(nz) * (t > 0.12f && t < 0.6f ? Mathf.Sin((t - 0.12f) / 0.48f * Mathf.PI) : 0f) * 0.7f;
                    d[i] = thump * 0.9f + wet + bone + drag;
                }
                Echo(d, 0.11f, 0.35f, 3);
                Normalize(d, 0.95f);
                arr[k] = Make("Rounds_MonsterStep" + k, d);
            }
            return arr;
        }

        // ------------------------------------------------------------------ body sounds
        public static AudioClip Heartbeat()
        {
            int n = N(0.75f);
            var d = new float[n];
            var lp = Biquad.LowPass(180f, 0.8f);
            var rng = new System.Random(30);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float s = Beat(t, 0f, 50f, 1f) + Beat(t, 0.2f, 58f, 0.7f);
                s += Noise(rng) * 0.05f * Mathf.Exp(-t / 0.05f);
                d[i] = lp.Process(s);
            }
            Normalize(d, 0.95f);
            return Make("Rounds_Heartbeat", d);
        }

        static float Beat(float t, float t0, float f, float amp)
        {
            float tt = t - t0;
            if (tt < 0f) return 0f;
            return amp * Mathf.Sin(TAU * f * tt * (1f - 0.35f * tt)) * Mathf.Exp(-tt / 0.065f) * (1f - Mathf.Exp(-tt / 0.004f));
        }

        /// <summary>4 s monster breathing loop: whistling inhale, rattling vocal-fry exhale.</summary>
        public static AudioClip Breath()
        {
            var rng = new System.Random(40);
            int n = N(4f);
            var d = new float[n];
            var bpIn = Biquad.BandPass(1300f, 1.4f);
            var lpOut = Biquad.LowPass(650f, 0.8f);
            var bpFry = Biquad.BandPass(420f, 2f);
            float frPhase = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float nz = Noise(rng);
                float s = 0f;
                if (t > 0.2f && t < 1.6f)
                {
                    float e = Mathf.Sin(Mathf.PI * (t - 0.2f) / 1.4f);
                    e *= e;
                    bpIn.SetBandPass(1100f + 500f * e, 1.4f);
                    s += bpIn.Process(nz) * e * 0.9f + Mathf.Sin(TAU * 1850f * t) * 0.025f * e;
                }
                if (t > 2.0f && t < 3.8f)
                {
                    float e = Mathf.Pow(Mathf.Sin(Mathf.PI * (t - 2.0f) / 1.8f), 1.4f);
                    frPhase += (30f + 8f * Mathf.Sin(t * 9f)) / SR;
                    float fry = (frPhase - Mathf.Floor(frPhase)) < 0.07f ? 1f : 0f;
                    s += lpOut.Process(nz) * e * 1.1f + bpFry.Process(fry) * e * 0.9f;
                }
                d[i] = s;
            }
            Normalize(d, 0.9f);
            return Make("Rounds_Breath", d, true);
        }

        public static AudioClip Pant()
        {
            var rng = new System.Random(41);
            int n = N(1.6f);
            var d = new float[n];
            var bp = Biquad.BandPass(900f, 1.1f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float cyc = t / 0.52f;
                float ph = cyc - Mathf.Floor(cyc);
                float e = Mathf.Sin(ph * Mathf.PI) * (ph < 0.45f ? 0.6f : 1f) * Mathf.Clamp01(1.6f - t);
                d[i] = bp.Process(Noise(rng)) * e;
            }
            Normalize(d, 0.6f);
            return Make("Rounds_Pant", d);
        }

        // ------------------------------------------------------------------ stingers
        /// <summary>Chase start: low boom + rising dissonant string cluster + screech.</summary>
        public static AudioClip ChaseStinger()
        {
            var rng = new System.Random(50);
            float T = 2.8f;
            int n = N(T);
            var d = new float[n];
            float[] f = { 110f, 116.5f, 155.6f, 164.8f, 233f, 246.9f, 329.6f, 349.2f };
            var ph = new float[f.Length];
            float sph = 0f;
            var lp = Biquad.LowPass(2600f, 0.7f);
            var boomLp = Biquad.LowPass(200f, 0.7f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float k = 1f + 0.25f * Mathf.Pow(t / T, 1.5f);
                float env = Mathf.Clamp01(t / 0.04f) * Mathf.Pow(1f - t / T, 1.2f);
                float sum = 0f;
                for (int j = 0; j < f.Length; j++)
                {
                    ph[j] += f[j] * k * (1f + 0.003f * j) / SR;
                    sum += Saw(ph[j]);
                }
                float strings = lp.Process(sum * 0.12f) * env;
                float sf = 2200f + 1200f * (t / T) + 40f * Mathf.Sin(TAU * 7f * t);
                sph += sf / SR;
                float screech = Mathf.Sin(TAU * sph) * 0.12f * env;
                float boom = Mathf.Sin(TAU * 38f * t) * Mathf.Exp(-t / 0.4f) * 0.8f + boomLp.Process(Noise(rng)) * Mathf.Exp(-t / 0.15f) * 2.5f;
                d[i] = SoftClip((strings + screech + boom) * 1.5f);
            }
            Normalize(d, 0.95f);
            return Make("Rounds_ChaseStinger", d);
        }

        /// <summary>Jumpscare scream: formant-filtered saw with jitter and vibrato, heavily distorted.</summary>
        public static AudioClip Scream()
        {
            var rng = new System.Random(60);
            float T = 1.8f;
            int n = N(T);
            var d = new float[n];
            var f1 = Biquad.BandPass(900f, 4f);
            var f2 = Biquad.BandPass(1700f, 5f);
            var f3 = Biquad.BandPass(2900f, 6f);
            var hiss = Biquad.HighPass(3000f, 0.7f);
            float phase = 0f, jitter = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                jitter = Mathf.Clamp(jitter + Noise(rng) * 2f, -18f, 18f);
                float f0 = 330f + 260f * Mathf.Sin(Mathf.Min(1f, t / 0.25f) * Mathf.PI * 0.5f) - 140f * (t / T) * (t / T)
                           + jitter + 18f * Mathf.Sin(TAU * 11f * t);
                phase += f0 / SR;
                float src = Saw(phase) + Noise(rng) * 0.45f;
                float env = Mathf.Clamp01(t / 0.02f) * (t > T - 0.45f ? (T - t) / 0.45f : 1f);
                float s = f1.Process(src) * 1.0f + f2.Process(src) * 0.75f + f3.Process(src) * 0.5f;
                s = SoftClip(s * 3.2f) * env;
                s += hiss.Process(Noise(rng)) * 0.18f * env;
                s += Mathf.Sin(TAU * 45f * t) * Mathf.Exp(-t / 0.3f) * 0.7f;
                d[i] = s;
            }
            Normalize(d, 0.98f);
            return Make("Rounds_Scream", d);
        }

        public static AudioClip DeathBoom()
        {
            var rng = new System.Random(61);
            int n = N(3.5f);
            var d = new float[n];
            var lp = Biquad.LowPass(120f, 0.7f);
            float ph = 0f, ph2 = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float f = 30f + 50f * Mathf.Exp(-t / 0.6f);
                ph += f / SR;
                ph2 += 1760f * (1f + 0.004f * Mathf.Sin(t * 5f)) / SR;
                d[i] = Mathf.Sin(TAU * ph) * Mathf.Exp(-t / 1.4f) + lp.Process(Noise(rng)) * 3f * Mathf.Exp(-t / 1.0f)
                       + Mathf.Sin(TAU * ph2) * 0.03f * Mathf.Exp(-t / 2f);
            }
            Normalize(d, 0.9f);
            return Make("Rounds_DeathBoom", d);
        }

        // ------------------------------------------------------------------ interaction
        /// <summary>Fuse pickup: electrical zap + dull, slightly dissonant chime.</summary>
        public static AudioClip Pickup()
        {
            var rng = new System.Random(70);
            int n = N(1.3f);
            var d = new float[n];
            var bp = Biquad.BandPass(3000f, 1.5f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float zap = bp.Process(Noise(rng)) * Mathf.Exp(-t / 0.03f) * 0.9f + Saw(100f * t) * Mathf.Exp(-t / 0.12f) * 0.25f;
                float chime = Mathf.Sin(TAU * 659.3f * t) * Mathf.Exp(-t / 0.6f) * 0.3f
                            + Mathf.Sin(TAU * 987.8f * t) * Mathf.Exp(-t / 0.45f) * 0.2f
                            + Mathf.Sin(TAU * 1046.5f * t) * Mathf.Exp(-t / 0.3f) * 0.12f;
                d[i] = zap + chime * Mathf.Clamp01((t - 0.02f) / 0.01f);
            }
            Normalize(d, 0.8f);
            return Make("Rounds_Pickup", d);
        }

        /// <summary>Locker door: stick-slip hinge squeal and a metal clank.</summary>
        public static AudioClip Creak()
        {
            var rng = new System.Random(80);
            int n = N(1.05f);
            var d = new float[n];
            float ph = 0f, grain = 0f;
            var lp = Biquad.LowPass(150f, 0.7f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float f = 380f + 160f * Mathf.Sin(TAU * 1.3f * t) + 70f * (Noise(rng) * 0.2f);
                ph += f / SR;
                grain = grain * 0.995f + Mathf.Abs(Noise(rng)) * 0.005f;
                float stick = Mathf.Abs(Mathf.Sin(TAU * 23f * t + Mathf.Sin(t * 40f)));
                float env = t < 0.75f ? Mathf.Sin(Mathf.PI * t / 0.75f) : 0f;
                float squeal = (Mathf.Sin(TAU * ph) + 0.4f * Mathf.Sin(TAU * ph * 2.01f)) * stick * env * 0.4f;
                float tc = t - 0.78f;
                float clank = 0f;
                if (tc > 0f)
                {
                    clank = Mathf.Sin(TAU * 220f * tc) * Mathf.Exp(-tc / 0.3f) * 0.5f
                          + Mathf.Sin(TAU * 587f * tc) * Mathf.Exp(-tc / 0.2f) * 0.35f
                          + Mathf.Sin(TAU * 1240f * tc) * Mathf.Exp(-tc / 0.12f) * 0.25f
                          + Mathf.Sin(TAU * 1980f * tc) * Mathf.Exp(-tc / 0.08f) * 0.15f
                          + lp.Process(Noise(rng)) * Mathf.Exp(-tc / 0.05f) * 3f;
                }
                d[i] = squeal + clank;
            }
            Normalize(d, 0.75f);
            return Make("Rounds_Creak", d);
        }

        public static AudioClip Click()
        {
            var rng = new System.Random(90);
            int n = N(0.07f);
            var d = new float[n];
            var hp = Biquad.HighPass(2000f, 0.7f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float a = Mathf.Exp(-t / 0.002f), b = t > 0.028f ? Mathf.Exp(-(t - 0.028f) / 0.002f) : 0f;
                d[i] = hp.Process(Noise(rng)) * (a + b * 0.7f) + Mathf.Sin(TAU * 3100f * t) * (a + b) * 0.3f;
            }
            Normalize(d, 0.6f);
            return Make("Rounds_Click", d);
        }

        public static AudioClip Paper()
        {
            var rng = new System.Random(91);
            int n = N(0.45f);
            var d = new float[n];
            var hp = Biquad.HighPass(1800f, 0.7f);
            float gate = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                if (rng.NextDouble() < 0.004) gate = 1f;
                gate *= 0.995f;
                d[i] = hp.Process(Noise(rng)) * (0.25f + gate) * Mathf.Sin(Mathf.PI * t / 0.45f);
            }
            Normalize(d, 0.5f);
            return Make("Rounds_Paper", d);
        }

        /// <summary>Elevator power restored: relay clunk, rising hum, an eerie ding.</summary>
        public static AudioClip ElevatorPower()
        {
            var rng = new System.Random(100);
            int n = N(3.2f);
            var d = new float[n];
            var lp = Biquad.LowPass(200f, 0.7f);
            float ph = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float clunk = Mathf.Sin(TAU * 60f * t) * Mathf.Exp(-t / 0.08f) + lp.Process(Noise(rng)) * Mathf.Exp(-t / 0.05f) * 3f
                            + Mathf.Sin(TAU * 830f * t) * Mathf.Exp(-t / 0.06f) * 0.3f;
                float hf = Mathf.Lerp(40f, 120f, Mathf.Clamp01(t / 2f));
                ph += hf / SR;
                float hum = (Mathf.Sin(TAU * ph) + 0.4f * Mathf.Sin(TAU * ph * 2f) + 0.2f * Mathf.Sin(TAU * ph * 3f))
                            * Mathf.Clamp01(t / 1.5f) * (t > 2.4f ? Mathf.Clamp01((3.2f - t) / 0.8f) : 1f) * 0.3f;
                float td = t - 2.1f;
                float ding = td > 0f ? (Mathf.Sin(TAU * 880f * td) * 0.4f + Mathf.Sin(TAU * 1244.5f * td) * 0.25f) * Mathf.Exp(-td / 0.7f) : 0f;
                d[i] = clunk * 0.8f + hum + ding;
            }
            Normalize(d, 0.85f);
            return Make("Rounds_Elevator", d);
        }

        // ------------------------------------------------------------------ distant events
        public static AudioClip Knock()
        {
            var rng = new System.Random(110);
            int n = N(1.9f);
            var d = new float[n];
            float[] times = { 0f, 0.31f, 0.56f };
            var lp = Biquad.LowPass(500f, 0.7f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float s = 0f;
                foreach (float k in times)
                {
                    float tt = t - k;
                    if (tt < 0f) continue;
                    s += Mathf.Sin(TAU * 105f * tt) * Mathf.Exp(-tt / 0.05f) + Noise(rng) * Mathf.Exp(-tt / 0.012f) * 0.6f;
                }
                d[i] = lp.Process(s);
            }
            Echo(d, 0.13f, 0.45f, 6);
            Normalize(d, 0.9f);
            return Make("Rounds_Knock", d);
        }

        public static AudioClip Whisper()
        {
            var rng = new System.Random(120);
            int n = N(2.4f);
            var d = new float[n];
            var bp = Biquad.BandPass(2500f, 1.2f);
            var hp = Biquad.HighPass(4000f, 0.7f);
            int syl = 6;
            var starts = new float[syl];
            var lens = new float[syl];
            var formant = new float[syl];
            float cur = 0.1f;
            for (int k = 0; k < syl; k++)
            {
                starts[k] = cur;
                lens[k] = 0.12f + 0.2f * (float)rng.NextDouble();
                formant[k] = 1400f + 2200f * (float)rng.NextDouble();
                cur += lens[k] + 0.04f + 0.12f * (float)rng.NextDouble();
            }
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float env = 0f, fc = 2500f;
                bool sss = false;
                for (int k = 0; k < syl; k++)
                {
                    float x = (t - starts[k]) / lens[k];
                    if (x >= 0f && x <= 1f)
                    {
                        float e = Mathf.Sin(x * Mathf.PI);
                        env = e * e;
                        fc = formant[k];
                        sss = (k % 3) == 2;
                    }
                }
                bp.SetBandPass(fc, 1.5f);
                float nz = Noise(rng);
                d[i] = (sss ? hp.Process(nz) * 0.8f : bp.Process(nz)) * env;
            }
            Echo(d, 0.09f, 0.35f, 3);
            Normalize(d, 0.6f);
            return Make("Rounds_Whisper", d);
        }

        public static AudioClip Bang()
        {
            var rng = new System.Random(130);
            int n = N(2.6f);
            var d = new float[n];
            float[] partials = { 147f, 311f, 523f, 787f, 1244f, 1663f };
            float[] decays = { 1.1f, 0.8f, 0.6f, 0.45f, 0.3f, 0.2f };
            var lp = Biquad.LowPass(2800f, 0.7f);
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR;
                float s = Noise(rng) * Mathf.Exp(-t / 0.02f) * 0.8f;
                for (int k = 0; k < partials.Length; k++)
                    s += Mathf.Sin(TAU * partials[k] * t) * Mathf.Exp(-t / decays[k]) * (0.45f - k * 0.05f);
                d[i] = lp.Process(s);
            }
            Echo(d, 0.17f, 0.4f, 5);
            FadeEdges(d, 0f, 0.3f);
            Normalize(d, 0.85f);
            return Make("Rounds_Bang", d);
        }
    }
}
