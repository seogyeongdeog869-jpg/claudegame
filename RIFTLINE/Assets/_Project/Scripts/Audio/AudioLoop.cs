using UnityEngine;

namespace Riftline
{
    /// <summary>Handle for a looping positional sound (fire zones, planting, beams). Stop() fades it out.</summary>
    public class AudioLoop
    {
        readonly AudioSource source;
        readonly float baseVolume;
        float fadeSpeed;

        public AudioLoop(AudioSource source, float baseVolume)
        {
            this.source = source;
            this.baseVolume = baseVolume;
        }

        public void Stop(float fadeTime = 0.25f)
        {
            if (source == null || !source.isPlaying) return;
            fadeSpeed = fadeTime <= 0f ? float.MaxValue : source.volume / fadeTime;
        }

        /// <summary>Returns false once the loop has fully stopped and can be recycled.</summary>
        public bool Tick(float dt)
        {
            if (source == null) return false;
            if (fadeSpeed > 0f)
            {
                source.volume -= fadeSpeed * dt;
                if (source.volume <= 0.001f)
                {
                    source.Stop();
                    return false;
                }
            }
            return source.isPlaying;
        }
    }
}
