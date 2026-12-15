/* ==========================================================================
   《零时海吧》第三层「将军 · 极简折纸对局」灰盒 UI & 稀疏声场 (act3-general-ui.js)
   - 极简克制：所有电子音/暖光/粒子瞬间归零，仅保留落地灯侧影、暗红极光、十一与素牌
   - 严格从 MidnightLore (lore.json) 读取台词，JS 不硬编码中文台词
   - 支持键 1/2/3/4 出牌、M 静音、prefers-reduced-motion、终局全折纸翻开、秘密抽屉
   ========================================================================== */
(function (root) {
  'use strict';

  var MOVE_IDS = ['contest', 'guard', 'probe', 'reveal'];

  /* 极简声场：低频钟摆 + 纸张折叠声 + 稀疏巴赫小提琴 D 小调单音（零外部文件依赖） */
  function GeneralAudio(sharedSound) {
    this.shared = sharedSound || null;
    this.ctx = null;
    this.muted = sharedSound ? !!sharedSound.muted : false;
    this.clockTimer = null;
    this.bachTimer = null;
    this.bachIdx = 0;
    // D minor (Bach Partita No. 2 inspired sparse single-note motif)
    this.bachNotes = [293.66, 349.23, 440.0, 415.3, 440.0, 329.63, 293.66, 220.0];
  }

  GeneralAudio.prototype.ensureCtx = function () {
    if (this.shared && this.shared.ctx) {
      this.ctx = this.shared.ctx;
      if (this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
      return this.ctx;
    }
    if (!this.ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (AC) {
        try { this.ctx = new AC(); } catch (e) {}
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) {}
    }
    return this.ctx;
  };

  GeneralAudio.prototype.setMuted = function (flag) {
    this.muted = !!flag;
    if (this.shared && this.shared.setMuted) {
      this.shared.setMuted(this.muted);
    }
  };

  GeneralAudio.prototype.startAmbience = function () {
    this.stopAmbience();
    var self = this;
    this.clockTimer = setInterval(function () {
      if (self.muted || (typeof document !== 'undefined' && document.hidden)) return;
      self.playClockTick();
    }, 2400);

    this.bachTimer = setInterval(function () {
      if (self.muted || (typeof document !== 'undefined' && document.hidden)) return;
      var freq = self.bachNotes[self.bachIdx % self.bachNotes.length];
      self.bachIdx += 1;
      self.playSoloViolinNote(freq, 2.2, 0.022);
    }, 5600);
  };

  GeneralAudio.prototype.stopAmbience = function () {
    if (this.clockTimer) { clearInterval(this.clockTimer); this.clockTimer = null; }
    if (this.bachTimer) { clearInterval(this.bachTimer); this.bachTimer = null; }
  };

  GeneralAudio.prototype.playClockTick = function () {
    var ctx = this.ensureCtx();
    if (!ctx || this.muted) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.045);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.018, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch (e) {}
  };

  GeneralAudio.prototype.playPaperFold = function () {
    var ctx = this.ensureCtx();
    if (!ctx || this.muted) return;
    try {
      var dur = 0.14;
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 1.6;
      var g = ctx.createGain();
      g.gain.value = 0.045;
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch (e) {}
  };

  GeneralAudio.prototype.playSoloViolinNote = function (freq, duration, volume) {
    var ctx = this.ensureCtx();
    if (!ctx || this.muted) return;
    try {
      var now = ctx.currentTime;
      var dur = duration || 2.4;
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq || 293.66, now);

      // 极轻弓弦揉弦
      var vib = ctx.createOscillator();
      var vibGain = ctx.createGain();
      vib.frequency.value = 4.6;
      vibGain.gain.value = 1.6;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((freq || 293.66) * 2.1, now);
      filter.Q.value = 1.8;

      var g = ctx.createGain();
      var peak = volume || 0.032;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      vib.start(now);
      osc.stop(now + dur + 0.06);
      vib.stop(now + dur + 0.06);
    } catch (e) {}
  };

  function createAct3Controller() {
    var container = null;
    var engine = null;
    var audio = null;
    var keyHandler = null;
    var hoverStartTs = 0;
    var hoverMoveId = null;
    var lockedInput = false;
    var timers = [];

    function schedule(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
    }

    function cleanup() {
      clearTimers();
      if (audio) {
        audio.stopAmbience();
        audio = null;
      }
      if (keyHandler) {
        document.removeEventListener('keydown', keyHandler);
        keyHandler = null;
      }
      engine = null;
    }

    function loreGet(p, fb) {
      return root.MidnightLore ? root.MidnightLore.get(p, fb != null ? fb : '') : (fb || '');
    }

    function loreFmt(p, vars) {
      return root.MidnightLore ? root.MidnightLore.fmt(p, vars, '') : '';
    }

    function moveLabel(id) {
      return loreGet('act3.moves.' + id + '.name', id);
    }

    function isReducedMotion() {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function renderAbsentScreen(mountEl) {
      mountEl.classList.remove('is-hidden');
      mountEl.innerHTML =
        '<div class="act3-stage is-absent">' +
          '<div class="act3-aurora-band" aria-hidden="true"></div>' +
          '<div class="act3-absent-box">' +
            '<p class="act3-absent-line"></p>' +
            '<button id="act3-absent-back" class="act3-plain-btn" type="button"></button>' +
          '</div>' +
        '</div>';
      mountEl.querySelector('.act3-absent-line').textContent = loreGet('general.absentLine');
      var backBtn = mountEl.querySelector('#act3-absent-back');
      backBtn.textContent = loreGet('act3.ui.backBtn');
      backBtn.addEventListener('click', function () {
        cleanup();
        if (root.MidnightBarHost) root.MidnightBarHost.returnToBar();
      });
    }

    function open(mountEl, opts) {
      cleanup();
      container = mountEl;
      var skipIntro = !!(opts && opts.skipIntro);

      if (root.MidnightBarHost) {
        if (root.MidnightBarHost.enterActMode) root.MidnightBarHost.enterActMode();
        root.MidnightBarHost.suspendAudioForAct();
      }

      // 检查将军总开关 general.enabled
      var enabled = loreGet('general.enabled', true);
      if (enabled === false) {
        renderAbsentScreen(mountEl);
        return;
      }

      var Profile = root.MidnightProfile;
      var prior = Profile ? Profile.getGeneralPrior() : null;
      engine = new root.MidnightGeneralEngine({ prior: prior });

      var sharedSound = root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
      audio = new GeneralAudio(sharedSound);
      audio.ensureCtx();
      audio.startAmbience();

      mountEl.classList.remove('is-hidden');
      mountEl.innerHTML =
        '<div id="act3-stage" class="act3-stage">' +
          '<div class="act3-room-bg" aria-hidden="true">' +
            '<div class="act3-aurora-band"></div>' +
            '<div class="act3-lamp-glow"></div>' +
            '<div class="act3-violin-case"></div>' +
          '</div>' +

          '<header class="act3-topbar">' +
            '<div class="act3-meta-left">' +
              '<span class="act3-badge" id="act3-badge"></span>' +
              '<span class="act3-round" id="act3-round"></span>' +
              '<span class="act3-key-tag is-hidden" id="act3-key-tag"></span>' +
            '</div>' +
            '<div class="act3-meta-right">' +
              '<button id="act3-mute-btn" class="act3-mini-btn" type="button"></button>' +
              '<button id="act3-leave-btn" class="act3-mini-btn" type="button"></button>' +
            '</div>' +
          '</header>' +

          '<main class="act3-main">' +
            '<section class="act3-figure-zone">' +
              '<div id="act3-figure-card" class="act3-figure-card is-back">' +
                '<div class="act3-figure-silhouette" aria-hidden="true">' +
                  '<div class="act3-sil-head"></div>' +
                  '<div class="act3-sil-coat"></div>' +
                '</div>' +
                '<div class="act3-cat-eleven" aria-hidden="true">' +
                  '<span class="act3-cat-ears"></span>' +
                  '<span class="act3-cat-eyes"></span>' +
                '</div>' +
              '</div>' +
              '<div id="act3-eye-strip" class="act3-eye-strip is-hidden" aria-hidden="true">' +
                '<div class="act3-eye-slit"></div>' +
              '</div>' +
              '<div class="act3-dialogue-box">' +
                '<p id="act3-action-line" class="act3-action-line is-hidden"></p>' +
                '<p id="act3-speech-line" class="act3-speech-line"></p>' +
              '</div>' +
            '</section>' +

            '<section class="act3-desk">' +
              '<div class="act3-status-strip">' +
                '<div class="act3-stat-group">' +
                  '<span id="act3-chips-label" class="act3-stat-label"></span>' +
                  '<div id="act3-chips-row" class="act3-chips-row"></div>' +
                '</div>' +
                '<div class="act3-stat-group">' +
                  '<span id="act3-progress-label" class="act3-stat-label"></span>' +
                  '<div id="act3-progress-row" class="act3-progress-row"></div>' +
                '</div>' +
              '</div>' +

              '<div class="act3-slip-area">' +
                '<div id="act3-folded-slip" class="act3-folded-slip">' +
                  '<span id="act3-slip-status" class="act3-slip-status"></span>' +
                  '<strong id="act3-slip-reveal-text" class="act3-slip-reveal-text is-hidden"></strong>' +
                '</div>' +
                '<p id="act3-probe-hint" class="act3-probe-hint is-hidden"></p>' +
              '</div>' +

              '<div id="act3-cards-grid" class="act3-cards-grid"></div>' +
              '<p id="act3-kb-hint" class="act3-kb-hint"></p>' +
            '</section>' +
          '</main>' +

          '<section id="act3-end-panel" class="act3-end-panel is-hidden">' +
            '<div class="act3-end-inner">' +
              '<p id="act3-end-quote" class="act3-end-quote"></p>' +
              '<p id="act3-end-action" class="act3-end-action is-hidden"></p>' +
              '<p id="act3-end-sub" class="act3-end-sub"></p>' +
              '<div class="act3-slips-review-head" id="act3-slips-review-head"></div>' +
              '<div id="act3-slips-row" class="act3-slips-row"></div>' +
              '<div class="act3-end-actions">' +
                '<button id="act3-open-drawer-btn" class="act3-plain-btn is-accent is-hidden" type="button"></button>' +
                '<button id="act3-retry-btn" class="act3-plain-btn" type="button"></button>' +
                '<button id="act3-end-leave-btn" class="act3-plain-btn" type="button"></button>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<section id="act3-drawer-panel" class="act3-drawer-panel is-hidden"></section>' +
        '</div>';

      // 静态标签注入（全取自 lore.json）
      mountEl.querySelector('#act3-badge').textContent = loreGet('act3.badge');
      mountEl.querySelector('#act3-chips-label').textContent = loreGet('act3.ui.chipsLabel');
      mountEl.querySelector('#act3-progress-label').textContent = loreGet('act3.ui.progressLabel');
      mountEl.querySelector('#act3-key-tag').textContent = loreGet('act3.ui.keyTurnBadge');
      mountEl.querySelector('#act3-kb-hint').textContent = loreGet('act3.ui.keyboardHint');
      mountEl.querySelector('#act3-leave-btn').textContent = loreGet('act3.ui.leaveBtn');
      mountEl.querySelector('#act3-slips-review-head').textContent = loreGet('act3.ui.revealRowTitle');
      mountEl.querySelector('#act3-open-drawer-btn').textContent = loreGet('act3.ui.openDrawerBtn');
      mountEl.querySelector('#act3-retry-btn').textContent = loreGet('act3.ui.retryBtn');
      mountEl.querySelector('#act3-end-leave-btn').textContent = loreGet('act3.ui.leaveBtn');

      var muteBtn = mountEl.querySelector('#act3-mute-btn');
      function updateMuteBtn() {
        muteBtn.textContent = audio.muted ? loreGet('meta.muteOnLabel') : loreGet('meta.muteOffLabel');
        muteBtn.setAttribute('aria-pressed', String(audio.muted));
      }
      updateMuteBtn();
      muteBtn.addEventListener('click', function () {
        audio.ensureCtx();
        audio.setMuted(!audio.muted);
        updateMuteBtn();
      });

      function exitToBar() {
        cleanup();
        if (root.MidnightBarHost) root.MidnightBarHost.returnToBar();
      }
      mountEl.querySelector('#act3-leave-btn').addEventListener('click', exitToBar);
      mountEl.querySelector('#act3-end-leave-btn').addEventListener('click', exitToBar);
      mountEl.querySelector('#act3-retry-btn').addEventListener('click', function () {
        open(mountEl, { skipIntro: true });
      });
      mountEl.querySelector('#act3-open-drawer-btn').addEventListener('click', function () {
        renderSecretDrawer(mountEl.querySelector('#act3-drawer-panel'));
      });

      renderCardButtons();
      renderMeters();

      keyHandler = function (e) {
        if (!container || container.classList.contains('is-hidden')) return;
        if (e.key === 'm' || e.key === 'M') {
          audio.ensureCtx();
          audio.setMuted(!audio.muted);
          updateMuteBtn();
          return;
        }
        if (lockedInput || !engine || engine.finished) return;
        var map = { '1': 'contest', '2': 'guard', '3': 'probe', '4': 'reveal' };
        var moveId = map[e.key];
        if (moveId) {
          e.preventDefault();
          handleMovePlay(moveId);
        }
      };
      document.addEventListener('keydown', keyHandler);

      // 开场演出（首次进门背影给十一换水回头；重开 skipIntro 直接落纸）
      var openKind = engine.getOpeningKind();
      var figCard = mountEl.querySelector('#act3-figure-card');
      if (skipIntro) {
        figCard.classList.remove('is-back');
        figCard.classList.add('is-seated');
        setSpeech('', loreGet('act3.lines.' + openKind));
        beginNextRound(350);
      } else {
        if (openKind === 'clearedReturn') {
          figCard.classList.remove('is-back');
          figCard.classList.add('is-seated');
          setSpeech(loreGet('act3.lines.clearedReturnAction'), loreGet('act3.lines.clearedReturn'));
          beginNextRound(1200);
        } else {
          setSpeech(loreGet('act3.lines.firstEnterAction'), '');
          lockedInput = true;
          schedule(function () {
            figCard.classList.remove('is-back');
            figCard.classList.add('is-seated');
            setSpeech('', loreGet('act3.lines.' + openKind));
            beginNextRound(1100);
          }, isReducedMotion() ? 200 : 1200);
        }
      }
    }

    function setSpeech(actionText, speechText) {
      if (!container) return;
      var aEl = container.querySelector('#act3-action-line');
      var sEl = container.querySelector('#act3-speech-line');
      if (actionText) {
        aEl.textContent = actionText;
        aEl.classList.remove('is-hidden');
      } else {
        aEl.textContent = '';
        aEl.classList.add('is-hidden');
      }
      sEl.textContent = speechText || '';
    }

    function renderMeters() {
      if (!container || !engine) return;
      var chipsRow = container.querySelector('#act3-chips-row');
      chipsRow.innerHTML = '';
      for (var c = 0; c < 5; c++) {
        var dot = document.createElement('span');
        dot.className = 'act3-chip' + (c < engine.chips ? ' is-alive' : ' is-lost');
        chipsRow.appendChild(dot);
      }

      var progRow = container.querySelector('#act3-progress-row');
      progRow.innerHTML = '';
      for (var p = 0; p < 3; p++) {
        var pip = document.createElement('span');
        pip.className = 'act3-pip' + (p < engine.progress ? ' is-filled' : '');
        progRow.appendChild(pip);
      }
    }

    function renderCardButtons() {
      if (!container) return;
      var grid = container.querySelector('#act3-cards-grid');
      grid.innerHTML = '';
      for (var i = 0; i < MOVE_IDS.length; i++) {
        (function (id) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'act3-card-btn' + (id === 'reveal' ? ' is-reveal' : '');
          btn.setAttribute('data-move', id);
          btn.innerHTML =
            '<span class="act3-card-head">' +
              '<strong class="act3-card-name"></strong>' +
              '<kbd class="act3-card-key"></kbd>' +
            '</span>' +
            '<span class="act3-card-desc"></span>';
          btn.querySelector('.act3-card-name').textContent = loreGet('act3.moves.' + id + '.name');
          btn.querySelector('.act3-card-key').textContent = loreGet('act3.moves.' + id + '.keyHint');
          btn.querySelector('.act3-card-desc').textContent = loreGet('act3.moves.' + id + '.desc');

          btn.addEventListener('pointerenter', function () {
            hoverStartTs = Date.now();
            hoverMoveId = id;
          });
          btn.addEventListener('pointerleave', function () {
            if (hoverMoveId === id && hoverStartTs > 0 && root.MidnightProfile) {
              root.MidnightProfile.recordHoverDuration((Date.now() - hoverStartTs) / 1000);
            }
            hoverStartTs = 0;
            hoverMoveId = null;
          });
          btn.addEventListener('click', function () {
            handleMovePlay(id);
          });
          grid.appendChild(btn);
        })(MOVE_IDS[i]);
      }
    }

    function syncCardStates() {
      if (!container || !engine) return;
      var btns = container.querySelectorAll('.act3-card-btn');
      for (var i = 0; i < btns.length; i++) {
        var id = btns[i].getAttribute('data-move');
        var blocked = lockedInput || engine.finished || (id === 'probe' && engine.probeLocked);
        btns[i].disabled = blocked;
        btns[i].classList.toggle('is-locked', id === 'probe' && engine.probeLocked);
      }
    }

    function beginNextRound(delayMs) {
      lockedInput = true;
      syncCardStates();
      var slipEl = container.querySelector('#act3-folded-slip');
      var statusEl = container.querySelector('#act3-slip-status');
      var revealEl = container.querySelector('#act3-slip-reveal-text');
      slipEl.classList.remove('is-flipped', 'is-hit');
      revealEl.classList.add('is-hidden');
      statusEl.textContent = loreGet('act3.ui.slipWaitingLabel');

      schedule(function () {
        if (!engine || engine.finished) return;
        var prep = engine.prepareRound();
        if (!prep.ok) return;

        audio.playPaperFold();
        container.querySelector('#act3-round').textContent = loreFmt('act3.ui.roundLabel', { round: prep.round });
        container.querySelector('#act3-key-tag').classList.toggle('is-hidden', !prep.isKeyTurn);
        statusEl.textContent = loreGet('act3.ui.slipLockedLabel');

        var hintEl = container.querySelector('#act3-probe-hint');
        if (prep.probeCandidates && prep.probeCandidates.length === 2) {
          hintEl.textContent = loreGet('act3.ui.probeHintPrefix') +
            moveLabel(prep.probeCandidates[0]) + ' / ' + moveLabel(prep.probeCandidates[1]);
          hintEl.classList.remove('is-hidden');
        } else if (prep.probeLocked) {
          hintEl.textContent = loreGet('act3.ui.probeLockedHint');
          hintEl.classList.remove('is-hidden');
        } else {
          hintEl.classList.add('is-hidden');
        }

        if (prep.round > 1) {
          setSpeech('', loreGet('act3.lines.placeSlip'));
        }

        lockedInput = false;
        hoverStartTs = Date.now();
        hoverMoveId = null;
        syncCardStates();
      }, isReducedMotion() ? Math.min(120, delayMs || 0) : (delayMs || 550));
    }

    function flashEyeStrip() {
      if (!container || isReducedMotion()) return;
      var strip = container.querySelector('#act3-eye-strip');
      if (!strip) return;
      strip.classList.remove('is-hidden');
      schedule(function () {
        strip.classList.add('is-hidden');
      }, 950);
    }

    function handleMovePlay(moveId) {
      if (lockedInput || !engine || engine.finished) return;
      audio.ensureCtx();
      var elapsedSec = hoverStartTs > 0 ? (Date.now() - hoverStartTs) / 1000 : 0;
      if (root.MidnightProfile && elapsedSec >= 3) {
        root.MidnightProfile.recordHoverDuration(elapsedSec);
      }

      var res = engine.playMove(moveId, { hoverSec: elapsedSec });
      if (!res.ok) return;

      lockedInput = true;
      syncCardStates();
      renderMeters();
      audio.playPaperFold();

      var slipEl = container.querySelector('#act3-folded-slip');
      var revealEl = container.querySelector('#act3-slip-reveal-text');
      revealEl.textContent = moveLabel(res.predictedMove);
      revealEl.classList.remove('is-hidden');
      slipEl.classList.add('is-flipped');
      slipEl.classList.toggle('is-hit', !!res.hit);

      if (res.hit) {
        flashEyeStrip();
      }

      if (res.finished) {
        if (root.MidnightProfile) {
          root.MidnightProfile.setLastGameUsedReveal(res.usedRevealThisMatch);
          if (res.ending === 'break' || res.ending === 'talent') {
            root.MidnightProfile.markL3Cleared();
          }
          if (root.MidnightBarHost) root.MidnightBarHost.syncSidebar();
        }
        runEndingSequence(res);
        return;
      }

      if (res.silent) {
        setSpeech(loreGet('act3.lines.nonKeyRevealAction'), '');
      } else if (res.callout) {
        setSpeech('', loreFmt(res.callout.key, res.callout.vars));
      }

      beginNextRound(1250);
    }

    function runEndingSequence(res) {
      var figCard = container.querySelector('#act3-figure-card');
      if (res.ending === 'break') {
        var preDelay = 0;
        if (res.longPauseBeforeReveal) {
          setSpeech('', loreGet('act3.lines.revealLongPause'));
          preDelay = isReducedMotion() ? 250 : 1200;
        }
        // 沉默 2 秒 -> 巴赫长音 -> 推进完整立绘 -> 摸十一推回筹码 -> 「……运气。」
        schedule(function () {
          setSpeech('', '');
          schedule(function () {
            audio.playSoloViolinNote(293.66, 3.4, 0.045);
            figCard.classList.add('is-revealed');
            setSpeech(loreGet('act3.lines.breakEndingAction'), loreGet('act3.lines.breakEnding'));
            schedule(function () {
              showEndReviewPanel(res);
            }, isReducedMotion() ? 300 : 1900);
          }, isReducedMotion() ? 250 : 2000);
        }, preDelay);
      } else if (res.ending === 'talent') {
        audio.playSoloViolinNote(329.63, 2.6, 0.036);
        figCard.classList.add('is-revealed');
        setSpeech('', loreGet('act3.lines.talentEnding'));
        schedule(function () {
          showEndReviewPanel(res);
        }, isReducedMotion() ? 250 : 1400);
      } else {
        setSpeech('', loreGet('act3.lines.reviewSlips'));
        schedule(function () {
          showEndReviewPanel(res);
        }, isReducedMotion() ? 250 : 1100);
      }
    }

    function showEndReviewPanel(res) {
      if (!container) return;
      var panel = container.querySelector('#act3-end-panel');
      var quoteEl = container.querySelector('#act3-end-quote');
      var actEl = container.querySelector('#act3-end-action');
      var subEl = container.querySelector('#act3-end-sub');
      var rowEl = container.querySelector('#act3-slips-row');
      var drawerBtn = container.querySelector('#act3-open-drawer-btn');

      quoteEl.textContent = loreGet('act3.lines.reviewSlips');
      if (res.ending === 'break') {
        actEl.textContent = loreGet('act3.lines.breakEndingAction');
        actEl.classList.remove('is-hidden');
        subEl.textContent = loreGet('act3.lines.breakEnding');
        drawerBtn.classList.remove('is-hidden');
      } else if (res.ending === 'talent') {
        actEl.classList.add('is-hidden');
        subEl.textContent = loreGet('act3.lines.talentEnding');
        drawerBtn.classList.remove('is-hidden');
      } else {
        actEl.classList.add('is-hidden');
        subEl.textContent = loreGet('act3.lines.lossDismiss');
        drawerBtn.classList.add('is-hidden');
      }

      // 终局将全部折纸排成一排全部翻开（包含没猜中的）
      rowEl.innerHTML = '';
      var logs = res.slipLog || [];
      for (var i = 0; i < logs.length; i++) {
        var entry = logs[i];
        var item = document.createElement('div');
        item.className = 'act3-review-slip' + (entry.hit ? ' is-hit' : ' is-miss');
        item.innerHTML =
          '<span class="rev-turn"></span>' +
          '<strong class="rev-slip"></strong>' +
          '<span class="rev-play"></span>' +
          '<span class="rev-mark"></span>';
        item.querySelector('.rev-turn').textContent = loreFmt('act3.ui.revealRowTurnTag', { round: entry.round });
        item.querySelector('.rev-slip').textContent = loreFmt('act3.ui.revealRowSlipTag', { slip: moveLabel(entry.predictedMove) });
        item.querySelector('.rev-play').textContent = loreFmt('act3.ui.revealRowPlayTag', { play: moveLabel(entry.playedMove) });
        item.querySelector('.rev-mark').textContent = entry.hit
          ? loreGet('act3.ui.revealRowHitTag')
          : loreGet('act3.ui.revealRowMissTag');
        rowEl.appendChild(item);
      }

      panel.classList.remove('is-hidden');
    }

    function renderSecretDrawer(panelEl) {
      var feed = root.MidnightLore ? root.MidnightLore.getFeed() : {};
      var years = (feed && Array.isArray(feed.yearMemories)) ? feed.yearMemories : [];
      var privs = (feed && Array.isArray(feed.privateDrawerEntries)) ? feed.privateDrawerEntries : [];

      panelEl.innerHTML =
        '<div class="act3-drawer-card">' +
          '<h2 class="act3-drawer-title"></h2>' +
          '<p class="act3-drawer-sub"></p>' +
          '<div class="act3-drawer-sec-title" id="act3-pub-title"></div>' +
          '<div class="act3-drawer-years" id="act3-drawer-years"></div>' +
          (privs.length ? '<div class="act3-drawer-sec-title" id="act3-priv-title"></div><div class="act3-drawer-priv" id="act3-drawer-priv"></div>' : '') +
          '<p class="act3-drawer-note"></p>' +
          '<button id="act3-drawer-close" class="act3-plain-btn is-accent" type="button"></button>' +
        '</div>';

      panelEl.querySelector('.act3-drawer-title').textContent = loreGet('drawer.title');
      panelEl.querySelector('.act3-drawer-sub').textContent = loreGet('drawer.subtitle');
      panelEl.querySelector('#act3-pub-title').textContent = loreGet('drawer.publicSectionTitle');
      panelEl.querySelector('.act3-drawer-note').textContent = loreGet('drawer.anniversaryNote');
      var closeBtn = panelEl.querySelector('#act3-drawer-close');
      closeBtn.textContent = loreGet('drawer.closeBtn');
      closeBtn.addEventListener('click', function () {
        cleanup();
        if (root.MidnightBarHost) root.MidnightBarHost.returnToBar();
      });

      var yearsBox = panelEl.querySelector('#act3-drawer-years');
      if (!years.length) {
        var emp = document.createElement('p');
        emp.className = 'act3-drawer-empty';
        emp.textContent = loreGet('drawer.emptyYears');
        yearsBox.appendChild(emp);
      } else {
        for (var i = 0; i < years.length; i++) {
          var y = years[i];
          var row = document.createElement('div');
          row.className = 'act3-year-row';
          var head = document.createElement('strong');
          head.className = 'act3-year-num';
          head.textContent = y.year;
          row.appendChild(head);

          var list = document.createElement('div');
          list.className = 'act3-year-links';
          for (var j = 0; j < (y.items || []).length; j++) {
            var post = y.items[j];
            var a = document.createElement('a');
            a.href = post.path;
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = post.title + '（' + post.date + '）';
            list.appendChild(a);
          }
          row.appendChild(list);
          yearsBox.appendChild(row);
        }
      }

      if (privs.length) {
        panelEl.querySelector('#act3-priv-title').textContent = loreGet('drawer.privateSectionTitle');
        var privBox = panelEl.querySelector('#act3-drawer-priv');
        for (var k = 0; k < privs.length; k++) {
          var pItem = document.createElement('p');
          pItem.className = 'act3-priv-line';
          pItem.textContent = typeof privs[k] === 'string' ? privs[k] : (privs[k].date ? privs[k].date + ' · ' + privs[k].text : String(privs[k].text || ''));
          privBox.appendChild(pItem);
        }
      }

      panelEl.classList.remove('is-hidden');
    }

    return {
      open: open,
      cleanup: cleanup
    };
  }

  root.MidnightAct3UI = createAct3Controller();
})(typeof window !== 'undefined' ? window : globalThis);
