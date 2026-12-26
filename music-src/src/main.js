import './ui/styles.css';
import { COPY, TIME } from './config.js';
import { getState, patchState, updateSetting } from './store.js';
import { AudioEngine } from './audio/engine.js';
import { MasterClock } from './transport/clock.js';
import { Scheduler } from './transport/scheduler.js';
import { parseMidiBuffer } from './midi/parse.js';
import { analyzeSong } from './midi/analyze.js';
import { applyHumanize } from './midi/humanize.js';
import { VisualDirector } from './render/director.js';
import { Renderer } from './render/renderer.js';
import { computeLayoutMetrics } from './render/layout.js';
import { exportStarmapPNG } from './render/layers/starmap.js';
import { KeyboardInput } from './input/keyboard.js';
import { WebMidiInput } from './input/webmidi.js';
import { PointerInput } from './input/pointer.js';
import { bindDropAndPicker, loadLocalMidiFile } from './input/drop.js';
import { createGate } from './ui/gate.js';
import { createHud } from './ui/hud.js';
import { createProgressBar } from './ui/progress.js';
import { createCaption } from './ui/caption.js';
import { createToast } from './ui/toast.js';
import { createProgramModal } from './ui/program.js';
import { createSettingsPanel } from './ui/settings.js';
import { createDropOverlay } from './ui/drop-overlay.js';
import { createHelpModal } from './ui/help.js';
import { createColophonModal } from './ui/colophon.js';

const BASE = import.meta.env.BASE_URL || '/music/';

const canvas = document.getElementById('scene-canvas');
const fallbackSea = document.getElementById('fallback-sea');
const uiRoot = document.getElementById('ui-root');

const audio = new AudioEngine();
const clock = new MasterClock();
const director = new VisualDirector();
const renderer = new Renderer(canvas, fallbackSea);

let scheduler = null;
let playbackSession = 0;
let introStartVT = -1;
let interludeTimer = null;
let endingRevealTimer = null;
let autoNextTimer = null;
let playHintTimer = null;
let pureHintTimer = null;
let latencyTestTimer = null;
let wakeLock = null;
let livePedalDown = false;
let liveSoftDown = false;
let rafId = null;
let lastLoopMs = performance.now();

// Caches for parsed built-in / local songs
const songCache = new Map(); // id -> { song, rawVelocities, meta }
const durationCache = new Map(); // id -> number
const densityCache = new Map(); // id -> number[]

// Extra overlay helpers rendered inside #ui-root
const loadingLabel = document.createElement('div');
loadingLabel.className = 'loading-label';
loadingLabel.textContent = COPY.loading;
loadingLabel.hidden = true;
uiRoot.appendChild(loadingLabel);

const errRetryBtn = document.createElement('button');
errRetryBtn.type = 'button';
errRetryBtn.className = 'audio-err-btn';
errRetryBtn.textContent = COPY.audioError;
errRetryBtn.hidden = true;
uiRoot.appendChild(errRetryBtn);

const bottomHint = document.createElement('div');
bottomHint.className = 'bottom-hint';
uiRoot.appendChild(bottomHint);

const volIndicator = document.createElement('div');
volIndicator.className = 'vol-indicator';
volIndicator.innerHTML = '<div class="vol-indicator-fill" id="vol-ind-fill"></div>';
uiRoot.appendChild(volIndicator);
const volIndFill = volIndicator.querySelector('#vol-ind-fill');
let volIndTimer = null;

const customCursor = document.createElement('div');
customCursor.className = 'custom-cursor';
uiRoot.appendChild(customCursor);

// Core UI Components
const toast = createToast(uiRoot);
const dropOverlay = createDropOverlay(uiRoot);

const progressBar = createProgressBar(uiRoot, (seekSec) => {
  const s = getState();
  if (!s.song || s.phase === 'Gate' || s.phase === 'Loading') return;
  clearEndingTimers();
  caption.hide();
  if (s.phase === 'Ending') {
    patchState({ phase: 'Playing' });
  }
  const t = Math.max(0, Math.min(s.song.duration, seekSec));
  director.clearDynamicVisuals();
  director.resetTimelineAt(t);
  scheduler?.seek(t);
  progressBar.setTime(t);
});

