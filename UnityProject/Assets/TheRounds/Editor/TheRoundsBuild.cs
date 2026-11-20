using System;
using System.IO;
using System.Reflection;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

namespace TheRounds.EditorTools
{
    /// <summary>
    /// Editor tooling for 회진 : THE ROUNDS.
    ///  - The Rounds/1. Setup Scene : material assets (so shaders survive player stripping), Main.unity with
    ///    fog/ambient baked in (so fog shader variants are kept), Build Settings.
    ///  - The Rounds/2. Build WebGL : setup + WebGL player settings + build to UnityProject/Builds/WebGL.
    ///  - BuildWebGLFromCI()        : same, for game-ci / batch mode (exit code 1 on failure).
    /// Setup also runs once automatically the first time the project is opened.
    /// </summary>
    [InitializeOnLoad]
    public static class TheRoundsBuild
    {
        public const string RootFolder = "Assets/TheRounds";
        public const string MaterialsFolder = "Assets/TheRounds/Resources/Materials";
        public const string FontsFolder = "Assets/TheRounds/Resources/Fonts";
        public const string ScenesFolder = "Assets/TheRounds/Scenes";
        public const string ScenePath = "Assets/TheRounds/Scenes/Main.unity";
        public const string LightingPath = "Assets/TheRounds/Scenes/MainLighting.lighting";
        const string AutoSetupKey = "TheRounds.AutoSetupChecked";

        static TheRoundsBuild()
        {
            if (Application.isBatchMode) return;
            EditorApplication.delayCall += AutoSetup;
        }

        static void AutoSetup()
        {
            if (SessionState.GetBool(AutoSetupKey, false)) return;
            SessionState.SetBool(AutoSetupKey, true);
            if (EditorApplication.isPlayingOrWillChangePlaymode || EditorApplication.isCompiling) return;
            if (File.Exists(ScenePath) && AllMaterialsExist()) return;
            Debug.Log("[TheRounds] First open detected - running 'The Rounds/1. Setup Scene' automatically.");
            try
            {
                if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
                SetupScene();
            }
            catch (Exception e)
            {
                Debug.LogError("[TheRounds] Automatic setup failed (run 'The Rounds/1. Setup Scene' manually): " + e);
            }
        }

        // ------------------------------------------------------------------ menu
        [MenuItem("The Rounds/1. Setup Scene", false, 1)]
        public static void SetupSceneMenu()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            SetupScene();
            EditorUtility.DisplayDialog("THE ROUNDS",
                "Setup complete.\n\n- Materials: " + MaterialsFolder + "\n- Scene: " + ScenePath +
                "\n\nPress Play to test, or use 'The Rounds/2. Build WebGL'.", "OK");
        }

