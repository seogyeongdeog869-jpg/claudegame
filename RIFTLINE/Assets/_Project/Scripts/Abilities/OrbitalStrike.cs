using UnityEngine;

namespace Riftline
{
    /// <summary>Mist's ultimate: target ring, 2 s warning, then a laser column that shreds everything inside.</summary>
    public class OrbitalStrike : MonoBehaviour
    {
        const float Warning = 2f;

        Combatant owner;
        AbilityDef def;
        float timer;
        GameObject beam, ring;
        AudioLoop loop;
        bool firing;

        public static void Call(Combatant owner, Vector3 target, AbilityDef def)
        {
            var go = new GameObject("OrbitalStrike");
            go.transform.position = target;
            var s = go.AddComponent<OrbitalStrike>();
            s.owner = owner;
            s.def = def;
            var ringMat = MaterialLibrary.Particle("fx_orbital_ring", FxTextures.Ring, true, Color.white);
            s.ring = new GameObject("Ring");
            s.ring.transform.SetParent(go.transform, false);
            new ParticleBuilder(s.ring.transform, "Ring", ringMat).Loop(3f, Warning + def.Duration).Life(0.6f, 0.6f)
                .Size(def.Radius * 2f, def.Radius * 2f).Color(new Color(def.Color.r, def.Color.g, def.Color.b, 0.8f)).Flat().Grow(1.3f, 1f).Fade(0.1f);
            s.ring.GetComponentsInChildren<ParticleSystem>().PlayAll();
            AbilityWorld.Track(go);
            AudioManager.Instance?.Play3D("abl_orbital_charge", target, 1f, 0f, 6f, 90f);
        }

        void Update()
        {
            timer += Time.deltaTime;
            if (!firing && timer >= Warning) Fire();
            if (firing && beam != null)
            {
                float k = Mathf.Clamp01((timer - Warning) / 0.25f);
                float pulse = 1f + Mathf.Sin(Time.time * 40f) * 0.05f;
                beam.transform.localScale = new Vector3(def.Radius * 2f * k * pulse, 60f, def.Radius * 2f * k * pulse);
            }
            if (timer >= Warning + def.Duration)
            {
                loop?.Stop(0.3f);
                ring.StopEmitting();
                Destroy(gameObject, 1f);
                if (beam != null) Destroy(beam);
                enabled = false;
            }
        }

        void Fire()
        {
            firing = true;
            Vector3 p = transform.position;
            beam = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            Destroy(beam.GetComponent<Collider>());
            beam.transform.SetParent(transform, false);
            beam.transform.localPosition = Vector3.up * 60f;
            var mat = MaterialLibrary.Particle("fx_orbital_beam", FxTextures.Streak, true, new Color(def.Color.r * 3f, def.Color.g * 3f, def.Color.b * 3f, 0.9f));
            mat.SetVector("_Scroll", new Vector4(0f, -3f, 0f, 0f));
            beam.GetComponent<Renderer>().sharedMaterial = mat;
            beam.GetComponent<Renderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            var zone = AreaEffect.Create(owner, p, p, def.Radius, def.Duration);
            zone.DamagePerSecond = def.Amount;
            zone.Height = 12f;
            zone.Icon = def.Icon;
            FxManager.Instance?.Play(FxType.Explosion, p + Vector3.up * 0.5f, Quaternion.identity, 1.6f);
            FxManager.Instance?.Light(p + Vector3.up * 2f, def.Color, 14f, def.Radius * 4f, def.Duration);
            FxManager.Instance?.Decal(p + Vector3.up * 0.05f, Vector3.up, def.Radius * 2.2f, true);
            loop = AudioManager.Instance?.PlayLoop("abl_orbital_beam", p, 1f, 6f, 70f);
            var local = Match.Current?.LocalPlayer;
            if (local != null) CameraShake.AddAt(p, local.EyePosition, 0.8f, 40f);
        }
    }
}
