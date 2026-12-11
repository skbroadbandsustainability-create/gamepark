// 다인용(2명): 수정 4목. 번갈아 칸을 골라 수정을 떨어뜨리고, 가로·세로·대각선으로 먼저 4개를 이으면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('connect4', function (api) {
    var s = api.settings;
    var COLS = s.cols, ROWS = s.rows, NEED = s.connect;
    var CELL = Math.min(70, Math.floor(440 / ROWS));
    var bx = (api.W - COLS * CELL) / 2, by = 130;
    var board = [];
    for (var r = 0; r < ROWS; r++) { board.push([]); for (var c = 0; c < COLS; c++) board[r].push(0); }
    var turn = 1;                      // 1 또는 2
    var sel = [Math.floor(COLS / 2), Math.floor(COLS / 2)];
    var dropping = null;               // { col, row, y, vy, who }
    var winLine = null, doneTimer = -1, moves = 0;
    var lastMouse = { x: api.mouse.x, y: api.mouse.y };  // 마우스를 움직였을 때만 칸을 바꾼다
    var ctl = [
      { left: api.keys.p1.left, right: api.keys.p1.right, drop: [api.keys.p1.down, api.keys.p1.a] },
      { left: api.keys.p2.left, right: api.keys.p2.right, drop: [api.keys.p2.down, api.keys.p2.a] }
    ];
    // 수정 색 (P1 붉은 수정, P2 푸른 수정)
    var GEM = [null, api.colors[0], api.colors[1]];

    function landingRow(col) {
      for (var r = ROWS - 1; r >= 0; r--) if (!board[r][col]) return r;
      return -1;
    }

    function findWin(r0, c0, who) {
      var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (var d = 0; d < dirs.length; d++) {
        var line = [[r0, c0]];
        for (var sgn = -1; sgn <= 1; sgn += 2) {
          var r = r0 + dirs[d][0] * sgn, c = c0 + dirs[d][1] * sgn;
          while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === who) {
            line.push([r, c]);
            r += dirs[d][0] * sgn; c += dirs[d][1] * sgn;
          }
        }
        if (line.length >= NEED) return line;
      }
      return null;
    }

    function tryDrop(col) {
      if (dropping || doneTimer >= 0) return;
      var row = landingRow(col);
      if (row < 0) return;
      dropping = { col: col, row: row, y: -1, vy: 0, who: turn };
    }

    function gemAt(g, x, y, color, glow) {
      var m = CELL * 0.14;
      g.save();
      g.translate(x + CELL / 2, y + CELL / 2);
      g.rotate(Math.PI / 4);
      var sz = CELL / 2 - m;
      g.fillStyle = color;
      g.fillRect(-sz / 1.4, -sz / 1.4, sz * 1.41, sz * 1.41);
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.fillRect(-sz / 1.4, -sz / 1.4, sz * 0.6, sz * 0.4);
      if (glow) { g.strokeStyle = '#ffe066'; g.lineWidth = 4; g.strokeRect(-sz / 1.4, -sz / 1.4, sz * 1.41, sz * 1.41); }
      g.restore();
    }

    return {
      update: function (dt) {
        if (doneTimer >= 0) {
          doneTimer -= dt;
          if (doneTimer < 0) {
            if (winLine) api.end({ title: 'P' + winLine.who + ' 승리!', lines: ['P' + winLine.who + ' ' + D.monsterName(api.monsters[winLine.who - 1]) + ' · 수정 ' + NEED + '개 잇기 성공 (' + moves + '수)'] });
            else api.end({ title: '무승부!', lines: ['판이 가득 찼어요.'] });
            doneTimer = -2;
          }
          return;
        }
        if (dropping) {
          dropping.vy += 40 * dt;
          dropping.y += dropping.vy * dt;
          if (dropping.y >= dropping.row) {
            board[dropping.row][dropping.col] = dropping.who;
            moves++;
            var line = findWin(dropping.row, dropping.col, dropping.who);
            if (line) { winLine = { who: dropping.who, cells: line }; doneTimer = 1.5; }
            else if (moves >= ROWS * COLS) doneTimer = 1;
            else turn = 3 - turn;
            dropping = null;
          }
          return;
        }
        // 차례인 사람만 조작한다
        var k = ctl[turn - 1];
        if (api.pressed(k.left)) sel[turn - 1] = (sel[turn - 1] + COLS - 1) % COLS;
        if (api.pressed(k.right)) sel[turn - 1] = (sel[turn - 1] + 1) % COLS;
        if (k.drop.some(function (code) { return api.pressed(code); })) tryDrop(sel[turn - 1]);
        // 마우스: 칸 위로 움직이면 고르고 클릭하면 놓기
        var mc = Math.floor((api.mouse.x - bx) / CELL);
        var moved = api.mouse.x !== lastMouse.x || api.mouse.y !== lastMouse.y;
        lastMouse = { x: api.mouse.x, y: api.mouse.y };
        if (moved && mc >= 0 && mc < COLS && api.mouse.y > by - CELL && api.mouse.y < by + ROWS * CELL) sel[turn - 1] = mc;
        api.clicks.forEach(function (p) {
          var c = Math.floor((p.x - bx) / CELL);
          if (c >= 0 && c < COLS) { sel[turn - 1] = c; tryDrop(c); }
        });
      },
      draw: function (g) {
        g.fillStyle = '#1e2836';
        g.fillRect(0, 0, api.W, api.H);
        // 양쪽 플레이어
        for (var p = 1; p <= 2; p++) {
          var px = p === 1 ? 90 : api.W - 90;
          var mine = turn === p && doneTimer < 0;
          D.monster(g, api.monsters[p - 1], px, 330, mine ? 110 : 90, { bounce: mine ? Math.abs(Math.sin(performance.now() / 200)) * 6 : 0 });
          D.text(g, 'P' + p, px, 370, 22, GEM[p], 'center');
          D.text(g, p === 1 ? 'A D · S' : '← → · ↓', px, 400, 15, '#cfe0ff', 'center');
          if (mine) D.text(g, '차례!', px, 190, 22, '#ffe066', 'center');
        }
        // 판 (돌 블록 틀)
        for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
          D.block(g, bx + c * CELL, by + r * CELL, CELL, CELL, '#6e6e74');
          g.fillStyle = '#20242c';
          g.fillRect(bx + c * CELL + 6, by + r * CELL + 6, CELL - 12, CELL - 12);
        }
        for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
          var w = board[r][c];
          if (!w) continue;
          var glow = winLine && winLine.cells.some(function (cell) { return cell[0] === r && cell[1] === c; });
          gemAt(g, bx + c * CELL, by + r * CELL, GEM[w], glow);
        }
        if (dropping) gemAt(g, bx + dropping.col * CELL, by + dropping.y * CELL, GEM[dropping.who]);
        // 고른 칸 표시
        if (!dropping && doneTimer < 0) {
          var sc = sel[turn - 1];
          g.globalAlpha = 0.85;
          gemAt(g, bx + sc * CELL, by - CELL - 4, GEM[turn]);
          g.globalAlpha = 1;
          g.fillStyle = 'rgba(255,255,255,0.08)';
          g.fillRect(bx + sc * CELL, by, CELL, ROWS * CELL);
        }
        D.text(g, '수정 ' + NEED + '개를 먼저 이으면 승리', api.W / 2, 30, 18, '#cfe0ff', 'center');
      }
    };
  });
})();
