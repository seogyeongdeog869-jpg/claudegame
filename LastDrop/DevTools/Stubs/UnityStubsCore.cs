// ─────────────────────────────────────────────────────────────
// UnityEngine 컴파일 검증용 스텁 (실행되지 않음 — 타입 체크 전용)
// 실제 Unity API와 시그니처를 일치시킨다. Unity 프로젝트에 포함되지 않는다.
// ─────────────────────────────────────────────────────────────
using System;
using System.Collections;

namespace UnityEngine
{
    // ── 수학 ──────────────────────────────────────────────
    public struct Vector2
    {
        public float x, y;
        public Vector2(float x, float y) { this.x = x; this.y = y; }
        public float magnitude { get { return Mathf.Sqrt(x * x + y * y); } }
        public float sqrMagnitude { get { return x * x + y * y; } }
        public Vector2 normalized { get { float m = magnitude; return m > 1e-6f ? new Vector2(x / m, y / m) : zero; } }
        public static Vector2 zero { get { return new Vector2(0, 0); } }
        public static Vector2 one { get { return new Vector2(1, 1); } }
        public static Vector2 right { get { return new Vector2(1, 0); } }
        public static Vector2 left { get { return new Vector2(-1, 0); } }
        public static Vector2 up { get { return new Vector2(0, 1); } }
        public static Vector2 down { get { return new Vector2(0, -1); } }
        public static Vector2 operator +(Vector2 a, Vector2 b) { return new Vector2(a.x + b.x, a.y + b.y); }
        public static Vector2 operator -(Vector2 a, Vector2 b) { return new Vector2(a.x - b.x, a.y - b.y); }
        public static Vector2 operator -(Vector2 a) { return new Vector2(-a.x, -a.y); }
        public static Vector2 operator *(Vector2 a, float d) { return new Vector2(a.x * d, a.y * d); }
        public static Vector2 operator *(float d, Vector2 a) { return new Vector2(a.x * d, a.y * d); }
        public static Vector2 operator /(Vector2 a, float d) { return new Vector2(a.x / d, a.y / d); }
        public static bool operator ==(Vector2 a, Vector2 b) { return a.x == b.x && a.y == b.y; }
        public static bool operator !=(Vector2 a, Vector2 b) { return !(a == b); }
        public override bool Equals(object o) { return o is Vector2 && (Vector2)o == this; }
        public override int GetHashCode() { return x.GetHashCode() ^ y.GetHashCode(); }
        public static float Distance(Vector2 a, Vector2 b) { return (a - b).magnitude; }
        public static float Dot(Vector2 a, Vector2 b) { return a.x * b.x + a.y * b.y; }
        public static float Angle(Vector2 a, Vector2 b) { return 0f; }
        public static float SignedAngle(Vector2 a, Vector2 b) { return 0f; }
        public static Vector2 Lerp(Vector2 a, Vector2 b, float t) { return a + (b - a) * Mathf.Clamp01(t); }
        public static Vector2 MoveTowards(Vector2 c, Vector2 t, float d) { return c; }
        public static Vector2 ClampMagnitude(Vector2 v, float max) { return v; }
        public static Vector2 Perpendicular(Vector2 v) { return new Vector2(-v.y, v.x); }
        public static Vector2 Scale(Vector2 a, Vector2 b) { return new Vector2(a.x * b.x, a.y * b.y); }
        public void Normalize() { }
        public static implicit operator Vector3(Vector2 v) { return new Vector3(v.x, v.y, 0f); }
        public static implicit operator Vector2(Vector3 v) { return new Vector2(v.x, v.y); }
        public override string ToString() { return "(" + x + ", " + y + ")"; }
    }

