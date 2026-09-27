using System;

namespace Riftline
{
    [Serializable]
    public class SettingsData
    {
        // Valorant-style sensitivity: degrees per mouse count = sensitivity * 0.07
        public float sensitivity = 0.4f;
        public float scopedSensitivity = 1f;
        public float touchSensitivity = 1f;
        public bool invertY;

        public bool muted;
        public float masterVolume = 0.9f;
        public float sfxVolume = 1f;
        public float musicVolume = 0.5f;
        public float uiVolume = 0.9f;

        public int quality = 2;
        public bool showFps;
        public bool damageNumbers = true;
        public bool hitStop = true;
        public float screenShake = 1f;
        public int touchMode; // 0 auto, 1 always on, 2 off

        public string crosshairColor = "#2BFFB0";
        public float crosshairThickness = 2f;
        public float crosshairLength = 6f;
        public float crosshairGap = 3f;
        public bool crosshairDot;
        public bool crosshairOutline = true;
        public bool crosshairDynamic = true;
    }
}
