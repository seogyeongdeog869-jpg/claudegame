using UnityEngine;

namespace Riftline
{
    public static class FxExtensions
    {
        public static void PlayAll(this ParticleSystem[] systems)
        {
            foreach (var ps in systems) ps.Play(false);
        }

        public static void StopEmitting(this GameObject fxRoot)
        {
            if (fxRoot == null) return;
            foreach (var ps in fxRoot.GetComponentsInChildren<ParticleSystem>())
                ps.Stop(false, ParticleSystemStopBehavior.StopEmitting);
        }
    }
}
