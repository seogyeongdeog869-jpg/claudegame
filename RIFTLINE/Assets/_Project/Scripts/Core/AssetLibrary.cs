using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Cached Resources loading. Missing assets log one warning and return null (callers degrade gracefully).</summary>
    public static class AssetLibrary
    {
        static readonly Dictionary<string, Object> cache = new Dictionary<string, Object>();
        static readonly HashSet<string> missing = new HashSet<string>();

        public static T Load<T>(string path) where T : Object
        {
            string key = typeof(T).Name + ":" + path;
            if (cache.TryGetValue(key, out var cached) && cached != null)
                return (T)cached;
            if (missing.Contains(key))
                return null;
            var asset = Resources.Load<T>(path);
            if (asset == null)
            {
                missing.Add(key);
                Debug.LogWarning($"[RIFTLINE] Missing resource ({typeof(T).Name}): Resources/{path}");
                return null;
            }
            cache[key] = asset;
            return asset;
        }

        public static GameObject Model(string path) => Load<GameObject>("Models/" + path);
        public static Texture2D Texture(string name) => Load<Texture2D>("Textures/" + name);
        public static Font Font(string name) => Load<Font>("Fonts/" + name);

        public static AudioClip Clip(string name)
        {
            string key = "clip:" + name;
            if (cache.TryGetValue(key, out var c) && c != null) return (AudioClip)c;
            if (missing.Contains(key)) return null;
            var clip = Resources.Load<AudioClip>("Audio/SFX/" + name) ?? Resources.Load<AudioClip>("Audio/Music/" + name);
            if (clip == null)
            {
                missing.Add(key);
                Debug.LogWarning($"[RIFTLINE] Missing audio clip: {name}");
                return null;
            }
            cache[key] = clip;
            return clip;
        }

        /// <summary>UI image as Sprite. Works whether the texture was imported as Sprite or Default.</summary>
        public static Sprite Sprite(string name)
        {
            string key = "sprite:" + name;
            if (cache.TryGetValue(key, out var c) && c != null) return (Sprite)c;
            if (missing.Contains(key)) return null;
            var sprite = Resources.Load<Sprite>("UI/" + name);
            if (sprite == null)
            {
                var tex = Resources.Load<Texture2D>("UI/" + name);
                if (tex != null)
                    sprite = UnityEngine.Sprite.Create(tex, new Rect(0, 0, tex.width, tex.height), new Vector2(0.5f, 0.5f), 100f);
            }
            if (sprite == null)
            {
                missing.Add(key);
                Debug.LogWarning($"[RIFTLINE] Missing UI image: Resources/UI/{name}");
                return null;
            }
            cache[key] = sprite;
            return sprite;
        }

        public static JsonNode Json(string name)
        {
            var text = Load<TextAsset>("Data/" + name);
            return text != null ? JsonNode.Parse(text.text) : default;
        }
    }
}
