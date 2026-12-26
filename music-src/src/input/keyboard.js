import { clamp } from '../util/easing.js';

// Chromatic mapping: C4(60) .. F5(77)
const CHROMA_CODES = {
  KeyA: 0,
  KeyW: 1,
  KeyS: 2,
  KeyE: 3,
  KeyD: 4,
  KeyF: 5,
  KeyT: 6,
  KeyG: 7,
  KeyY: 8,
  KeyH: 9,
  KeyU: 10,
  KeyJ: 11,
  KeyK: 12,
  KeyO: 13,
  KeyL: 14,
  KeyP: 15,
  Semicolon: 16,
  Quote: 17
};

// Harmonic-assist rows (11 diatonic degrees in middle row + upper octave row)
const DIATONIC_MID_CODES = [
  'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'
];
const DIATONIC_UP_CODES = ['KeyW', 'KeyE', 'KeyT', 'KeyY', 'KeyU', 'KeyO', 'KeyP'];

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

export class KeyboardInput {
  /**
   * @param {object} deps
   */
  constructor(deps) {
    this.deps = deps;
    this.octaveShift = 0; // -2 .. +2
    this.heldKeys = new Map(); // code -> { midi, releaseTimer }
    this.letterRing = '';
    this.midiRequested = false;
  }

  getScalePitchForIndex(degreeIdx, upperOctave) {
    const { song, songTime } = this.deps.getSongContext();
    let tonic = 0;
    let mode = 'major';

    if (song && song.analysis.keyTimeline.length) {
      const kt = song.analysis.keyTimeline;
      const curIdx = clamp(Math.floor(songTime), 0, kt.length - 1);
      // Scan backward for last confident key (conf >= 0.05)
      for (let i = curIdx; i >= 0; i -= 1) {
        if (kt[i].conf >= 0.05) {
          tonic = kt[i].tonic;
          mode = kt[i].mode;
          break;
        }
      }
    }

    // Determine median melody octave in last 8s, clamped C3 (48) .. C5 (72)
    let baseOctMidi = 60;
    if (song && song.analysis.melody.length) {
      const pitches = [];
      for (const idx of song.analysis.melody) {
        const n = song.notes[idx];
        if (n.t >= songTime - 8 && n.t <= songTime + 0.5) {
          pitches.push(n.midi);
        }
      }
      if (pitches.length) {
        pitches.sort((a, b) => a - b);
        const med = pitches[Math.floor(pitches.length / 2)];
        const oct = Math.floor(med / 12) * 12;
        baseOctMidi = clamp(oct, 48, 72);
      }
    }

    const scale = mode === 'minor' ? MINOR_SCALE : MAJOR_SCALE;
    const deg = degreeIdx % 7;
    const octAdd = Math.floor(degreeIdx / 7) + (upperOctave ? 1 : 0);
    let midi = baseOctMidi + tonic + scale[deg] + octAdd * 12 + this.octaveShift * 12;

    // Snap by 1 semitone toward active chord tones (top 3 pitch classes in last 1.5s)
    if (song && song.notes.length) {
      const pcScores = new Float32Array(12);
      for (let i = song.notes.length - 1; i >= 0; i -= 1) {
        const n = song.notes[i];
        if (n.t > songTime) continue;
        if (n.t < songTime - 1.5) break;
        pcScores[n.midi % 12] += n.vel;
      }
      const chordPcs = Array.from({ length: 12 }, (_, pc) => ({ pc, s: pcScores[pc] }))
        .filter(x => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 3)
        .map(x => x.pc);

      const mPc = ((midi % 12) + 12) % 12;
      if (chordPcs.length && !chordPcs.includes(mPc)) {
        for (const cp of chordPcs) {
          if ((mPc + 1) % 12 === cp) {
            midi += 1;
            break;
          }
          if ((mPc + 11) % 12 === cp) {
            midi -= 1;
            break;
          }
        }
      }
    }

    return clamp(midi, 21, 108);
  }

