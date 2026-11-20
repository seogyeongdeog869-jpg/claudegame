using UnityEngine;

namespace TheRounds
{
    /// <summary>Anything the player can use with E. Found by the player's 2.5 m look raycast.</summary>
    public class Interactable : MonoBehaviour
    {
        public InteractKind Kind;
        public int Index;
        public bool Consumed;
        public LockerProp Locker;
        public ElevatorProp Elevator;

        public string Prompt
        {
            get
            {
                switch (Kind)
                {
                    case InteractKind.Fuse: return L.T("[E] 퓨즈 줍기", "[E] Take fuse");
                    case InteractKind.Battery: return L.T("[E] 배터리 줍기", "[E] Take battery");
                    case InteractKind.Note: return L.T("[E] 쪽지 읽기", "[E] Read note");
                    case InteractKind.Locker: return L.T("[E] 사물함에 숨기", "[E] Hide in locker");
                    case InteractKind.Elevator:
                        return Elevator != null && Elevator.Powered
                            ? L.T("[E] 엘리베이터 타기", "[E] Take the elevator")
                            : L.T("[E] 엘리베이터 (전원 없음)", "[E] Elevator (no power)");
                }
                return "";
            }
        }

        /// <summary>Remove a picked-up item from the world.</summary>
        public void Consume()
        {
            Consumed = true;
            gameObject.SetActive(false);
        }
    }
}
