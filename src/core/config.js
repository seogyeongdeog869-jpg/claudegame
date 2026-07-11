// ============================================================
//  config.js — 게임 전역 설정
//  밸런스/월드 크기 등을 여기서 한 번에 조정할 수 있다.
// ============================================================
window.JJK = window.JJK || {};

JJK.CONFIG = {
  // ----- 월드 (청크 기반 무한 지형) -----
  WORLD_SEED: 20180303,      // 지형 생성 시드 (바꾸면 완전히 다른 월드)
  CHUNK_SIZE: 60,            // 청크 한 변 길이 (미터)
  CHUNK_SEGMENTS: 24,        // 청크당 지형 분할 수 (높을수록 부드럽고 무거움)
  VIEW_RADIUS: 3,            // 플레이어 주변 몇 청크까지 로드할지
  TERRAIN_HEIGHT: 7,         // 언덕 최대 높이
  TERRAIN_SCALE: 0.02,       // 지형 노이즈 스케일 (작을수록 완만)

  // ----- 낮/밤 -----
  DAY_LENGTH: 150,           // 하루 길이 (초)

  // ----- 플레이어 -----
  PLAYER: {
    MAX_HP: 100,
    MAX_CE: 100,             // 주력 (Cursed Energy)
    CE_REGEN: 6,             // 초당 주력 회복량
    MOVE_SPEED: 9,
    JUMP_POWER: 10,
    GRAVITY: 28,
    DASH_SPEED: 28,          // 대시 순간 속도
    DASH_COST: 8,            // 대시 주력 소모
    DASH_COOLDOWN: 0.9,
  },

  // ----- 전투 -----
  COMBAT: {
    MELEE_RANGE: 3.2,        // 근접 공격 사거리
    MELEE_ARC: Math.PI * 0.7,// 근접 공격 각도 범위
    MELEE_DAMAGE: [12, 12, 22], // 3연타 콤보 데미지
    COMBO_WINDOW: 0.9,       // 콤보 유지 시간 (초)
    BLACK_FLASH_CHANCE: 0.12,// 흑섬 발동 확률
    BLACK_FLASH_MULT: 2.5,   // 흑섬 데미지 배율
  },

  // ----- 술식 -----
  TECHNIQUES: {
    BOLT: { COST: 15, DAMAGE: 30, SPEED: 45, LIFE: 2.0, RADIUS: 1.8 }, // 주력탄
    DOMAIN: { COST: 50, DRAIN: 12, RADIUS: 26, DPS: 18, SLOW: 0.45 },  // 영역전개
    REVERSE: { DRAIN: 22, HEAL: 16 },                                  // 반전술식 (초당)
  },

  // ----- 저주 (적) -----
  CURSE: {
    MAX_NEARBY: 8,           // 플레이어 주변 최대 마릿수
    SPAWN_INTERVAL: 3.0,     // 스폰 체크 주기 (초)
    SPAWN_MIN_DIST: 30,      // 플레이어로부터 최소 스폰 거리
    SPAWN_MAX_DIST: 65,
    DESPAWN_DIST: 130,       // 이 거리보다 멀어지면 제거
    AGGRO_RANGE: 22,         // 플레이어 감지 거리
    // 등급별 스펙: [4급, 3급, 2급]  — 새 등급은 여기 추가
    GRADES: [
      { name: '4급 저주', hp: 40,  damage: 8,  speed: 4.5, scale: 1.0, color: 0x4a6b3a, ce: 10 },
      { name: '3급 저주', hp: 90,  damage: 14, speed: 5.5, scale: 1.4, color: 0x5a3a7a, ce: 22 },
      { name: '2급 저주', hp: 180, damage: 22, speed: 6.0, scale: 1.9, color: 0x7a2a2a, ce: 45 },
    ],
  },

  // ----- 성장 (제령 수에 따른 승급) -----
  RANKS: [
    { kills: 0,  title: '4급 주술사' },
    { kills: 5,  title: '3급 주술사' },
    { kills: 15, title: '2급 주술사' },
    { kills: 30, title: '1급 주술사' },
    { kills: 60, title: '특급 주술사' },
  ],
};