  resolvePlayableMidi(code) {
    const state = this.deps.getState();
    const isPlaying = state.phase === 'Playing';
    const useHarmonic = isPlaying && state.settings.harmonicAssist;

    if (useHarmonic) {
      const midIdx = DIATONIC_MID_CODES.indexOf(code);
      if (midIdx >= 0) return { midi: this.getScalePitchForIndex(midIdx, false), assist: true };
      const upIdx = DIATONIC_UP_CODES.indexOf(code);
      if (upIdx >= 0) return { midi: this.getScalePitchForIndex(upIdx, true), assist: true };
    }

    if (code in CHROMA_CODES) {
      const midi = clamp(60 + CHROMA_CODES[code] + this.octaveShift * 12, 21, 108);
      return { midi, assist: false };
    }
    return null;
  }

  bind() {
    window.addEventListener('keydown', ev => {
      if (ev.isComposing || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const tag = ev.target && ev.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'A') return;

      const state = this.deps.getState();

      // Gate screen: Enter or Space enters
      if (state.phase === 'Gate') {
        if (ev.code === 'Enter' || ev.code === 'Space') {
          ev.preventDefault();
          this.deps.onEnterGate();
        }
        return;
      }

      // Hidden easter egg 8-letter ring (aurora / dao)
      if (/^[a-zA-Z]$/.test(ev.key)) {
        this.letterRing = (this.letterRing + ev.key.toLowerCase()).slice(-8);
        if (this.letterRing.endsWith('aurora')) {
          this.deps.onEasterEgg('aurora');
        } else if (this.letterRing.endsWith('dao')) {
          this.deps.onEasterEgg('dao');
        }
      }

      // Control shortcuts (Section 10.6)
      if (ev.code === 'Space') {
        ev.preventDefault();
        this.deps.onControl('togglePlay');
        return;
      }
      if (ev.code === 'ArrowLeft') {
        ev.preventDefault();
        this.deps.onControl(ev.shiftKey ? 'prevTrack' : 'seekBack');
        return;
      }
      if (ev.code === 'ArrowRight') {
        ev.preventDefault();
        this.deps.onControl(ev.shiftKey ? 'nextTrack' : 'seekForward');
        return;
      }
      if (ev.code === 'ArrowUp') {
        ev.preventDefault();
        this.deps.onControl('volUp');
        return;
      }
      if (ev.code === 'ArrowDown') {
        ev.preventDefault();
        this.deps.onControl('volDown');
        return;
      }
      if (ev.code === 'KeyV') {
        this.deps.onControl('toggleView');
        return;
      }
      if (ev.code === 'KeyM') {
        this.deps.onControl('toggleProgram');
        return;
      }
      if (ev.code === 'KeyN') {
        this.deps.onControl('nextTrack');
        return;
      }
      if (ev.code === 'KeyB') {
        this.deps.onControl('prevTrack');
        return;
      }
      if (ev.code === 'Enter') {
        ev.preventDefault();
        this.deps.onControl('togglePure');
        return;
      }
      if (ev.code === 'Escape') {
        this.deps.onControl('escape');
        return;
      }
      if (ev.key === '0') {
        this.deps.onControl('toggleMute');
        return;
      }
      if (ev.key === '?' || (ev.code === 'Slash' && ev.shiftKey)) {
        this.deps.onControl('toggleHelp');
        return;
      }

      // Octave shift Z / X
      if (ev.code === 'KeyZ') {
        this.octaveShift = Math.max(-2, this.octaveShift - 1);
        return;
      }
      if (ev.code === 'KeyX') {
        this.octaveShift = Math.min(2, this.octaveShift + 1);
        return;
      }

      // Playable note keys
      if (this.heldKeys.has(ev.code)) return;
      const resolved = this.resolvePlayableMidi(ev.code);
      if (!resolved) return;

      if (!this.midiRequested) {
        this.midiRequested = true;
        this.deps.onLazyWebMIDI();
      }

      const baseVel = ev.shiftKey ? 0.85 : 0.55;
      const vel = clamp(baseVel + (Math.random() - 0.5) * 0.1, 0.1, 0.98);
      this.heldKeys.set(ev.code, { midi: resolved.midi, assist: resolved.assist });
      this.deps.onNoteOn(resolved.midi, vel, resolved.assist);
    });

    window.addEventListener('keyup', ev => {
      const held = this.heldKeys.get(ev.code);
      if (!held) return;
      this.heldKeys.delete(ev.code);
      this.deps.onNoteOff(held.midi, held.assist);
    });

    window.addEventListener('blur', () => {
      for (const held of this.heldKeys.values()) {
        this.deps.onNoteOff(held.midi, held.assist);
      }
      this.heldKeys.clear();
    });
  }
}
