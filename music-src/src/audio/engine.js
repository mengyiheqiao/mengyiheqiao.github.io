import { AUDIO } from '../config.js';
import { createSyntheticReverbIR } from './reverb.js';
import { loadPianoSamples } from './loader.js';
import { PianoSampler } from './sampler.js';
import { OceanAmbience } from './ambience.js';

const BUS_CHANNEL = 'jiayu-music-bus';
const MUTEX_KEY = 'jiayu-music-mutex';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sampler = null;
    this.ambience = null;
    this.masterGain = null;
    this.volume = 0.8;
    this.muted = false;
    this.sleepFade = 1;
    this.bus = typeof window.BroadcastChannel === 'function' ? new BroadcastChannel(BUS_CHANNEL) : null;
  }

  async init(onProgress) {
    if (this.ctx && this.sampler) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    if (navigator.audioSession && 'type' in navigator.audioSession) {
      try {
        navigator.audioSession.type = 'playback';
      } catch {
        /* ignore */
      }
    }

    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) throw new Error('NO_WEBAUDIO');
    this.ctx = new Ctx({ latencyHint: 'playback' });
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const pianoBus = this.ctx.createGain();
    const dryGain = this.ctx.createGain();
    dryGain.gain.value = AUDIO.dry;

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = AUDIO.wet;

    const convolver = this.ctx.createConvolver();
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = AUDIO.compThreshold;
    compressor.ratio.value = AUDIO.compRatio;
    compressor.knee.value = AUDIO.compKnee;
    compressor.attack.value = AUDIO.compAttack;
    compressor.release.value = AUDIO.compRelease;

    this.masterGain = this.ctx.createGain();
    this.applyMasterGain();

    pianoBus.connect(dryGain);
    pianoBus.connect(convolver);
    convolver.connect(wetGain);
    dryGain.connect(compressor);
    wetGain.connect(compressor);
    compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.ambience = new OceanAmbience(this.ctx, compressor);

    const [irBuffer, sampleBuffers] = await Promise.all([
      createSyntheticReverbIR(this.ctx),
      loadPianoSamples(this.ctx, onProgress)
    ]);

    convolver.buffer = irBuffer;
    this.sampler = new PianoSampler(this.ctx, pianoBus, sampleBuffers);
  }

  setVolume(vol, muted = this.muted) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = Boolean(muted);
    this.applyMasterGain();
  }

  setSleepFade(factor) {
    this.sleepFade = Math.max(0, Math.min(1, factor));
    this.applyMasterGain();
  }

  applyMasterGain() {
    if (!this.masterGain || !this.ctx) return;
    const eff = (this.muted ? 0 : this.volume) * this.sleepFade;
    this.masterGain.gain.setTargetAtTime(eff, this.ctx.currentTime, 0.04);
  }

  setAmbience(on) {
    if (this.ambience) {
      this.ambience.setEnabled(on);
    }
  }

  notifyPlayingMutex() {
    const msg = { source: 'yechao', action: 'play', ts: Date.now() };
    if (this.bus) {
      try {
        this.bus.postMessage(msg);
      } catch {
        /* ignore */
      }
    }
    try {
      localStorage.setItem(MUTEX_KEY, JSON.stringify(msg));
    } catch {
      /* ignore */
    }
  }

  onExternalPlay(cb) {
    if (this.bus) {
      this.bus.onmessage = ev => {
        if (ev?.data?.source === 'mini' && ev?.data?.action === 'play') {
          cb();
        }
      };
    }
    window.addEventListener('storage', ev => {
      if (ev.key !== MUTEX_KEY || !ev.newValue) return;
      try {
        const d = JSON.parse(ev.newValue);
        if (d?.source === 'mini' && d?.action === 'play') cb();
      } catch {
        /* ignore */
      }
    });
  }
}
