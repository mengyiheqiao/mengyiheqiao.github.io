/* ==========================================================================
   《零时海吧》第三层「将军 · 折纸对局」纯规则与预测引擎 (act3-general-engine.js)
   严格遵循 v2.1 第 4 节与第 5 节规格：
   - 玩家 5 枚筹码、推进条 0/3、最多 7 回合
   - 每回合开始先生成预测并 Object.freeze 落纸，之后才允许玩家出牌（绝不作弊）
   - 仅「本局第一次 + 关键局（推进=2 或 第7回合且筹码>=1）」打亮底触发破局
   - 首次亮底之后进入词表，后续关键局以 50% 概率写亮底
   - 终局返回完整 slipLog，供 UI 排开全部折纸自证公平
   ========================================================================== */
(function (root) {
  'use strict';

  var REGULAR_MOVES = ['contest', 'guard', 'probe'];
  var ALL_MOVES = ['contest', 'guard', 'probe', 'reveal'];

  function cnCupNumber(n) {
    var map = { 1: '一', 2: '二', 3: '三' };
    return map[n] || String(n);
  }

  function GeneralDuelEngine(opts) {
    var options = opts || {};
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.now = typeof options.now === 'function' ? options.now : function () { return Date.now(); };
    this.prior = options.prior || {
      hasData: false,
      virtualObs: 2.5,
      probs: { contest: 0.35, guard: 0.35, probe: 0.30 },
      pseudoCounts: { contest: 0.875, guard: 0.875, probe: 0.75 },
      snapshot: null
    };
    this.snapshot = (this.prior && this.prior.snapshot) || options.snapshot || {
      l3Cleared: false,
      lastGameUsedReveal: false,
      admittedMistake: false,
      profile: { cupSwitchCount: 0, lastSwitchCup: null, slowestHoverSec: 0 }
    };

    this.maxRounds = 7;
    this.chips = 5;
    this.progress = 0;
    this.round = 0;
    this.finished = false;
    this.ending = null; // 'break' | 'talent' | 'loss'
    this.probeLocked = false;
    this.probeHintArmed = false;
    this.usedRevealThisMatch = false;
    this.consecutiveMisses = 0;
    this.contestCount = 0;
    this.usedCalloutSwitch = false;
    this.usedCalloutHover = false;

    // 局内预测统计表（带衰减）
    this.counts = {
      contest: this.prior.pseudoCounts ? this.prior.pseudoCounts.contest : 0.875,
      guard: this.prior.pseudoCounts ? this.prior.pseudoCounts.guard : 0.875,
      probe: this.prior.pseudoCounts ? this.prior.pseudoCounts.probe : 0.75
    };
    this.trans1 = { contest: {}, guard: {}, probe: {} };
    this.trans2 = {};
    this.afterHit = { contest: {}, guard: {}, probe: {} };
    this.hitSwitchObs = 0;
    this.hitStayObs = 0;

    this.history = []; // [{ round, move, predicted, hit }]
    this.slipLog = []; // [{ round, predictedMove, predictedAt, candidates, playedMove, playedAt, hit, isKeyTurn, frozenSlip }]
    this.currentSlip = null;
    this.awaitingPlay = false;
  }

  GeneralDuelEngine.REGULAR_MOVES = REGULAR_MOVES;
  GeneralDuelEngine.ALL_MOVES = ALL_MOVES;

  GeneralDuelEngine.prototype.isKeyTurn = function (roundNum) {
    var r = roundNum != null ? roundNum : this.round;
    return this.progress === 2 || (r === this.maxRounds && this.chips >= 1);
  };

  GeneralDuelEngine.prototype.getLegalMoves = function () {
    var list = ['contest', 'guard'];
    if (!this.probeLocked) list.push('probe');
    list.push('reveal');
    return list;
  };

  GeneralDuelEngine.prototype.getOpeningKind = function () {
    if (this.snapshot.l3Cleared) return 'clearedReturn';
    if (this.snapshot.lastGameUsedReveal) return 'lastGameUsedReveal';
    if (!this.prior.hasData) return 'noSave';
    if (this.snapshot.admittedMistake) return 'admittedMistake';
    return 'firstEnter';
  };

  function normalizeScores(map, keys) {
    var sum = 0;
    var i;
    for (i = 0; i < keys.length; i++) sum += Math.max(0, map[keys[i]] || 0);
    var out = {};
    for (i = 0; i < keys.length; i++) {
      out[keys[i]] = sum > 0 ? Math.max(0, map[keys[i]] || 0) / sum : (1 / keys.length);
    }
    return out;
  }

  GeneralDuelEngine.prototype.scoreRegularMoves = function (legalRegular) {
    var i, m;
    var pFreq = normalizeScores(this.counts, legalRegular);
    var scores = {};
    for (i = 0; i < legalRegular.length; i++) {
      m = legalRegular[i];
      scores[m] = pFreq[m];
    }

    var len = this.history.length;
    if (len >= 1) {
      var prev = this.history[len - 1];
      var pm = prev.move;

      // 1 阶条件转移分布（归一化后与频率分布按同量纲融合）
      if (this.trans1[pm]) {
        var t1Sum = 0;
        for (i = 0; i < legalRegular.length; i++) t1Sum += (this.trans1[pm][legalRegular[i]] || 0);
        if (t1Sum > 0) {
          var pT1 = normalizeScores(this.trans1[pm], legalRegular);
          var w1 = Math.min(0.48, 0.30 + t1Sum * 0.06);
          for (i = 0; i < legalRegular.length; i++) {
            m = legalRegular[i];
            scores[m] = scores[m] * (1 - w1) + pT1[m] * w1;
          }
        }
      }

      // 2 阶条件序列分布（捕捉固定循环节奏）
      if (len >= 2) {
        var key2 = this.history[len - 2].move + '>' + this.history[len - 1].move;
        if (this.trans2[key2]) {
          var t2Sum = 0;
          for (i = 0; i < legalRegular.length; i++) t2Sum += (this.trans2[key2][legalRegular[i]] || 0);
          if (t2Sum > 0) {
            var pT2 = normalizeScores(this.trans2[key2], legalRegular);
            for (i = 0; i < legalRegular.length; i++) {
              m = legalRegular[i];
              scores[m] = scores[m] * 0.56 + pT2[m] * 0.44;
            }
          }
        }
      }

      // 被猜中后切牌倾向（同量纲修正）
      if (prev.hit) {
        var ahSum = 0;
        if (this.afterHit[pm]) {
          for (i = 0; i < legalRegular.length; i++) ahSum += (this.afterHit[pm][legalRegular[i]] || 0);
        }
        if (ahSum > 0) {
          var pAh = normalizeScores(this.afterHit[pm], legalRegular);
          for (i = 0; i < legalRegular.length; i++) {
            m = legalRegular[i];
            scores[m] = scores[m] * 0.56 + pAh[m] * 0.44;
          }
        }
        var switchRatio = (this.hitSwitchObs + 1.3) / (this.hitSwitchObs + this.hitStayObs + 1.7);
        if (switchRatio >= 0.55 && scores[pm] != null) {
          scores[pm] *= (1 - 0.56 * switchRatio);
        } else if (switchRatio <= 0.35 && scores[pm] != null) {
          scores[pm] *= 1.25;
        }
        scores = normalizeScores(scores, legalRegular);
      }
    }

    // 局面修正（归一化量纲下生效：落后抢攻争先，有推进优势防其守成）
    var behind = this.chips <= 2 || (this.round >= 6 && this.progress < 2);
    var leading = this.progress >= 1 && this.chips >= 3;
    if (behind && scores.contest != null) {
      scores.contest += 0.08;
    } else if (leading && scores.guard != null) {
      scores.guard += (this.progress === 2 ? 0.28 : 0.20);
    }

    return normalizeScores(scores, legalRegular);
  };

  /**
   * 每回合开始：先生成预测、打上 predictedAt 时间戳并 Object.freeze 冻结，
   * 随后才启用玩家出牌输入（杜绝任何事后偷看作弊）
   */
  GeneralDuelEngine.prototype.prepareRound = function () {
    if (this.finished) return { ok: false, reason: 'finished' };
    if (this.awaitingPlay && this.currentSlip) {
      return { ok: true, slip: this.currentSlip };
    }

    this.round += 1;
    var keyTurn = this.isKeyTurn(this.round);
    var legalRegular = this.probeLocked ? ['contest', 'guard'] : ['contest', 'guard', 'probe'];
    var scores = this.scoreRegularMoves(legalRegular);

    // 排序取概率最高的牌
    var ranked = legalRegular.slice().sort(function (a, b) {
      return scores[b] - scores[a];
    });
    var predicted = ranked[0];

    // 第一次亮底之前永远不预测亮底；首次亮底之后，后续关键局以 50% 概率写亮底
    if (this.usedRevealThisMatch && keyTurn && this.rng() < 0.5) {
      predicted = 'reveal';
    }

    // 若上一回合试探未猜中，给出本张折纸的两个候选（必含真实折纸 + 次高候选）
    var probeCandidates = null;
    if (this.probeHintArmed) {
      this.probeHintArmed = false;
      var alt = ranked[0] === predicted ? (ranked[1] || 'guard') : ranked[0];
      probeCandidates = this.rng() < 0.5 ? [predicted, alt] : [alt, predicted];
      Object.freeze(probeCandidates);
    }

    var slip = Object.freeze({
      round: this.round,
      predictedMove: predicted,
      predictedAt: this.now(),
      isKeyTurn: keyTurn,
      probeCandidates: probeCandidates
    });

    this.currentSlip = slip;
    this.awaitingPlay = true;

    return {
      ok: true,
      round: this.round,
      isKeyTurn: keyTurn,
      probeLocked: this.probeLocked,
      probeCandidates: probeCandidates,
      predictedAt: slip.predictedAt,
      chips: this.chips,
      progress: this.progress
    };
  };

  GeneralDuelEngine.prototype.recordObservation = function (move, wasHit) {
    if (move === 'reveal') return;
    // 衰减旧计数，突出近期节奏
    var decay = 0.84;
    this.counts.contest *= decay;
    this.counts.guard *= decay;
    this.counts.probe *= decay;
    this.counts[move] += 1.35;

    var len = this.history.length;
    if (len >= 1) {
      var prev = this.history[len - 1];
      var pm = prev.move;
      if (this.trans1[pm]) {
        this.trans1[pm][move] = (this.trans1[pm][move] || 0) * 0.82 + 1.5;
      }
      if (prev.hit) {
        if (this.afterHit[pm]) {
          this.afterHit[pm][move] = (this.afterHit[pm][move] || 0) * 0.82 + 1.6;
        }
        if (move !== pm) this.hitSwitchObs += 1;
        else this.hitStayObs += 1;
      }
    }
    if (len >= 2) {
      var key2 = this.history[len - 2].move + '>' + this.history[len - 1].move;
      if (!this.trans2[key2]) this.trans2[key2] = {};
      this.trans2[key2][move] = (this.trans2[key2][move] || 0) * 0.85 + 1.8;
    }

    this.history.push({ round: this.round, move: move, hit: wasHit });
  };

  GeneralDuelEngine.prototype.pickHitCallout = function (move, hoverSec) {
    if (hoverSec >= 3 && !this.usedCalloutHover) {
      this.usedCalloutHover = true;
      return { key: 'act3.lines.hitByHover', vars: { sec: Math.round(hoverSec) } };
    }
    var prof = this.snapshot && this.snapshot.profile;
    if (prof && prof.lastSwitchCup != null && !this.usedCalloutSwitch) {
      this.usedCalloutSwitch = true;
      return { key: 'act3.lines.hitBySwitch', vars: { cup: cnCupNumber(prof.lastSwitchCup) } };
    }
    if (move === 'contest' && this.contestCount >= 2) {
      return { key: 'act3.lines.hitByRepeatContest', vars: null };
    }
    return { key: 'act3.lines.hitDefault', vars: null };
  };

  GeneralDuelEngine.prototype.playMove = function (move, opts) {
    if (this.finished || !this.awaitingPlay || !this.currentSlip) {
      return { ok: false, reason: 'not_ready' };
    }
    if (ALL_MOVES.indexOf(move) === -1) {
      return { ok: false, reason: 'invalid_move' };
    }
    if (move === 'probe' && this.probeLocked) {
      return { ok: false, reason: 'probe_locked' };
    }

    var playedAt = this.now();
    var hoverSec = (opts && Number(opts.hoverSec)) || 0;
    var slip = this.currentSlip;
    this.awaitingPlay = false;

    // 重置上一轮的试探禁用锁（本回合若再次试探被猜中再重新上锁）
    this.probeLocked = false;

    var hit = slip.predictedMove === move;
    var keyTurn = slip.isKeyTurn;
    var callout = null;
    var longPauseBeforeReveal = false;
    var silent = false;

    if (move === 'contest') this.contestCount += 1;

    if (move === 'reveal') {
      var isFirstReveal = !this.usedRevealThisMatch;
      this.usedRevealThisMatch = true;

      if (isFirstReveal && keyTurn) {
        // 本局第一次 + 关键局：破局结局！
        longPauseBeforeReveal = hoverSec >= 5;
        this.finished = true;
        this.ending = 'break';
        hit = false;
      } else if (isFirstReveal && !keyTurn) {
        // 本局第一次 + 非关键局：零收益，筹码 -1，她不说话
        this.chips = Math.max(0, this.chips - 1);
        silent = true;
        hit = false;
      } else if (hit) {
        // 后续亮底被猜中：「这个，见过了。」
        this.chips = Math.max(0, this.chips - 1);
        callout = { key: 'act3.lines.secondRevealHit', vars: null };
      } else {
        // 后续亮底未猜中也绝不再触发破局，零收益，筹码 -1
        this.chips = Math.max(0, this.chips - 1);
        silent = true;
      }
    } else if (move === 'contest') {
      if (hit) {
        this.chips = Math.max(0, this.chips - 2);
        this.consecutiveMisses = 0;
        callout = this.pickHitCallout(move, hoverSec);
      } else {
        this.progress = Math.min(3, this.progress + 1);
        this.consecutiveMisses += 1;
        callout = this.consecutiveMisses === 2
          ? { key: 'act3.lines.twoMisses', vars: null }
          : { key: 'act3.lines.contestAdvance', vars: null };
      }
    } else if (move === 'guard') {
      if (hit) {
        this.chips = Math.max(0, this.chips - 1);
        this.consecutiveMisses = 0;
        callout = this.pickHitCallout(move, hoverSec);
      } else {
        this.consecutiveMisses += 1;
        callout = this.consecutiveMisses === 2
          ? { key: 'act3.lines.twoMisses', vars: null }
          : { key: 'act3.lines.guardSafe', vars: null };
      }
    } else if (move === 'probe') {
      if (hit) {
        this.chips = Math.max(0, this.chips - 1);
        this.probeLocked = true;
        this.consecutiveMisses = 0;
        callout = this.pickHitCallout(move, hoverSec);
      } else {
        this.probeHintArmed = true;
        this.consecutiveMisses += 1;
        callout = this.consecutiveMisses === 2
          ? { key: 'act3.lines.twoMisses', vars: null }
          : { key: 'act3.lines.probeSuccess', vars: null };
      }
    }

    // 记录冻结折纸日志（供终局全部排开验证公平）
    var logEntry = Object.freeze({
      round: slip.round,
      predictedMove: slip.predictedMove,
      predictedAt: slip.predictedAt,
      playedMove: move,
      playedAt: playedAt,
      hit: hit,
      isKeyTurn: keyTurn
    });
    this.slipLog.push(logEntry);
    this.currentSlip = null;

    // 将非亮底操作纳入局内序列统计
    this.recordObservation(move, hit);

    // 结算胜负（若尚未破局）
    if (!this.finished) {
      if (this.progress >= 3) {
        this.finished = true;
        this.ending = 'talent';
      } else if (this.chips <= 0 || this.round >= this.maxRounds) {
        this.finished = true;
        this.ending = 'loss';
      }
    }

    return {
      ok: true,
      round: logEntry.round,
      playedMove: move,
      predictedMove: logEntry.predictedMove,
      predictedAt: logEntry.predictedAt,
      playedAt: logEntry.playedAt,
      hit: hit,
      isKeyTurn: keyTurn,
      chips: this.chips,
      progress: this.progress,
      probeLocked: this.probeLocked,
      probeHintArmed: this.probeHintArmed,
      usedRevealThisMatch: this.usedRevealThisMatch,
      silent: silent,
      callout: callout,
      longPauseBeforeReveal: longPauseBeforeReveal,
      finished: this.finished,
      ending: this.ending,
      slipLog: this.finished ? this.slipLog.slice() : null
    };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GeneralDuelEngine;
  }
  if (root) {
    root.MidnightGeneralEngine = GeneralDuelEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
