# 회진 : THE ROUNDS — Unity 버전

1인칭 3D 공포 게임. 폐쇄된 청운병원 7층 야간 병동에 갇힌 야간 경비원이 되어
정전된 엘리베이터를 살릴 **퓨즈 4개**를 모아 탈출합니다. 병동에는 밤마다 회진을 도는
무언가 — **회진하는 자(The Rounder)** — 가 있습니다.

맵·수치·AI 상태는 `docs/THE_ROUNDS_DESIGN.md`(웹 버전과 공통)를 그대로 따릅니다.
레벨, 조명, 괴물, 텍스처, 사운드, UI가 **전부 코드로 생성**되므로 이미지·사운드·모델 에셋이 없고,
씬을 직접 꾸밀 필요도 없습니다.

---

## 1. 준비물

| 항목 | 내용 |
|---|---|
| Unity Hub | https://unity.com/download |
| Unity 에디터 | **Unity 6 LTS** (`6000.0.23f1` 기준, 다른 `6000.0.x`도 됨) |
| 모듈 | 에디터 설치 시 **WebGL Build Support** 체크 (이미 설치했다면 Hub → Installs → ⚙ → Add modules) |
| (선택) Python 3 | 빌드 결과를 로컬에서 실행할 때 |

## 2. 프로젝트 열기

1. Unity Hub → **Projects** → **Add** ▾ → **Add project from disk**
2. 이 저장소의 `UnityProject` 폴더를 선택
3. 버전이 정확히 같지 않다고 나오면 설치된 Unity 6 (6000.0.x)을 골라 열면 됩니다.
4. 처음 열 때 `ProjectSettings`·`Library`가 자동으로 생성되므로 몇 분 걸립니다.

> **자동 설정**: 처음 열리면 에디터 스크립트가 `The Rounds/1. Setup Scene`을 한 번 자동 실행합니다
> (머티리얼과 `Assets/TheRounds/Scenes/Main.unity` 생성). Console에 `[TheRounds] Setup complete`가
> 보이면 끝. 안 보이면 아래 메뉴를 직접 누르세요.

## 3. 메뉴

상단 메뉴바에 **The Rounds** 메뉴가 생깁니다.

| 메뉴 | 하는 일 |
|---|---|
| **The Rounds/1. Setup Scene** | `Assets/TheRounds/Resources/Materials/`에 머티리얼 에셋 생성(파이프라인에 맞는 셰이더·키워드 포함), 안개/앰비언트가 설정된 `Main.unity` 생성 후 Build Settings에 유일한 씬으로 등록 |
| **The Rounds/2. Build WebGL** | Setup 실행 → WebGL 플레이어 설정(Gzip + Decompression Fallback 등) → `UnityProject/Builds/WebGL`에 빌드 → 완료 시 폴더 열기 |
| The Rounds/Open Build Folder | 마지막 빌드 폴더 열기 |

**에디터에서 바로 플레이**: Setup 후 `Main.unity`가 열린 상태에서 ▶ Play.
(부트스트랩 덕분에 빈 씬에서 Play 해도 게임이 실행됩니다.)

처음 WebGL 빌드 시 플랫폼 전환 + IL2CPP 컴파일 때문에 5~15분 정도 걸릴 수 있습니다.

## 4. 빌드 결과를 로컬에서 실행

브라우저는 `file://`로 연 Unity WebGL을 막으므로 간단한 웹 서버로 엽니다.

```bash
cd UnityProject/Builds/WebGL
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

Windows에서는 `py -m http.server 8000`도 됩니다.

## 5. 배포

빌드는 **Gzip + Decompression Fallback**으로 설정되어 있어서 서버에 특별한 헤더 설정 없이
GitHub Pages / itch.io에서 그대로 동작합니다.

### GitHub Pages (수동)

```bash
cd UnityProject/Builds/WebGL
git init -b gh-pages
touch .nojekyll
git add . && git commit -m "THE ROUNDS WebGL build"
git remote add origin https://github.com/<계정>/<저장소>.git
git push -f origin gh-pages
```

저장소 **Settings → Pages → Build and deployment → Source: Deploy from a branch → `gh-pages` / root**.
잠시 후 `https://<계정>.github.io/<저장소>/`에서 실행됩니다.

### GitHub Actions (자동 빌드, 선택)

