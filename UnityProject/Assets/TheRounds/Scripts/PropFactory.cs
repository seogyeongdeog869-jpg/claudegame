using UnityEngine;

namespace TheRounds
{
    /// <summary>Builders for set dressing and pickups, all made of procedural primitives.</summary>
    public static class PropFactory
    {
        static GameObject Root(Transform parent, string name, Vector3 pos, float yaw)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            return go;
        }

        static void Box(GameObject go, Vector3 center, Vector3 size, bool trigger = false)
        {
            var c = go.AddComponent<BoxCollider>();
            c.center = center;
            c.size = size;
            c.isTrigger = trigger;
        }

        /// <summary>Hospital bed. Local Z = long axis, origin on the floor at the bed centre.</summary>
        public static GameObject Bed(Transform parent, Vector3 pos, float yaw, System.Random rng)
        {
            var go = Root(parent, "Bed", pos, yaw);
            var t = go.transform;
            var metal = MaterialLibrary.Get(MatId.Metal);
            var fabric = MaterialLibrary.Get(MatId.Fabric);
            Mesh cube = MeshFactory.Cube;
            for (int i = 0; i < 4; i++)
            {
                float x = (i % 2 == 0 ? -0.4f : 0.4f), z = (i < 2 ? -0.92f : 0.92f);
                MeshFactory.Part("Leg", t, cube, metal, new Vector3(x, 0.24f, z), new Vector3(0.04f, 0.48f, 0.04f), Vector3.zero);
            }
            MeshFactory.Part("Frame", t, cube, metal, new Vector3(0f, 0.46f, 0f), new Vector3(0.86f, 0.06f, 1.94f), Vector3.zero);
            MeshFactory.Part("Mattress", t, cube, fabric, new Vector3(0f, 0.56f, 0.02f), new Vector3(0.82f, 0.14f, 1.86f), Vector3.zero);
            MeshFactory.Part("Pillow", t, cube, fabric, new Vector3(0f, 0.66f, -0.72f), new Vector3(0.56f, 0.09f, 0.32f), new Vector3(-6f, 0f, 0f));
            // rumpled sheet hanging off one side
            MeshFactory.Part("Sheet", t, cube, fabric, new Vector3(0.43f, 0.42f, 0.25f), new Vector3(0.02f, 0.36f, 1.1f), new Vector3(0f, 0f, 8f));
            MeshFactory.Part("Head", t, cube, metal, new Vector3(0f, 0.7f, -0.97f), new Vector3(0.86f, 0.5f, 0.04f), Vector3.zero);
            MeshFactory.Part("Foot", t, cube, metal, new Vector3(0f, 0.6f, 0.97f), new Vector3(0.86f, 0.3f, 0.04f), Vector3.zero);
            MeshFactory.Part("RailL", t, cube, metal, new Vector3(-0.44f, 0.72f, -0.2f), new Vector3(0.03f, 0.03f, 1.0f), Vector3.zero);
            Box(go, new Vector3(0f, 0.4f, 0f), new Vector3(0.9f, 0.8f, 2f));
            return go;
        }

