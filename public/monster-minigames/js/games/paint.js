// 2~4명: 블록 땅따먹기. 몬스터가 지나가는 바닥 블록이 내 색으로 칠해진다. 남이 칠한 칸도 다시 칠할 수 있다.
// 가끔 나오는 물감 폭탄을 먹으면 주변이 한꺼번에 칠해진다. 시간이 끝났을 때 칸이 가장 많은 사람이 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('paint', function (api) {
    var s = api.settings;
    var COLS = s.cols, ROWS = s.rows, CS = Math.floor(Math.min((api.W - 40) / COLS, (api.H - 80) / ROWS));
    var OX = Math.floor((api.W - COLS * CS) / 2), OY = 64;
    var grid = [];
    for (var y = 0; y < ROWS; y++) { grid.push([]); for (var x = 0; x < COLS; x++) grid[y].push(-1); }
    var starts = [[1, ROWS - 2], [COLS - 2, ROWS - 2], [1, 1], [COLS - 2, 1]];
    var ps = [];
    for (var i = 0; i < api.players; i++) {
      ps.push({ i: i, cx: starts[i][0], cy: starts[i][1], fx: starts[i][0], fy: starts[i][1], move: 0, dir: null,
        keys: api.keys['p' + (i + 1)], color: api.colors[i], monster: api.monsters[i], count: 0, pop: 0 });
      grid[starts[i][1]][starts[i][0]] = i;
    }
    var bombs = [], bombT = s.bombEvery, time = s.duration, state = 'ready', timer = 1.2, bursts = [];

    // 터치: 2명이면 화면 왼쪽/오른쪽 절반, 3~4명이면 네 귀퉁이를 끌어서 움직인다
    function stickOf(p) {
      if (api.players <= 2) return p.i === 0 ? api.stick(0, api.W / 2) : api.stick(api.W / 2, api.W);
      var left = p.i === 0 || p.i === 2, bottom = p.i < 2;
      return api.stick(left ? 0 : api.W / 2, left ? api.W / 2 : api.W, bottom ? api.H / 2 : 0, bottom ? api.H : api.H / 2);
    }

    function wantDir(p) {
      if (api.down(p.keys.up)) return [0, -1];
      if (api.down(p.keys.down)) return [0, 1];
      if (api.down(p.keys.left)) return [-1, 0];
      if (api.down(p.keys.right)) return [1, 0];
      var st = stickOf(p);
      if (st && (Math.abs(st.x) > 0.35 || Math.abs(st.y) > 0.35)) {
        return Math.abs(st.x) > Math.abs(st.y) ? [st.x > 0 ? 1 : -1, 0] : [0, st.y > 0 ? 1 : -1];
      }
      return null;
    }

    function occupied(x, y, me) {
      return ps.some(function (q) { return q !== me && ((q.cx === x && q.cy === y) || (q.tx === x && q.ty === y)); });
    }

    function paintAt(x, y, who) { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) grid[y][x] = who; }

    function recount() {
      ps.forEach(function (p) { p.count = 0; });
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (grid[y][x] >= 0) ps[grid[y][x]].count++;
    }

    return {
      update: function (dt) {
        bursts.forEach(function (b) { b.t -= dt; });
        bursts = bursts.filter(function (b) { return b.t > 0; });
        ps.forEach(function (p) { p.pop = Math.max(0, p.pop - dt * 4); });
        if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'play'; return; }
        if (state !== 'play') return;
        time -= dt;
        if (time <= 0) {
          time = 0; state = 'done'; recount();
          var order = ps.slice().sort(function (a, b) { return b.count - a.count; });
          var tie = order.length > 1 && order[0].count === order[1].count;
          var lines = order.map(function (p, r) { return (r + 1) + '등 P' + (p.i + 1) + ' ' + D.monsterName(p.monster) + ' · ' + p.count + '칸'; });
          setTimeout(function () { api.end({ title: tie ? '무승부!' : 'P' + (order[0].i + 1) + ' 승리!', lines: lines }); }, 600);
          return;
        }
        // 물감 폭탄
        bombT -= dt;
        if (bombT <= 0 && bombs.length < 2) {
          bombT = s.bombEvery;
          for (var tries = 0; tries < 20; tries++) {
            var bx = Math.floor(Math.random() * COLS), by = Math.floor(Math.random() * ROWS);
            if (!occupied(bx, by, null)) { bombs.push({ x: bx, y: by, t: 0 }); break; }
          }
        }
        bombs.forEach(function (b) { b.t += dt; });

        // 칸 단위로 움직인다: 방향을 누르고 있으면 한 칸씩 계속 간다
        ps.forEach(function (p) {
          if (p.tx !== undefined) {
            p.move += dt / s.stepTime;
            if (p.move >= 1) {
              p.cx = p.tx; p.cy = p.ty; p.tx = p.ty = undefined; p.move = 0;
              paintAt(p.cx, p.cy, p.i);
              bombs = bombs.filter(function (b) {
                if (b.x !== p.cx || b.y !== p.cy) return true;
                for (var yy = -s.bombRadius; yy <= s.bombRadius; yy++)
                  for (var xx = -s.bombRadius; xx <= s.bombRadius; xx++) paintAt(p.cx + xx, p.cy + yy, p.i);
                bursts.push({ x: p.cx, y: p.cy, color: p.color, t: 0.4 });
                p.pop = 1;
                return false;
              });
            }
          }
          if (p.tx === undefined) {
            var d = wantDir(p);
            if (d) {
              var nx = p.cx + d[0], ny = p.cy + d[1];
              if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !occupied(nx, ny, p)) { p.tx = nx; p.ty = ny; p.move = 0; p.dir = d; }
            }
          }
          // 그릴 위치 (부드럽게)
          p.fx = p.tx === undefined ? p.cx : p.cx + (p.tx - p.cx) * p.move;
          p.fy = p.ty === undefined ? p.cy : p.cy + (p.ty - p.cy) * p.move;
        });
        recount();
      },
      draw: function (g) {
        g.fillStyle = '#1c2a22'; g.fillRect(0, 0, api.W, api.H);
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
          var w = grid[y][x];
          D.block(g, OX + x * CS, OY + y * CS, CS, CS, w < 0 ? ((x + y) % 2 ? '#c8c0a8' : '#bdb59c') : api.colors[w]);
        }
        bursts.forEach(function (b) {
          g.globalAlpha = b.t * 2; g.strokeStyle = b.color; g.lineWidth = 6;
          var r = (s.bombRadius + 0.5) * CS * (1.4 - b.t);
          g.strokeRect(OX + (b.x + 0.5) * CS - r, OY + (b.y + 0.5) * CS - r, r * 2, r * 2);
          g.globalAlpha = 1;
        });
        bombs.forEach(function (b) {
          var cx = OX + (b.x + 0.5) * CS, cy = OY + (b.y + 0.5) * CS, sz = CS * 0.36 + Math.sin(b.t * 6) * 2;
          g.fillStyle = '#333'; g.beginPath(); g.arc(cx, cy + 2, sz, 0, Math.PI * 2); g.fill();
          ['#ff6b5a', '#4fa8ff', '#7ad65a', '#ffc94a'].forEach(function (c, k) {
            g.fillStyle = c; g.fillRect(cx - sz * 0.6 + (k % 2) * sz * 0.7, cy - sz * 0.6 + Math.floor(k / 2) * sz * 0.7, sz * 0.5, sz * 0.5);
          });
        });
        ps.forEach(function (p) {
          var cx = OX + (p.fx + 0.5) * CS, bottom = OY + (p.fy + 1) * CS - 3;
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cx - CS * 0.35, bottom - 4, CS * 0.7, 6);
          D.monster(g, p.monster, cx, bottom, CS * 1.25, { bounce: p.pop * 8 + (p.tx !== undefined ? Math.sin(p.move * Math.PI) * 4 : 0) });
          g.strokeStyle = p.color; g.lineWidth = 3; g.strokeRect(OX + p.fx * CS + 2, OY + p.fy * CS + 2, CS - 4, CS - 4);
        });
        // 점수 막대
        var total = COLS * ROWS, bx = 20;
        ps.forEach(function (p) {
          var w = (api.W - 40) * p.count / total;
          g.fillStyle = p.color; g.fillRect(bx, 12, w, 18);
          bx += w;
        });
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(20, 12, api.W - 40, 18);
        ps.forEach(function (p, k) { D.text(g, 'P' + (p.i + 1) + ' ' + p.count, 30 + k * 120, 46, 16, p.color); });
        D.text(g, Math.ceil(time) + '초', api.W - 30, 46, 20, time < 10 ? '#ff9a8a' : '#fff', 'right');
        if (state === 'play' && api.isTouch) ps.forEach(function (p) { D.stick(g, stickOf(p), p.color); });
        if (state === 'ready') D.bigText(g, '준비!', api.W / 2, api.H / 2, 48, '#ffe066');
      }
    };
  });
})();