    public struct Vector3
    {
        public float x, y, z;
        public Vector3(float x, float y, float z) { this.x = x; this.y = y; this.z = z; }
        public Vector3(float x, float y) { this.x = x; this.y = y; this.z = 0f; }
        public float magnitude { get { return Mathf.Sqrt(x * x + y * y + z * z); } }
        public float sqrMagnitude { get { return x * x + y * y + z * z; } }
        public Vector3 normalized { get { float m = magnitude; return m > 1e-6f ? new Vector3(x / m, y / m, z / m) : zero; } }
        public static Vector3 zero { get { return new Vector3(0, 0, 0); } }
        public static Vector3 one { get { return new Vector3(1, 1, 1); } }
        public static Vector3 forward { get { return new Vector3(0, 0, 1); } }
        public static Vector3 back { get { return new Vector3(0, 0, -1); } }
        public static Vector3 up { get { return new Vector3(0, 1, 0); } }
        public static Vector3 down { get { return new Vector3(0, -1, 0); } }
        public static Vector3 right { get { return new Vector3(1, 0, 0); } }
        public static Vector3 left { get { return new Vector3(-1, 0, 0); } }
        public static Vector3 operator +(Vector3 a, Vector3 b) { return new Vector3(a.x + b.x, a.y + b.y, a.z + b.z); }
        public static Vector3 operator -(Vector3 a, Vector3 b) { return new Vector3(a.x - b.x, a.y - b.y, a.z - b.z); }
        public static Vector3 operator -(Vector3 a) { return new Vector3(-a.x, -a.y, -a.z); }
        public static Vector3 operator *(Vector3 a, float d) { return new Vector3(a.x * d, a.y * d, a.z * d); }
        public static Vector3 operator *(float d, Vector3 a) { return new Vector3(a.x * d, a.y * d, a.z * d); }
        public static Vector3 operator /(Vector3 a, float d) { return new Vector3(a.x / d, a.y / d, a.z / d); }
        public static bool operator ==(Vector3 a, Vector3 b) { return a.x == b.x && a.y == b.y && a.z == b.z; }
        public static bool operator !=(Vector3 a, Vector3 b) { return !(a == b); }
        public override bool Equals(object o) { return o is Vector3 && (Vector3)o == this; }
        public override int GetHashCode() { return x.GetHashCode() ^ y.GetHashCode() ^ z.GetHashCode(); }
        public static float Distance(Vector3 a, Vector3 b) { return (a - b).magnitude; }
        public static Vector3 Lerp(Vector3 a, Vector3 b, float t) { return a + (b - a) * Mathf.Clamp01(t); }
        public static Vector3 MoveTowards(Vector3 c, Vector3 t, float d) { return c; }
        public void Normalize() { }
        public static Vector3 Cross(Vector3 a, Vector3 b) { return new Vector3(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x); }
        public static float Dot(Vector3 a, Vector3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
        public static float Angle(Vector3 a, Vector3 b) { return 0f; }
        public static Vector3 ClampMagnitude(Vector3 v, float max) { return v; }
        public static Vector3 Slerp(Vector3 a, Vector3 b, float t) { return Lerp(a, b, t); }
        public override string ToString() { return "(" + x + ", " + y + ", " + z + ")"; }
    }

    public struct Quaternion
    {
        public float x, y, z, w;
        public static Quaternion identity { get { return new Quaternion(); } }
        public static Quaternion Euler(float x, float y, float z) { return identity; }
        public static Quaternion Euler(Vector3 e) { return identity; }
        public static Quaternion AngleAxis(float angle, Vector3 axis) { return identity; }
        public static Quaternion FromToRotation(Vector3 a, Vector3 b) { return identity; }
        public static Quaternion LookRotation(Vector3 f) { return identity; }
        public static Quaternion Lerp(Quaternion a, Quaternion b, float t) { return identity; }
        public static Quaternion Slerp(Quaternion a, Quaternion b, float t) { return identity; }
        public static Quaternion operator *(Quaternion a, Quaternion b) { return identity; }
        public static Vector3 operator *(Quaternion q, Vector3 v) { return v; }
        public Vector3 eulerAngles { get { return Vector3.zero; } set { } }
    }

    public struct Color
    {
        public float r, g, b, a;
        public Color(float r, float g, float b) { this.r = r; this.g = g; this.b = b; this.a = 1f; }
        public Color(float r, float g, float b, float a) { this.r = r; this.g = g; this.b = b; this.a = a; }
        public static Color white { get { return new Color(1, 1, 1, 1); } }
        public static Color black { get { return new Color(0, 0, 0, 1); } }
        public static Color red { get { return new Color(1, 0, 0, 1); } }
        public static Color green { get { return new Color(0, 1, 0, 1); } }
        public static Color blue { get { return new Color(0, 0, 1, 1); } }
        public static Color yellow { get { return new Color(1, 0.92f, 0.016f, 1); } }
        public static Color cyan { get { return new Color(0, 1, 1, 1); } }
        public static Color magenta { get { return new Color(1, 0, 1, 1); } }
        public static Color gray { get { return new Color(0.5f, 0.5f, 0.5f, 1); } }
        public static Color grey { get { return gray; } }
        public static Color clear { get { return new Color(0, 0, 0, 0); } }
        public static Color Lerp(Color a, Color b, float t) { t = Mathf.Clamp01(t); return new Color(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, a.a + (b.a - a.a) * t); }
        public static Color operator *(Color a, float d) { return new Color(a.r * d, a.g * d, a.b * d, a.a * d); }
        public static Color operator *(Color a, Color b) { return new Color(a.r * b.r, a.g * b.g, a.b * b.b, a.a * b.a); }
        public static Color operator +(Color a, Color b) { return new Color(a.r + b.r, a.g + b.g, a.b + b.b, a.a + b.a); }
    }

