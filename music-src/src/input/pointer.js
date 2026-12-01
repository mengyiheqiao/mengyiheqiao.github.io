import { clamp } from '../util/easing.js';
import { computeLayoutMetrics, screenUToMidi } from '../render/layout.js';

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

export class PointerInput {
  constructor(canvas, deps) {
    this.canvas = canvas;
    this.deps = deps;
    this.activePointers = new Map();
    this.lastSeaHoverTime = 0;
  }

  snapHarmonic(midi) {
    const state = this.deps.getState();
    if (state.phase !== 'Playing' || !state.settings.harmonicAssist) return midi;
    const { song, songTime } = this.deps.getSongContext();
    let tonic = 0;
    let mode = 'major';
    if (song && song.analysis.keyTimeline.length) {
      const kt = song.analysis.keyTimeline;
      const curIdx = clamp(Math.floor(songTime), 0, kt.length - 1);
      for (let i = curIdx; i >= 0; i -= 1) {
        if (kt[i].conf >= 0.05) {
          tonic = kt[i].tonic;
          mode = kt[i].mode;
          break;
        }
      }
    }
    const scale = mode === 'minor' ? MINOR_SCALE : MAJOR_SCALE;
    let best = midi;
    let bestDist = 99;
    for (let d = -2; d <= 2; d += 1) {
      const cand = clamp(midi + d, 21, 108);
      const rel = ((cand - tonic) % 12 + 12) % 12;
      if (scale.includes(rel) && Math.abs(d) < bestDist) {
        bestDist = Math.abs(d);
        best = cand;
      }
    }
    return best;
  }

  bind() {
    this.canvas.addEventListener('pointerdown', ev => {
      const state = this.deps.getState();
      if (state.phase === 'Gate' || state.programOpen || state.settingsOpen || state.helpOpen) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const u = ev.clientX / Math.max(1, vw);
      const v = ev.clientY / Math.max(1, vh);
      const metrics = computeLayoutMetrics(state.view, vw, vh);
      const { camScale, camOffset } = this.deps.getCamera();

      // Determine if pointer hits sea/horizon (Sea view) or keys (Piano view)
      let midi = null;
      if (state.view > 0.5 && v >= metrics.H) {
        const blackBottom = metrics.H + metrics.keyboardNormH * 0.62;
        const preferBlack = v <= blackBottom;
        midi = screenUToMidi(u, camScale, camOffset, preferBlack);
      } else if (state.view <= 0.5 && v >= metrics.H - 0.08) {
        midi = this.snapHarmonic(screenUToMidi(u, 1, 0, false));
      }

      if (midi !== null) {
        this.activePointers.set(ev.pointerId, midi);
        this.deps.onNoteOn(midi, 0.6, state.settings.harmonicAssist);
      }
    });

    const releasePointer = ev => {
      const midi = this.activePointers.get(ev.pointerId);
      if (midi == null) return;
      this.activePointers.delete(ev.pointerId);
      const state = this.deps.getState();
      this.deps.onNoteOff(midi, state.settings.harmonicAssist);
    };

    this.canvas.addEventListener('pointerup', releasePointer);
    this.canvas.addEventListener('pointercancel', releasePointer);

    this.canvas.addEventListener('pointermove', ev => {
      const state = this.deps.getState();
      if (state.view > 0.5 || state.phase === 'Gate') return;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const metrics = computeLayoutMetrics(state.view, vw, vh);
      const v = ev.clientY / Math.max(1, vh);
      if (v > metrics.H + 0.01) {
        const now = performance.now();
        if (now - this.lastSeaHoverTime >= 400) {
          this.lastSeaHoverTime = now;
          this.deps.onSeaHoverRipple(ev.clientX / Math.max(1, vw));
        }
      }
    });

    this.canvas.addEventListener('dblclick', () => {
      const state = this.deps.getState();
      if (state.phase === 'Gate') return;
      this.deps.onTogglePure();
    });
  }
}
