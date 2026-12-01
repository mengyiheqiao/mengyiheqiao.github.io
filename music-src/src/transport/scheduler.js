import { TIME } from '../config.js';

/**
 * Web Worker driven lookahead scheduler for sample-accurate MIDI playback.
 */
export class Scheduler {
  /**
   * @param {import('./clock.js').MasterClock} clock
   * @param {import('../audio/sampler.js').PianoSampler} sampler
   */
  constructor(clock, sampler) {
    this.clock = clock;
    this.sampler = sampler;
    this.notes = [];
    this.cursor = 0;
    this.running = false;
    this.worker = new Worker(new URL('./ticker.worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = () => this.tick();
  }

  setSong(song) {
    this.notes = song ? song.notes : [];
    this.cursor = 0;
  }

  findCursorForTime(songTime) {
    const arr = this.notes;
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid].t < songTime) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  start(fromTime = this.clock.songOffset) {
    this.cursor = this.findCursorForTime(fromTime);
    this.clock.start(fromTime);
    this.running = true;
    this.worker.postMessage({ cmd: 'start', intervalMs: TIME.tickMs });
    this.tick();
  }

  pause() {
    this.running = false;
    this.worker.postMessage({ cmd: 'stop' });
    this.clock.pause();
    this.sampler.releaseAll(TIME.seekFadeTau);
  }

  seek(songTime) {
    const wasRunning = this.running;
    this.sampler.releaseAll(TIME.seekFadeTau);
    this.clock.seek(songTime);
    this.cursor = this.findCursorForTime(songTime);
    if (wasRunning) {
      this.tick();
    }
  }

  tick() {
    if (!this.running || !this.clock.ctx || !this.notes.length) return;
    const lookahead = document.hidden ? TIME.lookaheadHidden : TIME.lookahead;
    const horizonSongTime = this.clock.songAt(this.clock.ctx.currentTime + lookahead);

    while (this.cursor < this.notes.length) {
      const note = this.notes[this.cursor];
      if (note.t >= horizonSongTime) break;

      const startCtx = Math.max(this.clock.ctx.currentTime + 0.002, this.clock.ctxAt(note.t));
      const endCtx = Math.max(startCtx + 0.03, this.clock.ctxAt(note.soundEnd));
      this.sampler.triggerScheduledNote(note.midi, note.vel, startCtx, endCtx);
      this.cursor += 1;
    }
  }

  dispose() {
    this.worker.postMessage({ cmd: 'stop' });
    this.worker.terminate();
  }
}
