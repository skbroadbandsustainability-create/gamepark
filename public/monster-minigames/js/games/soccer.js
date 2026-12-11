// 2명: 몬스터볼 축구. 위에서 보는 1:1 축구. 몸으로 공을 몰고, 킥(F/K)으로 세게 찬다.
// 상대 골대에 넣으면 1점. 먼저 winScore점 또는 시간이 끝났을 때 점수가 높으면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('soccer', function (api) {
    var s = api.settings;
    var L = 30, R = api.W - 30, T = 80, B = api.H - 20;     // 경기장 테두리
    var CY = (T + B) / 2, GOAL = s.goalSize / 2;
    var PR = 24, BR = 12;   // 몬스터/공 반지름
    var ps = [0, 1].map(function (i) {
      return { x: 0, y: 0, vx: 0, vy: 0, score: 0, kick: 0, faceX: i === 0 ? 1 : -1, faceY: 0, hop: 0,
        keys: api.keys['p' + (i + 1)], color: api.colors[i], monster: api.monsters[i] };
    });
    var ball = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
    var time = s.duration, state = 'ready', timer = 1.2, msg = '준비!';

    api.touchButtons([
      { code: api.keys.p1.a, label: '킥', color: api.colors[0], x: 10, y: api.H - 130, w: 110, h: 110 },
      { code: api.keys.p2.a, label: '킥', color: api.colors[1], x: api.W - 120, y: api.H - 130, w: 110, h: 110 }
    ]);

    function kickoff() {
      ps[0].x = L + 150; ps[1].x = R - 150;
      ps.forEach(function (p) { p.y = CY; p.vx = p.vy = 0; });
      ball.x = api.W / 2; ball.y = CY; ball.vx = ball.vy = 0;
    }
    kickoff();

    function finish() {
      var a = ps[0].score, b = ps[1].score;
      api.end({ title: a === b ? '무승부!' : 'P' + (a > b ? 1 : 2) + ' 승리!', lines: ['P1 ' + a + ' : ' + b + ' P2'] });
      state = 'done';
    }

    return {
      update: function (dt) {
        ps.forEach(function (p) { p.kick = Math.max(0, p.kick - dt); p.hop = Math.max(0, p.hop - dt * 2); });
        if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'play'; return; }
        if (state === 'goal') {
          timer -= dt;
          if (timer <= 0) {
            if (ps[0].score >= s.winScore || ps[1].score >= s.winScore || time <= 0) finish();
            else { kickoff(); state = 'ready'; timer = 1; msg = '준비!'; }
          }
          return;
        }
        if (state !== 'play') return;
        time -= dt;
        if (time <= 0) { time = 0; state = 'goal'; timer = 1; msg = '경기 끝!'; return; }

        ps.forEach(function (p, i) {
          var k = p.keys;
          var ax = (api.down(k.right) ? 1 : 0) - (api.down(k.left) ? 1 : 0);
          var ay = (api.down(k.down) ? 1 : 0) - (api.down(k.up) ? 1 : 0);
          var st = api.stick(i === 0 ? 0 : api.W / 2, i === 0 ? api.W / 2 : api.W);
          if (st) { ax = st.x; ay = st.y; }
          var len = Math.sqrt(ax * ax + ay * ay);
          if (len > 1) { ax /= len; ay /= len; }
          if (len > 0.1) { p.faceX = ax / len; p.faceY = ay / len; }
          p.vx += (ax * s.moveSpeed - p.vx) * Math.min(1, dt * 8);
          p.vy += (ay * s.moveSpeed - p.vy) * Math.min(1, dt * 8);
          p.x = Math.max(L + PR, Math.min(R - PR, p.x + p.vx * dt));
          p.y = Math.max(T + PR, Math.min(B - PR, p.y + p.vy * dt));
          // 킥: 공이 가까이 있으면 공 쪽으로 세게 찬다
          if (api.pressed(k.a) && p.kick <= 0) {
            p.kick = s.kickCooldown; p.hop = 0.5;
            var dx = ball.x - p.x, dy = ball.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
            if (d < PR + BR + s.kickReach) {
              ball.vx = dx / d * s.kickPower + p.vx * 0.3;
              ball.vy = dy / d * s.kickPower + p.vy * 0.3;
            }
          }
        });
        // 두 몬스터끼리 겹치지 않게
        var a = ps[0], b = ps[1], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < PR * 2) { var o = (PR * 2 - d) / 2; a.x -= dx / d * o; a.y -= dy / d * o; b.x += dx / d * o; b.y += dy / d * o; }

        // 공: 몸에 닿으면 밀려난다 (드리블)
        ps.forEach(function (p) {
          var dx = ball.x - p.x, dy = ball.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < PR + BR) {
            ball.x = p.x + dx / d * (PR + BR);
            ball.y = p.y + dy / d * (PR + BR);
            var push = Math.max(s.dribble, (p.vx * dx + p.vy * dy) / d * 1.2);
            ball.vx = dx / d * push; ball.vy = dy / d * push;
          }
        });
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        var f = Math.max(0, 1 - s.ballFriction * dt);
        ball.vx *= f; ball.vy *= f;
        ball.spin += Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) * dt / BR;
        // 벽에 튕김 (골대 입구는 뚫려 있다)
        if (ball.y - BR < T) { ball.y = T + BR; ball.vy = Math.abs(ball.vy) * 0.8; }
        if (ball.y + BR > B) { ball.y = B - BR; ball.vy = -Math.abs(ball.vy) * 0.8; }
        var inMouth = Math.abs(ball.y - CY) < GOAL - BR;
        if (!inMouth) {
          if (ball.x - BR < L) { ball.x = L + BR; ball.vx = Math.abs(ball.vx) * 0.8; }
          if (ball.x + BR > R) { ball.x = R - BR; ball.vx = -Math.abs(ball.vx) * 0.8; }
        }
        // 골!
        if (ball.x < L - BR) { ps[1].score++; ps[1].hop = 1; state = 'goal'; timer = 1.5; msg = 'P2 골!'; }
        else if (ball.x > R + BR) { ps[0].score++; ps[0].hop = 1; state = 'goal'; timer = 1.5; msg = 'P1 골!'; }
      },
      draw: function (g) {
        g.fillStyle = '#2a3a2a'; g.fillRect(0, 0, api.W, api.H);
        // 잔디 (블록 줄무늬)
        for (var x = L; x < R; x += 60) { g.fillStyle = ((x - L) / 60) % 2 ? '#5aa83a' : '#62b242'; g.fillRect(x, T, Math.min(60, R - x), B - T); }
        g.strokeStyle = '#eaffea'; g.lineWidth = 3;
        g.strokeRect(L, T, R - L, B - T);
        g.beginPath(); g.moveTo(api.W / 2, T); g.lineTo(api.W / 2, B); g.stroke();
        g.beginPath(); g.arc(api.W / 2, CY, 60, 0, Math.PI * 2); g.stroke();
        g.strokeRect(L, CY - GOAL - 30, 70, s.goalSize + 60);
        g.strokeRect(R - 70, CY - GOAL - 30, 70, s.goalSize + 60);
        // 골대 (그물). 왼쪽은 P1이 지키는 골대, 오른쪽은 P2
        [[L - 26, 0], [R, 1]].forEach(function (gp) {
          g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(gp[0], CY - GOAL, 26, s.goalSize);
          g.strokeStyle = api.colors[gp[1]];   // 자기 골대는 자기 색 g.lineWidth = 5; g.strokeRect(gp[0], CY - GOAL, 26, s.goalSize);
        });
        // 공 그림자 + 몬스터 + 공 (위쪽부터)
        var objs = ps.map(function (p) { return { y: p.y, p: p }; }).concat([{ y: ball.y + BR, ball: true }]);
        objs.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) {
          if (o.ball) {
            g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(ball.x + 3, ball.y + 5, BR, BR * 0.6, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#4fb4ff'; g.beginPath(); g.arc(ball.x, ball.y, BR, 0, Math.PI * 2); g.fill();
            g.strokeStyle = '#c8d0d8'; g.lineWidth = 3;
            g.beginPath(); g.ellipse(ball.x, ball.y, BR, BR * Math.abs(Math.cos(ball.spin)) + 0.5, 0, 0, Math.PI * 2); g.stroke();
          } else {
            var p = o.p;
            D.monster(g, p.monster, p.x, p.y + PR * 0.6, 58, { bounce: Math.sin(p.hop * Math.PI) * 10 });
          }
        });
        // 점수와 시간
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, 0, api.W, 64);
        D.bigText(g, String(ps[0].score), api.W / 2 - 90, 32, 40, api.colors[0]);
        D.bigText(g, String(ps[1].score), api.W / 2 + 90, 32, 40, api.colors[1]);
        D.text(g, Math.ceil(time) + '초', api.W / 2, 32, 22, time < 10 ? '#ff9a8a' : '#fff', 'center');
        D.text(g, 'P1', 20, 32, 20, '#fff'); D.text(g, 'P2', api.W - 20, 32, 20, '#fff', 'right');
        ps.forEach(function (p, i) { D.stick(g, api.stick(i === 0 ? 0 : api.W / 2, i === 0 ? api.W / 2 : api.W), p.color); });
        if (state !== 'play') D.bigText(g, msg, api.W / 2, 150, 48, '#ffe066');
      }
    };
  });
})();