    public static class ColorUtility
    {
        public static string ToHtmlStringRGB(Color c) { return ""; }
        public static string ToHtmlStringRGBA(Color c) { return ""; }
        public static bool TryParseHtmlString(string s, out Color c) { c = Color.white; return true; }
    }

    public struct Rect
    {
        public float x, y, width, height;
        public Rect(float x, float y, float w, float h) { this.x = x; this.y = y; this.width = w; this.height = h; }
        public Vector2 size { get { return new Vector2(width, height); } set { width = value.x; height = value.y; } }
        public Vector2 center { get { return new Vector2(x + width / 2, y + height / 2); } }
        public bool Contains(Vector2 p) { return false; }
    }

    public struct Bounds
    {
        public Bounds(Vector3 center, Vector3 size) : this() { this.center = center; this.size = size; }
        public Vector3 center { get; set; }
        public Vector3 size { get; set; }
        public Vector3 extents { get; set; }
        public Vector3 min { get; set; }
        public Vector3 max { get; set; }
    }

    public static class Mathf
    {
        public const float PI = 3.14159265358979f;
        public const float Deg2Rad = PI / 180f;
        public const float Rad2Deg = 180f / PI;
        public const float Infinity = float.PositiveInfinity;
        public static float Abs(float f) { return Math.Abs(f); }
        public static int Abs(int i) { return Math.Abs(i); }
        public static float Max(float a, float b) { return Math.Max(a, b); }
        public static float Max(float a, float b, float c) { return Math.Max(a, Math.Max(b, c)); }
        public static int Max(int a, int b) { return Math.Max(a, b); }
        public static float Min(float a, float b) { return Math.Min(a, b); }
        public static int Min(int a, int b) { return Math.Min(a, b); }
        public static float Clamp(float v, float lo, float hi) { return v < lo ? lo : (v > hi ? hi : v); }
        public static int Clamp(int v, int lo, int hi) { return v < lo ? lo : (v > hi ? hi : v); }
        public static float Clamp01(float v) { return Clamp(v, 0f, 1f); }
        public static float Sqrt(float f) { return (float)Math.Sqrt(f); }
        public static float Sin(float f) { return (float)Math.Sin(f); }
        public static float Cos(float f) { return (float)Math.Cos(f); }
        public static float Tan(float f) { return (float)Math.Tan(f); }
        public static float Atan2(float y, float x) { return (float)Math.Atan2(y, x); }
        public static float Atan(float f) { return (float)Math.Atan(f); }
        public static float Asin(float f) { return (float)Math.Asin(f); }
        public static float Acos(float f) { return (float)Math.Acos(f); }
        public static float Pow(float b, float p) { return (float)Math.Pow(b, p); }
        public static float Exp(float f) { return (float)Math.Exp(f); }
        public static float Log(float f) { return (float)Math.Log(f); }
        public static float Lerp(float a, float b, float t) { return a + (b - a) * Clamp01(t); }
        public static float LerpUnclamped(float a, float b, float t) { return a + (b - a) * t; }
        public static float InverseLerp(float a, float b, float v) { return a != b ? Clamp01((v - a) / (b - a)) : 0f; }
        public static float MoveTowards(float c, float t, float d) { return Abs(t - c) <= d ? t : c + Sign(t - c) * d; }
        public static float Sign(float f) { return f >= 0f ? 1f : -1f; }
        public static float Round(float f) { return (float)Math.Round(f); }
        public static int RoundToInt(float f) { return (int)Math.Round(f); }
        public static float Floor(float f) { return (float)Math.Floor(f); }
        public static int FloorToInt(float f) { return (int)Math.Floor(f); }
        public static float Ceil(float f) { return (float)Math.Ceiling(f); }
        public static int CeilToInt(float f) { return (int)Math.Ceiling(f); }
        public static float Repeat(float t, float len) { return t - Floor(t / len) * len; }
        public static float PingPong(float t, float len) { return len - Abs(Repeat(t, len * 2f) - len); }
        public static float SmoothStep(float a, float b, float t) { return Lerp(a, b, t); }
        public static bool Approximately(float a, float b) { return Abs(a - b) < 1e-6f; }
        public static float PerlinNoise(float x, float y) { return 0.5f; }
    }

