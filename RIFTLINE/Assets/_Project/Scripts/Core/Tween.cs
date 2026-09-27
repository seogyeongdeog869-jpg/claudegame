using System;
using System.Collections;
using UnityEngine;

namespace Riftline
{
    /// <summary>Tiny coroutine tween runner (unscaled time by default so it works during pause/hitstop).</summary>
    public static class Tween
    {
        static TweenHost host;

        static TweenHost Host
        {
            get
            {
                if (host == null)
                {
                    var go = new GameObject("TweenHost");
                    UnityEngine.Object.DontDestroyOnLoad(go);
                    host = go.AddComponent<TweenHost>();
                }
                return host;
            }
        }

        public static Coroutine Value(float duration, Action<float> update, EaseType ease = EaseType.OutCubic,
            Action done = null, UnityEngine.Object owner = null, bool unscaled = true)
        {
            return Host.StartCoroutine(Run(duration, update, ease, done, owner, unscaled));
        }

        public static void Stop(Coroutine c)
        {
            if (c != null && host != null) host.StopCoroutine(c);
        }

        public static Coroutine Delay(float seconds, Action action, bool unscaled = true)
        {
            return Host.StartCoroutine(RunDelay(seconds, action, unscaled));
        }

        /// <summary>Scale punch: quickly overshoots then settles back to the base scale.</summary>
        public static Coroutine Punch(Transform t, float amount = 0.25f, float duration = 0.35f)
        {
            if (t == null) return null;
            Vector3 baseScale = t.localScale;
            return Value(duration, k =>
            {
                float s = 1f + amount * Mathf.Sin(k * Mathf.PI) * (1f - k);
                t.localScale = baseScale * s;
            }, EaseType.Linear, () => { if (t != null) t.localScale = baseScale; }, t);
        }

        public static Coroutine Fade(CanvasGroup g, float to, float duration, Action done = null)
        {
            if (g == null) return null;
            float from = g.alpha;
            return Value(duration, k => g.alpha = Mathf.Lerp(from, to, k), EaseType.OutQuad, done, g);
        }

        static IEnumerator Run(float duration, Action<float> update, EaseType ease, Action done, UnityEngine.Object owner, bool unscaled)
        {
            bool owned = owner != null;
            float t = 0f;
            while (t < duration)
            {
                if (owned && owner == null) yield break;
                update(Ease.Evaluate(ease, t / duration));
                yield return null;
                t += unscaled ? Time.unscaledDeltaTime : Time.deltaTime;
            }
            if (owned && owner == null) yield break;
            update(1f);
            done?.Invoke();
        }

        static IEnumerator RunDelay(float seconds, Action action, bool unscaled)
        {
            if (unscaled) yield return new WaitForSecondsRealtime(seconds);
            else yield return new WaitForSeconds(seconds);
            action();
        }
    }
}
