// 화면(메뉴, 전투 버튼, 둥지, 부화)과 게임 흐름
window.NK = window.NK || {};

NK.UI = (function () {
  const D = NK.data, C = D.config, SV = NK.save, W = NK.World, V = NK.View, J = NK.josa;
  const $ = (id) => document.getElementById(id), S = () => SV.S, sp = (id) => D.species[id];
  const E = (el) => D.elements[el], T = (t) => D.types[t];
  let mode = 'title', battle = null, busy = false, thumb = null, near = null, tab = 'mons', atCamp = false, pick = null, nestS = null, toastT = 0, bctx = null, moreOpen = false;

  const chipE = (el) => `<span class="chip" style="background:${E(el).color}">${E(el).icon} ${E(el).name}</span>`;
  const chips = (els) => els.map(chipE).join(' ');
  const icons = (l) => l.map((x) => `<span class="ic" title="${E(x).name}">${E(x).icon}${E(x).name}</span>`).join(' ');
  const stars = (n) => '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i>';
  const SH = '<span class="shiny">✨이로치</span>';
  const btn = (act, label, cls, off) => `<button class="btn ${cls || ''}" data-act="${act}" ${off ? 'disabled' : ''}>${label}</button>`;
  const show = (id, on) => { $(id).hidden = !on; };
  const active = () => SV.party()[S().active];

  function setMode(m) { mode = m; show('title', m === 'title'); show('field', m === 'field'); show('battle', m === 'battle'); show('panel', m === 'panel'); show('dialog', m === 'dialog'); if (m !== 'field') NK.Input.clear(); }
  function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2600); }
  // 가운데 말풍선 창. buttons: [[이름, 함수, 모양]]
  let dlg = [];
  function dialog(html, buttons, low) { setMode('dialog'); dlg = buttons; $('dialog').className = low ? 'low' : ''; $('dialogBox').innerHTML = html + '<div class="btns">' + buttons.map((b, i) => btn('dlg:' + i, b[0], b[2])).join('') + '</div>'; }
  function pages(list, done) { let i = 0; const next = () => { if (i >= list.length) return done(); dialog(`<p class="talk">${list[i++]}</p>`, [[i < list.length + 1 && i <= list.length - 1 ? '다음' : '좋아요!', next, 'go']], true); }; next(); }

  // ---------- 시작 ----------
  function title() {
    V.title(['bulkkochi', 'mulbangulli', 'ipsaedan', 'pochiring']); setMode('title');
    $('titleBtns').innerHTML = (S().started ? btn('continue', '이어하기', 'go') + btn('new', '처음부터') : btn('begin', '모험 시작', 'go')) + btn('help', '놀이 방법');
    $('saveWarn').hidden = SV.works;
  }
  function begin() { SV.reset(); V.stage(D.areas[0]); pages(D.story.intro, () => starter(0)); }
  function starter(i) {
    const id = D.starters[i], s = sp(id); V.show(NK.models.monster(id, 1.2));
    dialog(`<h2>첫 동료를 골라요</h2><p><b class="nm">${s.name}</b> ${chips(s.els)}</p><p>${s.desc}</p>`,
      [['◀', () => starter((i + 2) % 3)], ['이 친구로 할래요!', () => { const m = SV.addMon(id, 2, 1); S().started = true; SV.write(); toast(J(sp(m.sp).name, '이/가') + ' 동료가 됐어요!'); enter(0); help(); }, 'go'], ['▶', () => starter((i + 1) % 3)]], true);
  }
  function enter(i) { S().area = i; SV.write(); W.build(i); W.setBuddy(active().sp, active().shiny); W.toCamp(); toField(); toast(E(D.areas[i].el).icon + ' ' + D.areas[i].name); }
  function toField() { near = null; $('floats').innerHTML = ''; setMode('field'); W.setGrace(2.2); hud(); }
  function help() {
    dialog(`<h2>놀이 방법</h2><ul>
      <li><b>이동</b> WASD/방향키 · 터치는 화면 왼쪽을 끌기</li><li><b>시점</b> 마우스 끌기 · 터치는 화면 오른쪽을 끌기</li>
      <li><b>살펴보기</b> E 또는 스페이스 · <b>올라타기</b> R · <b>메뉴</b> M</li>
      <li>빛기둥이 있는 <b>둥지</b>에서 알을 얻고 <b>캠프</b>에서 부화시켜요.</li>
      <li>전투에서는 동료의 <b>기술 4개</b> 중 하나를 골라요. 👍 표시가 있으면 상대의 약점이에요!</li>
      <li>강한 기술은 쓸 수 있는 횟수가 있어요. 전투가 끝나면 다시 채워져요.</li>
      <li>기술마다 방식이 있어요. 💪힘 ▶ 🎯재주 ▶ 💨속도 ▶ 💪힘 순서로 이겨요.</li>
      <li><b>약점 기술로 방식까지 이기면 합동 공격</b>! 상대의 공격도 막아 내요.</li>
      <li>레벨이 오르면 새 기술을 배워요. <b>메뉴 → 동료</b>에서 바꿔 넣을 수 있어요.</li>
      <li>알에서 아주 드물게 색이 다른 <b>✨이로치</b>가 태어나요. 반짝이는 야생 몬스터를 이겨도 이로치 알을 받아요.</li><li>유대 게이지가 가득 차면 동료에 올라타 <b>필살기</b>를 써요.</li></ul>`, [['알겠어요!', () => (S().started && W.area ? toField() : title()), 'go']]);
  }

  // ---------- 필드 ----------
  const bossLevel = () => { const a = D.areas[S().area], n = S().cleared[S().area]; return S().ended ? Math.min(48, a.bossLv + 7 * n) : a.bossLv; };
  function goal() {
    const s = S(), a = D.areas[s.area];
    if (s.cleared[s.area]) return s.ended ? '수호수들이 더 강해져서 다시 기다려요!' : '북쪽 문을 지나 다음 지역으로 가요';
    if (s.eggs.length && s.mons.length < 3) return '캠프로 돌아가 알을 부화시켜요';
    if (s.mons.length < 2) return '빛기둥이 있는 둥지에서 알을 찾아요';
    if (s.player.level < a.bossLv - 1) return `야생 몬스터와 겨루며 Lv${a.bossLv - 1}까지 자라요`;
    return `북쪽 돌기둥에서 수호수 ${J(sp(a.boss).name, '을/를')} 재워요`;
  }
  function hud() {
    const s = S(), b = active(), p = s.player;
    $('fStat').innerHTML = `<img src="${thumb(b.sp, b.shiny)}" alt=""><div><b>둥지지기 Lv${p.level}</b><div class="xp"><i style="width:${p.level >= C.maxLevel ? 100 : p.exp / SV.need(p.level) * 100}%"></i></div><small>${sp(b.sp).name} Lv${b.level} · 🪙${s.coins} 💎${s.ore} 🌿${s.herb} 🧪${s.potions} 🥚${s.eggs.length}</small></div>`;
    $('goal').textContent = '⭐ ' + goal();
  }
  const LABEL = { camp: '⛺ 캠프에서 쉬기', nest: '🥚 둥지 살펴보기', herb: '🌿 약초 캐기', ore: '💎 광석 캐기', chest: '🎁 상자 열기', boss: '👑 수호수에게 도전', gate: '🚪 문으로 가기' };
  function fieldTick() {
    near = W.nearby();
    const a = $('actBtn'); a.hidden = !near; if (near && a.dataset.k !== near.kind) { a.dataset.k = near.kind; a.textContent = LABEL[near.kind]; }
    const r = $('rideBtn'), t = W.me.riding ? '⬇️ 내리기' : '🐾 타기'; if (r.textContent !== t) r.textContent = t;
    const h = $('hint'); h.hidden = !W.hint; if (W.hint && h.textContent !== W.hint) h.textContent = W.hint;
  }
  function map() {
    const c = $('map'), g = c.getContext('2d'), n = c.width, k = n / 120, at = (x, z) => [(x + 60) * k, (z + 60) * k];
    g.clearRect(0, 0, n, n); g.fillStyle = 'rgba(20,28,48,.55)'; g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 7); g.fill(); g.save(); g.clip();
    g.fillStyle = '#' + new THREE.Color(W.area.liquid.color).getHexString(); W.ponds.forEach((p) => { const q = at(p.x, p.z); g.beginPath(); g.arc(q[0], q[1], p.r * k, 0, 7); g.fill(); }); g.restore();
    g.font = n * 0.11 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const IC = { camp: '⛺', nest: '🥚', boss: '👑', chest: '🎁' };
    W.objs.forEach((o) => { if (IC[o.kind] && !(o.off > 0) && !o.open) { const q = at(o.x, o.z); g.fillText(IC[o.kind], q[0], q[1]); } });
    g.fillStyle = '#ff6b6b'; W.wild.forEach((w) => { const q = at(w.x, w.z); g.beginPath(); g.arc(q[0], q[1], n * 0.018, 0, 7); g.fill(); });
    const q = at(W.me.x, W.me.z); g.save(); g.translate(q[0], q[1]); g.rotate(Math.PI - W.me.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#223'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -n * 0.06); g.lineTo(n * 0.04, n * 0.04); g.lineTo(-n * 0.04, n * 0.04); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  function ride() { if (mode !== 'field') return; const w = W.ride(!W.me.riding); if (w) toast(w); }
  function interact() {
    if (mode !== 'field' || !near) return;
    const o = near, s = S(), a = D.areas[s.area];
    if (o.kind === 'camp') { atCamp = true; tab = s.eggs.length ? 'eggs' : 'mons'; panel(); }
    else if (o.kind === 'herb' || o.kind === 'ore') { const n = 1 + (Math.random() * 2 | 0) + (o.kind === 'ore' ? s.area : 0); s[o.kind] += n; SV.write(); W.hide(o, C.gatherRespawn); toast((o.kind === 'ore' ? '💎 광석 ' : '🌿 약초 ') + n + '개를 얻었어요'); hud(); }
    else if (o.kind === 'chest') {
      if (o.el && !(W.me.riding && W.me.els.includes(o.el))) return toast(`${E(o.el).icon} ${E(o.el).name} 속성 동료에 올라타야 봉인이 풀려요`);
      W.openChest(o); s.chests[o.key] = 1; const coin = 60 + s.area * 90, ore = 3 + s.area * 3; s.coins += coin; s.ore += ore; s.potions = Math.min(C.potionMax, s.potions + 1);
      let t = `🎁 코인 ${coin}, 광석 ${ore}, 회복약 1`; if (o.type !== 'open') { const id = a.eggs[Math.random() * a.eggs.length | 0]; if (SV.addEgg(id, o.type === 'isle' ? 3 : 2)) t += ', 알 1개!'; }
      SV.write(); toast(t); hud();
    } else if (o.kind === 'nest') openNest(o);
    else if (o.kind === 'boss') {
      const b = sp(a.boss), lv = bossLevel();
      dialog(`<img class="face" src="${thumb(a.boss)}" alt=""><h2>수호수 ${b.name} <small>Lv${lv}</small></h2><p>${chips(b.els)}</p><p>약점 ${icons(NK.weakTo(b.els))}</p><p>${b.desc}</p><p>${s.cleared[s.area] ? '푹 자고 일어나 기운이 넘쳐요. 다시 겨뤄 볼까요?' : '잠을 못 자서 아주 예민해요. 겨뤄서 지치게 하면 잠들 거예요.'}</p>${s.player.level < lv - 2 ? '<p class="warn">아직 조금 위험해 보여요!</p>' : ''}`,
        [['돌아가기', toField], ['도전!', () => fight({ sp: a.boss, level: lv, boss: true }, {}), 'go']]);
    } else if (o.kind === 'gate') {
      if (!s.cleared[s.area]) return toast('수호수가 잠들면 문이 열려요');
      if (s.area >= 4) return toast('이곳이 하늘 끝이에요. 캠프 지도로 다른 지역에 갈 수 있어요');
      enter(s.area + 1);
    }
  }

  // ---------- 둥지: 들키지 않고 좋은 알 고르기 ----------
  function rollEgg(n) { const a = D.areas[S().area], pool = a.eggs.concat(S().cleared[S().area] && Math.random() < 0.15 ? [a.boss, a.boss] : []), t = D.nest.star[n]; let r = Math.random(), st = 1; if (r > t[0]) st = 2; if (r > t[0] + t[1]) st = 3; return { sp: pool[Math.random() * pool.length | 0], star: st }; }
  function openNest(o) {
    if (S().eggs.length >= C.eggMax) return toast('알 가방이 가득 찼어요. 캠프에서 부화시켜요');
    V.stage(D.areas[S().area]); nestS = { o, n: 0, egg: rollEgg(0) }; nestUI();
  }
  function nestUI(note) {
    const N = nestS, els = sp(N.egg.sp).els, risk = Math.round((D.nest.wake[N.n + 1] || 0) * 100); V.show(NK.models.egg(N.egg.sp, N.egg.star));
    const glow = ['평범한 알이에요', '은은하게 빛나요', '눈부시게 반짝여요!'][N.egg.star - 1], b = [['그냥 나가기', () => { W.hide(N.o, C.nestRespawn); toField(); }]];
    if (N.n < 4) b.push([`다른 알 찾기<small>들킬 위험 ${risk}%</small>`, () => { N.n++; if (Math.random() < D.nest.wake[N.n]) return caught(false); N.egg = rollEgg(N.n); nestUI('살금살금… 다른 알을 찾았어요.'); }]);
    b.push(['이 알 가져가기', () => { if (Math.random() < D.nest.wakeTake * N.n) return caught(true); gotEgg(N.egg); }, 'go']);
    dialog(`<h2>둥지 속 알</h2><p>${note || '어미가 자고 있어요. 어떤 알을 데려갈까요?'}</p><p>${chips(els)} <b class="stars">${stars(N.egg.star)}</b> ${glow}</p>`, b, true);
  }
  function caught() { const N = nestS, a = D.areas[S().area], egg = N.egg; W.hide(N.o, C.nestRespawn); dialog(`<h2>들켰어요!</h2><p>어미 ${J(sp(egg.sp).name, '이/가')} 깨어났어요! 믿을 만한 둥지지기라는 걸 보여 줘요.</p>`, [['겨루기!', () => fight({ sp: egg.sp, level: a.lv[1], boss: false }, { egg }), 'go']], true); }
  function gotEgg(egg) { W.hide(nestS.o, C.nestRespawn); SV.addEgg(egg.sp, egg.star); toField(); toast('🥚 알을 데려왔어요! 캠프에서 부화시켜요'); }

  // ---------- 메뉴 (캠프에서는 부화/대장간/지도도) ----------
  function panel() {
    setMode('panel'); const s = S();
    const tabs = [['mons', '🐾 동료'], ['dex', '📖 도감']].concat(atCamp ? [['eggs', '🥚 부화'], ['forge', '🔨 대장간'], ['map', '🗺️ 지도']] : []); if (!tabs.some((t) => t[0] === tab)) tab = 'mons';
    let h = '';
    if (tab === 'mons') {
      if (!SV.mon(pick)) pick = active().id;
      const m = SV.mon(pick), d = sp(m.sp), st = NK.monStats(m.sp, m.level, m.star), inP = s.party.includes(m.id); m.moves = NK.movesOf(m); const learned = NK.learned(m.sp, m.level), next = D.learn[m.sp].find((q) => q[0] > m.level);
      h = `<div class="card"><img src="${thumb(m.sp, m.shiny)}" alt=""><div><b class="nm">${d.name}</b> ${m.shiny ? SH : ''} Lv${m.level} <b class="stars">${stars(m.star)}</b><br>${chips(d.els)}<div class="xp"><i style="width:${m.level >= C.maxLevel ? 100 : m.exp / SV.need(m.level) * 100}%"></i></div><small>체력 ${st.hp} · 공격 ${Math.round(st.atk)} · 방어 ${Math.round(st.def)}</small></div></div>
        <div class="btns">${btn('lead', '같이 걷기', 'go', active().id === m.id)}${inP ? btn('bench', '쉬게 하기', '', s.party.length < 2) : btn('join', '팀에 넣기', '', s.party.length >= C.partyMax)}${inP ? '' : btn('free', '자연으로 보내기')}</div>
        <h3>기술 ${m.moves.length}/4 <small>눌러서 넣고 빼요</small></h3><div class="mvs">${m.moves.map((id) => moveCard(id, true)).join('')}</div>
        ${learned.length > m.moves.length ? `<details class="more" ${moreOpen ? 'open' : ''}><summary>배운 기술 더 보기 (${learned.length - m.moves.length})</summary><div class="mvs">${learned.filter((id) => !m.moves.includes(id)).map((id) => moveCard(id, false)).join('')}</div></details>` : ''}${next ? `<p><small>다음 기술: Lv${next[0]}에 배워요</small></p>` : ''}
        <h3>팀 ${s.party.length}/${C.partyMax}</h3><div class="grid">${SV.party().map(cell).join('')}</div><h3>둥지에서 쉬는 친구 (전체 ${s.mons.length}/${C.boxMax})</h3><div class="grid">${s.mons.filter((x) => !s.party.includes(x.id)).map(cell).join('') || '<small>아직 없어요</small>'}</div>`;
    } else if (tab === 'dex') {
      const ids = Object.keys(D.species);
      h = `<h3>만난 몬스터 ${ids.filter((i) => s.seen[i]).length}/${ids.length} · 동료 ${ids.filter((i) => s.got[i]).length}/${ids.length} · ✨이로치 ${ids.filter((i) => s.shiny[i]).length}/${ids.length}</h3><div class="dex">${ids.map((i) => { const d = sp(i); return s.seen[i] ? `<div class="card"><div class="pics"><img src="${thumb(i)}" alt="">${s.shiny[i] ? `<img src="${thumb(i, 1)}" alt="이로치">` : ""}</div><div><b class="nm">${d.name}</b> <small>${d.animal}${d.boss ? ' · 수호수' : ''}${s.got[i] ? ' · 🥚' : ''}</small><br>${chips(d.els)}<br><small>${d.desc}</small><br><small>약점 ${icons(NK.weakTo(d.els))}</small><br><small>습관 ${s.know && s.know[i] ? T(d.habit[0]).icon + T(d.habit[0]).name + ' → 화나면 ' + T(d.habit[1]).icon + T(d.habit[1]).name : '이기면 알 수 있어요'}</small></div></div>` : `<div class="card"><img class="dark" src="${thumb(i)}" alt=""><div><b class="nm">???</b></div></div>`; }).join('')}</div>`;
    } else if (tab === 'eggs') h = `<h3>알 ${s.eggs.length}/${C.eggMax}</h3><div class="grid">${s.eggs.map((e, i) => `<button class="cell" data-act="hatch:${i}" style="border-color:${E(sp(e.sp).els[0]).color}"><span class="eggi">🥚</span>${sp(e.sp).els.map((x) => E(x).icon).join('')}<b class="stars">${stars(e.star)}</b></button>`).join('') || '<small>필드의 빛기둥을 따라가면 둥지가 있어요.</small>'}</div><p><small>알을 누르면 부화해요. 별이 많을수록 더 튼튼하게 자라요.</small></p>`;
    else if (tab === 'forge') {
      const row = (k, n, ic) => { const c = SV.forgeCost(k); return `<div class="row"><div><b>${ic} ${n} +${s.player[k]}</b><br><small>${c ? `🪙${c.coin} 💎${c.ore}` : '최고 등급이에요'}</small></div>${btn('forge:' + k, '강화', 'go', !c || s.coins < c.coin || s.ore < c.ore)}</div>`; };
      h = `<p>🪙 ${s.coins} · 💎 ${s.ore} · 🌿 ${s.herb} · 🧪 ${s.potions}/${C.potionMax}</p>${row('weapon', '둥지지기의 검', '🗡️')}${row('armor', '여행자 옷', '🧥')}<div class="row"><div><b>🧪 회복약</b><br><small>🌿${D.potionCost}</small></div>${btn('brew', '만들기', 'go', s.herb < D.potionCost || s.potions >= C.potionMax)}</div>`;
    } else h = D.areas.map((a, i) => { const open = i === 0 || s.cleared[i - 1]; return `<div class="row"><div><b>${E(a.el).icon} ${open ? a.name : '???'}</b> ${s.cleared[i] ? '🔔' : ''}<br><small>Lv${a.lv[0]}~${a.lv[1]} · 수호수 Lv${a.bossLv}</small></div>${btn('go:' + i, i === s.area ? '지금 여기' : '가기', 'go', !open || i === s.area)}</div>`; }).join('');
    $('panel').innerHTML = `<div class="sheet"><div class="tabs">${tabs.map((t) => `<button data-act="tab:${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}<button data-act="close" class="x" aria-label="닫기">✕</button></div><div class="body">${h}</div><div class="foot">${btn('help', '놀이 방법')}${btn('title', '처음 화면')}</div></div>`;
  }
  // 기술 한 줄 설명
  const moveInfo = (m) => `<small>${T(m.type).icon}${T(m.type).name} · ${NK.moveText(m)}${m.pp ? ' · ' + m.pp + '번' : ''}${m.acc < 0.9 ? ' · 빗나갈 수 있어요' : ''}</small>`;
  const moveCard = (id, on) => { const m = D.moves[id]; return `<button class="mv ${on ? 'on' : ''}" data-act="mv:${id}" aria-pressed="${on}" style="--c:${E(m.el).color}"><b>${E(m.el).icon} ${m.name}</b>${moveInfo(m)}</button>`; };
  const cell = (m) => `<button class="cell ${m.id === pick ? 'on' : ''}" data-act="pick:${m.id}"><img src="${thumb(m.sp, m.shiny)}" alt="">${m.id === active().id ? '🐾' : ''}${m.shiny ? '✨' : ''}${sp(m.sp).name}<small>Lv${m.level}</small></button>`;
  async function hatch(i) {
    if (busy) return; if (S().mons.length >= C.boxMax) return toast('둥지가 가득 찼어요. 친구를 자연으로 보내 자리를 만들어요');
    const m = SV.hatch(i); if (!m) return; busy = true; V.stage(D.areas[S().area]); setMode('none');
    await V.hatch(m.sp, m.star, m.shiny); busy = false; const d = sp(m.sp);
    dialog(`<h2>${J(d.name, '이/가')} 태어났어요!</h2>${m.shiny ? `<p>${SH} 아주 드문 색이에요! 축하해요!</p>` : ''}<p>${chips(d.els)} <b class="stars">${stars(m.star)}</b> Lv${m.level}</p><p>${d.desc}</p>`, [['반가워!', () => { tab = S().eggs.length ? 'eggs' : 'mons'; pick = m.id; panel(); }, 'go']], true);
  }

  // ---------- 전투 ----------
  function fight(enemy, ctx) {
    const s = S(); s.seen[enemy.sp] = 1; bctx = Object.assign({ enemy }, ctx);
    battle = NK.Battle({ player: s.player, team: SV.party(), active: s.active, enemy, potions: s.potions });
    V.battle(D.areas[s.area], battle); setMode('battle'); $('sub').hidden = true; $('toast').hidden = true; busy = false;
    sync(); bButtons(); say(enemy.boss ? `수호수 ${J(sp(enemy.sp).name, '과/와')} 겨뤄요!` : `${enemy.shiny ? '✨ 색이 다른 ' : '야생 '}${J(sp(enemy.sp).name, '이/가')} 나타났어요!`);
  }
  const stOf = (u) => (u.st ? `<span class="chip" style="background:#6b4a4a">${D.effects[u.st.k].icon} ${D.effects[u.st.k].name}</span>` : '') + (u.up > 1.01 ? '⚔️⬆' : u.up < 0.99 ? '⚔️⬇' : '') + (u.dfm > 1.01 ? '🛡️⬆' : u.dfm < 0.99 ? '🛡️⬇' : '');
  const say = (t) => { $('say').textContent = t; };
  function banner(t, el, big, foe) { const e = $('banner'); e.textContent = t; e.style.background = E(el).color; e.className = big ? 'big' : foe ? 'foe' : ''; e.hidden = true; void e.offsetWidth; e.hidden = false; setTimeout(() => { e.hidden = true; }, 1100 / NK.anim.speed); }
  function clash(e) { say(`${T(e.a).icon} ${T(e.a).name}  대  ${T(e.b).icon} ${T(e.b).name} — ` + { combo: '합동 공격!', win: '이겼어요!', draw: '비겼어요', lose: '밀렸어요…' }[e.res]); $('say').className = e.res; }
  const bar = (v, m, c) => `<div class="hp ${v / m < 0.3 ? 'low' : ''} ${c || ''}"><i style="width:${Math.max(0, v / m * 100)}%"></i><span>${v} / ${m}</span></div>`;
  function sync(q) {
    const s = battle.S, b = battle.buddy(), v = q || { php: s.player.hp, bhp: b.hp, ehp: s.enemy.hp, bond: s.bond, hearts: s.hearts }, en = s.enemy, know = S().know && S().know[en.sp];
    $('foe').innerHTML = `<div><b>${s.boss ? '👑 ' : ''}${en.name}</b> ${en.shiny ? SH : ''} Lv${en.level} ${chips(en.els)} ${en.rage ? '😡' : ''} ${stOf(en)}</div>${bar(v.ehp, en.max, 'red')}<small>습관: ${know || s.boss === false && S().area === 0 ? T(battle.habit()).icon + ' ' + T(battle.habit()).name + ' 위주' : '??? (겪어 보며 알아내요)'}<br>약점: ${icons(NK.weakTo(en.els))}</small>`;
    $('us').innerHTML = `<div class="hearts">${'❤️'.repeat(v.hearts)}${'🖤'.repeat(C.hearts - v.hearts)}</div><div class="u"><b>둥지지기</b>${bar(v.php, s.player.max)}</div><div class="u"><b>${b.name}</b> ${chips(b.els)} ${stOf(b)}${bar(v.bhp, b.max)}</div><div class="bond ${v.bond >= 100 ? 'full' : ''}"><i style="width:${v.bond}%"></i><span>유대 ${v.bond}</span></div>`;
  }
  function bButtons() {
    const b = battle, s = b.S, it = s.enemy.stun ? { kind: 'stun' } : s.intent, off = busy;
    $('intent').textContent = it.kind === 'attack' ? `👀 노리는 상대: ${it.target === 'pair' ? '우리 둘 다' : it.target === 'player' ? '둥지지기' : b.buddy().name}` : it.kind === 'special' ? '⚠️ 큰 공격이 와요! 방어해요!' : it.kind === 'stun' ? `${D.effects[s.enemy.stun].icon} 움직이지 못해요! 지금이 기회!` : '🌀 뭔가 준비하려는 것 같아요';
    $('intent').className = it.kind;
    // 기술 버튼: 이름, 방식, 남은 횟수, 상대에게 잘 듣는지
    const me = b.buddy(), out = b.spent();
    const mvb = (x, i) => { const m = out ? D.moves.struggle : x.m, k = m.pow ? NK.elMul([m.el], s.enemy.els) : 1;
      return `<button class="ty" data-act="b:move:${i}" style="background:${E(m.el).color}" ${off || !b.can({ kind: 'move', i }) ? 'disabled' : ''}><b>${E(m.el).icon} ${m.name}</b><small>${T(m.type).icon}${T(m.type).name}${m.pow ? k > 1.01 ? ' · 👍약점' : k < 0.99 ? ' · 👎약해요' : '' : ' · ' + { heal: '회복', up: '공격⬆', defUp: '방어⬆', atkDown: '상대 공격⬇', defDown: '상대 방어⬇', sleep: '재우기', poison: '독', para: '마비', burn: '화상', freeze: '얼리기', flinch: '멈추기' }[m.fx]}${m.pp ? ` · ${x.pp}/${m.pp}` : ''}</small></button>`; };
    $('acts').innerHTML = `<div class="tys">${(out ? me.moves.slice(0, 1) : me.moves).map(mvb).join('')}</div><div class="subs">` +
      (s.riding ? btn('b:ult', '🌟 필살기!', 'gold', off) : b.can({ kind: 'ride' }) ? btn('b:ride', '🌟 올라타기!', 'gold', off) : '') +
      btn('b:guard', '🛡️ 방어', '', off) + btn('b:item', '🧪 ' + s.potions, '', off || !b.can({ kind: 'item' })) + btn('bs:swap', '🔄 교체', '', off || s.riding || s.swapped || s.team.length < 2) + (s.boss ? '' : btn('b:flee', '🏃', '', off || !b.can({ kind: 'flee' }))) + '</div>';
  }
  function sub() {
    const b = battle, s = b.S;
    // 장착한 공격 기술 중 가장 잘 듣는 것으로 유리/불리를 알려 줘요
    const best = (m) => Math.max(...m.moves.filter((x) => x.m.pow).map((x) => NK.elMul([x.m.el], s.enemy.els)));
    $('sub').innerHTML = s.team.map((m, i) => btn('b:swap:' + i, `${m.els.map((x) => E(x).icon).join('')} ${m.name} Lv${m.level}${best(m) > 1.01 ? ' 👍유리' : best(m) < 0.99 ? ' 👎불리' : ''}<small>${m.st ? D.effects[m.st.k].icon + ' ' : ''}체력 ${m.hp}/${m.max}</small>`, 'go', !b.can({ kind: 'swap', i }))).join('') + btn('bs:close', '닫기'); $('sub').hidden = false;
  }
  async function act(a) {
    if (busy || mode !== 'battle' || !battle.can(a)) return;
    busy = true; $('sub').hidden = true; const ev = battle.act(a), b = battle; bButtons();
    for (const e of ev) { if (e.t !== 'clash') $('say').className = ''; await V.play(e, b, { sync, say, banner, clash }); }
    S().potions = b.S.potions; busy = false;
    if (b.S.over) return finish(b.S.over);
    sync(); bButtons();
  }
  function finish(res) {
    const s = S(), x = bctx; s.active = battle.S.active; if (x.wild) W.removeWild(x.wild); W.setBuddy(active().sp, active().shiny);
    if (res === 'flee') { SV.write(); toField(); return; }
    if (res === 'lose') { SV.write(); return dialog('<h2>오늘은 여기까지!</h2><p>친구들이 캠프로 데려다줬어요. 잃어버린 것은 없어요.</p><p>👍 표시가 있는 기술을 쓰고, 기술도 바꿔 넣어 봐요. 캠프 대장간에서 강화도 할 수 있어요.</p>', [['캠프로', () => { W.toCamp(); toField(); }, 'go']]); }
    s.know = s.know || {}; s.know[x.enemy.sp] = 1; const r = SV.reward(x.enemy); let extra = '', after = toField;
    if (x.enemy.shiny) extra += SV.addEgg(x.enemy.sp, 2, true) ? '<p>✨🥚 이로치 알을 받았어요!</p>' : '<p>알 가방이 가득 차서 이로치 알은 받지 못했어요.</p>';
    if (x.egg) extra += SV.addEgg(x.egg.sp, x.egg.star) ? '<p>🥚 어미가 마음을 열고 알을 맡겨 줬어요!</p>' : '<p>알 가방이 가득 차서 알은 두고 왔어요.</p>';
    if (x.enemy.boss) {
      const first = !s.cleared[s.area]; s.cleared[s.area]++;
      if (first || Math.random() < 0.5) extra += SV.addEgg(x.enemy.sp, first ? 2 : 3, Math.random() < D.shiny.boss) ? `<p>🥚 ${sp(x.enemy.sp).name}의 알을 선물 받았어요!</p>` : '<p>알 가방이 가득 차서 수호수의 알은 받지 못했어요. 다시 겨루면 또 받을 수 있어요.</p>';
      if (first) {
        extra += `<p>🔔 별종 조각을 찾았어요! (${s.cleared.filter(Boolean).length}/5)</p>`; const ar = s.area;
        after = () => { W.build(ar); W.setBuddy(active().sp, active().shiny); if (s.cleared.every(Boolean) && !s.ended) { s.ended = true; SV.write(); V.title(['bitnamu', 'eoleumdoma', 'hwayeom', 'cheondungsae']); pages(D.story.ending, toField); } else { toField(); toast('북쪽 문이 열렸어요!'); } };
      }
    }
    SV.write();
    dialog(`<h2>${x.enemy.boss ? '수호수가 새근새근 잠들었어요!' : '이겼어요!'}</h2><p>경험치 +${r.exp} · 🪙 +${r.coins}</p>${r.ups.length ? `<p class="up">⬆️ ${r.ups.join(', ')}</p>` : ''}${r.learned.length ? `<p>✨ 새 기술! ${r.learned.map((l) => `${sp(l.m.sp).name}: ${E(D.moves[l.id].el).icon}${D.moves[l.id].name}`).join(', ')}</p>` : ''}${extra}`, [['계속하기', () => forget(r.learned.filter((l) => l.full && l.m === active()), after), 'go']]);
  }
  // 기술 자리가 꽉 찼을 때: 함께 싸운 동료의 새 기술을 어디에 넣을지 물어봐요
  function forget(list, done) {
    if (!list.length) return done();
    const l = list[0], next = () => { SV.write(); forget(list.slice(1), done); }, nm = D.moves[l.id];
    dialog(`<h2>${sp(l.m.sp).name}의 새 기술!</h2><div class="mvs">${moveCard(l.id, true)}</div><p>기술은 4개까지 쓸 수 있어요. 무엇과 바꿀까요?</p>`,
      l.m.moves.map((id, i) => [`${E(D.moves[id].el).icon} ${D.moves[id].name}<small>${T(D.moves[id].type).icon} ${NK.moveText(D.moves[id])}</small>`, () => { l.m.moves[i] = l.id; if (!l.m.moves.some((x) => D.moves[x].pow)) { l.m.moves[i] = id; toast('공격 기술이 하나는 있어야 해요'); return; } next(); toast(`✨ ${J(nm.name, '을/를')} 장착했어요!`); }]).concat([['지금 그대로 둘래요', next, 'go']]));
  }
  function toggle(id) {
    const m = SV.mon(pick); if (mode !== 'panel' || !m) return;
    const l = NK.movesOf(m), has = l.includes(id), n = has ? l.filter((x) => x !== id) : l.concat(id);
    if (n.length > 4) return toast('4개까지 쓸 수 있어요. 먼저 하나를 빼요');
    if (!n.some((x) => D.moves[x].pow)) return toast('공격 기술이 하나는 있어야 해요');
    m.moves = n; SV.write(); moreOpen = !!($('panel').querySelector('.more') || {}).open || has; const y = $('panel').querySelector('.body').scrollTop; panel(); $('panel').querySelector('.body').scrollTop = y;
  }

  // ---------- 입력 연결 ----------
  function click(a) {
    const p = a.split(':'), k = p[0], n = +p[1], s = S();
    if (k === 'dlg') { const f = dlg[n]; if (f) f[1](); }
    else if (k === 'begin') begin(); else if (k === 'continue') enter(s.area); else if (k === 'help') help();
    else if (k === 'new') dialog('<h2>처음부터 할까요?</h2><p>지금까지의 동료와 기록이 모두 지워져요.</p>', [['아니요', title, 'go'], ['지우고 새로 시작', begin]]);
    else if (k === 'act') interact(); else if (k === 'ride') ride(); else if (k === 'menu') { atCamp = false; panel(); }
    else if (k === 'close') { W.setBuddy(active().sp, active().shiny); toField(); } else if (k === 'title') title();
    else if (k === 'tab') { tab = p[1]; panel(); } else if (k === 'pick') { pick = n; panel(); $('panel').querySelector('.body').scrollTop = 0; }
    else if (k === 'lead') { if (!s.party.includes(pick)) { if (s.party.length >= C.partyMax) return toast('팀이 가득 찼어요'); s.party.push(pick); } s.active = s.party.indexOf(pick); change(); }
    else if (k === 'join') { s.party.push(pick); change(); }
    else if (k === 'bench') { const id = active().id; s.party = s.party.filter((x) => x !== pick); s.active = Math.max(0, s.party.indexOf(id)); change(); }
    else if (k === 'free') { const m = SV.mon(pick); dialog(`<h2>${J(sp(m.sp).name, '을/를')} 보낼까요?</h2><p>자연으로 돌아가면 다시 데려올 수 없어요.</p>`, [['아니요', panel, 'go'], ['보내기', () => { s.mons = s.mons.filter((x) => x !== m); SV.write(); panel(); }]]); }
    else if (k === 'hatch') hatch(n);
    else if (k === 'forge') { if (SV.forge(p[1])) { panel(); toast('🔨 더 튼튼해졌어요!'); } } else if (k === 'brew') { SV.brew(); panel(); }
    else if (k === 'go') enter(n);
    else if (k === 'bs') { if (p[1] === 'close') $('sub').hidden = true; else sub(); }
    else if (k === 'b') act({ kind: p[1], i: +p[2] });
    else if (k === 'mv') toggle(p[1]);
  }
  function change() { SV.write(); W.setBuddy(active().sp, active().shiny); panel(); }
  function key(c) {
    if (mode === 'field') { if (c === 'KeyE' || c === 'Space') interact(); else if (c === 'KeyR') ride(); else if (c === 'KeyM' || c === 'Escape') click('menu'); }
    else if (mode === 'panel' && (c === 'Escape' || c === 'KeyM')) click('close');
    else if (mode === 'battle') { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c); if (i >= 0) act({ kind: 'move', i }); else if (c === 'Digit5') act({ kind: 'guard' }); }
  }
  function init(th) {
    thumb = th;
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { b.blur(); click(b.dataset.act); } });
    W.onBattle = (en, w) => fight(en, { wild: w });
    title();
  }
  return { init, key, fieldTick, map, get mode() { return mode; }, get battle() { return battle; }, get busy() { return busy; } };
})();