    public static class Random
    {
        static System.Random rng = new System.Random(12345);
        public static float value { get { return (float)rng.NextDouble(); } }
        public static float Range(float lo, float hi) { return lo + value * (hi - lo); }
        public static int Range(int lo, int hi) { return rng.Next(lo, hi); }
        public static Vector2 insideUnitCircle { get { return new Vector2(value - 0.5f, value - 0.5f); } }
        public static Vector3 insideUnitSphere { get { return new Vector3(value - 0.5f, value - 0.5f, value - 0.5f); } }
        public static Vector3 onUnitSphere { get { return insideUnitSphere.normalized; } }
        public static void InitState(int seed) { rng = new System.Random(seed); }
    }

    // ── 코어 오브젝트 ─────────────────────────────────────
    public class Object
    {
        public string name { get; set; }
        public static void Destroy(Object obj) { }
        public static void Destroy(Object obj, float t) { }
        public static void DestroyImmediate(Object obj) { }
        public static void DontDestroyOnLoad(Object obj) { }
        public static T FindObjectOfType<T>() where T : Object { return null; }
        public static implicit operator bool(Object o) { return o != null; }
        public override string ToString() { return name; }
    }

    public sealed class GameObject : Object
    {
        public GameObject() { transform = new Transform(); transform.gameObject = this; }
        public GameObject(string name) : this() { this.name = name; }
        public Transform transform { get; private set; }
        public bool activeSelf { get; private set; }
        public bool activeInHierarchy { get { return activeSelf; } }
        public string tag { get; set; }
        public int layer { get; set; }
        public void SetActive(bool v) { activeSelf = v; }
        public T AddComponent<T>() where T : Component
        {
            var c = (T)Activator.CreateInstance(typeof(T));
            c.gameObject = this;
            return c;
        }
        public T GetComponent<T>() { return default(T); }
        public T GetComponentInChildren<T>() { return default(T); }
        public T GetComponentInParent<T>() { return default(T); }
        public static GameObject CreatePrimitive(PrimitiveType type) { return new GameObject(type.ToString()); }
        public static GameObject Find(string name) { return null; }
        public static GameObject FindWithTag(string tag) { return null; }
        public static GameObject FindGameObjectWithTag(string tag) { return null; }
    }

    public class Component : Object
    {
        public GameObject gameObject { get; internal set; }
        public Transform transform { get { return gameObject != null ? gameObject.transform : null; } }
        public string tag { get { return gameObject != null ? gameObject.tag : null; } set { if (gameObject != null) gameObject.tag = value; } }
        public T GetComponent<T>() { return default(T); }
        public T GetComponentInChildren<T>() { return default(T); }
        public T GetComponentInParent<T>() { return default(T); }
    }

    public class Transform : Component
    {
        public Vector3 position { get; set; }
        public Vector3 localPosition { get; set; }
        public Vector3 localScale { get; set; }
        public Vector3 lossyScale { get { return localScale; } }
        public Quaternion rotation { get; set; }
        public Quaternion localRotation { get; set; }
        public Vector3 eulerAngles { get; set; }
        public Vector3 localEulerAngles { get; set; }
        public Vector3 right { get; set; }
        public Vector3 up { get; set; }
        public Vector3 forward { get; set; }
        public Transform parent { get; set; }
        public int childCount { get; private set; }
        public void SetParent(Transform p) { parent = p; }
        public void SetParent(Transform p, bool worldPositionStays) { parent = p; }
        public Transform root { get { Transform t = this; while (t.parent != null) t = t.parent; return t; } }
        public Vector3 TransformPoint(Vector3 local) { return position + local; }
        public Vector3 InverseTransformPoint(Vector3 world) { return world - position; }
        public Transform GetChild(int i) { return null; }
        public Transform Find(string n) { return null; }
        public void SetSiblingIndex(int i) { }
        public void SetAsFirstSibling() { }
        public void SetAsLastSibling() { }
        public void Translate(Vector3 d) { position += d; }
        public void Rotate(Vector3 e) { }
        public void LookAt(Transform t) { }
        public IEnumerator GetEnumerator() { yield break; }
    }

