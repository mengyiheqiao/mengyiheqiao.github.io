import { AUDIO } from '../config.js';

/**
 * Synthesize stereo concert-hall impulse response using OfflineAudioContext.
 * Independent L/R noise * exp(-t/0.55) with time-decaying lowpass damping.
 * @param {AudioContext} ctx
 */
export async function createSyntheticReverbIR(ctx) {
  const sr = ctx.sampleRate;
  const length = Math.floor(sr * AUDIO.irSeconds);
  const offline = new OfflineAudioContext(2, length, sr);
  const buffer = offline.createBuffer(2, length, sr);
  const preDelaySamples = Math.floor(sr * AUDIO.irPreDelay);

  for (let ch = 0; ch < 2; ch += 1) {
    const out = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = preDelaySamples; i < length; i += 1) {
      const t = (i - preDelaySamples) / sr;
      const white = Math.random() * 2 - 1;
      const env = Math.exp(-t / AUDIO.irDecay);
      // Decreasing cutoff over time so late tail gets progressively darker
      const cutoff = 9000 * Math.exp(-t * 1.1) + 900;
      const alpha = Math.min(1, (2 * Math.PI * cutoff) / sr);
      lp += alpha * (white - lp);
      out[i] = lp * env * 0.45;
    }
  }

  return buffer;
}
