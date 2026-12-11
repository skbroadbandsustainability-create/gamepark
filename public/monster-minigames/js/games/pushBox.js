// 1인용: 상자 블록 밀기. 몽글이가 나무 상자를 밀어 빛나는 목표 칸에 모두 넣으면 다음 단계.
// 상자는 밀기만 할 수 있고 당길 수는 없다. 되돌리기(Z)와 다시 하기(R)가 있다.
// 단계 모양은 data.js 의 settings.levels (# 벽, . 목표, $ 상자, * 목표 위 상자, @ 몽글이, + 목표 위 몽글이)
(function () {
  var D = Game.MiniDraw;
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  Game.MiniGames.register('pushBox', function (api) {
    var s = api.settings;
    var levels = s.levels;
    var idx = 0, cleared = 0, lv, history, moves, winT = 0, face = 1, bump = 0;

    // 터치: 오른쪽 아래 방향 버튼, 왼쪽 아래 되돌리기/다시
    var B = 70, cx = api.W - 30 - B * 1.5, cy = api.H - 30 - B * 1.5;
    api.touchButtons([
      { code: 'ArrowUp', label: '▲', x: cx - B / 2, y: cy - B * 1.5, w: B, h: B },
      { code: 'ArrowDown', label: '▼', x: cx - B / 2, y: cy + B / 2, w: B, h: B },
      { code: 'ArrowLeft', label: '◀', x: cx - B * 1.5, y: cy - B / 2, w: B, h: B },
      { code: 'ArrowRight', label: '▶', x: cx + B / 2, y: cy - B / 2, w: B, h: B },
      { code: 'KeyZ', label: '되돌리기', x: 20, y: api.H - 90, w: 120, h: 70 },
      { code: 'KeyR', label: '다시', x: 150, y: api.H - 90, w: 90, h: 70 },
      { code: 'KeyN', label: '건너뛰기', x: 250, y: api.H - 90, w: 120, h: 70 }
    ]);

    function load(n) {
      var rows = levels[n];
      var W = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      lv = { w: W, h: rows.length, walls: {}, goals: {}, boxes: {}, floor: {}, px: 0, py: 0 };
      rows.forEach(function (r, y) {
        for (var x = 0; x < W; x++) {
          var c = r[x] || ' ', k = x + ',' + y;
          if (c === '#') lv.walls[k] = true;
          if (c === '.' || c === '*' || c === '+') lv.goals[k] = true;
          if (c === '$' || c === '*') lv.boxes[k] = true;
          if (c === '@' || c === '+') { lv.px = x; lv.py = y; }
        }
      });
      // 몽글이가 갈 수 있는 곳만 바닥으로 그린다 (바깥 빈칸은 안 그림)
      var stack = [[lv.px, lv.py]];
      while (stack.length) {
        var p = stack.pop(), key = p[0] + ',' + p[1];
        if (lv.floor[key] || lv.walls[key] || p[0] < 0 || p[1] < 0 || p[0] >= W || p[1] >= lv.h) continue;
        lv.floor[key] = true;
        stack.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
      }
      history = []; moves = 0; winT = 0;
    }
    load(0);

    function solved() {
      for (var k in lv.goals) if (!lv.boxes[k]) return false;
      return true;
    }

    function step(d) {
      var dx = DIRS[d][0], dy = DIRS[d][1];
      if (dx) face = dx;
      var nx = lv.px + dx, ny = lv.py + dy, nk = nx + ',' + ny;
      if (lv.walls[nk]) { bump = 0.15; return; }
      if (lv.boxes[nk]) {
        var bk = (nx + dx) + ',' + (ny + dy);
        if (lv.walls[bk] || lv.boxes[bk]) { bump = 0.15; return; }
        history.push({ px: lv.px, py: lv.py, from: nk, to: bk });
        delete lv.boxes[nk]; lv.boxes[bk] = true;
      } else {
        history.push({ px: lv.px, py: lv.py });
      }
      lv.px = nx; lv.py = ny; moves++;
      if (solved()) winT = 1.2;
    }

    function undo() {
      var h = history.pop();
      if (!h) return;
      lv.px = h.px; lv.py = h.py; moves--;
      if (h.to) { delete lv.boxes[h.to]; lv.boxes[h.from] = true; }
    }

    function finishAll() {
      api.end({ title: cleared + '단계 성공!', lines: cleared >= levels.length ? ['모든 단계를 풀었어요!'] : ['전체 ' + levels.length + '단계 중 ' + cleared + '단계를 풀었어요.'], score: cleared });
    }

    return {
      update: function (dt) {
        bump = Math.max(0, bump - dt);
        if (winT > 0) {
          winT -= dt;
          if (winT <= 0) {
            cleared++;
            if (idx + 1 >= levels.length) { finishAll(); winT = -999; }
            else load(++idx);
          }
          return;
        }
        if (winT < 0) return;
        var k1 = api.keys.p1;
        if (api.pressed('ArrowUp') || api.pressed(k1.up)) step('up');
        else if (api.pressed('ArrowDown') || api.pressed(k1.down)) step('down');
        else if (api.pressed('ArrowLeft') || api.pressed(k1.left)) step('left');
        else if (api.pressed('ArrowRight') || api.pressed(k1.right)) step('right');
        if (api.pressed('KeyZ') || api.pressed('Backspace')) undo();
        if (api.pressed('KeyR')) load(idx);
        // 건너뛰기 (N): 다음 단계로 (성공 수는 늘지 않음). 마지막 단계면 끝
        if (api.pressed('KeyN')) { if (idx + 1 >= levels.length) { finishAll(); winT = -999; } else load(++idx); }
      },
      draw: function (g) {
        g.fillStyle = '#2a2420'; g.fillRect(0, 0, api.W, api.H);
        var cell = Math.min(64, Math.floor(Math.min((api.W - 80) / lv.w, (api.H - 140) / lv.h)));
        var ox = Math.floor((api.W - lv.w * cell) / 2), oy = Math.floor(70 + (api.H - 140 - lv.h * cell) / 2);
        for (var y = 0; y < lv.h; y++) for (var x = 0; x < lv.w; x++) {
          var k = x + ',' + y, px = ox + x * cell, py = oy + y * cell;
          if (lv.walls[k]) D.block(g, px, py, cell, cell, '#7a7a80');
          else if (lv.floor[k]) {
            g.fillStyle = (x + y) % 2 ? '#5a8a3a' : '#629442'; g.fillRect(px, py, cell, cell);
            if (lv.goals[k]) {
              g.fillStyle = '#7fd0ff'; g.globalAlpha = 0.6 + Math.sin(performance.now() / 250) * 0.2;
              g.fillRect(px + cell * 0.3, py + cell * 0.3, cell * 0.4, cell * 0.4); g.globalAlpha = 1;
            }
          }
        }
        for (k in lv.boxes) {
          var p = k.split(','), bx = ox + p[0] * cell, by = oy + p[1] * cell, on = lv.goals[k];
          D.block(g, bx + 3, by + 3, cell - 6, cell - 6, on ? '#d8a840' : '#a0703a');
          g.strokeStyle = on ? '#fff0a0' : '#6a4a24'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(bx + 8, by + 8); g.lineTo(bx + cell - 8, by + cell - 8); g.moveTo(bx + cell - 8, by + 8); g.lineTo(bx + 8, by + cell - 8); g.stroke();
        }
        var shake = bump > 0 ? Math.sin(bump * 80) * 3 : 0;
        g.save();
        g.translate(ox + lv.px * cell + cell / 2 + shake, 0);
        g.scale(face, 1);
        D.monster(g, 'bear', 0, oy + lv.py * cell + cell - 4, cell * 0.9, { bounce: winT > 0 ? Math.abs(Math.sin(winT * 10)) * 8 : 0 });
        g.restore();
        D.text(g, (idx + 1) + ' / ' + levels.length + '단계', 24, 34, 24, '#ffe066');
        D.text(g, '움직인 횟수 ' + moves, api.W / 2, 34, 20, '#fff', 'center');
        D.text(g, api.isTouch ? '' : 'Z 되돌리기 · R 다시 · N 건너뛰기', api.W - 24, 34, 16, '#cfc0a8', 'right');
        if (winT > 0) D.bigText(g, '성공!', api.W / 2, api.H / 2, 64, '#ffe066');
      }
    };
  });
})();
