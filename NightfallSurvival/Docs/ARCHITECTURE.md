# NIGHTFALL SURVIVAL — Unity 구현 아키텍처 계약 (CONTRACT)

이 문서는 **구현 계약**이다. 모든 파일은 여기 명시된 public API 시그니처를 **정확히** 구현해야 한다.
다른 시스템의 코드를 호출할 때는 반드시 이 문서의 시그니처만 사용한다. (내부 구현은 자유)

기획 수치·테이블의 원본은 저장소 루트의 `DESIGN.md`. 이 문서와 충돌하면 **이 문서가 우선**한다.

---

## 0. 전역 규칙 (모든 파일 공통)

1. **네임스페이스**: 모든 클래스는 `namespace Nightfall { ... }` 안에.
2. **C# 7.0 문법만 사용** (검증 컴파일러가 mcs이므로):
   - 허용: `out var`, 문자열 보간 `$""`, expression-bodied member, 람다, LINQ 없이(성능+호환) 수동 루프 권장
   - 금지: switch expression, `??=`, using declaration, 튜플 `(a,b)`, `default` 리터럴, record, 패턴매칭 `is T t`는 허용(C#7), range/index `..`, TMP/새 Input System
3. **Unity 물리 금지**: Rigidbody2D/Collider2D/Physics2D 사용 금지. 모든 충돌은 거리 기반 수동 판정 (`WorldCollision` 참조).
4. **에셋 파일 0개**: 스프라이트는 전부 `SpriteFactory`로 런타임 생성. `Resources.Load` 금지(내장 폰트 `Resources.GetBuiltinResource`만 예외). `[SerializeField]`/Inspector 의존 금지 — 전부 코드에서 `new GameObject()` + `AddComponent`.
5. **금지 컴포넌트**: ParticleSystem, Animator, AudioSource, LineRenderer, TrailRenderer, NavMesh, TextMeshPro. 허용: SpriteRenderer, Camera, Transform, TextMesh(월드 텍스트), UGUI(Canvas/Text/Image/Button/ScrollRect/Mask/EventSystem).
6. **싱글턴 패턴**: `public static Xxx I;` — `Awake()`에서 `I = this;`. 생성 순서는 §2 GameManager 참조.
7. **정적 리스트 레지스트리**: 엔티티 클래스(Monster, ResourceNode, DroppedItem, Structure, Projectile, Animal)는
   `public static readonly List<T> All = new List<T>();` 를 갖고, `Awake`에서 `All.Add(this)`, `OnDestroy`에서 `All.Remove(this)`.
   또한 `public static void ClearAll()` — 리스트 순회하며 `Object.Destroy(gameObject)` 후 `All.Clear()` (역순 순회 또는 복사본 순회로 안전하게).
8. **이벤트 구독 규칙**: `GameEvents`의 정적 이벤트는 **영속 싱글턴(HUD, Spawner 등 GameManager가 만든 것)만** 구독한다.
   엔티티(몬스터 등)는 절대 구독하지 않고 매 프레임 `DayNightCycle.I.Phase` 등을 폴링한다. (파괴 시 leak 방지)
9. **상태 게이트**: 게임플레이 Update 로직 최상단에
   `if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;`
   (HUD/타이틀 등 UI는 예외 — 자체 상태 분기)
10. **이동/시간**: 이동·타이머는 전부 `Time.deltaTime`. 일시정지는 `Time.timeScale = 0`으로 처리하므로 게임플레이에 unscaled time 금지 (HitStop/UI 페이드만 예외적으로 `WaitForSecondsRealtime` 허용).
11. **좌표/스케일**: 월드 1유닛 = 32px 스프라이트 (`Config.PPU = 32`). 월드는 중심 (0,0), 폭 `Config.WORLD_W`, 높이 `Config.WORLD_H`. 위치는 `Vector2` 기준(транform.position 캐스팅).
12. **렌더 정렬**: y가 작을수록(아래일수록) 앞에 그린다.
    `SpriteFactory.SortOrder(float y, int offset = 0)` = `-(int)(y * 10) + offset` 사용.
    고정 레이어: 바닥 −10000 / 바닥 장식 −9000 / 그림자·함정 −500 오프셋 / 일반 엔티티 0 / 밤 틴트 오버레이 5000 / 월드 텍스트 팝업 6000. UI는 UGUI 캔버스(sortingOrder 10 이상)라 별도.
13. **한글 텍스트**: UI 텍스트는 반드시 `UIFactory.DefaultFont()` 사용 (OS 폰트 폴백 내장). 아이콘은 이모지 금지 — `ItemDef.icon`(■●▲◆ 등 단순 도형 문자) + `ItemDef.color` 착색으로 표현.
14. **랜덤**: `UnityEngine.Random` 사용 (`Random.value`, `Random.Range`).
15. 파일당 클래스 1~2개, 이 문서에 명시된 파일 경로에 정확히 저장.

---

## 1. 파일 소유권 맵

| 담당 | 파일 |
|------|------|
| (완료, 수정 금지) | `Core/GameConfig.cs`, `Core/GameEvents.cs`, `Data/GameData.cs`, `Util/SpriteFactory.cs` |
| CORE | `Core/GameBootstrap.cs`, `Core/GameManager.cs`, `Core/DayNightCycle.cs`, `Core/CameraController.cs`, `FX/EffectsHost.cs` |
| PLAYER | `Player/PlayerController.cs`, `Player/PlayerStats.cs`, `Player/PlayerCombat.cs` |
| WORLD | `World/WorldGenerator.cs`, `World/ResourceNode.cs`, `World/DroppedItem.cs`, `World/Animal.cs`, `World/WorldCollision.cs` |
| ENEMY | `Enemies/Monster.cs`, `Enemies/MonsterSpawner.cs`, `Enemies/Projectile.cs` |
| SYSTEMS | `Systems/Inventory.cs`, `Systems/Crafting.cs`, `Systems/BuildingSystem.cs`, `World/Structure.cs` |
| UI | `UI/UIFactory.cs`, `UI/GameHUD.cs`, `UI/CraftingPanel.cs` |

(모든 경로는 `NightfallSurvival/Assets/Scripts/` 하위)

---

## 2. CORE

### `Core/GameBootstrap.cs`
```csharp
public static class GameBootstrap {
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    static void Boot();   // GameManager.I != null이면 return; new GameObject("Nightfall").AddComponent<GameManager>();
}
```
빈 씬 어디서든 Play만 누르면 게임이 뜨게 하는 장치.

### `Core/GameManager.cs`
```csharp
public enum GameState { Title, Playing, GameOver }

public class GameManager : MonoBehaviour {
    public static GameManager I;
    public GameState State { get; private set; }   // 초기 Title
    public int Day { get; private set; }           // 1부터
    public bool Paused { get; private set; }
    public Transform WorldRoot;    // 바닥/노드/구조물 부모
    public Transform EntityRoot;   // 몬스터/드롭/발사체/동물/플레이어 부모
    public Transform FxRoot;       // 파티클/팝업 부모
    public int BestDay { get; private set; }       // PlayerPrefs "nf_best"

    public void StartGame();   // (재)시작: ClearWorld → Day=1 → Inventory.I.ResetAll() → WorldGenerator.I.Generate()
                               // → 플레이어 생성 PlayerController.Create(Vector2.zero, EntityRoot)
                               // → DayNightCycle.I.ResetToDay() → State=Playing → GameEvents.OnDayStart(1) 발화
    public void NextDay();     // Day++ → BestDay 갱신/저장 → GameEvents.OnDayStart(Day) → WorldGenerator.I.OnNewDay()
    public void GameOver();    // State=GameOver, BestDay 저장, Time.timeScale=1 복구
    public void TogglePause(); // Playing일 때만. Time.timeScale 0/1
}
```
`Awake()` 생성 순서 (자식 GameObject에 AddComponent, 이 순서 고정):
1. `CameraController.Ensure()`
2. `EffectsHost` (자식 GO "FX")
3. `DayNightCycle` (자식 GO "DayNight")
4. `Inventory` (자식 GO "Inventory")
5. `WorldGenerator` (자식 GO "World") — WorldRoot는 이 GO의 transform
6. `MonsterSpawner` (자식 GO "Spawner")
7. `BuildingSystem` (자식 GO "Building")
8. `GameHUD.Ensure()`
9. EntityRoot/FxRoot 빈 자식 GO 생성

`Update()`: ESC → TogglePause / GameOver 상태에서 R → StartGame / Title 상태에서 Enter·Space → StartGame.
`ClearWorld()`(private): `Monster.ClearAll(); Projectile.ClearAll(); DroppedItem.ClearAll(); Animal.ClearAll(); ResourceNode.ClearAll(); Structure.ClearAll();` + WorldGenerator에 바닥 재생성 맡김 + 기존 플레이어 GO Destroy + `Time.timeScale=1`.

### `Core/DayNightCycle.cs`
```csharp
public class DayNightCycle : MonoBehaviour {
    public static DayNightCycle I;
    public Phase Phase { get; private set; }         // enum은 GameData.cs에 정의됨
    public float PhaseElapsed { get; private set; }
    public float PhaseDuration { get; private set; }
    public float PhaseRemaining { get; }             // Duration - Elapsed (min 0)
    public bool IsNight { get; }                     // Phase == Phase.Night

    public static float NightLength(int day);        // min(NIGHT_MAX, NIGHT_BASE + day * NIGHT_PER_DAY)
    public void ResetToDay();                        // Phase=Day, Elapsed=0, Duration=DAY_SEC (Day 카운트는 건드리지 않음)
    public Color SkyColor();                         // 현재 하늘색 (페이즈 내 진행도에 따라 lerp)
    public Color OverlayColor();                     // 화면 틴트 rgba (낮 alpha 0 → 밤 (0.04,0.03,0.15, 0.45))
    public string Label();                           // "☀ 낮 01:23" / "☾ 밤 00:45" 형식 (남은 시간 mm:ss)
}
```
`Update()`: Playing일 때만 진행. Elapsed ≥ Duration이면 다음 페이즈 전환:
Day→Dusk(DUSK_SEC)→Night(NightLength(Day))→Dawn(DAWN_SEC)→(GameManager.I.NextDay() 호출 후) Day(DAY_SEC).
전환 시마다 `GameEvents.OnPhaseChange(newPhase)` 발화.
하늘색 기준값: Day (0.42,0.65,0.83) / Dusk (0.75,0.42,0.30) / Night (0.06,0.06,0.14) / Dawn (0.45,0.35,0.55). 페이즈 전환 부근에서 부드럽게 lerp.

### `Core/CameraController.cs`
```csharp
public class CameraController : MonoBehaviour {
    public static CameraController I;
    public Camera Cam;
    public static void Ensure();            // Camera.main 있으면 재사용, 없으면 생성. orthographic, size 7, SolidColor
    public void Shake(float strength);      // 누적 흔들림 (LateUpdate에서 감쇠 적용)
    public static Vector2 MouseWorld { get; }   // I.Cam.ScreenToWorldPoint(Input.mousePosition)
}
```
`LateUpdate()`: 플레이어 따라가기(lerp, PlayerController.I 없으면 유지), 월드 경계 클램프(카메라 반너비 고려, 월드가 더 작으면 중앙),
`Cam.backgroundColor = DayNightCycle.I.SkyColor()`, 흔들림 오프셋 적용·감쇠.
**밤 틴트 오버레이**: 카메라 자식 SpriteRenderer(SpriteFactory.White, 뷰 전체 크기로 스케일, sortingOrder 5000), 색 = `DayNightCycle.I.OverlayColor()`.

### `FX/EffectsHost.cs`
```csharp
public class EffectsHost : MonoBehaviour {
    public static EffectsHost I;
    public static void HitStop(float duration);      // timeScale 0.05 → duration(실시간) 후 1 복구. Paused면 무시. 코루틴 중복 처리.
    public static void Shake(float strength);        // CameraController.I.Shake 포워딩 (null 가드)
    public static void Burst(Vector2 pos, Color color, int count, float speed = 3f, float life = 0.5f, float size = 0.12f);
        // 간이 파티클: 작은 사각 SR N개를 방사형 랜덤 속도로, 감속+페이드 후 Destroy. EffectsHost가 리스트로 직접 시뮬레이션.
    public static void Popup(Vector2 pos, string text, Color color, float scale = 1f);
        // 월드 TextMesh 팝업: 위로 떠오르며 페이드(0.8s). tm.font = UIFactory.DefaultFont();
        // GetComponent<MeshRenderer>().material = tm.font.material; sortingOrder 6000. characterSize 0.1, fontSize 48*scale.
    public static void PopupDamage(Vector2 pos, int amount, bool crit);  // crit이면 노랑+크게, 아니면 흰색
    public static void FlashWhite(SpriteRenderer sr); // sr.color를 잠깐 밝게 → 원색 복구 (코루틴, sr null/파괴 가드)
    public static void SlashArc(Vector2 pos, Vector2 dir, float range, Color color);
        // 근접 스윙 시각화: Ring/원호 느낌 스프라이트 1개를 dir 방향에 깜빡 표시 후 0.12s 내 페이드
}
```
모든 static 메서드는 `I == null`이면 조용히 return.

---

## 3. PLAYER

### `Player/PlayerController.cs`
```csharp
public class PlayerController : MonoBehaviour {
    public static PlayerController I;
    public Vector2 Pos { get; }                 // transform.position
    public Vector2 AimDir = Vector2.right;      // 마우스 방향 정규화
    public bool Running { get; private set; }
    public static PlayerController Create(Vector2 pos, Transform parent);
        // GO "Player" 생성: PlayerController + PlayerStats + PlayerCombat AddComponent.
        // 비주얼: 몸통 Circle(살구색 0.85u) + 밑 그림자(검은 반투명 타원, -500 오프셋) + 조준 지시자(작은 삼각형/사각 자식, AimDir로 회전)
}
```
`Update()`: WASD+화살표 → MoveInput 정규화. Shift+이동 중이며 `PlayerStats.I.DrainStamina(Config.STAM_RUN)` 성공 시 Running.
속도 = `Config.PLAYER_SPD * Inventory.I.ArmorSpeedMult * (Running ? Config.RUN_MULT : 1)`.
이동 후 `WorldCollision.Resolve(pos, 0.4f)` + 월드 경계 클램프.
AimDir = (CameraController.MouseWorld - Pos).normalized (0벡터 가드).
드롭 획득: `DroppedItem.All` 순회 — 거리 < MAGNET_RADIUS면 끌어당김은 DroppedItem이 처리하므로 여기서는 생략 (DroppedItem 쪽 소유).
매 프레임 sortingOrder 갱신(§0-12).

### `Player/PlayerStats.cs`
```csharp
public class PlayerStats : MonoBehaviour {
    public static PlayerStats I;
    public float Hp, Hunger, Stamina;            // 시작 시 Max로
    public bool Dead { get; private set; }
    public bool Blocking;                        // PlayerCombat이 설정
    public float InvulnTimer;                    // 피격 무적 남은 시간
    public bool UseStamina(float amount);        // 즉발 소모. Stamina<=0이면 false. 부족해도 있는 만큼 소모하고 true (0까지)
    public bool DrainStamina(float perSec);      // 지속 소모(달리기/막기). Stamina<=0이면 false
    public void TakeDamage(float raw, Vector2 fromPos);
        // Playing 아니거나 Dead/무적이면 무시. 피해 = max(1, raw - Inventory.I.ArmorDefense); Blocking이면 *= Config.BLOCK_REDUCE.
        // 넉백(fromPos 반대 0.35u), InvulnTimer=INVULN_TIME, Shake(피해*0.06), FlashWhite, GameHUD.I.DamageFlash(), PopupDamage.
        // Hp<=0 → Dead=true, GameEvents.OnPlayerDeath 발화, GameManager.I.GameOver()
    public void Heal(float hp);
    public void Eat(ItemDef def);                // healHp/healHunger 적용(클램프), Popup("+회복")
}
```
`Update()`: Hunger −= HUNGER_RATE*dt (min 0). Hunger<=0 → Hp −= STARVE_DPS*dt(이걸로 죽으면 사망 처리 동일).
Hunger ≥ HP_REGEN_HUNGER_MIN → Hp += HP_REGEN*dt. 스태미나: 최근 0.7초간 소모 없으면 STAM_REGEN*dt 회복. InvulnTimer 감소.

### `Player/PlayerCombat.cs`
```csharp
public class PlayerCombat : MonoBehaviour {
    public static PlayerCombat I;
    public float Cooldown;                       // 남은 쿨다운(초)
    public void TryAttack();                     // 아래 규칙. GameHUD/BuildingSystem에서 직접 호출하지 않음(내부 Update용이지만 public 유지)
}
```
`Update()` 규칙:
- 게이트: Playing && !Paused && `!GameHUD.I.CraftingOpen` && `!BuildingSystem.I.Placing` && UI 위 클릭 아님
  (`UnityEngine.EventSystems.EventSystem.current != null && EventSystem.current.IsPointerOverGameObject()`면 스킵).
- 좌클릭(`Input.GetMouseButton(0)`, 쿨다운 0 이하일 때):
  - 선택 아이템(`Inventory.I.SelectedDef`)이 null → 맨손 공격(atk 3, range 0.9, arc 70).
  - Weapon/Tool → 공격 실행. `ranged`면: `Inventory.I.Consume("arrow",1)` 성공 시 `Projectile.Fire(Pos+AimDir*0.5f, AimDir, 12f, 최종피해, true, 노란색)`; 화살 없으면 Toast "화살이 없다!".
  - Consumable → `Inventory.I.Consume(id,1)` 성공 시 `PlayerStats.I.Eat(def)` (클릭 1회당 1개, GetMouseButtonDown으로).
  - Structure → 아무것도 안 함 (BuildingSystem이 처리).
- 근접 공격 실행: `PlayerStats.I.UseStamina(Config.STAM_ATK)`; 스태미나 0이면 쿨다운 1.5배.
  최종피해 = `def.atk * (Random.value < Config.CRIT_CHANCE + def.critBonus ? Config.CRIT_MULT : 1)`.
  부채꼴 판정(거리 ≤ def.range + 대상.Radius, AimDir과의 각도 ≤ arcDeg/2):
  `Monster.All` → `TakeDamage(dmg, Pos, def.knockback, crit)`;
  `Animal.All` → 동일; `ResourceNode.All` → `node.Hit(def)` (도구 종류별 채집은 노드가 판정).
  이펙트: `SlashArc`, 명중 시 `HitStop(Config.HIT_STOP)` + `Shake(dmg*0.04)`.
  쿨다운 = def.cooldown.
- 우클릭 유지: `Inventory.I.HasShield`면 Blocking=true + `DrainStamina(Config.STAM_BLOCK)` (실패 시 해제). 손 놓으면 false.

---

## 4. WORLD

### `World/WorldCollision.cs`
```csharp
public static class WorldCollision {
    public static Vector2 Resolve(Vector2 pos, float radius);
        // Solid ResourceNode + Blocking Structure에 대해 원-원 밀어내기, 월드 경계(반지름 고려) 클램프 후 반환
    public static bool Blocked(Vector2 pos, float radius);
        // 해당 위치가 Solid 노드/Blocking 구조물/경계와 겹치면 true (건설 배치 판정용)
}
```

### `World/ResourceNode.cs`
```csharp
public class ResourceNode : MonoBehaviour {
    public static readonly List<ResourceNode> All;
    public string Kind;            // "tree" | "rock" | "ore" | "bush"
    public int Hp, MaxHp;
    public float Radius;           // tree 0.5 / rock 0.5 / ore 0.55 / bush 0.3
    public bool Solid;             // bush만 false
    public Vector2 Pos { get; }
    public static ResourceNode Spawn(string kind, Vector2 pos);   // 부모 GameManager.I.WorldRoot
    public void Hit(ItemDef tool); // tool은 null 가능(맨손)
    public static void ClearAll();
}
```
`Hit` 규칙 (노드 데미지, 0이면 불가 Toast):

| Kind | HP | 맨손 | axe t1 | axe t2 | pickaxe t1 | pickaxe t2 | 기타무기 |
|------|----|------|--------|--------|-----------|-----------|---------|
| tree | 5 | 1 | 3 | 5 | 1 | 1 | 1 |
| rock | 4 | 1 | 1 | 1 | 2 | 3 | 1 |
| ore  | 6 | 0 | 0 | 0 | 1 | 2 | 0 |
| bush | 2 | 1 | 1 | 1 | 1 | 1 | 1 |

> rock을 맨손으로도 천천히(1) 캘 수 있는 이유: 돌곡괭이 재료가 돌×3이므로 완전 차단 시 진행 데드락. 광맥(ore)은 곡괭이 전용 게이트 유지.

0이면 `GameEvents.Notify("곡괭이가 필요하다!")` 등. 명중 시 흔들림(스케일 펀치)+파편 Burst.
파괴 시 드롭( `DroppedItem.Spawn` 을 주변 0.3~0.6u 산포):
tree→wood 3~5 / rock→stone 2~4 / ore→iron 1~2 / bush→fiber 2, berry 1. **tier2 도구로 파괴 시 +1**.
비주얼: tree=줄기 Rect(갈색)+수관 Circle(초록, 위) / rock=Blob(회색) / ore=Blob(회색)+Circle(주황 점) / bush=Circle(진초록 작음).

### `World/DroppedItem.cs`
```csharp
public class DroppedItem : MonoBehaviour {
    public static readonly List<DroppedItem> All;
    public string ItemId; public int Count;
    public static void Spawn(string itemId, int count, Vector2 pos);  // 부모 EntityRoot. 튀어나오는 연출(초기 랜덤 속도, 감속)
    public static void ClearAll();
}
```
`Update()`: 플레이어와 거리 < MAGNET_RADIUS → 플레이어 쪽으로 가속(자석). < PICKUP_RADIUS → `Inventory.I.Add(ItemId, Count)` + Destroy. 스폰 후 0.4초는 자석 비활성. 위아래 둥실거림(sin). 비주얼: `DB.Item(id).color` Rect 0.35u + 흰 테두리 느낌(밝은색 백 Rect 살짝 크게).

### `World/Animal.cs`
```csharp
public class Animal : MonoBehaviour {
    public static readonly List<Animal> All;
    public float Hp;               // 24
    public float Radius;           // 0.4
    public Vector2 Pos { get; }
    public static Animal Spawn(Vector2 pos);
    public void TakeDamage(float dmg, Vector2 fromPos, float knockback, bool crit);
    public static void ClearAll();
}
```
AI: 낮 — 배회(1~2초 간격 랜덤 방향, 속도 1.2). 피격 시 3초간 플레이어 반대 방향 속도 2.6 도주.
Dusk/Night 진입 시 페이드아웃 후 Destroy(자연 소멸 — 드롭 없음). 처치 시 meat 2, hide 1 드롭. 비주얼: 흰 원 + 갈색 점(토끼 느낌).

### `World/WorldGenerator.cs`
```csharp
public class WorldGenerator : MonoBehaviour {
    public static WorldGenerator I;
    public void Generate();        // 바닥/경계 재생성 + 노드 스캐터 + 동물. 중앙 (0,0) 반경 3u는 비움
    public void OnNewDay();        // §아래
    public static Vector2 RandomPos(float margin = 2f);              // 월드 내 랜덤 (경계 margin 안쪽)
    public static bool FarFromAll(Vector2 p, float minDist);         // 모든 노드/구조물/플레이어와 minDist 이상
}
```
`Generate()`: 기존 WorldRoot 바닥 자식 제거 후: 4x4u 패치 체커(두 톤 어두운 초록), 외곽 경계 테두리(어두운 사각 띠).
스캐터(겹침 회피: FarFromAll 1.2): TREES그루 tree, ROCKS개 rock, ORES개 ore(**외곽 30% 밴드에만**), BUSHES개 bush, ANIMALS마리 Animal.
`OnNewDay()`: 부족한 tree 수 × TREE_RESPAWN_CHANCE 확률로 재생성, rock +ROCKS_PER_DAY, ore +ORES_PER_DAY(외곽), bush는 BUSHES의 70% 미만이면 5개 보충, Animal을 ANIMALS까지 보충.

---

## 5. ENEMY

### `Enemies/Monster.cs`
```csharp
public class Monster : MonoBehaviour {
    public static readonly List<Monster> All;
    public MonsterDef Def;
    public float Hp, MaxHp, Atk;
    public float Radius { get; }               // Def.radius
    public Vector2 Pos { get; }
    public static Monster Spawn(string defId, Vector2 pos, int day);
        // 스케일: MaxHp = def.hp * (1 + day * Config.HP_MULT_PER_DAY); Atk = def.atk * (1 + day * Config.ATK_MULT_PER_DAY)
    public void TakeDamage(float dmg, Vector2 fromPos, float knockback, bool crit);
        // FlashWhite + Burst + PopupDamage + 넉백(질량: boss는 넉백 0.25배) + 0.15s 경직. 사망 → Def.drops 확률 드롭, Burst 크게, Destroy
    public static void ClearAll();
}
```
AI 상태머신(내부 enum): Chase / Windup / Attack / Hurt / Kite.
- Chase: 플레이어 방향 이동(속도 = Def.speed × `Structure.SlowMultAt(Pos)`). zigzag면 진행 수직방향 sin 가중. separation이면 같은 종끼리 0.6u 밀어내기.
  이동 후 `WorldCollision.Resolve`. **벽 부수기**: 0.6초 이상 제자리(이동량<0.05u/s)면 가장 가까운 Blocking Structure(1.3u 내) 타겟 → 공격.
- 사거리(Def.attackRange + 대상 반지름) 진입 → Windup 0.35s (색 살짝 밝게/커짐) → Attack: 대상이 여전히 사거리+0.4 안이면
  플레이어 → `PlayerStats.I.TakeDamage(Atk, Pos)`, 구조물 → `structure.TakeDamage(Atk, Pos)`. 쿨다운 Def.attackCooldown 후 Chase.
- ranged(archer): keepDistance(5u) 유지 이동(멀면 접근, 4u 미만이면 후퇴), 쿨다운마다 Windup 0.4s 후
  `Projectile.Fire(Pos, (플레이어-Pos).normalized, 7f, Atk, false, 붉은색)`.
- spike_trap 위(중심거리 < 0.55u): Structure가 데미지 처리(§6), 몬스터는 30% 감속만.
- Dawn/Day 페이즈: 도주 모드 — 가장 가까운 월드 가장자리로 이동하며 알파 페이드, 2초 후 Destroy(드롭 없음).
- 보스(night_lord): 8초마다 slime 2마리 소환(`Monster.Spawn("slime", Pos+랜덤1.2u, day)`); Hp < 50% → 격노(속도×1.3, Atk×1.25, 색 붉게) 1회.
- HP바: 자식 Rect 2개(검은 배경 + 빨강 fill, localScale.x = Hp/MaxHp), 머리 위 0.6u. 풀피면 숨김.
비주얼: Def.color Circle(지름 Radius*2) + 눈(작은 흰/검은 점 2개), boss는 링 추가.

### `Enemies/MonsterSpawner.cs`
```csharp
public class MonsterSpawner : MonoBehaviour {
    public static MonsterSpawner I;
    public static Vector2 EdgeSpawnPos();   // 월드 가장자리(1u 인셋) 랜덤. 플레이어와 8u 이상 지점 재시도(최대 10회)
}
```
`Update()`: lastPhase 추적. Night 진입 감지 시 스케줄 생성:
총원 N = `Config.WAVE_BASE + (int)(day * Config.WAVE_PER_DAY)`; 서브웨이브 3개(+day≥4면 4개)로 분할;
시점 = 밤 길이의 5%, 30%, 55%, (75%); 각 시점에 배정 인원 스폰. 종류는 `DB.SpawnWeights(day)` 가중 추첨.
보스: `day % Config.BOSS_EVERY == 0`이면 밤 40% 시점에 night_lord 1 + `GameEvents.Notify("나이트로드가 나타났다!")`.
스폰 시 위치에 보라색 Burst.

### `Enemies/Projectile.cs`
```csharp
public class Projectile : MonoBehaviour {
    public static readonly List<Projectile> All;
    public static Projectile Fire(Vector2 pos, Vector2 dir, float speed, float damage, bool fromPlayer, Color color);
    public static void ClearAll();
}
```
직선 이동, 수명 1.8s. fromPlayer → Monster/Animal 명중(거리 < 0.35+Radius; 크리티컬 별도 없음, damage 그대로), 아니면 → 플레이어(거리<0.45) `TakeDamage`.
Blocking Structure에 막힘(거리<Radius+0.1 → 파괴). 명중 시 Burst + Destroy. 비주얼: 가늘고 긴 Rect(0.5×0.08u), dir로 회전.

---

## 6. SYSTEMS

### `Systems/Inventory.cs`
```csharp
public class Inventory : MonoBehaviour {
    public static Inventory I;
    public string[] Hotbar;                        // 길이 9, null 허용
    public int Selected;                           // 0~8
    public ItemDef SelectedDef { get; }            // Hotbar[Selected] null이거나 소모품 수량 0이면 null
    public string ArmorId { get; private set; }    // null 가능
    public int ArmorDefense { get; }               // 장착 방어구 defense (없으면 0)
    public float ArmorSpeedMult { get; }           // 없으면 1
    public bool HasShield { get; }                 // Count("shield") > 0
    public int Count(string id);
    public bool Has(Dictionary<string,int> cost);
    public void Add(string id, int n);             // counts 증가 → OnItemGained(id,n), OnInventoryChanged 발화
                                                   // Tool/Weapon/Consumable/Structure/Shield 타입이고 핫바에 없으면 빈 슬롯에 자동 배치
                                                   // Armor 타입: 기존보다 defense 높으면 자동 장착(ArmorId 교체) + Notify
    public bool Consume(string id, int n);         // 부족하면 false. 성공 시 OnInventoryChanged
    public bool ConsumeCost(Dictionary<string,int> cost);
    public List<KeyValuePair<string,int>> AllCounts();   // 사본 (표시용, Resource류 우선 정렬은 UI가)
    public void ResetAll();                        // 전부 초기화 + Add("wood_club",1) + Selected=0
    public void SelectSlot(int i);
}
```
`Update()`: 숫자키 1~9 → SelectSlot, 마우스휠 → 순환.
소모품/구조물 슬롯: 수량 0이 되어도 슬롯 유지(회색 표시), SelectedDef는 null 반환.

### `Systems/Crafting.cs`
```csharp
public static class Crafting {
    public static bool NearStation(string station);    // null→true. Structure.All 중 Id==station 이 STATION_RANGE 내
    public static bool CanCraft(RecipeDef r);           // Has(cost) && NearStation(r.station)
    public static string MissingReason(RecipeDef r);    // null이면 제작 가능. "재료 부족" / "작업대 근처에서만" / "화로 근처에서만" / "모닥불 근처에서만"
    public static bool Craft(RecipeDef r);              // CanCraft → ConsumeCost → Add(outId, outCount) → Notify("제작: {이름}") → Burst(플레이어 위치)
}
```

### `World/Structure.cs` (SYSTEMS 담당)
```csharp
public class Structure : MonoBehaviour {
    public static readonly List<Structure> All;
    public string Id;                  // "wall","spike_trap","torch","campfire","workbench","furnace"
    public ItemDef Def;
    public float Hp, MaxHp;            // ItemDef.structHp
    public bool Blocking;              // ItemDef.blocking
    public float Radius;               // ItemDef.structRadius
    public Vector2 Pos { get; }
    public static Structure Place(string id, Vector2 pos);      // 부모 WorldRoot
    public void TakeDamage(float d, Vector2 fromPos);           // Burst+Flash, Hp<=0 → 파괴(반값 재료 반환 없음), Notify("{이름} 파괴됨!")
    public static float SlowMultAt(Vector2 pos);                // torch/campfire가 TORCH_SLOW_RADIUS 내면 TORCH_SLOW_MULT, 아니면 1
    public static void ClearAll();
}
```
spike_trap: `Update()`에서 0.5초 틱 — 중심거리 < 0.55u인 Monster 전체에 6 피해(`TakeDamage(6, Pos, 0.2f, false)`), 틱 발동 시 자신 Hp −2 (내구도).
torch/campfire: 자식 글로우(SpriteFactory.Soft 주황, 알파 사인 플리커). campfire는 제작 스테이션 겸용(Crafting이 Id로 판정).
비주얼: wall=갈색 Rect 0.95u / workbench=밝은 갈색 Rect+상판 / furnace=회색 Rect+주황 입구 / spike=회색 삼각형 3개 / torch=막대+글로우.

### `Systems/BuildingSystem.cs`
```csharp
public class BuildingSystem : MonoBehaviour {
    public static BuildingSystem I;
    public bool Placing { get; private set; }   // 선택 핫바 아이템이 Structure 타입 && 수량>0 인 동안 true
}
```
`Update()`: Placing이면 고스트 SR(해당 구조물 모양, 반투명) 표시 — 위치 = MouseWorld를 1u 그리드 스냅(`Mathf.Round`).
유효 = `!WorldCollision.Blocked(스냅pos, def.structRadius)` && 플레이어와 거리 ≤ 3.5u && 몬스터/플레이어와 미겹침 && 월드 안.
유효=초록 틴트/무효=빨강 틴트. 유효 상태에서 좌클릭(Down) → `Inventory.I.Consume(id,1)` 성공 시 `Structure.Place(id, pos)` + Burst.
UI 위 클릭이면 무시. 선택 해제/수량 0 → 고스트 제거.

---

## 7. UI

### `UI/UIFactory.cs`
```csharp
public static class UIFactory {
    public static Font DefaultFont();
        // 캐시. 시도 순서: Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf") → "Arial.ttf"
        // → Font.CreateDynamicFontFromOSFont(new string[]{"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR","Arial"}, 16)
        // 각 단계 try-catch, null 체크
    public static Canvas EnsureCanvas(string name, int sortOrder);
        // ScreenSpaceOverlay + CanvasScaler(ScaleWithScreenSize 1280x720, matchWidthOrHeight 0.5) + GraphicRaycaster
        // EventSystem 없으면 생성(EventSystem + StandaloneInputModule)
    public static RectTransform Rect(Transform parent, string name);   // 빈 RectTransform 자식
    public static void Set(RectTransform rt, Vector2 anchorMin, Vector2 anchorMax, Vector2 offsetMin, Vector2 offsetMax);
    public static Image Box(Transform parent, Color c);                // Image (sprite 없이 단색)
    public static Text Label(Transform parent, string text, int size, TextAnchor align, Color color);
        // font=DefaultFont(), rich text on, horizontalOverflow Overflow
    public static Button TextButton(Transform parent, string label, int fontSize, Color bg, Color fg, UnityEngine.Events.UnityAction onClick);
    public static Image Bar(Transform parent, Color back, Color fill, out Image fillImg);
        // 배경 Image + fill Image(anchor 0..1, 부모 채움; fill 표현은 fillImg.rectTransform.anchorMax.x 조절)
}
```

### `UI/GameHUD.cs`
```csharp
public class GameHUD : MonoBehaviour {
    public static GameHUD I;
    public bool CraftingOpen { get; private set; }
    public static void Ensure();                       // 캔버스 생성 + GameHUD AddComponent + BuildUI
    public void ShowBanner(string text, Color color, float dur = 2.2f);   // 중앙 대형 텍스트 페이드 인/아웃
    public void Toast(string msg);                     // 하단 중앙 큐(최대 4줄, 2.5s 수명)
    public void DamageFlash();                         // 빨간 비네트(전체 화면 테두리 Image) 알파 0.35 → 0 페이드
    public void SetCraftingOpen(bool open);
}
```
구성 요소(전부 코드 생성):
- **타이틀 화면**(State==Title에서만 표시): 게임명 "NIGHTFALL SURVIVAL", 부제 "낮에 모으고, 만들고, 밤을 버텨라", 조작법 표, [게임 시작] 버튼 → `GameManager.I.StartGame()`, 최고 기록 표시.
- **게임오버 화면**(State==GameOver): "DAY {n} 에서 쓰러졌다", 최고기록, [다시 시작](→StartGame) 버튼, "R 키로 재시작".
- **좌상단**: Day 라벨(크게) + `DayNightCycle.I.Label()` + 페이즈명. 밤이면 붉은 톤.
- **좌상단 아래 바 3개**: HP(빨강)/허기(주황)/스태미나(초록) — `UIFactory.Bar`, 수치 텍스트 겹침.
- **하단 핫바**: 슬롯 9개(56px). 각: 배경 Box, 아이콘(Item.icon 텍스트, Item.color), 수량 Text(우하단, Resource/Consumable/Structure만), 슬롯번호(좌상단 작게), 선택 테두리(노란 프레임). 클릭 → SelectSlot. 매 프레임(또는 OnInventoryChanged) 갱신.
- **좌하단 자원 스트립**: Resource 타입 중 수량>0: "■ 목재 12" 형식 (icon은 color 착색 rich text `<color=#..>`).
- **우하단**: [제작 E] 버튼 → 토글.
- **제작 패널**: `CraftingPanel.Create(canvas.transform)`; E/Tab 키 토글(SetCraftingOpen). 열리면 게임은 계속 흐름(일시정지 아님).
- **페이즈 배너**: `GameEvents.OnPhaseChange` 구독 — Dusk: "해가 저물고 있다..."(주황) / Night: "밤이 왔다 — 살아남아라"(빨강) / Dawn: "동이 튼다"(하늘) / Day는 `OnDayStart`에서 "DAY {n}"(흰색).
- **알림**: `GameEvents.OnNotify` → Toast. `OnItemGained` → 우측 하단 미니 텍스트 "+{n} {이름}" 1.2s 페이드 (같은 프레임 다수 획득 병합은 선택).
- **일시정지 오버레이**: Paused면 반투명 검정 + "일시정지 (ESC)".
`Update()`에서 상태별 패널 SetActive 및 라벨 갱신. 키 입력(E/Tab)도 여기서.

### `UI/CraftingPanel.cs`
```csharp
public class CraftingPanel : MonoBehaviour {
    public static CraftingPanel Create(Transform parent);   // 우측 패널(≈380px, 세로 스트레치) 구성, 초기 비활성
    public void SetOpen(bool open);                          // gameObject.SetActive + 열릴 때 Refresh()
    public void Refresh();
}
```
내용: 제목 "제작", 스테이션 안내("근처: 작업대, 모닥불" — 현재 NearStation 상태), `DB.Recipes` 전체를 스크롤 리스트(ScrollRect+Mask)로:
행 = [icon(색)] [이름 xN] [재료: "목재 5/12" 충족=흰/부족=빨강 rich text] [스테이션 태그] [제작 버튼].
제작 버튼: `Crafting.CanCraft` 아니면 회색 비활성(사유 tooltip 대신 라벨에 사유 병기). 클릭 → `Crafting.Craft` → Refresh.
Refresh 시점: SetOpen(true), `GameEvents.OnInventoryChanged`, 0.5초 주기(열려 있을 때, 스테이션 근접 변화 반영).

---

## 8. 확정 밸런스/기획 결정 사항 (DESIGN.md 보완)

1. **광맥은 돌곡괭이(tier1)로 채굴 가능**(느림). 철곡괭이는 2배 속도 + 드롭 +1. (철 진입 데드락 방지)
2. **화로 레시피는 작업대 근처에서 제작**. 제련(iron 2 → ingot 1)은 화로 근처.
3. 동물은 밤에 자연 소멸, 낮에 보충. 몬스터는 새벽에 도주·소멸.
4. 방패는 인벤에 있으면 우클릭 막기 가능(장착 슬롯 없음). 방어구는 자동 장착(상위만).
5. 구운고기는 모닥불 근처 제작(요리 취급).
6. 사망 시 인벤토리 유지 여부 → **게임오버**(로그라이트, 처음부터). BestDay만 저장.
7. 활 데미지는 화살 소모 1발당 bow.atk 고정(크리 없음).

## 9. 컴파일 검증

`NightfallSurvival/DevTools/check.sh` 실행 → UnityEngine 스텁(`DevTools/Stubs/`)과 함께 mcs로 전체 스크립트 컴파일.
에러 0이어야 한다. 스텁은 검증 전용이며 Unity 프로젝트(Assets/)에 포함되지 않는다.
