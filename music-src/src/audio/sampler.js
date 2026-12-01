import { AUDIO, SAMPLE_NOTES } from '../config.js';
import { clamp } from '../util/easing.js';

/**
 * Custom Web Audio polyphonic piano sampler (Section 6.2 & 6.3).
 */
export class PianoSampler {
  /**
   * @param {AudioContext} ctx
   * @param {AudioNode} bus
   * @param {Map<number, AudioBuffer>} buffers
   */
  constructor(ctx, bus, buffers) {
    this.ctx = ctx;
    this.bus = bus;
    this.buffers = buffers;
    this.activeVoices = [];
    this.liveNotes = new Map(); // midi -> voice (for keyboard/WebMIDI/pointer)
    this.sustainedNotes = new Set(); // midi released while CC64 down
    this.pedalDown = false;
    this.softPedal = false;
  }

  findNearestSampleMidi(midi) {
    let best = SAMPLE_NOTES[0].midi;
    let minDiff = Math.abs(midi - best);
    for (let i = 1; i < SAMPLE_NOTES.length; i += 1) {
      const diff = Math.abs(midi - SAMPLE_NOTES[i].midi);
      if (diff < minDiff) {
        minDiff = diff;
        best = SAMPLE_NOTES[i].midi;
      }
    }
    return best;
  }

  evictVoiceIfNeeded() {
    while (this.activeVoices.length >= AUDIO.maxVoices) {
      let victimIdx = -1;
      // 1) Oldest released voice
      for (let i = 0; i < this.activeVoices.length; i += 1) {
        if (this.activeVoices[i].released) {
          victimIdx = i;
          break;
        }
      }
      // 2) Quietest voice
      if (victimIdx === -1) {
        let minGain = Infinity;
        for (let i = 0; i < this.activeVoices.length; i += 1) {
          if (this.activeVoices[i].targetGain < minGain) {
            minGain = this.activeVoices[i].targetGain;
            victimIdx = i;
          }
        }
      }
      if (victimIdx >= 0) {
        const [victim] = this.activeVoices.splice(victimIdx, 1);
        this.forceStopVoice(victim, this.ctx.currentTime, 0.02);
      } else {
        break;
      }
    }
  }

  forceStopVoice(voice, atTime, tau = 0.03) {
    if (voice.stopped) return;
    voice.stopped = true;
    voice.released = true;
    try {
      voice.envGain.gain.cancelScheduledValues(atTime);
      voice.envGain.gain.setTargetAtTime(0, atTime, tau);
      voice.src.stop(atTime + tau * 6 + 0.05);
    } catch {
      /* ignore already stopped */
    }
  }

  spawnVoice(midi, vel, startTime) {
    const sampleMidi = this.findNearestSampleMidi(midi);
    const buffer = this.buffers.get(sampleMidi);
    if (!buffer) return null;

    // Retrigger fade on same pitch
    for (let i = this.activeVoices.length - 1; i >= 0; i -= 1) {
      const v = this.activeVoices[i];
      if (v.midi === midi && !v.stopped && startTime >= v.startTime) {
        this.forceStopVoice(v, startTime, AUDIO.retriggerTau);
        this.activeVoices.splice(i, 1);
      }
    }

    this.evictVoiceIfNeeded();

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.setValueAtTime(Math.pow(2, (midi - sampleMidi) / 12), startTime);

    const envGain = this.ctx.createGain();
    const targetGain = 0.04 + 0.96 * Math.pow(clamp(vel, 0.01, 1), AUDIO.velGamma);
    envGain.gain.setValueAtTime(0.0001, startTime);
    envGain.gain.linearRampToValueAtTime(targetGain, startTime + AUDIO.attackSec);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.5, startTime);
    const cutoff = AUDIO.cutoffBase * Math.pow(2, clamp(vel, 0, 1) * AUDIO.cutoffOctaves);
    filter.frequency.setValueAtTime(Math.min(18000, cutoff), startTime);

    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(clamp((midi - 64) / 44, -1, 1) * AUDIO.panSpread, startTime);

    src.connect(envGain);
    envGain.connect(filter);
    filter.connect(panner);
    panner.connect(this.bus);

    src.start(startTime);

    const voice = {
      midi,
      startTime,
      targetGain,
      src,
      envGain,
      released: false,
      stopped: false
    };

    src.onended = () => {
      voice.stopped = true;
      const idx = this.activeVoices.indexOf(voice);
      if (idx >= 0) this.activeVoices.splice(idx, 1);
      try {
        src.disconnect();
        envGain.disconnect();
        filter.disconnect();
        panner.disconnect();
      } catch {
        /* ignore */
      }
    };

    this.activeVoices.push(voice);
    return voice;
  }

  /**
   * Schedule a note from MIDI timeline (soundEnd already factors CC64).
   */
  triggerScheduledNote(midi, vel, startTime, soundEndTime) {
    const voice = this.spawnVoice(midi, vel, startTime);
    if (!voice) return;

    if (midi >= AUDIO.noDamperFrom) {
      // High notes above F6 have no dampers and decay naturally
      voice.released = true;
      return;
    }

    const endT = Math.max(startTime + 0.02, soundEndTime);
    try {
      voice.envGain.gain.setTargetAtTime(0, endT, AUDIO.releaseTau);
      voice.src.stop(endT + AUDIO.releaseTailSec);
      voice.released = true;
    } catch {
      /* ignore */
    }
  }

  /**
   * Live note on (keyboard / WebMIDI / pointer).
   */
  noteOn(midi, vel) {
    const now = this.ctx.currentTime;
    const effVel = this.softPedal ? vel * 0.8 : vel;
    const voice = this.spawnVoice(midi, effVel, now);
    if (!voice) return;
    this.sustainedNotes.delete(midi);
    this.liveNotes.set(midi, voice);
  }

  /**
   * Live note off (respects live CC64 sustain pedal & F6 no-damper).
   */
  noteOff(midi) {
    const voice = this.liveNotes.get(midi);
    if (!voice) return;
    this.liveNotes.delete(midi);

    if (midi >= AUDIO.noDamperFrom) {
      voice.released = true;
      return;
    }

    if (this.pedalDown) {
      this.sustainedNotes.add(voice);
      return;
    }

    const now = this.ctx.currentTime;
    try {
      voice.envGain.gain.setTargetAtTime(0, now, AUDIO.releaseTau);
      voice.src.stop(now + AUDIO.releaseTailSec);
      voice.released = true;
    } catch {
      /* ignore */
    }
  }

  setLivePedal(down) {
    this.pedalDown = Boolean(down);
    if (!this.pedalDown && this.sustainedNotes.size > 0) {
      const now = this.ctx.currentTime;
      for (const voice of this.sustainedNotes) {
        if (!voice.stopped) {
          try {
            voice.envGain.gain.setTargetAtTime(0, now, AUDIO.releaseTau);
            voice.src.stop(now + AUDIO.releaseTailSec);
            voice.released = true;
          } catch {
            /* ignore */
          }
        }
      }
      this.sustainedNotes.clear();
    }
  }

  setSoftPedal(down) {
    this.softPedal = Boolean(down);
  }

  releaseAll(tau = 0.06) {
    const now = this.ctx.currentTime;
    for (const voice of this.activeVoices.slice()) {
      this.forceStopVoice(voice, now, tau);
    }
    this.activeVoices.length = 0;
    this.liveNotes.clear();
    this.sustainedNotes.clear();
  }
}
