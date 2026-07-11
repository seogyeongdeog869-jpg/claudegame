# 🤖 AI 자동응답 디스코드 봇

답장하기 귀찮을 때, 봇이 대신 **대화 맥락에 맞는 답장**을 해주는 디스코드 봇입니다.
Python + [discord.py] + [Claude API]로 만들어졌어요.

## 무엇을 하나요?

- 봇을 **@멘션**하거나 **DM**을 보내면 → AI가 자연스럽게 답장
- 채널에서 `!자동응답 on` 을 켜면 → 그 채널의 **모든 메시지에 자동으로 답장**
- 최근 대화를 기억해서 맥락을 이어감
- 말투/성격(페르소나)을 자유롭게 바꿀 수 있음

---

## 1. 준비물 2가지

### ① 디스코드 봇 토큰 만들기
1. https://discord.com/developers/applications 접속 → **New Application**
2. 왼쪽 **Bot** 메뉴 → **Reset Token** → 토큰 복사 📋
3. 같은 화면 아래 **Privileged Gateway Intents** 에서
   **MESSAGE CONTENT INTENT** 를 **켜기** (⚠️ 이거 안 켜면 메시지를 못 읽어요)
4. 왼쪽 **OAuth2 → URL Generator** →
   - SCOPES: `bot` 체크
   - BOT PERMISSIONS: `Send Messages`, `Read Message History` 체크
   - 맨 아래 생성된 URL로 접속해서 봇을 내 서버에 초대

### ② Claude API 키 만들기
1. https://console.anthropic.com → **API Keys** → **Create Key** → 복사 📋

---

## 2. 설치 & 실행

```bash
# 이 폴더로 이동
cd discord_bot

# (권장) 가상환경 만들기
python -m venv .venv
source .venv/bin/activate        # 윈도우: .venv\Scripts\activate

# 라이브러리 설치
pip install -r requirements.txt

# 환경변수 파일 만들기
cp .env.example .env
#  → .env 파일을 열어서 DISCORD_TOKEN, ANTHROPIC_API_KEY 를 채워넣으세요

# 실행!
python bot.py
```

`✅ 로그인 완료: ...` 가 뜨면 성공입니다.

---

## 3. 사용법 (디스코드 채팅창에서)

| 명령어 | 설명 |
|--------|------|
| 봇 @멘션 / DM | AI가 답장 |
| `!자동응답 on` | 이 채널의 모든 메시지에 자동 답장 |
| `!자동응답 off` | 자동 답장 끄기 |
| `!페르소나 <설명>` | 말투/성격 바꾸기 (예: `!페르소나 시크하고 짧게 답하는 친구`) |
| `!초기화` | 대화 기억 지우기 |
| `!도움` | 도움말 |

---

## 4. 자주 묻는 것

**Q. 응답이 너무 비싸거나 느려요.**
`.env` 에서 `ANTHROPIC_MODEL=claude-haiku-4-5` 로 바꾸면 더 저렴하고 빠릅니다.

**Q. 봇이 메시지에 반응을 안 해요.**
개발자 포털에서 **MESSAGE CONTENT INTENT** 를 켰는지 확인하세요 (1번 ③).

**Q. 대화 기억은 어디에 저장되나요?**
지금은 메모리에만 저장돼서 봇을 재시작하면 초기화됩니다. 영구 저장이 필요하면 알려주세요.

---

## ⚠️ 주의
- `.env` 파일(토큰·키)은 **절대 깃허브에 올리지 마세요.** (`.gitignore`에 이미 등록돼 있음)
- 자동응답 봇은 상대방에게 "AI가 대신 답한다"는 걸 알리는 게 예의상 좋아요.

[discord.py]: https://discordpy.readthedocs.io/
[Claude API]: https://docs.claude.com/
