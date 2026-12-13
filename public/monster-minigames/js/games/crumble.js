// 2명: 무너지는 바닥. 위에서 보는 블록 바닥 위를 움직인다. 밟은 블록은 금이 가다가 잠시 뒤 떨어져 구멍이 된다.
// 구멍 위에 서면 떨어져서 그 판을 진다. 서로 몸으로 밀칠 수 있다. 먼저 정해진 판 수를 이기면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('crumble', function (api) {
    var s = api.settings;
    var COLS = s.cols, ROWS = s.rows, CS = Math.floor(Math.min((api.W - 60) / COLS, (api.H - 110) / ROWS));
    var OX = Math.floor((api.W - COLS * CS) / 2), OY = 80 + Math.floor((api.H - 100 - ROWS * CS) / 2);
    var wins = [0, 0], tiles, ps, state, timer, round = 0, loser = -1, crumbs = [];

    function reset() {
      tiles = [];
      for (var y = 0; y < ROWS; y++) { tiles.push([]); for (var x = 0; x < COLS; x++) tiles[y].push({ crack: -1, fall: 0, gone: false }); }
      ps = [0, 1].map(function (i) {
        return { x: OX + CS * (i === 0 ? 1.5 : COLS - 1.5), y: OY + CS * ROWS / 2, vx: 0, vy: 0, keys: api.keys['p' + (i + 1)],
          color: api.colors[i], monster: api.monsters[i], falling: 0, face: i === 0 ? 1 : -1 };
      });
      state = 'ready'; timer = 1.2; round++; loser = -1;
    }
    reset();

    function tileAt(px, py) {
      var tx = Math.floor((px - OX) / CS), ty = Math.floor((py - OY) / CS);
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return null;
      return tiles[ty][tx];
    }

    function stickOf(i) { return i === 0 ? api.stick(0, api.W / 2) : api.stick(api.W / 2, api.W); }

    return {
      update: function (dt) {
        crumbs.forEach(function (c) { c.t -= dt; c.y += 80 * dt; });
        crumbs = crumbs.filter(function (c) { return c.t > 0; });
        // 블록: 금이 가기 시작하면 crackTime 뒤에 떨어진다
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
          var t = tiles[y][x];
          if (t.crack >= 0 && !t.gone) {
            t.crack += dt;
            if (t.crack >= s.crackTime) {
              t.gone = true;
              for (var k = 0; k < 4; k++) crumbs.push({ x: OX + (x + Math.random()) * CS, y: OY + (y + Math.random()) * CS, t: 0.5 });
            }
          }
          if (t.gone) t.fall = Math.min(1, t.fall + dt * 3);
        }
        if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'play'; return; }
        if (state === 'fall') {
          ps[loser].falling += dt;
          timer -= dt;
          if (timer <= 0) {
            if (wins[1 - loser] >= s.winScore) {
              state = 'done';
              api.end({ title: 'P' + (2 - loser) + ' 승리!', lines: ['P1 ' + wins[0] + ' : ' + wins[1] + ' P2', D.monsterName(ps[1 - loser].monster) + '가 끝까지 버텼어요!'] });
            } else reset();
          }
          return;
        }
        if (state !== 'play') return;

        ps.forEach(function (p, i) {
          var ax = (api.down(p.keys.right) ? 1 : 0) - (api.down(p.keys.left) ? 1 : 0);
          var ay = (api.down(p.keys.down) ? 1 : 0) - (api.down(p.keys.up) ? 1 : 0);
          var st = stickOf(i);
          if (st) { ax = st.x; ay = st.y; }
          var len = Math.sqrt(ax * ax + ay * ay);
          if (len > 1) { ax /= len; ay /= len; }
          if (ax) p.face = ax > 0 ? 1 : -1;
          p.vx += (ax * s.moveSpeed - p.vx) * Math.min(1, dt * 8);
          p.vy += (ay * s.moveSpeed - p.vy) * Math.min(1, dt * 8);
          p.x += p.vx * dt; p.y += p.vy * dt;
          // 바닥 밖으로는 못 나간다 (가장자리는 벽)
          p.x = Math.max(OX + 14, Math.min(OX + COLS * CS - 14, p.x));
          p.y = Math.max(OY + 14, Math.min(OY + ROWS * CS - 14, p.y));
        });
        // 서로 부딪치면 튕겨 낸다 (빠르게 달려온 쪽이 더 세게 민다)
        var a = ps[0], b = ps[1], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, R = CS * 0.7;
        if (d < R) {
          var nx = dx / d, ny = dy / d, o = (R - d) / 2;
          a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
          var rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            var imp = rel * s.bump;
            a.vx -= nx * imp; a.vy -= ny * imp; b.vx += nx * imp; b.vy += ny * imp;
          }
        }
        // 밟은 블록에 금이 간다. 이미 떨어진 구멍 위에 있으면 떨어진다
        ps.forEach(function (p, i) {
          var t = tileAt(p.x, p.y);
          if (!t) return;
          if (t.gone && t.fall > 0.5 && state === 'play') {
            state = 'fall'; loser = i; timer = 1.4; wins[1 - i]++;
          } else if (t.crack < 0) t.crack = 0;
        });
      },
      draw: function (g) {
        g.fillStyle = '#0e1a2c'; g.fillRect(0, 0, api.W, api.H);
        // 아래는 깊은 물
        g.fillStyle = '#16304e'; g.fillRect(OX - 10, OY - 10, COLS * CS + 20, ROWS * CS + 20);
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
          var t = tiles[y][x], X = OX + x * CS, Y = OY + y * CS;
          if (t.gone) {
            // 떨어지는 블록: 작아지며 어두워진다
            if (t.fall < 1) { var sh = CS * (1 - t.fall) * 0.5; g.globalAlpha = 1 - t.fall; D.block(g, X + CS / 2 - sh, Y + CS / 2 - sh, sh * 2, sh * 2, '#6a5a4c'); g.globalAlpha = 1; }
            continue;
          }
          var col = (x + y) % 2 ? '#9a8a70' : '#a8987c';
          var k = t.crack >= 0 ? t.crack / s.crackTime : 0;
          // 금이 갈수록 흔들리고 붉어진다
          var jx = k > 0.5 ? (Math.random() - 0.5) * 3 * k : 0;
          D.block(g, X + jx, Y, CS, CS, k > 0 ? D.shade(k > 0.6 ? '#b07858' : col, -k * 0.25) : col);
          if (k > 0) {
            g.strokeStyle = '#3a2a20'; g.lineWidth = 2; g.beginPath();
            g.moveTo(X + CS * 0.2, Y + CS * 0.3); g.lineTo(X + CS * 0.5, Y + CS * 0.5); g.lineTo(X + CS * 0.4, Y + CS * 0.8);
            if (k > 0.5) { g.moveTo(X + CS * 0.5, Y + CS * 0.5); g.lineTo(X + CS * 0.85, Y + CS * 0.35); }
            g.stroke();
          }
        }
        crumbs.forEach(function (c) { g.fillStyle = '#6a5a4c'; g.fillRect(c.x, c.y, 5, 5); });
        ps.forEach(function (p, i) {
          var f = state === 'fall' && loser === i ? Math.min(1, p.falling * 1.5) : 0;
          if (f >= 1) return;
          g.globalAlpha = 1 - f;
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(p.x, p.y + 4, CS * 0.35 * (1 - f), 6, 0, 0, Math.PI * 2); g.fill();
          D.monster(g, p.monster, p.x, p.y + 6 + f * 40, CS * 1.1 * (1 - f * 0.6));
          g.globalAlpha = 1;
          g.fillStyle = p.color; g.beginPath(); g.moveTo(p.x - 7, p.y - CS * 1.15); g.lineTo(p.x + 7, p.y - CS * 1.15); g.lineTo(p.x, p.y - CS * 1.15 + 9); g.fill();
        });
        D.bigText(g, 'P1 ' + wins[0], 90, 34, 28, api.colors[0]);
        D.bigText(g, wins[1] + ' P2', api.W - 90, 34, 28, api.colors[1]);
        D.text(g, round + '판 · 먼저 ' + s.winScore + '판', api.W / 2, 34, 18, '#fff', 'center');
        if (api.isTouch && state === 'play') { D.stick(g, stickOf(0), api.colors[0]); D.stick(g, stickOf(1), api.colors[1]); }
        if (state === 'ready') D.bigText(g, round === 1 ? '멈추면 발밑이 무너져요!' : round + '판', api.W / 2, api.H / 2, 40, '#ffe066');
        if (state === 'fall') D.bigText(g, 'P' + (2 - loser) + ' 이 판 승리!', api.W / 2, api.H / 2, 40, api.colors[1 - loser]);
      }
    };
  });
})();
