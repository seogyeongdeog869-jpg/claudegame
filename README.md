# RIFTLINE — 발로란트 스타일 3D 택티컬 히어로 슈터 (Unity 6 · URP · Blender)

1인칭 5 vs 5 공격/수비 스파이크 모드를 봇과 함께 플레이하는 싱글플레이 게임입니다.
모든 3D 에셋(무기·요원·맵)은 **Blender 파이썬 스크립트로 절차 생성**되었고, 사운드도 전부 합성으로 만들었습니다.

> 이 저장소의 `index.html`은 이전 작업물(SMASH ARENA, 브라우저 게임)입니다. RIFTLINE은 `RIFTLINE/` 폴더입니다.

---

## 1. 빠른 시작 (5분)

| 단계 | 할 일 |
|---|---|
| 1 | **Unity Hub**에서 **Unity 6 LTS (6000.0.x 이상)** 설치 |
| 2 | Unity Hub → **Add → Add project from disk** → 이 저장소의 **`RIFTLINE` 폴더** 선택 → 열기 (에디터 버전 경고가 나오면 설치된 Unity 6 선택) |
| 3 | 첫 임포트 중 *"Enable the new input system backends?"* 창이 뜨면 **Yes** (에디터 재시작) |
| 4 | 자동 셋업이 실행됩니다 (콘솔에 `[RIFTLINE] Setup complete`). 안 보이면 메뉴 **RIFTLINE → 1. Setup Project** |
| 5 | **`Assets/_Project/Scenes/Boot.unity`** 열고 ▶ **Play** |

자동 셋업이 하는 일: URP 파이프라인(Forward+, SSAO, HDR, 소프트 섀도) 생성·적용, 리니어 컬러, 레이어 이름, TextMeshPro 필수 리소스 임포트, 블렌더 머티리얼 → URP 머티리얼 에셋 생성, Boot/Game 씬 생성 + 맵 배치 + 빌드 목록 등록.

**선택 (최고 화질):** 메뉴 **RIFTLINE → Bake Lighting** — 맵 라이트맵(GI·AO)을 굽습니다 (GPU 기준 수 분).

## 2. 조작

| 동작 | PC | 게임패드 | 모바일 |
|---|---|---|---|
| 이동 / 시점 | WASD / 마우스 | 좌 / 우 스틱 | 좌측 조이스틱 / 우측 드래그 |
| 사격 / 조준(줌) | 좌클릭 / 우클릭 | RT / LT | FIRE / ADS |
| 걷기(무음) / 앉기 / 점프 | Shift / Ctrl / Space | L3 / B / A | — / CROUCH / JUMP |
| 재장전 / 상호작용(설치·해체·줍기) | R / F | X / 십자 → | RELOAD / USE |
| 스킬 C · Q · E · 궁극기 X | C Q E X | 십자 ← · LB · RB · 십자 ↑ | C Q E X |
| 주무기 / 보조 / 칼 / 스파이크 | 1 / 2 / 3 / 4, 휠 | Y(순환) | SWAP |
| 상점 / 점수판 / 일시정지 | B / Tab / Esc | 십자 ↓ / View / Start | BUY / TAB / II |
| 무기 버리기 / 점검 | G / Y | — | — |

감도는 발로란트와 같은 단위입니다 (설정의 Sensitivity 0.4 = 발로란트 0.4).

## 3. 게임 모드

* **COMPETITIVE** — 1v1 ~ 5v5, 선승 3/5/9/13 라운드, 하프타임 공수 교대. 구매 단계(25~35초) → 전투 100초 → 스파이크 설치(4초) 후 45초 폭발 / 해체 7초(절반 체크포인트). 킬 +200, 승리 +3000, 패배 1900/2400/2900, 설치 +300, 최대 9000 크레딧. 죽으면 무기를 떨어뜨리고, 생존하면 장비 유지.
* **DEATHMATCH** — 개인전, 30킬 선승 또는 6분. 무기 무료, 즉시 리스폰.
* **PRACTICE RANGE** — 좌우로 움직이는 표적 봇. 첫 킬부터 타이머가 시작되는 **TARGET RUSH(30킬 기록)**, 스킬 무한.

봇 난이도: RECRUIT / SKILLED / VETERAN / RADIANT (반응속도·에임 속도·헤드샷 확률·스프레이 제어·카운터 스트레이핑·스킬 활용이 달라짐).

## 4. 요원

| 요원 | 역할 | C | Q | E (시그니처) | X (궁극기) |
|---|---|---|---|---|---|
| JOLT | 타격대 | 스태틱 베일 – 소형 연막 | 서지 – 상승 | 슬립스트림 – 대시 (2킬 충전) | 볼트스톰 – 표창 5개 (킬 시 재충전) |
| EMBER | 타격대 | 파이어월 – 화염벽(시야 차단) | 플레어 – 섬광 | 핫 핸즈 – 화염 장판(2킬 충전) | 리킨들 – 12초 내 사망 시 부활 |
| MIST | 전략가 | 에코 다트 – 정찰 펄스 | 블라인드사이드 – 근시 파동(벽 관통) | 다크 커버 – 원거리 연막 2회 | 오비탈 랜스 – 레이저 폭격 |
| AEGIS | 감시자 | 불워크 – 파괴 가능한 결정 벽 | 스테이시스 – 감속 장판 | 멘드 – 치유 | 리바이벌 – 아군 부활 |

