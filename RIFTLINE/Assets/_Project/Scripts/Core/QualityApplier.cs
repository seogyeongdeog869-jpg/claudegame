using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Riftline
{
    /// <summary>Runtime graphics presets applied to the active URP asset (restored when leaving play mode in the editor).</summary>
    public static class QualityApplier
    {
        public static readonly string[] Names = { "LOW", "MEDIUM", "HIGH", "ULTRA" };
        static readonly float[] ShadowDistance = { 35f, 60f, 90f, 120f };

        static bool cached;
        static float origScale, origShadow;
        static int origMsaa;

        public static int Current { get; private set; } = 2;

        public static void Apply(int level)
        {
            Current = Mathf.Clamp(level, 0, Names.Length - 1);
            var urp = GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
            if (urp != null)
            {
                if (!cached)
                {
                    cached = true;
                    origScale = urp.renderScale;
                    origShadow = urp.shadowDistance;
                    origMsaa = urp.msaaSampleCount;
                    Application.quitting += Restore;
                }
                urp.renderScale = Current == 0 ? 0.8f : 1f;
                urp.shadowDistance = ShadowDistance[Current];
                urp.msaaSampleCount = Current >= 3 ? 4 : Current == 2 ? 2 : 1;
            }
            QualitySettings.anisotropicFiltering = Current >= 2 ? AnisotropicFiltering.ForceEnable : AnisotropicFiltering.Enable;
            QualitySettings.lodBias = Current >= 2 ? 2f : 1f;
        }

        public static AntialiasingMode CameraAA => Current >= 1 ? AntialiasingMode.SubpixelMorphologicalAntiAliasing : AntialiasingMode.FastApproximateAntialiasing;

        static void Restore()
        {
            if (!Application.isEditor) return;
            var urp = GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
            if (urp == null) return;
            urp.renderScale = origScale;
            urp.shadowDistance = origShadow;
            urp.msaaSampleCount = origMsaa;
        }
    }
}
