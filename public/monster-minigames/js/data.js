// 미니게임 목록과 설정값. 수치(시간, 속도, 점수)는 이 파일에서 조절한다.
// 게임 코드는 js/games/ 에 있고, id가 같은 코드가 등록되면 목록에서 플레이할 수 있게 된다.
// players: [최소, 최대] 인원. 1이면 1인용, 2 이상이면 한 키보드에서 같이 하는 다인용.
// oneKey: true면 각자 키 하나만 쓴다 (keys.oneKey, 4명까지).
window.GameData = window.GameData || {};

GameData.minigames = {
  // 다인용 키 배치. 이동형 게임은 P1/P2만 쓰고, 키 하나만 쓰는 게임은 oneKey로 4명까지.
  keys: {
    p1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', a: 'KeyF', b: 'KeyG', label: 'WASD · F/G' },
    p2: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'KeyK', b: 'KeyL', label: '방향키 · K/L' },
    // 3~4명 이동 게임 (블록 땅따먹기)용
    p3: { up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL', a: 'KeyU', b: 'KeyO', label: 'IJKL' },
    p4: { up: 'Numpad8', down: 'Numpad5', left: 'Numpad4', right: 'Numpad6', a: 'Numpad0', b: 'NumpadDecimal', label: '숫자패드 8456' },
    // 키 하나 게임 (경주, 반응속도 등): 키보드에 넓게 떨어진 키
    oneKey: [
      { code: 'KeyQ', label: 'Q' },
      { code: 'KeyV', label: 'V' },
      { code: 'KeyM', label: 'M' },
      { code: 'KeyP', label: 'P' }
    ]
  },
  // 플레이어 색 (P1~P4)
  playerColors: ['#ff6b5a', '#4fa8ff', '#7ad65a', '#ffc94a'],
  // 플레이어마다 맡는 몬스터 (1단계 모습으로 그림)
  playerMonsters: ['fox', 'turtle', 'rabbit', 'cat'],

  list: [
    // ---- 1인용 ----
    { id: 'tower', name: '블록 탑 쌓기', players: [1, 1], desc: '좌우로 움직이는 블록을 타이밍 맞춰 떨어뜨려 높이 쌓아요. 어긋난 부분은 잘려 나가요.',
      controls: 'Space · 클릭 · 터치: 떨어뜨리기',
      settings: { startWidth: 6, startSpeed: 5, speedUp: 0.35, maxSpeed: 16, perfectMargin: 0.12 } },
    { id: 'cloudJump', name: '깡총이 구름점프', players: [1, 1], desc: '깡총이가 구름을 밟고 위로위로! 움직이는 구름, 한 번 밟으면 무너지는 회색 구름, 높이 튀는 번개 발판이 있어요.',
      controls: '← → 또는 A D · 터치: 화면 왼쪽/오른쪽 누르기',
      // maxReach: 다음 길 구름이 바로 아래 구름에서 가로로 떨어질 수 있는 최대 거리, moveRange: 움직이는 구름이 오가는 거리
      settings: { gravity: 1500, jumpSpeed: 800, springSpeed: 1400, moveSpeed: 420, cloudW: 120, minCloudW: 85,
        gapMin: 60, maxReach: 240, moveRange: 110, springChance: 0.06 } },
    { id: 'mineRun', name: '광산 탈출 러너', players: [1, 1], desc: '꼼지가 갱도를 달려요! 바위는 점프로 넘고, 낮은 들보는 숙여서 지나가요. 광석을 먹으면 보너스.',
      controls: 'Space·↑ 점프 · ↓ 숙이기 · 터치: 점프/숙이기 버튼',
      // 속도는 px/초 (60px = 1m). beamAfter·doubleAfter: 들보와 바위 두 개가 나오기 시작하는 거리(m)
      settings: { startSpeed: 380, maxSpeed: 760, speedUp: 8, gravity: 2400, jumpSpeed: 720, minGapTime: 0.9, extraGapTime: 0.9,
        beamAfter: 40, doubleAfter: 80, oreChance: 0.5, oreBonus: 5, crystalBonus: 20 } },
    { id: 'ballTarget', name: '몬스터볼 과녁', players: [1, 1], desc: '각도와 힘을 맞춰 몬스터볼을 던져 과녁을 맞혀요. 가운데 5점! 공은 10개, 갈수록 바람이 불고 과녁이 움직여요.',
      controls: '↑↓ 각도 · Space 누르고 있다가 떼면 던지기 · 터치·마우스: 뒤로 끌었다 놓기',
      settings: { balls: 10, gravity: 600, minPower: 300, maxPower: 820, chargeTime: 1.0, dragFull: 180,
        targetR: 70, windFrom: 3, moveFrom: 6, maxWind: 120 } },
    { id: 'memory', name: '몬스터 짝 맞추기', players: [1, 1], desc: '뒤집힌 카드에서 같은 몬스터 두 장을 찾아요. 빨리, 적게 틀릴수록 점수가 높아요.',
      controls: '카드 클릭·터치 (또는 방향키로 고르고 Space)',
      settings: { cols: 4, rows: 4, previewTime: 2, flipBack: 0.8, baseScore: 1000, missPenalty: 25, timePenalty: 6 } },
    { id: 'fishing', name: '물방이 낚시', players: [1, 1], desc: '찌를 던지고, 입질(!)이 오면 바로 누르고, 바늘을 초록 칸에 멈춰 물고기를 낚아요.',
      controls: 'Space · 클릭 · 터치',
      settings: { duration: 60, minWait: 1.2, maxWait: 3.5, biteWindow: 0.9,
        // zone: 초록 칸 너비(0~1), speed: 바늘 속도, chance: 나오는 비율
        fish: [
          { name: '피라미', color: '#b8c8d8', size: 14, points: 10, zone: 0.26, speed: 0.9, chance: 45 },
          { name: '붕어', color: '#c8a060', size: 18, points: 20, zone: 0.2, speed: 1.2, chance: 30 },
          { name: '무지개송어', color: '#e88aa8', size: 22, points: 40, zone: 0.14, speed: 1.6, chance: 18 },
          { name: '황금잉어', color: '#ffd34a', size: 26, points: 100, zone: 0.09, speed: 2.1, chance: 7 }
        ] } },
    { id: 'whack', name: '쏙쏙 꼼지', players: [1, 1], desc: '구멍에서 튀어나오는 꼼지를 콕! 깜냥이는 누르면 감점이에요.',
      controls: '클릭 · 터치 (또는 숫자패드 1~9)',
      settings: { duration: 30, holes: 9, startInterval: 0.9, endInterval: 0.45, startStay: 1.1, endStay: 0.55,
        catChance: 0.18, hitScore: 10, catPenalty: 15 } },
    { id: 'owlFlight', name: '솜뭉이 비행', players: [1, 1], desc: '누를 때마다 날갯짓! 솜뭉이가 나무 기둥 사이 틈으로 날아가요.',
      controls: 'Space · 클릭 · 터치: 날갯짓',
      settings: { gravity: 1500, flapSpeed: 470, maxFall: 700, speed: 200, speedUp: 3, maxSpeed: 320,
        gap: 190, minGap: 140, gapShrink: 2, spacing: 290 } },
    { id: 'pushBox', name: '상자 블록 밀기', players: [1, 1], desc: '몽글이가 나무 상자를 밀어 빛나는 칸에 모두 넣는 퍼즐이에요. 상자는 당길 수 없어요!',
      controls: '방향키 · Z 되돌리기 · R 다시 · N 건너뛰기 · 터치: 화면 버튼',
      // 단계 모양: # 벽, . 목표, $ 상자, * 목표 위 상자, @ 몽글이 (모든 단계는 풀 수 있는지 확인함)
      settings: { levels: [
          ['#####', '#@$.#', '#####'],
          ['######', '#    #', '# $$ #', '#@ ..#', '######'],
          ['#######', '#.  # #', '# $   #', '#  #$ #', '#.  @ #', '#######'],
          [' ######', ' #  . #', '## $# #', '# . $ #', '# #@$.#', '#   ###', '#####'],
          ['  #####', '###   #', '#.@$  #', '### $.#', '#.##$ #', '# # . ##', '#$ *$$.#', '#   .  #', '########'],
          ['########', '#  .   #', '# $##$ #', '#. @  .#', '# $##$ #', '#   .  #', '########']
        ] } },
    { id: 'rhythmFeed', name: '박자 먹이주기', players: [1, 1], desc: '박자에 맞춰 내려오는 먹이가 선에 닿을 때 그 줄 키를 눌러 몬스터에게 먹여요. 연속으로 맞히면 콤보!',
      controls: 'A S D F (줄마다 하나) · 클릭 · 터치: 아래 먹이 버튼',
      // 판정 창(초): perfectWindow 안이면 '최고', goodWindow 안이면 '좋아'
      settings: { duration: 60, bpm: 112, leadIn: 2, noteSpeed: 360, perfectWindow: 0.06, goodWindow: 0.14,
        perfectScore: 100, goodScore: 50, comboBonus: 2, doubleChance: 0.35, halfBeatChance: 0.5 } },

    // ---- 다인용 (한 키보드) ----
    { id: 'race', name: '몬스터 달리기 경주', players: [2, 4], oneKey: true, desc: '자기 키를 마구 눌러 몬스터를 달리게 해요. 먼저 결승선에 닿으면 승리!',
      controls: '각자 키 하나 연타 (Q / V / M / P) · 터치: 내 버튼 연타',
      settings: { trackLength: 100, boostPerPress: 3.2, maxSpeed: 26, friction: 2.2 } },
    { id: 'snowball', name: '눈송이 눈싸움', players: [2, 2], desc: '자기 진영에서 움직이며 눈덩이를 던져 상대를 맞혀요. 눈 블록 벽 뒤에 숨을 수 있어요.',
      controls: 'P1 WASD 이동·F 던지기 / P2 방향키·K · 터치: 내 쪽 화면 끌어서 이동, 던지기 버튼',
      settings: { winScore: 5, moveSpeed: 230, ballSpeed: 560, throwCooldown: 0.5, stunTime: 0.5, wallHp: 3,
        walls: [{ x: 200, y: 140 }, { x: 320, y: 360 }] } },
    { id: 'paint', name: '블록 땅따먹기', players: [2, 4], desc: '지나가는 바닥이 내 색으로 칠해져요. 남의 칸도 다시 칠할 수 있어요. 물감 폭탄을 먹으면 주변이 한꺼번에! 60초 뒤 칸이 많은 사람이 승리.',
      controls: 'P1 WASD / P2 방향키 / P3 IJKL / P4 숫자패드 8456 · 터치: 내 쪽 화면 끌기 (3~4명은 네 귀퉁이)',
      settings: { duration: 60, cols: 20, rows: 13, stepTime: 0.13, bombEvery: 6, bombRadius: 2 } },
    { id: 'sumo', name: '섬 밀어내기', players: [2, 2], desc: '둥근 섬에서 부딪쳐 상대를 물에 빠뜨려요. 오래 버티면 섬이 줄어들어요.',
      controls: 'P1 WASD 이동·F 돌진 / P2 방향키·K · 터치: 내 쪽 화면 끌어서 이동, 돌진 버튼',
      settings: { winScore: 3, islandRadius: 260, minRadius: 120, shrinkAfter: 8, shrinkSpeed: 12,
        accel: 900, friction: 2.6, dashPower: 520, dashCooldown: 1.2, dashHitBonus: 1.8, bounce: 1.1 } },
    { id: 'lightTail', name: '빛의 꼬리', players: [2, 2], desc: '몬스터가 지나간 길이 빛나는 벽이 돼요. 먼저 부딪히면 그 판을 져요.',
      controls: 'P1 WASD / P2 방향키 · 터치: 양쪽 구석의 방향 버튼',
      settings: { winScore: 3, cell: 20, stepTime: 0.085, minStep: 0.06 } },
    { id: 'soccer', name: '몬스터볼 축구', players: [2, 2], desc: '위에서 보는 1:1 축구! 몸으로 공을 몰고 킥으로 세게 차요. 먼저 5골 또는 90초 뒤 점수가 높으면 승리.',
      controls: 'P1 WASD·F 킥 / P2 방향키·K · 터치: 내 쪽 화면 끌어서 이동, 킥 버튼',
      settings: { winScore: 5, duration: 90, goalSize: 170, moveSpeed: 260, kickPower: 620, kickReach: 26, kickCooldown: 0.35,
        dribble: 120, ballFriction: 1.1 } },
    { id: 'crumble', name: '무너지는 바닥', players: [2, 2], desc: '밟은 블록은 금이 가다가 떨어져요. 계속 움직이고, 상대를 구멍으로 밀어요! 먼저 3판을 이기면 승리.',
      controls: 'P1 WASD / P2 방향키 · 터치: 내 쪽 화면 끌어서 이동',
      settings: { winScore: 3, cols: 12, rows: 8, crackTime: 0.7, moveSpeed: 230, bump: 0.9 } },
    { id: 'reaction', name: '반응속도 대결', players: [2, 4], oneKey: true, desc: '"지금!" 신호가 뜨면 누구보다 먼저 자기 키를 눌러요. 신호 전에 누르면 반칙!',
      controls: '각자 키 하나 (Q / V / M / P) · 터치: 내 버튼',
      settings: { winScore: 3, minWait: 1.5, maxWait: 4.5 } },
    { id: 'oreCatch', name: '광석 받기 쟁탈', players: [2, 2], desc: '떨어지는 광석을 광차로 받아요. 수정은 5점! 바위에 맞으면 잠깐 어지러워요.',
      controls: 'P1 A D / P2 ← → · 터치: 양쪽 구석의 ◀ ▶',
      settings: { duration: 45, moveSpeed: 420, stunTime: 1.2, spawnStart: 0.7, spawnEnd: 0.3,
        kinds: [
          { name: '석탄', color: '#222', points: 1, chance: 40, speed: 220 },
          { name: '철광석', color: '#e0a878', points: 2, chance: 28, speed: 260 },
          { name: '푸른 수정', color: '#58c8ff', points: 5, chance: 10, speed: 320 },
          { name: '바위', rock: true, chance: 22, speed: 280 }
        ] } },
    { id: 'connect4', name: '수정 4목', players: [2, 2], desc: '번갈아 수정을 떨어뜨려 가로·세로·대각선으로 4개를 먼저 이으면 승리!',
      controls: 'P1 A D 고르고 S 놓기 / P2 ← → 고르고 ↓ 놓기 · 클릭·터치: 그 칸에 놓기',
      settings: { cols: 7, rows: 6, connect: 4 } },

    // ---- 추가 게임 ----
    { id: 'pingpong', name: '몬스터 탁구', players: [1, 2], desc: '라켓으로 공을 받아넘겨요. 1명이면 컴퓨터와, 2명이면 둘이서 대결! 먼저 7점을 내면 승리.',
      controls: 'P1 W S / P2 ↑ ↓ · 터치: 내 쪽 화면을 위아래로 끌기',
      settings: { winScore: 7, paddleH: 110, paddleSpeed: 520, ballSpeed: 380, speedUp: 1.06, maxBallSpeed: 900,
        cpuSpeed: 330, cpuReaction: 0.12 } }
  ]
};
