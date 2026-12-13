// 미니게임 공통 틀: 목록 화면(허브), 인원 선택, 2D 캔버스, 키 입력, 결과 화면, 최고 기록 저장.
// 각 게임은 js/games/*.js 에서 Game.MiniGames.register(id, 만드는함수) 로 등록한다.
//
// 만드는함수(api) 는 { update(dt), draw(g) } 를 돌려준다. api에 있는 것:
//   api.W, api.H            : 캔버스 크기 (960 x 600, 화면에 맞춰 늘어남)
//   api.players             : 인원 수
//   api.def, api.settings   : GameData.minigames 의 항목과 settings
//   api.down(code)          : 키를 누르고 있는지
//   api.pressed(code)       : 이번 프레임에 키를 새로 눌렀는지
//   api.clicks              : 이번 프레임의 마우스 클릭 [{x, y}] (캔버스 좌표)
//   api.touches             : 지금 화면을 누르고 있는 손가락(또는 누른 마우스) [{id, x, y, sx, sy}]
//                             x, y 는 지금 위치, sx, sy 는 처음 누른 위치 (가상 조이스틱·밀기 조작용)
//   api.mouse               : 마우스 위치 {x, y}
//   api.touchButtons([{ code, label, color, x, y, w, h }])
//                           : 터치 화면에서 보일 버튼 (캔버스 좌표). 누르면 그 키를 누른 것과 같다.
//   api.stick(xMin, xMax, [yMin, yMax]) : 처음 누른 위치(sx, sy)가 그 범위 안인 손가락을 가상 조이스틱으로 읽는다.
//                             { x, y (-1~1), sx, sy } 또는 null. Game.MiniDraw.stick(g, st)로 그릴 수 있다.
//   api.end(result)         : 게임 끝. result = { title, lines: [..], score(1인용 최고 기록용, 선택) }
//   api.best()              : 1인용 최고 기록 (없으면 null)
window.Game = window.Game || {};

