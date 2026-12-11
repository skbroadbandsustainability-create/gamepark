// 2명: 눈송이 눈싸움. 자기 진영(왼쪽/오른쪽)에서 움직이며 눈덩이를 던져 상대를 맞힌다.
// 눈 블록 벽 뒤에 숨을 수 있고, 벽은 여러 번 맞으면 부서진다. 먼저 winScore번 맞히면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('snowball', function (api) {
    var s = api.settings;
    var TOP = 70, BOTTOM = api.H - 10, MID = api.W / 2;
    var SIZE = 56, HALF = 18;   // 몬스터 크기, 충돌 반폭
    var ps = [0, 1].map(function (i) {
      return { x: i === 0 ? 90 : api.W - 90, y: (TOP + BOTTOM) / 2, dir: i === 0 ? 1 : -1, score: 0, cool: 0, stun: 0, hop: 0,
        keys: api.keys['p' + (i + 1)], color: api.colors[i], monster: api.monsters[i] };
    });
    var walls = [];
    s.walls.forEach(function (w) {
      walls.push({ x: w.x, y: w.y, w: 40, h: 80, hp: s.wallHp });
      walls.push({ x: api.W - w.x - 40, y: w.y, w: 40, h: 80, hp: s.wallHp });
    });
    var balls = [], puffs = [], wait = 1.2, done = false;

    // 터치: 자기 쪽 아래 구석에 '던지기' 버튼, 나머지는 끌어서 움직이기
    api.touchButtons([
      { code: api.keys.p1.a, label: '던지기', color: api.colors[0], x: 10, y: api.H - 130, w: 120, h: 120 },
      { code: api.keys.p2.a, label: '던지기', color: api.colors[1], x: api.W - 130, y: api.H - 130, w: 120, h: 120 }
    ]);

    function hitWall(x, y, r) {
      for (var i = 0; i < walls.length; i++) {
        var w = walls[i];
        if (w.hp > 0 && x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) return w;
      }
      return null;
    }

    function puff(x, y) { for (var i = 0; i < 8; i++) puffs.push({ x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, t: 0.45 }); }

    function move(p, dx, dy, dt) {
      var nx = p.x + dx * s.moveSpeed * dt, ny = p.y + dy * s.moveSpeed * dt;
      var minX = p.dir === 1 ? 20 : MID + 30, maxX = p.dir === 1 ? MID - 30 : api.W - 20;
      nx = Math.max(minX, Math.min(maxX, nx));
      ny = Math.max(TOP + 30, Math.min(BOTTOM - 4, ny));
      if (!hitWall(nx, p.y - HALF, HALF)) p.x = nx;
      if (!hitWall(p.x, ny - HALF, HALF)) p.y = ny;
    }

    return {
      update: function (dt) {
        ps.forEach(function (p) { p.hop = Math.max(0, p.hop - dt * 3); p.cool = Math.max(0, p.cool - dt); p.stun = Math.max(0, p.stun - dt); });
        puffs.forEach(function (f) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; });
        puffs = puffs.filter(function (f) { return f.t > 0; });
        if (wait > 0) { wait -= dt; return; }
        if (done) return;

        ps.forEach(function (p, i) {
          if (p.stun > 0) return;
          var k = p.keys;
          var dx = (api.down(k.right) ? 1 : 0) - (api.down(k.left) ? 1 : 0);
          var dy = (api.down(k.down) ? 1 : 0) - (api.down(k.up) ? 1 : 0);
          var st = api.stick(i === 0 ? 0 : MID, i === 0 ? MID : api.W);
          if (st) { dx = st.x; dy = st.y; }
          if (dx || dy) move(p, dx, dy, dt);
          if ((api.pressed(k.a) || api.down(k.a)) && p.cool <= 0) {
            p.cool = s.throwCooldown;
            balls.push({ x: p.x + p.dir * 26, y: p.y - SIZE * 0.55, vx: p.dir * s.ballSpeed, owner: i });
          }
        });

        balls.forEach(function (b) {
          b.x += b.vx * dt;
          var w = hitWall(b.x, b.y, 7);
          if (w) { w.hp--; b.dead = true; puff(b.x, b.y); return; }
          var target = ps[1 - b.owner];
          if (Math.abs(b.x - target.x) < HALF + 6 && b.y > target.y - SIZE && b.y < target.y + 4) {
            b.dead = true;
            puff(b.x, b.y);
            target.stun = s.stunTime;
            var shooter = ps[b.owner];
            shooter.score++; shooter.hop = 1;
            if (shooter.score >= s.winScore) {
              done = true;
              setTimeout(function () {
                api.end({ title: 'P' + (b.owner + 1) + ' 승리!', lines: ['P1 ' + ps[0].score + ' : ' + ps[1].score + ' P2'] });
              }, 900);
            }
          }
          if (b.x < -20 || b.x > api.W + 20) b.dead = true;
        });
        balls = balls.filter(function (b) { return !b.dead; });
      },
      draw: function (g) {
        // 눈밭
        g.fillStyle = '#eaf4ff'; g.fillRect(0, 0, api.W, api.H);
        g.fillStyle = 'rgba(120,160,210,0.12)';
        for (var x = 0; x < api.W; x += 40) for (var y = TOP; y < api.H; y += 40) if (((x + y) / 40) % 2 === 0) g.fillRect(x, y, 40, 40);
        g.fillStyle = '#9ab8d6'; g.fillRect(MID - 2, TOP, 4, api.H - TOP);
        g.fillStyle = '#5a7a9a'; g.fillRect(0, 0, api.W, TOP);
        // 점수
        ps.forEach(function (p, i) {
          D.bigText(g, String(p.score), i === 0 ? MID - 80 : MID + 80, 36, 40, p.color);
          D.text(g, 'P' + (i + 1), i === 0 ? 20 : api.W - 20, 36, 20, '#fff', i === 0 ? 'left' : 'right');
        });
        D.text(g, '먼저 ' + s.winScore + '번 맞히기', MID, 36, 15, '#e0ecff', 'center');
        // 벽 (눈 블록)
        walls.forEach(function (w) {
          if (w.hp <= 0) return;
          D.block(g, w.x, w.y, w.w, w.h, w.hp >= s.wallHp ? '#ffffff' : (w.hp === 1 ? '#c8d8e8' : '#e0ecf6'));
        });
        // 몬스터 (아래쪽에 있을수록 앞에 그린다)
        ps.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (p) {
          if (p.stun > 0 && Math.floor(p.stun * 12) % 2) return;   // 맞으면 깜빡임
          D.monster(g, p.monster, p.x, p.y, SIZE, { bounce: Math.sin(p.hop * Math.PI) * 12, blink: p.stun > 0 });
          // 쿨타임 바
          if (p.cool > 0) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(p.x - 20, p.y + 6, 40, 4); g.fillStyle = p.color; g.fillRect(p.x - 20, p.y + 6, 40 * (1 - p.cool / s.throwCooldown), 4); }
        });
        // 눈덩이
        balls.forEach(function (b) {
          g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(b.x, b.y + 40, 7, 3, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff'; g.strokeStyle = '#9ab8d6'; g.lineWidth = 2;
          g.beginPath(); g.arc(b.x, b.y, 8, 0, Math.PI * 2); g.fill(); g.stroke();
        });
        puffs.forEach(function (f) { g.fillStyle = 'rgba(255,255,255,' + f.t * 2 + ')'; g.fillRect(f.x - 3, f.y - 3, 6, 6); });
        ps.forEach(function (p, i) { D.stick(g, api.stick(i === 0 ? 0 : MID, i === 0 ? MID : api.W), p.color); });
        if (wait > 0) D.bigText(g, '준비!', MID, api.H / 2, 48, '#3a6a9a');
      }
    };
  });
})();
