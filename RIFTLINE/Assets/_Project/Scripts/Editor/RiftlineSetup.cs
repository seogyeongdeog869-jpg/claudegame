using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;

namespace Riftline.EditorTools
{
    /// <summary>
    /// One-click project setup (runs automatically the first time the project is opened):
    /// layers, URP pipeline, color space, TextMeshPro essentials, material assets, Boot/Game scenes and build list.
    /// Every step is idempotent and can be re-run from the RIFTLINE menu.
    /// </summary>
    [InitializeOnLoad]
    public static class RiftlineSetup
    {
        const string SettingsDir = "Assets/_Project/Settings";
        const string ScenesDir = "Assets/_Project/Scenes";
        const string MaterialsDir = "Assets/_Project/Art/Resources/Materials";
        const string MapModel = "Assets/_Project/Art/Resources/Models/Map/Map_Hanseong.fbx";
        const string Marker = "Assets/_Project/Settings/SetupComplete.txt";

        static RiftlineSetup()
        {
            EditorApplication.delayCall += AutoRun;
        }

        static void AutoRun()
        {
            if (File.Exists(Marker) || Application.isBatchMode) return;
            if (EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode)
            {
                EditorApplication.delayCall += AutoRun;
                return;
            }
            RunAll();
        }

        [MenuItem("RIFTLINE/1. Setup Project (all steps)", priority = 0)]
        public static void RunAll()
        {
            Step("Layers", SetupLayers);
            Step("Player settings", SetupPlayer);
            Step("Render pipeline", SetupPipeline);
            Step("TextMeshPro essentials", ImportTmpEssentials);
            Step("Materials", () => BuildMaterials(false));
            Step("Scenes", BuildScenes);
            Directory.CreateDirectory(SettingsDir);
            File.WriteAllText(Marker, "RIFTLINE setup completed " + DateTime.Now.ToString("u") + "\nDelete this file to run the automatic setup again.\n");
            AssetDatabase.Refresh();
            Debug.Log("<b>[RIFTLINE]</b> Setup complete. Open <b>Assets/_Project/Scenes/Boot.unity</b> and press Play.");
        }

        static void Step(string name, Action action)
        {
            try
            {
                action();
                Debug.Log("[RIFTLINE] Setup: " + name + " ✓");
            }
            catch (Exception e)
            {
                Debug.LogError("[RIFTLINE] Setup step '" + name + "' failed: " + e);
            }
        }

        [MenuItem("RIFTLINE/Rebuild Materials From Blender Data", priority = 20)]
        public static void RebuildMaterials() => BuildMaterials(true);

        [MenuItem("RIFTLINE/Rebuild Scenes", priority = 21)]
        public static void RebuildScenes() => BuildScenes();

        [MenuItem("RIFTLINE/Open Boot Scene", priority = 40)]
        public static void OpenBoot()
        {
            if (EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
                EditorSceneManager.OpenScene(ScenesDir + "/Boot.unity");
        }

        // ------------------------------------------------------------------ steps

        static void SetupLayers()
        {
            var assets = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/TagManager.asset");
            if (assets == null || assets.Length == 0) return;
            var so = new SerializedObject(assets[0]);
            var layers = so.FindProperty("layers");
            foreach (var (index, name) in GameLayers.Named)
            {
                var p = layers.GetArrayElementAtIndex(index);
                if (string.IsNullOrEmpty(p.stringValue)) p.stringValue = name;
            }
            so.ApplyModifiedPropertiesWithoutUndo();
        }

        static void SetupPlayer()
        {
            PlayerSettings.colorSpace = ColorSpace.Linear;
            PlayerSettings.productName = "RIFTLINE";
            if (PlayerSettings.companyName == "DefaultCompany") PlayerSettings.companyName = "RiftlineStudio";
            PlayerSettings.defaultScreenWidth = 1920;
            PlayerSettings.defaultScreenHeight = 1080;
            PlayerSettings.runInBackground = true;
        }

        static void SetupPipeline()
        {
            if (GraphicsSettings.defaultRenderPipeline is UniversalRenderPipelineAsset) return;
            Directory.CreateDirectory(SettingsDir);
            var renderer = ScriptableObject.CreateInstance<UniversalRendererData>();
            AssetDatabase.CreateAsset(renderer, SettingsDir + "/RIFTLINE_Renderer.asset");
            renderer.renderingMode = RenderingMode.ForwardPlus;
            AddRendererFeature(renderer, "UnityEngine.Rendering.Universal.ScreenSpaceAmbientOcclusion");
            var urp = UniversalRenderPipelineAsset.Create(renderer);
            AssetDatabase.CreateAsset(urp, SettingsDir + "/RIFTLINE_URP.asset");
            var so = new SerializedObject(urp);
            SetBool(so, "m_SupportsHDR", true);
            SetBool(so, "m_SoftShadowsSupported", true);
            SetBool(so, "m_MainLightShadowsSupported", true);
            SetInt(so, "m_MainLightShadowmapResolution", 2048);
            SetInt(so, "m_ShadowCascadeCount", 4);
            SetFloat(so, "m_ShadowDistance", 90f);
            SetInt(so, "m_AdditionalLightsRenderingMode", 1);
            SetInt(so, "m_AdditionalLightsPerObjectLimit", 8);
            SetBool(so, "m_SupportsCameraDepthTexture", true);
            so.ApplyModifiedPropertiesWithoutUndo();
            EditorUtility.SetDirty(renderer);
            EditorUtility.SetDirty(urp);
            GraphicsSettings.defaultRenderPipeline = urp;
            int current = QualitySettings.GetQualityLevel();
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                QualitySettings.SetQualityLevel(i, false);
                QualitySettings.renderPipeline = urp;
            }
            QualitySettings.SetQualityLevel(current, false);
            AssetDatabase.SaveAssets();
        }