        [MenuItem("The Rounds/2. Build WebGL", false, 2)]
        public static void BuildWebGLMenu()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            string path = DefaultBuildPath();
            bool ok = BuildWebGL(path, true);
            if (ok)
            {
                EditorUtility.RevealInFinder(Path.Combine(path, "index.html"));
                EditorUtility.DisplayDialog("THE ROUNDS",
                    "WebGL build finished:\n" + path +
                    "\n\nBrowsers block games opened from file://. Serve the folder instead:\n  cd \"" + path + "\"\n  python3 -m http.server 8000\nthen open http://localhost:8000", "OK");
            }
            else
            {
                EditorUtility.DisplayDialog("THE ROUNDS", "WebGL build failed - see the Console for details.", "OK");
            }
        }

        [MenuItem("The Rounds/Open Build Folder", false, 20)]
        public static void OpenBuildFolder()
        {
            string path = DefaultBuildPath();
            if (Directory.Exists(path)) EditorUtility.RevealInFinder(Path.Combine(path, "index.html"));
            else EditorUtility.DisplayDialog("THE ROUNDS", "No build yet: " + path, "OK");
        }

        /// <summary>Entry point for game-ci/unity-builder (buildMethod) and other batch-mode builds.</summary>
        public static void BuildWebGLFromCI()
        {
            int code = 1;
            try
            {
                string path = GetArg("-customBuildPath") ?? GetArg("-buildPath") ?? DefaultBuildPath();
                Debug.Log("[TheRounds] CI build output: " + path);
                code = BuildWebGL(path, false) ? 0 : 1;
            }
            catch (Exception e)
            {
                Debug.LogException(e);
                code = 1;
            }
            if (code != 0 || Application.isBatchMode) EditorApplication.Exit(code);
        }

        // ------------------------------------------------------------------ setup
        public static void SetupScene()
        {
            EnsureFolder(MaterialsFolder);
            EnsureFolder(FontsFolder);
            EnsureFolder(ScenesFolder);
            CreateMaterials();
            KeepFogVariants();
            CreateScene();
            PlayerSettings.runInBackground = true;
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[TheRounds] Setup complete (" + (MaterialLibrary.IsURP ? "URP" : "Built-in RP") + ").");
        }

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = Path.GetDirectoryName(path).Replace('\\', '/');
            string leaf = Path.GetFileName(path);
            if (!AssetDatabase.IsValidFolder(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, leaf);
        }

        static string MaterialPath(MatDef def)
        {
            return MaterialsFolder + "/" + def.AssetName + ".mat";
        }

        static bool AllMaterialsExist()
        {
            foreach (var def in MaterialLibrary.Definitions)
                if (!File.Exists(MaterialPath(def))) return false;
            return true;
        }

        /// <summary>
        /// One material asset per definition, shader + keywords for the active pipeline. Referencing these
        /// from Resources keeps the shaders and their keyword variants in player builds.
        /// </summary>
        static void CreateMaterials()
        {
            foreach (var def in MaterialLibrary.Definitions)
            {
                var fresh = MaterialLibrary.CreateFresh(def);
                if (fresh == null)
                {
                    Debug.LogError("[TheRounds] No shader available for material " + def.AssetName);
                    continue;
                }
                string path = MaterialPath(def);
                var existing = AssetDatabase.LoadAssetAtPath<Material>(path);
                if (existing == null)
                {
                    AssetDatabase.CreateAsset(fresh, path);
                }
                else
                {
                    existing.shader = fresh.shader;
                    existing.CopyPropertiesFromMaterial(fresh);
                    existing.shaderKeywords = fresh.shaderKeywords;
                    existing.renderQueue = fresh.renderQueue;
                    existing.globalIlluminationFlags = fresh.globalIlluminationFlags;
                    existing.SetOverrideTag("RenderType", fresh.GetTag("RenderType", false, "Opaque"));
                    EditorUtility.SetDirty(existing);
                    UnityEngine.Object.DestroyImmediate(fresh);
                }
            }
        }

        /// <summary>Belt and braces: ask Graphics Settings to keep Exp2 fog variants regardless of scene scanning.</summary>
        static void KeepFogVariants()
        {
            try
            {
                var gs = GraphicsSettings.GetGraphicsSettings();
                if (gs == null) return;
                var so = new SerializedObject(gs);
                var strip = so.FindProperty("m_FogStripping");
                var exp2 = so.FindProperty("m_FogKeepExp2");
                if (strip == null || exp2 == null) return;
                strip.intValue = 1; // custom
                exp2.boolValue = true;
                var lin = so.FindProperty("m_FogKeepLinear");
                var exp = so.FindProperty("m_FogKeepExp");
                if (lin != null) lin.boolValue = false;
                if (exp != null) exp.boolValue = false;
                so.ApplyModifiedPropertiesWithoutUndo();
            }
            catch (Exception e)
            {
                Debug.LogWarning("[TheRounds] Could not adjust fog stripping (the scene's fog still keeps the variants): " + e.Message);
            }
        }

        static void CreateScene()
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Same values the game applies at runtime; saving them in a built scene keeps fog variants.
            GameManager.ApplyRenderSettings();

            // No baking: everything is realtime and generated at runtime.
            var ls = AssetDatabase.LoadAssetAtPath<LightingSettings>(LightingPath);
            if (ls == null)
            {
                ls = new LightingSettings { name = "MainLighting" };
                AssetDatabase.CreateAsset(ls, LightingPath);
            }
            ls.bakedGI = false;
            ls.realtimeGI = false;
            EditorUtility.SetDirty(ls);
            Lightmapping.lightingSettings = ls;

            var go = new GameObject("TheRounds");
            go.AddComponent<GameManager>();

            EditorSceneManager.MarkSceneDirty(scene);
            if (!EditorSceneManager.SaveScene(scene, ScenePath))
                throw new Exception("Could not save " + ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
        }

        // ------------------------------------------------------------------ build
        static string DefaultBuildPath()
        {
            return Path.GetFullPath(Path.Combine(Application.dataPath, "..", "Builds", "WebGL"));
        }

        static string GetArg(string name)
        {
            var args = Environment.GetCommandLineArgs();
            for (int i = 0; i < args.Length - 1; i++)
                if (string.Equals(args[i], name, StringComparison.OrdinalIgnoreCase) && !args[i + 1].StartsWith("-"))
                    return args[i + 1];
            return null;
        }

        static void ConfigureWebGL()
        {
            PlayerSettings.companyName = "TheRoundsGame";
            PlayerSettings.productName = "THE ROUNDS";
            PlayerSettings.runInBackground = true;
            PlayerSettings.defaultWebScreenWidth = 1280;
            PlayerSettings.defaultWebScreenHeight = 720;

            // Gzip + JS decompression fallback: runs on GitHub Pages / itch.io without special server headers.
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = true;
            PlayerSettings.WebGL.dataCaching = true;
            PlayerSettings.WebGL.nameFilesAsHashes = false;
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.ExplicitlyThrownExceptionsOnly;

            // Memory API differs between versions (memorySize vs initialMemorySize/maximumMemorySize),
            // so it is set by reflection only where it exists.
            TrySetStatic(typeof(PlayerSettings.WebGL), "initialMemorySize", 64);
            TrySetStatic(typeof(PlayerSettings.WebGL), "maximumMemorySize", 1024);
        }

        static void TrySetStatic(Type type, string property, int value)
        {
            try
            {
                var p = type.GetProperty(property, BindingFlags.Public | BindingFlags.Static);
                if (p != null && p.CanWrite && p.PropertyType == typeof(int)) p.SetValue(null, value, null);
            }
            catch (Exception e)
            {
                Debug.LogWarning("[TheRounds] Could not set " + type.Name + "." + property + ": " + e.Message);
            }
        }

        /// <summary>Setup + WebGL settings + build. Returns true on success.</summary>
        public static bool BuildWebGL(string outputPath, bool interactive)
        {
            if (!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL, BuildTarget.WebGL))
            {
                const string msg = "WebGL Build Support is not installed. Add it in Unity Hub (Installs > ⚙ > Add modules > WebGL Build Support).";
                Debug.LogError("[TheRounds] " + msg);
                if (interactive) EditorUtility.DisplayDialog("THE ROUNDS", msg, "OK");
                return false;
            }

            if (EditorUserBuildSettings.activeBuildTarget != BuildTarget.WebGL)
            {
                Debug.Log("[TheRounds] Switching the active platform to WebGL (first time only, can take a while)...");
                if (!EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL))
                    Debug.LogWarning("[TheRounds] Platform switch reported failure; trying to build anyway.");
            }

            SetupScene();
            ConfigureWebGL();
            Directory.CreateDirectory(outputPath);

            var options = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = outputPath,
                target = BuildTarget.WebGL,
                targetGroup = BuildTargetGroup.WebGL,
                options = BuildOptions.None
            };
            BuildReport report = BuildPipeline.BuildPlayer(options);
            BuildSummary s = report.summary;
            Debug.Log("[TheRounds] WebGL build " + s.result + " - " + (s.totalSize / (1024f * 1024f)).ToString("0.0") +
                      " MB, " + s.totalErrors + " error(s), " + s.totalWarnings + " warning(s), took " + s.totalTime + "\n" + outputPath);
            return s.result == BuildResult.Succeeded;
        }
    }
}
