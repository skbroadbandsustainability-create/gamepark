import type { GameDef } from '../types'
import StarCatch from './StarCatch'

// 새 게임을 추가하려면 이 배열에 항목을 하나 더 넣으면 돼요.
// status가 'soon'이면 허브에 "준비중" 카드로만 표시돼요.
export const GAMES: GameDef[] = [
  {
    id: 'star-catch',
    title: '별 잡기',
    emoji: '⭐',
    description: '떨어지는 별과 보석을 터치해서 점수를 모으는 미니게임',
    gradient: 'from-indigo-300 to-sky-300',
    status: 'ready',
    Component: StarCatch,
  },
  {
    id: 'spin-top',
    title: '팽이 배틀',
    emoji: '🌀',
    description: '팽이를 발사해서 부딪쳐 싸우는 3D 대전 게임 (AI 대전, 2인 대전)',
    gradient: 'from-sky-300 to-violet-300',
    status: 'ready',
    href: `${import.meta.env.BASE_URL}spin-top/`,
  },
  {
    id: 'dino-battle',
    title: '공룡 배틀',
    emoji: '🦖',
    description: '귀여운 공룡 20종이 점프하고 기술을 쓰며 싸우는 2D 액션 게임 (모험 18스테이지, 2인 대전)',
    gradient: 'from-lime-300 to-emerald-300',
    status: 'ready',
    href: `${import.meta.env.BASE_URL}dino-battle/`,
  },
  {
    id: 'bug-robot',
    title: '곤충 로봇 배틀 3D',
    emoji: '🪲',
    description: '곤충에 로봇 아이템을 붙여서 싸우는 3D 배틀 게임. 많이 때리면 메가 로봇으로 변신! (기술 2개 + 업그레이드, 2인 대전)',
    gradient: 'from-sky-300 to-amber-300',
    status: 'ready',
    href: `${import.meta.env.BASE_URL}bug-robot/`,
  },
  {
    id: 'monster-minigames',
    title: '몬스터 미니게임',
    emoji: '🐾',
    description: '블록 몬스터들과 하는 미니게임 21개 (축구, 탁구, 땅따먹기, 리듬, 구름점프, 상자 퍼즐 등 · 1인용 + 한 기기 2~4인용)',
    gradient: 'from-orange-300 to-sky-300',
    status: 'ready',
    href: `${import.meta.env.BASE_URL}monster-minigames/`,
  },
  {
    id: 'nest-keeper',
    title: '둥지지기',
    emoji: '🥚',
    description: '둥지에서 알을 찾아 부화시키고, 동료 몬스터에 올라타 모험하는 3D 턴제 RPG (몬스터 40종 + 이로치, 지역 5곳, 수호수 5마리)',
    gradient: 'from-teal-300 to-amber-200',
    status: 'ready',
    href: `${import.meta.env.BASE_URL}nest-keeper/`,
  },
  {
    id: 'memory-match',
    title: '카드 짝맞추기',
    emoji: '🃏',
    description: '카드를 뒤집어 같은 그림끼리 짝을 찾는 게임',
    gradient: 'from-rose-300 to-amber-300',
    status: 'soon',
  },
  {
    id: 'word-quiz',
    title: '단어 퀴즈',
    emoji: '📝',
    description: '재미있는 문제를 풀며 실력을 키우는 퀴즈 게임',
    gradient: 'from-emerald-300 to-teal-300',
    status: 'soon',
  },
]
