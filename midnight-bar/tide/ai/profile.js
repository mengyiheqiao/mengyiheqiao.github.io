/* ==========================================================================
   《涨潮拍卖》玩家行为侧写与持久档案 (tide/ai/profile.js)
   - localStorage key: zeroBar.tide
   - 记录“出牌 / 酒单”比值直方图、战绩统计、每日潮汐完成态与笔记解锁
   ========================================================================== */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'zeroBar.tide';
  var memoryFallback = null;

  function createEmpty() {
    return {
      stats: {
        smallWins: 0,
        smallPlayed: 0,
        bigWins: 0,
        bigLosses: 0,
        draws: 0,
        fullTides: 0,
        totalMatches: 0
      },
      histogram: {
        sugar: 0,
        low: 0,
        match: 0,
        high: 0,
        total: 0,
        byDrink: {}
      },
      dailyDone: {},
      notesUnlocked: []
    };
  }

  function normalize(raw) {
    var d = createEmpty();
    if (!raw || typeof raw !== 'object') return d;
    if (raw.stats && typeof raw.stats === 'object') {
      Object.keys(d.stats).forEach(function (k) {
        if (typeof raw.stats[k] === 'number' && Number.isFinite(raw.stats[k])) {
          d.stats[k] = raw.stats[k];
        }
      });
    }
    if (raw.histogram && typeof raw.histogram === 'object') {
      d.histogram.sugar = Number(raw.histogram.sugar) || 0;
      d.histogram.low = Number(raw.histogram.low) || 0;
      d.histogram.match = Number(raw.histogram.match) || 0;
      d.histogram.high = Number(raw.histogram.high) || 0;
      d.histogram.total = Number(raw.histogram.total) || 0;
      if (raw.histogram.byDrink && typeof raw.histogram.byDrink === 'object') {
        d.histogram.byDrink = raw.histogram.byDrink;
      }
    }
    if (raw.dailyDone && typeof raw.dailyDone === 'object') {
      d.dailyDone = raw.dailyDone;
    }
    if (Array.isArray(raw.notesUnlocked)) {
      d.notesUnlocked = raw.notesUnlocked.slice(0, 32);
    }
    return d;
  }

  function load() {
    try {
      if (root.localStorage) {
        var txt = root.localStorage.getItem(STORAGE_KEY);
        if (txt) return normalize(JSON.parse(txt));
      }
    } catch (e) {}
    return memoryFallback ? normalize(memoryFallback) : createEmpty();
  }

  function save(data) {
    var norm = normalize(data);
    memoryFallback = norm;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
      }
    } catch (e) {}
    return norm;
  }

  function reset() {
    var empty = createEmpty();
    memoryFallback = empty;
    try {
      if (root.localStorage) {
        root.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {}
    return empty;
  }

  function classifyMove(card, drink) {
    if (Number(card) === 0) return 'sugar';
    var ratio = Number(card) / Math.max(1, Number(drink) || 1);
    if (ratio < 0.78) return 'low';
    if (ratio <= 1.22) return 'match';
    return 'high';
  }

  function recordMove(card, drink, maxCard) {
    if (Number(maxCard) === 3) return load(); // 小潮教学局不混入大潮习惯统计
    var store = load();
    var bucket = classifyMove(card, drink);
    store.histogram[bucket] = (store.histogram[bucket] || 0) + 1;
    store.histogram.total = (store.histogram.total || 0) + 1;

    var dk = String(drink);
    var entry = store.histogram.byDrink[dk] || { count: 0, sum: 0 };
    entry.count += 1;
    entry.sum += Number(card);
    store.histogram.byDrink[dk] = entry;
    return save(store);
  }

  function unlockNote(store, id) {
    if (store.notesUnlocked.indexOf(id) === -1) {
      store.notesUnlocked.push(id);
    }
  }

  function recordMatchEnd(state, shareText) {
    if (!state) return load();
    var store = load();
    store.stats.totalMatches += 1;
    if (state.fullTideTriggered) store.stats.fullTides += 1;

    if (state.mode === 'small') {
      store.stats.smallPlayed += 1;
      if (state.winner === 'player') {
        store.stats.smallWins += 1;
        unlockNote(store, 'small_grad');
      }
    } else {
      if (state.winner === 'player') {
        store.stats.bigWins += 1;
        unlockNote(store, 'first_win');
      } else if (state.winner === 'xi') {
        store.stats.bigLosses += 1;
      } else {
        store.stats.draws += 1;
      }
      if (state.mode === 'research') {
        unlockNote(store, 'researcher');
      }
      if (state.mode === 'daily' && state.dateStr) {
        store.dailyDone[state.dateStr] = {
          winner: state.winner,
          playerScore: state.playerScore,
          xiScore: state.xiScore,
          fullTide: !!state.fullTideTriggered,
          shareText: shareText || ''
        };
        unlockNote(store, 'daily_first');
      }
    }
    if (state.fullTideTriggered) unlockNote(store, 'first_full_tide');
    return save(store);
  }

  /**
   * 根据玩家历史“出牌 / 酒单”直方图估计手牌出招分布与偏离均衡度 dev ∈ [0, 1]
   */
  function predictPlayerDistribution(plHand, drink, pot, maxCard, customStore) {
    var hand = Array.isArray(plHand) ? plHand : [];
    var n = hand.length;
    if (n === 0) return { probs: [], dev: 0, dominantBucket: 'match' };

    var store = customStore ? normalize(customStore) : load();
    var hist = store.histogram || {};
    var total = hist.total || 0;

    // 基准先验（接近理性出牌分布）
    var prior = { sugar: 0.11, low: 0.25, match: 0.36, high: 0.28 };
    var alpha = 6;
    var emp = {
      sugar: ((hist.sugar || 0) + prior.sugar * alpha) / (total + alpha),
      low: ((hist.low || 0) + prior.low * alpha) / (total + alpha),
      match: ((hist.match || 0) + prior.match * alpha) / (total + alpha),
      high: ((hist.high || 0) + prior.high * alpha) / (total + alpha)
    };

    // 计算 L1 偏离度，且样本数 < 8 时温和缩放
    var l1 = Math.abs(emp.sugar - prior.sugar) +
      Math.abs(emp.low - prior.low) +
      Math.abs(emp.match - prior.match) +
      Math.abs(emp.high - prior.high);
    var sampleFactor = Math.min(1, total / 8);
    var dev = Math.min(1, (l1 / 0.85) * sampleFactor);

    var dominantBucket = 'match';
    var domScore = -1;
    ['sugar', 'low', 'match', 'high'].forEach(function (k) {
      var ratioLift = emp[k] / prior[k];
      if (ratioLift > domScore) {
        domScore = ratioLift;
        dominantBucket = k;
      }
    });

    // 桶内权重加权（越靠近目标酒单点数 + 积潮折算越受偏爱）
    var effectiveDrink = Number(drink) + Math.min(3, (Number(pot) || 0) * 0.22);
    var weights = new Array(n);
    var wSum = 0;
    for (var i = 0; i < n; i++) {
      var c = hand[i];
      var b = classifyMove(c, drink);
      var w = emp[b];
      if (c > 0) {
        var dist = Math.abs(c - effectiveDrink);
        w *= Math.exp(-dist * 0.14);
      } else {
        // 小酒单或不剩几轮时出糖降权
        w *= (Number(drink) <= 3 ? 1.25 : 0.65);
      }
      weights[i] = Math.max(0.001, w);
      wSum += weights[i];
    }

    var probs = weights.map(function (w) { return w / wSum; });
    return {
      probs: probs,
      dev: dev,
      dominantBucket: dominantBucket,
      totalSamples: total
    };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    createEmpty: createEmpty,
    load: load,
    save: save,
    reset: reset,
    recordMove: recordMove,
    recordMatchEnd: recordMatchEnd,
    predictPlayerDistribution: predictPlayerDistribution
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MidnightTideProfile = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
