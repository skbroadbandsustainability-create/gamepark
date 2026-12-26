# 게임파크 (gamepark)

아이들을 위한 미니게임 모음 웹앱이에요. 허브 화면에서 게임을 골라 바로 플레이할 수 있어요.

## 게임 목록

- **⭐ 별 잡기**: 떨어지는 별과 보석을 터치해서 점수를 모으는 미니게임 (30초 도전, 최고 점수 저장)
- **🌀 팽이 배틀**: 팽이를 발사해서 부딪쳐 싸우는 3D 대전 게임 (AI 대전, 한 휴대폰 2인 대전, 팽이 8종, 특성/기술, 아이템, 강화). `public/spin-top/`에 순수 HTML + JavaScript + Three.js로 따로 만들어서, Node.js 없이 `public/spin-top/index.html`을 크롬에서 더블클릭해도 실행돼요. 자세한 내용은 [public/spin-top/README.md](public/spin-top/README.md)를 봐요.
- **🦖 공룡 배틀**: 귀여운 공룡 20종이 점프하고 쿨타임 기술을 쓰며 싸우는 2D 액션 게임 (모험 18스테이지 + 보스, 한 기기 2인 대전, 코인으로 새 공룡/기술 해금). `public/dino-battle/index.html` 한 파일에 순수 HTML + JavaScript(캔버스)로 만들어서, 이 파일 하나만 더블클릭해도 실행돼요. 자세한 내용은 [public/dino-battle/README.md](public/dino-battle/README.md)를 봐요.
- **🪲 곤충 로봇 배틀 3D**: 사슴벌레·장수풍뎅이·꿀벌 등 곤충 9종(메뚜기 포함)에 머리/등/다리/무기 로봇 아이템 15종을 붙여서 싸우는 3D 배틀 게임 (three.js). 곤충마다 기술 2개 + 코인으로 기술 업그레이드, 많이 때리면 🤖 메가 로봇으로 변신 (리그 12스테이지 + 보스, 한 기기 2인 대전, 경기장에 떨어지는 아이템을 주우면 잠깐 장착). `public/bug-robot/index.html` 한 파일로 만들어서 더블클릭해도 실행돼요. 자세한 내용은 [public/bug-robot/README.md](public/bug-robot/README.md)를 봐요.
- **🐾 몬스터 미니게임**: 블록 몬스터(폭실이·물방이·깡총이·깜냥이 등)가 나오는 2D 미니게임 모음. 1인용 10개 + 한 기기 다인용 10개 + 몬스터 탁구, 모두 21개 (블록 탑 쌓기, 쏙쏙 꼼지, 몬스터 짝 맞추기, 물방이 낚시, 깡총이 구름점프, 솜뭉이 비행, 상자 블록 밀기, 몬스터 달리기 경주, 반응속도 대결, 수정 4목, 몬스터 탁구, 눈송이 눈싸움, 섬 밀어내기, 빛의 꼬리, 몬스터볼 축구, 광석 받기 쟁탈, 광산 탈출 러너, 몬스터볼 과녁, 박자 먹이주기, 블록 땅따먹기, 무너지는 바닥). 키보드와 터치 모두 돼요. `public/monster-minigames/`에 순수 HTML + JavaScript로 만들어서 `index.html`을 더블클릭해도 실행돼요. 자세한 내용은 [public/monster-minigames/README.md](public/monster-minigames/README.md)를 봐요.
- **🥚 둥지지기**: 둥지에서 알을 찾아 부화시키고 동료 몬스터와 모험하는 3D 턴제 RPG (몬스터 40종 + 색이 다른 이로치, 지역 5곳, 기술 200여 가지, 힘/재주/속도 상성 + 속성 18종, 동료 타기와 필살기). `public/nest-keeper/`에 순수 HTML + JavaScript + Three.js로 만들어서 `index.html`을 더블클릭해도 실행돼요. 자세한 내용은 [public/nest-keeper/README.md](public/nest-keeper/README.md)를 봐요.
- 🃏 카드 짝맞추기, 📝 단어 퀴즈 등은 준비 중이에요.

## 새 게임 추가하기

1. `src/games/` 폴더에 새 게임 컴포넌트를 만들어요. `onExit: () => void` prop을 받아서, 허브로 돌아갈 때 호출해주면 돼요.
2. `src/games/registry.ts`에 게임 정보를 등록해요 (`status: 'ready'`로 설정하고 `Component`를 연결).

모든 데이터(최고 점수 등)는 기기(브라우저)에 저장돼요.

## 개발

```bash
npm install
npm run dev      # 개발 서버 실행
npm run build    # 프로덕션 빌드
npm run lint     # 린트 검사
```

React + TypeScript + Vite + Tailwind CSS로 만들었고, 태블릿 화면에 맞춰 반응형으로 디자인했어요.