    public class Behaviour : Component
    {
        public bool enabled { get; set; }
        public bool isActiveAndEnabled { get { return enabled; } }
    }

    public class MonoBehaviour : Behaviour
    {
        public Coroutine StartCoroutine(IEnumerator routine) { return new Coroutine(); }
        public void StopCoroutine(Coroutine c) { }
        public void StopCoroutine(IEnumerator c) { }
        public void StopAllCoroutines() { }
        public void Invoke(string method, float t) { }
        public void CancelInvoke() { }
    }

    public class Coroutine { }
    public class YieldInstruction { }
    public class WaitForSeconds : YieldInstruction { public WaitForSeconds(float s) { } }
    public class WaitForEndOfFrame : YieldInstruction { }
    public class WaitForFixedUpdate : YieldInstruction { }
    public class CustomYieldInstruction { public virtual bool keepWaiting { get { return false; } } }
    public class WaitForSecondsRealtime : CustomYieldInstruction { public WaitForSecondsRealtime(float s) { } }
    public class WaitUntil : CustomYieldInstruction { public WaitUntil(Func<bool> f) { } }

    // ── 시간/입력 ─────────────────────────────────────────
    public static class Time
    {
        public static float deltaTime { get; set; }
        public static float unscaledDeltaTime { get; set; }
        public static float time { get; set; }
        public static float unscaledTime { get; set; }
        public static float timeScale { get; set; }
        public static float realtimeSinceStartup { get; set; }
        public static int frameCount { get; set; }
    }

    public enum KeyCode
    {
        None, A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z,
        Alpha0, Alpha1, Alpha2, Alpha3, Alpha4, Alpha5, Alpha6, Alpha7, Alpha8, Alpha9,
        UpArrow, DownArrow, LeftArrow, RightArrow,
        Space, Return, KeypadEnter, Escape, Tab, BackQuote, Backspace, Delete,
        LeftShift, RightShift, LeftControl, RightControl, LeftAlt, RightAlt,
        Mouse0, Mouse1, Mouse2, F1, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11, F12
    }

    public static class Input
    {
        public static bool GetKey(KeyCode k) { return false; }
        public static bool GetKeyDown(KeyCode k) { return false; }
        public static bool GetKeyUp(KeyCode k) { return false; }
        public static bool GetMouseButton(int b) { return false; }
        public static bool GetMouseButtonDown(int b) { return false; }
        public static bool GetMouseButtonUp(int b) { return false; }
        public static Vector3 mousePosition { get; set; }
        public static Vector2 mouseScrollDelta { get; set; }
        public static float GetAxis(string axis) { return 0f; }
        public static float GetAxisRaw(string axis) { return 0f; }
        public static bool anyKeyDown { get; set; }
    }

    // ── 렌더링 ────────────────────────────────────────────
    public enum FilterMode { Point, Bilinear, Trilinear }
    public enum TextureWrapMode { Repeat, Clamp }
    public enum TextureFormat { RGBA32, ARGB32, RGB24 }

    public class Texture : Object { public int width { get; set; } public int height { get; set; } }

    public class Texture2D : Texture
    {
        public Texture2D(int w, int h) { width = w; height = h; }
        public Texture2D(int w, int h, TextureFormat fmt, bool mipChain) { width = w; height = h; }
        public FilterMode filterMode { get; set; }
        public TextureWrapMode wrapMode { get; set; }
        public void SetPixel(int x, int y, Color c) { }
        public void SetPixels(Color[] px) { }
        public Color GetPixel(int x, int y) { return Color.white; }
        public void Apply() { }
        public void Apply(bool updateMipmaps) { }
    }

    public class Sprite : Object
    {
        public static Sprite Create(Texture2D tex, Rect rect, Vector2 pivot) { return new Sprite(); }
        public static Sprite Create(Texture2D tex, Rect rect, Vector2 pivot, float pixelsPerUnit) { return new Sprite(); }
        public static Sprite Create(Texture2D tex, Rect rect, Vector2 pivot, float pixelsPerUnit, uint extrude, SpriteMeshType meshType) { return new Sprite(); }
        public Bounds bounds { get; set; }
        public Rect rect { get; set; }
        public Texture2D texture { get; set; }
        public float pixelsPerUnit { get; set; }
    }

    public enum SpriteMeshType { FullRect, Tight }

