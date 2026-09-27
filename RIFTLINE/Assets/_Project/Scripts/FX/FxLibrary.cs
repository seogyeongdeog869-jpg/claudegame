using UnityEngine;

namespace Riftline
{
    /// <summary>Builds the pooled one-shot effects and the persistent ability volumes.</summary>
    public static class FxLibrary
    {
        static Mesh shellMesh, chipMesh;

        static Material Add(string key, Texture tex) => MaterialLibrary.Particle(key, tex, true, Color.white);
        static Material Alpha(string key, Texture tex) => MaterialLibrary.Particle(key, tex, false, Color.white);
        static Material Dot => Add("fx_dot", FxTextures.SoftDot);
        static Material FlareMat => Add("fx_flare", FxTextures.Flare);
        static Material StreakMat => Add("fx_streak", FxTextures.Streak);
        static Material RingMat => Add("fx_ring", FxTextures.Ring);
        static Material SmokeMat => Alpha("fx_smoke", FxTextures.Smoke);
        static Material DustMat => Alpha("fx_dust", FxTextures.SoftDot);

        static Mesh ShellMesh => shellMesh ? shellMesh : shellMesh = BuildBox(new Vector3(0.012f, 0.012f, 0.032f));
        static Mesh ChipMesh => chipMesh ? chipMesh : chipMesh = BuildBox(new Vector3(0.03f, 0.02f, 0.025f));

        static Mesh BuildBox(Vector3 s)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            var mesh = Object.Instantiate(go.GetComponent<MeshFilter>().sharedMesh);
            Object.DestroyImmediate(go);
            var v = mesh.vertices;
            for (int i = 0; i < v.Length; i++) v[i] = Vector3.Scale(v[i], s);
            mesh.vertices = v;
            mesh.RecalculateBounds();
            return mesh;
        }

