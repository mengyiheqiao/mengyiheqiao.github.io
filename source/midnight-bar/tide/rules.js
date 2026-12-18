/* ==========================================================================
   《涨潮拍卖》Tide Auction · 纯函数规则引擎 (rules.js)
   - 零 DOM 依赖，同时支持浏览器 UMD 与 Node 单元测试
   - 手牌：小潮 [0..3] 打 3 轮 / 大潮 [0..9] 打 9 轮
   - 含：平局涨潮、方糖 +3、满潮 ×2（全局最多 1 次）、同分比杯数与碰杯平局
   - 含：mulberry32 日期种子随机、SHA-256 承诺封口
   ========================================================================== */
(function (root) {
  'use strict';

  var SHA_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function utf8Bytes(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) {
        bytes.push(c);
      } else if (c < 0x800) {
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        bytes.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function sha256Hex(message) {
    if (root && root.MidnightECardEngine && typeof root.MidnightECardEngine.sha256Hex === 'function') {
      return root.MidnightECardEngine.sha256Hex(message);
    }
    if (typeof require === 'function') {
      try {
        var nodeCrypto = require('node:crypto');
        if (nodeCrypto && typeof nodeCrypto.createHash === 'function') {
          return nodeCrypto.createHash('sha256').update(String(message), 'utf8').digest('hex');
        }
      } catch (e) {}
    }

    var bytes = utf8Bytes(String(message));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);

    var hi = Math.floor(bitLen / 0x100000000);
    var lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    var w = new Array(64);

    for (var offset = 0; offset < bytes.length; offset += 64) {
      var i;
      for (i = 0; i < 16; i++) {
        var j = offset + i * 4;
        w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (i = 16; i < 64; i++) {
        var s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        var s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3];
      var e = H[4], f = H[5], g = H[6], h = H[7];

      for (i = 0; i < 64; i++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e;
        e = (d + temp1) >>> 0;
        d = c; c = b; b = a;
        a = (temp1 + temp2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    var out = '';
    for (var k = 0; k < 8; k++) {
      var hex = H[k].toString(16);
      while (hex.length < 8) hex = '0' + hex;
      out += hex;
    }
    return out;
  }

  function mulberry32(seed) {
    var a = (Number(seed) || 0) >>> 0;
    function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    // Warm up 4 steps so consecutive YYYYMMDD seeds diverge thoroughly
    for (var w = 0; w < 4; w++) next();
    return next;
  }

  function getTodayDateStr(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function dateToSeed(dateStr) {
    var clean = String(dateStr || getTodayDateStr()).replace(/\D/g, '');
    var n = parseInt(clean.slice(0, 8), 10);
    return Number.isFinite(n) && n > 0 ? n : 20261218;
  }

  function shuffleDeck(arr, rng) {
    var out = arr.slice();
    var r = typeof rng === 'function' ? rng : Math.random;
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function cloneState(s) {
    return {
      mode: s.mode,
      difficulty: s.difficulty,
      seed: s.seed,
      dateStr: s.dateStr,
      maxCard: s.maxCard,
      totalRounds: s.totalRounds,
      winThreshold: s.winThreshold,
      menuDeck: s.menuDeck.slice(),
      round: s.round,
      currentDrink: s.currentDrink,
      playerHand: s.playerHand.slice(),
      xiHand: s.xiHand.slice(),
      pot: s.pot,
      potCups: s.potCups,
      discardedPot: s.discardedPot,
      playerScore: s.playerScore,
      xiScore: s.xiScore,
      playerCups: s.playerCups,
      xiCups: s.xiCups,
      playerBonus: s.playerBonus,
      xiBonus: s.xiBonus,
      fullTideTriggered: s.fullTideTriggered,
      history: s.history.slice(),
      phase: s.phase,
      winner: s.winner,
      winReason: s.winReason,
      discardedPlayerCard: s.discardedPlayerCard,
      discardedXiCard: s.discardedXiCard
    };
  }

  function createGame(opts) {
    var o = opts || {};
    var mode = o.mode || 'standard'; // small | standard | daily | research
    var difficulty = o.difficulty || 'serious'; // gentle | serious | midnight
    if (mode === 'small') difficulty = 'exact';
    var maxCard = mode === 'small' ? 3 : 9;
    var dateStr = o.dateStr || getTodayDateStr();
    var seed = mode === 'daily'
      ? dateToSeed(dateStr)
      : (o.seed != null ? (Number(o.seed) >>> 0) : ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0));

    var baseDeck = [];
    var hand = [0];
    for (var i = 1; i <= maxCard; i++) {
      baseDeck.push(i);
      hand.push(i);
    }

    var menuDeck = Array.isArray(o.menuDeck) && o.menuDeck.length === maxCard
      ? o.menuDeck.slice()
      : shuffleDeck(baseDeck, mulberry32(seed));

    var totalMenuScore = (maxCard * (maxCard + 1)) / 2;

    return {
      mode: mode,
      difficulty: difficulty,
      seed: seed,
      dateStr: dateStr,
      maxCard: maxCard,
      totalRounds: maxCard,
      winThreshold: totalMenuScore / 2,
      menuDeck: menuDeck,
      round: 0,
      currentDrink: null,
      playerHand: hand.slice(),
      xiHand: hand.slice(),
      pot: 0,
      potCups: 0,
      discardedPot: 0,
      playerScore: 0,
      xiScore: 0,
      playerCups: 0,
      xiCups: 0,
      playerBonus: 0,
      xiBonus: 0,
      fullTideTriggered: false,
      history: [],
      phase: 'deal', // deal | reveal-menu | commit | reveal | settle | end
      winner: null,
      winReason: null,
      discardedPlayerCard: null,
      discardedXiCard: null
    };
  }

  function revealNextDrink(state) {
    if (state.round >= state.totalRounds) {
      throw new Error('No more rounds remaining');
    }
    var next = cloneState(state);
    next.round = state.round + 1;
    next.currentDrink = next.menuDeck[next.round - 1];
    next.phase = 'commit';
    return next;
  }

  function removeOneCard(hand, card) {
    var idx = hand.indexOf(card);
    if (idx === -1) {
      throw new Error('Card ' + card + ' is not in hand [' + hand.join(',') + ']');
    }
    var out = hand.slice();
    out.splice(idx, 1);
    return out;
  }

  function resolveRound(state, playerCard, xiCard, meta) {
    if (state.currentDrink == null) {
      throw new Error('Cannot resolve round before revealNextDrink()');
    }
    var pCard = Number(playerCard);
    var xCard = Number(xiCard);
    var next = cloneState(state);

    next.playerHand = removeOneCard(state.playerHand, pCard);
    next.xiHand = removeOneCard(state.xiHand, xCard);

    var drink = state.currentDrink;
    var stake = state.pot + drink;
    var stakeCups = state.potCups + 1;
    var pBonusUsed = state.playerBonus || 0;
    var xBonusUsed = state.xiBonus || 0;

    var effP = pCard === 0 ? 0 : (pCard + pBonusUsed);
    var effX = xCard === 0 ? 0 : (xCard + xBonusUsed);

    var outcome = 'tie_surge';
    var pointsAwarded = 0;

    if (pCard === 0 && xCard === 0) {
      // 满潮：双方同轮都出 0 -> 本轮酒单并入积潮后整体 ×2；双方下一轮均 +3
      next.pot = stake * 2;
      next.potCups = stakeCups;
      next.playerBonus = 3;
      next.xiBonus = 3;
      next.fullTideTriggered = true;
      outcome = 'full_tide';
    } else if (pCard === 0) {
      next.xiScore += stake;
      next.xiCups += stakeCups;
      next.pot = 0;
      next.potCups = 0;
      next.playerBonus = 3;
      next.xiBonus = 0;
      outcome = 'xi_win';
      pointsAwarded = stake;
    } else if (xCard === 0) {
      next.playerScore += stake;
      next.playerCups += stakeCups;
      next.pot = 0;
      next.potCups = 0;
      next.playerBonus = 0;
      next.xiBonus = 3;
      outcome = 'player_win';
      pointsAwarded = stake;
    } else {
      next.playerBonus = 0;
      next.xiBonus = 0;
      if (effP > effX) {
        next.playerScore += stake;
        next.playerCups += stakeCups;
        next.pot = 0;
        next.potCups = 0;
        outcome = 'player_win';
        pointsAwarded = stake;
      } else if (effX > effP) {
        next.xiScore += stake;
        next.xiCups += stakeCups;
        next.pot = 0;
        next.potCups = 0;
        outcome = 'xi_win';
        pointsAwarded = stake;
      } else {
        next.pot = stake;
        next.potCups = stakeCups;
        outcome = 'tie_surge';
      }
    }

    var m = meta || {};
    next.history.push({
      round: state.round,
      drink: drink,
      potBefore: state.pot,
      potAfter: next.pot,
      stake: stake,
      playerCard: pCard,
      xiCard: xCard,
      playerBonusUsed: pCard === 0 ? 0 : pBonusUsed,
      xiBonusUsed: xCard === 0 ? 0 : xBonusUsed,
      effPlayer: effP,
      effXi: effX,
      outcome: outcome,
      pointsAwarded: pointsAwarded,
      xiProbs: Array.isArray(m.xiProbs) ? m.xiProbs.slice() : null,
      xiHandSnapshot: Array.isArray(m.xiHandSnapshot) ? m.xiHandSnapshot.slice() : state.xiHand.slice(),
      sealHash: m.sealHash || null,
      sealPayload: m.sealPayload || null,
      sealSalt: m.sealSalt || null
    });

    if (next.round >= next.totalRounds) {
      next.phase = 'end';
      next.discardedPot = next.pot;
      next.pot = 0;
      next.potCups = 0;
      next.discardedPlayerCard = next.playerHand.length ? next.playerHand[0] : null;
      next.discardedXiCard = next.xiHand.length ? next.xiHand[0] : null;

      if (next.playerScore > next.xiScore) {
        next.winner = 'player';
        next.winReason = 'score';
      } else if (next.xiScore > next.playerScore) {
        next.winner = 'xi';
        next.winReason = 'score';
      } else if (next.playerCups > next.xiCups) {
        next.winner = 'player';
        next.winReason = 'cups';
      } else if (next.xiCups > next.playerCups) {
        next.winner = 'xi';
        next.winReason = 'cups';
      } else {
        next.winner = 'draw';
        next.winReason = 'cheers';
      }
    } else {
      next.phase = 'settle';
    }

    return next;
  }

  function handToMask(hand) {
    var m = 0;
    for (var i = 0; i < hand.length; i++) m |= (1 << hand[i]);
    return m;
  }

  function menuToMask(menuArr) {
    var m = 0;
    for (var i = 0; i < menuArr.length; i++) m |= (1 << (menuArr[i] - 1));
    return m;
  }

  function encodeSmallTideKey(xiHand, plHand, remMenu, currentDrink, pot, xiBonus, plBonus) {
    return [
      handToMask(xiHand),
      handToMask(plHand),
      menuToMask(remMenu),
      currentDrink,
      pot,
      xiBonus ? 1 : 0,
      plBonus ? 1 : 0
    ].join('_');
  }

  function getSmallTideStateKey(state) {
    if (!state || state.maxCard !== 3 || state.currentDrink == null) return null;
    var remMenu = state.menuDeck.slice(state.round);
    return encodeSmallTideKey(
      state.xiHand,
      state.playerHand,
      remMenu,
      state.currentDrink,
      state.pot,
      state.xiBonus,
      state.playerBonus
    );
  }

  function getLightingStage(state) {
    if (!state || state.round <= 0) return 'calm';
    if (state.maxCard === 3) {
      if (state.round >= 3) return 'climax';
      if (state.round >= 2 || state.pot >= 3) return 'rising';
      return 'calm';
    }
    var nearLine = (state.winThreshold - state.playerScore <= 6) || (state.winThreshold - state.xiScore <= 6);
    if (state.round >= 7 || nearLine) return 'climax';
    if (state.round >= 4 || state.pot >= 10) return 'rising';
    return 'calm';
  }

  function generateSalt(rng) {
    var chars = '0123456789abcdef';
    var r = typeof rng === 'function' ? rng : Math.random;
    var out = '';
    for (var i = 0; i < 12; i++) {
      out += chars[Math.floor(r() * chars.length)];
    }
    return out;
  }

  function sealXiMove(round, xiCard, salt) {
    var useSalt = salt || generateSalt();
    var payload = 'TIDE|R' + round + '|C' + xiCard + '|S' + useSalt;
    return {
      card: xiCard,
      salt: useSalt,
      payload: payload,
      hash: sha256Hex(payload)
    };
  }

  function formatWaxCrest(hashHex) {
    var h = String(hashHex || '000000').slice(0, 6).toUpperCase();
    return '✦ ' + h.slice(0, 2) + '·' + h.slice(2, 4) + '·' + h.slice(4, 6);
  }

  function formatDailyShare(state, dateStr) {
    var d = String(dateStr || state.dateStr || getTodayDateStr());
    var md = d.length >= 10 ? (d.slice(5, 7) + '/' + d.slice(8, 10)) : d;
    var icons = state.history.map(function (h) {
      if (h.outcome === 'full_tide') return '🧊';
      if (h.outcome === 'player_win') return '🌊';
      if (h.outcome === 'xi_win') return '🍊';
      return '🫧';
    }).join('');
    var fullTag = state.fullTideTriggered ? ' 满潮✓' : '';
    return '零时海吧·涨潮 ' + md + ' ' + icons + ' ' + state.playerScore + ':' + state.xiScore + fullTag;
  }

  var api = {
    sha256Hex: sha256Hex,
    mulberry32: mulberry32,
    getTodayDateStr: getTodayDateStr,
    dateToSeed: dateToSeed,
    shuffleDeck: shuffleDeck,
    createGame: createGame,
    revealNextDrink: revealNextDrink,
    resolveRound: resolveRound,
    encodeSmallTideKey: encodeSmallTideKey,
    getSmallTideStateKey: getSmallTideStateKey,
    getLightingStage: getLightingStage,
    generateSalt: generateSalt,
    sealXiMove: sealXiMove,
    formatWaxCrest: formatWaxCrest,
    formatDailyShare: formatDailyShare
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MidnightTideRules = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
