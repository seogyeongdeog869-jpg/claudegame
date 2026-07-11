"""
AI 자동응답 디스코드 봇
--------------------------------
답장하기 귀찮을 때, 봇이 대신 대화 맥락에 맞는 답을 해줍니다.

동작 방식
  - 봇을 @멘션하거나 DM을 보내면 → AI가 답장
  - 채널에서 `!자동응답 on` 을 켜면 → 그 채널의 모든 메시지에 AI가 답장
  - 대화 맥락(최근 N개)을 기억해서 자연스럽게 이어서 대화

필요한 것
  - DISCORD_TOKEN     : 디스코드 봇 토큰
  - ANTHROPIC_API_KEY : Claude API 키
  (둘 다 .env 파일로 넣습니다. README.md 참고)
"""

import os
import collections

import anthropic
import discord
from dotenv import load_dotenv

# ── 설정 ──────────────────────────────────────────────────────────────
load_dotenv()

DISCORD_TOKEN = os.getenv("DISCORD_TOKEN")
MODEL = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-8")
MAX_HISTORY = int(os.getenv("MAX_HISTORY", "10"))   # 채널별로 기억할 최근 대화 개수
COMMAND_PREFIX = "!"

DEFAULT_PERSONA = os.getenv(
    "PERSONA",
    "너는 친근하고 자연스러운 대화 상대야. 상대방 메시지에 카톡 답장하듯이 "
    "짧고 편하게 반응해줘. 너무 길게 쓰지 말고, 이모지도 가끔 써도 좋아. "
    "생각 과정은 쓰지 말고 바로 답장 내용만, 반드시 한국어로 보내.",
)

# Claude 클라이언트 (ANTHROPIC_API_KEY 환경변수를 자동으로 읽음)
claude = anthropic.AsyncAnthropic()

# ── 봇 상태 (메모리에만 저장; 재시작하면 초기화됨) ──────────────────────
auto_reply_channels: set[int] = set()                     # 자동응답 켜진 채널
personas: dict[int, str] = {}                             # 채널별 페르소나 override
history: dict[int, collections.deque] = collections.defaultdict(
    lambda: collections.deque(maxlen=MAX_HISTORY * 2)     # user/assistant 한 쌍 = 2개
)

# ── 디스코드 클라이언트 ────────────────────────────────────────────────
intents = discord.Intents.default()
intents.message_content = True   # 메시지 내용을 읽으려면 필요 (개발자 포털에서도 켜야 함)
client = discord.Client(intents=intents)


# ── 헬퍼 함수 ──────────────────────────────────────────────────────────
def split_message(text: str, limit: int = 2000) -> list[str]:
    """디스코드 메시지 길이 제한(2000자)에 맞춰 잘라줌."""
    if len(text) <= limit:
        return [text]
    chunks, current = [], ""
    for line in text.split("\n"):
        if len(current) + len(line) + 1 > limit:
            if current:
                chunks.append(current)
            # 한 줄 자체가 너무 길면 강제로 자름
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
    """대화 맥락 + 새 메시지를 Claude에게 보내 답장을 받아옴."""
    convo = history[channel_id]
    messages = list(convo) + [{"role": "user", "content": f"{author}: {content}"}]
    system_prompt = personas.get(channel_id, DEFAULT_PERSONA)

    response = await claude.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=system_prompt,
        thinking={"type": "disabled"},          # 채팅이라 빠른 응답 우선
        output_config={"effort": "low"},        # 간결하고 빠르게
        messages=messages,
    )

    reply = "".join(block.text for block in response.content if block.type == "text").strip()
    if not reply:
        reply = "음… 뭐라고 답해야 할지 모르겠어 😅"

    # 대화 맥락에 이번 주고받은 내용을 저장
    convo.append({"role": "user", "content": f"{author}: {content}"})
    convo.append({"role": "assistant", "content": reply})
    return reply


async def handle_command(message: discord.Message) -> bool:
    """`!` 로 시작하는 명령어 처리. 처리했으면 True 반환."""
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
            await message.channel.send(
                f"현재 자동응답: **{state}**\n"
                f"`!자동응답 on` / `!자동응답 off` 로 바꿀 수 있어요."
            )
        return True

    if cmd in ("페르소나", "persona"):
        if arg:
            personas[ch] = arg
            await message.channel.send("🎭 이 채널의 성격(페르소나)을 새로 설정했어요.")
        else:
            current = personas.get(ch, DEFAULT_PERSONA)
            await message.channel.send(f"현재 페르소나:\n> {current[:1800]}")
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


# ── 이벤트 핸들러 ──────────────────────────────────────────────────────
@client.event
async def on_ready():
    print(f"✅ 로그인 완료: {client.user}  (모델: {MODEL})")


@client.event
async def on_message(message: discord.Message):
    # 봇 자신이나 다른 봇의 메시지는 무시
    if message.author.bot:
        return

    # 명령어 처리
    if message.content.startswith(COMMAND_PREFIX):
        if await handle_command(message):
            return

    is_dm = message.guild is None
    is_mention = client.user in message.mentions
    is_auto = message.channel.id in auto_reply_channels

    # DM · 멘션 · 자동응답 채널일 때만 답장
    if not (is_dm or is_mention or is_auto):
        return

    # 멘션 텍스트(<@1234>)는 제거해서 깔끔하게
    content = message.content
    for mention in message.mentions:
        content = content.replace(f"<@{mention.id}>", "").replace(f"<@!{mention.id}>", "")
    content = content.strip()
    if not content:
        return

    try:
        async with message.channel.typing():
            reply = await generate_reply(
                message.channel.id, message.author.display_name, content
            )
        for chunk in split_message(reply):
            await message.channel.send(chunk)
    except anthropic.AuthenticationError:
        await message.channel.send("⚠️ Claude API 키가 잘못됐어요. `.env`의 ANTHROPIC_API_KEY를 확인해 주세요.")
    except anthropic.RateLimitError:
        await message.channel.send("⏳ 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.")
    except Exception as e:  # noqa: BLE001  (마지막 안전망)
        print(f"[에러] {e}")
        await message.channel.send("⚠️ 답장을 만드는 중에 문제가 생겼어요.")


# ── 실행 ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    if not DISCORD_TOKEN:
        raise SystemExit("❌ DISCORD_TOKEN이 없습니다. .env 파일을 확인하세요 (.env.example 참고).")
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise SystemExit("❌ ANTHROPIC_API_KEY가 없습니다. .env 파일을 확인하세요 (.env.example 참고).")
    client.run(DISCORD_TOKEN)