        public static GameObject Wheelchair(Transform parent, Vector3 pos, float yaw)
        {
            var go = Root(parent, "Wheelchair", pos, yaw);
            var t = go.transform;
            var metal = MaterialLibrary.Get(MatId.Metal);
            var fabric = MaterialLibrary.Get(MatId.Fabric);
            Mesh cube = MeshFactory.Cube, cyl = MeshFactory.Cylinder;
            MeshFactory.Part("Seat", t, cube, fabric, new Vector3(0f, 0.48f, 0f), new Vector3(0.46f, 0.05f, 0.44f), Vector3.zero);
            MeshFactory.Part("Back", t, cube, fabric, new Vector3(0f, 0.75f, -0.22f), new Vector3(0.46f, 0.5f, 0.04f), new Vector3(-10f, 0f, 0f));
            MeshFactory.Part("WheelL", t, cyl, metal, new Vector3(-0.28f, 0.3f, -0.08f), new Vector3(0.6f, 0.03f, 0.6f), new Vector3(0f, 0f, 90f));
            MeshFactory.Part("WheelR", t, cyl, metal, new Vector3(0.28f, 0.3f, -0.08f), new Vector3(0.6f, 0.03f, 0.6f), new Vector3(0f, 0f, 90f));
            MeshFactory.Part("CasterL", t, cyl, metal, new Vector3(-0.2f, 0.07f, 0.25f), new Vector3(0.14f, 0.03f, 0.14f), new Vector3(0f, 0f, 90f));
            MeshFactory.Part("CasterR", t, cyl, metal, new Vector3(0.2f, 0.07f, 0.25f), new Vector3(0.14f, 0.03f, 0.14f), new Vector3(0f, 0f, 90f));
            MeshFactory.Part("ArmL", t, cube, metal, new Vector3(-0.25f, 0.68f, 0f), new Vector3(0.03f, 0.03f, 0.4f), Vector3.zero);
            MeshFactory.Part("ArmR", t, cube, metal, new Vector3(0.25f, 0.68f, 0f), new Vector3(0.03f, 0.03f, 0.4f), Vector3.zero);
            MeshFactory.Part("Rest", t, cube, metal, new Vector3(0f, 0.15f, 0.3f), new Vector3(0.36f, 0.02f, 0.12f), Vector3.zero);
            Box(go, new Vector3(0f, 0.5f, 0f), new Vector3(0.65f, 1f, 0.7f));
            return go;
        }

        public static GameObject IVStand(Transform parent, Vector3 pos, float yaw)
        {
            var go = Root(parent, "IVStand", pos, yaw);
            var t = go.transform;
            var metal = MaterialLibrary.Get(MatId.Metal);
            var bag = MaterialLibrary.Get(MatId.MonsterMouth); // dark red: a blood bag
            Mesh cube = MeshFactory.Cube, cyl = MeshFactory.Cylinder;
            MeshFactory.Part("Pole", t, cyl, metal, new Vector3(0f, 0.95f, 0f), new Vector3(0.03f, 1.9f, 0.03f), Vector3.zero);
            for (int i = 0; i < 4; i++)
                MeshFactory.Part("Foot", t, cube, metal, new Vector3(0f, 0.04f, 0f), new Vector3(0.5f, 0.03f, 0.04f), new Vector3(0f, i * 45f, 0f));
            MeshFactory.Part("Hook", t, cube, metal, new Vector3(0f, 1.86f, 0f), new Vector3(0.3f, 0.02f, 0.02f), Vector3.zero);
            MeshFactory.Part("Bag", t, cube, bag, new Vector3(0.12f, 1.66f, 0f), new Vector3(0.12f, 0.2f, 0.04f), new Vector3(0f, 0f, 4f));
            MeshFactory.Part("Tube", t, cyl, bag, new Vector3(0.13f, 1.2f, 0f), new Vector3(0.008f, 0.75f, 0.008f), new Vector3(0f, 0f, 3f), false);
            Box(go, new Vector3(0f, 0.9f, 0f), new Vector3(0.3f, 1.8f, 0.3f));
            return go;
        }

        public static GameObject TippedChair(Transform parent, Vector3 pos, float yaw)
        {
            var go = Root(parent, "Chair", pos, yaw);
            var body = MeshFactory.Pivot("Body", go.transform, new Vector3(0f, 0.22f, 0f), new Vector3(0f, 0f, 90f));
            var metal = MaterialLibrary.Get(MatId.Metal);
            var fabric = MaterialLibrary.Get(MatId.Fabric);
            Mesh cube = MeshFactory.Cube;
            MeshFactory.Part("Seat", body, cube, fabric, new Vector3(0f, 0.0f, 0f), new Vector3(0.42f, 0.04f, 0.42f), Vector3.zero);
            MeshFactory.Part("Back", body, cube, fabric, new Vector3(0f, 0.25f, -0.2f), new Vector3(0.42f, 0.46f, 0.03f), Vector3.zero);
            for (int i = 0; i < 4; i++)
            {
                float x = i % 2 == 0 ? -0.19f : 0.19f, z = i < 2 ? -0.19f : 0.19f;
                MeshFactory.Part("Leg", body, cube, metal, new Vector3(x, -0.22f, z), new Vector3(0.025f, 0.44f, 0.025f), Vector3.zero);
            }
            Box(go, new Vector3(0f, 0.22f, 0f), new Vector3(0.5f, 0.44f, 0.5f));
            return go;
        }