    public class Material : Object
    {
        public Material(Material src) { }
        public Material(Shader s) { }
        public Color color { get; set; }
        public Texture mainTexture { get; set; }
        public int renderQueue { get; set; }
        public void SetFloat(string name, float v) { }
        public void SetInt(string name, int v) { }
        public void SetColor(string name, Color c) { }
        public void EnableKeyword(string kw) { }
        public void DisableKeyword(string kw) { }
    }

    public class Shader : Object { public static Shader Find(string name) { return new Shader(); } }

    public class Renderer : Component
    {
        public bool enabled { get; set; }
        public Material material { get; set; }
        public Material sharedMaterial { get; set; }
        public int sortingOrder { get; set; }
        public string sortingLayerName { get; set; }
        public UnityEngine.Rendering.ShadowCastingMode shadowCastingMode { get; set; }
        public Bounds bounds { get; set; }
    }

    public class SpriteRenderer : Renderer
    {
        public Sprite sprite { get; set; }
        public Color color { get; set; }
        public bool flipX { get; set; }
        public bool flipY { get; set; }
    }

    public class MeshRenderer : Renderer { }

    public enum CameraClearFlags { Skybox, SolidColor, Depth, Nothing }

    public class Camera : Behaviour
    {
        public static Camera main { get; set; }
        public bool orthographic { get; set; }
        public float orthographicSize { get; set; }
        public float aspect { get; set; }
        public float nearClipPlane { get; set; }
        public float farClipPlane { get; set; }
        public Color backgroundColor { get; set; }
        public CameraClearFlags clearFlags { get; set; }
        public float fieldOfView { get; set; }
        public Texture targetTexture { get; set; }
        public int cullingMask { get; set; }
        public int pixelWidth { get; set; }
        public int pixelHeight { get; set; }
        public Vector3 ScreenToWorldPoint(Vector3 p) { return p; }
        public Vector3 WorldToScreenPoint(Vector3 p) { return p; }
        public Ray ScreenPointToRay(Vector3 p) { return new Ray(); }
    }

    public struct Ray { public Vector3 origin, direction; }

    public static class Screen
    {
        public static int width { get; set; }
        public static int height { get; set; }
        public static bool fullScreen { get; set; }
    }

    // ── 텍스트 ────────────────────────────────────────────
    public enum TextAnchor { UpperLeft, UpperCenter, UpperRight, MiddleLeft, MiddleCenter, MiddleRight, LowerLeft, LowerCenter, LowerRight }
    public enum TextAlignment { Left, Center, Right }
    public enum FontStyle { Normal, Bold, Italic, BoldAndItalic }

    public class Font : Object
    {
        public Material material { get; set; }
        public bool dynamic { get; set; }
        public static Font CreateDynamicFontFromOSFont(string fontname, int size) { return new Font(); }
        public static Font CreateDynamicFontFromOSFont(string[] fontnames, int size) { return new Font(); }
        public static string[] GetOSInstalledFontNames() { return new string[0]; }
        public bool HasCharacter(char c) { return true; }
    }

    public class TextMesh : Component
    {
        public string text { get; set; }
        public Font font { get; set; }
        public int fontSize { get; set; }
        public float characterSize { get; set; }
        public Color color { get; set; }
        public TextAnchor anchor { get; set; }
        public TextAlignment alignment { get; set; }
        public bool richText { get; set; }
        public FontStyle fontStyle { get; set; }
        public float offsetZ { get; set; }
    }

    // ── 기타 ──────────────────────────────────────────────
    public static class Resources
    {
        public static T GetBuiltinResource<T>(string path) where T : Object { return null; }
        public static T Load<T>(string path) where T : Object { return null; }
    }

    public static class PlayerPrefs
    {
        public static int GetInt(string key) { return 0; }
        public static int GetInt(string key, int def) { return def; }
        public static void SetInt(string key, int v) { }
        public static float GetFloat(string key, float def) { return def; }
        public static void SetFloat(string key, float v) { }
        public static string GetString(string key, string def) { return def; }
        public static void SetString(string key, string v) { }
        public static bool HasKey(string key) { return false; }
        public static void Save() { }
        public static void DeleteAll() { }
    }

    public static class GUI
    {
        public static void Box(Rect r, string text) { }
        public static void Label(Rect r, string text) { }
        public static bool Button(Rect r, string text) { return false; }
        public static Color color { get; set; }
    }

    public static class Debug
    {
        public static void Log(object msg) { }
        public static void LogWarning(object msg) { }
        public static void LogError(object msg) { }
    }

    public static class Application
    {
        public static bool isPlaying { get; set; }
        public static int targetFrameRate { get; set; }
        public static void Quit() { }
        public static string persistentDataPath { get; set; }
    }

