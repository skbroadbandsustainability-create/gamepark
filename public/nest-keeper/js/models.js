// 3D 모델: 둥근 도형을 조합해서 몬스터 15종, 주인공, 알을 만들어요 (외부 그림 파일 없음)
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
    both((s) => {
      add(h, 's', 0xffffff, [s * x, y, z], r * 1.15);
      add(h, 's', c || 0x26222e, [s * x * 1.02, y, z + r * 0.42], r * 0.85);
      add(h, 's', 0xffffff, [s * x * 1.02 - r * 0.22, y + r * 0.35, z + r * 1.1], r * 0.26);
    });
  }
  const cheeks = (h, x, y, z, c) => both((s) => add(h, 's', c || 0xff9d9d, [s * x, y, z], [0.09, 0.06, 0.05]));

  // 네발 동물 뼈대
  function quad(o) {
    const root = new THREE.Group(), body = group(root, 0, o.leg + o.bh * 0.75, 0);
    add(body, 's', o.c, [0, 0, 0], [o.bw, o.bh, o.bl]);
    add(body, 's', o.belly, [0, -o.bh * 0.22, 0.02], [o.bw * 0.86, o.bh * 0.85, o.bl * 0.9]);
    const legs = [];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach((l) => {
      const g = group(root, l[0] * o.bw * 0.6, o.leg + o.bh * 0.35, l[1] * o.bl * 0.58), len = o.leg + o.bh * 0.35;
      add(g, 'y', o.dark || o.c, [0, -len / 2, 0], [o.lw, len, o.lw]);
      add(g, 's', o.foot || o.dark || o.c, [0, -len + o.lw * 0.6, o.lw * 0.25], [o.lw * 1.2, o.lw * 0.7, o.lw * 1.4]);
      legs.push(g);
    });
    const hy = o.neck || o.bh * 0.5, hz = o.bl * 0.85 + (o.hz || 0);
    if (o.neck > 0.6) add(body, 'y', o.c, [0, hy * 0.45, hz * 0.8], [o.hs * 0.55, hy * 1.05, o.hs * 0.55], [0.3, 0, 0]);
    const head = group(body, 0, hy, hz);
    add(head, 's', o.c, [0, 0, 0], [o.hs, o.hs * 0.92, o.hs * 0.95]);
    if (o.muz) { add(head, 's', o.muzc || o.belly, [0, -o.hs * 0.25, o.hs * 0.8], [o.hs * 0.5 * o.muz, o.hs * 0.36, o.hs * 0.45]); if (o.nose !== 0) add(head, 's', o.nose || 0x3a2a2a, [0, -o.hs * 0.12, o.hs * 1.22], o.hs * 0.12); }
    eyes(head, o.hs * 0.5, o.hs * 0.14, o.hs * 0.76, o.hs * 0.2, o.eye);
    if (o.cheek !== 0) cheeks(head, o.hs * 0.72, -o.hs * 0.16, o.hs * 0.66);
    const tail = group(body, 0, o.bh * 0.25, -o.bl * 0.92);
    return { root, body, head, legs, tail, arms: [], seat: o.leg + o.bh * 1.65 };
  }
  // 두 발로 서는 동물 뼈대
  function biped(o) {
    const root = new THREE.Group(), body = group(root, 0, o.leg + o.bh * 0.9, 0);
    add(body, 's', o.c, [0, 0, 0], [o.bw, o.bh, o.bw * 0.92]);
    add(body, 's', o.belly, [0, -o.bh * 0.08, o.bw * 0.27], [o.bw * 0.76, o.bh * 0.84, o.bw * 0.8]);
    const legs = [], arms = [];
    both((s) => {
      const g = group(root, s * o.bw * 0.48, o.leg + 0.1, 0);
      add(g, 'y', o.foot, [0, -o.leg / 2, 0], [0.1, o.leg + 0.1, 0.1]);
      add(g, 's', o.foot, [0, -o.leg - 0.02, 0.1], [0.17, 0.08, 0.26]);
      legs.push(g);
      const a = group(body, s * o.bw * 0.86, o.bh * 0.35, 0);
      add(a, 's', o.arm || o.c, [s * 0.06, -0.26, 0], [o.wing || 0.13, 0.36, 0.2], [0, 0, s * 0.35]);
      arms.push(a);
    });
    const head = group(body, 0, o.bh * 0.95 + o.hs * 0.45, 0.04);
    add(head, 's', o.c, [0, 0, 0], [o.hs, o.hs * 0.92, o.hs * 0.95]);
    eyes(head, o.hs * 0.46, o.hs * 0.1, o.hs * 0.78, o.hs * 0.2, o.eye);
    cheeks(head, o.hs * 0.7, -o.hs * 0.18, o.hs * 0.68);
    const tail = group(body, 0, -o.bh * 0.45, -o.bw * 0.8);
    return { root, body, head, legs, tail, arms, seat: o.leg + o.bh * 2.05, seatZ: -0.36 };
  }

  const build = {
    dotobi() {
      const m = biped({ c: 0xc98a4b, belly: 0xffe8c4, foot: 0x9a6434, leg: 0.16, bw: 0.46, bh: 0.5, hs: 0.48 });
      both((s) => { add(m.head, 'c', 0xc98a4b, [s * 0.28, 0.48, 0], [0.13, 0.32, 0.1]); add(m.head, 's', 0xffe8c4, [s * 0.27, -0.16, 0.34], [0.2, 0.17, 0.16]); });
      add(m.head, 's', 0x5a3a2a, [0, -0.04, 0.48], 0.05);
      add(m.head, 's', 0x8a5f36, [0, 0.43, 0.02], [0.27, 0.13, 0.27]); add(m.head, 'y', 0x6b4a2a, [0, 0.6, 0], [0.03, 0.16, 0.03]);
      add(m.head, 's', 0x7ed05c, [0.13, 0.66, 0], [0.15, 0.05, 0.09], [0, 0, 0.4], true);
      add(m.tail, 's', 0xa86f38, [0, 0.35, -0.2], [0.24, 0.46, 0.24], [-0.3, 0, 0]); add(m.tail, 's', 0x7ed05c, [0, 0.85, -0.16], [0.28, 0.32, 0.26]);
      return m;
    },
    daerong() {
      const m = quad({ c: 0xf7f4ea, belly: 0xf7f4ea, dark: 0x35523c, bw: 0.62, bh: 0.55, bl: 0.72, leg: 0.28, lw: 0.2, hs: 0.52, muz: 1.1, hz: 0.05 });
      add(m.body, 's', 0x35523c, [0, 0.03, 0.42], [0.62, 0.54, 0.26]);
      both((s) => { add(m.head, 's', 0x35523c, [s * 0.38, 0.4, -0.04], 0.17); add(m.head, 's', 0x35523c, [s * 0.27, 0.06, 0.34], [0.17, 0.2, 0.14], [0, 0, s * 0.5]); });
      add(m.head, 'y', 0x7fc25b, [0.22, -0.2, 0.62], [0.045, 0.7, 0.045], [0, 0, 1.2]); add(m.head, 's', 0x5cae4c, [0.55, -0.04, 0.62], [0.16, 0.05, 0.08], [0, 0, 0.6]);
      add(m.tail, 's', 0xf7f4ea, [0, 0, -0.04], 0.15);
      return m;
    },
    supgwan() {
      const m = quad({ c: 0xb98455, belly: 0xf3dfbd, dark: 0x7d5537, foot: 0x5a3d29, bw: 0.52, bh: 0.52, bl: 0.92, leg: 0.8, lw: 0.11, hs: 0.38, neck: 0.95, muz: 1.05 });
      both((s) => {
        add(m.head, 's', 0xb98455, [s * 0.42, 0.16, -0.05], [0.22, 0.1, 0.07], [0, 0, s * 0.35]);
        add(m.head, 'y', 0x6b4a2c, [s * 0.3, 0.62, -0.05], [0.05, 0.8, 0.05], [0, 0, -s * 0.45]);
        add(m.head, 'y', 0x6b4a2c, [s * 0.62, 0.85, -0.05], [0.04, 0.5, 0.04], [0, 0, -s * 1.15]);
        add(m.head, 'y', 0x6b4a2c, [s * 0.42, 1.12, -0.05], [0.04, 0.45, 0.04], [0, 0, s * 0.15]);
        [[0.84, 0.97, 0xff9ec2], [0.38, 1.38, 0xffe08a], [0.56, 1.05, 0x7ed05c], [0.24, 0.72, 0x7ed05c], [0.66, 0.78, 0xffffff]].forEach((f) => add(m.head, 's', f[2], [s * f[0], f[1], 0], 0.13, null, true));
      });
      for (let i = 0; i < 7; i++) add(m.body, 's', i % 2 ? 0x6fc45a : 0x4fa648, [Math.sin(i * 2.4) * 0.3, 0.42, -0.6 + i * 0.18], [0.2, 0.12, 0.2]);
      add(m.tail, 's', 0xf3dfbd, [0, 0.04, -0.05], [0.12, 0.2, 0.12]);
      return m;
    },
    pongdal() {
      const m = quad({ c: 0x7d6252, belly: 0xe8d6c0, bw: 0.42, bh: 0.38, bl: 0.82, leg: 0.16, lw: 0.13, hs: 0.42, muz: 1.2, hz: 0.02, neck: 0.32, foot: 0x4aa8f0 });
      both((s) => { add(m.head, 's', 0x5f493d, [s * 0.36, 0.28, -0.02], 0.1); for (let i = 0; i < 2; i++) add(m.head, 'y', 0xffffff, [s * 0.36, -0.12 + i * 0.07, 0.46], [0.01, 0.3, 0.01], [0, 0, 1.5 + s * 0.12 * (i ? 1 : -1)]); });
      add(m.head, 's', 0x8fd0ff, [0, 0.4, 0.05], [0.17, 0.08, 0.15], null, true);
      add(m.body, 't', 0x4aa8f0, [0, 0.14, 0.62], [0.33, 0.33, 0.3], [0.5, 0, 0]);
      add(m.tail, 's', 0x5f493d, [0, -0.1, -0.3], [0.13, 0.1, 0.42]); add(m.tail, 's', 0x4aa8f0, [0, -0.12, -0.72], [0.24, 0.06, 0.22]);
      return m;
    },
    cheombeong() {
      const m = biped({ c: 0x3a5a96, belly: 0xffffff, foot: 0xffa53d, leg: 0.1, bw: 0.56, bh: 0.62, hs: 0.46, wing: 0.09 });
      add(m.head, 's', 0xffffff, [0, -0.08, 0.14], [0.37, 0.3, 0.33]); eyes(m.head, 0.2, 0.05, 0.42, 0.085);
      add(m.head, 'c', 0xffa53d, [0, -0.08, 0.55], [0.1, 0.22, 0.08], [1.57, 0, 0]);
      [-0.12, 0, 0.12].forEach((x, i) => add(m.head, 's', 0x8fd0ff, [x, 0.46 + (i === 1 ? 0.08 : 0), -0.04], [0.06, 0.2, 0.06], [0, 0, -x * 4], true));
      add(m.body, 't', 0x8fd0ff, [0, 0.48, 0.02], [0.4, 0.38, 0.4], [1.57, 0, 0]);
      add(m.tail, 'c', 0x3a5a96, [0, -0.05, -0.05], [0.16, 0.3, 0.08], [-1.9, 0, 0]);
      return m;
    },
    neuptuk() {
      const m = quad({ c: 0x4d9a83, belly: 0xd9ecc0, dark: 0x3c7b69, bw: 0.72, bh: 0.42, bl: 1.15, leg: 0.26, lw: 0.2, hs: 0.5, neck: 0.22, hz: 0.08 });
      add(m.head, 's', 0x4d9a83, [0, -0.08, 0.72], [0.36, 0.17, 0.62]); m.jaw = add(m.head, 's', 0xd9ecc0, [0, -0.24, 0.66], [0.33, 0.12, 0.58]);
      both((s) => { add(m.head, 's', 0x4d9a83, [s * 0.25, 0.36, 0.2], 0.17); for (let i = 0; i < 4; i++) add(m.head, 'c', 0xffffff, [s * 0.29, -0.17, 0.55 + i * 0.17], [0.045, 0.12, 0.045], [Math.PI, 0, 0]); add(m.head, 's', 0x3c7b69, [s * 0.12, 0.06, 1.24], 0.06); });
      for (let i = 0; i < 5; i++) add(m.body, 'c', 0x8fe0c0, [0, 0.44 - Math.abs(i - 2) * 0.03, 0.6 - i * 0.32], [0.12, 0.26, 0.16]);
      both((s) => { add(m.body, 's', 0x7ed05c, [s * 0.4, 0.36, -0.1], [0.27, 0.04, 0.27]); add(m.body, 's', 0xff9ec2, [s * 0.4, 0.44, -0.1], [0.14, 0.12, 0.14], null, true); add(m.body, 's', 0x7ed05c, [s * 0.38, 0.32, 0.5], [0.2, 0.04, 0.2]); });
      for (let i = 0; i < 4; i++) add(m.tail, 's', 0x4d9a83, [0, -0.1 - i * 0.05, -0.2 - i * 0.32], [0.38 - i * 0.08, 0.26 - i * 0.05, 0.3]);
      return m;
    },
    sombul() {
      const m = quad({ c: 0xffe3c2, belly: 0xffd2a0, dark: 0xd99a68, bw: 0.52, bh: 0.5, bl: 0.68, leg: 0.42, lw: 0.12, hs: 0.36, neck: 0.85, muz: 1.1, muzc: 0xfff4e4 });
      for (let i = 0; i < 12; i++) add(m.body, 's', [0xffe3c2, 0xffc489, 0xffa35c][i % 3], [Math.sin(i * 2.1) * 0.4, 0.14 + Math.cos(i * 1.7) * 0.26, -0.55 + i * 0.1], 0.23);
      for (let i = 0; i < 3; i++) add(m.body, 's', 0xffc489, [0, 0.35 + i * 0.18, 0.52], [0.28, 0.2, 0.26]);
      add(m.head, 's', 0xff8a45, [0, 0.38, 0.02], [0.3, 0.24, 0.28], null, true); add(m.head, 's', 0xffc94d, [0.05, 0.58, 0], [0.15, 0.17, 0.15], null, true);
      both((s) => add(m.head, 's', 0xffc489, [s * 0.25, 0.36, -0.12], [0.07, 0.24, 0.06], [0, 0, -s * 0.3]));
      add(m.tail, 's', 0xff8a45, [0, 0.05, -0.08], 0.2, null, true);
      return m;
    },
    hwarong() {
      const m = biped({ c: 0xfff0d8, belly: 0xffd9a0, foot: 0xe8a030, leg: 0.34, bw: 0.48, bh: 0.52, hs: 0.36, arm: 0xe8602c, wing: 0.1 });
      [[0.1, 0.42], [0, 0.48], [-0.12, 0.42]].forEach((p) => add(m.head, 's', 0xe8382c, [0, p[1], p[0]], [0.07, 0.17, 0.12], null, true));
      add(m.head, 'c', 0xffb52e, [0, -0.04, 0.44], [0.09, 0.24, 0.09], [1.57, 0, 0]); add(m.head, 's', 0xe8382c, [0, -0.22, 0.34], [0.07, 0.13, 0.06]);
      for (let i = 0; i < 6; i++) add(m.body, 's', 0xe8602c, [Math.sin(i * 1.05) * 0.32, 0.36, Math.cos(i * 1.05) * 0.3], [0.14, 0.2, 0.14]);
      [-0.5, -0.25, 0, 0.25, 0.5].forEach((a, i) => add(m.tail, 's', [0xe8382c, 0xff8a2e, 0xffd23d, 0xff8a2e, 0xe8382c][i], [Math.sin(a) * 0.5, 0.5, -0.2], [0.1, 0.5, 0.08], [-0.4, 0, -a], true));
      return m;
    },
    yongam() {
      const m = quad({ c: 0x6b4640, belly: 0x8c5c4c, dark: 0x43302f, bw: 0.78, bh: 0.72, bl: 1.05, leg: 0.4, lw: 0.2, hs: 0.58, muz: 1.25, muzc: 0xb87a66, neck: 0.1, hz: 0.12, cheek: 0, eye: 0xa3261a });
      both((s) => { add(m.head, 'c', 0xfff4dc, [s * 0.38, -0.14, 0.7], [0.09, 0.48, 0.09], [0.5, 0, s * 0.35]); add(m.head, 'c', 0x43302f, [s * 0.4, 0.5, -0.06], [0.15, 0.34, 0.1], [0, 0, -s * 0.4]); add(m.head, 'b', 0x43302f, [s * 0.28, 0.3, 0.52], [0.28, 0.07, 0.08], [0, 0, s * 0.35]); });
      add(m.body, 'c', 0x43302f, [0, 0.72, -0.1], [0.52, 0.65, 0.52]); add(m.body, 's', 0xff6a2a, [0, 0.98, -0.1], [0.24, 0.14, 0.24], null, true); add(m.body, 's', 0xffc94d, [0.03, 1.12, -0.1], [0.12, 0.17, 0.12], null, true);
      both((s) => { add(m.body, 's', 0xff6a2a, [s * 0.34, 0.6, 0.12], [0.07, 0.24, 0.07], [0, 0, s * 0.6], true); add(m.body, 's', 0xff6a2a, [s * 0.7, 0.1, -0.3], [0.1, 0.3, 0.07], [0.4, 0, 0], true); });
      add(m.tail, 'y', 0x6b4640, [0, 0.05, -0.15], [0.05, 0.4, 0.05], [1.1, 0, 0]); add(m.tail, 's', 0xff6a2a, [0, 0.16, -0.35], 0.13, null, true);
      return m;
    },
    ttoreu() {
      const m = quad({ c: 0xb98f5e, belly: 0xf0d6ac, dark: 0x8f6a42, bw: 0.58, bh: 0.5, bl: 0.72, leg: 0.18, lw: 0.14, hs: 0.36, neck: 0.02, muz: 0.95, hz: 0.12 });
      for (let i = 0; i < 5; i++) add(m.body, 't', i % 2 ? 0x8f6a42 : 0xd6ac74, [0, 0.06, 0.48 - i * 0.24], [0.52 - Math.abs(i - 2) * 0.06, 0.47 - Math.abs(i - 2) * 0.06, 0.42]);
      both((s) => add(m.head, 's', 0x8f6a42, [s * 0.2, 0.38, -0.05], [0.07, 0.19, 0.05], [0, 0, -s * 0.25]));
      add(m.head, 's', 0xd6ac74, [0, 0.24, 0.1], [0.24, 0.13, 0.26]);
      for (let i = 0; i < 3; i++) add(m.tail, 's', i % 2 ? 0x8f6a42 : 0xd6ac74, [0, -0.15 - i * 0.05, -0.08 - i * 0.17], 0.15 - i * 0.035);
      return m;
    },
    moraebong() {
      const m = quad({ c: 0xdba968, belly: 0xf0cf98, dark: 0xb3824a, bw: 0.5, bh: 0.5, bl: 0.8, leg: 0.62, lw: 0.12, hs: 0.36, neck: 0.8, muz: 1.2, hz: 0.12 });
      both((s) => { add(m.body, 'c', 0xc08a4c, [0, 0.62, s * 0.34], [0.3, 0.55, 0.3]); add(m.body, 'c', 0xfff0c8, [0, 0.79, s * 0.34], [0.14, 0.24, 0.14]); add(m.head, 's', 0xb3824a, [s * 0.28, 0.27, -0.1], 0.09); });
      add(m.body, 'b', 0xc8543c, [0, 0.42, 0], [0.62, 0.07, 0.3]); both((s) => add(m.body, 'b', 0x3f8f9c, [s * 0.5, 0.05, 0], [0.05, 0.5, 0.36]));
      add(m.head, 's', 0x8f6233, [0, 0.3, 0], [0.18, 0.14, 0.18]);
      add(m.tail, 'y', 0xb3824a, [0, -0.2, -0.05], [0.04, 0.45, 0.04], [0.25, 0, 0]); add(m.tail, 's', 0x8f6233, [0, -0.44, -0.12], 0.09);
      m.seat -= 0.1;
      return m;
    },
    bawiko() {
      const m = quad({ c: 0x9a8f86, belly: 0xc4b8a6, dark: 0x766c66, bw: 0.82, bh: 0.72, bl: 1.08, leg: 0.4, lw: 0.24, hs: 0.54, neck: 0.08, muz: 1.2, muzc: 0xaaa096, nose: 0, hz: 0.18, cheek: 0 });
      add(m.head, 'c', 0xffe3a8, [0, 0.28, 0.82], [0.17, 0.8, 0.17], [0.35, 0, 0], true); add(m.head, 'c', 0xffe3a8, [0, 0.42, 0.42], [0.11, 0.36, 0.11], [0.1, 0, 0], true);
      both((s) => { add(m.head, 's', 0x766c66, [s * 0.4, 0.42, -0.12], [0.1, 0.18, 0.07], [0, 0, -s * 0.4]); });
      [[0, 0.62, 0.35, 0.36], [0.35, 0.5, -0.1, 0.3], [-0.35, 0.52, 0, 0.32], [0.05, 0.62, -0.45, 0.34], [0.52, 0.2, 0.45, 0.24], [-0.52, 0.2, 0.4, 0.24]].forEach((r, i) => add(m.body, 'b', i % 2 ? 0xc39a5c : 0x8a6b45, r.slice(0, 3), r[3], [i, i * 0.7, 0.4]));
      add(m.body, 's', 0x6fc45a, [-0.1, 0.84, 0.3], [0.2, 0.06, 0.18]);
      add(m.tail, 'y', 0x766c66, [0, -0.1, -0.08], [0.06, 0.4, 0.06], [0.4, 0, 0]);
      return m;
    },
    beonjjeok() {
      const m = quad({ c: 0xffd35c, belly: 0xfff3cc, dark: 0xeab63c, bw: 0.4, bh: 0.4, bl: 0.84, leg: 0.52, lw: 0.1, hs: 0.38, neck: 0.4, muz: 1.05 });
      both((s) => {
        add(m.head, 's', 0xeab63c, [s * 0.27, 0.32, -0.05], [0.12, 0.13, 0.07]); add(m.head, 'b', 0x4a3f6b, [s * 0.13, -0.08, 0.38], [0.035, 0.2, 0.04], [0, 0, s * 0.3]);
        for (let i = 0; i < 4; i++) add(m.body, 'k', 0x4a3f6b, [s * 0.37, 0.1 - (i % 2) * 0.13, 0.45 - i * 0.3], [0.1, 0.1, 0.1], [0, i, s * 1.2]);
      });
      add(m.tail, 'y', 0xffd35c, [0, 0.2, -0.2], [0.055, 0.55, 0.055], [-0.8, 0, 0]); add(m.tail, 'b', 0x8fe8ff, [0, 0.5, -0.4], [0.07, 0.3, 0.13], [-0.7, 0, 0], true); add(m.tail, 'b', 0x8fe8ff, [0, 0.7, -0.35], [0.07, 0.3, 0.13], [0.6, 0, 0], true);
      add(m.body, 't', 0x8fe8ff, [0, 0.2, 0.62], [0.25, 0.25, 0.22], [0.6, 0, 0], true);
      return m;
    },
    jjirit() {
      const m = quad({ c: 0xe9e6f5, belly: 0xffffff, dark: 0x6d6796, bw: 0.5, bh: 0.48, bl: 0.74, leg: 0.46, lw: 0.12, hs: 0.38, neck: 0.5, muz: 1.05 });
      both((s) => {
        [[0.2, 0.42, 0], [0.32, 0.6, -0.14], [0.44, 0.66, -0.34], [0.5, 0.54, -0.5]].forEach((p, i) => add(m.head, 's', i % 2 ? 0xffd23d : 0x6d6796, [s * p[0], p[1], p[2]], 0.12 - i * 0.017, null, i % 2 === 1));
        add(m.head, 's', 0xe9e6f5, [s * 0.4, 0.1, -0.08], [0.18, 0.07, 0.06], [0, 0, -s * 0.3]);
      });
      add(m.head, 'c', 0xffd23d, [0, -0.44, 0.34], [0.1, 0.32, 0.1], [Math.PI - 0.15, 0, 0], true);
      for (let i = 0; i < 6; i++) add(m.body, 's', 0xffffff, [Math.sin(i * 2) * 0.32, 0.26, -0.45 + i * 0.17], 0.2);
      add(m.tail, 'c', 0xffd23d, [0, 0.1, -0.06], [0.1, 0.3, 0.1], [-0.7, 0, 0], true);
      return m;
    },
    cheondung() {
      const m = quad({ c: 0xf0b848, belly: 0xffe6a8, dark: 0xcf9630, bw: 0.56, bh: 0.54, bl: 0.98, leg: 0.62, lw: 0.16, hs: 0.48, neck: 0.5, muz: 1.15, hz: 0.1 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(m.head, 's', i % 2 ? 0x5d5f94 : 0x7a7db8, [Math.cos(a) * 0.55, Math.sin(a) * 0.52, -0.16], [0.28, 0.28, 0.26]); }
      for (let i = 0; i < 5; i++) add(m.body, 's', 0x5d5f94, [Math.sin(i * 2.5) * 0.28, 0.2, 0.7 - i * 0.12], 0.32);
      [[-0.5, 0.62], [0, 0.78], [0.5, 0.62]].forEach((p) => add(m.head, 'k', 0xffef6b, [p[0], p[1], -0.1], [0.09, 0.42, 0.09], [0, 0, -p[0]], true));
      both((s) => add(m.head, 's', 0xf0b848, [s * 0.32, 0.4, 0.06], [0.13, 0.13, 0.08]));
      add(m.tail, 'y', 0xf0b848, [0, 0.12, -0.28], [0.06, 0.65, 0.06], [-1, 0, 0]); add(m.tail, 's', 0x7a7db8, [0, 0.34, -0.6], 0.2); add(m.tail, 'k', 0xffef6b, [0, 0.56, -0.62], [0.08, 0.32, 0.08], null, true);
      return m;
    },
  };

  function shadow(root, r) {
    const m = new THREE.Mesh(geo.d, mats.shadow || (mats.shadow = new THREE.MeshBasicMaterial({ color: 0x101830, transparent: true, opacity: 0.25, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.scale.setScalar(r);
    root.add(m);
    return m;
  }
  function monster(sp, scale) {
    const m = build[sp]();
    m.scale = scale || 1.15;
    m.shadow = shadow(m.root, 0.75);
    m.root.scale.setScalar(m.scale);
    m.baseY = m.body.position.y; m.phase = Math.random() * 6;
    return m;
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
    const c = new THREE.Color(NK.data.elements[NK.data.species[sp].el].color).getHex(), root = new THREE.Group(), e = group(root, 0, 0.75, 0);
    add(e, 's', star === 3 ? 0xfff0b0 : 0xfff8ea, [0, 0, 0], [0.62, 0.8, 0.62], null, star === 3);
    for (let i = 0; i < 14; i++) { const y = -0.6 + i * 0.09, a = i * 2.4, r = Math.sqrt(1 - y * y); add(e, 's', c, [Math.cos(a) * r * 0.57, y * 0.76, Math.sin(a) * r * 0.57], 0.09 + (i % 3) * 0.035); }
    if (star > 1) add(e, 't', star === 3 ? 0xffd23d : 0xc4d4e4, [0, -0.06, 0], [0.57, 0.57, 0.3], [1.57, 0, 0], true);
    shadow(root, 0.6);
    return { root, egg: e };
  }

  // 걷기/숨쉬기 움직임. pose: '' | 'ride'
  function animate(m, t, speed, pose) {
    const p = t * (m.human ? 11 : 9) + m.phase, w = Math.min(1, speed / 5), sw = Math.sin(p) * 0.65 * w;
    if (pose === 'ride') m.legs.forEach((l, i) => l.rotation.set(-1.1, 0, (i ? 1 : -1) * 0.65));
    else m.legs.forEach((l, i) => l.rotation.set(m.legs.length === 4 ? (i === 0 || i === 3 ? sw : -sw) : i ? sw : -sw, 0, 0));
    m.body.position.y = m.baseY + (w > 0.05 ? Math.abs(Math.sin(p)) * 0.09 * w : Math.sin(t * 2.2 + m.phase) * 0.018);
    m.head.rotation.set(Math.sin(t * 1.7 + m.phase) * 0.05, Math.sin(t * 0.8 + m.phase) * 0.12 * (1 - w), 0);
    m.arms.forEach((a, i) => { a.rotation.x = pose === 'ride' ? -0.8 : (i ? -sw : sw); });
    if (m.tail) m.tail.rotation.set(0, Math.sin(t * 3.5 + m.phase) * 0.28, 0);
  }
  return { monster, keeper, egg, animate, add, mat, geo };
})();
