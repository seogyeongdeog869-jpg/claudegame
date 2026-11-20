using UnityEngine;

namespace TheRounds
{
    /// <summary>Slow pulsing glow on fuses/batteries so they can be found in the dark.</summary>
    public class PickupGlow : MonoBehaviour
    {
        public Light Glow;
        public Renderer Glass;
        public Color Color = new Color(1f, 0.6f, 0.25f);
        public float BaseIntensity = 1f;

        MaterialPropertyBlock mpb;
        float seed;

        void Start()
        {
            mpb = new MaterialPropertyBlock();
            seed = Random.value * 10f;
        }

        void Update()
        {
            float pulse = 0.7f + 0.3f * Mathf.Sin(Time.time * 2.2f + seed);
            if (Glow != null) Glow.intensity = BaseIntensity * pulse;
            if (Glass != null && mpb != null) MaterialLibrary.SetEmission(Glass, mpb, Color * (0.55f + 0.45f * pulse));
        }
    }
}
