using UnityEngine;

namespace Nightfall
{
    public enum GameState { Title, Playing, GameOver }

    /// 전역 게임 상태(타이틀/플레이/게임오버), 일차 진행, 일시정지, 서브시스템 생성을 담당.
    public class GameManager : MonoBehaviour
    {
        public static GameManager I;

        public GameState State { get; private set; }   // 초기 Title
        public int Day { get; private set; }           // 1부터
        public bool Paused { get; private set; }
        public Transform WorldRoot;                    // 바닥/노드/구조물 부모
        public Transform EntityRoot;                   // 몬스터/드롭/발사체/동물/플레이어 부모
        public Transform FxRoot;                       // 파티클/팝업 부모
        public int BestDay { get; private set; }       // PlayerPrefs "nf_best"

        const string BEST_KEY = "nf_best";

        void Awake()
        {
            if (I != null && I != this) { Destroy(gameObject); return; }
            I = this;
            State = GameState.Title;
            Day = 1;
            Paused = false;
            Time.timeScale = 1f;
            BestDay = PlayerPrefs.GetInt(BEST_KEY, 0);

            // ── 서브시스템 생성 (계약 §2 순서 고정) ──
            CameraController.Ensure();                                    // 1. 카메라
            Child("FX").gameObject.AddComponent<EffectsHost>();           // 2. 이펙트
            Child("DayNight").gameObject.AddComponent<DayNightCycle>();   // 3. 낮밤 사이클
            Child("Inventory").gameObject.AddComponent<Inventory>();      // 4. 인벤토리
            Transform world = Child("World");                             // 5. 월드 (WorldRoot = 이 GO)
            WorldRoot = world;
            world.gameObject.AddComponent<WorldGenerator>();
            Child("Spawner").gameObject.AddComponent<MonsterSpawner>();   // 6. 스포너
            Child("Building").gameObject.AddComponent<BuildingSystem>();  // 7. 건설
            GameHUD.Ensure();                                             // 8. HUD
            EntityRoot = Child("Entities");                               // 9. 빈 루트들
            FxRoot = Child("Fx");
        }

        // 빈 자식 GameObject 생성 헬퍼
        Transform Child(string name)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            return go.transform;
        }

        void Update()
        {
            if (Input.GetKeyDown(KeyCode.Escape)) TogglePause();
            if (State == GameState.GameOver && Input.GetKeyDown(KeyCode.R)) StartGame();
            if (State == GameState.Title && (Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.Space))) StartGame();
        }

        /// (재)시작 — 어떤 상태에서 불려도 안전하다.
        public void StartGame()
        {
            ClearWorld();
            Day = 1;
            if (Inventory.I != null) Inventory.I.ResetAll();
            if (WorldGenerator.I != null) WorldGenerator.I.Generate();
            PlayerController.Create(Vector2.zero, EntityRoot);
            if (DayNightCycle.I != null) DayNightCycle.I.ResetToDay();
            State = GameState.Playing;
            GameEvents.FireDayStart(1);
        }

        /// 새벽 종료 시 DayNightCycle이 호출한다.
        public void NextDay()
        {
            Day++;
            if (Day > BestDay) { BestDay = Day; SaveBest(); }
            GameEvents.FireDayStart(Day);
            if (WorldGenerator.I != null) WorldGenerator.I.OnNewDay();
        }

        public void GameOver()
        {
            if (State == GameState.GameOver) return;
            State = GameState.GameOver;
            if (Day > BestDay) BestDay = Day;
            SaveBest();
            Paused = false;
            Time.timeScale = 1f;   // 히트스톱/일시정지 잔여값 복구
        }

        public void TogglePause()
        {
            if (State != GameState.Playing) return;
            Paused = !Paused;
            Time.timeScale = Paused ? 0f : 1f;
        }

        void SaveBest()
        {
            PlayerPrefs.SetInt(BEST_KEY, BestDay);
            PlayerPrefs.Save();
        }

        // 월드 리셋: 엔티티 전부 제거 (바닥 재생성은 WorldGenerator.Generate가 담당)
        void ClearWorld()
        {
            Monster.ClearAll();
            Projectile.ClearAll();
            DroppedItem.ClearAll();
            Animal.ClearAll();
            ResourceNode.ClearAll();
            Structure.ClearAll();
            if (PlayerController.I != null) Destroy(PlayerController.I.gameObject);
            Paused = false;
            Time.timeScale = 1f;
        }
    }
}
