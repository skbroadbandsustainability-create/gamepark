// 게임 데이터와 밸런스 수치 (여기 숫자만 바꾸면 난이도를 조절할 수 있어요)
window.NK = window.NK || {};

NK.data = {
  config: {
    maxLevel: 40, partyMax: 5, boxMax: 40, eggMax: 12, hearts: 3, potionMax: 9,
    walkSpeed: 7, rideSpeed: 13, wildCount: 9, wildRespawn: 20, nestRespawn: 45, gatherRespawn: 40,
  },

  // 속성: 불 → 풀 → 땅 → 번개 → 물 → 불 (화살표 방향으로 강함)
  elements: {
    fire: { name: '불', icon: '🔥', color: '#ff7a45', strong: 'grass' },
    grass: { name: '풀', icon: '🌿', color: '#5fbf5a', strong: 'earth' },
    earth: { name: '땅', icon: '⛰️', color: '#c39a5c', strong: 'bolt' },
    bolt: { name: '번개', icon: '⚡', color: '#f2c230', strong: 'water' },
    water: { name: '물', icon: '💧', color: '#4aa8f0', strong: 'fire' },
  },
  // 공격 방식: 힘 → 기술 → 속도 → 힘 (화살표 방향으로 이김)
  types: {
    pow: { name: '힘', icon: '💪', color: '#ff5f57', beats: 'tec' },
    tec: { name: '기술', icon: '🎯', color: '#39b36b', beats: 'spd' },
    spd: { name: '속도', icon: '💨', color: '#3d8bff', beats: 'pow' },
  },

  battle: {
    strongMul: 1.5, weakMul: 0.67,
    win: { deal: 1.7, take: 0.5, bond: 22 },
    draw: { deal: 0.8, take: 0.8, bond: 10 },
    lose: { deal: 0.4, take: 1.4, bond: 5 },
    combo: 1.7, comboBond: 30,          // 합동 공격
    guardTake: 0.35, guardBond: 14,
    special: 1.5,                       // 적의 큰 공격
    ride: 1.25, rideLoseBond: 40, ult: 4.2,
    habit: 0.7,                          // 적이 습관대로 공격할 확률
    enrageAt: 0.5, enrageAtk: 1.15,
    wildHp: 1.55, bossHp: 4.1, bossAtk: 1.4,
    potionHeal: 0.6, fleeChance: 0.85,
  },
  growth: { hp: 0.13, atk: 0.115, def: 0.08, star: 0.06 },
  player: { hp: 78, atk: 15, def: 14, weapon: 0.07, armor: 0.07 },
  exp: { needBase: 24, needStep: 20, gainBase: 12, gainStep: 11, boss: 3.5, bench: 0.6 },
  coins: { base: 12, step: 4, boss: 5 },
  forge: { max: 10, coin: 35, ore: 2 },  // 다음 등급 비용 = 값 × (등급 + 1)
  potionCost: 2,                         // 회복약 1개 = 약초 2개
  nest: { wake: [0, 0.18, 0.35, 0.55, 0.75], wakeTake: 0.12, star: [[0.66, 0.29, 0.05], [0.5, 0.38, 0.12], [0.35, 0.45, 0.2], [0.2, 0.48, 0.32], [0.05, 0.5, 0.45]] },

  // 몬스터 15종 (모두 동물을 바탕으로 한 오리지널). type = 동료일 때 쓰는 공격 방식,
  // habit = [평소 습관, 화났을 때 습관], skills = 배우는 레벨 1 / 6 / 14, cost = 유대 게이지
  // kind: atk 공격 / heal 회복 / stun 공격 + 한 턴 멈춤 / up 공격력 상승
  species: {
    dotobi: { name: '도토비', animal: '다람쥐', el: 'grass', type: 'spd', habit: ['spd', 'pow'], hp: 60, atk: 14, def: 12, bold: false,
      desc: '볼주머니에 도토리를 숨겨 두고 어디에 숨겼는지 잊어버려요.', ult: '도토리 대폭풍',
      skills: [['도토리 던지기', 'atk', 1.7, 20], ['새싹 간식', 'heal', 0.45, 30], ['덩굴 돌개', 'atk', 2.6, 40]] },
    daerong: { name: '대롱판', animal: '판다', el: 'grass', type: 'pow', habit: ['pow', 'tec'], hp: 78, atk: 14, def: 15, bold: false,
      desc: '대나무를 씹는 소리로 기분을 알 수 있어요.', ult: '대나무 숲 구르기',
      skills: [['대나무 치기', 'atk', 1.7, 20], ['느긋한 하품', 'stun', 1.0, 35], ['뒹굴 몸통박치기', 'atk', 2.7, 42]] },
    supgwan: { name: '숲관록', animal: '사슴', el: 'grass', type: 'tec', habit: ['tec', 'spd'], hp: 80, atk: 16, def: 15, boss: true,
      desc: '뿔에서 계절마다 다른 꽃이 피는 초원의 수호수.', ult: '사계절의 왕관',
      skills: [['꽃잎 가르기', 'atk', 1.9, 20], ['숲의 숨결', 'heal', 0.6, 35], ['뿌리의 노래', 'stun', 2.0, 45]] },

    pongdal: { name: '퐁달이', animal: '수달', el: 'water', type: 'tec', habit: ['tec', 'spd'], hp: 66, atk: 14, def: 13, bold: false,
      desc: '마음에 드는 조약돌을 평생 가지고 다녀요.', ult: '조약돌 소용돌이',
      skills: [['조약돌 튕기기', 'atk', 1.7, 20], ['물방울 목욕', 'heal', 0.45, 30], ['소용돌이', 'atk', 2.6, 40]] },
    cheombeong: { name: '첨벙펭', animal: '펭귄', el: 'water', type: 'pow', habit: ['pow', 'spd'], hp: 74, atk: 15, def: 13, bold: true,
      desc: '배로 미끄러질 때 제일 행복한 표정을 지어요.', ult: '빙글빙글 배치기',
      skills: [['배 미끄럼', 'atk', 1.7, 20], ['으쓱 자세', 'up', 1.35, 30], ['큰 물보라', 'atk', 2.7, 42]] },
    neuptuk: { name: '늪턱왕', animal: '악어', el: 'water', type: 'pow', habit: ['pow', 'tec'], hp: 88, atk: 16, def: 16, boss: true,
      desc: '등에 연꽃밭을 키우는 호수의 수호수. 하품이 아주 커요.', ult: '호수 뒤집기',
      skills: [['꼬리 물벼락', 'atk', 1.9, 20], ['늪의 자장가', 'stun', 1.4, 38], ['큰턱 물기', 'atk', 3.0, 46]] },

    sombul: { name: '솜불이', animal: '알파카', el: 'fire', type: 'tec', habit: ['tec', 'pow'], hp: 68, atk: 14, def: 14, bold: false,
      desc: '털 속이 난로처럼 따뜻해서 겨울에 인기가 많아요.', ult: '포근포근 불꽃놀이',
      skills: [['불씨 털기', 'atk', 1.7, 20], ['따뜻한 품', 'heal', 0.45, 30], ['불꽃 솜사탕', 'atk', 2.6, 40]] },
    hwarong: { name: '화롱닭', animal: '수탉', el: 'fire', type: 'spd', habit: ['spd', 'tec'], hp: 60, atk: 16, def: 11, bold: true,
      desc: '해가 뜨기 한 시간 전부터 목을 풀어요.', ult: '새벽을 여는 불새걸음',
      skills: [['불깃 차기', 'atk', 1.8, 20], ['우렁찬 꼬끼오', 'up', 1.35, 30], ['아침놀 돌진', 'atk', 2.7, 42]] },
    yongam: { name: '용암멧', animal: '멧돼지', el: 'fire', type: 'pow', habit: ['pow', 'spd'], hp: 88, atk: 17, def: 15, boss: true,
      desc: '등에서 작은 화산이 보글거리는 협곡의 수호수.', ult: '화산 대돌진',
      skills: [['용암 들이받기', 'atk', 2.0, 20], ['땅 울리기', 'stun', 1.4, 38], ['분화', 'atk', 3.0, 46]] },

    ttoreu: { name: '또르갑', animal: '아르마딜로', el: 'earth', type: 'pow', habit: ['pow', 'tec'], hp: 74, atk: 13, def: 18, bold: false,
      desc: '언덕을 보면 일단 굴러 내려가고 봐요.', ult: '끝없이 또르르',
      skills: [['또르르 박치기', 'atk', 1.7, 20], ['단단한 다짐', 'up', 1.35, 30], ['바위 굴림', 'atk', 2.7, 42]] },
    moraebong: { name: '모래봉', animal: '낙타', el: 'earth', type: 'tec', habit: ['tec', 'pow'], hp: 80, atk: 14, def: 15, bold: true,
      desc: '혹 안에 물 대신 모래 과자를 저장해요.', ult: '신기루 행진',
      skills: [['모래 뿜기', 'atk', 1.7, 20], ['오아시스 쉼터', 'heal', 0.5, 32], ['모래 회오리', 'stun', 1.8, 44]] },
    bawiko: { name: '바위코', animal: '코뿔소', el: 'earth', type: 'pow', habit: ['pow', 'tec'], hp: 92, atk: 17, def: 19, boss: true,
      desc: '걸음마다 새 길이 생기는 사막의 수호수.', ult: '대지를 여는 뿔',
      skills: [['뿔 치올리기', 'atk', 2.0, 20], ['바위 갑옷', 'up', 1.5, 32], ['산울림', 'stun', 2.1, 48]] },

    beonjjeok: { name: '번쩍치', animal: '치타', el: 'bolt', type: 'spd', habit: ['spd', 'tec'], hp: 62, atk: 17, def: 12, bold: true,
      desc: '너무 빨라서 자기 그림자와 달리기 시합을 해요.', ult: '눈 깜짝할 사이',
      skills: [['번쩍 할퀴기', 'atk', 1.8, 20], ['찌릿 발도장', 'stun', 1.1, 35], ['번개 질주', 'atk', 2.8, 42]] },
    jjirit: { name: '찌릿염', animal: '염소', el: 'bolt', type: 'pow', habit: ['pow', 'spd'], hp: 74, atk: 15, def: 15, bold: false,
      desc: '뿔을 비비면 정전기로 수염이 곤두서요.', ult: '뿔끝 벼락',
      skills: [['정전기 박치기', 'atk', 1.7, 20], ['매애 기합', 'up', 1.35, 30], ['낙뢰 뿔', 'atk', 2.7, 42]] },
    cheondung: { name: '천둥갈기', animal: '사자', el: 'bolt', type: 'spd', habit: ['spd', 'pow'], hp: 88, atk: 18, def: 16, boss: true,
      desc: '갈기에 먹구름을 두른 고원의 수호수. 천둥은 사실 코골이예요.', ult: '하늘을 깨우는 포효',
      skills: [['벼락 발톱', 'atk', 2.0, 20], ['천둥 포효', 'stun', 1.5, 38], ['먹구름 폭풍', 'atk', 3.1, 46]] },
  },
  skillLevels: [1, 6, 14],
  starters: ['dotobi', 'sombul', 'pongdal'],

  // 지역 5곳. liquid = 그 속성의 동료를 타면 건널 수 있는 곳, lock = 봉인 상자를 여는 속성
  areas: [
    { name: '햇살초원', el: 'grass', lv: [1, 5], boss: 'supgwan', bossLv: 7, wild: ['dotobi', 'daerong', 'dotobi', 'pongdal'], eggs: ['dotobi', 'daerong', 'pongdal', 'sombul'],
      liquid: { name: '연못', el: 'water', color: 0x4fb7f0 }, lock: 'grass', sky: 0xa8dcff, low: 0x7ccf62, high: 0xb2dd74, leaf: 0x4fae4c, trunk: 0x8a5f3c, rock: 0xa9afb5, tree: 'round' },
    { name: '물안개 호수', el: 'water', lv: [7, 11], boss: 'neuptuk', bossLv: 14, wild: ['pongdal', 'cheombeong', 'cheombeong', 'hwarong'], eggs: ['pongdal', 'cheombeong', 'hwarong', 'beonjjeok'],
      liquid: { name: '호수', el: 'water', color: 0x3f9ddb }, lock: 'water', sky: 0xc4e4ea, low: 0x6dbf95, high: 0x9ad3b0, leaf: 0x3f9a7c, trunk: 0x6c5a4c, rock: 0x8aa0ab, tree: 'pine' },
    { name: '붉은 협곡', el: 'fire', lv: [14, 18], boss: 'yongam', bossLv: 21, wild: ['sombul', 'hwarong', 'hwarong', 'ttoreu'], eggs: ['sombul', 'hwarong', 'ttoreu', 'daerong'],
      liquid: { name: '용암', el: 'fire', color: 0xff6a2a }, lock: 'fire', sky: 0xffcfa6, low: 0xc9714b, high: 0xe09a62, leaf: 0xd8592f, trunk: 0x5a3a30, rock: 0x8c4a38, tree: 'dead' },
    { name: '바람사막', el: 'earth', lv: [21, 25], boss: 'bawiko', bossLv: 28, wild: ['ttoreu', 'moraebong', 'moraebong', 'beonjjeok'], eggs: ['ttoreu', 'moraebong', 'jjirit', 'cheombeong'],
      liquid: { name: '모래늪', el: 'earth', color: 0xb98a48 }, lock: 'earth', sky: 0xffe9b8, low: 0xe6c37a, high: 0xf3dca0, leaf: 0x5fa15a, trunk: 0x5fa15a, rock: 0xc79d62, tree: 'cactus' },
    { name: '천둥 고원', el: 'bolt', lv: [28, 32], boss: 'cheondung', bossLv: 35, wild: ['beonjjeok', 'jjirit', 'jjirit', 'moraebong'], eggs: ['beonjjeok', 'jjirit', 'moraebong', 'sombul'],
      liquid: { name: '구름바다', el: 'bolt', color: 0xe9ecff }, lock: 'bolt', sky: 0x9aa3d6, low: 0x7b86b8, high: 0xb4a9d8, leaf: 0xf0cf5a, trunk: 0x54507a, rock: 0x6b6f9c, tree: 'pine' },
  ],

  story: {
    intro: ['먼 옛날부터 별종이 매일 밤 자장가를 울려 주었어요.', '그런데 별종이 다섯 조각으로 깨져 버렸고, 다섯 수호수는 잠을 못 자 몹시 예민해졌어요!', '당신은 알을 돌보는 "둥지지기"예요. 동료 몬스터와 함께 조각을 모아 모두를 재워 주세요.'],
    ending: ['다섯 조각이 하나로 모여 별종이 다시 울려요. 뎅…', '초원도, 호수도, 협곡도, 사막도, 고원도 오랜만에 포근한 밤을 맞았어요.', '둥지지기의 모험은 계속돼요! 수호수들이 더 강해져서 다시 놀자고 기다려요.'],
  },
};

// 이름 뒤에 알맞은 조사 붙이기: NK.josa('도토비', '이/가') → '도토비가'
NK.josa = function (w, pair) {
  const c = w.charCodeAt(w.length - 1) - 0xac00, p = pair.split('/');
  const last = c >= 0 && c < 11172 ? c % 28 : 0;
  return w + (last && !(p[0] === '으로' && last === 8) ? p[0] : p[1]);
};