`.github/workflows/unity-webgl.yml`이 [game-ci](https://game.ci)로 클라우드에서 빌드합니다.
**수동 실행 전용**(`workflow_dispatch`)이라 push 때 실패하지 않습니다.

1. 저장소 **Settings → Secrets and variables → Actions**에 시크릿 추가
   - `UNITY_LICENSE` : Unity 라이선스 파일(.ulf) **내용 전체**
     (Unity Hub에서 Personal 라이선스 활성화 후 — Windows `C:\ProgramData\Unity\Unity_lic.ulf`,
     macOS `/Library/Application Support/Unity/Unity_lic.ulf`, Linux `~/.local/share/unity3d/Unity/Unity_lic.ulf`)
   - `UNITY_EMAIL`, `UNITY_PASSWORD` : Unity 계정
2. **Actions → Unity WebGL build → Run workflow**
   - 빌드 결과는 아티팩트 `TheRounds-WebGL`로 다운로드
   - `deploy_pages`를 체크하면 GitHub Pages에도 배포
     (먼저 **Settings → Pages → Source: GitHub Actions**로 설정)
3. game-ci 이미지에 해당 에디터 버전이 없다는 오류가 나면, workflow의 `game-ci/unity-builder` 단계에
   `unityVersion: <game.ci에 있는 6000.0.x 버전>`을 추가하세요.

### itch.io

1. `UnityProject/Builds/WebGL` **안의 내용물**을 zip으로 압축 (zip 루트에 `index.html`이 있어야 함)
2. itch.io → Upload new project → Kind of project: **HTML**
3. zip 업로드 후 **This file will be played in the browser** 체크
4. Embed options: Viewport **1280 × 720**, **Mobile friendly** 해제, **Fullscreen button** 체크

## 6. 조작

| 키 | 동작 |
|---|---|
| WASD / 방향키 | 이동 |
| 마우스 | 시점 |
| Shift | 달리기 (스태미나 소모, 소음 큼) |
| C (에디터·PC 빌드는 Ctrl도) | 웅크리기 (느리지만 거의 무소음) |
| F | 손전등 켜기/끄기 |
| E | 줍기 / 사물함 들어가기·나오기 / 쪽지 읽기 / 엘리베이터 |
| Esc (또는 P) | 일시정지 — 마우스 감도·음량·언어 설정 |
| R | (사망/탈출 화면에서) 다시 하기 |
| L | (타이틀에서, 한국어 폰트가 있을 때) 한국어/English 전환 |

**생존 팁**: 그것은 빛을 보고(손전등 켜짐 14m / 꺼짐 8m), 발소리를 듣습니다(걷기 7m / 달리기 16m / 웅크리기 2m).
천장 형광등이 미친 듯이 깜빡이면 근처에 있다는 뜻입니다. 추격 중에 **보는 앞에서** 사물함에 숨으면 끌려 나옵니다.

## 7. 폴더 구조

```
UnityProject/
├─ Assets/TheRounds/
│  ├─ Scripts/        런타임 코드 (namespace TheRounds, MonoBehaviour는 클래스당 1파일)
│  │   GameBootstrap      빈 씬에서도 GameManager 자동 생성
│  │   GameManager        흐름(타이틀→플레이→사망/탈출), 렌더 설정, 공포도, 상호작용
│  │   LevelBuilder       ASCII 맵 → 벽/바닥/천장(청크 메시), 콜라이더, 조명, 데칼, 소품
│  │   PlayerController   이동·스태미나·헤드밥·발소리·소음·상호작용·사물함
│  │   FlashlightController  손전등 배터리/깜빡임
│  │   MonsterAI / MonsterBody  상태머신·A*·DDA 시야·청각 / 절차적 몸체·애니메이션·점프스케어
│  │   AudioDirector / ProcAudio  모든 소리를 코드로 합성
│  │   ProcTextures / PixelFont / TexCanvas  모든 텍스처와 낙서 글씨를 코드로 생성
│  │   MaterialLibrary    Built-in(Standard) / URP(Lit·Unlit) 겸용 머티리얼
│  │   RetroRenderer / GameUI  저해상도(360p) 렌더 + IMGUI 오버레이·HUD·메뉴
│  ├─ Editor/TheRoundsBuild.cs   Setup / WebGL 빌드 / CI 빌드 메뉴
│  ├─ Resources/Materials/       (Setup이 생성)
│  ├─ Resources/Fonts/           (선택) 한국어 폰트 ui.ttf
│  └─ Scenes/Main.unity          (Setup이 생성)
├─ Packages/manifest.json
└─ ProjectSettings/ProjectVersion.txt   (나머지 설정은 처음 열 때 Unity가 생성)
```

## 8. 문제 해결

**머티리얼이 분홍색(마젠타)으로 보임**
- `The Rounds/1. Setup Scene`을 다시 실행하세요. 머티리얼 에셋이 현재 렌더 파이프라인용 셰이더로 다시 만들어집니다.
- URP를 설치/해제하는 등 **렌더 파이프라인을 바꾼 뒤에는 반드시 Setup을 다시** 실행해야 합니다.
- 기본 프로젝트는 Built-in 렌더 파이프라인(Standard 셰이더)입니다. URP를 쓰려면 URP 패키지 설치 →
  Project Settings → Graphics에 URP Asset 지정 → Setup 재실행. (URP에서는 조명 밝기가 조금 다르게 보일 수 있습니다.)

**빌드에서 안개가 안 보임 / 너무 밝음**
- 안개 셰이더 변형은 빌드에 포함된 씬이 안개를 쓸 때만 포함됩니다. `Main.unity`가 Build Settings에 있는지 확인하고
  Setup을 다시 실행하세요. (Setup은 Project Settings → Graphics → Shader Stripping → Fog Modes도 Exponential Squared 유지로 설정합니다.)
- 반드시 `The Rounds/2. Build WebGL` 메뉴로 빌드하세요 (File → Build 사용 시 Setup이 빠질 수 있음).

**입력 관련 오류**
- `InvalidOperationException: You are trying to read Input using the UnityEngine.Input class...` 또는
  `UnityEngine.InputSystem` 관련 컴파일 오류가 나면: **Project Settings → Player → Other Settings → Active Input Handling**을
  **Input Manager (Old)** 또는 **Both**로 바꾸세요. (코드는 Input System 패키지가 활성화된 프로젝트에서도 동작하도록
  `#if ENABLE_INPUT_SYSTEM` 분기를 갖고 있으므로, Input System 패키지를 설치해서 써도 됩니다.)
- 브라우저에서 마우스가 너무 빠르거나 느리면 Esc → 마우스 감도 슬라이더로 조절하세요.

**한국어가 안 나옴 (WebGL)**
- WebGL에는 **시스템 폰트가 없어서** 한글 글리프를 그릴 수 없습니다. 그래서 기본 UI는 영어입니다.
- 한국어 폰트(예: Noto Sans KR, 나눔고딕 — OFL 라이선스)를 `ui.ttf`(또는 `ui.otf`)로 이름을 바꿔
  `Assets/TheRounds/Resources/Fonts/`에 넣으면 자동으로 한국어 UI가 됩니다. 타이틀에서 **L** 또는 일시정지 메뉴로 전환.
- 한글 폰트는 수 MB라 빌드 용량이 늘어납니다. 가능하면 서브셋 폰트를 쓰세요.

**브라우저에서 Ctrl+W로 탭이 닫힘**
- 브라우저는 Ctrl+W를 막을 수 없어서 WebGL 빌드에서는 웅크리기가 **C 키만** 동작하도록 해 두었습니다.

**소리가 안 남**
- 브라우저 자동재생 정책 때문에 첫 클릭 전에는 소리가 나지 않습니다. 타이틀에서 클릭하면 시작됩니다. 헤드폰 권장.

**로딩이 멈춤 / 아무것도 안 뜸**
- `index.html`을 더블클릭(file://)하지 말고 4장처럼 웹 서버로 여세요.
- 오래된 캐시가 남아있으면 강력 새로고침(Ctrl+F5).

**`WebGL Build Support is not installed`**
- Unity Hub → Installs → 해당 에디터 ⚙ → Add modules → **WebGL Build Support** 설치.

**화면이 너무 어둡거나 밝음**
- 의도적으로 매우 어둡습니다(손전등과 형광등이 유일한 빛). 모니터 밝기를 조절하거나,
  Project Settings → Player → Other Settings → Color Space(Gamma/Linear)를 바꿔 보세요
  (Gamma가 더 거칠고 대비가 강한 레트로 느낌).
