using UnityEngine;

namespace Riftline
{
    /// <summary>Fluent helper that configures a ParticleSystem from code.</summary>
    public class ParticleBuilder
    {
        public readonly ParticleSystem System;
        ParticleSystem.MainModule main;

        public ParticleBuilder(Transform parent, string name, Material material)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            System = go.AddComponent<ParticleSystem>();
            System.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            main = System.main;
            main.playOnAwake = false;
            main.loop = false;
            main.duration = 1f;
            main.simulationSpace = ParticleSystemSimulationSpace.World;
            main.scalingMode = ParticleSystemScalingMode.Hierarchy;
            main.maxParticles = 200;
            main.startSpeed = 0f;
            var em = System.emission;
            em.rateOverTime = 0f;
            var shape = System.shape;
            shape.enabled = false;
            var r = go.GetComponent<ParticleSystemRenderer>();
            r.sharedMaterial = material;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            r.receiveShadows = false;
            r.maxParticleSize = 4f;
        }

        public ParticleBuilder Life(float min, float max)
        {
            main.startLifetime = new ParticleSystem.MinMaxCurve(min, max);
            return this;
        }

        public ParticleBuilder Speed(float min, float max)
        {
            main.startSpeed = new ParticleSystem.MinMaxCurve(min, max);
            return this;
        }

        public ParticleBuilder Size(float min, float max)
        {
            main.startSize = new ParticleSystem.MinMaxCurve(min, max);
            return this;
        }

        public ParticleBuilder Color(Color a, Color b)
        {
            main.startColor = new ParticleSystem.MinMaxGradient(a, b);
            return this;
        }

        public ParticleBuilder Color(Color a) => Color(a, a);

        public ParticleBuilder Gravity(float g)
        {
            main.gravityModifier = g;
            return this;
        }

        public ParticleBuilder Spin()
        {
            main.startRotation = new ParticleSystem.MinMaxCurve(0f, Mathf.PI * 2f);
            return this;
        }

        public ParticleBuilder Max(int n)
        {
            main.maxParticles = n;
            return this;
        }

        public ParticleBuilder Burst(int count, float time = 0f)
        {
            var em = System.emission;
            em.SetBursts(new[] { new ParticleSystem.Burst(time, (short)count) });
            return this;
        }

        public ParticleBuilder Loop(float rate, float duration = 1f)
        {
            main.loop = true;
            main.duration = duration;
            var em = System.emission;
            em.rateOverTime = rate;
            return this;
        }

        public ParticleBuilder Local()
        {
            main.simulationSpace = ParticleSystemSimulationSpace.Local;
            return this;
        }

        public ParticleBuilder Cone(float angle, float radius)
        {
            var s = System.shape;
            s.enabled = true;
            s.shapeType = ParticleSystemShapeType.Cone;
            s.angle = angle;
            s.radius = radius;
            return this;
        }

        public ParticleBuilder Sphere(float radius, bool hemisphere = false)
        {
            var s = System.shape;
            s.enabled = true;
            s.shapeType = hemisphere ? ParticleSystemShapeType.Hemisphere : ParticleSystemShapeType.Sphere;
            s.radius = radius;
            return this;
        }

        public ParticleBuilder Circle(float radius, float thickness = 1f)
        {
            var s = System.shape;
            s.enabled = true;
            s.shapeType = ParticleSystemShapeType.Circle;
            s.radius = radius;
            s.radiusThickness = thickness;
            s.rotation = new Vector3(-90f, 0f, 0f);
            return this;
        }

        public ParticleBuilder Box(Vector3 size)
        {
            var s = System.shape;
            s.enabled = true;
            s.shapeType = ParticleSystemShapeType.Box;
            s.scale = size;
            return this;
        }

