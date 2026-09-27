using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Puts a ragdoll to sleep (kinematic) after it settles, so corpses cost nothing.</summary>
    public class RagdollFreezer : MonoBehaviour
    {
        public List<Rigidbody> Bodies;
        float timer;

        void Update()
        {
            timer += Time.deltaTime;
            if (timer < 6f) return;
            foreach (var rb in Bodies)
                if (rb != null) rb.isKinematic = true;
            enabled = false;
        }
    }
}
