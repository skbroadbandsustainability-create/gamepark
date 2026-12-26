// 저장과 성장 (localStorage)
window.NK = window.NK || {};

NK.save = (function () {
  const KEY = 'gamepark-nestkeeper-save-v1', D = NK.data, C = D.config;
  let ok = true, S = fresh();

  function fresh() {
    return { v: 1, started: false, ended: false, area: 0, cleared: [0, 0, 0, 0, 0], player: { level: 1, exp: 0, weapon: 0, armor: 0 },
      coins: 0, ore: 0, herb: 0, potions: 3, mons: [], party: [], active: 0, eggs: [], seen: {}, got: {}, shiny: {}, chests: {}, nextId: 1, tut: {} };
  }
  function valid(s) {
    return s && s.v === 1 && s.player && Array.isArray(s.mons) && Array.isArray(s.party) && Array.isArray(s.eggs) &&
      s.mons.every((m) => m && D.species[m.sp]) && s.eggs.every((e) => e && D.species[e.sp]);
  }
  // 예전 몬스터 이름으로 된 저장을 새 몬스터로 바꿔요
  function upgrade(s) {
    if (!s) return s;
    const nw = (id) => D.renamed[id] || id;
    ['mons', 'eggs'].forEach((k) => { if (Array.isArray(s[k])) s[k].forEach((m) => { if (m) m.sp = nw(m.sp); }); });
    ['seen', 'got', 'know', 'shiny'].forEach((k) => { if (s[k]) s[k] = Object.fromEntries(Object.entries(s[k]).map((e) => [nw(e[0]), e[1]])); });
    return s;
  }
  function load() {
    try {
      const s = upgrade(JSON.parse(localStorage.getItem(KEY)));
      if (valid(s)) {
        S = Object.assign(fresh(), s);
        S.party = S.party.filter((id) => S.mons.some((m) => m.id === id));
        if (S.started && !S.party.length) { if (S.mons.length) S.party = [S.mons[0].id]; else S = fresh(); }
        S.active = Math.min(S.active, Math.max(0, S.party.length - 1));
      }
    } catch { /* 저장을 읽을 수 없으면 새로 시작 */ }
    try { localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); } catch { ok = false; }
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ok = false; } }
  const need = (lv) => D.exp.needBase + D.exp.needStep * lv;
  const mon = (id) => S.mons.find((m) => m.id === id);
  const party = () => S.party.map(mon);

  function gainExp(t, n) {
    let ups = 0;
    if (t.level >= C.maxLevel) return 0;
    t.exp += Math.round(n);
    while (t.level < C.maxLevel && t.exp >= need(t.level)) { t.exp -= need(t.level); t.level++; ups++; }
    if (t.level >= C.maxLevel) t.exp = 0;
    return ups;
  }
  function addMon(sp, star, level, shiny) {
    const m = { id: S.nextId++, sp, star, level: Math.max(1, level), exp: 0 };
    if (shiny) { m.shiny = 1; S.shiny[sp] = 1; }
    S.mons.push(m); S.got[sp] = 1; S.seen[sp] = 1;
    if (S.party.length < C.partyMax) S.party.push(m.id);
    write();
    return m;
  }
  function addEgg(sp, star, shiny) {
    // 이로치인지는 알을 얻을 때 정해지고, 부화할 때 알 수 있어요
    if (shiny === undefined) shiny = Math.random() < (star === 3 ? D.shiny.star3 : D.shiny.egg);
    if (S.eggs.length >= C.eggMax) return false; S.eggs.push(shiny ? { sp, star, shiny: 1 } : { sp, star }); write(); return true; }
  function hatch(i) {
    if (!S.eggs[i] || S.mons.length >= C.boxMax) return null;
    const e = S.eggs.splice(i, 1)[0];
    return addMon(e.sp, e.star, S.player.level - 1, e.shiny);
  }
  function forgeCost(kind) {
    const g = S.player[kind];
    return g >= D.forge.max ? null : { coin: D.forge.coin * (g + 1), ore: D.forge.ore * (g + 1) };
  }
  function forge(kind) {
    const c = forgeCost(kind);
    if (!c || S.coins < c.coin || S.ore < c.ore) return false;
    S.coins -= c.coin; S.ore -= c.ore; S.player[kind]++; write();
    return true;
  }
  function brew() {
    if (S.herb < D.potionCost || S.potions >= C.potionMax) return false;
    S.herb -= D.potionCost; S.potions++; write();
    return true;
  }
  // 전투 승리 보상
  function reward(enemy) {
    const k = enemy.level, X = D.exp;
    const exp = (X.gainBase + X.gainStep * k) * (enemy.boss ? X.boss : 1);
    const coins = Math.round((D.coins.base + D.coins.step * k) * (enemy.boss ? D.coins.boss : 1));
    const out = { exp: Math.round(exp), coins, ups: [], learned: [] };
    S.coins += coins;
    const pu = gainExp(S.player, exp);
    if (pu) out.ups.push('둥지지기 Lv' + S.player.level);
    party().forEach((m, i) => {
      const before = NK.learned(m.sp, m.level).length; m.moves = NK.movesOf(m);
      if (gainExp(m, exp * (i === S.active ? 1 : X.bench))) {
        out.ups.push(D.species[m.sp].name + ' Lv' + m.level);
        // 자리가 있으면 바로 장착하고, 없으면 화면에서 물어봐요
        NK.learned(m.sp, m.level).slice(before).forEach((id) => { const full = m.moves.length >= 4; if (!full) m.moves.push(id); out.learned.push({ m, id, full }); });
      }
    });
    write();
    return out;
  }
  load();
  return { get S() { return S; }, get works() { return ok; }, write, reset() { S = fresh(); write(); }, need, mon, party, addMon, addEgg, hatch, forgeCost, forge, brew, reward };
})();
