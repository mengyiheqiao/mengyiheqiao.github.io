(function (root) {
  'use strict';

  var TIDE_ART = {
    sugar: 'assets/card-tide-sugar.webp',
    low: 'assets/card-tide-low.webp',
    mid: 'assets/card-tide-mid.webp',
    high: 'assets/card-tide-high.webp',
    goblet: 'assets/prop-tide-goblet.webp',
    coaster: 'assets/prop-tide-coaster.webp',
    cgXiWin: 'assets/cg-tide-xi-win.webp',
    cgPlayerWin: 'assets/cg-tide-player-win.webp'
  };

  function loreGet(path, fallback) {
    if (root.MidnightLore && typeof root.MidnightLore.get === 'function') {
      var v = root.MidnightLore.get(path);
      if (v !== undefined && v !== null) return v;
    }
    return fallback;
  }

  function loreFmt(path, vars, fallback) {
    var tpl = loreGet(path, fallback || '');
    if (root.MidnightLore && typeof root.MidnightLore.formatStr === 'function') {
      return root.MidnightLore.formatStr(tpl, vars);
    }
    return String(tpl).replace(/\{([a-zA-Z0-9_]+)\}/g, function (m, k) {
      return vars && vars[k] != null ? String(vars[k]) : m;
    });
  }

  function getSpriteUrl(key) {
    var sprites = root.MIDNIGHT_BAR_DATA && root.MIDNIGHT_BAR_DATA.character && root.MIDNIGHT_BAR_DATA.character.sprites;
    if (sprites && sprites[key]) return sprites[key];
    return 'assets/xi-standee-' + (key || 'welcome') + '.webp';
  }

  function getCardBackUrl() {
    var a = root.MIDNIGHT_BAR_DATA && root.MIDNIGHT_BAR_DATA.assets;
    return (a && a.duelCardBack) || 'assets/duel-cardback.webp';
  }

  function isReducedMotion() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getCardTier(v) {
    var n = Number(v);
    if (n === 0) return 'sugar';
    if (n <= 3) return 'low';
    if (n <= 6) return 'mid';
    return 'high';
  }

  function getCardTierLabel(v) {
    var t = getCardTier(v);
    if (t === 'sugar') return '方糖';
    if (t === 'low') return '浅潮';
    if (t === 'mid') return '涌潮';
    return '满潮';
  }

  function renderPipsHtml(n) {
    if (n === 0) return '<span class="tide-pip-dot is-sugar"></span>';
    var out = '';
    for (var i = 0; i < n; i++) out += '<span class="tide-card-pip"></span>';
    return out;
  }

  function buildFallbackEmblemSvg(v) {
    var tier = getCardTier(v);
    var body = '';
    if (tier === 'sugar') {
      body = '<circle cx="32" cy="32" r="22" fill="none" stroke="rgba(201,164,92,.45)" stroke-dasharray="3 3"/><polygon points="26,18 39,14 45,26 32,30" fill="rgba(239,230,210,.22)" stroke="#EFE6D2" stroke-width="1.3"/><polygon points="26,18 32,30 32,42 20,30" fill="rgba(201,164,92,.18)" stroke="#C9A45C" stroke-width="1.2"/><polygon points="32,30 45,26 45,38 32,42" fill="rgba(239,230,210,.12)" stroke="#C9A45C" stroke-width="1.2"/>';
    } else if (tier === 'low') {
      body = '<path d="M40 16 A14 14 0 1 0 46 38 A11 11 0 1 1 40 16 Z" fill="rgba(201,164,92,.26)" stroke="#C9A45C" stroke-width="1.3"/><path d="M10 42 Q21 35 32 42 T54 42 M14 49 Q23 44 32 49 T50 49" fill="none" stroke="#9ecfc9" stroke-width="1.3" stroke-linecap="round"/>';
    } else if (tier === 'mid') {
      body = '<circle cx="32" cy="30" r="16" fill="none" stroke="#C9A45C" stroke-width="1.3"/><polygon points="32,12 35,27 50,30 35,33 32,48 29,33 14,30 29,27" fill="rgba(201,164,92,.28)" stroke="#EFE6D2"/><path d="M11 49 Q21 43 32 49 T53 49" fill="none" stroke="#C9A45C" stroke-width="1.4" stroke-linecap="round"/>';
    } else {
      body = '<path d="M18 30 L23 18 L32 25 L41 18 L46 30 Z" fill="rgba(201,164,92,.34)" stroke="#f5d89a" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 42 Q18 31 28 40 Q38 48 48 38 T56 38 M10 50 Q22 42 34 50 T54 48" fill="none" stroke="#f5d89a" stroke-width="1.5" stroke-linecap="round"/>';
    }
    return '<svg class="tide-emblem-svg" viewBox="0 0 64 64" aria-hidden="true">' + body + '</svg>';
  }

  function buildCardArtMarkup(v) {
    var tier = getCardTier(v);
    var src = TIDE_ART[tier];
    if (src) {
      return '<img class="tide-card-art-img" src="' + escapeHtml(src) + '" alt="">';
    }
    return buildFallbackEmblemSvg(v);
  }

  function buildCardFaceInner(cardVal, bonusVal, isSmall) {
    var v = Number(cardVal);
    var isSugar = v === 0;
    var eff = !isSugar && bonusVal ? ('<span class="tide-card-plus3-tag">+' + bonusVal + '</span>') : '';
    var label = getCardTierLabel(v);
    var pips = '';
    if (!isSugar) {
      for (var i = 0; i < v; i++) pips += '<span class="tide-card-pip"></span>';
    } else {
      pips = '<span class="tide-card-pip is-sugar"></span>';
    }
    return (
      '<div class="tide-card-corner">' +
        '<span class="tide-card-num">' + (isSugar ? '0' : v) + '</span>' +
        eff +
      '</div>' +
      '<div class="tide-card-art-frame">' +
        buildCardArtMarkup(v) +
        '<span class="tide-card-art-badge">' + (isSugar ? '✦' : v) + '</span>' +
      '</div>' +
      '<div class="tide-card-footer">' +
        '<div class="tide-card-pips" aria-hidden="true">' + pips + '</div>' +
        (isSmall ? '' : '<span class="tide-card-tier-label">' + label + '</span>') +
      '</div>'
    );
  }

  function buildBoardCardMarkup(cardVal, bonusVal, revealed) {
    var v = Number(cardVal);
    var tier = getCardTier(v);
    var faceCls = 'tide-card-face tide-card-front tier-' + tier + (v === 0 ? ' is-sugar' : '');
    return (
      '<div class="tide-board-card' + (revealed ? ' is-revealed' : '') + '">' +
        '<div class="tide-card-face tide-card-back"><img src="' + getCardBackUrl() + '" alt=""></div>' +
        '<div class="' + faceCls + '">' + buildCardFaceInner(v, bonusVal, true) + '</div>' +
      '</div>'
    );
  }

  function createTideView(mountEl, handlers) {
    var el = mountEl;
    var h = handlers || {};
    var timers = [];
    var ambientRafId = null;
    var displayedPlayerScore = 0;
    var displayedXiScore = 0;
    var lastXiSprite = 'welcome';
    var speechText = '';
    var ruleUserToggled = false;

    function schedule(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function stopAmbientDust() {
      if (ambientRafId && root.cancelAnimationFrame) {
        root.cancelAnimationFrame(ambientRafId);
      }
      ambientRafId = null;
    }

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      stopAmbientDust();
    }

    function startAmbientDust() {
      stopAmbientDust();
      if (isReducedMotion()) return;
      var canvas = el.querySelector('#tide-ambient-canvas');
      var stage = el.querySelector('#tide-stage');
      if (!canvas || !canvas.getContext || !stage) return;

      var ctx = canvas.getContext('2d');
      var w = (canvas.width = canvas.clientWidth || 1280);
      var hgt = (canvas.height = canvas.clientHeight || 720);
      var motes = [];
      for (var i = 0; i < 26; i++) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * hgt,
          r: 0.9 + Math.random() * 1.8,
          vx: (Math.random() - 0.35) * 0.22,
          vy: -0.14 - Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.16 + Math.random() * 0.34
        });
      }

      function tick() {
        if (!el || !el.querySelector('#tide-ambient-canvas')) {
          ambientRafId = null;
          return;
        }
        if (canvas.clientWidth && Math.abs(canvas.width - canvas.clientWidth) > 40) {
          w = (canvas.width = canvas.clientWidth);
          hgt = (canvas.height = canvas.clientHeight);
        }
        var lighting = stage.getAttribute('data-tide-stage') || 'calm';
        var speedMult = lighting === 'climax' ? 1.55 : (lighting === 'rising' ? 1.22 : 1.0);
        var tint = lighting === 'climax' ? '186, 218, 245' : '232, 198, 134';

        ctx.clearRect(0, 0, w, hgt);
        for (var j = 0; j < motes.length; j++) {
          var m = motes[j];
          m.phase += 0.025 * speedMult;
          m.x += (m.vx + Math.sin(m.phase) * 0.12) * speedMult;
          m.y += m.vy * speedMult;
          if (m.y < -10) { m.y = hgt + 10; m.x = Math.random() * w; }
          if (m.x < -10) m.x = w + 10;
          if (m.x > w + 10) m.x = -10;
          var tw = 0.55 + 0.45 * Math.sin(m.phase * 1.6);
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + tint + ',' + (m.alpha * tw).toFixed(3) + ')';
          ctx.fill();
        }
        ambientRafId = root.requestAnimationFrame ? root.requestAnimationFrame(tick) : null;
      }
      if (root.requestAnimationFrame) {
        ambientRafId = root.requestAnimationFrame(tick);
      }
    }

    function mountShell() {
      var title = loreGet('tideAuction.title', '涨潮拍卖');
      var tagline = loreGet('tideAuction.tagline', '规则一张杯垫写得下，深度连汐都没算透。');

      var gobletArtHtml = TIDE_ART.goblet
        ? '<img class="tide-goblet-art" src="' + escapeHtml(TIDE_ART.goblet) + '" alt="">'
        : '';
      var coasterArtHtml = TIDE_ART.coaster
        ? '<img class="tide-coaster-art" src="' + escapeHtml(TIDE_ART.coaster) + '" alt="">'
        : '';
      var briefRules = loreGet('tideAuction.briefRules', [
        '<strong>圆杯垫</strong>：竞拍酒单分值，大牌赢酒单＋积潮。',
        '<strong>平局</strong>：酒单留入积潮杯待下轮赢走。',
        '<strong>0 方糖</strong>：让步换下轮 +3；双 0 触发满潮 ×2。',
        '<strong>胜负</strong>：10 打 9 轮，大潮过 <strong>22.5 分</strong>稳胜。'
      ]);
      var briefListHtml = Array.isArray(briefRules)
        ? briefRules.map(function (line) { return '<li>' + line + '</li>'; }).join('')
        : '';
      var coasterTip = loreGet('tideAuction.coasterUi.tooltip', '本轮酒单分值：大牌收走酒单＋积潮，平局入积潮杯。');

      el.innerHTML =
        '<div id="tide-stage" class="tide-stage" data-tide-stage="calm">' +
          '<div class="tide-bg-wrap" aria-hidden="true">' +
            '<img class="tide-bg-img" src="assets/bg-card-table.webp" alt="">' +
            '<div class="tide-window-shimmer">' +
              '<svg class="tide-sea-waves" viewBox="0 0 240 160" preserveAspectRatio="none">' +
                '<path class="tide-wave-path" d="M0 98 Q30 88 60 98 T120 98 T180 98 T240 98"/>' +
                '<path class="tide-wave-path" style="animation-delay:-2s" d="M0 118 Q30 108 60 118 T120 118 T180 118 T240 118"/>' +
                '<path class="tide-wave-path" style="animation-delay:-4s" d="M0 138 Q30 128 60 138 T120 138 T180 138 T240 138"/>' +
              '</svg>' +
            '</div>' +
            '<div class="tide-candle-glow"></div>' +
            '<canvas id="tide-ambient-canvas" class="tide-ambient-canvas"></canvas>' +
            '<div class="tide-vignette"></div>' +
          '</div>' +

          '<div class="tide-xi-seat" aria-hidden="true">' +
            '<img id="tide-xi-img" class="tide-xi-img" src="' + getSpriteUrl('welcome') + '" alt="汐">' +
          '</div>' +

          '<!-- 前景胡桃木牌桌实景遮挡层（沿 68.8% 桌沿同位裁切，汐稳坐桌后） -->' +
          '<div class="tide-fg-bar" aria-hidden="true">' +
            '<img class="tide-bg-img tide-table-fg-img" src="assets/bg-card-table.webp" alt="">' +
            '<div class="tide-velvet-grain"></div>' +
          '</div>' +

          '<header class="tide-topbar">' +
            '<div class="tide-top-left">' +
              '<span class="tide-title-pill" title="' + escapeHtml(tagline) + '">🌊 ' + escapeHtml(title) + '</span>' +
              '<div class="tide-mode-tabs" role="tablist" aria-label="对局模式">' +
                '<button class="tide-tab-btn" data-mode="small" type="button">小潮 3轮</button>' +
                '<button class="tide-tab-btn is-active" data-mode="standard" type="button">大潮 9轮</button>' +
                '<button class="tide-tab-btn" data-mode="daily" type="button">每日潮汐</button>' +
                '<button class="tide-tab-btn" data-mode="research" type="button">研究模式</button>' +
              '</div>' +
              '<div id="tide-diff-tabs" class="tide-mode-tabs" aria-label="汐的认真程度">' +
                '<button class="tide-tab-btn" data-diff="gentle" type="button">浅酌</button>' +
                '<button class="tide-tab-btn is-active" data-diff="serious" type="button">认真</button>' +
                '<button class="tide-tab-btn" data-diff="midnight" type="button">零时</button>' +
              '</div>' +
            '</div>' +
            '<div class="tide-top-right">' +
              '<button id="tide-btn-rules" class="tide-pill-btn" type="button">📖 规则与猜想</button>' +
              '<button id="tide-btn-audit" class="tide-pill-btn" type="button">🔍 验印</button>' +
              '<button id="tide-btn-mute" class="tide-pill-btn" type="button">🔊</button>' +
              '<button id="tide-btn-restart" class="tide-pill-btn is-accent" type="button">↺ 重洗</button>' +
              '<button id="tide-btn-exit" class="tide-pill-btn" type="button">← 回吧台</button>' +
            '</div>' +
          '</header>' +

          '<div class="tide-wings">' +
            '<aside class="tide-left-wing">' +
              '<div class="tide-ledger-card">' +
                '<div id="tide-player-score-badge" class="tide-score-badge is-player">' +
                  '<span class="tide-score-label">你的总分</span>' +
                  '<strong id="tide-player-score" class="tide-score-num">0</strong>' +
                  '<span id="tide-player-cups" class="tide-cups-tag">0 杯</span>' +
                  '<span id="tide-player-bonus" class="tide-bonus-pill tide-is-hidden">+3 糖潮</span>' +
                '</div>' +
                '<div id="tide-xi-score-badge" class="tide-score-badge is-xi">' +
                  '<span class="tide-score-label">汐的总分</span>' +
                  '<strong id="tide-xi-score" class="tide-score-num">0</strong>' +
                  '<span id="tide-xi-cups" class="tide-cups-tag">0 杯</span>' +
                  '<span id="tide-xi-bonus" class="tide-bonus-pill tide-is-hidden">+3 糖潮</span>' +
                '</div>' +
                '<div id="tide-menu-tracker" class="tide-menu-tracker" title="酒单进度">' +
                  '<span class="tide-menu-tracker-label">酒单</span>' +
                  '<div id="tide-menu-bars" class="tide-menu-bars"></div>' +
                '</div>' +
              '</div>' +
              '<div id="tide-rule-strip" class="tide-rule-strip">' +
                '<div class="tide-rule-head">' +
                  '<span class="tide-rule-title">' + escapeHtml(loreGet('tideAuction.briefRuleTitle', '📜 简明规则')) + '</span>' +
                  '<div class="tide-rule-head-btns">' +
                    '<button id="tide-btn-rule-more" class="tide-rule-mini-btn" type="button">' + escapeHtml(loreGet('tideAuction.briefRuleDetailBtn', '详规')) + '</button>' +
                    '<button id="tide-btn-rule-toggle" class="tide-rule-mini-btn" type="button" aria-expanded="true">' + escapeHtml(loreGet('tideAuction.briefRuleHideBtn', '收起')) + '</button>' +
                  '</div>' +
                '</div>' +
                '<ul id="tide-rule-list" class="tide-rule-list">' + briefListHtml + '</ul>' +
              '</div>' +
              '<div id="tide-research-strip" class="tide-research-strip tide-is-hidden">' +
                '<div class="tide-research-title"><span>📓 汐的草稿本</span><span id="tide-research-round">R1</span></div>' +
                '<div id="tide-research-bars"></div>' +
              '</div>' +
            '</aside>' +

            '<aside class="tide-right-wing">' +
              '<div id="tide-speech" class="tide-speech-bubble">' +
                '<span class="tide-speech-tag">汐 · 海窗牌桌</span>' +
                '<span id="tide-speech-text"></span>' +
              '</div>' +
              '<div class="tide-xi-hand-panel">' +
                '<span class="tide-xi-hand-label">汐的余牌</span>' +
                '<div id="tide-xi-fan" class="tide-xi-fan" aria-hidden="true"></div>' +
              '</div>' +
            '</aside>' +
          '</div>' +

          '<main class="tide-arena">' +
            '<div class="tide-play-slot-wrap">' +
              '<span class="tide-slot-caption">汐的落牌</span>' +
              '<div id="tide-xi-slot" class="tide-slot-box"></div>' +
            '</div>' +

            '<div class="tide-center-pot-col">' +
              '<div id="tide-pot-box" class="tide-pot-goblet-box pot-tier-0' + (TIDE_ART.goblet ? ' has-goblet-art' : '') + '">' +
                gobletArtHtml +
                '<svg class="tide-goblet-svg" viewBox="0 0 92 121" aria-hidden="true">' +
                  '<defs>' +
                    '<clipPath id="tide-goblet-inner-clip">' +
                      '<path d="M21 18 C22 36 25 58 46 59 C67 58 70 36 71 18 Q46 21 21 18 Z"/>' +
                    '</clipPath>' +
                  '</defs>' +
                  '<g clip-path="url(#tide-goblet-inner-clip)">' +
                    '<g id="tide-liquid-level" class="tide-liquid-wave" transform="translate(0, 64)">' +
                      '<path id="tide-liquid-shape" class="tide-wave-slide" d="M-20 4 Q0 0 20 4 T60 4 T100 4 T140 4 L140 72 L-20 72 Z" fill="#2f78a8" opacity="0.88"/>' +
                      '<circle class="tide-liq-bubble" cx="35" cy="14" r="1.4" fill="rgba(239,230,210,0.68)"/>' +
                      '<circle class="tide-liq-bubble" cx="55" cy="20" r="1.1" fill="rgba(239,230,210,0.58)" style="animation-delay:-0.9s"/>' +
                    '</g>' +
                  '</g>' +
                  '<polygon class="tide-goblet-ice" points="39,50 46,46 53,52 45,56" fill="rgba(239,230,210,0.48)" stroke="rgba(255,255,255,0.66)" stroke-width="0.9"/>' +
                  '<g class="tide-goblet-drops" fill="var(--parchment)" opacity="0">' +
                    '<circle cx="26" cy="28" r="1.4"/><circle cx="65" cy="36" r="1.3"/><circle cx="59" cy="49" r="1.2"/>' +
                  '</g>' +
                  '<path class="tide-goblet-overflow" d="M71 20 Q77 36 70 54" fill="none" stroke="var(--brass)" stroke-width="2" stroke-linecap="round" opacity="0"/>' +
                  (TIDE_ART.goblet ? '' : (
                    '<path d="M21 18 C22 36 25 58 46 59 C67 58 70 36 71 18 Q46 21 21 18 Z" fill="rgba(255,255,255,0.04)" stroke="var(--brass)" stroke-width="1.8"/>' +
                    '<path d="M46 59 L46 106 M26 108 L66 108" stroke="var(--brass)" stroke-width="2.1" stroke-linecap="round"/>'
                  )) +
                '</svg>' +
                '<div class="tide-pot-label"><span>积潮</span><strong id="tide-pot-num" class="tide-pot-num">0</strong></div>' +
              '</div>' +

              '<div class="tide-coaster-col">' +
                '<div id="tide-menu-coaster" class="tide-menu-coaster' + (TIDE_ART.coaster ? ' has-coaster-art' : '') + '" title="' + escapeHtml(coasterTip) + '">' +
                  coasterArtHtml +
                  '<span class="tide-coaster-badge" id="tide-round-badge">第 1 轮</span>' +
                  '<strong id="tide-drink-num" class="tide-coaster-num" title="' + escapeHtml(coasterTip) + '">?</strong>' +
                  '<div id="tide-drink-pips" class="tide-coaster-pips" aria-hidden="true"></div>' +
                '</div>' +
                '<div id="tide-coaster-caption" class="tide-pot-label" title="' + escapeHtml(coasterTip) + '">' +
                  '<span id="tide-coaster-lbl">' + escapeHtml(loreGet('tideAuction.coasterUi.baseLabel', '本轮酒单')) + '</span>' +
                  '<strong id="tide-stake-num" class="tide-pot-num">?</strong>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="tide-play-slot-wrap">' +
              '<span class="tide-slot-caption">你的出牌</span>' +
              '<div id="tide-player-slot" class="tide-slot-box"></div>' +
            '</div>' +
          '</main>' +

          '<div class="tide-hand-dock">' +
            '<div id="tide-hand-fan" class="tide-hand-fan" role="group" aria-label="你的手牌"></div>' +
          '</div>' +

          '<svg id="tide-flow-svg" class="tide-flow-svg tide-is-hidden" aria-hidden="true">' +
            '<path id="tide-flow-path" fill="none" stroke="var(--brass)" stroke-width="3.2" stroke-linecap="round"/>' +
          '</svg>' +
          '<canvas id="tide-sugar-canvas" class="tide-sugar-canvas tide-is-hidden" aria-hidden="true"></canvas>' +

          '<div id="tide-full-slash" class="tide-full-slash" aria-hidden="true">' +
            '<div class="tide-full-band">' +
              '<span class="tide-full-main">满潮 ×2</span>' +
              '<span class="tide-full-sub">DOUBLE SUGAR · TIDE SURGE</span>' +
            '</div>' +
          '</div>' +

          '<div id="tide-end-modal" class="tide-modal-backdrop tide-is-hidden">' +
            '<div class="tide-modal-card">' +
              '<div class="tide-modal-head">' +
                '<h3 id="tide-end-title" class="tide-modal-title"></h3>' +
                '<button id="tide-end-close" class="tide-pill-btn" type="button">收起</button>' +
              '</div>' +
              '<div id="tide-end-cg-wrap" class="tide-end-cg-wrap tide-is-hidden">' +
                '<img id="tide-end-cg-img" class="tide-end-cg-img" alt="终局留影">' +
              '</div>' +
              '<p id="tide-end-speech" style="margin:0 0 10px;font-size:13.5px;line-height:1.6;"></p>' +
              '<div id="tide-end-scores" class="tide-end-scores"></div>' +
              '<div id="tide-end-timeline" class="tide-timeline-grid"></div>' +
              '<div id="tide-end-research" class="tide-is-hidden" style="margin-top:10px;font-size:12px;"></div>' +
              '<div id="tide-daily-share-box" class="tide-quote-box tide-is-hidden"></div>' +
              '<div class="tide-modal-actions">' +
                '<button id="tide-btn-copy-share" class="tide-pill-btn is-accent tide-is-hidden" type="button">📋 复制今日战绩</button>' +
                '<button id="tide-btn-end-audit" class="tide-pill-btn" type="button">🔍 全盘火漆验印</button>' +
                '<button id="tide-btn-end-again" class="tide-pill-btn is-accent" type="button">再来一局</button>' +
                '<button id="tide-btn-end-bar" class="tide-pill-btn" type="button">回到海吧</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div id="tide-rules-modal" class="tide-modal-backdrop tide-is-hidden">' +
            '<div class="tide-modal-card">' +
              '<div class="tide-modal-head">' +
                '<h3 class="tide-modal-title">📖 汐的杯垫规则与未解猜想</h3>' +
                '<button id="tide-rules-close" class="tide-pill-btn" type="button">关闭</button>' +
              '</div>' +
              '<div id="tide-rules-body"></div>' +
            '</div>' +
          '</div>' +

          '<div id="tide-audit-modal" class="tide-modal-backdrop tide-is-hidden">' +
            '<div class="tide-modal-card">' +
              '<div class="tide-modal-head">' +
                '<h3 class="tide-modal-title">🔍 星月火漆 · 承诺揭示验印</h3>' +
                '<button id="tide-audit-close" class="tide-pill-btn" type="button">关闭</button>' +
              '</div>' +
              '<p style="margin:0 0 10px;font-size:12.5px;opacity:0.86;">每轮你选牌之前，汐已将她的出牌与随机盐值封入 SHA-256 火漆；揭牌后公开原文，可点击核验是否被篡改。</p>' +
              '<div id="tide-audit-list" style="max-height:46vh;overflow-y:auto;font-size:12px;"></div>' +
              '<div class="tide-modal-actions">' +
                '<button id="tide-btn-verify-all" class="tide-pill-btn is-accent" type="button">⚡ Web Crypto 现场校验</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      bindStaticEvents();
      startAmbientDust();
    }

    function bindStaticEvents() {
      el.querySelectorAll('[data-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (h.onSwitchMode) h.onSwitchMode(btn.getAttribute('data-mode'));
        });
      });
      el.querySelectorAll('[data-diff]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (h.onSwitchDifficulty) h.onSwitchDifficulty(btn.getAttribute('data-diff'));
        });
      });
      el.querySelector('#tide-btn-rules').addEventListener('click', openRulesModal);
      el.querySelector('#tide-btn-rule-more').addEventListener('click', openRulesModal);
      var ruleToggle = el.querySelector('#tide-btn-rule-toggle');
      if (ruleToggle) {
        ruleToggle.addEventListener('click', function () {
          var box = el.querySelector('#tide-rule-strip');
          if (!box) return;
          ruleUserToggled = true;
          var collapsed = box.classList.toggle('is-collapsed');
          ruleToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
          ruleToggle.textContent = collapsed
            ? loreGet('tideAuction.briefRuleShowBtn', '展开')
            : loreGet('tideAuction.briefRuleHideBtn', '收起');
        });
      }
      el.querySelector('#tide-rules-close').addEventListener('click', function () {
        el.querySelector('#tide-rules-modal').classList.add('tide-is-hidden');
      });
      el.querySelector('#tide-btn-audit').addEventListener('click', openAuditModal);
      el.querySelector('#tide-btn-end-audit').addEventListener('click', openAuditModal);
      el.querySelector('#tide-audit-close').addEventListener('click', function () {
        el.querySelector('#tide-audit-modal').classList.add('tide-is-hidden');
      });
      el.querySelector('#tide-btn-verify-all').addEventListener('click', runWebCryptoAudit);
      el.querySelector('#tide-btn-mute').addEventListener('click', function () {
        if (h.onToggleMute) h.onToggleMute();
      });
      el.querySelector('#tide-btn-restart').addEventListener('click', function () {
        if (h.onRestart) h.onRestart();
      });
      el.querySelector('#tide-btn-exit').addEventListener('click', function () {
        if (h.onExit) h.onExit();
      });
      el.querySelector('#tide-btn-end-bar').addEventListener('click', function () {
        if (h.onExit) h.onExit();
      });
      el.querySelector('#tide-btn-end-again').addEventListener('click', function () {
        el.querySelector('#tide-end-modal').classList.add('tide-is-hidden');
        if (h.onRestart) h.onRestart();
      });
      el.querySelector('#tide-end-close').addEventListener('click', function () {
        el.querySelector('#tide-end-modal').classList.add('tide-is-hidden');
      });
    }

    function setXiSprite(spriteKey) {
      var k = spriteKey || 'welcome';
      if (k === lastXiSprite) return;
      lastXiSprite = k;
      var img = el.querySelector('#tide-xi-img');
      if (img) img.src = getSpriteUrl(k);
    }

    function setSpeech(text, spriteKey) {
      if (spriteKey) setXiSprite(spriteKey);
      speechText = text || '';
      var box = el.querySelector('#tide-speech-text');
      if (box) box.textContent = speechText;
    }

    function updateMuteIcon(muted) {
      var b = el.querySelector('#tide-btn-mute');
      if (b) b.textContent = muted ? '🔇' : '🔊';
    }

    function updatePotVisual(pot) {
      var p = Math.max(0, Number(pot) || 0);
      var box = el.querySelector('#tide-pot-box');
      var num = el.querySelector('#tide-pot-num');
      var liq = el.querySelector('#tide-liquid-level');
      var shape = el.querySelector('#tide-liquid-shape');
      var drops = box ? box.querySelector('.tide-goblet-drops') : null;
      if (!box) return;

      box.classList.remove('pot-tier-0', 'pot-tier-1', 'pot-tier-2', 'pot-tier-3');
      var tier = 0;
      var color = '#2f78a8';
      var yPos = 64;
      if (p >= 17) {
        tier = 3;
        color = '#C9A45C';
        yPos = 17;
      } else if (p >= 9) {
        tier = 2;
        color = '#C9A45C';
        yPos = 35 - Math.round(((p - 9) / 8) * 13);
      } else if (p >= 1) {
        tier = 1;
        color = '#2f78a8';
        yPos = 51 - Math.round((p / 8) * 14);
      }
      box.classList.add('pot-tier-' + tier);
      if (num) num.textContent = String(p);
      if (liq) liq.setAttribute('transform', 'translate(0, ' + yPos + ')');
      if (shape) shape.setAttribute('fill', color);
      if (drops) drops.setAttribute('opacity', tier >= 2 ? '0.85' : '0');
    }

    function animateScore(targetEl, fromVal, toVal) {
      if (!targetEl) return;
      if (isReducedMotion() || fromVal === toVal) {
        targetEl.textContent = String(toVal);
        return;
      }
      var start = Date.now();
      var dur = 420;
      function tick() {
        var t = Math.min(1, (Date.now() - start) / dur);
        var cur = Math.round(fromVal + (toVal - fromVal) * t);
        targetEl.textContent = String(cur);
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    function updateFanNeighborParting(cards, activeIdx) {
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.remove('is-left-of-hover', 'is-right-of-hover');
        if (activeIdx >= 0) {
          if (i < activeIdx) cards[i].classList.add('is-left-of-hover');
          else if (i > activeIdx) cards[i].classList.add('is-right-of-hover');
        }
      }
    }

    function renderStaticState(state, seal, busy) {
      if (!state) return;
      var stage = el.querySelector('#tide-stage');
      if (stage) {
        var lighting = root.MidnightTideRules ? root.MidnightTideRules.getLightingStage(state) : 'calm';
        stage.setAttribute('data-tide-stage', lighting);
      }

      el.querySelectorAll('[data-mode]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-mode') === state.mode);
      });
      var diffWrap = el.querySelector('#tide-diff-tabs');
      if (diffWrap) diffWrap.classList.toggle('tide-is-hidden', state.mode === 'small');
      el.querySelectorAll('[data-diff]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-diff') === state.difficulty);
      });

      // 汐的牌背浅扇
      var xiFan = el.querySelector('#tide-xi-fan');
      if (xiFan) {
        var xCount = state.xiHand.length;
        var midX = (xCount - 1) / 2;
        var xHtml = '';
        var backUrl = getCardBackUrl();
        for (var i = 0; i < xCount; i++) {
          var off = i - midX;
          xHtml += '<span class="tide-xi-mini-back" style="--xi-rot:' + (off * 4).toFixed(1) + 'deg;--xi-y:' + Math.round(Math.abs(off) * 1.6) + 'px;background-image:url(\'' + escapeHtml(backUrl) + '\');"></span>';
        }
        xiFan.innerHTML = xHtml;
      }

      var xScoreEl = el.querySelector('#tide-xi-score');
      var pScoreEl = el.querySelector('#tide-player-score');
      animateScore(xScoreEl, displayedXiScore, state.xiScore);
      animateScore(pScoreEl, displayedPlayerScore, state.playerScore);
      displayedXiScore = state.xiScore;
      displayedPlayerScore = state.playerScore;

      el.querySelector('#tide-xi-cups').textContent = state.xiCups + ' 杯';
      el.querySelector('#tide-player-cups').textContent = state.playerCups + ' 杯';
      el.querySelector('#tide-xi-bonus').classList.toggle('tide-is-hidden', !(state.xiBonus > 0));
      el.querySelector('#tide-player-bonus').classList.toggle('tide-is-hidden', !(state.playerBonus > 0));

      updatePotVisual(state.pot);

      el.querySelector('#tide-round-badge').textContent = '第 ' + Math.max(1, state.round) + '/' + state.totalRounds + ' 轮';
      var coaster = el.querySelector('#tide-menu-coaster');
      if (coaster) coaster.classList.remove('is-gliding-pot');
      el.querySelector('#tide-drink-num').textContent = state.currentDrink != null ? String(state.currentDrink) : '?';
      el.querySelector('#tide-drink-pips').innerHTML = state.currentDrink ? renderPipsHtml(state.currentDrink) : '';
      var unit = loreGet('tideAuction.coasterUi.unit', '分');
      var cLbl = el.querySelector('#tide-coaster-lbl');
      var sNum = el.querySelector('#tide-stake-num');
      var stake = state.currentDrink != null ? (state.currentDrink + (state.pot || 0)) : null;
      if (cLbl) {
        cLbl.textContent = state.pot > 0
          ? loreGet('tideAuction.coasterUi.withPotLabel', '本轮共抢')
          : loreGet('tideAuction.coasterUi.baseLabel', '本轮酒单');
      }
      if (sNum) {
        sNum.textContent = stake != null ? (stake + unit) : '?';
      }

      var barsHtml = '';
      for (var r = 1; r <= state.totalRounds; r++) {
        var cls = 'tide-menu-bar-item' + (r < state.round ? ' is-used' : (r === state.round ? ' is-current' : ''));
        barsHtml += '<span class="' + cls + '"></span>';
      }
      el.querySelector('#tide-menu-bars').innerHTML = barsHtml;
      var tracker = el.querySelector('#tide-menu-tracker');
      if (tracker) {
        tracker.title = state.history.map(function (it) {
          return 'R' + it.round + ' 酒' + it.drink + '：你' + it.playerCard + ' vs 汐' + it.xiCard;
        }).join('\n') || '尚无已结算轮次';
      }

      var xiSlot = el.querySelector('#tide-xi-slot');
      var plSlot = el.querySelector('#tide-player-slot');
      if (!busy) {
        if (seal) {
          var crest = root.MidnightTideRules ? root.MidnightTideRules.formatWaxCrest(seal.hash) : '✦ 火漆';
          var pts = [[-26,-24,-65,'28,28 16,14 26,12'],[24,-26,72,'32,28 44,14 34,12'],[-28,14,-95,'28,32 12,30 16,42'],[28,16,88,'32,32 48,30 44,42'],[-12,28,-45,'26,34 20,48 30,44'],[14,28,52,'34,34 40,48 30,44']];
          var sh = pts.map(function (q) { return '<polygon points="' + q[3] + '" style="--sx:' + q[0] + 'px;--sy:' + q[1] + 'px;--sr:' + q[2] + 'deg"/>'; }).join('');
          xiSlot.innerHTML =
            buildBoardCardMarkup(seal.card, state.xiBonus, false) +
            '<button type="button" id="tide-slot-wax-btn" class="tide-wax-wrap" title="SHA-256：' + escapeHtml(seal.hash.slice(0, 14)) + '…">🔒 ' + escapeHtml(crest) + '</button>' +
            '<svg class="tide-wax-shards" viewBox="0 0 60 60" aria-hidden="true">' + sh + '</svg>';
          var wb = xiSlot.querySelector('#tide-slot-wax-btn');
          if (wb) wb.addEventListener('click', openAuditModal);
        } else {
          xiSlot.innerHTML = '<span class="tide-slot-placeholder">汐思索中…</span>';
        }
        plSlot.innerHTML = '<span class="tide-slot-placeholder">从下方选 1 张牌<br>（含 0 方糖）</span>';
      }

      // 玩家 3D 扇形手牌（金属流光 + 邻牌微让位）
      var fan = el.querySelector('#tide-hand-fan');
      var hand = state.playerHand;
      var mid = (hand.length - 1) / 2;
      var canPlay = state.phase === 'commit' && !busy;
      fan.innerHTML = '';
      var cardNodes = [];
      hand.forEach(function (c, idx) {
        var off = idx - mid;
        var tier = getCardTier(c);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tide-hand-card tier-' + tier + (c === 0 ? ' is-sugar' : (state.playerBonus > 0 ? ' has-plus3' : ''));
        btn.setAttribute('data-tier', tier);
        btn.disabled = !canPlay;
        btn.style.setProperty('--h-rot', (off * 2.8).toFixed(2) + 'deg');
        btn.style.setProperty('--h-y', Math.round(Math.abs(off) * Math.abs(off) * 1.25) + 'px');
        btn.style.setProperty('--h-z', String(2 + idx));
        btn.setAttribute('aria-label', c === 0 ? '打出 0 方糖（下轮+3）' : ('打出数字牌 ' + c));
        btn.innerHTML = buildCardFaceInner(c, c > 0 ? state.playerBonus : 0, state.maxCard === 9);
        btn.addEventListener('click', function () {
          if (h.onPlayCard) h.onPlayCard(c);
        });
        btn.addEventListener('mouseenter', function () {
          if (!btn.disabled) updateFanNeighborParting(cardNodes, idx);
        });
        btn.addEventListener('mouseleave', function () {
          updateFanNeighborParting(cardNodes, -1);
        });
        btn.addEventListener('mousemove', function (e) {
          if (btn.disabled) return;
          var rect = btn.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var mx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
          var my = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
          btn.style.setProperty('--mx', mx.toFixed(1) + '%');
          btn.style.setProperty('--my', my.toFixed(1) + '%');
        });
        cardNodes.push(btn);
        fan.appendChild(btn);
      });

      var rStrip = el.querySelector('#tide-research-strip');
      if (rStrip) {
        rStrip.classList.toggle('tide-is-hidden', state.mode !== 'research' || state.history.length === 0);
      }
    }

    function updateResearchStrip(lastEntry) {
      var strip = el.querySelector('#tide-research-strip');
      var bars = el.querySelector('#tide-research-bars');
      var roundTag = el.querySelector('#tide-research-round');
      if (!strip || !bars || !lastEntry || !lastEntry.xiProbs || !lastEntry.xiHandSnapshot) return;
      roundTag.textContent = 'R' + lastEntry.round + ' 酒' + lastEntry.drink;
      var html = '';
      lastEntry.xiHandSnapshot.forEach(function (card, idx) {
        var pct = Math.round((lastEntry.xiProbs[idx] || 0) * 100);
        if (pct < 2 && card !== lastEntry.xiCard) return;
        html +=
          '<div class="tide-prob-row">' +
            '<span>' + (card === 0 ? '✦0' : ('牌' + card)) + (card === lastEntry.xiCard ? '✓' : '') + '</span>' +
            '<div class="tide-prob-track"><div class="tide-prob-fill" style="width:' + pct + '%"></div></div>' +
            '<span>' + pct + '%</span>' +
          '</div>';
      });
      bars.innerHTML = html;
      strip.classList.remove('tide-is-hidden');
      if (!ruleUserToggled) {
        var rBox = el.querySelector('#tide-rule-strip');
        var tBtn = el.querySelector('#tide-btn-rule-toggle');
        if (rBox && !rBox.classList.contains('is-collapsed')) {
          rBox.classList.add('is-collapsed');
          if (tBtn) {
            tBtn.setAttribute('aria-expanded', 'false');
            tBtn.textContent = loreGet('tideAuction.briefRuleShowBtn', '展开');
          }
        }
      }
    }

    function triggerSugarParticles() {
      if (isReducedMotion()) return;
      var canvas = el.querySelector('#tide-sugar-canvas');
      if (!canvas || !canvas.getContext) return;
      canvas.classList.remove('tide-is-hidden');
      canvas.width = canvas.clientWidth || 900;
      canvas.height = canvas.clientHeight || 600;
      var ctx = canvas.getContext('2d');
      var cx = canvas.width * 0.5;
      var cy = canvas.height * 0.56;
      var parts = [];
      for (var i = 0; i < 36; i++) {
        var ang = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.35;
        var spd = 2.6 + Math.random() * 6.8;
        parts.push({
          x: cx + (i < 18 ? -18 : 18),
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.8,
          size: 3 + Math.random() * 4.5,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25,
          gold: i % 3 === 0,
          alpha: 1
        });
      }
      var frame = 0;
      function step() {
        frame += 1;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        var alive = false;
        for (var j = 0; j < parts.length; j++) {
          var p = parts[j];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.14;
          p.rot += p.vrot;
          p.alpha *= 0.945;
          if (p.alpha > 0.04) alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.gold ? '#C9A45C' : '#EFE6D2';
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.72, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        if (alive && frame < 58) requestAnimationFrame(step);
        else canvas.classList.add('tide-is-hidden');
      }
      requestAnimationFrame(step);
    }

    function playBezierFlow(toWinner) {
      if (isReducedMotion()) return;
      var svg = el.querySelector('#tide-flow-svg');
      var path = el.querySelector('#tide-flow-path');
      var potBox = el.querySelector('#tide-pot-box');
      var targetBadge = el.querySelector(toWinner === 'player' ? '#tide-player-score-badge' : '#tide-xi-score-badge');
      var stage = el.querySelector('#tide-stage');
      if (!svg || !path || !potBox || !targetBadge || !stage) return;

      var sr = stage.getBoundingClientRect();
      var pr = potBox.getBoundingClientRect();
      var tr = targetBadge.getBoundingClientRect();
      var x1 = pr.left + pr.width * 0.5 - sr.left;
      var y1 = pr.top + pr.height * 0.5 - sr.top;
      var x2 = tr.left + tr.width * 0.5 - sr.left;
      var y2 = tr.top + tr.height * 0.5 - sr.top;
      var cx = (x1 + x2) * 0.5 + (toWinner === 'player' ? -80 : 80);
      var cy = (y1 + y2) * 0.5 - 40;

      path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2);
      var len = path.getTotalLength ? path.getTotalLength() : 280;
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(len);
      svg.classList.remove('tide-is-hidden');

      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset 450ms ease-out, opacity 350ms ease';
      path.style.strokeDashoffset = '0';
      schedule(function () {
        svg.classList.add('tide-is-hidden');
        path.style.transition = '';
      }, 520);
    }

    function playRevealSequence(prevState, nextState, lastEntry, seal, audio, onDone) {
      var reduced = isReducedMotion();
      var xiSlot = el.querySelector('#tide-xi-slot');
      var plSlot = el.querySelector('#tide-player-slot');
      var stage = el.querySelector('#tide-stage');
      var potBox = el.querySelector('#tide-pot-box');

      plSlot.innerHTML = buildBoardCardMarkup(lastEntry.playerCard, lastEntry.playerBonusUsed, false);

      schedule(function () {
        var shards = xiSlot.querySelector('.tide-wax-shards');
        var wb = xiSlot.querySelector('#tide-slot-wax-btn');
        if (wb) wb.style.opacity = '0';
        if (shards && !reduced) shards.classList.add('is-shattering');
        if (audio) audio.playWaxBreak();
      }, reduced ? 40 : 250);

      schedule(function () {
        var xCardEl = xiSlot.querySelector('.tide-board-card');
        var pCardEl = plSlot.querySelector('.tide-board-card');
        if (xCardEl) xCardEl.classList.add('is-revealed');
        if (pCardEl) pCardEl.classList.add('is-revealed');

        if (lastEntry.outcome === 'full_tide') {
          if (audio) audio.playFullTideClimax(nextState.pot);
          setXiSprite('flustered');
          if (stage && !reduced) stage.classList.add('is-frozen');

          schedule(function () {
            if (stage) stage.classList.remove('is-frozen');
            triggerSugarParticles();
            if (potBox) potBox.classList.add('is-sugar-burst');
            var slash = el.querySelector('#tide-full-slash');
            if (slash) slash.classList.add('is-active');
            if (stage && !reduced) stage.classList.add('is-camera-push');
            if (root.MidnightBarHost && root.MidnightBarHost.triggerEyeCutIn) {
              root.MidnightBarHost.triggerEyeCutIn(
                loreGet('tideAuction.lines.fullTide', '……你也是甜党啊。两块方糖一碰，今晚的积潮可直接翻倍了！'),
                'serious',
                'FULL TIDE · 满潮 ×2'
              );
            }
            updatePotVisual(lastEntry.potAfter);
          }, reduced ? 80 : 300);

          schedule(function () {
            var slash = el.querySelector('#tide-full-slash');
            if (slash) slash.classList.remove('is-active');
            if (potBox) potBox.classList.remove('is-sugar-burst');
            if (stage) stage.classList.remove('is-camera-push');
            setSpeech(loreGet('tideAuction.lines.fullTide', '……你也是甜党啊。'), 'playful');
          }, reduced ? 650 : 1850);

          schedule(function () {
            if (nextState.mode === 'research') updateResearchStrip(lastEntry);
            if (onDone) onDone();
          }, reduced ? 800 : 2500);
          return;
        }

        if (audio) audio.playRevealChord(lastEntry.playerCard, lastEntry.xiCard, lastEntry.outcome);

        schedule(function () {
          if (lastEntry.outcome === 'player_win') {
            if (pCardEl) pCardEl.classList.add('is-win-push');
            if (xCardEl) xCardEl.classList.add('is-loser-sink');
          } else if (lastEntry.outcome === 'xi_win') {
            if (xCardEl) xCardEl.classList.add('is-win-push');
            if (pCardEl) pCardEl.classList.add('is-loser-sink');
          } else {
            if (xCardEl) { xCardEl.style.setProperty('--bump-x', '12px'); xCardEl.classList.add('is-tie-bump'); }
            if (pCardEl) { pCardEl.style.setProperty('--bump-x', '-12px'); pCardEl.classList.add('is-tie-bump'); }
            var coaster = el.querySelector('#tide-menu-coaster');
            if (coaster) coaster.classList.add('is-gliding-pot');
            if (audio) audio.playTieSurge(lastEntry.potAfter);
          }
        }, reduced ? 80 : 350);

        schedule(function () {
          if (lastEntry.outcome === 'player_win') playBezierFlow('player');
          else if (lastEntry.outcome === 'xi_win') playBezierFlow('xi');
          updatePotVisual(lastEntry.potAfter);
        }, reduced ? 120 : 500);

        schedule(function () {
          if (nextState.mode === 'research') updateResearchStrip(lastEntry);
          if (onDone) onDone();
        }, reduced ? 240 : 1000);
      }, reduced ? 60 : 400);
    }

    function openEndingModal(state) {
      var modal = el.querySelector('#tide-end-modal');
      if (!modal) return;
      var titleEl = el.querySelector('#tide-end-title');
      var speechEl = el.querySelector('#tide-end-speech');
      var scoresEl = el.querySelector('#tide-end-scores');
      var tlEl = el.querySelector('#tide-end-timeline');
      var resEl = el.querySelector('#tide-end-research');
      var shareBox = el.querySelector('#tide-daily-share-box');
      var copyBtn = el.querySelector('#tide-btn-copy-share');
      var cgWrap = el.querySelector('#tide-end-cg-wrap');
      var cgImg = el.querySelector('#tide-end-cg-img');

      var cgSrc = null;
      if (state.winner === 'player') {
        titleEl.textContent = '🌊 潮汐落幕 · 你赢下了这局';
        speechEl.textContent = loreGet('tideAuction.lines.endPlayerWin', '服气，这杯加了方糖的温苦茶请你的。');
        setXiSprite('defeat');
        cgSrc = TIDE_ART.cgPlayerWin;
      } else if (state.winner === 'xi') {
        titleEl.textContent = '🥂 潮汐落幕 · 汐守住了吧台';
        speechEl.textContent = loreGet('tideAuction.lines.endXiWin', '这场潮汐算我守住了。要不要复盘看看？');
        setXiSprite('playful');
        cgSrc = TIDE_ART.cgXiWin;
      } else {
        titleEl.textContent = '🥃 碰杯平局 · 各让一步';
        speechEl.textContent = loreGet('tideAuction.lines.endDraw', '分毫不差——碰个杯吧，这局算我请客。');
        setXiSprite('welcome');
        cgSrc = TIDE_ART.cgXiWin || TIDE_ART.cgPlayerWin;
      }

      if (cgWrap && cgImg) {
        if (cgSrc) {
          cgImg.src = cgSrc;
          cgWrap.classList.remove('tide-is-hidden');
        } else {
          cgImg.removeAttribute('src');
          cgWrap.classList.add('tide-is-hidden');
        }
      }

      scoresEl.innerHTML =
        '<div class="tide-end-score-box' + (state.winner === 'player' ? ' is-winner' : '') + '">' +
          '<span>你的总分（' + state.playerCups + ' 杯）</span><strong>' + state.playerScore + '</strong>' +
        '</div>' +
        '<div class="tide-end-score-box' + (state.winner === 'xi' ? ' is-winner' : '') + '">' +
          '<span>汐的总分（' + state.xiCups + ' 杯）</span><strong>' + state.xiScore + '</strong>' +
        '</div>';

      tlEl.innerHTML = state.history.map(function (it) {
        var cls = 'tide-tl-cell' + (it.outcome === 'player_win' ? ' is-pwin' : (it.outcome === 'xi_win' ? ' is-xwin' : ''));
        return (
          '<div class="' + cls + '">' +
            '<div>R' + it.round + ' 酒<strong>' + it.drink + '</strong></div>' +
            '<div>你' + it.playerCard + (it.playerBonusUsed ? '+3' : '') + ' / 汐' + it.xiCard + (it.xiBonusUsed ? '+3' : '') + '</div>' +
            '<div style="color:var(--brass);">' + (it.outcome === 'full_tide' ? '满潮×2' : (it.pointsAwarded ? ('+' + it.pointsAwarded) : '积潮')) + '</div>' +
          '</div>'
        );
      }).join('');

      if (state.mode === 'research') {
        resEl.classList.remove('tide-is-hidden');
        resEl.innerHTML = '<div style="color:var(--brass);margin-bottom:4px;">📓 研究模式复盘：每轮汐的真实落牌分布已随手牌记录于上述 9 格，剩余弃牌（你 ' + state.discardedPlayerCard + ' / 汐 ' + state.discardedXiCard + '）未计分。</div>';
      } else {
        resEl.classList.add('tide-is-hidden');
      }

      if (state.mode === 'daily' && root.MidnightTideRules) {
        var shareText = root.MidnightTideRules.formatDailyShare(state, state.dateStr);
        shareBox.textContent = shareText;
        shareBox.classList.remove('tide-is-hidden');
        copyBtn.classList.remove('tide-is-hidden');
        copyBtn.onclick = function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareText).then(function () {
              copyBtn.textContent = '✓ 已复制战绩串';
            }).catch(function () {});
          }
        };
      } else {
        shareBox.classList.add('tide-is-hidden');
        copyBtn.classList.add('tide-is-hidden');
      }

      modal.classList.remove('tide-is-hidden');
    }

    function openRulesModal() {
      var modal = el.querySelector('#tide-rules-modal');
      var body = el.querySelector('#tide-rules-body');
      if (!modal || !body) return;
      var quotes = loreGet('tideAuction.rulebookQuotes', []);
      var problems = loreGet('tideAuction.unsolvedProblems', []);
      var note = loreGet('tideAuction.unsolvedNote', '');
      var brief = loreGet('tideAuction.briefRules', []);

      var bHtml = Array.isArray(brief) && brief.length
        ? '<ul class="tide-rule-list" style="margin-bottom:10px;font-size:13px;">' + brief.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul>'
        : '<p style="font-size:13px;margin:0 0 10px;">双方手牌 0~9 打 9 轮，大牌拿走酒单＋积潮；0 号方糖换下轮 +3，双 0 触发满潮 ×2。</p>';

      var qHtml = quotes.map(function (q) {
        return '<div class="tide-quote-box">' + escapeHtml(q) + '</div>';
      }).join('');

      var pHtml = problems.map(function (p) {
        return '<div class="tide-conjecture-item"><h4>' + escapeHtml(p.title) + '</h4><p>' + escapeHtml(p.statement) + '</p></div>';
      }).join('');

      body.innerHTML =
        bHtml +
        qHtml +
        '<h4 style="color:var(--brass);margin:14px 0 8px;">🔬 汐草稿本 · 未解问题栏</h4>' +
        pHtml +
        '<p style="font-size:12px;opacity:0.84;margin:8px 0 0;">' + escapeHtml(note) + '</p>';

      modal.classList.remove('tide-is-hidden');
    }

    function openAuditModal() {
      var state = h.getState ? h.getState() : null;
      var modal = el.querySelector('#tide-audit-modal');
      var list = el.querySelector('#tide-audit-list');
      if (!modal || !list) return;
      var items = (state && state.history) || [];
      if (!items.length) {
        list.innerHTML = '<p style="opacity:0.75;">本局尚无已揭示的火漆记录；第一轮翻牌后即可在此逐手校验。</p>';
      } else {
        list.innerHTML = items.map(function (it) {
          return (
            '<div class="tide-conjecture-item" data-payload="' + escapeHtml(it.sealPayload || '') + '" data-hash="' + escapeHtml(it.sealHash || '') + '">' +
              '<h4>第 ' + it.round + ' 轮 · 汐出 ' + it.xiCard + ' vs 你出 ' + it.playerCard + '</h4>' +
              '<p>哈希：<code>' + escapeHtml(it.sealHash || '—') + '</code></p>' +
              '<p>原文：<code>' + escapeHtml(it.sealPayload || '—') + '</code> <span class="tide-audit-status"></span></p>' +
            '</div>'
          );
        }).join('');
      }
      modal.classList.remove('tide-is-hidden');
    }

    function runWebCryptoAudit() {
      var rows = el.querySelectorAll('#tide-audit-list [data-payload]');
      rows.forEach(function (row) {
        var payload = row.getAttribute('data-payload');
        var expected = row.getAttribute('data-hash');
        var status = row.querySelector('.tide-audit-status');
        if (!payload || !expected || !status) return;
        if (root.crypto && root.crypto.subtle && typeof TextEncoder !== 'undefined') {
          var buf = new TextEncoder().encode(payload);
          root.crypto.subtle.digest('SHA-256', buf).then(function (digest) {
            var arr = Array.prototype.slice.call(new Uint8Array(digest));
            var hex = arr.map(function (b) { return ('00' + b.toString(16)).slice(-2); }).join('');
            status.textContent = hex === expected ? '✓ Web Crypto 验真一致' : '✗ 不匹配';
            status.style.color = hex === expected ? 'var(--brass)' : '#E0475B';
          });
        } else if (root.MidnightTideRules) {
          var ok = root.MidnightTideRules.sha256Hex(payload) === expected;
          status.textContent = ok ? '✓ 本地 SHA-256 一致' : '✗ 不匹配';
          status.style.color = ok ? 'var(--brass)' : '#E0475B';
        }
      });
    }

    mountShell();

    return {
      clearTimers: clearTimers,
      setXiSprite: setXiSprite,
      setSpeech: setSpeech,
      updateMuteIcon: updateMuteIcon,
      renderStaticState: renderStaticState,
      playRevealSequence: playRevealSequence,
      openEndingModal: openEndingModal
    };
  }

  root.MidnightTideView = {
    create: createTideView
  };
})(typeof window !== 'undefined' ? window : globalThis);
