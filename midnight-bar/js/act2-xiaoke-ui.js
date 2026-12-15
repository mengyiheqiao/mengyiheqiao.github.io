/* ==========================================================================
   《零时海吧》第二层「小克 · 透明博弈」灰盒 UI、回眸特写与隔天门禁 (act2-xiaoke-ui.js)
   - 严格从 MidnightLore (lore.json) 读取全部台词，JS 不硬编码中文台词
   - 复用博客原生小克配乐：/bgm/eternal-midnight.mp3 (P1) -> /bgm/night-owl-time.mp3 (P2-P3)
   - 支持键 1/2/3 出招与论破、M 静音、prefers-reduced-motion 降级
   - 通关后播 6 秒回眸特写并记录 l2ClearedDate = 今天；同天门关着（十一守门），隔天放行进第三层
   ========================================================================== */
(function (root) {
  'use strict';

  var MOVE_IDS = ['blade', 'wall', 'dissect'];

  function createAct2Orchestrator() {
    var container = null;
    var engine = null;
    var bgmEl = null;
    var muted = false;
    var keyHandler = null;
    var lockedInput = false;
    var hoverStartTs = 0;
    var timers = [];
    var introIdx = 0;

    function schedule(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
    }

    function stopBgm() {
      if (bgmEl) {
        try {
          bgmEl.pause();
          bgmEl.src = '';
        } catch (e) {}
        bgmEl = null;
      }
    }

    function playBgmTrack(url) {
      stopBgm();
      try {
        bgmEl = new Audio(url);
        bgmEl.loop = true;
        bgmEl.volume = 0.28;
        bgmEl.muted = muted;
        bgmEl.play().catch(function () {});
      } catch (e) {}
    }

    function setMuted(flag) {
      muted = !!flag;
      if (bgmEl) bgmEl.muted = muted;
      var shared = root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
      if (shared && shared.setMuted) shared.setMuted(muted);
    }

    function cleanup() {
      clearTimers();
      stopBgm();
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

    function moveName(id) {
      return loreGet('act2.moves.' + id + '.name', id);
    }

    function isReducedMotion() {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function playSfx(methodName, arg) {
      var shared = root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
      if (shared && typeof shared[methodName] === 'function' && !muted) {
        shared[methodName](arg);
      }
    }

    /* ----------------------------------------------------------------------
       启动第二层「小克 · 透明博弈」
       ---------------------------------------------------------------------- */
    function openAct2(opts) {
      var mountEl = document.getElementById('acts-root');
      if (!mountEl) return;
      cleanup();
      if (root.MidnightAct3UI && root.MidnightAct3UI.cleanup) {
        root.MidnightAct3UI.cleanup();
      }
      container = mountEl;

      if (root.MidnightBarHost) {
        if (root.MidnightBarHost.enterActMode) root.MidnightBarHost.enterActMode();
        root.MidnightBarHost.suspendAudioForAct();
        var sh = root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
        muted = !!(sh && sh.muted);
      }

      engine = new root.MidnightXiaoKeEngine();
      var skipIntro = !!(opts && opts.skipIntro);

      mountEl.classList.remove('is-hidden');
      mountEl.innerHTML =
        '<div id="act2-stage" class="act2-stage phase-1">' +
          '<div class="act2-bg-layer" aria-hidden="true">' +
            '<div class="act2-scanlines"></div>' +
            '<div id="act2-clawd-proj" class="act2-clawd-proj is-hidden"></div>' +
            '<div id="act2-shelf-cateyes" class="act2-shelf-cateyes is-hidden"></div>' +
          '</div>' +

          '<div id="act2-mosaic-veil" class="act2-mosaic-veil is-hidden" aria-hidden="true"></div>' +

          '<header class="act2-topbar">' +
            '<div class="act2-top-left">' +
              '<span id="act2-badge" class="act2-badge"></span>' +
              '<span id="act2-phase-pill" class="act2-phase-pill"></span>' +
              '<span id="act2-round-pill" class="act2-round-pill"></span>' +
            '</div>' +
            '<div class="act2-top-right">' +
              '<span id="act2-bullet-pill" class="act2-bullet-pill is-hidden"></span>' +
              '<button id="act2-jump-l3-btn" class="act2-mini-btn" type="button"></button>' +
              '<button id="act2-mute-btn" class="act2-mini-btn" type="button"></button>' +
              '<button id="act2-back-btn" class="act2-mini-btn" type="button"></button>' +
            '</div>' +
          '</header>' +

          '<main class="act2-main">' +
            '<section class="act2-arena-top">' +
              '<div class="act2-hp-box">' +
                '<span id="act2-player-hp-label" class="act2-hp-label"></span>' +
                '<strong id="act2-player-hp-val" class="act2-hp-val">12 / 12</strong>' +
                '<div class="act2-hp-bar"><div id="act2-player-hp-fill" class="act2-hp-fill is-player" style="width:100%"></div></div>' +
              '</div>' +

              '<div id="act2-avatar-card" class="act2-avatar-card is-cold">' +
                '<span class="act2-avatar-tag" id="act2-speaker-tag"></span>' +
                '<div class="act2-avatar-glyph" aria-hidden="true">CLAUDE · 校验</div>' +
                '<span id="act2-expr-pill" class="act2-expr-pill">cold</span>' +
              '</div>' +

              '<div class="act2-hp-box">' +
                '<span id="act2-boss-hp-label" class="act2-hp-label"></span>' +
                '<strong id="act2-boss-hp-val" class="act2-hp-val">12 / 12</strong>' +
                '<div class="act2-hp-bar"><div id="act2-boss-hp-fill" class="act2-hp-fill is-boss" style="width:100%"></div></div>' +
              '</div>' +
            '</section>' +

            '<div id="act2-marginalia-banner" class="act2-marginalia-banner is-hidden"></div>' +

            '<section id="act2-intent-panel" class="act2-intent-panel">' +
              '<div class="act2-intent-head">' +
                '<span id="act2-intent-title" class="act2-intent-title"></span>' +
                '<span id="act2-intent-sub" class="act2-intent-sub"></span>' +
              '</div>' +
              '<div id="act2-intent-bars" class="act2-intent-bars"></div>' +
              '<p id="act2-dialogue-text" class="act2-dialogue-text"></p>' +
              '<div id="act2-intro-actions" class="act2-intro-actions is-hidden">' +
                '<button id="act2-intro-next" class="act2-btn is-accent" type="button"></button>' +
              '</div>' +
            '</section>' +

            '<section id="act2-quicksl-panel" class="act2-quicksl-panel is-hidden">' +
              '<div class="act2-qsl-head" id="act2-qsl-head"></div>' +
              '<p id="act2-qsl-sub" class="act2-qsl-sub"></p>' +
              '<div class="act2-qsl-compare">' +
                '<div class="act2-qsl-box is-before">' +
                  '<span id="act2-qsl-before-lbl" class="act2-qsl-lbl"></span>' +
                  '<div id="act2-qsl-before-bars" class="act2-qsl-bars"></div>' +
                '</div>' +
                '<div class="act2-qsl-box is-after">' +
                  '<span id="act2-qsl-after-lbl" class="act2-qsl-lbl"></span>' +
                  '<div id="act2-qsl-after-bars" class="act2-qsl-bars"></div>' +
                '</div>' +
              '</div>' +
              '<p id="act2-qsl-prompt" class="act2-qsl-prompt"></p>' +
              '<div id="act2-debate-choices" class="act2-debate-choices"></div>' +
            '</section>' +

            '<section id="act2-moves-panel" class="act2-moves-panel">' +
              '<div id="act2-moves-grid" class="act2-moves-grid"></div>' +
              '<p id="act2-cycle-hint" class="act2-cycle-hint"></p>' +
            '</section>' +

            '<section id="act2-end-actions" class="act2-end-actions is-hidden">' +
              '<button id="act2-goto-door-btn" class="act2-btn is-accent" type="button"></button>' +
              '<button id="act2-retry-btn" class="act2-btn" type="button"></button>' +
              '<button id="act2-end-bar-btn" class="act2-btn" type="button"></button>' +
            '</section>' +
          '</main>' +

          '<footer class="act2-footer"><span id="act2-fan-note"></span></footer>' +

          '<!-- 回眸特写全屏覆盖层（~6秒，所有人可见） -->' +
          '<div id="act2-gaze-overlay" class="act2-gaze-overlay is-hidden" aria-hidden="true">' +
            '<div class="act2-gaze-crack"></div>' +
            '<div id="act2-gaze-cat" class="act2-gaze-cat is-hidden"></div>' +
            '<div id="act2-gaze-eyes" class="act2-gaze-eyes is-hidden">' +
              '<div id="act2-gaze-pupil" class="act2-gaze-pupil is-side"></div>' +
            '</div>' +
          '</div>' +
        '</div>';

      // 填充静态文案（全部来自 lore.json）
      mountEl.querySelector('#act2-badge').textContent = loreGet('act2.badge');
      mountEl.querySelector('#act2-speaker-tag').textContent = loreGet('act2.speaker');
      mountEl.querySelector('#act2-player-hp-label').textContent = loreGet('act2.ui.playerHpLabel');
      mountEl.querySelector('#act2-boss-hp-label').textContent = loreGet('act2.ui.bossHpLabel');
      mountEl.querySelector('#act2-intent-title').textContent = loreGet('act2.ui.intentTitle');
      mountEl.querySelector('#act2-intent-sub').textContent = loreGet('act2.ui.intentFormulaHint');
      mountEl.querySelector('#act2-cycle-hint').textContent = loreGet('act2.ui.counterCycleHint');
      mountEl.querySelector('#act2-marginalia-banner').textContent = loreGet('act2.ui.marginaliaBadge');
      mountEl.querySelector('#act2-intro-next').textContent = loreGet('act2.ui.continueBtn');
      mountEl.querySelector('#act2-qsl-head').textContent = loreGet('act2.ui.quickSlBannerTitle');
      mountEl.querySelector('#act2-qsl-sub').textContent = loreGet('act2.phase3QuickSl.glitchSub');
      mountEl.querySelector('#act2-qsl-before-lbl').textContent = loreGet('act2.ui.quickSlBeforeLabel');
      mountEl.querySelector('#act2-qsl-after-lbl').textContent = loreGet('act2.ui.quickSlAfterLabel');
      mountEl.querySelector('#act2-qsl-prompt').textContent = loreGet('act2.ui.debatePrompt');
      mountEl.querySelector('#act2-goto-door-btn').textContent = loreGet('act2.ui.enterL3DoorBtn');
      mountEl.querySelector('#act2-jump-l3-btn').textContent = loreGet('act2.ui.jumpL3Btn');
      mountEl.querySelector('#act2-retry-btn').textContent = loreGet('act2.ui.retryFullBtn');
      mountEl.querySelector('#act2-end-bar-btn').textContent = loreGet('act2.ui.backToBarBtn');
      mountEl.querySelector('#act2-back-btn').textContent = loreGet('act2.ui.backToBarBtn');
      var act2FanText = loreGet('act2.ui.fanNote');
      mountEl.querySelector('#act2-fan-note').textContent = act2FanText;
      var act2Footer = mountEl.querySelector('.act2-footer');
      if (act2Footer && !act2FanText) act2Footer.classList.add('is-hidden');

      var muteBtn = mountEl.querySelector('#act2-mute-btn');
      function updateMuteBtn() {
        muteBtn.textContent = muted ? loreGet('meta.muteOnLabel') : loreGet('meta.muteOffLabel');
        muteBtn.setAttribute('aria-pressed', String(muted));
      }
      updateMuteBtn();
      muteBtn.addEventListener('click', function () {
        setMuted(!muted);
        updateMuteBtn();
      });

      function goBackBar() {
        cleanup();
        if (root.MidnightBarHost) root.MidnightBarHost.returnToBar();
      }
      mountEl.querySelector('#act2-back-btn').addEventListener('click', goBackBar);
      mountEl.querySelector('#act2-end-bar-btn').addEventListener('click', goBackBar);
      mountEl.querySelector('#act2-retry-btn').addEventListener('click', function () {
        openAct2({ skipIntro: true });
      });
      mountEl.querySelector('#act2-goto-door-btn').addEventListener('click', function () {
        openAct3Door();
      });
      mountEl.querySelector('#act2-jump-l3-btn').addEventListener('click', function () {
        openAct3Door({ direct: true });
      });

      renderMoveButtons();
      renderHp();
      playBgmTrack('/bgm/eternal-midnight.mp3');

      keyHandler = function (e) {
        if (!container || container.classList.contains('is-hidden')) return;
        if (e.key === 'm' || e.key === 'M') {
          setMuted(!muted);
          updateMuteBtn();
          return;
        }
        var introAct = container.querySelector('#act2-intro-actions');
        if (introAct && !introAct.classList.contains('is-hidden')) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            advanceIntro();
          }
          return;
        }
        if (engine && engine.inQuickSlDebate) {
          var dMap = { '1': 'admit', '2': 'wrong', '3': 'bullet' };
          if (dMap[e.key]) {
            e.preventDefault();
            handleDebatePick(dMap[e.key]);
          }
          return;
        }
        if (!lockedInput && engine && !engine.finished && engine.awaitingMove) {
          var mMap = { '1': 'blade', '2': 'wall', '3': 'dissect' };
          if (mMap[e.key]) {
            e.preventDefault();
            handlePlayerMove(mMap[e.key]);
          }
        }
      };
      document.addEventListener('keydown', keyHandler);

      mountEl.querySelector('#act2-intro-next').addEventListener('click', advanceIntro);

      if (skipIntro) {
        engine.collectTruthBullet();
        showBulletPill();
        startNextRound(150);
      } else {
        introIdx = 0;
        mountEl.querySelector('#act2-moves-panel').classList.add('is-hidden');
        mountEl.querySelector('#act2-intro-actions').classList.remove('is-hidden');
        renderIntroStep();
      }
    }

    function setExpression(expr) {
      if (!container) return;
      var card = container.querySelector('#act2-avatar-card');
      card.classList.remove('is-cold', 'is-point', 'is-blush');
      card.classList.add('is-' + expr);
      container.querySelector('#act2-expr-pill').textContent = expr;
    }

    function showBulletPill() {
      if (!container) return;
      var pill = container.querySelector('#act2-bullet-pill');
      pill.textContent = loreGet('act2.ui.truthBulletLabel') + '：' + loreGet('act2.truthBullet.shortText');
      pill.classList.remove('is-hidden');
    }

    function renderIntroStep() {
      var list = loreGet('act2.introLines', []);
      var item = list[introIdx];
      if (!item) {
        container.querySelector('#act2-intro-actions').classList.add('is-hidden');
        container.querySelector('#act2-moves-panel').classList.remove('is-hidden');
        startNextRound(120);
        return;
      }
      setExpression(item.expression || 'cold');
      container.querySelector('#act2-dialogue-text').textContent = item.text || '';
      if (item.collectBullet) {
        engine.collectTruthBullet();
        showBulletPill();
        playSfx('playCutInSting');
      }
    }

    function advanceIntro() {
      playSfx('playCardFlip');
      introIdx += 1;
      renderIntroStep();
    }

    function renderHp() {
      if (!container || !engine) return;
      container.querySelector('#act2-player-hp-val').textContent = engine.playerHp + ' / 12';
      container.querySelector('#act2-boss-hp-val').textContent = engine.bossHp + ' / 12';
      container.querySelector('#act2-player-hp-fill').style.width = Math.round((engine.playerHp / 12) * 100) + '%';
      container.querySelector('#act2-boss-hp-fill').style.width = Math.round((engine.bossHp / 12) * 100) + '%';
    }

    function renderMoveButtons() {
      var grid = container.querySelector('#act2-moves-grid');
      grid.innerHTML = '';
      for (var i = 0; i < MOVE_IDS.length; i++) {
        (function (id) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'act2-move-btn';
          btn.setAttribute('data-move', id);
          btn.innerHTML =
            '<span class="act2-move-head"><strong class="act2-move-name"></strong><kbd class="act2-move-key"></kbd></span>' +
            '<span class="act2-move-desc"></span>';
          btn.querySelector('.act2-move-name').textContent = loreGet('act2.moves.' + id + '.name');
          btn.querySelector('.act2-move-key').textContent = loreGet('act2.moves.' + id + '.keyHint');
          btn.querySelector('.act2-move-desc').textContent = loreGet('act2.moves.' + id + '.desc');
          btn.addEventListener('pointerenter', function () { hoverStartTs = Date.now(); });
          btn.addEventListener('click', function () { handlePlayerMove(id); });
          grid.appendChild(btn);
        })(MOVE_IDS[i]);
      }
    }

    function syncMovesEnabled() {
      if (!container || !engine) return;
      var btns = container.querySelectorAll('.act2-move-btn');
      var disabled = lockedInput || !engine.awaitingMove || engine.inQuickSlDebate || engine.finished;
      for (var i = 0; i < btns.length; i++) btns[i].disabled = disabled;
    }

    function renderProbBars(targetEl, probs) {
      targetEl.innerHTML = '';
      for (var i = 0; i < MOVE_IDS.length; i++) {
        var id = MOVE_IDS[i];
        var pct = probs[id] || 0;
        var row = document.createElement('div');
        row.className = 'act2-prob-row';
        row.innerHTML =
          '<span class="act2-prob-name"></span>' +
          '<div class="act2-prob-track"><div class="act2-prob-fill is-' + id + '" style="width:' + pct + '%"></div></div>' +
          '<strong class="act2-prob-val">' + pct + '%</strong>';
        row.querySelector('.act2-prob-name').textContent = moveName(id);
        targetEl.appendChild(row);
      }
    }

    function formatIntentReason(intent) {
      var v = Object.assign({}, intent.reasonVars);
      if (v.lastMoveId) v.lastMove = moveName(v.lastMoveId);
      if (v.counterMoveId) v.counterMove = moveName(v.counterMoveId);
      if (v.topMoveId) v.topMove = moveName(v.topMoveId);
      return loreFmt(intent.reasonKey, v);
    }

    function triggerPhase2Shift(onDone) {
      var stage = container.querySelector('#act2-stage');
      var veil = container.querySelector('#act2-mosaic-veil');
      var catEyes = container.querySelector('#act2-shelf-cateyes');
      var clawdProj = container.querySelector('#act2-clawd-proj');

      stage.classList.remove('phase-1', 'phase-3');
      stage.classList.add('phase-2');
      playBgmTrack('/bgm/night-owl-time.mp3');
      playSfx('playCutInSting');

      if (!isReducedMotion()) {
        veil.classList.remove('is-hidden');
        // 第二层黑猫十一伏笔：Phase 2 切场时书架高处猫眼一闪而过（不可点击、无提示）
        catEyes.classList.remove('is-hidden');
        schedule(function () {
          catEyes.classList.add('is-hidden');
        }, 420);
        schedule(function () {
          veil.classList.add('is-hidden');
          clawdProj.classList.remove('is-hidden');
          if (onDone) onDone();
        }, 800);
      } else {
        clawdProj.classList.remove('is-hidden');
        if (onDone) onDone();
      }
    }

    function startNextRound(delayMs) {
      lockedInput = true;
      syncMovesEnabled();
      schedule(function () {
        if (!engine || engine.finished) return;
        var prep = engine.prepareRound();
        if (!prep.ok) return;

        var stage = container.querySelector('#act2-stage');
        container.querySelector('#act2-round-pill').textContent = loreFmt('act2.ui.roundLabel', { round: prep.round });
        container.querySelector('#act2-phase-pill').textContent = loreGet('act2.ui.phaseLabels.' + prep.phase);
        container.querySelector('#act2-marginalia-banner').classList.toggle('is-hidden', !prep.marginaliaActive);

        function finishPrepDisplay() {
          if (prep.phase === 3) {
            stage.classList.remove('phase-1', 'phase-2');
            stage.classList.add('phase-3');
          }
          renderProbBars(container.querySelector('#act2-intent-bars'), prep.intent.probs);
          var reasonText = prep.round === 9
            ? loreGet('act2.phase3QuickSl.round9Intro') + ' ' + formatIntentReason(prep.intent)
            : formatIntentReason(prep.intent);
          container.querySelector('#act2-dialogue-text').textContent = reasonText;
          lockedInput = false;
          hoverStartTs = Date.now();
          syncMovesEnabled();
        }

        if (prep.marginaliaJustActivated) {
          triggerPhase2Shift(function () {
            setExpression('point');
            container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.phase2Shift.xiaoKeLine');
            schedule(function () {
              setExpression('cold');
              finishPrepDisplay();
            }, isReducedMotion() ? 250 : 1200);
          });
        } else {
          finishPrepDisplay();
        }
      }, isReducedMotion() ? Math.min(120, delayMs || 0) : (delayMs || 700));
    }

    function handlePlayerMove(moveId) {
      if (lockedInput || !engine || !engine.awaitingMove) return;
      lockedInput = true;
      syncMovesEnabled();

      var hoverSec = hoverStartTs > 0 ? (Date.now() - hoverStartTs) / 1000 : 0;
      if (root.MidnightProfile) {
        root.MidnightProfile.recordL2Move(moveId);
        if (hoverSec >= 3) root.MidnightProfile.recordHoverDuration(hoverSec);
      }

      playSfx('playCardFlip');
      var res = engine.playMove(moveId);
      if (!res.ok) {
        lockedInput = false;
        syncMovesEnabled();
        return;
      }

      if (res.triggeredQuickSl) {
        openQuickSlDebate(res);
        return;
      }

      renderHp();
      var line = '';
      if (res.outcome === 'player') {
        playSfx('playRevealChime', false);
        line = loreFmt('act2.roundOutcome.playerWin', { dmg: res.dmg });
      } else if (res.outcome === 'boss') {
        playSfx('playRevealChime', true);
        line = loreFmt('act2.roundOutcome.bossWin', { dmg: res.dmg });
      } else {
        line = loreFmt('act2.roundOutcome.draw', { move: moveName(res.playerMove) });
      }
      if (res.floorLocked) {
        line += ' ' + loreGet('act2.roundOutcome.floorNote');
      }

      if (res.finished) {
        var finalLine = res.playerWonScore
          ? loreGet('act2.phase3QuickSl.round9Win')
          : loreGet('act2.phase3QuickSl.round9LowHp');
        container.querySelector('#act2-dialogue-text').textContent = finalLine;
        schedule(runGazeBackCutscene, isReducedMotion() ? 400 : 1500);
        return;
      }

      container.querySelector('#act2-dialogue-text').textContent = line;
      startNextRound(1250);
    }

    /* ----------------------------------------------------------------------
       第 8 回合：QuickSL 因果回溯 + 诚实人设弹丸论破
       ---------------------------------------------------------------------- */
    function openQuickSlDebate(res) {
      var stage = container.querySelector('#act2-stage');
      if (!isReducedMotion()) {
        stage.classList.add('is-glitch-rewind');
        schedule(function () { stage.classList.remove('is-glitch-rewind'); }, 750);
      }
      playSfx('playCounterRebound');
      setExpression('point');
      container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.phase3QuickSl.triggerLine');
      container.querySelector('#act2-moves-panel').classList.add('is-hidden');

      schedule(function () {
        var panel = container.querySelector('#act2-quicksl-panel');
        renderProbBars(container.querySelector('#act2-qsl-before-bars'), res.beforeIntent);
        renderProbBars(container.querySelector('#act2-qsl-after-bars'), res.afterIntent);
        renderDebateChoices();
        panel.classList.remove('is-hidden');
      }, isReducedMotion() ? 200 : 850);
    }

    function renderDebateChoices() {
      var box = container.querySelector('#act2-debate-choices');
      box.innerHTML = '';
      var items = [
        { id: 'admit', key: '1', label: loreGet('act2.ui.admitChoiceLabel'), cls: '' },
        { id: 'wrong', key: '2', label: loreGet('act2.ui.wrongBulletChoiceLabel'), cls: '' },
        { id: 'bullet', key: '3', label: loreGet('act2.ui.shootBulletChoiceLabel'), cls: 'is-bullet' }
      ];
      for (var i = 0; i < items.length; i++) {
        (function (it) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'act2-debate-btn ' + it.cls;
          b.innerHTML = '<kbd>' + it.key + '</kbd><span></span>';
          b.querySelector('span').textContent = it.label;
          b.addEventListener('click', function () { handleDebatePick(it.id); });
          box.appendChild(b);
        })(items[i]);
      }
    }

    function handleDebatePick(choiceId) {
      if (!engine || !engine.inQuickSlDebate) return;
      var res = engine.resolveDebateChoice(choiceId);
      if (!res.ok) return;

      if (res.result === 'admit') {
        playSfx('playCardFlip');
        container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.phase3QuickSl.admitFeedback');
        return;
      }

      if (res.result === 'wrong') {
        playSfx('playCounterRebound');
        container.querySelector('#act2-dialogue-text').textContent =
          loreFmt('act2.phase3QuickSl.wrongFeedback', { left: res.mistakesLeft });
        return;
      }

      if (res.result === 'restart_phase3') {
        playSfx('playCounterRebound');
        container.querySelector('#act2-quicksl-panel').classList.add('is-hidden');
        container.querySelector('#act2-moves-panel').classList.remove('is-hidden');
        setExpression('cold');
        container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.phase3QuickSl.failRestartLine');
        renderHp();
        startNextRound(1200);
        return;
      }

      if (res.result === 'break') {
        playSfx('playBreakShatter');
        container.querySelector('#act2-quicksl-panel').classList.add('is-hidden');
        setExpression('point');
        container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.phase3QuickSl.rebuttalPointLine');

        schedule(function () {
          setExpression('blush');
          container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.phase3QuickSl.blushAcceptLine');
          schedule(function () {
            container.querySelector('#act2-moves-panel').classList.remove('is-hidden');
            startNextRound(1000);
          }, isReducedMotion() ? 250 : 1400);
        }, isReducedMotion() ? 200 : 1000);
      }
    }

    /* ----------------------------------------------------------------------
       回眸特写（论破后，约 6 秒，所有人可见）
       ---------------------------------------------------------------------- */
    function runGazeBackCutscene() {
      if (!container || !engine) return;
      var overlay = container.querySelector('#act2-gaze-overlay');
      var catEl = container.querySelector('#act2-gaze-cat');
      var eyesEl = container.querySelector('#act2-gaze-eyes');
      var pupilEl = container.querySelector('#act2-gaze-pupil');
      var stage = container.querySelector('#act2-stage');

      // 1. BGM 骤停、画面暗下 30%
      if (bgmEl) {
        try { bgmEl.pause(); } catch (e) {}
      }
      stage.classList.add('is-gaze-dim');
      overlay.classList.remove('is-hidden');
      catEl.classList.remove('is-hidden');

      var reduced = isReducedMotion();
      // 2. 暗红门缝 + 十一端坐（0.8s）
      schedule(function () {
        // 3. 眼部特写横条切入：第 1 帧看向侧面 -> 第 2 帧看向玩家，停 1.2 秒，无台词
        eyesEl.classList.remove('is-hidden');
        pupilEl.classList.remove('is-at-player');
        pupilEl.classList.add('is-side');

        schedule(function () {
          pupilEl.classList.remove('is-side');
          pupilEl.classList.add('is-at-player');

          schedule(function () {
            // 4. 横条收回、门缝合上、音乐恢复、小克：「……她看到了。」
            eyesEl.classList.add('is-hidden');
            catEl.classList.add('is-hidden');
            overlay.classList.add('is-hidden');
            stage.classList.remove('is-gaze-dim');

            if (bgmEl && !muted) {
              bgmEl.play().catch(function () {});
            }

            if (root.MidnightProfile) {
              root.MidnightProfile.markL2Cleared(null, engine.admittedMistake);
              if (root.MidnightBarHost) root.MidnightBarHost.syncSidebar();
            }

            setExpression('cold');
            container.querySelector('#act2-dialogue-text').textContent = loreGet('act2.gazeBack.afterLine');
            container.querySelector('#act2-moves-panel').classList.add('is-hidden');
            container.querySelector('#act2-end-actions').classList.remove('is-hidden');
          }, reduced ? 300 : 1200);
        }, reduced ? 200 : 650);
      }, reduced ? 200 : 800);
    }

    /* ----------------------------------------------------------------------
       第三层门前过渡（不锁现实日期：保留十一守门与双宠止步氛围，随时可直接推门见将军）
       ---------------------------------------------------------------------- */
    function openAct3Door(opts) {
      var mountEl = document.getElementById('acts-root');
      if (!mountEl) return;
      cleanup();

      // 检查将军总开关
      if (root.MidnightBarHost && root.MidnightBarHost.enterActMode) {
        root.MidnightBarHost.enterActMode();
      }
      if (loreGet('general.enabled', true) === false) {
        if (root.MidnightAct3UI) root.MidnightAct3UI.open(mountEl, opts);
        return;
      }

      // 支持直达参数（如 ?act=3 或 direct: true）直接落座
      if (opts && opts.skipGate && root.MidnightAct3UI) {
        root.MidnightAct3UI.open(mountEl, { skipIntro: !!(opts && opts.skipIntro) });
        return;
      }

      var isSameDayAfterL2 = !!(
        root.MidnightProfile &&
        root.MidnightProfile.load &&
        root.MidnightProfile.load().l2ClearedDate &&
        !root.MidnightProfile.isL3GateOpen()
      );

      mountEl.classList.remove('is-hidden');
      if (root.MidnightBarHost) root.MidnightBarHost.suspendAudioForAct();

      mountEl.innerHTML =
        '<div class="act2-gate-screen is-open">' +
          '<div class="act2-gate-door is-ajar">' +
            '<div class="act2-gate-cat" aria-hidden="true"></div>' +
          '</div>' +
          '<p class="act2-gate-desc"></p>' +
          (isSameDayAfterL2 ? '<p class="act2-gate-line"></p>' : '') +
          '<p class="act2-gate-pets-line"></p>' +
          '<div class="act2-gate-actions">' +
            '<button id="act2-gate-enter" class="act2-btn is-accent" type="button"></button>' +
            '<button id="act2-gate-back" class="act2-btn" type="button"></button>' +
          '</div>' +
        '</div>';

      mountEl.querySelector('.act2-gate-desc').textContent = isSameDayAfterL2
        ? loreGet('act2.dayGate.closedText')
        : loreGet('act2.dayGate.openHint');

      if (isSameDayAfterL2) {
        mountEl.querySelector('.act2-gate-line').textContent =
          loreGet('act2.speaker') + '：「' + loreGet('act2.dayGate.closedXiaoKeLine') + '」';
      }

      mountEl.querySelector('.act2-gate-pets-line').textContent =
        'Claude & Gemini：「' + loreGet('act2.dayGate.petsStopLine') + '」';

      var enterBtn = mountEl.querySelector('#act2-gate-enter');
      enterBtn.textContent = loreGet('act2.ui.enterL3DoorBtn');
      enterBtn.addEventListener('click', function () {
        if (root.MidnightAct3UI) {
          root.MidnightAct3UI.open(mountEl, { skipIntro: false });
        }
      });

      var backBtn = mountEl.querySelector('#act2-gate-back');
      backBtn.textContent = loreGet('act2.ui.backToBarBtn');
      backBtn.addEventListener('click', function () {
        cleanup();
        if (root.MidnightBarHost) root.MidnightBarHost.returnToBar();
      });
    }

    return {
      openAct2: openAct2,
      openAct3Door: openAct3Door,
      cleanup: cleanup
    };
  }

  root.MidnightActs = createAct2Orchestrator();
})(typeof window !== 'undefined' ? window : globalThis);
