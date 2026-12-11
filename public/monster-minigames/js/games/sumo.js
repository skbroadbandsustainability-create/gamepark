// 2명: 섬 밀어내기. 둥근 섬 위에서 부딪쳐 상대를 물에 빠뜨린다. 돌진(F/K)은 세게 밀지만 쿨타임이 있다.
// 판이 길어지면 섬이 조금씩 줄어든다. 먼저 winScore판을 이기면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('sumo', function (api) {
    var s = api.settings;
    var CX = api.W / 2, CY = 340;
    var BR = 28;   // 몬스터 몸 반지름 (충돌용)
    var ps = [0, 1].map(function (i) {
      return { x: 0, y: 0, vx: 0, vy: 0, score: 0, dash: 0, dashT: 0, fall: 0, faceX: i === 0 ? 1 : -1, faceY: 0,
        keys: api.keys['p' + (i + 1)], color: api.colors[i], monster: api.monsters[i] };
    });
    var radius, roundTime, state, timer, round = 0, msg = '';

    api.touchButtons([
      { code: api.keys.p1.a, label: '돌진', color: api.colors[0], x: 10, y: api.H - 130, w: 120, h: 120 },
      { code: api.keys.p2.a, label: '돌진', color: api.colors[1], x: api.W - 130, y: api.H - 130, w: 120, h: 120 }
    ]);

    function newRound() {
      round++;
      radius = s.islandRadius;
      roundTime = 0;
      ps.forEach(function (p, i) {
        p.x = CX + (i === 0 ? -1 : 1) * radius * 0.5; p.y = CY;
        p.vx = p.vy = 0; p.fall = 0; p.dash = 0; p.dashT = 0;
      });
      state = 'ready'; timer = 1.3; msg = round + '판';
    }
    newRound();

    return {
      update: function (dt) {
        if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'play'; return; }
        if (state === 'over') {
          timer -= dt;
          ps.forEach(function (p) { if (p.fall > 0) p.fall += dt; });
          if (timer <= 0) {
            var champ = ps.filter(function (p) { return p.score >= s.winScore; })[0];
            if (champ) {
              var n = ps.indexOf(champ);
              api.end({ title: 'P' + (n + 1) + ' 승리!', lines: ['P1 ' + ps[0].score + ' : ' + ps[1].score + ' P2'] });
              state = 'done';
            } else newRound();
          }
          return;
        }
        if (state !== 'play') return;

        roundTime += dt;
        if (roundTime > s.shrinkAfter) radius = Math.max(s.minRadius, radius - s.shrinkSpeed * dt);

        ps.forEach(function (p, i) {
          var k = p.keys;
          var ax = (api.down(k.right) ? 1 : 0) - (api.down(k.left) ? 1 : 0);
          var ay = (api.down(k.down) ? 1 : 0) - (api.down(k.up) ? 1 : 0);
          var st = api.stick(i === 0 ? 0 : CX, i === 0 ? CX : api.W);
          if (st) { ax = st.x; ay = st.y; }
          var len = Math.sqrt(ax * ax + ay * ay);
          if (len > 1) { ax /= len; ay /= len; }
          if (len > 0.1) { p.faceX = ax / Math.max(len, 1e-6); p.faceY = ay / Math.max(len, 1e-6); }
          p.vx += ax * s.accel * dt;
          p.vy += ay * s.accel * dt;
          p.dash = Math.max(0, p.dash - dt);
          p.dashT = Math.max(0, p.dashT - dt);
          if (api.pressed(k.a) && p.dash <= 0) {
            p.dash = s.dashCooldown; p.dashT = 0.25;
            p.vx += p.faceX * s.dashPower; p.vy += p.faceY * s.dashPower;
          }
          var f = Math.max(0, 1 - s.friction * dt);
          p.vx *= f; p.vy *= f;
          p.x += p.vx * dt; p.y += p.vy * dt;
        });

        // 두 몬스터가 부딪치면 서로 튕겨 낸다 (돌진 중이면 더 세게)
        var a = ps[0], b = ps[1];
        var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < BR * 2) {
          var nx = dx / d, ny = dy / d, overlap = BR * 2 - d;
          a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
          b.x += nx * overlap / 2; b.y += ny * overlap / 2;
          var rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            var bonusA = a.dashT > 0 ? s.dashHitBonus : 1, bonusB = b.dashT > 0 ? s.dashHitBonus : 1;
            var push = rel * s.bounce;
            b.vx += nx * push * bonusA; b.vy += ny * push * bonusA;
            a.vx -= nx * push * bonusB; a.vy -= ny * push * bonusB;
          }
        }

        // 섬 밖으로 나가면 빠진다
        var out = ps.map(function (p) { var ex = p.x - CX, ey = (p.y - CY) * 1.6; return Math.sqrt(ex * ex + ey * ey) > radius; });
        if (out[0] || out[1]) {
          state = 'over'; timer = 1.6;
          ps.forEach(function (p, i) { if (out[i]) p.fall = 0.01; });
          if (out[0] && out[1]) msg = '둘 다 빠졌어요! 무승부';
          else { var w = out[0] ? 1 : 0; ps[w].score++; msg = 'P' + (w + 1) + ' 1점!'; }
        }
      },
      draw: function (g) {
        // 바다
        g.fillStyle = '#2f7fb8'; g.fillRect(0, 0, api.W, api.H);
        g.fillStyle = 'rgba(255,255,255,0.1)';
        for (var wx = 0; wx < api.W; wx += 80) for (var wy = 90; wy < api.H; wy += 60) g.fillRect(wx + (wy % 120) / 3, wy, 34, 3);
        // 섬 (위에서 비스듬히 본 타원)
        g.fillStyle = '#8a6a44';
        g.beginPath(); g.ellipse(CX, CY + 14, radius, radius / 1.6, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#6ab04a';
        g.beginPath(); g.ellipse(CX, CY, radius, radius / 1.6, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
        g.beginPath(); g.ellipse(CX, CY, radius * 0.25, radius * 0.25 / 1.6, 0, 0, Math.PI * 2); g.stroke();
        // 몬스터
        ps.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (p) {
          var sink = Math.min(1, p.fall * 1.5);
          if (sink >= 1) return;
          g.save();
          if (sink > 0) { g.globalAlpha = 1 - sink; }
          D.monster(g, p.monster, p.x, p.y + 20 + sink * 30, 64 * (1 - sink * 0.4), { bounce: p.dashT > 0 ? 6 : 0 });
          g.restore();
          if (p.dash > 0) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(p.x - 20, p.y + 26, 40, 4); g.fillStyle = p.color; g.fillRect(p.x - 20, p.y + 26, 40 * (1 - p.dash / s.dashCooldown), 4); }
        });
        // 점수
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, api.W, 70);
        ps.forEach(function (p, i) {
          D.bigText(g, String(p.score), i === 0 ? CX - 80 : CX + 80, 36, 40, p.color);
          D.text(g, 'P' + (i + 1), i === 0 ? 20 : api.W - 20, 36, 20, '#fff', i === 0 ? 'left' : 'right');
        });
        D.text(g, '먼저 ' + s.winScore + '판', CX, 36, 15, '#e0ecff', 'center');
        ps.forEach(function (p, i) { D.stick(g, api.stick(i === 0 ? 0 : CX, i === 0 ? CX : api.W), p.color); });
        if (state === 'ready' || state === 'over') D.bigText(g, msg, CX, 130, 40, '#ffe066');
      }
    };
  });
})();