const caption = createCaption(uiRoot, {
  onRawPlay() {
    const s = getState();
    const cached = s.song ? songCache.get(s.activeTrackMeta?.id) : null;
    if (!s.song || !cached) return;
    applyHumanize(s.song, false, cached.rawVelocities);
    director.setSong(s.song);
    scheduler?.setSong(s.song);
    toast.show('已切换为原谱力度', 2500);
  },
  onSaveStarmap() {
    const s = getState();
    if (s.song) exportStarmapPNG(s.song);
  }
});

const hud = createHud(uiRoot, {
  onTogglePlay: () => togglePlayPause(),
  onNext: () => nextTrack(1),
  onToggleProgram: () => toggleProgramModal(),
  onToggleView: () => toggleView(),
  onTogglePure: () => togglePureMode(),
  onToggleSettings: () => toggleSettingsPanel()
});

const colophonModal = createColophonModal(uiRoot, {
  onClose: () => patchState({ colophonOpen: false })
});

const helpModal = createHelpModal(uiRoot, () => {
  patchState({ helpOpen: false });
});

const programModal = createProgramModal(uiRoot, {
  onSelect: (meta, isLocal) => {
    patchState({ programOpen: false });
    switchToTrack(meta, { isLocal });
  },
  onLocalFiles: (files) => {
    patchState({ programOpen: false });
    handleIncomingFiles(files);
  },
  onOpenColophon: () => {
    patchState({ programOpen: false, colophonOpen: true });
    colophonModal.open();
  },
  onClose: () => patchState({ programOpen: false })
});

const settingsPanel = createSettingsPanel(uiRoot, {
  onChange: (changes) => {
    for (const [k, v] of Object.entries(changes)) {
      updateSetting(k, v);
      if (k === 'volume' || k === 'muted') {
        const s = getState().settings;
        audio.setVolume(s.volume, s.muted);
        flashVolumeIndicator();
      } else if (k === 'ambience') {
        audio.setAmbience(Boolean(v));
      } else if (k === 'slowMode') {
        clock.setRate(v ? 0.85 : 1);
      } else if (k === 'latencyOffsetMs') {
        clock.setLatencyOffsetMs(v);
      } else if (k === 'sleepMinutes') {
        startSleepTimer(v);
      } else if (k === 'paletteMode') {
        applyPalette();
      }
    }
    settingsPanel.sync(getState().settings);
  },
  onTestLatency: () => toggleLatencyTest(),
  onOpenColophon: () => {
    patchState({ settingsOpen: false, colophonOpen: true });
    colophonModal.open();
  },
  onClose: () => patchState({ settingsOpen: false })
});

const gate = createGate(uiRoot, () => enterExperience());

function flashVolumeIndicator() {
  const s = getState().settings;
  const val = s.muted ? 0 : s.volume;
  volIndFill.style.height = `${Math.round(val * 100)}%`;
  volIndicator.classList.add('is-visible');
  clearTimeout(volIndTimer);
  volIndTimer = setTimeout(() => volIndicator.classList.remove('is-visible'), 1400);
}

function showBottomHint(text, ms = 4000) {
  bottomHint.textContent = text;
  bottomHint.classList.add('is-visible');
  setTimeout(() => bottomHint.classList.remove('is-visible'), ms);
}

function syncProgramData() {
  const s = getState();
  programModal.setData({
    tracks: s.builtinTracks,
    localTracks: s.localTracks,
    activeId: s.activeTrackMeta?.id,
    durations: durationCache,
    densities: densityCache
  });
}

function startSleepTimer(minutes) {
  const sec = minutes > 0 ? minutes * 60 : 0;
  patchState({ sleepRemainingSec: sec });
  hud.setSleepRemaining(sec);
  if (sec === 0) {
    audio.setSleepFade(1);
  }
}

function clearEndingTimers() {
  clearTimeout(endingRevealTimer);
  clearTimeout(autoNextTimer);
  clearTimeout(interludeTimer);
}

async function acquireWakeLock() {
  if (!navigator.wakeLock || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      wakeLock = null;
    });
  } catch {
    /* ignore */
  }
}

function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

function updateUrlTrack(meta) {
  if (!meta || meta.source === 'local') return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('track', meta.id);
    window.history.replaceState(null, '', url.toString());
  } catch {
    /* ignore */
  }
}

