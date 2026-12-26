// 기술 데이터와 배우는 순서. 여기만 고치면 기술의 이름, 위력, 효과를 바꿀 수 있어요
window.NK = window.NK || {};

(function () {
  const D = NK.data;
  // 등급별 위력(1 = 보통), 전투마다 쓸 수 있는 횟수(0 = 무제한), 명중률
  const TIER = D.moveTiers = {
    weak: { pow: 0.92, pp: 0, acc: 1, label: '약함' }, mid: { pow: 1.15, pp: 8, acc: 1, label: '보통' }, strong: { pow: 1.7, pp: 3, acc: 0.88, label: '강함' },
    status: { pow: 0, pp: 3, acc: 1, label: '변화' }, stop: { pow: 0.8, pp: 3, acc: 1, label: '약함' },
  };
  // 효과 설명. 공격 기술은 fx = [효과, 확률]
  D.effects = {
    burn: { icon: '🔥', name: '화상', text: '화상을 입혀요' }, poison: { icon: '☠️', name: '독', text: '독에 걸리게 해요' }, para: { icon: '⚡', name: '마비', text: '마비시켜요' },
    freeze: { icon: '🧊', name: '얼음', text: '한 턴 얼려요' }, sleep: { icon: '💤', name: '잠', text: '한 턴 재워요' }, flinch: { icon: '💫', name: '깜짝', text: '한 턴 멈추게 해요' },
    drain: { text: '준 피해만큼 조금 회복해요' }, multi: { text: '2~4번 연속으로 때려요' }, crit: { text: '급소에 잘 맞아요' },
    defDown: { text: '상대 방어력을 낮춰요' }, atkDown: { text: '상대 공격력을 낮춰요' },
    heal: { text: '우리 편 체력을 회복해요' }, up: { text: '우리 편 공격력이 올라가요' }, defUp: { text: '우리 편 방어력이 올라가요' },
  };
  // 속성별 공통 기술: [이름, 방식, 등급, 연출, 효과, 확률]. 순서 = 약함, 보통, 보통, 강함, 변화
  const COMMON = {
    normal: [['몸통 쿵', 'pow', 'weak', 'melee'], ['머리 들이받기', 'pow', 'mid', 'melee', 'flinch', 0.15], ['우렁찬 고함', 'tec', 'mid', 'wave', 'atkDown', 0.3], ['온몸 던지기', 'spd', 'strong', 'melee'], ['힘껏 응원', 'tec', 'status', 'aura', 'up']],
    fire: [['불티 뿌리기', 'tec', 'weak', 'ball', 'burn', 0.1], ['이글이글 돌진', 'pow', 'mid', 'melee', 'burn', 0.2], ['뜨거운 바람', 'spd', 'mid', 'wave', 'burn', 0.25], ['대화산 폭발', 'pow', 'strong', 'rise', 'burn', 0.35], ['모닥불 춤', 'tec', 'status', 'aura', 'up']],
    water: [['물총 톡톡', 'tec', 'weak', 'ball'], ['물살 박치기', 'pow', 'mid', 'melee', 'defDown', 0.25], ['소용돌이 방울', 'spd', 'mid', 'wave', 'multi'], ['폭포수 대포', 'tec', 'strong', 'beam', 'defDown', 0.3], ['맑은 샘물', 'tec', 'status', 'aura', 'heal']],
    grass: [['잎사귀 표창', 'spd', 'weak', 'ball', 'crit'], ['가시덩굴 감기', 'tec', 'mid', 'rise', 'drain'], ['통나무 휘두르기', 'pow', 'mid', 'melee', 'flinch', 0.15], ['햇빛 대포', 'tec', 'strong', 'beam', 'drain'], ['꿀잠 꽃가루', 'tec', 'status', 'rain', 'sleep']],
    bolt: [['따끔 전기', 'tec', 'weak', 'ball', 'para', 0.1], ['전기 발차기', 'spd', 'mid', 'melee', 'para', 0.2], ['번쩍 들이받기', 'pow', 'mid', 'melee', 'para', 0.2], ['벼락 한 방', 'spd', 'strong', 'rain', 'para', 0.35], ['정전기 그물', 'tec', 'status', 'wave', 'para']],
    ice: [['눈송이 총알', 'spd', 'weak', 'ball'], ['서리 빛줄기', 'tec', 'mid', 'beam', 'freeze', 0.12], ['얼음 망치', 'pow', 'mid', 'melee', 'defDown', 0.25], ['한겨울 폭설', 'tec', 'strong', 'rain', 'freeze', 0.2], ['얼음 거울', 'tec', 'status', 'aura', 'defUp']],
    fight: [['정면 지르기', 'pow', 'weak', 'melee', 'crit'], ['팽이 발차기', 'spd', 'mid', 'melee', 'multi'], ['업어 던지기', 'tec', 'mid', 'melee', 'defDown', 0.25], ['불굴의 한 방', 'pow', 'strong', 'melee', 'crit'], ['기합 외치기', 'pow', 'status', 'aura', 'up']],
    poison: [['독방울 튕기기', 'spd', 'weak', 'ball', 'poison', 0.2], ['보라 안개', 'tec', 'mid', 'wave', 'poison', 0.35], ['끈적 주먹', 'pow', 'mid', 'melee', 'poison', 0.25], ['맹독 파도', 'tec', 'strong', 'wave', 'poison', 0.5], ['독버섯 연막', 'tec', 'status', 'rain', 'poison']],
    earth: [['흙덩이 던지기', 'tec', 'weak', 'ball'], ['쿵쿵 발구르기', 'pow', 'mid', 'rise', 'flinch', 0.15], ['모래 질주', 'spd', 'mid', 'melee', 'atkDown', 0.25], ['대지의 울림', 'pow', 'strong', 'rise', 'defDown', 0.3], ['진흙 갑옷', 'pow', 'status', 'aura', 'defUp']],
    fly: [['바람 깃털', 'spd', 'weak', 'ball'], ['돌개바람', 'tec', 'mid', 'wave', 'atkDown', 0.25], ['하늘 들이받기', 'pow', 'mid', 'melee', 'crit'], ['구름 가르기', 'spd', 'strong', 'melee', 'crit'], ['깃털 고르기', 'spd', 'status', 'aura', 'heal']],
    psy: [['생각 콕콕', 'tec', 'weak', 'ball'], ['번뜩이는 눈빛', 'spd', 'mid', 'beam', 'flinch', 0.15], ['염력 누르기', 'pow', 'mid', 'rain', 'defDown', 0.25], ['꿈의 소용돌이', 'tec', 'strong', 'wave', 'sleep', 0.15], ['스르르 최면', 'tec', 'status', 'wave', 'sleep']],
    bug: [['갉작갉작', 'spd', 'weak', 'melee', 'multi'], ['꽃가루 폭탄', 'tec', 'mid', 'ball', 'poison', 0.2], ['뿔 들이밀기', 'pow', 'mid', 'melee', 'crit'], ['벌떼 돌격', 'spd', 'strong', 'wave'], ['끈끈이 실', 'tec', 'status', 'ball', 'defDown']],
    rock: [['조약돌 던지기', 'tec', 'weak', 'ball'], ['바위 굴리기', 'pow', 'mid', 'ball', 'flinch', 0.15], ['돌조각 난사', 'spd', 'mid', 'wave', 'multi'], ['우르르 산사태', 'pow', 'strong', 'rain', 'crit'], ['바위 껍질', 'pow', 'status', 'aura', 'defUp']],
    ghost: [['오싹 손길', 'spd', 'weak', 'melee'], ['푸른 혼불', 'tec', 'mid', 'ball', 'burn', 0.3], ['벽 뚫고 쿵', 'pow', 'mid', 'melee', 'flinch', 0.2], ['한밤의 비명', 'tec', 'strong', 'wave', 'defDown', 0.3], ['으스스한 눈빛', 'tec', 'status', 'wave', 'atkDown']],
    dragon: [['비늘 튕기기', 'spd', 'weak', 'ball'], ['용꼬리 휘두르기', 'pow', 'mid', 'melee', 'atkDown', 0.25], ['오색 숨결', 'tec', 'mid', 'beam', 'para', 0.2], ['별 삼킨 포효', 'tec', 'strong', 'beam', 'crit'], ['용의 맥박', 'pow', 'status', 'aura', 'up']],
    dark: [['몰래 할퀴기', 'spd', 'weak', 'melee', 'crit'], ['어둠 구슬', 'tec', 'mid', 'ball', 'flinch', 0.2], ['뒤통수 콩', 'pow', 'mid', 'melee', 'crit'], ['칠흑 장막', 'tec', 'strong', 'rain', 'atkDown', 0.4], ['얄미운 손짓', 'spd', 'status', 'wave', 'defDown']],
    steel: [['쇠구슬 던지기', 'tec', 'weak', 'ball'], ['톱니 돌리기', 'spd', 'mid', 'ball', 'multi'], ['강철 이마', 'pow', 'mid', 'melee', 'flinch', 0.2], ['유성 망치', 'pow', 'strong', 'rain', 'defDown', 0.3], ['반짝 닦기', 'tec', 'status', 'aura', 'defUp']],
    fairy: [['별가루 톡톡', 'tec', 'weak', 'ball'], ['반짝 바람', 'spd', 'mid', 'wave', 'atkDown', 0.25], ['애교 박치기', 'pow', 'mid', 'melee', 'atkDown', 0.3], ['달무리 빛줄기', 'tec', 'strong', 'beam', 'atkDown', 0.3], ['포근한 달빛', 'tec', 'status', 'aura', 'heal']],
  };
  const M = D.moves = {};
  const make = (id, el, a) => { const t = TIER[a[2]]; M[id] = { id, name: a[0], el, type: a[1], tier: a[2], pow: t.pow, pp: t.pp, acc: t.acc, anim: a[3], fx: a[4] || null, ch: a[5] || 1 }; };
  Object.keys(COMMON).forEach((el) => COMMON[el].forEach((a, i) => make(el + (i + 1), el, a)));
  make('normal6', 'normal', ['재빠른 톡', 'spd', 'weak', 'melee']); make('normal7', 'normal', ['노려 치기', 'tec', 'weak', 'melee']);
  M.struggle = { id: 'struggle', name: '막무가내 버둥', el: 'normal', type: 'pow', tier: 'weak', pow: 0.6, pp: 0, acc: 1, anim: 'melee', fx: null, ch: 1 };

  // 자기 속성이 아닌데도 배우는 기술의 속성 [Lv20 보통, Lv35 강함]
  const EXTRA = {
    pochiring: ['psy', 'fire'], ssilligon: ['fight', 'normal'], boltmong: ['dark', 'normal'], lumirae: ['ghost', 'ice'], bawidan: ['steel', 'fight'], ipsaedan: ['poison', 'fly'], bulkkochi: ['normal', 'psy'], geurimbi: ['fire', 'psy'],
    cheolgong: ['rock', 'fire'], mulbangulli: ['ice', 'fairy'], ttanggul: ['rock', 'dark'], haneulbit: ['normal', 'ice'], yongamdori: ['earth', 'fight'], supmaru: ['normal', 'fairy'], jeongiduri: ['normal', 'steel'], eoleumnabi: ['fly', 'fairy'],
    geurimjanyang: ['normal', 'poison'], mearisae: ['fly', 'fairy'], doljeon: ['steel', 'rock'], bitnamu: ['earth', 'psy'], luminyang: ['dark', 'psy'], badabangul: ['poison', 'psy'], beongaetokki: ['fight', 'fairy'], eoleumdoma: ['water', 'steel'],
    jaseokge: ['bolt', 'water'], supdaram: ['bug', 'fight'], hwayeom: ['fly', 'earth'], yuryeongkkot: ['poison', 'psy'], dolpicho: ['ice', 'fight'], cheondungsae: ['dark', 'dragon'], misteuring: ['psy', 'dark'], amseok: ['steel', 'grass'],
    daltokki: ['fight', 'psy'], supyojeong: ['bug', 'psy'], reion: ['water', 'fly'], moraebangul: ['rock', 'grass'], saedopik: ['steel', 'ghost'], kkochimon: ['bug', 'fire'], metalbit: ['fight', 'normal'], haneulyuryeong: ['ice', 'water'],
  };
  // 고유 기술 중 두 번째 속성으로 나가는 것 (몬스터: 기술 순서)
  const SECOND = { ssilligon: 2, dolpicho: 2, metalbit: 2, yuryeongkkot: 2, misteuring: 2, mearisae: 2, ttanggul: 1, haneulyuryeong: 1, daltokki: 2 };
  const HABITUAL = { fire: ['burn', 0.25], poison: ['poison', 0.35], bolt: ['para', 0.25], ice: ['freeze', 0.12], grass: ['drain', 1], ghost: ['defDown', 0.3], dark: ['crit', 1], dragon: ['crit', 1], rock: ['flinch', 0.15], steel: ['defDown', 0.3], fairy: ['atkDown', 0.3], psy: ['defDown', 0.3], water: ['defDown', 0.3], earth: ['flinch', 0.15], fly: ['crit', 1], normal: ['crit', 1], bug: ['multi', 1], fight: ['crit', 1] };
  const ANIM = { fire: 'ball', water: 'beam', grass: 'wave', bolt: 'rain', ice: 'wave', dragon: 'beam', psy: 'wave', ghost: 'wave', fairy: 'rain', rock: 'rain', earth: 'rise', fly: 'wave' };
  const LEARN = {};
  Object.keys(D.species).forEach((id) => {
    const s = D.species[id], a = s.els[0], b = s.els[1], x = EXTRA[id], L = [];
    // 몬스터마다 하나뿐인 고유 기술 3개
    s.skills.forEach((k, i) => {
      const el = b && SECOND[id] === i ? b : a, sid = id + (i + 1), stop = k[1] === 'stun', fx = HABITUAL[el];
      if (k[1] === 'heal' || k[1] === 'up') make(sid, el, [k[0], s.type, 'status', 'aura', k[1]]);
      else make(sid, el, [k[0], i === 2 ? s.habit[1] : s.type, stop && i === 1 ? 'stop' : i ? 'strong' : 'mid', i ? ANIM[el] || 'melee' : 'melee', stop ? 'flinch' : i ? fx[0] : null, stop ? (i === 2 ? 0.5 : 1) : fx[1]]);
      if (i === 2) M[sid].acc = 0.95;
      M[sid].own = true;
    });
    const add = (lv, mv) => { if (!L.some((q) => q[1] === mv)) L.push([lv, mv]); };
    add(1, a + 1); add(1, id + 1); add(4, b ? b + 1 : 'normal1'); add(6, id + 2); add(9, a + 2); add(12, a + 5); add(14, id + 3); add(17, (b || a) + 3); add(20, x[0] + 2);
    add(22, b ? b + 5 : x[1] + 3); add(24, b ? a + 3 : x[0] + 3); add(27, a + 4); add(31, (b || x[0]) + 4); add(35, x[1] + 4);
    LEARN[id] = L;
  });
  D.learn = LEARN;

  // 이 레벨까지 배운 기술들
  NK.learned = (sp, level) => LEARN[sp].filter((q) => level >= q[0]).map((q) => q[1]);
  // 추천 4개: 방식(힘/재주/속도)이 골고루 들어가게 하고, 고유 변화 기술을 하나 넣어요
  NK.pickMoves = function (sp, level) {
    const all = NK.learned(sp, level), els = D.species[sp].els; if (all.length <= 4) return all;
    const val = (m) => M[m].pow * (els.includes(M[m].el) ? 1 : D.battle.offType) + (M[m].own ? 0.1 : 0), atk = all.filter((m) => M[m].tier !== 'status' && M[m].tier !== 'stop').sort((p, q) => val(q) - val(p)), out = [];
    Object.keys(D.types).forEach((t) => { const m = atk.find((q) => M[q].type === t); if (m) out.push(m); });
    if (all.includes(sp + 2)) out.push(sp + 2);
    atk.concat(all).forEach((m) => { if (out.length < 4 && !out.includes(m)) out.push(m); });
    return out.slice(0, 4);
  };
  // 장착한 기술 (예전 저장처럼 없거나 이상하면 추천으로 채워요)
  NK.movesOf = function (m) {
    const all = NK.learned(m.sp, m.level), ok = (m.moves || []).filter((x, i, l) => all.includes(x) && l.indexOf(x) === i).slice(0, 4);
    if (!ok.length || !ok.some((x) => M[x].pow)) return NK.pickMoves(m.sp, m.level);
    return ok;
  };
  NK.moveText = function (m) {
    const e = m.fx && D.effects[m.fx], part = m.pow ? '위력 ' + TIER[m.tier].label : '';
    return [part, e ? (m.pow && m.ch < 1 ? '가끔 ' : '') + e.text : ''].filter(Boolean).join(' · ');
  };
})();
