// 다인용(2~4명): 반응속도 대결. "지금!" 신호가 뜨면 먼저 자기 키를 누른 사람이 1점.
// 신호 전에 누르면 반칙으로 그 판에서 빠진다. 먼저 winScore점을 얻으면 승리.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('reaction', function (api) {
    var s = api.settings;
    var n = api.players;
    var ps = [];
    for (var i = 0; i < n; i++) ps.push({ key: api.keys.oneKey[i], color: api.colors[i], monster: api.monsters[i], score: 0, out: false, jump: 0 });
    var state = 'ready', timer = 1.5, wait = 0, signalTime = 0, round = 0;
    var message = '', messageColor = '#fff';
    // 터치: 몬스터 아래쪽에 플레이어마다 큰 버튼
    api.touchButtons(ps.map(function (p, i) {
      var slotW = api.W / n;
      return { code: p.key.code, label: 'P' + (i + 1) + ' 누르기', color: p.color, x: slotW * i + 10, y: 440, w: slotW - 20, h: 85 };
    }));

    function newRound() {
      round++;
      ps.forEach(function (p) { p.out = false; });
      state = 'wait';
      wait = s.minWait + Math.random() * (s.maxWait - s.minWait);
      message = '기다려요...';
      messageColor = '#fff';
    }

    function resultLater(text, color) {
      state = 'show';
      timer = 1.8;
      message = text;
      messageColor = color;
    }

    return {
      update: function (dt) {
        ps.forEach(function (p) { p.jump = Math.max(0, p.jump - dt * 3); });
        if (state === 'ready') {
          timer -= dt;
          message = '신호가 뜨면 누르세요!';
          if (timer <= 0) newRound();
        } else if (state === 'wait') {
          wait -= dt;
          ps.forEach(function (p, i) {
            if (!p.out && api.pressed(p.key.code)) {
              p.out = true;
              message = 'P' + (i + 1) + ' 반칙! (너무 빨라요)';
              messageColor = '#ff8a7a';
            }
          });
          var alive = ps.filter(function (p) { return !p.out; });
          if (alive.length === 0) { resultLater('모두 반칙! 다시 해요', '#ff8a7a'); return; }
          if (alive.length === 1 && n > 1) {
            // 한 명만 남으면 그 사람이 이긴다
            var only = alive[0];
            only.score++; only.jump = 1;
            resultLater('P' + (ps.indexOf(only) + 1) + ' 1점! (다른 사람 반칙)', only.color);
            return;
          }
          if (wait <= 0) { state = 'go'; signalTime = 0; }
        } else if (state === 'go') {
          signalTime += dt;
          for (var i = 0; i < ps.length; i++) {
            var p = ps[i];
            if (!p.out && api.pressed(p.key.code)) {
              p.score++; p.jump = 1;
              resultLater('P' + (i + 1) + ' 1점! (' + Math.round(signalTime * 1000) + 'ms)', p.color);
              return;
            }
          }
          if (signalTime > 3) resultLater('아무도 안 눌렀어요', '#fff');
        } else if (state === 'show') {
          timer -= dt;
          if (timer <= 0) {
            var winner = ps.filter(function (p) { return p.score >= s.winScore; })[0];
            if (winner) {
              var idx = ps.indexOf(winner);
              api.end({ title: 'P' + (idx + 1) + ' 승리!', lines: ps.map(function (p, j) { return 'P' + (j + 1) + ' ' + D.monsterName(p.monster) + ' · ' + p.score + '점'; }) });
              state = 'done';
            } else newRound();
          }
        }
      },
      draw: function (g) {
        var go = state === 'go';
        g.fillStyle = go ? '#2f9a4a' : (state === 'wait' ? '#3a2a4a' : '#2a3448');
        g.fillRect(0, 0, api.W, api.H);
        if (go) D.bigText(g, '지금!', api.W / 2, 150, 110, '#ffe066');
        else D.bigText(g, message, api.W / 2, 150, 40, messageColor);
        D.text(g, '라운드 ' + round + ' · 먼저 ' + s.winScore + '점', api.W / 2, 40, 20, '#cfe0ff', 'center');
        var slot = api.W / n;
        ps.forEach(function (p, i) {
          var cx = slot * (i + 0.5);
          D.monster(g, p.monster, cx, 430, 110, { bounce: Math.sin(p.jump * Math.PI) * 40, blink: p.out });
          if (p.out && state !== 'show') D.bigText(g, '반칙', cx, 290, 26, '#ff8a7a');
          if (!api.isTouch) {   // 터치 화면에서는 터치 버튼이 대신 보인다
            g.fillStyle = p.color;
            g.fillRect(cx - 34, 460, 68, 54);
            D.bigText(g, p.key.label, cx, 487, 32, '#fff');
          }
          // 점수 별
          for (var k = 0; k < s.winScore; k++) {
            g.fillStyle = k < p.score ? '#ffe066' : 'rgba(255,255,255,0.2)';
            var bx = cx - (s.winScore * 22) / 2 + k * 22;
            g.fillRect(bx + 3, 535, 16, 16);
          }
          D.text(g, 'P' + (i + 1), cx, 570, 16, '#fff', 'center');
        });
      }
    };
  });
})();
