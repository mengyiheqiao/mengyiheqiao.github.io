/* ==========================================================================
   《涨潮拍卖》主控制器与状态机 (tide/tide.js)
   - 状态机：idle -> deal -> reveal-menu -> commit -> reveal -> settle -> (next | end)
   - 挂载于 #acts-root，进入/退出自动协调宿主灯光、钢琴背景声景与缓存版本
   ========================================================================== */
(function (root) {
  'use strict';

  var TIDE_BUILD_VER = '5914e86810';

  function loreGet(path, fallback) {
    if (root.MidnightLore && typeof root.MidnightLore.get === 'function') {
      var v = root.MidnightLore.get(path);
      if (v !== undefined && v !== null) return v;
    }
    return fallback;
  }

  function pickLine(listOrStr, fallback) {
    if (Array.isArray(listOrStr) && listOrStr.length) {
      return listOrStr[Math.floor(Math.random() * listOrStr.length)];
    }
    if (typeof listOrStr === 'string' && listOrStr) return listOrStr;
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

  function createTideController() {
    var mountEl = null;
    var view = null;
    var audio = null;
    var state = null;
    var currentDecision = null;
    var busy = false;
    var baitUsedThisMatch = false;
    var keyHandler = null;
    var currentMode = 'standard';
    var currentDiff = 'serious';

    function withVer(url) {
      if (!TIDE_BUILD_VER || TIDE_BUILD_VER === '__' + 'MB_VER__') return url;
      return url + '?v=' + encodeURIComponent(TIDE_BUILD_VER);
    }

    function getRules() { return root.MidnightTideRules; }
    function getSolver() { return root.MidnightTideSolver; }
    function getProfile() { return root.MidnightTideProfile; }

    function prepareNextRound() {
      var rules = getRules();
      var solver = getSolver();
      if (!rules || !solver || !state) return;

      state = rules.revealNextDrink(state);
      currentDecision = solver.chooseXiMove(state, {
        difficulty: state.difficulty,
        baitAlreadyUsed: baitUsedThisMatch
      });
      if (currentDecision.baitTell) {
        baitUsedThisMatch = true;
      }

      if (audio) audio.syncBgm(state);
      view.renderStaticState(state, currentDecision.seal, false);

      // 根据计算态或诱导出牌台词
      if (currentDecision.baitTell) {
        var bKey = currentDecision.baitTell.pretendStrong ? 'tideAuction.lines.baitStrong' : 'tideAuction.lines.baitWeak';
        view.setSpeech(loreFmt(bKey, { drink: state.currentDrink }, '这杯酒单，我心里可早有盘算了。'), 'playful');
      } else if (state.round === 1) {
        var openKey = 'tideAuction.lines.opening.' + state.mode;
        view.setSpeech(loreGet(openKey, '规则一张杯垫写得下——准备好了就选一张牌吧。'), 'welcome');
      } else if (currentDecision.comment) {
        var cKey = 'tideAuction.lines.' + currentDecision.comment.key;
        view.setSpeech(loreFmt(cKey, currentDecision.comment.vars, '轮到你落牌咯。'), 'thinking');
      } else if (rules.getLightingStage(state) === 'climax') {
        view.setSpeech(loreGet('tideAuction.lines.climaxEnter', '最后几手了，别眨眼哦。'), 'thinking');
      } else {
        view.setSpeech(loreGet('tideAuction.lines.commitPrompt', '我先落牌盖上星月火漆了，你选一张？'), 'welcome');
      }
    }

    function startMatch(mode, difficulty) {
      var rules = getRules();
      var solver = getSolver();
      if (!rules || !solver || !view) return;

      view.clearTimers();
      busy = false;
      baitUsedThisMatch = false;
      currentMode = mode || currentMode || 'standard';
      currentDiff = difficulty || currentDiff || 'serious';

      var readyPromise = currentMode === 'small'
        ? solver.loadSmallTideTable(withVer('tide/ai/small-tide.json'))
        : Promise.resolve();

      readyPromise.then(function () {
        if (!mountEl) return;
        state = rules.createGame({
          mode: currentMode,
          difficulty: currentDiff
        });
        if (audio) audio.initMatchBgm(state);
        prepareNextRound();
      });
    }

    function handlePlayerCard(playerCard) {
      if (busy || !state || state.phase !== 'commit' || !currentDecision) return;
      if (state.playerHand.indexOf(playerCard) === -1) return;

      var rules = getRules();
      var profile = getProfile();
      busy = true;
      var prevState = state;
      var seal = currentDecision.seal;

      if (audio) audio.playCardSelect(playerCard);
      if (profile) {
        profile.recordMove(playerCard, state.currentDrink, state.maxCard);
      }

      // 重新同步当前手牌为禁用状态，防止双击
      view.renderStaticState(prevState, seal, true);

      var nextState = rules.resolveRound(prevState, playerCard, seal.card, {
        xiProbs: currentDecision.probs,
        xiHandSnapshot: currentDecision.handOrder,
        sealHash: seal.hash,
        sealPayload: seal.payload,
        sealSalt: seal.salt
      });
      state = nextState;
      var lastEntry = nextState.history[nextState.history.length - 1];

      view.playRevealSequence(prevState, nextState, lastEntry, seal, audio, function () {
        busy = false;
        currentDecision = null;
        if (audio) audio.syncBgm(nextState);

        // 结算反应表情与台词
        if (lastEntry.outcome !== 'full_tide') {
          if (lastEntry.playerCard === 0) {
            view.setSpeech(loreGet('tideAuction.lines.playerSugar', '……往杯底偷偷丢了块方糖？'), 'sugar');
          } else if (lastEntry.outcome === 'xi_win') {
            view.setSpeech(pickLine(loreGet('tideAuction.lines.xiWin'), '这杯我收下咯♪'), 'playful');
          } else if (lastEntry.outcome === 'player_win') {
            view.setSpeech(pickLine(loreGet('tideAuction.lines.playerWin'), '这一手让你算过去了。'), 'tipsy');
          } else {
            view.setSpeech(pickLine(loreGet('tideAuction.lines.tieSurge'), '同点撞杯，潮水再涨一格！'), 'thinking');
          }
        }

        if (nextState.phase === 'end') {
          var shareText = nextState.mode === 'daily' ? rules.formatDailyShare(nextState, nextState.dateStr) : '';
          if (profile) profile.recordMatchEnd(nextState, shareText);
          if (root.MidnightBarHost && root.MidnightBarHost.syncSidebar) {
            root.MidnightBarHost.syncSidebar();
          }
          view.renderStaticState(nextState, null, true);
          view.openEndingModal(nextState);
        } else {
          prepareNextRound();
        }
      });
    }

    function open(opts) {
      var o = opts || {};
      var actsRoot = document.getElementById('acts-root');
      if (!actsRoot) return;
      cleanup();

      actsRoot.classList.remove('is-hidden');
      mountEl = actsRoot;
      if (root.MidnightBarHost && root.MidnightBarHost.enterActMode) {
        root.MidnightBarHost.enterActMode();
      }

      if (root.MidnightTideAudio) {
        audio = root.MidnightTideAudio.create();
      }

      view = root.MidnightTideView.create(mountEl, {
        getState: function () { return state; },
        onPlayCard: handlePlayerCard,
        onSwitchMode: function (m) {
          startMatch(m, currentDiff);
        },
        onSwitchDifficulty: function (d) {
          startMatch(currentMode, d);
        },
        onRestart: function () {
          startMatch(currentMode, currentDiff);
        },
        onToggleMute: function () {
          var s = root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
          if (s && s.setMuted) {
            s.unlock();
            s.setMuted(!s.muted);
            view.updateMuteIcon(s.muted);
            if (audio && state) audio.updateTideBed(state.pot);
          }
        },
        onExit: function () {
          cleanup();
          if (root.MidnightBarHost && root.MidnightBarHost.returnToBar) {
            root.MidnightBarHost.returnToBar();
          }
        }
      });

      var hostSound = root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
      if (hostSound) view.updateMuteIcon(!!hostSound.muted);

      keyHandler = function (e) {
        if (!mountEl || !state) return;
        if (e.key === 'Escape') {
          mountEl.querySelectorAll('.tide-modal-backdrop').forEach(function (m) {
            m.classList.add('tide-is-hidden');
          });
          return;
        }
        if (e.key === 'm' || e.key === 'M') {
          var btn = mountEl.querySelector('#tide-btn-mute');
          if (btn) btn.click();
          return;
        }
        if (state.phase === 'commit' && !busy && e.key >= '0' && e.key <= '9') {
          var num = Number(e.key);
          if (state.playerHand.indexOf(num) !== -1) {
            handlePlayerCard(num);
          }
        }
      };
      document.addEventListener('keydown', keyHandler);

      startMatch(o.mode || 'standard', o.difficulty || 'serious');
    }

    function cleanup() {
      if (view) view.clearTimers();
      if (audio) audio.cleanup();
      if (keyHandler) {
        document.removeEventListener('keydown', keyHandler);
        keyHandler = null;
      }
      if (mountEl) {
        mountEl.innerHTML = '';
        mountEl = null;
      }
      view = null;
      audio = null;
      state = null;
      currentDecision = null;
      busy = false;
    }

    return {
      open: open,
      cleanup: cleanup
    };
  }

  root.MidnightTideAuction = createTideController();
})(typeof window !== 'undefined' ? window : globalThis);
