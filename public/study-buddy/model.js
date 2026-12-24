// 공부 친구의 3D 모델. 외부 모델 파일 없이 코드로 빚는다.
// 좌표: x 오른쪽, y 위, z 앞(나를 보는 쪽). 눈높이는 y = -0.36, 턱 끝은 y = -2.47.
window.BuddyModel = function () {
  'use strict';

  THREE.ColorManagement.legacyMode = false;                 // '#색' 값이 바래지 않고 그대로 보이게

  var SKIN = '#ffdcc9';
  var EYE = { x: 0.86, y: -0.36 };
  var rad = Math.PI / 180;

  function mix(a, b, t) { return a + (b - a) * t; }
  function gauss(d, w) { return Math.exp(-(d * d) / (w * w)); }

  // 표(행: [y, 값...])를 부드러운 곡선으로 이어 읽는다
  function sample(table, y, col) {
    var i = 0, n = table.length;
    while (i < n - 2 && y < table[i + 1][0]) i++;
    var a = table[Math.max(0, i - 1)], b = table[i], c = table[i + 1], d = table[Math.min(n - 1, i + 2)];
    var t = Math.max(0, Math.min(1, (y - b[0]) / (c[0] - b[0])));
    var h = c[0] - b[0];
    var m1 = (c[col] - a[col]) / (c[0] - a[0]) * h, m2 = (d[col] - b[col]) / (d[0] - b[0]) * h;
    var t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[col] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[col] + (t3 - t2) * m2;
  }

  // fn(u, v)가 돌려주는 점으로 곡면을 만든다. uv는 정면에서 비춘 좌표
  function surface(nu, nv, fn, uvBox, flip) {
    var pos = [], uv = [], idx = [];
    for (var j = 0; j <= nv; j++) for (var i = 0; i <= nu; i++) {
      var p = fn(i / nu, j / nv);
      pos.push(p[0], p[1], p[2]);
      if (uvBox) uv.push((p[0] - uvBox[0]) / uvBox[2], (p[1] - uvBox[1]) / uvBox[2]);
      if (i < nu && j < nv) {
        var a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (uvBox) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function canvasTexture(w, h, paint) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    if (paint) paint(c.getContext('2d'));
    return t;
  }

  function mesh(geo, mat, cast, receive) {
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = !!cast; m.receiveShadow = !!receive;
    return m;
  }

  // ---------- 머리 ----------
  // [y, 반너비, 앞 z, 뒤 z, 가운데 z]
  var HEAD = [
    [0.5, 1.90, 1.75, -2.20, -0.20], [0.0, 1.90, 1.72, -2.15, -0.20], [-0.4, 1.87, 1.67, -2.00, -0.15],
    [-0.8, 1.79, 1.69, -1.75, -0.05], [-1.2, 1.66, 1.69, -1.30, 0.10], [-1.6, 1.40, 1.66, -0.70, 0.35],
    [-2.0, 1.00, 1.60, 0.00, 0.70], [-2.25, 0.66, 1.52, 0.55, 0.95], [-2.42, 0.32, 1.40, 0.95, 1.15], [-2.47, 0.0, 1.22, 1.22, 1.22]
  ];
  var TOP = 2.75, CHIN = -2.47;

  function headPoint(u, v) {
    var s = u * 2 - 1;                                    // 앞쪽(코, 입)을 더 촘촘하게 나눈다
    var a = Math.PI * Math.sign(s) * Math.pow(Math.abs(s), 1.45);
    var y = mix(TOP, CHIN, (1 - Math.cos(v * Math.PI)) / 2);
    var w, zf, zb, zc;
    if (y > 0.5) {
      var k = Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.5) / (TOP - 0.5), 2)));
      w = 1.9 * k; zc = -0.2; zf = zc + 1.95 * k; zb = zc - 2 * k;
    } else {
      w = sample(HEAD, y, 1); zf = sample(HEAD, y, 2); zb = sample(HEAD, y, 3); zc = sample(HEAD, y, 4);
    }
    var x = w * Math.sin(a), c = Math.cos(a);
    var z = c > 0 ? zc + (zf - zc) * Math.pow(c, 0.85) : zc + (zc - zb) * c;
    if (c > 0) {
      z -= 0.07 * gauss(Math.abs(x) - EYE.x, 0.5) * gauss(y - EYE.y, 0.4);   // 눈두덩
      z += 0.30 * gauss(x, 0.17) * gauss(y + 0.97, y > -0.97 ? 0.36 : 0.12); // 코
      z += 0.05 * gauss(x, 0.10) * gauss(y + 0.45, 0.35);                    // 콧대
      z += 0.05 * gauss(x, 0.34) * gauss(y + 1.55, 0.09) + 0.06 * gauss(x, 0.24) * gauss(y + 1.72, 0.10); // 입술
      z -= 0.03 * gauss(x, 0.3) * gauss(y + 1.92, 0.10);
    }
    return [x, y, z];
  }

  // ---------- 얼굴 그림 (눈썹, 속눈썹, 입, 볼). 눈 부분은 뚫려서 안쪽 눈알이 보인다 ----------
  var BOX = [-2, -2.5, 4], PX = 1536;
  var faceTex = canvasTexture(PX, PX);
  var lastFace = '';

  function paintFace(open, smile) {
    var key = open.toFixed(2) + '/' + smile.toFixed(2);
    if (key === lastFace) return;
    lastFace = key;
    var g = faceTex.image.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = SKIN; g.fillRect(0, 0, PX, PX);
    // 아래부터는 1 = 1/100칸, y는 아래로 (가운데가 0,0)
    var k = PX / 400;
    g.setTransform(k, 0, 0, k, 200 * k, 150 * k);
    g.lineCap = 'round';

    function glow(x, y, rx, ry, color, alpha) {
      g.save(); g.translate(x, y); g.scale(rx, ry); g.globalAlpha = alpha;
      var r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      r.addColorStop(0, color); r.addColorStop(1, 'rgba(255,130,120,0)');
      g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
    }
    function line(d, color, width, alpha) {
      g.globalAlpha = alpha === undefined ? 1 : alpha;
      g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(d)); g.globalAlpha = 1;
    }
    function fill(d, color, alpha) {
      g.globalAlpha = alpha === undefined ? 1 : alpha;
      g.fillStyle = color; g.fill(new Path2D(d)); g.globalAlpha = 1;
    }

    [-1, 1].forEach(function (side) {
      glow(side * 108, 100, 52, 30, 'rgba(255,125,115,1)', 0.22 + smile * 0.16);
      g.save(); g.scale(side, 1);
      // 눈썹
      g.save(); g.translate(0, -smile * 4);
      fill('M142 -30 C120 -50 84 -52 48 -41 C43 -38 43 -30 47 -27 C78 -38 112 -39 142 -30Z', '#4a302b', 0.92);
      g.restore();

      // 눈: 감으면 위 눈꺼풀이 내려온다
      g.translate(86, 36); g.scale(1.14, 1.14);
      var u1 = mix(27, -34, open), u2 = mix(27, -42, open), l1 = mix(27, mix(37, 30, smile), open), l2 = mix(27, mix(35, 28, smile), open);
      var up = 'C-32 ' + u1 + ' 20 ' + u2 + ' 47 5';
      var shape = 'M-43 15 ' + up + ' C36 ' + l2 + ' -16 ' + l1 + ' -43 15Z';
      g.globalCompositeOperation = 'destination-out';
      fill(shape, '#000');
      g.globalCompositeOperation = 'source-over';
      g.save(); g.clip(new Path2D(shape));
      line('M-43 15 ' + up, '#6b3f45', 15, 0.28);
      g.restore();
      line('M38 ' + mix(15, 17, open) + ' C26 ' + l2 + ' -4 ' + (l1 - 2) + ' -22 ' + mix(23, 25, open), '#a8655a', 2.6, open);
      var t = mix(6, 10, open);
      fill('M-45 17 ' + up + ' L59 ' + mix(6, -3, open) + ' C52 ' + mix(1, -7, open) + ' 48 ' + mix(-1, -9, open) + ' 44 ' + mix(1, -11, open) +
        ' C20 ' + (u2 - t + mix(4, 0, open)) + ' -28 ' + (u1 - t * 0.6) + ' -45 17Z', '#2c1917');
      line('M-32 ' + mix(4, -15, open) + ' C-14 ' + mix(-2, -41, open) + ' 22 ' + mix(-4, -46, open) + ' 45 ' + mix(-9, -21, open), '#b87a66', 2.6, mix(0.35, 0.75, open));
      g.restore();
    });

    // 콧구멍 그늘
    glow(-8, 107, 9, 4, 'rgba(190,100,85,1)', 0.55); glow(8, 107, 9, 4, 'rgba(190,100,85,1)', 0.55);
    // 입
    glow(0, 163, 36, 17, 'rgba(230,105,100,1)', 0.6);
    var w = 25 + smile * 13, y0 = 158 - smile * 7, y1 = 162 + smile * 6;
    line('M' + -w + ' ' + y0 + ' C' + -w * 0.5 + ' ' + y1 + ' ' + w * 0.5 + ' ' + y1 + ' ' + w + ' ' + y0, '#a04a48', 4);
    faceTex.needsUpdate = true;
  }
  paintFace(1, 0.35);

  var root = new THREE.Group(), head = new THREE.Group(), body = new THREE.Group();
  root.add(body, head);
  var PIVOT = new THREE.Vector3(0, -2.0, -0.3);          // 고개가 도는 중심(목)
  head.position.copy(PIVOT);
  var inHead = new THREE.Group();
  inHead.position.copy(PIVOT).negate();
  head.add(inHead);

  var skinMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });
  var faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62, transparent: true });
  inHead.add(mesh(surface(220, 200, headPoint, BOX), faceMat, true, true));

  // ---------- 눈알 ----------
  var irisTex = canvasTexture(256, 256, function (g) {
    g.translate(128, 128);
    g.fillStyle = '#2b1613'; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill();
    var l = g.createLinearGradient(0, -115, 0, 115);
    l.addColorStop(0, '#3a1d17'); l.addColorStop(0.45, '#7d452c'); l.addColorStop(1, '#dc9a62');
    g.fillStyle = l; g.beginPath(); g.arc(0, 0, 113, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,205,150,.22)'; g.lineWidth = 3;
    for (var i = 0; i < 40; i++) { var a = i / 40 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); g.lineTo(Math.cos(a) * 104, Math.sin(a) * 104); g.stroke(); }
    g.fillStyle = 'rgba(255,205,145,.45)'; g.beginPath(); g.ellipse(0, 66, 58, 30, 0, 0, 7); g.fill();
    g.fillStyle = '#180b0a'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill();
  });
  // 눈알 표면에 붙는 둥근 조각 (반지름 r인 공에서 각도 size만큼)
  function cap(r, size) {
    return surface(40, 10, function (u, v) {
      var a = -u * Math.PI * 2, t = Math.max(0.0001, v) * size;
      return [r * Math.sin(t) * Math.cos(a), r * Math.sin(t) * Math.sin(a), r * Math.cos(t)];
    }, [-r * Math.sin(size), -r * Math.sin(size), 2 * r * Math.sin(size)], true);
  }
  var BALL = 1.1, TURN = 0.34;
  var irisGeo = cap(BALL + 0.006, 0.285), lightBig = cap(BALL + 0.02, 0.082), lightSmall = cap(BALL + 0.02, 0.036);
  var whiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf6', roughness: 0.5, emissive: '#fff4ee', emissiveIntensity: 0.22 });
  var irisMat = new THREE.MeshBasicMaterial({ map: irisTex, side: THREE.DoubleSide });
  var glint = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  var eyes = [-1, 1].map(function (side) {
    var ball = new THREE.Group(), d = BALL + 0.09;
    ball.position.set(side * 0.89 - side * Math.sin(TURN) * d, EYE.y, 1.44 - Math.cos(TURN) * d);
    ball.add(mesh(new THREE.SphereGeometry(BALL, 48, 32), whiteMat));
    var look = new THREE.Group();
    look.rotation.order = 'YXZ';
    var iris = mesh(irisGeo, irisMat); iris.scale.set(1, 1.12, 1);
    var g1 = mesh(lightBig, glint), g2 = mesh(lightSmall, glint);
    // 두 눈의 반짝임은 같은 방향(왼쪽 위)에 맺힌다
    g1.rotation.set(-0.12, -0.10, 0); g2.rotation.set(0.11, 0.10, 0);
    look.add(iris, g1, g2);
    ball.add(look);
    inHead.add(ball);
    return { side: side, look: look };
  });

  // ---------- 귀 ----------
  var earIn = new THREE.MeshStandardMaterial({ color: '#f0ab97', roughness: 0.7 });
  [-1, 1].forEach(function (side) {
    var e = new THREE.Group();
    var outer = mesh(new THREE.SphereGeometry(1, 32, 24), skinMat, true, true);
    outer.scale.set(0.12, 0.46, 0.29);
    var rim = mesh(new THREE.TorusGeometry(0.27, 0.055, 12, 40), skinMat, false, true);
    rim.rotation.y = Math.PI / 2; rim.scale.set(0.85, 1.4, 1); rim.position.set(side * 0.09, 0.03, 0);
    var inner = mesh(new THREE.SphereGeometry(1, 24, 16), earIn, false, true);
    inner.scale.set(0.06, 0.3, 0.17); inner.position.set(side * 0.085, 0.02, 0.01);
    e.add(outer, rim, inner);
    e.position.set(side * 1.96, -0.5, -0.1);
    e.rotation.set(-0.12, -side * 0.45, side * -0.1);
    inHead.add(e);
  });

  // ---------- 머리카락 ----------
  // 정수리에서 각도 a(0 = 앞, 90 = 오른쪽)로 내려오는 길. p: 0 정수리, 1 머리 옆 가장 넓은 곳, 그 아래는 늘어진다
  function onHair(a, p, lift) {
    var c = Math.cos(a), back = Math.max(0, -c), R, y, th = Math.min(p, 1) * Math.PI / 2;
    R = Math.sin(th); y = 0.75 + 2.4 * Math.cos(th);
    if (p > 1) { y = 0.75 - (p - 1) * 2; R = 1 - (0.05 + 0.27 * back) * (p - 1) * (p - 1); }
    var n = new THREE.Vector3(Math.sin(a) * Math.max(R, 0.05), p < 1 ? Math.cos(th) : 0, c * Math.max(R, 0.05)).normalize();
    return {
      p: new THREE.Vector3(2.08 * R * Math.sin(a), y, -0.2 + (c > 0 ? 2.02 : 2.2) * R * c - 0.4 * Math.pow(Math.cos(th), 2)).addScaledVector(n, lift),
      n: n
    };
  }

  var hairPos = [], hairCol = [], hairIdx = [];
  var dark = new THREE.Color('#3a2320'), light = new THREE.Color('#76503f');

  // 가운데가 도톰하고 끝이 뾰족한 머리 가닥 하나
  function lock(path, width, thick, tone) {
    var N = 18, M = 10, base = hairPos.length / 3, pts = [], i, j;
    for (i = 0; i <= N; i++) pts.push(path(i / N));
    for (i = 0; i <= N; i++) {
      var t = i / N;
      var tan = pts[Math.min(N, i + 1)].p.clone().sub(pts[Math.max(0, i - 1)].p).normalize();
      var side = new THREE.Vector3().crossVectors(tan, pts[i].n).normalize();
      var nor = new THREE.Vector3().crossVectors(side, tan).normalize();
      var shape = (0.3 + 0.7 * Math.sin(Math.min(1, t / 0.55) * Math.PI / 2)) * Math.pow(1 - Math.pow(t, 3.2), 0.8);
      var col = dark.clone().lerp(light, tone + 0.28 * Math.sin(t * Math.PI));
      for (j = 0; j < M; j++) {
        var q = j / M * Math.PI * 2, cx = Math.cos(q), sy = Math.sin(q);
        var v = pts[i].p.clone().addScaledVector(side, cx * width * shape).addScaledVector(nor, sy * thick * shape * (sy > 0 ? 1 : 0.4));
        hairPos.push(v.x, v.y, v.z); hairCol.push(col.r, col.g, col.b);
        if (i < N) {
          var a0 = base + i * M + j, a1 = base + i * M + (j + 1) % M;
          hairIdx.push(a0, a1, a0 + M, a1, a1 + M, a0 + M);
        }
      }
    }
  }
  // deg0에서 시작해 deg1로 휘어 y 높이까지 내려오는 가닥
  function strand(deg0, deg1, yTip, lift, width, thick, tone, flick) {
    var end = yTip < 0.75 ? 1 + (0.75 - yTip) / 2 : Math.acos((yTip - 0.75) / 2.4) / (Math.PI / 2);
    lock(function (t) {
      return onHair(mix(deg0, deg1, t * t) * rad, mix(0.03, end, t), lift * Math.sin(Math.min(1, t * 2.5) * Math.PI / 2) + (flick || 0) * Math.pow(t, 5));
    }, width, thick, tone);
  }

  // 매번 같은 머리 모양이 나오도록 정해진 순서의 난수를 쓴다
  var seed = 7;
  function rnd(a, b) { seed = (seed * 16807) % 2147483647; return mix(a, b, seed / 2147483647); }

  var d;
  // 뒤와 옆: 아래 겹 → 위 겹
  for (d = 82; d <= 278; d += 9) {
    var side = Math.abs(d - 180) / 98;                    // 0 뒤, 1 귀 앞
    strand(d, d + rnd(-5, 5), side > 0.72 ? rnd(0.0, 0.12) : mix(-1.75, -0.95, side) + rnd(-0.12, 0.12), 0.04, 0.3, 0.13, rnd(0, 0.15), 0.05);
    strand(d + 4, d + 4 + rnd(-8, 8), side > 0.72 ? rnd(0.15, 0.4) : mix(-1.0, -0.35, side) + rnd(-0.15, 0.15), 0.12, 0.3, 0.14, rnd(0.08, 0.28), 0.12);
    strand(d, d + rnd(-10, 10), rnd(0.3, 0.9), 0.19, 0.27, 0.13, rnd(0.12, 0.34), 0.16);
  }
  // 앞머리: [시작 각도, 끝 각도, 끝 높이, 너비]. 가르마는 오른쪽 8도
  [[4, -11, 0.38, 0.27], [-8, -25, 0.18, 0.28], [-22, -39, 0.06, 0.28], [-37, -53, 0.02, 0.27], [-52, -65, -0.12, 0.25], [-68, -74, -0.62, 0.2],
    [13, 27, 0.26, 0.27], [25, 41, 0.05, 0.28], [39, 54, 0.02, 0.27], [53, 65, -0.12, 0.25], [68, 74, -0.62, 0.2]
  ].forEach(function (b) { strand(b[0], b[1], b[2], 0.06, b[3], 0.13, rnd(0.08, 0.2), 0.05); });
  [[0, -18, 0.62, 0.22], [-16, -33, 0.42, 0.24], [-31, -47, 0.36, 0.24], [-46, -60, 0.3, 0.24], [-62, -71, 0.1, 0.22], [-76, -80, 0.0, 0.24],
    [17, 34, 0.5, 0.24], [32, 48, 0.36, 0.24], [47, 60, 0.3, 0.24], [62, 71, 0.1, 0.22], [76, 80, 0.0, 0.24]
  ].forEach(function (b) { strand(b[0], b[1], b[2], 0.15, b[3], 0.13, rnd(0.18, 0.36), 0.08); });
  // 정수리에서 살짝 뻗친 가닥
  [[-60, 0.5], [75, 0.42], [170, 0.4]].forEach(function (h) {
    var a = h[0] * rad, len = h[1];
    lock(function (t) {
      return { p: new THREE.Vector3(Math.sin(a) * len * t * 1.3, 3.08 + len * Math.sin(t * 2.1) * 0.75, -0.55 + Math.cos(a) * len * t), n: new THREE.Vector3(-Math.sin(a) * 0.6, 1, -Math.cos(a) * 0.6).normalize() };
    }, 0.1, 0.06, 0.25);
  });

  var hairGeo = new THREE.BufferGeometry();
  hairGeo.setAttribute('position', new THREE.Float32BufferAttribute(hairPos, 3));
  hairGeo.setAttribute('color', new THREE.Float32BufferAttribute(hairCol, 3));
  hairGeo.setIndex(hairIdx);
  hairGeo.computeVertexNormals();
  inHead.add(mesh(hairGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, side: THREE.DoubleSide }), true, true));
  // 가닥 사이로 두피가 비치지 않게 받쳐 주는 속머리
  inHead.add(mesh(surface(96, 40, function (u, v) {
    var a = (u * 2 - 1) * Math.PI, deg = Math.abs(a) / rad;
    var s = Math.max(0, Math.min(1, (deg - 50) / 35)), b = Math.max(0, Math.min(1, (deg - 95) / 25));
    var q = onHair(a, v * (0.66 + 0.5 * s * s * (3 - 2 * s) + 0.85 * b * b * (3 - 2 * b)), -0.02).p;
    return [q.x, q.y, q.z];
  }), new THREE.MeshStandardMaterial({ color: '#3a2320', roughness: 0.7, side: THREE.DoubleSide }), true, true));

  // ---------- 목과 옷 ----------
  body.add(mesh(surface(48, 12, function (u, v) {
    var a = (u * 2 - 1) * Math.PI, y = mix(-1.3, -4.4, v), r = 0.76 + 0.3 * Math.pow(Math.max(0, v - 0.45), 2);
    return [r * Math.sin(a), y, -0.35 + r * 0.95 * Math.cos(a)];
  }), skinMat, false, true));

  // [y, 반너비, 앞뒤 두께, 가운데 z]
  var TORSO = [[-2.75, 0.70, 0.55, -0.45], [-3.0, 1.0, 0.74, -0.45], [-3.25, 1.95, 1.0, -0.45], [-3.55, 2.75, 1.2, -0.42], [-4.0, 3.3, 1.35, -0.4], [-4.7, 3.6, 1.5, -0.35], [-6, 3.7, 1.6, -0.3], [-9, 3.7, 1.6, -0.3]];
  function torsoPoint(x, y) {                             // 가슴 앞면 위의 점
    var w = sample(TORSO, y, 1), k = Math.min(1, Math.abs(x) / w);
    return new THREE.Vector3(x, y, sample(TORSO, y, 3) + sample(TORSO, y, 2) * Math.pow(1 - k * k, 0.4));
  }
  var V = { top: -3.02, tip: -4.75, half: 1.12 };         // 니트의 브이넥
  var clothTex = canvasTexture(1024, 1024, function (g) {
    var k = 1024 / 8;
    g.fillStyle = '#86a3cb'; g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = 'rgba(60,85,130,.13)'; g.lineWidth = 3;
    for (var x = 0; x < 1024; x += 11) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
    g.setTransform(k, 0, 0, k, 512, 2.5 * -k);            // x 가운데 0, y는 아래로 양수
    g.fillStyle = '#fffdfa'; g.beginPath(); g.moveTo(-1.6, 2.5); g.lineTo(-V.half, -V.top); g.lineTo(0, -V.tip); g.lineTo(V.half, -V.top); g.lineTo(1.6, 2.5); g.fill();
    g.strokeStyle = '#cfc6cc'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, 2.5); g.lineTo(0, -V.tip); g.stroke();
    g.fillStyle = '#e4dcdd'; g.beginPath(); g.arc(0.09, 4.05, 0.06, 0, 7); g.fill();
  });
  var clothMat = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.95 });
  body.add(mesh(surface(120, 60, function (u, v) {
    var a = (u * 2 - 1) * Math.PI, y = mix(-2.75, -9, v * v), c = Math.cos(a);
    return [sample(TORSO, y, 1) * Math.sin(a), y, sample(TORSO, y, 3) + sample(TORSO, y, 2) * Math.sign(c) * Math.pow(Math.abs(c), 0.8)];
  }, [-4, -10.5, 8]), clothMat, true, true));
  // 브이넥 테두리
  var trim = [];
  for (d = -12; d <= 12; d++) { var f = Math.abs(d) / 12; trim.push(torsoPoint(Math.sign(d) * V.half * f, mix(V.tip, V.top, f)).add(new THREE.Vector3(0, 0, 0.02))); }
  body.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trim), 80, 0.085, 10), new THREE.MeshStandardMaterial({ color: '#5d78a4', roughness: 0.95 }), true, true));

  // 셔츠 깃: 목을 감싸고 앞에서 뾰족하게 접힌다
  var shirt = new THREE.MeshStandardMaterial({ color: '#fffdfa', roughness: 0.85, side: THREE.DoubleSide });
  [-1, 1].forEach(function (s) {
    body.add(mesh(surface(40, 10, function (u, v) {
      var a = mix(3, 180, u) * rad, front = Math.pow(1 - u, 5);
      var y0 = -2.68 - 0.42 * Math.pow(1 - u, 3), r0 = 0.86;
      var drop = 0.42 + 0.2 * front, out = 0.34 + 0.22 * front;
      var fold = Math.sin(v * Math.PI) * 0.06;
      var a1 = a + v * front * 0.42;                      // 깃 끝이 바깥으로 벌어진다
      var r = r0 + v * out + fold;
      return [s * r * Math.sin(a1), y0 - v * drop + fold, -0.36 + r * Math.cos(a1) * (1 + 0.12 * front)];
    }), shirt, true, true));
  });

  return {
    root: root, head: head, body: body, paintFace: paintFace,
    look: function (x, y) {
      eyes.forEach(function (e) { e.look.rotation.set(y * 0.09, e.side * TURN + x * 0.13, 0); });
    }
  };
};
