// 1인용: 블록 탑 쌓기. 좌우로 움직이는 블록을 떨어뜨려 아래 블록과 겹친 부분만 남긴다.
(function () {
  var D = Game.MiniDraw;
  var COLORS = ['#8a6a44', '#7a7a7a', '#5a9a3a', '#c8a060', '#9a5a3a', '#6aa0c8', '#b0b0b0', '#e0c050'];

  Game.MiniGames.register('tower', function (api) {
    var s = api.settings;
    var CELL = 40;               // 블록 한 칸 크기(px), 가로 단위도 칸
    var COLS = api.W / CELL;     // 24칸
    var stack = [{ x: (COLS - s.startWidth) / 2, w: s.startWidth, color: '#5a4a3a' }];  // 바닥
    var mover = null, speed = s.startSpeed;
    var falling = [];            // 잘려 나간 조각 {x, w, y, vy, color}
    var camY = 0;                // 화면이 위로 올라간 정도 (칸)
    var perfectText = 0, over = false, overTime = 0;

    function spawn() {
      var top = stack[stack.length - 1];
      var fromLeft = stack.length % 2 === 0;
      mover = { x: fromLeft ? 0 : COLS - top.w, w: top.w, dir: fromLeft ? 1 : -1, color: COLORS[stack.length % COLORS.length] };
    }
    spawn();

    function drop() {
      var top = stack[stack.length - 1];
      var left = Math.max(mover.x, top.x), right = Math.min(mover.x + mover.w, top.x + top.w);
      var level = stack.length;
      if (right - left <= 0.01) {
        falling.push({ x: mover.x, w: mover.w, y: level, vy: 0, color: mover.color });
        mover = null;
        over = true;
        return;
      }
      if (Math.abs(mover.x - top.x) <= s.perfectMargin) {
        // 거의 정확하면 그대로 딱 맞춰 준다
        left = top.x; right = top.x + top.w;
        perfectText = 1;
      } else {
        if (mover.x < left) falling.push({ x: mover.x, w: left - mover.x, y: level, vy: 0, color: mover.color });
        if (mover.x + mover.w > right) falling.push({ x: right, w: mover.x + mover.w - right, y: level, vy: 0, color: mover.color });
      }
      stack.push({ x: left, w: right - left, color: mover.color });
      speed = Math.min(s.maxSpeed, speed + s.speedUp);
      spawn();
    }

    return {
      update: function (dt) {
        if (over) {
          overTime += dt;
          if (overTime > 0.8) {
            var h = stack.length - 1;
            api.end({ title: h + '층!', lines: ['블록을 ' + h + '개 쌓았어요.'], score: h });
          }
        } else {
          mover.x += mover.dir * speed * dt;
          // 화면 끝에서 되돌아온다
          if (mover.x + mover.w > COLS) { mover.x = COLS - mover.w; mover.dir = -1; }
          if (mover.x < 0) { mover.x = 0; mover.dir = 1; }
          if (api.pressed('Space') || api.pressed('Enter') || api.clicks.length) drop();
        }
        falling.forEach(function (f) { f.vy += 30 * dt; f.y -= f.vy * dt; });
        falling = falling.filter(function (f) { return f.y > camY - 4; });
        var target = Math.max(0, stack.length - 8);
        camY += (target - camY) * Math.min(1, dt * 4);
        perfectText = Math.max(0, perfectText - dt * 1.2);
      },
      draw: function (g) {
        var sky = g.createLinearGradient(0, 0, 0, api.H);
        var t = Math.min(1, stack.length / 40);
        sky.addColorStop(0, t > 0.5 ? '#1a2550' : '#6fb6ff');
        sky.addColorStop(1, t > 0.5 ? '#6a7ac0' : '#cfeaff');
        g.fillStyle = sky;
        g.fillRect(0, 0, api.W, api.H);
        function yOf(level) { return api.H - 60 - (level - camY + 1) * CELL; }
        // 땅
        g.fillStyle = '#4f8f3a';
        g.fillRect(0, yOf(0) + CELL, api.W, api.H);
        stack.forEach(function (b, i) { D.block(g, b.x * CELL, yOf(i), b.w * CELL, CELL, b.color); });
        if (mover) D.block(g, mover.x * CELL, yOf(stack.length), mover.w * CELL, CELL, mover.color);
        falling.forEach(function (f) { D.block(g, f.x * CELL, yOf(f.y), f.w * CELL, CELL, f.color); });
        // 꼭대기에서 응원하는 몬스터
        var top = stack[stack.length - 1];
        D.monster(g, 'mole', (top.x + top.w / 2) * CELL, yOf(stack.length - 1), 36, { bounce: perfectText * 10 });
        D.bigText(g, String(stack.length - 1), api.W / 2, 50, 44);
        if (perfectText > 0) {
          g.globalAlpha = Math.min(1, perfectText * 2);
          D.bigText(g, '딱 맞았어요!', api.W / 2, 100, 28, '#ffe066');
          g.globalAlpha = 1;
        }
        if (stack.length === 1) D.bigText(g, 'Space 또는 클릭으로 떨어뜨리기', api.W / 2, api.H / 2, 24);
      }
    };
  });
})();
