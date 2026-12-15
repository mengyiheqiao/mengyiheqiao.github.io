/* ==========================================================================
   《零时海吧》v5.0 纯逻辑博弈引擎（Zero-DOM State Machine）
   核心融合：
   1. 弹丸论破「无休止讨论 · 言弹反驳」（Nonstop Debate / Call Bluff）
   2. 博弈论「敌意三门问题」（Adversarial Monty Hall Gambit）
   3. 博弈论「囚徒困境 × 胆小鬼博弈」暗扣对撞（Prisoner's Dilemma × Chicken）
   4. 完全体·汐「二级读心自适应 AI」（Level-2 Profiling）+ 4张王牌 + 玩家「虚晃一枪」
   ========================================================================== */
(function (root) {
  'use strict';

  var DATA = root && root.MIDNIGHT_BAR_DATA
    ? root.MIDNIGHT_BAR_DATA
    : (typeof require !== 'undefined' ? require('./story-data.js') : null);

  function pickRandom(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function MidnightDuelEngine(options) {
    options = options || {};
    this.data = options.data || DATA;
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.guestMaxTipsy = 150;
    this.xiMaxTipsy = 180;
    this.maxTipsy = 150;
    this.nextCardUid = 1;
    this.resetState();
  }

  MidnightDuelEngine.prototype.resetState = function () {
    this.round = 1;
    this.seriousMode = false;
    // IDLE | PREVIEW_MENU | CARD_AND_PICK | DOUBLE_PICK_SECOND | MONTY_HALL | STANCE_CLASH | ROUND_END | MATCH_OVER
    this.phase = 'IDLE';

    this.guest = {
      tipsy: 0,
      hand: [],
      shells: 2,
      buff: null,
      buffUsed: false,
      cardsPlayedThisTurn: []
    };

    this.xi = {
      tipsy: 0,
      knownSlot: null,
      knownAbv: null,
      sawGuestSpikeSlots: {},
      feintedSlots: {},
      usedBartenderTrickThisRound: false,
      hand: []
    };

    // 二级读心玩家画像：实时记录玩家打法习惯，驱动完全体·汐自适应反制
    this.profile = {
      montyTrials: 0,
      montySwitches: 0,
      clashTrials: 0,
      guestPushes: 0,
      debateShots: 0,
      debateHits: 0,
      trustedWhisperCount: 0,
      doubtedWhisperCount: 0,
      lastHoveredSlot: null
    };

    this.cups = [];
    this.whisper = null;
    this.debate = null;
    this.xiAction = null;
    this.courtesyActive = false;
    this.xiLockedSlot = null;
    this.doublePickFirstSlot = null;
    this.montyState = null;
    this.clashState = null;
    this.pendingResolution = null;
    this.lastOutcome = null;
    this.matchResult = null;
  };

  MidnightDuelEngine.prototype.startMatch = function (opts) {
    opts = opts || {};
    this.resetState();
    this.seriousMode = !!opts.seriousMode;
    // 常规局：玩家 150° / 汐 180°；完全体认真局：玩家 140° / 汐 220°
    this.guestMaxTipsy = this.seriousMode ? 140 : 150;
    this.xiMaxTipsy = this.seriousMode ? 220 : 180;
    this.maxTipsy = this.guestMaxTipsy;

    var buff = opts.welcomeBuff || null;
    var resolvedBuff = buff;
    if (buff === 'random') {
      resolvedBuff = pickRandom(['gentleBuffer', 'trueNote', 'extraShell'], this.rng);
    }

    this.guest.buff = resolvedBuff;
    this.guest.shells = (resolvedBuff === 'extraShell' ? 3 : 2) + (opts.bonusShells || 0);
    this.dealInitialHand();
    this.refillXiHand(this.seriousMode ? 3 : 2);
    this.setupRoundMenu();

    return {
      resolvedBuff: resolvedBuff,
      seriousMode: this.seriousMode,
      shells: this.guest.shells,
      hand: clone(this.guest.hand),
      xiHand: this.getXiHandSnapshot(),
      cups: this.getPublicMenuSnapshot()
    };
  };

  MidnightDuelEngine.prototype.createCardInstance = function (cardId) {
    var def = this.data.cards[cardId];
    return {
      uid: 'c_' + (this.nextCardUid++),
      id: def.id,
      name: def.name,
      tier: def.tier,
      minTipsy: def.minTipsy,
      targetMode: def.targetMode,
      summary: def.summary,
      detail: def.detail,
      upgradeAt: def.upgradeAt,
      upgradeHint: def.upgradeHint || null,
      artImg: def.artImg || null,
      artPos: def.artPos || '50% 50%'
    };
  };

  MidnightDuelEngine.prototype.dealInitialHand = function () {
    // 起手必带【闻香】+ 1 张博弈战术牌
    var second = pickRandom(['water', 'feint', 'swap', 'spike'], this.rng);
    this.guest.hand = [
      this.createCardInstance('aroma'),
      this.createCardInstance(second)
    ];
  };

  MidnightDuelEngine.prototype.drawCardsForNextRound = function () {
    var maxHand = 4;
    var countToDraw = this.guest.hand.length === 0 ? 2 : 1;
    var allIds = Object.keys(this.data.cards);

    for (var i = 0; i < countToDraw; i++) {
      if (this.guest.hand.length >= maxHand) break;
      var owned = {};
      this.guest.hand.forEach(function (c) { owned[c.id] = (owned[c.id] || 0) + 1; });

      var candidates = allIds.filter(function (id) { return (owned[id] || 0) < 2; });
      if (candidates.length === 0) candidates = allIds;

      var weighted = [];
      for (var j = 0; j < candidates.length; j++) {
        var cid = candidates[j];
        weighted.push(cid);
        if (this.guest.tipsy >= 70 && (cid === 'courtesy' || cid === 'doubleToast')) {
          weighted.push(cid);
        } else if (this.guest.tipsy >= 20 && cid === 'feint') {
          weighted.push(cid);
        } else if (this.guest.tipsy < 35 && (cid === 'aroma' || cid === 'water')) {
          weighted.push(cid);
        }
      }
      this.guest.hand.push(this.createCardInstance(pickRandom(weighted, this.rng)));
    }
  };

  MidnightDuelEngine.prototype.refillXiHand = function (targetCount) {
    var desired = typeof targetCount === 'number' ? targetCount : (this.seriousMode ? 3 : 2);
    var pool = [
      { id: 'xi_swap', name: '挪正移杯', desc: '当面调换两只试饮盅的位置' },
      { id: 'xi_spike', name: '暗添陈酿', desc: '为指定酒盅追加 ×1.5 烈度' }
    ];
    if (this.seriousMode || this.round >= 3) {
      pool.push({ id: 'xi_mist', name: '迷雾盖香', desc: '擦除明牌标记并悄悄搅动位置' });
    }
    if (this.seriousMode) {
      pool.push({ id: 'xi_seal', name: '眼神封杯', desc: '直接锁走你最盯防的那只杯子' });
    }

    while (this.xi.hand.length < desired) {
      var pick = pickRandom(pool, this.rng);
      if (this.xi.hand.length >= 1 && this.xi.hand[this.xi.hand.length - 1].id === pick.id && this.rng() < 0.65) {
        pick = pickRandom(pool, this.rng);
      }
      this.xi.hand.push({
        uid: 'xc_' + (this.nextCardUid++),
        id: pick.id,
        name: pick.name,
        desc: pick.desc
      });
    }
  };

  MidnightDuelEngine.prototype.getXiHandSnapshot = function () {
    return this.xi.hand.map(function (c, idx) {
      return { uid: c.uid, index: idx, revealed: false };
    });
  };

  MidnightDuelEngine.prototype.noteGuestHover = function (slotIndex) {
    if (typeof slotIndex === 'number' && slotIndex >= 0 && slotIndex <= 2) {
      this.profile.lastHoveredSlot = slotIndex;
    }
  };

  MidnightDuelEngine.prototype.isClimax = function () {
    return (this.guest.tipsy / this.guestMaxTipsy) >= 0.68 || (this.xi.tipsy / this.xiMaxTipsy) >= 0.68;
  };

  MidnightDuelEngine.prototype.getTierPoolsForRound = function (roundNum) {
    var cat = this.data.drinkPoolCatalog;
    var lightIdx = roundNum <= 1 ? [0, 1] : (roundNum === 2 ? [1, 2] : [2, 3]);
    var medIdx = roundNum <= 1 ? [0, 1, 2] : (roundNum === 2 ? [1, 2, 3] : [2, 3, 4]);
    var heavyIdx = roundNum <= 1 ? [0, 1] : (roundNum === 2 ? [1, 2] : (roundNum === 3 ? [2, 3] : [3, 4]));
    return [
      cat.light[pickRandom(lightIdx, this.rng)],
      cat.medium[pickRandom(medIdx, this.rng)],
      cat.heavy[pickRandom(heavyIdx, this.rng)]
    ];
  };

  MidnightDuelEngine.prototype.setupRoundMenu = function (avoidSignature) {
    var chosen = null;
    for (var attempt = 0; attempt < 6; attempt++) {
      var candidate = this.getTierPoolsForRound(this.round);
      var sig = candidate.map(function (d) { return d.name + d.abv; }).join('|');
      if (!avoidSignature || sig !== avoidSignature) {
        chosen = candidate;
        break;
      }
      chosen = candidate;
    }

    this.cups = chosen.map(function (drink, idx) {
      var boost = (this.seriousMode && idx > 0) ? 4 : 0;
      return {
        id: 'cup_' + this.round + '_' + idx,
        name: drink.name,
        baseAbv: drink.abv + boost,
        multiplier: 1,
        color: drink.color,
        inspected: false,
        notMaxTag: false,
        xiSpiked: false,
        guestSpiked: false,
        feintTagged: false
      };
    }, this);

    this.phase = 'PREVIEW_MENU';
    this.courtesyActive = false;
    this.xiLockedSlot = null;
    this.doublePickFirstSlot = null;
    this.guest.cardsPlayedThisTurn = [];
    this.xi.knownSlot = null;
    this.xi.knownAbv = null;
    this.xi.sawGuestSpikeSlots = {};
    this.xi.feintedSlots = {};
    this.xi.usedBartenderTrickThisRound = false;
    this.whisper = null;
    this.debate = null;
    this.xiAction = null;
    this.montyState = null;
    this.clashState = null;
    this.pendingResolution = null;
  };

  MidnightDuelEngine.prototype.getPublicMenuSnapshot = function () {
    return this.cups.map(function (c) {
      return { id: c.id, name: c.name, abv: c.baseAbv, color: c.color };
    });
  };

  MidnightDuelEngine.prototype.rerollMenu = function () {
    if (this.phase !== 'PREVIEW_MENU') return { ok: false, reason: '只能在洗杯前换酒单。' };
    if (this.guest.shells <= 0) return { ok: false, reason: '海螺币已经用完了。' };
    var sig = this.cups.map(function (c) { return c.name + c.baseAbv; }).join('|');
    this.guest.shells -= 1;
    this.setupRoundMenu(sig);
    return { ok: true, shells: this.guest.shells, menu: this.getPublicMenuSnapshot() };
  };

  MidnightDuelEngine.prototype.getCupEffectiveAbv = function (cup) {
    return Math.round(cup.baseAbv * cup.multiplier);
  };

  MidnightDuelEngine.prototype.getXiStage = function () {
    var ratio = this.xi.tipsy / this.xiMaxTipsy;
    if (ratio >= 0.68) return 'tipsy';
    if (ratio >= 0.34) return 'teasing';
    return 'calm';
  };

  /* ------------------------------------------------------------------------
     洗杯 + 生成耳语 + 生成弹丸「无休止讨论」弱点语录 + 汐出牌
     ------------------------------------------------------------------------ */
  MidnightDuelEngine.prototype.shuffleAndBeginTurn = function () {
    if (this.phase !== 'PREVIEW_MENU') return { ok: false, reason: '当前阶段不可洗杯。' };

    var swapPairs = [];
    for (var i = this.cups.length - 1; i > 0; i--) {
      var j = Math.floor(this.rng() * (i + 1));
      if (i !== j) {
        var tmp = this.cups[i];
        this.cups[i] = this.cups[j];
        this.cups[j] = tmp;
        swapPairs.push([i, j]);
      }
    }
    if (swapPairs.length === 0) {
      var t = this.cups[0];
      this.cups[0] = this.cups[2];
      this.cups[2] = t;
      swapPairs.push([0, 2]);
    }

    var knownSlot = Math.floor(this.rng() * 3);
    this.xi.knownSlot = knownSlot;
    this.xi.knownAbv = this.getCupEffectiveAbv(this.cups[knownSlot]);

    this.whisper = this.generateWhisper(knownSlot);

    // 汐翻开 1 张暗置手牌出招
    this.xiAction = null;
    var trickChance = this.seriousMode ? 0.92 : 0.64;
    var canPlay = this.xi.hand.length > 0 && ((this.round >= 2 && this.xi.tipsy >= 12) || this.seriousMode);
    if (canPlay && this.rng() < trickChance) {
      this.xiAction = this.performXiBartenderMove();
    }

    // 构造本轮弹丸「无休止讨论」飘字弱点数据
    this.debate = this.buildDebatePayload();
    this.phase = 'CARD_AND_PICK';

    return {
      ok: true,
      swapPairs: swapPairs,
      whisper: clone(this.whisper),
      debate: clone(this.debate),
      xiAction: this.xiAction ? clone(this.xiAction) : null,
      xiHand: this.getXiHandSnapshot(),
      cups: this.getTableCupViews()
    };
  };

  MidnightDuelEngine.prototype.generateWhisper = function (slot) {
    var abvList = this.cups.map(function (c) { return c.baseAbv; });
    var minAbv = Math.min.apply(null, abvList);
    var targetAbv = this.cups[slot].baseAbv;
    var actuallyMild = targetAbv === minAbv || targetAbv <= 18;

    var guaranteedTruth = this.round === 1 && this.guest.buff === 'trueNote';

    // 二级读心 AI：根据玩家是否爱质疑/信她动态调整真假概率！
    var truthProb = this.seriousMode ? 0.48 : 0.62;
    if (this.profile.debateShots >= 2) {
      // 玩家非常爱开枪质疑 → 汐故意多说真话诱骗玩家开枪弹回！
      truthProb = this.seriousMode ? 0.68 : 0.64;
    } else if (this.profile.trustedWhisperCount >= 2) {
      // 玩家盲目信任 → 汐提高撒谎率设陷阱！
      truthProb = 0.34;
    } else if ((this.xi.tipsy / this.xiMaxTipsy) >= 0.72) {
      truthProb = this.seriousMode ? 0.62 : 0.78;
    }

    var isTruth = guaranteedTruth ? true : (this.rng() < truthProb);
    var claimType = isTruth
      ? (actuallyMild ? 'mild' : 'strong')
      : (actuallyMild ? 'strong' : 'mild');

    var poolKey = isTruth
      ? (claimType === 'mild' ? 'honestMild' : 'honestStrong')
      : (claimType === 'mild' ? 'bluffMild' : 'bluffStrong');

    var template = pickRandom(this.data.duelLines.whispers[poolKey], this.rng);
    var text = template.replace('{slot}', String(slot + 1));
    if (guaranteedTruth) {
      text = this.data.duelLines.whispers.trueNotePrefix + ' ' + text;
    }

    return {
      slot: slot,
      effectiveSlot: slot,
      claimType: claimType,
      isTruth: isTruth,
      guaranteedTruth: guaranteedTruth,
      text: text
    };
  };

  MidnightDuelEngine.prototype.buildDebatePayload = function () {
    var w = this.whisper;
    if (!w) return null;
    var sNum = w.effectiveSlot + 1;
    var heavyCup = this.cups.reduce(function (a, b) { return a.baseAbv > b.baseAbv ? a : b; });
    var weakText = w.claimType === 'mild'
      ? ('第 ' + sNum + ' 号杯绝对安全')
      : ('第 ' + sNum + ' 号杯是今晚最烈那杯');

    var leadNoise = this.seriousMode
      ? ('盯紧桌上的《' + heavyCup.name + '》(' + heavyCup.baseAbv + '°)')
      : '刚洗完杯，气味还没散开';
    var tailNoise = this.isClimax()
      ? '这一杯下去，胜负就定了'
      : '不信的话，你可以当场拆穿我';

    return {
      resolved: false,
      targetSlot: w.effectiveSlot,
      isLie: !w.isTruth,
      guaranteedTruth: w.guaranteedTruth,
      leadText: leadNoise,
      weakText: weakText,
      tailText: tailNoise,
      bulletLabel: '言弹 · 拆穿第 ' + sNum + ' 号杯证言'
    };
  };

  /* ------------------------------------------------------------------------
     机制 ①：弹丸「无休止讨论 · 言弹反驳」（射中假话 BREAK / 误射真话反伤）
     ------------------------------------------------------------------------ */
  MidnightDuelEngine.prototype.fireDebateBullet = function () {
    if (this.phase !== 'CARD_AND_PICK' || !this.debate || this.debate.resolved) {
      return { ok: false, reason: '当前无法发射言弹反驳。' };
    }
    this.debate.resolved = true;
    this.profile.debateShots += 1;

    var slot = this.debate.targetSlot;
    var isLie = this.debate.isLie;
    var cup = this.cups[slot];
    cup.inspected = true; // 无论成败，当场拍案翻开验证该杯真伪！

    if (isLie) {
      this.profile.debateHits += 1;
      var shock = 20;
      this.xi.tipsy += shock;
      var winner = this.xi.tipsy >= this.xiMaxTipsy ? 'guest' : null;
      if (winner) {
        this.phase = 'MATCH_OVER';
        this.matchResult = {
          winner: 'guest',
          overkill: this.xi.tipsy >= this.xiMaxTipsy + 18,
          seriousWin: this.seriousMode,
          roundsPlayed: this.round,
          guestTipsy: this.guest.tipsy,
          xiTipsy: this.xi.tipsy
        };
      }
      return {
        ok: true,
        hitLie: true,
        slot: slot,
        revealedName: cup.name,
        revealedAbv: this.getCupEffectiveAbv(cup),
        xiPenalty: shock,
        guestPenalty: 0,
        xiTipsy: this.xi.tipsy,
        guestTipsy: this.guest.tipsy,
        matchOver: !!winner,
        matchResult: this.matchResult ? clone(this.matchResult) : null,
        line: pickRandom(this.data.duelLines.debate.breakLines, this.rng)
      };
    }

    // 误击真话 → 弹回反伤 + 汐额外补抽 1 张反制牌！
    var backlash = 16;
    this.guest.tipsy += backlash;
    this.refillXiHand(Math.min(3, this.xi.hand.length + 1));
    var lossWinner = this.guest.tipsy >= this.guestMaxTipsy ? 'xi' : null;
    if (lossWinner) {
      this.phase = 'MATCH_OVER';
      this.matchResult = {
        winner: 'xi',
        overkill: false,
        seriousWin: false,
        roundsPlayed: this.round,
        guestTipsy: this.guest.tipsy,
        xiTipsy: this.xi.tipsy
      };
    }
    return {
      ok: true,
      hitLie: false,
      slot: slot,
      revealedName: cup.name,
      revealedAbv: this.getCupEffectiveAbv(cup),
      xiPenalty: 0,
      guestPenalty: backlash,
      xiTipsy: this.xi.tipsy,
      guestTipsy: this.guest.tipsy,
      matchOver: !!lossWinner,
      matchResult: this.matchResult ? clone(this.matchResult) : null,
      line: pickRandom(this.data.duelLines.debate.counterLines, this.rng)
    };
  };

  /* ------------------------------------------------------------------------
     汐的 4 张真实反制牌（含完全体专属：迷雾盖香 & 眼神封杯）
     ------------------------------------------------------------------------ */
  MidnightDuelEngine.prototype.performXiBartenderMove = function () {
    this.xi.usedBartenderTrickThisRound = true;
    var cardIdx = -1;
    // 优先根据局势智能挑牌
    for (var i = 0; i < this.xi.hand.length; i++) {
      var cid = this.xi.hand[i].id;
      if (cid === 'xi_seal' && this.seriousMode && this.xiLockedSlot === null && this.rng() < 0.55) {
        cardIdx = i;
        break;
      }
      if (cid === 'xi_mist' && this.cups.some(function (c) { return c.inspected; })) {
        cardIdx = i;
        break;
      }
    }
    if (cardIdx < 0 && this.xi.hand.length > 0) {
      // 跳过无明牌时的 xi_mist
      var playable = [];
      for (var j = 0; j < this.xi.hand.length; j++) {
        if (this.xi.hand[j].id !== 'xi_mist') playable.push(j);
      }
      cardIdx = playable.length > 0 ? pickRandom(playable, this.rng) : 0;
    }

    var playedCard = cardIdx >= 0
      ? this.xi.hand.splice(cardIdx, 1)[0]
      : { uid: 'xc_auto', id: 'xi_swap', name: '挪正移杯', desc: '' };

    if (playedCard.id === 'xi_seal' && this.xiLockedSlot === null) {
      // 眼神封杯：直接锁走玩家上轮最盯防的杯子（或最轻的安全杯！）
      var sealSlot = (this.profile.lastHoveredSlot !== null) ? this.profile.lastHoveredSlot : 0;
      if (this.xi.knownSlot !== null && this.xi.knownAbv <= 18) sealSlot = this.xi.knownSlot;
      this.xiLockedSlot = sealSlot;
      this.courtesyActive = true;
      var sealLine = pickRandom(this.data.duelLines.xiMoves.xiSeal, this.rng)
        .replace('{slot}', String(sealSlot + 1));
      return {
        type: 'xi_seal',
        cardUid: playedCard.uid,
        cardName: playedCard.name,
        slot: sealSlot,
        line: sealLine
      };
    }

    if (playedCard.id === 'xi_mist') {
      // 迷雾盖香：抹除明牌标记并互换两杯
      for (var m = 0; m < this.cups.length; m++) {
        this.cups[m].inspected = false;
        this.cups[m].notMaxTag = false;
      }
      var mA = 0, mB = 2;
      var mTmp = this.cups[mA];
      this.cups[mA] = this.cups[mB];
      this.cups[mB] = mTmp;
      if (this.xi.knownSlot === mA) this.xi.knownSlot = mB;
      else if (this.xi.knownSlot === mB) this.xi.knownSlot = mA;
      if (this.whisper) {
        if (this.whisper.effectiveSlot === mA) this.whisper.effectiveSlot = mB;
        else if (this.whisper.effectiveSlot === mB) this.whisper.effectiveSlot = mA;
      }
      return {
        type: 'xi_mist',
        cardUid: playedCard.uid,
        cardName: playedCard.name,
        slotA: mA,
        slotB: mB,
        line: pickRandom(this.data.duelLines.xiMoves.xiMist, this.rng)
      };
    }

    if (playedCard.id === 'xi_swap') {
      var slotA = Math.floor(this.rng() * 3);
      var slotB = (slotA + 1 + Math.floor(this.rng() * 2)) % 3;
      var tmp = this.cups[slotA];
      this.cups[slotA] = this.cups[slotB];
      this.cups[slotB] = tmp;

      if (this.xi.knownSlot === slotA) this.xi.knownSlot = slotB;
      else if (this.xi.knownSlot === slotB) this.xi.knownSlot = slotA;
      if (this.whisper) {
        if (this.whisper.effectiveSlot === slotA) this.whisper.effectiveSlot = slotB;
        else if (this.whisper.effectiveSlot === slotB) this.whisper.effectiveSlot = slotA;
      }

      var line = pickRandom(this.data.duelLines.xiMoves.xiSwap, this.rng)
        .replace('{a}', String(slotA + 1))
        .replace('{b}', String(slotB + 1));
      return {
        type: 'xi_swap',
        cardUid: playedCard.uid,
        cardName: playedCard.name,
        slotA: slotA,
        slotB: slotB,
        line: line
      };
    }

    var targetSlot = Math.floor(this.rng() * 3);
    this.cups[targetSlot].multiplier = clamp(Number((this.cups[targetSlot].multiplier * 1.5).toFixed(2)), 1, 4);
    this.cups[targetSlot].xiSpiked = true;
    if (this.xi.knownSlot === targetSlot) {
      this.xi.knownAbv = this.getCupEffectiveAbv(this.cups[targetSlot]);
    }
    var spikeLine = pickRandom(this.data.duelLines.xiMoves.xiSpike, this.rng)
      .replace('{slot}', String(targetSlot + 1));
    return {
      type: 'xi_spike',
      cardUid: playedCard.uid,
      cardName: playedCard.name,
      slot: targetSlot,
      multiplier: this.cups[targetSlot].multiplier,
      line: spikeLine
    };
  };

  /* 完全体 8 秒读秒归零：汐抢先锁走 1 杯安全杯！ */
  MidnightDuelEngine.prototype.forceXiTimeoutLock = function (preferredSlot) {
    if (this.phase !== 'CARD_AND_PICK') return { ok: false };
    if (this.xiLockedSlot !== null) return { ok: false };

    var pickSlot = (typeof preferredSlot === 'number' && preferredSlot >= 0 && preferredSlot <= 2)
      ? preferredSlot
      : this.chooseXiSlot([0, 1, 2]);
    this.xiLockedSlot = pickSlot;
    this.courtesyActive = true;
    return {
      ok: true,
      lockedSlot: pickSlot,
      line: '读秒结束了——犹豫太久，第 ' + (pickSlot + 1) + ' 号杯我先拿走了。挑剩下两杯吧。'
    };
  };

  MidnightDuelEngine.prototype.getTableCupViews = function () {
    var showAll = this.phase === 'ROUND_END' || this.phase === 'MATCH_OVER';
    var self = this;
    return this.cups.map(function (c, idx) {
      var eff = self.getCupEffectiveAbv(c);
      var montyOpened = self.montyState && self.montyState.revealedSlot === idx;
      var visible = c.inspected || showAll || montyOpened;
      return {
        slot: idx,
        id: c.id,
        inspected: visible,
        revealedName: visible ? c.name : null,
        revealedAbv: visible ? eff : null,
        baseAbv: showAll ? c.baseAbv : null,
        multiplier: c.multiplier,
        notMaxTag: c.notMaxTag,
        xiSpiked: c.xiSpiked,
        guestSpiked: c.guestSpiked,
        feintTagged: c.feintTagged,
        color: visible ? c.color : '#8da2be',
        xiLocked: self.xiLockedSlot === idx,
        doublePickedFirst: self.doublePickFirstSlot === idx
      };
    });
  };

  MidnightDuelEngine.prototype.canPlayCard = function (cardUid) {
    if (this.phase !== 'CARD_AND_PICK') return { ok: false, reason: '当前阶段不能出牌。' };
    var card = null;
    for (var i = 0; i < this.guest.hand.length; i++) {
      if (this.guest.hand[i].uid === cardUid) { card = this.guest.hand[i]; break; }
    }
    if (!card) return { ok: false, reason: '手牌中找不到这张牌。' };
    if (this.guest.tipsy < card.minTipsy) {
      return { ok: false, reason: '需要微醺 ≥ ' + card.minTipsy + '° 才能打出【' + card.name + '】。' };
    }
    if (this.guest.cardsPlayedThisTurn.indexOf('water') !== -1) {
      return { ok: false, reason: '喝过温水缓神后，需直接选杯。' };
    }
    if (card.id === 'water' && this.guest.cardsPlayedThisTurn.length > 0) {
      return { ok: false, reason: '【温水缓神】必须作为本回合第一张牌。' };
    }
    if (card.id === 'courtesy' && this.courtesyActive) {
      return { ok: false, reason: '汐已经锁定了 1 只杯子。' };
    }
    if (card.id === 'doubleToast' && this.courtesyActive) {
      return { ok: false, reason: '汐已锁定杯子，无法发动【替你干了】。' };
    }
    return { ok: true, card: card };
  };

  MidnightDuelEngine.prototype.playCard = function (cardUid, target) {
    var check = this.canPlayCard(cardUid);
    if (!check.ok) return check;
    var card = check.card;
    target = target || {};

    if (card.id === 'aroma' || card.id === 'spike' || card.id === 'feint') {
      if (typeof target.slot !== 'number' || target.slot < 0 || target.slot > 2) {
        return { ok: false, reason: '请选择目标酒盅。' };
      }
      if (this.xiLockedSlot === target.slot) {
        return { ok: false, reason: '那只酒盅已经被汐拿在手里了。' };
      }
    } else if (card.id === 'swap') {
      if (
        typeof target.slotA !== 'number' || typeof target.slotB !== 'number' ||
        target.slotA === target.slotB || target.slotA < 0 || target.slotA > 2 || target.slotB < 0 || target.slotB > 2
      ) {
        return { ok: false, reason: '请选择两只不同的酒盅交换位置。' };
      }
      if (this.xiLockedSlot === target.slotA || this.xiLockedSlot === target.slotB) {
        return { ok: false, reason: '汐已经锁定的酒盅不能移动。' };
      }
    }

    this.guest.hand = this.guest.hand.filter(function (c) { return c.uid !== cardUid; });
    this.guest.cardsPlayedThisTurn.push(card.id);

    var reactionLine = this.data.duelLines.guestActions[card.id] || '';
    var result = { ok: true, cardId: card.id, cardName: card.name, reactionLine: reactionLine };

    if (card.id === 'aroma') {
      var s = target.slot;
      this.cups[s].inspected = true;
      result.revealedSlot = s;
      result.revealedAbv = this.getCupEffectiveAbv(this.cups[s]);
      result.revealedName = this.cups[s].name;

      if (this.guest.tipsy >= 65) {
        var maxAbv = Math.max.apply(null, this.cups.map(this.getCupEffectiveAbv.bind(this)));
        var cands = [0, 1, 2].filter(function (idx) {
          return idx !== s && !this.cups[idx].inspected && this.getCupEffectiveAbv(this.cups[idx]) < maxAbv;
        }, this);
        if (cands.length > 0) {
          var tagged = pickRandom(cands, this.rng);
          this.cups[tagged].notMaxTag = true;
          result.notMaxSlot = tagged;
        }
      }
    } else if (card.id === 'feint') {
      // 【虚晃一枪】：故意制造假危险信号欺骗汐的 AI 避开该杯！
      var fSlot = target.slot;
      this.cups[fSlot].feintTagged = true;
      this.xi.feintedSlots[fSlot] = true;
      result.feintedSlot = fSlot;
    } else if (card.id === 'water') {
      var prev = this.guest.tipsy;
      this.guest.tipsy = Math.max(0, this.guest.tipsy - 22);
      result.tipsyDelta = this.guest.tipsy - prev;
    } else if (card.id === 'swap') {
      var a = target.slotA, b = target.slotB;
      var tmp = this.cups[a];
      this.cups[a] = this.cups[b];
      this.cups[b] = tmp;

      if (this.xi.knownSlot === a) this.xi.knownSlot = b;
      else if (this.xi.knownSlot === b) this.xi.knownSlot = a;
      if (this.whisper) {
        if (this.whisper.effectiveSlot === a) this.whisper.effectiveSlot = b;
        else if (this.whisper.effectiveSlot === b) this.whisper.effectiveSlot = a;
      }
      if (this.debate) {
        if (this.debate.targetSlot === a) this.debate.targetSlot = b;
        else if (this.debate.targetSlot === b) this.debate.targetSlot = a;
      }

      var spA = !!this.xi.sawGuestSpikeSlots[a], spB = !!this.xi.sawGuestSpikeSlots[b];
      delete this.xi.sawGuestSpikeSlots[a];
      delete this.xi.sawGuestSpikeSlots[b];
      if (spA && this.rng() < 0.3) this.xi.sawGuestSpikeSlots[b] = true;
      if (spB && this.rng() < 0.3) this.xi.sawGuestSpikeSlots[a] = true;
      result.swapSlots = [a, b];
    } else if (card.id === 'spike') {
      var tSlot = target.slot;
      this.cups[tSlot].multiplier = clamp(this.cups[tSlot].multiplier * 2, 1, 4);
      this.cups[tSlot].guestSpiked = true;
      this.xi.sawGuestSpikeSlots[tSlot] = true;
      if (this.xi.knownSlot === tSlot) this.xi.knownAbv = this.getCupEffectiveAbv(this.cups[tSlot]);
      result.spikedSlot = tSlot;
      result.newMultiplier = this.cups[tSlot].multiplier;
    } else if (card.id === 'courtesy') {
      this.courtesyActive = true;
      var xiChoice = this.chooseXiSlot([0, 1, 2]);
      this.xiLockedSlot = xiChoice;
      result.xiLockedSlot = xiChoice;
    } else if (card.id === 'doubleToast') {
      this.phase = 'DOUBLE_PICK_SECOND';
      this.doublePickFirstSlot = null;
      result.awaitingDoublePick = true;
    }

    return result;
  };

  MidnightDuelEngine.prototype.chooseXiSlot = function (availableSlots) {
    var safe = [];
    var risky = [];
    for (var i = 0; i < availableSlots.length; i++) {
      var s = availableSlots[i];
      var looksDangerous = false;
      if (this.xi.knownSlot === s && this.xi.tipsy + this.xi.knownAbv >= this.xiMaxTipsy) looksDangerous = true;
      if (this.xi.sawGuestSpikeSlots[s] && this.rng() < (this.seriousMode ? 0.94 : 0.85)) looksDangerous = true;
      // 玩家的【虚晃一枪】成功骗过汐，让她主动躲开该杯！
      if (this.xi.feintedSlots[s] && this.rng() < (this.seriousMode ? 0.72 : 0.88)) looksDangerous = true;
      if (this.xi.knownSlot === s && this.xi.knownAbv >= 32 && this.rng() < 0.72) looksDangerous = true;

      if (looksDangerous) risky.push(s);
      else safe.push(s);
    }
    if (safe.length > 0) return pickRandom(safe, this.rng);
    return pickRandom(availableSlots, this.rng);
  };

  /* ------------------------------------------------------------------------
     机制 ②：敌意三门问题（Adversarial Monty Hall）
     ------------------------------------------------------------------------ */
  MidnightDuelEngine.prototype.shouldTriggerMontyHall = function (pickedSlot) {
    if (this.courtesyActive || this.xiLockedSlot !== null) return false;
    var uninspected = 0;
    for (var i = 0; i < 3; i++) {
      if (!this.cups[i].inspected) uninspected++;
    }
    if (uninspected < 2) return false;
    var prob = this.seriousMode ? 0.76 : (this.round >= 2 ? 0.56 : 0.35);
    return this.rng() < prob;
  };

  MidnightDuelEngine.prototype.beginMontyHall = function (pickedSlot) {
    var others = [0, 1, 2].filter(function (idx) { return idx !== pickedSlot; });
    var c0 = this.getCupEffectiveAbv(this.cups[others[0]]);
    var c1 = this.getCupEffectiveAbv(this.cups[others[1]]);
    var pickedAbv = this.getCupEffectiveAbv(this.cups[pickedSlot]);

    // 敌意三门自适应：如果玩家此前经常“盲目换杯”，且此刻玩家本来抓中了轻杯，汐故意掀开另一轻/中杯诱他换进烈酒！
    var switchTendency = this.profile.montyTrials >= 1
      ? (this.profile.montySwitches / this.profile.montyTrials)
      : 0.5;
    var revealSlot;
    if (switchTendency >= 0.55 && pickedAbv <= 20) {
      // 保留烈酒在另一只暗杯里，掀开较轻的那只！
      revealSlot = c0 < c1 ? others[0] : others[1];
    } else if (c0 !== c1 && this.rng() < 0.7) {
      // 默认掀开两杯中偏温和的一只（经典三门悬念）
      revealSlot = c0 < c1 ? others[0] : others[1];
    } else {
      revealSlot = pickRandom(others, this.rng);
    }

    var remainingSlot = others[0] === revealSlot ? others[1] : others[0];
    this.cups[revealSlot].inspected = true;

    var patternNote = null;
    if (this.profile.montyTrials >= 1 && switchTendency >= 0.7) {
      patternNote = '上次你遇上换杯立刻改选了——这次还换吗？';
    } else if (this.profile.montyTrials >= 1 && switchTendency <= 0.3) {
      patternNote = '你上次死守着原杯没动。……这次也这么有把握？';
    }

    this.montyState = {
      pickedSlot: pickedSlot,
      revealedSlot: revealSlot,
      remainingSlot: remainingSlot,
      revealedName: this.cups[revealSlot].name,
      revealedAbv: this.getCupEffectiveAbv(this.cups[revealSlot]),
      revealedColor: this.cups[revealSlot].color,
      patternNote: patternNote
    };
    this.phase = 'MONTY_HALL';

    return {
      ok: true,
      step: 'monty_hall',
      monty: clone(this.montyState),
      cups: this.getTableCupViews()
    };
  };

  MidnightDuelEngine.prototype.resolveMontyHall = function (doSwitch) {
    if (this.phase !== 'MONTY_HALL' || !this.montyState) {
      return { ok: false, reason: '当前不在三门抉择阶段。' };
    }
    this.profile.montyTrials += 1;
    if (doSwitch) this.profile.montySwitches += 1;

    var finalGuestSlot = doSwitch ? this.montyState.remainingSlot : this.montyState.pickedSlot;
    var xiSlot = doSwitch ? this.montyState.pickedSlot : this.montyState.remainingSlot;
    this.montyState = null;

    return this.proceedToClashOrResolve([finalGuestSlot], xiSlot, false);
  };

  /* ------------------------------------------------------------------------
     机制 ③：囚徒困境 × 胆小鬼博弈「暗扣对撞」（STANCE_CLASH）
     ------------------------------------------------------------------------ */
  MidnightDuelEngine.prototype.shouldTriggerStanceClash = function () {
    return this.seriousMode || this.round >= 2 || Math.max(this.guest.tipsy, this.xi.tipsy) >= 35;
  };

  MidnightDuelEngine.prototype.chooseXiStance = function () {
    var pushRate = this.profile.clashTrials >= 1
      ? (this.profile.guestPushes / this.profile.clashTrials)
      : 0.35;

    // 博弈论混合策略：
    // - 玩家总爱保守稳饮 → 汐果断【逼酒】背刺收割！
    // - 汐自身濒危 (>=78°) 且玩家很激进 → 汐可能搏命胆小鬼对撞，或谨慎稳饮
    var xiPushProb = this.seriousMode ? 0.56 : 0.42;
    if (this.profile.clashTrials >= 1 && pushRate <= 0.35) xiPushProb += 0.22;
    if ((this.guest.tipsy / this.guestMaxTipsy) >= 0.55 && (this.xi.tipsy / this.xiMaxTipsy) < 0.68) xiPushProb += 0.16;
    if ((this.xi.tipsy / this.xiMaxTipsy) >= 0.74 && pushRate >= 0.65) xiPushProb -= 0.18;

    return this.rng() < clamp(xiPushProb, 0.2, 0.85) ? 'push' : 'steady';
  };

  MidnightDuelEngine.prototype.proceedToClashOrResolve = function (guestSlots, xiSlot, isDoubleToast) {
    // 统计玩家信任/怀疑倾向供二级读心 AI 使用
    if (this.whisper) {
      var pickedWhisper = guestSlots.indexOf(this.whisper.effectiveSlot) !== -1;
      if ((this.whisper.claimType === 'mild' && pickedWhisper) || (this.whisper.claimType === 'strong' && !pickedWhisper)) {
        this.profile.trustedWhisperCount += 1;
      } else {
        this.profile.doubtedWhisperCount += 1;
      }
    }

    if (this.shouldTriggerStanceClash()) {
      var xiStance = this.chooseXiStance();
      var clashHint = null;
      if (this.profile.clashTrials >= 1 && (this.profile.guestPushes / this.profile.clashTrials) <= 0.3) {
        clashHint = '你前几轮暗扣都选了稳饮——这么怕对撞？';
      } else if (this.profile.clashTrials >= 1 && (this.profile.guestPushes / this.profile.clashTrials) >= 0.7) {
        clashHint = '每次都敢跟我硬拼到底，胆子倒是不小。';
      }

      this.pendingResolution = { guestSlots: guestSlots, xiSlot: xiSlot, isDoubleToast: isDoubleToast };
      this.clashState = {
        xiSecretStance: xiStance,
        peeked: false,
        peekTell: null,
        patternNote: clashHint
      };
      this.phase = 'STANCE_CLASH';
      return {
        ok: true,
        step: 'stance_clash',
        clash: {
          shells: this.guest.shells,
          patternNote: clashHint,
          guestSlots: guestSlots,
          xiSlot: xiSlot
        },
        cups: this.getTableCupViews()
      };
    }

    return this.resolveDrinks(guestSlots, xiSlot, isDoubleToast, null);
  };

  MidnightDuelEngine.prototype.peekXiStance = function () {
    if (this.phase !== 'STANCE_CLASH' || !this.clashState) return { ok: false, reason: '不在暗扣阶段。' };
    if (this.clashState.peeked) return { ok: false, reason: '本轮已经观察过了。' };
    if (this.guest.shells <= 0) return { ok: false, reason: '海螺币不足。' };

    this.guest.shells -= 1;
    this.clashState.peeked = true;
    var accurate = this.rng() < 0.88;
    var readAs = accurate ? this.clashState.xiSecretStance : (this.clashState.xiSecretStance === 'push' ? 'steady' : 'push');
    var tell = readAs === 'push'
      ? '（她指尖轻敲杯沿、重心微微前倾——大概率暗扣了【逼酒硬拼】！）'
      : '（她垂眼摩挲着杯垫边缘、气息放松——大概率暗扣了【稳饮收手】。）';
    this.clashState.peekTell = tell;
    return { ok: true, shells: this.guest.shells, readAs: readAs, tell: tell };
  };

  MidnightDuelEngine.prototype.resolveStanceClash = function (guestStance) {
    if (this.phase !== 'STANCE_CLASH' || !this.clashState || !this.pendingResolution) {
      return { ok: false, reason: '当前不在暗扣对撞阶段。' };
    }
    var gStance = guestStance === 'push' ? 'push' : 'steady';
    var xStance = this.clashState.xiSecretStance;

    this.profile.clashTrials += 1;
    if (gStance === 'push') this.profile.guestPushes += 1;

    var guestMult = 1;
    var xiMult = 1;
    var clashType = 'peace'; // peace | guest_ambush | xi_backstab | chicken_crash
    if (gStance === 'push' && xStance === 'steady') {
      xiMult = 1.8;
      clashType = 'guest_ambush';
    } else if (gStance === 'steady' && xStance === 'push') {
      guestMult = 1.8;
      clashType = 'xi_backstab';
    } else if (gStance === 'push' && xStance === 'push') {
      guestMult = 2.0;
      xiMult = 2.0;
      clashType = 'chicken_crash';
    }

    var p = this.pendingResolution;
    this.pendingResolution = null;
    this.clashState = null;

    return this.resolveDrinks(p.guestSlots, p.xiSlot, p.isDoubleToast, {
      guestStance: gStance,
      xiStance: xStance,
      guestMult: guestMult,
      xiMult: xiMult,
      clashType: clashType
    });
  };

  /* ------------------------------------------------------------------------
     选杯入口
     ------------------------------------------------------------------------ */
  MidnightDuelEngine.prototype.selectCup = function (slotIndex) {
    if (typeof slotIndex !== 'number' || slotIndex < 0 || slotIndex > 2) {
      return { ok: false, reason: '无效的酒盅编号。' };
    }

    if (this.phase === 'DOUBLE_PICK_SECOND') {
      if (this.doublePickFirstSlot === null) {
        this.doublePickFirstSlot = slotIndex;
        return { ok: true, step: 'first_selected', firstSlot: slotIndex };
      }
      if (slotIndex === this.doublePickFirstSlot) {
        return { ok: false, reason: '请选择另一只还没选过的酒盅。' };
      }
      var guestSlots = [this.doublePickFirstSlot, slotIndex];
      var xiSlot = [0, 1, 2].filter(function (idx) { return guestSlots.indexOf(idx) === -1; })[0];
      return this.proceedToClashOrResolve(guestSlots, xiSlot, true);
    }

    if (this.phase !== 'CARD_AND_PICK') return { ok: false, reason: '当前不是选杯阶段。' };
    if (this.courtesyActive && slotIndex === this.xiLockedSlot) {
      return { ok: false, reason: '这只酒盅已经被汐拿走了，请挑另外两杯。' };
    }

    // 落杯瞬间可能触发「敌意三门问题」拦截！
    if (this.shouldTriggerMontyHall(slotIndex)) {
      return this.beginMontyHall(slotIndex);
    }

    var xiFinalSlot = this.courtesyActive
      ? this.xiLockedSlot
      : this.chooseXiSlot([0, 1, 2].filter(function (idx) { return idx !== slotIndex; }));

    return this.proceedToClashOrResolve([slotIndex], xiFinalSlot, false);
  };

  MidnightDuelEngine.prototype.resolveDrinks = function (guestSlots, xiSlot, isDoubleToast, clashInfo) {
    var rawGuestAbv = 0;
    for (var i = 0; i < guestSlots.length; i++) {
      rawGuestAbv += this.getCupEffectiveAbv(this.cups[guestSlots[i]]);
    }
    var baseGuest = isDoubleToast ? Math.round(rawGuestAbv * 0.7) : rawGuestAbv;
    var baseXi = this.getCupEffectiveAbv(this.cups[xiSlot]);

    var guestDelta = clashInfo ? Math.round(baseGuest * clashInfo.guestMult) : baseGuest;
    var xiDelta = clashInfo ? Math.round(baseXi * clashInfo.xiMult) : baseXi;

    var buffTriggered = false;
    if (this.guest.buff === 'gentleBuffer' && !this.guest.buffUsed && guestDelta >= 25) {
      guestDelta = Math.max(0, guestDelta - 8);
      this.guest.buffUsed = true;
      buffTriggered = true;
    }

    this.guest.tipsy += guestDelta;
    this.xi.tipsy += xiDelta;

    var unchosenSlots = [0, 1, 2].filter(function (idx) {
      return guestSlots.indexOf(idx) === -1 && idx !== xiSlot;
    });

    var guestOver = this.guest.tipsy >= this.guestMaxTipsy;
    var xiOver = this.xi.tipsy >= this.xiMaxTipsy;
    var winner = null;
    var suddenDeath = false;

    if (guestOver && xiOver) {
      var xiOverflow = this.xi.tipsy / this.xiMaxTipsy;
      var guestOverflow = this.guest.tipsy / this.guestMaxTipsy;
      if (xiOverflow > guestOverflow + 0.005) winner = 'guest';
      else if (guestOverflow > xiOverflow + 0.005) winner = 'xi';
      else {
        suddenDeath = true;
        this.guest.tipsy = Math.round(this.guestMaxTipsy * 0.85);
        this.xi.tipsy = Math.round(this.xiMaxTipsy * 0.85);
      }
    } else if (xiOver) {
      winner = 'guest';
    } else if (guestOver) {
      winner = 'xi';
    }

    var reactionLine = '';
    var whisperSlot = this.whisper ? this.whisper.effectiveSlot : -1;
    if (suddenDeath) {
      reactionLine = this.data.duelLines.suddenDeath;
    } else if (clashInfo && clashInfo.clashType === 'chicken_crash') {
      reactionLine = this.data.duelLines.clash.chickenCrash;
    } else if (clashInfo && clashInfo.clashType === 'guest_ambush') {
      reactionLine = this.data.duelLines.clash.guestAmbush;
    } else if (clashInfo && clashInfo.clashType === 'xi_backstab') {
      reactionLine = this.data.duelLines.clash.xiBackstab;
    } else if (this.whisper && !this.whisper.isTruth && guestSlots.indexOf(whisperSlot) !== -1) {
      reactionLine = this.data.duelLines.roundReveal.bluffCaught;
    } else if (xiDelta >= 32) {
      reactionLine = this.data.duelLines.roundReveal.xiTookHeavy;
    } else if (guestDelta >= 32) {
      reactionLine = this.data.duelLines.roundReveal.guestTookHeavy;
    } else if (this.whisper && this.whisper.isTruth && guestSlots.indexOf(whisperSlot) !== -1) {
      reactionLine = this.data.duelLines.roundReveal.honestProven;
    } else {
      reactionLine = this.data.duelLines.roundReveal.peacefulRound;
    }

    if (winner) {
      this.phase = 'MATCH_OVER';
      this.matchResult = {
        winner: winner,
        overkill: winner === 'guest' && this.xi.tipsy >= this.xiMaxTipsy + 18,
        seriousWin: winner === 'guest' && this.seriousMode,
        roundsPlayed: this.round,
        guestTipsy: this.guest.tipsy,
        xiTipsy: this.xi.tipsy
      };
    } else {
      this.phase = 'ROUND_END';
    }

    this.lastOutcome = {
      ok: true,
      step: 'resolved',
      round: this.round,
      guestSlots: guestSlots,
      xiSlot: xiSlot,
      unchosenSlots: unchosenSlots,
      isDoubleToast: isDoubleToast,
      clashInfo: clashInfo ? clone(clashInfo) : null,
      guestDelta: guestDelta,
      xiDelta: xiDelta,
      buffTriggered: buffTriggered,
      guestTipsy: this.guest.tipsy,
      xiTipsy: this.xi.tipsy,
      whisperWasTruth: this.whisper ? this.whisper.isTruth : null,
      reactionLine: reactionLine,
      suddenDeath: suddenDeath,
      matchOver: !!winner,
      matchResult: this.matchResult ? clone(this.matchResult) : null,
      cups: this.getTableCupViews()
    };

    return clone(this.lastOutcome);
  };

  MidnightDuelEngine.prototype.nextRound = function () {
    if (this.phase !== 'ROUND_END') return { ok: false, reason: '当前无法进入下一回合。' };
    this.round += 1;
    this.drawCardsForNextRound();
    this.refillXiHand(this.seriousMode ? 3 : 2);
    this.setupRoundMenu();
    return {
      ok: true,
      round: this.round,
      hand: clone(this.guest.hand),
      xiHand: this.getXiHandSnapshot(),
      menu: this.getPublicMenuSnapshot()
    };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MidnightDuelEngine;
  }
  if (root) {
    root.MidnightDuelEngine = MidnightDuelEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
