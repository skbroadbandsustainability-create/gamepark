// 1인용: 쏙쏙 꼼지. 구멍에서 튀어나오는 꼼지를 누르면 점수, 깜냥이를 누르면 감점.
(function () {
  var D = Game.MiniDraw;
  // 숫자패드 배치(7 8 9 위 / 1 2 3 아래)와 구멍 순서(위 왼쪽부터)를 맞춘다
  var PAD = ['Numpad7', 'Numpad8', 'Numpad9', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad1', 'Numpad2', 'Numpad3'];

  Game.MiniGames.register('whack', function (api) {
    var s = api.settings;
    var time = 0, score = 0, hits = 0, misses = 0, nextPop = 0.6;
    var holes = [];
    for (var i = 0; i < 9; i++) {
      holes.push({ x: 250 + (i % 3) * 230, y: 210 + Math.floor(i / 3) * 140, who: null, t: 0, stay: 0, hit: 0, pop: 0 });
    }
    var floats = [];  // 점수 글자 {x, y, text, color, t}

    function lerp(a, b, k) { return a + (b - a) * k; }

    function whack(h) {
      if (!h.who || h.hit > 0 || h.pop < 0.5) return;
      h.hit = 0.35;
      if (h.who === 'mole') { score += s.hitScore; hits++; floats.push({ x: h.x, y: h.y - 70, text: '+' + s.hitScore, color: '#ffe066', t: 0.8 }); }
      else { score = Math.max(0, score - s.catPenalty); floats.push({ x: h.x, y: h.y - 70, text: '-' + s.catPenalty, color: '#ff7a6a', t: 0.8 }); }
    }

    return {
      update: function (dt) {
        time += dt;
        var k = Math.min(1, time / s.duration);
        if (time >= s.duration) {
          api.end({ title: score + '점', lines: ['꼼지 ' + hits + '마리 콕! · 놓친 꼼지 ' + misses + '마리'], score: score });
          return;
        }
        nextPop -= dt;
        if (nextPop <= 0) {
          nextPop = lerp(s.startInterval, s.endInterval, k) * (0.7 + Math.random() * 0.6);
          var empty = holes.filter(function (h) { return !h.who; });
          if (empty.length) {
            var h = empty[Math.floor(Math.random() * empty.length)];
            h.who = Math.random() < s.catChance ? 'cat' : 'mole';
            h.t = 0; h.stay = lerp(s.startStay, s.endStay, k); h.hit = 0; h.pop = 0;
          }
        }
        holes.forEach(function (h) {
          if (!h.who) return;
          h.t += dt;
          if (h.hit > 0) {
            h.hit -= dt;
            h.pop = Math.max(0, h.pop - dt * 4);
            if (h.hit <= 0) h.who = null;
          } else if (h.t < h.stay) {
            h.pop = Math.min(1, h.pop + dt * 6);
          } else {
            h.pop -= dt * 5;
            if (h.pop <= 0) { if (h.who === 'mole') misses++; h.who = null; }
          }
        });
        api.clicks.forEach(function (c) {
          holes.forEach(function (h) { if (Math.abs(c.x - h.x) < 80 && c.y < h.y + 30 && c.y > h.y - 110) whack(h); });
        });
        PAD.forEach(function (code, i) { if (api.pressed(code) || api.pressed('Digit' + (i + 1))) whack(holes[i]); });
        floats.forEach(function (f) { f.t -= dt; f.y -= 40 * dt; });
        floats = floats.filter(function (f) { return f.t > 0; });
      },
      draw: function (g) {
        g.fillStyle = '#6aa84a';
        g.fillRect(0, 0, api.W, api.H);
        // 잔디 블록 무늬
        for (var x = 0; x < api.W; x += 40) for (var y = 100; y < api.H; y += 40) {
          if ((x + y) % 80 === 0) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x, y, 40, 40); }
        }
        g.fillStyle = '#4a7a34';
        g.fillRect(0, 0, api.W, 90);
        holes.forEach(function (h) {
          // 구멍 (흙 블록 테두리)
          g.fillStyle = '#6a4a2a';
          g.fillRect(h.x - 70, h.y - 20, 140, 40);
          g.fillStyle = '#2a1a0e';
          g.fillRect(h.x - 60, h.y - 14, 120, 26);
          if (h.who) {
            g.save();
            g.beginPath();
            g.rect(h.x - 80, h.y - 140, 160, 140);  // 구멍 위만 보이게
            g.clip();
            var size = 80;
            var bottom = h.y + size * (1 - h.pop) + 4;
            D.monster(g, h.who === 'mole' ? 'mole' : 'cat', h.x, bottom, size, { blink: h.hit > 0 });
            g.restore();
            if (h.hit > 0) D.bigText(g, '콕!', h.x, h.y - 100, 26, '#fff');
          }
          // 구멍 앞 테두리
          g.fillStyle = '#7a5a34';
          g.fillRect(h.x - 70, h.y + 8, 140, 12);
        });
        var left = Math.max(0, api.settings.duration - time);
        D.text(g, '점수 ' + score, 24, 45, 28, '#fff');
        D.text(g, '남은 시간 ' + left.toFixed(1) + '초', api.W - 24, 45, 24, left < 5 ? '#ff8a7a' : '#fff', 'right');
        D.text(g, '깜냥이는 누르지 마세요!', api.W / 2, 45, 18, '#e8f0ff', 'center');
        floats.forEach(function (f) { g.globalAlpha = Math.min(1, f.t * 2); D.bigText(g, f.text, f.x, f.y, 26, f.color); });
        g.globalAlpha = 1;
      }
    };
  });
})();
