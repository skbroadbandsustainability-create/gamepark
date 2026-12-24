// 공부 친구: 화면 속 남자아이가 나를 지켜본다.
// 모델은 model.js에 있고, 여기서는 표정 값(눈 뜬 정도, 시선, 미소, 고개)을 목표값으로 부드럽게 옮기면서 매 프레임 그린다.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 3D 화면 ----------
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('boy'), antialias: true, alpha: true });
  } catch (err) {
    console.error(err);
    $('sorry').hidden = false;
    return;
  }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(24, 1, 1, 60);
  var buddy = window.BuddyModel();
  scene.add(buddy.root);

  // 창가의 은은한 빛 + 앞쪽 큰 빛 + 오른쪽 스탠드의 따뜻한 빛 + 뒤쪽 노을빛 테두리
  scene.add(new THREE.HemisphereLight('#fff1ee', '#d8b0a8', 0.72));
  var key = new THREE.DirectionalLight('#fff6ee', 0.62);
  key.position.set(-3, 5, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.04;
  var sc = key.shadow.camera;
  sc.left = -5; sc.right = 5; sc.top = 6; sc.bottom = -8; sc.near = 1; sc.far = 24;
  scene.add(key);
  var lamp = new THREE.DirectionalLight('#ffc58a', 0.28); lamp.position.set(8, 1, 3); scene.add(lamp);
  var rim = new THREE.DirectionalLight('#ffc4c4', 0.45); rim.position.set(-5, 4, -7); scene.add(rim);

  // 화면 비율이 어떻든 얼굴이 다 보이게 카메라 거리를 맞춘다
  function resize() {
    var w = window.innerWidth, h = window.innerHeight, tan = Math.tan(camera.fov * Math.PI / 360);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 얼굴을 크게 두고, 아래쪽에 공책과 손이 보일 만큼만 내려다본다
    var far = 1.5 + Math.max(4.7 / tan, 2.75 / (tan * camera.aspect));
    camera.position.set(0, -1.2 + far * 0.13, far);
    camera.lookAt(0, -1.2, 0);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- 상태 ----------
  // x, y: 시선 (-1~1), smile: 미소 (0~1), tilt: 고개 기울기(도), bow: 공책으로 고개 숙인 정도 (0~1)
  var now = { x: 0, y: 0, hx: 0, hy: 0, smile: 0.7, tilt: 0, bow: 0 };
  var goal = { x: 0, y: 0, smile: 0.7, tilt: 0, bow: 0 };
  var blinkAt = 1.5, blinkT = -1, nextMood = 2.5, pointed = false;

  function rand(a, b) { return a + Math.random() * (b - a); }

  // 공책을 보며 필기하다가, 가끔 고개를 들어 나를 보고 다시 공부한다
  function pickMood(t) {
    if (goal.bow) {
      var happy = Math.random() < 0.6;
      goal = { x: 0, y: 0, smile: happy ? 1 : 0.4, tilt: happy ? (Math.random() < 0.5 ? -1 : 1) * rand(3, 7) : 0, bow: 0 };
      nextMood = t + rand(3, 5);
    } else {
      goal = { x: -0.3, y: 1, smile: 0.2, tilt: rand(-3, 3), bow: 1 };
      nextMood = t + rand(9, 16);
    }
  }

  // 손가락이나 마우스를 움직이면 잠깐 그쪽을 본다
  function lookAt(ev) {
    goal.bow = 0; goal.smile = 0.5; goal.tilt = 0;
    var b = $('boy').getBoundingClientRect();
    var size = Math.min(b.width, b.height);
    var c = function (v) { return Math.max(-1, Math.min(1, v)); };
    goal.x = c((ev.clientX - (b.left + b.width / 2)) / (size * 0.6));
    goal.y = c((ev.clientY - (b.top + b.height * 0.54)) / (size * 0.6));
    // 2초 뒤에는 다시 나를 본다
    nextMood = clock + 2;
    pointed = true;
  }
  window.addEventListener('pointermove', lookAt);
  window.addEventListener('pointerdown', lookAt);

  // ---------- 그리기 ----------
  var headY = buddy.head.position.y, headZ = buddy.head.position.z;

  function draw(t, open) {
    var breath = calm ? 0 : Math.sin(t * 1.5), sway = calm ? 0 : 1;
    // 눈이 먼저 움직이고 고개가 뒤따라 돈다. 가만히 있을 때도 아주 조금씩 움직인다
    buddy.head.rotation.set(
      now.hy * 0.13 + now.bow * 0.17 + breath * 0.006,
      now.hx * 0.5 + sway * Math.sin(t * 0.43) * 0.05,
      -now.tilt * Math.PI / 180
    );
    buddy.head.position.y = headY + breath * 0.02 - now.bow * 0.12;
    buddy.head.position.z = headZ + now.bow * 0.25;
    buddy.body.position.y = breath * 0.015;
    buddy.body.rotation.y = now.hx * 0.07;
    buddy.look(now.x, now.y);
    buddy.paintFace(open, now.smile, now.bow);
    renderer.render(scene, camera);
  }

  var clock = 0, last = 0;
  function frame(ms) {
    var dt = Math.min(0.05, (ms - last) / 1000 || 0);
    last = ms; clock += dt;

    if (clock > nextMood) {
      if (pointed) { pointed = false; goal = { x: 0, y: 0, smile: 0.7, tilt: 0, bow: 0 }; nextMood = clock + 2.5; }
      else pickMood(clock);
    }
    var ease = function (speed) { return 1 - Math.exp(-dt * speed); };
    now.x += (goal.x - now.x) * ease(9);
    now.y += (goal.y - now.y) * ease(9);
    now.hx += (goal.x - now.hx) * ease(2.5);
    now.hy += (goal.y - now.hy) * ease(2.5);
    now.smile += (goal.smile - now.smile) * ease(3);
    now.tilt += ((calm ? 0 : goal.tilt) - now.tilt) * ease(2);

    now.bow += (goal.bow - now.bow) * ease(3);
    var along = buddy.write(dt, now.bow);
    if (goal.bow) goal.x = -0.1 - along * 0.35;             // 눈이 연필을 따라간다

    // 깜빡임 (가끔 두 번 연속)
    if (blinkT < 0 && clock > blinkAt) blinkT = 0;
    var shut = 0;
    if (blinkT >= 0) {
      blinkT += dt;
      shut = blinkT < 0.07 ? blinkT / 0.07 : blinkT < 0.11 ? 1 : 1 - (blinkT - 0.11) / 0.13;
      if (shut <= 0) { shut = 0; blinkT = -1; blinkAt = clock + (Math.random() < 0.18 ? 0.15 : rand(2.5, 5.5)); }
    }
    // 아래를 볼 때와 웃을 때는 눈이 조금 가늘어진다
    var open = (1 - Math.max(0, now.y) * 0.28 - now.smile * 0.1) * (1 - shut);
    draw(clock, open);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- 공부하는 동안 화면이 꺼지지 않게 ----------
  // 지원하지 않는 브라우저에서는 그냥 넘어간다
  function keepAwake() {
    if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(function () {});
  }
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();
})();
