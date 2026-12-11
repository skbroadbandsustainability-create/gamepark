// 몬스터 그림용 데이터 (블록 월드 몬스터 캠프의 monsters.js에서 이름·모양·색만 가져왔어요).
window.GameData = window.GameData || {};

GameData.monsters = {
  species: {
    fox: { family: '여우', type: '불', model: 'fox', stages: [
      { name: '폭실이', colors: { body: 0xe8742c, accent: 0xf6efe4, detail: 0x3a2a20, eye: 0x1d1d1d } },
      { name: '화랑여우', colors: { body: 0xe25a1c, accent: 0xffe2b0, detail: 0x2e1c14, eye: 0x1d1d1d } },
      { name: '염화구미', colors: { body: 0xd8401a, accent: 0xffd36a, detail: 0x5a1a0a, eye: 0xffe066 } },
      { name: '작열천호', colors: { body: 0xc72a14, accent: 0xfff1a8, detail: 0xffa020, eye: 0xfff6c0 } }
    ] },
    turtle: { family: '거북', type: '물', model: 'turtle', stages: [
      { name: '물방이', colors: { body: 0x3f8f6a, accent: 0xd8c48e, detail: 0x2b5f86, skin: 0x8fd0c8, eye: 0x1d1d1d } },
      { name: '파도거북', colors: { body: 0x2f7aa0, accent: 0xc9e4f0, detail: 0x1f4f7a, skin: 0x7ac4d8, eye: 0x1d1d1d } },
      { name: '해일대귀', colors: { body: 0x22578f, accent: 0x9fd8f0, detail: 0x14325e, skin: 0x5aa8d0, eye: 0x1d1d1d } },
      { name: '심해용귀', colors: { body: 0x1a2f6e, accent: 0x58c8e8, detail: 0x0c1838, skin: 0x3a7fc0, eye: 0x9ff0ff } }
    ] },
    owl: { family: '부엉이', type: '풀', model: 'owl', stages: [
      { name: '솜뭉이', colors: { body: 0x9a7a58, accent: 0xe8dcc0, detail: 0x6a8f3a, beak: 0xe8a030, eye: 0xffd84a, pupil: 0x1d1d1d } },
      { name: '숲부엉', colors: { body: 0x7f6a48, accent: 0xd8e2b0, detail: 0x4f7f2a, beak: 0xe8a030, eye: 0xffd84a, pupil: 0x1d1d1d } },
      { name: '고목현자', colors: { body: 0x5f4a32, accent: 0xc4d69a, detail: 0x3a6a22, beak: 0xd88a20, eye: 0xc8f060, pupil: 0x1d1d1d } },
      { name: '천년수부엉', colors: { body: 0x4a3a28, accent: 0xb0e080, detail: 0x2a8a3a, beak: 0xd8b040, eye: 0xf0ff90, pupil: 0x2a4a1a } }
    ] },
    mole: { family: '두더지', type: '땅', model: 'mole', stages: [
      { name: '꼼지', colors: { body: 0x5a4638, accent: 0xc8a888, detail: 0xf0a0b0, claw: 0xe8d8c0, eye: 0x1d1d1d } },
      { name: '굴굴두더', colors: { body: 0x6a4e34, accent: 0xd0b088, detail: 0xe89aa8, claw: 0xd8c8a8, eye: 0x1d1d1d } },
      { name: '암반두더', colors: { body: 0x5c5248, accent: 0xa89a88, detail: 0xd88a98, claw: 0xb0a898, eye: 0x1d1d1d } },
      { name: '대지굴왕', colors: { body: 0x4a3a2a, accent: 0xc8a050, detail: 0xd87a88, claw: 0xe8c860, eye: 0xffd060 } }
    ] },
    rabbit: { family: '토끼', type: '번개', model: 'rabbit', stages: [
      { name: '깡총이', colors: { body: 0xf3e6a0, accent: 0xf0a8b8, detail: 0xffffff, eye: 0x1d1d1d } },
      { name: '번개토끼', colors: { body: 0xf2d84a, accent: 0xf09ab0, detail: 0xfffbe0, eye: 0x1d1d1d } },
      { name: '뇌전토끼', colors: { body: 0xe8c020, accent: 0x5ab8f0, detail: 0xfff8c0, eye: 0x1d3a6a } },
      { name: '천뢰월토', colors: { body: 0xf6f2e0, accent: 0x58d0ff, detail: 0xffe040, eye: 0x2050c0 } }
    ] },
    wolf: { family: '늑대', type: '얼음', model: 'wolf', stages: [
      { name: '눈송이', colors: { body: 0xdfe8f0, accent: 0xffffff, detail: 0x5a6a80, eye: 0x2a4a7a } },
      { name: '서리늑대', colors: { body: 0xb8cde0, accent: 0xeef6ff, detail: 0x4a5f78, eye: 0x3a7ac0 } },
      { name: '설원랑', colors: { body: 0x9ab8d6, accent: 0xe0f4ff, detail: 0x34506e, eye: 0x5ac0ff } },
      { name: '빙하백랑', colors: { body: 0xf4f8ff, accent: 0xa8e0ff, detail: 0x3a78b0, eye: 0x80e8ff } }
    ] },
    cat: { family: '고양이', type: '그림자', model: 'cat', stages: [
      { name: '깜냥이', colors: { body: 0x4a4258, accent: 0x8a7aa0, detail: 0xf0a0b0, eye: 0xc8ff5a } },
      { name: '밤고양', colors: { body: 0x3a3248, accent: 0x6a5a8a, detail: 0xe090a8, eye: 0xd8ff40 } },
      { name: '그림자묘', colors: { body: 0x2a2238, accent: 0x5a3a8a, detail: 0xc070a0, eye: 0xb070ff } },
      { name: '월영흑묘', colors: { body: 0x1a1626, accent: 0xd8d0f0, detail: 0xa060ff, eye: 0xfff0a0 } }
    ] },
    bear: { family: '곰', type: '바위', model: 'bear', stages: [
      { name: '몽글이', colors: { body: 0x7a5a40, accent: 0xc8a880, detail: 0x2a1a10, rock: 0x8a8a88, eye: 0x1d1d1d } },
      { name: '바위곰', colors: { body: 0x6e5e50, accent: 0xb8a08a, detail: 0x2a1a10, rock: 0x9a9890, eye: 0x1d1d1d } },
      { name: '철벽곰', colors: { body: 0x5a5a60, accent: 0xa8a8b0, detail: 0x1a1a1e, rock: 0xb0b4bc, eye: 0x1d1d1d } },
      { name: '산맥대웅', colors: { body: 0x4e4438, accent: 0xa89070, detail: 0x1a140e, rock: 0x7a8a6a, eye: 0xffb040 } }
    ] }
  }
};
