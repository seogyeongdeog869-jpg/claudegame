using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.AI;
using UnityEngine.Rendering;

namespace Riftline
{
    /// <summary>
    /// Loads the map (scene instance, Resources FBX or fallback blockout), wires collision/materials/lighting,
    /// bakes the bots' NavMesh asynchronously and manages buy-phase spawn barriers.
    /// </summary>
    public class MapRuntime : MonoBehaviour
    {
        public static MapRuntime Current { get; private set; }

        public MapData Data { get; private set; }
        public GameObject Root { get; private set; }
        public Bounds WorldBounds { get; private set; }
        public bool NavReady => navOp != null && navOp.isDone;

        AsyncOperation navOp;
        NavMeshDataInstance navInstance;
        readonly List<GameObject> barriers = new List<GameObject>();
        readonly List<ReflectionProbe> probes = new List<ReflectionProbe>();

        public static MapRuntime Load(string mapName)
        {
            var go = new GameObject("MapRuntime");
            var rt = go.AddComponent<MapRuntime>();
            rt.Setup(mapName);
            return rt;
        }

        void Setup(string mapName)
        {
            Current = this;
            var json = AssetLibrary.Json(mapName);
            if (!json.IsNull)
            {
                Data = MapData.Parse(json);
                Root = FindInScene(Data.Model);
                if (Root == null)
                {
                    var prefab = AssetLibrary.Model(Data.Model);
                    if (prefab != null) Root = Instantiate(prefab);
                }
            }
            if (Root == null || Data == null || Data.Sites.Count == 0)
            {
                if (Root != null) Destroy(Root);
                Root = FallbackMap.Build(out var fallback);
                Data = fallback;
                Debug.LogWarning("[RIFTLINE] Map assets missing - using the fallback blockout map.");
            }
            PrepareGeometry(Root);
            ApplyEnvironment(Data.Environment);
            foreach (var l in Data.Lights)
            {
                var go = new GameObject("MapLight");
                go.transform.SetParent(transform, false);
                go.transform.position = l.Position;
                var light = go.AddComponent<Light>();
                light.type = LightType.Point;
                light.color = l.Color;
                light.intensity = l.Intensity;
                light.range = l.Range;
                light.shadows = LightShadows.None;
            }
            foreach (var b in Data.Probes)
            {
                var go = new GameObject("ReflectionProbe");
                go.transform.SetParent(transform, false);
                go.transform.position = b.center;
                var p = go.AddComponent<ReflectionProbe>();
                p.mode = ReflectionProbeMode.Realtime;
                p.refreshMode = ReflectionProbeRefreshMode.ViaScripting;
                p.timeSlicingMode = ReflectionProbeTimeSlicingMode.NoTimeSlicing;
                p.size = b.size;
                p.boxProjection = true;
                p.resolution = 128;
                p.hdr = true;
                probes.Add(p);
            }
            StartCoroutine(RenderProbesNextFrame());
            StartNavBake();
        }

        static GameObject FindInScene(string modelPath)
        {
            if (string.IsNullOrEmpty(modelPath)) return null;
            string name = modelPath.Substring(modelPath.LastIndexOf('/') + 1);
            var go = GameObject.Find(name);
            return go != null && go.scene.IsValid() ? go : null;
        }

        IEnumerator RenderProbesNextFrame()
        {
            yield return null;
            foreach (var p in probes) p.RenderProbe();
        }

        void OnDestroy()
        {
            if (Current == this) Current = null;
            if (navInstance.valid) navInstance.Remove();
            SetBarriers(false);
        }

        void PrepareGeometry(GameObject root)
        {
            var visual = new List<GameObject>();
            var bounds = new Bounds(root.transform.position, Vector3.zero);
            foreach (var mf in root.GetComponentsInChildren<MeshFilter>(true))
            {
                var go = mf.gameObject;
                var r = go.GetComponent<MeshRenderer>();
                if (go.name.StartsWith("COL_"))
                {
                    if (go.GetComponent<Collider>() == null && mf.sharedMesh != null)
                        go.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh;
                    if (r != null) r.enabled = false;
                    go.layer = go.name.StartsWith("COL_Clip") ? GameLayers.Barrier : GameLayers.World;
                    if (r != null) bounds.Encapsulate(r.bounds);
                    continue;
                }
                if (r == null) continue;
                MaterialLibrary.Resolve(r, true);
                r.shadowCastingMode = ShadowCastingMode.On;
                bounds.Encapsulate(r.bounds);
                if (!go.isStatic) visual.Add(go);
            }
            foreach (var c in root.GetComponentsInChildren<Collider>())
                bounds.Encapsulate(c.bounds);
            WorldBounds = bounds;
            if (visual.Count > 0)
            {
                foreach (var go in visual) go.isStatic = true;
                StaticBatchingUtility.Combine(visual.ToArray(), root);
            }
        }