        public static GameObject Build(FxType type)
        {
            var root = new GameObject("FX_" + type);
            var t = root.transform;
            switch (type)
            {
                case FxType.MuzzleFlash:
                    new ParticleBuilder(t, "Flare", FlareMat).Life(0.03f, 0.05f).Size(0.35f, 0.5f).Spin().Color(new Color(1f, 0.8f, 0.45f)).Burst(1).Local();
                    new ParticleBuilder(t, "Core", Dot).Life(0.04f, 0.06f).Size(0.25f, 0.3f).Color(new Color(1f, 0.95f, 0.8f)).Burst(1).Local();
                    new ParticleBuilder(t, "Sparks", StreakMat).Life(0.05f, 0.12f).Speed(8f, 18f).Size(0.02f, 0.04f).Color(new Color(1f, 0.7f, 0.3f)).Cone(12f, 0.01f).Burst(6).Stretch(0.03f).Fade(0f);
                    new ParticleBuilder(t, "Smoke", SmokeMat).Life(0.35f, 0.6f).Speed(0.6f, 1.4f).Size(0.12f, 0.2f).Color(new Color(0.8f, 0.78f, 0.75f, 0.18f)).Cone(10f, 0.01f).Burst(2).Grow(0.6f, 2f).Fade(0.1f).Spin();
                    break;
                case FxType.MuzzleSilenced:
                    new ParticleBuilder(t, "Puff", Dot).Life(0.03f, 0.05f).Size(0.12f, 0.18f).Color(new Color(1f, 0.85f, 0.6f, 0.7f)).Burst(1).Local();
                    new ParticleBuilder(t, "Smoke", SmokeMat).Life(0.3f, 0.5f).Speed(0.8f, 1.6f).Size(0.08f, 0.14f).Color(new Color(0.85f, 0.85f, 0.85f, 0.14f)).Cone(8f, 0.01f).Burst(2).Grow(0.6f, 2.2f).Fade(0.1f);
                    break;
                case FxType.ImpactConcrete:
                    Dust(t, new Color(0.62f, 0.58f, 0.52f, 0.5f), 5, 0.9f);
                    Chips(t, new Color(0.5f, 0.48f, 0.45f), 6);
                    Sparks(t, new Color(1f, 0.75f, 0.4f), 4, 7f);
                    break;
                case FxType.ImpactMetal:
                    Sparks(t, new Color(1f, 0.8f, 0.45f), 14, 11f);
                    new ParticleBuilder(t, "Flash", Dot).Life(0.04f, 0.07f).Size(0.25f, 0.35f).Color(new Color(1f, 0.85f, 0.6f)).Burst(1);
                    Dust(t, new Color(0.4f, 0.42f, 0.45f, 0.35f), 2, 0.6f);
                    break;
                case FxType.ImpactWood:
                    Dust(t, new Color(0.55f, 0.42f, 0.3f, 0.45f), 4, 0.8f);
                    Chips(t, new Color(0.62f, 0.45f, 0.28f), 8);
                    break;
                case FxType.ImpactGlass:
                    Chips(t, new Color(0.7f, 0.95f, 1f), 10);
                    Sparks(t, new Color(0.6f, 0.95f, 1f), 8, 6f);
                    break;
                case FxType.ImpactDirt:
                    Dust(t, new Color(0.45f, 0.38f, 0.3f, 0.55f), 6, 1.1f);
                    Chips(t, new Color(0.35f, 0.3f, 0.24f), 6);
                    break;
                case FxType.ImpactBody:
                    Sparks(t, new Color(1f, 0.55f, 0.25f), 10, 7f);
                    new ParticleBuilder(t, "Bits", StreakMat).Life(0.15f, 0.35f).Speed(2f, 5f).Size(0.02f, 0.03f).Color(new Color(0.35f, 0.95f, 1f)).Cone(40f, 0.02f).Burst(6).Stretch(0.05f).Gravity(1f).Fade(0f);
                    new ParticleBuilder(t, "Puff", SmokeMat).Life(0.25f, 0.4f).Speed(0.4f, 1f).Size(0.15f, 0.25f).Color(new Color(0.25f, 0.27f, 0.3f, 0.4f)).Cone(30f, 0.02f).Burst(2).Grow(0.7f, 1.6f).Fade(0.05f);
                    break;
                case FxType.ImpactHead:
                    Sparks(t, new Color(1f, 0.95f, 0.8f), 18, 10f);
                    new ParticleBuilder(t, "Ring", RingMat).Life(0.16f, 0.16f).Size(0.3f, 0.3f).Color(new Color(1f, 1f, 1f, 0.9f)).Burst(1).Grow(0.4f, 2.2f).Fade(0f);
                    new ParticleBuilder(t, "Flash", Dot).Life(0.06f, 0.08f).Size(0.5f, 0.6f).Color(new Color(1f, 0.9f, 0.75f)).Burst(1);
                    break;
                case FxType.Explosion:
                    Fireball(t, 1f);
                    break;
                case FxType.SpikeExplosion:
                    Fireball(t, 4f);
                    new ParticleBuilder(t, "Shock", RingMat).Life(0.7f, 0.7f).Size(6f, 6f).Color(new Color(1f, 0.4f, 0.75f, 0.9f)).Burst(1).Flat().Grow(0.1f, 9f).Fade(0f);
                    new ParticleBuilder(t, "Column", SmokeMat).Life(3f, 5f).Speed(3f, 8f).Size(4f, 7f).Color(new Color(0.18f, 0.14f, 0.16f, 0.55f)).Cone(18f, 2f).Burst(22).Grow(0.5f, 2.2f).Fade(0.05f).Drag(0.08f).Spin().Max(40);
                    break;
                case FxType.OrbPop:
                    new ParticleBuilder(t, "Flash", Dot).Life(0.12f, 0.18f).Size(1.2f, 1.6f).Color(Color.white).Burst(1);
                    new ParticleBuilder(t, "Motes", Dot).Life(0.4f, 0.8f).Speed(2f, 6f).Size(0.05f, 0.12f).Color(Color.white).Sphere(0.2f).Burst(24).Drag(0.1f).Fade(0f);
                    break;
                case FxType.FlashBurst:
                    new ParticleBuilder(t, "Flare", FlareMat).Life(0.2f, 0.25f).Size(3.5f, 4f).Color(new Color(1f, 0.97f, 0.9f)).Burst(1).Spin();
                    new ParticleBuilder(t, "Core", Dot).Life(0.35f, 0.45f).Size(2.2f, 2.6f).Color(new Color(1f, 0.85f, 0.6f)).Burst(1).Fade(0f);
                    new ParticleBuilder(t, "Ring", RingMat).Life(0.3f, 0.3f).Size(1f, 1f).Color(new Color(1f, 0.7f, 0.4f, 0.8f)).Burst(1).Grow(0.2f, 5f).Fade(0f);
                    break;
                case FxType.FireBurst:
                    new ParticleBuilder(t, "Flames", Dot).Life(0.4f, 0.8f).Speed(2f, 5f).Size(0.4f, 0.9f).Color(new Color(1f, 0.55f, 0.15f), new Color(1f, 0.3f, 0.05f)).Sphere(0.5f, true).Burst(30).Grow(1f, 0.2f).Fade(0f).Rise(1f, 3f);
                    new ParticleBuilder(t, "Smoke", SmokeMat).Life(1f, 1.6f).Speed(1f, 2f).Size(1f, 1.6f).Color(new Color(0.2f, 0.18f, 0.16f, 0.4f)).Sphere(0.5f, true).Burst(8).Grow(0.6f, 1.8f).Fade(0.1f).Rise(0.5f, 1.5f);
                    break;
                case FxType.HealBurst:
                    new ParticleBuilder(t, "Motes", Dot).Life(0.8f, 1.4f).Speed(0.2f, 0.6f).Size(0.06f, 0.14f).Color(new Color(0.3f, 1f, 0.7f)).Circle(0.45f).Burst(26).Rise(0.8f, 1.8f).Fade(0.2f);
                    new ParticleBuilder(t, "Ring", RingMat).Life(0.6f, 0.6f).Size(1.2f, 1.2f).Color(new Color(0.3f, 1f, 0.7f, 0.9f)).Burst(1).Flat().Grow(0.3f, 1.6f).Fade(0f);
                    break;
                case FxType.RevealPulse:
                    new ParticleBuilder(t, "Wave", RingMat).Life(0.9f, 0.9f).Size(2f, 2f).Color(new Color(0.75f, 0.45f, 1f, 0.9f)).Burst(1).Flat().Grow(0.05f, 26f).Fade(0f).Max(2);
                    new ParticleBuilder(t, "Core", Dot).Life(0.3f, 0.35f).Size(1.4f, 1.6f).Color(new Color(0.75f, 0.5f, 1f)).Burst(1);
                    break;
                case FxType.WindBurst:
                    new ParticleBuilder(t, "Gust", StreakMat).Life(0.25f, 0.45f).Speed(4f, 9f).Size(0.08f, 0.16f).Color(new Color(0.75f, 0.97f, 1f, 0.8f)).Circle(0.5f, 0.2f).Burst(22).Stretch(0.08f, 2f).Fade(0f);
                    new ParticleBuilder(t, "Ring", RingMat).Life(0.35f, 0.35f).Size(1f, 1f).Color(new Color(0.6f, 0.95f, 1f, 0.7f)).Burst(1).Flat().Grow(0.3f, 3.5f).Fade(0f);
                    break;
                case FxType.Shatter:
                    Chips(t, new Color(0.6f, 1f, 0.85f), 18);
                    Sparks(t, new Color(0.5f, 1f, 0.8f), 12, 6f);
                    break;
                case FxType.RebirthBurst:
                    new ParticleBuilder(t, "Pillar", Dot).Life(0.6f, 1f).Speed(3f, 7f).Size(0.3f, 0.6f).Color(new Color(1f, 0.6f, 0.2f), new Color(1f, 0.9f, 0.5f)).Circle(0.6f).Burst(40).Rise(2f, 4f).Grow(1f, 0f).Fade(0f);
                    new ParticleBuilder(t, "Ring", RingMat).Life(0.6f, 0.6f).Size(1.5f, 1.5f).Color(new Color(1f, 0.7f, 0.3f, 0.9f)).Burst(1).Flat().Grow(0.2f, 3f).Fade(0f);
                    break;
                case FxType.LandDust:
                    new ParticleBuilder(t, "Dust", DustMat).Life(0.4f, 0.7f).Speed(0.8f, 1.8f).Size(0.25f, 0.4f).Color(new Color(0.6f, 0.56f, 0.5f, 0.35f)).Circle(0.25f).Burst(8).Grow(0.6f, 1.8f).Drag(0.2f).Fade(0.05f);
                    break;
                case FxType.ShellEject:
                    new ParticleBuilder(t, "Shell", Add("fx_brass", FxTextures.SoftDot)).Life(0.5f, 0.6f).Speed(1.8f, 2.6f).Size(1f, 1f).Color(new Color(1f, 0.78f, 0.35f)).Cone(10f, 0f).Burst(1).Gravity(2.4f).Mesh(ShellMesh);
                    break;
            }
            return root;
        }

