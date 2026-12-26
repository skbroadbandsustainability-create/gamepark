// 턴제 전투 규칙 (화면과 상관없는 순수 계산). act()가 일어난 일을 events 배열로 돌려줘요.
window.NK = window.NK || {};

NK.monStats = function (sp, level, star) {
  const s = NK.data.species[sp], g = NK.data.growth, l = level - 1, k = 1 + g.star * ((star || 1) - 1);
  return { hp: Math.round(s.hp * (1 + g.hp * l) * k), atk: s.atk * (1 + g.atk * l) * k, def: s.def * (1 + g.def * l) * k };
};
NK.playerStats = function (p) {
  const b = NK.data.player, g = NK.data.growth, l = p.level - 1;
  return { hp: Math.round(b.hp * (1 + g.hp * l) * (1 + b.armor * p.armor)), atk: b.atk * (1 + g.atk * l) * (1 + b.weapon * p.weapon), def: b.def * (1 + g.def * l) * (1 + b.armor * p.armor) };
};
// 공격 속성들(a) 중 가장 유리한 것으로, 막는 쪽 속성들(d)을 모두 따져요
NK.elMul = function (a, d) {
  const E = NK.data.elements, B = NK.data.battle;
  if (!a || !d) return 1;
  return Math.max(...a.map((x) => d.reduce((m, y) => m * (E[x].strong.includes(y) ? B.strongMul : E[y].strong.includes(x) ? B.weakMul : 1), 1)));
};
// 이 속성들의 약점 목록
NK.weakTo = (d) => Object.keys(NK.data.elements).filter((x) => NK.elMul([x], d) > 1.01);
// o: { player, team:[동료], active, enemy:{sp, level, boss}, potions, rng }
NK.Battle = function (o) {
  const D = NK.data, B = D.battle, rng = o.rng || Math.random;
  const esp = D.species[o.enemy.sp], es = NK.monStats(o.enemy.sp, o.enemy.level, 1), ps = NK.playerStats(o.player);
  const boss = !!o.enemy.boss;
  const team = o.team.map((m) => {
    const st = NK.monStats(m.sp, m.level, m.star);
    return { ref: m, sp: m.sp, name: D.species[m.sp].name, els: D.species[m.sp].els, el: D.species[m.sp].els[0], level: m.level, hp: st.hp, max: st.hp, atk: st.atk, def: st.def, up: 1, dfm: 1, st: null, stop: false, moves: NK.movesOf(m).map((x) => ({ m: D.moves[x], pp: D.moves[x].pp })) };
  });
  const ehp = Math.round(es.hp * (boss ? B.bossHp : B.wildHp));
  const S = {
    boss, team, active: Math.max(0, o.active || 0), hearts: D.config.hearts, bond: 0, riding: false, potions: o.potions || 0, turn: 1, swapped: false, over: null,
    player: { name: '둥지지기', hp: ps.hp, max: ps.hp, atk: ps.atk, def: ps.def, up: 1, dfm: 1 },
    enemy: { sp: o.enemy.sp, shiny: !!o.enemy.shiny, name: esp.name, level: o.enemy.level, els: esp.els, el: esp.els[0], hp: ehp, max: ehp, atk: es.atk * (boss ? B.bossAtk : 1), def: es.def, up: 1, dfm: 1, st: null, rage: false, stun: false, stunCd: 0 },
    intent: null, sinceSpecial: 0,
  };
  let ev = [];
  const buddy = () => S.team[S.active];
  const unit = (w) => (w === 'player' ? S.player : w === 'buddy' ? buddy() : S.enemy);
  const snap = () => ({ php: S.player.hp, bhp: buddy().hp, ehp: S.enemy.hp, bond: S.bond, hearts: S.hearts });
  const push = (e) => { e.s = snap(); ev.push(e); };
  const msg = (text) => push({ t: 'msg', text });
  const addBond = (n) => { S.bond = Math.max(0, Math.min(100, S.bond + n)); };

  function decide() {
    const E = S.enemy, prev = S.intent;
    if (prev && prev.kind === 'charge') { S.intent = { kind: 'special' }; S.sinceSpecial = 0; return; }
    S.sinceSpecial++;
    if ((boss && S.sinceSpecial >= 4) || (!boss && E.rage && S.sinceSpecial >= 5)) { S.intent = { kind: 'charge' }; return; }
    const main = esp.habit[E.rage ? 1 : 0], others = Object.keys(D.types).filter((t) => t !== main);
    const known = NK.learned(E.sp, E.level).map((m) => D.moves[m]), target = rng() < 0.5 ? 'player' : 'buddy', pick = (l) => l[Math.floor(rng() * l.length)];
    const calm = known.filter((m) => !m.pow);
    if (calm.length && !(prev && prev.kind === 'status') && rng() < B.foeStatus) { S.intent = { kind: 'status', move: pick(calm) }; return; }
    const type = rng() < B.habit ? main : others[rng() < 0.5 ? 0 : 1];
    const pool = known.filter((m) => m.pow && m.type === type && (E.els.includes(m.el) || m.own));
    S.intent = { kind: 'attack', type, target, move: pool.length ? pick(pool) : D.moves[{ pow: 'normal1', spd: 'normal6', tec: 'normal7' }[type]] };
  }

  function damage(atk, def, pow, mul) {
    return Math.max(1, Math.round(atk * pow * mul * (100 / (100 + def)) * (0.93 + rng() * 0.14)));
  }
  const roll = (mv) => rng() < (mv && mv.fx === 'crit' ? B.critHigh : B.crit);
  const clamp = (v) => Math.max(B.modMin, Math.min(B.modMax, v));
  const atkOf = (u) => u.atk * u.up * (u.st && u.st.k === 'burn' ? B.burnAtk : 1);

  // mv: 동료의 기술 (없으면 둥지지기의 검)
  function hitEnemy(from, pow, mv, extra) {
    if (S.enemy.hp <= 0) return 0;
    const mul = mv ? NK.elMul([mv.el], S.enemy.els) : 1, own = !mv || buddy().els.includes(mv.el) ? 1 : B.offType, crit = roll(mv);
    const atk = S.riding ? atkOf(S.player) + atkOf(buddy()) : atkOf(unit(from));
    const d = damage(atk, S.enemy.def * S.enemy.dfm, pow, mul * own * (crit ? B.critMul : 1));
    S.enemy.hp = Math.max(0, S.enemy.hp - d);
    push(Object.assign({ t: 'hit', from: S.riding ? 'pair' : from, to: 'enemy', dmg: d, eff: mul, el: mv && mv.el, crit }, extra));
    return d;
  }
  // 동료가 기술로 공격. rate = 가위바위보 결과에 따른 배율
  function strike(mv, rate, extra) {
    if (S.enemy.hp <= 0) return;
    push({ t: 'move', who: S.riding ? 'pair' : 'buddy', name: mv.name, el: mv.el });
    if (rng() > mv.acc) { push({ t: 'miss', from: S.riding ? 'pair' : 'buddy', to: 'enemy', anim: mv.anim, el: mv.el }); return; }
    const n = mv.fx === 'multi' ? 2 + Math.floor(rng() * 3) : 1; let sum = 0;
    for (let i = 0; i < n; i++) sum += hitEnemy('buddy', mv.pow * rate * (n > 1 ? B.multi : 1), mv, Object.assign({ anim: mv.anim, big: mv.tier === 'strong', quick: i > 0 }, extra));
    if (mv.fx === 'drain') { const b = buddy(); b.hp = Math.min(b.max, b.hp + Math.round(sum * B.drain)); push({ t: 'drain', who: 'buddy' }); }
    else if (S.enemy.hp > 0 && rng() < mv.ch) affect(mv.fx, 'enemy', mv.ch < 1);
  }
  function hitAlly(to, pow, mv, extra) {
    if (S.enemy.hp <= 0) return;
    const u = S.riding ? S.player : unit(to), b = buddy(), mine = to === 'buddy' || S.riding;
    if (mv && rng() > mv.acc) { push({ t: 'miss', from: 'enemy', to: S.riding ? 'pair' : to, anim: mv.anim, el: mv.el }); return; }
    const mul = mine ? NK.elMul(mv ? [mv.el] : S.enemy.els, b.els) : 1, crit = !!mv && roll(mv);
    const def = S.riding ? (S.player.def * S.player.dfm + b.def * b.dfm) / 2 : u.def * u.dfm;
    const n = mv && mv.fx === 'multi' ? 2 + Math.floor(rng() * 3) : 1, k = mv ? (0.72 + 0.26 * mv.pow) * (n > 1 ? B.multi : 1) * (crit ? 1.3 : 1) : 1;
    for (let i = 0; i < n && u.hp > 0; i++) {
      const d = damage(atkOf(S.enemy) * (S.enemy.rage ? B.enrageAtk : 1), def, pow * k, mul);
      u.hp = Math.max(0, u.hp - d);
      push(Object.assign({ t: 'hit', from: 'enemy', to: S.riding ? 'pair' : to, dmg: d, eff: mul, el: mv ? mv.el : S.enemy.el, crit, anim: mv && mv.anim, quick: i > 0 }, extra));
      if (mv && mv.fx === 'drain') { S.enemy.hp = Math.min(S.enemy.max, S.enemy.hp + Math.round(d * B.drain)); push({ t: 'drain', who: 'enemy' }); }
    }
    if (u.hp <= 0) {
      S.hearts--;
      if (S.riding) dismount();
      if (S.hearts > 0) { u.hp = u.max; u.st = null; u.stop = false; push({ t: 'down', who: to }); msg(NK.josa(u.name, '이/가') + ' 쓰러졌지만 다시 일어났어요! (남은 하트 ' + S.hearts + ')'); }
      else push({ t: 'down', who: to });
    } else if (mv && mine && rng() < mv.ch) affect(mv.fx, 'buddy', mv.ch < 1);
  }
  function dismount() { S.riding = false; S.bond = 0; push({ t: 'dismount' }); }

  // 상태 이상과 능력치 변화. to: 'enemy' 또는 'buddy'. side = 공격에 딸린 효과
  const IMMUNE = { burn: ['fire'], poison: ['poison', 'steel'], para: ['bolt'], freeze: ['ice'] };
  function affect(k, to, side) {
    const u = unit(to), foe = to === 'enemy', nm = (p) => NK.josa(u.name, p);
    if (!k || !D.effects[k] || u.hp <= 0) return;
    if (k === 'atkDown') { u.up = clamp(u.up * B.down); push({ t: 'debuff', who: to }); msg(u.name + '의 공격력이 내려갔어요!'); return; }
    if (k === 'defDown') { u.dfm = clamp(u.dfm * B.down); push({ t: 'debuff', who: to }); msg(u.name + '의 방어력이 내려갔어요!'); return; }
    if ((IMMUNE[k] || []).some((e) => u.els.includes(e))) { if (!side) msg(nm('은/는') + ' 끄떡없어요!'); return; }
    if (k === 'burn' || k === 'poison' || k === 'para') {
      if (u.st) { if (!side) msg(nm('은/는') + ' 이미 ' + D.effects[u.st.k].name + ' 상태예요.'); return; }
      u.st = { k, n: B.statusTurns }; push({ t: 'status', who: to, k }); msg({ burn: nm('이/가') + ' 화상을 입었어요!', poison: nm('이/가') + ' 독에 걸렸어요!', para: nm('이/가') + ' 마비됐어요!' }[k]);
    } else if (k === 'freeze' || k === 'sleep' || k === 'flinch') {
      const t = { freeze: '꽁꽁 얼었어요!', sleep: '잠들었어요!', flinch: '깜짝 놀라 멈췄어요!' }[k];
      if (foe) {
        if (S.enemy.stunCd > 0) { if (!side) msg(nm('은/는') + ' 이번엔 버텨 냈어요!'); return; }
        S.enemy.stun = k; S.enemy.stunCd = 4;
      } else { if (u.stopCd > S.turn) return; u.stop = k; u.stopCd = S.turn + 4; }
      push({ t: 'status', who: to, k }); msg(nm('이/가') + ' ' + t);
    }
  }
  // 변화 기술 (foe = 적이 쓸 때)
  function castStatus(mv, foe) {
    push({ t: 'move', who: foe ? 'enemy' : 'buddy', name: mv.name, el: mv.el, anim: mv.anim });
    const us = foe ? [S.enemy] : [S.player, buddy()], who = foe ? '상대의' : '우리 편';
    if (mv.fx === 'heal') { us.forEach((u) => { u.hp = Math.min(u.max, u.hp + Math.round(u.max * (foe ? boss ? 0.05 : 0.12 : B.heal))); }); push({ t: 'heal', foe }); msg(who + ' 체력이 회복됐어요!'); }
    else if (mv.fx === 'up') { us.forEach((u) => { u.up = clamp(u.up * (foe ? 1.12 : B.up)); }); push({ t: 'buff', foe }); msg(who + ' 공격력이 올라갔어요!'); }
    else if (mv.fx === 'defUp') { us.forEach((u) => { u.dfm = clamp(u.dfm * (foe ? 1.15 : B.up)); }); push({ t: 'buff', foe }); msg(who + ' 방어력이 올라갔어요!'); }
    else affect(mv.fx, foe ? 'buddy' : 'enemy', false);
  }
  // 턴이 끝날 때 화상과 독 피해
  function tick(u, who) {
    if (!u.st || u.hp <= 0) return;
    const k = u.st.k;
    if (k !== 'para') {
      const d = who === 'enemy' ? damage(buddy().atk, u.def, B[k], 1) : Math.min(u.hp - 1, Math.max(1, Math.round(u.max * B.dotAlly)));
      if (d > 0) { u.hp = Math.max(0, u.hp - d); push({ t: 'dot', who, dmg: d, k }); }
    }
    if (--u.st.n <= 0 && u.hp > 0) { u.st = null; msg(NK.josa(u.name, '이/가') + ' 상태 이상에서 회복했어요.'); }
  }
  // 고른 기술. 남은 횟수가 모두 없으면 버둥거리기
  const spent = () => buddy().moves.every((x) => x.m.pp && !x.pp);
  const moveAt = (i) => (spent() ? D.moves.struggle : buddy().moves[i] && buddy().moves[i].m);

  // 이번 턴에 할 수 있는 행동인지 확인
  function can(a) {
    if (S.over) return false;
    if (a.kind === 'move') { const x = buddy().moves[a.i]; return !!x && (!x.m.pp || x.pp > 0 || spent()); }
    if (a.kind === 'ride') return !S.riding && S.bond >= 100;
    if (a.kind === 'ult') return S.riding;
    if (a.kind === 'item') return S.potions > 0;
    if (a.kind === 'swap') return !S.riding && !S.swapped && a.i !== S.active && !!S.team[a.i];
    if (a.kind === 'flee') return !boss && !S.riding;
    return true;
  }

  function act(a) {
    if (!can(a)) return [];
    ev = [];
    // 교체와 올라타기는 턴을 쓰지 않아요
    if (a.kind === 'swap') { S.active = a.i; S.swapped = true; push({ t: 'swap' }); msg(NK.josa(buddy().name, '이/가') + ' 나왔어요!'); return ev; }
    if (a.kind === 'ride') {
      S.riding = true; S.player.hp = S.player.max; buddy().hp = buddy().max;
      push({ t: 'mount' }); msg('한마음으로 올라탔어요! 이제 필살기를 쓸 수 있어요.');
      if (S.intent.target) S.intent.target = 'pair';
      return ev;
    }
    if (a.kind === 'flee') {
      if (rng() < B.fleeChance) { S.over = 'flee'; msg('무사히 도망쳤어요!'); return ev; }
      msg('도망치지 못했어요!');
    }

    const E = S.enemy, b = buddy(), guard = a.kind === 'guard';
    let it = E.stun ? { kind: 'stunned' } : S.intent, mv = null;
    if (!E.stun && E.st && E.st.k === 'para' && (it.kind === 'attack' || it.kind === 'status') && rng() < B.paraStop) it = { kind: 'numb' };
    if (a.kind === 'move') { mv = moveAt(a.i); if (!spent() && mv.pp) b.moves[a.i].pp--; }
    const kT = mv && mv.pow ? mv.type : null;           // 둥지지기는 동료와 같은 방식으로 따라 공격해요
    // 동료가 멈췄거나 마비로 못 움직이는 턴
    let held = false;
    if (mv && b.stop) { held = true; msg(NK.josa(b.name, '은/는') + ' 움직일 수 없어요!'); }
    else if (mv && b.st && b.st.k === 'para' && rng() < B.paraStop) { held = true; msg(NK.josa(b.name, '은/는') + ' 몸이 저려서 움직이지 못했어요!'); }
    b.stop = false;
    E.stun = false;                       // 이번 턴에 새로 걸린 멈춤은 다음 턴에 효과가 나요
    const atk = mv && mv.pow && !held ? mv : null, calm = mv && !mv.pow && !held;

    if (a.kind === 'item') { S.potions--; [S.player, b].forEach((u) => { u.hp = Math.min(u.max, u.hp + Math.round(u.max * B.potionHeal)); }); b.st = null; push({ t: 'heal' }); msg('회복약을 나눠 마셨어요.'); }
    if (guard) { push({ t: 'guard' }); addBond(B.guardBond); }
    if (a.kind === 'ult') {
      push({ t: 'ult', name: D.species[b.sp].ult, el: b.el });
      const best = b.els.slice().sort((p, q) => NK.elMul([q], E.els) - NK.elMul([p], E.els))[0];
      hitEnemy('buddy', B.ult, { el: best }, { big: true, ult: true });
      dismount();
    } else if (calm) { castStatus(mv, false); if (!S.riding) { hitEnemy('player', 0.8, null); addBond(8); } }

    if (E.hp > 0) {
      if (it.kind === 'attack') {
        const who = S.riding || it.target === 'pair' ? 'player' : it.target, em = it.move;
        const wins = (x, y) => D.types[x].beats === y;
        const foeHit = (p) => { if (E.hp <= 0) return; push({ t: 'move', who: 'enemy', name: em.name, el: em.el }); hitAlly(who, p, em); };
        if (!S.riding && atk && wins(atk.type, it.type) && NK.elMul([atk.el], E.els) > 1.01) {
          push({ t: 'clash', a: atk.type, b: it.type, res: 'combo' });
          addBond(B.comboBond);
          hitEnemy('player', B.combo, null, { combo: true });
          strike(atk, B.combo, { combo: true });
          if (E.hp > 0) msg('합동 공격! 상대의 공격을 막아 냈어요.');
        } else {
          if (!S.riding && who === 'buddy' && kT) hitEnemy('player', 1, null);
          if (!S.riding && who === 'player' && atk) strike(atk, 1);
          const T = S.riding || who === 'buddy' ? atk && atk.type : kT;
          if (E.hp > 0) {
            if (T) {
              const res = wins(T, it.type) ? 'win' : T === it.type ? 'draw' : 'lose', r = B[res];
              push({ t: 'clash', a: T, b: it.type, res, who });
              if (S.riding || who === 'buddy') strike(atk, r.deal * (S.riding ? B.ride : 1)); else hitEnemy('player', r.deal, null);
              if (!S.riding) addBond(r.bond);
              foeHit(r.take);
              if (S.riding && res === 'lose') { addBond(-B.rideLoseBond); if (S.bond <= 0) { msg('균형을 잃고 내려왔어요!'); dismount(); } }
            } else foeHit(guard ? B.guardTake : 1);
          }
        }
      } else {
        // 적이 기를 모으거나, 멈췄거나, 큰 공격을 쓸 때는 그냥 때려요
        if (it.kind === 'numb') msg(NK.josa(E.name, '은/는') + ' 몸이 저려서 움직이지 못했어요!');
        if (S.riding) { if (atk) strike(atk, B.ride); }
        else { if (kT) hitEnemy('player', 1, null); if (atk) strike(atk, 1); if (kT) addBond(8); }
        if (E.hp > 0 && it.kind === 'special') {
          push({ t: 'special', el: E.el, name: esp.ult });
          const pow = B.special * (guard ? B.guardTake : 1);
          hitAlly('player', pow, null, { big: true });
          if (!S.riding && S.hearts > 0) hitAlly('buddy', pow, null, { big: true });
        } else if (E.hp > 0 && it.kind === 'status') castStatus(it.move, true);
        else if (E.hp > 0 && it.kind === 'charge') { push({ t: 'charge' }); msg(NK.josa(E.name, '이/가') + ' 힘을 모으고 있어요! 다음 턴을 조심해요!'); }
      }
    }
    if (E.hp > 0 && S.hearts > 0) { tick(E, 'enemy'); tick(buddy(), 'buddy'); }

    if (E.hp <= 0) { S.over = 'win'; push({ t: 'win' }); return ev; }
    if (S.hearts <= 0) { S.over = 'lose'; push({ t: 'lose' }); return ev; }
    if (!E.rage && E.hp < E.max * B.enrageAt) { E.rage = true; push({ t: 'rage' }); msg(NK.josa(E.name, '이/가') + ' 화가 났어요! 공격 습관이 바뀌어요.'); }
    if (E.stunCd > 0) E.stunCd--;
    if (it.kind !== 'stunned') decide();               // 멈췄던 적은 하려던 행동을 다음 턴에 해요
    if (S.riding && S.intent.target) S.intent.target = 'pair';
    else if (S.intent.target === 'pair') S.intent.target = 'player';
    S.turn++; S.swapped = false;
    push({ t: 'turn' });
    return ev;
  }

  decide();
  return { S, act, can, buddy, spent, habit: () => esp.habit[S.enemy.rage ? 1 : 0] };
};
