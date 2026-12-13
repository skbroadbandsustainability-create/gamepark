// 1인용: 깡총이 구름점프. 깡총이가 구름을 밟을 때마다 저절로 튀어 오른다. 좌우로 움직여 더 높이!
// 화면 양옆은 이어져 있다 (왼쪽 끝으로 나가면 오른쪽에서 나옴). 아래로 떨어지면 끝.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('cloudJump', function (api) {
    var s = api.settings;
    var rabbit = { x: api.W / 2, y: api.H - 120, vy: -s.jumpSpeed, face: 1 };
    var clouds = [], camY = 0, topCloud = api.H - 60, best = 0, over = false, overT = 0, sparks = [];

    // 구름은 '길 구름'과 '덤 구름'으로 나눈다.
    // - 길 구름: 항상 밟고 튈 수 있는 구름(보통/움직이는). 바로 아래 길 구름에서 반드시 닿는 거리에만 만든다
    //   (높이 차는 점프 높이의 70% 이하, 가로 거리도 제한) → 절대로 못 깨는 판이 생기지 않는다.
    // - 덤 구름: 길 구름 사이에 가끔 끼우는 부서지는 구름. 밟으면 한 번은 튀어 주고 그다음에 무너진다.
    var jumpH = s.jumpSpeed * s.jumpSpeed / (2 * s.gravity);   // 한 번 튀어 오르는 높이(px)
    var lastX = api.W / 2, lastAmp = 0;   // 바로 아래 길 구름의 가운데와 흔들림 폭

    function heightAt(y) { return Math.max(0, -y) / 100; }   // 높이(m)

    function addPathCloud(y) {
      var h = heightAt(y);
      var w = Math.max(s.minCloudW, s.cloudW - h * 0.3);
      var moving = h > 10 && Math.random() < Math.min(0.45, 0.15 + h / 400);
      var amp = moving ? Math.min(s.moveRange, 40 + h) : 0;
      // 움직이는 구름은 흔들리는 만큼 (바로 아래 구름이 움직였으면 그만큼도) 가로 거리를 줄인다
      var reach = Math.max(60, s.maxReach - amp - lastAmp);
      var cx = lastX + (Math.random() * 2 - 1) * reach;
      cx = Math.max(40 + w / 2, Math.min(api.W - 40 - w / 2, cx));
      var c = { x: cx - w / 2, y: y, w: w, type: moving ? 'move' : 'normal', broken: false, spring: false,
        homeX: cx - w / 2, t: Math.random() * 6, amp: amp, speed: 0.8 + Math.min(0.8, h / 200) };
      if (Math.random() < s.springChance) c.spring = true;
      clouds.push(c);
      lastX = cx; lastAmp = amp;
    }

    function addBonusCloud(y) {
      var w = Math.max(s.minCloudW, s.cloudW - heightAt(y) * 0.3);
      clouds.push({ x: 40 + Math.random() * (api.W - 80 - w), y: y, w: w, type: 'break', broken: false, spring: false, amp: 0 });
    }

    // 처음 구름: 발밑에 하나 깔고 위로 채운다
    clouds.push({ x: api.W / 2 - 60, y: api.H - 60, w: 120, type: 'normal', broken: false, spring: false, amp: 0 });
    function fill() {
      while (topCloud > camY - 200) {
        var h = heightAt(topCloud);
        var maxGap = Math.min(jumpH * 0.7, s.gapMin + 30 + h * 1.2);
        var gap = s.gapMin + Math.random() * Math.max(0, maxGap - s.gapMin);
        if (h > 15 && Math.random() < Math.min(0.35, h / 250)) addBonusCloud(topCloud - gap / 2);
        topCloud -= gap;
        addPathCloud(topCloud);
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
          // 움직이는 구름: 제자리 근처에서만 좌우로 오간다 (멀리 가 버리지 않음)
          if (c.amp && !c.broken) { c.t += dt * c.speed; c.x = Math.max(10, Math.min(api.W - 10 - c.w, c.homeX + Math.sin(c.t) * c.amp)); }
          // 떨어지는 중에 구름 윗면을 지나가면 밟은 것
          if (!c.broken && rabbit.vy > 0 && prevY <= c.y && rabbit.y >= c.y && rabbit.x > c.x - 12 && rabbit.x < c.x + c.w + 12) {
            if (c.type === 'break') { c.broken = true; c.fall = 0; }   // 부서지는 구름도 한 번은 튀어 주고 무너진다
            rabbit.y = c.y;
            rabbit.vy = -(c.spring && Math.abs(rabbit.x - (c.x + c.w / 2)) < 26 ? s.springSpeed : s.jumpSpeed);
            if (c.spring && rabbit.vy === -s.springSpeed) for (var i = 0; i < 8; i++) sparks.push({ x: rabbit.x + (Math.random() - 0.5) * 40, y: c.y - Math.random() * 20, t: 0.5 });
          }
          if (c.broken) { c.fall += dt; if (c.fall > 0.15) c.y += 300 * dt; }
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