        static void Dust(Transform t, Color c, int n, float size)
        {
            new ParticleBuilder(t, "Dust", DustMat).Life(0.5f, 0.9f).Speed(0.5f, 2.2f).Size(size * 0.3f, size * 0.55f).Color(c).Cone(25f, 0.02f).Burst(n).Grow(0.5f, 2f).Drag(0.15f).Fade(0.05f).Spin();
        }

        static void Chips(Transform t, Color c, int n)
        {
            new ParticleBuilder(t, "Chips", Alpha("fx_chip", FxTextures.SoftDot)).Life(0.5f, 1f).Speed(2f, 5f).Size(0.6f, 1.2f).Color(c).Cone(35f, 0.02f).Burst(n).Gravity(1.6f).Mesh(ChipMesh).Collide(0.3f);
        }

        static void Sparks(Transform t, Color c, int n, float speed)
        {
            new ParticleBuilder(t, "Sparks", StreakMat).Life(0.12f, 0.35f).Speed(speed * 0.4f, speed).Size(0.015f, 0.03f).Color(c).Cone(40f, 0.01f).Burst(n).Stretch(0.035f).Gravity(1.2f).Fade(0f);
        }

        static void Fireball(Transform t, float s)
        {
            new ParticleBuilder(t, "Flash", Dot).Life(0.1f, 0.15f).Size(4f * s, 5f * s).Color(new Color(1f, 0.9f, 0.7f)).Burst(1);
            new ParticleBuilder(t, "Fire", Dot).Life(0.4f, 0.9f).Speed(3f * s, 8f * s).Size(1f * s, 2.2f * s).Color(new Color(1f, 0.55f, 0.2f), new Color(1f, 0.3f, 0.5f)).Sphere(0.3f * s).Burst(Mathf.RoundToInt(26 * Mathf.Sqrt(s))).Grow(1f, 0.1f).Drag(0.25f).Fade(0f).Max(120);
            new ParticleBuilder(t, "Smoke", SmokeMat).Life(1.2f, 2.4f).Speed(1.5f * s, 4f * s).Size(1.4f * s, 2.6f * s).Color(new Color(0.16f, 0.14f, 0.14f, 0.5f)).Sphere(0.4f * s).Burst(Mathf.RoundToInt(12 * Mathf.Sqrt(s))).Grow(0.5f, 1.8f).Drag(0.2f).Fade(0.08f).Spin().Rise(0.5f, 1.5f).Max(80);
            Sparks(t, new Color(1f, 0.75f, 0.35f), Mathf.RoundToInt(24 * s), 16f * Mathf.Sqrt(s));
        }