        public static GameObject Cart(Transform parent, Vector3 pos, float yaw)
        {
            var go = Root(parent, "Cart", pos, yaw);
            var t = go.transform;
            var metal = MaterialLibrary.Get(MatId.Metal);
            var body = MaterialLibrary.Get(MatId.LockerBody);
            var paper = MaterialLibrary.Get(MatId.Paper);
            Mesh cube = MeshFactory.Cube, cyl = MeshFactory.Cylinder;
            MeshFactory.Part("Body", t, cube, body, new Vector3(0f, 0.5f, 0f), new Vector3(0.7f, 0.8f, 0.45f), Vector3.zero);
            for (int i = 0; i < 3; i++)
                MeshFactory.Part("Drawer", t, cube, metal, new Vector3(0f, 0.3f + i * 0.24f, 0.228f), new Vector3(0.6f, 0.012f, 0.01f), Vector3.zero);
            MeshFactory.Part("Top", t, cube, metal, new Vector3(0f, 0.915f, 0f), new Vector3(0.74f, 0.03f, 0.49f), Vector3.zero);
            MeshFactory.Part("Files", t, cube, paper, new Vector3(0.1f, 0.95f, 0.03f), new Vector3(0.3f, 0.04f, 0.22f), new Vector3(0f, 12f, 0f));
            for (int i = 0; i < 4; i++)
            {
                float x = i % 2 == 0 ? -0.3f : 0.3f, z = i < 2 ? -0.18f : 0.18f;
                MeshFactory.Part("Wheel", t, cyl, metal, new Vector3(x, 0.05f, z), new Vector3(0.09f, 0.03f, 0.09f), new Vector3(0f, 0f, 90f));
            }
            Box(go, new Vector3(0f, 0.48f, 0f), new Vector3(0.75f, 0.96f, 0.5f));
            return go;
        }

        /// <summary>Loose sheet of paper on the floor (no collider).</summary>
        public static void FloorPaper(Transform parent, Vector3 pos, float yaw)
        {
            MeshFactory.Part("Paper", parent, MeshFactory.Quad, MaterialLibrary.Get(MatId.Paper),
                pos + Vector3.up * 0.006f, new Vector3(0.21f, 0.3f, 1f), new Vector3(-90f, yaw, 0f), false);
        }

        // ------------------------------------------------------------------ pickups
        public static Interactable Fuse(Transform parent, Vector3 pos, float yaw, int index)
        {
            var go = Root(parent, "Fuse_" + index, pos, yaw);
            var t = go.transform;
            var glass = MeshFactory.Part("Glass", t, MeshFactory.Cylinder, MaterialLibrary.Get(MatId.PickupGlow),
                new Vector3(0f, 0.055f, 0f), new Vector3(0.1f, 0.2f, 0.1f), new Vector3(0f, 0f, 90f), false);
            var metal = MaterialLibrary.Get(MatId.Metal);
            MeshFactory.Part("CapA", t, MeshFactory.Cylinder, metal, new Vector3(-0.115f, 0.055f, 0f), new Vector3(0.115f, 0.04f, 0.115f), new Vector3(0f, 0f, 90f));
            MeshFactory.Part("CapB", t, MeshFactory.Cylinder, metal, new Vector3(0.115f, 0.055f, 0f), new Vector3(0.115f, 0.04f, 0.115f), new Vector3(0f, 0f, 90f));

            var lg = new GameObject("Glow");
            lg.transform.SetParent(t, false);
            lg.transform.localPosition = new Vector3(0f, 0.35f, 0f);
            var li = lg.AddComponent<Light>();
            li.type = LightType.Point;
            li.range = 2.4f;
            li.intensity = 1f;
            li.color = new Color(1f, 0.6f, 0.25f);
            li.shadows = LightShadows.None;

            var glow = go.AddComponent<PickupGlow>();
            glow.Glow = li;
            glow.Glass = glass.GetComponent<Renderer>();
            glow.Color = new Color(1f, 0.58f, 0.2f);
            glow.BaseIntensity = 1f;

            var sc = go.AddComponent<SphereCollider>();
            sc.isTrigger = true;
            sc.center = new Vector3(0f, 0.12f, 0f);
            sc.radius = 0.38f;

            var it = go.AddComponent<Interactable>();
            it.Kind = InteractKind.Fuse;
            it.Index = index;
            return it;
        }

