/* ==========================================================================
   《零时海吧 · 汐的私房牌盒》国王 · 农民 · 乞丐 纯逻辑博弈引擎 v2.0 (ecard-engine.js)
   - E-Card 不对称三克：国王 > 农民 > 乞丐 > 国王（乞丐弑君基础赔率 ×3）
   - 潮汐加压：农民 × 农民平局不空过，赌池倍率自动 +1（×1 -> ×2 -> ×3 -> ×4）
   - 强敌牌手「汐」5 套整轮成体系战术（100% 零作弊、先盖 SHA-256 火漆）：
     1) SNIPE_KING（精准蹲王）：根据跨局+局内分布锁死你最爱出国王的回合，潜伏至该手拍乞丐弑君
     2) DODGE_AMBUSH（错峰避锋）：避开你最爱放乞丐埋伏的回合，用农民反吃你的乞丐并安全偷跑国王
     3) BAIT_TIDE（养浪绝杀）：落后或零时局故意连出农民养高倍率，再高倍重注收割
     4) PRESSURE_BLUFF（筹码压榨）：捕捉你爱弃牌或残筹码，主动拿农民推注吓退你
     5) LEVEL2_COUNTER（二级反制）：被你识破套路或连赢后，预判你“打算改节奏”提前/错位反杀
   - 反乱诈唬识别：一旦你在摊牌中暴露频繁用农民推注，汐立刻收紧弃牌率逢加必跟
   - 像素双宠线人：Claude 诚实胆小 (~74%) / Gemini 戏精起哄 (~46%)
   - 零时潮汐局（23:50–00:10 自动或怀表手动）：起手倍率 ×2 + 汐默认进入认真牌王态
   ========================================================================== */
