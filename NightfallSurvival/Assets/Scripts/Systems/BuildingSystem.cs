using UnityEngine;
using UnityEngine.EventSystems;

namespace Nightfall
{
    /// 건설 배치: 구조물 아이템 선택 중 고스트 표시 → 그리드 스냅 → 좌클릭 설치. 계약 §6.
    public class BuildingSystem : MonoBehaviour
    {
        public static BuildingSystem I;

        public bool Placing { get; private set; }

        GameObject ghost;
        SpriteRenderer ghostSR;
        string ghostId;

        const float PLACE_RANGE = 3.5f;

        void Awake() { I = this; }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing || GameManager.I.Paused)
            {
                ClearGhost();
                return;
            }

            // 선택 아이템이 구조물(수량>0)일 때만 배치 모드 (SelectedDef가 수량 0이면 null)
            ItemDef def = Inventory.I != null ? Inventory.I.SelectedDef : null;
            if (def == null || def.type != ItemType.Structure || PlayerController.I == null)
            {
                ClearGhost();
                return;
            }

            Placing = true;
            if (ghost == null || ghostId != def.id) BuildGhost(def);

            // 1u 그리드 스냅
            Vector2 m = CameraController.MouseWorld;
            Vector2 pos = new Vector2(Mathf.Round(m.x), Mathf.Round(m.y));
            ghost.transform.position = new Vector3(pos.x, pos.y, 0f);

            bool valid = IsValid(def, pos);
            if (ghostSR != null)
            {
                ghostSR.color = valid ? new Color(0.3f, 1f, 0.4f, 0.5f) : new Color(1f, 0.3f, 0.3f, 0.5f);
                ghostSR.sortingOrder = SpriteFactory.SortOrder(pos.y, 100);
            }

            // 설치
            bool overUI = EventSystem.current != null && EventSystem.current.IsPointerOverGameObject();
            if (valid && !overUI && Input.GetMouseButtonDown(0))
            {
                if (Inventory.I.Consume(def.id, 1))
                {
                    Structure.Place(def.id, pos);
                    EffectsHost.Burst(pos, new Color(0.9f, 0.85f, 0.6f), 8, 2.4f, 0.4f, 0.1f);
                }
            }
        }

        bool IsValid(ItemDef def, Vector2 pos)
        {
            // 겹침/경계
            if (WorldCollision.Blocked(pos, def.structRadius)) return false;

            // 기존 구조물과 최소 간격 (비-Blocking 구조물끼리 겹침 방지)
            for (int i = 0; i < Structure.All.Count; i++)
            {
                var s = Structure.All[i];
                if (s == null || s.Hp <= 0f) continue;
                if ((s.Pos - pos).magnitude < s.Radius + def.structRadius) return false;
            }

            // 플레이어 사거리/겹침
            Vector2 pp = PlayerController.I.Pos;
            if ((pp - pos).magnitude > PLACE_RANGE) return false;
            if ((pp - pos).magnitude < 0.7f) return false;

            // 몬스터 겹침
            for (int i = 0; i < Monster.All.Count; i++)
            {
                var mo = Monster.All[i];
                if (mo != null && (mo.Pos - pos).magnitude < 0.8f) return false;
            }
            return true;
        }

        void BuildGhost(ItemDef def)
        {
            ClearGhost();
            ghostId = def.id;
            ghost = new GameObject("ghost");
            if (GameManager.I != null && GameManager.I.FxRoot != null)
                ghost.transform.SetParent(GameManager.I.FxRoot, false);

            // 간단한 대표 형상 (사각/삼각)
            Sprite s = def.id == "spike_trap"
                ? SpriteFactory.Triangle(Color.white, 28)
                : SpriteFactory.Rect(Color.white, 30, 30);
            ghostSR = SpriteFactory.NewSR(ghost.transform, s, Vector2.zero,
                def.structRadius * 2f, 100, new Color(0.3f, 1f, 0.4f, 0.5f), "ghostSR");
        }

        void ClearGhost()
        {
            Placing = false;
            ghostId = null;
            if (ghost != null) { Destroy(ghost); ghost = null; ghostSR = null; }
        }
    }
}
