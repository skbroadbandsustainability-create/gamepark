// 조작: 키보드/마우스 + 터치 (왼쪽 화면 = 이동 스틱, 오른쪽 화면 = 시점 돌리기)
window.NK = window.NK || {};

NK.Input = (function () {
  const keys = {}, st = { x: 0, y: 0, lookX: 0, lookY: 0 }, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, look = { id: null, x: 0, y: 0 };
  const R = 56;
  let el, nub, onKey = () => {};
  function init(canvas, keyFn) {
    onKey = keyFn; el = document.getElementById('stick'); nub = el.firstElementChild;
    canvas.addEventListener('pointerdown', (e) => {
      try { canvas.setPointerCapture(e.pointerId); } catch { /* 없어도 동작 */ }
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 && stick.id === null) { stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0; draw(); }
      else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } stick.dx = dx / R; stick.dy = dy / R; draw(); }
      else if (e.pointerId === look.id) { st.lookX += (e.clientX - look.x) * 0.006; st.lookY += (e.clientY - look.y) * 0.004; look.x = e.clientX; look.y = e.clientY; }
    });
    const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; draw(); } if (e.pointerId === look.id) look.id = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
    addEventListener('keydown', (e) => { if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (!e.repeat) onKey(e.code); keys[e.code] = true; });
    addEventListener('keyup', (e) => { keys[e.code] = false; });
    addEventListener('blur', clear);
  }
  function draw() { el.hidden = stick.id === null; el.style.left = stick.x + 'px'; el.style.top = stick.y + 'px'; nub.style.transform = `translate(${stick.dx * R}px,${stick.dy * R}px)`; }
  function clear() { for (const k in keys) keys[k] = false; stick.id = look.id = null; stick.dx = stick.dy = 0; if (el) draw(); }
  // x: 오른쪽 +, y: 앞 +
  function read(dt) {
    const k = (a, b) => (keys[a] || keys[b] ? 1 : 0);
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.dx, y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - stick.dy;
    const out = { x: -x, y, lookX: st.lookX, lookY: st.lookY }; st.lookX = st.lookY = 0;
    if (dt) { const q = k('KeyQ', 'KeyQ') - k('KeyC', 'KeyC'); out.lookX += q * dt * 1.8; }
    return out;
  }
  return { init, read, clear };
})();
