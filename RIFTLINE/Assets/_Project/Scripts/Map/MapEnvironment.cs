using UnityEngine;

namespace Riftline
{
    public class MapEnvironment
    {
        public Vector2 SunEuler = new Vector2(28f, -135f);
        public Color SunColor = UITheme.Hex("FFD6A0");
        public float SunIntensity = 1.6f;
        public Color AmbientSky = UITheme.Hex("8FA6C8");
        public Color AmbientEquator = UITheme.Hex("C7A58A");
        public Color AmbientGround = UITheme.Hex("3A332E");
        public Color FogColor = UITheme.Hex("C9B8A6");
        public float FogDensity = 0.004f;
        public Color SkyTop = UITheme.Hex("3C6EA8");
        public Color SkyHorizon = UITheme.Hex("F4B37A");
    }
}
