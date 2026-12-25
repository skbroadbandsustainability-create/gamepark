// 모델: 몬스터는 그림(sprites.js)을 세워서, 주인공과 알은 둥근 3D 도형을 조합해서 만들어요
window.NK = window.NK || {};

NK.models = (function () {
  const geo = {
    s: new THREE.SphereGeometry(1, 20, 14), c: new THREE.ConeGeometry(1, 1, 10), y: new THREE.CylinderGeometry(1, 1, 1, 10),
    b: new THREE.BoxGeometry(1, 1, 1), t: new THREE.TorusGeometry(1, 0.28, 8, 16), k: new THREE.ConeGeometry(1, 1, 4), d: new THREE.CircleGeometry(1, 20),
  };
  const mats = {};
  function mat(c, glow) {
    const k = c + (glow ? 'g' : '');
    return mats[k] || (mats[k] = new THREE.MeshLambertMaterial(glow ? { color: c, emissive: c, emissiveIntensity: 0.55 } : { color: c }));
  }
  // 도형 하나 추가: add(부모, 모양, 색, [위치], [크기], [회전], 빛나기)
  function add(p, g, c, pos, sc, rot, glow) {
    const m = new THREE.Mesh(geo[g], mat(c, glow));
    m.position.set(pos[0], pos[1], pos[2]);
    if (typeof sc === 'number') m.scale.setScalar(sc); else m.scale.set(sc[0], sc[1], sc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    p.add(m);
    return m;
  }
  const both = (f) => { f(-1); f(1); };
  function group(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
  function eyes(h, x, y, z, r, c) {
    const n0 = h.children.length;
    both((s) => {
      add(h, 's', 0xffffff, [s * x, y, z], r * 1.15);
      add(h, 's', c || 0x26222e, [s * x * 1.02, y, z + r * 0.42], r * 0.85);
      add(h, 's', 0xffffff, [s * x * 1.02 - r * 0.22, y + r * 0.35, z + r * 1.1], r * 0.26);
    });
    h.children.slice(n0).forEach((m) => { m.userData.keep = true; });   // 눈은 이로치여도 그대로
  }
  const cheeks = (h, x, y, z, c) => both((s) => add(h, 's', c || 0xff9d9d, [s * x, y, z], [0.09, 0.06, 0.05]));
  function shadow(root, r) {
    const m = new THREE.Mesh(geo.d, mats.shadow || (mats.shadow = new THREE.MeshBasicMaterial({ color: 0x101830, transparent: true, opacity: 0.25, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.scale.setScalar(r);
    root.add(m);
    return m;
  }
  // ---------- 몬스터: 그림을 종이 인형처럼 세워서 항상 카메라를 보게 해요 ----------
  const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0, 0.5, 0);
  const pics = {}, loader = new THREE.TextureLoader();
  function pic(sp, shiny, back) {
    const key = (back ? 'b' : '') + (shiny ? 's' : '') || 'n', k = sp + ':' + key; if (pics[k]) return pics[k];
    const tex = loader.load(NK.sprites[sp][key]); tex.anisotropy = 4;
    return (pics[k] = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide }));
  }
  const right = new THREE.Vector3(), at = new THREE.Vector3(), sz = new THREE.Vector3(), qy = new THREE.Quaternion(), qz = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  // 그림은 원래 왼쪽을 봐요. 오른쪽으로 갈 때는 뒤집어요. m.face: 1 오른쪽, -1 왼쪽으로 고정
  function faceTo(m, camera) {
    right.setFromMatrixColumn(camera.matrixWorld, 0); const y = m.root.rotation.y, d = Math.sin(y) * right.x + Math.cos(y) * right.z;
    if (m.face) m.flip = m.face > 0; else if (Math.abs(d) > 0.15) m.flip = d > 0;
    // 카메라에서 멀어지는 쪽을 보면 뒷모습. m.view: 1 앞, -1 뒤로 고정
    const e = camera.matrixWorld.elements, f = Math.sin(y) * e[8] + Math.cos(y) * e[10];
    if (m.view) m.back = m.view < 0; else if (Math.abs(f) > 0.15) m.back = f < 0;
    return right;
  }
  function monster(sp, scale, shiny) {
    const S = NK.sprites[sp], k = 1.75 / Math.sqrt(S.w * S.h), kb = 1.75 / Math.sqrt(S.bw * S.bh), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const m = { root, body, w: S.w * k, h: S.h * k, bw: S.bw * kb, bh: S.bh * kb, back: false, view: 0, scale: scale || 1.15, shiny: !!shiny, sprite: true, flip: false, face: 0, squash: 0, lean: 0, baseY: 0, phase: Math.random() * 6 };
    // 앞모습과 뒷모습 두 장을 겹쳐 두고, 지금 보이는 쪽만 펼쳐요
    [false, true].forEach((back) => {
      const mesh = new THREE.Mesh(plane, pic(sp, shiny, back)); mesh.frustumCulled = false; body.add(mesh);
      mesh.onBeforeRender = (r, s, camera) => {
        const rt = faceTo(m, camera); if (m.back !== back) { mesh.matrixWorld.makeScale(0, 0, 0); return; }
        at.setFromMatrixPosition(body.matrixWorld); root.getWorldScale(sz);
        qy.setFromAxisAngle(Y, Math.atan2(-rt.z, rt.x)); qz.setFromAxisAngle(Z, root.rotation.z + m.lean * (m.flip ? -1 : 1));
        sz.set(sz.x * (back ? m.bw : m.w) * (1 - m.squash) * (m.flip ? -1 : 1), sz.y * (back ? m.bh : m.h) * (1 + m.squash), 1); mesh.matrixWorld.compose(at, qy.multiply(qz), sz);
      };
    });
    m.seat = m.h * 0.6; m.shadow = shadow(root, 0.62); root.scale.setScalar(m.scale);
    return m;
  }
  // 올라탄 사람의 자리: 머리 뒤쪽 등 위. 뒷모습일 때는 카메라 쪽으로 조금 당겨요
  function seatPos(m, camera, out) {
    const rt = faceTo(m, camera), s = m.w * (m.back ? 0.05 : 0.12) * m.scale * (m.flip ? -1 : 1), q = m.back ? 0.35 : 0;
    return out.set(m.root.position.x + rt.x * s - rt.z * q, m.root.position.y + m.seat * m.scale - 0.42 + m.body.position.y * m.scale, m.root.position.z + rt.z * s + rt.x * q);
  }

  // 주인공 둥지지기: 알 모양 배낭과 초록 스카프
  function keeper() {
    const root = new THREE.Group(), body = group(root, 0, 0.72, 0);
    add(body, 's', 0x3f7f8f, [0, 0, 0], [0.3, 0.36, 0.24]); add(body, 'y', 0xc8743c, [0, -0.2, 0], [0.28, 0.08, 0.23]);
    add(body, 't', 0xffc94d, [0, 0.27, 0], [0.2, 0.2, 0.26], [1.57, 0, 0]); add(body, 's', 0xffc94d, [0.12, 0.12, 0.22], [0.07, 0.17, 0.04]);
    add(body, 's', 0xfff4dc, [0, 0.02, -0.32], [0.23, 0.29, 0.2]); [[0.1, 0.12], [-0.08, 0], [0.06, -0.12]].forEach((p) => add(body, 's', 0x7ed05c, [p[0], p[1], -0.49], 0.055));
    const legs = [], arms = [];
    both((s) => {
      const l = group(root, s * 0.14, 0.45, 0); add(l, 'y', 0x5a4a6a, [0, -0.18, 0], [0.1, 0.38, 0.1]); add(l, 's', 0x7a4a30, [0, -0.38, 0.05], [0.12, 0.09, 0.18]); legs.push(l);
      const a = group(body, s * 0.3, 0.2, 0); add(a, 's', 0x3f7f8f, [s * 0.03, -0.14, 0], [0.09, 0.2, 0.1]); add(a, 's', 0xffd9b8, [s * 0.05, -0.34, 0], 0.085); arms.push(a);
    });
    const sword = group(arms[1], 0.05, -0.34, 0.05); add(sword, 'b', 0x7a4a30, [0, 0, 0.05], [0.05, 0.05, 0.24]); add(sword, 'b', 0xffc94d, [0, 0, 0.18], [0.2, 0.06, 0.05]); add(sword, 'b', 0xdfeaf5, [0, 0, 0.55], [0.09, 0.03, 0.7]);
    const head = group(body, 0, 0.62, 0);
    add(head, 's', 0xffd9b8, [0, 0, 0], [0.33, 0.32, 0.31]); add(head, 's', 0x5a3626, [0, 0.09, -0.06], [0.36, 0.31, 0.33]);
    [-0.2, -0.05, 0.12].forEach((x) => add(head, 's', 0x5a3626, [x, 0.2, 0.22], [0.12, 0.09, 0.1], [0, 0, x * 2]));
    add(head, 's', 0x4f9a55, [0, 0.26, -0.03], [0.38, 0.13, 0.36]); add(head, 's', 0xfff4dc, [0.2, 0.42, -0.02], [0.05, 0.24, 0.1], [0, 0, -0.5]);
    eyes(head, 0.13, -0.02, 0.27, 0.055); cheeks(head, 0.21, -0.1, 0.23);
    const sh = shadow(root, 0.45);
    return { root, body, head, legs, arms, tail: null, sword, baseY: 0.72, shadow: sh, scale: 1, phase: 0, human: true };
  }

  // 별(★)이 많을수록 알이 반짝여요
  function egg(sp, star) {
    const hx = NK.data.species[sp].els.map((x) => new THREE.Color(NK.data.elements[x].color).getHex()), root = new THREE.Group(), e = group(root, 0, 0.75, 0);
    add(e, 's', star === 3 ? 0xfff0b0 : 0xfff8ea, [0, 0, 0], [0.62, 0.8, 0.62], null, star === 3);
    for (let i = 0; i < 14; i++) { const y = -0.6 + i * 0.09, a = i * 2.4, r = Math.sqrt(1 - y * y); add(e, 's', hx[i % hx.length], [Math.cos(a) * r * 0.57, y * 0.76, Math.sin(a) * r * 0.57], 0.09 + (i % 3) * 0.035); }
    if (star > 1) add(e, 't', star === 3 ? 0xffd23d : 0xc4d4e4, [0, -0.06, 0], [0.57, 0.57, 0.3], [1.57, 0, 0], true);
    shadow(root, 0.6);
    return { root, egg: e };
  }

  // 걷기/숨쉬기 움직임. pose: '' | 'ride'
  function animate(m, t, speed, pose) {
    const p = t * (m.human ? 11 : 9) + m.phase, w = Math.min(1, speed / 5), sw = Math.sin(p) * 0.65 * w;
    if (m.sprite) {
      // 걸을 때는 통통 뛰고, 서 있을 때는 숨을 쉬어요
      m.body.position.y = Math.abs(Math.sin(p)) * 0.2 * w; m.lean = Math.sin(p) * 0.06 * w; m.squash = w > 0.05 ? (Math.abs(Math.sin(p)) - 0.5) * 0.09 * w : Math.sin(t * 2.6 + m.phase) * 0.018;
      return;
    }
    if (pose === 'ride') m.legs.forEach((l, i) => l.rotation.set(-1.1, 0, (i ? 1 : -1) * 0.65));
    else m.legs.forEach((l, i) => l.rotation.set(m.legs.length === 4 ? (i === 0 || i === 3 ? sw : -sw) : i ? sw : -sw, 0, 0));
    m.body.position.y = m.baseY + (w > 0.05 ? Math.abs(Math.sin(p)) * 0.09 * w : Math.sin(t * 2.2 + m.phase) * 0.018);
    m.head.rotation.set(Math.sin(t * 1.7 + m.phase) * 0.05, Math.sin(t * 0.8 + m.phase) * 0.12 * (1 - w), 0);
    m.arms.forEach((a, i) => { a.rotation.x = pose === 'ride' ? -0.8 : (i ? -sw : sw); });
    if (m.tail) m.tail.rotation.set(0, Math.sin(t * 3.5 + m.phase) * 0.28, 0);
  }
  return { seatPos, monster, keeper, egg, animate, add, mat, geo };
})();
