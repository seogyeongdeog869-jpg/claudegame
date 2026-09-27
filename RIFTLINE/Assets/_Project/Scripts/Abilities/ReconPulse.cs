using UnityEngine;

namespace Riftline
{
    /// <summary>Stuck recon dart: pulses twice, revealing enemies in line of sight (Mist C).</summary>
    public class ReconPulse : MonoBehaviour
    {
        Combatant owner;
        float radius, timer;
        int pulses;

        public static void Deploy(Combatant owner, Vector3 point, Vector3 normal, AbilityDef def)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = "ReconDart";
            Destroy(go.GetComponent<Collider>());
            go.transform.position = point;
            go.transform.up = normal;
            go.transform.localScale = new Vector3(0.05f, 0.12f, 0.05f);
            go.GetComponent<Renderer>().sharedMaterial = MaterialLibrary.Emissive("ReconDart", def.Color, 8f);
            var p = go.AddComponent<ReconPulse>();
            p.owner = owner;
            p.radius = def.Radius;
            p.timer = 0.5f;
            AbilityWorld.Track(go);
        }

        void Update()
        {
            timer -= Time.deltaTime;
            if (timer > 0f) return;
            pulses++;
            timer = 1.6f;
            Vector3 eye = transform.position + transform.up * 0.2f;
            FxManager.Instance?.Play(FxType.RevealPulse, transform.position, Quaternion.identity);
            AudioManager.Instance?.Play3D("abl_reveal_ping", transform.position, 1f, 0f, 5f, 60f);
            foreach (var c in Combatant.All)
            {
                if (!c.Alive || owner == null || !owner.IsEnemy(c)) continue;
                if (Vector3.Distance(c.CenterMass, eye) > radius) continue;
                if (!AbilityWorld.LineOfSight(eye, c.CenterMass)) continue;
                c.Reveal(2.2f);
                MatchEvents.RaiseSpotted(owner, c);
            }
            if (pulses >= 2) Destroy(gameObject, 0.5f);
        }
    }
}
