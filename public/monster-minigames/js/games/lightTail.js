// 2명: 빛의 꼬리. 두 몬스터가 계속 앞으로 달리고, 지나간 칸은 빛나는 벽이 된다.
// 벽이나 꼬리에 먼저 부딪히면 그 판을 진다. 먼저 winScore판을 이기면 승리.
(function () {
  var D = Game.MiniDraw;
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  Game.MiniGames.register('lightTail', function (api) {
    var s = api.settings;
    var CELL = s.cell;
    var TOP = 60;
    var COLS = Math.floor(api.W / CELL), ROWS = Math.floor((api.H - TOP) / CELL);
    var grid, ps, stepTimer, state, timer, round = 0, msg = '';
    var scores = [0, 0];

    // 터치: 양쪽 아래 구석에 방향 버튼 (P1 왼쪽, P2 오른쪽)
    var B = 62, buttons = [];
    [0, 1].forEach(function (i) {
      var k = api.keys['p' + (i + 1)];
      var cx = i === 0 ? 20 + B * 1.5 : api.W - 20 - B * 1.5, cy = api.H - 20 - B * 1.5;
      buttons.push({ code: k.up, label: '▲', color: api.colors[i], x: cx - B / 2, y: cy - B * 1.5, w: B, h: B });
      buttons.push({ code: k.down, label: '▼', color: api.colors[i], x: cx - B / 2, y: cy + B / 2, w: B, h: B });
      buttons.push({ code: k.left, label: '◀', color: api.colors[i], x: cx - B * 1.5, y: cy - B / 2, w: B, h: B });
      buttons.push({ code: k.right, label: '▶', color: api.colors[i], x: cx + B / 2, y: cy - B / 2, w: B, h: B });
    });
    api.touchButtons(buttons);

    function newRound() {
      round++;
      grid = [];
      for (var y = 0; y < ROWS; y++) { grid.push([]); for (var x = 0; x < COLS; x++) grid[y].push(0); }
      var midY = Math.floor(ROWS / 2);
      ps = [
        { x: 6, y: midY, dir: 'right', next: 'right', alive: true, keys: api.keys.p1 },
        { x: COLS - 7, y: midY, dir: 'left', next: 'left', alive: true, keys: api.keys.p2 }
      ];
      ps.forEach(function (p, i) { grid[p.y][p.x] = i + 1; });
      stepTimer = 0;
      state = 'ready'; timer = 1.5; msg = round + '판';
    }
    newRound();

    function opposite(a, b) { return DIRS[a][0] === -DIRS[b][0] && DIRS[a][1] === -DIRS[b][1]; }

    return {
      update: function (dt) {
        // 방향 입력은 준비 중에도 받는다 (바로 반대 방향으로는 못 돈다)
        ps.forEach(function (p) {
          ['up', 'down', 'left', 'right'].forEach(function (d) {
            if (api.pressed(p.keys[d]) && !opposite(d, p.dir)) p.next = d;
          });
        });
        if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'play'; return; }
        if (state === 'over') {
          timer -= dt;
          if (timer <= 0) {
            var champ = scores[0] >= s.winScore ? 0 : (scores[1] >= s.winScore ? 1 : -1);
            if (champ >= 0) {
              api.end({ title: 'P' + (champ + 1) + ' 승리!', lines: ['P1 ' + scores[0] + ' : ' + scores[1] + ' P2'] });
              state = 'done';
            } else newRound();
          }
          return;
        }
        if (state !== 'play') return;

        // 판이 길어질수록 조금씩 빨라진다
        stepTimer += dt;
        var step = Math.max(s.minStep, s.stepTime - round * 0.004);
        while (stepTimer >= step && state === 'play') {
          stepTimer -= step;
          var heads = ps.map(function (p) {
            p.dir = p.next;
            return { x: p.x + DIRS[p.dir][0], y: p.y + DIRS[p.dir][1] };
          });
          ps.forEach(function (p, i) {
            var h = heads[i];
            if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || grid[h.y][h.x]) p.alive = false;
          });
          // 머리끼리 같은 칸에 들어가면 둘 다 부딪힌 것
          if (heads[0].x === heads[1].x && heads[0].y === heads[1].y) { ps[0].alive = false; ps[1].alive = false; }
          ps.forEach(function (p, i) {
            if (!p.alive) return;
            p.x = heads[i].x; p.y = heads[i].y;
            grid[p.y][p.x] = i + 1;
          });
          if (!ps[0].alive || !ps[1].alive) {
            state = 'over'; timer = 1.6;
            if (!ps[0].alive && !ps[1].alive) msg = '둘 다 부딪혔어요! 무승부';
            else { var w = ps[0].alive ? 0 : 1; scores[w]++; msg = 'P' + (w + 1) + ' 1점!'; }
          }
        }
      },
      draw: function (g) {
        g.fillStyle = '#0e1424'; g.fillRect(0, 0, api.W, api.H);
        g.strokeStyle = 'rgba(120,160,255,0.08)'; g.lineWidth = 1;
        for (var x = 0; x <= COLS; x++) { g.beginPath(); g.moveTo(x * CELL + 0.5, TOP); g.lineTo(x * CELL + 0.5, TOP + ROWS * CELL); g.stroke(); }
        for (var y = 0; y <= ROWS; y++) { g.beginPath(); g.moveTo(0, TOP + y * CELL + 0.5); g.lineTo(COLS * CELL, TOP + y * CELL + 0.5); g.stroke(); }
        g.strokeStyle = '#4a6a9a'; g.lineWidth = 3; g.strokeRect(1.5, TOP + 1.5, COLS * CELL - 3, ROWS * CELL - 3);
        // 꼬리
        for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) {
          var v = grid[y][x];
          if (!v) continue;
          g.fillStyle = api.colors[v - 1];
          g.globalAlpha = 0.85;
          g.fillRect(x * CELL + 2, TOP + y * CELL + 2, CELL - 4, CELL - 4);
        }
        g.globalAlpha = 1;
        // 머리: 몬스터
        ps.forEach(function (p, i) {
          var cx = p.x * CELL + CELL / 2, by = TOP + p.y * CELL + CELL;
          D.monster(g, api.monsters[i], cx, by, CELL * 1.8, { blink: !p.alive });
          if (!p.alive) D.bigText(g, '쾅!', cx, by - CELL * 2.2, 24, '#ffe066');
        });
        // 점수
        D.bigText(g, String(scores[0]), api.W / 2 - 80, 30, 36, api.colors[0]);
        D.bigText(g, String(scores[1]), api.W / 2 + 80, 30, 36, api.colors[1]);
        D.text(g, '먼저 ' + s.winScore + '판', api.W / 2, 30, 15, '#cfe0ff', 'center');
        D.text(g, 'P1', 20, 30, 20, '#fff'); D.text(g, 'P2', api.W - 20, 30, 20, '#fff', 'right');
        if (state === 'ready' || state === 'over') D.bigText(g, msg, api.W / 2, api.H / 2 - 40, 40, '#ffe066');
      }
    };
  });
})();
