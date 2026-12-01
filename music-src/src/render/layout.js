import { LAYOUT } from '../config.js';
import { clamp, easeInOutCubic, mix } from '../util/easing.js';

// Within one octave (C..B): C=0, C#=1, D=2, D#=3, E=4, F=5, F#=6, G=7, G#=8, A=9, A#=10, B=11
const IS_BLACK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const WHITE_STEP_IN_OCTAVE = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const BLACK_OFFSET = {
  1: -0.10, // C#
  3: 0.10,  // D#
  6: -0.12, // F#
  8: 0.0,   // G#
  10: 0.12  // A#
};

// Precompute normalized kx (0..1) and key metadata for all 88 piano keys (MIDI 21..108)
export const KEYS_88 = [];
export const WHITE_KEYS = [];
export const BLACK_KEYS = [];

for (let midi = 21; midi <= 108; midi += 1) {
  const pc = midi % 12;
  const isBlack = IS_BLACK[pc] === 1;
  let whiteIdx = 0;

  if (midi === 21) whiteIdx = 0;
  else if (midi === 23) whiteIdx = 1;
  else if (!isBlack) {
    const oct = Math.floor(midi / 12) - 1;
    whiteIdx = 2 + (oct - 1) * 7 + WHITE_STEP_IN_OCTAVE[pc];
  } else {
    // Black key sits at boundary between left white key and right white key
    const leftMidi = midi - 1;
    const oct = Math.floor(leftMidi / 12) - 1;
    const leftWhiteIdx = leftMidi === 21 ? 0 : 2 + (oct - 1) * 7 + WHITE_STEP_IN_OCTAVE[leftMidi % 12];
    whiteIdx = leftWhiteIdx;
  }

  let kx;
  if (!isBlack) {
    kx = (whiteIdx + 0.5) / 52;
  } else {
    const boundary = (whiteIdx + 1) / 52;
    const offset = (BLACK_OFFSET[pc] || 0) / 52;
    kx = boundary + offset;
  }

  const x = LAYOUT.sideMargin + kx * (1 - LAYOUT.sideMargin * 2);
  const info = {
    midi,
    pc,
    isBlack,
    whiteIdx,
    kx,
    x,
    isC: pc === 0,
    isC4: midi === 60
  };
  KEYS_88.push(info);
  if (isBlack) BLACK_KEYS.push(info);
  else WHITE_KEYS.push(info);
}

/**
 * Get normalized screen x in [0.04, 0.96] for any MIDI pitch 21..108.
 * @param {number} midi
 */
export function midiToX(midi) {
  const idx = clamp(Math.round(midi) - 21, 0, 87);
  return KEYS_88[idx].x;
}

/**
 * Convert normalized screen u back to nearest MIDI pitch (for pointer play).
 * @param {number} u
 * @param {number} camScale
 * @param {number} camOffset
 * @param {boolean} preferBlack
 */
export function screenUToMidi(u, camScale = 1, camOffset = 0, preferBlack = false) {
  const worldU = (u - camOffset) / camScale;
  const list = preferBlack ? KEYS_88 : WHITE_KEYS;
  let best = list[0];
  let minD = Math.abs(worldU - best.x);
  for (let i = 1; i < list.length; i += 1) {
    const d = Math.abs(worldU - list[i].x);
    if (d < minD) {
      minD = d;
      best = list[i];
    }
  }
  return best.midi;
}

/**
 * Compute horizon height H(view) and keyboard pixel height.
 * @param {number} view 0..1
 * @param {number} vw
 * @param {number} vh
 */
export function computeLayoutMetrics(view, vw, vh) {
  const keyboardPx = clamp(vh * LAYOUT.kbVh, LAYOUT.kbMinPx, LAYOUT.kbMaxPx);
  const hPiano = (vh - LAYOUT.progressPx - keyboardPx) / Math.max(1, vh);
  const h = mix(LAYOUT.horizonSea, hPiano, easeInOutCubic(view));
  const keyWidth = (1 - LAYOUT.sideMargin * 2) / 52;
  return {
    H: h,
    HPiano: hPiano,
    keyboardPx,
    keyboardNormH: keyboardPx / Math.max(1, vh),
    keyWidth
  };
}
