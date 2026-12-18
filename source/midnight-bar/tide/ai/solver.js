/* ==========================================================================
   《涨潮拍卖》汐的 AI 求解引擎 (tide/ai/solver.js)
   - 小潮：直接读取离线精确纳什均衡表 small-tide.json（不作弊、最优混合策略）
   - 大潮：每轮实时构造 <=10×10 矩阵，500 次虚拟对弈（Fictitious Play < 5ms）
   - 读人剥削层：浅酌（均衡+轻噪声）/ 认真（均衡+读人上限30%）/ 零时（上限50%+1次破绽诱导）
   - 所有概率计算严守不偷看玩家本轮选牌，先落桌再由 rules.sealXiMove 封口
   ========================================================================== */
(function (root) {
  'use strict';

  var rules = root.MidnightTideRules || (typeof require === 'function' ? require('../rules.js') : null);
  var profileApi = root.MidnightTideProfile || (typeof require === 'function' ? require('./profile.js') : null);

  var smallTideCache = null;
  var smallTidePromise = null;

  function loadSmallTideTable(url) {
    if (smallTideCache) return Promise.resolve(smallTideCache);
    if (smallTidePromise) return smallTidePromise;
    var targetUrl = url || 'tide/ai/small-tide.json';
    if (typeof fetch !== 'function') {
      return Promise.resolve(null);
    }
    smallTidePromise = fetch(targetUrl, { cache: 'default' })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (json) {
        if (json && json.table) smallTideCache = json;
        return smallTideCache;
      })
      .catch(function () {
        return null;
      });
    return smallTidePromise;
  }

  function setSmallTideTable(jsonObj) {
    if (jsonObj && jsonObj.table) smallTideCache = jsonObj;
  }

  function getHandPotential(xiHand, plHand, remMenuCount, pot, avgRemDrink) {
    // 提取非 0 牌并去除注定作废的 1 张余牌（优先弃置最小非 0 牌）
    var xPos = [];
    var pPos = [];
    var xHasZero = false;
    var pHasZero = false;
    var i;
    for (i = 0; i < xiHand.length; i++) {
      if (xiHand[i] === 0) xHasZero = true;
      else xPos.push(xiHand[i]);
    }
    for (i = 0; i < plHand.length; i++) {
      if (plHand[i] === 0) pHasZero = true;
      else pPos.push(plHand[i]);
    }

    xPos.sort(function (a, b) { return a - b; });
    pPos.sort(function (a, b) { return a - b; });

    // 若手里牌数多于剩余轮数，去掉最弱的多余非零牌（当还握着 0 时，最后多余的往往也是 0 或最小牌）
    while (xPos.length > remMenuCount && xPos.length > 0) xPos.shift();
    while (pPos.length > remMenuCount && pPos.length > 0) pPos.shift();

    if (remMenuCount <= 0) return 0;

    // 逐对比较非 0 牌力（胜率差），映射到剩余可争夺总分池的期望份额
    var wins = 0;
    var totalPairs = Math.max(1, xPos.length * pPos.length);
    for (i = 0; i < xPos.length; i++) {
      for (var j = 0; j < pPos.length; j++) {
        if (xPos[i] > pPos[j]) wins += 1;
        else if (xPos[i] === pPos[j]) wins += 0.5;
      }
    }
    var winShare = (wins / totalPairs) - 0.5; // [-0.5, +0.5]
    var remTotalPool = pot + remMenuCount * avgRemDrink;

    // 剩余手牌中有 0 方糖时（仅在还剩 >=2 轮时有正向杠杆价值）
    var sugarEdge = 0;
    if (remMenuCount >= 2) {
      var sugarVal = remMenuCount >= 4 ? 1.85 : (remMenuCount >= 3 ? 1.45 : 0.85);
      if (xHasZero) sugarEdge += sugarVal;
      if (pHasZero) sugarEdge -= sugarVal;
    }

    return winShare * remTotalPool * 1.12 + sugarEdge;
  }

  /**
   * 局面估值 V(state)，正值对汐有利，负值对玩家有利
   * 严格只使用当前已公开信息（不偷看 menuDeck 未翻开的顺序！）
   */
  function evaluatePosition(state) {
    var scoreMargin = state.xiScore - state.playerScore;
    var cupMargin = state.xiCups - state.playerCups;

    if (state.phase === 'end') {
      if (state.winner === 'xi') {
        return 75 + scoreMargin * 2.2 + cupMargin * 0.2;
      }
      if (state.winner === 'player') {
        return -75 + scoreMargin * 2.2 + cupMargin * 0.2;
      }
      return 0;
    }

    var remCount = state.totalRounds - state.round;
    var totalSum = (state.maxCard * (state.maxCard + 1)) / 2;
    var seenSum = 0;
    for (var i = 0; i < state.round; i++) {
      seenSum += state.menuDeck[i];
    }
    var remMenuSum = Math.max(0, totalSum - seenSum);
    var avgRemDrink = remCount > 0 ? (remMenuSum / remCount) : 0;

    var handEdge = getHandPotential(state.xiHand, state.playerHand, remCount, state.pot, avgRemDrink);

    // 下一轮 +3 方糖加成对接下来单轮归属的巨大估值修正
    var bonusEdge = 0;
    if (remCount > 0) {
      var nextStakeEst = state.pot + avgRemDrink;
      var bonusWeight = Math.min(8.5, 1.35 + nextStakeEst * 0.44);
      if (state.xiBonus > 0 && state.playerBonus === 0) bonusEdge += bonusWeight;
      else if (state.playerBonus > 0 && state.xiBonus === 0) bonusEdge -= bonusWeight;
    }

    // 若当前已有未结算积潮 pot，谁剩的最大单张 + bonus 更大更有望拿下大锅
    var potEdge = 0;
    if (state.pot > 0 && remCount > 0) {
      var xMax = Math.max.apply(null, state.xiHand) + (state.xiBonus || 0);
      var pMax = Math.max.apply(null, state.playerHand) + (state.playerBonus || 0);
      if (xMax > pMax) potEdge += Math.min(state.pot * 0.34, (xMax - pMax) * 0.85);
      else if (pMax > xMax) potEdge -= Math.min(state.pot * 0.34, (pMax - xMax) * 0.85);
    }

    var expectedFinalMargin = scoreMargin + handEdge + bonusEdge + potEdge;

    // 当剩余可争夺最大分数都追不上时给出高置信终结信号
    var remCeiling = remMenuSum + state.pot;
    if (!state.fullTideTriggered && state.xiHand.indexOf(0) !== -1 && state.playerHand.indexOf(0) !== -1) {
      remCeiling *= 2;
    }
    var winSignal = 0;
    if (scoreMargin > remCeiling) {
      winSignal = 65 + expectedFinalMargin;
    } else if (-scoreMargin > remCeiling) {
      winSignal = -65 + expectedFinalMargin;
    } else {
      var scale = Math.max(3.2, Math.sqrt(Math.max(1, remCount)) * 3.1);
      var winProb = 1 / (1 + Math.exp(-expectedFinalMargin / scale)); // (0,1)
      winSignal = (winProb - 0.5) * 44;
    }

    return winSignal + expectedFinalMargin * 0.9 + cupMargin * 0.14;
  }

  function buildPayoffMatrix(state) {
    var m = state.xiHand.length;
    var n = state.playerHand.length;
    var M = new Array(m);
    for (var i = 0; i < m; i++) {
      var row = new Array(n);
      var xCard = state.xiHand[i];
      for (var j = 0; j < n; j++) {
        var pCard = state.playerHand[j];
        var nextState = rules.resolveRound(state, pCard, xCard);
        row[j] = evaluatePosition(nextState);
      }
      M[i] = row;
    }
    return M;
  }

  /**
   * 实时虚拟对弈（Fictitious Play）求解零和矩阵近似混合策略，500 次迭代 < 5ms
   */
  function solveFictitiousPlay(M, iterations) {
    var iters = iterations || 500;
    var m = M.length;
    var n = M[0].length;
    if (m === 1) return { rowProbs: [1], colProbs: new Array(n).fill(1 / n), value: M[0][0] };

    var rowCounts = new Array(m);
    var colCounts = new Array(n);
    var rowPaySum = new Array(m);
    var colPaySum = new Array(n);
    var i, j;

    for (i = 0; i < m; i++) {
      rowCounts[i] = 0;
      rowPaySum[i] = 0;
    }
    for (j = 0; j < n; j++) {
      colCounts[j] = 0;
      colPaySum[j] = 0;
    }

    // 初始化均匀一次，打破序数偏向
    for (i = 0; i < m; i++) {
      rowCounts[i] = 1 / m;
      for (j = 0; j < n; j++) colPaySum[j] += M[i][j] / m;
    }
    for (j = 0; j < n; j++) {
      colCounts[j] = 1 / n;
      for (i = 0; i < m; i++) rowPaySum[i] += M[i][j] / n;
    }

    for (var it = 0; it < iters; it++) {
      var bestI = 0;
      var bestRowVal = -Infinity;
      for (i = 0; i < m; i++) {
        var v = rowPaySum[i];
        if (v > bestRowVal) {
          bestRowVal = v;
          bestI = i;
        }
      }
      rowCounts[bestI] += 1;
      for (j = 0; j < n; j++) {
        colPaySum[j] += M[bestI][j];
      }

      var bestJ = 0;
      var bestColVal = Infinity;
      for (j = 0; j < n; j++) {
        var vc = colPaySum[j];
        if (vc < bestColVal) {
          bestColVal = vc;
          bestJ = j;
        }
      }
      colCounts[bestJ] += 1;
      for (i = 0; i < m; i++) {
        rowPaySum[i] += M[i][bestJ];
      }
    }

    var rSum = 0;
    var cSum = 0;
    for (i = 0; i < m; i++) rSum += rowCounts[i];
    for (j = 0; j < n; j++) cSum += colCounts[j];

    var rowProbs = rowCounts.map(function (c) { return c / rSum; });
    var colProbs = colCounts.map(function (c) { return c / cSum; });

    var expVal = 0;
    for (i = 0; i < m; i++) {
      for (j = 0; j < n; j++) {
        expVal += rowProbs[i] * M[i][j] * colProbs[j];
      }
    }
    return { rowProbs: rowProbs, colProbs: colProbs, value: expVal };
  }

  function buildExploitProbs(M, playerGuessProbs) {
    var m = M.length;
    var n = M[0].length;
    var expPayoffs = new Array(m);
    var maxPay = -Infinity;
    for (var i = 0; i < m; i++) {
      var s = 0;
      for (var j = 0; j < n; j++) {
        s += M[i][j] * (playerGuessProbs[j] || (1 / n));
      }
      expPayoffs[i] = s;
      if (s > maxPay) maxPay = s;
    }
    // 软最大最优应对，防止单点暴露过于僵硬
    var temp = 2.2;
    var w = new Array(m);
    var wSum = 0;
    for (var k = 0; k < m; k++) {
      w[k] = Math.exp((expPayoffs[k] - maxPay) / temp);
      wSum += w[k];
    }
    return w.map(function (v) { return v / wSum; });
  }

  function sampleFromProbs(items, probs, rng) {
    var r = (typeof rng === 'function' ? rng() : Math.random());
    var acc = 0;
    for (var i = 0; i < items.length; i++) {
      acc += probs[i] || 0;
      if (r <= acc) return items[i];
    }
    return items[items.length - 1];
  }

  function computeEntropyRatio(probs) {
    var n = probs.length;
    if (n <= 1) return 0;
    var h = 0;
    for (var i = 0; i < n; i++) {
      var p = probs[i];
      if (p > 1e-6) h -= p * Math.log(p);
    }
    return h / Math.log(n);
  }

  function chooseCommentary(state, finalProbs, chosenCard, eqSource, rng) {
    var ent = computeEntropyRatio(finalProbs);
    var pHas9 = state.playerHand.indexOf(9) !== -1;
    var pHas0 = state.playerHand.indexOf(0) !== -1;

    if (state.maxCard === 9 && state.round >= 5 && pHas9 && pHas0 && rng() < 0.72) {
      return { key: 'readNineAndSugar', vars: { round: state.round, drink: state.currentDrink } };
    }
    if (ent >= 0.80) {
      return { key: 'coinFlip', vars: { drink: state.currentDrink } };
    }
    if (state.pot >= 10) {
      return { key: 'bigPotReady', vars: { pot: state.pot, drink: state.currentDrink } };
    }
    if (eqSource === 'exact_nash' && rng() < 0.55) {
      return { key: 'exactMood', vars: { drink: state.currentDrink } };
    }
    return null;
  }

  /**
   * 汐每轮完整决策：求均衡 +（可选）读人倾斜 + 采样 + SHA-256 封口
   */
  function chooseXiMove(state, opts) {
    var o = opts || {};
    var rng = typeof o.rng === 'function' ? o.rng : Math.random;
    var difficulty = o.difficulty || state.difficulty || 'serious';
    var M = buildPayoffMatrix(state);
    var m = state.xiHand.length;
    var eqProbs = null;
    var eqSource = 'fictitious_play';
    var eqVal = 0;

    if (state.mode === 'small' && smallTideCache && smallTideCache.table) {
      var sKey = rules.getSmallTideStateKey(state);
      var exact = sKey ? smallTideCache.table[sKey] : null;
      if (Array.isArray(exact) && exact.length === m) {
        eqProbs = exact.slice();
        eqSource = 'exact_nash';
      }
    }

    var fp = solveFictitiousPlay(M, o.iterations || 500);
    if (!eqProbs) {
      eqProbs = fp.rowProbs;
    }
    eqVal = fp.value;

    var finalProbs = eqProbs.slice();
    var readInfo = null;

    if (state.mode !== 'small') {
      if (difficulty === 'gentle') {
        // 浅酌：82% 均衡 + 18% 均匀随性扰动
        var u = 1 / m;
        finalProbs = eqProbs.map(function (p) { return p * 0.82 + u * 0.18; });
      } else if (difficulty === 'serious' || difficulty === 'midnight') {
        if (profileApi) {
          readInfo = profileApi.predictPlayerDistribution(
            state.playerHand,
            state.currentDrink,
            state.pot,
            state.maxCard,
            o.profileStore
          );
          var cap = difficulty === 'midnight' ? 0.50 : 0.30;
          var weight = Math.min(cap, readInfo.dev * (difficulty === 'midnight' ? 0.72 : 0.45));
          if (weight > 0.02 && readInfo.probs.length === state.playerHand.length) {
            var exploit = buildExploitProbs(M, readInfo.probs);
            finalProbs = eqProbs.map(function (p, idx) {
              return p * (1 - weight) + exploit[idx] * weight;
            });
          }
        }
      }
    }

    // 归一化安全保障
    var sumP = 0;
    for (var i = 0; i < finalProbs.length; i++) {
      finalProbs[i] = Math.max(0, finalProbs[i]);
      sumP += finalProbs[i];
    }
    if (sumP <= 0) {
      finalProbs = finalProbs.map(function () { return 1 / m; });
    } else {
      finalProbs = finalProbs.map(function (p) { return p / sumP; });
    }

    var chosenCard = sampleFromProbs(state.xiHand, finalProbs, rng);
    var salt = rules.generateSalt(rng);
    var seal = rules.sealXiMove(state.round, chosenCard, salt);

    var baitTell = null;
    if (
      difficulty === 'midnight' &&
      !o.baitAlreadyUsed &&
      state.round >= 4 &&
      state.round <= 6 &&
      state.pot <= 10 &&
      rng() < 0.45
    ) {
      baitTell = {
        pretendStrong: chosenCard <= 4,
        drink: state.currentDrink
      };
    }

    var comment = chooseCommentary(state, finalProbs, chosenCard, eqSource, rng);

    return {
      card: chosenCard,
      seal: seal,
      probs: finalProbs,
      eqProbs: eqProbs,
      handOrder: state.xiHand.slice(),
      value: eqVal,
      source: eqSource,
      readInfo: readInfo,
      comment: comment,
      baitTell: baitTell
    };
  }

  var api = {
    loadSmallTideTable: loadSmallTideTable,
    setSmallTideTable: setSmallTideTable,
    evaluatePosition: evaluatePosition,
    buildPayoffMatrix: buildPayoffMatrix,
    solveFictitiousPlay: solveFictitiousPlay,
    chooseXiMove: chooseXiMove
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MidnightTideSolver = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
