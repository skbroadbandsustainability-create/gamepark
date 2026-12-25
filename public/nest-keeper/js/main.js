// 진입점: 화면 준비와 게임 루프
(function () {
  const canvas = document.getElementById('gl');
  let renderer;
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(innerWidth, innerHeight, false);
    [NK.World.camera, NK.View.camera].forEach((c) => { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); });
  }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    NK.UI.init((id, shiny) => NK.sprites[id][shiny ? 's' : 'n']);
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