        void ApplyEnvironment(MapEnvironment env)
        {
            Light sun = null;
            foreach (var l in FindObjectsByType<Light>(FindObjectsSortMode.None))
                if (l.type == LightType.Directional) { sun = l; break; }
            if (sun == null)
            {
                sun = new GameObject("Sun").AddComponent<Light>();
                sun.type = LightType.Directional;
            }
            sun.transform.rotation = Quaternion.Euler(env.SunEuler.x, env.SunEuler.y, 0f);
            sun.color = env.SunColor;
            sun.intensity = env.SunIntensity;
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = 0.85f;
            RenderSettings.sun = sun;

            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = env.AmbientSky;
            RenderSettings.ambientEquatorColor = env.AmbientEquator;
            RenderSettings.ambientGroundColor = env.AmbientGround;
            RenderSettings.fog = env.FogDensity > 0f;
            RenderSettings.fogMode = FogMode.Exponential;
            RenderSettings.fogColor = env.FogColor;
            RenderSettings.fogDensity = env.FogDensity;

            var skyShader = Shader.Find("Riftline/Sky");
            if (skyShader != null)
            {
                var sky = new Material(skyShader) { name = "Sky_" + Data.Name };
                sky.SetColor("_TopColor", env.SkyTop);
                sky.SetColor("_HorizonColor", env.SkyHorizon);
                sky.SetColor("_SunColor", env.SunColor);
                sky.SetVector("_SunDir", -sun.transform.forward);
                RenderSettings.skybox = sky;
            }
            RenderSettings.defaultReflectionMode = DefaultReflectionMode.Skybox;
            DynamicGI.UpdateEnvironment();
        }

        void StartNavBake()
        {
            var markups = new List<NavMeshBuildMarkup>();
            foreach (var t in Root.GetComponentsInChildren<Transform>())
                if (t.name.StartsWith("COL_Clip"))
                    markups.Add(new NavMeshBuildMarkup { root = t, overrideArea = true, area = 1 });
            var sources = new List<NavMeshBuildSource>();
            NavMeshBuilder.CollectSources(Root.transform, (1 << GameLayers.World) | (1 << GameLayers.Barrier), NavMeshCollectGeometry.PhysicsColliders, 0, markups, sources);
            var settings = NavMesh.GetSettingsByID(0);
            settings.agentRadius = 0.4f;
            settings.agentHeight = 1.8f;
            settings.agentClimb = 0.45f;
            settings.agentSlope = 46f;
            settings.overrideVoxelSize = true;
            settings.voxelSize = 0.14f;
            var b = WorldBounds;
            b.Expand(4f);
            var data = new NavMeshData(settings.agentTypeID);
            navInstance = NavMesh.AddNavMeshData(data);
            navOp = NavMeshBuilder.UpdateNavMeshDataAsync(data, settings, sources, b);
        }

        public void SetBarriers(bool on)
        {
            foreach (var b in barriers)
                if (b != null) Destroy(b);
            barriers.Clear();
            if (!on || Data == null) return;
            var mat = MaterialLibrary.Particle("barrier", FxTextures.Hex, true, new Color(0.25f, 0.9f, 1f, 0.55f));
            mat.SetVector("_Scroll", new Vector4(0f, 0.08f, 0f, 0f));
            mat.SetFloat("_Cull", 0f);
            foreach (var box in Data.AttackBarriers) barriers.Add(Barrier(box, mat));
            foreach (var box in Data.DefendBarriers) barriers.Add(Barrier(box, mat));
        }

        GameObject Barrier(Bounds box, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = "SpawnBarrier";
            go.layer = GameLayers.Barrier;
            go.transform.SetParent(transform, false);
            go.transform.position = box.center;
            go.transform.localScale = new Vector3(Mathf.Max(0.2f, box.size.x), box.size.y, Mathf.Max(0.2f, box.size.z));
            var r = go.GetComponent<MeshRenderer>();
            r.sharedMaterial = mat;
            r.shadowCastingMode = ShadowCastingMode.Off;
            float tile = Mathf.Max(box.size.x, box.size.z) / 2.5f;
            r.material.mainTextureScale = new Vector2(tile, box.size.y / 2.5f);
            return go;
        }

        /// <summary>Nearest point on the bots' navmesh (or the input when unavailable).</summary>
        public static Vector3 OnNav(Vector3 p, float radius = 3f)
        {
            return NavMesh.SamplePosition(p, out var hit, radius, NavMesh.AllAreas) ? hit.position : p;
        }

        public static Vector3 Ground(Vector3 p)
        {
            return Physics.Raycast(p + Vector3.up * 1.5f, Vector3.down, out var hit, 6f, GameLayers.SolidMask, QueryTriggerInteraction.Ignore)
                ? hit.point : p;
        }
    }
}