function updateMediaSession(meta) {
  if (!('mediaSession' in navigator) || !meta) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: meta.title || '夜潮',
      artist: [meta.composerZh, meta.composer].filter(Boolean).join(' · ') || 'Piano',
      album: '夜潮 · jiayulee'
    });
    navigator.mediaSession.setActionHandler('play', () => {
      if (getState().phase === 'Paused') togglePlayPause();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      if (getState().phase === 'Playing') togglePlayPause();
    });
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack(1));
    navigator.mediaSession.setActionHandler('previoustrack', () => nextTrack(-1));
  } catch {
    /* ignore */
  }
}

async function fetchBuiltinSong(meta) {
  if (songCache.has(meta.id)) return songCache.get(meta.id);
  const res = await fetch(`${BASE}${meta.file}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const parsed = parseMidiBuffer(buf);
  const song = analyzeSong(parsed, meta);
  const rawVelocities = song.notes.map((n) => n.vel);
  if (song.stats.flatVelocity) {
    applyHumanize(song, true, rawVelocities);
  }
  durationCache.set(meta.id, song.duration);
  densityCache.set(meta.id, song.stats.density);
  const entry = { song, rawVelocities, meta };
  songCache.set(meta.id, entry);
  return entry;
}

function applyPalette() {
  const s = getState();
  const mode = s.settings.paletteMode || 'auto';
  if (mode !== 'auto') {
    director.setPaletteName(mode);
    return;
  }
  const meta = s.activeTrackMeta;
  const fallback = meta?.category === 'acg' ? 'shinkai' : 'moon';
  director.setPaletteName(meta?.palette || fallback);
}

function applyLoadedSong(entry, startOffset = 0) {
  const { song, meta } = entry;
  patchState({ activeTrackMeta: meta, song });
  applyPalette();
  hud.setTrack(meta);
  progressBar.setSong(song);
  progressBar.setTime(Math.max(0, startOffset));
  director.clearDynamicVisuals();
  director.setSong(song);
  director.resetTimelineAt(startOffset);
  scheduler?.setSong(song);
  updateUrlTrack(meta);
  updateMediaSession(meta);
  syncProgramData();
  caption.announceTrack(meta.title);
}

async function enterExperience() {
  if (getState().phase === 'Loading') return;
  errRetryBtn.hidden = true;
  const session = ++playbackSession;
  gate.setVisible(false);
  patchState({ phase: 'Loading', loadProgress: 0 });
  loadingLabel.hidden = false;

  const s = getState();
  const initialMeta = s.activeTrackMeta || s.builtinTracks[0];
  try {
    const [, firstEntry] = await Promise.all([
      audio.init((p) => patchState({ loadProgress: p })),
      initialMeta ? fetchBuiltinSong(initialMeta) : Promise.resolve(null)
    ]);

    if (session !== playbackSession) return;
    loadingLabel.hidden = true;
    clock.attachContext(audio.ctx);
    clock.setRate(s.settings.slowMode ? 0.85 : 1);
    clock.setLatencyOffsetMs(s.settings.latencyOffsetMs);
    audio.setVolume(s.settings.volume, s.settings.muted);
    audio.setAmbience(s.settings.ambience);

    scheduler = new Scheduler(clock, audio.sampler);
    if (firstEntry) applyLoadedSong(firstEntry, 0);

    introStartVT = clock.visualClockNow();
    patchState({ phase: 'Intro' });
    acquireWakeLock();
    audio.notifyPlayingMutex();
  } catch (err) {
    if (session !== playbackSession) return;
    console.error('[Yechao Audio/Load Error]', err);
    loadingLabel.hidden = true;
    patchState({ phase: 'Error' });
    errRetryBtn.hidden = false;
  }
}

errRetryBtn.addEventListener('click', () => enterExperience());

async function switchToTrack(meta, { isLocal = false, showInterlude = true } = {}) {
  const s = getState();
  if (s.phase === 'Gate' || s.phase === 'Loading') return;
  const session = ++playbackSession;
  if (audio.ctx?.state === 'suspended') audio.ctx.resume();
  clearEndingTimers();
  scheduler?.pause();

  try {
    const entry = isLocal ? songCache.get(meta.id) : await fetchBuiltinSong(meta);
    if (!entry || session !== playbackSession) return;

    applyLoadedSong(entry, -0.3);
    audio.notifyPlayingMutex();
    acquireWakeLock();

    if (entry.song.source === 'local') {
      caption.showParseCard(entry.song);
      patchState({ phase: 'Playing' });
      hud.setPlaying(true);
      scheduler?.start(-0.3);
    } else if (showInterlude) {
      patchState({ phase: 'Interlude' });
      hud.setPlaying(true);
      caption.showInterlude(entry.meta);
      interludeTimer = setTimeout(() => {
        caption.hide();
        patchState({ phase: 'Playing' });
        scheduler?.start(-0.3);
      }, TIME.interludeDuration * 1000);
    } else {
      caption.hide();
      patchState({ phase: 'Playing' });
      hud.setPlaying(true);
      scheduler?.start(0);
    }
  } catch (err) {
    console.error('[Yechao Switch Track Error]', err);
    toast.show('曲谱加载失败，已跳过', 3000);
  }
}

function nextTrack(dir = 1) {
  const s = getState();
  const pool = [...s.localTracks, ...s.builtinTracks];
  if (!pool.length) return;
  const idx = pool.findIndex((t) => t.id === s.activeTrackMeta?.id);
  const nextIdx = idx < 0 ? 0 : (idx + dir + pool.length) % pool.length;
  const target = pool[nextIdx];
  switchToTrack(target, { isLocal: target.source === 'local', showInterlude: true });
}

function togglePlayPause() {
  const s = getState();
  if (s.phase === 'Gate' || s.phase === 'Loading') return;
  if (s.phase === 'Playing') {
    scheduler?.pause();
    patchState({ phase: 'Paused' });
    hud.setPlaying(false);
    releaseWakeLock();
  } else if (s.phase === 'Paused') {
    audio.ctx?.resume();
    audio.notifyPlayingMutex();
    acquireWakeLock();
    clearEndingTimers();
    caption.hide();
    patchState({ phase: 'Playing' });
    hud.setPlaying(true);
    scheduler?.start(Math.max(0, clock.songOffset));
  } else if (s.phase === 'Ending') {
    clearEndingTimers();
    caption.hide();
    director.clearDynamicVisuals();
    director.resetTimelineAt(0);
    patchState({ phase: 'Playing' });
    hud.setPlaying(true);
    scheduler?.start(0);
  } else if (s.phase === 'Interlude') {
    clearTimeout(interludeTimer);
    caption.hide();
    patchState({ phase: 'Playing' });
    hud.setPlaying(true);
    scheduler?.start(-0.3);
  }
}

function toggleView() {
  const s = getState();
  const nextTarget = s.viewTarget > 0.5 ? 0 : 1;
  patchState({ viewTarget: nextTarget });
}

function togglePureMode(force) {
  const s = getState();
  const nextPure = typeof force === 'boolean' ? force : !s.pure;
  if (nextPure === s.pure) return;
  patchState({ pure: nextPure });
  document.body.classList.toggle('is-pure', nextPure);

  if (nextPure) {
    closeAllModals();
    acquireWakeLock();
    if (!s.settings.pureHintSeen) {
      updateSetting('pureHintSeen', true);
      showBottomHint(COPY.pureHint, 3500);
    }
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } else {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }
}

function closeAllModals() {
  programModal.close();
  settingsPanel.close();
  helpModal.close();
  colophonModal.close();
  patchState({
    programOpen: false,
    settingsOpen: false,
    helpOpen: false,
    colophonOpen: false
  });
}

function toggleProgramModal() {
  const wasOpen = programModal.isOpen();
  closeAllModals();
  if (!wasOpen) {
    patchState({ programOpen: true });
    programModal.open();
  }
}

function toggleSettingsPanel() {
  const wasOpen = settingsPanel.isOpen();
  closeAllModals();
  if (!wasOpen) {
    webMidi.ensureConnected();
    settingsPanel.sync(getState().settings);
    patchState({ settingsOpen: true });
    settingsPanel.open();
  }
}

const safeKeyboard = () => renderer.keyboard || { noteOn() {}, noteUp() {} };

function toggleLatencyTest() {
  if (latencyTestTimer) {
    clearInterval(latencyTestTimer);
    latencyTestTimer = null;
    settingsPanel.setTestActive(false);
    return;
  }
  settingsPanel.setTestActive(true);
  const pulse = () => {
    const s = getState();
    const vtNow = clock.visualClockNow();
    const latSec = (s.settings.latencyOffsetMs || 0) / 1000;
    audio.sampler?.noteOn(60, 0.65);
    setTimeout(() => audio.sampler?.noteOff(60), 220);
    director.spawnNoteVisuals(
      { midi: 60, t: 0, keyUp: 0.22, soundEnd: 0.45, vel: 0.65, register: 'mid' },
      vtNow + latSec,
      1,
      true,
      safeKeyboard(),
      renderer.quality?.config || { particleScale: 1 },
      renderer.quality?.reducedMotion
    );
  };
  pulse();
  latencyTestTimer = setInterval(pulse, 500);
}

async function handleIncomingFiles(files) {
  const list = Array.from(files || []);
  if (!list.length) return;
  let firstLoaded = null;

  for (const file of list) {
    try {
      const entry = await loadLocalMidiFile(file);
      songCache.set(entry.meta.id, entry);
      durationCache.set(entry.meta.id, entry.song.duration);
      densityCache.set(entry.meta.id, entry.song.stats.density);
      const s = getState();
      patchState({ localTracks: [entry.meta, ...s.localTracks] });
      if (!firstLoaded) firstLoaded = entry;
    } catch (err) {
      if (err.code === 'TOO_LARGE') dropOverlay.showError(COPY.errTooLarge);
      else if (err.code === 'EMPTY') dropOverlay.showError(COPY.errEmpty);
      else dropOverlay.showError(COPY.errInvalid);
    }
  }

  syncProgramData();
  if (firstLoaded) {
    const s = getState();
    if (s.phase === 'Gate') {
      patchState({ activeTrackMeta: firstLoaded.meta });
      await enterExperience();
      switchToTrack(firstLoaded.meta, { isLocal: true, showInterlude: false });
    } else {
      switchToTrack(firstLoaded.meta, { isLocal: true, showInterlude: false });
    }
  }
}

// Live Interactive Inputs
function handleLiveNoteOn(midi, vel, _assist) {
  if (!audio.sampler) return;
  audio.sampler.noteOn(midi, vel);
  const vtNow = clock.visualClockNow();
  director.spawnNoteVisuals(
    {
      midi,
      t: 0,
      keyUp: 0.35,
      soundEnd: 1.5,
      vel,
      isLive: true,
      isMelody: midi >= 60,
      register: midi < 48 ? 'bass' : midi >= 84 ? 'treble' : 'mid'
    },
    vtNow,
    clock.rate,
    true,
    safeKeyboard(),
    renderer.quality?.config || { particleScale: 1 },
    renderer.quality?.reducedMotion
  );
}

function handleLiveNoteOff(midi, _assist) {
  if (!audio.sampler) return;
  audio.sampler.noteOff(midi);
  const vtNow = clock.visualClockNow();
  director.releaseLiveNote(midi, vtNow, livePedalDown ? vtNow + 4.0 : vtNow + 0.35, safeKeyboard());
}

const webMidi = new WebMidiInput({
  onNoteOn: (midi, vel) => handleLiveNoteOn(midi, vel, false),
  onNoteOff: (midi) => handleLiveNoteOff(midi, false),
  onPedal: (down) => {
    livePedalDown = down;
    audio.sampler?.setLivePedal(down);
  },
  onSoftPedal: (down) => {
    liveSoftDown = down;
    audio.sampler?.setSoftPedal(down);
  },
  onConnected: (name) => {
    toast.show(COPY.midiConnected.replace('{name}', name), 3500);
  }
});

const keyboardInput = new KeyboardInput({
  getState,
  getSongContext: () => ({ song: getState().song, songTime: clock.visualSongTime() }),
  onEnterGate: () => enterExperience(),
  onEasterEgg: (kind) => {
    const vt = clock.visualClockNow();
    if (kind === 'aurora') director.triggerAurora(vt);
    else if (kind === 'dao') director.triggerDao(vt);
  },
  onLazyWebMIDI: () => webMidi.ensureConnected(),
  onNoteOn: handleLiveNoteOn,
  onNoteOff: handleLiveNoteOff,
  onControl: (cmd) => {
    const s = getState();
    if (cmd === 'togglePlay') togglePlayPause();
    else if (cmd === 'seekBack') {
      const t = Math.max(0, clock.visualSongTime() - 10);
      director.clearDynamicVisuals();
      director.resetTimelineAt(t);
      scheduler?.seek(t);
    } else if (cmd === 'seekForward') {
      const dur = s.song ? s.song.duration : 0;
      const t = Math.min(dur, clock.visualSongTime() + 10);
      director.clearDynamicVisuals();
      director.resetTimelineAt(t);
      scheduler?.seek(t);
    } else if (cmd === 'volUp') {
      updateSetting('muted', false);
      updateSetting('volume', Math.min(1, s.settings.volume + 0.08));
      audio.setVolume(getState().settings.volume, false);
      settingsPanel.sync(getState().settings);
      flashVolumeIndicator();
    } else if (cmd === 'volDown') {
      updateSetting('volume', Math.max(0, s.settings.volume - 0.08));
      audio.setVolume(getState().settings.volume, getState().settings.muted);
      settingsPanel.sync(getState().settings);
      flashVolumeIndicator();
    } else if (cmd === 'toggleMute') {
      updateSetting('muted', !s.settings.muted);
      audio.setVolume(s.settings.volume, getState().settings.muted);
      settingsPanel.sync(getState().settings);
      flashVolumeIndicator();
    } else if (cmd === 'toggleView') toggleView();
    else if (cmd === 'toggleProgram') toggleProgramModal();
    else if (cmd === 'nextTrack') nextTrack(1);
    else if (cmd === 'prevTrack') nextTrack(-1);
    else if (cmd === 'togglePure') togglePureMode();
    else if (cmd === 'toggleHelp') {
      const was = helpModal.isOpen();
      closeAllModals();
      if (!was) {
        patchState({ helpOpen: true });
        helpModal.open();
      }
    } else if (cmd === 'escape') {
      if (s.programOpen || s.settingsOpen || s.helpOpen || s.colophonOpen) closeAllModals();
      else if (s.pure) togglePureMode(false);
    }
  }
});
keyboardInput.bind();

const pointerInput = new PointerInput(canvas, {
  getState,
  getSongContext: () => ({ song: getState().song, songTime: clock.visualSongTime() }),
  getCamera: () => ({ camScale: director.camScale, camOffset: director.camOffset }),
  onNoteOn: handleLiveNoteOn,
  onNoteOff: handleLiveNoteOff,
  onSeaHoverRipple: (u) => director.triggerRippleOnly(u, clock.visualClockNow()),
  onTogglePure: () => togglePureMode()
});
pointerInput.bind();

bindDropAndPicker(null, {
  onDragState: (dragging) => dropOverlay.showDrag(dragging),
  onFiles: handleIncomingFiles
});

// Idle UI auto-fade (3s) & custom 6px cursor (2s)
let uiIdleTimer = null;
let cursorIdleTimer = null;

function bumpActivity(e) {
  document.body.classList.remove('ui-idle', 'cursor-hidden');
  if (e && typeof e.clientX === 'number') {
    customCursor.style.left = `${e.clientX}px`;
    customCursor.style.top = `${e.clientY}px`;
    customCursor.style.opacity = '1';
  }
  clearTimeout(uiIdleTimer);
  clearTimeout(cursorIdleTimer);

  uiIdleTimer = setTimeout(() => {
    const s = getState();
    if (s.phase === 'Playing' && !s.programOpen && !s.settingsOpen && !s.helpOpen && !s.colophonOpen) {
      document.body.classList.add('ui-idle');
    }
  }, 3000);

  cursorIdleTimer = setTimeout(() => {
    const s = getState();
    if (s.phase === 'Playing' || s.pure) {
      document.body.classList.add('cursor-hidden');
    }
  }, 2000);
}

window.addEventListener('pointermove', bumpActivity, { passive: true });
window.addEventListener('pointerdown', bumpActivity, { passive: true });
window.addEventListener('keydown', () => bumpActivity(null));

audio.onExternalPlay(() => {
  if (getState().phase === 'Playing') {
    togglePlayPause();
    toast.show('检测到另一页面正在播放，已轻轻暂停', 3000);
  }
});

// Main rAF Loop
function frameLoop() {
  if (document.hidden) {
    rafId = null;
    return;
  }
  const nowMs = performance.now();
  const dt = Math.min(0.1, Math.max(0.001, (nowMs - lastLoopMs) / 1000));
  lastLoopMs = nowMs;

  const s = getState();
  const vt = clock.visualClockNow();

  // Intro -> Playing transition (2.4s)
  if (s.phase === 'Intro' && introStartVT >= 0 && vt - introStartVT >= TIME.introDuration) {
    patchState({ phase: 'Playing' });
    hud.setPlaying(true);
    scheduler?.start(0);
    if (!s.settings.playHintSeen) {
      clearTimeout(playHintTimer);
      playHintTimer = setTimeout(() => {
        const cur = getState();
        if (cur.phase === 'Playing' && !cur.settings.playHintSeen) {
          updateSetting('playHintSeen', true);
          showBottomHint(COPY.playHint, 4000);
        }
      }, 8000);
    }
  }

  // Playing -> Ending transition & Progress Update
  if (s.phase === 'Playing' && s.song) {
    const songTime = clock.visualSongTime();
    progressBar.setTime(songTime);
    if (songTime >= s.song.duration + TIME.endingDelay) {
      scheduler?.pause();
      patchState({ phase: 'Ending' });
      hud.setPlaying(false);
      director.startEnding(vt, window.innerWidth, window.innerHeight);
      endingRevealTimer = setTimeout(() => {
        if (getState().phase === 'Ending' && getState().song) {
          caption.showEnding(getState().song);
        }
      }, 3000);
      autoNextTimer = setTimeout(() => {
        const cur = getState();
        if (cur.phase === 'Ending' && cur.settings.continuousPlay) {
          nextTrack(1);
        }
      }, (3 + TIME.autoNextDelay) * 1000);
    }
  }

  // Sleep Timer countdown (60s audio fade, 90s visual dim to 30%)
  let sleepDimFactor = 1.0;
  if (s.sleepRemainingSec > 0 && s.phase !== 'Gate' && s.phase !== 'Paused') {
    const rem = Math.max(0, s.sleepRemainingSec - dt);
    patchState({ sleepRemainingSec: rem });
    hud.setSleepRemaining(rem);

    if (rem <= 60) {
      audio.setSleepFade(rem / 60);
    }
    if (rem <= 90) {
      sleepDimFactor = 0.3 + 0.7 * (rem / 90);
    }
    if (rem <= 0) {
      scheduler?.pause();
      audio.setAmbience(false);
      updateSetting('ambience', false);
      updateSetting('sleepMinutes', 0);
      settingsPanel.sync(getState().settings);
      patchState({ phase: 'Paused' });
      hud.setPlaying(false);
      releaseWakeLock();
    }
  }

  // HUD offset when Piano 88-keys are visible
  const metrics = computeLayoutMetrics(s.view, window.innerWidth, window.innerHeight);
  hud.setPianoOffset(s.view > 0.02, metrics.keyboardNormH * window.innerHeight * s.view);

  renderer.renderFrame(director, s, clock, introStartVT, sleepDimFactor, livePedalDown || liveSoftDown);
  rafId = requestAnimationFrame(frameLoop);
}

// 离开夜潮时停下调度和海浪声。仅切到后台时仍沿用原有的听歌逻辑。
window.addEventListener('pagehide', () => {
  playbackSession++;
  clearEndingTimers();
  clearTimeout(playHintTimer);
  releaseWakeLock();
  scheduler?.pause();
  if (audio.ctx && audio.ctx.state !== 'closed') audio.ctx.suspend().catch(() => {});
  if (getState().phase === 'Loading') {
    loadingLabel.hidden = true;
    gate.setVisible(true);
    patchState({ phase: 'Gate' });
  } else if (scheduler) {
    caption.hide();
    hud.setPlaying(false);
    patchState({ phase: 'Paused' });
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  } else {
    lastLoopMs = performance.now();
    if (!rafId) rafId = requestAnimationFrame(frameLoop);
  }
});

window.addEventListener('resize', () => renderer.resize());

// Bootstrap built-in program list
async function bootstrap() {
  try {
    const res = await fetch(`${BASE}tracks.json`);
    const tracks = await res.json();
    const params = new URLSearchParams(window.location.search);
    const reqId = params.get('track');
    const hour = new Date().getHours();
    const isNight = hour >= 23 || hour < 5;
    let initial = tracks.find((t) => t.id === reqId);
    if (!initial) {
      initial = isNight ? tracks.find((t) => t.night) || tracks[0] : tracks[0];
    }
    patchState({ builtinTracks: tracks, activeTrackMeta: initial });
    applyPalette();
    colophonModal.setTracks(tracks);
    hud.setTrack(initial);
    syncProgramData();
    settingsPanel.sync(getState().settings);
  } catch (err) {
    console.error('[Yechao Bootstrap Error]', err);
  }
  rafId = requestAnimationFrame(frameLoop);
}

bootstrap();
