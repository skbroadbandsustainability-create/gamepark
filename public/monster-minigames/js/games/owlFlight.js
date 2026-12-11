// 1인용: 솜뭉이 비행. 누를 때마다 날갯짓해서 떠오르고, 가만히 있으면 내려간다.
// 나무 기둥 사이 틈으로 지나가면 1점. 기둥이나 땅에 부딪히면 끝.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('owlFlight', function (api) {
    var s = api.settings;
    var GROUND = api.H - 50, TOP = 0;
    var owl = { x: 240, y: api.H / 2, vy: 0, flap: 0 };
    var trees = [], score = 0, started = false, over = false, overT = 0, dist = 0, speed = s.speed;
    var TW = 70;   // 기둥 너비

    function addTree(x) {
      var gap = Math.max(s.minGap, s.gap - score * s.gapShrink);
      var top = 80 + Math.random() * (GROUND - 80 - gap - 60);
      trees.push({ x: x, top: top, gap: gap, passed: false });
    }
    addTree(api.W + 100);

    function flap() {
      if (over) return;
      started = true;
      owl.vy = -s.flapSpeed;
      owl.flap = 0.25;
    }

    return {
      update: function (dt) {
        if (api.pressed('Space') || api.pressed(api.keys.p1.up) || api.pressed(api.keys.p2.up) || api.pressed('Enter') || api.clicks.length) flap();
        owl.flap = Math.max(0, owl.flap - dt);
        if (over) {
          owl.vy += s.gravity * dt;
          owl.y = Math.min(GROUND, owl.y + owl.vy * dt);
          overT += dt;
          if (overT > 1) { api.end({ title: score + '점', lines: ['나무 기둥 ' + score + '개를 지나갔어요.'], score: score }); overT = -999; }
          return;
        }
        if (!started) { owl.y = api.H / 2 + Math.sin(performance.now() / 300) * 10; return; }
        speed = Math.min(s.maxSpeed, s.speed + score * s.speedUp);
        dist += speed * dt;
        owl.vy = Math.min(s.maxFall, owl.vy + s.gravity * dt);
        owl.y += owl.vy * dt;
        if (owl.y < TOP + 20) { owl.y = TOP + 20; owl.vy = 0; }
        trees.forEach(function (t) {
          t.x -= speed * dt;
          if (!t.passed && t.x + TW < owl.x - 20) { t.passed = true; score++; }
          // 부엉이 몸(대략 원 반지름 18)과 기둥이 겹치면 부딪힘
          if (owl.x + 18 > t.x && owl.x - 18 < t.x + TW && (owl.y - 36 < t.top || owl.y - 6 > t.top + t.gap)) over = true;
        });
        if (owl.y >= GROUND) { owl.y = GROUND; over = true; }
        var last = trees[trees.length - 1];
        if (last.x < api.W - s.spacing) addTree(api.W + 20);
        trees = trees.filter(function (t) { return t.x > -TW - 10; });
      },
      draw: function (g) {
        g.fillStyle = '#9fd0f0'; g.fillRect(0, 0, api.W, api.H);
        // 먼 숲 (천천히 흘러감)
        g.fillStyle = '#7ab88a';
        for (var i = 0; i < 14; i++) {
          var bx = ((i * 90 - dist * 0.2) % (api.W + 90) + api.W + 90) % (api.W + 90) - 90;
          g.fillRect(bx, GROUND - 90 - (i % 3) * 25, 80, 90 + (i % 3) * 25);
        }
        // 나무 기둥 (나무 블록 + 위아래 잎)
        trees.forEach(function (t) {
          for (var y = t.top - 40; y > -40; y -= 40) D.block(g, t.x, y, TW, 40, '#8a6a44');
          D.block(g, t.x - 8, t.top - 30, TW + 16, 30, '#4f9a3a');
          for (y = t.top + t.gap + 30; y < GROUND; y += 40) D.block(g, t.x, y, TW, 40, '#8a6a44');
          D.block(g, t.x - 8, t.top + t.gap, TW + 16, 30, '#4f9a3a');
        });
        // 땅
        for (var x = -((dist % 40)); x < api.W; x += 40) { D.block(g, x, GROUND, 40, 20, '#5aa83a'); D.block(g, x, GROUND + 20, 40, 30, '#8a6a44'); }
        // 부엉이: 날갯짓할 때 살짝 늘어나고, 기울기는 속도에 따라
        g.save();
        g.translate(owl.x, owl.y - 22);
        g.rotate(Math.max(-0.5, Math.min(0.8, owl.vy / 900)));
        D.monster(g, 'owl', 0, 22, owl.flap > 0 ? 50 : 46, { blink: over });
        g.restore();
        D.bigText(g, String(score), api.W / 2, 50, 44);
        if (!started) D.bigText(g, api.isTouch ? '화면을 톡톡 눌러 날아요' : 'Space 또는 클릭으로 날갯짓', api.W / 2, api.H / 2 - 80, 28, '#fff');
      }
    };
  });
})();
