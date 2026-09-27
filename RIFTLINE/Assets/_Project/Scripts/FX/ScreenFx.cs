using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Riftline
{
    /// <summary>
    /// Global post-processing (ACES, bloom, vignette, grading) plus gameplay pulses: damage (red vignette + chromatic
    /// aberration), kill confirm (bloom kick), flash blindness (exposure) and headshot-kill hit-stop.
    /// </summary>
    public class ScreenFx : MonoBehaviour
    {
        public static ScreenFx Instance { get; private set; }

        Bloom bloom;
        Vignette vignette;
        ChromaticAberration chroma;
        ColorAdjustments grading;
        float damagePulse, killPulse, hitStopTimer;
        const float BaseBloom = 0.55f;
        const float BaseVignette = 0.22f;

        public static ScreenFx Create()
        {
            var go = new GameObject("ScreenFx");
            var fx = go.AddComponent<ScreenFx>();
            var profile = ScriptableObject.CreateInstance<VolumeProfile>();
            profile.Add<Tonemapping>(true).mode.value = TonemappingMode.ACES;
            fx.bloom = profile.Add<Bloom>(true);
            fx.bloom.threshold.value = 1.05f;
            fx.bloom.intensity.value = BaseBloom;
            fx.bloom.scatter.value = 0.68f;
            fx.bloom.tint.value = Color.white;
            fx.bloom.highQualityFiltering.value = true;
            fx.vignette = profile.Add<Vignette>(true);
            fx.vignette.intensity.value = BaseVignette;
            fx.vignette.smoothness.value = 0.45f;
            fx.vignette.color.value = Color.black;
            fx.chroma = profile.Add<ChromaticAberration>(true);
            fx.chroma.intensity.value = 0.02f;
            fx.grading = profile.Add<ColorAdjustments>(true);
            fx.grading.postExposure.value = 0.1f;
            fx.grading.contrast.value = 12f;
            fx.grading.saturation.value = 8f;
            fx.grading.colorFilter.value = Color.white;
            var wb = profile.Add<WhiteBalance>(true);
            wb.temperature.value = 6f;
            var grain = profile.Add<FilmGrain>(true);
            grain.type.value = FilmGrainLookup.Thin1;
            grain.intensity.value = 0.12f;
            var vol = go.AddComponent<Volume>();
            vol.isGlobal = true;
            vol.priority = 10f;
            vol.sharedProfile = profile;
            Instance = fx;
            MatchEvents.Damaged += fx.OnDamaged;
            MatchEvents.Killed += fx.OnKilled;
            return fx;
        }

        void OnDestroy()
        {
            MatchEvents.Damaged -= OnDamaged;
            MatchEvents.Killed -= OnKilled;
            if (Instance == this) Instance = null;
            Time.timeScale = 1f;
        }

        void OnDamaged(Combatant victim, DamageInfo info, float dealt)
        {
            var local = Match.Current != null ? Match.Current.LocalPlayer : null;
            if (local == null) return;
            if (victim == local)
            {
                damagePulse = Mathf.Min(1f, damagePulse + dealt / 60f + 0.2f);
                CameraShake.Add(Mathf.Clamp(dealt / 120f, 0.08f, 0.45f));
                PlayerView.Instance?.HitPunch(Mathf.Clamp(dealt / 25f, 0.5f, 3f));
                AudioManager.Instance?.PlayLocal("pl_hurt_" + Random.Range(1, 3), 0.7f, 0.05f);
            }
        }

        void OnKilled(Combatant victim, DamageInfo info, Combatant[] assists)
        {
            var local = Match.Current != null ? Match.Current.LocalPlayer : null;
            if (local == null || info.Attacker != local || victim == local) return;
            killPulse = 1f;
            if (info.Zone == HitZone.Head && info.Kind == DamageKind.Bullet && SaveSystem.Settings.hitStop)
                hitStopTimer = 0.06f;
        }

        void Update()
        {
            float dt = Time.unscaledDeltaTime;
            if (hitStopTimer > 0f)
            {
                hitStopTimer -= dt;
                Time.timeScale = hitStopTimer > 0f ? 0.2f : 1f;
            }
            damagePulse = Mathf.MoveTowards(damagePulse, 0f, dt * 1.6f);
            killPulse = Mathf.MoveTowards(killPulse, 0f, dt * 3.5f);
            var local = Match.Current != null ? Match.Current.LocalPlayer : null;
            float lowHealth = local != null && local.Alive && local.Health < 35f ? (1f - local.Health / 35f) * (0.6f + 0.4f * Mathf.Sin(Time.unscaledTime * 6f)) : 0f;
            float blind = local != null && local.Alive ? local.Blindness : 0f;
            float near = local != null && local.Alive && local.Nearsighted ? 1f : 0f;

            float red = Mathf.Max(damagePulse, lowHealth * 0.6f);
            vignette.intensity.value = Mathf.Clamp01(BaseVignette + red * 0.3f + near * 0.45f);
            vignette.color.value = Color.Lerp(Color.black, new Color(0.55f, 0.02f, 0.05f), Mathf.Clamp01(red * 1.5f) * (1f - near));
            chroma.intensity.value = 0.02f + damagePulse * 0.55f + killPulse * 0.15f;
            bloom.intensity.value = BaseBloom + killPulse * 0.9f + blind * 6f;
            grading.postExposure.value = 0.1f + blind * 3.5f - near * 1.2f;
            grading.saturation.value = 8f - lowHealth * 40f - near * 60f + killPulse * 15f;
        }
    }
}