        static void SetBool(SerializedObject so, string prop, bool v)
        {
            var p = so.FindProperty(prop);
            if (p != null) p.boolValue = v;
        }

        static void SetInt(SerializedObject so, string prop, int v)
        {
            var p = so.FindProperty(prop);
            if (p != null) p.intValue = v;
        }

        static void SetFloat(SerializedObject so, string prop, float v)
        {
            var p = so.FindProperty(prop);
            if (p != null) p.floatValue = v;
        }

        /// <summary>Adds a renderer feature the same way the URP inspector does (sub-asset + feature map).</summary>
        static void AddRendererFeature(ScriptableRendererData data, string typeName)
        {
            var type = typeof(ScriptableRendererFeature).Assembly.GetType(typeName);
            if (type == null) return;
            var feature = (ScriptableRendererFeature)ScriptableObject.CreateInstance(type);
            feature.name = type.Name;
            AssetDatabase.AddObjectToAsset(feature, data);
            AssetDatabase.TryGetGUIDAndLocalFileIdentifier(feature, out _, out long localId);
            var so = new SerializedObject(data);
            var list = so.FindProperty("m_RendererFeatures");
            var map = so.FindProperty("m_RendererFeatureMap");
            if (list == null || map == null) return;
            list.arraySize++;
            list.GetArrayElementAtIndex(list.arraySize - 1).objectReferenceValue = feature;
            map.arraySize++;
            map.GetArrayElementAtIndex(map.arraySize - 1).longValue = localId;
            so.ApplyModifiedPropertiesWithoutUndo();
        }

        static void ImportTmpEssentials()
        {
            if (AssetDatabase.FindAssets("t:TMP_Settings").Length > 0) return;
            string[] candidates =
            {
                "Packages/com.unity.ugui/Package Resources/TMP Essential Resources.unitypackage",
                "Packages/com.unity.textmeshpro/Package Resources/TMP Essential Resources.unitypackage",
            };
            foreach (var c in candidates)
            {
                string full = Path.GetFullPath(c);
                if (!File.Exists(full)) continue;
                AssetDatabase.ImportPackage(full, false);
                return;
            }
            Debug.LogWarning("[RIFTLINE] TMP Essential Resources not found. Use Window > TextMeshPro > Import TMP Essential Resources.");
        }

        static void BuildMaterials(bool overwrite)
        {
            Directory.CreateDirectory(MaterialsDir);
            int made = 0;
            foreach (var def in MaterialLibrary.Definitions)
            {
                string name = def["name"].AsString();
                string path = MaterialsDir + "/" + name + ".mat";
                var existing = AssetDatabase.LoadAssetAtPath<Material>(path);
                if (existing != null && !overwrite) continue;
                var mat = MaterialLibrary.FromDefinition(def);
                if (existing != null)
                {
                    existing.CopyPropertiesFromMaterial(mat);
                    existing.shaderKeywords = mat.shaderKeywords;
                    EditorUtility.SetDirty(existing);
                }
                else AssetDatabase.CreateAsset(mat, path);
                made++;
            }
            AssetDatabase.SaveAssets();
            Debug.Log($"[RIFTLINE] Materials written: {made}");
        }

        static void BuildScenes()
        {
            Directory.CreateDirectory(ScenesDir);
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;

            var boot = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var cam = new GameObject("BootCamera").AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.04f, 0.05f, 0.08f);
            new GameObject("Boot").AddComponent<BootLoader>();
            EditorSceneManager.SaveScene(boot, ScenesDir + "/Boot.unity");

