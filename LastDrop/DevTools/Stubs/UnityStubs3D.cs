// ─────────────────────────────────────────────────────────────
// UnityEngine 3D API 스텁 (컴파일 검증 전용 — 실행되지 않음)
// UnityStubsCore.cs(2D/UI 공통)에 더해 3D 게임에 필요한 표면을 추가.
// ─────────────────────────────────────────────────────────────
using System;
using System.Collections.Generic;

namespace UnityEngine
{
    // ── 물리 ─────────────────────────────────────
    public struct RaycastHit
    {
        public Vector3 point { get; set; }
        public Vector3 normal { get; set; }
        public float distance { get; set; }
        public Collider collider { get; set; }
    }

    public static class Physics
    {
        public static bool Raycast(Vector3 origin, Vector3 dir, out RaycastHit hit, float maxDist) { hit = new RaycastHit(); return false; }
        public static bool Raycast(Vector3 origin, Vector3 dir, float maxDist) { return false; }
        public static bool Raycast(Vector3 origin, Vector3 dir, out RaycastHit hit, float maxDist, int layerMask) { hit = new RaycastHit(); return false; }
        public static RaycastHit[] RaycastAll(Vector3 origin, Vector3 dir, float maxDist) { return new RaycastHit[0]; }
        public static bool SphereCast(Vector3 origin, float radius, Vector3 dir, out RaycastHit hit, float maxDist) { hit = new RaycastHit(); return false; }
    }

    public class Collider : Component
    {
        public bool enabled { get; set; }
        public Bounds bounds { get; set; }
    }

    public class BoxCollider : Collider
    {
        public Vector3 size { get; set; }
        public Vector3 center { get; set; }
    }

    public class SphereCollider : Collider
    {
        public float radius { get; set; }
        public Vector3 center { get; set; }
    }

    public class CapsuleCollider : Collider
    {
        public float radius { get; set; }
        public float height { get; set; }
        public Vector3 center { get; set; }
    }

    public class MeshCollider : Collider
    {
        public Mesh sharedMesh { get; set; }
        public bool convex { get; set; }
    }

    public enum CollisionFlags { None, Sides, Above, Below }

    public class CharacterController : Collider
    {
        public float height { get; set; }
        public float radius { get; set; }
        public Vector3 center { get; set; }
        public bool isGrounded { get; set; }
        public float slopeLimit { get; set; }
        public float stepOffset { get; set; }
        public CollisionFlags Move(Vector3 motion) { return CollisionFlags.None; }
        public bool SimpleMove(Vector3 speed) { return false; }
    }

    public enum ForceMode { Force, Acceleration, Impulse, VelocityChange }

    public class Rigidbody : Component
    {
        public float mass { get; set; }
        public Vector3 velocity { get; set; }
        public bool useGravity { get; set; }
        public bool isKinematic { get; set; }
        public void AddForce(Vector3 force, ForceMode mode) { }
        public void AddForce(Vector3 force) { }
        public void AddTorque(Vector3 torque, ForceMode mode) { }
    }

    // ── 메시 ─────────────────────────────────────
    public class Mesh : Object
    {
        public Vector3[] vertices { get; set; }
        public int[] triangles { get; set; }
        public Vector2[] uv { get; set; }
        public Vector3[] normals { get; set; }
        public UnityEngine.Rendering.IndexFormat indexFormat { get; set; }
        public Bounds bounds { get; set; }
        public void SetVertices(List<Vector3> v) { }
        public void SetTriangles(List<int> t, int submesh) { }
        public void SetUVs(int channel, List<Vector2> uvs) { }
        public void RecalculateNormals() { }
        public void RecalculateBounds() { }
        public void Clear() { }
    }

    public class MeshFilter : Component
    {
        public Mesh sharedMesh { get; set; }
        public Mesh mesh { get; set; }
    }

    public enum PrimitiveType { Sphere, Capsule, Cylinder, Cube, Plane, Quad }

    // ── 렌더링 ───────────────────────────────────
    public class LineRenderer : Renderer
    {
        public int positionCount { get; set; }
        public float startWidth { get; set; }
        public float endWidth { get; set; }
        public bool useWorldSpace { get; set; }
        public void SetPosition(int index, Vector3 pos) { }
    }

    public enum LightType { Spot, Directional, Point, Area }
    public enum LightShadows { None, Hard, Soft }

    public class Light : Behaviour
    {
        public LightType type { get; set; }
        public Color color { get; set; }
        public float intensity { get; set; }
        public float range { get; set; }
        public LightShadows shadows { get; set; }
    }

    public enum FogMode { Linear = 1, Exponential = 2, ExponentialSquared = 3 }

    public static class RenderSettings
    {
        public static bool fog { get; set; }
        public static FogMode fogMode { get; set; }
        public static Color fogColor { get; set; }
        public static float fogStartDistance { get; set; }
        public static float fogEndDistance { get; set; }
        public static float fogDensity { get; set; }
        public static UnityEngine.Rendering.AmbientMode ambientMode { get; set; }
        public static Color ambientSkyColor { get; set; }
        public static Color ambientEquatorColor { get; set; }
        public static Color ambientGroundColor { get; set; }
        public static Color ambientLight { get; set; }
        public static Material skybox { get; set; }
        public static Light sun { get; set; }
    }

    public static class QualitySettings
    {
        public static float shadowDistance { get; set; }
        public static int antiAliasing { get; set; }
        public static int vSyncCount { get; set; }
    }

    public class RenderTexture : Texture
    {
        public RenderTexture(int width, int height, int depth) { }
    }

    // ── 오디오 ───────────────────────────────────
    public class AudioClip : Object
    {
        public float length { get; set; }
        public static AudioClip Create(string name, int lengthSamples, int channels, int frequency, bool stream) { return new AudioClip(); }
        public bool SetData(float[] data, int offsetSamples) { return true; }
    }

    public enum AudioRolloffMode { Logarithmic, Linear, Custom }

    public class AudioSource : Behaviour
    {
        public AudioClip clip { get; set; }
        public float volume { get; set; }
        public float pitch { get; set; }
        public bool loop { get; set; }
        public float spatialBlend { get; set; }
        public float maxDistance { get; set; }
        public float minDistance { get; set; }
        public AudioRolloffMode rolloffMode { get; set; }
        public void Play() { }
        public void Stop() { }
    }

    public class AudioListener : Behaviour { }

    public static class ScreenCapture
    {
        public static void CaptureScreenshot(string filename) { }
        public static void CaptureScreenshot(string filename, int superSize) { }
    }

    // ── 커서 ─────────────────────────────────────
    public enum CursorLockMode { None, Locked, Confined }

    public static class Cursor
    {
        public static CursorLockMode lockState { get; set; }
        public static bool visible { get; set; }
    }
}

namespace UnityEngine.Rendering
{
    public enum BlendMode
    {
        Zero, One, DstColor, SrcColor, OneMinusDstColor, SrcAlpha, OneMinusSrcColor,
        DstAlpha, OneMinusDstAlpha, SrcAlphaSaturate, OneMinusSrcAlpha
    }

    public enum IndexFormat { UInt16, UInt32 }

    public enum ShadowCastingMode { Off, On, TwoSided, ShadowsOnly }

    public enum AmbientMode { Skybox = 0, Trilight = 1, Flat = 3, Custom = 4 }
}