        // ---------------------------------------------------------------- persistent ability volumes

        /// <summary>Dense smoke sphere. Returns the root; caller destroys it.</summary>
        public static GameObject SmokeVolume(Vector3 center, float radius, Color tint, float duration)
        {
            var root = new GameObject("SmokeVolume");
            root.transform.position = center;
            var mat = MaterialLibrary.Particle("fx_smokevol", FxTextures.Smoke, false, Color.white);
            int count = Mathf.RoundToInt(radius * radius * 4.5f);
            var core = new ParticleBuilder(root.transform, "Core", mat).Life(duration + 1f, duration + 1f).Size(radius * 1.05f, radius * 1.45f)
                .Color(Color.Lerp(tint, new Color(0.55f, 0.55f, 0.6f), 0.35f) * new Color(1f, 1f, 1f, 0.92f)).Sphere(radius * 0.72f).Burst(count).Spin().Max(count + 10).Duration(duration);
            var col = core.System.colorOverLifetime;
            col.enabled = true;
            var g = new Gradient();
            float inT = 0.6f / (duration + 1f);
            float outT = duration / (duration + 1f);
            g.SetKeys(new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) },
                new[] { new GradientAlphaKey(0f, 0f), new GradientAlphaKey(1f, inT), new GradientAlphaKey(1f, outT), new GradientAlphaKey(0f, 1f) });
            col.color = new ParticleSystem.MinMaxGradient(g);
            var sol = core.System.sizeOverLifetime;
            sol.enabled = true;
            sol.size = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.EaseInOut(0f, 0.25f, inT * 2f, 1f));
            var rot = core.System.rotationOverLifetime;
            rot.enabled = true;
            rot.z = new ParticleSystem.MinMaxCurve(-0.2f, 0.2f);
            new ParticleBuilder(root.transform, "Wisps", mat).Loop(radius * 1.5f, duration).Life(2f, 3f).Size(radius * 0.4f, radius * 0.7f)
                .Color(new Color(tint.r, tint.g, tint.b, 0.25f)).Sphere(radius).Rise(0.05f, 0.3f).Fade(0.3f).Spin();
            root.GetComponentsInChildren<ParticleSystem>().PlayAll();
            return root;
        }

        public static GameObject FireVolume(Vector3 center, float radius, float duration)
        {
            var root = new GameObject("FireVolume");
            root.transform.position = center;
            new ParticleBuilder(root.transform, "Flames", Dot).Loop(radius * radius * 14f, duration).Life(0.5f, 0.9f).Size(0.35f, 0.8f)
                .Color(new Color(1f, 0.5f, 0.12f), new Color(1f, 0.28f, 0.05f)).Circle(radius).Rise(0.8f, 2.4f).Grow(1f, 0.15f).Fade(0.05f).Noise(0.4f, 1.2f).Max(400);
            new ParticleBuilder(root.transform, "Embers", StreakMat).Loop(radius * 6f, duration).Life(0.8f, 1.6f).Size(0.02f, 0.04f)
                .Color(new Color(1f, 0.7f, 0.3f)).Circle(radius).Rise(1.5f, 3.5f).Stretch(0.05f).Noise(0.8f, 1.5f).Fade(0f);
            new ParticleBuilder(root.transform, "Smoke", SmokeMat).Loop(radius * 2f, duration).Life(1.5f, 2.5f).Size(0.8f, 1.6f)
                .Color(new Color(0.15f, 0.12f, 0.1f, 0.3f)).Circle(radius * 0.8f).Rise(0.8f, 1.6f).Grow(0.5f, 1.6f).Fade(0.2f).Spin();
            new ParticleBuilder(root.transform, "Glow", Add("fx_ground", FxTextures.SoftDot)).Loop(1f, duration).Life(1.2f, 1.2f).Size(radius * 2.4f, radius * 2.4f)
                .Color(new Color(1f, 0.35f, 0.08f, 0.5f)).Flat().Fade(0.3f).Max(3);
            root.GetComponentsInChildren<ParticleSystem>().PlayAll();
            return root;
        }

        /// <summary>Line of fire from a to b (Ember's Firewall) with dense flames and dark smoke that hides vision.</summary>
        public static GameObject FireWallVolume(Vector3 a, Vector3 b, float duration)
        {
            var root = new GameObject("FireWallVolume");
            Vector3 mid = (a + b) * 0.5f;
            Vector3 d = b - a;
            float len = Mathf.Max(1f, new Vector2(d.x, d.z).magnitude);
            root.transform.SetPositionAndRotation(mid, Quaternion.LookRotation(new Vector3(d.x, 0f, d.z).normalized + Vector3.forward * 0.0001f));
            new ParticleBuilder(root.transform, "Flames", Dot).Loop(len * 28f, duration).Life(0.5f, 1f).Size(0.5f, 1.2f)
                .Color(new Color(1f, 0.5f, 0.12f), new Color(1f, 0.25f, 0.04f)).Box(new Vector3(0.8f, 0.2f, len)).Rise(1.5f, 3.5f).Grow(1f, 0.2f).Fade(0.05f).Noise(0.5f, 1f).Max(600);
            new ParticleBuilder(root.transform, "Smoke", SmokeMat).Loop(len * 5f, duration).Life(1.5f, 2.2f).Size(1.4f, 2.4f)
                .Color(new Color(0.12f, 0.09f, 0.08f, 0.75f)).Box(new Vector3(0.6f, 1.5f, len)).Rise(0.8f, 1.6f).Grow(0.6f, 1.5f).Fade(0.15f).Spin().Max(300);
            new ParticleBuilder(root.transform, "Embers", StreakMat).Loop(len * 4f, duration).Life(0.8f, 1.4f).Size(0.02f, 0.04f)
                .Color(new Color(1f, 0.7f, 0.3f)).Box(new Vector3(0.8f, 0.2f, len)).Rise(2f, 4f).Stretch(0.05f).Noise(0.8f, 1.5f).Fade(0f);
            root.GetComponentsInChildren<ParticleSystem>().PlayAll();
            return root;
        }

        public static GameObject FieldVolume(Vector3 center, float radius, Color tint, float duration)
        {
            var root = new GameObject("FieldVolume");
            root.transform.position = center;
            new ParticleBuilder(root.transform, "Motes", Dot).Loop(radius * radius * 3f, duration).Life(1.2f, 2f).Size(0.05f, 0.12f)
                .Color(tint).Sphere(radius, true).Rise(-0.4f, 0.4f).Noise(0.6f, 0.5f).Fade(0.2f).Max(300);
            new ParticleBuilder(root.transform, "Dome", Add("fx_ringfield", FxTextures.Ring)).Loop(0.8f, duration).Life(1.25f, 1.25f).Size(radius * 2f, radius * 2f)
                .Color(new Color(tint.r, tint.g, tint.b, 0.55f)).Flat().Grow(0.9f, 1.05f).Fade(0.2f).Max(3);
            root.GetComponentsInChildren<ParticleSystem>().PlayAll();
            return root;
        }
    }
}
