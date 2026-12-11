// 미니게임용 2D 그리기 도우미: 몬스터를 정면에서 본 블록 모양(사각형 조합)으로 그린다.
// 색은 js/monsters.js 의 단계별 colors 를 쓴다.
window.Game = window.Game || {};

(function () {
  function css(hex, fallback) {
    if (typeof hex !== 'number') return fallback || '#888';
    return '#' + ('000000' + hex.toString(16)).slice(-6);
  }

  function shade(color, amount) {
    // '#rrggbb' 를 amount(-1~1)만큼 어둡게/밝게
    var n = parseInt(color.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }

  function colorsOf(speciesId, stage) {
    var sp = GameData.monsters.species[speciesId];
    if (!sp) return null;
    var st = sp.stages[Math.min(stage || 0, sp.stages.length - 1)];
    var c = st.colors;
    return {
      model: sp.model,
      body: css(c.body), accent: css(c.accent, '#fff'), detail: css(c.detail, '#333'),
      eye: css(c.eye, '#1d1d1d'), pupil: css(c.pupil, '#1d1d1d'),
      skin: css(c.skin, css(c.body)), beak: css(c.beak, '#e8a030'), claw: css(c.claw, '#ddd'), rock: css(c.rock, '#888')
    };
  }

  var Draw = {
    css: css,
    shade: shade,

    // 블록 하나 (윗면 밝게, 아래 어둡게)
    block: function (g, x, y, w, h, color) {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
      var e = Math.max(2, Math.min(w, h) * 0.12);
      g.fillStyle = shade(color, 0.25);
      g.fillRect(x, y, w, e);
      g.fillStyle = shade(color, -0.3);
      g.fillRect(x, y + h - e, w, e);
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 1;
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    },

    // 몬스터: (cx, bottom) 기준으로 바닥에 선 모습. size = 전체 높이(px).
    // opts.stage(0~3), opts.bounce(위아래로 들썩일 px), opts.blink(true면 눈 감음)
    monster: function (g, speciesId, cx, bottom, size, opts) {
      opts = opts || {};
      var c = colorsOf(speciesId, opts.stage);
      if (!c) return;
      var u = size / 16;   // 한 칸 = 1/16
      var y0 = bottom - size - (opts.bounce || 0);
      function R(x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(cx + x * u), Math.round(y0 + y * u), Math.ceil(w * u), Math.ceil(h * u)); }
      var m = c.model;

      // 그림자
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath();
      g.ellipse(cx, bottom, size * 0.38, size * 0.07, 0, 0, Math.PI * 2);
      g.fill();

      // 몸통
      if (m === 'turtle') {
        R(-7, 8, 14, 6, c.body);          // 등껍질
        R(-6, 7, 12, 1, c.body);
        R(-5, 9, 3, 2, c.detail); R(-1, 9, 2, 2, c.detail); R(3, 9, 3, 2, c.detail);
        R(-6, 12, 12, 2, c.accent);       // 배
        R(-6, 14, 3, 2, c.skin); R(3, 14, 3, 2, c.skin);  // 다리
      } else if (m === 'mole') {
        R(-7, 8, 14, 7, c.body);
        R(-4, 10, 8, 5, c.accent);
        R(-8, 13, 3, 2, c.claw); R(5, 13, 3, 2, c.claw);
      } else if (m === 'owl') {
        R(-5, 8, 10, 7, c.body);
        R(-3, 9, 6, 5, c.accent);
        R(-7, 9, 2, 5, c.detail); R(5, 9, 2, 5, c.detail);   // 날개
        R(-3, 15, 2, 1, c.beak); R(1, 15, 2, 1, c.beak);     // 발
      } else {
        R(-5, 9, 10, 6, c.body);
        R(-3, 10, 6, 4, c.accent);
        R(-5, 14, 3, 2, c.body); R(2, 14, 3, 2, c.body);     // 다리
        if (m === 'bear') { R(-6, 10, 2, 2, c.rock); R(4, 11, 2, 2, c.rock); }
        if (m === 'fox') { R(5, 10, 3, 3, c.body); R(7, 9, 2, 2, c.accent); }      // 꼬리
        if (m === 'cat') { R(5, 8, 2, 5, c.body); R(5, 7, 2, 1, c.detail); }
        if (m === 'wolf') { R(5, 10, 3, 3, c.detail); }
      }

      // 머리
      var headY = m === 'turtle' ? 3 : (m === 'mole' ? 3 : 1);
      var hw = m === 'owl' ? 12 : 10;
      if (m === 'turtle') {
        R(-3, headY, 6, 5, c.skin);
      } else if (m === 'owl') {
        R(-6, headY, 12, 8, c.body);
        R(-6, headY - 2, 3, 2, c.detail); R(3, headY - 2, 3, 2, c.detail); // 귀깃
      } else {
        R(-hw / 2, headY, hw, 8, c.body);
      }
      // 귀
      if (m === 'fox' || m === 'wolf' || m === 'cat') {
        R(-5, headY - 3, 3, 3, c.body); R(2, headY - 3, 3, 3, c.body);
        R(-4, headY - 2, 1, 2, m === 'cat' ? c.detail : c.accent); R(3, headY - 2, 1, 2, m === 'cat' ? c.detail : c.accent);
      } else if (m === 'rabbit') {
        R(-4, headY - 6, 2, 6, c.body); R(2, headY - 6, 2, 6, c.body);
        R(-3.5, headY - 5, 1, 4, c.accent); R(2.5, headY - 5, 1, 4, c.accent);
      } else if (m === 'bear') {
        R(-6, headY - 1, 3, 3, c.body); R(3, headY - 1, 3, 3, c.body);
        R(-5, headY, 1, 1, c.detail); R(4, headY, 1, 1, c.detail);
      }
      // 얼굴
      var eyeY = headY + (m === 'turtle' ? 1.5 : 3);
      if (m === 'owl') {
        R(-4.5, eyeY - 1, 4, 4, c.accent); R(0.5, eyeY - 1, 4, 4, c.accent);
        if (opts.blink) { R(-4, eyeY + 1, 3, 1, c.pupil); R(1, eyeY + 1, 3, 1, c.pupil); }
        else { R(-4, eyeY - 0.5, 3, 3, c.eye); R(1, eyeY - 0.5, 3, 3, c.eye); R(-3, eyeY + 0.5, 1, 1, c.pupil); R(2, eyeY + 0.5, 1, 1, c.pupil); }
        R(-1, eyeY + 3, 2, 2, c.beak);
      } else {
        var ew = m === 'turtle' ? 1 : 2;
        var ex = m === 'turtle' ? 2 : 3;
        if (opts.blink) { R(-ex - ew / 2, eyeY + 1, ew, 0.6, c.eye); R(ex - ew / 2, eyeY + 1, ew, 0.6, c.eye); }
        else { R(-ex - ew / 2, eyeY, ew, 2, c.eye); R(ex - ew / 2, eyeY, ew, 2, c.eye); }
        if (m === 'fox' || m === 'wolf') { R(-2, eyeY + 2.5, 4, 2.5, c.accent); R(-0.5, eyeY + 2.5, 1, 1, c.detail); }
        if (m === 'bear') { R(-2, eyeY + 2.5, 4, 2.5, c.accent); R(-1, eyeY + 2.5, 2, 1, c.detail); }
        if (m === 'mole') { R(-1, eyeY + 2.5, 2, 1.5, c.detail); }
        if (m === 'rabbit' || m === 'cat') { R(-0.5, eyeY + 2.5, 1, 1, c.detail); }
        if (m === 'cat' && !opts.blink) { R(-3.3, eyeY, 0.6, 2, '#111'); R(2.7, eyeY, 0.6, 2, '#111'); }
      }
    },

    // 가상 조이스틱 (api.stick 결과)
    stick: function (g, st, color) {
      if (!st) return;
      g.save();
      g.globalAlpha = 0.35;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(st.sx, st.sy, 60, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.8;
      g.fillStyle = color || '#fff';
      g.beginPath(); g.arc(st.sx + st.x * 60, st.sy + st.y * 60, 26, 0, Math.PI * 2); g.fill();
      g.restore();
    },

    // 화면 가운데 큰 글씨
    bigText: function (g, text, x, y, size, color) {
      g.font = 'bold ' + size + 'px "Malgun Gothic", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = Math.max(3, size / 8);
      g.strokeStyle = 'rgba(0,0,0,0.75)';
      g.strokeText(text, x, y);
      g.fillStyle = color || '#fff';
      g.fillText(text, x, y);
    },

    text: function (g, text, x, y, size, color, align) {
      g.font = size + 'px "Malgun Gothic", sans-serif';
      g.textAlign = align || 'left';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillText(text, x + 1, y + 1);
      g.fillStyle = color || '#fff';
      g.fillText(text, x, y);
    },

    monsterName: function (speciesId, stage) {
      var sp = GameData.monsters.species[speciesId];
      return sp ? sp.stages[Math.min(stage || 0, sp.stages.length - 1)].name : speciesId;
    }
  };

  Game.MiniDraw = Draw;
})();
