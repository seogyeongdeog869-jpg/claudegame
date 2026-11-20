using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Renders the player camera into a low-resolution, point-filtered RenderTexture (~360 lines).
    /// GameUI draws it full screen in OnGUI and stacks the grain/vignette/flash overlays on top,
    /// which works the same in the Built-in pipeline and URP (no OnRenderImage needed).
    /// </summary>
    public class RetroRenderer : MonoBehaviour
    {
        public const int TargetHeight = 360;

        public RenderTexture Texture { get; private set; }

        Camera cam;
        int lastW, lastH;

        public void SetCamera(Camera c)
        {
            cam = c;
            Ensure(true);
        }

        void LateUpdate()
        {
            Ensure(false);
        }

        void Ensure(bool force)
        {
            if (cam == null) return;
            int sw = Mathf.Max(1, Screen.width), sh = Mathf.Max(1, Screen.height);
            bool valid = Texture != null && Texture.IsCreated();
            if (!force && valid && sw == lastW && sh == lastH)
            {
                if (cam.targetTexture != Texture) cam.targetTexture = Texture;
                return;
            }
            lastW = sw;
            lastH = sh;
            int h = Mathf.Min(TargetHeight, sh);
            int w = Mathf.Max(1, Mathf.RoundToInt(h * (sw / (float)sh)));

            if (Texture != null && (Texture.width != w || Texture.height != h || !valid))
            {
                if (cam.targetTexture == Texture) cam.targetTexture = null;
                Texture.Release();
                Destroy(Texture);
                Texture = null;
            }
            if (Texture == null)
            {
                Texture = new RenderTexture(w, h, 24, RenderTextureFormat.Default)
                {
                    name = "Rounds_LowRes",
                    filterMode = FilterMode.Point,
                    wrapMode = TextureWrapMode.Clamp,
                    antiAliasing = 1,
                    useMipMap = false
                };
                Texture.Create();
            }
            cam.targetTexture = Texture;
            cam.aspect = w / (float)h;
        }

        void OnDestroy()
        {
            if (Texture != null)
            {
                if (cam != null && cam.targetTexture == Texture) cam.targetTexture = null;
                Texture.Release();
                Destroy(Texture);
            }
        }
    }
}
