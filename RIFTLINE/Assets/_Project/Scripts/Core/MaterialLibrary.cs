using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Riftline
{
    /// <summary>
    /// URP materials by name. Definitions come from the Blender pipeline (Data/materials_*.json); pre-built assets in
    /// Resources/Materials (made by the editor setup, guaranteeing shader variants in builds) take priority.
    /// </summary>
    public static class MaterialLibrary
    {
        public const string LitShader = "Universal Render Pipeline/Lit";
        public const string ParticleShader = "Riftline/Particle";

        static readonly Dictionary<string, Material> cache = new Dictionary<string, Material>();
        static Dictionary<string, JsonNode> defs;
        static Material teamAlly, teamEnemy;

        public static IEnumerable<JsonNode> Definitions
        {
            get
            {
                EnsureDefs();
                return defs.Values;
            }
        }

        static void EnsureDefs()
        {
            if (defs != null) return;
            defs = new Dictionary<string, JsonNode>();
            foreach (var ta in Resources.LoadAll<TextAsset>("Data"))
            {
                if (!ta.name.StartsWith("materials_")) continue;
                var root = JsonNode.Parse(ta.text);
                foreach (var m in root["materials"].Items)
                {
                    string n = m["name"].AsString();
                    if (!string.IsNullOrEmpty(n)) defs[n] = m;
                }
            }
        }

        static string Clean(string n)
        {
            int i = n.IndexOf(" (Instance)");
            if (i >= 0) n = n.Substring(0, i);
            int dot = n.IndexOf('.');
            return dot > 0 && n.Length - dot == 4 ? n.Substring(0, dot) : n;
        }

        public static Material Get(string name)
        {
            name = Clean(name);
            if (cache.TryGetValue(name, out var m) && m != null) return m;
            m = Resources.Load<Material>("Materials/" + name);
            if (m == null)
            {
                EnsureDefs();
                if (defs.TryGetValue(name, out var d)) m = FromDefinition(d);
            }
            if (m != null) cache[name] = m;
            return m;
        }

        /// <summary>Swap imported FBX materials for library ones; team-coloured glow for agents.</summary>
        public static void Resolve(Renderer r, bool ally)
        {
            var mats = r.sharedMaterials;
            bool changed = false;
            for (int i = 0; i < mats.Length; i++)
            {
                if (mats[i] == null) continue;
                string n = Clean(mats[i].name);
                Material rep = n == "M_TeamGlow" ? TeamGlow(ally) : Get(n);
                if (rep != null && rep != mats[i])
                {
                    mats[i] = rep;
                    changed = true;
                }
            }
            if (changed) r.sharedMaterials = mats;
        }

        public static Material TeamGlow(bool ally)
        {
            if (ally && teamAlly != null) return teamAlly;
            if (!ally && teamEnemy != null) return teamEnemy;
            var m = Emissive(ally ? "TeamGlow_Ally" : "TeamGlow_Enemy", ally ? UITheme.Ally : UITheme.Enemy, 5f);
            if (ally) teamAlly = m; else teamEnemy = m;
            return m;
        }

        public static Shader FindLit()
        {
            var s = Shader.Find(LitShader);
            return s != null ? s : Shader.Find("Standard");
        }

        public static Material Lit(string name, Color color, float metallic, float smoothness)
        {
            if (cache.TryGetValue(name, out var m) && m != null) return m;
            m = new Material(FindLit()) { name = name };
            m.SetColor("_BaseColor", color);
            m.SetColor("_Color", color);
            m.SetFloat("_Metallic", metallic);
            m.SetFloat("_Smoothness", smoothness);
            cache[name] = m;
            return m;
        }

        public static Material Emissive(string name, Color color, float intensity)
        {
            if (cache.TryGetValue(name, out var m) && m != null) return m;
            m = Lit(name, color * 0.4f, 0f, 0.6f);
            SetEmission(m, color, intensity);
            return m;
        }

        public static void SetEmission(Material m, Color color, float intensity)
        {
            m.EnableKeyword("_EMISSION");
            m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
            // pass gamma so Unity's gamma->linear upload yields exactly color.linear * intensity
            m.SetColor("_EmissionColor", (color.linear * intensity).gamma);
        }

        /// <summary>Build a URP/Lit material from a Blender pipeline definition (also used by the editor setup to bake assets).</summary>
        public static Material FromDefinition(JsonNode d)
        {
            string name = d["name"].AsString();
            var color = d["color"].AsColor(Color.gray);
            var m = new Material(FindLit()) { name = name };
            m.SetColor("_BaseColor", color);
            m.SetFloat("_Metallic", d["metallic"].AsFloat());
            m.SetFloat("_Smoothness", d["smoothness"].AsFloat(0.5f));
            Vector2 tiling = d["tiling"].IsArray ? d["tiling"].AsVector2() : Vector2.one;
            string albedo = d["albedo"].AsString();
            if (!string.IsNullOrEmpty(albedo))
            {
                var tex = AssetLibrary.Texture(albedo);
                if (tex != null)
                {
                    m.SetTexture("_BaseMap", tex);
                    m.SetTextureScale("_BaseMap", tiling);
                }
            }
            string normal = d["normal"].AsString();
            if (!string.IsNullOrEmpty(normal))
            {
                var tex = AssetLibrary.Texture(normal);
                if (tex != null)
                {
                    m.SetTexture("_BumpMap", tex);
                    m.SetFloat("_BumpScale", d["normalStrength"].AsFloat(1f));
                    m.EnableKeyword("_NORMALMAP");
                }
            }
            if (!d["emission"].IsNull && d["emissionIntensity"].AsFloat() > 0f)
                SetEmission(m, d["emission"].AsColor(Color.white), d["emissionIntensity"].AsFloat());
            if (d["transparent"].AsBool())
                MakeTransparent(m, color.a);
            if (d["doubleSided"].AsBool())
                m.SetFloat("_Cull", (float)CullMode.Off);
            return m;
        }

        public static void MakeTransparent(Material m, float alpha)
        {
            var c = m.GetColor("_BaseColor");
            c.a = alpha;
            m.SetColor("_BaseColor", c);
            m.SetFloat("_Surface", 1f);
            m.SetFloat("_Blend", 0f);
            m.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha);
            m.SetFloat("_DstBlend", (float)BlendMode.OneMinusSrcAlpha);
            m.SetFloat("_SrcBlendAlpha", (float)BlendMode.One);
            m.SetFloat("_DstBlendAlpha", (float)BlendMode.OneMinusSrcAlpha);
            m.SetFloat("_ZWrite", 0f);
            m.SetOverrideTag("RenderType", "Transparent");
            m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");
            m.renderQueue = (int)RenderQueue.Transparent;
        }

        /// <summary>Unlit particle/FX material using the bundled Riftline/Particle shader.</summary>
        public static Material Particle(string key, Texture tex, bool additive, Color tint)
        {
            string id = key + (additive ? "_add" : "_alpha");
            if (cache.TryGetValue(id, out var m) && m != null) return m;
            var shader = Shader.Find(ParticleShader);
            if (shader == null) shader = Shader.Find("Universal Render Pipeline/Particles/Unlit");
            m = new Material(shader) { name = id };
            m.mainTexture = tex;
            m.SetColor("_Color", tint);
            m.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha);
            m.SetFloat("_DstBlend", additive ? (float)BlendMode.One : (float)BlendMode.OneMinusSrcAlpha);
            m.SetFloat("_ZWrite", 0f);
            m.renderQueue = (int)RenderQueue.Transparent + (additive ? 10 : 0);
            cache[id] = m;
            return m;
        }
    }
}
