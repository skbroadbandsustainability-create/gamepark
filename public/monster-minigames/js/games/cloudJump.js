// 1인용: 깡총이 구름점프. 깡총이가 구름을 밟을 때마다 저절로 튀어 오른다. 좌우로 움직여 더 높이!
// 화면 양옆은 이어져 있다 (왼쪽 끝으로 나가면 오른쪽에서 나옴). 아래로 떨어지면 끝.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('cloudJump', function (api) {
    var s = api.settings;
    var rabbit = { x: api.W / 2, y: api.H - 120, vy: -s.jumpSpeed, face: 1 };
    var clouds = [], camY = 0, topCloud = api.H - 60, best = 0, over = false, overT = 0, sparks = [];

    function addCloud(y) {
      var h = Math.max(0, -y) / 100;   // 높이(m)에 따라 어려워진다
      var w = Math.max(s.minCloudW, s.cloudW - h * 0.4);
      var c = { x: 40 + Math.random() * (api.W - 80 - w), y: y, w: w, type: 'normal', vx: 0, broken: false, spring: false };
      var r = Math.random();
      if (h > 20 && r < Math.min(0.3, h / 300)) c.type = 'break';
      else if (h > 10 && r < Math.min(0.55, 0.2 + h / 300)) { c.type = 'move'; c.vx = (Math.random() < 0.5 ? -1 : 1) * (60 + Math.min(120, h)); }
      if (c.type !== 'break' && Math.random() < s.springChance) c.spring = true;
      clouds.push(c);
    }
    // 처음 구름: 발밑에 하나 깔고 위로 채운다
    clouds.push({ x: api.W / 2 - 60, y: api.H - 60, w: 120, type: 'normal', vx: 0, broken: false, spring: false });
    function fill() {
      while (topCloud > camY - 200) {
        var h = Math.max(0, -topCloud) / 100;
        topCloud -= s.gapMin + Math.random() * (Math.min(s.gapMax, s.gapMin + 30 + h * 1.5) - s.gapMin);
        addCloud(topCloud);
      }
    }
    fill();

    return {
      update: function (dt) {
        sparks.forEach(function (p) { p.t -= dt; p.y += 60 * dt; });
        sparks = sparks.filter(function (p) { return p.t > 0; });
        if (over) {
          overT += dt;
          if (overT > 1) { api.end({ title: best + 'm!', lines: ['깡총이가 ' + best + 'm까지 뛰어올랐어요.'], score: best }); over = false; overT = -999; }
          return;
        }
        // 좌우 이동: 키보드, 또는 화면 왼쪽/오른쪽 절반을 누르고 있기
        var dx = 0;
        if (api.down(api.keys.p1.left) || api.down(api.keys.p2.left)) dx -= 1;
        if (api.down(api.keys.p1.right) || api.down(api.keys.p2.right)) dx += 1;
        api.touches.forEach(function (t) { dx += t.x < api.W / 2 ? -1 : 1; });
        dx = Math.max(-1, Math.min(1, dx));
        if (dx) rabbit.face = dx;
        rabbit.x += dx * s.moveSpeed * dt;
        if (rabbit.x < -20) rabbit.x += api.W + 40;
        if (rabbit.x > api.W + 20) rabbit.x -= api.W + 40;

        var prevY = rabbit.y;
        rabbit.vy += s.gravity * dt;
        rabbit.y += rabbit.vy * dt;
        clouds.forEach(function (c) {
          if (c.vx) { c.x += c.vx * dt; if (c.x < 10 || c.x + c.w > api.W - 10) c.vx = -c.vx; }
          // 떨어지는 중에 구름 윗면을 지나가면 밟은 것
          if (!c.broken && rabbit.vy > 0 && prevY <= c.y && rabbit.y >= c.y && rabbit.x > c.x - 12 && rabbit.x < c.x + c.w + 12) {
            if (c.type === 'break') { c.broken = true; c.fall = 0; return; }   // 부서지는 구름은 밟으면 무너진다
            rabbit.y = c.y;
            rabbit.vy = -(c.spring && Math.abs(rabbit.x - (c.x + c.w / 2)) < 26 ? s.springSpeed : s.jumpSpeed);
            if (c.spring && rabbit.vy === -s.springSpeed) for (var i = 0; i < 8; i++) sparks.push({ x: rabbit.x + (Math.random() - 0.5) * 40, y: c.y - Math.random() * 20, t: 0.5 });
          }
          if (c.broken) { c.fall += dt; c.y += 300 * dt; }
        });
        // 화면은 위로만 따라 올라간다
        var target = rabbit.y - api.H * 0.45;
        if (target < camY) camY = target;
        best = Math.max(best, Math.floor((api.H - 120 - rabbit.y) / 100));
        clouds = clouds.filter(function (c) { return c.y < camY + api.H + 60; });
        fill();
        if (rabbit.y - camY > api.H + 60) over = true;
      },
      draw: function (g) {
        // 하늘: 높이 올라갈수록 어두워진다
        var h = Math.min(1, best / 300);
        var sky = g.createLinearGradient(0, 0, 0, api.H);
        sky.addColorStop(0, 'rgb(' + Math.round(110 - 90 * h) + ',' + Math.round(180 - 140 * h) + ',' + Math.round(255 - 150 * h) + ')');
        sky.addColorStop(1, 'rgb(' + Math.round(200 - 120 * h) + ',' + Math.round(235 - 150 * h) + ',255)');
        g.fillStyle = sky; g.fillRect(0, 0, api.W, api.H);
        if (h > 0.4) { g.fillStyle = 'rgba(255,255,255,' + (h - 0.4) + ')'; for (var i = 0; i < 40; i++) g.fillRect((i * 137) % api.W, ((i * 89 - camY * 0.1) % api.H + api.H) % api.H, 2, 2); }
        clouds.forEach(function (c) {
          var y = c.y - camY;
          var col = c.type === 'break' ? '#c8c0b8' : (c.type === 'move' ? '#d8ecff' : '#ffffff');
          g.globalAlpha = c.broken ? Math.max(0, 1 - c.fall * 2) : 1;
          D.block(g, c.x, y, c.w, 18, col);
          if (c.type === 'break') { g.fillStyle = '#8a8078'; g.fillRect(c.x + c.w * 0.3, y + 4, 3, 10); g.fillRect(c.x + c.w * 0.65, y + 3, 3, 12); }
          g.globalAlpha = 1;
          if (c.spring) { D.block(g, c.x + c.w / 2 - 12, y - 14, 24, 14, '#ffd34a'); g.fillStyle = '#3a6ad8'; g.fillRect(c.x + c.w / 2 - 3, y - 12, 6, 10); }
        });
        sparks.forEach(function (p) { g.fillStyle = '#ffe066'; g.fillRect(p.x, p.y - camY, 4, 4); });
        var stretch = Math.max(-1, Math.min(1, rabbit.vy / s.jumpSpeed));
        D.monster(g, 'rabbit', rabbit.x, rabbit.y - camY, 52 + stretch * -4);
        D.bigText(g, best + 'm', api.W / 2, 40, 36);
        var rec = api.best();
        if (rec) D.text(g, '최고 ' + rec + 'm', api.W - 20, 30, 18, '#fff', 'right');
        if (best === 0 && !api.isTouch) D.text(g, '← → 로 움직여요', api.W / 2, 90, 20, '#fff', 'center');
        if (best === 0 && api.isTouch) D.text(g, '화면 왼쪽/오른쪽을 누르고 있으면 움직여요', api.W / 2, 90, 20, '#fff', 'center');
      }
    };
  });
})();