        /// <summary>Fade alpha in quickly then out; optionally shift colour over life.</summary>
        public ParticleBuilder Fade(float fadeIn = 0.05f, Color? endTint = null)
        {
            var col = System.colorOverLifetime;
            col.enabled = true;
            var g = new Gradient();
            var end = endTint ?? UnityEngine.Color.white;
            g.SetKeys(
                new[] { new GradientColorKey(UnityEngine.Color.white, 0f), new GradientColorKey(end, 1f) },
                new[] { new GradientAlphaKey(fadeIn > 0f ? 0f : 1f, 0f), new GradientAlphaKey(1f, Mathf.Max(0.001f, fadeIn)), new GradientAlphaKey(0f, 1f) });
            col.color = new ParticleSystem.MinMaxGradient(g);
            return this;
        }

        public ParticleBuilder Grow(float from, float to)
        {
            var sol = System.sizeOverLifetime;
            sol.enabled = true;
            sol.size = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.EaseInOut(0f, from, 1f, to));
            return this;
        }

        public ParticleBuilder Drag(float dampen)
        {
            var lv = System.limitVelocityOverLifetime;
            lv.enabled = true;
            lv.limit = 0f;
            lv.dampen = dampen;
            return this;
        }

        public ParticleBuilder Rise(float min, float max)
        {
            var v = System.velocityOverLifetime;
            v.enabled = true;
            v.space = ParticleSystemSimulationSpace.World;
            v.x = new ParticleSystem.MinMaxCurve(0f, 0f);
            v.y = new ParticleSystem.MinMaxCurve(min, max);
            v.z = new ParticleSystem.MinMaxCurve(0f, 0f);
            return this;
        }

        public ParticleBuilder Noise(float strength, float frequency)
        {
            var n = System.noise;
            n.enabled = true;
            n.strength = strength;
            n.frequency = frequency;
            n.quality = ParticleSystemNoiseQuality.Low;
            return this;
        }

        public ParticleBuilder Stretch(float velocityScale, float lengthScale = 1f)
        {
            var r = System.GetComponent<ParticleSystemRenderer>();
            r.renderMode = ParticleSystemRenderMode.Stretch;
            r.velocityScale = velocityScale;
            r.lengthScale = lengthScale;
            return this;
        }

        public ParticleBuilder Flat()
        {
            System.GetComponent<ParticleSystemRenderer>().renderMode = ParticleSystemRenderMode.HorizontalBillboard;
            return this;
        }

        public ParticleBuilder Mesh(UnityEngine.Mesh mesh)
        {
            var r = System.GetComponent<ParticleSystemRenderer>();
            r.renderMode = ParticleSystemRenderMode.Mesh;
            r.mesh = mesh;
            main.startRotation3D = true;
            main.startRotationX = new ParticleSystem.MinMaxCurve(0f, Mathf.PI * 2f);
            main.startRotationY = new ParticleSystem.MinMaxCurve(0f, Mathf.PI * 2f);
            main.startRotationZ = new ParticleSystem.MinMaxCurve(0f, Mathf.PI * 2f);
            var rot = System.rotationOverLifetime;
            rot.enabled = true;
            rot.separateAxes = true;
            rot.x = new ParticleSystem.MinMaxCurve(-12f, 12f);
            rot.y = new ParticleSystem.MinMaxCurve(-12f, 12f);
            rot.z = new ParticleSystem.MinMaxCurve(-12f, 12f);
            return this;
        }

        public ParticleBuilder Collide(float bounce, float dampen = 0.4f)
        {
            var c = System.collision;
            c.enabled = true;
            c.type = ParticleSystemCollisionType.World;
            c.mode = ParticleSystemCollisionMode.Collision3D;
            c.bounce = bounce;
            c.dampen = dampen;
            c.lifetimeLoss = 0.1f;
            c.collidesWith = GameLayers.SolidMask;
            c.quality = ParticleSystemCollisionQuality.Low;
            return this;
        }

        public ParticleBuilder Duration(float d)
        {
            main.duration = d;
            return this;
        }
    }
}
