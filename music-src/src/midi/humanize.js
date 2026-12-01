import { clamp } from '../util/easing.js';
import { createSeededRng } from '../util/format.js';

/**
 * Apply subtle velocity humanization when a MIDI has flat velocity.
 * @param {import('../store.js').Song} song
 * @param {boolean} enabled
 * @param {number[]} rawVelocities
 */
export function applyHumanize(song, enabled, rawVelocities) {
  const { notes, analysis } = song;
  if (!enabled) {
    for (let i = 0; i < notes.length; i += 1) {
      notes[i].vel = rawVelocities[i];
    }
    song.stats.humanized = false;
    return;
  }

  // Compute 8s sliding melody pitch arc normalized 0..1
  const melIndices = analysis.melody;
  let minPitch = 127;
  let maxPitch = 0;
  for (const idx of melIndices) {
    const p = notes[idx].midi;
    if (p < minPitch) minPitch = p;
    if (p > maxPitch) maxPitch = p;
  }
  const pitchSpan = Math.max(1, maxPitch - minPitch);

  const melSliding = new Float32Array(notes.length);
  let left = 0;
  let right = 0;
  let sumP = 0;
  let countP = 0;

  // Approximate 8s melody pitch average for every note time
  for (let i = 0; i < notes.length; i += 1) {
    const t = notes[i].t;
    while (right < melIndices.length && notes[melIndices[right]].t <= t + 4) {
      sumP += notes[melIndices[right]].midi;
      countP += 1;
      right += 1;
    }
    while (left < melIndices.length && notes[melIndices[left]].t < t - 4) {
      sumP -= notes[melIndices[left]].midi;
      countP -= 1;
      left += 1;
    }
    const avgP = countP > 0 ? sumP / countP : (minPitch + maxPitch) * 0.5;
    melSliding[i] = clamp((avgP - minPitch) / pitchSpan, 0, 1);
  }

  const rng = createSeededRng(song.fileName || song.title || 'yechao');
  for (let i = 0; i < notes.length; i += 1) {
    const n = notes[i];
    const base = rawVelocities[i];
    const roleMul = n.isMelody ? 1.12 : n.register === 'bass' ? 0.95 : 0.90;
    const arcMul = 0.92 + 0.16 * melSliding[i];
    const jitter = 0.96 + rng() * 0.08;
    n.vel = clamp(base * roleMul * arcMul * jitter, 0.15, 0.95);
  }
  song.stats.humanized = true;
}