            var game = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            new GameObject("GameDirector").AddComponent<GameDirector>();
            BuildMapInScene();
            EditorSceneManager.SaveScene(game, ScenesDir + "/Game.unity");

            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(ScenesDir + "/Boot.unity", true),
                new EditorBuildSettingsScene(ScenesDir + "/Game.unity", true),
            };
            EditorSceneManager.OpenScene(ScenesDir + "/Boot.unity");
        }

        /// <summary>Places the map in the Game scene (static, collision, lighting) so it can be viewed, edited and lightmapped.</summary>
        static void BuildMapInScene()
        {
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(MapModel);
            var json = AssetLibrary.Json("map_hanseong");
            var data = json.IsNull ? null : MapData.Parse(json);
            if (prefab != null)
            {
                var map = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
                map.name = prefab.name;
                foreach (var mf in map.GetComponentsInChildren<MeshFilter>(true))
                {
                    var go = mf.gameObject;
                    var r = go.GetComponent<MeshRenderer>();
                    if (go.name.StartsWith("COL_"))
                    {
                        if (go.GetComponent<Collider>() == null) go.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh;
                        if (r != null) r.enabled = false;
                        GameObjectUtility.SetStaticEditorFlags(go, StaticEditorFlags.NavigationStatic);
                        continue;
                    }
                    if (r == null) continue;
                    MaterialLibrary.Resolve(r, true);
                    r.receiveGI = ReceiveGI.Lightmaps;
                    GameObjectUtility.SetStaticEditorFlags(go, StaticEditorFlags.ContributeGI | StaticEditorFlags.BatchingStatic |
                        StaticEditorFlags.OccluderStatic | StaticEditorFlags.OccludeeStatic | StaticEditorFlags.ReflectionProbeStatic);
                }
            }
            var env = data != null ? data.Environment : new MapEnvironment();
            var sun = new GameObject("Sun").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.transform.rotation = Quaternion.Euler(env.SunEuler.x, env.SunEuler.y, 0f);
            sun.color = env.SunColor;
            sun.intensity = env.SunIntensity;
            sun.shadows = LightShadows.Soft;
            sun.lightmapBakeType = LightmapBakeType.Mixed;
            RenderSettings.sun = sun;
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = env.AmbientSky;
            RenderSettings.ambientEquatorColor = env.AmbientEquator;
            RenderSettings.ambientGroundColor = env.AmbientGround;
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Exponential;
            RenderSettings.fogColor = env.FogColor;
            RenderSettings.fogDensity = env.FogDensity;
            var skyShader = Shader.Find("Riftline/Sky");
            if (skyShader != null)
            {
                Directory.CreateDirectory(MaterialsDir);
                string skyPath = MaterialsDir + "/Sky_Hanseong.mat";
                var sky = AssetDatabase.LoadAssetAtPath<Material>(skyPath);
                if (sky == null)
                {
                    sky = new Material(skyShader);
                    AssetDatabase.CreateAsset(sky, skyPath);
                }
                sky.SetColor("_TopColor", env.SkyTop);
                sky.SetColor("_HorizonColor", env.SkyHorizon);
                sky.SetColor("_SunColor", env.SunColor);
                sky.SetVector("_SunDir", -sun.transform.forward);
                EditorUtility.SetDirty(sky);
                RenderSettings.skybox = sky;
            }
            var settings = new LightingSettings
            {
                name = "RIFTLINE_Lighting",
                bakedGI = true,
                realtimeGI = false,
                mixedBakeMode = MixedLightingMode.IndirectOnly,
                lightmapper = LightingSettings.Lightmapper.ProgressiveGPU,
                lightmapResolution = 6f,
                lightmapMaxSize = 2048,
                ao = true,
                aoMaxDistance = 1.2f,
                directSampleCount = 32,
                indirectSampleCount = 256,
                environmentSampleCount = 128,
                maxBounces = 2,
                autoGenerate = false,
            };
            Directory.CreateDirectory(SettingsDir);
            AssetDatabase.CreateAsset(settings, SettingsDir + "/RIFTLINE_Lighting.lighting");
            Lightmapping.lightingSettings = settings;
        }

        [MenuItem("RIFTLINE/Bake Lighting (optional, best quality)", priority = 30)]
        public static void BakeLighting()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            EditorSceneManager.OpenScene(ScenesDir + "/Game.unity");
            Lightmapping.BakeAsync();
            Debug.Log("[RIFTLINE] Lightmap bake started (see the progress bar in the bottom-right corner).");
        }
    }
}