    public enum RuntimeInitializeLoadType { AfterSceneLoad, BeforeSceneLoad, AfterAssembliesLoaded, BeforeSplashScreen, SubsystemRegistration }

    [AttributeUsage(AttributeTargets.Method, AllowMultiple = false)]
    public class RuntimeInitializeOnLoadMethodAttribute : Attribute
    {
        public RuntimeInitializeOnLoadMethodAttribute() { }
        public RuntimeInitializeOnLoadMethodAttribute(RuntimeInitializeLoadType loadType) { }
    }

    [AttributeUsage(AttributeTargets.Class)]
    public class RequireComponentAttribute : Attribute { public RequireComponentAttribute(Type t) { } }

    public class RectTransform : Transform
    {
        public Vector2 anchorMin { get; set; }
        public Vector2 anchorMax { get; set; }
        public Vector2 offsetMin { get; set; }
        public Vector2 offsetMax { get; set; }
        public Vector2 sizeDelta { get; set; }
        public Vector2 anchoredPosition { get; set; }
        public Vector2 pivot { get; set; }
        public Rect rect { get; set; }
        public void SetSizeWithCurrentAnchors(Axis axis, float size) { }
        public enum Axis { Horizontal, Vertical }
    }

    public static class RectTransformUtility
    {
        public static bool ScreenPointToLocalPointInRectangle(RectTransform rect, Vector2 screenPoint, Camera cam, out Vector2 localPoint) { localPoint = Vector2.zero; return true; }
    }

    public enum RenderMode { ScreenSpaceOverlay, ScreenSpaceCamera, WorldSpace }

    public class Canvas : Behaviour
    {
        public RenderMode renderMode { get; set; }
        public int sortingOrder { get; set; }
        public bool overrideSorting { get; set; }
        public Camera worldCamera { get; set; }
        public bool pixelPerfect { get; set; }
    }

    public class CanvasGroup : Behaviour
    {
        public float alpha { get; set; }
        public bool interactable { get; set; }
        public bool blocksRaycasts { get; set; }
    }
}

// ── UGUI ─────────────────────────────────────────────────
namespace UnityEngine.Events
{
    public delegate void UnityAction();
    public delegate void UnityAction<T0>(T0 arg0);

    public class UnityEventBase { public void RemoveAllListeners() { } }

    public class UnityEvent : UnityEventBase
    {
        public void AddListener(UnityAction call) { }
        public void RemoveListener(UnityAction call) { }
        public void Invoke() { }
    }

    public class UnityEvent<T0> : UnityEventBase
    {
        public void AddListener(UnityAction<T0> call) { }
        public void RemoveListener(UnityAction<T0> call) { }
        public void Invoke(T0 a) { }
    }
}

namespace UnityEngine.EventSystems
{
    public class UIBehaviour : MonoBehaviour { }

    public class EventSystem : UIBehaviour
    {
        public static EventSystem current { get; set; }
        public bool IsPointerOverGameObject() { return false; }
        public bool IsPointerOverGameObject(int pointerId) { return false; }
    }

    public class BaseInputModule : UIBehaviour { }
    public class PointerInputModule : BaseInputModule { }
    public class StandaloneInputModule : PointerInputModule { }

    public interface IEventSystemHandler { }
    public class PointerEventData { public Vector2 position; }
    public interface IPointerClickHandler : IEventSystemHandler { void OnPointerClick(PointerEventData eventData); }
    public interface IPointerEnterHandler : IEventSystemHandler { void OnPointerEnter(PointerEventData eventData); }
    public interface IPointerExitHandler : IEventSystemHandler { void OnPointerExit(PointerEventData eventData); }
    public interface IPointerDownHandler : IEventSystemHandler { void OnPointerDown(PointerEventData eventData); }
    public interface IPointerUpHandler : IEventSystemHandler { void OnPointerUp(PointerEventData eventData); }
}

namespace UnityEngine.UI
{
    using UnityEngine.Events;
    using UnityEngine.EventSystems;

    public class CanvasScaler : UIBehaviour
    {
        public enum ScaleMode { ConstantPixelSize, ScaleWithScreenSize, ConstantPhysicalSize }
        public enum ScreenMatchMode { MatchWidthOrHeight, Expand, Shrink }
        public ScaleMode uiScaleMode { get; set; }
        public Vector2 referenceResolution { get; set; }
        public ScreenMatchMode screenMatchMode { get; set; }
        public float matchWidthOrHeight { get; set; }
    }

