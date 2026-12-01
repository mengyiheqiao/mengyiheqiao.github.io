import { AUDIO, SAMPLE_NOTES } from '../config.js';

function isLowMemoryDevice() {
  const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : 8;
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  return mem <= 4 || mobile;
}

function trimAndOptimizeBuffer(ctx, decoded, lowMem) {
  const maxSec = lowMem ? AUDIO.mobileTrimSec : AUDIO.maxTrimSec;
  const targetLen = Math.min(decoded.length, Math.floor(decoded.sampleRate * maxSec));
  const fadeSamples = Math.min(targetLen, Math.floor(decoded.sampleRate * AUDIO.fadeTrimSec));
  const outChannels = lowMem ? 1 : decoded.numberOfChannels;
  const out = ctx.createBuffer(outChannels, targetLen, decoded.sampleRate);

  if (lowMem && decoded.numberOfChannels > 1) {
    const dst = out.getChannelData(0);
    const ch0 = decoded.getChannelData(0);
    const ch1 = decoded.getChannelData(1);
    for (let i = 0; i < targetLen; i += 1) {
      dst[i] = 0.5 * (ch0[i] + ch1[i]);
    }
  } else {
    for (let ch = 0; ch < outChannels; ch += 1) {
      const src = decoded.getChannelData(ch);
      out.getChannelData(ch).set(src.subarray(0, targetLen));
    }
  }

  // Smooth 0.5s tail fade-out
  const fadeStart = targetLen - fadeSamples;
  for (let ch = 0; ch < outChannels; ch += 1) {
    const data = out.getChannelData(ch);
    for (let i = 0; i < fadeSamples; i += 1) {
      data[fadeStart + i] *= 1 - i / fadeSamples;
    }
  }

  return out;
}

/**
 * Load all 30 Salamander samples outward from C4 with concurrency 6 and 20s timeout.
 * @param {AudioContext} ctx
 * @param {(progress: number) => void} onProgress
 * @returns {Promise<Map<number, AudioBuffer>>}
 */
export async function loadPianoSamples(ctx, onProgress) {
  const ordered = SAMPLE_NOTES.slice().sort(
    (a, b) => Math.abs(a.midi - 60) - Math.abs(b.midi - 60)
  );
  const lowMem = isLowMemoryDevice();
  const base = `${import.meta.env.BASE_URL}samples/piano/`;
  const map = new Map();
  let completed = 0;
  let cursor = 0;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('TIMEOUT')), AUDIO.loaderTimeoutMs);

  async function worker() {
    while (cursor < ordered.length) {
      const item = ordered[cursor];
      cursor += 1;
      const res = await fetch(`${base}${item.name}.mp3`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      map.set(item.midi, trimAndOptimizeBuffer(ctx, decoded, lowMem));
      completed += 1;
      if (onProgress) onProgress(completed / ordered.length);
    }
  }

  try {
    const workers = [];
    for (let i = 0; i < AUDIO.loaderConcurrency; i += 1) {
      workers.push(worker());
    }
    await Promise.all(workers);
    return map;
  } finally {
    clearTimeout(timeoutId);
  }
}
