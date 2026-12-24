// 진입점: 화면 준비와 게임 루프
(function () {
  const canvas = document.getElementById('gl');
  let renderer;
  function thumbs() {
    // 몬스터 얼굴 그림을 3D 모델에서 한 번만 찍어 둬요
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 50), out = {};
    r.setSize(144, 144); s.add(new THREE.HemisphereLight(0xffffff, 0x9a9a88, 0.95)); const l = new THREE.DirectionalLight(0xffffff, 0.6); l.position.set(3, 5, 6); s.add(l);
    Object.keys(NK.data.species).forEach((id) => {
      const m = NK.models.monster(id, 1); m.shadow.visible = false; m.root.rotation.y = -0.45; s.add(m.root); m.root.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m.root), q = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3());
      c.position.set(q.x, q.y + 0.5, q.z + Math.max(z.x, z.y, z.z * 0.8) * 2.15); c.lookAt(q); r.render(s, c); out[id] = r.domElement.toDataURL(); s.remove(m.root);
    });
    r.dispose(); r.forceContextLoss();
    return out;
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(innerWidth, innerHeight, false);
    [NK.World.camera, NK.View.camera].forEach((c) => { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); });
  }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    NK.UI.init(thumbs());
  } catch (e) {
    console.error(e);
    const el = document.getElementById('error'); el.hidden = false; el.textContent = '3D 화면을 열지 못했어요. 크롬을 최신 버전으로 업데이트하거나 다른 기기에서 열어 주세요.';
    return;
  }
  NK.Input.init(canvas, NK.UI.key); resize(); addEventListener('resize', resize);
  let last = performance.now(), n = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    NK.anim.update(dt);
    const field = NK.UI.mode === 'field' || NK.UI.mode === 'panel';
    if (NK.UI.mode === 'field') { NK.World.update(dt, NK.Input.read(dt)); if (NK.UI.mode === 'field') { NK.UI.fieldTick(); if (n++ % 6 === 0) NK.UI.map(); } }
    else if (!field) NK.View.update(dt);
    const v = field ? NK.World : NK.View; renderer.render(v.scene, v.camera);
  }
  requestAnimationFrame(loop);
  ['contextmenu', 'gesturestart', 'dblclick'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));
  // 휴대폰 앱처럼 설치 (인터넷 주소로 열었을 때만)
  if (/^https?:/.test(location.protocol)) {
    const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
