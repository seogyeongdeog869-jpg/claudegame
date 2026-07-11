"""
🤖 AI 자동응답 디스코드 봇 ── 자동설치 실행 버전 (파일 하나로 끝!)
=====================================================================
답장하기 귀찮을 때, 봇이 대신 대화 맥락에 맞는 답장을 해줍니다.

★ 이 파일은 필요한 라이브러리(discord.py, anthropic)를 자동으로 설치합니다.
  따로 'pip install' 할 필요 없이, 그냥 이 파일을 실행하기만 하면 됩니다.

────────────────────────────────────────────────────────────────
▶ 실행 방법 (2단계)
────────────────────────────────────────────────────────────────
  1) 아래 CONFIG 칸에 토큰 2개 붙여넣기
       - DISCORD_TOKEN     : Discord Developer Portal → Bot → Reset Token
       - ANTHROPIC_API_KEY : console.anthropic.com → API Keys
     ⚠️ 디스코드 개발자 포털 Bot 설정에서
        "MESSAGE CONTENT INTENT" 를 반드시 켜세요! (안 켜면 메시지를 못 읽음)

  2) 이 파일 실행:
       - 윈도우: 파일 더블클릭  (또는 터미널에서  python run_bot.py)
       - 맥/리눅스: 터미널에서  python3 run_bot.py

  (파이썬 3.9 이상이 설치돼 있어야 합니다: https://www.python.org/downloads/ )

────────────────────────────────────────────────────────────────
▶ 사용법 (디스코드 채팅창에서)
────────────────────────────────────────────────────────────────
  • 봇 @멘션 또는 DM   → AI가 답장
  • !자동응답 on        → 이 채널 모든 메시지에 자동 답장
  • !자동응답 off       → 자동 답장 끄기
  • !페르소나 <설명>    → 말투/성격 바꾸기
  • !초기화             → 대화 기억 지우기
  • !도움               → 도움말

※ 이 파일에 토큰을 직접 넣었다면 깃허브 등에 올리지 마세요.
"""

# ══════════════════════════════════════════════════════════════════
#  0단계: 필요한 라이브러리 자동 설치 (없으면 알아서 설치함)
# ══════════════════════════════════════════════════════════════════
import importlib
import subprocess
import sys


def _ensure(pip_name: str, import_name: str) -> None:
    try:
        importlib.import_module(import_name)
    except ImportError:
        print(f"📦 '{pip_name}' 설치 중... (처음 한 번만 걸립니다)")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "--quiet", pip_name])
        print(f"   ✅ '{pip_name}' 설치 완료")


_ensure("discord.py", "discord")
_ensure("anthropic", "anthropic")

import collections  # noqa: E402

import anthropic  # noqa: E402
import discord  # noqa: E402

# ══════════════════════════════════════════════════════════════════
#  CONFIG  ── 여기에 토큰을 붙여넣으세요 (또는 환경변수로 설정)
# ══════════════════════════════════════════════════════════════════
import os  # noqa: E402

DISCORD_TOKEN = os.getenv("DISCORD_TOKEN", "여기에_디스코드_봇_토큰_붙여넣기")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "여기에_클로드_API_키_붙여넣기")

MODEL = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-8")  # 저렴/빠르게: claude-haiku-4-5
MAX_HISTORY = 10                                          # 기억할 최근 대화 쌍 개수
PERSONA = (
    "너는 친근하고 자연스러운 대화 상대야. 상대방 메시지에 카톡 답장하듯이 "
    "짧고 편하게 반응해줘. 너무 길게 쓰지 말고, 이모지도 가끔 써도 좋아. "
    "생각 과정은 쓰지 말고 바로 답장 내용만, 반드시 한국어로 보내."
)
# ══════════════════════════════════════════════════════════════════

COMMAND_PREFIX = "!"
claude = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY)

# ── 봇 상태 (메모리 저장; 재시작하면 초기화) ──────────────────────────
auto_reply_channels: set[int] = set()
personas: dict[int, str] = {}
history: dict[int, collections.deque] = collections.defaultdict(
    lambda: collections.deque(maxlen=MAX_HISTORY * 2)
)

# ── 디스코드 클라이언트 ────────────────────────────────────────────────
intents = discord.Intents.default()
intents.message_content = True   # 개발자 포털에서도 이 인텐트를 켜야 함
client = discord.Client(intents=intents)


def split_message(text: str, limit: int = 2000) -> list[str]:
    """디스코드 2000자 제한에 맞춰 나눔."""
    if len(text) <= limit:
        return [text]
    chunks, current = [], ""
    for line in text.split("\n"):
        if len(current) + len(line) + 1 > limit:
            if current:
                chunks.append(current)
            while len(line) > limit:
                chunks.append(line[:limit])
                line = line[limit:]
            current = line
        else:
            current = f"{current}\n{line}" if current else line
    if current:
        chunks.append(current)
    return chunks


