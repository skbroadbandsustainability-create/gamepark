// 1인용: 몬스터 짝 맞추기. 뒤집힌 카드 두 장을 골라 같은 몬스터면 짝이 맞는다.
// 점수 = 기본 점수 - 틀린 횟수와 걸린 시간 (빨리, 적게 틀릴수록 높음)
(function () {
  var D = Game.MiniDraw;
  var SPECIES = ['fox', 'turtle', 'owl', 'mole', 'rabbit', 'wolf', 'cat', 'bear'];

  Game.MiniGames.register('memory', function (api) {
    var s = api.settings;
    var COLS = s.cols, ROWS = s.rows;
    var pairs = (COLS * ROWS) / 2;
    var deck = [];
    for (var i = 0; i < pairs; i++) {
      // 8종 x 단계로 그림을 만든다 (짝이 8개보다 많으면 2단계 모습도 쓴다)
      var id = { sp: SPECIES[i % SPECIES.length], stage: Math.floor(i / SPECIES.length) };
      deck.push(id, id);
    }
    for (i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp; }

    var CW = 104, CH = 120, GAP = 14;
    var bx = (api.W - (COLS * CW + (COLS - 1) * GAP)) / 2;
    var by = 70 + (api.H - 70 - (ROWS * CH + (ROWS - 1) * GAP)) / 2;
    var cards = deck.map(function (d, n) {
      return { sp: d.sp, stage: d.stage, x: bx + (n % COLS) * (CW + GAP), y: by + Math.floor(n / COLS) * (CH + GAP), open: false, done: false, flip: 0, shake: 0 };
    });
    var picked = [], closeTimer = 0, time = 0, misses = 0, found = 0, ended = false;
    var preview = s.previewTime;   // 처음에 잠깐 모두 보여준다
    var sel = 0;                   // 키보드로 고르는 칸

    function choose(c) {
      if (preview > 0 || closeTimer > 0 || c.open || c.done || picked.length >= 2) return;
      c.open = true;
      picked.push(c);
      if (picked.length === 2) {
        var a = picked[0], b = picked[1];
        if (a.sp === b.sp && a.stage === b.stage) {
          a.done = b.done = true;
          found++;
          picked = [];
          if (found === pairs) {
            ended = true;
            var score = Math.max(0, Math.round(s.baseScore - misses * s.missPenalty - time * s.timePenalty));
            setTimeout(function () {
              api.end({ title: score + '점', lines: ['다 찾았어요! ' + time.toFixed(1) + '초 · 틀린 횟수 ' + misses + '번'], score: score });
            }, 600);
          }
        } else {
          misses++;
          closeTimer = s.flipBack;
          a.shake = b.shake = 0.4;
        }
      }
    }

    return {
      update: function (dt) {
        if (ended) return;
        if (preview > 0) {
          preview -= dt;
          cards.forEach(function (c) { c.flip = Math.min(1, c.flip + dt * 6); });
          if (preview <= 0) cards.forEach(function (c) { c.open = false; });
          else return;
        }
        time += dt;
        if (closeTimer > 0) {
          closeTimer -= dt;
          if (closeTimer <= 0) { picked.forEach(function (c) { c.open = false; }); picked = []; }
        }
        cards.forEach(function (c) {
          var target = c.open || c.done ? 1 : 0;
          c.flip += Math.max(-dt * 6, Math.min(dt * 6, target - c.flip));
          c.shake = Math.max(0, c.shake - dt);
        });
        api.clicks.forEach(function (p) {
          cards.forEach(function (c) { if (p.x >= c.x && p.x < c.x + CW && p.y >= c.y && p.y < c.y + CH) choose(c); });
        });
        // 키보드: 방향키/WASD로 고르고 Space/Enter로 뒤집기
        var k1 = api.keys.p1, k2 = api.keys.p2;
        if (api.pressed(k1.left) || api.pressed(k2.left)) sel = (sel + cards.length - 1) % cards.length;
        if (api.pressed(k1.right) || api.pressed(k2.right)) sel = (sel + 1) % cards.length;
        if (api.pressed(k1.up) || api.pressed(k2.up)) sel = (sel + cards.length - COLS) % cards.length;
        if (api.pressed(k1.down) || api.pressed(k2.down)) sel = (sel + COLS) % cards.length;
        if (api.pressed('Space') || api.pressed('Enter')) choose(cards[sel]);
      },
      draw: function (g) {
        g.fillStyle = '#2a4a3a';
        g.fillRect(0, 0, api.W, api.H);
        D.text(g, '시간 ' + time.toFixed(1) + '초', 30, 36, 22, '#fff');
        if (preview > 0) D.bigText(g, '잘 봐 두세요! ' + Math.ceil(preview), api.W / 2, 36, 24, '#ffe066');
        else D.text(g, '찾은 짝 ' + found + ' / ' + pairs, api.W / 2, 36, 22, '#ffe066', 'center');
        D.text(g, '틀린 횟수 ' + misses, api.W - 30, 36, 22, '#fff', 'right');
        cards.forEach(function (c, n) {
          var w = CW * Math.abs(Math.cos(c.flip * Math.PI));   // 뒤집히는 모습: 가로로 줄었다 늘어남
          var front = c.flip > 0.5;
          var ox = c.shake > 0 ? Math.sin(c.shake * 60) * 5 : 0;
          var x = c.x + (CW - w) / 2 + ox;
          if (front) {
            g.fillStyle = c.done ? '#fff6c8' : '#f4f4f4';
            g.fillRect(x, c.y, w, CH);
            if (w > CW * 0.6) {
              D.monster(g, c.sp, c.x + CW / 2 + ox, c.y + CH - 26, 70, { stage: c.stage });
              D.text(g, D.monsterName(c.sp, c.stage), c.x + CW / 2, c.y + CH - 12, 13, '#333', 'center');
            }
          } else {
            D.block(g, x, c.y, w, CH, '#3f6f9a');
            if (w > CW * 0.6) {
              g.fillStyle = '#7fc8ff';   // 뒷면: 푸른 수정 무늬
              g.fillRect(c.x + CW / 2 - 14, c.y + CH / 2 - 14, 28, 28);
              g.fillStyle = '#c8d0d8';
              g.fillRect(c.x + CW / 2 - 18, c.y + CH / 2 - 3, 36, 6);
            }
          }
          if (c.done) { g.strokeStyle = '#ffe066'; g.lineWidth = 4; g.strokeRect(c.x + 2, c.y + 2, CW - 4, CH - 4); }
          if (n === sel && !api.isTouch && preview <= 0) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(c.x - 5, c.y - 5, CW + 10, CH + 10); }
        });
      }
    };
  });
})();
