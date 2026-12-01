import { loadSetting, saveSetting } from './util/storage.js';

const initialSettings = {
  volume: loadSetting('volume', 0.8),
  muted: loadSetting('muted', false),
  ambience: loadSetting('ambience', false),
  slowMode: loadSetting('slowMode', false),
  sleepMinutes: loadSetting('sleepMinutes', 0),
  latencyOffsetMs: loadSetting('latencyOffsetMs', 0),
  harmonicAssist: loadSetting('harmonicAssist', true),
  continuousPlay: loadSetting('continuousPlay', true),
  paletteMode: loadSetting('paletteMode', 'auto'),
  playHintSeen: loadSetting('playHintSeen', false),
  pureHintSeen: loadSetting('pureHintSeen', false)
};

const state = {
  phase: 'Gate', // Gate | Loading | Intro | Playing | Paused | Ending | Interlude | Error
  loadProgress: 0,
  view: 0,
  viewTarget: 0,
  pure: false,
  programOpen: false,
  dragOver: false,
  settingsOpen: false,
  helpOpen: false,
  colophonOpen: false,
  sleepRemainingSec: 0,
  builtinTracks: [],
  localTracks: [],
  activeTrackMeta: null,
  song: null,
  rawNotesSnapshot: null,
  errorText: '',
  qualityTier: 'High',
  fps: 60,
  settings: initialSettings
};

const listeners = new Set();

export function getState() {
  return state;
}

export function patchState(partial) {
  Object.assign(state, partial);
  for (const fn of listeners) {
    fn(state, partial);
  }
}

export function updateSetting(key, value) {
  state.settings[key] = value;
  saveSetting(key, value);
  for (const fn of listeners) {
    fn(state, { settings: state.settings, changedSetting: key });
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
