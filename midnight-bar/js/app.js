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
  var Profile = window.MidnightProfile;
  var Lore = window.MidnightLore;
  var TIDE_BUILD_VER = 'd2921d83e5';
  var tideLoadPromise = null;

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
        window.parent.postMessage({ type: 'midnight-bar:sync' }, location.origin);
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
    seenCardUids: {},
    aimBound: false,
    lastPointerX: 0,
    lastPointerY: 0,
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
    breakSplashUsedInMatch: false,
    cutinTimer: null,
    breakSplashTimer: null,
    seriousTimerId: null,
    seriousTimeLeft: 8.0,
    montyTimerId: null,
    montyTimeLeft: 6.0,
    idleWhisperTimer: null,
    idleWhisperIdx: 0,
    visitMeta: null,
    elevenExteriorPlayed: false,
    cupHoverStartedAt: 0,
    cupHoverSlot: null
  };

  /* ------------------------------------------------------------------------
     初始化
     ------------------------------------------------------------------------ */
  // 只在本次嵌入会话中保留邀请，不写进存档或后续的普通问候。
  var pendingVisit = null;

  function init() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('embed') === '1') {
      $('app').classList.add('is-embed');
    }
    var blogHost = params.get('host') === 'blog' && window.parent !== window;
    var invited = blogHost && params.get('embed') === '1' &&
      params.get('scene') === 'ghost-story' && !params.has('act') && !params.has('game');
    if (blogHost) {
      $('app').classList.add('is-blog-host');
      var backLink = document.querySelector('.back-home-link');
      if (backLink) {
        backLink.textContent = '← 回到博客';
        backLink.addEventListener('click', function (ev) {
          ev.preventDefault();
          window.parent.postMessage({ type: 'midnight-bar:close' }, location.origin);
        });
      }
    }

    state.memory.visits = (state.memory.visits || 0) + 1;
    savePersistentMemory(state.memory);
    if (Profile) {
      state.visitMeta = Profile.recordVisit();
    }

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

    if (Lore) {
      Lore.loadAll('data/').then(function () {
        applyLoreAndFeedToLayer1();
        refreshActDirectJumpButtons();
        handleDirectActUrlParam();
        var visit = invited && Lore.get('articleVisit');
        if (!visit || visit.id !== 'ghost-story' || !visit.line || !visit.returnLabel || !visit.stayLabel) return;
        pendingVisit = visit;
        // 词库到达时若访客已经开始探索，等下次主动点击汐，不抢当前的对话或剧情。
        if (state.room === 'exterior' && state.mode === 'explore' && !state.busy &&
            $('vn-layer').classList.contains('is-hidden') && $('acts-root').classList.contains('is-hidden')) {
          enterRoom('counter', false);
          talkToXiAtBar();
        }
      });
    }

    window.addEventListener('message', function (ev) {
      if (window.parent === window || ev.origin !== location.origin || ev.source !== window.parent) return;
      if (ev && ev.data && ev.data.type === 'midnight-bar:clear-memory') {
        invited = false;
        pendingVisit = null;
        if (Profile) Profile.resetAll();
        state.memory = { visits: 0, wins: 0, losses: 0, lastDrinkName: null };
        state.doorDiscovered = false;
        state.askedDoorBeforeWin = false;
        state.beatenXi = false;
        state.spottedKey = false;
        state.hasSilverKey = false;
        state.studyOpened = false;
        state.askedTopics = {};
        saveSessionState();
        refreshActDirectJumpButtons();
      }
    });
  }

  function applyLoreAndFeedToLayer1() {
    if (!Lore) return;
    var privText = Lore.get('meta.privacyNotice', '');
    var fanText = Lore.get('meta.fanDisclaimer', '');
    var privBar = $('mb-privacy-bar');
    var privEl = $('mb-privacy-text');
    var fanEl = $('mb-fan-disclaimer');
    if (privEl) privEl.textContent = privText;
    if (fanEl) fanEl.textContent = fanText;
    if (privBar) {
      var sepEl = privBar.querySelector('.mb-privacy-sep');
      if (sepEl) sepEl.classList.toggle('is-hidden', !(privText && fanText));
      privBar.classList.toggle('is-hidden', !(privText || fanText));
    }

    // 同步 /music/tracks.json 中的新增曲目到钢琴曲谱架
    var feed = Lore.getFeed();
    if (feed && Array.isArray(feed.musicTracks)) {
      var existingIds = {};
      for (var i = 0; i < DATA.pianoTracks.length; i++) {
        existingIds[DATA.pianoTracks[i].id] = true;
      }
      for (var j = 0; j < feed.musicTracks.length; j++) {
        var tr = feed.musicTracks[j];
        if (!tr || !tr.id || !tr.file) continue;
        if (window.MidnightMidiPiano && window.MidnightMidiPiano.registerTrack) {
          window.MidnightMidiPiano.registerTrack(tr.id, tr.file);
        }
        if (!existingIds[tr.id]) {
          existingIds[tr.id] = true;
          DATA.pianoTracks.push({
            id: tr.id,
            title: tr.title,
            composer: tr.composer || '夜潮曲库',
            tag: tr.night ? '夜潮同步' : '曲库同步',
            serious: !!tr.serious,
            xiLine: Lore.get('xiExtra.blogFeedTopic.fallback', '') || '这首曲谱刚从《夜潮》那边同步过来，慢慢听吧。'
          });
        }
      }
    }

    var enterAct2Btn = $('btn-enter-act2');
    if (enterAct2Btn) {
      enterAct2Btn.textContent = Lore.get('xiExtra.directJump.studyProceedBtn', '');
    }
  }

  function refreshActDirectJumpButtons() {
    var snap = Profile ? Profile.load() : {};
    var jump2 = $('btn-jump-act2');
    var jump3 = $('btn-jump-act3');
    var studyBtn = $('btn-enter-act2');
    var hasAct2 = !!(window.MidnightActs && window.MidnightActs.openAct2);
    var hasAct3 = !!(window.MidnightActs && window.MidnightActs.openAct3Door);

    if (jump2) {
      var show2 = !!(snap.l1Cleared && hasAct2);
      jump2.textContent = Lore ? Lore.get('xiExtra.directJump.toL2Tag', '') : '';
      jump2.classList.toggle('is-hidden', !show2);
    }
    if (jump3) {
      var show3 = !!hasAct3;
      jump3.textContent = Lore ? Lore.get('xiExtra.directJump.toL3Tag', '') : '';
      jump3.classList.toggle('is-hidden', !show3);
    }
    if (studyBtn) {
      studyBtn.classList.toggle('is-hidden', !hasAct2);
    }
  }

  function handleDirectActUrlParam() {
    var params = new URLSearchParams(window.location.search || '');
    var game = (params.get('game') || '').toLowerCase();
    if (game === 'ecard' && window.MidnightECardUI && window.MidnightECardUI.open) {
      var forceMid = params.get('midnight') === '1' ? true : undefined;
      window.MidnightECardUI.open({ midnightMode: forceMid });
      return;
    }
    var act = (params.get('act') || '').toLowerCase();
    if (!act || !window.MidnightActs) return;
    if ((act === '3' || act === 'general') && window.MidnightActs.openAct3Door) {
      window.MidnightActs.openAct3Door({ skipGate: true });
    } else if ((act === '2' || act === 'xiaoke') && window.MidnightActs.openAct2) {
      window.MidnightActs.openAct2({ skipIntro: false });
    }
  }

  function triggerExteriorElevenCameo() {
    if (state.elevenExteriorPlayed) return;
    var catEl = $('exterior-cat-eleven');
    if (!catEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    state.elevenExteriorPlayed = true;
    catEl.classList.remove('is-walking');
    void catEl.offsetWidth;
    catEl.classList.add('is-walking');
  }

  function preloadAssets() {
    var urls = [
      DATA.scenes.exterior, DATA.scenes.counter, DATA.scenes.counterFg,
      DATA.scenes.barAngle, DATA.scenes.piano, DATA.scenes.innerStudy, DATA.scenes.xiSmile,
      'assets/bg-card-table.webp',
      'assets/card-ecard-king.webp', 'assets/card-ecard-citizen.webp', 'assets/card-ecard-slave.webp',
      DATA.assets.duelCardBack, DATA.assets.duelCup,
      DATA.character.cutIns.cool, DATA.character.cutIns.serious, DATA.character.cutIns.blush
    ];
    Object.keys(DATA.character.sprites).forEach(function (k) {
      urls.push(DATA.character.sprites[k]);
    });
    if (DATA.cards) {
      Object.keys(DATA.cards).forEach(function (cid) {
        if (DATA.cards[cid] && DATA.cards[cid].artImg) {
          urls.push(DATA.cards[cid].artImg);
        }
      });
    }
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
      var actsRoot = $('acts-root');
      if (actsRoot && !actsRoot.classList.contains('is-hidden')) return;
      if (e.code === 'Tab' && state.mode === 'explore') {
        if (!$('vn-layer').classList.contains('is-hidden') || $('app').classList.contains('is-blog-host')) return;
        e.preventDefault();
        pulseHotspotScan();
      } else if ((e.code === 'Space' || e.code === 'Enter') && !$('vn-layer').classList.contains('is-hidden')) {
        if (!$('vn-choices').classList.contains('is-hidden')) return;
        e.preventDefault();
        advanceCaption();
      } else if ((e.code === 'Space' || e.code === 'Enter') && state.mode === 'duel' && !state.busy && state.engine && state.engine.phase === 'ROUND_END') {
        if ($('ending-overlay').classList.contains('is-hidden') && $('cg-modal').classList.contains('is-hidden')) {
          e.preventDefault();
          $('btn-next-round').click();
        }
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

  function setLightingState(lightMode) {
    var appEl = $('app');
    if (appEl) appEl.setAttribute('data-light', lightMode || 'explore');
  }

  function enterRoom(roomName, withTransition, entryBiasX) {
    closeCaption();
    state.mode = 'explore';
    state.room = roomName;
    clearHoverTimer();
    clearTouchHoldTimer();
    stopIdleWhispers();
    if (state.sound && state.sound.cancelSuspenseReveal) {
      state.sound.cancelSuspenseReveal();
    }

    var appEl = $('app');
    appEl.setAttribute('data-room', roomName);
    appEl.setAttribute('data-mode', 'explore');
    setLightingState('explore');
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
      if (roomName === 'exterior') {
        triggerExteriorElevenCameo();
      }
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
      if (state.sound.setMusicMood) {
        state.sound.setMusicMood(isIndoor ? 'chat' : 'door');
      }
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
      var ecardCanvas = $('ecard-mascot-canvas');
      if (ecardCanvas) {
        var ectx = ecardCanvas.getContext('2d');
        if (ectx) {
          ectx.imageSmoothingEnabled = false;
          ectx.clearRect(0, 0, ecardCanvas.width, ecardCanvas.height);
          ectx.drawImage(state.mascots.canvas, 0, 0, ecardCanvas.width, ecardCanvas.height);
        }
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

    if ($('prop-card-box')) {
      $('prop-card-box').addEventListener('click', function () {
        if (state.busy || state.mode !== 'explore') return;
        state.sound.unlock();
        state.sound.playCardDeal();
        openCardBoxMenu();
      });
    }
  }

  function withTideVer(url) {
    if (!TIDE_BUILD_VER || TIDE_BUILD_VER === '__' + 'MB_VER__') return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(TIDE_BUILD_VER);
  }

  function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = withTideVer(src);
      s.async = false;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function openTideAuction(opts) {
    if (!tideLoadPromise) {
      if (!document.getElementById('mb-tide-css')) {
        var link = document.createElement('link');
        link.id = 'mb-tide-css';
        link.rel = 'stylesheet';
        link.href = withTideVer('tide/tide.css');
        document.head.appendChild(link);
      }
      var files = [
        'tide/rules.js',
        'tide/ai/profile.js',
        'tide/ai/solver.js',
        'tide/audio.js',
        'tide/view.js',
        'tide/tide.js'
      ];
      tideLoadPromise = files.reduce(function (p, f) {
        return p.then(function () { return loadScriptOnce(f); });
      }, Promise.resolve()).catch(function (err) {
        tideLoadPromise = null;
        throw err;
      });
    }
    tideLoadPromise.then(function () {
      if (window.MidnightTideAuction && window.MidnightTideAuction.open) {
        window.MidnightTideAuction.open(opts || {});
      }
    });
  }

  function readTideStoreSafe() {
    try {
      var raw = localStorage.getItem('zeroBar.tide');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return { stats: {}, histogram: {} };
  }

  function getTideRecordNote() {
    var ts = readTideStoreSafe().stats || {};
    if (ts.bigWins || ts.bigLosses) {
      return '（大潮 ' + (ts.bigWins || 0) + ' 胜 ' + (ts.bigLosses || 0) + ' 负）';
    }
    if (ts.smallPlayed) {
      return '（小潮 ' + (ts.smallWins || 0) + '/' + ts.smallPlayed + ' 胜）';
    }
    return '';
  }

  function getECardRecordNote() {
    var prof = Profile ? Profile.load() : {};
    var ec = (prof && prof.ecard) || {};
    return (ec.wins || ec.losses)
      ? ('（历史战绩 ' + (ec.wins || 0) + ' 胜 ' + (ec.losses || 0) + ' 负' + (ec.midnightStamp ? ' · 🌙 真零时来客' : '') + '）')
      : '';
  }

  /* 汐的胡桃木星月牌盒：海吧多款私房牌局统一入口 */
  function openCardBoxMenu() {
    setXiSprite('playful', false);
    var recNote = getECardRecordNote();
    var tideRec = getTideRecordNote();
    var choices = [
      {
        label: '新创牌局 · 《涨潮拍卖》（小潮教学 / 9轮大潮 / 每日潮汐）' + tideRec,
        tag: '🌊 汐的原创',
        onSelect: function () {
          closeCaption();
          openTideAuction({ mode: 'standard' });
        }
      },
      {
        label: '移步靠海丝绒牌桌 · 玩一局《国王 · 农民 · 乞丐》' + recNote,
        tag: '✦ 塔罗牌局',
        onSelect: function () {
          closeCaption();
          if (window.MidnightECardUI && window.MidnightECardUI.open) {
            window.MidnightECardUI.open();
          }
        }
      },
      {
        label: '留在主吧台 · 玩一局《三杯试饮》' + (state.seriousMode ? '（完全体·认真局）' : ''),
        tag: state.seriousMode ? '★ 完全体' : '喝酒博弈',
        isSerious: state.seriousMode,
        onSelect: startDuelMode
      },
      { label: '先把牌盒盖上，待会儿再玩', onSelect: closeCaption }
    ];
    showCaption('汐的星月牌盒', ['「胡桃木牌盒里收着我最喜欢的几副牌。想试试我刚用杯垫和草稿本凑出来的《涨潮拍卖》，还是打《国王 · 农民 · 乞丐》或《三杯试饮》？」'], choices);
  }

  function startIdleWhispers() {
    stopIdleWhispers();
    state.idleWhisperTimer = setInterval(function () {
      if (state.room !== 'counter' || state.mode !== 'explore' || state.busy) return;
      if (!$('vn-layer').classList.contains('is-hidden')) return;
      if (!$('study-cutscene').classList.contains('is-hidden')) return;

      var baseList = DATA.xiVoice.idleWhispers || [];
      var extraList = (Lore && Array.isArray(Lore.get('xiExtra.idleWhispers'))) ? Lore.get('xiExtra.idleWhispers') : [];
      var list = baseList.concat(extraList);
      if (!list.length) return;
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
    if ($('btn-enter-act2')) {
      $('btn-enter-act2').addEventListener('click', function () {
        state.sound.unlock();
        state.sound.playCardFlip();
        $('study-cutscene').classList.add('is-hidden');
        if (window.MidnightActs && window.MidnightActs.openAct2) {
          window.MidnightActs.openAct2({ skipIntro: false });
        }
      });
    }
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
      if ($('app').classList.contains('is-blog-host')) {
        $('vn-choices').firstElementChild.focus({ preventScroll: true });
      }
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
      if ($('app').classList.contains('is-reading-post')) el.setAttribute('aria-describedby', 'vn-text');
      el.innerHTML =
        '<span class="vn-choice-inner">' +
          (ch.tag ? '<span class="vn-choice-tag' + (ch.isSerious ? ' is-serious' : '') + '">' + ch.tag + '</span>' : '') +
          '<span></span>' +
        '</span>';
      el.querySelector('.vn-choice-inner').lastElementChild.textContent = ch.label;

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
    if ($('app').classList.contains('is-reading-post')) {
      $('app').classList.remove('is-reading-post');
      $('diorama-viewport').inert = false;
    }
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
  function talkToXiAtBar(continueVisit) {
    setXiSprite(state.spottedKey && !state.hasSilverKey ? 'tipsy' : 'playful', false);
    var firstLine = '';
    var priority = true;
    var profSnap = Profile ? Profile.load() : {};
    if (profSnap.l3Cleared && Lore && Lore.get('xiExtra.afterGeneralLine')) {
      firstLine = Lore.get('xiExtra.afterGeneralLine');
    } else if (profSnap.l2ClearedDate && Lore && Lore.get('xiExtra.afterGazeLine')) {
      firstLine = Lore.get('xiExtra.afterGazeLine');
    } else if (state.visitMeta && state.visitMeta.isLongAbsence && Lore && Lore.get('xiExtra.returnLongAbsence')) {
      firstLine = Lore.get('xiExtra.returnLongAbsence');
    } else if (state.hasSilverKey) {
      firstLine = DATA.xiVoice.firstEnter.withKeyReturn;
    } else if (state.spottedKey) {
      firstLine = DATA.xiVoice.firstEnter.afterWinNoDoor;
    } else {
      priority = false;
      firstLine = state.memory.visits > 1 ? DATA.xiVoice.firstEnter.regularReturn : DATA.xiVoice.firstEnter.lateNight;
    }

    if (pendingVisit) {
      // 文末对话只有两个去向，避免点按文字时触发后面的场景热点。
      $('app').classList.add('is-reading-post');
      $('diorama-viewport').inert = true;
      var visit = pendingVisit;
      pendingVisit = null;
      var lines = priority ? [firstLine] : [];
      lines.push({ sprite: 'thinking', text: visit.line });
      showCaption(DATA.character.name, lines, [
        { label: visit.returnLabel, onSelect: function () {
          closeCaption();
          window.parent.postMessage({ type: 'midnight-bar:read' }, location.origin);
        } },
        { label: visit.stayLabel, onSelect: function () {
          closeCaption();
          talkToXiAtBar(true);
        } }
      ]);
      if (priority) $('vn-strip').focus({ preventScroll: true });
      return;
    }

    var choices = [];

    choices.push({
      label: (Lore && Lore.get('xiExtra.barMenu.chatLabel')) || '随便聊聊（关于汐 / 三款牌局 / 门后的人 / 汐的账本……）',
      tag: '和汐聊天',
      onSelect: function () { openXiChatTopicsMenu(); }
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
      label: ((Lore && Lore.get('xiExtra.barMenu.tideLabel')) || '移步海窗桌 · 玩一局「涨潮拍卖」（酒单竞拍 × 方糖满潮）') + getTideRecordNote(),
      tag: (Lore && Lore.get('xiExtra.barMenu.tideTag')) || '🌊 汐的原创',
      onSelect: function () {
        closeCaption();
        openTideAuction({ mode: 'standard' });
      }
    });

    choices.push({
      label: ((Lore && Lore.get('xiExtra.barMenu.ecardLabel')) || '移步海窗桌 · 玩一局「国王 · 农民 · 乞丐」（筹码诈唬 × 潮汐加压）') + getECardRecordNote(),
      tag: (Lore && Lore.get('xiExtra.barMenu.ecardTag')) || '✦ 塔罗牌局',
      onSelect: function () {
        closeCaption();
        if (window.MidnightECardUI && window.MidnightECardUI.open) {
          window.MidnightECardUI.open();
        }
      }
    });

    choices.push({
      label: ((Lore && Lore.get('xiExtra.barMenu.duelLabel')) || '坐主吧台 · 玩一局「三杯试饮」') + (state.seriousMode ? '（完全体·认真局）' : ''),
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

    if (profSnap.l1Cleared && window.MidnightActs && window.MidnightActs.openAct2 && Lore) {
      choices.push({
        label: Lore.get('xiExtra.directJump.toL2Label', ''),
        tag: Lore.get('xiExtra.directJump.toL2Tag', ''),
        onSelect: function () {
          closeCaption();
          window.MidnightActs.openAct2({ skipIntro: false });
        }
      });
    }

    if (window.MidnightActs && window.MidnightActs.openAct3Door && Lore) {
      choices.push({
        label: Lore.get('xiExtra.directJump.toL3Label', ''),
        tag: Lore.get('xiExtra.directJump.toL3Tag', ''),
        onSelect: function () {
          closeCaption();
          window.MidnightActs.openAct3Door();
        }
      });
    }

    choices.push({ label: '先在店里再逛逛', onSelect: closeCaption });
    var intro = continueVisit ? [DATA.xiVoice.talkMenuIntro] : [firstLine, DATA.xiVoice.talkMenuIntro];
    showCaption(DATA.character.name, intro, choices);
  }

  function buildXiRecordTopic() {
    var cfg = Lore ? Lore.get('xiExtra.recordTopic') : null;
    if (!cfg || !cfg.id) return null;

    var tide = readTideStoreSafe();
    var ts = tide.stats || {};
    var hist = tide.histogram || {};
    var prof = Profile ? Profile.load() : {};
    var ec = (prof && prof.ecard) || {};
    var mem = state.memory || {};
    var hasAny = (ts.totalMatches || 0) > 0 || (ec.wins || 0) + (ec.losses || 0) > 0 || (mem.games || 0) > 0;

    var lines = [];
    if (!hasAny) {
      lines = Array.isArray(cfg.emptyLines) ? cfg.emptyLines.slice() : [];
    } else {
      if (cfg.introLine) lines.push({ sprite: 'thinking', text: cfg.introLine });
      if ((ts.bigWins || 0) + (ts.bigLosses || 0) > 0 && cfg.tideSummaryTpl) {
        lines.push({
          sprite: 'playful',
          text: Lore.formatStr(cfg.tideSummaryTpl, {
            bigWins: ts.bigWins || 0,
            bigLosses: ts.bigLosses || 0,
            smallWins: ts.smallWins || 0,
            fullTides: ts.fullTides || 0
          })
        });
      } else if ((ts.smallPlayed || 0) > 0 && cfg.tideSmallOnlyTpl) {
        lines.push({
          sprite: 'playful',
          text: Lore.formatStr(cfg.tideSmallOnlyTpl, {
            smallPlayed: ts.smallPlayed || 0,
            smallWins: ts.smallWins || 0
          })
        });
      }
      if ((hist.total || 0) >= 5 && cfg.tideHabits) {
        var domKey = 'match';
        var domRatio = -1;
        var priorMap = { sugar: 0.11, low: 0.25, match: 0.36, high: 0.28 };
        Object.keys(priorMap).forEach(function (k) {
          var rate = ((hist[k] || 0) / hist.total) / priorMap[k];
          if (rate > domRatio) {
            domRatio = rate;
            domKey = k;
          }
        });
        if (cfg.tideHabits[domKey]) {
          lines.push({ sprite: domKey === 'sugar' ? 'sugar' : 'thinking', text: cfg.tideHabits[domKey] });
        }
      }
      if ((ec.wins || 0) + (ec.losses || 0) > 0 && cfg.ecardSummaryTpl) {
        lines.push({
          sprite: 'shuffling',
          text: Lore.formatStr(cfg.ecardSummaryTpl, {
            wins: ec.wins || 0,
            losses: ec.losses || 0,
            midnightNote: ec.midnightStamp ? (cfg.ecardMidnightTag || '') : ''
          })
        });
      }
      if ((mem.games || 0) > 0 && cfg.duelSummaryTpl) {
        lines.push({
          sprite: 'tipsy',
          text: Lore.formatStr(cfg.duelSummaryTpl, {
            games: mem.games || 0,
            wins: mem.wins || 0
          })
        });
      }
      if (cfg.closingLine) lines.push({ sprite: 'welcome', text: cfg.closingLine });
    }

    return {
      id: cfg.id,
      group: cfg.group || 'games',
      label: cfg.label,
      tag: cfg.tag,
      launchGame: cfg.launchGame,
      launchLabel: cfg.launchLabel,
      lines: lines
    };
  }

  function collectXiTopicsByGroup() {
    var t = DATA.xiTopics;
    var groups = {
      games: [],
      daily: [t.whoAreYou, t.aboutBar, t.dailyLife, t.aboutPets, t.aboutPiano],
      secrets: []
    };

    if (state.doorDiscovered && !state.hasSilverKey) {
      groups.secrets.push(t.aboutDoorBeforeWin);
    }
    if (state.sugarClicks > 0) {
      groups.daily.push(t.aboutSugar);
    }

    if (Lore) {
      var extraTopics = Lore.get('xiExtra.chatTopics');
      if (Array.isArray(extraTopics)) {
        extraTopics.forEach(function (topic) {
          if (!topic || !topic.id || !Array.isArray(topic.lines)) return;
          var g = topic.group && groups[topic.group] ? topic.group : 'daily';
          groups[g].push(topic);
        });
      }
      var recTopic = buildXiRecordTopic();
      if (recTopic) groups.games.push(recTopic);

      var elevenTopic = Lore.get('xiExtra.elevenTopic');
      if (elevenTopic && elevenTopic.id && Array.isArray(elevenTopic.lines)) {
        groups.secrets.push(elevenTopic);
      }
      var blogTopicCfg = Lore.get('xiExtra.blogFeedTopic');
      if (blogTopicCfg && blogTopicCfg.id) {
        var feed = Lore.getFeed();
        var dynLines = [];
        if (feed && feed.latestPosts && feed.latestPosts[0]) {
          dynLines.push({
            sprite: 'welcome',
            text: Lore.formatStr(blogTopicCfg.postTemplate, {
              title: feed.latestPosts[0].title,
              date: feed.latestPosts[0].date
            })
          });
        }
        if (feed && feed.now && feed.now.summary) {
          dynLines.push({
            sprite: 'playful',
            text: Lore.formatStr(blogTopicCfg.nowTemplate, { summary: feed.now.summary })
          });
        }
        if (!dynLines.length && blogTopicCfg.fallback) {
          dynLines.push({ sprite: 'welcome', text: blogTopicCfg.fallback });
        }
        groups.secrets.push({
          id: blogTopicCfg.id,
          label: blogTopicCfg.label,
          tag: blogTopicCfg.tag,
          lines: dynLines
        });
      }
    }
    return groups;
  }

  function openXiChatTopicsMenu(groupId) {
    setXiSprite('playful', false);
    var grouped = collectXiTopicsByGroup();
    var choices = [];

    if (!groupId) {
      if (state.doorDiscovered && !state.hasSilverKey && !state.askedTopics.aboutDoorBeforeWin) {
        choices.push({
          label: DATA.xiTopics.aboutDoorBeforeWin.label,
          tag: DATA.xiTopics.aboutDoorBeforeWin.tag,
          onSelect: function () { playXiTopic(DATA.xiTopics.aboutDoorBeforeWin, 'secrets'); }
        });
      }

      ['games', 'daily', 'secrets'].forEach(function (gKey) {
        var list = grouped[gKey] || [];
        if (!list.length) return;
        var seenCount = list.filter(function (item) { return !!state.askedTopics[item.id]; }).length;
        var countNote = seenCount > 0 ? ('（已聊 ' + seenCount + '/' + list.length + '）') : ('（' + list.length + ' 个话题）');
        var fallbacks = {
          games: { label: '聊聊海吧的三款牌局与账本', tag: '3 款牌局' },
          daily: { label: '聊聊你和这间深夜海吧', tag: '人物日常' },
          secrets: { label: '聊聊门后的人、黑猫十一与站内近况', tag: '秘闻近况' }
        };
        var cfg = (Lore && Lore.get('xiExtra.chatGroups.' + gKey)) || fallbacks[gKey];
        choices.push({
          label: (cfg.label || fallbacks[gKey].label) + countNote,
          tag: cfg.tag || fallbacks[gKey].tag,
          onSelect: function () { openXiChatTopicsMenu(gKey); }
        });
      });

      choices.push({
        label: (Lore && Lore.get('xiExtra.chatGroups.backToBar')) || '先聊到这儿，回吧台',
        onSelect: closeCaption
      });
      showCaption(DATA.character.name, [
        { sprite: 'playful', text: (Lore && Lore.get('xiExtra.chatGroups.intro')) || '想聊点什么？只要不是问我刚才藏了哪张底牌，一般我都肯答你。' }
      ], choices);
      return;
    }

    var topicList = grouped[groupId] || [];
    choices = topicList.map(function (topic) {
      var seen = !!state.askedTopics[topic.id];
      return {
        label: (seen ? '✓ ' : '') + topic.label,
        tag: topic.tag,
        onSelect: function () { playXiTopic(topic, groupId); }
      };
    });
    choices.push({
      label: '← ' + ((Lore && Lore.get('xiExtra.chatGroups.backToGroups')) || '换个话题分类'),
      onSelect: function () { openXiChatTopicsMenu(); }
    });
    choices.push({
      label: (Lore && Lore.get('xiExtra.chatGroups.backToBar')) || '先聊到这儿，回吧台',
      onSelect: closeCaption
    });
    var gIntro = (Lore && Lore.get('xiExtra.chatGroups.' + groupId + '.intro')) || '慢慢挑，今晚海吧不赶时间。';
    showCaption(DATA.character.name, [{ sprite: 'playful', text: gIntro }], choices);
  }

  function playXiTopic(topic, returnGroup) {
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

    var endChoices = [];
    if (returnGroup) {
      endChoices.push({
        label: (Lore && Lore.get('xiExtra.chatGroups.continueGroup')) || '接着聊这类其他话题',
        tag: '继续聊天',
        onSelect: function () { openXiChatTopicsMenu(returnGroup); }
      });
    }
    if (topic.launchGame === 'tide') {
      endChoices.push({
        label: topic.launchLabel || '去海窗桌来一局《涨潮拍卖》',
        tag: '🌊 涨潮拍卖',
        onSelect: function () {
          closeCaption();
          openTideAuction({ mode: 'standard' });
        }
      });
    } else if (topic.launchGame === 'ecard') {
      endChoices.push({
        label: topic.launchLabel || '去海窗桌开一局《国王 · 农民 · 乞丐》',
        tag: '✦ 国王乞丐',
        onSelect: function () {
          closeCaption();
          if (window.MidnightECardUI && window.MidnightECardUI.open) {
            window.MidnightECardUI.open();
          }
        }
      });
    } else if (topic.launchGame === 'duel') {
      endChoices.push({
        label: topic.launchLabel || '陪你开一局「三杯试饮」',
        tag: '🍷 三杯试饮',
        onSelect: startDuelMode
      });
    } else {
      endChoices.push({
        label: (Lore && Lore.get('xiExtra.barMenu.cardBoxShortcut')) || '打开星月牌盒挑一局（3 款牌局）',
        tag: (Lore && Lore.get('xiExtra.barMenu.cardBoxTag')) || '✦ 星月牌盒',
        onSelect: openCardBoxMenu
      });
    }
    endChoices.push({
      label: (Lore && Lore.get('xiExtra.chatGroups.backToGroups')) || '换个话题分类',
      onSelect: function () { openXiChatTopicsMenu(); }
    });
    endChoices.push({ label: '好啦，我先四处转转', onSelect: closeCaption });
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
        {
          label: (Lore && Lore.get('xiExtra.barMenu.cardBoxShortcut')) || '打开星月牌盒挑一局（3 款牌局）',
          tag: (Lore && Lore.get('xiExtra.barMenu.cardBoxTag')) || '✦ 牌盒',
          onSelect: openCardBoxMenu
        },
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
    if ($('btn-jump-act2')) {
      $('btn-jump-act2').addEventListener('click', function () {
        state.sound.unlock();
        if (window.MidnightActs && window.MidnightActs.openAct2) {
          window.MidnightActs.openAct2({ skipIntro: false });
        }
      });
    }
    if ($('btn-jump-act3')) {
      $('btn-jump-act3').addEventListener('click', function () {
        state.sound.unlock();
        if (window.MidnightActs && window.MidnightActs.openAct3Door) {
          window.MidnightActs.openAct3Door();
        }
      });
    }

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
    state.seenCardUids = {};
    state.lastResultWasLoss = false;
    state.breakSplashUsedInMatch = false;
    clearAimArc();
    var fxLayer = $('duel-fx-layer');
    if (fxLayer) fxLayer.innerHTML = '';
    resetRoundHesitation();

    $('app').setAttribute('data-mode', 'duel');
    setLightingState(state.seriousMode ? 'climax' : 'duel');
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

    if (state.sound && state.sound.setMusicMood) {
      state.sound.setMusicMood(setup.seriousMode ? 'climax' : 'duel');
    }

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
    var xiRatio = eng.xi.tipsy / (eng.xiMaxTipsy || 180);
    if (xiRatio >= 0.65) setXiSprite('tipsy', false);
    else if (state.seriousMode) setXiSprite('shuffling', false);
    else if (eng.phase === 'PREVIEW_MENU') setXiSprite('thinking', false);
    else if (xiRatio >= 0.30) setXiSprite('playful', false);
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

    var beatAccMs = 0;
    var beatTargetMs = state.sound && state.sound.getBeatIntervalMs ? state.sound.getBeatIntervalMs() : 520;
    state.seriousTimerId = setInterval(function () {
      if (state.mode !== 'duel' || state.engine.phase !== 'CARD_AND_PICK' || state.busy) return;
      state.seriousTimeLeft = Math.max(0, state.seriousTimeLeft - 0.1);
      $('duel-timer-val').textContent = state.seriousTimeLeft.toFixed(1) + 's';
      $('duel-timer-fill').style.width = ((state.seriousTimeLeft / 8.0) * 100).toFixed(1) + '%';

      var isCrit = state.seriousTimeLeft <= 3.0 && state.seriousTimeLeft > 0;
      wrap.classList.toggle('is-critical', isCrit);

      beatAccMs += 100;
      if (beatAccMs >= beatTargetMs) {
        beatAccMs -= beatTargetMs;
        beatTargetMs = state.sound && state.sound.getBeatIntervalMs ? state.sound.getBeatIntervalMs() : 520;
        if (state.seriousTimeLeft > 0) {
          state.sound.playTickUrgent(isCrit);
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

  function updateTipsyGobletSvg(rectId, topId, ratio, isXi) {
    var rect = $(rectId);
    var topLine = $(topId);
    if (!rect || !topLine) return;
    var pct = Math.max(0, Math.min(1, ratio || 0));
    var h = pct <= 0 ? 0 : Math.max(2.2, Math.round(pct * 18.5 * 10) / 10);
    var y = 28 - h;
    var color = isXi
      ? (pct >= 0.7 ? '#cf6c77' : (pct >= 0.35 ? '#c48872' : '#7498cc'))
      : (pct >= 0.7 ? '#d95b6c' : (pct >= 0.35 ? '#dfb06a' : '#6ab8b0'));
    rect.setAttribute('y', String(y));
    rect.setAttribute('height', String(h));
    rect.setAttribute('fill', color);
    topLine.setAttribute('y1', String(y));
    topLine.setAttribute('y2', String(y));
    topLine.setAttribute('opacity', pct <= 0 ? '0' : '0.88');
  }

  function renderDuelState(speechText, spriteOverride) {
    var eng = state.engine;
    var duelHudEl = $('duel-hud');
    if (duelHudEl) duelHudEl.setAttribute('data-phase', eng.phase || '');
    $('duel-round-badge').textContent = '第 ' + eng.round + ' 轮';
    $('duel-shells-badge').textContent = '🐚 × ' + eng.guest.shells;

    var gMax = eng.guestMaxTipsy || 150;
    var xMax = eng.xiMaxTipsy || 180;
    $('guest-tipsy-val').textContent = eng.guest.tipsy + ' / ' + gMax + '°';
    $('xi-tipsy-val').textContent = eng.xi.tipsy + ' / ' + xMax + '°';
    $('guest-tipsy-bar').style.width = Math.min(100, (eng.guest.tipsy / gMax) * 100).toFixed(1) + '%';
    $('xi-tipsy-bar').style.width = Math.min(100, (eng.xi.tipsy / xMax) * 100).toFixed(1) + '%';
    updateTipsyGobletSvg('guest-cup-liq', 'guest-cup-top', eng.guest.tipsy / gMax, false);
    updateTipsyGobletSvg('xi-cup-liq', 'xi-cup-top', eng.xi.tipsy / xMax, true);

    var gRatio = eng.guest.tipsy / gMax;
    var tipsyTier = gRatio >= 0.65 ? 'high' : (gRatio >= 0.35 ? 'mid' : 'low');
    var inClimax = eng.isClimax() || state.seriousMode;
    $('app').setAttribute('data-guest-tipsy', tipsyTier);
    $('app').setAttribute('data-climax', eng.isClimax() ? '1' : '0');
    setLightingState(inClimax ? 'climax' : 'duel');
    if (state.sound && state.sound.setMusicMood) {
      state.sound.setMusicMood(inClimax ? 'climax' : 'duel');
    }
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
          '<span class="cup-reveal-beam"></span>' +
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
        state.cupHoverStartedAt = Date.now();
        state.cupHoverSlot = idx;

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
        if (Profile && state.cupHoverSlot === idx && state.cupHoverStartedAt > 0) {
          Profile.recordHoverDuration((Date.now() - state.cupHoverStartedAt) / 1000);
        }
        state.cupHoverStartedAt = 0;
        state.cupHoverSlot = null;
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
        if (Profile && state.cupHoverSlot === idx && state.cupHoverStartedAt > 0) {
          Profile.recordHoverDuration((Date.now() - state.cupHoverStartedAt) / 1000);
        }
        state.cupHoverStartedAt = 0;
        state.cupHoverSlot = null;
        clearHoverTimer();
        clearTouchHoldTimer();
        handleCupClick(idx);
      });
      row.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     竖版星海塔罗牌纹章工厂 + 发牌 3D 翻面 + 3D 扇形倾斜 + 星轨瞄准 + 飞牌爆发
     ------------------------------------------------------------------------ */
  function isReducedMotionPref() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function getCardTierClass(cardId) {
    if (cardId === 'aroma' || cardId === 'water') return 'tier-light';
    if (cardId === 'feint') return 'tier-mind';
    if (cardId === 'swap' || cardId === 'spike') return 'tier-tipsy';
    return 'tier-climax';
  }

  function getCardRoman(cardId) {
    var map = {
      aroma: 'I', water: 'II', feint: 'III',
      swap: 'IV', spike: 'V', courtesy: 'VI', doubleToast: 'VII',
      xi_swap: '★', xi_spike: '★', xi_mist: '★', xi_seal: '★'
    };
    return map[cardId] || '✦';
  }

  function buildTarotEmblemSVG(cardId) {
    var g = '#f5d89a';
    var a = '#dfb06a';
    var s = '#78c4bc';
    var r = '#e38690';
    var shapes = '';

    if (cardId === 'aroma') {
      shapes =
        '<circle cx="32" cy="34" r="21" fill="none" stroke="' + s + '" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="3 3"/>' +
        '<path d="M22 40 L42 40 L39 50 Q32 54 25 50 Z" fill="rgba(120,196,188,0.2)" stroke="' + g + '" stroke-width="1.6"/>' +
        '<path d="M27 54 L37 54 M32 50 L32 54" stroke="' + a + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M26 36 C24 29 31 27 28 19 C26 14 31 11 33 10" fill="none" stroke="' + s + '" stroke-width="1.7" stroke-linecap="round"/>' +
        '<path d="M35 36 C38 30 33 25 37 18 C39 14 37 12 36 11" fill="none" stroke="' + g + '" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M46 16 L47.5 19.5 L51 21 L47.5 22.5 L46 26 L44.5 22.5 L41 21 L44.5 19.5 Z" fill="' + g + '"/>';
    } else if (cardId === 'water') {
      shapes =
        '<path d="M21 20 L43 20 L40 50 Q32 54 24 50 Z" fill="rgba(120,196,188,0.16)" stroke="' + g + '" stroke-width="1.6"/>' +
        '<ellipse cx="32" cy="31" rx="10" ry="2.8" fill="rgba(120,196,188,0.36)" stroke="' + s + '" stroke-width="1.2"/>' +
        '<rect x="27" y="25" width="9" height="9" rx="1.8" transform="rotate(18 31.5 29.5)" fill="rgba(220,248,255,0.28)" stroke="' + g + '" stroke-width="1.2"/>' +
        '<path d="M16 42 Q24 38 32 42 T48 42" fill="none" stroke="' + s + '" stroke-width="1.3" stroke-opacity="0.72"/>' +
        '<circle cx="20" cy="15" r="2" fill="' + s + '"/><circle cx="46" cy="14" r="1.5" fill="' + g + '"/>';
    } else if (cardId === 'feint') {
      shapes =
        '<path d="M32 48 L12 24 A28 28 0 0 1 52 24 Z" fill="rgba(155,187,240,0.16)" stroke="' + g + '" stroke-width="1.6"/>' +
        '<path d="M32 48 L21 19 M32 48 L32 16 M32 48 L43 19" stroke="' + a + '" stroke-width="1.1" stroke-opacity="0.8"/>' +
        '<path d="M22 30 Q32 22 42 30 Q32 38 22 30 Z" fill="rgba(12,18,34,0.85)" stroke="' + g + '" stroke-width="1.4"/>' +
        '<circle cx="32" cy="30" r="3.4" fill="#9bbbf0"/>' +
        '<circle cx="33" cy="29" r="1.2" fill="#fff"/>';
    } else if (cardId === 'swap') {
      shapes =
        '<path d="M16 26 L26 26 L24 38 Q21 41 18 38 Z" fill="rgba(223,176,106,0.2)" stroke="' + g + '" stroke-width="1.5"/>' +
        '<path d="M38 26 L48 26 L46 38 Q43 41 40 38 Z" fill="rgba(120,196,188,0.22)" stroke="' + g + '" stroke-width="1.5"/>' +
        '<path d="M20 19 Q32 8 44 18" fill="none" stroke="' + g + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M40 15 L45 18.5 L40.5 22" fill="none" stroke="' + g + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M44 45 Q32 56 20 46" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M24 49 L19 45.5 L23.5 42" fill="none" stroke="' + s + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="32" cy="32" r="2.6" fill="' + g + '"/>';
    } else if (cardId === 'spike' || cardId === 'xi_spike') {
      shapes =
        '<path d="M18 14 L38 34" stroke="' + g + '" stroke-width="2.1" stroke-linecap="round"/>' +
        '<ellipse cx="42" cy="38" rx="6.5" ry="4" transform="rotate(35 42 38)" fill="rgba(223,176,106,0.3)" stroke="' + g + '" stroke-width="1.5"/>' +
        '<path d="M34 40 C34 40 28 48 34 53 C40 48 34 40 34 40 Z" fill="' + a + '" stroke="' + g + '" stroke-width="1.2"/>' +
        '<path d="M23 44 C23 44 20 49 23 52 C26 49 23 44 23 44 Z" fill="' + r + '"/>' +
        '<path d="M46 14 L47.6 18 L51.5 19.5 L47.6 21 L46 25 L44.4 21 L40.5 19.5 L44.4 18 Z" fill="' + g + '"/>';
    } else if (cardId === 'courtesy') {
      shapes =
        '<path d="M14 44 L50 44" stroke="' + g + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M18 44 A14 14 0 0 1 46 44" fill="rgba(227,134,144,0.22)" stroke="' + g + '" stroke-width="1.7"/>' +
        '<circle cx="32" cy="27" r="3" fill="' + g + '"/>' +
        '<path d="M26 14 A8 8 0 1 0 38 22 A6 6 0 1 1 26 14 Z" fill="' + g + '" opacity="0.88"/>';
    } else if (cardId === 'doubleToast') {
      shapes =
        '<g transform="rotate(-14 24 38)"><path d="M15 20 L29 20 L27 36 Q22 40 17 36 Z" fill="rgba(227,134,144,0.28)" stroke="' + g + '" stroke-width="1.6"/><path d="M22 38 L22 50 M17 50 L27 50" stroke="' + a + '" stroke-width="1.6" stroke-linecap="round"/></g>' +
        '<g transform="rotate(14 40 38)"><path d="M35 20 L49 20 L47 36 Q42 40 37 36 Z" fill="rgba(223,176,106,0.28)" stroke="' + g + '" stroke-width="1.6"/><path d="M42 38 L42 50 M37 50 L47 50" stroke="' + a + '" stroke-width="1.6" stroke-linecap="round"/></g>' +
        '<path d="M32 9 L33.8 14.5 L39 16 L33.8 17.5 L32 23 L30.2 17.5 L25 16 L30.2 14.5 Z" fill="' + g + '"/>';
    } else if (cardId === 'xi_swap') {
      shapes =
        '<circle cx="32" cy="32" r="19" fill="none" stroke="' + g + '" stroke-width="1.4" stroke-dasharray="4 3"/>' +
        '<path d="M18 26 Q32 14 46 26 M46 38 Q32 50 18 38" fill="none" stroke="' + r + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="22" cy="32" r="4" fill="' + g + '"/><circle cx="42" cy="32" r="4" fill="' + s + '"/>';
    } else if (cardId === 'xi_mist') {
      shapes =
        '<path d="M14 36 Q22 28 32 34 T50 32" fill="none" stroke="' + g + '" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M16 44 Q26 38 36 43 T50 42" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M24 20 A10 10 0 1 0 40 28 A8 8 0 1 1 24 20 Z" fill="' + g + '"/>';
    } else {
      // xi_seal
      shapes =
        '<path d="M14 32 Q32 18 50 32 Q32 46 14 32 Z" fill="rgba(227,134,144,0.22)" stroke="' + g + '" stroke-width="1.8"/>' +
        '<circle cx="32" cy="32" r="6" fill="' + r + '" stroke="' + g + '" stroke-width="1.4"/>' +
        '<circle cx="32" cy="32" r="2.2" fill="#fff"/>';
    }

    return '<svg class="tarot-emblem-svg" viewBox="0 0 64 64" aria-hidden="true">' + shapes + '</svg>';
  }

  function buildTarotArtMarkup(card) {
    var def = (card && DATA.cards && DATA.cards[card.id]) ? DATA.cards[card.id] : null;
    var src = (card && card.artImg) || (def && def.artImg) || null;
    var pos = (card && card.artPos) || (def && def.artPos) || '50% 50%';
    if (src) {
      return '<img class="tarot-art-img" src="' + src + '" alt="' + (card ? card.name : '') + '" style="object-position:' + pos + ';">';
    }
    return buildTarotEmblemSVG(card ? card.id : 'aroma');
  }

  function animateDealCardFromDeck(cardEl, staggerIndex) {
    if (!cardEl || isReducedMotionPref()) return;
    var deckEl = $('duel-deck-stack');
    if (!deckEl) return;
    var deckRect = deckEl.getBoundingClientRect();
    var cardRect = cardEl.getBoundingClientRect();
    if (!deckRect.width || !cardRect.width) return;

    var dx = (deckRect.left + deckRect.width * 0.5) - (cardRect.left + cardRect.width * 0.5);
    var dy = (deckRect.top + deckRect.height * 0.5) - (cardRect.top + cardRect.height * 0.5);
    var delay = staggerIndex * 115;

    cardEl.classList.add('is-dealing-flip');
    var inner = cardEl.querySelector('.tarot-card-inner');
    if (inner) inner.style.animationDelay = delay + 'ms';

    var fanY = cardEl.style.getPropertyValue('--fan-y') || '0px';
    var fanRot = cardEl.style.getPropertyValue('--fan-rot') || '0deg';

    if (typeof cardEl.animate === 'function') {
      cardEl.animate([
        { transform: 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) rotate(-18deg) scale(0.56)', opacity: 0.15 },
        { transform: 'translate3d(' + (dx * 0.32).toFixed(1) + 'px,' + (dy * 0.35 - 38).toFixed(1) + 'px,0) rotate(-5deg) scale(0.95)', opacity: 1, offset: 0.55 },
        { transform: 'translate3d(0px,' + fanY + ',0) rotate(' + fanRot + ') scale(1)', opacity: 1 }
      ], {
        duration: 540,
        delay: delay,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards'
      });
    }

    setTimeout(function () {
      if (state.sound && state.sound.playCardDeal) state.sound.playCardDeal();
      deckEl.classList.remove('is-dealing');
      void deckEl.offsetWidth;
      deckEl.classList.add('is-dealing');
    }, delay + 15);

    setTimeout(function () {
      cardEl.classList.remove('is-dealing-flip');
      if (inner) inner.style.animationDelay = '';
    }, delay + 620);
  }

  function applyFanHoverParting(gridEl, hoveredIndex) {
    if (!gridEl) return;
    var cards = gridEl.querySelectorAll('.tarot-card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.remove('is-left-of-hover', 'is-right-of-hover');
      if (hoveredIndex >= 0 && i < hoveredIndex) cards[i].classList.add('is-left-of-hover');
      else if (hoveredIndex >= 0 && i > hoveredIndex) cards[i].classList.add('is-right-of-hover');
    }
  }

  function clearAimArc() {
    var svg = $('duel-aim-svg');
    if (svg) svg.classList.add('is-hidden');
  }

  function updateAimArc(targetX, targetY) {
    var svg = $('duel-aim-svg');
    if (!svg || !state.targeting || state.mode !== 'duel') {
      clearAimArc();
      return;
    }
    var activeCard = document.querySelector('#hand-grid .tarot-card.is-active');
    if (!activeCard) {
      clearAimArc();
      return;
    }
    var r = activeCard.getBoundingClientRect();
    var sx = r.left + r.width * 0.5;
    var sy = r.top + 16;
    var ex = typeof targetX === 'number' ? targetX : sx;
    var ey = typeof targetY === 'number' ? targetY : (sy - 140);

    // 若光标正悬停在某只酒盅上，自动轻吸附至杯身中心
    var hoveredCup = document.querySelector('#cups-row .cup-slot.is-targeting:hover');
    if (hoveredCup) {
      var cr = hoveredCup.getBoundingClientRect();
      ex = cr.left + cr.width * 0.5;
      ey = cr.top + cr.height * 0.42;
    }

    var cx = (sx + ex) * 0.5;
    var cy = Math.min(sy, ey) - Math.min(130, Math.max(54, Math.hypot(ex - sx, ey - sy) * 0.32));
    var d = 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);

    svg.classList.remove('is-hidden');
    var pathEl = $('duel-aim-path');
    var glowEl = $('duel-aim-glow');
    var tipEl = $('duel-aim-tip');
    if (pathEl) pathEl.setAttribute('d', d);
    if (glowEl) glowEl.setAttribute('d', d);
    if (tipEl) {
      tipEl.setAttribute('cx', ex.toFixed(1));
      tipEl.setAttribute('cy', ey.toFixed(1));
    }
  }

  function bindAimTracker() {
    if (state.aimBound) return;
    state.aimBound = true;
    document.addEventListener('pointermove', function (e) {
      state.lastPointerX = e.clientX;
      state.lastPointerY = e.clientY;
      if (state.targeting && state.mode === 'duel') {
        updateAimArc(e.clientX, e.clientY);
      }
    });
  }

  function spawnImpactBurst(x, y) {
    var layer = $('duel-fx-layer');
    if (!layer || isReducedMotionPref()) return;
    var ring = document.createElement('div');
    ring.className = 'card-impact-ring';
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    layer.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 560);

    for (var i = 0; i < 8; i++) {
      var sp = document.createElement('div');
      sp.className = 'card-spark';
      var ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.35;
      var dist = 34 + Math.random() * 34;
      sp.style.left = x + 'px';
      sp.style.top = y + 'px';
      sp.style.setProperty('--sx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      sp.style.setProperty('--sy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      layer.appendChild(sp);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 580);
      })(sp);
    }
  }

  function launchCardFlightAndBurst(cardUid, targetEl) {
    var layer = $('duel-fx-layer');
    if (!layer) return;
    if (state.sound && state.sound.playCardCast) state.sound.playCardCast();

    var srcCard = cardUid ? document.querySelector('#hand-grid .tarot-card[data-uid="' + cardUid + '"]') : null;
    var tx = window.innerWidth * 0.5;
    var ty = window.innerHeight * 0.48;
    if (targetEl) {
      var tr = targetEl.getBoundingClientRect();
      tx = tr.left + tr.width * 0.5;
      ty = tr.top + tr.height * 0.42;
    }

    if (isReducedMotionPref() || !srcCard || typeof srcCard.animate !== 'function') {
      spawnImpactBurst(tx, ty);
      return;
    }

    var sr = srcCard.getBoundingClientRect();
    var ghost = srcCard.cloneNode(true);
    ghost.className = 'tarot-card flying-card-ghost ' + getCardTierClass(srcCard.dataset.cardId || '');
    ghost.style.left = sr.left + 'px';
    ghost.style.top = sr.top + 'px';
    ghost.style.width = sr.width + 'px';
    ghost.style.height = sr.height + 'px';
    ghost.style.transform = 'none';
    layer.appendChild(ghost);

    var dx = tx - (sr.left + sr.width * 0.5);
    var dy = ty - (sr.top + sr.height * 0.5);

    var anim = ghost.animate([
      { transform: 'translate3d(0,0,0) scale(1.06) rotate(0deg)', opacity: 1 },
      { transform: 'translate3d(' + (dx * 0.65).toFixed(1) + 'px,' + (dy * 0.65 - 28).toFixed(1) + 'px,0) scale(1.12) rotate(5deg)', opacity: 1, offset: 0.52 },
      { transform: 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(0.42) rotate(12deg)', opacity: 0 }
    ], { duration: 400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

    setTimeout(function () {
      spawnImpactBurst(tx, ty);
      if (targetEl) {
        targetEl.classList.remove('is-hit-pulse');
        void targetEl.offsetWidth;
        targetEl.classList.add('is-hit-pulse');
      }
    }, 240);

    anim.finished.then(function () {
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
    }).catch(function () {
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
    });
  }

  function spawnTableFloatText(anchorEl, text, tone) {
    var layer = $('duel-fx-layer');
    if (!layer || !text) return;
    var x = window.innerWidth * 0.5;
    var y = window.innerHeight * 0.44;
    if (anchorEl) {
      var r = anchorEl.getBoundingClientRect();
      x = r.left + r.width * 0.5;
      y = r.top + Math.min(28, r.height * 0.25);
    }
    var el = document.createElement('div');
    el.className = 'duel-float-num' + (tone ? (' is-' + tone) : '');
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    layer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1280);
  }

  function showXiCenterCardReveal(xiAction) {
    var layer = $('duel-fx-layer');
    if (!layer || !xiAction || isReducedMotionPref()) return;
    if (state.sound && state.sound.playCardDeal) state.sound.playCardDeal();

    var wrap = document.createElement('div');
    wrap.className = 'xi-stage-card-wrap';
    wrap.innerHTML =
      '<div class="xi-stage-card-inner">' +
        '<div class="tarot-face tarot-face-back"><img src="' + DATA.assets.duelCardBack + '" alt=""></div>' +
        '<div class="tarot-face tarot-face-front xi-stage-face-front">' +
          '<span class="tarot-corner-stars" aria-hidden="true"></span>' +
          '<div class="tarot-head">' +
            '<span class="tarot-tier">XI · 翻牌</span>' +
            '<span class="tarot-cost">★ 王牌</span>' +
          '</div>' +
          '<div class="tarot-art-frame">' + buildTarotEmblemSVG(xiAction.type) + '</div>' +
          '<div class="tarot-title">' + xiAction.cardName + '</div>' +
          '<p class="tarot-desc">' + (xiAction.desc || '汐暗置的牌桌奇招') + '</p>' +
        '</div>' +
      '</div>';
    layer.appendChild(wrap);
    setTimeout(function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }, 1420);
  }

  function renderHandGrid() {
    var grid = $('hand-grid');
    grid.innerHTML = '';
    var eng = state.engine;
    var hand = eng.guest.hand;
    bindAimTracker();

    if (hand.length === 0) {
      grid.innerHTML = '<div class="hand-empty-note">手牌已打完，直接点击吧台酒盅即可。</div>';
      clearAimArc();
      return;
    }

    var count = hand.length;
    var newCardEls = [];

    hand.forEach(function (card, index) {
      var check = eng.canPlayCard(card.uid);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tarot-card ' + getCardTierClass(card.id);
      btn.dataset.uid = card.uid;
      btn.dataset.cardId = card.id;

      // 计算对称弧形扇面角度与拱高
      var mid = (count - 1) / 2;
      var offset = index - mid;
      var rot = (offset * 5.2).toFixed(2) + 'deg';
      var arcY = Math.round(Math.abs(offset) * Math.abs(offset) * 7) + 'px';
      btn.style.setProperty('--fan-rot', rot);
      btn.style.setProperty('--fan-y', arcY);
      btn.style.setProperty('--fan-z', String(2 + index));

      var isWaitingShuffle = eng.phase === 'PREVIEW_MENU' && eng.guest.tipsy >= card.minTipsy;
      if (!check.ok) btn.classList.add(isWaitingShuffle ? 'is-waiting-shuffle' : 'is-locked');
      if (state.targeting && state.targeting.cardUid === card.uid) btn.classList.add('is-active');
      var upgraded = card.upgradeAt !== null && eng.guest.tipsy >= card.upgradeAt;
      if (upgraded) btn.classList.add('is-upgraded');

      var costBadge = upgraded ? '★ 进阶' : (card.minTipsy === 0 ? '0°' : (card.minTipsy + '°+'));
      var lockBanner = '';
      if (!check.ok) {
        if (eng.phase === 'PREVIEW_MENU') lockBanner = '盖盅后可用';
        else if (eng.guest.tipsy < card.minTipsy) lockBanner = '🔒 微醺 ' + card.minTipsy + '° 解锁';
        else lockBanner = '🔒 本轮暂不可用';
      }

      btn.disabled = eng.phase !== 'CARD_AND_PICK' || state.busy || !check.ok;
      btn.title = check.ok ? card.detail : check.reason;
      btn.innerHTML =
        '<div class="tarot-card-inner">' +
          '<div class="tarot-face tarot-face-back">' +
            '<img src="' + DATA.assets.duelCardBack + '" alt="">' +
          '</div>' +
          '<div class="tarot-face tarot-face-front">' +
            '<span class="tarot-corner-stars" aria-hidden="true"></span>' +
            '<span class="tarot-foil" aria-hidden="true"></span>' +
            '<div class="tarot-head">' +
              '<span class="tarot-tier">' + getCardRoman(card.id) + ' · ' + card.tier + '</span>' +
              '<span class="tarot-cost">' + costBadge + '</span>' +
            '</div>' +
            '<div class="tarot-art-frame">' + buildTarotArtMarkup(card) + '</div>' +
            '<div class="tarot-title">' + card.name + '</div>' +
            '<p class="tarot-desc">' + (upgraded && card.upgradeHint ? card.upgradeHint : card.summary) + '</p>' +
            (lockBanner ? '<div class="tarot-lock-ribbon">' + lockBanner + '</div>' : '') +
          '</div>' +
        '</div>';

      // 悬停邻牌让位 + 3D 透视倾斜 + 鎏金扫光
      btn.addEventListener('pointerenter', function (ev) {
        if (ev.pointerType !== 'mouse' || btn.disabled) return;
        applyFanHoverParting(grid, index);
        if (state.sound && state.sound.playHoverTick) state.sound.playHoverTick();
      });
      btn.addEventListener('pointermove', function (ev) {
        if (ev.pointerType !== 'mouse' || btn.disabled) return;
        var rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var px = (ev.clientX - rect.left) / rect.width;
        var py = (ev.clientY - rect.top) / rect.height;
        var tiltY = ((px - 0.5) * 18).toFixed(2) + 'deg';
        var tiltX = ((0.5 - py) * 14).toFixed(2) + 'deg';
        btn.style.setProperty('--tilt-x', tiltX);
        btn.style.setProperty('--tilt-y', tiltY);
        var foil = btn.querySelector('.tarot-foil');
        if (foil) {
          foil.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          foil.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        }
      });
      btn.addEventListener('pointerleave', function () {
        applyFanHoverParting(grid, -1);
        btn.style.setProperty('--tilt-x', '0deg');
        btn.style.setProperty('--tilt-y', '0deg');
      });

      btn.addEventListener('click', function () { handleCardClick(card); });
      grid.appendChild(btn);

      if (!state.seenCardUids[card.uid]) {
        state.seenCardUids[card.uid] = true;
        newCardEls.push(btn);
      }
    });

    if (newCardEls.length > 0) {
      requestAnimationFrame(function () {
        newCardEls.forEach(function (el, idx) {
          animateDealCardFromDeck(el, idx);
        });
      });
    }

    if (state.targeting) {
      requestAnimationFrame(function () {
        updateAimArc(state.lastPointerX || window.innerWidth * 0.5, state.lastPointerY || window.innerHeight * 0.45);
      });
    } else {
      clearAimArc();
    }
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
      clearAimArc();
      renderDuelState();
    });

    if ($('duel-deck-stack')) {
      $('duel-deck-stack').addEventListener('click', function () {
        if (state.busy) return;
        if (state.sound && state.sound.playCardDeal) state.sound.playCardDeal();
        var dk = $('duel-deck-stack');
        dk.classList.remove('is-dealing');
        void dk.offsetWidth;
        dk.classList.add('is-dealing');
      });
    }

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
      clearAimArc();
      $('app').setAttribute('data-guest-tipsy', 'low');
      $('app').removeAttribute('data-climax');
      if (state.sound && state.sound.cancelSuspenseReveal) {
        state.sound.cancelSuspenseReveal();
      }
      enterRoom('counter', false);
    });

    // 机制 ①：弹丸言弹反驳按钮
    $('btn-shoot-weakpoint').addEventListener('click', function () {
      if (state.busy || state.engine.phase !== 'CARD_AND_PICK') return;
      var res = state.engine.fireDebateBullet();
      if (!res.ok) return;
      if (res.hitLie) {
        var sh = res.xiPenalty || 20;
        if (!state.breakSplashUsedInMatch) {
          state.breakSplashUsedInMatch = true;
          state.sound.playBreakShatter();
          triggerBreakSplash('论破 · BREAK!', "NO, THAT'S WRONG!  汐 +" + sh + '°', '');
        } else {
          state.sound.playCutInSting();
          triggerEyeCutIn(res.line, 'blush', 'READ · 再次识破');
        }
        spawnTableFloatText($('xi-tipsy-val'), '论破！汐 +' + sh + '°', 'good');
        if (state.mascots) state.mascots.trigger('both', 'happy', 2.6);
        var bMsg = res.line + '（第 ' + (res.slot + 1) + ' 号杯明牌：《' + res.revealedName + '》' + res.revealedAbv + '°，汐心虚 +' + sh + '°！）';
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
        var bk = res.guestPenalty || 16;
        triggerBreakSplash('反驳弹回 · COUNTER!', '那是真话！你动摇 +' + bk + '°', 'counter');
        spawnTableFloatText($('guest-tipsy-val'), '动摇 +' + bk + '°', 'danger');
        if (state.mascots) state.mascots.trigger('claude', 'nervous', 2.4);
        var cMsg = res.line + '（第 ' + (res.slot + 1) + ' 号杯确实是《' + res.revealedName + '》' + res.revealedAbv + '°，你动摇 +' + bk + '°！）';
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
    var pickedOneBased = (state.engine && state.engine.montyState) ? (state.engine.montyState.pickedSlot + 1) : 1;
    if (Profile) {
      Profile.recordL1MontySwitch(pickedOneBased, !!doSwitch);
    }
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
    if (Profile) {
      Profile.recordL1Clash(stance);
    }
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
        showXiCenterCardReveal(turn.xiAction);
        setTimeout(function () {
          triggerEyeCutIn(turn.xiAction.line, 'serious', 'XI CARD · ' + turn.xiAction.cardName);
        }, isReducedMotionPref() ? 0 : 420);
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
      clearAimArc();
      renderDuelState();
      return;
    }

    if (card.targetMode === 'none' || card.targetMode === 'double_pick') {
      launchCardFlightAndBurst(card.uid, $('duel-tabletop'));
      var res = state.engine.playCard(card.uid, {});
      if (res.ok) {
        if (card.id === 'water') {
          spawnTableFloatText($('guest-tipsy-val'), '缓神 -22°', 'good');
        } else if (card.id === 'courtesy') {
          spawnTableFloatText($('duel-tabletop'), '客随主便 · 汐先择杯', 'good');
        } else if (card.id === 'doubleToast') {
          spawnTableFloatText($('duel-tabletop'), '替你干了 · 连饮两盅', 'danger');
        }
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
        var cupEls1 = $('cups-row').querySelectorAll('.cup-slot');
        var targetCupEl = cupEls1[slotIndex] || null;
        launchCardFlightAndBurst(tgt.cardUid, targetCupEl);
        clearAimArc();
        var r1 = state.engine.playCard(tgt.cardUid, { slot: slotIndex });
        if (r1.ok) {
          state.targeting = null;
          state.sound.playRevealChime(false);
          var msg = r1.reactionLine;
          if (r1.cardId === 'aroma') {
            state.lastAromaSlot = slotIndex;
            msg += ' —— 第 ' + (slotIndex + 1) + ' 号杯是《' + r1.revealedName + '》（' + r1.revealedAbv + '°）。';
            spawnTableFloatText(targetCupEl, '闻香 · ' + r1.revealedAbv + '°', 'good');
          } else if (r1.cardId === 'spike') {
            state.lastSpikeAt = Date.now();
            spawnTableFloatText(targetCupEl, '暗添基酒 ×2!', 'danger');
          } else if (r1.cardId === 'feint') {
            spawnTableFloatText(targetCupEl, '虚晃诱饵', '');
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
        var cupEls2 = $('cups-row').querySelectorAll('.cup-slot');
        launchCardFlightAndBurst(tgt.cardUid, cupEls2[slotB] || $('duel-tabletop'));
        clearAimArc();
        var r2 = state.engine.playCard(tgt.cardUid, { slotA: slotA, slotB: slotB });
        if (r2.ok) {
          state.targeting = null;
          state.busy = true;
          state.sound.playCupSlide();
          spawnTableFloatText($('duel-tabletop'), '移杯换位 ⇄', '');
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

  function completeCupReveal(outcome) {
    stopSeriousTimer();
    state.sound.playRevealChime(outcome.guestDelta >= 32 || outcome.xiDelta >= 32);
    if ((outcome.guestTipsy / (state.engine.guestMaxTipsy || 150)) >= 0.68) {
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
      reactSprite = (outcome.xiTipsy / (state.engine.xiMaxTipsy || 180)) >= 0.65 ? 'tipsy' : 'flustered';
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

    // 揭杯飘字反馈（落在对应酒盅上方）
    var revealCups = $('cups-row').querySelectorAll('.cup-slot');
    if (outcome.guestSlots && outcome.guestSlots.length && revealCups[outcome.guestSlots[0]]) {
      spawnTableFloatText(revealCups[outcome.guestSlots[0]], '你 +' + outcome.guestDelta + '°', outcome.guestDelta >= 30 ? 'danger' : '');
    }
    if (typeof outcome.xiSlot === 'number' && revealCups[outcome.xiSlot]) {
      setTimeout(function () {
        spawnTableFloatText(revealCups[outcome.xiSlot], '汐 +' + outcome.xiDelta + '°', outcome.xiDelta >= 30 ? 'good' : '');
      }, 180);
    }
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

    var isDramatic = (state.engine && state.engine.isClimax && state.engine.isClimax()) ||
      outcome.matchOver || outcome.guestDelta >= 35 || outcome.xiDelta >= 35;
    if (isDramatic && state.sound && state.sound.playSuspenseReveal) {
      stopSeriousTimer();
      state.busy = true;
      state.sound.playSuspenseReveal(760, function () {
        if (state.mode !== 'duel') return;
        state.busy = false;
        completeCupReveal(outcome);
      });
      return;
    }

    completeCupReveal(outcome);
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
      if (Profile) Profile.markL1Cleared();
      state.beatenXi = true;
      state.spottedKey = true;

      // 关键设计：绝不由汐主动送钥匙！赢下后银钥匙只是滑露在吧台边缘，由玩家回吧台亲手顺走！
      saveSessionState();
      refreshActDirectJumpButtons();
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
      $('btn-play-again').textContent = (Lore && Lore.get('meta.skipRetryBtn')) || '再来一局';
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

  window.MidnightBarHost = {
    getSound: function () { return state.sound; },
    getMascots: function () { return state.mascots; },
    setLightingState: setLightingState,
    triggerEyeCutIn: triggerEyeCutIn,
    triggerBreakSplash: triggerBreakSplash,
    enterActMode: function () {
      state.mode = 'act';
      var appEl = $('app');
      if (appEl) appEl.setAttribute('data-mode', 'act');
      var reticle = $('dr-reticle');
      if (reticle) reticle.classList.add('is-hidden');
      if (state.diorama) state.diorama.setMode('act');
    },
    suspendAudioForAct: function () {
      window.MidnightBarHost.enterActMode();
      state.sound.setPianoTrack('off');
      if (state.sound.oceanGain && state.sound.ctx) {
        state.sound.oceanGain.gain.setTargetAtTime(0, state.sound.ctx.currentTime, 0.25);
      }
    },
    resumeAudioFromAct: function () {
      if (state.sound.oceanGain && state.sound.ctx && !state.sound.muted) {
        var target = state.room === 'exterior' ? 0.032 : 0.012;
        state.sound.oceanGain.gain.setTargetAtTime(target, state.sound.ctx.currentTime, 0.35);
      }
      if (state.pianoActive) {
        state.sound.setPianoTrack(state.pianoTrack);
      }
    },
    syncSidebar: function () {
      if (window.parent && window.parent !== window) {
        try { window.parent.postMessage({ type: 'midnight-bar:sync' }, location.origin); } catch (e) {}
      }
      refreshActDirectJumpButtons();
    },
    refreshActUnlocks: refreshActDirectJumpButtons,
    returnToBar: function () {
      var actsRoot = $('acts-root');
      if (actsRoot) {
        actsRoot.classList.add('is-hidden');
        actsRoot.innerHTML = '';
      }
      if (state.sound && state.sound.cancelSuspenseReveal) {
        state.sound.cancelSuspenseReveal();
      }
      window.MidnightBarHost.resumeAudioFromAct();
      refreshActDirectJumpButtons();
      enterRoom('counter', false);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
