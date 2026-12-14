/* ==========================================================================
   《零时海吧 · 汐的夜半角落》v4.1 主控制器
   正统《弹丸论破》2.5D 分层立体纸箱剧场：
   - 门外海堤 ↔ 侧厅与内门 ↔ 主吧台(汐+真胡桃木前景遮挡+双宠) ↔ 钢琴与海窗
   - 9 态汐纸板立牌（90° 翻起弹出、无胸口热点、悬停暖金描光）
   - 会动的吉祥物双宠实时画布 + 真钢琴 Salamander MIDI 空间声场 + 翻牌博弈
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.MIDNIGHT_BAR_DATA;
  var EngineClass = window.MidnightDuelEngine;
  var FX = window.MidnightFX;
  var MascotClass = window.MidnightMascots.MascotStage;
  var DioramaClass = window.MidnightDiorama25D.Diorama25D;

  function $(id) {
    return document.getElementById(id);
  }

  function loadPersistentMemory() {
    try {
      var raw = localStorage.getItem(DATA.meta.storageKey);
      return raw ? JSON.parse(raw) : { visits: 0, wins: 0, losses: 0, lastDrinkName: null };
    } catch (e) {
      return { visits: 0, wins: 0, losses: 0, lastDrinkName: null };
    }
  }

  function savePersistentMemory(mem) {
    try {
      localStorage.setItem(DATA.meta.storageKey, JSON.stringify(mem));
    } catch (e) {}
  }

  function loadSessionState() {
    try {
      var raw = sessionStorage.getItem(DATA.meta.sessionKey);
      return raw ? JSON.parse(raw) : {
        doorDiscovered: false,
        askedDoorBeforeWin: false,
        beatenXi: false,
        spottedKey: false,
        hasSilverKey: false,
        studyOpened: false,
        shellCollected: false,
        askedTopics: {}
      };
    } catch (e) {
      return {
        doorDiscovered: false,
        askedDoorBeforeWin: false,
        beatenXi: false,
        spottedKey: false,
        hasSilverKey: false,
        studyOpened: false,
        shellCollected: false,
        askedTopics: {}
      };
    }
  }

  function saveSessionState() {
    try {
      sessionStorage.setItem(DATA.meta.sessionKey, JSON.stringify({
        doorDiscovered: state.doorDiscovered,
        askedDoorBeforeWin: state.askedDoorBeforeWin,
        beatenXi: state.beatenXi,
        spottedKey: state.spottedKey,
        hasSilverKey: state.hasSilverKey,
        studyOpened: state.studyOpened,
        shellCollected: state.shellCollected,
        askedTopics: state.askedTopics
      }));
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'midnight-bar:sync' }, '*');
      }
    } catch (e) {}
  }

  var state = {
    room: 'exterior', // exterior | lounge | counter | piano
    mode: 'explore',  // explore | duel
    memory: loadPersistentMemory(),
    doorDiscovered: false,
    askedDoorBeforeWin: false,
    beatenXi: false,
    spottedKey: false,
    hasSilverKey: false,
    studyOpened: false,
    askedTopics: {},
    bonusShells: 0,
    shellCollected: false,
    chosenDrink: null,
    activeBuff: null,
    drinkTasted: false,
    sugarClicks: 0,
    claudeClicks: 0,
    geminiClicks: 0,
    pianoTrack: 'clair-de-lune',
    pianoActive: true,
    seriousMode: false,

    engine: new EngineClass({ data: DATA }),
    sound: new FX.SoundStage(),
    mascots: null,
    diorama: null,
    ambient: null,

    targeting: null,
    busy: false,
    lastCoasterData: null,
    lastResultWasLoss: false,
    xiFlippedCard: null,

    captionQueue: [],
    captionSpeaker: '调查',
    captionChoices: null,
    captionOnComplete: null,
    studyStep: 0,

    hesitationTriggeredThisRound: false,
    hoverSwitchesThisRound: 0,
    lastHoveredSlot: null,
    hoverTimer: null,
    touchHoldTimer: null,
    lastAromaSlot: null,
    lastSpikeAt: 0,
    cutinTimer: null,
    breakSplashTimer: null,
    seriousTimerId: null,
    seriousTimeLeft: 8.0,
    montyTimerId: null,
    montyTimeLeft: 6.0,
    idleWhisperTimer: null,
    idleWhisperIdx: 0
  };

  /* ------------------------------------------------------------------------
     初始化
     ------------------------------------------------------------------------ */
  function init() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('embed') === '1') {
      $('app').classList.add('is-embed');
    }
    if (params.get('host') === 'blog' && window.parent && window.parent !== window) {
      $('app').classList.add('is-blog-host');
      var backLink = document.querySelector('.back-home-link');
      if (backLink) {
        backLink.textContent = '← 回到博客';
        backLink.addEventListener('click', function (ev) {
          ev.preventDefault();
          window.parent.postMessage({ type: 'midnight-bar:close' }, '*');
        });
      }
    }

    state.memory.visits = (state.memory.visits || 0) + 1;
    savePersistentMemory(state.memory);

    var sess = loadSessionState();
    state.doorDiscovered = !!sess.doorDiscovered;
    state.askedDoorBeforeWin = !!sess.askedDoorBeforeWin;
    state.beatenXi = !!sess.beatenXi;
    state.spottedKey = !!sess.spottedKey;
    state.hasSilverKey = !!sess.hasSilverKey;
    state.studyOpened = !!sess.studyOpened;
    state.shellCollected = !!sess.shellCollected;
    state.askedTopics = sess.askedTopics || {};
    if (state.shellCollected) state.bonusShells = 1;

    if (state.memory.visits > 1) {
      $('visit-tag').textContent = '第 ' + state.memory.visits + ' 次造访';
    }

    state.ambient = new FX.AmbientCanvas($('ambient-canvas'));
    state.mascots = new MascotClass();

    state.diorama = new DioramaClass({
      stageEl: $('diorama-stage'),
      viewportEl: $('diorama-viewport'),
      appEl: $('app'),
      onFootstep: function (isWood) {
        state.sound.playFootstep(isWood);
      },
      onEdgeSwitch: handleEdgeSwitch,
      onCameraMove: handleCameraSpatialAudio
    });

    preloadAssets();
    bindReticle();
    bindGlobalShortcuts();
    bindHudButtons();
    bindCounterProps();
    bindMobileJoystick();
    bindDuelControls();
    bindEndingControls();
    bindStudyCutscene();
    startMascotRenderLoop();

    updatePianoPill();
    updateInventoryPill();
    updateObjectivePill();
    enterRoom('exterior', false);
  }

  function preloadAssets() {
    var urls = [
      DATA.scenes.exterior, DATA.scenes.counter, DATA.scenes.counterFg,
      DATA.scenes.barAngle, DATA.scenes.piano, DATA.scenes.innerStudy, DATA.scenes.xiSmile,
      DATA.assets.duelCardBack, DATA.assets.duelCup,
      DATA.character.cutIns.cool, DATA.character.cutIns.serious, DATA.character.cutIns.blush
    ];
    Object.keys(DATA.character.sprites).forEach(function (k) {
      urls.push(DATA.character.sprites[k]);
    });
    urls.forEach(function (u) {
      var img = new Image();
      img.src = u;
    });
  }

  /* ------------------------------------------------------------------------
     弹丸调查准星 & 全局快捷键
     ------------------------------------------------------------------------ */
  function bindReticle() {
    var reticle = $('dr-reticle');
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && state.mode === 'explore') {
        reticle.classList.remove('is-hidden');
        reticle.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0)';
        var hit = e.target && e.target.closest('.world-hotspot, .counter-prop, .standee-wrap, .edge-nav-btn');
        if (hit) {
          if (!reticle.classList.contains('is-locked')) state.sound.playHoverTick();
          reticle.classList.add('is-locked');
        } else {
          reticle.classList.remove('is-locked');
        }
      } else {
        reticle.classList.add('is-hidden');
      }
    });
  }

  function bindGlobalShortcuts() {
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Tab' && state.mode === 'explore') {
        e.preventDefault();
        pulseHotspotScan();
      } else if ((e.code === 'Space' || e.code === 'Enter') && !$('vn-layer').classList.contains('is-hidden')) {
        if (!$('vn-choices').classList.contains('is-hidden')) return;
        e.preventDefault();
        advanceCaption();
      } else if (e.code === 'Escape') {
        if (!$('cg-modal').classList.contains('is-hidden')) {
          $('cg-modal').classList.add('is-hidden');
        } else if (!$('vn-layer').classList.contains('is-hidden')) {
          closeCaption();
        }
      }
    });

    $('vn-strip').addEventListener('click', function () {
      advanceCaption();
    });
  }

  function pulseHotspotScan() {
    state.sound.unlock();
    state.sound.playCardFlip();
    var appEl = $('app');
    appEl.classList.toggle('is-scanning');
    if (appEl.classList.contains('is-scanning')) {
      clearTimeout(state.scanTimer);
      state.scanTimer = setTimeout(function () {
        appEl.classList.remove('is-scanning');
      }, 4800);
    }
  }

  /* ------------------------------------------------------------------------
     移动端虚拟摇杆
     ------------------------------------------------------------------------ */
  function bindMobileJoystick() {
    var joy = $('mobile-joystick');
    var knob = $('joy-knob');
    if (!joy || !knob) return;
    var activeId = null;
    var centerX = 0;
    var centerY = 0;
    var maxR = 32;

    function resetJoy() {
      activeId = null;
      knob.style.transform = 'translate3d(0, 0, 0)';
      if (state.diorama) state.diorama.setJoystick(0, 0);
    }

    joy.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      state.sound.unlock();
      activeId = e.pointerId;
      var rect = joy.getBoundingClientRect();
      centerX = rect.left + rect.width * 0.5;
      centerY = rect.top + rect.height * 0.5;
      try { joy.setPointerCapture(e.pointerId); } catch (err) {}
    });

    joy.addEventListener('pointermove', function (e) {
      if (activeId !== e.pointerId) return;
      e.stopPropagation();
      var dx = e.clientX - centerX;
      var dy = e.clientY - centerY;
      var dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
      if (state.diorama) state.diorama.setJoystick(dx / maxR, dy / maxR);
    });

    joy.addEventListener('pointerup', resetJoy);
    joy.addEventListener('pointercancel', resetJoy);
  }

  /* ------------------------------------------------------------------------
     四视角空间切换（门外海堤 ↔ 侧厅内门 ↔ 主吧台·汐 ↔ 钢琴海窗）
     ------------------------------------------------------------------------ */
  function handleEdgeSwitch(dir) {
    if (state.busy || state.mode !== 'explore') return;
    if (!$('vn-layer').classList.contains('is-hidden')) return;
    var cfg = DATA.rooms[state.room];
    if (!cfg) return;
    var target = dir === 'left' ? cfg.leftRoom : cfg.rightRoom;
    if (!target) return;
    state.sound.playFootstep(true);
    enterRoom(target, true, dir === 'left' ? 0.55 : -0.55);
  }

  function handleCameraSpatialAudio(panX) {
    if (state.room === 'piano') {
      state.sound.setPianoProximity(1.0);
    } else if (state.room === 'counter') {
      // 往右边钢琴方向走时，真实钢琴声渐变响亮！
      state.sound.setPianoProximity(Math.max(0.25, Math.min(0.85, 0.45 + panX * 0.35)));
    } else if (state.room === 'lounge') {
      state.sound.setPianoProximity(0.28);
    } else {
      state.sound.setPianoProximity(0.15);
    }
  }

  function enterRoom(roomName, withTransition, entryBiasX) {
    closeCaption();
    state.mode = 'explore';
    state.room = roomName;
    clearHoverTimer();
    clearTouchHoldTimer();
    stopIdleWhispers();

    var appEl = $('app');
    appEl.setAttribute('data-room', roomName);
    appEl.setAttribute('data-mode', 'explore');
    appEl.classList.remove('is-scanning');
    $('duel-hud').classList.add('is-hidden');
    $('ending-overlay').classList.add('is-hidden');
    $('study-cutscene').classList.add('is-hidden');
    $('monty-overlay').classList.add('is-hidden');
    $('clash-overlay').classList.add('is-hidden');
    appEl.removeAttribute('data-climax');
    stopSeriousTimer();
    stopMontyTimer();

    function applyRoom() {
      var cfg = DATA.rooms[roomName] || DATA.rooms.exterior;
      var isIndoor = roomName !== 'exterior';
      var isCounter = roomName === 'counter';

      $('bg-exterior').classList.toggle('is-active', roomName === 'exterior');
      $('bg-lounge').classList.toggle('is-active', roomName === 'lounge');
      $('bg-counter').classList.toggle('is-active', roomName === 'counter');
      $('bg-piano').classList.toggle('is-active', roomName === 'piano');

      $('loc-name').textContent = cfg.name;
      $('btn-room-back').classList.toggle('is-hidden', !isIndoor);
      $('room-minimap').classList.toggle('is-hidden', !isIndoor);

      // Update minimap active pill
      var miniBtns = $('room-minimap').querySelectorAll('.mini-room-btn');
      for (var i = 0; i < miniBtns.length; i++) {
        miniBtns[i].classList.toggle('is-current', miniBtns[i].getAttribute('data-goto') === roomName);
      }

      // Update slanted Danganronpa side arrows
      var leftBtn = $('nav-edge-left');
      var rightBtn = $('nav-edge-right');
      if (cfg.leftRoom && DATA.rooms[cfg.leftRoom]) {
        $('nav-edge-left-text').textContent = DATA.rooms[cfg.leftRoom].name.replace('零时海吧 · ', '');
        leftBtn.classList.remove('is-hidden');
      } else {
        leftBtn.classList.add('is-hidden');
      }
      if (cfg.rightRoom && DATA.rooms[cfg.rightRoom]) {
        $('nav-edge-right-text').textContent = DATA.rooms[cfg.rightRoom].name.replace('零时海吧 · ', '');
        rightBtn.classList.remove('is-hidden');
      } else {
        rightBtn.classList.add('is-hidden');
      }

      $('plane-character').classList.toggle('is-hidden', !isCounter);
      $('plane-counter-fg').classList.toggle('is-hidden', !isCounter);
      $('prop-exterior-shell').classList.toggle('is-hidden', roomName !== 'exterior' || state.shellCollected);
      updateCounterSilverKeyProp();

      if (isCounter) {
        setXiSprite(state.beatenXi && !state.hasSilverKey ? 'tipsy' : 'welcome', false);
        triggerStandeePopup();
        startIdleWhispers();
      }

      if (state.diorama) {
        state.diorama.setMode('explore');
        state.diorama.setRoom(roomName, typeof entryBiasX === 'number' ? entryBiasX : 0);
      }
      if (state.ambient) state.ambient.setMode(isIndoor ? 'counter' : 'exterior');
      state.sound.setIndoorMode(isIndoor);
      handleCameraSpatialAudio(typeof entryBiasX === 'number' ? entryBiasX : 0);
      updateObjectivePill();
      renderHotspotsForRoom(roomName);
    }

    if (withTransition) {
      state.busy = true;
      var stage = $('diorama-stage');
      var veil = $('room-fade-veil');
      stage.classList.add('is-dollying');
      veil.classList.add('is-active');
      setTimeout(function () {
        applyRoom();
        stage.classList.remove('is-dollying');
        setTimeout(function () {
          veil.classList.remove('is-active');
          state.busy = false;
        }, 90);
      }, 320);
    } else {
      applyRoom();
    }
  }

  /* ------------------------------------------------------------------------
     汐 9 态纸板立牌切换 + 弹丸 90° 翻起弹出动效
     ------------------------------------------------------------------------ */
  function triggerStandeePopup() {
    var wrap = $('xi-standee-wrap');
    if (!wrap) return;
    wrap.classList.remove('is-popping');
    void wrap.offsetWidth;
    wrap.classList.add('is-popping');
  }

  function setXiSprite(spriteKey, bounce) {
    var wrap = $('xi-standee-wrap');
    var imgA = $('xi-img-a');
    var imgB = $('xi-img-b');
    if (!wrap || !imgA || !imgB) return;

    var targetSrc = DATA.character.sprites[spriteKey] || DATA.character.sprites.welcome;
    var active = imgA.classList.contains('is-active') ? imgA : imgB;
    var standby = active === imgA ? imgB : imgA;

    if (active.getAttribute('src') !== targetSrc) {
      standby.setAttribute('src', targetSrc);
      standby.classList.add('is-active');
      active.classList.remove('is-active');
    }
    wrap.setAttribute('data-mood', spriteKey);

    if (bounce) {
      wrap.classList.remove('is-bouncing');
      void wrap.offsetWidth;
      wrap.classList.add('is-bouncing');
    }
  }

  /* ------------------------------------------------------------------------
     会动的吉祥物双宠实时渲染（吧台真实木台面 + 牌桌右下角应援挂件）
     ------------------------------------------------------------------------ */
  function startMascotRenderLoop() {
    var barCanvas = $('counter-mascot-canvas');
    var bctx = barCanvas ? barCanvas.getContext('2d') : null;
    var duelCanvas = $('duel-mascot-canvas');
    var dctx = duelCanvas ? duelCanvas.getContext('2d') : null;
    if (bctx) bctx.imageSmoothingEnabled = false;
    if (dctx) dctx.imageSmoothingEnabled = false;

    var last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (!state.mascots) return;
      state.mascots.setContext({
        nearPlayer: state.room === 'counter' && state.mode === 'explore',
        inDuel: state.mode === 'duel'
      });
      state.mascots.update(dt);

      if (bctx && state.room === 'counter' && state.mode === 'explore') {
        bctx.clearRect(0, 0, barCanvas.width, barCanvas.height);
        bctx.drawImage(state.mascots.canvas, 0, 0, barCanvas.width, barCanvas.height);
      }
      if (dctx && state.mode === 'duel') {
        dctx.clearRect(0, 0, duelCanvas.width, duelCanvas.height);
        dctx.drawImage(state.mascots.canvas, 0, 0, duelCanvas.width, duelCanvas.height);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------------
     热点渲染与交互（16:9 精准坐标，拾取海螺后自动消失）
     ------------------------------------------------------------------------ */
  function renderHotspotsForRoom(roomName) {
    var container = $('plane-hotspots');
    container.innerHTML = '';
    var cfg = DATA.rooms[roomName];
    if (!cfg || !cfg.hotspots) return;

    cfg.hotspots.forEach(function (hs) {
      if (hs.id === 'hidden_shell' && state.shellCollected) return;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-hotspot';
      btn.id = 'hs-' + hs.id;
      btn.setAttribute('data-kind', hs.kind);
      btn.style.left = hs.xPct + '%';
      btn.style.top = hs.yPct + '%';

      btn.innerHTML =
        '<span class="hs-pin"></span>' +
        '<span class="hs-label">' +
          '<span class="hs-badge">' + hs.badge + '</span>' +
          '<span class="hs-text">' + hs.label + '</span>' +
        '</span>';

      btn.addEventListener('click', function () {
        if (state.busy || state.mode !== 'explore') return;
        state.sound.unlock();
        if (state.room === 'counter') startIdleWhispers();
        handleHotspotClick(hs);
      });
      container.appendChild(btn);
    });
  }

  function handleHotspotClick(hs) {
    if (hs.kind === 'move' && hs.targetRoom) {
      if (hs.id === 'tavern_door') state.sound.playWindChime();
      else state.sound.playFootstep(true);
      enterRoom(hs.targetRoom, true);
      return;
    }

    if (state.diorama) {
      state.diorama.focusPoint(hs.xPct, hs.yPct, 0.35);
    }

    if (hs.id === 'hidden_shell') {
      state.sound.playRevealChime(false);
      if (!state.shellCollected) {
        state.shellCollected = true;
        state.bonusShells += 1;
        saveSessionState();
        $('prop-exterior-shell').classList.add('is-hidden');
        var hsEl = $('hs-hidden_shell');
        if (hsEl) hsEl.remove();
        updateInventoryPill();
        showCaption('拾取发现', DATA.inspectLines.hidden_shell.lines);
      }
      return;
    }

    if (hs.id === 'wind_chime') {
      state.sound.playWindChime();
      showCaption(DATA.inspectLines.wind_chime.title, DATA.inspectLines.wind_chime.lines);
      return;
    }

    if (hs.id === 'inner_door') {
      inspectInnerDoorAction();
      return;
    }

    if (hs.id === 'upright_piano') {
      openPianoSheetMenu();
      return;
    }

    if (hs.id === 'ocean_window') {
      state.sound.playCardFlip();
      var track = getCurrentPianoMeta();
      showCaption('拱形新月海窗', [DATA.xiVoice.oceanWindowLine], [
        {
          label: '推窗前往《夜潮》听完整演奏：《' + track.title + '》',
          tag: '/music/ ↗',
          href: '/music/?track=' + encodeURIComponent(track.id)
        },
        { label: '留在这儿吹会儿夜风', onSelect: closeCaption }
      ]);
      return;
    }

    var info = DATA.inspectLines[hs.id];
    if (info) {
      state.sound.playCardFlip();
      showCaption(info.title, info.lines);
    }
  }

  /* ------------------------------------------------------------------------
     主吧台前景实体交互（汐立牌、方糖碟、双宠画布、特调酒杯、试饮盅）
     ------------------------------------------------------------------------ */
  function bindCounterProps() {
    $('xi-standee-wrap').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      startIdleWhispers();
      state.sound.playCardFlip();
      if (state.diorama) state.diorama.focusPoint(50, 48, 0.3);
      talkToXiAtBar();
    });

    $('prop-sugar-dish').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      startIdleWhispers();
      if (state.diorama) state.diorama.focusPoint(35, 58, 0.35);
      touchSugarAction();
    });

    $('prop-pixel-pets').addEventListener('click', function (e) {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      startIdleWhispers();
      var rect = this.getBoundingClientRect();
      var u = (e.clientX - rect.left) / Math.max(1, rect.width);
      var which = state.mascots ? state.mascots.hitTest(u) : 'claude';
      if (state.diorama) state.diorama.focusPoint(62, 56, 0.42);
      interactWithMascots(which);
    });

    $('prop-welcome-glass').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      startIdleWhispers();
      tasteWelcomeCocktail();
    });

    // 玩家亲手点击吧台边滑露出来的雕花银钥匙！
    $('prop-silver-key').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      startIdleWhispers();
      interactCounterSilverKey();
    });

    $('prop-tasting-set').addEventListener('click', function () {
      if (state.busy || state.mode !== 'explore') return;
      state.sound.unlock();
      state.sound.playCardFlip();
      startDuelMode();
    });
  }

  function startIdleWhispers() {
    stopIdleWhispers();
    state.idleWhisperTimer = setInterval(function () {
      if (state.room !== 'counter' || state.mode !== 'explore' || state.busy) return;
      if (!$('vn-layer').classList.contains('is-hidden')) return;
      if (!$('study-cutscene').classList.contains('is-hidden')) return;

      var list = DATA.xiVoice.idleWhispers;
      var w = list[state.idleWhisperIdx % list.length];
      state.idleWhisperIdx += 1;
      setXiSprite(w.sprite, false);
      showCaption('吧台切片', [w.text]);
    }, 38000);
  }

  function stopIdleWhispers() {
    if (state.idleWhisperTimer) {
      clearInterval(state.idleWhisperTimer);
      state.idleWhisperTimer = null;
    }
  }

  function touchSugarAction() {
    state.sound.playHoverTick();
    var lines = DATA.xiVoice.sugarDishLines;
    var text = lines[state.sugarClicks % lines.length];
    state.sugarClicks += 1;
    setXiSprite('sugar', true);
    showCaption(DATA.character.name, [text], [
      { label: '偷偷拿一颗分给 Claude 和 Gemini', tag: '投喂双宠', onSelect: feedMascotsSugar },
      { label: '好吧，我不碰了', onSelect: closeCaption }
    ]);
  }

  function interactWithMascots(which) {
    var pet = which || ((state.claudeClicks + state.geminiClicks) % 2 === 0 ? 'claude' : 'gemini');
    state.sound.playPetChirp(pet);
    if (state.mascots) state.mascots.trigger(pet, 'happy', 2.8);

    var text = '';
    if (pet === 'claude') {
      text = DATA.xiVoice.claudePetLines[state.claudeClicks % DATA.xiVoice.claudePetLines.length];
      state.claudeClicks += 1;
    } else {
      text = DATA.xiVoice.geminiPetLines[state.geminiClicks % DATA.xiVoice.geminiPetLines.length];
      state.geminiClicks += 1;
    }

    setXiSprite('playful', false);
    showCaption(pet === 'claude' ? '吉祥物 · Claude' : '吉祥物 · Gemini', [text], [
      {
        label: pet === 'claude' ? '顺手也撸撸紫猫 Gemini' : '顺手也戳戳方块 Claude',
        tag: '双宠互动',
        onSelect: function () { interactWithMascots(pet === 'claude' ? 'gemini' : 'claude'); }
      },
      { label: '偷偷喂它们一颗方糖 🍬', tag: '甜食彩蛋', onSelect: feedMascotsSugar },
      { label: '让它们继续玩吧', onSelect: closeCaption }
    ]);
  }

  function feedMascotsSugar() {
    state.sound.playPetChirp('claude');
    setTimeout(function () { state.sound.playPetChirp('gemini'); }, 140);
    if (state.mascots) state.mascots.trigger('both', 'sugar', 3.4);
    setXiSprite('sugar', true);
    showCaption('吧台角落 · 双宠加餐', [DATA.xiVoice.feedPetsSugarLine]);
  }

  function updateCounterSilverKeyProp() {
    var keyEl = $('prop-silver-key');
    if (!keyEl) return;
    // 只有打败过汐、且尚未亲手取走钥匙时，才在吧台边缘微微反光！
    keyEl.classList.toggle('is-hidden', !(state.beatenXi && !state.hasSilverKey));
  }

  function interactCounterSilverKey() {
    if (state.hasSilverKey) return;
    if (state.diorama) state.diorama.focusPoint(46, 58, 0.42);

    if (!state.doorDiscovered) {
      state.sound.playHoverTick();
      showCaption('吧台边缘 · 雕花银钥匙', DATA.xiVoice.silverKeyInspectNoDoor);
      return;
    }

    // 已经发现左侧打不开的暗木门 → 玩家亲手顺走这枚银钥匙！
    state.sound.playKeyUnlock();
    playXiTopic(DATA.xiTopics.takeKeyReaction);
  }

  function inspectInnerDoorAction() {
    if (state.hasSilverKey) {
      state.sound.playKeyUnlock();
      if (state.room === 'counter') setXiSprite('defeat', false);
      openStudyCutscene();
      return;
    }

    state.sound.playCardFlip();
    state.doorDiscovered = true;
    saveSessionState();
    updateObjectivePill();

    if (state.spottedKey) {
      showCaption('沉重的暗木门', DATA.xiVoice.innerDoorDiscoveryAfterWin, [
        {
          label: '去吧台，趁汐微醺把那枚银钥匙拿过来',
          tag: '去取钥匙',
          onSelect: function () {
            if (state.room !== 'counter') enterRoom('counter', false);
            if (state.diorama) state.diorama.focusPoint(46, 58, 0.4);
            closeCaption();
          }
        },
        { label: '先在店里再转转', onSelect: closeCaption }
      ]);
    } else {
      showCaption('沉重的暗木门', DATA.xiVoice.innerDoorDiscoveryBeforeWin, [
        {
          label: '回头问问汐，这扇打不开的门后面是什么',
          tag: '询问汐',
          onSelect: function () {
            if (state.room !== 'counter') enterRoom('counter', false);
            if (state.diorama) state.diorama.focusPoint(50, 48, 0.3);
            state.askedDoorBeforeWin = true;
            saveSessionState();
            updateObjectivePill();
            playXiTopic(DATA.xiTopics.aboutDoorBeforeWin);
          }
        },
        { label: '先别打扰，去逛逛别处', onSelect: closeCaption }
      ]);
    }
  }

  function openStudyCutscene() {
    closeCaption();
    state.studyOpened = true;
    saveSessionState();
    updateObjectivePill();

    var overlay = $('study-cutscene');
    overlay.classList.remove('is-hidden', 'is-revealed');
    $('study-end-actions').classList.add('is-hidden');
    state.studyStep = 0;

    setTimeout(function () { overlay.classList.add('is-revealed'); }, 80);
    renderStudyCaption();
  }

  function renderStudyCaption() {
    var lines = DATA.xiVoice.innerDoorCutscene;
    $('study-caption-text').textContent = lines[state.studyStep] || '';
    var isLast = state.studyStep >= lines.length - 1;
    $('study-step-hint').textContent = isLast ? '第一幕通关' : '点击继续 ▶';
    $('study-end-actions').classList.toggle('is-hidden', !isLast);
  }

  function bindStudyCutscene() {
    $('study-caption-box').addEventListener('click', function () {
      var lines = DATA.xiVoice.innerDoorCutscene;
      if (state.studyStep < lines.length - 1) {
        state.studyStep += 1;
        state.sound.playHoverTick();
        renderStudyCaption();
      }
    });
    $('btn-show-xi-cg').addEventListener('click', function () {
      state.sound.playCardFlip();
      $('cg-modal').classList.remove('is-hidden');
    });
    $('btn-close-cg').addEventListener('click', function () {
      state.sound.playCardFlip();
      $('cg-modal').classList.add('is-hidden');
    });
    $('btn-close-study').addEventListener('click', function () {
      state.sound.playCardFlip();
      $('study-cutscene').classList.add('is-hidden');
      if (state.diorama) state.diorama.resetZoom();
    });
  }

  /* ------------------------------------------------------------------------
     钢琴曲谱架（6 首真钢琴 MIDI 联动）
     ------------------------------------------------------------------------ */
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
            if (state.room === 'counter') setXiSprite('shuffling', true);
            triggerEyeCutIn(t.xiLine, 'serious', 'SERIOUS MODE · 认真推演');
          } else if (state.room === 'counter') {
            setXiSprite('welcome', false);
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

    showCaption('旧立式钢琴 · 真钢琴琴谱架', [
      '谱架上压着与《夜潮》同源的真钢琴谱，微弱海风吹起页脚；最底下垫着一页折角的黑边曲谱《This Game》。'
    ], choices);
  }

  function updateObjectivePill() {
    var el = $('objective-pill');
    if (!el) return;
    if (state.room === 'exterior') {
      el.textContent = '🚪 推开胡桃木门，进零时海吧坐坐';
      el.classList.remove('is-done');
    } else if (state.studyOpened) {
      el.textContent = '✨ 已窥见门后书房 · 可自由聊天、听琴或挑战完全体';
      el.classList.add('is-done');
    } else if (state.hasSilverKey) {
      el.textContent = '🗝️ 拿到了银钥匙，去推开左侧那扇暗木门';
      el.classList.add('is-done');
    } else if (state.spottedKey && state.doorDiscovered) {
      el.textContent = '🗝️ 趁汐微醺，点击吧台边露出的雕花银钥匙取走';
      el.classList.add('is-done');
    } else if (state.spottedKey) {
      el.textContent = '🔍 吧台边滑出了一枚银钥匙……找找店里打不开的门';
      el.classList.remove('is-done');
    } else if (state.askedDoorBeforeWin) {
      el.textContent = '🃏 坐下和汐喝完一局「三杯试饮」';
      el.classList.remove('is-done');
    } else {
      el.textContent = '🍸 逛逛零时海吧，和吧台后的汐聊聊';
      el.classList.remove('is-done');
    }
  }

  function updateInventoryPill() {
    var parts = [];
    if (state.hasSilverKey) parts.push('🗝️ 银钥匙');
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

  function triggerEyeCutIn(quoteText, mood, kickerText) {
    var el = $('dr-cutin');
    if (!el || !quoteText) return;
    var cutMap = DATA.character.cutIns;
    $('cutin-eyes-img').setAttribute('src', cutMap[mood] || cutMap.serious);
    $('cutin-kicker').textContent = kickerText || 'READ · 直觉捕捉';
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
    }, 1350);
  }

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
    var cur = state.captionQueue[0];
    var text = '';
    var speaker = state.captionSpeaker;

    if (cur && typeof cur === 'object') {
      text = cur.text || '';
      if (cur.speaker) speaker = cur.speaker;
      if (cur.sprite && state.room === 'counter') {
        setXiSprite(cur.sprite, !!cur.bounce);
      }
      if (cur.grantKey) {
        grantSilverKey();
      }
    } else {
      text = String(cur || '');
    }

    $('vn-speaker').textContent = speaker;
    $('vn-text').textContent = text;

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
    if (state.diorama) state.diorama.resetZoom();
  }

  /* ------------------------------------------------------------------------
     「汐」吧台主互动菜单 & 自由聊天话题系统（凸显神秘独立、开朗鲜活的人格魅力）
     ------------------------------------------------------------------------ */
  function talkToXiAtBar() {
    setXiSprite(state.spottedKey && !state.hasSilverKey ? 'tipsy' : 'playful', false);
    var firstLine = '';
    if (state.hasSilverKey) {
      firstLine = DATA.xiVoice.firstEnter.withKeyReturn;
    } else if (state.spottedKey) {
      firstLine = DATA.xiVoice.firstEnter.afterWinNoDoor;
    } else {
      firstLine = state.memory.visits > 1 ? DATA.xiVoice.firstEnter.regularReturn : DATA.xiVoice.firstEnter.lateNight;
    }

    var choices = [];

    choices.push({
      label: '随便聊聊（你是谁？这间店？日常爱好……）',
      tag: '和汐聊天',
      onSelect: openXiChatTopicsMenu
    });

    choices.push({
      label: state.chosenDrink ? '再帮我换一杯别的特调试味' : '先试一杯你的情绪实验特调',
      tag: '情绪调酒',
      onSelect: openFreeDrinkOrderMenu
    });

    var duelTag = '海吧牌局';
    if (state.seriousMode) duelTag = '★ 完全体';
    else if (state.askedDoorBeforeWin && !state.hasSilverKey) duelTag = '三杯试饮';
    else if (state.beatenXi) duelTag = '再过一招';

    choices.push({
      label: '坐下来玩一局「三杯试饮」' + (state.seriousMode ? '（完全体·认真局）' : ''),
      tag: duelTag,
      isSerious: state.seriousMode,
      onSelect: startDuelMode
    });

    if (state.studyOpened) {
      choices.push({
        label: '再看一眼刚才留下的夜吧留影 CG',
        tag: '珍藏 CG',
        onSelect: function () {
          closeCaption();
          $('cg-modal').classList.remove('is-hidden');
        }
      });
    }

    choices.push({ label: '先在店里再逛逛', onSelect: closeCaption });
    showCaption(DATA.character.name, [firstLine, DATA.xiVoice.talkMenuIntro], choices);
  }

  function openXiChatTopicsMenu() {
    setXiSprite('playful', false);
    var t = DATA.xiTopics;
    var list = [];

    if (state.doorDiscovered && !state.hasSilverKey) {
      list.push(t.aboutDoorBeforeWin);
    }

    list.push(t.whoAreYou, t.aboutBar, t.dailyLife, t.aboutPets, t.aboutPiano);

    if (state.sugarClicks > 0) {
      list.push(t.aboutSugar);
    }

    var choices = list.map(function (topic) {
      var seen = !!state.askedTopics[topic.id];
      return {
        label: (seen ? '✓ ' : '') + topic.label,
        tag: topic.tag,
        onSelect: function () { playXiTopic(topic); }
      };
    });

    choices.push({ label: '先聊到这儿，回吧台', onSelect: closeCaption });
    showCaption(DATA.character.name, [
      { sprite: 'playful', text: '想聊点什么？只要不是问我刚才藏了哪张底牌，一般我都肯答你。' }
    ], choices);
  }

  function playXiTopic(topic) {
    if (!topic) return;
    state.askedTopics[topic.id] = true;
    if (topic.id === 'aboutDoorBeforeWin') {
      state.askedDoorBeforeWin = true;
    }
    saveSessionState();
    updateObjectivePill();

    if (topic.id === 'takeKeyReaction') {
      showCaption(DATA.character.name, topic.lines, [
        { label: '收好银钥匙，去推开左侧那扇暗木门', tag: '🗝️ 已拿到钥匙', onSelect: closeCaption }
      ]);
      return;
    }

    var endChoices = [
      { label: '接着再聊点别的', tag: '继续聊天', onSelect: openXiChatTopicsMenu },
      { label: '陪你开一局「三杯试饮」', tag: '海吧牌局', onSelect: startDuelMode },
      { label: '好啦，我先四处转转', onSelect: closeCaption }
    ];
    showCaption(DATA.character.name, topic.lines, endChoices);
  }

  function grantSilverKey() {
    if (state.hasSilverKey) return;
    state.hasSilverKey = true;
    state.sound.playKeyUnlock();
    saveSessionState();
    updateCounterSilverKeyProp();
    updateInventoryPill();
    updateObjectivePill();
  }

  function openFreeDrinkOrderMenu() {
    setXiSprite('thinking', false);
    var drinkChoices = DATA.welcomeDrinks.map(function (drink) {
      return {
        label: '「' + drink.moodLabel + '」→ 《' + drink.name + '》',
        tag: drink.badge,
        onSelect: function () { mixFreeWelcomeDrink(drink); }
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
    savePersistentMemory(state.memory);
    updateInventoryPill();

    setXiSprite('bartend', true);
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
        '（特调已经推到前景胡桃木吧台左手边了——直接点击酒杯就能品尝。）'
      ]);
    }, 950);
  }

  function tasteWelcomeCocktail() {
    if (!state.chosenDrink) return;
    state.sound.playRevealChime(false);
    $('prop-welcome-svg').innerHTML = FX.GlassSVG.renderCocktailSVG(state.chosenDrink, 18);

    if (!state.drinkTasted) {
      state.drinkTasted = true;
      setXiSprite('playful', true);
      if (state.mascots) state.mascots.trigger('both', 'happy', 2.0);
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

  /* ------------------------------------------------------------------------
     顶部 HUD、左右方向箭头与小地图绑定
     ------------------------------------------------------------------------ */
  function bindHudButtons() {
    $('btn-audio').addEventListener('click', function () {
      state.sound.unlock();
      var nextMute = !state.sound.muted;
      state.sound.setMuted(nextMute);
      this.textContent = nextMute ? '🔇 静音' : '🔊 声景';
      this.setAttribute('aria-pressed', String(nextMute));
    });

    $('piano-pill').addEventListener('click', function () {
      state.sound.unlock();
      if (state.room === 'exterior') {
        showCaption('门外琴声', ['门里隐约传来旧立式钢琴的旋律。推开胡桃木门进去就能选曲。']);
      } else if (state.mode === 'explore') {
        openPianoSheetMenu();
      }
    });

    $('btn-reset-progress').addEventListener('click', function () {
      state.sound.unlock();
      state.sound.playCardFlip();
      state.doorDiscovered = false;
      state.askedDoorBeforeWin = false;
      state.beatenXi = false;
      state.spottedKey = false;
      state.hasSilverKey = false;
      state.studyOpened = false;
      state.askedTopics = {};
      state.shellCollected = false;
      state.bonusShells = 0;
      state.chosenDrink = null;
      state.activeBuff = null;
      state.drinkTasted = false;
      state.seriousMode = false;
      $('prop-welcome-glass').classList.add('is-hidden');
      saveSessionState();
      $('app').setAttribute('data-guest-tipsy', 'low');
      updateInventoryPill();
      enterRoom('exterior', true);
    });

    $('btn-scan').addEventListener('click', pulseHotspotScan);

    $('btn-room-back').addEventListener('click', function () {
      if (state.busy) return;
      state.sound.playWindChime();
      enterRoom('exterior', true);
    });

    $('nav-edge-left').addEventListener('click', function () {
      handleEdgeSwitch('left');
    });
    $('nav-edge-right').addEventListener('click', function () {
      handleEdgeSwitch('right');
    });

    var miniBtns = $('room-minimap').querySelectorAll('.mini-room-btn');
    for (var i = 0; i < miniBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          if (state.busy || state.mode !== 'explore') return;
          var target = btn.getAttribute('data-goto');
          if (target && target !== state.room) {
            state.sound.unlock();
            state.sound.playFootstep(true);
            enterRoom(target, true);
          }
        });
      })(miniBtns[i]);
    }

    $('duel-mascot-dock').addEventListener('click', function () {
      state.sound.playPetChirp(Math.random() < 0.5 ? 'claude' : 'gemini');
      if (state.mascots) state.mascots.trigger('both', 'happy', 2.0);
    });
  }

  /* ------------------------------------------------------------------------
     无框桌面博弈模式
     ------------------------------------------------------------------------ */
  function startDuelMode() {
    if (state.room !== 'counter') {
      enterRoom('counter', false);
    }
    closeCaption();
    stopIdleWhispers();
    state.mode = 'duel';
    state.targeting = null;
    state.xiFlippedCard = null;
    state.lastResultWasLoss = false;
    resetRoundHesitation();

    $('app').setAttribute('data-mode', 'duel');
    $('app').classList.remove('is-scanning');
    $('dr-reticle').classList.add('is-hidden');
    $('ending-overlay').classList.add('is-hidden');
    $('duel-hud').classList.remove('is-hidden');

    if (state.diorama) state.diorama.setMode('duel');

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
    setXiSprite(setup.seriousMode ? 'shuffling' : 'thinking', true);
    renderDuelState(startMsg);
  }

  function resetRoundHesitation() {
    clearHoverTimer();
    clearTouchHoldTimer();
    state.hesitationTriggeredThisRound = false;
    state.hoverSwitchesThisRound = 0;
    state.lastHoveredSlot = null;
    state.lastAromaSlot = null;
    state.lastSpikeAt = 0;
  }

  function clearHoverTimer() {
    if (state.hoverTimer) { clearTimeout(state.hoverTimer); state.hoverTimer = null; }
  }

  function clearTouchHoldTimer() {
    if (state.touchHoldTimer) { clearTimeout(state.touchHoldTimer); state.touchHoldTimer = null; }
  }

  function triggerHesitationRead(line) {
    if (state.hesitationTriggeredThisRound || state.mode !== 'duel') return;
    if (state.engine.phase !== 'CARD_AND_PICK' || state.targeting) return;
    state.hesitationTriggeredThisRound = true;
    clearHoverTimer();
    clearTouchHoldTimer();
    setXiSprite('playful', true);
    $('duel-bubble-text').textContent = line;
    triggerEyeCutIn(line, state.seriousMode ? 'serious' : 'cool', 'READ · 直觉捕捉');
  }

  function pickStartLine() {
    var stage = state.engine.getXiStage();
    var arr = DATA.duelLines.roundStart[stage];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function updateXiDuelStandee(overrideKey) {
    if (overrideKey) {
      setXiSprite(overrideKey, true);
      return;
    }
    var eng = state.engine;
    if (eng.xi.tipsy >= 65) setXiSprite('tipsy', false);
    else if (state.seriousMode) setXiSprite('shuffling', false);
    else if (eng.phase === 'PREVIEW_MENU') setXiSprite('thinking', false);
    else if (eng.xi.tipsy >= 30) setXiSprite('playful', false);
    else setXiSprite('welcome', false);
  }

  function triggerBreakSplash(mainText, subText, variant) {
    var el = $('dr-break-splash');
    if (!el) return;
    el.classList.remove('is-hidden', 'is-counter', 'is-crash');
    if (variant) el.classList.add('is-' + variant);
    $('break-main').textContent = mainText;
    $('break-sub').textContent = subText;

    // 触发弹丸屏震！
    var appEl = $('app');
    appEl.classList.remove('is-shaking');
    void appEl.offsetWidth;
    appEl.classList.add('is-shaking');

    clearTimeout(state.breakSplashTimer);
    state.breakSplashTimer = setTimeout(function () {
      el.classList.add('is-hidden');
      appEl.classList.remove('is-shaking');
    }, 940);
  }

  function startSeriousTimer() {
    stopSeriousTimer();
    var wrap = $('duel-timer-wrap');
    if (!state.seriousMode || state.engine.phase !== 'CARD_AND_PICK' || state.engine.xiLockedSlot !== null) {
      if (wrap) wrap.classList.add('is-hidden');
      return;
    }
    state.seriousTimeLeft = 8.0;
    wrap.classList.remove('is-hidden', 'is-critical');
    $('duel-timer-val').textContent = '8.0s';
    $('duel-timer-fill').style.width = '100%';

    var lastSecInt = 8;
    state.seriousTimerId = setInterval(function () {
      if (state.mode !== 'duel' || state.engine.phase !== 'CARD_AND_PICK' || state.busy) return;
      state.seriousTimeLeft = Math.max(0, state.seriousTimeLeft - 0.1);
      $('duel-timer-val').textContent = state.seriousTimeLeft.toFixed(1) + 's';
      $('duel-timer-fill').style.width = ((state.seriousTimeLeft / 8.0) * 100).toFixed(1) + '%';

      var curInt = Math.ceil(state.seriousTimeLeft);
      if (curInt < lastSecInt) {
        lastSecInt = curInt;
        if (curInt <= 3 && curInt > 0) {
          wrap.classList.add('is-critical');
          state.sound.playTickUrgent(true);
        } else if (curInt > 0) {
          state.sound.playTickUrgent(false);
        }
      }

      if (state.seriousTimeLeft <= 0) {
        stopSeriousTimer();
        var lockRes = state.engine.forceXiTimeoutLock(state.lastHoveredSlot);
        if (lockRes.ok) {
          triggerEyeCutIn(lockRes.line, 'serious', 'TIME OVER · 眼神抢杯');
          renderDuelState(lockRes.line, 'playful');
        }
      }
    }, 100);
  }

  function stopSeriousTimer() {
    if (state.seriousTimerId) {
      clearInterval(state.seriousTimerId);
      state.seriousTimerId = null;
    }
    var wrap = $('duel-timer-wrap');
    if (wrap) wrap.classList.add('is-hidden');
  }

  function stopMontyTimer() {
    if (state.montyTimerId) {
      clearInterval(state.montyTimerId);
      state.montyTimerId = null;
    }
  }

  function renderDuelState(speechText, spriteOverride) {
    var eng = state.engine;
    $('duel-round-badge').textContent = '第 ' + eng.round + ' 轮';
    $('duel-shells-badge').textContent = '🐚 × ' + eng.guest.shells;

    $('guest-tipsy-val').textContent = eng.guest.tipsy + ' / 100°';
    $('xi-tipsy-val').textContent = eng.xi.tipsy + ' / 100°';
    $('guest-tipsy-bar').style.width = Math.min(100, eng.guest.tipsy) + '%';
    $('xi-tipsy-bar').style.width = Math.min(100, eng.xi.tipsy) + '%';

    var tipsyTier = eng.guest.tipsy >= 65 ? 'high' : (eng.guest.tipsy >= 35 ? 'mid' : 'low');
    $('app').setAttribute('data-guest-tipsy', tipsyTier);
    $('app').setAttribute('data-climax', eng.isClimax() ? '1' : '0');
    if (state.mascots) state.mascots.setContext({ inDuel: true, guestTipsy: eng.guest.tipsy });

    updateXiDuelStandee(spriteOverride);
    if (speechText) $('duel-bubble-text').textContent = speechText;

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

    // 弹丸「无休止讨论 · 言弹反驳条」显隐
    var debateBar = $('debate-bar');
    if (debateBar) {
      var showDebate = eng.phase === 'CARD_AND_PICK' && eng.debate && !eng.debate.resolved && !state.busy;
      debateBar.classList.toggle('is-hidden', !showDebate);
      if (showDebate) {
        $('debate-lead').textContent = eng.debate.leadText;
        $('debate-weak-text').textContent = eng.debate.weakText;
        $('debate-tail').textContent = eng.debate.tailText;
      }
    }

    if (eng.phase !== 'CARD_AND_PICK') {
      stopSeriousTimer();
    }

    renderXiHandPanel();
    updateTablePrompt();
    renderCupsRow();
    renderHandGrid();
  }

  function renderXiHandPanel() {
    var box = $('xi-hand-cards');
    if (!box) return;
    box.innerHTML = '';

    var snap = state.engine.getXiHandSnapshot ? state.engine.getXiHandSnapshot() : [];
    snap.forEach(function () {
      var cardEl = document.createElement('div');
      cardEl.className = 'xi-card-back';
      cardEl.title = '汐的暗置手牌';
      cardEl.innerHTML = '<img src="' + DATA.assets.duelCardBack + '" alt="星月牌背">';
      box.appendChild(cardEl);
    });

    if (state.xiFlippedCard) {
      var flipped = document.createElement('div');
      flipped.className = 'xi-card-revealed';
      flipped.innerHTML =
        '<span class="xi-rev-tag">已翻开</span>' +
        '<strong>【' + state.xiFlippedCard.cardName + '】</strong>';
      box.appendChild(flipped);
    }

    if (snap.length === 0 && !state.xiFlippedCard) {
      box.innerHTML = '<span class="xi-hand-empty">手牌已打空</span>';
    }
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
      if (cup.inspected) btn.classList.add('is-revealed');

      var infoText = cup.inspected ? cup.revealedName + ' · ' + cup.revealedAbv + '°' : '待揭晓';
      var badges = '';
      if (cup.inspected) badges += '<span class="cup-tag is-known">明牌</span>';
      if (cup.notMaxTag) badges += '<span class="cup-tag is-known">非最烈</span>';
      if (cup.feintTagged) badges += '<span class="cup-tag is-guest">虚晃</span>';
      if (cup.multiplier > 1) badges += '<span class="cup-tag is-spiked">×' + cup.multiplier + '</span>';
      if (cup.xiLocked) badges += '<span class="cup-tag is-xi">汐选定</span>';
      if (cup.doublePickedFirst) badges += '<span class="cup-tag is-guest">第1杯</span>';

      if (state.engine.phase === 'ROUND_END' && state.engine.lastOutcome) {
        var lo = state.engine.lastOutcome;
        if (lo.guestSlots.indexOf(idx) !== -1) badges += '<span class="cup-tag is-guest">你喝了</span>';
        if (lo.xiSlot === idx) badges += '<span class="cup-tag is-xi">汐喝了</span>';
      }

      var auraStyle = cup.inspected
        ? 'style="--cup-glow:' + cup.color + ';"'
        : ((cup.xiSpiked || cup.guestSpiked) ? 'style="--cup-glow:#e8a95b;"' : '');

      btn.innerHTML =
        '<div class="cup-visual" ' + auraStyle + '>' +
          '<img class="cup-art-img" src="' + DATA.assets.duelCup + '" alt="试饮盅">' +
          '<span class="cup-liquid-orb"></span>' +
        '</div>' +
        '<div class="cup-slot-title">第 ' + (idx + 1) + ' 号杯</div>' +
        '<div class="cup-slot-info">' + infoText + '</div>' +
        '<div class="cup-badges">' + badges + '</div>';

      btn.addEventListener('pointerenter', function (ev) {
        if (ev.pointerType !== 'mouse') return;
        state.engine.noteGuestHover(idx);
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
        var delay = (state.lastAromaSlot !== null && state.lastAromaSlot !== idx) ? 1550 : 2200;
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
        clearTouchHoldTimer();
      });

      btn.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'mouse') return;
        if (state.busy || state.hesitationTriggeredThisRound) return;
        if (state.engine.phase !== 'CARD_AND_PICK' || state.targeting) return;
        clearTouchHoldTimer();
        state.touchHoldTimer = setTimeout(function () {
          var lineT = DATA.duelLines.hesitationLines.touchHold.replace('{hovered}', String(idx + 1));
          triggerHesitationRead(lineT);
        }, 1500);
      });
      btn.addEventListener('pointerup', clearTouchHoldTimer);
      btn.addEventListener('pointercancel', clearTouchHoldTimer);

      btn.addEventListener('click', function () {
        clearHoverTimer();
        clearTouchHoldTimer();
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
      grid.innerHTML = '<div class="hand-empty-note">手牌已打完，直接点击吧台酒盅即可。</div>';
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

      var reqLabel = card.minTipsy === 0 ? card.tier : ('微醺 ' + card.minTipsy + '°+');
      if (upgraded) reqLabel = '★ 进阶激活';

      var lockBanner = '';
      if (!check.ok) {
        if (eng.phase === 'PREVIEW_MENU') lockBanner = '盖盅洗杯后可用';
        else if (eng.guest.tipsy < card.minTipsy) lockBanner = '🔒 微醺 ' + card.minTipsy + '° 后可用';
        else lockBanner = '🔒 本回合暂不可用';
      }

      btn.disabled = eng.phase !== 'CARD_AND_PICK' || state.busy || !check.ok;
      btn.title = check.ok ? card.detail : check.reason;
      btn.innerHTML =
        '<div class="skill-card-head">' +
          '<span class="skill-name">【' + card.name + '】</span>' +
          '<span class="skill-req">' + reqLabel + '</span>' +
        '</div>' +
        '<p class="skill-desc">' + (upgraded && card.upgradeHint ? card.upgradeHint : card.summary) + '</p>' +
        (lockBanner ? '<div class="skill-lock-reason">' + lockBanner + '</div>' : '');

      btn.addEventListener('click', function () { handleCardClick(card); });
      grid.appendChild(btn);
    });
  }

  function bindDuelControls() {
    $('btn-reroll-menu').addEventListener('click', function () {
      if (state.busy) return;
      var res = state.engine.rerollMenu();
      if (res.ok) {
        state.sound.playCardFlip();
        renderDuelState('行，换一轮配比。', 'thinking');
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
      state.xiFlippedCard = null;
      resetRoundHesitation();
      state.engine.nextRound();
      renderDuelState(pickStartLine(), 'thinking');
    });

    $('btn-leave-table').addEventListener('click', function () {
      clearHoverTimer();
      clearTouchHoldTimer();
      stopSeriousTimer();
      stopMontyTimer();
      $('app').setAttribute('data-guest-tipsy', 'low');
      $('app').removeAttribute('data-climax');
      enterRoom('counter', false);
    });

    // 机制 ①：弹丸言弹反驳按钮
    $('btn-shoot-weakpoint').addEventListener('click', function () {
      if (state.busy || state.engine.phase !== 'CARD_AND_PICK') return;
      var res = state.engine.fireDebateBullet();
      if (!res.ok) return;
      if (res.hitLie) {
        state.sound.playBreakShatter();
        triggerBreakSplash('论破 · BREAK!', "NO, THAT'S WRONG!  汐 +14°", '');
        if (state.mascots) state.mascots.trigger('both', 'happy', 2.6);
        var bMsg = res.line + '（第 ' + (res.slot + 1) + ' 号杯明牌：《' + res.revealedName + '》' + res.revealedAbv + '°，汐心虚 +14°！）';
        if (res.matchOver) {
          state.busy = true;
          stopSeriousTimer();
          renderDuelState(bMsg, 'defeat');
          setTimeout(function () { state.busy = false; showEndingOverlay(res.matchResult); }, 1350);
        } else {
          renderDuelState(bMsg, 'flustered');
        }
      } else {
        state.sound.playCounterRebound();
        triggerBreakSplash('反驳弹回 · COUNTER!', '那是真话！你动摇 +12°', 'counter');
        if (state.mascots) state.mascots.trigger('claude', 'nervous', 2.4);
        var cMsg = res.line + '（第 ' + (res.slot + 1) + ' 号杯确实是《' + res.revealedName + '》' + res.revealedAbv + '°，你动摇 +12°！）';
        if (res.matchOver) {
          state.busy = true;
          stopSeriousTimer();
          renderDuelState(cMsg, 'playful');
          setTimeout(function () { state.busy = false; showEndingOverlay(res.matchResult); }, 1350);
        } else {
          renderDuelState(cMsg, 'playful');
        }
      }
    });

    // 机制 ②：敌意三门问题按钮
    $('btn-monty-stay').addEventListener('click', function () {
      finishMontyChoice(false);
    });
    $('btn-monty-switch').addEventListener('click', function () {
      finishMontyChoice(true);
    });

    // 机制 ③：囚徒困境 × 胆小鬼暗扣对撞按钮
    $('btn-clash-steady').addEventListener('click', function () {
      finishClashChoice('steady');
    });
    $('btn-clash-push').addEventListener('click', function () {
      finishClashChoice('push');
    });
    $('btn-clash-peek').addEventListener('click', function () {
      var res = state.engine.peekXiStance();
      if (!res.ok) return;
      state.sound.playHoverTick();
      $('clash-shells-badge').textContent = '🐚 × ' + res.shells;
      $('clash-peek-note').textContent = res.tell;
      $('clash-peek-note').classList.remove('is-hidden');
      this.disabled = true;
    });
  }

  function openMontyOverlay(monty) {
    stopSeriousTimer();
    $('monty-desc').textContent =
      '你刚伸手碰向第 ' + (monty.pickedSlot + 1) + ' 号杯，汐突然抬手掀开了第 ' + (monty.revealedSlot + 1) +
      ' 号杯！现在桌上只剩两只暗杯——坚持原杯，还是反手改换第 ' + (monty.remainingSlot + 1) + ' 号杯？';

    var patEl = $('monty-pattern');
    if (monty.patternNote) {
      patEl.textContent = '汐：「' + monty.patternNote + '」';
      patEl.classList.remove('is-hidden');
    } else {
      patEl.classList.add('is-hidden');
    }

    $('monty-revealed-box').innerHTML =
      '<span>汐刚掀开的第 ' + (monty.revealedSlot + 1) + ' 号杯：</span>' +
      '<strong style="color:' + monty.revealedColor + ';">《' + monty.revealedName + '》 · ' + monty.revealedAbv + '°</strong>';

    $('btn-monty-stay').textContent = '坚持第 ' + (monty.pickedSlot + 1) + ' 号原杯';
    $('btn-monty-switch').textContent = '改换第 ' + (monty.remainingSlot + 1) + ' 号暗杯';
    $('monty-overlay').classList.remove('is-hidden');

    // 6 秒三门压迫倒计时
    stopMontyTimer();
    state.montyTimeLeft = 6.0;
    $('monty-timer-val').textContent = '6.0s';
    state.montyTimerId = setInterval(function () {
      state.montyTimeLeft = Math.max(0, state.montyTimeLeft - 0.1);
      $('monty-timer-val').textContent = state.montyTimeLeft.toFixed(1) + 's';
      if (state.montyTimeLeft <= 0) {
        finishMontyChoice(false); // 超时默认坚持原杯
      }
    }, 100);
  }

  function finishMontyChoice(doSwitch) {
    stopMontyTimer();
    $('monty-overlay').classList.add('is-hidden');
    state.sound.playCardFlip();
    var res = state.engine.resolveMontyHall(doSwitch);
    handlePostSelectionStep(res);
  }

  function openClashOverlay(clash) {
    stopSeriousTimer();
    $('clash-shells-badge').textContent = '🐚 × ' + clash.shells;
    $('btn-clash-peek').disabled = clash.shells <= 0;
    $('clash-peek-note').classList.add('is-hidden');

    var patEl = $('clash-pattern');
    if (clash.patternNote) {
      patEl.textContent = '汐：「' + clash.patternNote + '」';
      patEl.classList.remove('is-hidden');
    } else {
      patEl.classList.add('is-hidden');
    }
    $('clash-overlay').classList.remove('is-hidden');
  }

  function finishClashChoice(stance) {
    $('clash-overlay').classList.add('is-hidden');
    var res = state.engine.resolveStanceClash(stance);
    if (res && res.clashInfo) {
      var ct = res.clashInfo.clashType;
      if (ct === 'chicken_crash') {
        state.sound.playClashSlam(true);
        triggerBreakSplash('胆小鬼对撞 · ×2!', '双方同时硬拼 · 全场双倍爆破', 'crash');
      } else if (ct === 'guest_ambush') {
        state.sound.playBreakShatter();
        triggerBreakSplash('暗扣偷袭 · ×1.8!', '汐求稳落网 · 烈度猛涨', '');
      } else if (ct === 'xi_backstab') {
        state.sound.playCounterRebound();
        triggerBreakSplash('遭汐背刺 · ×1.8!', '汐暗扣逼酒 · 烈度骤升', 'counter');
      } else {
        state.sound.playClashSlam(false);
      }
    }
    handlePostSelectionStep(res);
  }

  function runShuffleSequence() {
    state.busy = true;
    state.xiFlippedCard = null;
    resetRoundHesitation();
    setXiSprite('shuffling', true);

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
        state.xiFlippedCard = turn.xiAction;
        speech += ' （翻牌【' + turn.xiAction.cardName + '】：' + turn.xiAction.line + '）';
        triggerEyeCutIn(turn.xiAction.line, 'serious', 'XI CARD · ' + turn.xiAction.cardName);
        if (state.mascots) state.mascots.trigger('gemini', 'alert', 2.6);
      }
      renderDuelState(speech, turn.xiAction ? 'playful' : null);

      if (turn.xiAction && (turn.xiAction.type === 'xi_swap' || turn.xiAction.type === 'xi_mist')) {
        var curEls = $('cups-row').querySelectorAll('.cup-slot');
        state.sound.playCupSlide();
        return FX.CupAnimator.animateSwap(curEls[turn.xiAction.slotA], curEls[turn.xiAction.slotB], 400);
      }
    }).then(function () {
      state.busy = false;
      renderDuelState();
      startSeriousTimer();
    });
  }

  function handleCardClick(card) {
    if (state.busy || state.engine.phase !== 'CARD_AND_PICK') return;
    clearHoverTimer();
    clearTouchHoldTimer();
    state.sound.playCardFlip();

    if (state.targeting && state.targeting.cardUid === card.uid) {
      state.targeting = null;
      renderDuelState();
      return;
    }

    if (card.targetMode === 'none' || card.targetMode === 'double_pick') {
      var res = state.engine.playCard(card.uid, {});
      if (res.ok) {
        var isBold = card.id === 'courtesy' || card.id === 'doubleToast';
        if (isBold) triggerEyeCutIn(res.reactionLine, 'blush', 'COUNTER · 牌桌博弈');
        renderDuelState(res.reactionLine, isBold ? 'flustered' : 'thinking');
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
          renderDuelState(msg, r1.cardId === 'spike' ? 'flustered' : 'thinking');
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
              triggerEyeCutIn(swapMsg, 'cool', 'READ · 直觉捕捉');
            }
            renderDuelState(swapMsg, fastAfterSpike ? 'playful' : 'thinking');
          });
        }
        return;
      }
    }

    var outcome = state.engine.selectCup(slotIndex);
    handlePostSelectionStep(outcome);
  }

  function handlePostSelectionStep(outcome) {
    if (!outcome || !outcome.ok) return;

    if (outcome.step === 'first_selected') {
      state.sound.playCardFlip();
      renderDuelState();
      return;
    }

    if (outcome.step === 'monty_hall') {
      state.sound.playCutInSting();
      renderDuelState('等一下——先看看我掀开的这杯，再决定要不要换。', 'playful');
      openMontyOverlay(outcome.monty);
      return;
    }

    if (outcome.step === 'stance_clash') {
      state.sound.playCardFlip();
      renderDuelState('揭杯前最后一步：暗扣立场牌，稳饮还是逼酒？', 'shuffling');
      openClashOverlay(outcome.clash);
      return;
    }

    stopSeriousTimer();
    state.sound.playRevealChime(outcome.guestDelta >= 32 || outcome.xiDelta >= 32);
    if (outcome.guestTipsy >= 70) {
      setTimeout(function () { state.sound.playHeartbeatSoft(); }, 250);
    }

    if (state.mascots) {
      if (outcome.xiDelta >= 30 && outcome.xiDelta > outcome.guestDelta) {
        state.mascots.trigger('both', 'happy', 2.4);
      } else if (outcome.guestDelta >= 32) {
        state.mascots.trigger('claude', 'nervous', 2.4);
      }
    }

    var reactSprite = null;
    if (outcome.xiDelta >= 32) {
      reactSprite = outcome.xiTipsy >= 65 ? 'tipsy' : 'flustered';
    } else if (outcome.guestDelta >= 32) {
      reactSprite = 'playful';
    }

    var buffNote = outcome.buffTriggered ? '（《晚潮热托迪》缓冲了 8°）' : '';
    var summary =
      '干杯。你 +' + outcome.guestDelta + '°' + buffNote +
      '，汐 +' + outcome.xiDelta + '°。' +
      outcome.reactionLine;

    if (outcome.matchOver) {
      state.busy = true;
      renderDuelState(summary, outcome.matchResult && outcome.matchResult.winner === 'guest' ? 'defeat' : reactSprite);
      setTimeout(function () {
        state.busy = false;
        showEndingOverlay(outcome.matchResult);
      }, 1350);
    } else {
      renderDuelState(summary, reactSprite);
    }
  }

  /* ------------------------------------------------------------------------
     结局密钥签浮层
     ------------------------------------------------------------------------ */
  function showEndingOverlay(result) {
    clearHoverTimer();
    clearTouchHoldTimer();
    stopSeriousTimer();
    stopMontyTimer();
    $('monty-overlay').classList.add('is-hidden');
    $('clash-overlay').classList.add('is-hidden');
    var endCfg = DATA.duelLines.endings;
    var isWin = result && result.winner === 'guest';
    state.lastResultWasLoss = !isWin;
    var cardEl = $('ending-card');
    cardEl.classList.toggle('is-serious-win', !!(isWin && result.seriousWin));

    if (isWin) {
      var wasFirstBeat = !state.beatenXi;
      state.memory.wins = (state.memory.wins || 0) + 1;
      savePersistentMemory(state.memory);
      state.beatenXi = true;
      state.spottedKey = true;

      // 关键设计：绝不由汐主动送钥匙！赢下后银钥匙只是滑露在吧台边缘，由玩家回吧台亲手顺走！
      saveSessionState();
      updateCounterSilverKeyProp();
      updateInventoryPill();
      updateObjectivePill();
      setXiSprite('defeat', true);
      if (state.mascots) state.mascots.trigger('both', 'happy', 3.5);

      var winBranch;
      if (state.doorDiscovered && !state.hasSilverKey) {
        winBranch = endCfg.guestWinWithDoor;
        $('ending-tag').textContent = result.seriousWin ? '完全体击破 · 吧台银光' : '胜负已分 · 吧台银光';
        $('btn-back-to-bar').textContent = '起身回吧台（去拿吧台边的银钥匙）';
      } else if (wasFirstBeat && !state.hasSilverKey) {
        winBranch = endCfg.guestWinFirstNoDoor;
        $('ending-tag').textContent = result.seriousWin ? '完全体击破 · 意外发现' : '胜负已分 · 意外瞥见';
        $('btn-back-to-bar').textContent = '起身回吧台看看';
      } else {
        winBranch = endCfg.guestWinRepeat;
        $('ending-tag').textContent = result.seriousWin ? '完全体连胜' : '胜负已分 · 畅饮一局';
        $('btn-back-to-bar').textContent = '起身回吧台';
      }

      $('ending-title').textContent = winBranch.title;
      if (result.seriousWin) {
        $('ending-dialogue').textContent = winBranch.seriousLine;
      } else {
        $('ending-dialogue').textContent = result.overkill ? winBranch.overkillLine : winBranch.normalLine;
      }

      var quotes = DATA.duelLines.coasterQuotes;
      var quote = quotes[Math.floor(Math.random() * quotes.length)];
      var dateStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
      var drinkName = state.chosenDrink ? state.chosenDrink.name : '未饮迎宾酒';
      var metaLine = (result.seriousWin ? '星月黑金酒签 · ' : '零时海吧酒签 · ') +
        '特调《' + drinkName + '》 · ' + result.roundsPlayed + ' 轮 · 汐 ' + result.xiTipsy + '°';

      state.lastCoasterData = {
        dateStr: dateStr,
        quote: quote,
        metaLine: metaLine,
        seriousWin: !!result.seriousWin
      };
      $('coaster-head-title').textContent = result.seriousWin ? '零时海吧 · 星月黑金酒签' : '零时海吧 · 微醺留念酒签';
      $('coaster-date').textContent = dateStr;
      $('coaster-quote').textContent = quote;
      $('coaster-meta').textContent = metaLine;
      $('coaster-preview').classList.remove('is-hidden');
      $('btn-download-coaster').classList.remove('is-hidden');
    } else {
      state.memory.losses = (state.memory.losses || 0) + 1;
      savePersistentMemory(state.memory);
      setXiSprite('welcome', false);

      $('ending-tag').textContent = '规矩如此 · 暂请离席';
      $('ending-title').textContent = endCfg.guestLoss.title;
      $('ending-dialogue').textContent = endCfg.guestLoss.line;
      $('coaster-preview').classList.add('is-hidden');
      $('btn-download-coaster').classList.add('is-hidden');
      $('btn-back-to-bar').textContent = '退回门外海堤醒醒神';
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
      if (state.lastResultWasLoss) {
        state.sound.playWindChime();
        enterRoom('exterior', true);
      } else {
        enterRoom('counter', false);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
