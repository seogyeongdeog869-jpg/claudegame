using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// A tall metal locker the player can hide in. Local +Z is the front (door side), origin on the floor.
    /// </summary>
    public class LockerProp : MonoBehaviour
    {
        public const float Width = 0.9f, Height = 2.0f, Depth = 0.6f;

        public Transform Hinge;
        public Renderer[] DoorRenderers;

        float angle;
        float target;
        float closeAt = -1f;
        float speed = 300f;

        /// <summary>Camera position while hiding (inside, just behind the vents).</summary>
        public Vector3 InsideEye => transform.TransformPoint(new Vector3(0f, 1.55f, -0.02f));
        /// <summary>Where the player stands after leaving.</summary>
        public Vector3 ExitPoint => transform.TransformPoint(new Vector3(0f, 0f, 1.05f));
        /// <summary>Where the Rounder stands to rip the door open.</summary>
        public Vector3 FrontPoint => transform.TransformPoint(new Vector3(0f, 0f, 0.95f));
        public float Yaw => transform.eulerAngles.y;

        /// <summary>Door swings open and closes again (entering / leaving).</summary>
        public void Swing()
        {
            target = 85f;
            speed = 420f;
            closeAt = Time.time + 0.35f;
        }

        /// <summary>The Rounder tears the door open.</summary>
        public void BurstOpen()
        {
            SetOccupied(false);
            target = 115f;
            speed = 1400f;
            closeAt = -1f;
        }

        /// <summary>Hide the door while the camera is inside (the slit overlay replaces it).</summary>
        public void SetOccupied(bool occupied)
        {
            if (DoorRenderers == null) return;
            foreach (var r in DoorRenderers) if (r != null) r.enabled = !occupied;
        }

        void Update()
        {
            if (closeAt > 0f && Time.time >= closeAt)
            {
                target = 0f;
                speed = 300f;
                closeAt = -1f;
            }
            angle = Mathf.MoveTowards(angle, target, speed * Time.deltaTime);
            if (Hinge != null) Hinge.localRotation = Quaternion.Euler(0f, -angle, 0f);
        }

        public static LockerProp Build(Transform parent, Vector3 position, float yaw, string name)
        {
            var root = new GameObject(name);
            root.transform.SetParent(parent, false);
            root.transform.position = position;
            root.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            var t = root.transform;

            Material body = MaterialLibrary.Get(MatId.LockerBody);
            Material door = MaterialLibrary.Get(MatId.LockerDoor);
            Material metal = MaterialLibrary.Get(MatId.Metal);
            Mesh cube = MeshFactory.Cube;

            MeshFactory.Part("Back", t, cube, body, new Vector3(0f, 1.0f, -0.28f), new Vector3(Width, Height, 0.04f), Vector3.zero);
            MeshFactory.Part("Left", t, cube, body, new Vector3(-0.43f, 1.0f, 0f), new Vector3(0.04f, Height, Depth), Vector3.zero);
            MeshFactory.Part("Right", t, cube, body, new Vector3(0.43f, 1.0f, 0f), new Vector3(0.04f, Height, Depth), Vector3.zero);
            MeshFactory.Part("Top", t, cube, body, new Vector3(0f, 1.98f, 0f), new Vector3(Width, 0.04f, Depth), Vector3.zero);
            MeshFactory.Part("Base", t, cube, body, new Vector3(0f, 0.05f, 0f), new Vector3(Width, 0.1f, Depth), Vector3.zero);

            var hinge = MeshFactory.Pivot("Hinge", t, new Vector3(-0.42f, 0f, 0.29f), Vector3.zero);
            var panel = MeshFactory.Part("Door", hinge, cube, door, new Vector3(0.42f, 1.03f, 0f), new Vector3(0.84f, 1.9f, 0.025f), Vector3.zero);
            var handle = MeshFactory.Part("Handle", hinge, cube, metal, new Vector3(0.76f, 1.05f, 0.025f), new Vector3(0.03f, 0.14f, 0.03f), Vector3.zero);

            var col = root.AddComponent<BoxCollider>();
            col.center = new Vector3(0f, 1f, 0f);
            col.size = new Vector3(Width, Height, Depth);

            var locker = root.AddComponent<LockerProp>();
            locker.Hinge = hinge;
            locker.DoorRenderers = new Renderer[] { panel.GetComponent<Renderer>(), handle.GetComponent<Renderer>() };

            var it = root.AddComponent<Interactable>();
            it.Kind = InteractKind.Locker;
            it.Locker = locker;
            return locker;
        }
    }
}
