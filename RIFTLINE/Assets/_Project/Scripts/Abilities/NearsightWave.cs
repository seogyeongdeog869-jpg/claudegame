using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Void wave that travels through walls and nearsights every enemy it touches (Mist Q).</summary>
    public class NearsightWave : MonoBehaviour
    {
        const float Speed = 18f;

        Combatant owner;
        Vector3 dir;
        float range, radius, duration, travelled;
        readonly HashSet<Combatant> hit = new HashSet<Combatant>();

        public static void Launch(Combatant owner, Vector3 origin, Vector3 direction, AbilityDef def)
        {
            var go = new GameObject("NearsightWave");
            go.transform.position = origin;
            var w = go.AddComponent<NearsightWave>();
            w.owner = owner;
            w.dir = new Vector3(direction.x, 0f, direction.z).normalized;
            w.range = def.Range;
            w.radius = def.Radius;
            w.duration = def.Duration;
            var mat = MaterialLibrary.Particle("fx_void", FxTextures.Smoke, false, Color.white);
            new ParticleBuilder(go.transform, "Wave", mat).Loop(90f, 3f).Life(0.5f, 0.9f).Size(1.2f, 2.2f)
                .Color(new Color(0.25f, 0.05f, 0.4f, 0.75f), new Color(0.05f, 0.02f, 0.1f, 0.85f)).Box(new Vector3(w.radius * 2f, 2.4f, 0.4f))
                .Fade(0.1f).Grow(0.6f, 1.4f).Spin().Local();
            go.transform.rotation = Quaternion.LookRotation(w.dir);
            go.GetComponentsInChildren<ParticleSystem>().PlayAll();
            AbilityWorld.Track(go);
            AudioManager.Instance?.Play3D("abl_nearsight", origin, 1f, 0.05f, 4f, 40f);
        }

        void Update()
        {
            float step = Speed * Time.deltaTime;
            travelled += step;
            transform.position += dir * step;
            foreach (var c in Combatant.All)
            {
                if (!c.Alive || hit.Contains(c) || !owner.IsEnemy(c)) continue;
                Vector3 d = c.transform.position - transform.position;
                Vector3 lateral = d - dir * Vector3.Dot(d, dir);
                if (Mathf.Abs(Vector3.Dot(d, dir)) < 1.2f && new Vector2(lateral.x, lateral.z).magnitude < radius && Mathf.Abs(d.y) < 3f)
                {
                    hit.Add(c);
                    c.Nearsight(duration);
                }
            }
            if (travelled >= range)
            {
                gameObject.StopEmitting();
                Destroy(gameObject, 1f);
                enabled = false;
            }
        }
    }
}
