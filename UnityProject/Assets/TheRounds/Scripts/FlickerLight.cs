using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Ceiling fluorescent lamp. Even-indexed lamps flicker occasionally, odd ones badly (design doc §1).
    /// Any lamp goes haywire while the Rounder is close - an early warning for attentive players.
    /// </summary>
    public class FlickerLight : MonoBehaviour
    {
        public Light Lamp;
        public Renderer Tube;
        public AudioSource Hum;
        public bool Heavy;
        public float BaseIntensity = 1.5f;
        public Color EmissionColor = new Color(0.78f, 0.95f, 0.8f);

        /// <summary>Set by the GameManager when power returns: every lamp stutters until this time.</summary>
        public static float SurgeUntil;

        const float MonsterDisturbRadius = 7f;

        MaterialPropertyBlock mpb;
        float level = 1f;
        float target = 1f;
        float timer;
        float burstTimer;
        float nextBurst;
        int burstToggles;
        float humBase = 0.1f;

        void Start()
        {
            mpb = new MaterialPropertyBlock();
            nextBurst = Random.Range(3f, 12f);
            if (Hum != null) humBase = Hum.volume;
        }

        void Update()
        {
            float dt = Time.deltaTime;
            if (dt <= 0f) return;
            timer -= dt;

            bool disturbed = Time.time < SurgeUntil;
            var gm = GameManager.Instance;
            if (!disturbed && gm != null && gm.Monster != null && gm.State != GameState.Title)
            {
                Vector3 d = gm.Monster.transform.position - transform.position;
                d.y = 0f;
                disturbed = d.sqrMagnitude < MonsterDisturbRadius * MonsterDisturbRadius;
            }

            if (disturbed)
            {
                if (timer <= 0f)
                {
                    timer = Random.Range(0.03f, 0.12f);
                    target = Random.value < 0.5f ? Random.Range(0f, 0.15f) : Random.Range(0.6f, 1.15f);
                }
            }
            else if (Heavy)
            {
                if (timer <= 0f)
                {
                    bool on = target < 0.5f;
                    if (on)
                    {
                        target = Random.Range(0.75f, 1.05f);
                        timer = Random.value < 0.25f ? Random.Range(0.6f, 2.2f) : Random.Range(0.04f, 0.35f);
                    }
                    else
                    {
                        target = Random.Range(0f, 0.12f);
                        timer = Random.value < 0.15f ? Random.Range(1.0f, 3.0f) : Random.Range(0.03f, 0.25f);
                    }
                }
            }
            else
            {
                if (burstToggles > 0)
                {
                    burstTimer -= dt;
                    if (burstTimer <= 0f)
                    {
                        burstToggles--;
                        burstTimer = Random.Range(0.03f, 0.1f);
                        target = (burstToggles % 2 == 0) ? 1f : Random.Range(0.05f, 0.3f);
                    }
                }
                else
                {
                    nextBurst -= dt;
                    if (nextBurst <= 0f)
                    {
                        burstToggles = 2 * Random.Range(2, 4);
                        burstTimer = 0f;
                        nextBurst = Random.Range(5f, 14f);
                    }
                    if (timer <= 0f)
                    {
                        timer = Random.Range(0.05f, 0.2f);
                        target = Random.Range(0.9f, 1.02f);
                    }
                }
            }

            // Fluorescent tubes snap on/off: fast response
            level = Mathf.MoveTowards(level, target, dt * 25f);
            if (Lamp != null)
            {
                Lamp.intensity = BaseIntensity * level;
                Lamp.enabled = level > 0.02f;
            }
            if (Tube != null && mpb != null) MaterialLibrary.SetEmission(Tube, mpb, EmissionColor * Mathf.Lerp(0.05f, 1f, level));
            if (Hum != null) Hum.volume = humBase * (0.25f + 0.75f * level) + (disturbed ? 0.04f : 0f);
        }
    }
}
