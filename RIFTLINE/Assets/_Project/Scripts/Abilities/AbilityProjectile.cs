using System;
using UnityEngine;

namespace Riftline
{
    /// <summary>Thrown ability orb: physics arc, glowing trail, detonates on impact/landing or when its fuse ends.</summary>
    public class AbilityProjectile : MonoBehaviour
    {
        Action<Vector3, Vector3> onDetonate;
        float fuse;
        int bouncesLeft;
        bool done;
        Vector3 gravity;
        Rigidbody body;

        public static AbilityProjectile Throw(Vector3 origin, Vector3 velocity, Color color, float fuse, int bounces,
            Action<Vector3, Vector3> onDetonate, float gravityScale = 1f)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = "AbilityOrb";
            go.layer = GameLayers.Debris;
            go.transform.position = origin;
            go.transform.localScale = Vector3.one * 0.14f;
            var r = go.GetComponent<Renderer>();
            r.sharedMaterial = MaterialLibrary.Emissive("Orb_" + ColorUtility.ToHtmlStringRGB(color), color, 6f);
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            var rb = go.AddComponent<Rigidbody>();
            rb.mass = 0.3f;
            rb.useGravity = gravityScale > 0.99f;
            rb.linearVelocity = velocity;
            rb.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;
            rb.interpolation = RigidbodyInterpolation.Interpolate;
            var trail = go.AddComponent<TrailRenderer>();
            trail.time = 0.25f;
            trail.startWidth = 0.1f;
            trail.endWidth = 0f;
            trail.sharedMaterial = MaterialLibrary.Particle("fx_trail", FxTextures.SoftDot, true, Color.white);
            trail.startColor = color;
            trail.endColor = new Color(color.r, color.g, color.b, 0f);
            trail.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            var p = go.AddComponent<AbilityProjectile>();
            p.fuse = fuse;
            p.bouncesLeft = bounces;
            p.onDetonate = onDetonate;
            if (gravityScale < 0.99f) p.gravity = Physics.gravity * gravityScale;
            AbilityWorld.Track(go);
            AudioManager.Instance?.Play3D("abl_throw", origin, 0.7f, 0.08f, 2f, 25f);
            return p;
        }

        void Awake() => body = GetComponent<Rigidbody>();

        void FixedUpdate()
        {
            if (gravity != Vector3.zero) body.AddForce(gravity, ForceMode.Acceleration);
        }

        void Update()
        {
            if (done) return;
            fuse -= Time.deltaTime;
            if (fuse <= 0f) Detonate(transform.position, Vector3.up);
        }

        void OnCollisionEnter(Collision c)
        {
            if (done) return;
            var contact = c.GetContact(0);
            bool floor = contact.normal.y > 0.6f;
            if (bouncesLeft > 0 && !floor)
            {
                bouncesLeft--;
                AudioManager.Instance?.Play3D("abl_bounce", transform.position, 0.6f, 0.1f, 2f, 20f);
                return;
            }
            Detonate(contact.point + contact.normal * 0.05f, contact.normal);
        }

        void Detonate(Vector3 point, Vector3 normal)
        {
            done = true;
            onDetonate?.Invoke(point, normal);
            Destroy(gameObject);
        }
    }
}
