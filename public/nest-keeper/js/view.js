// 전투 무대, 부화 무대, 연출(트윈/파티클/숫자)
window.NK = window.NK || {};

NK.anim = (function () {
  let list = [];
  return {
    speed: 1,
    run(sec, fn) { return new Promise((res) => list.push({ t: 0, sec, fn: fn || (() => {}), res })); },
    update(dt) {
      const now = list; list = [];
      const keep = now.filter((a) => { a.t += dt * NK.anim.speed; const k = Math.min(1, a.t / a.sec); a.fn(k); if (k >= 1) { a.res(); return false; } return true; });
      list = keep.concat(list);
    },
  };
})();

NK.View = (function () {
  const D = NK.data, M = NK.models, run = NK.anim.run;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x77806f, 0.66));
  const sun = new THREE.DirectionalLight(0xfff2dc, 0.48); sun.position.set(6, 14, 10); scene.add(sun);
  let grp = null, A = {}, time = 0, shake = 0, mode = 'stage', stageM = null, ride = false, bossFight = false;
  const parts = [], floats = document.getElementById('floats');
  const base = { player: [-1.9, 3.1], buddy: [0.5, 2.7], enemy: [1.2, -3.4] };

  function reset(area) {
    if (grp) { scene.remove(grp); grp.traverse((o) => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } }); }
    grp = new THREE.Group(); scene.add(grp); parts.length = 0; floats.innerHTML = '';
    scene.background = new THREE.Color(area.sky); scene.fog = new THREE.Fog(area.sky, 20, 58);
    const g = new THREE.CircleGeometry(50, 48), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: area.low })); m.rotation.x = -Math.PI / 2; m.userData.own = true; grp.add(m);
    const r = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshLambertMaterial({ color: area.high })); r.rotation.x = -Math.PI / 2; r.position.y = 0.02; r.userData.own = true; grp.add(r);
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 26) * Math.PI * 1.1 - 0.15, d = 13 + (i * 7 % 5) * 2.6, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1 + (i * 3 % 4) * 0.25;
      if (i % 4 === 0) M.add(grp, 'b', area.rock, [x, 0.6, z], [2 * s, 2.4 * s, 1.8 * s], [i, i * 2, 0]);
      else { M.add(grp, 'y', area.trunk, [x, 1 * s, z], [0.24, 2.4 * s, 0.24]); M.add(grp, area.tree === 'pine' ? 'c' : 's', area.leaf, [x, 2.8 * s, z], area.tree === 'cactus' ? 0.42 : area.tree === 'pine' ? [1.5 * s, 3 * s, 1.5 * s] : 1.35 * s); }
    }
  }

  // ---------- 전투 ----------
  function battle(area, b) {
    mode = 'battle'; ride = false; bossFight = b.S.boss; stageM = null; reset(area);
    A = { player: M.keeper(), buddy: M.monster(b.buddy().sp, 1.3, b.buddy().ref.shiny), enemy: M.monster(b.S.enemy.sp, b.S.boss ? 2.1 : 1.7, b.S.enemy.shiny) };
    A.player.scale = 1.35; A.player.root.scale.setScalar(1.35);
    Object.keys(A).forEach((k) => { grp.add(A[k].root); home(k); });
  }
  function home(k) {
    const m = A[k], p = base[k];
    m.root.position.set(p[0], 0, p[1]); m.root.rotation.set(0, k === 'enemy' ? 0 : Math.PI - p[0] * 0.12, 0); m.root.visible = true; m.root.scale.setScalar(m.scale); m.pose = '';
    if (m.sprite) { m.face = k === 'enemy' ? -1 : 1; m.view = k === 'enemy' ? 1 : -1; }
    if (ride && k !== 'enemy') { m.root.position.set(0, 0, 2.9); m.root.rotation.y = Math.PI; if (k === 'player') { A.buddy.root.position.set(0, 0, 2.9); A.buddy.face = 1; M.seatPos(A.buddy, camera, m.root.position); m.pose = 'ride'; m.shadow.visible = false; } }
    else m.shadow.visible = true;
  }
  function swapBuddy(sp, shiny) { grp.remove(A.buddy.root); A.buddy = M.monster(sp, 1.3, shiny); grp.add(A.buddy.root); home('buddy'); }
  const who = (w) => (w === 'pair' ? ['buddy', 'player'] : [w]);
  const mid = (w) => { const m = A[w === 'pair' ? 'buddy' : w], p = m.root.position.clone(); p.y += (m.human ? 0.9 : 1) * m.scale; return p; };

  function screen(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }
  function float(text, at, cls) {
    const e = document.createElement('div'), p = screen(at); e.className = 'fl ' + (cls || ''); e.textContent = text;
    e.style.left = Math.max(50, Math.min(innerWidth - 50, p[0])) + 'px'; e.style.top = Math.max(70, p[1]) + 'px'; floats.appendChild(e); setTimeout(() => e.remove(), 1100);
  }
  function burst(at, color, n, pow, up) {
    for (let i = 0; i < n; i++) {
      const m = M.add(grp, i % 3 ? 's' : 'k', color, [at.x, at.y, at.z], 0.08 + Math.random() * 0.13, null, true), a = Math.random() * 6.28, s = pow * (0.4 + Math.random());
      parts.push({ m, v: [Math.cos(a) * s, (up || 1) * s * (0.4 + Math.random()), Math.sin(a) * s], life: 0.5 + Math.random() * 0.5, s0: m.scale.x });
    }
  }
  const elc = (el) => (el ? new THREE.Color(D.elements[el].color).getHex() : 0xffffff);

  async function lunge(from, to, big) {
    const ms = who(from).map((k) => A[k].root), st = ms.map((r) => r.position.clone()), dir = mid(to).sub(mid(from)); dir.y = 0; const len = Math.max(0, dir.length() - (big ? 1.7 : 1.9)); dir.normalize();
    await run(0.13, (k) => ms.forEach((r, i) => r.position.copy(st[i]).addScaledVector(dir, -0.4 * k)));
    await run(0.17, (k) => ms.forEach((r, i) => { r.position.copy(st[i]).addScaledVector(dir, -0.4 + (len + 0.4) * k * k); r.position.y = st[i].y + Math.sin(k * Math.PI) * (big ? 1.5 : 0.7); }));
    return () => run(0.24, (k) => ms.forEach((r, i) => { r.position.copy(st[i]).addScaledVector(dir, len * (1 - k)); r.position.y = st[i].y + Math.sin(k * Math.PI) * 0.4; }));
  }
  async function recoil(to, big) {
    const ms = who(to).map((k) => A[k].root), z = ms.map((r) => r.position.z), s = to === 'enemy' ? -1 : 1;
    await run(0.3, (k) => ms.forEach((r, i) => { r.position.z = z[i] + Math.sin(k * Math.PI) * s * (big ? 0.9 : 0.4); r.rotation.z = Math.sin(k * 20) * 0.12 * (1 - k); }));
  }

  // 이벤트 하나를 화면으로 보여 줘요. ui: { sync(s), say(text), banner(text, cls), clash(e) }
  async function play(e, b, ui) {
    if (e.t === 'msg') { ui.say(e.text); await run(0.75); }
    else if (e.t === 'clash') { ui.clash(e); await run(0.75); }
    else if (e.t === 'hit') {
      const back = await lunge(e.from, e.to, e.big), at = mid(e.to);
      burst(at, elc(e.el), e.ult ? 60 : e.big ? 28 : 12, e.ult ? 8 : e.big ? 5 : 3); shake = Math.max(shake, e.ult ? 0.7 : e.big ? 0.35 : 0.13);
      float('-' + e.dmg, at, (e.to === 'enemy' ? 'foe' : 'us') + (e.big || e.combo ? ' big' : ''));
      if (e.eff > 1) float('약점이에요!', at.clone().add(new THREE.Vector3(0, 0.9, 0)), 'eff'); else if (e.eff < 1) float('효과가 적어요', at.clone().add(new THREE.Vector3(0, 0.9, 0)), 'eff low');
      ui.sync(e.s);
      await Promise.all([back(), recoil(e.to, e.big)]);
      if (e.s.ehp <= 0 || e.to !== 'enemy') Object.keys(A).forEach((k) => home(k));
    } else if (e.t === 'skill') { ui.banner(e.name, e.el); burst(mid('buddy'), elc(e.el), 16, 2.5, 2); await run(0.65); }
    else if (e.t === 'heal') { ['player', 'buddy'].forEach((w) => burst(mid(w), 0x7dff9a, 14, 1.6, 2.5)); ui.sync(e.s); await run(0.55); }
    else if (e.t === 'buff') { ['player', 'buddy'].forEach((w) => burst(mid(w), 0xffb84d, 14, 1.6, 2.5)); await run(0.4); }
    else if (e.t === 'guard') { ui.say('방어 자세를 취했어요!'); ['player', 'buddy'].forEach((w) => burst(mid(w), 0x9fd0ff, 10, 1.5)); await run(0.4); }
    else if (e.t === 'stun') { burst(mid('enemy'), 0xffef6b, 18, 2, 2); await run(0.3); }
    else if (e.t === 'charge') { burst(mid('enemy'), 0xff5f57, 24, 2.5, 2); shake = 0.2; await run(0.3); }
    else if (e.t === 'special') { ui.banner('큰 공격!', e.el); burst(mid('enemy'), elc(e.el), 34, 4, 2); shake = 0.4; await run(0.6); }
    else if (e.t === 'rage') { burst(mid('enemy'), 0xff3d3d, 30, 4, 2); shake = 0.3; await run(0.3); }
    else if (e.t === 'mount') { ride = true; home('player'); home('buddy'); burst(mid('buddy'), 0xffe07a, 40, 4, 2); ui.sync(e.s); ui.banner('함께 가자!', b.buddy().el); await run(0.8); }
    else if (e.t === 'dismount') { ride = false; home('player'); home('buddy'); ui.sync(e.s); await run(0.25); }
    else if (e.t === 'swap') { swapBuddy(b.buddy().sp, b.buddy().ref.shiny); burst(mid('buddy'), 0xffffff, 20, 2.5); ui.sync(e.s); await run(0.3); }
    else if (e.t === 'ult') {
      ui.banner('필살기! ' + e.name, e.el, true);
      const r = A.buddy.root, p = A.player.root, py = p.position.y;
      await run(1.1, (k) => { r.position.y = Math.sin(k * Math.PI) * 2.2; p.position.y = py + r.position.y; r.rotation.y = p.rotation.y = Math.PI + k * k * Math.PI * 4; if (Math.random() < 0.5) burst(mid('buddy'), elc(e.el), 3, 3); });
      r.position.y = 0; p.position.y = py; r.rotation.y = p.rotation.y = Math.PI;
    } else if (e.t === 'down') { const k0 = who(e.who)[0], r = A[k0].root; await run(0.45, (k) => { r.rotation.z = k * 1.4; }); await run(0.3); ui.sync(e.s); home(k0); }
    else if (e.t === 'win') { const r = A.enemy.root; burst(mid('enemy'), 0xffffff, 24, 3); await run(0.8, (k) => { r.rotation.z = k * 1.45; r.position.y = -0.2 * k; }); float('Zzz', mid('enemy'), 'eff'); await run(0.6); }
    else if (e.t === 'lose') await run(0.6);
    ui.sync(e.s);
  }

  // ---------- 무대 (타이틀, 알 고르기, 부화) ----------
  function stage(area) { mode = 'stage'; A = {}; ride = false; stageM = null; reset(area || D.areas[0]); }
  function show(m) { if (stageM) grp.remove(stageM.root); stageM = m; if (m) grp.add(m.root); }
  function title(sps) {
    stage();
    const list = [M.keeper()].concat(sps.map((s) => M.monster(s, 1.25))), xs = [0, -2, 2, -4.5, 4.5];
    list.forEach((m, i) => { m.root.position.set(xs[i], 0, i ? -0.4 - (i > 2 ? 1.1 : 0) : 0.8); m.root.rotation.y = -xs[i] * 0.09; grp.add(m.root); A['t' + i] = m; }); mode = 'title';
  }
  async function hatch(sp, star, shiny) {
    show(M.egg(sp, star)); const e = stageM.egg, c = elc(D.species[sp].els[0]);
    for (let n = 0; n < 3; n++) { await run(0.45, (k) => { e.rotation.z = Math.sin(k * 25) * 0.22 * (1 - k); }); burst(new THREE.Vector3(0, 1.2, 0), 0xfff4dc, 6 + n * 5, 1.5); await run(0.25); }
    shake = 0.3; burst(new THREE.Vector3(0, 1, 0), c, 45, 4, 2); show(M.monster(sp, 1.2, shiny)); if (shiny) burst(new THREE.Vector3(0, 1.4, 0), 0xfff27a, 60, 5, 2);
    const r = stageM.root, s = stageM.scale; await run(0.5, (k) => r.scale.setScalar(s * (0.2 + 0.8 * k + Math.sin(k * Math.PI) * 0.25)));
  }

  function update(dt) {
    time += dt; shake = Math.max(0, shake - dt * 1.4);
    for (const k in A) M.animate(A[k], time, 0, A[k].pose);
    if (stageM) { if (!stageM.egg) M.animate(stageM, time, 0); if (!stageM.sprite) stageM.root.rotation.y = Math.sin(time * 0.7) * 0.6; }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; p.v[1] -= 7 * dt; p.m.position.x += p.v[0] * dt; p.m.position.y = Math.max(0.05, p.m.position.y + p.v[1] * dt); p.m.position.z += p.v[2] * dt; p.m.scale.setScalar(p.s0 * Math.max(0.01, Math.min(1, p.life * 2.5)));
      if (p.life <= 0) { grp.remove(p.m); parts.splice(i, 1); }
    }
    const tall = Math.max(1, 1.05 / camera.aspect), sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    if (mode === 'battle') { const far = bossFight ? 1.8 : 0; camera.position.set(Math.sin(time * 0.25) * 0.7 + 1.3 + sx, 4.4 + tall * 0.6 + sy, 7.6 + tall * 4 + far); camera.lookAt(0.1, (camera.aspect < 0.8 ? -0.4 : 0.6) + far * 0.3, -0.3); }
    else if (mode === 'title') { camera.position.set(Math.sin(time * 0.3) * 0.6, 2.3, 6 + tall * 4); camera.lookAt(0, camera.aspect < 0.8 ? 0.6 : 0.8, 0); }
    else { camera.position.set(sx, 2.2 + sy, 5.6 + tall * 1.4); camera.lookAt(0, camera.aspect < 0.8 ? 0.4 : 0.55, 0); }
  }
  return { scene, camera, battle, play, stage, show, title, hatch, update };
})();
