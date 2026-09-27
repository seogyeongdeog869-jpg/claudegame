using UnityEngine;

namespace Riftline
{
    /// <summary>The bomb: carried, dropped (auto pick-up by attackers), planted (45 s fuse with accelerating beeps),
    /// defused or detonated (huge radial damage).</summary>
    public class Spike : MonoBehaviour
    {
        public enum SpikeState { Carried, Dropped, Planted, Defused, Detonated }

        public const float PlantTime = 4f;
        public const float DefuseTime = 7f;
        public const float FuseTime = 45f;
        const float BlastRadius = 26f;

        public SpikeState State { get; private set; } = SpikeState.Carried;
        public Combatant Carrier { get; private set; }
        public SiteData Site { get; private set; }
        public float Fuse { get; private set; }
        public Vector3 Position => State == SpikeState.Carried && Carrier != null ? Carrier.transform.position : transform.position;

        GameObject model;
        Transform ring, core;
        Light glow;
        float beepTimer;

        public static Spike Create()
        {
            var go = new GameObject("Spike");
            var s = go.AddComponent<Spike>();
            var prefab = AssetLibrary.Model("Props/P_Spike");
            if (prefab != null)
            {
                s.model = Instantiate(prefab, go.transform, false);
                foreach (var r in s.model.GetComponentsInChildren<Renderer>()) MaterialLibrary.Resolve(r, true);
                s.ring = CharacterBody.FindChild(s.model.transform, "Ring");
                s.core = CharacterBody.FindChild(s.model.transform, "Core");
            }
            else
            {
                s.model = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                Destroy(s.model.GetComponent<Collider>());
                s.model.transform.SetParent(go.transform, false);
                s.model.transform.localScale = new Vector3(0.25f, 0.2f, 0.25f);
                s.model.transform.localPosition = Vector3.up * 0.2f;
                s.model.GetComponent<Renderer>().sharedMaterial = MaterialLibrary.Emissive("SpikeFallback", UITheme.Spike, 3f);
            }
            s.glow = new GameObject("Glow").AddComponent<Light>();
            s.glow.transform.SetParent(go.transform, false);
            s.glow.transform.localPosition = Vector3.up * 0.35f;
            s.glow.type = LightType.Point;
            s.glow.color = UITheme.Spike;
            s.glow.range = 4f;
            s.glow.intensity = 0f;
            s.glow.shadows = LightShadows.None;
            s.GiveTo(null);
            return s;
        }

        public void GiveTo(Combatant c)
        {
            Carrier = c;
            State = SpikeState.Carried;
            model.SetActive(false);
            glow.intensity = 0f;
            if (c != null) c.Weapons.HasSpike = true;
        }

        public void Drop(Vector3 position)
        {
            if (Carrier != null) Carrier.Weapons.HasSpike = false;
            Carrier = null;
            State = SpikeState.Dropped;
            transform.position = MapRuntime.Ground(position);
            transform.rotation = Quaternion.Euler(0f, Random.Range(0f, 360f), 0f);
            model.SetActive(true);
            glow.intensity = 1.2f;
            AudioManager.Instance?.Play3D("spike_drop", transform.position, 0.8f, 0.05f, 2f, 25f);
        }

        public void Plant(Combatant by, SiteData site)
        {
            Carrier = null;
            by.Weapons.HasSpike = false;
            by.Weapons.EquipBest();
            State = SpikeState.Planted;
            Site = site;
            Fuse = FuseTime;
            beepTimer = 0f;
            transform.position = MapRuntime.Ground(by.transform.position + by.AimForward * 0.4f);
            transform.rotation = Quaternion.Euler(0f, by.Yaw, 0f);
            model.SetActive(true);
            AudioManager.Instance?.Play3D("spike_planted", transform.position, 1f, 0f, 4f, 60f);
            FxManager.Instance?.Play(FxType.OrbPop, transform.position + Vector3.up * 0.3f, Quaternion.identity, 0.6f);
        }

        public void Defuse()
        {
            State = SpikeState.Defused;
            glow.intensity = 0f;
            AudioManager.Instance?.Play3D("spike_defused", transform.position, 1f, 0f, 4f, 60f);
        }

        void Detonate()
        {
            State = SpikeState.Detonated;
            Vector3 p = transform.position;
            model.SetActive(false);
            glow.intensity = 0f;
            var fx = FxManager.Instance;
            fx?.Play(FxType.SpikeExplosion, p + Vector3.up * 0.5f, Quaternion.identity);
            fx?.Light(p + Vector3.up * 3f, new Color(1f, 0.5f, 0.75f), 18f, 60f, 1.6f);
            AudioManager.Instance?.Play3D("spike_explode", p, 1f, 0f, 15f, 250f);
            if (Match.Current?.LocalPlayer != null) CameraShake.AddAt(p, Match.Current.LocalPlayer.EyePosition, 1.2f, 80f);
            foreach (var c in Combatant.All.ToArray())
            {
                if (!c.Alive) continue;
                float d = Vector3.Distance(c.CenterMass, p);
                if (d > BlastRadius) continue;
                float dmg = d < 11f ? 500f : Mathf.Lerp(500f, 0f, (d - 11f) / (BlastRadius - 11f));
                c.TakeDamage(new DamageInfo
                {
                    Amount = dmg, Kind = DamageKind.Explosion, Point = p, Direction = (c.CenterMass - p).normalized, Source = "Icon_P_Spike",
                });
            }
        }

        void Update()
        {
            float dt = Time.deltaTime;
            switch (State)
            {
                case SpikeState.Dropped:
                    glow.intensity = 0.8f + Mathf.Sin(Time.time * 3f) * 0.4f;
                    foreach (var c in Combatant.All)
                    {
                        if (!c.Alive || c.Team != Team.Attack || Match.IsFfa) continue;
                        if ((c.transform.position - transform.position).sqrMagnitude < 1.5f * 1.5f)
                        {
                            GiveTo(c);
                            AudioManager.Instance?.Play3D("spike_pickup", transform.position, 0.8f, 0f, 2f, 20f);
                            break;
                        }
                    }
                    break;

                case SpikeState.Planted:
                    Fuse -= dt;
                    float urgency = 1f - Mathf.Clamp01(Fuse / FuseTime);
                    float interval = Fuse < 7f ? 0.25f : Fuse < 20f ? 0.5f : 1f;
                    beepTimer -= dt;
                    if (beepTimer <= 0f)
                    {
                        beepTimer = interval;
                        AudioManager.Instance?.Play3D("spike_beep", transform.position, 0.9f, 0f, 5f, 55f, Fuse < 7f ? 1.25f : 1f);
                        glow.intensity = 5f;
                    }
                    glow.intensity = Mathf.MoveTowards(glow.intensity, 1f + urgency * 1.5f, dt * 20f);
                    if (ring != null) ring.Rotate(0f, dt * (60f + urgency * 400f), 0f, Space.Self);
                    if (core != null) core.localScale = Vector3.one * (1f + Mathf.Sin(Time.time * (4f + urgency * 20f)) * 0.08f);
                    if (Fuse <= 0f)
                    {
                        Detonate();
                        Match.Current?.OnSpikeDetonated();
                    }
                    break;
            }
        }
    }
}
