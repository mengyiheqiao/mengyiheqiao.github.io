import { ANALYSIS, TIME } from '../config.js';
import { clamp } from '../util/easing.js';
import { detectKey } from './keyProfiles.js';

/**
 * Analyze parsed notes & pedals into Song structure (Section 7.2).
 * @param {{ notes: any[], pedals: any[], voiceCount: number }} parsed
 * @param {object} meta
 */
export function analyzeSong(parsed, meta) {
  const { notes, pedals, voiceCount } = parsed;
  let duration = 0;
  let sumVel = 0;

  for (const n of notes) {
    n.register = n.midi < 48 ? 'bass' : n.midi >= 84 ? 'treble' : 'mid';
    if (n.soundEnd > duration) duration = n.soundEnd;
    sumVel += n.vel;
  }

  // Velocity std
  const meanVel = sumVel / notes.length;
  let varVel = 0;
  for (const n of notes) {
    varVel += (n.vel - meanVel) ** 2;
  }
  const velStd = Math.sqrt(varVel / notes.length);
  const flatVelocity = velStd < ANALYSIS.flatStd;

  // Chord grouping (30ms onset window) & skyline melody extraction
  const melody = [];
  let groupId = 0;
  let i = 0;
  let lastMelodyTime = -1;

  // Maintain active notes for skyline check (held: keyUp > t)
  const activeHeld = [];
  let activeStart = 0;

  while (i < notes.length) {
    const t0 = notes[i].t;
    let j = i + 1;
    while (j < notes.length && notes[j].t - t0 <= TIME.chordWindow) {
      j += 1;
    }
    const size = j - i;

    let highestOtherMidi = -1;
    while (activeStart < activeHeld.length && activeHeld[activeStart].keyUp <= t0) {
      activeStart += 1;
    }
    for (let a = activeStart; a < activeHeld.length; a += 1) {
      if (activeHeld[a].keyUp > t0 && activeHeld[a].midi > highestOtherMidi) {
        highestOtherMidi = activeHeld[a].midi;
      }
    }

    let topIdx = i;
    for (let k = i; k < j; k += 1) {
      notes[k].group = groupId;
      notes[k].groupSize = size;
      notes[k].isMelody = false;
      if (notes[k].midi >= notes[topIdx].midi) {
        topIdx = k;
      }
      activeHeld.push(notes[k]);
    }

    const topNote = notes[topIdx];
    if (
      topNote.midi >= ANALYSIS.melodyMinMidi &&
      topNote.midi >= highestOtherMidi &&
      topNote.t - lastMelodyTime >= ANALYSIS.melodyMinGap
    ) {
      topNote.isMelody = true;
      melody.push(topIdx);
      lastMelodyTime = topNote.t;
    }

    groupId += 1;
    i = j;
  }

  // Key timeline: window 4s, hop 1s
  const keyTimeline = [];
  const totalSec = Math.ceil(duration);
  let noteScanStart = 0;
  for (let t = 0; t <= totalSec; t += ANALYSIS.keyHop) {
    const winEnd = t + ANALYSIS.keyWindow;
    const hist = new Float64Array(12);
    while (noteScanStart < notes.length && notes[noteScanStart].soundEnd < t) {
      noteScanStart += 1;
    }
    for (let k = noteScanStart; k < notes.length; k += 1) {
      const n = notes[k];
      if (n.t >= winEnd) break;
      const overlap = Math.min(n.soundEnd, winEnd) - Math.max(n.t, t);
      if (overlap > 0) {
        hist[n.midi % 12] += overlap * n.vel;
      }
    }
    const res = detectKey(hist);
    keyTimeline.push({ t, tonic: res.tonic, mode: res.mode, conf: res.conf });
  }

  // Density curve: 0.5s bins -> Gaussian smooth (sigma=2 bins) -> resample 240 points
  const step = ANALYSIS.densityStep;
  const rawBinCount = Math.max(1, Math.ceil(duration / step));
  const rawBins = new Float32Array(rawBinCount);
  for (const n of notes) {
    const b = clamp(Math.floor(n.t / step), 0, rawBinCount - 1);
    rawBins[b] += n.vel;
  }

  const smoothed = new Float32Array(rawBinCount);
  const kernel = [0.054, 0.244, 0.404, 0.244, 0.054]; // approx sigma=1..2
  const kernel7 = [0.064, 0.121, 0.176, 0.199, 0.176, 0.121, 0.064]; // sigma=2 bins
  for (let b = 0; b < rawBinCount; b += 1) {
    let acc = 0;
    let wsum = 0;
    for (let d = -3; d <= 3; d += 1) {
      const idx = b + d;
      if (idx >= 0 && idx < rawBinCount) {
        const w = kernel7[d + 3];
        acc += rawBins[idx] * w;
        wsum += w;
      }
    }
    smoothed[b] = wsum > 0 ? acc / wsum : 0;
  }

  let maxD = 0;
  for (let b = 0; b < rawBinCount; b += 1) {
    if (smoothed[b] > maxD) maxD = smoothed[b];
  }

  const density = new Float32Array(ANALYSIS.densityBins);
  for (let b = 0; b < ANALYSIS.densityBins; b += 1) {
    const srcPos = (b / Math.max(1, ANALYSIS.densityBins - 1)) * (rawBinCount - 1);
    const i0 = Math.floor(srcPos);
    const i1 = Math.min(rawBinCount - 1, i0 + 1);
    const frac = srcPos - i0;
    const val = smoothed[i0] * (1 - frac) + smoothed[i1] * frac;
    density[b] = maxD > 0 ? clamp(val / maxD, 0, 1) : 0;
  }

  // Climaxes: 4s rolling energy -> local peaks >= 88th pct, min gap 25s, max 3, excl 10s ends
  const climaxes = [];
  if (rawBinCount > 24 && duration > 30) {
    const winBins = Math.round(4 / step);
    const roll = new Float32Array(rawBinCount);
    for (let b = 0; b < rawBinCount; b += 1) {
      let sum = 0;
      const start = Math.max(0, b - Math.floor(winBins / 2));
      const end = Math.min(rawBinCount - 1, b + Math.floor(winBins / 2));
      for (let q = start; q <= end; q += 1) sum += rawBins[q];
      roll[b] = sum;
    }
    const sorted = Array.from(roll).sort((a, b) => a - b);
    const pctVal = sorted[Math.floor(sorted.length * ANALYSIS.climaxPct)] || 0;
    const candidates = [];
    for (let b = 1; b < rawBinCount - 1; b += 1) {
      const time = b * step;
      if (time < ANALYSIS.climaxEdgeSec || time > duration - ANALYSIS.climaxEdgeSec) continue;
      if (roll[b] >= pctVal && roll[b] >= roll[b - 1] && roll[b] >= roll[b + 1]) {
        candidates.push({ time, energy: roll[b] });
      }
    }
    candidates.sort((a, b) => b.energy - a.energy);
    for (const c of candidates) {
      if (climaxes.length >= ANALYSIS.climaxMaxCount) break;
      if (climaxes.every(t => Math.abs(t - c.time) >= ANALYSIS.climaxMinGap)) {
        climaxes.push(c.time);
      }
    }
    climaxes.sort((a, b) => a - b);
  }

  // Rests: intervals >= 2s where no note soundEnd covers
  const rests = [];
  let maxCover = 0;
  for (const n of notes) {
    if (n.t - maxCover >= ANALYSIS.restMin) {
      rests.push({ t0: maxCover, t1: n.t });
    }
    if (n.soundEnd > maxCover) {
      maxCover = n.soundEnd;
    }
  }

  return {
    id: meta.id,
    title: meta.title,
    titleLatin: meta.titleLatin || '',
    composer: meta.composer || '',
    composerZh: meta.composerZh || '',
    year: meta.year,
    keyName: meta.key || '',
    source: meta.source || 'builtin',
    fileName: meta.fileName || '',
    notes,
    pedals,
    duration,
    stats: {
      noteCount: notes.length,
      voiceCount,
      flatVelocity,
      humanized: false
    },
    analysis: {
      keyTimeline,
      density,
      climaxes,
      rests,
      melody
    }
  };
}
