using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Audio;

namespace Riftline
{
    /// <summary>
    /// Pooled 3D/2D sound playback, loops, music crossfade and volume groups (AudioMixer SFX/Music/UI when the
    /// mixer asset exists, per-source volume otherwise). Positional sounds get a simple wall-occlusion low-pass.
    /// </summary>
    public class AudioManager : MonoBehaviour
    {
        public static AudioManager Instance { get; private set; }

        const int Pool3DSize = 40;
        const int Pool2DSize = 10;
        const int LoopPoolSize = 12;

        readonly List<AudioSource> pool3D = new List<AudioSource>();
        readonly List<AudioLowPassFilter> lowpass3D = new List<AudioLowPassFilter>();
        readonly List<AudioSource> pool2D = new List<AudioSource>();
        readonly List<AudioSource> loopPool = new List<AudioSource>();
        readonly List<AudioLoop> activeLoops = new List<AudioLoop>();
        readonly Dictionary<int, AnimationCurve> rolloffCurves = new Dictionary<int, AnimationCurve>();
        int next3D, next2D;

        AudioMixer mixer;
        AudioMixerGroup sfxGroup, musicGroup, uiGroup;
        AudioSource musicA, musicB, ambience;
        bool musicAActive;
        float musicTargetVolume;
        float musicFade = 1f;
        float musicFadeSpeed = 1f;

        public Transform Listener { get; set; }

        void Awake()
        {
            Instance = this;
            mixer = Resources.Load<AudioMixer>("Audio/RiftlineMixer");
            if (mixer != null)
            {
                sfxGroup = FindGroup("SFX");
                musicGroup = FindGroup("Music");
                uiGroup = FindGroup("UI");
            }
            for (int i = 0; i < Pool3DSize; i++)
            {
                var src = CreateSource("SFX3D_" + i, sfxGroup, true);
                pool3D.Add(src);
                lowpass3D.Add(src.gameObject.AddComponent<AudioLowPassFilter>());
            }
            for (int i = 0; i < Pool2DSize; i++)
            {
                var ui = CreateSource("SFX2D_" + i, uiGroup, false);
                ui.ignoreListenerPause = true;
                pool2D.Add(ui);
            }
            for (int i = 0; i < LoopPoolSize; i++)
            {
                var src = CreateSource("Loop_" + i, sfxGroup, true);
                src.loop = true;
                loopPool.Add(src);
            }
            musicA = CreateSource("MusicA", musicGroup, false);
            musicB = CreateSource("MusicB", musicGroup, false);
            ambience = CreateSource("Ambience", sfxGroup, false);
            musicA.loop = musicB.loop = ambience.loop = true;
            musicA.ignoreListenerPause = musicB.ignoreListenerPause = true;
            SaveSystem.SettingsChanged += ApplyVolumes;
            ApplyVolumes();
        }

        void OnDestroy()
        {
            SaveSystem.SettingsChanged -= ApplyVolumes;
            if (Instance == this) Instance = null;
        }

        AudioMixerGroup FindGroup(string name)
        {
            var groups = mixer.FindMatchingGroups(name);
            return groups != null && groups.Length > 0 ? groups[0] : null;
        }

        AudioSource CreateSource(string name, AudioMixerGroup group, bool spatial)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            var src = go.AddComponent<AudioSource>();
            src.playOnAwake = false;
            src.outputAudioMixerGroup = group;
            src.spatialBlend = spatial ? 1f : 0f;
            src.dopplerLevel = 0f;
            src.rolloffMode = AudioRolloffMode.Custom;
            return src;
        }

        float Category(AudioMixerGroup group)
        {
            if (mixer != null) return 1f;
            var s = SaveSystem.Settings;
            if (group == musicGroup) return s.musicVolume;
            if (group == uiGroup) return s.uiVolume;
            return s.sfxVolume;
        }

        public void ApplyVolumes()
        {
            var s = SaveSystem.Settings;
            float master = s.muted ? 0f : s.masterVolume;
            if (mixer != null)
            {
                AudioListener.volume = 1f;
                mixer.SetFloat("MasterVolume", ToDb(master));
                mixer.SetFloat("SfxVolume", ToDb(s.sfxVolume));
                mixer.SetFloat("MusicVolume", ToDb(s.musicVolume));
                mixer.SetFloat("UiVolume", ToDb(s.uiVolume));
            }
            else
            {
                AudioListener.volume = master;
            }
            musicTargetVolume = 0.8f * (mixer != null ? 1f : s.musicVolume);
        }

        static float ToDb(float v) => v <= 0.0001f ? -80f : Mathf.Log10(v) * 20f;

        /// <summary>Quick mute toggle (menus). Returns the new muted state.</summary>
        public bool ToggleMute()
        {
            var s = SaveSystem.Settings;
            s.muted = !s.muted;
            SaveSystem.SaveSettings();
            return s.muted;
        }