        public static Interactable Battery(Transform parent, Vector3 pos, float yaw, int index)
        {
            var go = Root(parent, "Battery_" + index, pos, yaw);
            var t = go.transform;
            MeshFactory.Part("Cell", t, MeshFactory.Cube, MaterialLibrary.Get(MatId.Battery), new Vector3(0f, 0.08f, 0f), new Vector3(0.11f, 0.16f, 0.11f), Vector3.zero);
            var metal = MaterialLibrary.Get(MatId.Metal);
            MeshFactory.Part("TermA", t, MeshFactory.Cylinder, metal, new Vector3(-0.025f, 0.175f, 0f), new Vector3(0.02f, 0.03f, 0.02f), Vector3.zero);
            MeshFactory.Part("TermB", t, MeshFactory.Cylinder, metal, new Vector3(0.025f, 0.175f, 0f), new Vector3(0.02f, 0.03f, 0.02f), Vector3.zero);
            var led = MeshFactory.Part("Led", t, MeshFactory.Cube, MaterialLibrary.Get(MatId.Emissive), new Vector3(0f, 0.13f, 0.056f), new Vector3(0.015f, 0.015f, 0.004f), Vector3.zero, false);

            var lg = new GameObject("Glow");
            lg.transform.SetParent(t, false);
            lg.transform.localPosition = new Vector3(0f, 0.3f, 0.1f);
            var li = lg.AddComponent<Light>();
            li.type = LightType.Point;
            li.range = 1.5f;
            li.intensity = 0.6f;
            li.color = new Color(0.5f, 1f, 0.55f);
            li.shadows = LightShadows.None;

            var glow = go.AddComponent<PickupGlow>();
            glow.Glow = li;
            glow.Glass = led.GetComponent<Renderer>();
            glow.Color = new Color(0.3f, 1f, 0.4f);
            glow.BaseIntensity = 0.6f;

            var sc = go.AddComponent<SphereCollider>();
            sc.isTrigger = true;
            sc.center = new Vector3(0f, 0.12f, 0f);
            sc.radius = 0.35f;

            var it = go.AddComponent<Interactable>();
            it.Kind = InteractKind.Battery;
            it.Index = index;
            return it;
        }

        /// <summary>Bedside cabinet against a wall with a note lying on top. Local +Z faces away from the wall.</summary>
        public static Interactable NoteStand(Transform parent, Vector3 pos, float yaw, int index)
        {
            var go = Root(parent, "Note_" + index, pos, yaw);
            var t = go.transform;
            var cab = MeshFactory.Part("Cabinet", t, MeshFactory.Cube, MaterialLibrary.Get(MatId.LockerBody), new Vector3(0f, 0.375f, 0f), new Vector3(0.5f, 0.75f, 0.45f), Vector3.zero);
            MeshFactory.Part("Drawer", t, MeshFactory.Cube, MaterialLibrary.Get(MatId.Metal), new Vector3(0f, 0.6f, 0.226f), new Vector3(0.4f, 0.012f, 0.01f), Vector3.zero);
            var cabCol = cab.AddComponent<BoxCollider>();
            cabCol.size = Vector3.one;
            MeshFactory.Part("Paper", t, MeshFactory.Quad, MaterialLibrary.Get(MatId.Paper), new Vector3(0.02f, 0.753f, 0.02f),
                new Vector3(0.21f, 0.3f, 1f), new Vector3(-90f, 17f + index * 23f, 0f), false);
            Box(go, new Vector3(0f, 0.86f, 0f), new Vector3(0.5f, 0.22f, 0.45f), true);

            var it = go.AddComponent<Interactable>();
            it.Kind = InteractKind.Note;
            it.Index = index;
            return it;
        }
    }
}
