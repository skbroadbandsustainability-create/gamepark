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
NK.knownSkills = function (sp, level) {
  return NK.data.species[sp].skills.filter((s, i) => level >= NK.data.skillLevels[i]);
};

// o: { player, team:[동료], active, enemy:{sp, level, boss}, potions, rng }
NK.Battle = function (o) {
  const D = NK.data, B = D.battle, rng = o.rng || Math.random;
  const esp = D.species[o.enemy.sp], es = NK.monStats(o.enemy.sp, o.enemy.level, 1), ps = NK.playerStats(o.player);
  const boss = !!o.enemy.boss;
  const team = o.team.map((m) => {
    const st = NK.monStats(m.sp, m.level, m.star);
    return { ref: m, sp: m.sp, name: D.species[m.sp].name, els: D.species[m.sp].els, el: D.species[m.sp].els[0], type: D.species[m.sp].type, level: m.level, hp: st.hp, max: st.hp, atk: st.atk, def: st.def, up: 1 };
  });
  const ehp = Math.round(es.hp * (boss ? B.bossHp : B.wildHp));
  const S = {
    boss, team, active: Math.max(0, o.active || 0), hearts: D.config.hearts, bond: 0, riding: false, potions: o.potions || 0, turn: 1, swapped: false, over: null,
    player: { name: '둥지지기', hp: ps.hp, max: ps.hp, atk: ps.atk, def: ps.def, up: 1 },
    enemy: { sp: o.enemy.sp, shiny: !!o.enemy.shiny, name: esp.name, level: o.enemy.level, els: esp.els, el: esp.els[0], hp: ehp, max: ehp, atk: es.atk * (boss ? B.bossAtk : 1), def: es.def, rage: false, stun: false, stunCd: 0 },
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
    S.intent = { kind: 'attack', type: rng() < B.habit ? main : others[rng() < 0.5 ? 0 : 1], target: rng() < 0.5 ? 'player' : 'buddy' };
  }

  function damage(atk, def, pow, mul) {
    return Math.max(1, Math.round(atk * pow * mul * (100 / (100 + def)) * (0.93 + rng() * 0.14)));
  }
  function hitEnemy(from, pow, el, extra) {
    if (S.enemy.hp <= 0) return;
    const mul = NK.elMul(el && buddy().els, S.enemy.els);
    const u = unit(from);
    const atk = S.riding ? S.player.atk * S.player.up + buddy().atk * buddy().up : u.atk * u.up;
    const d = damage(atk, S.enemy.def, pow, mul);
    S.enemy.hp = Math.max(0, S.enemy.hp - d);
    push(Object.assign({ t: 'hit', from: S.riding ? 'pair' : from, to: 'enemy', dmg: d, eff: mul, el }, extra));
  }
  function hitAlly(to, pow, el, extra) {
    if (S.enemy.hp <= 0) return;
    const u = S.riding ? S.player : unit(to);
    const mul = to === 'buddy' || S.riding ? NK.elMul(S.enemy.els, buddy().els) : 1;
    const def = S.riding ? (S.player.def + buddy().def) / 2 : u.def;
    const d = damage(S.enemy.atk * (S.enemy.rage ? B.enrageAtk : 1), def, pow, mul);
    u.hp = Math.max(0, u.hp - d);
    push(Object.assign({ t: 'hit', from: 'enemy', to: S.riding ? 'pair' : to, dmg: d, eff: mul, el }, extra));
    if (u.hp <= 0) {
      S.hearts--;
      if (S.riding) dismount();
      if (S.hearts > 0) { u.hp = u.max; push({ t: 'down', who: to }); msg(NK.josa(u.name, '이/가') + ' 쓰러졌지만 다시 일어났어요! (남은 하트 ' + S.hearts + ')'); }
      else push({ t: 'down', who: to });
    }
  }
  function dismount() { S.riding = false; S.bond = 0; push({ t: 'dismount' }); }

  function castSkill(sk) {
    const b = buddy();
    addBond(-sk[3]);
    push({ t: 'skill', who: 'buddy', name: sk[0], el: b.el, kind: sk[1] });
    if (sk[1] === 'heal') {
      [S.player, b].forEach((u) => { u.hp = Math.min(u.max, u.hp + Math.round(u.max * sk[2])); });
      push({ t: 'heal' });
    } else if (sk[1] === 'up') {
      S.player.up = Math.max(S.player.up, sk[2]); b.up = Math.max(b.up, sk[2]);
      push({ t: 'buff' }); msg('우리 편 공격력이 올라갔어요!');
    } else {
      hitEnemy('buddy', sk[2], b.el, { big: true });
      if (sk[1] === 'stun' && S.enemy.hp > 0) {
        if (S.enemy.stunCd > 0) msg(NK.josa(S.enemy.name, '은/는') + ' 이번엔 버텨 냈어요!');
        else { S.enemy.stun = true; S.enemy.stunCd = 4; push({ t: 'stun' }); msg(NK.josa(S.enemy.name, '이/가') + ' 움직일 수 없어요!'); }
      }
    }
  }

  // 이번 턴에 할 수 있는 행동인지 확인
  function can(a) {
    if (S.over) return false;
    if (a.kind === 'skill') { const sk = NK.knownSkills(buddy().sp, buddy().level)[a.i]; return !!sk && !S.riding && S.bond >= sk[3]; }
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

    const E = S.enemy, b = buddy(), it = E.stun ? { kind: 'stunned' } : S.intent;
    const pT = a.kind === 'attack' ? a.type : null;
    const bT = a.kind === 'attack' || a.kind === 'item' ? b.type : null;
    const guard = a.kind === 'guard';

    if (a.kind === 'item') { S.potions--; [S.player, b].forEach((u) => { u.hp = Math.min(u.max, u.hp + Math.round(u.max * B.potionHeal)); }); push({ t: 'heal' }); msg('회복약을 나눠 마셨어요.'); }
    if (guard) { push({ t: 'guard' }); addBond(B.guardBond); }

    if (a.kind === 'ult') {
      push({ t: 'ult', name: D.species[b.sp].ult, el: b.el });
      hitEnemy('buddy', B.ult, b.el, { big: true, ult: true });
      dismount();
    } else if (a.kind === 'skill') castSkill(NK.knownSkills(b.sp, b.level)[a.i]);

    if (E.hp > 0) {
      if (it.kind === 'attack') {
        const who = S.riding ? 'player' : it.target === 'pair' ? 'player' : it.target;
        const wins = (x, y) => D.types[x].beats === y;
        if (!S.riding && pT && pT === bT && wins(pT, it.type)) {
          push({ t: 'clash', a: pT, b: it.type, res: 'combo' });
          addBond(B.comboBond);
          hitEnemy('player', B.combo, null, { combo: true });
          hitEnemy('buddy', B.combo, b.el, { combo: true });
          msg('합동 공격! 상대의 공격을 막아 냈어요.');
        } else {
          const other = who === 'player' ? 'buddy' : 'player';
          if (!S.riding && (other === 'player' ? pT : bT)) hitEnemy(other, 1, other === 'buddy' ? b.el : null);
          const T = S.riding ? pT : who === 'player' ? pT : bT;
          if (E.hp > 0) {
            if (T) {
              const res = wins(T, it.type) ? 'win' : T === it.type ? 'draw' : 'lose', r = B[res];
              push({ t: 'clash', a: T, b: it.type, res, who });
              hitEnemy(who, r.deal * (S.riding ? B.ride : 1), S.riding || who === 'buddy' ? b.el : null);
              if (!S.riding) addBond(r.bond);
              hitAlly(who, r.take, E.el);
              if (S.riding && res === 'lose') { addBond(-B.rideLoseBond); if (S.bond <= 0) { msg('균형을 잃고 내려왔어요!'); dismount(); } }
            } else hitAlly(who, guard ? B.guardTake : 1, E.el);
          }
        }
      } else {
        // 적이 기를 모으거나, 멈췄거나, 큰 공격을 쓸 때는 그냥 때려요
        const free = () => {
          if (S.riding) { if (pT) hitEnemy('player', B.ride, b.el); return; }
          if (pT) hitEnemy('player', 1, null);
          if (bT) hitEnemy('buddy', 1, b.el);
          if (pT) addBond(8);
        };
        free();
        if (E.hp > 0 && it.kind === 'special') {
          push({ t: 'special', el: E.el });
          const pow = B.special * (guard ? B.guardTake : 1);
          hitAlly('player', pow, E.el, { big: true });
          if (!S.riding && S.hearts > 0) hitAlly('buddy', pow, E.el, { big: true });
        } else if (E.hp > 0 && it.kind === 'charge') { push({ t: 'charge' }); msg(NK.josa(E.name, '이/가') + ' 힘을 모으고 있어요! 다음 턴을 조심해요!'); }
      }
    }

    if (E.hp <= 0) { S.over = 'win'; push({ t: 'win' }); return ev; }
    if (S.hearts <= 0) { S.over = 'lose'; push({ t: 'lose' }); return ev; }
    if (!E.rage && E.hp < E.max * B.enrageAt) { E.rage = true; push({ t: 'rage' }); msg(NK.josa(E.name, '이/가') + ' 화가 났어요! 공격 습관이 바뀌어요.'); }
    const wasStun = E.stun;
    E.stun = false;
    if (E.stunCd > 0) E.stunCd--;
    if (!wasStun) decide();               // 멈췄던 적은 하려던 행동을 다음 턴에 해요
    if (S.riding && S.intent.target) S.intent.target = 'pair';
    else if (S.intent.target === 'pair') S.intent.target = 'player';
    S.turn++; S.swapped = false;
    push({ t: 'turn' });
    return ev;
  }

  decide();
  return { S, act, can, buddy, habit: () => esp.habit[S.enemy.rage ? 1 : 0] };
};
