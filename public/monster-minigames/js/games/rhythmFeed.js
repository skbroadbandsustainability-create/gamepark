// 1인용: 박자 먹이주기. 네 줄 위에서 먹이가 박자에 맞춰 내려온다. 먹이가 줄 끝 선에 닿는 순간 그 줄 키를 누르면
// 아래 몬스터가 받아먹는다. 딱 맞으면 '최고', 조금 어긋나면 '좋아', 놓치면 '놓침'. 연속으로 맞히면 콤보 점수.
(function () {
  var D = Game.MiniDraw;

  Game.MiniGames.register('rhythmFeed', function (api) {
    var s = api.settings;
    var LANES = 4, LW = 120, LX = (api.W - LW * LANES) / 2, HIT = api.H - 150;
    var laneKeys = [['KeyA'], ['KeyS'], ['KeyD'], ['KeyF']];
    // 줄마다 몬스터와 먹이 (먹이 색 블록으로 그림)
    var lanes = [
      { monster: 'fox', food: '고기', color: '#d8604a' },
      { monster: 'turtle', food: '물고기', color: '#6ab0e8' },
      { monster: 'owl', food: '열매', color: '#b45ad8' },
      { monster: 'rabbit', food: '당근', color: '#ff9a3a' }
    ];
    var notes = [], beat = 60 / s.bpm, time = -s.leadIn, nextBeat = 0, score = 0, combo = 0, maxCombo = 0;
    var counts = { perfect: 0, good: 0, miss: 0 }, judge = null, chew = [0, 0, 0, 0], flash = [0, 0, 0, 0], done = false;
    var fallTime = (HIT + 40) / s.noteSpeed;   // 먹이가 위에서 선까지 오는 시간

    var BW = LW - 10;
    api.touchButtons(lanes.map(function (l, i) {
      return { code: laneKeys[i][0], label: l.food, color: l.color, x: LX + i * LW + 5, y: api.H - 120, w: BW, h: 110 };
    }));

    // 박자마다 먹이 만들기: 시간이 지나면 반 박자 먹이와 동시에 두 개 내려오는 먹이가 늘어난다
    function makeNotes() {
      while (nextBeat < time + fallTime + 1 && nextBeat < s.duration) {
        var k = nextBeat / s.duration;
        var r = Math.random();
        if (r < 0.75 + k * 0.15) {
          var lane = Math.floor(Math.random() * LANES);
          notes.push({ lane: lane, t: nextBeat });
          if (Math.random() < k * s.doubleChance) notes.push({ lane: (lane + 1 + Math.floor(Math.random() * 3)) % LANES, t: nextBeat });
        }
        nextBeat += Math.random() < k * s.halfBeatChance ? beat / 2 : beat;
      }
    }

    function hit(lane) {
      // 그 줄에서 아직 안 친 가장 이른 먹이
      var best = null;
      notes.forEach(function (n) { if (!n.done && n.lane === lane && (!best || n.t < best.t)) best = n; });
      flash[lane] = 0.12;
      if (!best) return;
      var off = Math.abs(best.t - time);
      if (off > s.goodWindow) return;   // 너무 이르면 무시 (벌점 없음)
      best.done = true;
      var perfect = off <= s.perfectWindow;
      combo++; maxCombo = Math.max(maxCombo, combo);
      var pts = (perfect ? s.perfectScore : s.goodScore) + Math.min(combo, 50) * s.comboBonus;
      score += pts;
      counts[perfect ? 'perfect' : 'good']++;
      judge = { text: perfect ? '최고!' : '좋아', color: perfect ? '#ffe066' : '#8ae08a', t: 0.5, lane: lane };
      chew[lane] = 0.35;
    }

    return {
      update: function (dt) {
        for (var i = 0; i < LANES; i++) { chew[i] = Math.max(0, chew[i] - dt); flash[i] = Math.max(0, flash[i] - dt); }
        if (judge) { judge.t -= dt; if (judge.t <= 0) judge = null; }
        if (done) return;
        time += dt;
        makeNotes();
        for (var l = 0; l < LANES; l++) {
          if (laneKeys[l].some(function (c) { return api.pressed(c); })) hit(l);
        }
        // 클릭(마우스)으로 줄 누르기
        api.clicks.forEach(function (c) { var l = Math.floor((c.x - LX) / LW); if (l >= 0 && l < LANES && c.y > HIT - 120) hit(l); });
        // 지나간 먹이는 놓침
        notes.forEach(function (n) {
          if (!n.done && time - n.t > s.goodWindow) {
            n.done = true; n.missed = true; combo = 0; counts.miss++;
            judge = { text: '놓침', color: '#ff9a8a', t: 0.5, lane: n.lane };
          }
        });
        notes = notes.filter(function (n) { return !(n.done && (time - n.t > 0.4 || !n.missed)); });
        if (time > s.duration + 1 && !notes.length) {
          done = true;
          var total = counts.perfect + counts.good + counts.miss;
          api.end({ title: score + '점!', lines: ['최고 ' + counts.perfect + ' · 좋아 ' + counts.good + ' · 놓침 ' + counts.miss,
            '최대 콤보 ' + maxCombo + ' · 정확도 ' + (total ? Math.round((counts.perfect + counts.good) / total * 100) : 0) + '%'], score: score });
        }
      },
      draw: function (g) {
        g.fillStyle = '#1e2236'; g.fillRect(0, 0, api.W, api.H);
        // 박자에 맞춰 배경이 살짝 깜빡인다
        var pulse = time > 0 ? Math.max(0, 1 - ((time % beat) / beat) * 4) : 0;
        g.fillStyle = 'rgba(120,140,255,' + (pulse * 0.08) + ')'; g.fillRect(0, 0, api.W, api.H);
        lanes.forEach(function (l, i) {
          var x = LX + i * LW;
          g.fillStyle = i % 2 ? '#262c46' : '#2a3150'; g.fillRect(x, 0, LW, api.H);
          if (flash[i] > 0) { g.fillStyle = 'rgba(255,255,255,' + flash[i] * 1.5 + ')'; g.fillRect(x, HIT - 30, LW, 60); }
        });
        // 받는 선
        g.fillStyle = '#fff'; g.fillRect(LX, HIT - 2, LW * LANES, 4);
        lanes.forEach(function (l, i) {
          var x = LX + i * LW;
          g.strokeStyle = l.color; g.lineWidth = 3; g.strokeRect(x + 14, HIT - 24, LW - 28, 48);
        });
        // 먹이
        notes.forEach(function (n) {
          if (n.done && !n.missed) return;
          var y = HIT - (n.t - time) * s.noteSpeed, x = LX + n.lane * LW + LW / 2;
          if (y < -30) return;
          g.globalAlpha = n.missed ? 0.35 : 1;
          D.block(g, x - 22, y - 18, 44, 36, lanes[n.lane].color);
          g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - 14, y - 10, 10, 8);
          g.globalAlpha = 1;
        });
        // 몬스터 (받아먹으면 통통 튄다)
        lanes.forEach(function (l, i) {
          var x = LX + i * LW + LW / 2;
          D.monster(g, l.monster, x, api.H - 40, 64, { bounce: Math.sin(chew[i] / 0.35 * Math.PI) * 12, stage: 0 });
          if (!api.isTouch) D.text(g, laneKeys[i][0].replace('Key', ''), x, api.H - 14, 18, '#fff', 'center');
        });
        if (judge) { g.globalAlpha = Math.min(1, judge.t * 3); D.bigText(g, judge.text, LX + judge.lane * LW + LW / 2, HIT - 60, 26, judge.color); g.globalAlpha = 1; }
        // 점수와 콤보
        D.bigText(g, String(score), 120, 40, 32);
        if (combo >= 3) D.bigText(g, combo + ' 콤보', 120, 85, 24, '#ffe066');
        var left = Math.max(0, Math.ceil(s.duration - Math.max(0, time)));
        D.text(g, left + '초', api.W - 60, 40, 22, '#fff', 'center');
        var rec = api.best();
        if (rec) D.text(g, '최고 ' + rec, api.W - 60, 70, 16, '#cfd8ff', 'center');
        if (time < 0) D.bigText(g, Math.ceil(-time) > 0 ? '먹이가 선에 닿을 때 눌러요!' : '', api.W / 2, api.H / 2 - 60, 28, '#fff');
      }
    };
  });
})();