        AnimationCurve Rolloff(float minDist, float maxDist)
        {
            int key = Mathf.RoundToInt(minDist * 10f) * 10000 + Mathf.RoundToInt(maxDist);
            if (rolloffCurves.TryGetValue(key, out var c)) return c;
            // 1/r falloff past minDist that reaches exactly zero at maxDist
            float r = Mathf.Clamp(minDist / maxDist, 0.001f, 0.9f);
            var keys = new List<Keyframe> { new Keyframe(0f, 1f), new Keyframe(r, 1f) };
            for (float x = r * 2f; x < 1f; x *= 2f)
            {
                float fade = 1f - Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(0.6f, 1f, x));
                keys.Add(new Keyframe(x, r / x * fade));
            }
            keys.Add(new Keyframe(1f, 0f));
            c = new AnimationCurve(keys.ToArray());
            for (int i = 0; i < c.length; i++) c.SmoothTangents(i, 0f);
            rolloffCurves[key] = c;
            return c;
        }

        Vector3 ListenerPos => Listener != null ? Listener.position : (Camera.main != null ? Camera.main.transform.position : Vector3.zero);

        AudioSource Next3D(out AudioLowPassFilter lp)
        {
            for (int n = 0; n < Pool3DSize; n++)
            {
                int i = (next3D + n) % Pool3DSize;
                if (!pool3D[i].isPlaying)
                {
                    next3D = (i + 1) % Pool3DSize;
                    lp = lowpass3D[i];
                    return pool3D[i];
                }
            }
            int k = next3D;
            next3D = (next3D + 1) % Pool3DSize;
            lp = lowpass3D[k];
            return pool3D[k];
        }

        /// <summary>Positional one-shot. Returns the source (null if the clip is missing).</summary>
        public AudioSource Play3D(string clipName, Vector3 pos, float volume = 1f, float pitchVariance = 0.05f,
            float minDist = 2f, float maxDist = 50f, float pitch = 1f)
        {
            var clip = AssetLibrary.Clip(clipName);
            if (clip == null) return null;
            var src = Next3D(out var lp);
            src.transform.position = pos;
            src.clip = clip;
            src.pitch = pitch * (1f + Random.Range(-pitchVariance, pitchVariance));
            src.maxDistance = maxDist;
            src.minDistance = minDist;
            src.SetCustomCurve(AudioSourceCurveType.CustomRolloff, Rolloff(minDist, maxDist));
            float occ = 1f;
            Vector3 lpos = ListenerPos;
            if ((lpos - pos).sqrMagnitude > 4f && Physics.Linecast(lpos, pos, GameLayers.SolidMask, QueryTriggerInteraction.Ignore))
            {
                occ = 0.6f;
                lp.cutoffFrequency = 1400f;
            }
            else
            {
                lp.cutoffFrequency = 22000f;
            }
            src.volume = volume * occ * Category(sfxGroup);
            src.Play();
            return src;
        }

        /// <summary>Non-positional SFX (own gunshots, hit feedback) routed through SFX.</summary>
        public void PlayLocal(string clipName, float volume = 1f, float pitchVariance = 0.03f, float pitch = 1f)
        {
            PlayFlat(clipName, volume, pitch * (1f + Random.Range(-pitchVariance, pitchVariance)), sfxGroup);
        }

        public void PlayUI(string clipName, float volume = 1f, float pitch = 1f)
        {
            PlayFlat(clipName, volume, pitch, uiGroup);
        }

        void PlayFlat(string clipName, float volume, float pitch, AudioMixerGroup group)
        {
            var clip = AssetLibrary.Clip(clipName);
            if (clip == null) return;
            var src = pool2D[next2D];
            next2D = (next2D + 1) % Pool2DSize;
            src.outputAudioMixerGroup = group;
            src.pitch = pitch;
            src.PlayOneShot(clip, volume * Category(group));
        }

        public AudioLoop PlayLoop(string clipName, Vector3 pos, float volume = 1f, float minDist = 2f, float maxDist = 30f,
            bool spatial = true)
        {
            var clip = AssetLibrary.Clip(clipName);
            if (clip == null) return null;
            AudioSource src = null;
            foreach (var s in loopPool)
                if (!s.isPlaying) { src = s; break; }
            if (src == null) return null;
            src.transform.position = pos;
            src.clip = clip;
            src.pitch = 1f;
            src.spatialBlend = spatial ? 1f : 0f;
            src.minDistance = minDist;
            src.maxDistance = maxDist;
            src.SetCustomCurve(AudioSourceCurveType.CustomRolloff, Rolloff(minDist, maxDist));
            float v = volume * Category(sfxGroup);
            src.volume = v;
            src.time = Random.Range(0f, clip.length * 0.5f);
            src.Play();
            var loop = new AudioLoop(src, v);
            activeLoops.Add(loop);
            return loop;
        }

        public void StopAllLoops()
        {
            foreach (var l in activeLoops) l.Stop(0.1f);
        }

        public void PlayMusic(string clipName, float fadeTime = 1.5f)
        {
            var clip = AssetLibrary.Clip(clipName);
            if (clip == null) return;
            var current = musicAActive ? musicA : musicB;
            if (current.isPlaying && current.clip == clip) return;
            musicAActive = !musicAActive;
            var incoming = musicAActive ? musicA : musicB;
            incoming.clip = clip;
            incoming.volume = 0f;
            incoming.Play();
            musicFade = 0f;
            musicFadeSpeed = 1f / Mathf.Max(0.01f, fadeTime);
        }

        public void PlayAmbience(string clipName, float volume = 0.35f)
        {
            var clip = AssetLibrary.Clip(clipName);
            if (clip == null) return;
            ambience.clip = clip;
            ambience.volume = volume * Category(sfxGroup);
            ambience.Play();
        }

        void Update()
        {
            float dt = Time.unscaledDeltaTime;
            musicFade = Mathf.MoveTowards(musicFade, 1f, musicFadeSpeed * dt);
            var incoming = musicAActive ? musicA : musicB;
            var outgoing = musicAActive ? musicB : musicA;
            if (incoming.clip != null) incoming.volume = musicTargetVolume * musicFade;
            outgoing.volume = musicTargetVolume * (1f - musicFade) * (outgoing.isPlaying ? 1f : 0f);
            if (musicFade >= 1f && outgoing.isPlaying) outgoing.Stop();

            for (int i = activeLoops.Count - 1; i >= 0; i--)
                if (!activeLoops[i].Tick(dt))
                    activeLoops.RemoveAt(i);
        }
    }
}
