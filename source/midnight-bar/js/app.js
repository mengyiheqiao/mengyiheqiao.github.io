/* ==========================================================================
   《零时海吧 · 汐的夜半角落》v3.0 主控制器
   包含：两幕 2.5D 分层剧场、夜潮钢琴三层联动、鼠标犹豫捕捉与斜切 Cut-In 演出。
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.MIDNIGHT_BAR_DATA;
  var EngineClass = window.MidnightDuelEngine;
  var FX = window.MidnightFX;

  function $(id) {
    return document.getElementById(id);
  }

  function loadGuestMemory() {
    try {
      var raw = localStorage.getItem(DATA.meta.storageKey);
      return raw ? JSON.parse(raw) : { visits: 0, wins: 0, losses: 0, lastDrinkName: null, hasKey: false };
    } catch (e) {
      return { visits: 0, wins: 0, losses: 0, lastDrinkName: null, hasKey: false };
    }
  }

  function saveGuestMemory(mem) {
    try {
      localStorage.setItem(DATA.meta.storageKey, JSON.stringify(mem));
    } catch (e) {}
  }

  var state = {
    room: 'exterior',
    mode: 'explore',
    memory: loadGuestMemory(),
    hasSilverKey: false,
    bonusShells: 0,
    shellCollected: false,
    chosenDrink: null,
    activeBuff: null,
    drinkTasted: false,
    sugarClicks: 0,
    petClicks: 0,
    pianoTrack: 'clair-de-lune',
    pianoActive: true,
    seriousMode: false,

    engine: new EngineClass({ data: DATA }),
    sound: new FX.SoundStage(),
    ambient: null,
    targeting: null,
    busy: false,
    lastCoasterData: null,

    // 摄像机平滑视差
    camTargetX: 0,
    camTargetY: 0,
    camCurX: 0,
    camCurY: 0,
    keysDown: {},

    // 临时字幕队列
    captionQueue: [],
    captionSpeaker: '调查',
    captionChoices: null,
    captionOnComplete: null,

    // 牌桌鼠标犹豫捕捉传感
    hesitationTriggeredThisRound: false,
    hoverSwitchesThisRound: 0,
    lastHoveredSlot: null,
    hoverTimer: null,
    lastAromaSlot: null,
    lastSpikeAt: 0,
    cutinTimer: null
  };

  /* ------------------------------------------------------------------------
     初始化
     ------------------------------------------------------------------------ */
  function init() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('embed') === '1') {
      $('app').classList.add('is-embed');
    }

    if (state.memory.visits === 0) {
      state.memory.visits = 1;
      saveGuestMemory(state.memory);
    }
    state.hasSilverKey = !!state.memory.hasKey;

    if (state.memory.visits > 1) {
      $('visit-tag').textContent = '第 ' + state.memory.visits + ' 次造访';
    }

    state.ambient = new FX.AmbientCanvas($('ambient-canvas'));
    preloadSprites();
    bindCameraAndReticle();
    bindGlobalShortcuts();
    bindHudButtons();
    bindCounterProps();
    bindDuelControls();
    bindEndingControls();

    updatePianoPill();
    updateInventoryPill();
    enterRoom('exterior', false);
    startCameraLoop();
  }

  function preloadSprites() {
    var urls = [
      DATA.scenes.exterior,
      DATA.scenes.counter,
      DATA.scenes.counterFg,
      DATA.character.sprites.welcome,
      DATA.character.sprites.bartend,
      DATA.character.sprites.playful,
      DATA.character.sprites.tipsy,
      DATA.character.sprites.defeat,
      DATA.character.cutInEyes
    ];
    urls.forEach(function (src) {
      var img = new Image();
      img.src = src;
    });
  }

  /* ------------------------------------------------------------------------
     2.5D 摄像机视差 & 调查准星
     ------------------------------------------------------------------------ */
  function bindCameraAndReticle() {
    var reticle = $('dr-reticle');
    var viewport = $('diorama-viewport');

    document.addEventListener('pointermove', function (e) {
      var nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      var ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      state.camTargetX = Math.max(-1, Math.min(1, nx));
      state.camTargetY = Math.max(-1, Math.min(1, ny));

      if (e.pointerType === 'mouse' && state.mode === 'explore') {
        reticle.classList.remove('is-hidden');
        reticle.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0)';
        var hit = e.target && e.target.closest('.world-hotspot, .counter-prop');
        if (hit) {
          if (!reticle.classList.contains('is-locked')) {
            state.sound.playHoverTick();
          }
          reticle.classList.add('is-locked');
        } else {
          reticle.classList.remove('is-locked');
        }
      } else {
        reticle.classList.add('is-hidden');
      }
    });

    var touchStartX = null;
    var touchStartCam = 0;
    viewport.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartCam = state.camTargetX;
      }
    }, { passive: true });
    viewport.addEventListener('touchmove', function (e) {
      if (touchStartX !== null && e.touches.length === 1) {
        var dx = (e.touches[0].clientX - touchStartX) / Math.max(1, window.innerWidth);
        state.camTargetX = Math.max(-1, Math.min(1, touchStartCam - dx * 2.2));
      }
    }, { passive: true });
  }

  function startCameraLoop() {
    function step() {
      var keyPan = 0;
      if (state.keysDown['KeyA'] || state.keysDown['ArrowLeft']) keyPan -= 1;
      if (state.keysDown['KeyD'] || state.keysDown['ArrowRight']) keyPan += 1;
      if (keyPan !== 0) {
        state.camTargetX = Math.max(-1, Math.min(1, state.camTargetX + keyPan * 0.035));
      }

      var tgtX = state.mode === 'duel' ? state.camTargetX * 0.28 : state.camTargetX;
      var tgtY = state.mode === 'duel' ? 0.12 + state.camTargetY * 0.16 : state.camTargetY;

      state.camCurX += (tgtX - state.camCurX) * 0.11;
      state.camCurY += (tgtY - state.camCurY) * 0.11;

      var appEl = $('app');
      appEl.style.setProperty('--cam-x', state.camCurX.toFixed(4));
      appEl.style.setProperty('--cam-y', state.camCurY.toFixed(4));
      window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  function bindGlobalShortcuts() {
    document.addEventListener('keydown', function (e) {
      state.keysDown[e.code] = true;
      if (e.code === 'Tab' && state.mode === 'explore') {
        e.preventDefault();
        pulseHotspotScan();
      } else if ((e.code === 'Space' || e.code === 'Enter') && !$('vn-layer').classList.contains('is-hidden')) {
        if (!$('vn-choices').classList.contains('is-hidden')) return;
        e.preventDefault();
        advanceCaption();
      } else if (e.code === 'Escape' && !$('vn-layer').classList.contains('is-hidden')) {
        closeCaption();
      }
    });
    document.addEventListener('keyup', function (e) {
      state.keysDown[e.code] = false;
    });
  }

  function pulseHotspotScan() {
    state.sound.playCardFlip();
    var appEl = $('app');
    appEl.classList.toggle('is-scanning');
    if (appEl.classList.contains('is-scanning')) {
      clearTimeout(state.scanTimer);
      state.scanTimer = setTimeout(function () {
        appEl.classList.remove('is-scanning');
      }, 4500);
    }
  }

  /* ------------------------------------------------------------------------
     两幕空间切换（门外海堤 ↔ 全景海吧）
     ------------------------------------------------------------------------ */
  function enterRoom(roomName, withDolly) {
    closeCaption();
    state.mode = 'explore';
    state.room = roomName;
    clearHoverTimer();

    var appEl = $('app');
    appEl.setAttribute('data-room', roomName);
    appEl.setAttribute('data-mode', 'explore');
    appEl.classList.remove('is-scanning');
    $('duel-hud').classList.add('is-hidden');
    $('ending-overlay').classList.add('is-hidden');
    $('dr-reticle').classList.remove('is-hidden');

    var stage = $('diorama-stage');

    function applyRoom() {
      $('bg-exterior').classList.toggle('is-active', roomName === 'exterior');
      $('bg-counter').classList.toggle('is-active', roomName === 'counter');

      $('loc-name').textContent = roomName === 'exterior' ? '门外海堤' : '零时海吧 · 吧台';

      var backBtn = $('btn-room-back');
      if (roomName === 'counter') {
        backBtn.textContent = '← 退回门外海堤';
        backBtn.classList.remove('is-hidden');
      } else {
        backBtn.classList.add('is-hidden');
      }

      var isCounter = roomName === 'counter';
      $('plane-character').classList.toggle('is-hidden', !isCounter);
      $('plane-counter-fg').classList.toggle('is-hidden', !isCounter);

      if (isCounter) {
        setXiSprite('welcome', 'welcome');
        triggerStandeePopup();
      }

      if (state.ambient) state.ambient.setMode(roomName);
      state.sound.setIndoorMode(isCounter);
      renderHotspotsForRoom(roomName);
    }

    if (withDolly) {
      state.busy = true;
      stage.classList.add('is-dollying');
      setTimeout(function () {
        applyRoom();
        stage.classList.remove('is-dollying');
        state.busy = false;
      }, 380);
    } else {
      applyRoom();
    }
  }

  function triggerStandeePopup() {
    var wrap = $('xi-standee-wrap');
    wrap.classList.remove('is-popping');
    void wrap.offsetWidth;
    wrap.classList.add('is-popping');
  }

  function setXiSprite(spriteKey, moodAttr) {
    var wrap = $('xi-standee-wrap');
    var imgA = $('xi-img-a');
    var imgB = $('xi-img-b');
    var targetSrc = DATA.character.sprites[spriteKey] || DATA.character.sprites.welcome;

    var active = imgA.classList.contains('is-active') ? imgA : imgB;
    var standby = active === imgA ? imgB : imgA;
    if (active.getAttribute('src') !== targetSrc) {
      standby.setAttribute('src', targetSrc);
      standby.classList.add('is-active');
      active.classList.remove('is-active');
    }
    wrap.setAttribute('data-mood', moodAttr || spriteKey);
  }

  /* ------------------------------------------------------------------------
     弹丸论破斜切眼部特写横条 (Cut-In)
     ------------------------------------------------------------------------ */
  function triggerEyeCutIn(quoteText) {
    var el = $('dr-cutin');
    if (!el || !quoteText) return;
    $('cutin-quote').textContent = quoteText;
    el.classList.remove('is-hidden');
    var band = el.querySelector('.cutin-band');
    band.style.animation = 'none';
    void band.offsetWidth;
    band.style.animation = '';
    state.sound.playCutInSting();

    clearTimeout(state.cutinTimer);
    state.cutinTimer = setTimeout(function () {
      el.classList.add('is-hidden');
    }, 1220);
  }

  /* ------------------------------------------------------------------------
     热点渲染与互动
     ------------------------------------------------------------------------ */
  function renderHotspotsForRoom(roomName) {
    var container = $('plane-hotspots');
    container.innerHTML = '';
    var list = DATA.hotspots[roomName] || [];

    list.forEach(function (hs) {
      if (hs.id === 'hidden_shell') {
        $('prop-exterior-shell').classList.toggle('is-hidden', state.shellCollected);
      }

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-hotspot';
      btn.id = 'hs-' + hs.id;
      btn.setAttribute('data-kind', hs.kind);

      var depthScale = 1 + (hs.zPx || 0) / 180;
      btn.style.left = hs.xPct + '%';
      btn.style.top = hs.yPct + '%';
      btn.style.setProperty('--hs-pan-x', (-60 * depthScale).toFixed(1) + 'px');
      btn.style.setProperty('--hs-pan-y', (-18 * depthScale).toFixed(1) + 'px');

      btn.innerHTML =
        '<span class="hs-pin"></span>' +
        '<span class="hs-label">' +
          '<span class="hs-badge">' + hs.badge + '</span>' +
          '<span class="hs-text">' + hs.label + '</span>' +
        '</span>';

      btn.addEventListener('click', function () {
        if (state.busy) return;
        state.sound.unlock();
        handleHotspotClick(hs);
      });
      container.appendChild(btn);
    });
  }

  function handleHotspotClick(hs) {
    if (hs.kind === 'move' && hs.targetRoom) {
      if (hs.id === 'tavern_door') state.sound.playWindChime();
      else state.sound.playCardFlip();
      enterRoom(hs.targetRoom, true);
      return;
    }

    if (hs.id === 'wind_chime') {
      state.sound.playWindChime();
      showCaption(hs.label, hs.lines);
      return;
    }

    if (hs.id === 'hidden_shell') {
      state.sound.playRevealChime(false);
      if (!state.shellCollected) {
        state.shellCollected = true;
        state.bonusShells += 1;
        $('prop-exterior-shell').classList.add('is-hidden');
        updateInventoryPill();
        showCaption('拾取发现', hs.lines);
      } else {
        showCaption('石阶缝', hs.collectedLines);
      }
      return;
    }

    if (hs.actionType === 'inspectInnerDoor') {
      state.sound.playCardFlip();
      if (state.hasSilverKey) {
        setXiSprite('defeat', 'defeat');
        showCaption('暗木内门 · 银钥匙解锁', DATA.xiVoice.innerDoorUnlocked);
      } else {
        setXiSprite('welcome', 'welcome');
        showCaption('汐', DATA.xiVoice.innerDoorLocked, [
          { label: '那就坐下来陪你喝完这局', tag: '争夺钥匙', onSelect: startDuelMode },
          { label: '先在店里再转转', onSelect: closeCaption }
        ]);
      }
      return;
    }

    if (hs.actionType === 'touchSugarDish') {
      touchSugarAction();
      return;
    }

    if (hs.actionType === 'pokePixelPets') {
      pokePixelPetsAction();
      return;
    }

    if (hs.actionType === 'openPianoMenu') {
      openPianoSheetMenu();
      return;
    }

    if (hs.actionType === 'inspectOceanWindow') {
      state.sound.playCardFlip();
      var track = getCurrentPianoMeta();
      showCaption('拱形新月海窗', [DATA.xiVoice.oceanWindowLine], [
        {
          label: '推窗前往《夜潮》听完整演奏：《' + track.title + '》',
          tag: '/music/ ↗',
          href: '/music/?track=' + encodeURIComponent(track.id)
        },
        { label: '留在吧台', onSelect: closeCaption }
      ]);
      return;
    }

    if (hs.kind === 'talk') {
      talkToXiAtBar();
      return;
    }

    state.sound.playCardFlip();
    showCaption(hs.label, hs.lines);
  }

  function touchSugarAction() {
    state.sound.playHoverTick();
    var lines = DATA.xiVoice.sugarDishLines;
    var text = lines[state.sugarClicks % lines.length];
    state.sugarClicks += 1;
    setXiSprite('welcome', 'welcome');
    showCaption(DATA.character.name, [text]);
  }

  function pokePixelPetsAction() {
    state.sound.playCardFlip();
    var lines = DATA.xiVoice.petLines;
    var text = lines[state.petClicks % lines.length];
    state.petClicks += 1;
    showCaption('吧台角落', [text]);
  }

  function getCurrentPianoMeta() {
    for (var i = 0; i < DATA.pianoTracks.length; i++) {
      if (DATA.pianoTracks[i].id === state.pianoTrack) return DATA.pianoTracks[i];
    }
    return DATA.pianoTracks[0];
  }

  function updatePianoPill() {
    var pill = $('piano-pill');
    if (!state.pianoActive) {
      pill.textContent = '🎹 琴声暂歇';
      return;
    }
    var meta = getCurrentPianoMeta();
    pill.textContent = (meta.serious ? '🎹 ★ ' : '🎹 ') + meta.title.split(' · ')[0];
  }

  function openPianoSheetMenu() {
    state.sound.playCardFlip();
    var cur = getCurrentPianoMeta();
    var choices = DATA.pianoTracks.map(function (t) {
      return {
        label: (t.id === state.pianoTrack && state.pianoActive ? '✓ ' : '') + t.title + '（' + t.composer + '）',
        tag: t.tag,
        isSerious: !!t.serious,
        onSelect: function () {
          state.pianoTrack = t.id;
          state.pianoActive = true;
          state.seriousMode = !!t.serious;
          state.sound.setPianoTrack(t.id);
          updatePianoPill();
          if (t.serious) {
            setXiSprite('playful', 'playful');
            triggerEyeCutIn(t.xiLine);
          } else {
            setXiSprite('welcome', 'welcome');
          }
          showCaption(DATA.character.name, [t.xiLine]);
        }
      };
    });

    choices.push({
      label: '去《夜潮》听海平线自动钢琴完整版（当前：' + cur.title.split(' · ')[0] + '）',
      tag: '/music/ ↗',
      href: '/music/?track=' + encodeURIComponent(cur.id)
    });
    choices.push({
      label: state.pianoActive ? '先合上琴盖，只听海浪声' : '收起琴谱',
      onSelect: function () {
        if (state.pianoActive) {
          state.pianoActive = false;
          state.sound.setPianoTrack('off');
          updatePianoPill();
        }
        closeCaption();
      }
    });

    showCaption('旧立式钢琴 · 琴谱架', [
      '谱架上压着几份和外面《夜潮》同款的琴谱；最底下好像还垫着一页折角的黑色曲谱《This Game》。'
    ], choices);
  }

  function updateInventoryPill() {
    var parts = [];
    if (state.hasSilverKey) parts.push('🗝️ 内室银钥匙');
    if (state.bonusShells > 0) parts.push('🐚 +' + state.bonusShells);
    if (state.chosenDrink) parts.push('🍸 ' + state.chosenDrink.name);

    var pill = $('inventory-pill');
    if (parts.length > 0) {
      pill.textContent = parts.join(' · ');
      pill.classList.remove('is-hidden');
    } else {
      pill.classList.add('is-hidden');
    }
  }

  /* ------------------------------------------------------------------------
     临时下栏字幕系统
     ------------------------------------------------------------------------ */
  function showCaption(speaker, lines, choices, onComplete) {
    state.captionSpeaker = speaker || '调查';
    state.captionQueue = Array.isArray(lines) ? lines.slice() : [String(lines || '')];
    state.captionChoices = choices || null;
    state.captionOnComplete = onComplete || null;

    $('vn-layer').classList.remove('is-hidden');
    $('vn-choices').classList.add('is-hidden');
    renderCurrentCaption();
  }

  function renderCurrentCaption() {
    $('vn-speaker').textContent = state.captionSpeaker;
    $('vn-text').textContent = state.captionQueue[0] || '';

    var isLast = state.captionQueue.length <= 1;
    var hint = $('vn-step-hint');
    if (isLast && state.captionChoices && state.captionChoices.length > 0) {
      hint.textContent = '请选择';
      renderChoices(state.captionChoices);
    } else {
      hint.textContent = isLast ? '点击关闭 · 回到自由探索 ▼' : '点击继续 ▶';
      $('vn-choices').classList.add('is-hidden');
    }
  }

  function renderChoices(choices) {
    var box = $('vn-choices');
    box.innerHTML = '';
    choices.forEach(function (ch) {
      var el;
      if (ch.href) {
        el = document.createElement('a');
        el.href = ch.href;
        el.target = '_blank';
        el.rel = 'noopener';
      } else {
        el = document.createElement('button');
        el.type = 'button';
      }
      el.className = 'vn-choice-btn';
      el.innerHTML =
        '<span class="vn-choice-inner">' +
          (ch.tag ? '<span class="vn-choice-tag' + (ch.isSerious ? ' is-serious' : '') + '">' + ch.tag + '</span>' : '') +
          '<span>' + ch.label + '</span>' +
        '</span>';

      el.addEventListener('click', function (e) {
        e.stopPropagation();
        state.sound.playCardFlip();
        if (!ch.href) {
          box.classList.add('is-hidden');
          if (typeof ch.onSelect === 'function') ch.onSelect();
        }
      });
      box.appendChild(el);
    });
    box.classList.remove('is-hidden');
  }

  function advanceCaption() {
    if (!$('vn-choices').classList.contains('is-hidden')) return;
    if (state.captionQueue.length > 1) {
      state.captionQueue.shift();
      state.sound.playHoverTick();
      renderCurrentCaption();
    } else {
      var cb = state.captionOnComplete;
      closeCaption();
      if (typeof cb === 'function') cb();
    }
  }

  function closeCaption() {
    $('vn-layer').classList.add('is-hidden');
    $('vn-choices').classList.add('is-hidden');
    state.captionQueue = [];
    state.captionChoices = null;
    state.captionOnComplete = null;
  }

  /* ------------------------------------------------------------------------
     「汐」吧台对峙、情绪调酒实验与实体道具
     ------------------------------------------------------------------------ */
  function talkToXiAtBar() {
    setXiSprite('welcome', 'welcome');
    var firstLine = state.hasSilverKey
      ? DATA.xiVoice.firstEnter.withKeyReturn
      : (state.memory.visits > 1 ? DATA.xiVoice.firstEnter.regularReturn : DATA.xiVoice.firstEnter.lateNight);

    var choices = [
      {
        label: '直接开一局「三杯试饮」' + (state.seriousMode ? '（认真推演局）' : ''),
        tag: state.hasSilverKey ? '再赌一局' : '赢取钥匙',
        isSerious: state.seriousMode,
        onSelect: startDuelMode
      },
      {
        label: state.chosenDrink ? '再帮我换一杯别的试喝' : '先试一杯你的情绪实验特调',
        tag: '情绪试味',
        onSelect: openFreeDrinkOrderMenu
      },
      {
        label: '先看看店里再说',
        onSelect: closeCaption
      }
    ];
    showCaption(DATA.character.name, [firstLine, DATA.xiVoice.talkMenuIntro], choices);
  }

  function openFreeDrinkOrderMenu() {
    setXiSprite('welcome', 'welcome');
    var drinkChoices = DATA.welcomeDrinks.map(function (drink) {
      return {
        label: '「' + drink.moodLabel + '」→ 《' + drink.name + '》',
        tag: drink.badge,
        onSelect: function () {
          mixFreeWelcomeDrink(drink);
        }
      };
    });
    showCaption(DATA.character.name, [
      '现在什么状态？别遮遮掩掩的，酒这东西顺着当下情绪喝才对味。'
    ], drinkChoices);
  }

  function mixFreeWelcomeDrink(drink) {
    state.busy = true;
    state.chosenDrink = drink;
    state.activeBuff = drink.buff;
    state.drinkTasted = false;

    state.memory.lastDrinkName = drink.name;
    saveGuestMemory(state.memory);
    updateInventoryPill();

    setXiSprite('bartend', 'bartend');
    state.sound.playIceClink();
    setTimeout(function () { state.sound.playPour(); }, 260);

    var glassBtn = $('prop-welcome-glass');
    $('prop-welcome-svg').innerHTML = FX.GlassSVG.renderCocktailSVG(drink, 28);
    glassBtn.classList.remove('is-hidden');

    showCaption(DATA.character.name, [drink.mixLine]);

    setTimeout(function () {
      $('prop-welcome-svg').innerHTML = FX.GlassSVG.renderCocktailSVG(drink, 72);
      state.busy = false;
      showCaption(DATA.character.name, [
        drink.serveLine,
        '（星海特调放在前景吧台左手边了——直接点杯子就能喝。）'
      ]);
    }, 1000);
  }

  function tasteWelcomeCocktail() {
    if (!state.chosenDrink) return;
    state.sound.playRevealChime(false);
    $('prop-welcome-svg').innerHTML = FX.GlassSVG.renderCocktailSVG(state.chosenDrink, 18);

    if (!state.drinkTasted) {
      state.drinkTasted = true;
      setXiSprite('playful', 'playful');
      showCaption(DATA.character.name, [
        state.chosenDrink.afterTasteLine,
        DATA.xiVoice.duelChallengeLine + '（' + state.chosenDrink.buffTitle + '）'
      ], [
        { label: '坐下开局「三杯试饮」', tag: '对弈', onSelect: startDuelMode },
        { label: '喝完这杯再继续逛', onSelect: closeCaption }
      ]);
    } else {
      showCaption('空酒杯', ['杯底只剩融化的冰块，刚才那杯确实没那么冲口。']);
    }
  }

  function bindCounterProps() {
    $('prop-sugar-dish').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      touchSugarAction();
    });
    $('prop-pixel-pets').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      pokePixelPetsAction();
    });
    $('prop-welcome-glass').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      tasteWelcomeCocktail();
    });
    $('prop-tasting-set').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      startDuelMode();
    });
    $('vn-strip').addEventListener('click', function () {
      advanceCaption();
    });
  }

  function bindHudButtons() {
    $('btn-audio').addEventListener('click', function () {
      state.sound.unlock();
      var nextMute = !state.sound.muted;
      state.sound.setMuted(nextMute);
      this.textContent = nextMute ? '🔇 静音' : '🔊 声景';
      this.setAttribute('aria-pressed', String(nextMute));
    });

    $('btn-reset-cam').addEventListener('click', function () {
      state.sound.unlock();
      $('app').setAttribute('data-guest-tipsy', 'low');
      enterRoom('exterior', false);
    });

    $('btn-scan').addEventListener('click', function () {
      pulseHotspotScan();
    });

    $('btn-room-back').addEventListener('click', function () {
      if (state.busy) return;
      state.sound.playCardFlip();
      if (state.room === 'counter') enterRoom('exterior', true);
    });
  }

  /* ------------------------------------------------------------------------
     无框桌面博弈模式 + 鼠标犹豫捕捉
     ------------------------------------------------------------------------ */
  function startDuelMode() {
    closeCaption();
    state.mode = 'duel';
    state.targeting = null;
    resetRoundHesitation();

    $('app').setAttribute('data-mode', 'duel');
    $('app').classList.remove('is-scanning');
    $('dr-reticle').classList.add('is-hidden');
    $('ending-overlay').classList.add('is-hidden');
    $('duel-hud').classList.remove('is-hidden');

    var setup = state.engine.startMatch({
      welcomeBuff: state.activeBuff,
      bonusShells: state.bonusShells,
      seriousMode: state.seriousMode
    });

    $('duel-serious-badge').classList.toggle('is-hidden', !setup.seriousMode);

    var buffNames = {
      gentleBuffer: '温润护胃',
      trueNote: '澄明直觉：首轮真话',
      extraShell: '海螺馈赠 +1'
    };
    if (setup.resolvedBuff && buffNames[setup.resolvedBuff]) {
      $('duel-buff-badge').textContent = buffNames[setup.resolvedBuff];
      $('duel-buff-badge').classList.remove('is-hidden');
    } else {
      $('duel-buff-badge').classList.add('is-hidden');
    }

    var startMsg = setup.seriousMode
      ? '……既然你自己选了《This Game》作配乐，那这把我也认真算。看清酒单再盖盅。'
      : pickStartLine();
    renderDuelState(startMsg);
  }

  function resetRoundHesitation() {
    clearHoverTimer();
    state.hesitationTriggeredThisRound = false;
    state.hoverSwitchesThisRound = 0;
    state.lastHoveredSlot = null;
    state.lastAromaSlot = null;
    state.lastSpikeAt = 0;
  }

  function clearHoverTimer() {
    if (state.hoverTimer) {
      clearTimeout(state.hoverTimer);
      state.hoverTimer = null;
    }
  }

  function triggerHesitationRead(line) {
    if (state.hesitationTriggeredThisRound || state.mode !== 'duel') return;
    if (state.engine.phase !== 'CARD_AND_PICK' || state.targeting) return;
    state.hesitationTriggeredThisRound = true;
    clearHoverTimer();
    setXiSprite('playful', 'playful');
    $('duel-bubble-text').textContent = line;
    triggerEyeCutIn(line);
  }

  function pickStartLine() {
    var stage = state.engine.getXiStage();
    var arr = DATA.duelLines.roundStart[stage];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function updateXiDuelStandee() {
    var t = state.engine.xi.tipsy;
    if (t >= 75) setXiSprite('tipsy', 'tipsy');
    else if (t >= 35) setXiSprite('playful', 'playful');
    else setXiSprite('welcome', 'welcome');
  }

  function renderDuelState(speechText) {
    var eng = state.engine;
    $('duel-round-badge').textContent = '第 ' + eng.round + ' 轮';
    $('duel-shells-badge').textContent = '🐚 × ' + eng.guest.shells;

    $('guest-tipsy-val').textContent = eng.guest.tipsy + ' / 100°';
    $('xi-tipsy-val').textContent = eng.xi.tipsy + ' / 100°';
    $('guest-tipsy-bar').style.width = Math.min(100, eng.guest.tipsy) + '%';
    $('xi-tipsy-bar').style.width = Math.min(100, eng.xi.tipsy) + '%';

    var tipsyTier = eng.guest.tipsy >= 65 ? 'high' : (eng.guest.tipsy >= 35 ? 'mid' : 'low');
    $('app').setAttribute('data-guest-tipsy', tipsyTier);

    updateXiDuelStandee();
    if (speechText) {
      $('duel-bubble-text').textContent = speechText;
    }

    var menuEl = $('menu-chips');
    menuEl.innerHTML = '';
    eng.getPublicMenuSnapshot().forEach(function (item) {
      var chip = document.createElement('span');
      chip.className = 'drink-chip';
      chip.innerHTML = '<span class="drink-dot" style="background:' + item.color + ';"></span>' + item.name + ' · ' + item.abv + '°';
      menuEl.appendChild(chip);
    });

    var isPreview = eng.phase === 'PREVIEW_MENU';
    $('preview-controls').classList.toggle('is-hidden', !isPreview);
    $('btn-reroll-menu').disabled = eng.guest.shells <= 0;
    $('round-next-row').classList.toggle('is-hidden', eng.phase !== 'ROUND_END');
    $('btn-cancel-target').classList.toggle('is-hidden', !state.targeting);

    updateTablePrompt();
    renderCupsRow();
    renderHandGrid();
  }

  function updateTablePrompt() {
    var eng = state.engine;
    var promptEl = $('table-prompt');
    if (eng.phase === 'PREVIEW_MENU') {
      promptEl.textContent = '看清三杯底数后盖盅洗杯（或花海螺币换单）。';
    } else if (state.targeting) {
      if (state.targeting.mode === 'single_cup') {
        promptEl.textContent = '点击任意 1 只试饮盅发动【' + state.targeting.cardName + '】。';
      } else if (state.targeting.mode === 'two_cups') {
        promptEl.textContent = state.targeting.firstSlot === null
          ? '点击第 1 只想要调换位置的试饮盅。'
          : '已选定第 ' + (state.targeting.firstSlot + 1) + ' 号杯，再点第 2 只完成调换。';
      }
    } else if (eng.phase === 'DOUBLE_PICK_SECOND') {
      promptEl.textContent = eng.doublePickFirstSlot === null
        ? '【替你干了】：选第 1 只你要喝下的酒盅（共选 2 只）。'
        : '已选第 ' + (eng.doublePickFirstSlot + 1) + ' 号杯，请选第 2 只你要喝下的酒盅！';
    } else if (eng.phase === 'CARD_AND_PICK') {
      promptEl.textContent = eng.courtesyActive
        ? '汐已先拿走一杯，请从其余两杯里挑一杯干杯。'
        : '出牌区在下方，或直接点吧台上的试饮盅干杯。';
    } else if (eng.phase === 'ROUND_END') {
      promptEl.textContent = '本轮揭盅完毕。';
    }
  }

  function renderCupsRow() {
    var row = $('cups-row');
    row.innerHTML = '';
    var views = state.engine.getTableCupViews();
    var canClick = state.engine.phase === 'CARD_AND_PICK' || state.engine.phase === 'DOUBLE_PICK_SECOND';

    views.forEach(function (cup, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cup-slot';
      btn.dataset.slot = String(idx);

      var clickable = canClick && !cup.xiLocked && !(state.engine.phase === 'DOUBLE_PICK_SECOND' && cup.doublePickedFirst);
      if (state.targeting && cup.xiLocked) clickable = false;
      if (clickable) btn.classList.add('is-clickable');
      if (state.targeting && !cup.xiLocked) btn.classList.add('is-targeting');
      if (cup.doublePickedFirst || (state.targeting && state.targeting.firstSlot === idx)) {
        btn.classList.add('is-selected-first');
      }
      if (cup.xiLocked) btn.classList.add('is-xi-locked');

      var infoText = cup.inspected ? cup.revealedName + ' · ' + cup.revealedAbv + '°' : '待揭晓';
      var badges = '';
      if (cup.inspected) badges += '<span class="cup-tag is-known">明牌</span>';
      if (cup.notMaxTag) badges += '<span class="cup-tag is-known">非最烈</span>';
      if (cup.multiplier > 1) badges += '<span class="cup-tag is-spiked">×' + cup.multiplier + '</span>';
      if (cup.xiLocked) badges += '<span class="cup-tag is-xi">汐选定</span>';
      if (cup.doublePickedFirst) badges += '<span class="cup-tag is-guest">第1杯</span>';

      if (state.engine.phase === 'ROUND_END' && state.engine.lastOutcome) {
        var lo = state.engine.lastOutcome;
        if (lo.guestSlots.indexOf(idx) !== -1) badges += '<span class="cup-tag is-guest">你喝了</span>';
        if (lo.xiSlot === idx) badges += '<span class="cup-tag is-xi">汐喝了</span>';
      }

      btn.innerHTML =
        FX.GlassSVG.renderPorcelainCupSVG(cup) +
        '<div class="cup-slot-title">第 ' + (idx + 1) + ' 号杯</div>' +
        '<div class="cup-slot-info">' + infoText + '</div>' +
        '<div class="cup-badges">' + badges + '</div>';

      // 鼠标犹豫捕捉监听
      btn.addEventListener('pointerenter', function () {
        if (state.busy || state.hesitationTriggeredThisRound) return;
        if (state.engine.phase !== 'CARD_AND_PICK' || state.targeting) return;

        if (state.lastHoveredSlot !== null && state.lastHoveredSlot !== idx) {
          state.hoverSwitchesThisRound += 1;
          if (state.hoverSwitchesThisRound >= 4) {
            triggerHesitationRead(DATA.duelLines.hesitationLines.rapidHoverSwitch);
            return;
          }
        }
        state.lastHoveredSlot = idx;

        clearHoverTimer();
        var delay = (state.lastAromaSlot !== null && state.lastAromaSlot !== idx) ? 1600 : 2300;
        state.hoverTimer = setTimeout(function () {
          if (state.lastAromaSlot !== null && state.lastAromaSlot !== idx) {
            var lineA = DATA.duelLines.hesitationLines.afterInspectDodge
              .replace('{inspected}', String(state.lastAromaSlot + 1))
              .replace('{hovered}', String(idx + 1));
            triggerHesitationRead(lineA);
          } else {
            var lineB = DATA.duelLines.hesitationLines.longCupHover
              .replace('{hovered}', String(idx + 1));
            triggerHesitationRead(lineB);
          }
        }, delay);
      });

      btn.addEventListener('pointerleave', function () {
        clearHoverTimer();
      });

      btn.addEventListener('click', function () {
        clearHoverTimer();
        handleCupClick(idx);
      });
      row.appendChild(btn);
    });
  }

  function renderHandGrid() {
    var grid = $('hand-grid');
    grid.innerHTML = '';
    var eng = state.engine;
    var hand = eng.guest.hand;

    if (hand.length === 0) {
      grid.innerHTML = '<div style="color:var(--text-dim); font-size:0.8rem; padding:12px;">手牌已打完，直接点击吧台酒盅即可。</div>';
      return;
    }

    hand.forEach(function (card) {
      var check = eng.canPlayCard(card.uid);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-card';
      if (!check.ok) btn.classList.add('is-locked');
      if (state.targeting && state.targeting.cardUid === card.uid) btn.classList.add('is-active');
      var upgraded = card.upgradeAt !== null && eng.guest.tipsy >= card.upgradeAt;
      if (upgraded) btn.classList.add('is-upgraded');

      var reqLabel = card.minTipsy === 0 ? card.tier : card.tier + ' ' + card.minTipsy + '°+';
      if (upgraded) reqLabel = '进阶激活';

      btn.disabled = eng.phase !== 'CARD_AND_PICK' || state.busy || !check.ok;
      btn.title = check.ok ? card.detail : check.reason;
      btn.innerHTML =
        '<div class="skill-card-head">' +
          '<span class="skill-name">【' + card.name + '】</span>' +
          '<span class="skill-req">' + reqLabel + '</span>' +
        '</div>' +
        '<p class="skill-desc">' + (upgraded && card.upgradeHint ? card.upgradeHint : card.summary) + '</p>';

      btn.addEventListener('click', function () {
        handleCardClick(card);
      });
      grid.appendChild(btn);
    });
  }

  function bindDuelControls() {
    $('btn-reroll-menu').addEventListener('click', function () {
      if (state.busy) return;
      var res = state.engine.rerollMenu();
      if (res.ok) {
        state.sound.playCardFlip();
        renderDuelState('行，换一轮配比。');
      }
    });

    $('btn-lock-shuffle').addEventListener('click', function () {
      if (state.busy) return;
      runShuffleSequence();
    });

    $('btn-cancel-target').addEventListener('click', function () {
      state.targeting = null;
      renderDuelState();
    });

    $('btn-next-round').addEventListener('click', function () {
      if (state.busy) return;
      state.sound.playCardFlip();
      resetRoundHesitation();
      state.engine.nextRound();
      renderDuelState(pickStartLine());
    });

    $('btn-leave-table').addEventListener('click', function () {
      clearHoverTimer();
      $('app').setAttribute('data-guest-tipsy', 'low');
      enterRoom('counter', false);
    });
  }

  function runShuffleSequence() {
    state.busy = true;
    resetRoundHesitation();
    var turn = state.engine.shuffleAndBeginTurn();
    if (!turn.ok) {
      state.busy = false;
      return;
    }

    var els = $('cups-row').querySelectorAll('.cup-slot');
    var chain = Promise.resolve();
    turn.swapPairs.forEach(function (pair) {
      chain = chain.then(function () {
        state.sound.playCupSlide();
        return FX.CupAnimator.animateSwap(els[pair[0]], els[pair[1]], 350);
      });
    });

    chain.then(function () {
      var speech = turn.whisper.text;
      if (turn.xiAction) {
        speech += ' （顺手：' + turn.xiAction.line + '）';
        triggerEyeCutIn(turn.xiAction.line);
      }
      renderDuelState(speech);

      if (turn.xiAction && turn.xiAction.type === 'xi_swap') {
        var curEls = $('cups-row').querySelectorAll('.cup-slot');
        state.sound.playCupSlide();
        return FX.CupAnimator.animateSwap(curEls[turn.xiAction.slotA], curEls[turn.xiAction.slotB], 400);
      }
    }).then(function () {
      state.busy = false;
      renderDuelState();
    });
  }

  function handleCardClick(card) {
    if (state.busy || state.engine.phase !== 'CARD_AND_PICK') return;
    clearHoverTimer();
    state.sound.playCardFlip();

    if (state.targeting && state.targeting.cardUid === card.uid) {
      state.targeting = null;
      renderDuelState();
      return;
    }

    if (card.targetMode === 'none' || card.targetMode === 'double_pick') {
      var res = state.engine.playCard(card.uid, {});
      if (res.ok) {
        if (card.id === 'courtesy' || card.id === 'doubleToast') {
          triggerEyeCutIn(res.reactionLine);
        }
        renderDuelState(res.reactionLine);
      }
      return;
    }

    state.targeting = {
      cardUid: card.uid,
      cardId: card.id,
      cardName: card.name,
      mode: card.targetMode,
      firstSlot: null
    };
    renderDuelState();
  }

  function handleCupClick(slotIndex) {
    if (state.busy) return;

    if (state.targeting) {
      var tgt = state.targeting;
      if (tgt.mode === 'single_cup') {
        var r1 = state.engine.playCard(tgt.cardUid, { slot: slotIndex });
        if (r1.ok) {
          state.targeting = null;
          state.sound.playRevealChime(false);
          var msg = r1.reactionLine;
          if (r1.cardId === 'aroma') {
            state.lastAromaSlot = slotIndex;
            msg += ' —— 第 ' + (slotIndex + 1) + ' 号杯是《' + r1.revealedName + '》（' + r1.revealedAbv + '°）。';
          } else if (r1.cardId === 'spike') {
            state.lastSpikeAt = Date.now();
          }
          renderDuelState(msg);
        }
        return;
      }

      if (tgt.mode === 'two_cups') {
        if (tgt.firstSlot === null) {
          tgt.firstSlot = slotIndex;
          state.sound.playCardFlip();
          renderDuelState();
          return;
        }
        if (tgt.firstSlot === slotIndex) {
          tgt.firstSlot = null;
          renderDuelState();
          return;
        }
        var slotA = tgt.firstSlot;
        var slotB = slotIndex;
        var r2 = state.engine.playCard(tgt.cardUid, { slotA: slotA, slotB: slotB });
        if (r2.ok) {
          state.targeting = null;
          state.busy = true;
          state.sound.playCupSlide();
          var fastAfterSpike = state.lastSpikeAt && (Date.now() - state.lastSpikeAt < 4500);
          var els = $('cups-row').querySelectorAll('.cup-slot');
          FX.CupAnimator.animateSwap(els[slotA], els[slotB], 400).then(function () {
            state.busy = false;
            var swapMsg = fastAfterSpike ? DATA.duelLines.hesitationLines.fastSpikeSwap : r2.reactionLine;
            if (fastAfterSpike && !state.hesitationTriggeredThisRound) {
              state.hesitationTriggeredThisRound = true;
              triggerEyeCutIn(swapMsg);
            }
            renderDuelState(swapMsg);
          });
        }
        return;
      }
    }

    var outcome = state.engine.selectCup(slotIndex);
    if (!outcome.ok) return;

    if (outcome.step === 'first_selected') {
      state.sound.playCardFlip();
      renderDuelState();
      return;
    }

    state.sound.playRevealChime(outcome.guestDelta >= 32 || outcome.xiDelta >= 32);
    if (outcome.guestTipsy >= 75) {
      setTimeout(function () { state.sound.playHeartbeatSoft(); }, 250);
    }

    var buffNote = outcome.buffTriggered ? '（《晚潮热托迪》缓冲了 8°）' : '';
    var summary =
      '干杯。你 +' + outcome.guestDelta + '°' + buffNote +
      '，汐 +' + outcome.xiDelta + '°。' +
      outcome.reactionLine;

    if (outcome.matchOver) {
      state.busy = true;
      renderDuelState(summary);
      setTimeout(function () {
        state.busy = false;
        showEndingOverlay(outcome.matchResult);
      }, 1400);
    } else {
      renderDuelState(summary);
    }
  }

  /* ------------------------------------------------------------------------
     结局密钥签浮层
     ------------------------------------------------------------------------ */
  function showEndingOverlay(result) {
    clearHoverTimer();
    var endCfg = DATA.duelLines.endings;
    var isWin = result && result.winner === 'guest';
    var cardEl = $('ending-card');
    cardEl.classList.toggle('is-serious-win', !!(isWin && result.seriousWin));

    if (isWin) {
      state.memory.wins = (state.memory.wins || 0) + 1;
      state.memory.hasKey = true;
      state.hasSilverKey = true;
      saveGuestMemory(state.memory);
      updateInventoryPill();
      setXiSprite('defeat', 'defeat');

      $('ending-tag').textContent = result.seriousWin ? '认真推演局 · 密钥让渡' : '胜负已分 · 银钥匙入手';
      $('ending-title').textContent = endCfg.guestWin.title;
      if (result.seriousWin) {
        $('ending-dialogue').textContent = endCfg.guestWin.seriousLine;
      } else {
        $('ending-dialogue').textContent = result.overkill ? endCfg.guestWin.overkillLine : endCfg.guestWin.normalLine;
      }

      var quotes = DATA.duelLines.coasterQuotes;
      var quote = quotes[Math.floor(Math.random() * quotes.length)];
      var dateStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
      var drinkName = state.chosenDrink ? state.chosenDrink.name : '未饮迎宾酒';
      var metaLine = (result.seriousWin ? '星月黑金密钥 · ' : '银钥匙凭证 · ') +
        '特调《' + drinkName + '》 · ' + result.roundsPlayed + ' 轮 · 汐 ' + result.xiTipsy + '°';

      state.lastCoasterData = {
        dateStr: dateStr,
        quote: quote,
        metaLine: metaLine,
        seriousWin: !!result.seriousWin
      };
      $('coaster-head-title').textContent = result.seriousWin ? '零时海吧 · 星月黑金密钥签' : '零时海吧 · 通行密钥签';
      $('coaster-date').textContent = dateStr;
      $('coaster-quote').textContent = quote;
      $('coaster-meta').textContent = metaLine;
      $('coaster-preview').classList.remove('is-hidden');
      $('btn-download-coaster').classList.remove('is-hidden');
    } else {
      state.memory.losses = (state.memory.losses || 0) + 1;
      saveGuestMemory(state.memory);
      setXiSprite('welcome', 'welcome');

      $('ending-tag').textContent = '规矩如此';
      $('ending-title').textContent = endCfg.guestLoss.title;
      $('ending-dialogue').textContent = endCfg.guestLoss.line;
      $('coaster-preview').classList.add('is-hidden');
      $('btn-download-coaster').classList.add('is-hidden');
    }

    $('ending-overlay').classList.remove('is-hidden');
  }

  function exportCoasterPNG() {
    if (!state.lastCoasterData) return;
    var isSerious = state.lastCoasterData.seriousWin;
    var c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    var ctx = c.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, isSerious ? '#0b1020' : '#141925');
    grad.addColorStop(1, isSerious ? '#181c30' : '#231b17');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    ctx.strokeStyle = isSerious ? 'rgba(109, 165, 255, 0.72)' : 'rgba(232, 169, 91, 0.58)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 904, 484);

    ctx.fillStyle = isSerious ? '#78b0ff' : '#e8a95b';
    ctx.font = '600 28px Georgia, "Songti SC", serif';
    ctx.fillText(isSerious ? '零时海吧 · 星月黑金密钥签' : '零时海吧 · 通行密钥签', 74, 108);

    ctx.textAlign = 'right';
    ctx.font = '22px "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(244, 239, 230, 0.72)';
    ctx.fillText(state.lastCoasterData.dateStr, 886, 108);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4efe6';
    ctx.font = '30px Georgia, "Songti SC", serif';
    wrapCanvasText(ctx, state.lastCoasterData.quote, 74, 235, 812, 48);

    ctx.fillStyle = 'rgba(244, 239, 230, 0.68)';
    ctx.font = '21px "PingFang SC", sans-serif';
    ctx.fillText(state.lastCoasterData.metaLine, 74, 412);

    ctx.fillStyle = isSerious ? '#78b0ff' : '#e8a95b';
    ctx.textAlign = 'right';
    ctx.font = 'italic 22px Georgia, "Songti SC", serif';
    ctx.fillText('—— ' + DATA.character.name + ' · 🗝️', 886, 462);

    var a = document.createElement('a');
    a.download = 'midnight-bar-key-' + Date.now() + '.png';
    a.href = c.toDataURL('image/png');
    a.click();
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    var chars = text.split('');
    var line = '';
    var curY = y;
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, curY);
        line = chars[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }

  function bindEndingControls() {
    $('btn-download-coaster').addEventListener('click', exportCoasterPNG);
    $('btn-play-again').addEventListener('click', function () {
      state.sound.playCardFlip();
      startDuelMode();
    });
    $('btn-back-to-bar').addEventListener('click', function () {
      $('app').setAttribute('data-guest-tipsy', 'low');
      enterRoom('counter', false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
