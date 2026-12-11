// 다인용(2~4명): 몬스터 달리기 경주. 각자 키 하나를 연타해서 달린다.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('race', function (api) {
    var s = api.settings;
    var n = api.players;
    var runners = [];
    for (var i = 0; i < n; i++) {
      runners.push({ key: api.keys.oneKey[i], color: api.colors[i], monster: api.monsters[i], pos: 0, v: 0, place: 0, step: 0, flash: 0 });
    }
    var countdown = 3, time = 0, finished = 0, endTimer = -1;
    var START_X = 120, END_X = api.W - 90;
    var laneH = Math.min(120, 420 / n), top = 130;
    // 터치: 레인마다 큰 버튼 (P1·P3 왼쪽, P2·P4 오른쪽 - 태블릿 양쪽에 앉아서 해요)
    api.touchButtons(runners.map(function (r, i) {
      var left = i % 2 === 0;
      return { code: r.key.code, label: 'P' + (i + 1) + ' 탭!', color: r.color, x: left ? 0 : api.W - 150, y: top + i * laneH, w: 150, h: laneH };
    }));

    return {
      update: function (dt) {
        if (countdown > 0) {
          countdown -= dt;
          return;
        }
        time += dt;
        runners.forEach(function (r) {
          if (!r.place && api.pressed(r.key.code)) { r.v = Math.min(s.maxSpeed, r.v + s.boostPerPress); r.flash = 0.12; }
          r.v = Math.max(0, r.v - s.friction * r.v * dt - 1.5 * dt);
          if (r.place) r.v *= Math.max(0, 1 - dt * 3);
          r.pos += r.v * dt;
          r.step += r.v * dt;
          r.flash = Math.max(0, r.flash - dt);
          if (!r.place && r.pos >= s.trackLength) {
            finished++;
            r.place = finished;
            r.time = time;
            if (endTimer < 0) endTimer = 4;
          }
        });
        if (endTimer >= 0) {
          endTimer -= dt;
          if (finished >= n || endTimer <= 0) {
            var order = runners.slice().sort(function (a, b) {
              if (a.place && b.place) return a.place - b.place;
              if (a.place) return -1;
              if (b.place) return 1;
              return b.pos - a.pos;
            });
            var lines = order.map(function (r, idx) {
              var who = 'P' + (runners.indexOf(r) + 1) + ' ' + D.monsterName(r.monster);
              return (idx + 1) + '등 · ' + who + (r.place ? ' (' + r.time.toFixed(2) + '초)' : ' (' + Math.floor(r.pos) + 'm)');
            });
            var win = order[0];
            api.end({ title: 'P' + (runners.indexOf(win) + 1) + ' 승리!', lines: lines });
            endTimer = -1;
          }
        }
      },
      draw: function (g) {
        g.fillStyle = '#7ec0ff';
        g.fillRect(0, 0, api.W, api.H);
        g.fillStyle = '#5a9a3a';
        g.fillRect(0, top - 20, api.W, api.H);
        runners.forEach(function (r, i) {
          var y = top + i * laneH;
          // 흙길 블록
          for (var x = 0; x < api.W; x += 40) D.block(g, x, y + laneH - 36, 40, 24, i % 2 ? '#a07a4a' : '#94703f');
          // 출발선 / 결승선
          g.fillStyle = '#fff';
          g.fillRect(START_X, y + laneH - 36, 4, 24);
          for (var k = 0; k < 6; k++) {
            g.fillStyle = k % 2 ? '#111' : '#fff';
            g.fillRect(END_X, y + laneH - 36 + k * 4, 8, 4);
          }
          var x2 = START_X + (END_X - START_X) * Math.min(1, r.pos / s.trackLength);
          var hop = r.v > 0.5 ? Math.abs(Math.sin(r.step * 0.9)) * 8 : 0;
          D.monster(g, r.monster, x2, y + laneH - 28, Math.min(70, laneH * 0.62), { bounce: hop });
          // 내 키 표시 (터치 화면에서는 터치 버튼이 대신 보인다)
          if (!api.isTouch) {
            g.fillStyle = r.flash > 0 ? '#fff' : r.color;
            g.fillRect(14, y + laneH / 2 - 26, 52, 44);
            D.bigText(g, r.key.label, 40, y + laneH / 2 - 4, 26, r.flash > 0 ? r.color : '#fff');
            D.text(g, 'P' + (i + 1), 72, y + laneH / 2 - 4, 16, '#fff');
          }
          if (r.place) D.bigText(g, r.place + '등', x2, y + laneH - 28 - Math.min(70, laneH * 0.62) - 18, 22, '#ffe066');
        });
        if (countdown > 0) {
          D.bigText(g, String(Math.ceil(countdown)), api.W / 2, 70, 56, '#fff');
        } else {
          D.text(g, time.toFixed(1) + '초', api.W / 2, 60, 24, '#fff', 'center');
          if (time < 1) D.bigText(g, '출발!', api.W / 2, 70, 56, '#ffe066');
        }
        D.text(g, '자기 키를 마구 누르세요!', api.W / 2, 22, 16, '#1a2a4a', 'center');
      }
    };
  });
})();