async def generate_reply(channel_id: int, author: str, content: str) -> str:
    """대화 맥락 + 새 메시지를 Claude에게 보내 답장을 받음."""
    convo = history[channel_id]
    messages = list(convo) + [{"role": "user", "content": f"{author}: {content}"}]
    system_prompt = personas.get(channel_id, PERSONA)

    response = await claude.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=system_prompt,
        thinking={"type": "disabled"},      # 채팅이라 빠른 응답 우선
        output_config={"effort": "low"},    # 간결하고 빠르게
        messages=messages,
    )

    reply = "".join(b.text for b in response.content if b.type == "text").strip()
    if not reply:
        reply = "음… 뭐라고 답해야 할지 모르겠어 😅"

    convo.append({"role": "user", "content": f"{author}: {content}"})
    convo.append({"role": "assistant", "content": reply})
    return reply


async def handle_command(message: discord.Message) -> bool:
    """`!` 명령어 처리. 처리했으면 True."""
    parts = message.content[len(COMMAND_PREFIX):].strip().split(maxsplit=1)
    if not parts:
        return False
    cmd = parts[0].lower()
    arg = parts[1] if len(parts) > 1 else ""
    ch = message.channel.id

    if cmd in ("자동응답", "auto"):
        if arg.lower() in ("on", "켜기", "켜"):
            auto_reply_channels.add(ch)
            await message.channel.send("✅ 자동응답을 **켰어요**. 이 채널의 메시지에 제가 대신 답할게요!")
        elif arg.lower() in ("off", "끄기", "꺼"):
            auto_reply_channels.discard(ch)
            await message.channel.send("🛑 자동응답을 **껐어요**. 이제 저를 @멘션할 때만 답할게요.")
        else:
            state = "켜짐 ✅" if ch in auto_reply_channels else "꺼짐 🛑"
            await message.channel.send(f"현재 자동응답: **{state}**\n`!자동응답 on` / `!자동응답 off` 로 바꿀 수 있어요.")
        return True

    if cmd in ("페르소나", "persona"):
        if arg:
            personas[ch] = arg
            await message.channel.send("🎭 이 채널의 성격(페르소나)을 새로 설정했어요.")
        else:
            await message.channel.send(f"현재 페르소나:\n> {personas.get(ch, PERSONA)[:1800]}")
        return True

    if cmd in ("초기화", "reset"):
        history.pop(ch, None)
        await message.channel.send("🧹 이 채널의 대화 기억을 초기화했어요.")
        return True

    if cmd in ("도움", "help"):
        await message.channel.send(
            "**🤖 AI 자동응답 봇 사용법**\n"
            "• 저를 @멘션하거나 DM 보내면 답장해요\n"
            "• `!자동응답 on` — 이 채널의 모든 메시지에 자동 답장\n"
            "• `!자동응답 off` — 자동 답장 끄기\n"
            "• `!페르소나 <설명>` — 제 말투/성격 바꾸기\n"
            "• `!초기화` — 대화 기억 지우기\n"
            "• `!도움` — 이 도움말"
        )
        return True

    return False


@client.event
async def on_ready():
    print(f"✅ 로그인 완료: {client.user}  (모델: {MODEL})")
    print("   이제 디스코드에서 봇에게 말을 걸어보세요!")


@client.event
async def on_message(message: discord.Message):
    if message.author.bot:
        return

    if message.content.startswith(COMMAND_PREFIX):
        if await handle_command(message):
            return

    is_dm = message.guild is None
    is_mention = client.user in message.mentions
    is_auto = message.channel.id in auto_reply_channels
    if not (is_dm or is_mention or is_auto):
        return

    content = message.content
    for m in message.mentions:
        content = content.replace(f"<@{m.id}>", "").replace(f"<@!{m.id}>", "")
    content = content.strip()
    if not content:
        return

    try:
        async with message.channel.typing():
            reply = await generate_reply(message.channel.id, message.author.display_name, content)
        for chunk in split_message(reply):
            await message.channel.send(chunk)
    except anthropic.AuthenticationError:
        await message.channel.send("⚠️ Claude API 키가 잘못됐어요. ANTHROPIC_API_KEY를 확인해 주세요.")
    except anthropic.RateLimitError:
        await message.channel.send("⏳ 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.")
    except Exception as e:  # noqa: BLE001
        print(f"[에러] {e}")
        await message.channel.send("⚠️ 답장을 만드는 중에 문제가 생겼어요.")


def main() -> None:
    if "붙여넣기" in DISCORD_TOKEN:
        input("❌ DISCORD_TOKEN을 파일 위쪽 CONFIG 칸에 붙여넣으세요.\n   (엔터를 누르면 종료됩니다)")
        return
    if "붙여넣기" in ANTHROPIC_API_KEY:
        input("❌ ANTHROPIC_API_KEY를 파일 위쪽 CONFIG 칸에 붙여넣으세요.\n   (엔터를 누르면 종료됩니다)")
        return
    client.run(DISCORD_TOKEN)


if __name__ == "__main__":
    main()
