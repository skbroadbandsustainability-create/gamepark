// 1인용: 광산 탈출 러너. 꼼지가 저절로 달린다. 바위는 점프로 넘고, 낮게 걸린 들보는 숙여서 피한다.
// 광석을 먹으면 보너스 점수. 부딪히면 끝. 점수 = 달린 거리(m) + 광석 보너스.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('mineRun', function (api) {
    var s = api.settings;
    var FLOOR = api.H - 90, PX = 180;
    var mole = { y: 0, vy: 0, duck: false, ground: true, run: 0 };
    var obs = [], ores = [], floats = [], dust = [];
    var speed = s.startSpeed, dist = 0, bonus = 0, nextObs = 1.4, state = 'play', overT = 0, started = false;

    // 터치: 오른쪽 절반을 누르면 점프, 왼쪽 절반을 누르고 있으면 숙이기 (버튼도 보여 준다)
    api.touchButtons([
      { code: 'ArrowDown', label: '숙이기 ▼', x: 20, y: api.H - 130, w: 200, h: 110 },
      { code: 'Space', label: '점프 ▲', x: api.W - 220, y: api.H - 130, w: 200, h: 110 }
    ]);

    function jumpKey() {
      return api.pressed('Space') || api.pressed(api.keys.p1.up) || api.pressed(api.keys.p2.up) || api.clicks.length > 0;
    }
    function duckKey() { return api.down(api.keys.p1.down) || api.down(api.keys.p2.down); }

    function spawn() {
      // 바위(넘기) 또는 들보(숙이기). 처음에는 바위만, 거리가 늘면 들보와 바위 두 개짜리도 나온다
      var r = Math.random(), x = api.W + 40;
      if (dist > s.beamAfter && r < 0.35) {
        obs.push({ type: 'beam', x: x, w: 90 });
      } else if (dist > s.doubleAfter && r < 0.55) {
        obs.push({ type: 'rock', x: x, w: 46, h: 46 });
        obs.push({ type: 'rock', x: x + 46, w: 46, h: 46 });
      } else {
        var big = Math.random() < 0.4;
        obs.push({ type: 'rock', x: x, w: big ? 56 : 42, h: big ? 56 : 40 });
      }
      // 장애물 사이에 광석을 띄운다 (점프해야 먹을 수 있는 높이도 있다)
      if (Math.random() < s.oreChance) {
        var crystal = Math.random() < 0.2;
        ores.push({ x: x + 220 + Math.random() * 80, y: FLOOR - (Math.random() < 0.5 ? 40 : 150), crystal: crystal });
      }
    }

    function hitBox() {
      // 꼼지 몸통 상자 (숙이면 낮고 넓어진다)
      var h = mole.duck && mole.ground ? 34 : 60;
      return { x1: PX - 22, x2: PX + 22, y2: FLOOR + mole.y, y1: FLOOR + mole.y - h };
    }

    return {
      update: function (dt) {
        floats.forEach(function (f) { f.t -= dt; f.y -= 40 * dt; });
        floats = floats.filter(function (f) { return f.t > 0; });
        dust.forEach(function (p) { p.t -= dt; p.x -= speed * dt * 0.6; p.y += p.vy * dt; p.vy += 300 * dt; });
        dust = dust.filter(function (p) { return p.t > 0; });
        if (state === 'over') {
          overT += dt;
          if (overT > 1) {
            state = 'done';
            var score = Math.floor(dist) + bonus;
            api.end({ title: score + '점!', lines: ['달린 거리 ' + Math.floor(dist) + 'm', '광석 보너스 ' + bonus + '점'], score: score });
          }
          return;
        }
        if (state !== 'play') return;
        if (!started) { if (jumpKey() || duckKey()) started = true; else return; }

        speed = Math.min(s.maxSpeed, speed + s.speedUp * dt);
        dist += speed * dt / 60;   // 60px = 1m
        mole.run += dt * speed / 40;

        // 점프·숙이기
        mole.duck = duckKey();
        if (jumpKey() && mole.ground) { mole.vy = -s.jumpSpeed; mole.ground = false; }
        if (!mole.ground) {
          // 숙이기 키를 누르면 빨리 내려온다
          mole.vy += s.gravity * (mole.duck ? 2.2 : 1) * dt;
          mole.y += mole.vy * dt;
          if (mole.y >= 0) {
            mole.y = 0; mole.vy = 0; mole.ground = true;
            for (var i = 0; i < 5; i++) dust.push({ x: PX + (Math.random() - 0.5) * 30, y: FLOOR, vy: -60 - Math.random() * 80, t: 0.4 });
          }
        }

        // 장애물 만들기: 속도가 빨라지면 간격도 좁아진다 (그래도 점프할 시간은 남긴다)
        nextObs -= dt;
        if (nextObs <= 0) {
          spawn();
          var minGap = Math.max(s.minGapTime, 2 * s.jumpSpeed / s.gravity + 0.15);
          nextObs = minGap + Math.random() * s.extraGapTime;
        }

        var hb = hitBox();
        obs.forEach(function (o) {
          o.x -= speed * dt;
          if (o.type === 'rock') {
            if (hb.x2 > o.x + 4 && hb.x1 < o.x + o.w - 4 && hb.y2 > FLOOR - o.h + 6) state = 'over';
          } else {
            // 들보: 바닥에서 46px 위까지 비어 있다. 숙이지 않으면 머리가 부딪힌다
            if (hb.x2 > o.x + 4 && hb.x1 < o.x + o.w - 4 && hb.y1 < FLOOR - 46) state = 'over';
          }
        });
        ores.forEach(function (o) {
          o.x -= speed * dt;
          if (!o.got && Math.abs(o.x - PX) < 34 && o.y > hb.y1 - 20 && o.y < hb.y2 + 10) {
            o.got = true;
            var p = o.crystal ? s.crystalBonus : s.oreBonus;
            bonus += p;
            floats.push({ x: o.x, y: o.y - 20, text: '+' + p, color: o.crystal ? '#7ad8ff' : '#ffd38a', t: 0.8 });
          }
        });
        obs = obs.filter(function (o) { return o.x + o.w > -20; });
        ores = ores.filter(function (o) { return !o.got && o.x > -20; });
        if (state === 'over') for (var j = 0; j < 12; j++) dust.push({ x: PX + 20, y: FLOOR + mole.y - 30, vy: -200 * Math.random(), t: 0.7 });
      },
      draw: function (g) {
        g.fillStyle = '#231d1a'; g.fillRect(0, 0, api.W, api.H);
        // 갱도 벽 (멀리 있는 기둥이 느리게 지나간다)
        var off = (dist * 60 * 0.4) % 240;
        for (var x = -off; x < api.W; x += 240) {
          g.fillStyle = '#3a2e26'; g.fillRect(x, 70, 26, FLOOR - 70);
          g.fillStyle = '#4a3a2e'; g.fillRect(x - 20, 70, 66, 18);
          g.fillStyle = '#ffcf6a'; g.globalAlpha = 0.5; g.fillRect(x + 8, 110, 10, 12); g.globalAlpha = 1;
        }
        // 천장과 바닥
        var off2 = (dist * 60) % 40;
        for (var bx = -off2; bx < api.W; bx += 40) {
          D.block(g, bx, 30, 40, 40, '#5a4a40');
          D.block(g, bx, FLOOR, 40, 40, '#6a5a4c');
          D.block(g, bx, FLOOR + 40, 40, 50, '#4a3e34');
        }
        // 레일
        g.fillStyle = '#7a6a60'; g.fillRect(0, FLOOR - 4, api.W, 4);
        // 광석
        ores.forEach(function (o) {
          D.block(g, o.x - 14, o.y - 14, 28, 28, '#8a8a90');
          g.fillStyle = o.crystal ? '#58c8ff' : '#e0a878';
          g.fillRect(o.x - 9, o.y - 9, 7, 7); g.fillRect(o.x + 2, o.y - 3, 7, 7); g.fillRect(o.x - 5, o.y + 3, 7, 7);
        });
        // 장애물
        obs.forEach(function (o) {
          if (o.type === 'rock') {
            D.block(g, o.x, FLOOR - o.h, o.w, o.h, '#8a8478');
            g.fillStyle = '#5a564e'; g.fillRect(o.x + 6, FLOOR - o.h + 6, 8, 8);
          } else {
            // 위에서 내려온 나무 들보와 받침 사슬
            g.fillStyle = '#555'; g.fillRect(o.x + 12, 70, 4, FLOOR - 46 - 30 - 70); g.fillRect(o.x + o.w - 16, 70, 4, FLOOR - 46 - 30 - 70);
            D.block(g, o.x, FLOOR - 46 - 30, o.w, 30, '#a0703c');
          }
        });
        dust.forEach(function (p) { g.fillStyle = '#b8a890'; g.fillRect(p.x, p.y, 4, 4); });
        // 꼼지 (숙이면 납작하게)
        var ducking = mole.duck && mole.ground;
        if (ducking) {
          g.save(); g.translate(PX, FLOOR); g.scale(1.25, 0.6);
          D.monster(g, 'mole', 0, 0, 60);
          g.restore();
        } else {
          var bob = mole.ground ? Math.abs(Math.sin(mole.run)) * 4 : 0;
          D.monster(g, 'mole', PX, FLOOR + mole.y, 60, { bounce: bob, blink: state !== 'play' });
        }
        floats.forEach(function (f) { g.globalAlpha = Math.min(1, f.t * 2); D.bigText(g, f.text, f.x, f.y, 22, f.color); });
        g.globalAlpha = 1;
        D.bigText(g, Math.floor(dist) + 'm', api.W / 2, 100, 32);
        if (bonus) D.text(g, '광석 +' + bonus, api.W / 2, 135, 18, '#ffd38a', 'center');
        var rec = api.best();
        if (rec) D.text(g, '최고 ' + rec + '점', api.W - 20, 100, 18, '#fff', 'right');
        if (!started) {
          D.bigText(g, api.isTouch ? '점프 버튼을 눌러 출발!' : 'Space 점프 · ↓ 숙이기', api.W / 2, api.H / 2 - 40, 30, '#ffe066');
          D.text(g, '바위는 점프로 넘고, 들보는 숙여서 지나가요', api.W / 2, api.H / 2 + 5, 18, '#fff', 'center');
        }
      }
    };
  });
})();
