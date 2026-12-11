/* ==========================================================================
   《零时海吧》纯逻辑博弈引擎（Zero-DOM State Machine）
   与浏览器界面彻底解耦，可在 Node.js 中直接做无头回归测试。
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
    this.maxTipsy = 100;
    this.nextCardUid = 1;
    this.resetState();
  }

  MidnightDuelEngine.prototype.resetState = function () {
    this.round = 1;
    this.seriousMode = false;
    this.phase = 'IDLE'; // IDLE | PREVIEW_MENU | CARD_AND_PICK | DOUBLE_PICK_SECOND | ROUND_END | MATCH_OVER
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
      usedBartenderTrickThisRound: false
    };
    this.cups = [];
    this.whisper = null;
    this.xiAction = null;
    this.courtesyActive = false;
    this.xiLockedSlot = null;
    this.doublePickFirstSlot = null;
    this.lastOutcome = null;
    this.matchResult = null;
  };

  MidnightDuelEngine.prototype.startMatch = function (opts) {
    opts = opts || {};
    this.resetState();
    this.seriousMode = !!opts.seriousMode;

    var buff = opts.welcomeBuff || null;
    var resolvedBuff = buff;
    if (buff === 'random') {
      resolvedBuff = pickRandom(['gentleBuffer', 'trueNote', 'extraShell'], this.rng);
    }

    this.guest.buff = resolvedBuff;
    this.guest.shells = (resolvedBuff === 'extraShell' ? 3 : 2) + (opts.bonusShells || 0);
    this.dealInitialHand();
    this.setupRoundMenu();

    return {
      resolvedBuff: resolvedBuff,
      seriousMode: this.seriousMode,
      shells: this.guest.shells,
      hand: clone(this.guest.hand),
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
      upgradeHint: def.upgradeHint || null
    };
  };

  MidnightDuelEngine.prototype.dealInitialHand = function () {
    // 保证首轮起手必带 1 张 0°+ 立即可用的【闻香】，让第 1 回合就有信息差博弈
    var first = 'aroma';
    var second = pickRandom(['water', 'swap', 'spike'], this.rng);
    this.guest.hand = [
      this.createCardInstance(first),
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

      // 优先补充尚未持有的牌或符合当前微醺度的核心博弈牌
      var candidates = allIds.filter(function (id) {
        return (owned[id] || 0) < 2;
      });
      if (candidates.length === 0) candidates = allIds;

      // 微醺 55+ 时适度提升高阶反制牌出现权重
      var weighted = [];
      for (var j = 0; j < candidates.length; j++) {
        var cid = candidates[j];
        weighted.push(cid);
        if (this.guest.tipsy >= 55 && (cid === 'courtesy' || cid === 'doubleToast')) {
          weighted.push(cid);
        } else if (this.guest.tipsy < 30 && (cid === 'aroma' || cid === 'water')) {
          weighted.push(cid);
        }
      }
      var picked = pickRandom(weighted, this.rng);
      this.guest.hand.push(this.createCardInstance(picked));
    }
  };

  MidnightDuelEngine.prototype.getTierPoolsForRound = function (roundNum) {
    var cat = this.data.drinkPoolCatalog;
    var light = cat.light;
    var medium = cat.medium;
    var heavy = cat.heavy;

    // 随回合推进略微抬升中烈酒概率，防止回合拖沓
    var lightIdx = roundNum <= 1 ? [0, 1] : (roundNum === 2 ? [1, 2] : [2, 3]);
    var medIdx = roundNum <= 1 ? [0, 1, 2] : (roundNum === 2 ? [1, 2, 3] : [2, 3, 4]);
    var heavyIdx = roundNum <= 1 ? [0, 1] : (roundNum === 2 ? [1, 2] : (roundNum === 3 ? [2, 3] : [3, 4]));

    var l = light[pickRandom(lightIdx, this.rng)];
    var m = medium[pickRandom(medIdx, this.rng)];
    var h = heavy[pickRandom(heavyIdx, this.rng)];

    return [l, m, h];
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
        guestSpiked: false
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
    this.xi.usedBartenderTrickThisRound = false;
    this.whisper = null;
    this.xiAction = null;
  };

  MidnightDuelEngine.prototype.getPublicMenuSnapshot = function () {
    return this.cups.map(function (c) {
      return {
        id: c.id,
        name: c.name,
        abv: c.baseAbv,
        color: c.color
      };
    });
  };

  MidnightDuelEngine.prototype.rerollMenu = function () {
    if (this.phase !== 'PREVIEW_MENU') {
      return { ok: false, reason: '只能在洗杯前换酒单。' };
    }
    if (this.guest.shells <= 0) {
      return { ok: false, reason: '海螺币已经用完啦。' };
    }
    var sig = this.cups.map(function (c) { return c.name + c.baseAbv; }).join('|');
    this.guest.shells -= 1;
    this.setupRoundMenu(sig);
    return {
      ok: true,
      shells: this.guest.shells,
      menu: this.getPublicMenuSnapshot()
    };
  };

  MidnightDuelEngine.prototype.getCupEffectiveAbv = function (cup) {
    return Math.round(cup.baseAbv * cup.multiplier);
  };

  MidnightDuelEngine.prototype.getXiStage = function () {
    if (this.xi.tipsy >= 75) return 'tipsy';
    if (this.xi.tipsy >= 35) return 'teasing';
    return 'calm';
  };

  MidnightDuelEngine.prototype.shuffleAndBeginTurn = function () {
    if (this.phase !== 'PREVIEW_MENU') {
      return { ok: false, reason: '当前阶段不可洗杯。' };
    }

    // 执行 Fisher-Yates 洗杯并记录交换轨迹供前端做弧线动画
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
      // 保证视觉上至少有一次洗杯动作
      var t = this.cups[0];
      this.cups[0] = this.cups[2];
      this.cups[2] = t;
      swapPairs.push([0, 2]);
    }

    // 汐记住其中 1 只杯子
    var knownSlot = Math.floor(this.rng() * 3);
    this.xi.knownSlot = knownSlot;
    this.xi.knownAbv = this.getCupEffectiveAbv(this.cups[knownSlot]);

    // 生成她的嘴硬线索（含真实/善意小谎）
    this.whisper = this.generateWhisper(knownSlot);

    // 从第 2 回合起且汐微醺 >= 20（或认真推演局必出），使出 1 次公开调酒师小动作
    this.xiAction = null;
    var trickChance = this.seriousMode ? 0.92 : 0.55;
    if (this.round >= 2 && (this.seriousMode || this.xi.tipsy >= 20) && this.rng() < trickChance) {
      this.xiAction = this.performXiBartenderMove();
    }

    this.phase = 'CARD_AND_PICK';

    return {
      ok: true,
      swapPairs: swapPairs,
      whisper: clone(this.whisper),
      xiAction: this.xiAction ? clone(this.xiAction) : null,
      cups: this.getTableCupViews()
    };
  };

  MidnightDuelEngine.prototype.generateWhisper = function (slot) {
    var abvList = this.cups.map(function (c) { return c.baseAbv; });
    var minAbv = Math.min.apply(null, abvList);
    var targetAbv = this.cups[slot].baseAbv;
    var actuallyMild = targetAbv === minAbv || targetAbv <= 18;

    var guaranteedTruth = this.round === 1 && this.guest.buff === 'trueNote';
    var truthProb = this.seriousMode ? 0.52 : 0.72;
    if (this.xi.tipsy >= 78) {
      truthProb = this.seriousMode ? 0.68 : 0.82; // 醉了更容易说漏真话
    } else if (this.xi.tipsy >= 35 || this.round >= 3) {
      truthProb = this.seriousMode ? 0.45 : 0.56; // 中盘博弈狡黠值拉高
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

  MidnightDuelEngine.prototype.performXiBartenderMove = function () {
    this.xi.usedBartenderTrickThisRound = true;
    // 若知道的杯子是高烈度，更倾向先换位置打乱玩家或对安全杯假动作
    var doSwap = this.rng() < 0.55;
    if (doSwap) {
      var slotA = Math.floor(this.rng() * 3);
      var slotB = (slotA + 1 + Math.floor(this.rng() * 2)) % 3;
      var tmp = this.cups[slotA];
      this.cups[slotA] = this.cups[slotB];
      this.cups[slotB] = tmp;

      // 同步更新汐自身记忆与线索下标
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
        slotA: slotA,
        slotB: slotB,
        line: line
      };
    }

    var targetSlot = Math.floor(this.rng() * 3);
    this.cups[targetSlot].multiplier = clamp(
      Number((this.cups[targetSlot].multiplier * 1.5).toFixed(2)),
      1,
      4
    );
    this.cups[targetSlot].xiSpiked = true;
    if (this.xi.knownSlot === targetSlot) {
      this.xi.knownAbv = this.getCupEffectiveAbv(this.cups[targetSlot]);
    }
    var spikeLine = pickRandom(this.data.duelLines.xiMoves.xiSpike, this.rng)
      .replace('{slot}', String(targetSlot + 1));

    return {
      type: 'xi_spike',
      slot: targetSlot,
      multiplier: this.cups[targetSlot].multiplier,
      line: spikeLine
    };
  };

  MidnightDuelEngine.prototype.getTableCupViews = function () {
    var showAll = this.phase === 'ROUND_END' || this.phase === 'MATCH_OVER';
    var self = this;
    return this.cups.map(function (c, idx) {
      var eff = self.getCupEffectiveAbv(c);
      return {
        slot: idx,
        id: c.id,
        inspected: c.inspected || showAll,
        revealedName: (c.inspected || showAll) ? c.name : null,
        revealedAbv: (c.inspected || showAll) ? eff : null,
        baseAbv: showAll ? c.baseAbv : null,
        multiplier: c.multiplier,
        notMaxTag: c.notMaxTag,
        xiSpiked: c.xiSpiked,
        guestSpiked: c.guestSpiked,
        color: (c.inspected || showAll) ? c.color : '#8da2be',
        xiLocked: self.xiLockedSlot === idx,
        doublePickedFirst: self.doublePickFirstSlot === idx
      };
    });
  };

  MidnightDuelEngine.prototype.canPlayCard = function (cardUid) {
    if (this.phase !== 'CARD_AND_PICK') {
      return { ok: false, reason: '当前阶段不能出牌。' };
    }
    var card = null;
    for (var i = 0; i < this.guest.hand.length; i++) {
      if (this.guest.hand[i].uid === cardUid) {
        card = this.guest.hand[i];
        break;
      }
    }
    if (!card) return { ok: false, reason: '手牌中找不到这张牌。' };
    if (this.guest.tipsy < card.minTipsy) {
      return { ok: false, reason: '需要微醺 ≥ ' + card.minTipsy + '° 才能打出【' + card.name + '】。' };
    }
    if (this.guest.cardsPlayedThisTurn.indexOf('water') !== -1) {
      return { ok: false, reason: '本回合喝过温水缓神后，需保持克制直接选杯。' };
    }
    if (card.id === 'water' && this.guest.cardsPlayedThisTurn.length > 0) {
      return { ok: false, reason: '【温水缓神】必须作为本回合打出的第一张牌。' };
    }
    if (card.id === 'courtesy' && this.courtesyActive) {
      return { ok: false, reason: '本回合已经请汐先选过了。' };
    }
    if (card.id === 'doubleToast' && this.courtesyActive) {
      return { ok: false, reason: '已让汐先选杯，无法再发动【替你干了】。' };
    }
    return { ok: true, card: card };
  };

  MidnightDuelEngine.prototype.playCard = function (cardUid, target) {
    var check = this.canPlayCard(cardUid);
    if (!check.ok) return check;
    var card = check.card;
    target = target || {};

    // 验证目标合法性再扣牌
    if (card.id === 'aroma' || card.id === 'spike') {
      if (typeof target.slot !== 'number' || target.slot < 0 || target.slot > 2) {
        return { ok: false, reason: '请选择目标酒盅。' };
      }
      if (this.xiLockedSlot === target.slot) {
        return { ok: false, reason: '那只酒盅已经被汐拿在手里了。' };
      }
    } else if (card.id === 'swap') {
      if (
        typeof target.slotA !== 'number' ||
        typeof target.slotB !== 'number' ||
        target.slotA === target.slotB ||
        target.slotA < 0 || target.slotA > 2 ||
        target.slotB < 0 || target.slotB > 2
      ) {
        return { ok: false, reason: '请选择两只不同的酒盅来交换位置。' };
      }
      if (this.xiLockedSlot === target.slotA || this.xiLockedSlot === target.slotB) {
        return { ok: false, reason: '汐已经拿稳的那一杯不能再移动哦。' };
      }
    }

    // 消耗手牌
    this.guest.hand = this.guest.hand.filter(function (c) { return c.uid !== cardUid; });
    this.guest.cardsPlayedThisTurn.push(card.id);

    var reactionLine = this.data.duelLines.guestActions[card.id] || '';
    var result = {
      ok: true,
      cardId: card.id,
      cardName: card.name,
      reactionLine: reactionLine
    };

    if (card.id === 'aroma') {
      var s = target.slot;
      this.cups[s].inspected = true;
      result.revealedSlot = s;
      result.revealedAbv = this.getCupEffectiveAbv(this.cups[s]);
      result.revealedName = this.cups[s].name;

      if (this.guest.tipsy >= 50) {
        var maxAbv = Math.max.apply(null, this.cups.map(this.getCupEffectiveAbv.bind(this)));
        var candidates = [0, 1, 2].filter(function (idx) {
          return idx !== s && !this.cups[idx].inspected && this.getCupEffectiveAbv(this.cups[idx]) < maxAbv;
        }, this);
        if (candidates.length > 0) {
          var tagged = pickRandom(candidates, this.rng);
          this.cups[tagged].notMaxTag = true;
          result.notMaxSlot = tagged;
        }
      }
    } else if (card.id === 'water') {
      var prev = this.guest.tipsy;
      this.guest.tipsy = Math.max(0, this.guest.tipsy - 15);
      result.tipsyDelta = this.guest.tipsy - prev;
    } else if (card.id === 'swap') {
      var a = target.slotA;
      var b = target.slotB;
      var tmp = this.cups[a];
      this.cups[a] = this.cups[b];
      this.cups[b] = tmp;

      // 同步汐记忆（调换会干扰她先前对客人加料的锁定，只更新真实已知杯位或令其困惑）
      if (this.xi.knownSlot === a) this.xi.knownSlot = b;
      else if (this.xi.knownSlot === b) this.xi.knownSlot = a;

      if (this.whisper) {
        if (this.whisper.effectiveSlot === a) this.whisper.effectiveSlot = b;
        else if (this.whisper.effectiveSlot === b) this.whisper.effectiveSlot = a;
      }

      var spikeA = !!this.xi.sawGuestSpikeSlots[a];
      var spikeB = !!this.xi.sawGuestSpikeSlots[b];
      // 玩家换位成功打乱汐对“玩家加料杯”的追踪记忆
      delete this.xi.sawGuestSpikeSlots[a];
      delete this.xi.sawGuestSpikeSlots[b];
      if (spikeA && this.rng() < 0.3) this.xi.sawGuestSpikeSlots[b] = true;
      if (spikeB && this.rng() < 0.3) this.xi.sawGuestSpikeSlots[a] = true;

      result.swapSlots = [a, b];
    } else if (card.id === 'spike') {
      var tSlot = target.slot;
      this.cups[tSlot].multiplier = clamp(this.cups[tSlot].multiplier * 2, 1, 4);
      this.cups[tSlot].guestSpiked = true;
      this.xi.sawGuestSpikeSlots[tSlot] = true;
      if (this.xi.knownSlot === tSlot) {
        this.xi.knownAbv = this.getCupEffectiveAbv(this.cups[tSlot]);
      }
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

      if (this.xi.knownSlot === s && this.xi.tipsy + this.xi.knownAbv >= this.maxTipsy) {
        looksDangerous = true;
      }
      var spikeAvoidProb = this.seriousMode ? 0.95 : 0.85;
      if (this.xi.sawGuestSpikeSlots[s] && this.rng() < spikeAvoidProb) {
        looksDangerous = true;
      }
      if (this.xi.knownSlot === s && this.xi.knownAbv >= 32 && this.rng() < 0.7) {
        looksDangerous = true;
      }

      if (looksDangerous) risky.push(s);
      else safe.push(s);
    }

    if (safe.length > 0) return pickRandom(safe, this.rng);
    return pickRandom(availableSlots, this.rng);
  };

  MidnightDuelEngine.prototype.selectCup = function (slotIndex) {
    if (typeof slotIndex !== 'number' || slotIndex < 0 || slotIndex > 2) {
      return { ok: false, reason: '无效的酒盅编号。' };
    }

    // 替你干了：分两步选 2 杯
    if (this.phase === 'DOUBLE_PICK_SECOND') {
      if (this.doublePickFirstSlot === null) {
        this.doublePickFirstSlot = slotIndex;
        return {
          ok: true,
          step: 'first_selected',
          firstSlot: slotIndex
        };
      }
      if (slotIndex === this.doublePickFirstSlot) {
        return { ok: false, reason: '请选择另一只还没选过的酒盅。' };
      }
      var guestSlots = [this.doublePickFirstSlot, slotIndex];
      var xiSlot = [0, 1, 2].filter(function (idx) {
        return guestSlots.indexOf(idx) === -1;
      })[0];
      return this.resolveDrinks(guestSlots, xiSlot, true);
    }

    if (this.phase !== 'CARD_AND_PICK') {
      return { ok: false, reason: '当前不是选杯阶段。' };
    }
    if (this.courtesyActive && slotIndex === this.xiLockedSlot) {
      return { ok: false, reason: '这只酒盅已经由汐先选定啦，请从另外两杯里挑。' };
    }

    var xiFinalSlot = this.courtesyActive
      ? this.xiLockedSlot
      : this.chooseXiSlot([0, 1, 2].filter(function (idx) { return idx !== slotIndex; }));

    return this.resolveDrinks([slotIndex], xiFinalSlot, false);
  };

  MidnightDuelEngine.prototype.resolveDrinks = function (guestSlots, xiSlot, isDoubleToast) {
    var rawGuestAbv = 0;
    for (var i = 0; i < guestSlots.length; i++) {
      rawGuestAbv += this.getCupEffectiveAbv(this.cups[guestSlots[i]]);
    }
    var guestDelta = isDoubleToast ? Math.round(rawGuestAbv * 0.7) : rawGuestAbv;
    var xiDelta = this.getCupEffectiveAbv(this.cups[xiSlot]);

    // 迎宾酒《晚潮热托迪》温柔护胃效果：首次单轮承受 >= 25° 减免 8°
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

    // 判断本局胜负与平局加赛
    var guestOver = this.guest.tipsy >= this.maxTipsy;
    var xiOver = this.xi.tipsy >= this.maxTipsy;
    var winner = null;
    var suddenDeath = false;

    if (guestOver && xiOver) {
      if (this.xi.tipsy > this.guest.tipsy) {
        winner = 'guest';
      } else if (this.guest.tipsy > this.xi.tipsy) {
        winner = 'xi';
      } else {
        // 恰好同度数爆表：触发温柔加赛，各自缓回 85°
        suddenDeath = true;
        this.guest.tipsy = 85;
        this.xi.tipsy = 85;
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
        overkill: winner === 'guest' && this.xi.tipsy >= 115,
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
    if (this.phase !== 'ROUND_END') {
      return { ok: false, reason: '当前无法进入下一回合。' };
    }
    this.round += 1;
    this.drawCardsForNextRound();
    this.setupRoundMenu();
    return {
      ok: true,
      round: this.round,
      hand: clone(this.guest.hand),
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
