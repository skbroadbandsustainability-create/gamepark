// 1인용: 물방이 낚시. 찌를 던지고 → 입질(!)이 오면 바로 누르고 → 움직이는 바늘을 초록 칸에 맞춰 멈추면 낚는다.
// 제한 시간 동안 낚은 물고기 점수의 합이 기록.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('fishing', function (api) {
    var s = api.settings;
    var FISH = s.fish;           // [{ name, color, size, points, zone, speed, chance }]
    var time = 0, score = 0, caught = [];
    var state = 'idle';          // idle → wait → bite → reel → result
    var timer = 0, fish = null, needle = 0, needleDir = 1, msg = '', msgColor = '#fff', msgT = 0;
    var bobY = 0, splash = 0;
    var WATER = 260;

    function pickFish() {
      var total = FISH.reduce(function (a, f) { return a + f.chance; }, 0);
      var r = Math.random() * total;
      for (var i = 0; i < FISH.length; i++) { r -= FISH[i].chance; if (r <= 0) return FISH[i]; }
      return FISH[0];
    }

    function say(text, color) { msg = text; msgColor = color || '#fff'; msgT = 1.6; }

    function action() {
      if (state === 'idle') {
        state = 'wait';
        timer = s.minWait + Math.random() * (s.maxWait - s.minWait);
        splash = 0.5;
      } else if (state === 'wait') {
        state = 'idle';
        say('너무 빨라요! 물고기가 도망갔어요', '#ff9a8a');
      } else if (state === 'bite') {
        state = 'reel';
        fish = pickFish();
        needle = 0; needleDir = 1;
        // 초록 칸 위치는 매번 다르게
        fish.zoneAt = 0.15 + Math.random() * (0.7 - fish.zone);
      } else if (state === 'reel') {
        var ok = needle >= fish.zoneAt && needle <= fish.zoneAt + fish.zone;
        if (ok) {
          score += fish.points;
          caught.push(fish);
          say(fish.name + ' 낚았다! +' + fish.points, '#ffe066');
        } else {
          say('아깝다! ' + fish.name + ' 놓침', '#ff9a8a');
        }
        state = 'result';
        timer = 0.8;
      }
    }

    return {
      update: function (dt) {
        time += dt;
        msgT = Math.max(0, msgT - dt);
        splash = Math.max(0, splash - dt);
        if (time >= s.duration && state !== 'reel') {
          api.end({ title: score + '점', lines: ['물고기 ' + caught.length + '마리를 낚았어요.'], score: score });
          return;
        }
        if (api.pressed('Space') || api.pressed('Enter') || api.pressed(api.keys.p1.a) || api.clicks.length) action();
        if (state === 'wait') {
          timer -= dt;
          bobY = Math.sin(time * 3) * 3;
          if (timer <= 0) { state = 'bite'; timer = s.biteWindow; }
        } else if (state === 'bite') {
          timer -= dt;
          bobY = 8 + Math.sin(time * 30) * 6;
          if (timer <= 0) { state = 'idle'; say('놓쳤어요! 입질이 오면 바로 눌러요', '#ff9a8a'); }
        } else if (state === 'reel') {
          needle += needleDir * fish.speed * dt;
          if (needle > 1) { needle = 1; needleDir = -1; }
          if (needle < 0) { needle = 0; needleDir = 1; }
        } else if (state === 'result') {
          timer -= dt;
          if (timer <= 0) state = 'idle';
        }
      },
      draw: function (g) {
        // 하늘, 물, 부두(나무 블록)
        g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, api.W, WATER);
        g.fillStyle = '#2f7fb8'; g.fillRect(0, WATER, api.W, api.H - WATER);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        for (var wx = 0; wx < api.W; wx += 60) g.fillRect(wx + Math.sin(time + wx) * 10, WATER + 20 + (wx % 120) / 2, 30, 3);
        for (var px = 0; px < 260; px += 40) D.block(g, px, WATER - 30, 40, 30, '#8a6a44');
        g.fillStyle = '#6a4a2a'; g.fillRect(40, WATER, 14, 120); g.fillRect(200, WATER, 14, 120);
        // 물방이 낚시꾼
        D.monster(g, 'turtle', 150, WATER - 30, 90);
        // 낚싯대와 줄
        var tipX = 260, tipY = WATER - 140;
        g.strokeStyle = '#6a4a2a'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(175, WATER - 70); g.lineTo(tipX, tipY); g.stroke();
        var bobX = 620;
        if (state !== 'idle' && state !== 'result') {
          g.strokeStyle = '#fff'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(tipX, tipY); g.quadraticCurveTo(450, WATER - 120, bobX, WATER - 6 + bobY); g.stroke();
          g.fillStyle = '#ff5a4a'; g.fillRect(bobX - 7, WATER - 14 + bobY, 14, 10);
          g.fillStyle = '#fff'; g.fillRect(bobX - 7, WATER - 4 + bobY, 14, 6);
          if (splash > 0) { g.strokeStyle = 'rgba(255,255,255,' + splash * 2 + ')'; g.beginPath(); g.ellipse(bobX, WATER, 30 * (1 - splash), 8 * (1 - splash), 0, 0, Math.PI * 2); g.stroke(); }
        }
        if (state === 'bite') D.bigText(g, '!', bobX, WATER - 70, 64, '#ffe066');
        // 시간·점수
        var left = Math.max(0, s.duration - time);
        D.text(g, '점수 ' + score, 24, 30, 24, '#1a3a5a');
        D.text(g, '남은 시간 ' + left.toFixed(0) + '초', api.W - 24, 30, 22, left < 10 ? '#c02a1a' : '#1a3a5a', 'right');
        // 안내
        var hint = { idle: '누르면 찌를 던져요', wait: '기다려요... 입질이 오면 누르기!', bite: '지금 눌러요!', reel: '바늘을 초록 칸에서 멈춰요!', result: '' }[state];
        if (hint) D.bigText(g, hint, api.W / 2, 90, 26, state === 'bite' ? '#ffe066' : '#fff');
        if (msgT > 0) { g.globalAlpha = Math.min(1, msgT * 2); D.bigText(g, msg, api.W / 2, 140, 28, msgColor); g.globalAlpha = 1; }
        // 낚아 올리는 게이지
        if (state === 'reel') {
          var gx = 300, gy = 420, gw = 400, gh = 40;
          g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(gx - 6, gy - 34, gw + 12, gh + 46);
          D.text(g, fish.name + ' (' + fish.points + '점)', gx + gw / 2, gy - 16, 18, fish.color, 'center');
          g.fillStyle = '#c84a3a'; g.fillRect(gx, gy, gw, gh);
          g.fillStyle = '#4ac85a'; g.fillRect(gx + fish.zoneAt * gw, gy, fish.zone * gw, gh);
          g.fillStyle = '#fff'; g.fillRect(gx + needle * gw - 3, gy - 6, 6, gh + 12);
        }
        // 낚은 물고기 목록
        caught.slice(-12).forEach(function (f, i) {
          var x = 300 + i * 52, y = api.H - 30;
          g.fillStyle = f.color;
          g.fillRect(x, y - f.size / 2, f.size * 1.6, f.size);
          g.fillRect(x - f.size * 0.5, y - f.size * 0.4, f.size * 0.5, f.size * 0.8);
          g.fillStyle = '#111'; g.fillRect(x + f.size * 1.2, y - f.size * 0.2, 3, 3);
        });
      }
    };
  });
})();
