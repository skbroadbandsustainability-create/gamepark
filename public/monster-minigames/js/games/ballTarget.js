// 1인용: 몬스터볼 과녁. 옆에서 보는 화면. 각도와 힘을 맞춰 몬스터볼을 던져 세워 둔 과녁을 맞힌다.
// 과녁 가운데일수록 점수가 높다 (5 / 3 / 1점). 공은 10개. 뒤로 갈수록 과녁이 멀어지고, 바람이 불고, 움직인다.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('ballTarget', function (api) {
    var s = api.settings;
    var FLOOR = api.H - 70, HX = 120, HY = FLOOR - 70;   // 던지는 손 위치
    var angle = 45, power = 0, powerDir = 1, charging = false;
    var ball = null, balls = s.balls, score = 0, shot = 0, msg = null, wait = 0, done = false;
    var target = null, wind = 0, trail = [], drag = null, hits = [];

    function newTarget() {
      // 던진 횟수에 따라 어려워진다: 거리, 바람, 위아래로 움직임
      var k = shot / Math.max(1, s.balls - 1);
      target = {
        x: 480 + Math.random() * (180 + 200 * k),
        baseY: FLOOR - 90 - Math.random() * 140 * k,
        r: s.targetR - 12 * k,
        move: shot >= s.moveFrom ? 40 + 40 * k : 0,
        t: Math.random() * 6
      };
      target.y = target.baseY;
      wind = shot >= s.windFrom ? (Math.random() * 2 - 1) * s.maxWind * (0.5 + k * 0.5) : 0;
    }
    newTarget();

    function speedOf(p) { return s.minPower + (s.maxPower - s.minPower) * p; }

    function throwBall(ang, p) {
      var v = speedOf(p), a = ang * Math.PI / 180;
      ball = { x: HX, y: HY, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, rot: 0 };
      balls--; shot++; trail = []; charging = false; power = 0;
    }

    function result(text, color, pts) {
      msg = { text: text, color: color, t: 1.2 };
      score += pts;
      wait = 1.1;
    }

    return {
      update: function (dt) {
        if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
        if (done) return;
        if (target.move) { target.t += dt * 1.6; target.y = target.baseY + Math.sin(target.t) * target.move; }

        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) {
            if (balls <= 0) {
              done = true;
              api.end({ title: score + '점!', lines: ['몬스터볼 ' + s.balls + '개로 ' + score + '점', '가운데 명중 ' + hits.filter(function (h) { return h === 5; }).length + '번'], score: score });
              return;
            }
            newTarget();
          }
          return;
        }

        if (!ball) {
          // 각도: ↑↓ (W S)
          var up = api.down(api.keys.p1.up) || api.down(api.keys.p2.up), down = api.down(api.keys.p1.down) || api.down(api.keys.p2.down);
          angle = Math.max(10, Math.min(80, angle + ((up ? 1 : 0) - (down ? 1 : 0)) * 50 * dt));
          // 힘: Space를 누르고 있으면 힘 막대가 오르내리고, 떼면 던진다
          if (api.down('Space') || api.down(api.keys.p1.a) || api.down(api.keys.p2.a)) {
            charging = true;
            power += powerDir * dt / s.chargeTime;
            if (power >= 1) { power = 1; powerDir = -1; }
            if (power <= 0) { power = 0; powerDir = 1; }
          } else if (charging) {
            throwBall(angle, power);
          }
          // 터치·마우스: 새총처럼 뒤로 끌었다 놓기 (끈 방향의 반대로, 끈 길이만큼 세게)
          var t = api.touches[0];
          if (t && !drag) drag = { sx: t.sx, sy: t.sy };
          if (t && drag) {
            var dx = drag.sx - t.x, dy = drag.sy - t.y, len = Math.sqrt(dx * dx + dy * dy);
            drag.len = len;
            if (len > 15) {
              angle = Math.max(10, Math.min(80, Math.atan2(-dy, dx) * 180 / Math.PI));
              power = Math.min(1, len / s.dragFull);
            }
          }
          if (!t && drag) {
            if (drag.len > 15) throwBall(angle, power);
            drag = null;
          }
          return;
        }

        // 날아가는 공: 중력 + 바람
        var px = ball.x;
        ball.vy += s.gravity * dt;
        ball.vx += wind * dt;
        ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.rot += dt * 8;
        trail.push({ x: ball.x, y: ball.y });
        if (trail.length > 40) trail.shift();
        // 과녁(세워 둔 둥근 판)을 지나가면 맞은 높이로 점수
        if (px < target.x && ball.x >= target.x) {
          var off = Math.abs(ball.y - target.y);
          if (off < target.r) {
            var pts = off < target.r / 3 ? 5 : (off < target.r * 2 / 3 ? 3 : 1);
            hits.push(pts);
            result(pts === 5 ? '명중! +5' : '+' + pts, pts === 5 ? '#ffe066' : '#fff', pts);
            ball = null;
            return;
          }
        }
        if (ball.y > FLOOR || ball.x > api.W + 40 || ball.x < -40) {
          hits.push(0);
          result(ball.x < target.x ? '짧아요!' : '빗나감!', '#ff9a8a', 0);
          ball = null;
        }
      },
      draw: function (g) {
        var sky = g.createLinearGradient(0, 0, 0, api.H);
        sky.addColorStop(0, '#7ec4ff'); sky.addColorStop(1, '#d8f0ff');
        g.fillStyle = sky; g.fillRect(0, 0, api.W, api.H);
        for (var x = 0; x < api.W; x += 40) { D.block(g, x, FLOOR, 40, 20, '#6bbf4e'); D.block(g, x, FLOOR + 20, 40, 50, '#8a6a48'); }
        // 과녁: 기둥 + 둥근 판 (옆에서 본 모습이라 납작한 타원)
        g.fillStyle = '#8a6a48'; g.fillRect(target.x - 4, target.y, 8, FLOOR - target.y);
        var rings = ['#ff6b5a', '#ffffff', '#ff6b5a'];   // 1점 / 3점 / 5점
        [1, 2 / 3, 1 / 3].forEach(function (f, i) {
          g.fillStyle = rings[i];
          g.beginPath(); g.ellipse(target.x, target.y, 12 * f + 4, target.r * f, 0, 0, Math.PI * 2); g.fill();
        });
        g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(target.x, target.y, 5, target.r / 6, 0, 0, Math.PI * 2); g.fill();
        // 던지는 폭실이
        D.monster(g, 'fox', HX - 30, FLOOR, 64, { bounce: ball ? 0 : power * 4 });
        // 조준선: 처음 조금만 보여 준다
        if (!ball && wait <= 0) {
          var v = speedOf(power || 0.5), a = angle * Math.PI / 180;
          for (var i = 1; i <= 6; i++) {
            var tt = i * 0.05;
            g.fillStyle = 'rgba(255,255,255,' + (1 - i / 7) + ')';
            g.fillRect(HX + Math.cos(a) * v * tt + 0.5 * wind * tt * tt - 3, HY - Math.sin(a) * v * tt + 0.5 * s.gravity * tt * tt - 3, 6, 6);
          }
        }
        // 공 꼬리와 공 (푸른 수정구슬 + 금속 띠)
        trail.forEach(function (p, i) { g.fillStyle = 'rgba(120,200,255,' + (i / trail.length * 0.5) + ')'; g.fillRect(p.x - 3, p.y - 3, 6, 6); });
        var bx = ball ? ball.x : HX, by = ball ? ball.y : HY;
        if (ball || wait <= 0) {
          g.fillStyle = '#58c8ff'; g.beginPath(); g.arc(bx, by, 11, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#c8f0ff'; g.fillRect(bx - 6, by - 7, 4, 4);
          g.save(); g.translate(bx, by); g.rotate(ball ? ball.rot : 0);
          g.fillStyle = '#b0b8c0'; g.fillRect(-11, -2, 22, 4); g.restore();
        }
        // 힘 막대
        if (!ball) {
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(30, 140, 26, 220);
          var pc = power < 0.5 ? '#7ad65a' : (power < 0.8 ? '#ffd34a' : '#ff6b5a');
          g.fillStyle = pc; g.fillRect(33, 357 - 214 * power, 20, 214 * power);
          D.text(g, '힘', 43, 125, 16, '#fff', 'center');
          D.text(g, Math.round(angle) + '°', HX + 50, HY - 40, 18, '#fff', 'left');
        }
        // 바람
        if (wind) {
          var wx = api.W / 2, len = wind / s.maxWind * 60;
          D.text(g, '바람', wx, 80, 16, '#fff', 'center');
          g.fillStyle = '#fff'; g.fillRect(Math.min(wx, wx + len), 96, Math.abs(len), 6);
          g.beginPath(); g.moveTo(wx + len + (len > 0 ? 12 : -12), 99); g.lineTo(wx + len, 90); g.lineTo(wx + len, 108); g.fill();
        }
        // 남은 공과 점수
        D.bigText(g, score + '점', api.W / 2, 36, 32);
        for (var b = 0; b < balls; b++) { g.fillStyle = '#58c8ff'; g.beginPath(); g.arc(api.W - 30 - b * 22, 30, 8, 0, Math.PI * 2); g.fill(); }
        var rec = api.best();
        if (rec) D.text(g, '최고 ' + rec + '점', api.W - 20, 60, 16, '#fff', 'right');
        if (msg) { g.globalAlpha = Math.min(1, msg.t * 2); D.bigText(g, msg.text, target.x, target.y - target.r - 30, 30, msg.color); g.globalAlpha = 1; }
        if (shot === 0 && !ball && !charging && !drag) {
          D.text(g, api.isTouch ? '화면을 뒤로 끌었다 놓으면 던져요' : '↑↓ 각도 · Space 누르고 있다가 떼면 던지기', api.W / 2, 140, 20, '#234', 'center');
        }
      }
    };
  });
})();
