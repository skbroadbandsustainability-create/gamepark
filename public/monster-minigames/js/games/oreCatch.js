// 2명: 광석 받기 쟁탈. 하늘(동굴 천장)에서 떨어지는 광석을 광차로 받아 점수를 모은다.
// 석탄·철광석·푸른 수정은 점수, 바위는 맞으면 잠깐 어지러워 못 움직인다. 시간이 끝났을 때 점수가 높은 쪽이 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('oreCatch', function (api) {
    var s = api.settings;
    var FLOOR = api.H - 40;
    var ps = [0, 1].map(function (i) {
      return { x: i === 0 ? api.W * 0.3 : api.W * 0.7, vx: 0, score: 0, stun: 0, hop: 0, keys: api.keys['p' + (i + 1)],
        color: api.colors[i], monster: api.monsters[i] };
    });
    var items = [], floats = [], time = s.duration, spawn = 0, state = 'ready', timer = 1.2;
    var KINDS = s.kinds;   // [{ name, color, points, chance, speed, rock }]

    // 터치: 각자 아래 구석에 ◀ ▶ 버튼
    var BW = 96, BH = 96;
    api.touchButtons([
      { code: api.keys.p1.left, label: '◀', color: api.colors[0], x: 10, y: api.H - BH - 10, w: BW, h: BH },
      { code: api.keys.p1.right, label: '▶', color: api.colors[0], x: 20 + BW, y: api.H - BH - 10, w: BW, h: BH },
      { code: api.keys.p2.left, label: '◀', color: api.colors[1], x: api.W - 20 - BW * 2, y: api.H - BH - 10, w: BW, h: BH },
      { code: api.keys.p2.right, label: '▶', color: api.colors[1], x: api.W - 10 - BW, y: api.H - BH - 10, w: BW, h: BH }
    ]);

    function pick() {
      var total = KINDS.reduce(function (a, k) { return a + k.chance; }, 0), r = Math.random() * total;
      for (var i = 0; i < KINDS.length; i++) { r -= KINDS[i].chance; if (r <= 0) return KINDS[i]; }
      return KINDS[0];
    }

    return {
      update: function (dt) {
        ps.forEach(function (p) { p.hop = Math.max(0, p.hop - dt * 3); p.stun = Math.max(0, p.stun - dt); });
        floats.forEach(function (f) { f.t -= dt; f.y -= 50 * dt; });
        floats = floats.filter(function (f) { return f.t > 0; });
        if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'play'; return; }
        if (state !== 'play') return;
        time -= dt;
        if (time <= 0) {
          time = 0; state = 'done';
          var a = ps[0].score, b = ps[1].score;
          setTimeout(function () { api.end({ title: a === b ? '무승부!' : 'P' + (a > b ? 1 : 2) + ' 승리!', lines: ['P1 ' + a + '점 : ' + b + '점 P2'] }); }, 600);
          return;
        }
        // 시간이 지날수록 더 자주 떨어진다
        var k = 1 - time / s.duration;
        spawn -= dt;
        if (spawn <= 0) {
          spawn = s.spawnStart + (s.spawnEnd - s.spawnStart) * k;
          var kind = pick();
          items.push({ kind: kind, x: 40 + Math.random() * (api.W - 80), y: 60, vy: kind.speed * (0.8 + Math.random() * 0.4), rot: Math.random() * 6 });
        }
        ps.forEach(function (p) {
          var dir = 0;
          if (p.stun <= 0) dir = (api.down(p.keys.right) ? 1 : 0) - (api.down(p.keys.left) ? 1 : 0);
          p.vx += (dir * s.moveSpeed - p.vx) * Math.min(1, dt * 10);
          p.x = Math.max(50, Math.min(api.W - 50, p.x + p.vx * dt));
        });
        // 서로 부딪치면 밀어낸다
        var d = ps[1].x - ps[0].x;
        if (Math.abs(d) < 90) { var o = (90 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1); ps[0].x -= o; ps[1].x += o; }
        items.forEach(function (it) {
          it.y += it.vy * dt; it.rot += dt * 3;
          ps.forEach(function (p, i) {
            if (it.dead || Math.abs(it.x - p.x) > 46 || it.y < FLOOR - 70 || it.y > FLOOR - 30) return;
            it.dead = true;
            if (it.kind.rock) {
              p.stun = s.stunTime;
              floats.push({ x: p.x, y: FLOOR - 110, text: '어지러워!', color: '#ff9a8a', t: 0.8 });
            } else {
              p.score += it.kind.points; p.hop = 1;
              floats.push({ x: p.x, y: FLOOR - 110, text: '+' + it.kind.points, color: i === 0 ? api.colors[0] : api.colors[1], t: 0.8 });
            }
          });
          if (it.y > FLOOR) it.dead = true;
        });
        items = items.filter(function (it) { return !it.dead; });
      },
      draw: function (g) {
        // 동굴
        g.fillStyle = '#2a2430'; g.fillRect(0, 0, api.W, api.H);
        for (var x = 0; x < api.W; x += 40) {
          D.block(g, x, 50, 40, 20, '#5a5258');
          D.block(g, x, FLOOR, 40, 40, '#6a6a70');
        }
        // 떨어지는 광석: 돌 블록에 박힌 색 점 / 바위는 뾰족한 회색 덩어리
        items.forEach(function (it) {
          var sz = 30;
          g.save(); g.translate(it.x, it.y); g.rotate(it.kind.rock ? it.rot : 0);
          if (it.kind.rock) {
            g.fillStyle = '#8a8478'; g.fillRect(-sz / 2, -sz / 2, sz, sz);
            g.fillStyle = '#5a564e'; g.fillRect(-sz / 2, -sz / 2, sz, 6); g.fillRect(-4, -sz / 2 - 6, 8, 6);
          } else {
            D.block(g, -sz / 2, -sz / 2, sz, sz, '#8a8a90');
            g.fillStyle = it.kind.color;
            g.fillRect(-9, -9, 7, 7); g.fillRect(3, -4, 7, 7); g.fillRect(-6, 4, 7, 7);
          }
          g.restore();
        });
        // 몬스터와 광차
        ps.forEach(function (p) {
          var dizzy = p.stun > 0;
          D.monster(g, p.monster, p.x, FLOOR - 26, 56, { bounce: Math.sin(p.hop * Math.PI) * 8, blink: dizzy });
          D.block(g, p.x - 46, FLOOR - 40, 92, 34, p.color);
          g.fillStyle = '#333'; g.fillRect(p.x - 36, FLOOR - 8, 14, 8); g.fillRect(p.x + 22, FLOOR - 8, 14, 8);
          if (dizzy) D.text(g, '@ @', p.x, FLOOR - 100, 18, '#ffe066', 'center');
        });
        floats.forEach(function (f) { g.globalAlpha = Math.min(1, f.t * 2); D.bigText(g, f.text, f.x, f.y, 22, f.color); });
        g.globalAlpha = 1;
        // 점수·시간·안내
        D.bigText(g, String(ps[0].score), 80, 26, 32, api.colors[0]);
        D.bigText(g, String(ps[1].score), api.W - 80, 26, 32, api.colors[1]);
        D.text(g, Math.ceil(time) + '초', api.W / 2, 26, 22, time < 10 ? '#ff9a8a' : '#fff', 'center');
        var legend = KINDS.map(function (k) { return k.name + (k.rock ? ' 조심' : ' ' + k.points); }).join(' · ');
        D.text(g, legend, api.W / 2, 90, 14, '#cfc0d8', 'center');
        if (state === 'ready') D.bigText(g, '준비!', api.W / 2, api.H / 2, 48, '#ffe066');
      }
    };
  });
})();
