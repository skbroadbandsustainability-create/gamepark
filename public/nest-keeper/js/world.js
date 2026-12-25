// 필드: 지형, 나무, 둥지, 상자, 야생 몬스터, 주인공 이동
window.NK = window.NK || {};

NK.World = (function () {
  const D = NK.data, C = D.config, M = NK.models;
  const LIM = 57, WATER = -0.2;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 160);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x77806f, 0.66), sun = new THREE.DirectionalLight(0xfff2dc, 0.48);
  sun.position.set(20, 40, 25); scene.add(hemi, sun);

  let area = null, idx = 0, grp = null, ponds = [], flats = [], cols = [], objs = [], wild = [], liquid = null, seed = 1, time = 0, grace = 0;
  const me = { x: 0, z: 44, yaw: Math.PI, speed: 0, riding: false, model: null, buddy: null, bx: 1.5, bz: 45, byaw: Math.PI };
  const cam = { yaw: 0, pitch: 0.42, dist: 9.5 };
  let onBattle = () => {}, hint = '';

  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

  function height(x, z) {
    const s = idx * 3.7 + 1;
    let n = 2.3 + Math.sin(x * 0.07 + s) * Math.cos(z * 0.06 + s * 2) * 1.5 + Math.sin(x * 0.15 + z * 0.11 + s) * 0.55;
    if (idx === 2 || idx === 4) n += Math.max(0, Math.sin(x * 0.045 + s * 1.3) * Math.sin(z * 0.05 - s)) * 3;
    for (const f of flats) { const k = 1 - smooth(f.r, f.r * 2, dist(x, z, f.x, f.z)); n += (1.3 - n) * k; }
    for (const p of ponds) {
      const d = dist(x, z, p.x, p.z);
      n += (-2 - n) * (1 - smooth(p.r - 3, p.r + 2, d));
      if (p.isle) n += (0.9 - n) * (1 - smooth(2.4, 5, d));
    }
    const m = Math.max(Math.abs(x), Math.abs(z));
    if (m > 54) n += Math.pow(m - 54, 1.5) * 0.45;
    return n;
  }
  const has = (els, e) => !!els && els.includes(e);
  const isLiquid = (x, z) => height(x, z) < -0.35;
  const ground = (x, z) => Math.max(height(x, z), WATER - 0.35);

  function instanced(g, color, list, glow) {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(M.geo[g], new THREE.MeshLambertMaterial({ color, emissive: glow ? color : 0, emissiveIntensity: 0.3, flatShading: true }), list.length), o = new THREE.Object3D();
    list.forEach((e, i) => { o.position.set(e[0], e[1], e[2]); o.scale.set(e[3], e[4], e[5]); o.rotation.set(e[6] || 0, e[7] || 0, e[8] || 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.frustumCulled = false; im.userData.own = true;
    grp.add(im);
  }

  function clear() {
    if (!grp) return;
    grp.traverse((o) => { if (o.userData.own) { if (!Object.values(M.geo).includes(o.geometry)) o.geometry.dispose(); o.material.dispose(); if (o.dispose) o.dispose(); } });
    scene.remove(grp);
  }

  function build(i) {
    clear();
    idx = i; area = D.areas[i]; seed = 1000 + i * 777; grp = new THREE.Group(); scene.add(grp);
    objs = []; cols = []; wild = []; time = 0; grace = 2;
    ponds = [{ x: -27, z: 4, r: 14, isle: true }];
    if (i === 1) ponds.push({ x: 26, z: -14, r: 15, isle: false });
    else if (i === 2) ponds.push({ x: 30, z: 18, r: 9, isle: false });
    flats = [{ x: 0, z: 44, r: 8 }, { x: 0, z: -43, r: 10 }];
    scene.background = new THREE.Color(area.sky); scene.fog = new THREE.Fog(area.sky, 38, 105);

    // 땅
    const g = new THREE.PlaneGeometry(140, 140, 100, 100); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, colr = new Float32Array(p.count * 3), lo = new THREE.Color(area.low), hi = new THREE.Color(area.high), rk = new THREE.Color(area.rock), sandC = new THREE.Color(area.high).lerp(new THREE.Color(0xffe8b8), 0.6), c = new THREE.Color();
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), h = height(x, z); p.setY(k, h);
      c.copy(lo).lerp(hi, smooth(0.4, 3.4, h));
      const path = Math.abs(x - Math.sin(z * 0.09) * 5 * (1 - smooth(30, 42, Math.abs(z)))); if (path < 2.2 && h > 0.2) c.lerp(sandC, 0.55);
      if (h < 0.3) c.lerp(sandC, 0.7);
      if (h > 5) c.lerp(rk, smooth(5, 8, h));
      c.offsetHSL(0, 0, (rand() - 0.5) * 0.035);
      colr[k * 3] = c.r; colr[k * 3 + 1] = c.g; colr[k * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.computeVertexNormals();
    const land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); land.userData.own = true; grp.add(land);
    liquid = new THREE.Mesh(new THREE.PlaneGeometry(118, 118), new THREE.MeshLambertMaterial({ color: area.liquid.color, emissive: area.liquid.color, emissiveIntensity: i === 2 ? 0.6 : 0.18, transparent: true, opacity: i === 2 || i === 3 ? 0.96 : 0.78 }));
    liquid.rotation.x = -Math.PI / 2; liquid.position.y = WATER; liquid.userData.own = true; grp.add(liquid);

    place();
    scatter();
    for (let k = 0; k < C.wildCount; k++) spawnWild();
    if (me.model) { scene.add(me.model.root); }
  }

  function freeSpot(minD, tries) {
    for (let k = 0; k < (tries || 80); k++) {
      const x = (rand() - 0.5) * 104, z = (rand() - 0.5) * 104;
      if (height(x, z) < 0.35 || height(x, z) > 5.5) continue;
      if (dist(x, z, 0, 44) < 11 || dist(x, z, 0, -43) < 14) continue;
      if (objs.some((o) => dist(x, z, o.x, o.z) < (minD || 5)) || cols.some((o) => dist(x, z, o.x, o.z) < o.r + 1)) continue;
      return { x, z };
    }
    return { x: 6 + rand() * 6, z: 26 + rand() * 4 };
  }
  function obj(kind, x, z, make, extra) {
    const root = new THREE.Group(); root.position.set(x, height(x, z), z); make((...a) => M.add(root, ...a), root);
    grp.add(root);
    const o = Object.assign({ kind, x, z, root, off: 0, r: 2.6 }, extra); objs.push(o);
    return o;
  }
  const hex = (el) => new THREE.Color(D.elements[el].color).getHex();

  function place() {
    const S = NK.save.S;
    obj('camp', 0, 46, (a) => {
      a('k', 0xffe3b0, [-2.6, 1.3, 1.5], [2.1, 2.6, 2.1], [0, 0.78, 0]); a('k', 0xe8745a, [-2.6, 2.1, 1.5], [1.4, 1.1, 1.4], [0, 0.78, 0]); a('b', 0x5a4038, [-2, 0.6, 0.4], [0.7, 1.1, 0.5], [0, 0.4, 0]);
      for (let k = 0; k < 7; k++) a('s', 0x9aa0a6, [Math.cos(k * 0.9) * 0.6, 0.1, Math.sin(k * 0.9) * 0.6], 0.2);
      a('c', 0xff8a3d, [0, 0.55, 0], [0.32, 1, 0.32], null, true); a('c', 0xffd23d, [0, 0.45, 0.05], [0.2, 0.7, 0.24], null, true);
      a('s', 0xc9a05c, [2.6, 0.3, 1], [1.2, 0.4, 1.2]); a('s', 0x8a6a3c, [2.6, 0.5, 1], [0.95, 0.26, 0.95]); a('s', 0xfff4dc, [2.4, 0.85, 1.1], [0.3, 0.4, 0.3]); a('s', 0xbfe3ff, [2.95, 0.8, 0.9], [0.27, 0.36, 0.27]);
    }, { r: 4.5 });
    cols.push({ x: -2.6, z: 47.5, r: 1.7 }, { x: 2.6, z: 47, r: 1.2 });
    // 보스 자리: 돌기둥 원과 별종 조각
    obj('boss', 0, -43, (a, root) => {
      for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2 + 0.39; a('b', area.rock, [Math.cos(t) * 7.5, 1.1, Math.sin(t) * 7.5], [1, 2.6 + (k % 3) * 0.7, 1], [0, t, 0.06]); a('s', hex(area.el), [Math.cos(t) * 7.5, 2.9 + (k % 3) * 0.35, Math.sin(t) * 7.5], 0.3, null, true); cols.push({ x: Math.cos(t) * 7.5, z: -43 + Math.sin(t) * 7.5, r: 0.9 }); }
      const m = M.monster(area.boss, 2.3); root.add(m.root); root.userData.m = m;
    }, { r: 5 });
    objs[1].model = objs[1].root.userData.m;
    obj('gate', 0, -54, (a) => {
      const on = S.cleared[idx] > 0, col = idx < 4 ? hex(D.areas[idx + 1].el) : 0xffd23d;
      a('b', area.rock, [-2, 1.6, 0], [0.9, 3.4, 0.9]); a('b', area.rock, [2, 1.6, 0], [0.9, 3.4, 0.9]); a('b', area.rock, [0, 3.5, 0], [5.4, 0.8, 1.1]);
      a('d', on ? col : 0x555a66, [0, 1.6, 0], [1.6, 1.7, 1], null, on);
    }, { r: 3.2 });
    cols.push({ x: -2, z: -54, r: 0.8 }, { x: 2, z: -54, r: 0.8 });

    // 상자: 섬(건너기), 봉인(같은 속성 동료), 보통
    chest('isle', -27, 4);
    let s = freeSpot(12); chest('lock', s.x, s.z);
    s = freeSpot(12); chest('open', s.x, s.z);
    for (let k = 0; k < 3; k++) { s = freeSpot(16); nest(s.x, s.z); }
    for (let k = 0; k < 5; k++) {
      s = freeSpot(7);
      obj('herb', s.x, s.z, (a) => { for (let j = 0; j < 5; j++) { const t = j * 1.26; a('s', 0x57b04f, [Math.cos(t) * 0.35, 0.3, Math.sin(t) * 0.35], [0.3, 0.32, 0.3]); a('s', 0xff9ec2, [Math.cos(t) * 0.42, 0.62, Math.sin(t) * 0.42], 0.12, null, true); } });
      s = freeSpot(7);
      obj('ore', s.x, s.z, (a) => { a('b', 0x7f858f, [0, 0.35, 0], [1.1, 0.8, 0.9], [0.2, 0.5, 0.1]); [[0.2, 0.8, 0.1], [-0.25, 0.7, 0.2], [0, 0.6, -0.3]].forEach((q, j) => a('k', 0x7fe3ff, q, [0.16, 0.6, 0.16], [j * 0.3 - 0.3, 0, 0.3 - j * 0.3], true)); });
    }
  }
  function chest(type, x, z) {
    const key = idx + type, el = type === 'lock' ? area.lock : null, open = !!NK.save.S.chests[key];
    const o = obj('chest', x, z, (a) => {
      a('b', 0xa8693a, [0, 0.35, 0], [1.2, 0.7, 0.8]); a('b', 0xffd23d, [0, 0.4, 0.42], [0.22, 0.28, 0.06]); a('b', 0xffd23d, [-0.45, 0.36, 0], [0.12, 0.74, 0.84]); a('b', 0xffd23d, [0.45, 0.36, 0], [0.12, 0.74, 0.84]);
      const lid = a('b', 0xc07c48, [0, open ? 1 : 0.8, open ? -0.45 : 0], [1.26, 0.24, 0.86], open ? [-1.2, 0, 0] : null); lid.name = 'lid';
      if (el && !open) { const r = a('t', hex(el), [0, 0.5, 0], [1.1, 1.1, 0.5], [1.57, 0, 0], true); r.name = 'seal'; }
    }, { type, key, el, open });
    return o;
  }
  function openChest(o) {
    o.open = true;
    const lid = o.root.getObjectByName('lid'), seal = o.root.getObjectByName('seal');
    lid.position.set(0, 1, -0.45); lid.rotation.x = -1.2; if (seal) o.root.remove(seal);
  }
  function nest(x, z) {
    obj('nest', x, z, (a) => {
      for (let k = 0; k < 11; k++) { const t = k / 11 * Math.PI * 2; a('s', k % 2 ? 0x9a7440 : 0xb98d52, [Math.cos(t) * 1.25, 0.25, Math.sin(t) * 1.25], [0.5, 0.32, 0.36], [0, -t, 0]); }
      a('d', 0x7a5a32, [0, 0.12, 0], 1.2, [-1.57, 0, 0]);
      [[0, 0.1], [0.45, -0.25], [-0.45, -0.2]].forEach((q, j) => a('s', [0xfff4dc, 0xffd9e4, 0xd6ecff][j], [q[0], 0.55, q[1]], [0.32, 0.43, 0.32]));
      a('y', 0xfff3a8, [0, 5, 0], [0.12, 9, 0.12], null, true);
    });
  }

  function scatter() {
    const trunk = [], leaf = [], leaf2 = [], rocks = [], tuft = [], flower = [], n = idx === 3 ? 60 : 125;
    for (let k = 0; k < n; k++) {
      const x = (rand() - 0.5) * 122, z = (rand() - 0.5) * 122, h = height(x, z);
      if (h < 0.5 || Math.abs(x - Math.sin(z * 0.09) * 5) < 3.5 || dist(x, z, 0, 44) < 9 || dist(x, z, 0, -43) < 13 || objs.some((o) => dist(x, z, o.x, o.z) < 3.6)) continue;
      const s = 0.8 + rand() * 0.6, r = rand() * 6;
      cols.push({ x, z, r: 0.55 * s });
      if (area.tree === 'round') { trunk.push([x, h + 0.9 * s, z, 0.2 * s, 2 * s, 0.2 * s]); leaf.push([x, h + 2.6 * s, z, 1.25 * s, 1.15 * s, 1.25 * s, 0, r]); leaf2.push([x + 0.5 * s, h + 3.3 * s, z, 0.8 * s, 0.75 * s, 0.8 * s, 0, r]); }
      else if (area.tree === 'pine') { trunk.push([x, h + 0.5 * s, z, 0.18 * s, 1.4 * s, 0.18 * s]); leaf.push([x, h + 1.9 * s, z, 1.2 * s, 2 * s, 1.2 * s, 0, r]); leaf2.push([x, h + 3.1 * s, z, 0.85 * s, 1.7 * s, 0.85 * s, 0, r]); }
      else if (area.tree === 'dead') { trunk.push([x, h + 1.3 * s, z, 0.17 * s, 3 * s, 0.17 * s], [x + 0.35 * s, h + 2.2 * s, z, 0.09 * s, 1.3 * s, 0.09 * s, 0, 0, -0.8]); leaf.push([x + 0.8 * s, h + 2.8 * s, z, 0.5 * s, 0.3 * s, 0.5 * s]); leaf2.push([x, h + 2.9 * s, z, 0.7 * s, 0.4 * s, 0.7 * s]); }
      else { trunk.push([x, h + 1.1 * s, z, 0.32 * s, 2.4 * s, 0.32 * s], [x + 0.55 * s, h + 1.4 * s, z, 0.17 * s, 0.9 * s, 0.17 * s], [x + 0.3 * s, h + 1.05 * s, z, 0.15 * s, 0.6 * s, 0.15 * s, 0, 0, 1.57]); leaf2.push([x, h + 2.4 * s, z, 0.18, 0.18, 0.18]); }
    }
    for (let k = 0; k < 70; k++) {
      const x = (rand() - 0.5) * 124, z = (rand() - 0.5) * 124, h = height(x, z), s = 0.3 + rand() * (idx === 2 || idx === 4 ? 1.5 : 0.8);
      if (h < -0.1 || Math.abs(x) < 5 || objs.some((o) => dist(x, z, o.x, o.z) < 4 + s)) continue;
      rocks.push([x, h + s * 0.3, z, s * 1.4, s * 1.2, s * 1.3, rand() * 3, rand() * 3, 0]); if (s > 0.6) cols.push({ x, z, r: s * 0.8 });
    }
    for (let k = 0; k < 420; k++) {
      const x = (rand() - 0.5) * 114, z = (rand() - 0.5) * 114, h = height(x, z); if (h < 0.4) continue;
      if (k % 4) tuft.push([x, h + 0.14, z, 0.1, 0.4, 0.1, 0.2, rand() * 6, 0.2]); else flower.push([x, h + 0.2, z, 0.12, 0.1, 0.12]);
    }
    const cone = area.tree === 'pine' ? 'c' : 's';
    instanced('y', area.trunk, trunk); instanced(cone, area.leaf, leaf); instanced(cone, area.tree === 'cactus' ? 0xff8fb0 : new THREE.Color(area.leaf).offsetHSL(0.015, 0, 0.07).getHex(), leaf2);
    instanced('b', area.rock, rocks); instanced('c', new THREE.Color(area.low).offsetHSL(0, 0.02, -0.08).getHex(), tuft);
    instanced('s', [0xffffff, 0xbfe3ff, 0xffa04a, 0xfff0b8, 0xfff27a][idx], flower, true);
  }

  // ---------- 야생 몬스터 ----------
  function spawnWild(far) {
    let s = null;
    for (let k = 0; k < 20; k++) {
      const x = (Math.random() - 0.5) * 96, z = (Math.random() - 0.5) * 100;
      if (height(x, z) > 0.4 && height(x, z) < 5 && dist(x, z, 0, 44) > 14 && dist(x, z, 0, -43) > 13 && dist(x, z, me.x, me.z) > (far ? 25 : 14)) { s = { x, z }; break; }
    }
    if (!s) return;
    const sp = area.wild[Math.random() * area.wild.length | 0], lv = area.lv[0] + (Math.random() * (area.lv[1] - area.lv[0] + 1) | 0);
    // 앞쪽(캠프 근처)일수록 레벨이 낮아요
    const near = Math.max(0, Math.min(1, (44 - s.z) / 80)), level = Math.round(area.lv[0] + (lv - area.lv[0]) * (0.25 + near * 0.75));
    const shiny = Math.random() < D.shiny.wild, m = M.monster(sp, 1.2, shiny); if (shiny) for (let k = 0; k < 6; k++) { const a = k * 1.05; M.add(m.root, 'k', 0xfff6b0, [Math.cos(a) * 0.95, 0.5 + (k % 3) * 0.45, Math.sin(a) * 0.95], [0.06, 0.2, 0.06], null, true); }
    grp.add(m.root); m.root.position.set(s.x, ground(s.x, s.z), s.z);
    wild.push({ sp, level, shiny, m, x: s.x, z: s.z, yaw: Math.random() * 6, wait: Math.random() * 3, go: 0, speed: 0, chase: 0 });
  }
  function removeWild(w) { const k = wild.indexOf(w); if (k >= 0) { wild.splice(k, 1); grp.remove(w.m.root); respawn.push(C.wildRespawn); } }
  let respawn = [];

  function blocked(x, z, el, rad) {
    if (Math.abs(x) > LIM || Math.abs(z) > LIM) return 'edge';
    if (isLiquid(x, z) && !has(el, area.liquid.el)) return 'liquid';
    for (const c of cols) if (dist(x, z, c.x, c.z) < c.r + (rad || 0.35)) return 'solid';
    return '';
  }
  function step(o, dx, dz, el, rad) {
    let why = blocked(o.x + dx, o.z + dz, el, rad);
    if (!why) { o.x += dx; o.z += dz; return ''; }
    if (!blocked(o.x + dx, o.z, el, rad)) o.x += dx; else if (!blocked(o.x, o.z + dz, el, rad)) o.z += dz;
    return why;
  }
  const turn = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };

  function setBuddy(sp, shiny) {
    if (me.buddy) scene.remove(me.buddy.root);
    me.buddy = sp ? M.monster(sp, D.species[sp].boss ? 1.35 : 1.3, shiny) : null;
    me.sp = sp; me.els = sp ? D.species[sp].els : null;
    if (me.buddy) scene.add(me.buddy.root);
    if (isLiquid(me.x, me.z) && !has(me.els, area.liquid.el)) toCamp();
    if (!me.model) { me.model = M.keeper(); scene.add(me.model.root); }
  }
  function toCamp() { me.x = 0; me.z = 40; me.yaw = Math.PI; me.bx = 1.6; me.bz = 41; cam.yaw = 0; me.riding = false; grace = 2.5; }
  function ride(on) {
    if (!me.buddy) return '';
    if (!on && isLiquid(me.x, me.z)) return area.liquid.name + ' 위에서는 내릴 수 없어요';
    me.riding = on;
    if (!on) { me.bx = me.x + 1; me.bz = me.z + 0.5; if (blocked(me.bx, me.bz)) { me.bx = me.x; me.bz = me.z; } }
    return '';
  }

  function update(dt, input) {
    time += dt; grace = Math.max(0, grace - dt); hint = '';
    cam.yaw -= input.lookX; cam.pitch = Math.max(0.12, Math.min(1.1, cam.pitch + input.lookY));
    // 주인공
    const mag = Math.min(1, Math.hypot(input.x, input.y)), max = me.riding ? C.rideSpeed : C.walkSpeed;
    me.speed += (mag * max - me.speed) * Math.min(1, dt * 9);
    if (mag > 0.08) {
      const a = Math.atan2(input.x, input.y) + cam.yaw + Math.PI;
      me.yaw = turn(me.yaw, a, dt * 11);
      const why = step(me, Math.sin(me.yaw) * me.speed * dt, Math.cos(me.yaw) * me.speed * dt, me.riding ? me.els : null, me.riding ? 0.6 : 0.35);
      if (why === 'liquid') hint = D.elements[area.liquid.el].icon + ' ' + D.elements[area.liquid.el].name + ' 속성 동료를 타면 ' + NK.josa(area.liquid.name, '을/를') + ' 건널 수 있어요';
    } else me.speed *= 0.8;
    const y = ground(me.x, me.z), t = time;
    if (me.buddy) {
      const b = me.buddy;
      if (me.riding) {
        me.bx = me.x; me.bz = me.z; me.byaw = me.yaw;
        b.root.position.set(me.x, y, me.z); b.root.rotation.y = me.yaw; M.animate(b, t, me.speed * 0.8);
        M.seatPos(b, camera, me.model.root.position);
        M.animate(me.model, t, 0, 'ride');
      } else {
        // 주인공을 가리지 않게 화면 오른쪽 옆에서 따라와요
        const gx = me.x + Math.cos(cam.yaw) * 2.2, gz = me.z - Math.sin(cam.yaw) * 2.2, d = dist(me.bx, me.bz, gx, gz); let sp = 0;
        if (d > 14) { me.bx = me.x; me.bz = me.z; } else if (d > 0.7) {
          sp = Math.min(C.walkSpeed * 1.2, d * 4); me.byaw = turn(me.byaw, Math.atan2(gx - me.bx, gz - me.bz), dt * 9);
          const o = { x: me.bx, z: me.bz }; step(o, Math.sin(me.byaw) * sp * dt, Math.cos(me.byaw) * sp * dt, me.els, 0.2); me.bx = o.x; me.bz = o.z;
        }
        b.root.position.set(me.bx, ground(me.bx, me.bz), me.bz); b.root.rotation.y = me.byaw; M.animate(b, t, sp);
      }
    }
    if (!me.riding || !me.buddy) { me.model.root.position.set(me.x, y, me.z); M.animate(me.model, t, me.speed); }
    me.model.root.rotation.y = me.yaw; me.model.shadow.visible = !me.riding;

    // 야생 몬스터
    for (const w of wild.slice()) {
      const d = dist(w.x, w.z, me.x, me.z), S = D.species[w.sp];
      let sp = 0;
      if (S.bold && grace <= 0 && d < 9 && w.chase < 5) { w.chase += dt; sp = 5.4; w.yaw = turn(w.yaw, Math.atan2(me.x - w.x, me.z - w.z), dt * 5); }
      else {
        if (d > 14) w.chase = 0;
        if (w.go > 0) { w.go -= dt; sp = 1.7; } else if ((w.wait -= dt) <= 0) { w.wait = 1.5 + Math.random() * 3; w.go = 1 + Math.random() * 2; w.yaw = Math.random() * 6.28; }
      }
      if (sp) { const nx = Math.sin(w.yaw) * sp * dt, nz = Math.cos(w.yaw) * sp * dt; if (dist(w.x + nx, w.z + nz, 0, 44) < 11 || step(w, nx, nz, null, 0.5)) { w.yaw += 2 * dt * 10; } }
      w.m.root.visible = d < 70;
      w.m.root.position.set(w.x, ground(w.x, w.z), w.z); w.m.root.rotation.y = w.yaw; if (d < 60) M.animate(w.m, t, sp);
      if (d < (me.riding ? 2 : 1.7) && grace <= 0) { onBattle({ sp: w.sp, level: w.level, shiny: w.shiny }, w); return; }
    }
    respawn = respawn.map((r) => r - dt); while (respawn.length && respawn[0] <= 0) { respawn.shift(); spawnWild(true); }
    for (const o of objs) {
      if (o.off > 0 && (o.off -= dt) <= 0) o.root.visible = true;
      if (o.model) { M.animate(o.model, t * 0.6, 0); o.model.root.rotation.y = Math.atan2(me.x - o.x, me.z - o.z); }
    }
    liquid.position.y = WATER + Math.sin(t * 1.3) * 0.05;

    // 카메라
    const portrait = camera.aspect < 0.8, R = cam.dist * (me.riding ? 1.2 : 1) * (portrait ? 1.2 : 1), ty = y + (me.riding ? 2.6 : 1.7);
    const cx = me.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * R, cz = me.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * R;
    camera.position.set(cx, Math.max(ty + Math.sin(cam.pitch) * R, height(cx, cz) + 0.8), cz); camera.lookAt(me.x, ty, me.z);
  }

  function nearby() {
    let best = null, bd = 99;
    for (const o of objs) { if (o.off > 0 || (o.kind === 'chest' && o.open)) continue; const d = dist(me.x, me.z, o.x, o.z); if (d < o.r && d < bd) { bd = d; best = o; } }
    return best;
  }
  function hide(o, sec) { o.off = sec; o.root.visible = false; }

  return {
    scene, camera, me, cam, build, update, nearby, hide, ride, setBuddy, toCamp, removeWild, openChest, isLiquid, height,
    set onBattle(f) { onBattle = f; }, setGrace(s) { grace = s; },
    get objs() { return objs; }, get wild() { return wild; }, get area() { return area; }, get index() { return idx; }, get hint() { return hint; }, get ponds() { return ponds; },
  };
})();
