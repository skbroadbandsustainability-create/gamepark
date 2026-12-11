// 1~2명: 몬스터 탁구. 위에서 본 탁구대에서 라켓으로 푸른 수정공을 받아넘긴다.
// 1명이면 오른쪽은 컴퓨터. 먼저 winScore점을 내면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('pingpong', function (api) {
    var s = api.settings;
    var TOP = 90, BOTTOM = api.H - 20;          // 탁구대 위아래 끝
    var PW = 18, R = 11;                         // 라켓 두께, 공 반지름
    var cpu = api.players === 1;
    var pads = [
      { x: 70, y: (TOP + BOTTOM) / 2, score: 0, hop: 0, keys: api.keys.p1 },
      { x: api.W - 70 - PW, y: (TOP + BOTTOM) / 2, score: 0, hop: 0, keys: api.keys.p2 }
    ];
    var ball = { x: api.W / 2, y: (TOP + BOTTOM) / 2, vx: 0, vy: 0, speed: s.ballSpeed, spin: 0 };
    var wait = 1.5, serveTo = Math.random() < 0.5 ? 0 : 1;
    var cpuTarget = ball.y, cpuTimer = 0;
    var flash = { text: '', t: 0, color: '#fff' };
    var hits = 0, done = false;

    function serve() {
      ball.x = api.W / 2;
      ball.y = (TOP + BOTTOM) / 2;
      ball.speed = s.ballSpeed;
      var ang = (Math.random() * 50 - 25) * Math.PI / 180;
      var dir = serveTo === 0 ? -1 : 1;
      ball.vx = Math.cos(ang) * ball.speed * dir;
      ball.vy = Math.sin(ang) * ball.speed;
      hits = 0;
    }

    function clampPad(p) {
      var half = s.paddleH / 2;
      p.y = Math.max(TOP + half, Math.min(BOTTOM - half, p.y));
    }

    function movePad(p, dir, dt) { p.y += dir * s.paddleSpeed * dt; clampPad(p); }

    function moveToward(p, target, speed, dt) {
      var d = target - p.y, step = speed * dt;
      p.y += Math.max(-step, Math.min(step, d));
      clampPad(p);
    }

    function point(winner) {
      pads[winner].score++;
      pads[winner].hop = 1;
      serveTo = 1 - winner;    // 점수를 잃은 쪽으로 서브
      ball.vx = 0; ball.vy = 0;
      var name = winner === 1 && cpu ? '컴퓨터' : 'P' + (winner + 1);
      flash = { text: name + ' 득점!', t: 1.2, color: api.colors[winner] };
      if (pads[winner].score >= s.winScore) {
        done = true;
        setTimeout(function () {
          var title = cpu ? (winner === 0 ? '내가 이겼어요!' : '컴퓨터 승리!') : 'P' + (winner + 1) + ' 승리!';
          api.end({ title: title, lines: [(cpu ? '나' : 'P1') + ' ' + pads[0].score + ' : ' + pads[1].score + ' ' + (cpu ? '컴퓨터' : 'P2')] });
        }, 900);
      } else {
        wait = 1.2;
      }
    }

    function bounceOff(p, dir) {
      // 라켓 가운데에 맞으면 똑바로, 끝에 맞을수록 비스듬히 튄다
      var rel = Math.max(-1, Math.min(1, (ball.y - p.y) / (s.paddleH / 2)));
      var ang = rel * 55 * Math.PI / 180;
      ball.speed = Math.min(s.maxBallSpeed, ball.speed * s.speedUp);
      ball.vx = Math.cos(ang) * ball.speed * dir;
      ball.vy = Math.sin(ang) * ball.speed;
      p.hop = 0.6;
      hits++;
    }

    return {
      update: function (dt) {
        pads.forEach(function (p) { p.hop = Math.max(0, p.hop - dt * 2.5); });
        flash.t = Math.max(0, flash.t - dt);

        // ---- 라켓 조작 ----
        var k1 = pads[0].keys, k2 = pads[1].keys;
        var d1 = (api.down(k1.down) ? 1 : 0) - (api.down(k1.up) ? 1 : 0);
        if (cpu) d1 += (api.down(k2.down) ? 1 : 0) - (api.down(k2.up) ? 1 : 0);  // 혼자면 방향키도 된다
        if (d1) movePad(pads[0], Math.max(-1, Math.min(1, d1)), dt);
        if (!cpu) {
          var d2 = (api.down(k2.down) ? 1 : 0) - (api.down(k2.up) ? 1 : 0);
          if (d2) movePad(pads[1], d2, dt);
        }
        // 터치/마우스 끌기: 왼쪽 절반은 P1, 오른쪽 절반은 P2 (혼자면 화면 어디든 P1)
        api.touches.forEach(function (t) {
          var who = cpu || t.x < api.W / 2 ? 0 : 1;
          moveToward(pads[who], t.y, s.paddleSpeed * 2.2, dt);
        });
        // 컴퓨터: 조금 늦게 반응하고 속도에 한계가 있다
        if (cpu) {
          cpuTimer -= dt;
          if (cpuTimer <= 0) {
            cpuTimer = s.cpuReaction;
            cpuTarget = ball.vx > 0 ? ball.y + (Math.random() - 0.5) * s.paddleH * 0.6 : (TOP + BOTTOM) / 2;
          }
          moveToward(pads[1], cpuTarget, s.cpuSpeed, dt);
        }

        if (done) return;
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) serve();
          return;
        }

        // ---- 공 ----
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.spin += dt * 8;
        if (ball.y - R < TOP) { ball.y = TOP + R; ball.vy = Math.abs(ball.vy); }
        if (ball.y + R > BOTTOM) { ball.y = BOTTOM - R; ball.vy = -Math.abs(ball.vy); }
        var L = pads[0], Rt = pads[1], half = s.paddleH / 2;
        if (ball.vx < 0 && ball.x - R <= L.x + PW && ball.x - R >= L.x - 12 && Math.abs(ball.y - L.y) <= half + R) {
          ball.x = L.x + PW + R;
          bounceOff(L, 1);
        }
        if (ball.vx > 0 && ball.x + R >= Rt.x && ball.x + R <= Rt.x + PW + 12 && Math.abs(ball.y - Rt.y) <= half + R) {
          ball.x = Rt.x - R;
          bounceOff(Rt, -1);
        }
        if (ball.x < -R * 2) point(1);
        else if (ball.x > api.W + R * 2) point(0);
      },

      draw: function (g) {
        // 바닥과 탁구대 (블록 무늬)
        g.fillStyle = '#3a2f28';
        g.fillRect(0, 0, api.W, api.H);
        g.fillStyle = '#2f6f8f';
        g.fillRect(0, TOP, api.W, BOTTOM - TOP);
        g.fillStyle = 'rgba(255,255,255,0.05)';
        for (var bx = 0; bx < api.W; bx += 48) for (var by = TOP; by < BOTTOM; by += 48) {
          if (((bx + by) / 48) % 2 === 0) g.fillRect(bx, by, 48, 48);
        }
        g.fillStyle = '#e8f0ff';
        g.fillRect(0, TOP, api.W, 4);
        g.fillRect(0, BOTTOM - 4, api.W, 4);
        g.fillRect(0, (TOP + BOTTOM) / 2 - 1, api.W, 2);
        // 가운데 네트
        for (var ny = TOP; ny < BOTTOM; ny += 16) {
          g.fillStyle = (ny / 16) % 2 ? '#f4f4f4' : '#cfcfcf';
          g.fillRect(api.W / 2 - 3, ny, 6, 10);
        }

        // 점수판과 몬스터
        for (var i = 0; i < 2; i++) {
          var p = pads[i];
          var cx = i === 0 ? api.W / 2 - 150 : api.W / 2 + 150;
          D.monster(g, api.monsters[i], i === 0 ? 70 : api.W - 70, 78, 62, { bounce: Math.sin(p.hop * Math.PI) * 10 });
          D.bigText(g, String(p.score), cx, 45, 44, api.colors[i]);
          D.text(g, i === 1 && cpu ? '컴퓨터' : 'P' + (i + 1), i === 0 ? 120 : api.W - 120, 40, 18, '#fff', i === 0 ? 'left' : 'right');
          // 라켓 (블록 모양)
          D.block(g, p.x, p.y - s.paddleH / 2, PW, s.paddleH, api.colors[i]);
        }
        D.text(g, '먼저 ' + s.winScore + '점', api.W / 2, 45, 16, '#cfe0ff', 'center');

        // 공: 푸른 수정구슬에 금속 띠
        if (wait <= 0 || done) {
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.beginPath(); g.ellipse(ball.x + 4, ball.y + 6, R, R * 0.7, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#4fb4ff';
          g.beginPath(); g.arc(ball.x, ball.y, R, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#c8d0d8';
          g.lineWidth = 3;
          g.beginPath(); g.ellipse(ball.x, ball.y, R, R * Math.abs(Math.cos(ball.spin)) + 0.5, 0, 0, Math.PI * 2); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.7)';
          g.fillRect(ball.x - R * 0.5, ball.y - R * 0.6, 4, 4);
        }

        if (flash.t > 0) {
          g.globalAlpha = Math.min(1, flash.t * 2);
          D.bigText(g, flash.text, api.W / 2, (TOP + BOTTOM) / 2 - 60, 40, flash.color);
          g.globalAlpha = 1;
        } else if (wait > 0 && !done) {
          D.bigText(g, pads[0].score + pads[1].score === 0 ? '준비!' : '서브!', api.W / 2, (TOP + BOTTOM) / 2 - 60, 40, '#ffe066');
        }
        if (hits >= 5 && !done) D.text(g, hits + '번 랠리!', api.W / 2, BOTTOM - 24, 18, '#ffe066', 'center');
        if (api.isTouch && pads[0].score + pads[1].score === 0 && wait > 0) {
          D.text(g, cpu ? '화면을 위아래로 끌어서 라켓을 움직여요' : '각자 자기 쪽 화면을 위아래로 끌어요', api.W / 2, (TOP + BOTTOM) / 2 + 40, 20, '#fff', 'center');
        }
      }
    };
  });
})();
