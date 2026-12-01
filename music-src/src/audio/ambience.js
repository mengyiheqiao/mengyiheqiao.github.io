import { AUDIO } from '../config.js';

/**
 * Procedural brown-noise ocean ambience (Section 6.4):
 * 4s loop -> lowpass (400-900Hz @ 0.08Hz LFO) -> gain swell (0.1Hz, 50% depth) -> -32dB.
 */
export class OceanAmbience {
  /**
   * @param {AudioContext} ctx
   * @param {AudioNode} dest
   */
  constructor(ctx, dest) {
    this.ctx = ctx;
    this.dest = dest;
    this.started = false;
    this.enabled = false;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(dest);
    this.targetLevel = Math.pow(10, AUDIO.ambienceDb / 20); // -32dB ~ 0.0251
  }

  initNodes() {
    if (this.started) return;
    this.started = true;

    const sr = this.ctx.sampleRate;
    const len = sr * 4;
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.8;
      }
      // Crossfade loop seam
      const seam = Math.floor(sr * 0.08);
      for (let i = 0; i < seam; i += 1) {
        const k = i / seam;
        data[i] = data[i] * k + data[len - seam + i] * (1 - k);
      }
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    filter.Q.value = 0.7;

    const filterLfo = this.ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.08;
    const filterDepth = this.ctx.createGain();
    filterDepth.gain.value = 250; // 400..900 Hz
    filterLfo.connect(filterDepth);
    filterDepth.connect(filter.frequency);

    const swellGain = this.ctx.createGain();
    swellGain.gain.value = 0.65;
    const swellLfo = this.ctx.createOscillator();
    swellLfo.type = 'sine';
    swellLfo.frequency.value = 0.1;
    const swellDepth = this.ctx.createGain();
    swellDepth.gain.value = 0.325; // ~50% depth
    swellLfo.connect(swellDepth);
    swellDepth.connect(swellGain.gain);

    src.connect(filter);
    filter.connect(swellGain);
    swellGain.connect(this.master);

    src.start();
    filterLfo.start();
    swellLfo.start();
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) this.initNodes();
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.enabled ? this.targetLevel : 0, now, 0.35);
  }
}
