using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Scene-level pools for one-shot particles, tracers, light flashes and decals.</summary>
    public class FxManager : MonoBehaviour
    {
        public static FxManager Instance { get; private set; }

        const int PerType = 10;
        const int TracerCount = 48;
        const int LightCount = 10;
        const int DecalCount = 160;

        readonly Dictionary<FxType, List<GameObject>> pools = new Dictionary<FxType, List<GameObject>>();
        readonly Dictionary<FxType, int> cursors = new Dictionary<FxType, int>();
        readonly List<TracerFx> tracers = new List<TracerFx>();
        readonly List<FxLight> lights = new List<FxLight>();
        readonly List<Transform> decals = new List<Transform>();
        int tracerCursor, lightCursor, decalCursor;
        Mesh quad;
        Material tracerMat, holeMat, scorchMat;

        void Awake()
        {
            Instance = this;
            tracerMat = MaterialLibrary.Particle("fx_tracer", FxTextures.SoftDot, true, Color.white);
            holeMat = MaterialLibrary.Particle("fx_hole", FxTextures.BulletHole, false, Color.white);
            scorchMat = MaterialLibrary.Particle("fx_scorch", FxTextures.Scorch, false, Color.white);
            for (int i = 0; i < TracerCount; i++)
            {
                var go = new GameObject("Tracer");
                go.transform.SetParent(transform, false);
                go.AddComponent<LineRenderer>().sharedMaterial = tracerMat;
                tracers.Add(go.AddComponent<TracerFx>());
            }
            for (int i = 0; i < LightCount; i++)
            {
                var go = new GameObject("FxLight");
                go.transform.SetParent(transform, false);
                go.AddComponent<Light>();
                lights.Add(go.AddComponent<FxLight>());
            }
            quad = BuildQuad();
        }

        void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }

        static Mesh BuildQuad()
        {
            var m = new Mesh { name = "DecalQuad" };
            m.vertices = new[] { new Vector3(-0.5f, -0.5f, 0f), new Vector3(0.5f, -0.5f, 0f), new Vector3(-0.5f, 0.5f, 0f), new Vector3(0.5f, 0.5f, 0f) };
            m.uv = new[] { new Vector2(0, 0), new Vector2(1, 0), new Vector2(0, 1), new Vector2(1, 1) };
            m.triangles = new[] { 0, 2, 1, 2, 3, 1 };
            m.colors = new[] { Color.white, Color.white, Color.white, Color.white };
            m.RecalculateNormals();
            m.RecalculateBounds();
            return m;
        }

        public void Play(FxType type, Vector3 position, Quaternion rotation, float scale = 1f)
        {
            if (!pools.TryGetValue(type, out var list))
            {
                list = new List<GameObject>();
                pools[type] = list;
                cursors[type] = 0;
            }
            GameObject fx = null;
            foreach (var candidate in list)
            {
                var ps = candidate.GetComponentInChildren<ParticleSystem>();
                if (ps == null || !ps.IsAlive(true)) { fx = candidate; break; }
            }
            if (fx == null)
            {
                if (list.Count < PerType)
                {
                    fx = FxLibrary.Build(type);
                    fx.transform.SetParent(transform, false);
                    list.Add(fx);
                }
                else
                {
                    int c = cursors[type];
                    fx = list[c];
                    cursors[type] = (c + 1) % list.Count;
                }
            }
            fx.transform.SetPositionAndRotation(position, rotation);
            fx.transform.localScale = Vector3.one * scale;
            foreach (var ps in fx.GetComponentsInChildren<ParticleSystem>())
            {
                ps.Clear(false);
                ps.Play(false);
            }
        }

        public void Tracer(Vector3 from, Vector3 to, Color color, float width = 0.022f)
        {
            for (int n = 0; n < TracerCount; n++)
            {
                var t = tracers[(tracerCursor + n) % TracerCount];
                if (t.Busy) continue;
                tracerCursor = (tracerCursor + n + 1) % TracerCount;
                t.Fire(from, to, color * 2.2f, width, 7f, 360f);
                return;
            }
        }

        public void Light(Vector3 pos, Color color, float intensity, float range, float duration)
        {
            for (int n = 0; n < LightCount; n++)
            {
                var l = lights[(lightCursor + n) % LightCount];
                if (l.Busy) continue;
                lightCursor = (lightCursor + n + 1) % LightCount;
                l.Flash(pos, color, intensity, range, duration);
                return;
            }
            lights[lightCursor].Flash(pos, color, intensity, range, duration);
            lightCursor = (lightCursor + 1) % LightCount;
        }

        public void Decal(Vector3 point, Vector3 normal, float size, bool scorch)
        {
            Transform d;
            if (decals.Count < DecalCount)
            {
                var go = new GameObject("Decal");
                go.transform.SetParent(transform, false);
                go.AddComponent<MeshFilter>().sharedMesh = quad;
                var mr = go.AddComponent<MeshRenderer>();
                mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                mr.receiveShadows = false;
                d = go.transform;
                decals.Add(d);
            }
            else
            {
                d = decals[decalCursor];
                decalCursor = (decalCursor + 1) % DecalCount;
            }
            d.GetComponent<MeshRenderer>().sharedMaterial = scorch ? scorchMat : holeMat;
            d.position = point + normal * (scorch ? 0.02f : 0.006f);
            d.rotation = Quaternion.LookRotation(-normal) * Quaternion.Euler(0f, 0f, Random.Range(0f, 360f));
            d.localScale = Vector3.one * size;
            d.gameObject.SetActive(true);
        }

        public void ClearDecals()
        {
            foreach (var d in decals)
                d.gameObject.SetActive(false);
        }

        public static FxType ImpactFor(string surface)
        {
            switch (surface)
            {
                case "Metal": return FxType.ImpactMetal;
                case "Wood": return FxType.ImpactWood;
                case "Glass":
                case "Crystal": return FxType.ImpactGlass;
                case "Dirt": return FxType.ImpactDirt;
                default: return FxType.ImpactConcrete;
            }
        }
    }
}
