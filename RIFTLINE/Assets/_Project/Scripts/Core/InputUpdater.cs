using UnityEngine;

namespace Riftline
{
    [DefaultExecutionOrder(-1000)]
    public class InputUpdater : MonoBehaviour
    {
        void Update() => GameInput.Update();
        void LateUpdate() => GameInput.EndFrame();
    }
}
