/* ==========================================================================
   《零时海吧》第二层「小克 · 透明博弈」纯规则引擎 (act2-xiaoke-engine.js)
   严格遵循 v2.1 第 3 节规格：
   - 克制循环：锋刃(blade) > 拆解(dissect) > 筑壁(wall) > 锋刃(blade)
   - 双方校验值各 12 点；基础伤害 2，平局 0；第 4 回合词典旁批改 1 格：拆解破筑壁 2 -> 3
   - 固定 9 回合（每 3 回合进一阶段）；第 7 回合前双方校验值最低锁 1
   - 每回合严格按公开的概率条抽样出招（第 8 回合剧情 QuickSL 矛盾除外）
   - 第 8 回合固定触发 QuickSL 论破；通关条件 = 论破成功；连续选错 3 次退回 Phase 3 开头
   ========================================================================== */
(function (root) {
  'use strict';

  var MOVES = ['blade', 'wall', 'dissect'];
  var BEATS = {
    blade: 'dissect',
    dissect: 'wall',
    wall: 'blade'
  };
  var COUNTER_OF = {
    blade: 'wall',
    wall: 'dissect',
    dissect: 'blade'
  };

  function normalizePercentages(weights) {
    var total = (weights.blade || 0) + (weights.wall || 0) + (weights.dissect || 0);
    if (total <= 0) return { blade: 34, wall: 33, dissect: 33 };
    var rawB = Math.round((weights.blade / total) * 100);
    var rawW = Math.round((weights.wall / total) * 100);
    var b = Math.max(10, Math.min(76, rawB));
    var w = Math.max(10, Math.min(76, rawW));
    var d = 100 - b - w;
    if (d < 10) {
      var need = 10 - d;
      if (b >= w) b -= need;
      else w -= need;
      d = 10;
    }
    return { blade: b, wall: w, dissect: d };
  }

  function sampleFromPercent(probs, rng) {
    var r = rng() * 100;
    if (r < probs.blade) return 'blade';
    if (r < probs.blade + probs.wall) return 'wall';
    return 'dissect';
  }

  function topMoveOf(probs) {
    var best = 'blade';
    if (probs.wall > probs[best]) best = 'wall';
    if (probs.dissect > probs[best]) best = 'dissect';
    return best;
  }

  function XiaoKeDuelEngine(opts) {
    var options = opts || {};
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.resetFull();
  }

  XiaoKeDuelEngine.MOVES = MOVES;
  XiaoKeDuelEngine.BEATS = BEATS;
  XiaoKeDuelEngine.COUNTER_OF = COUNTER_OF;

  XiaoKeDuelEngine.prototype.resetFull = function () {
    this.maxRounds = 9;
    this.round = 0;
    this.phase = 1;
    this.playerHp = 12;
    this.bossHp = 12;
    this.marginaliaActive = false;
    this.truthBulletCollected = false;
    this.admittedMistake = false;
    this.debateSolved = false;
    this.debateMistakes = 0;
    this.inQuickSlDebate = false;
    this.quickSlBeforeIntent = null;
    this.quickSlAfterIntent = null;
    this.finished = false;

    this.playerCounts = { blade: 1, wall: 1, dissect: 1 };
    this.history = [];
    this.currentIntent = null;
    this.awaitingMove = false;
    this.phase3Checkpoint = null;
  };

  XiaoKeDuelEngine.prototype.collectTruthBullet = function () {
    this.truthBulletCollected = true;
  };

  XiaoKeDuelEngine.prototype.getPhaseForRound = function (roundNum) {
    if (roundNum <= 3) return 1;
    if (roundNum <= 6) return 2;
    return 3;
  };

  XiaoKeDuelEngine.prototype.computeDamage = function (winnerMove, loserMove) {
    if (this.marginaliaActive && winnerMove === 'dissect' && loserMove === 'wall') {
      return 3;
    }
    return 2;
  };

  XiaoKeDuelEngine.prototype.computeHonestIntent = function () {
    var weights = { blade: 1.0, wall: 1.0, dissect: 1.0 };
    var reasonKey = 'act2.intentReasons.opening';
    var reasonVars = {};
    var len = this.history.length;

    if (len > 0) {
      // 带衰减的玩家招式频率 -> 转化为克制权重
      weights.wall += this.playerCounts.blade * 0.9;
      weights.dissect += this.playerCounts.wall * 0.9;
      weights.blade += this.playerCounts.dissect * 0.9;

      var last = this.history[len - 1];
      var counterLast = COUNTER_OF[last.playerMove];

      // 检查连出同招
      var streak = 1;
      for (var s = len - 2; s >= 0; s--) {
        if (this.history[s].playerMove === last.playerMove) streak += 1;
        else break;
      }

      if (streak >= 2) {
        weights[counterLast] += 1.6;
        reasonKey = 'act2.intentReasons.streak';
        reasonVars.lastMoveId = last.playerMove;
        reasonVars.counterMoveId = counterLast;
      } else if (last.outcome === 'player') {
        weights[counterLast] += 1.25;
        reasonKey = 'act2.intentReasons.afterPlayerWin';
        reasonVars.lastMoveId = last.playerMove;
        reasonVars.counterMoveId = counterLast;
      } else if (last.outcome === 'boss') {
        // 玩家输后更可能换招克制小克上一招
        var expectedPlayerNext = COUNTER_OF[last.bossMove];
        var counterExpected = COUNTER_OF[expectedPlayerNext];
        weights[counterExpected] += 1.15;
        reasonKey = 'act2.intentReasons.afterBossWin';
      } else {
        reasonKey = 'act2.intentReasons.afterDraw';
      }

      if (this.round === 4) {
        weights.dissect += 0.95;
        reasonKey = 'act2.intentReasons.phase2Marginalia';
      } else if (this.phase === 3 && streak < 2) {
        reasonKey = 'act2.intentReasons.phase3Focus';
      }
    }

    var probs = normalizePercentages(weights);
    var topMove = topMoveOf(probs);
    reasonVars.blade = probs.blade;
    reasonVars.wall = probs.wall;
    reasonVars.dissect = probs.dissect;
    reasonVars.topMoveId = topMove;
    reasonVars.topPct = probs[topMove];
    if (reasonVars.counterMoveId) {
      reasonVars.counterPct = probs[reasonVars.counterMoveId];
    }

    return {
      probs: probs,
      reasonKey: reasonKey,
      reasonVars: reasonVars
    };
  };

  XiaoKeDuelEngine.prototype.buildContradictoryIntent = function (beforeProbs) {
    // 构造一组与读档前明显不同且无解释的概率条，用于第 8 回合 QuickSL 论破
    return {
      blade: beforeProbs.dissect,
      wall: beforeProbs.blade,
      dissect: beforeProbs.wall
    };
  };

  XiaoKeDuelEngine.prototype.prepareRound = function () {
    if (this.finished) return { ok: false, reason: 'finished' };
    if (this.inQuickSlDebate) return { ok: false, reason: 'in_debate' };

    this.round += 1;
    var prevPhase = this.phase;
    this.phase = this.getPhaseForRound(this.round);
    var phaseChanged = this.round > 1 && this.phase !== prevPhase;

    if (this.round === 4) {
      this.marginaliaActive = true;
    }

    // 在第 7 回合开局保存 Phase 3 检查点（论破错 3 次由此重来）
    if (this.round === 7 && !this.phase3Checkpoint) {
      this.phase3Checkpoint = {
        playerHp: this.playerHp,
        bossHp: this.bossHp,
        playerCounts: {
          blade: this.playerCounts.blade,
          wall: this.playerCounts.wall,
          dissect: this.playerCounts.dissect
        },
        historyLen: this.history.length
      };
    }

    var intent = this.computeHonestIntent();
    this.currentIntent = intent;
    this.awaitingMove = true;

    return {
      ok: true,
      round: this.round,
      phase: this.phase,
      phaseChanged: phaseChanged,
      marginaliaJustActivated: this.round === 4,
      marginaliaActive: this.marginaliaActive,
      playerHp: this.playerHp,
      bossHp: this.bossHp,
      intent: intent,
      isQuickSlRound: this.round === 8 && !this.debateSolved
    };
  };

  XiaoKeDuelEngine.prototype.playMove = function (playerMove) {
    if (this.finished || !this.awaitingMove || !this.currentIntent) {
      return { ok: false, reason: 'not_ready' };
    }
    if (MOVES.indexOf(playerMove) === -1) {
      return { ok: false, reason: 'invalid_move' };
    }

    // 第 8 回合固定触发 QuickSL 论破（不看比分）
    if (this.round === 8 && !this.debateSolved) {
      this.awaitingMove = false;
      this.inQuickSlDebate = true;
      this.quickSlBeforeIntent = {
        blade: this.currentIntent.probs.blade,
        wall: this.currentIntent.probs.wall,
        dissect: this.currentIntent.probs.dissect
      };
      this.quickSlAfterIntent = this.buildContradictoryIntent(this.quickSlBeforeIntent);
      return {
        ok: true,
        round: this.round,
        triggeredQuickSl: true,
        beforeIntent: this.quickSlBeforeIntent,
        afterIntent: this.quickSlAfterIntent,
        mistakesLeft: 3 - this.debateMistakes
      };
    }

    this.awaitingMove = false;
    // 严格按照公开概率抽样出招！
    var bossMove = sampleFromPercent(this.currentIntent.probs, this.rng);
    var outcome = 'draw';
    var dmg = 0;

    if (BEATS[playerMove] === bossMove) {
      outcome = 'player';
      dmg = this.computeDamage(playerMove, bossMove);
      this.bossHp -= dmg;
    } else if (BEATS[bossMove] === playerMove) {
      outcome = 'boss';
      dmg = this.computeDamage(bossMove, playerMove);
      this.playerHp -= dmg;
    }

    // 第 7 回合之前双方校验值最低锁在 1，保证所有人都能看到三个阶段
    var floorLocked = false;
    if (this.round < 7) {
      if (this.bossHp < 1) { this.bossHp = 1; floorLocked = true; }
      if (this.playerHp < 1) { this.playerHp = 1; floorLocked = true; }
    } else {
      if (this.bossHp < 0) this.bossHp = 0;
      if (this.playerHp < 0) this.playerHp = 0;
    }

    // 衰减并记录玩家频率
    this.playerCounts.blade *= 0.8;
    this.playerCounts.wall *= 0.8;
    this.playerCounts.dissect *= 0.8;
    this.playerCounts[playerMove] += 1.25;
    this.history.push({
      round: this.round,
      playerMove: playerMove,
      bossMove: bossMove,
      outcome: outcome,
      dmg: dmg
    });

    var finishedNow = this.round >= this.maxRounds && this.debateSolved;
    if (finishedNow) {
      this.finished = true;
    }

    return {
      ok: true,
      round: this.round,
      phase: this.phase,
      triggeredQuickSl: false,
      playerMove: playerMove,
      bossMove: bossMove,
      outcome: outcome,
      dmg: dmg,
      floorLocked: floorLocked,
      playerHp: this.playerHp,
      bossHp: this.bossHp,
      finished: finishedNow,
      playerWonScore: this.playerHp >= this.bossHp
    };
  };

  /**
   * 第 8 回合 QuickSL 论破选项处理
   * choice: 'admit' (承认误判，加隐藏分，不扣容错) | 'wrong' (错误指责，扣容错) | 'bullet' (发射正确言弹，通关核心！)
   */
  XiaoKeDuelEngine.prototype.resolveDebateChoice = function (choice) {
    if (!this.inQuickSlDebate) return { ok: false, reason: 'not_in_debate' };

    if (choice === 'admit') {
      this.admittedMistake = true;
      return {
        ok: true,
        result: 'admit',
        admittedMistake: true,
        mistakesLeft: 3 - this.debateMistakes
      };
    }

    if (choice === 'bullet') {
      this.inQuickSlDebate = false;
      this.debateSolved = true;
      return {
        ok: true,
        result: 'break',
        admittedMistake: this.admittedMistake
      };
    }

    this.debateMistakes += 1;
    var left = Math.max(0, 3 - this.debateMistakes);
    if (left <= 0) {
      // 连续选错 3 次 -> 回到 Phase 3 开头（第 7 回合前，跳过演出）
      this.restartPhase3();
      return {
        ok: true,
        result: 'restart_phase3',
        mistakesLeft: 0
      };
    }

    return {
      ok: true,
      result: 'wrong',
      mistakesLeft: left
    };
  };

  XiaoKeDuelEngine.prototype.restartPhase3 = function () {
    var cp = this.phase3Checkpoint;
    this.round = 6;
    this.phase = 2;
    this.marginaliaActive = true;
    this.inQuickSlDebate = false;
    this.debateMistakes = 0;
    this.awaitingMove = false;
    this.currentIntent = null;
    if (cp) {
      this.playerHp = cp.playerHp;
      this.bossHp = cp.bossHp;
      this.playerCounts = {
        blade: cp.playerCounts.blade,
        wall: cp.playerCounts.wall,
        dissect: cp.playerCounts.dissect
      };
      this.history = this.history.slice(0, cp.historyLen);
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = XiaoKeDuelEngine;
  }
  if (root) {
    root.MidnightXiaoKeEngine = XiaoKeDuelEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
