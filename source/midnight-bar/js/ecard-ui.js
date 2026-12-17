/* ==========================================================================
   《零时海吧 · 汐的私房牌盒》国王 · 农民 · 乞丐 专属海窗丝绒牌桌 UI (ecard-ui.js)
   - 靠海窗胡桃木丝绒牌桌 bg-card-table.webp + 桌后入座的汐 9 态立绘
   - 5 张竖版塔罗扇形手牌（3D 倾斜、邻牌让位、鎏金扫光、3D 翻正发牌）
   - 同步 3D 翻牌对撞 + 潮汐倍率爆发 + 弑君全屏弹丸斜切 + 筹码飘字
   - 星月火漆印章 + Web Crypto SHA-256 羊皮卷现场验印
   - 像素双宠 Claude & Gemini 桌沿实时线人气泡 + 黄铜怀表零时联动
   ========================================================================== */
(function (root) {
  'use strict';

  function createECardUI() {
    var container = null;
    var engine = null;
    var mascots = null;
    var keyHandler = null;
    var busy = false;
    var timers = [];
    var dealtRound = -1;
    var suspenseUsedRound = -1;
    var climaxLocked = false;

    function schedule(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
    }

    function isReducedMotion() {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function getSound() {
      return root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
    }

    function playSfx(methodName, arg) {
      var s = getSound();
      if (s && typeof s[methodName] === 'function') s[methodName](arg);
    }

    function getSpriteUrl(key) {
      if (root.MIDNIGHT_BAR_DATA && root.MIDNIGHT_BAR_DATA.character && root.MIDNIGHT_BAR_DATA.character.sprites) {
        return root.MIDNIGHT_BAR_DATA.character.sprites[key] || root.MIDNIGHT_BAR_DATA.character.sprites.playful;
      }
      return 'assets/xi-standee-playful.webp';
    }

    function getCardBackUrl() {
      if (root.MIDNIGHT_BAR_DATA && root.MIDNIGHT_BAR_DATA.assets && root.MIDNIGHT_BAR_DATA.assets.duelCardBack) {
        return root.MIDNIGHT_BAR_DATA.assets.duelCardBack;
      }
      return 'assets/duel-cardback.webp';
    }

    function buildCardFrontInner(card, keyHint) {
      return (
        '<span class="tarot-corner-stars" aria-hidden="true"></span>' +
        '<span class="tarot-foil" aria-hidden="true"></span>' +
        '<div class="tarot-head">' +
          '<span class="tarot-tier">' + card.roman + ' · ' + card.tier + '</span>' +
          (keyHint ? '<span class="ecard-key-hint">' + keyHint + '</span>' : '<span class="ecard-key-hint">✦</span>') +
        '</div>' +
        '<div class="tarot-art-frame ecard-art-box">' +
          '<img class="tarot-art-img" src="' + card.artImg + '" alt="' + card.name + '" style="object-position:' + (card.artPos || '50% 48%') + ';">' +
        '</div>' +
        '<div class="tarot-title">' + card.name + '</div>' +
        '<p class="tarot-desc">' + card.shortDesc + '</p>'
      );
    }

    function buildBoardCardMarkup(card, revealed, trembling) {
      var cls = 'ecard-board-card ecard-type-' + card.id + (revealed ? ' is-revealed' : '') + (trembling && !revealed ? ' is-trembling' : '');
      return (
        '<div class="' + cls + '">' +
          '<div class="tarot-face tarot-face-back"><img src="' + getCardBackUrl() + '" alt="星月牌背"></div>' +
          '<div class="tarot-face tarot-face-front ecard-card-front">' + buildCardFrontInner(card, null) + '</div>' +
        '</div>'
      );
    }

    function spawnFloat(anchorEl, text, tone) {
      if (!container) return;
      var layer = container.querySelector('#ecard-fx-layer');
      if (!layer) return;
      var x = root.innerWidth * 0.5;
      var y = root.innerHeight * 0.48;
      if (anchorEl) {
        var r = anchorEl.getBoundingClientRect();
        x = r.left + r.width * 0.5;
        y = r.top + Math.min(24, r.height * 0.25);
      }
      var el = document.createElement('div');
      el.className = 'duel-float-num' + (tone ? ' is-' + tone : '');
      el.textContent = text;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      layer.appendChild(el);
      schedule(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1300);
    }

    function renderPips(el, count, isXi) {
      if (!el) return;
      if (!count || count <= 0) {
        el.innerHTML = '<span class="ecard-coin-empty">筹码清零</span>';
        return;
      }
      var html = '';
      var rem = count;
      while (rem > 0) {
        var stack = Math.min(5, rem);
        rem -= stack;
        html += '<div class="ecard-chip-col">';
        for (var i = 0; i < stack; i++) {
          html += '<span class="ecard-coin' + (isXi ? ' is-xi' : '') + '"></span>';
        }
        html += '</div>';
      }
      el.innerHTML = html;
    }

    function syncAtmosphere() {
      if (!container || !engine) return;
      var stage = container.querySelector('#ecard-stage');
      if (engine.playerChips <= 3 || engine.xiChips <= 3 || engine.xiSerious) {
        climaxLocked = true;
      }
      var mode = engine.midnightMode ? 'midnight' : (climaxLocked ? 'climax' : 'duel');
      if (stage) {
        stage.classList.toggle('is-climax', mode === 'climax');
      }
      var snd = getSound();
      if (snd && typeof snd.setMusicMood === 'function') {
        snd.setMusicMood(mode);
      }
      if (root.MidnightBarHost && typeof root.MidnightBarHost.setLightingState === 'function') {
        root.MidnightBarHost.setLightingState(mode);
      }
    }

    function cleanup() {
      clearTimers();
      playSfx('cancelSuspenseReveal');
      busy = false;
      dealtRound = -1;
      suspenseUsedRound = -1;
      climaxLocked = false;
      mascots = null;
      if (keyHandler) {
        document.removeEventListener('keydown', keyHandler);
        keyHandler = null;
      }
      engine = null;
      if (container) {
        container.innerHTML = '';
        container.classList.add('is-hidden');
        container = null;
      }
    }

    function leaveToBar() {
      cleanup();
      if (root.MidnightBarHost && root.MidnightBarHost.returnToBar) {
        root.MidnightBarHost.returnToBar();
      }
    }

    function updateXiSeat(spriteKey, jolt) {
      if (!container) return;
      var img = container.querySelector('#ecard-xi-img');
      var seat = container.querySelector('#ecard-xi-seat');
      if (img) img.src = getSpriteUrl(spriteKey || 'playful');
      if (seat && jolt) {
        seat.classList.remove('is-jolted');
        void seat.offsetWidth;
        seat.classList.add('is-jolted');
      }
    }

    function renderAll() {
      if (!container || !engine) return;
      var stage = container.querySelector('#ecard-stage');
      stage.classList.toggle('is-midnight', !!engine.midnightMode);

      // 顶部状态胶囊（无限轮筹码清零生死战）
      var roundEl = container.querySelector('#ecard-round-pill');
      var roundLabel = '第 ' + engine.round + ' 轮 · 筹码生死战';
      roundEl.textContent = roundLabel + ' · ' + (engine.playerSide === 'king' ? '你执国王方 👑' : '你执乞丐方 🗝️');
      roundEl.className = 'ecard-pill ' + (engine.playerSide === 'king' ? 'is-side-king' : 'is-side-slave');

      var mirrorPill = container.querySelector('#ecard-mirror-pill');
      mirrorPill.classList.toggle('is-hidden', !engine.isMirrorRound);
      if (engine.isMirrorRound) {
        mirrorPill.textContent = '✦ 潮汐镜像 · 复刻「' + engine.mirrorLabel + '」';
      }

      var seriousPill = container.querySelector('#ecard-serious-pill');
      if (seriousPill) {
        seriousPill.classList.toggle('is-hidden', !engine.xiSerious);
      }

      var decreePill = container.querySelector('#ecard-decree-pill');
      if (decreePill) {
        decreePill.classList.toggle('is-hidden', !engine.activeDecree);
        if (engine.activeDecree) {
          decreePill.textContent = engine.activeDecree.badge;
          decreePill.title = engine.activeDecree.desc;
        }
      }

      // 左侧规则条实时反映当前约法
      var ruleStrip = container.querySelector('#ecard-rule-strip');
      if (ruleStrip) {
        var regM = engine.getRegicideMultiplier ? engine.getRegicideMultiplier() : 3;
        var baseHtml =
          '<strong>克制：</strong>国王 ＞ 农民 ＞ 乞丐 ＞ 国王（<strong>弑君 ×' + regM + '</strong>）<br>' +
          '<strong>潮汐：</strong>农民平局倍率 <strong>+1</strong>；翻牌前可加注诈唬';
        if (engine.activeDecree) {
          baseHtml += '<div class="ecard-rule-decree-line"><strong>' + engine.activeDecree.badge + '：</strong>' + engine.activeDecree.shortRule + '</div>';
        }
        ruleStrip.innerHTML = baseHtml;
      }

      var watchBtn = container.querySelector('#ecard-watch-btn');
      watchBtn.classList.toggle('is-watch-on', !!engine.midnightMode);
      watchBtn.textContent = engine.midnightMode
        ? (engine.realMidnightWindow ? '🕰️ 真·零时局 (×2起步)' : '🕰️ 零时怀表 · 已拨至00:00 (×2)')
        : '🕰️ 零时怀表 · 常规局';

      var sealBtn = container.querySelector('#ecard-seal-btn');
      var crest = engine.currentSeal ? engine.currentSeal.waxCrest : '✦ 验印';
      sealBtn.textContent = '🔍 验印 · ' + crest;

      // 静音按钮
      var snd = getSound();
      var muteBtn = container.querySelector('#ecard-mute-btn');
      muteBtn.textContent = (snd && snd.muted) ? '🔇 静音' : '🔊 声景';

      // 筹码与立绘
      container.querySelector('#ecard-player-chips').textContent = engine.playerChips + ' ✦';
      container.querySelector('#ecard-xi-chips').textContent = engine.xiChips + ' ✦';
      renderPips(container.querySelector('#ecard-player-pips'), engine.playerChips, false);
      renderPips(container.querySelector('#ecard-xi-pips'), engine.xiChips, true);
      updateXiSeat(engine.xiMood, false);

      // 汐台词、微表情软线索与回合结束战术复盘标签
      container.querySelector('#ecard-speech-text').textContent = engine.xiSpeech || '';
      var tellEl = container.querySelector('#ecard-tell-note');
      if (engine.xiTell && engine.phase === 'PICK_CARD') {
        tellEl.textContent = engine.xiTell.hint;
        tellEl.classList.remove('is-hidden');
      } else {
        tellEl.classList.add('is-hidden');
      }

      var tacticEl = container.querySelector('#ecard-tactic-reveal');
      if (tacticEl) {
        var showTactic = (engine.phase === 'ROUND_OVER' || engine.phase === 'MATCH_OVER') &&
          engine.lastTurnResult && engine.lastTurnResult.tacticBadge;
        tacticEl.classList.toggle('is-hidden', !showTactic);
        if (showTactic) {
          tacticEl.innerHTML = '<strong>本轮汐的战术：</strong>' + engine.lastTurnResult.tacticBadge;
        }
      }

      // 像素双宠线人气泡
      var claudeEl = container.querySelector('#ecard-claude-bubble');
      var geminiEl = container.querySelector('#ecard-gemini-bubble');
      if (engine.claudeCue) {
        claudeEl.className = 'ecard-pet-bubble is-claude' + (engine.claudeCue.mood === 'nervous' ? ' is-nervous' : '');
        claudeEl.innerHTML = '<span class="ecard-pet-name">Claude</span>' + engine.claudeCue.bubble;
      }
      if (engine.geminiCue) {
        geminiEl.className = 'ecard-pet-bubble is-gemini' + (engine.geminiCue.mood === 'alert' ? ' is-alert' : '');
        geminiEl.innerHTML = '<span class="ecard-pet-name">Gemini</span>' + engine.geminiCue.bubble;
      }

      // 中央潮汐倍率罗盘（随《血月弑君》《静默加码》动态变化）
      var med = container.querySelector('#ecard-tide-medallion');
      med.classList.toggle('is-high', engine.tideMultiplier >= 2);
      container.querySelector('#ecard-tide-mult').textContent = '×' + engine.tideMultiplier;
      var regMult = engine.getRegicideMultiplier ? engine.getRegicideMultiplier() : 3;
      var potNormal = engine.baseStake * engine.tideMultiplier;
      var potRegicide = engine.baseStake * regMult * engine.tideMultiplier;
      var silentNote = (engine.activeDecree && engine.activeDecree.id === 'silent_double') ? ' · 禁加注' : '';
      container.querySelector('#ecard-tide-sub').innerHTML =
        '底池 <strong>' + potNormal + '✦</strong> · 弑君(×' + regMult + ') <strong>' + potRegicide + '✦</strong>' +
        (engine.xiRaised ? '（汐已加码）' : silentNote);

      // 明月照牌 / 血月弑君 桌面明牌情报提示条
      var expEl = container.querySelector('#ecard-exposed-hint');
      if (expEl && engine.getExposedInfo) {
        var exp = engine.getExposedInfo();
        var cnMap = { king: '👑 国王', citizen: '⚓ 农民', slave: '🗝️ 乞丐' };
        if (exp && exp.mode === 'open_hand') {
          var statusTxt = exp.xiStillInHand
            ? ('汐手牌中明置：' + cnMap[exp.xiExposedCardId] + '（尚未打出）')
            : ('汐原明置的 ' + cnMap[exp.xiExposedCardId] + ' 已离手（可能正扣在桌上！）');
          expEl.textContent = '🌙 明月照牌 · ' + statusTxt;
          expEl.classList.remove('is-hidden');
        } else if (exp && exp.mode === 'blood_regicide') {
          var who = exp.kingSide === 'xi' ? '汐' : '你';
          expEl.textContent = '🩸 血月探照 · 连平 2 手：' + who + (exp.kingStillInHand ? '手里仍攥着【国王】！' : '已经打出了【国王】！');
          expEl.classList.remove('is-hidden');
        } else {
          expEl.classList.add('is-hidden');
        }
      }

      renderBoardSlots();
      renderCenterActions();
      renderPlayerHand();
      syncAtmosphere();
    }

    function renderBoardSlots() {
      var xiSlot = container.querySelector('#ecard-xi-slot');
      var playerSlot = container.querySelector('#ecard-player-slot');
      var seal = engine.currentSeal;
      var isRevealed = engine.phase === 'DRAW_PAUSE' || engine.phase === 'ROUND_OVER' || engine.phase === 'MATCH_OVER';

      if (seal) {
        var trembling = !isRevealed && engine.xiTell && engine.xiTell.style === 'tremble';
        var waxCls = 'ecard-wax-seal' + (isRevealed ? ' is-cracked' : '');
        var waxTxt = isRevealed ? ('✓ 封蜡已验 · ' + seal.waxCrest) : ('🔒 ' + seal.waxCrest);
        xiSlot.innerHTML =
          buildBoardCardMarkup(seal.cardObj, isRevealed, trembling) +
          '<button type="button" class="' + waxCls + '" id="ecard-table-wax-btn" title="点击打开星月火漆 SHA-256 验印卷轴">' + waxTxt + '</button>';
        var wb = xiSlot.querySelector('#ecard-table-wax-btn');
        if (wb) wb.addEventListener('click', openAuditModal);
      } else {
        xiSlot.innerHTML = '<span class="ecard-slot-placeholder">汐选牌中…</span>';
      }

      playerSlot.classList.toggle('is-waiting', engine.phase === 'PICK_CARD');
      if (engine.playerPendingCard) {
        // 如果汐弃牌认怂，玩家暗牌不必亮出；否则翻牌揭示
        var showPlayerFace = isRevealed && !(engine.lastTurnResult && engine.lastTurnResult.outcome === 'xi_fold');
        playerSlot.innerHTML = buildBoardCardMarkup(engine.playerPendingCard, showPlayerFace, false);
      } else {
        playerSlot.innerHTML = '<span class="ecard-slot-placeholder">从下方选 1 张牌暗扣落桌<br>（键 1~5）</span>';
      }
    }

    function renderCenterActions() {
      var bar = container.querySelector('#ecard-action-bar');
      var banner = container.querySelector('#ecard-outcome-banner');
      bar.innerHTML = '';
      banner.classList.add('is-hidden');

      if (engine.phase === 'PICK_CARD') {
        banner.textContent = '汐已盖下星月火漆，选 1 张手牌暗扣应战';
        banner.className = 'ecard-outcome-banner';
        return;
      }

      if (engine.phase === 'STANDOFF') {
        if (engine.xiRaised) {
          bar.innerHTML =
            '<button id="ecard-act-call" class="ecard-act-btn is-primary" type="button">✦ 接招翻牌 (Enter)</button>' +
            '<button id="ecard-act-fold" class="ecard-act-btn" type="button">弃牌止损 (F)</button>';
          bar.querySelector('#ecard-act-call').addEventListener('click', handleShowdown);
          bar.querySelector('#ecard-act-fold').addEventListener('click', handlePlayerFold);
        } else {
          var canR = engine.canRaiseNow();
          bar.innerHTML =
            '<button id="ecard-act-showdown" class="ecard-act-btn is-primary" type="button">翻牌决胜 (Enter)</button>' +
            '<button id="ecard-act-raise" class="ecard-act-btn is-raise" type="button"' + (canR ? '' : ' disabled') + '>✦ 推筹码加注 +1 (R)</button>';
          bar.querySelector('#ecard-act-showdown').addEventListener('click', handleShowdown);
          bar.querySelector('#ecard-act-raise').addEventListener('click', handlePlayerRaise);
        }
        return;
      }

      if (engine.phase === 'DRAW_PAUSE' && engine.lastTurnResult) {
        banner.textContent = engine.lastTurnResult.rebellionDraw
          ? ('《残局下克上》国王撞平农民！潮汐倍率升至 ×' + engine.tideMultiplier)
          : ('农民 × 农民 平局！潮汐倍率升至 ×' + engine.tideMultiplier);
        banner.className = 'ecard-outcome-banner';
        bar.innerHTML = '<button id="ecard-act-next-turn" class="ecard-act-btn is-primary" type="button">继续下一手 (Enter)</button>';
        bar.querySelector('#ecard-act-next-turn').addEventListener('click', handleContinueAfterDraw);
        return;
      }

      if (engine.phase === 'ROUND_OVER' && engine.lastTurnResult) {
        var r = engine.lastTurnResult;
        var rMult = engine.getRegicideMultiplier ? engine.getRegicideMultiplier() : 3;
        if (r.outcome === 'xi_fold') {
          banner.textContent = '汐被筹码诈退弃牌！你赢走 +' + r.chipDelta + '✦';
          banner.className = 'ecard-outcome-banner is-win';
        } else if (r.outcome === 'player_fold') {
          banner.textContent = '及时弃牌止损（' + r.chipDelta + '✦）';
          banner.className = 'ecard-outcome-banner is-loss';
        } else if (r.outcome === 'draw') {
          banner.textContent = '全手牌耗尽平局收场！筹码不变';
          banner.className = 'ecard-outcome-banner';
        } else if (r.winner === 'player') {
          banner.textContent = (r.regicide ? ('🗡️ 乞丐弑君 ×' + rMult + '！') : '本轮胜出！') + '赢得 +' + r.chipDelta + '✦';
          banner.className = 'ecard-outcome-banner is-win';
        } else {
          banner.textContent = (r.regicide ? ('遭汐弑君 ×' + rMult + '！') : '汐拿下本轮') + '（' + r.chipDelta + '✦）';
          banner.className = 'ecard-outcome-banner is-loss';
        }
        bar.innerHTML = '<button id="ecard-act-next-round" class="ecard-act-btn is-primary" type="button">进入下一轮（互换攻守）▶</button>';
        bar.querySelector('#ecard-act-next-round').addEventListener('click', handleStartNextRound);
        return;
      }

      if (engine.phase === 'MATCH_OVER') {
        bar.innerHTML = '<button id="ecard-act-see-end" class="ecard-act-btn is-primary" type="button">查看终局结算</button>';
        bar.querySelector('#ecard-act-see-end').addEventListener('click', showMatchEndingModal);
      }
    }

    function applyFanParting(fanEl, hoveredIdx) {
      var nodes = fanEl.querySelectorAll('.ecard-hand-card');
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].classList.remove('is-left-of-hover', 'is-right-of-hover');
        if (hoveredIdx >= 0 && i < hoveredIdx) nodes[i].classList.add('is-left-of-hover');
        else if (hoveredIdx >= 0 && i > hoveredIdx) nodes[i].classList.add('is-right-of-hover');
      }
    }

    function renderPlayerHand() {
      var fan = container.querySelector('#ecard-hand-fan');
      fan.innerHTML = '';
      var hand = engine.playerHand;
      var canPick = engine.phase === 'PICK_CARD' && !busy;
      var shouldDealAnim = (dealtRound !== engine.round) && !isReducedMotion();
      if (shouldDealAnim) dealtRound = engine.round;

      var count = hand.length;
      hand.forEach(function (card, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ecard-hand-card ecard-type-' + card.id + (shouldDealAnim ? ' is-deal-flip' : '');
        btn.disabled = !canPick;
        btn.dataset.uid = card.uid;

        var mid = (count - 1) / 2;
        var off = idx - mid;
        btn.style.setProperty('--fan-rot', (off * 4.8).toFixed(2) + 'deg');
        btn.style.setProperty('--fan-y', Math.round(Math.abs(off) * Math.abs(off) * 5.5) + 'px');
        btn.style.setProperty('--fan-z', String(2 + idx));

        var isExposed = !!(engine.playerExposedCardUid && engine.playerExposedCardUid === card.uid);
        btn.innerHTML =
          '<div class="tarot-card-inner">' +
            '<div class="tarot-face tarot-face-back"><img src="' + getCardBackUrl() + '" alt=""></div>' +
            '<div class="tarot-face tarot-face-front ecard-card-front">' +
              buildCardFrontInner(card, String(idx + 1)) +
              (isExposed ? '<span class="ecard-exposed-tag">👁️ 已亮明</span>' : '') +
            '</div>' +
          '</div>';

        if (shouldDealAnim) {
          var inner = btn.querySelector('.tarot-card-inner');
          if (inner) inner.style.animationDelay = (idx * 85) + 'ms';
          schedule(function () {
            btn.classList.remove('is-deal-flip');
            if (inner) inner.style.animationDelay = '';
          }, idx * 85 + 600);
        }

        btn.addEventListener('pointerenter', function (ev) {
          if (ev.pointerType !== 'mouse' || btn.disabled) return;
          applyFanParting(fan, idx);
          playSfx('playHoverTick');
        });
        btn.addEventListener('pointermove', function (ev) {
          if (ev.pointerType !== 'mouse' || btn.disabled) return;
          var rect = btn.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var px = (ev.clientX - rect.left) / rect.width;
          var py = (ev.clientY - rect.top) / rect.height;
          btn.style.setProperty('--tilt-x', ((0.5 - py) * 14).toFixed(2) + 'deg');
          btn.style.setProperty('--tilt-y', ((px - 0.5) * 18).toFixed(2) + 'deg');
          var foil = btn.querySelector('.tarot-foil');
          if (foil) {
            foil.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
            foil.style.setProperty('--my', (py * 100).toFixed(1) + '%');
          }
        });
        btn.addEventListener('pointerleave', function () {
          applyFanParting(fan, -1);
          btn.style.setProperty('--tilt-x', '0deg');
          btn.style.setProperty('--tilt-y', '0deg');
        });

        btn.addEventListener('click', function () { handlePickCard(card.uid); });
        fan.appendChild(btn);
      });

      if (shouldDealAnim) {
        playSfx('playCardDeal');
      }
    }

    function triggerMascotsForTurn() {
      if (!mascots || !engine) return;
      if (engine.claudeCue && engine.claudeCue.mood === 'nervous') {
        mascots.trigger('claude', 'nervous', 2.8);
      }
      if (engine.geminiCue && engine.geminiCue.mood === 'alert') {
        mascots.trigger('gemini', 'alert', 2.8);
      }
    }

    function handlePickCard(cardUid) {
      if (busy || !engine || engine.phase !== 'PICK_CARD') return;
      playSfx('playCardCast');
      var res = engine.playerSetCard(cardUid);
      if (!res.ok) return;
      if (res.xiRaised) {
        if (root.MidnightBarHost && root.MidnightBarHost.triggerEyeCutIn) {
          schedule(function () {
            if (!container || !engine) return;
            root.MidnightBarHost.triggerEyeCutIn(res.xiSpeech, 'serious', 'RAISE · 汐主动加码');
          }, 110);
        }
      }
      renderAll();
    }

    function applyShowdownFeedback(result) {
      if (result.outcome === 'draw') {
        playSfx('playCardFlip');
        var med = container.querySelector('#ecard-tide-medallion');
        if (med) {
          med.classList.remove('is-surge');
          void med.offsetWidth;
          med.classList.add('is-surge');
        }
        spawnFloat(med, '潮汐加压 ×' + result.newMultiplier, '');
        return;
      }

      if (result.regicide) {
        var rMult2 = engine.getRegicideMultiplier ? engine.getRegicideMultiplier() : 3;
        playSfx('playBreakShatter');
        schedule(function () {
          if (!container || !engine) return;
          playSfx('playChipClink', 2);
        }, 150);
        if (root.MidnightBarHost && root.MidnightBarHost.triggerBreakSplash) {
          if (result.winner === 'player') {
            root.MidnightBarHost.triggerBreakSplash('弑君 · REGICIDE! ×' + rMult2, '乞丐击穿国王 · 卷走 +' + result.chipDelta + '✦', '');
          } else {
            root.MidnightBarHost.triggerBreakSplash('遭汐弑君 · ×' + rMult2 + '!', '国王落入乞丐刀口 · ' + result.chipDelta + '✦', 'counter');
          }
        }
        updateXiSeat(result.winner === 'player' ? 'flustered' : 'playful', result.winner === 'player');
      } else {
        playSfx('playChipClink', Math.min(2, Math.abs(result.chipDelta)));
      }

      if (result.chipDelta > 0) {
        spawnFloat(container.querySelector('#ecard-player-chips'), '+' + result.chipDelta + '✦', 'good');
        if (mascots) mascots.trigger('both', 'happy', 2.6);
      } else if (result.chipDelta < 0) {
        spawnFloat(container.querySelector('#ecard-xi-chips'), '+' + Math.abs(result.chipDelta) + '✦', 'danger');
        if (mascots) mascots.trigger('claude', 'nervous', 2.2);
      }

      if (result.matchOver) {
        persistMatchSummary();
        schedule(showMatchEndingModal, 1150);
      }
    }

    function flipAndFeedback(result) {
      if (!container || !engine) return;
      var xiCard = container.querySelector('#ecard-xi-slot .ecard-board-card');
      var pCard = container.querySelector('#ecard-player-slot .ecard-board-card');
      if (xiCard && pCard && !isReducedMotion()) {
        xiCard.classList.remove('is-revealed', 'is-suspense');
        pCard.classList.remove('is-revealed', 'is-suspense');
        void xiCard.offsetWidth;
        schedule(function () {
          xiCard.classList.add('is-revealed');
          pCard.classList.add('is-revealed');
          applyShowdownFeedback(result);
          busy = false;
        }, 120);
      } else {
        applyShowdownFeedback(result);
        busy = false;
      }
    }

    function shouldTriggerSuspense(extraCritical) {
      if (!engine || suspenseUsedRound === engine.round) return false;
      var pot = engine.baseStake * engine.tideMultiplier;
      var matchPoint = (engine.playerChips <= pot || engine.xiChips <= pot);
      return !!(extraCritical || matchPoint || engine.tideMultiplier >= 3);
    }

    function runSuspenseThenReveal(isHighStakes, performFn) {
      var xiCard = container.querySelector('#ecard-xi-slot .ecard-board-card');
      var pCard = container.querySelector('#ecard-player-slot .ecard-board-card');
      var snd = getSound();
      if (isHighStakes && snd && typeof snd.playSuspenseReveal === 'function') {
        suspenseUsedRound = engine.round;
        if (xiCard) xiCard.classList.add('is-suspense');
        if (pCard) pCard.classList.add('is-suspense');
        snd.playSuspenseReveal(460, function () {
          if (!container || !engine) return;
          performFn();
        });
      } else {
        schedule(function () {
          if (!container || !engine) return;
          performFn();
        }, 85);
      }
    }

    function handleShowdown() {
      if (busy || !engine || engine.phase !== 'STANDOFF') return;
      busy = true;
      var highStakes = shouldTriggerSuspense(false);
      runSuspenseThenReveal(highStakes, function () {
        var res = engine.resolveShowdown();
        if (!res.ok) { busy = false; return; }
        renderAll();
        flipAndFeedback(res.result);
      });
    }

    function handlePlayerRaise() {
      if (busy || !engine || !engine.canRaiseNow()) return;
      playSfx('playChipClink', 2);
      busy = true;
      var speechEl = container.querySelector('#ecard-speech-text');
      if (speechEl) speechEl.textContent = '……接下了。一起翻开。';
      var res = engine.playerRaise();
      if (!res.ok) { busy = false; return; }
      if (res.xiFolded) {
        renderAll();
        updateXiSeat('flustered', true);
        if (root.MidnightBarHost && root.MidnightBarHost.triggerEyeCutIn) {
          root.MidnightBarHost.triggerEyeCutIn(res.result.xiSpeech, 'blush', 'BLUFF · 汐弃牌认怂');
        }
        spawnFloat(container.querySelector('#ecard-player-chips'), '诈走汐！+' + res.result.chipDelta + '✦', 'good');
        if (mascots) mascots.trigger('both', 'happy', 2.6);
        if (res.result.matchOver) {
          persistMatchSummary();
          schedule(showMatchEndingModal, 1250);
        }
        busy = false;
        return;
      }
      var highStakes = shouldTriggerSuspense(!!(res.result && (res.result.regicide || res.result.matchOver)));
      // 汐跟注硬接 -> 同步 3D 翻牌与反馈（仅高倍率/赛点加短悬念）
      runSuspenseThenReveal(highStakes, function () {
        renderAll();
        flipAndFeedback(res.result);
      });
    }

    function handlePlayerFold() {
      if (busy || !engine || engine.phase !== 'STANDOFF' || !engine.xiRaised) return;
      playSfx('playCardFlip');
      var res = engine.playerFold();
      if (!res.ok) return;
      renderAll();
      spawnFloat(container.querySelector('#ecard-player-chips'), String(res.result.chipDelta) + '✦ 止损', 'danger');
      if (res.result.matchOver) {
        persistMatchSummary();
        schedule(showMatchEndingModal, 1100);
      }
    }

    function handleContinueAfterDraw() {
      if (busy || !engine || engine.phase !== 'DRAW_PAUSE') return;
      playSfx('playCardFlip');
      engine.continueAfterDraw();
      renderAll();
      triggerMascotsForTurn();
    }

    function showDecreeAnnouncement() {
      if (!container || !engine || !engine.activeDecree) return;
      var dec = engine.activeDecree;
      playSfx('playCutInSting');
      if (root.MidnightBarHost && root.MidnightBarHost.triggerEyeCutIn) {
        root.MidnightBarHost.triggerEyeCutIn(dec.xiQuote, 'serious', 'RULE UPDATE · 临时约法');
      }
      var modal = container.querySelector('#ecard-decree-modal');
      if (!modal) return;
      var kicker = modal.querySelector('.ecard-decree-kicker');
      if (kicker) kicker.textContent = 'RULE UPDATE · 第 ' + engine.round + ' 轮海吧临时约法';
      var okBtn = modal.querySelector('#ecard-decree-ok');
      if (okBtn) okBtn.textContent = '接受约法 · 开始第 ' + engine.round + ' 轮 ▶';
      container.querySelector('#ecard-decree-name').textContent = dec.name;
      container.querySelector('#ecard-decree-quote').textContent = '汐：「' + dec.xiQuote + '」';
      container.querySelector('#ecard-decree-desc').textContent = dec.desc;
      modal.classList.remove('is-hidden');
    }

    function handleStartNextRound() {
      if (busy || !engine || engine.phase !== 'ROUND_OVER') return;
      engine.startNextRound();
      renderAll();
      if (engine.decreeJustAnnounced && engine.activeDecree) {
        engine.decreeJustAnnounced = false;
        showDecreeAnnouncement();
      }
      triggerMascotsForTurn();
    }

    function persistMatchSummary() {
      if (!engine || !root.MidnightProfile || !root.MidnightProfile.recordEcardMatch) return;
      var sum = engine.getMatchSummaryForProfile();
      root.MidnightProfile.recordEcardMatch(sum);
      if (root.MidnightBarHost && root.MidnightBarHost.syncSidebar) {
        root.MidnightBarHost.syncSidebar();
      }
    }

    /* ----------------------------------------------------------------------
       星月火漆 SHA-256 羊皮验印弹窗（支持真实浏览器 Web Crypto 一键现场验证）
       ---------------------------------------------------------------------- */
    function openAuditModal() {
      if (!container || !engine) return;
      var modal = container.querySelector('#ecard-audit-modal');
      var listEl = container.querySelector('#ecard-audit-list');
      listEl.innerHTML = '';

      var cardNames = { king: '国王 (king)', citizen: '农民 (citizen)', slave: '乞丐 (slave)' };
      engine.auditLog.forEach(function (item, idx) {
        var row = document.createElement('div');
        row.className = 'ecard-audit-item';
        row.dataset.auditIdx = String(idx);
        var badge = item.revealed
          ? '<span class="ecard-audit-badge is-ok" data-verify-badge>✓ 已揭晓 · 待验印</span>'
          : '<span class="ecard-audit-badge is-sealed">🔒 封蜡未启（已冻结）</span>';
        row.innerHTML =
          '<div class="ecard-audit-row-top">' +
            '<span class="ecard-audit-crest">R' + item.round + '-T' + item.turn + ' · ' + item.waxCrest + '</span>' +
            badge +
          '</div>' +
          '<div class="ecard-audit-mono">SHA-256: ' + item.hash + '</div>' +
          (item.revealed
            ? '<div class="ecard-audit-mono">明文原文: ' + item.payload + '（汐出 ' + (cardNames[item.xiCardId] || item.xiCardId) + '）</div>'
            : '<div class="ecard-audit-mono">封蜡时间: ' + new Date(item.sealedAt).toLocaleTimeString() + '（结算翻牌后公开盐值与原牌）</div>');
        listEl.appendChild(row);
      });

      modal.classList.remove('is-hidden');
    }

    function runLiveWebCryptoVerify() {
      if (!container || !engine) return;
      var items = container.querySelectorAll('#ecard-audit-list .ecard-audit-item');
      var hasSubtle = !!(root.crypto && root.crypto.subtle && typeof TextEncoder !== 'undefined');

      engine.auditLog.forEach(function (entry, idx) {
        if (!entry.revealed) return;
        var badge = items[idx] ? items[idx].querySelector('[data-verify-badge]') : null;
        if (!badge) return;

        if (hasSubtle) {
          var encoded = new TextEncoder().encode(entry.payload);
          root.crypto.subtle.digest('SHA-256', encoded).then(function (buf) {
            var arr = new Uint8Array(buf);
            var hex = '';
            for (var i = 0; i < arr.length; i++) hex += arr[i].toString(16).padStart(2, '0');
            if (hex === entry.hash) {
              badge.textContent = '✓ Web Crypto 逐字节一致';
            } else {
              badge.textContent = '✕ 校验异常';
            }
          }).catch(function () {
            var localOk = root.MidnightECardEngine.sha256Hex(entry.payload) === entry.hash;
            badge.textContent = localOk ? '✓ 本地 SHA-256 一致' : '✕ 校验异常';
          });
        } else {
          var ok = root.MidnightECardEngine.sha256Hex(entry.payload) === entry.hash;
          badge.textContent = ok ? '✓ 本地 SHA-256 一致' : '✕ 校验异常';
        }
      });
      playSfx('playWaxSeal', true);
    }

    function showMatchEndingModal() {
      if (!container || !engine) return;
      var modal = container.querySelector('#ecard-ending-modal');
      var win = engine.matchWinner === 'player';
      container.querySelector('#ecard-end-title').textContent = win
        ? '星月筹码归你 · 赢下今夜牌局！'
        : '筹码归汐 · 下回再讨回来';
      container.querySelector('#ecard-end-desc').textContent = win
        ? '「不错嘛，能在靠海这张桌上把我筹码赢走的人可不多。下一回我可要记着你今天的节奏来反制咯♪」'
        : '「哈哈，今晚这张丝绒桌归我管啦。不服的话随时坐下来再开一局，或者点开火漆验验看我有没有耍赖♪」';
      container.querySelector('#ecard-end-p').textContent = engine.playerChips + ' ✦';
      container.querySelector('#ecard-end-x').textContent = engine.xiChips + ' ✦';

      var stampEl = container.querySelector('#ecard-end-stamp');
      if (win && engine.realMidnightWindow && engine.midnightMode) {
        stampEl.textContent = '🌙 已点亮稀有印戳：【真 · 零时来客】（现实 23:50–00:10 零时局胜出）';
        stampEl.classList.remove('is-hidden');
      } else if (engine.midnightMode) {
        stampEl.textContent = '🕰️ 零时怀表高压局已结算（真实 23:50–00:10 胜出可点亮「真·零时来客」印戳）';
        stampEl.classList.remove('is-hidden');
      } else {
        stampEl.classList.add('is-hidden');
      }
      modal.classList.remove('is-hidden');
    }

    function startNewMatch(midnightFlag) {
      var past = (root.MidnightProfile && root.MidnightProfile.load) ? root.MidnightProfile.load().ecard : null;
      dealtRound = -1;
      suspenseUsedRound = -1;
      climaxLocked = false;
      engine.startMatch({
        midnightMode: midnightFlag,
        pastMemory: past
      });
      var endM = container.querySelector('#ecard-ending-modal');
      if (endM) endM.classList.add('is-hidden');
      playSfx('playWaxSeal', false);
      renderAll();
      triggerMascotsForTurn();
    }

    function open(opts) {
      var mountEl = document.getElementById('acts-root');
      if (!mountEl || !root.MidnightECardEngine) return;
      cleanup();
      if (root.MidnightActs && root.MidnightActs.cleanup) root.MidnightActs.cleanup();
      if (root.MidnightAct3UI && root.MidnightAct3UI.cleanup) root.MidnightAct3UI.cleanup();

      container = mountEl;
      if (root.MidnightBarHost && root.MidnightBarHost.enterActMode) {
        // 保留海吧真钢琴与海浪背景声场（和汐坐在自己酒馆里打牌！）
        root.MidnightBarHost.enterActMode();
      }

      engine = new root.MidnightECardEngine();
      mountEl.classList.remove('is-hidden');
      mountEl.innerHTML =
        '<div id="ecard-stage" class="ecard-stage">' +
          '<div class="ecard-bg-wrap" aria-hidden="true">' +
            '<img class="ecard-bg-img" src="assets/bg-card-table.webp" alt="">' +
            '<div class="ecard-candle-flicker"></div>' +
            '<div class="ecard-bg-vignette"></div>' +
          '</div>' +

          '<div id="ecard-xi-seat" class="ecard-xi-seat">' +
            '<img id="ecard-xi-img" class="ecard-xi-img" src="' + getSpriteUrl('playful') + '" alt="汐">' +
          '</div>' +

          '<!-- 前景牌桌实景遮挡层（精准沿 69.2% 胡桃木桌沿裁切，把汐腰部以下自然藏到桌后） -->' +
          '<div class="ecard-table-fg-wrap" aria-hidden="true">' +
            '<img class="ecard-bg-img ecard-table-fg" src="assets/bg-card-table.webp" alt="">' +
            '<div class="ecard-velvet-grain"></div>' +
          '</div>' +

          '<header class="ecard-topbar">' +
            '<div class="ecard-top-left">' +
              '<span class="ecard-pill is-title">✦ 国王 · 农民 · 乞丐</span>' +
              '<span id="ecard-round-pill" class="ecard-pill"></span>' +
              '<span id="ecard-decree-pill" class="ecard-pill is-decree is-hidden"></span>' +
              '<span id="ecard-serious-pill" class="ecard-pill is-serious is-hidden">★ 汐已认真 · 读心牌王</span>' +
              '<span id="ecard-mirror-pill" class="ecard-pill is-mirror is-hidden"></span>' +
            '</div>' +
            '<div class="ecard-top-right">' +
              '<button id="ecard-watch-btn" class="ecard-btn-pill" type="button" title="真实 23:50–00:10 自动开启零时局，也可手动拨针体验 ×2 起步"></button>' +
              '<button id="ecard-seal-btn" class="ecard-btn-pill is-seal-btn" type="button" title="打开星月火漆 SHA-256 验印卷轴"></button>' +
              '<button id="ecard-mute-btn" class="ecard-btn-pill" type="button"></button>' +
              '<button id="ecard-back-btn" class="ecard-btn-pill" type="button">← 回主吧台</button>' +
            '</div>' +
          '</header>' +

          '<div class="ecard-wings">' +
            '<aside class="ecard-left-wing">' +
              '<div class="ecard-chips-panel">' +
                '<div class="ecard-chip-row">' +
                  '<div class="ecard-chip-head"><span>你的星月筹码</span><strong id="ecard-player-chips">10 ✦</strong></div>' +
                  '<div id="ecard-player-pips" class="ecard-pips"></div>' +
                '</div>' +
                '<div class="ecard-chip-row">' +
                  '<div class="ecard-chip-head"><span>汐的星月筹码</span><strong id="ecard-xi-chips" class="is-xi">10 ✦</strong></div>' +
                  '<div id="ecard-xi-pips" class="ecard-pips"></div>' +
                '</div>' +
              '</div>' +
              '<div id="ecard-rule-strip" class="ecard-rule-strip">' +
                '<strong>克制：</strong>国王 ＞ 农民 ＞ 乞丐 ＞ 国王（<strong>弑君 ×3</strong>）<br>' +
                '<strong>潮汐：</strong>农民平局倍率 <strong>+1</strong>；翻牌前可加注诈唬' +
              '</div>' +
            '</aside>' +

            '<aside class="ecard-right-wing">' +
              '<div class="ecard-speech-box">' +
                '<span class="ecard-speech-tag">汐 · 海窗私房牌桌</span>' +
                '<p id="ecard-speech-text" class="ecard-speech-text"></p>' +
                '<p id="ecard-tell-note" class="ecard-tell-note is-hidden"></p>' +
                '<div id="ecard-tactic-reveal" class="ecard-tactic-reveal is-hidden"></div>' +
              '</div>' +
            '</aside>' +
          '</div>' +

          '<main class="ecard-arena">' +
            '<div class="ecard-slot-col">' +
              '<span class="ecard-slot-label">汐的暗牌</span>' +
              '<div id="ecard-xi-slot" class="ecard-table-slot"></div>' +
            '</div>' +

            '<div class="ecard-center-hub">' +
              '<div id="ecard-exposed-hint" class="ecard-exposed-hint is-hidden"></div>' +
              '<div id="ecard-tide-medallion" class="ecard-tide-medallion">' +
                '<span class="ecard-tide-kicker">TIDE MULTIPLIER · 潮汐倍率</span>' +
                '<strong id="ecard-tide-mult" class="ecard-tide-mult">×1</strong>' +
                '<div id="ecard-tide-sub" class="ecard-tide-sub"></div>' +
              '</div>' +
              '<div id="ecard-outcome-banner" class="ecard-outcome-banner is-hidden"></div>' +
              '<div id="ecard-action-bar" class="ecard-action-bar"></div>' +
            '</div>' +

            '<div class="ecard-slot-col">' +
              '<span class="ecard-slot-label">你的落牌</span>' +
              '<div id="ecard-player-slot" class="ecard-table-slot"></div>' +
            '</div>' +
          '</main>' +

          '<div class="ecard-pets-dock">' +
            '<div class="ecard-pet-cues">' +
              '<div id="ecard-claude-bubble" class="ecard-pet-bubble is-claude"></div>' +
              '<div id="ecard-gemini-bubble" class="ecard-pet-bubble is-gemini"></div>' +
            '</div>' +
            '<button id="ecard-pet-btn" class="ecard-pet-canvas-btn" type="button" title="Claude 诚实胆小 · Gemini 戏精爱演，点它们互动">' +
              '<canvas id="ecard-mascot-canvas" width="176" height="98"></canvas>' +
            '</button>' +
          '</div>' +

          '<div class="ecard-hand-dock">' +
            '<div id="ecard-hand-fan" class="ecard-hand-fan"></div>' +
          '</div>' +

          '<div id="ecard-fx-layer" class="ecard-fx-layer" aria-hidden="true"></div>' +

          '<!-- 第 3 轮下半场临时约法（局中改规则）翻牌公告弹窗 -->' +
          '<div id="ecard-decree-modal" class="ecard-modal-backdrop is-hidden">' +
            '<div class="ecard-modal-card ecard-decree-card">' +
              '<span class="ecard-decree-kicker">RULE UPDATE · 第 3 轮海吧临时约法</span>' +
              '<h3 id="ecard-decree-name" class="ecard-decree-title"></h3>' +
              '<p id="ecard-decree-quote" class="ecard-decree-quote"></p>' +
              '<div id="ecard-decree-desc" class="ecard-decree-desc"></div>' +
              '<div class="ecard-modal-actions" style="justify-content:center;">' +
                '<button id="ecard-decree-ok" class="ecard-act-btn is-primary" type="button">接受约法 · 继续下半场 ▶</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<!-- 星月火漆 SHA-256 羊皮验印弹窗 -->' +
          '<div id="ecard-audit-modal" class="ecard-modal-backdrop is-hidden">' +
            '<div class="ecard-modal-card">' +
              '<div class="ecard-modal-head">' +
                '<h3 class="ecard-modal-title">✦ 星月火漆 · 承诺揭示验印卷轴</h3>' +
                '<button id="ecard-audit-close" class="ecard-btn-pill" type="button">关闭</button>' +
              '</div>' +
              '<p class="ecard-audit-desc">每一手你还没落牌之前，汐就先把她的暗牌连同随机盐值计算 SHA-256 封入星月火漆；翻牌结算后公开原文，点下方按钮即可用浏览器原生 Web Crypto 现场逐手核对。</p>' +
              '<div id="ecard-audit-list" class="ecard-audit-list"></div>' +
              '<div class="ecard-modal-actions">' +
                '<button id="ecard-audit-verify-btn" class="ecard-act-btn is-primary" type="button">⚡ Web Crypto 现场验印</button>' +
                '<button id="ecard-audit-close-2" class="ecard-act-btn" type="button">收起卷轴</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<!-- 终局结算弹窗 -->' +
          '<div id="ecard-ending-modal" class="ecard-modal-backdrop is-hidden">' +
            '<div class="ecard-modal-card">' +
              '<div class="ecard-modal-head">' +
                '<h3 id="ecard-end-title" class="ecard-modal-title"></h3>' +
              '</div>' +
              '<p id="ecard-end-desc" class="ecard-audit-desc"></p>' +
              '<div class="ecard-end-score">' +
                '<div><span>你的筹码</span><strong id="ecard-end-p"></strong></div>' +
                '<div><span>汐的筹码</span><strong id="ecard-end-x"></strong></div>' +
              '</div>' +
              '<div id="ecard-end-stamp" class="ecard-end-stamp is-hidden"></div>' +
              '<div class="ecard-modal-actions">' +
                '<button id="ecard-end-audit" class="ecard-act-btn" type="button">🔍 核对全盘火漆</button>' +
                '<button id="ecard-end-again" class="ecard-act-btn is-primary" type="button">再来一局</button>' +
                '<button id="ecard-end-bar" class="ecard-act-btn" type="button">回到主吧台</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      // 共享主控的像素双宠渲染引擎（60fps 自动绘制到 #ecard-mascot-canvas）
      if (root.MidnightBarHost && root.MidnightBarHost.getMascots) {
        mascots = root.MidnightBarHost.getMascots();
      }

      // 绑定按钮事件
      mountEl.querySelector('#ecard-back-btn').addEventListener('click', leaveToBar);
      mountEl.querySelector('#ecard-end-bar').addEventListener('click', leaveToBar);
      mountEl.querySelector('#ecard-seal-btn').addEventListener('click', openAuditModal);
      mountEl.querySelector('#ecard-end-audit').addEventListener('click', openAuditModal);
      mountEl.querySelector('#ecard-audit-verify-btn').addEventListener('click', runLiveWebCryptoVerify);

      function closeAudit() { mountEl.querySelector('#ecard-audit-modal').classList.add('is-hidden'); }
      mountEl.querySelector('#ecard-audit-close').addEventListener('click', closeAudit);
      mountEl.querySelector('#ecard-audit-close-2').addEventListener('click', closeAudit);
      mountEl.querySelector('#ecard-decree-ok').addEventListener('click', function () {
        mountEl.querySelector('#ecard-decree-modal').classList.add('is-hidden');
        playSfx('playCardFlip');
      });

      mountEl.querySelector('#ecard-mute-btn').addEventListener('click', function () {
        var s = getSound();
        if (s && s.setMuted) {
          s.unlock();
          s.setMuted(!s.muted);
        }
        renderAll();
      });

      mountEl.querySelector('#ecard-watch-btn').addEventListener('click', function () {
        playSfx('playKeyUnlock');
        startNewMatch(!engine.midnightMode);
        spawnFloat(mountEl.querySelector('#ecard-tide-medallion'), engine.midnightMode ? '🕰️ 已拨至 00:00 · 倍率 ×2 起步' : '已切回常规潮汐局', '');
      });

      mountEl.querySelector('#ecard-end-again').addEventListener('click', function () {
        startNewMatch(engine.midnightMode);
      });

      mountEl.querySelector('#ecard-pet-btn').addEventListener('click', function () {
        playSfx('playPetChirp', Math.random() < 0.5 ? 'claude' : 'gemini');
        if (mascots) mascots.trigger('both', 'happy', 2.0);
      });

      // 键盘快捷键：1~5 出牌 / Enter 翻牌或下一手 / R 加注 / F 弃牌 / V 验印 / M 静音 / Esc 关弹窗
      keyHandler = function (e) {
        if (!container || container.classList.contains('is-hidden')) return;
        var decOpen = !container.querySelector('#ecard-decree-modal').classList.contains('is-hidden');
        if (decOpen) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            e.preventDefault();
            container.querySelector('#ecard-decree-modal').classList.add('is-hidden');
          }
          return;
        }
        var auditOpen = !container.querySelector('#ecard-audit-modal').classList.contains('is-hidden');
        if (e.key === 'Escape' && auditOpen) { closeAudit(); return; }
        if (auditOpen) return;

        if (e.key === 'm' || e.key === 'M') {
          var s = getSound();
          if (s && s.setMuted) { s.setMuted(!s.muted); renderAll(); }
          return;
        }
        if (e.key === 'v' || e.key === 'V') { openAuditModal(); return; }

        if (engine.phase === 'PICK_CARD' && e.key >= '1' && e.key <= '5') {
          var idx = Number(e.key) - 1;
          if (engine.playerHand[idx]) handlePickCard(engine.playerHand[idx].uid);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          if (engine.phase === 'STANDOFF') { e.preventDefault(); handleShowdown(); }
          else if (engine.phase === 'DRAW_PAUSE') { e.preventDefault(); handleContinueAfterDraw(); }
          else if (engine.phase === 'ROUND_OVER') { e.preventDefault(); handleStartNextRound(); }
          return;
        }
        if ((e.key === 'r' || e.key === 'R') && engine.phase === 'STANDOFF' && engine.canRaiseNow()) {
          handlePlayerRaise();
        } else if ((e.key === 'f' || e.key === 'F') && engine.phase === 'STANDOFF' && engine.xiRaised) {
          handlePlayerFold();
        }
      };
      document.addEventListener('keydown', keyHandler);

      var forceMid = opts && opts.midnightMode != null ? !!opts.midnightMode : undefined;
      startNewMatch(forceMid);
    }

    return {
      open: open,
      cleanup: cleanup
    };
  }

  root.MidnightECardUI = createECardUI();
})(typeof window !== 'undefined' ? window : globalThis);
