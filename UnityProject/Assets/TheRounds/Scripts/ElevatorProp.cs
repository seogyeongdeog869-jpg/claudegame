using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Elevator doors set into the wall north of the E cell. Local +Z points out of the wall into the room.
    /// The indicator lamp blinks red without power and turns green once all four fuses are in.
    /// </summary>
    public class ElevatorProp : MonoBehaviour
    {
        public Transform DoorL, DoorR;
        public Renderer Indicator, Button, Interior;
        public Light IndicatorLight;
        public bool Powered;

        static readonly Color Red = new Color(1f, 0.12f, 0.08f);
        static readonly Color Green = new Color(0.2f, 1f, 0.35f);
        static readonly Color Warm = new Color(0.55f, 0.46f, 0.32f);

        MaterialPropertyBlock mpb;
        float open, openTarget;

        void Start()
        {
            mpb = new MaterialPropertyBlock();
            if (Interior != null) MaterialLibrary.SetEmission(Interior, mpb, Warm);
        }

        public void SetPowered(bool powered)
        {
            Powered = powered;
        }

        public void Open()
        {
            openTarget = 1f;
        }

        void Update()
        {
            if (mpb == null) return;
            Color c;
            if (Powered) c = Green;
            else c = Red * ((Mathf.Repeat(Time.time, 1.6f) < 0.25f) ? 1f : 0.12f);
            if (Indicator != null) MaterialLibrary.SetEmission(Indicator, mpb, c);
            if (Button != null) MaterialLibrary.SetEmission(Button, mpb, Powered ? new Color(1f, 0.7f, 0.3f) : new Color(0.05f, 0.04f, 0.03f));
            if (IndicatorLight != null)
            {
                IndicatorLight.color = Powered ? Green : Red;
                IndicatorLight.intensity = Powered ? 1.4f : 1.2f * c.r;
            }

            open = Mathf.MoveTowards(open, openTarget, Time.deltaTime * 0.9f);
            float o = Mathf.SmoothStep(0f, 1f, open);
            if (DoorL != null) DoorL.localPosition = new Vector3(-0.43f - o * 0.82f, 1.2f, 0.045f);
            if (DoorR != null) DoorR.localPosition = new Vector3(0.43f + o * 0.82f, 1.2f, 0.045f);
        }

        /// <summary>Build at the wall face: position on the floor at the wall plane, yaw so +Z faces into the room.</summary>
        public static ElevatorProp Build(Transform parent, Vector3 position, float yaw)
        {
            var root = new GameObject("Elevator");
            root.transform.SetParent(parent, false);
            root.transform.position = position;
            root.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            var t = root.transform;

            Material metal = MaterialLibrary.Get(MatId.Metal);
            Material emissive = MaterialLibrary.Get(MatId.Emissive);
            Mesh cube = MeshFactory.Cube;

            var interior = MeshFactory.Part("Interior", t, cube, emissive, new Vector3(0f, 1.2f, 0.008f), new Vector3(1.7f, 2.4f, 0.01f), Vector3.zero, false);
            var dl = MeshFactory.Part("DoorL", t, cube, metal, new Vector3(-0.43f, 1.2f, 0.045f), new Vector3(0.86f, 2.4f, 0.05f), Vector3.zero);
            var dr = MeshFactory.Part("DoorR", t, cube, metal, new Vector3(0.43f, 1.2f, 0.045f), new Vector3(0.86f, 2.4f, 0.05f), Vector3.zero);
            MeshFactory.Part("PostL", t, cube, metal, new Vector3(-0.95f, 1.3f, 0.07f), new Vector3(0.16f, 2.6f, 0.14f), Vector3.zero);
            MeshFactory.Part("PostR", t, cube, metal, new Vector3(0.95f, 1.3f, 0.07f), new Vector3(0.16f, 2.6f, 0.14f), Vector3.zero);
            MeshFactory.Part("Header", t, cube, metal, new Vector3(0f, 2.72f, 0.07f), new Vector3(2.06f, 0.24f, 0.14f), Vector3.zero);
            MeshFactory.Part("Sill", t, cube, metal, new Vector3(0f, 0.012f, 0.12f), new Vector3(1.9f, 0.024f, 0.24f), Vector3.zero);
            MeshFactory.Part("IndicatorPanel", t, cube, metal, new Vector3(0f, 2.9f, 0.05f), new Vector3(0.5f, 0.14f, 0.06f), Vector3.zero);
            var lamp = MeshFactory.Part("IndicatorLamp", t, cube, emissive, new Vector3(0f, 2.9f, 0.085f), new Vector3(0.1f, 0.08f, 0.02f), Vector3.zero, false);
            MeshFactory.Part("CallPanel", t, cube, metal, new Vector3(1.25f, 1.15f, 0.02f), new Vector3(0.14f, 0.26f, 0.04f), Vector3.zero);
            var button = MeshFactory.Part("CallButton", t, cube, emissive, new Vector3(1.25f, 1.15f, 0.045f), new Vector3(0.05f, 0.05f, 0.015f), Vector3.zero, false);

            var lightGo = new GameObject("IndicatorLight");
            lightGo.transform.SetParent(t, false);
            lightGo.transform.localPosition = new Vector3(0f, 2.65f, 0.5f);
            var li = lightGo.AddComponent<Light>();
            li.type = LightType.Point;
            li.range = 3.5f;
            li.intensity = 1.2f;
            li.color = Red;
            li.shadows = LightShadows.None;

            // Thin trigger over the doors (in front of the wall collider) so the look raycast finds the
            // elevator. It is thinner than the player's radius, so the camera can never start inside it.
            var col = root.AddComponent<BoxCollider>();
            col.isTrigger = true;
            col.center = new Vector3(0f, 1.3f, 0.1f);
            col.size = new Vector3(2.2f, 2.6f, 0.2f);

            var e = root.AddComponent<ElevatorProp>();
            e.DoorL = dl.transform;
            e.DoorR = dr.transform;
            e.Indicator = lamp.GetComponent<Renderer>();
            e.Button = button.GetComponent<Renderer>();
            e.Interior = interior.GetComponent<Renderer>();
            e.IndicatorLight = li;

            var it = root.AddComponent<Interactable>();
            it.Kind = InteractKind.Elevator;
            it.Elevator = e;
            return e;
        }
    }
}
