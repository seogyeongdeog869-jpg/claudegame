# claudegame

브라우저에서 바로 플레이하는 게임 모음.

| 게임 | 경로 | 설명 |
|---|---|---|
| **회진 : THE ROUNDS** | [`horror/index.html`](horror/index.html) · Unity: [`UnityProject/`](UnityProject/) | 1인칭 3D 공포. 폐쇄 병동에서 '회진하는 자'를 피해 퓨즈 4개를 모아 탈출 |
| SMASH ARENA | [`index.html`](index.html) | 타격감 위주 2D 액션 |

## 회진 : THE ROUNDS

같은 설계([`docs/THE_ROUNDS_DESIGN.md`](docs/THE_ROUNDS_DESIGN.md))를 두 가지 방식으로 구현했습니다.

### 1) 웹 버전 — 지금 바로 플레이 (Three.js)

설치 없이 HTML 하나로 동작합니다. 로컬에서 실행하려면 ES 모듈 때문에 간단한 서버가 필요합니다.

```bash
cd claudegame
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/horror/ 열기
```

- GitHub Pages를 켜면 `https://<계정>.github.io/claudegame/horror/` 에서 플레이 가능
- PC: WASD / 마우스 / Shift 달리기 / C 웅크리기 / F 손전등 / E 상호작용
- 모바일: 왼쪽 가상 스틱 이동, 오른쪽 드래그 시점, 화면 버튼

### 2) Unity 버전 — Unity 6에서 WebGL로 빌드

[`UnityProject/README.md`](UnityProject/README.md) 참고. 요약:

1. Unity Hub → **Add project from disk** → `UnityProject` 폴더 선택 (Unity 6 LTS + **WebGL Build Support** 모듈)
2. 메뉴 **The Rounds → 1. Setup Scene** → **The Rounds → 2. Build WebGL**
3. `UnityProject/Builds/WebGL/` 폴더를 웹 서버나 itch.io / GitHub Pages에 올리면 HTML에서 플레이

GitHub Actions(`.github/workflows/unity-webgl.yml`)로 클라우드 빌드도 가능합니다. Unity 라이선스 시크릿을 등록한 뒤 **Actions → Unity WebGL build → Run workflow** 로 수동 실행하세요.