(function (root) {
  'use strict';

  var CARD_DEFS = {
    king: {
      id: 'king',
      name: '国王',
      en: 'THE SOVEREIGN',
      tier: '王权',
      roman: 'I',
      shortDesc: '压制一切农民，唯惧乞丐弑君',
      artImg: 'assets/card-ecard-king.webp',
      artPos: '50% 48%'
    },
    citizen: {
      id: 'citizen',
      name: '农民',
      en: 'THE MARINER',
      tier: '潮众',
      roman: 'II',
      shortDesc: '稳抓乞丐；撞上农民则潮汐倍率 +1',
      artImg: 'assets/card-ecard-citizen.webp',
      artPos: '50% 48%'
    },
    slave: {
      id: 'slave',
      name: '乞丐',
      en: 'THE OUTCAST',
      tier: '孤注',
      roman: 'III',
      shortDesc: '惧怕农民；精准抓中国王即刻弑君 ×3！',
      artImg: 'assets/card-ecard-slave.webp',
      artPos: '50% 48%'
    }
  };

  var RULE_DECREES = [
    {
      id: 'open_hand',
      name: '《明月照牌》',
      badge: '📜 约法 · 明月照牌',
      shortRule: '双方每轮随机明置 1 张手牌',
      desc: '下半场每轮开局，月光随机照亮双方各 1 张手牌——信息差当场摊开，敢不敢迎着明牌反制？',
      xiQuote: '打到下半场了，藏得太严实没意思。——接下来追加约法《明月照牌》，让月光替我们各翻开一张手牌♪'
    },
    {
      id: 'silent_double',
      name: '《静默加码》',
      badge: '📜 约法 · 静默加码',
      shortRule: '禁止加注与弃牌，起手倍率再 +1',
      desc: '下半场撤掉推注与弃牌退路，但起手潮汐倍率直接额外 +1（常规 ×2 起步、零时局 ×3 起步）！',
      xiQuote: '后两轮不许拿筹码虚张声势，也不许逃跑——倍率直接加一格，纯靠读心硬碰硬。'
    },
    {
      id: 'blood_regicide',
      name: '《血月弑君》',
      badge: '📜 约法 · 血月弑君',
      shortRule: '乞丐弑君赔率暴涨至 ×4，连平 2 手揭露国王去向',
      desc: '下半场乞丐击穿国王赔率升为 ×4！且一旦农民连平两手，桌面将直接揭露国王方手里是否还攥着国王。',
      xiQuote: '嫌 ×3 还不够心跳？后两轮改《血月弑君》——乞丐抓到国王直接 ×4，敢不敢来赌命？'
    },
    {
      id: 'endgame_rebellion',
      name: '《残局下克上》',
      badge: '📜 约法 · 残局下克上',
      shortRule: '第 4~5 手残局，国王不再压制农民而是撞平涨倍率',
      desc: '拖到最后两张手牌（第 4~5 手）时，国王撞上农民将不再胜出，而是撞平并继续抬高潮汐倍率！',
      xiQuote: '总爱把国王捂到最后两张可太赖皮了。下半场改规矩——第 4 手起，国王压不住农民哦♪'
    }
  ];

  /* ------------------------------------------------------------------------
     标准 FIPS 180-4 纯 JS SHA-256（与浏览器 crypto.subtle / Node crypto 比特一致）
     ------------------------------------------------------------------------ */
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
        var next = str.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (next & 0x3ff));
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

  function formatWaxCrest(hashHex) {
    var top = String(hashHex || '000000').slice(0, 6).toUpperCase();
    return '✦ ' + top.slice(0, 2) + '·' + top.slice(2, 4) + '·' + top.slice(4, 6);
  }

  function isRealMidnightWindow(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    return (h === 23 && m >= 50) || (h === 0 && m <= 10);
  }

  function buildTimePeriodLabel(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    var h = d.getHours();
    var period = '深夜';
    if (h >= 5 && h < 11) period = '早晨';
    else if (h >= 11 && h < 14) period = '午后';
    else if (h >= 14 && h < 18) period = '傍晚';
    else if (h >= 18 && h < 23) period = '晚上';
    return days[d.getDay()] + period;
  }

  function makeHandForSide(side, uidCounter) {
    var ace = side === 'king' ? 'king' : 'slave';
    var types = [ace, 'citizen', 'citizen', 'citizen', 'citizen'];
    return types.map(function (t, idx) {
      var def = CARD_DEFS[t];
      return {
        uid: 'ec_' + (uidCounter.n++) + '_' + idx,
        id: def.id,
        name: def.name,
        en: def.en,
        tier: def.tier,
        roman: def.roman,
        shortDesc: def.shortDesc,
        artImg: def.artImg,
        artPos: def.artPos
      };
    });
  }

  function randomSalt(rng) {
    var chars = '0123456789abcdef';
    var s = '';
    for (var i = 0; i < 12; i++) {
      s += chars[Math.floor(rng() * chars.length)];
    }
    return s;
  }

  function pickOne(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function ECardDuelEngine(options) {
    var opts = options || {};
    this.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    this.now = typeof opts.now === 'function' ? opts.now : function () { return Date.now(); };
    this.pastMemory = opts.pastMemory || null;
    this.uidCounter = { n: 1 };
    this.resetState();
  }

  ECardDuelEngine.CARD_DEFS = CARD_DEFS;
  ECardDuelEngine.RULE_DECREES = RULE_DECREES;
  ECardDuelEngine.sha256Hex = sha256Hex;
  ECardDuelEngine.formatWaxCrest = formatWaxCrest;
  ECardDuelEngine.isRealMidnightWindow = isRealMidnightWindow;
  ECardDuelEngine.buildTimePeriodLabel = buildTimePeriodLabel;

  ECardDuelEngine.prototype.resetState = function () {
    this.totalChips = 20;
    this.playerChips = 10;
    this.xiChips = 10;
    this.deathmatch = true; // 无限轮筹码清零生死战：直到一方筹码归 0 才分胜负
    this.round = 0;
    this.turnInRound = 0;
    this.midnightMode = false;
    this.realMidnightWindow = false;
    this.xiSerious = false;
    // IDLE | PICK_CARD | STANDOFF | DRAW_PAUSE | ROUND_OVER | MATCH_OVER
    this.phase = 'IDLE';

    this.playerSide = 'king';
    this.xiSide = 'slave';
    this.playerHand = [];
    this.xiHand = [];
    this.discardCount = 0;
    this.tideMultiplier = 1;
    this.baseStake = 1;
    this.xiRaised = false;
    this.playerRaised = false;

    this.currentSeal = null;
    this.playerPendingCard = null;
    this.claudeCue = null;
    this.geminiCue = null;
    this.xiTell = null;
    this.xiSpeech = '';
    this.xiMood = 'playful';

    this.isMirrorRound = false;
    this.mirrorTargetTurn = null;
    this.mirrorLabel = null;
    this.roundPlan = null; // { id, label, targetAceTurn, bluffTurn, readNote }

    // 第 3 轮「下半场临时约法」（局中改规则）
    this.activeDecree = null;
    this.decreeJustAnnounced = false;
    this.xiExposedCardUid = null;
    this.xiExposedCardId = null;
    this.playerExposedCardUid = null;
    this.playerExposedCardId = null;

    this.stats = {
      playerRaises: 0,
      playerTurns: 0,
      raiseShowdowns: 0,
      bluffShowdowns: 0,
      playerFolds: 0,
      playerRegicides: 0,
      xiFoldedCount: 0,
      playerWinsInMatch: 0,
      playerKingTurns: [],
      playerSlaveTurns: []
    };

    this.auditLog = [];
    this.lastTurnResult = null;
    this.matchWinner = null;
  };

  /* ------------------------------------------------------------------------
     跨局 + 局内 5 回合习惯分布 & 诈唬率侧写
     ------------------------------------------------------------------------ */
  ECardDuelEngine.prototype.getHabitProfile = function (kind) {
    var hist = [0, 0, 0, 0, 0];
    var pm = this.pastMemory || {};
    var savedHist = kind === 'king' ? pm.kingTurnHist : pm.slaveTurnHist;
    if (Array.isArray(savedHist) && savedHist.length === 5) {
      for (var i = 0; i < 5; i++) hist[i] += Math.max(0, Number(savedHist[i]) || 0);
    } else {
      var legacyTurn = kind === 'king' ? pm.lastKingTurn : pm.lastSlaveTurn;
      if (legacyTurn >= 1 && legacyTurn <= 5) hist[legacyTurn - 1] += 1.0;
    }

    var liveList = kind === 'king' ? this.stats.playerKingTurns : this.stats.playerSlaveTurns;
    for (var j = 0; j < liveList.length; j++) {
      var tIdx = Math.max(0, Math.min(4, liveList[j] - 1));
      // 局内最新观察权重更高，让汐当场读懂你！
      hist[tIdx] += 1.8;
    }

    var total = 0;
    var bestIdx = -1;
    var bestVal = 0;
    for (var k = 0; k < 5; k++) {
      total += hist[k];
      if (hist[k] > bestVal) {
        bestVal = hist[k];
        bestIdx = k;
      }
    }

    var concentration = total > 0 ? (bestVal / total) : 0;
    return {
      hist: hist,
      total: total,
      peakTurn: bestIdx >= 0 ? (bestIdx + 1) : null,
      concentration: concentration
    };
  };

  ECardDuelEngine.prototype.getEstimatedBluffRate = function () {
    var pm = this.pastMemory || {};
    var totalSD = (Number(pm.raiseShowdowns) || 0) * 0.6 + this.stats.raiseShowdowns;
    var bluffSD = (Number(pm.bluffShowdowns) || 0) * 0.6 + this.stats.bluffShowdowns;
    var liveRaiseFreq = this.stats.playerTurns >= 2 ? (this.stats.playerRaises / this.stats.playerTurns) : 0;
    if (totalSD >= 1) {
      return Math.max(bluffSD / totalSD, liveRaiseFreq > 0.55 ? 0.62 : 0);
    }
    return liveRaiseFreq > 0.5 ? 0.55 : (Number(pm.lastRaiseRate) || 0.25);
  };

  ECardDuelEngine.prototype.refreshSeriousState = function () {
    this.xiSerious = !!(
      this.midnightMode ||
      this.xiChips <= this.playerChips - 2 ||
      this.stats.playerRegicides > 0 ||
      this.stats.xiFoldedCount > 0 ||
      this.stats.playerWinsInMatch >= 2
    );
  };

  /* ------------------------------------------------------------------------
     每轮开始前制定整轮战术蓝图（5 套鲜明牌手打法，绝非纯随机！）
     ------------------------------------------------------------------------ */
  ECardDuelEngine.prototype.planRoundTactic = function () {
    this.refreshSeriousState();
    var kingHab = this.getHabitProfile('king');
    var slaveHab = this.getHabitProfile('slave');
    var behind = this.xiChips < this.playerChips;
    var leading = this.xiChips >= this.playerChips + 3;

    // 1. 潮汐镜像回合（二刷及以上，第 3/4 轮保留经典“复刻上次的你”彩蛋）
    this.isMirrorRound = false;
    this.mirrorTargetTurn = null;
    this.mirrorLabel = null;
    if (this.pastMemory && (this.round === 3 || this.round === 4)) {
      var rememberedTurn = this.xiSide === 'king'
        ? this.pastMemory.lastKingTurn
        : this.pastMemory.lastSlaveTurn;
      if (rememberedTurn && rememberedTurn >= 1 && rememberedTurn <= 5) {
        this.isMirrorRound = true;
        this.mirrorTargetTurn = Math.min(5, Math.max(1, Number(rememberedTurn)));
        this.mirrorLabel = this.pastMemory.lastMatchLabel || '上次来坐的时候';
        this.roundPlan = {
          id: 'MIRROR_ECHO',
          label: '🪞 潮汐镜像 · 复刻你上次第 ' + this.mirrorTargetTurn + ' 手节奏',
          targetAceTurn: this.mirrorTargetTurn,
          bluffTurn: this.mirrorTargetTurn === 1 ? 2 : 1,
          readNote: '她借用了你「' + this.mirrorLabel + '」时的出牌时机。'
        };
        return;
      }
    }

    // 2. 汐执【乞丐方】：猎杀玩家的国王！
    if (this.xiSide === 'slave') {
      if (kingHab.total >= 0.9 && kingHab.peakTurn != null) {
        // 如果汐认真了且玩家习惯不绝对死板，有 24% 概率走二级反制（预判玩家故意提前/延后 1 手）
        var useLevel2 = this.xiSerious && kingHab.concentration < 0.72 && this.rng() < 0.24;
        if (useLevel2) {
          var shifted = kingHab.peakTurn <= 2 ? (kingHab.peakTurn + 1) : (kingHab.peakTurn - 1);
          this.roundPlan = {
            id: 'LEVEL2_COUNTER',
            label: '🧠 二级反制 · 料你避开第 ' + kingHab.peakTurn + ' 手改打第 ' + shifted + ' 手',
            targetAceTurn: shifted,
            bluffTurn: shifted > 1 ? 1 : 2,
            readNote: '她识破你常在第 ' + kingHab.peakTurn + ' 手拍国王，反向预判你会改道第 ' + shifted + ' 手。'
          };
          return;
        }
        // 核心强敌打法：精准蹲守玩家最爱出国王的那一手！
        this.roundPlan = {
          id: 'SNIPE_KING',
          label: '🎯 精准蹲王 · 锁定你习惯的第 ' + kingHab.peakTurn + ' 手',
          targetAceTurn: kingHab.peakTurn,
          bluffTurn: kingHab.peakTurn >= 3 ? (kingHab.peakTurn - 1) : null,
          readNote: '她摸清了你偏爱在第 ' + kingHab.peakTurn + ' 手拍出国王，故意前几手稳扔农民等你落网。'
        };
        return;
      }

      // 落后或零时局：故意养浪到 ×2~×3 再狙击，一击翻盘！
      if (behind || this.midnightMode) {
        var baitTurn = this.rng() < 0.62 ? 3 : 4;
        this.roundPlan = {
          id: 'BAIT_TIDE',
          label: '🌊 养浪绝杀 · 蓄力至第 ' + baitTurn + ' 手高倍狙击',
          targetAceTurn: baitTurn,
          bluffTurn: 2,
          readNote: '她前两手刻意弃农民抬高潮汐倍率，准备在残局用乞丐一击清场。'
        };
        return;
      }

      // 暂无习惯样本时的三段式牌手节奏（避开机械均一）
      var initSlaveTurn = pickOne([1, 2, 2, 3, 4], this.rng);
      this.roundPlan = {
        id: 'TEMPO_AMBUSH',
        label: '🗡️ 节奏伏击 · 第 ' + initSlaveTurn + ' 手暗伏乞丐',
        targetAceTurn: initSlaveTurn,
        bluffTurn: initSlaveTurn === 1 ? null : 1,
        readNote: '她在探查你执国王时的出手节奏。'
      };
      return;
    }

    // 3. 汐执【国王方】：避开玩家乞丐埋伏，并用农民反杀玩家乞丐！
    if (slaveHab.total >= 0.9 && slaveHab.peakTurn != null) {
      var dangerTurn = slaveHab.peakTurn;
      // 绝不把国王拍在玩家最爱出乞丐的 dangerTurn！挑最优错峰回合：
      // 若玩家爱拖残局（dangerTurn >= 3），第 1 或第 2 手直接闪电偷跑国王；
      // 若玩家爱前两手偷鸡（dangerTurn <= 2），前两手稳放农民去抓他的乞丐，安全后第 3~4 手拍国王！
      var safeTurn;
      if (dangerTurn >= 3) {
        safeTurn = this.rng() < 0.62 ? 1 : 2;
      } else if (dangerTurn === 1) {
        safeTurn = this.rng() < 0.6 ? 2 : 3;
      } else {
        // dangerTurn === 2：第 1 手闪电偷跑，或者第 2 手用农民吃掉乞丐、第 3 手安全拍国王！
        safeTurn = this.rng() < 0.55 ? 3 : 1;
      }
      this.roundPlan = {
        id: 'DODGE_AMBUSH',
        label: '🛡️ 错峰避锋 · 避开你第 ' + dangerTurn + ' 手乞丐，第 ' + safeTurn + ' 手突袭',
        targetAceTurn: safeTurn,
        bluffTurn: dangerTurn,
        readNote: '她算准你爱在第 ' + dangerTurn + ' 手拍乞丐，刻意在那一手留农民反抓，并把国王错开到第 ' + safeTurn + ' 手。'
      };
      return;
    }

    // 玩家胆小爱弃牌或筹码危急：开启德州筹码压榨模式！
    if (this.stats.playerFolds >= 1 || this.playerChips <= 5) {
      var squeezeTurn = this.rng() < 0.55 ? 2 : 3;
      this.roundPlan = {
        id: 'PRESSURE_BLUFF',
        label: '🎭 筹码压榨 · 主动加码演戏逼你弃牌',
        targetAceTurn: squeezeTurn,
        bluffTurn: 1,
        readNote: '她看出你顾忌筹码损失，故意拿农民抢先推注试探你敢不敢硬接。'
      };
      return;
    }

    if (behind || this.midnightMode) {
      var kingBait = this.rng() < 0.6 ? 3 : 2;
      this.roundPlan = {
        id: 'BAIT_TIDE',
        label: '🌊 养浪重压 · 抬高倍率后第 ' + kingBait + ' 手国王压境',
        targetAceTurn: kingBait,
        bluffTurn: 1,
        readNote: '她先垫农民把倍率抬上去，再用国王配合加注收割大底池。'
      };
      return;
    }

    var kingTempo = leading ? pickOne([1, 2, 2, 3], this.rng) : pickOne([1, 2, 3, 4], this.rng);
    this.roundPlan = {
      id: 'KING_TEMPO',
      label: '👑 王权试探 · 第 ' + kingTempo + ' 手亮出国王',
      targetAceTurn: kingTempo,
      bluffTurn: kingTempo > 1 ? 1 : null,
      readNote: '她正在用稳健节奏试探你藏乞丐的习惯。'
    };
  };

  ECardDuelEngine.prototype.startMatch = function (opts) {
    var options = opts || {};
    this.resetState();
    var realMid = options.realMidnight != null ? !!options.realMidnight : isRealMidnightWindow();
    this.realMidnightWindow = realMid;
    this.midnightMode = options.midnightMode != null ? !!options.midnightMode : realMid;
    this.forcedDecreeId = options.forceDecreeId || null;
    if (options.pastMemory !== undefined) {
      this.pastMemory = options.pastMemory;
    }
    this.round = 0;
    return this.startNextRound();
  };

  ECardDuelEngine.prototype.getRegicideMultiplier = function () {
    return (this.activeDecree && this.activeDecree.id === 'blood_regicide') ? 4 : 3;
  };

  ECardDuelEngine.prototype.getExposedInfo = function () {
    if (!this.activeDecree) return null;
    if (this.activeDecree.id === 'open_hand') {
      var xiStillHolding = false;
      for (var i = 0; i < this.xiHand.length; i++) {
        if (this.xiHand[i].uid === this.xiExposedCardUid) { xiStillHolding = true; break; }
      }
      var xiInSeal = !!(this.currentSeal && this.currentSeal.cardObj && this.currentSeal.cardObj.uid === this.xiExposedCardUid);
      return {
        mode: 'open_hand',
        xiExposedCardId: this.xiExposedCardId,
        xiStillInHand: xiStillHolding,
        xiMayBeSealedOrPlayed: !xiStillHolding,
        xiInSealHidden: xiInSeal,
        playerExposedCardUid: this.playerExposedCardUid,
        playerExposedCardId: this.playerExposedCardId
      };
    }
    if (this.activeDecree.id === 'blood_regicide' && this.discardCount >= 2) {
      var kingSideHand = this.xiSide === 'king' ? this.xiHand : this.playerHand;
      var kingStillInHand = false;
      for (var j = 0; j < kingSideHand.length; j++) {
        if (kingSideHand[j].id === 'king') { kingStillInHand = true; break; }
      }
      return {
        mode: 'blood_regicide',
        kingSide: this.xiSide === 'king' ? 'xi' : 'player',
        kingStillInHand: kingStillInHand
      };
    }
    return null;
  };

  ECardDuelEngine.prototype.startNextRound = function () {
    if (this.playerChips <= 0 || this.xiChips <= 0) {
      this.finishMatch();
      return { ok: false, matchOver: true, winner: this.matchWinner };
    }
    this.round += 1;
    this.turnInRound = 0;
    this.discardCount = 0;
    this.tideMultiplier = this.midnightMode ? 2 : 1;
    this.baseStake = 1;
    this.xiRaised = false;
    this.playerRaised = false;
    this.playerPendingCard = null;
    this.lastTurnResult = null;

    this.playerSide = (this.round % 2 === 1) ? 'king' : 'slave';
    this.xiSide = this.playerSide === 'king' ? 'slave' : 'king';
    this.playerHand = makeHandForSide(this.playerSide, this.uidCounter);
    this.xiHand = makeHandForSide(this.xiSide, this.uidCounter);

    // 无限轮生死战：每逢第 3、6、9… 轮刷新一条新的海吧临时约法（尽量不与上一条重复）
    this.decreeJustAnnounced = false;
    this.xiExposedCardUid = null;
    this.xiExposedCardId = null;
    this.playerExposedCardUid = null;
    this.playerExposedCardId = null;

    if (this.round >= 3 && this.round % 3 === 0) {
      var chosenDecree = null;
      if (this.forcedDecreeId) {
        for (var d = 0; d < RULE_DECREES.length; d++) {
          if (RULE_DECREES[d].id === this.forcedDecreeId) { chosenDecree = RULE_DECREES[d]; break; }
        }
      }
      if (!chosenDecree) {
        var prevId = this.activeDecree ? this.activeDecree.id : null;
        var pool = RULE_DECREES.filter(function (dec) { return dec.id !== prevId; });
        chosenDecree = pickOne(pool.length ? pool : RULE_DECREES, this.rng);
      }
      this.activeDecree = chosenDecree;
      this.decreeJustAnnounced = true;
    }

    if (this.activeDecree && this.activeDecree.id === 'silent_double') {
      this.tideMultiplier += 1;
    } else if (this.activeDecree && this.activeDecree.id === 'open_hand') {
      var xExp = pickOne(this.xiHand, this.rng);
      var pExp = pickOne(this.playerHand, this.rng);
      this.xiExposedCardUid = xExp.uid;
      this.xiExposedCardId = xExp.id;
      this.playerExposedCardUid = pExp.uid;
      this.playerExposedCardId = pExp.id;
    }

    this.planRoundTactic();
    // 约法适配：残局下克上时，汐执国王不会计划第 4~5 手出国王；若明月照牌暴露了玩家乞丐/国王，汐适度修正目标回合
    if (this.activeDecree && this.activeDecree.id === 'endgame_rebellion' && this.xiSide === 'king' && this.roundPlan) {
      if (this.roundPlan.targetAceTurn >= 4) {
        this.roundPlan.targetAceTurn = pickOne([1, 2, 3], this.rng);
      }
    }
    return this.beginTurn();
  };

  /* 按整轮战术蓝图执行出牌（100% 在玩家选牌前决定并冻结，绝不偷看！） */
  ECardDuelEngine.prototype.chooseXiCardIndex = function () {
    var aceIdx = -1;
    var citizenIdxs = [];
    for (var i = 0; i < this.xiHand.length; i++) {
      if (this.xiHand[i].id === 'citizen') citizenIdxs.push(i);
      else aceIdx = i;
    }
    if (citizenIdxs.length === 0) return aceIdx >= 0 ? aceIdx : 0;
    if (aceIdx === -1) return citizenIdxs[0];

    var plan = this.roundPlan;
    if (plan && plan.targetAceTurn != null) {
      // 若刚好到达计划的狙击/突袭回合，果断拍出王牌！
      if (this.turnInRound === plan.targetAceTurn) {
        return aceIdx;
      }
      // 尚未到达目标回合，按计划耐心垫农民（仅极低 6% 随机扰动防止完全僵化；镜像和狙击严格执行！）
      if (plan.id === 'MIRROR_ECHO' || plan.id === 'SNIPE_KING' || plan.id === 'DODGE_AMBUSH' || plan.id === 'LEVEL2_COUNTER') {
        if (this.turnInRound < plan.targetAceTurn) return citizenIdxs[0];
        return aceIdx;
      }
      if (this.turnInRound < plan.targetAceTurn) {
        return this.rng() < 0.08 ? aceIdx : citizenIdxs[0];
      }
      return aceIdx;
    }

    return this.xiHand.length <= 2 ? aceIdx : citizenIdxs[0];
  };

  ECardDuelEngine.prototype.buildInformantCues = function (xiCardId) {
    var isAce = xiCardId === 'king' || xiCardId === 'slave';

    // Claude：诚实但胆小（常规 76% 真实；汐认真态时护牌更严降到 70%）
    var claudeAcc = this.xiSerious ? 0.70 : 0.76;
    var claudeSeesDanger = this.rng() < claudeAcc ? isAce : !isAce;
    var claudeCue = claudeSeesDanger
      ? {
          pet: 'claude',
          mood: 'nervous',
          bubble: this.xiSerious
            ? pickOne(['……她气场突然沉下来了，小心！', '（紧紧缩着身子）这手好像很要命……'], this.rng)
            : pickOne(['……唔，她扣的那张有点危险。', '（悄悄往后缩了半步）', '（冒出一颗冷汗）'], this.rng)
        }
      : {
          pet: 'claude',
          mood: 'calm',
          bubble: this.xiSerious
            ? pickOne(['她护牌好紧……看起来像普通农民？', '（努力眯眼）应该只是探路牌吧……'], this.rng)
            : pickOne(['（安稳趴在桌沿打了个小哈欠）', '好像……只是张寻常的牌？', '（眨眨眼，没怎么紧张）'], this.rng)
        };

    // Gemini：戏精起哄（46% 真实 / 54% 故意演戏扰乱判断）
    var geminiShowsDanger = this.rng() < 0.46 ? isAce : !isAce;
    var geminiCue = geminiShowsDanger
      ? {
          pet: 'gemini',
          mood: 'alert',
          bubble: pickOne(['喵！！快上大牌快上大牌！', '（故意炸毛瞪大眼）', '（朝你挤眉弄眼：要出大事咯♪）'], this.rng)
        }
      : {
          pet: 'gemini',
          mood: 'happy',
          bubble: pickOne(['（悠哉晃尾巴）没啥大事吧~', '（眯眼坏笑）你猜我刚看清没？', '（翻了个懒腰）放心放心♪'], this.rng)
        };

    return { claude: claudeCue, gemini: geminiCue };
  };

  ECardDuelEngine.prototype.buildXiTellAndSpeech = function (xiCardId) {
    var isAce = xiCardId === 'king' || xiCardId === 'slave';
    var plan = this.roundPlan || {};

    // 汐认真态或执行筹码压榨时刻意收住破绽（真扑克脸：仅 52% 可读；普通态 66% 可读）
    var tellAcc = (this.xiSerious || plan.id === 'PRESSURE_BLUFF') ? 0.52 : 0.66;
    var showTension = this.rng() < tellAcc ? isAce : !isAce;

    var tell = this.xiSerious
      ? {
          style: showTension ? 'tremble' : 'swift',
          hint: showTension
            ? '她眼神沉静得像深海，只在火漆落定那一瞬指节轻叩了桌面。'
            : '她把呼吸和眼神都收住了，几乎读不出半点松紧。'
        }
      : (showTension
        ? {
            style: 'tremble',
            hint: pickOne(['她落牌前停顿了半秒，指尖轻轻按住了星月火漆。', '暗牌落桌后，火漆边沿微微颤了一下。'], this.rng)
          }
        : {
            style: 'swift',
            hint: pickOne(['她随手把牌滑进绒垫，动作轻快得像在擦酒杯。', '牌背稳稳贴在绒垫上，丝毫看不出波澜。'], this.rng)
          });

    var mood = this.xiSerious ? 'shuffling' : 'playful';
    var speech = '';

    if (this.turnInRound === 1 && this.isMirrorRound) {
      mood = 'playful';
      speech = '这一轮换个玩法——我借用你「' + this.mirrorLabel + '」那套节奏来陪你过招，小心别输给昨天的自己哦♪';
    } else if (this.turnInRound === 1 && plan.id === 'SNIPE_KING') {
      mood = 'shuffling';
      speech = '你前面执国王时的出手习惯我都记在心里了。这轮我拿乞丐——你敢按老习惯出牌试试？';
    } else if (this.turnInRound === 1 && plan.id === 'DODGE_AMBUSH') {
      mood = 'thinking';
      speech = '老想着把乞丐藏在固定那一手可赢不了我。火漆封好了，来吧。';
    } else if (this.turnInRound === 1 && plan.id === 'LEVEL2_COUNTER') {
      mood = 'shuffling';
      speech = '猜到我摸清了你的习惯、准备临时变节奏了吧？……巧了，我也是这么算的。';
    } else if (this.midnightMode && this.turnInRound === 1) {
      mood = 'thinking';
      speech = '零时已过，海面静下来了。这把起手倍率就是 ×2，别手软。';
    } else if (this.tideMultiplier >= 3) {
      mood = 'shuffling';
      speech = '倍率已经滚到 ×' + this.tideMultiplier + ' 了……盯我手指没用了，这次我把呼吸也收住了。';
    } else if (showTension) {
      mood = this.xiSerious ? 'shuffling' : 'thinking';
      speech = pickOne([
        '封蜡盖好了。我只放了一张普通农民探路——你信吗？',
        '别光指望 Claude 和 Gemini，它们俩可没你想的那么靠谱。',
        '这手牌已经封进火漆里了，轮到你落子。'
      ], this.rng);
    } else {
      mood = this.xiSerious ? 'thinking' : 'playful';
      speech = pickOne([
        '火漆落定♪ 顺手出张牌而已，你想这么久干嘛？',
        '桌垫空着呢，挑一张扣上来吧。',
        '海浪涨起来之前，先看看你敢不敢压我一头。'
      ], this.rng);
    }

    return { tell: tell, mood: mood, speech: speech };
  };

  ECardDuelEngine.prototype.beginTurn = function () {
    this.turnInRound += 1;
    this.baseStake = 1;
    this.xiRaised = false;
    this.playerRaised = false;
    this.playerPendingCard = null;
    this.phase = 'PICK_CARD';

    var xiIdx = this.chooseXiCardIndex();
    var xiCard = this.xiHand.splice(xiIdx, 1)[0];
    var salt = randomSalt(this.rng);
    var payload = xiCard.id + '|' + salt + '|R' + this.round + 'T' + this.turnInRound;
    var hash = sha256Hex(payload);
    var waxCrest = formatWaxCrest(hash);
    var sealedAt = this.now();

    var seal = Object.freeze({
      round: this.round,
      turn: this.turnInRound,
      cardId: xiCard.id,
      cardObj: Object.freeze(xiCard),
      salt: salt,
      payload: payload,
      hash: hash,
      waxCrest: waxCrest,
      sealedAt: sealedAt
    });
    this.currentSeal = seal;

    this.auditLog.push({
      round: this.round,
      turn: this.turnInRound,
      waxCrest: waxCrest,
      hash: hash,
      sealedAt: sealedAt,
      revealed: false,
      xiCardId: null,
      salt: null,
      payload: null,
      playerCardId: null,
      revealedAt: null,
      outcome: 'sealed'
    });

    var cues = this.buildInformantCues(xiCard.id);
    this.claudeCue = cues.claude;
    this.geminiCue = cues.gemini;

    var tellInfo = this.buildXiTellAndSpeech(xiCard.id);
    this.xiTell = tellInfo.tell;
    this.xiMood = tellInfo.mood;
    this.xiSpeech = tellInfo.speech;

    return {
      ok: true,
      round: this.round,
      turn: this.turnInRound,
      waxCrest: waxCrest,
      hash: hash,
      xiSerious: this.xiSerious,
      claudeCue: this.claudeCue,
      geminiCue: this.geminiCue,
      xiTell: this.xiTell,
      xiSpeech: this.xiSpeech
    };
  };

  ECardDuelEngine.prototype.canRaiseNow = function () {
    if (this.activeDecree && this.activeDecree.id === 'silent_double') return false;
    if (this.phase !== 'STANDOFF' || this.xiRaised || this.playerRaised) return false;
    return this.playerChips >= 2 && this.xiChips >= 2;
  };

  /* 玩家暗扣一张手牌 -> 进入翻牌前心理对峙（绝不读取 playerPendingCard！） */
  ECardDuelEngine.prototype.playerSetCard = function (cardUid) {
    if (this.phase !== 'PICK_CARD') return { ok: false, reason: 'not_pick_phase' };
    var idx = -1;
    for (var i = 0; i < this.playerHand.length; i++) {
      if (this.playerHand[i].uid === cardUid) { idx = i; break; }
    }
    if (idx === -1) return { ok: false, reason: 'card_not_found' };

    var card = this.playerHand.splice(idx, 1)[0];
    this.playerPendingCard = card;
    this.stats.playerTurns += 1;
    if (card.id === 'king') this.stats.playerKingTurns.push(this.turnInRound);
    if (card.id === 'slave') this.stats.playerSlaveTurns.push(this.turnInRound);

    this.phase = 'STANDOFF';

    // 汐仅凭自己的暗牌、战术蓝图和玩家筹码/弃牌倾向决定是否主动推注施压
    var xiCardId = this.currentSeal.cardId;
    var plan = this.roundPlan || {};
    var raiseForbidden = !!(this.activeDecree && this.activeDecree.id === 'silent_double');
    var xiCanAfford = !raiseForbidden && this.xiChips >= 2 && this.playerChips >= 2;
    var xiRaiseProb = 0;
    if (xiCanAfford) {
      if (xiCardId === 'slave' && (plan.id === 'SNIPE_KING' || plan.id === 'LEVEL2_COUNTER' || plan.id === 'BAIT_TIDE')) {
        xiRaiseProb = 0.56; // 精准蹲王命中窗口，狠推筹码放大收益！
      } else if (xiCardId === 'king' && (plan.id === 'DODGE_AMBUSH' || plan.id === 'BAIT_TIDE')) {
        xiRaiseProb = 0.48; // 错峰安全窗口，国王主动施压！
      } else if (xiCardId === 'citizen' && (plan.bluffTurn === this.turnInRound || plan.id === 'PRESSURE_BLUFF')) {
        xiRaiseProb = (this.stats.playerFolds > 0 || this.playerChips <= 5) ? 0.52 : 0.28;
      } else if (xiCardId !== 'citizen') {
        xiRaiseProb = 0.30;
      } else {
        xiRaiseProb = 0.08;
      }
    }

    if (this.rng() < xiRaiseProb) {
      this.xiRaised = true;
      this.baseStake += 1;
      this.xiMood = 'shuffling';
      this.xiSpeech = (xiCardId === 'citizen')
        ? '慢着——这手我想把底注推高一格。看你眼神在晃，要接招翻牌，还是干脆弃牌保筹码？'
        : '这一手我很有把握。多推 1 枚底注——你敢接招翻牌，还是现在认输止损？';
    } else {
      this.xiSpeech = '牌都扣定了。直接翻开，还是推一枚筹码向我施压？';
    }

    return {
      ok: true,
      xiRaised: this.xiRaised,
      baseStake: this.baseStake,
      tideMultiplier: this.tideMultiplier,
      xiSpeech: this.xiSpeech
    };
  };

  /* 玩家主动推筹码加注 -> 汐结合真实诈唬率模型判定跟注或弃牌（绝不偷看暗牌！） */
  ECardDuelEngine.prototype.playerRaise = function () {
    if (!this.canRaiseNow()) return { ok: false, reason: 'cannot_raise' };
    this.playerRaised = true;
    this.stats.playerRaises += 1;

    var xiCardId = this.currentSeal.cardId;
    var estBluff = this.getEstimatedBluffRate();
    var slaveHab = this.getHabitProfile('slave');

    // 识破乱诈唬玩家：如果玩家高频拿农民推注，汐几乎绝不弃牌，直接逢加必跟反杀！
    var foldProb = 0;
    if (xiCardId === 'slave') {
      foldProb = 0.0; // 孤注一掷的乞丐绝不弃牌！
    } else if (estBluff >= 0.48) {
      foldProb = 0.04; // 看穿你爱诈唬，直接硬跟到底！
    } else if (xiCardId === 'king') {
      // 玩家形象稳健且本手正好撞上玩家惯用的乞丐埋伏回合，汐才会认真考虑避险弃牌
      var hitsPlayerAmbush = slaveHab.total >= 1 && slaveHab.peakTurn === this.turnInRound;
      foldProb = hitsPlayerAmbush ? 0.34 : (this.xiHand.length <= 2 ? 0.24 : 0.12);
    } else if (xiCardId === 'citizen') {
      foldProb = this.tideMultiplier >= 3 ? 0.24 : 0.14;
    }

    if (this.rng() < foldProb) {
      this.stats.xiFoldedCount += 1;
      this.refreshSeriousState();
      var pot = Math.min(this.xiChips, this.baseStake * this.tideMultiplier);
      this.xiChips -= pot;
      this.playerChips += pot;

      var revealedAt = this.now();
      var seal = this.currentSeal;
      this.markAuditRevealed(seal, this.playerPendingCard.id, revealedAt, 'xi_fold');

      var bluffedWithCitizen = this.playerPendingCard.id === 'citizen';
      this.xiMood = 'flustered';
      this.xiSpeech = bluffedWithCitizen
        ? '……啧，这手压力太大我认栽弃牌！……等下，你嘴角压不住了吧？下回我可不会再被你吓退了。'
        : '……算你狠，这手弃牌保命。下一轮开始我要认真算你的套路了。';

      var matchOver = this.checkIfMatchEndedAfterRound();
      this.phase = matchOver ? 'MATCH_OVER' : 'ROUND_OVER';

      this.lastTurnResult = {
        outcome: 'xi_fold',
        winner: 'player',
        regicide: false,
        chipDelta: pot,
        playerCard: this.playerPendingCard,
        xiCard: seal.cardObj,
        seal: seal,
        bluffedWithCitizen: bluffedWithCitizen,
        tacticBadge: this.roundPlan ? this.roundPlan.label : null,
        roundEnded: true,
        matchOver: matchOver,
        matchWinner: this.matchWinner,
        xiSpeech: this.xiSpeech
      };
      return { ok: true, xiFolded: true, result: this.lastTurnResult };
    }

    // 汐硬气跟注！底注 +1 并翻牌
    this.baseStake += 1;
    return this.resolveShowdown({ xiCalledRaise: true, caughtBluffSpam: estBluff >= 0.48 });
  };

  ECardDuelEngine.prototype.playerFold = function () {
    if (this.phase !== 'STANDOFF' || !this.xiRaised) {
      return { ok: false, reason: 'cannot_fold' };
    }
    this.stats.playerFolds += 1;
    var fullPot = (this.baseStake - 1) * this.tideMultiplier;
    var penalty = Math.min(this.playerChips, Math.max(1, Math.ceil(fullPot * 0.5)));
    this.playerChips -= penalty;
    this.xiChips += penalty;

    var revealedAt = this.now();
    var seal = this.currentSeal;
    this.markAuditRevealed(seal, this.playerPendingCard.id, revealedAt, 'player_fold');

    this.xiMood = 'playful';
    this.xiSpeech = seal.cardId === 'citizen'
      ? '哈哈，真被我用一张普通农民吓跑啦？谢谢这 ' + penalty + ' 枚筹码，下回我还敢这么演哦♪'
      : '撤得够快，算你保住一半筹码。不过这局气势归我了。';

    var matchOver = this.checkIfMatchEndedAfterRound();
    this.phase = matchOver ? 'MATCH_OVER' : 'ROUND_OVER';

    this.lastTurnResult = {
      outcome: 'player_fold',
      winner: 'xi',
      regicide: false,
      chipDelta: -penalty,
      playerCard: this.playerPendingCard,
      xiCard: seal.cardObj,
      seal: seal,
      tacticBadge: this.roundPlan ? this.roundPlan.label : null,
      roundEnded: true,
      matchOver: matchOver,
      matchWinner: this.matchWinner,
      xiSpeech: this.xiSpeech
    };
    return { ok: true, result: this.lastTurnResult };
  };

  ECardDuelEngine.prototype.markAuditRevealed = function (seal, playerCardId, revealedAt, outcome) {
    var entry = this.auditLog[this.auditLog.length - 1];
    if (!entry) return;
    entry.revealed = true;
    entry.xiCardId = seal.cardId;
    entry.salt = seal.salt;
    entry.payload = seal.payload;
    entry.playerCardId = playerCardId;
    entry.revealedAt = revealedAt;
    entry.outcome = outcome;
  };

  ECardDuelEngine.prototype.checkIfMatchEndedAfterRound = function () {
    // 筹码清零生死战：仅当一方筹码彻底输光（0 ✦）才结束对局！
    if (this.playerChips <= 0 || this.xiChips <= 0) {
      this.finishMatch();
      return true;
    }
    return false;
  };

  ECardDuelEngine.prototype.finishMatch = function () {
    if (this.playerChips > this.xiChips) this.matchWinner = 'player';
    else if (this.xiChips > this.playerChips) this.matchWinner = 'xi';
    else this.matchWinner = 'draw';
    this.phase = 'MATCH_OVER';
  };

  ECardDuelEngine.prototype.resolveShowdown = function (opts) {
    if (this.phase !== 'STANDOFF' || !this.playerPendingCard || !this.currentSeal) {
      return { ok: false, reason: 'not_standoff' };
    }
    var xiCalledRaise = !!(opts && opts.xiCalledRaise);
    var caughtBluffSpam = !!(opts && opts.caughtBluffSpam);
    var pCard = this.playerPendingCard;
    var seal = this.currentSeal;
    var xCard = seal.cardObj;
    var revealedAt = this.now();

    // 记录真实摊牌诈唬样本（玩家推注时到底扣的是农民还是王牌）
    if (this.playerRaised) {
      this.stats.raiseShowdowns += 1;
      if (pCard.id === 'citizen') this.stats.bluffShowdowns += 1;
    }

    // 情况 1：农民 × 农民，或《残局下克上》第 4~5 手国王撞农民 -> 潮汐加压（倍率 +1）
    var isRebellionDraw = !!(
      this.activeDecree &&
      this.activeDecree.id === 'endgame_rebellion' &&
      this.turnInRound >= 4 &&
      ((pCard.id === 'king' && xCard.id === 'citizen') || (pCard.id === 'citizen' && xCard.id === 'king'))
    );
    if ((pCard.id === 'citizen' && xCard.id === 'citizen') || isRebellionDraw) {
      this.discardCount += 1;
      this.tideMultiplier += 1;
      this.markAuditRevealed(seal, pCard.id, revealedAt, isRebellionDraw ? 'rebellion_draw' : 'draw');

      this.xiMood = this.tideMultiplier >= 3 || this.xiSerious ? 'shuffling' : 'thinking';
      if (isRebellionDraw) {
        this.xiSpeech = '《残局下克上》触发——第 ' + this.turnInRound + ' 手国王压不住农民！平局弃牌，潮汐倍率升到 ×' + this.tideMultiplier + '！';
      } else if (xiCalledRaise && caughtBluffSpam) {
        this.xiSpeech = '我早看出你爱拿农民乱推注了——直接跟死你！潮汐倍率涨到 ×' + this.tideMultiplier + '，下回别再演这套。';
      } else if (xiCalledRaise) {
        this.xiSpeech = '呵，果然是拿农民诈唬——撞平！潮汐倍率涨到 ×' + this.tideMultiplier + '，你这套牌路我记下了。';
      } else {
        this.xiSpeech = '农民撞平，潮汐倍率涨到 ×' + this.tideMultiplier + '。越往后拖，容错越低哦。';
      }

      // 极端情况：若双方手牌已全部耗尽（第 5 手触发下克上撞平），按平局结束本轮
      var outOfCards = this.playerHand.length === 0 || this.xiHand.length === 0;
      var matchOverOnEmpty = outOfCards ? this.checkIfMatchEndedAfterRound() : false;

      this.lastTurnResult = {
        outcome: 'draw',
        rebellionDraw: isRebellionDraw,
        winner: null,
        regicide: false,
        chipDelta: 0,
        playerCard: pCard,
        xiCard: xCard,
        seal: seal,
        xiCalledRaise: xiCalledRaise,
        newMultiplier: this.tideMultiplier,
        roundEnded: outOfCards,
        matchOver: matchOverOnEmpty,
        matchWinner: this.matchWinner,
        xiSpeech: this.xiSpeech
      };

      this.phase = matchOverOnEmpty ? 'MATCH_OVER' : (outOfCards ? 'ROUND_OVER' : 'DRAW_PAUSE');
      return { ok: true, result: this.lastTurnResult };
    }

    // 情况 2：决出本轮胜负
    var winner = null;
    var regicide = false;
    if (pCard.id === 'slave' && xCard.id === 'king') {
      winner = 'player';
      regicide = true;
      this.stats.playerRegicides += 1;
    } else if (pCard.id === 'king' && xCard.id === 'slave') {
      winner = 'xi';
      regicide = true;
    } else if (pCard.id === 'king' && xCard.id === 'citizen') {
      winner = 'player';
    } else if (pCard.id === 'citizen' && xCard.id === 'king') {
      winner = 'xi';
    } else if (pCard.id === 'citizen' && xCard.id === 'slave') {
      winner = 'player';
    } else if (pCard.id === 'slave' && xCard.id === 'citizen') {
      winner = 'xi';
    }

    if (winner === 'player') this.stats.playerWinsInMatch += 1;
    this.refreshSeriousState();

    var regMult = this.getRegicideMultiplier();
    var multFactor = regicide ? regMult : 1;
    var rawPot = this.baseStake * multFactor * this.tideMultiplier;
    var chipDelta = 0;

    if (winner === 'player') {
      var gained = Math.min(this.xiChips, rawPot);
      this.xiChips -= gained;
      this.playerChips += gained;
      chipDelta = gained;
    } else {
      var lost = Math.min(this.playerChips, rawPot);
      this.playerChips -= lost;
      this.xiChips += lost;
      chipDelta = -lost;
    }

    this.markAuditRevealed(
      seal,
      pCard.id,
      revealedAt,
      winner === 'player' ? (regicide ? 'player_regicide' : 'player_win') : (regicide ? 'xi_regicide' : 'xi_win')
    );

    var plan = this.roundPlan || {};
    if (winner === 'player' && regicide) {
      this.xiMood = 'flustered';
      this.xiSpeech = '……！！乞丐直接捅穿了我的国王？！×' + regMult + ' 倍率被你卷走 ' + chipDelta + ' 枚筹码……行，下一轮我要动真格了！';
    } else if (winner === 'xi' && regicide) {
      this.xiMood = 'playful';
      if (plan.id === 'SNIPE_KING' || plan.id === 'LEVEL2_COUNTER') {
        this.xiSpeech = '正中下怀——我早就蹲好你第 ' + this.turnInRound + ' 手拍国王了！弑君 ×' + regMult + '，这 ' + Math.abs(chipDelta) + ' 枚筹码收下咯♪';
      } else {
        this.xiSpeech = '抓到了——你的国王正好撞在我的乞丐刀口上♪ 弑君 ×' + regMult + '，这 ' + Math.abs(chipDelta) + ' 枚筹码归我啦！';
      }
    } else if (winner === 'xi' && xCard.id === 'citizen' && pCard.id === 'slave' && plan.id === 'DODGE_AMBUSH') {
      this.xiMood = 'playful';
      this.xiSpeech = '猜到你会在这手放乞丐偷袭——所以我偏留一张农民等你撞上来♪ ' + Math.abs(chipDelta) + ' 枚筹码归我。';
    } else if (winner === 'player') {
      this.xiMood = 'thinking';
      this.xiSpeech = '这手被你打破了我的算盘，拿去 ' + chipDelta + ' 枚筹码。不过你的出牌习惯我已经记牢了。';
    } else {
      this.xiMood = 'playful';
      this.xiSpeech = xiCalledRaise
        ? '拿农民跟我硬推注的下场就是这样——' + Math.abs(chipDelta) + ' 枚筹码我就当学费收下了♪'
        : '承让啦，按计划拿下 ' + Math.abs(chipDelta) + ' 枚筹码。';
    }

    var matchOver = this.checkIfMatchEndedAfterRound();
    this.phase = matchOver ? 'MATCH_OVER' : 'ROUND_OVER';

    this.lastTurnResult = {
      outcome: winner === 'player' ? 'player_win' : 'xi_win',
      winner: winner,
      regicide: regicide,
      chipDelta: chipDelta,
      rawPot: rawPot,
      playerCard: pCard,
      xiCard: xCard,
      seal: seal,
      xiCalledRaise: xiCalledRaise,
      tacticBadge: plan.label || null,
      tacticNote: plan.readNote || null,
      roundEnded: true,
      matchOver: matchOver,
      matchWinner: this.matchWinner,
      xiSpeech: this.xiSpeech
    };

    return { ok: true, result: this.lastTurnResult };
  };

  ECardDuelEngine.prototype.continueAfterDraw = function () {
    if (this.phase !== 'DRAW_PAUSE') return { ok: false };
    return this.beginTurn();
  };

  ECardDuelEngine.prototype.getMatchSummaryForProfile = function () {
    var kt = this.stats.playerKingTurns;
    var st = this.stats.playerSlaveTurns;
    return {
      winner: this.matchWinner,
      realMidnightWin: this.matchWinner === 'player' && this.realMidnightWindow && this.midnightMode,
      matchLabel: buildTimePeriodLabel(new Date()),
      lastKingTurn: kt.length ? kt[kt.length - 1] : null,
      lastSlaveTurn: st.length ? st[st.length - 1] : null,
      kingTurns: kt.slice(),
      slaveTurns: st.slice(),
      raiseShowdowns: this.stats.raiseShowdowns,
      bluffShowdowns: this.stats.bluffShowdowns,
      raiseRate: this.stats.playerTurns > 0 ? (this.stats.playerRaises / this.stats.playerTurns) : 0
    };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ECardDuelEngine;
  }
  if (root) {
    root.MidnightECardEngine = ECardDuelEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