## 5. 무기 (발로란트 수치 기반)

| 무기 | 분류 | 가격 | 머리/몸/다리 | 비고 |
|---|---|---|---|---|
| DART | 권총 | 0 | 78/26/22 | 우클릭 3점사 |
| WARDEN | 리볼버 | 800 | 159/55/46 | 1.25x 줌 |
| HORNET | 소음 SMG | 1600 | 78/26/22 | 이동 사격 강함 |
| BREAKER | 자동 산탄 | 1850 | 34/17/14 ×12 | 근접 제압 |
| TALON | 소총 | 2900 | 160/40/34 | 거리 감소 없음, 헤드 원탭 |
| WRAITH | 소음 소총 | 2900 | 156/39/33 | 연사 빠름, 트레이서 적음 |
| LONGSHOT | 저격 | 4700 | 255/150/127 | 2.5x / 5x 스코프 |

첫 발 정확도, 이동/점프 시 탄 퍼짐, 카운터 스트레이핑, 무기별 반동 패턴(수직 상승 → 좌우 흔들림), 벽 관통, 헤드샷 배율이 구현되어 있습니다.

## 6. 폴더 구조

```
RIFTLINE/                      ← Unity 프로젝트 (이 폴더를 Unity Hub로 열기)
  Assets/_Project/
    Scripts/ Core · Gameplay · Weapons · Player · Match · AI · Abilities · FX · Map · UI · Editor
    Art/Resources/ Models(FBX) · Textures · UI · Fonts · Shaders · Materials(자동 생성)
    Audio/Resources/Audio/ SFX(WAV) · Music(OGG) · RiftlineMixer.mixer
    Data/Resources/Data/ map_hanseong.json · materials_*.json
    Scenes/ Boot · Game (자동 생성)
BlenderTools/                  ← Blender 에셋 생성 스크립트 (riftlib.py, build_*.py, SPEC.md, previews/)
Tools/audio/                   ← 사운드 합성 스크립트
licenses/                      ← 폰트 라이선스 (SIL OFL 1.1)
```

## 7. Blender로 에셋 수정·재생성

모든 모델은 `BlenderTools/build_*.py`에서 코드로 만들어집니다. 수치(길이, 색, 베벨 등)를 고친 뒤 다시 실행하면 FBX가 Unity 프로젝트 안으로 바로 덮어써집니다.

```bash
# 방법 A: 설치된 Blender 4.5+ 사용
blender -b -P BlenderTools/build_weapons.py
blender -b -P BlenderTools/build_characters.py
blender -b -P BlenderTools/build_textures.py
blender -b -P BlenderTools/build_map.py

# 방법 B: 파이썬 모듈 (Python 3.11)
pip install bpy==4.5.* numpy pillow scipy
python BlenderTools/build_weapons.py
```

규칙은 `BlenderTools/SPEC.md` (축: 앞 = Blender −Y, 위 = +Z, 1 unit = 1 m, 마커 이름 등). 재생성 후 Unity에서 **RIFTLINE → Rebuild Materials From Blender Data** 를 실행하면 머티리얼이 갱신됩니다.

사운드: `pip install numpy scipy soundfile` 후 `python Tools/audio/gen_audio.py`.

## 8. 문제 해결

| 증상 | 해결 |
|---|---|
| 화면이 분홍색 | Project Settings → Graphics → Default Render Pipeline에 `Assets/_Project/Settings/RIFTLINE_URP` 지정 (또는 RIFTLINE → 1. Setup Project) |
| 글자가 안 보임 / TMP Importer 창 | 창에서 **Import TMP Essentials** 클릭 후 Play 다시 |
| 키 입력이 안 먹음 | Project Settings → Player → Active Input Handling = **Input System Package (New)** 또는 **Both** (재시작) |
| 봇이 움직이지 않음 | 맵 NavMesh는 실행 시 비동기로 굽습니다 — 메인 메뉴에서 1~2초 후 시작하세요 |
| 맵이 회색 박스 | 맵 에셋 누락 시 자동으로 대체 블록아웃 맵이 사용됩니다. `Art/Resources/Models/Map/Map_Hanseong.fbx`와 `Data/.../map_hanseong.json` 확인 |

## 9. 라이선스

코드·에셋: 이 저장소 소유자. 폰트: Pretendard, Bebas Neue, Barlow Condensed — SIL Open Font License 1.1 (`licenses/`).
발로란트(VALORANT)는 Riot Games의 상표이며, 이 프로젝트는 게임 메커니즘을 참고한 독립 제작물로 원작의 이름·에셋을 사용하지 않습니다.
