using System;
using System.IO;
using UnityEngine;

namespace Riftline
{
    /// <summary>JSON persistence in Application.persistentDataPath (settings + records).</summary>
    public static class SaveSystem
    {
        public static SettingsData Settings { get; private set; } = new SettingsData();
        public static RecordsData Records { get; private set; } = new RecordsData();

        public static event Action SettingsChanged;

        static string SettingsPath => Path.Combine(Application.persistentDataPath, "settings.json");
        static string RecordsPath => Path.Combine(Application.persistentDataPath, "records.json");

        public static void Load()
        {
            Settings = Read<SettingsData>(SettingsPath) ?? new SettingsData();
            Records = Read<RecordsData>(RecordsPath) ?? new RecordsData();
        }

        public static void SaveSettings()
        {
            Write(SettingsPath, Settings);
            SettingsChanged?.Invoke();
        }

        public static void SaveRecords() => Write(RecordsPath, Records);

        static T Read<T>(string path) where T : class
        {
            try
            {
                return File.Exists(path) ? JsonUtility.FromJson<T>(File.ReadAllText(path)) : null;
            }
            catch (Exception e)
            {
                Debug.LogWarning($"[RIFTLINE] Could not read {path}: {e.Message}. Using defaults.");
                return null;
            }
        }

        static void Write(string path, object data)
        {
            try
            {
                File.WriteAllText(path, JsonUtility.ToJson(data, true));
            }
            catch (Exception e)
            {
                Debug.LogWarning($"[RIFTLINE] Could not write {path}: {e.Message}");
            }
        }
    }
}
