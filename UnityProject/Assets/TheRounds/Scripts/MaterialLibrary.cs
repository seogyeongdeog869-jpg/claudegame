using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace TheRounds
{
    public enum MatId
    {
        Wall, WallBlood, Floor, Ceiling, LockerDoor, LockerBody, Metal, Fabric, Paper, Decal,
        MonsterSkin, MonsterCloth, MonsterMouth, MonsterTeeth, MonsterEye, Lamp, Emissive, PickupGlow, Battery
    }

    public enum MatKind { Opaque, Cutout, Emissive }

    /// <summary>Static description of one material. Shared by the runtime and the editor Setup step.</summary>
    public struct MatDef
    {
        public MatId Id;
        public MatKind Kind;
        public Color Albedo;
        public Color Emission;
        public float Smoothness;
        public float Metallic;

        public string AssetName => Id.ToString();

        public MatDef(MatId id, MatKind kind, Color albedo, Color emission, float smoothness, float metallic)
        {
            Id = id; Kind = kind; Albedo = albedo; Emission = emission; Smoothness = smoothness; Metallic = metallic;
        }
    }

    /// <summary>
    /// Material factory that works in both the Built-in pipeline (Standard) and URP (Universal Render Pipeline/Lit, Unlit).
    /// Player builds strip shaders that are only referenced through Shader.Find, so the editor Setup step saves one
    /// material asset per definition under Resources/Materials with the right keywords; at runtime those assets are
    /// loaded, cloned and given their procedural textures. If no asset exists (e.g. pressing Play before Setup in the
    /// Editor) the material is created from Shader.Find instead.
    /// </summary>
    public static class MaterialLibrary
    {
        public const string ResourceFolder = "Materials";

        static Color C(int r, int g, int b) { return new Color(r / 255f, g / 255f, b / 255f, 1f); }

        public static readonly MatDef[] Definitions =
        {
            new MatDef(MatId.Wall,         MatKind.Opaque,   Color.white, Color.black, 0.12f, 0f),
            new MatDef(MatId.WallBlood,    MatKind.Opaque,   Color.white, Color.black, 0.2f,  0f),
            new MatDef(MatId.Floor,        MatKind.Opaque,   Color.white, Color.black, 0.38f, 0f),
            new MatDef(MatId.Ceiling,      MatKind.Opaque,   Color.white, Color.black, 0.05f, 0f),
            new MatDef(MatId.LockerDoor,   MatKind.Opaque,   Color.white, Color.black, 0.35f, 0.15f),
            new MatDef(MatId.LockerBody,   MatKind.Opaque,   Color.white, Color.black, 0.3f,  0.15f),
            new MatDef(MatId.Metal,        MatKind.Opaque,   Color.white, Color.black, 0.45f, 0.2f),
            new MatDef(MatId.Fabric,       MatKind.Opaque,   Color.white, Color.black, 0.05f, 0f),
            new MatDef(MatId.Paper,        MatKind.Opaque,   Color.white, Color.black, 0.05f, 0f),
            new MatDef(MatId.Decal,        MatKind.Cutout,   Color.white, Color.black, 0.45f, 0f),
            new MatDef(MatId.MonsterSkin,  MatKind.Opaque,   Color.white, Color.black, 0.42f, 0f),
            new MatDef(MatId.MonsterCloth, MatKind.Cutout,   Color.white, Color.black, 0.1f,  0f),
            new MatDef(MatId.MonsterMouth, MatKind.Opaque,   C(30, 4, 6), Color.black, 0.7f,  0f),
            new MatDef(MatId.MonsterTeeth, MatKind.Opaque,   C(196, 186, 150), Color.black, 0.5f, 0f),
            new MatDef(MatId.MonsterEye,   MatKind.Emissive, C(255, 240, 200), C(255, 236, 190), 0f, 0f),
            new MatDef(MatId.Lamp,         MatKind.Emissive, C(214, 236, 214), C(200, 240, 205), 0f, 0f),
            new MatDef(MatId.Emissive,     MatKind.Emissive, C(255, 40, 30), C(255, 40, 30), 0f, 0f),
            new MatDef(MatId.PickupGlow,   MatKind.Emissive, C(255, 160, 60), C(255, 150, 50), 0f, 0f),
            new MatDef(MatId.Battery,      MatKind.Opaque,   Color.white, Color.black, 0.4f, 0f),
        };

        static readonly Dictionary<MatId, Material> cache = new Dictionary<MatId, Material>();

        public static bool IsURP => GraphicsSettings.currentRenderPipeline != null;

        public static MatDef Def(MatId id)
        {
            foreach (var d in Definitions) if (d.Id == id) return d;
            return Definitions[0];
        }

        /// <summary>Shader for a material kind in the active pipeline (may be null if missing).</summary>
        public static Shader FindShader(MatKind kind)
        {
            Shader s;
            if (IsURP)
            {
                s = kind == MatKind.Emissive ? Shader.Find("Universal Render Pipeline/Unlit") : Shader.Find("Universal Render Pipeline/Lit");
                if (s == null) s = Shader.Find("Universal Render Pipeline/Simple Lit");
            }
            else
            {
                s = Shader.Find("Standard");
            }
            if (s == null) s = Shader.Find("Legacy Shaders/Diffuse");
            if (s == null) s = Shader.Find("Unlit/Texture");
            return s;
        }

        static bool ShaderMatchesPipeline(Shader s)
        {
            if (s == null || !s.isSupported) return false;
            bool urpShader = s.name.StartsWith("Universal Render Pipeline");
            return urpShader == IsURP;
        }

        /// <summary>Create a fresh, fully configured material for a definition (no textures).</summary>
        public static Material CreateFresh(MatDef def)
        {
            var shader = FindShader(def.Kind);
            if (shader == null) return null;
            var m = new Material(shader) { name = "Rounds_" + def.AssetName };
            Configure(m, def);
            return m;
        }

        /// <summary>Apply colours, keywords and render state for the active pipeline.</summary>
        public static void Configure(Material m, MatDef def)
        {
            bool urp = m.shader != null && m.shader.name.StartsWith("Universal Render Pipeline");
            Color albedo = def.Kind == MatKind.Emissive ? def.Emission : def.Albedo;

            SetColor(m, "_Color", albedo);
            SetColor(m, "_BaseColor", albedo);
            SetFloat(m, "_Glossiness", def.Smoothness);
            SetFloat(m, "_Smoothness", def.Smoothness);
            SetFloat(m, "_Metallic", def.Metallic);

            // No reflection probes in this level: environment reflections would make dark surfaces glow grey.
            SetFloat(m, "_GlossyReflections", 0f);
            SetFloat(m, "_EnvironmentReflections", 0f);
            m.EnableKeyword("_GLOSSYREFLECTIONS_OFF");
            m.EnableKeyword("_ENVIRONMENTREFLECTIONS_OFF");

            if (def.Kind == MatKind.Emissive)
            {
                SetColor(m, "_EmissionColor", def.Emission);
                m.EnableKeyword("_EMISSION");
                m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None;
                if (!urp) SetColor(m, "_Color", def.Emission * 0.25f + new Color(0, 0, 0, 1));
            }
            else
            {
                SetColor(m, "_EmissionColor", Color.black);
                m.DisableKeyword("_EMISSION");
            }

            if (def.Kind == MatKind.Cutout)
            {
                SetFloat(m, "_Cutoff", 0.5f);
                if (urp)
                {
                    SetFloat(m, "_Surface", 0f);
                    SetFloat(m, "_AlphaClip", 1f);
                    m.EnableKeyword("_ALPHATEST_ON");
                }
                else
                {
                    SetFloat(m, "_Mode", 1f);
                    SetFloat(m, "_SrcBlend", (float)BlendMode.One);
                    SetFloat(m, "_DstBlend", (float)BlendMode.Zero);
                    SetFloat(m, "_ZWrite", 1f);
                    m.EnableKeyword("_ALPHATEST_ON");
                    m.DisableKeyword("_ALPHABLEND_ON");
                    m.DisableKeyword("_ALPHAPREMULTIPLY_ON");
                }
                m.SetOverrideTag("RenderType", "TransparentCutout");
                m.renderQueue = (int)RenderQueue.AlphaTest;
            }
            else
            {
                m.DisableKeyword("_ALPHATEST_ON");
                m.SetOverrideTag("RenderType", "Opaque");
                m.renderQueue = -1;
            }
        }

        static void SetColor(Material m, string prop, Color c) { if (m.HasProperty(prop)) m.SetColor(prop, c); }
        static void SetFloat(Material m, string prop, float f) { if (m.HasProperty(prop)) m.SetFloat(prop, f); }

        public static void SetTexture(Material m, Texture t)
        {
            if (m.HasProperty("_MainTex")) m.SetTexture("_MainTex", t);
            if (m.HasProperty("_BaseMap")) m.SetTexture("_BaseMap", t);
        }

        static Texture TextureFor(MatId id)
        {
            switch (id)
            {
                case MatId.Wall: return ProcTextures.WallAtlas;
                case MatId.WallBlood: return ProcTextures.WallBlood;
                case MatId.Floor: return ProcTextures.Floor;
                case MatId.Ceiling: return ProcTextures.Ceiling;
                case MatId.LockerDoor: return ProcTextures.LockerDoor;
                case MatId.LockerBody: return ProcTextures.LockerBody;
                case MatId.Metal: return ProcTextures.Metal;
                case MatId.Fabric: return ProcTextures.Fabric;
                case MatId.Paper: return ProcTextures.Paper;
                case MatId.Decal: return ProcTextures.Decals;
                case MatId.MonsterSkin: return ProcTextures.Skin;
                case MatId.MonsterCloth: return ProcTextures.Cloth;
                case MatId.Battery: return ProcTextures.Battery;
                default: return null;
            }
        }

        /// <summary>Runtime material (cached for the session) with its procedural texture applied.</summary>
        public static Material Get(MatId id)
        {
            Material m;
            if (cache.TryGetValue(id, out m) && m != null) return m;

            var def = Def(id);
            var asset = Resources.Load<Material>(ResourceFolder + "/" + def.AssetName);
            if (asset != null && ShaderMatchesPipeline(asset.shader))
            {
                m = new Material(asset) { name = "Rounds_" + def.AssetName };
            }
            else
            {
                m = CreateFresh(def);
                if (m == null && asset != null) m = new Material(asset);
                if (asset == null)
                    Debug.LogWarning("[TheRounds] Material asset '" + def.AssetName + "' missing - run 'The Rounds/1. Setup Scene'. Using Shader.Find fallback.");
                else if (m != null && !ShaderMatchesPipeline(asset.shader))
                    Debug.LogWarning("[TheRounds] Material '" + def.AssetName + "' was made for another render pipeline - re-run 'The Rounds/1. Setup Scene'.");
            }
            if (m == null)
            {
                Debug.LogError("[TheRounds] No usable shader found for " + def.AssetName);
                m = new Material(Shader.Find("Hidden/InternalErrorShader"));
            }

            var tex = TextureFor(id);
            if (tex != null) SetTexture(m, tex);
            cache[id] = m;
            return m;
        }

        /// <summary>Set albedo+emission colour on a renderer without breaking batching of the shared material.</summary>
        public static void SetEmission(Renderer r, MaterialPropertyBlock mpb, Color emission)
        {
            r.GetPropertyBlock(mpb);
            mpb.SetColor("_EmissionColor", emission);
            if (IsURP) mpb.SetColor("_BaseColor", emission);
            else mpb.SetColor("_Color", emission * 0.25f + new Color(0, 0, 0, 1));
            r.SetPropertyBlock(mpb);
        }
    }
}
