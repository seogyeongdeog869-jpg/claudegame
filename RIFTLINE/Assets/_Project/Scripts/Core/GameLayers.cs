using UnityEngine;

namespace Riftline
{
    /// <summary>Fixed layer indices. Names are cosmetic (set by the editor setup); physics uses the indices.</summary>
    public static class GameLayers
    {
        public const int World = 0;
        public const int Character = 8;
        public const int Hitbox = 9;
        public const int Ability = 10;
        public const int Ragdoll = 11;
        public const int Debris = 12;
        public const int Barrier = 13;

        public const int SolidMask = (1 << World) | (1 << Ability);
        public const int ShotMask = (1 << World) | (1 << Ability) | (1 << Hitbox);

        public static readonly (int index, string name)[] Named =
        {
            (Character, "Character"), (Hitbox, "Hitbox"), (Ability, "Ability"), (Ragdoll, "Ragdoll"), (Debris, "Debris"), (Barrier, "Barrier")
        };

        public static void ConfigurePhysics()
        {
            for (int i = 0; i < 32; i++)
            {
                Physics.IgnoreLayerCollision(Hitbox, i, true);
                Physics.IgnoreLayerCollision(Barrier, i, i != Character);
            }
            Physics.IgnoreLayerCollision(Ragdoll, Character, true);
            Physics.IgnoreLayerCollision(Debris, Character, true);
            Physics.IgnoreLayerCollision(Debris, Debris, true);
            Physics.IgnoreLayerCollision(Debris, Ragdoll, true);
            Physics.queriesHitTriggers = false;
        }

        public static void SetLayerRecursive(GameObject go, int layer)
        {
            go.layer = layer;
            foreach (Transform child in go.transform)
                SetLayerRecursive(child.gameObject, layer);
        }
    }
}