(function () {
  var W = 960, H = 600;
  var data = GameData.minigames;

  var registry = {};
  var root, hubEl, playEl, canvas, g, resultEl, detailEl;
  var current = null;     // { def, game, api, ended }
  var keysDown = {}, keysPressed = {}, clicks = [], mouse = { x: 0, y: 0 };
  var pointers = {};   // 누르고 있는 손가락/마우스: pointerId -> {x, y}
  var running = false, lastTime = 0;
  var detailDef = null, detailPlayers = 2;
  var touchEl = null;
  // 터치 화면(휴대폰·태블릿)인지: 터치 버튼을 보여줄지 정한다
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;

  function defOf(id) {
    for (var i = 0; i < data.list.length; i++) if (data.list[i].id === id) return data.list[i];
    return null;
  }

  // ---- 최고 기록 (localStorage, file://에서 막히면 이번 실행 동안만 기억) ----
  var memBest = {};
  var storageOk = (function () {
    try { localStorage.setItem('mg_test', '1'); localStorage.removeItem('mg_test'); return true; } catch { return false; }
  })();
  function getBest(id) {
    if (storageOk) {
      var v = localStorage.getItem('mg_best_' + id);
      return v === null ? null : Number(v);
    }
    return memBest[id] === undefined ? null : memBest[id];
  }
  function setBest(id, v) {
    if (storageOk) { try { localStorage.setItem('mg_best_' + id, String(v)); } catch { memBest[id] = v; } }
    else memBest[id] = v;
  }

  // ---- 화면 만들기 ----
  function build() {
    root = document.getElementById('mg-root');
    root.innerHTML =
      '<div id="mg-hub">' +
        '<header><a class="mg-btn mg-back" href="../">🏠 게임파크</a><h2>몬스터 미니게임</h2>' +
        '<span class="mg-sub">' + (storageOk ? '' : '※ 이 브라우저에서는 최고 기록이 저장되지 않아요 (창을 닫으면 사라짐)') + '</span></header>' +
        '<h3>1인용</h3><div class="mg-grid" id="mg-solo"></div>' +
        '<h3>다인용 <small>한 키보드에서 같이 해요 · P1 ' + data.keys.p1.label + ' / P2 ' + data.keys.p2.label + '</small></h3><div class="mg-grid" id="mg-multi"></div>' +
      '</div>' +
      '<div id="mg-detail" hidden></div>' +
      '<div id="mg-play" hidden>' +
        '<div id="mg-bar"><b id="mg-title"></b><span id="mg-controls"></span><button class="mg-btn mg-esc" id="mg-quit">그만하기 (Esc)</button></div>' +
        '<div id="mg-stage"><canvas id="mg-canvas" width="' + W + '" height="' + H + '"></canvas><div id="mg-touch"></div></div>' +
        '<div id="mg-result" hidden></div>' +
      '</div>';
    hubEl = document.getElementById('mg-hub');
    detailEl = document.getElementById('mg-detail');
    playEl = document.getElementById('mg-play');
    resultEl = document.getElementById('mg-result');
    canvas = document.getElementById('mg-canvas');
    g = canvas.getContext('2d');
    touchEl = document.getElementById('mg-touch');

    document.getElementById('mg-quit').addEventListener('click', function () { if (current) backToHub(); });

    window.addEventListener('keydown', function (e) {
      if (!running) return;
      if (!keysDown[e.code] && !e.repeat) keysPressed[e.code] = true;
      keysDown[e.code] = true;
      if (/^(Arrow|Space|Tab)/.test(e.code) || e.code === 'Space') e.preventDefault();
      onKeyUi(e);
    });
    window.addEventListener('keyup', function (e) { keysDown[e.code] = false; });
    window.addEventListener('blur', function () { keysDown = {}; });
    // 마우스 클릭과 손가락 터치를 함께 받는다 (여러 손가락 동시 터치 가능)
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var p = toCanvas(e);
      clicks.push(p);
      pointers[e.pointerId] = { id: e.pointerId, x: p.x, y: p.y, sx: p.x, sy: p.y };
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch { /* 무시 */ } }
      if (e.pointerType !== 'mouse') mouse = p;   // 터치하면 그 위치를 마우스 위치로
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = toCanvas(e);
      var q = pointers[e.pointerId];
      if (q) { q.x = p.x; q.y = p.y; }
      if (e.pointerType === 'mouse') mouse = p;
    });
    function release(e) { delete pointers[e.pointerId]; }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('resize', fit);
  }

  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }

  function fit() {
    if (!canvas) return;
    var bar = 40;
    var s = Math.min(window.innerWidth / W, (window.innerHeight - bar) / H);
    var stage = document.getElementById('mg-stage');
    stage.style.width = Math.floor(W * s) + 'px';
    stage.style.height = Math.floor(H * s) + 'px';
  }

  function card(def) {
    var ready = !!registry[def.id];
    var el = document.createElement('div');
    el.className = 'mg-card' + (ready ? '' : ' locked');
    var p = def.players[0] === def.players[1] ? def.players[0] + '명' : def.players[0] + '~' + def.players[1] + '명';
    var best = def.players[1] === 1 ? getBest(def.id) : null;
    el.innerHTML = '<b>' + def.name + '</b><span class="mg-ppl">' + p + '</span>' +
      '<p>' + def.desc + '</p>' +
      (ready ? (best !== null ? '<em>최고 기록 ' + best + '</em>' : '') : '<em class="soon">준비 중</em>');
    if (ready) el.addEventListener('click', function () { showDetail(def); });
    return el;
  }

  function renderHub() {
    var solo = document.getElementById('mg-solo'), multi = document.getElementById('mg-multi');
    solo.innerHTML = ''; multi.innerHTML = '';
    data.list.forEach(function (def) { (def.players[1] === 1 ? solo : multi).appendChild(card(def)); });
  }

  function showDetail(def) {
    detailDef = def;
    detailPlayers = def.players[0];
    var html = '<div class="mg-box"><h2>' + def.name + '</h2><p>' + def.desc + '</p>' +
      '<p class="mg-ctl"><b>조작</b> ' + def.controls + '</p>';
    if (def.players[1] > 1) {
      html += '<div class="mg-ppl-pick"><b>인원</b>';
      for (var n = def.players[0]; n <= def.players[1]; n++) html += '<button class="mg-btn mg-n" data-n="' + n + '">' + n + '명</button>';
      html += '</div><div id="mg-keys"></div>';
    } else {
      var best = getBest(def.id);
      html += '<p class="mg-ctl"><b>최고 기록</b> ' + (best === null ? '-' : best) + '</p>';
    }
    html += '<div class="mg-actions"><button class="mg-btn" id="mg-cancel">취소 (Esc)</button><button class="mg-btn mg-go" id="mg-start">시작 (Enter)</button></div></div>';
    detailEl.innerHTML = html;
    detailEl.hidden = false;
    Array.prototype.forEach.call(detailEl.querySelectorAll('.mg-n'), function (b) {
      b.addEventListener('click', function () { detailPlayers = Number(b.getAttribute('data-n')); refreshPick(); });
    });
    document.getElementById('mg-cancel').addEventListener('click', hideDetail);
    document.getElementById('mg-start').addEventListener('click', function () { startGame(detailDef, detailPlayers); });
    refreshPick();
  }

  function refreshPick() {
    if (!detailDef || detailDef.players[1] === 1) return;
    Array.prototype.forEach.call(detailEl.querySelectorAll('.mg-n'), function (b) {
      b.classList.toggle('on', Number(b.getAttribute('data-n')) === detailPlayers);
    });
    var keysEl = document.getElementById('mg-keys');
    var oneKey = !!detailDef.oneKey;   // 키 하나만 쓰는 게임
    var html = '';
    for (var i = 0; i < detailPlayers; i++) {
      var label = oneKey ? data.keys.oneKey[i].label : data.keys['p' + (i + 1)].label;
      html += '<span class="mg-key" style="border-color:' + data.playerColors[i] + '">' +
        '<i style="background:' + data.playerColors[i] + '"></i>P' + (i + 1) + ' ' + Game.MiniDraw.monsterName(data.playerMonsters[i]) + ' · <b>' + label + '</b></span>';
    }
    keysEl.innerHTML = html;
  }

  function hideDetail() { detailEl.hidden = true; detailDef = null; }

  // ---- 게임 진행 ----
  function startGame(def, players) {
    hideDetail();
    hubEl.hidden = true;
    playEl.hidden = false;
    resultEl.hidden = true;
    document.getElementById('mg-title').textContent = def.name + (players > 1 ? ' · ' + players + '명' : '');
    document.getElementById('mg-controls').textContent = def.controls;
    fit();
    keysDown = {}; keysPressed = {}; clicks = [];
    touchEl.innerHTML = '';
    var api = {
      W: W, H: H, players: players, def: def, settings: def.settings || {},
      keys: data.keys, colors: data.playerColors, monsters: data.playerMonsters,
      down: function (code) { return !!keysDown[code]; },
      pressed: function (code) { return !!keysPressed[code]; },
      clicks: [],
      touches: [],
      mouse: mouse,
      best: function () { return getBest(def.id); },
      touchButtons: function (list) { setTouchButtons(list); },
      stick: function (xMin, xMax, yMin, yMax) {
        var R = 60;   // 이만큼 끌면 최대
        for (var i = 0; i < api.touches.length; i++) {
          var t = api.touches[i];
          if (t.sx < xMin || t.sx >= xMax) continue;
          if (yMin !== undefined && (t.sy < yMin || t.sy >= yMax)) continue;
          var dx = (t.x - t.sx) / R, dy = (t.y - t.sy) / R;
          var len = Math.sqrt(dx * dx + dy * dy);
          if (len > 1) { dx /= len; dy /= len; }
          if (len < 0.15) { dx = 0; dy = 0; }   // 살짝 댄 것은 무시
          return { x: dx, y: dy, sx: t.sx, sy: t.sy };
        }
        return null;
      },
      isTouch: isTouch,
      end: function (result) { if (current && current.api === api) finish(result); }  // 이미 나간 게임이 늦게 끝나도 무시
    };
    current = { def: def, players: players, api: api, game: registry[def.id](api), ended: false };
  }

  // 화면 위 터치 버튼: 누르고 있는 동안 그 키를 누른 것으로 친다
  function setTouchButtons(list) {
    touchEl.innerHTML = '';
    if (!isTouch) return;
    list.forEach(function (b) {
      var el = document.createElement('div');
      el.className = 'mg-tbtn';
      el.textContent = b.label || '';
      el.style.left = (b.x / W * 100) + '%';
      el.style.top = (b.y / H * 100) + '%';
      el.style.width = (b.w / W * 100) + '%';
      el.style.height = (b.h / H * 100) + '%';
      if (b.color) el.style.borderColor = b.color;
      function down(e) {
        e.preventDefault();
        if (!keysDown[b.code]) keysPressed[b.code] = true;
        keysDown[b.code] = true;
        el.classList.add('on');
      }
      function up(e) {
        e.preventDefault();
        keysDown[b.code] = false;
        el.classList.remove('on');
      }
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
      touchEl.appendChild(el);
    });
  }

  function finish(result) {
    if (!current || current.ended) return;
    current.ended = true;
    var def = current.def;
    var extra = '';
    if (typeof result.score === 'number' && def.players[1] === 1) {
      var best = getBest(def.id);
      if (best === null || result.score > best) {
        setBest(def.id, result.score);
        extra = '<p class="mg-new">최고 기록 갱신!</p>';
      } else {
        extra = '<p>최고 기록 ' + best + '</p>';
      }
    }
    resultEl.innerHTML = '<div class="mg-box"><h2>' + (result.title || '끝!') + '</h2>' +
      (result.lines || []).map(function (l) { return '<p>' + l + '</p>'; }).join('') + extra +
      '<div class="mg-actions"><button class="mg-btn" id="mg-r-list">목록 (Esc)</button><button class="mg-btn mg-go" id="mg-r-again">다시 하기 (Enter)</button></div></div>';
    // 결과가 바로 넘어가지 않게 잠깐 뒤에 보여준다 (연타하던 키로 넘어가는 것 방지)
    setTimeout(function () {
      if (!current || !current.ended) return;
      resultEl.hidden = false;
      document.getElementById('mg-r-list').addEventListener('click', backToHub);
      document.getElementById('mg-r-again').addEventListener('click', again);
    }, 700);
  }

  function again() { if (current) startGame(current.def, current.players); }

  function backToHub() {
    current = null;
    touchEl.innerHTML = '';
    playEl.hidden = true;
    resultEl.hidden = true;
    hubEl.hidden = false;
    renderHub();
  }

  function onKeyUi(e) {
    if (detailDef && !detailEl.hidden) {
      if (e.code === 'Escape') hideDetail();
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') startGame(detailDef, detailPlayers);
      return;
    }
    if (current) {
      if (current.ended) {
        if (resultEl.hidden) return;
        if (e.code === 'Escape') backToHub();
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') again();
      } else if (e.code === 'Escape') {
        backToHub();
      }
    }
  }

  function loop(t) {
    if (!running) return;
    requestAnimationFrame(loop);
    var dt = Math.min((t - lastTime) / 1000 || 0, 0.05);
    lastTime = t;
    if (!current) { keysPressed = {}; clicks = []; return; }
    var api = current.api;
    api.clicks = clicks;
    api.mouse = mouse;
    api.touches = Object.keys(pointers).map(function (k) { return pointers[k]; });
    if (!current.ended) current.game.update(dt);
    g.save();
    current.game.draw(g);
    g.restore();
    keysPressed = {};
    clicks = [];
  }

  function open() {
    if (!root) build();
    root.hidden = false;
    hubEl.hidden = false;
    playEl.hidden = true;
    detailEl.hidden = true;
    current = null;
    renderHub();
    if (!running) { running = true; lastTime = performance.now(); requestAnimationFrame(loop); }
  }

  Game.MiniGames = {
    register: function (id, factory) {
      if (!defOf(id)) { console.warn('미니게임 데이터에 없는 id:', id); return; }
      registry[id] = factory;
    },
    open: open,
    count: function () { return Object.keys(registry).length; }
  };
})();
