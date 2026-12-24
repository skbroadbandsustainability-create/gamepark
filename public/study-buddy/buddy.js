// 공부 친구: 화면 속 남자아이가 나를 지켜본다.
// 표정 값(눈 뜬 정도, 시선, 미소, 고개)을 목표값으로 부드럽게 옮기면서 매 프레임 그린다.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var EYE_X = 86, EYE_Y = 36;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 눈 만들기 ----------
  // 왼쪽/오른쪽 눈은 같은 모양을 좌우로 뒤집어 쓴다. (안쪽 눈꼬리가 -x)
  function makeEye(name, side) {
    $('eye' + name).setAttribute('transform', 'translate(' + side * EYE_X + ' ' + EYE_Y + ') scale(' + side * 1.14 + ' 1.14)');
    $('eye' + name).innerHTML =
      '<g clip-path="url(#eyeClip' + name + ')">' +
        '<rect x="-60" y="-50" width="125" height="100" fill="#fffaf7"/>' +
        '<g class="iris">' +
          '<ellipse rx="29" ry="33" fill="#2b1613"/><ellipse rx="26.5" ry="30.5" fill="url(#iris)"/>' +
          '<ellipse rx="12" ry="14.5" fill="#1c0d0c"/>' +
          '<ellipse cy="17" rx="15" ry="8" fill="#ffc98c" opacity=".45"/>' +
        '</g>' +
        '<path class="shade" fill="none" stroke="#7a4a48" stroke-width="15" opacity=".25"/>' +
        '<g class="iris">' +
          '<ellipse cx="' + side * -9 + '" cy="-12" rx="8" ry="9.5" fill="#fff"/>' +
          '<circle cx="' + side * 10 + '" cy="12" r="4" fill="#fff" opacity=".85"/>' +
        '</g>' +
      '</g>' +
      '<path class="low" fill="none" stroke="#b8776a" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path class="lash" fill="#2c1917"/>' +
      '<path class="fold" fill="none" stroke="#c08672" stroke-width="2.8" stroke-linecap="round"/>';
    var g = $('eye' + name);
    return {
      side: side, shape: $('eyeShape' + name),
      iris: g.querySelectorAll('.iris'), shade: g.querySelector('.shade'), low: g.querySelector('.low'),
      lash: g.querySelector('.lash'), fold: g.querySelector('.fold')
    };
  }
  var eyes = [makeEye('L', -1), makeEye('R', 1)];

  function mix(a, b, t) { return a + (b - a) * t; }

  function drawEye(e, open, smile, gx, gy) {
    // 위 눈꺼풀 조절점: 감으면 아래로 내려온다
    var u1 = mix(27, -34, open), u2 = mix(27, -42, open);
    var l1 = mix(37, 30, smile), l2 = mix(35, 28, smile);
    var up = 'C-32 ' + u1 + ' 20 ' + u2 + ' 47 5';
    e.shape.setAttribute('d', 'M-43 15 ' + up + ' C36 ' + l2 + ' -16 ' + l1 + ' -43 15Z');
    e.shade.setAttribute('d', 'M-30 ' + mix(18, -4, open) + ' C-12 ' + mix(26, -26, open) + ' 20 ' + mix(26, -30, open) + ' 50 5');
    e.low.setAttribute('d', 'M38 ' + mix(15, 17, open) + ' C26 ' + l2 + ' -4 ' + (l1 - 2) + ' -22 ' + mix(23, 25, open));
    e.low.setAttribute('opacity', open);
    var t = mix(6, 10, open);
    e.lash.setAttribute('d', 'M-45 17 ' + up + ' L59 ' + mix(6, -3, open) +
      ' C52 ' + mix(1, -7, open) + ' 48 ' + mix(-1, -9, open) + ' 44 ' + mix(1, -11, open) +
      ' C20 ' + (u2 - t + mix(4, 0, open)) + ' -28 ' + (u1 - t * 0.6) + ' -45 17Z');
    e.fold.setAttribute('d', 'M-32 ' + mix(4, -15, open) + ' C-14 ' + mix(-2, -41, open) + ' 22 ' + mix(-4, -46, open) + ' 45 ' + mix(-9, -21, open));
    e.fold.setAttribute('opacity', mix(0.35, 0.8, open));
    e.iris.forEach(function (i) { i.setAttribute('transform', 'translate(' + (e.side * gx * 13) + ' ' + (gy * 9 - 1) + ')'); });
  }

  // ---------- 상태 ----------
  // x, y: 시선 (-1~1), smile: 미소 (0~1), tilt: 고개 기울기(도)
  var now = { x: 0, y: 0, hx: 0, hy: 0, smile: 0.35, tilt: 0 };
  var goal = { x: 0, y: 0, smile: 0.35, tilt: 0 };
  var blinkAt = 1.5, blinkT = -1, nextMood = 5, pointed = false;

  function rand(a, b) { return a + Math.random() * (b - a); }

  // 대부분 나를 바라보고, 가끔 내 공책을 내려다보거나 고개를 갸웃하며 웃는다
  function pickMood(t) {
    var r = Math.random();
    if (r < 0.45) { goal = { x: 0, y: 0, smile: 0.35, tilt: rand(-1.5, 1.5) }; nextMood = t + rand(6, 11); }
    else if (r < 0.7) { goal = { x: rand(-0.35, 0.35), y: 0.85, smile: 0.25, tilt: rand(-2, 2) }; nextMood = t + rand(2.5, 4.5); }
    else { goal = { x: 0, y: 0, smile: 1, tilt: (Math.random() < 0.5 ? -1 : 1) * rand(3, 5) }; nextMood = t + rand(4, 7); }
  }

  // 손가락이나 마우스를 움직이면 잠깐 그쪽을 본다
  function lookAt(ev) {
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
  function move(id, x, y) { $(id).setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')'); }

  function draw(t, open) {
    var breath = calm ? 0 : Math.sin(t * 1.5);
    var hx = now.hx, hy = now.hy;
    $('body').setAttribute('transform', 'translate(0 ' + (breath * 2.2).toFixed(2) + ')');
    $('head').setAttribute('transform', 'translate(' + (hx * 5).toFixed(2) + ' ' + (hy * 7 + breath * 3).toFixed(2) + ') rotate(' + now.tilt.toFixed(2) + ' 0 230)');
    // 앞에 있는 것일수록 많이 움직여서 얼굴이 살짝 돌아간 것처럼 보이게 한다
    move('backHair', -hx * 6, -hy * 3);
    move('ears', -hx * 5, -hy * 4);
    move('features', hx * 11, hy * 8);
    move('nose', hx * 4, hy * 3);
    move('frontHair', hx * 6, hy * 5);
    move('hairShadow', hx * 6, hy * 5 + 13);
    move('brows', hx * 11, hy * 8 - now.smile * 4);
    eyes.forEach(function (e) { drawEye(e, open, now.smile, now.x, now.y); });

    var s = now.smile, w = 25 + s * 13;
    $('mouth').setAttribute('d', 'M' + -w + ' ' + (155 - s * 6) + ' C' + -w * 0.5 + ' ' + (160 + s * 6) + ' ' + w * 0.5 + ' ' + (160 + s * 6) + ' ' + w + ' ' + (155 - s * 6));
    $('lipLow').setAttribute('d', 'M-11 ' + (174 + s * 3) + ' Q0 ' + (178 + s * 3) + ' 11 ' + (174 + s * 3));
    document.querySelectorAll('.blush').forEach(function (b) { b.setAttribute('opacity', 0.55 + s * 0.45); });
  }

  var clock = 0, last = 0;
  function frame(ms) {
    var dt = Math.min(0.05, (ms - last) / 1000 || 0);
    last = ms; clock += dt;

    if (clock > nextMood) {
      if (pointed) { pointed = false; goal = { x: 0, y: 0, smile: 0.7, tilt: 0 }; nextMood = clock + 5; }
      else pickMood(clock);
    }
    var ease = function (speed) { return 1 - Math.exp(-dt * speed); };
    now.x += (goal.x - now.x) * ease(9);
    now.y += (goal.y - now.y) * ease(9);
    now.hx += (goal.x - now.hx) * ease(2.5);
    now.hy += (goal.y - now.hy) * ease(2.5);
    now.smile += (goal.smile - now.smile) * ease(3);
    now.tilt += ((calm ? 0 : goal.tilt) - now.tilt) * ease(2);

    // 깜빡임 (가끔 두 번 연속)
    if (blinkT < 0 && clock > blinkAt) blinkT = 0;
    var shut = 0;
    if (blinkT >= 0) {
      blinkT += dt;
      shut = blinkT < 0.07 ? blinkT / 0.07 : blinkT < 0.11 ? 1 : 1 - (blinkT - 0.11) / 0.13;
      if (shut <= 0) { shut = 0; blinkT = -1; blinkAt = clock + (Math.random() < 0.18 ? 0.15 : rand(2.5, 5.5)); }
    }
    // 아래를 볼 때와 웃을 때는 눈이 조금 가늘어진다
    var open = (1 - Math.max(0, now.y) * 0.2 - now.smile * 0.1) * (1 - shut);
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
