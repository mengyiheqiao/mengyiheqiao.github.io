/**
 * Authoritative shared clock (Section 8).
 * Audio scheduling and visual director both derive song time from this clock.
 */
export class MasterClock {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.startCtx = 0;
    this.songOffset = 0;
    this.rate = 1;
    this.latencyOffsetMs = 0;
  }

  attachContext(ctx) {
    this.ctx = ctx;
  }

  setLatencyOffsetMs(ms) {
    this.latencyOffsetMs = Number(ms) || 0;
  }

  setRate(newRate) {
    const r = newRate === 0.85 ? 0.85 : 1;
    if (r === this.rate) return;
    if (this.playing && this.ctx) {
      const nowSong = this.songAt(this.ctx.currentTime);
      this.songOffset = nowSong;
      this.startCtx = this.ctx.currentTime;
    }
    this.rate = r;
  }

  /**
   * Song time in seconds corresponding to a given AudioContext time.
   * @param {number} ctxTime
   */
  songAt(ctxTime) {
    if (!this.playing) return this.songOffset;
    return this.songOffset + (ctxTime - this.startCtx) * this.rate;
  }

  /**
   * AudioContext time corresponding to a given song time.
   * @param {number} songTime
   */
  ctxAt(songTime) {
    return this.startCtx + (songTime - this.songOffset) / this.rate;
  }

  start(songOffset = this.songOffset) {
    if (!this.ctx) return;
    this.songOffset = songOffset;
    this.startCtx = this.ctx.currentTime;
    this.playing = true;
  }

  pause() {
    if (!this.ctx || !this.playing) return;
    this.songOffset = Math.max(0, this.songAt(this.ctx.currentTime));
    this.playing = false;
  }

  seek(songTime) {
    this.songOffset = Math.max(-0.5, songTime);
    if (this.playing && this.ctx) {
      this.startCtx = this.ctx.currentTime;
    }
  }

  /**
   * Continuous visual clock in seconds (never freezes when paused).
   */
  visualClockNow() {
    return performance.now() / 1000;
  }

  /**
   * Song time currently being heard by the listener (compensating hardware + user latency).
   */
  visualSongTime() {
    if (!this.ctx || !this.playing) return this.songOffset;
    const ts = typeof this.ctx.getOutputTimestamp === 'function' ? this.ctx.getOutputTimestamp() : null;
    const ctxNow =
      ts && ts.contextTime != null && ts.performanceTime != null
        ? ts.contextTime + (performance.now() - ts.performanceTime) / 1000
        : this.ctx.currentTime;
    const hwLat = this.ctx.outputLatency || this.ctx.baseLatency || 0;
    const userLat = this.latencyOffsetMs / 1000;
    return this.songAt(ctxNow - hwLat - userLat);
  }
}