    public class GraphicRaycaster : UIBehaviour { }

    public class Graphic : UIBehaviour
    {
        public Color color { get; set; }
        public bool raycastTarget { get; set; }
        public RectTransform rectTransform { get { return null; } }
        public Material material { get; set; }
        public void SetAllDirty() { }
    }

    public class MaskableGraphic : Graphic { }

    public class Image : MaskableGraphic
    {
        public enum Type { Simple, Sliced, Tiled, Filled }
        public enum FillMethod { Horizontal, Vertical, Radial90, Radial180, Radial360 }
        public Sprite sprite { get; set; }
        public Type type { get; set; }
        public FillMethod fillMethod { get; set; }
        public float fillAmount { get; set; }
        public bool preserveAspect { get; set; }
    }

    public class RawImage : MaskableGraphic { public Texture texture { get; set; } }

    public enum HorizontalWrapMode { Wrap, Overflow }
    public enum VerticalWrapMode { Truncate, Overflow }

    public class Text : MaskableGraphic
    {
        public string text { get; set; }
        public Font font { get; set; }
        public int fontSize { get; set; }
        public FontStyle fontStyle { get; set; }
        public TextAnchor alignment { get; set; }
        public bool supportRichText { get; set; }
        public HorizontalWrapMode horizontalOverflow { get; set; }
        public VerticalWrapMode verticalOverflow { get; set; }
        public float lineSpacing { get; set; }
        public bool resizeTextForBestFit { get; set; }
        public int resizeTextMinSize { get; set; }
        public int resizeTextMaxSize { get; set; }
    }

    public class Selectable : UIBehaviour
    {
        public enum Transition { None, ColorTint, SpriteSwap, Animation }
        public bool interactable { get; set; }
        public Transition transition { get; set; }
        public Graphic targetGraphic { get; set; }
        public ColorBlock colors { get; set; }
    }

    public struct ColorBlock
    {
        public Color normalColor, highlightedColor, pressedColor, selectedColor, disabledColor;
        public float colorMultiplier, fadeDuration;
        public static ColorBlock defaultColorBlock { get { var c = new ColorBlock(); c.colorMultiplier = 1f; return c; } }
    }

    public class Button : Selectable
    {
        public class ButtonClickedEvent : UnityEvent { }
        public ButtonClickedEvent onClick { get; set; }
        public Button() { onClick = new ButtonClickedEvent(); }
    }

    public class ScrollRect : UIBehaviour
    {
        public enum MovementType { Unrestricted, Elastic, Clamped }
        public RectTransform content { get; set; }
        public RectTransform viewport { get; set; }
        public bool horizontal { get; set; }
        public bool vertical { get; set; }
        public MovementType movementType { get; set; }
        public float scrollSensitivity { get; set; }
        public float verticalNormalizedPosition { get; set; }
        public Vector2 normalizedPosition { get; set; }
        public bool inertia { get; set; }
    }

    public class Mask : UIBehaviour { public bool showMaskGraphic { get; set; } }
    public class RectMask2D : UIBehaviour { }

    public class LayoutGroup : UIBehaviour { public RectOffset padding { get; set; } public TextAnchor childAlignment { get; set; } }
    public class HorizontalOrVerticalLayoutGroup : LayoutGroup
    {
        public float spacing { get; set; }
        public bool childForceExpandWidth { get; set; }
        public bool childForceExpandHeight { get; set; }
        public bool childControlWidth { get; set; }
        public bool childControlHeight { get; set; }
    }
    public class VerticalLayoutGroup : HorizontalOrVerticalLayoutGroup { }
    public class HorizontalLayoutGroup : HorizontalOrVerticalLayoutGroup { }
    public class ContentSizeFitter : UIBehaviour
    {
        public enum FitMode { Unconstrained, MinSize, PreferredSize }
        public FitMode horizontalFit { get; set; }
        public FitMode verticalFit { get; set; }
    }
    public class LayoutElement : UIBehaviour
    {
        public float minWidth { get; set; }
        public float minHeight { get; set; }
        public float preferredWidth { get; set; }
        public float preferredHeight { get; set; }
        public bool ignoreLayout { get; set; }
    }
}

namespace UnityEngine
{
    public class RectOffset
    {
        public RectOffset() { }
        public RectOffset(int left, int right, int top, int bottom) { }
        public int left { get; set; }
        public int right { get; set; }
        public int top { get; set; }
        public int bottom { get; set; }
    }
}
