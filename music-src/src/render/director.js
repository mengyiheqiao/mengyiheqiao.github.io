import { COLORS, PALETTES, TIME, VIS } from '../config.js';
import { clamp, mix, smoothstep } from '../util/easing.js';
import { midiToX } from './layout.js';
import { computeStarmapNodes } from './layers/starmap.js';

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function toLinearVec(srgb) {
  return [
    Math.pow(clamp(srgb[0], 0, 1), 2.2),
    Math.pow(clamp(srgb[1], 0, 1), 2.2),
    Math.pow(clamp(srgb[2], 0, 1), 2.2)
  ];
}

function lerpVec(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

function clonePaletteLinear(p) {
  return {
    skyTop: toLinearVec(p.skyTop),
    skyHorizon: toLinearVec(p.skyHorizon),
    horizonGlow: toLinearVec(p.horizonGlow),
    seaTop: toLinearVec(p.seaTop),
    seaDeep: toLinearVec(p.seaDeep),
    primary: toLinearVec(p.primary),
    secondary: toLinearVec(p.secondary),
    climax: toLinearVec(p.climax)
  };
}

/**
 * Director unifies song-timeline MIDI notes and live user notes into HDR visual layers.
 */
export class VisualDirector {
  constructor() {
    this.song = null;
    this.noteCursor = 0;
    this.lastVisualSongTime = 0;
    this.keyTimelineIdx = 0;
    this.lastConfidentWarmth = 0;
    this.warmth = 0;
    this.pedal = 0;
    this.still = 0;
    this.auroraUntilVT = -1;
    this.daoStartVT = -1;
    this.climaxCursor = 0;

    // Climax & motion trackers
    this.energyInst = 0;
    this.energy = 0;
    this.bassImpact = 0;
    this.lastBassVT = -10;
    this.lastArpNote = null;

    // Palette state (stored in linear RGB for HDR shaders)
    this.paletteTargetName = 'moon';
    this.paletteCurrent = clonePaletteLinear(PALETTES.moon);

    // Visual pools
    this.flashes = [];       // cap 140
    this.ripples = [];       // cap 256
    this.streaks = [];       // cap 256
    this.pillars = [];       // cap 40 (climax upward astral light pillars)
    this.trebleStars = new Map();
    this.melodyStars = [];   // cap 160
    this.lastMelodyStar = null;
    this.ribbons = [];       // cap 140 (fast arpeggio comet trails)
    this.shootingStars = []; // cap 12
    this.swells = [];        // cap 8
    this.columns = [];       // cap 512
    this.particles = [];     // cap 2048
    this.lighthouses = [];   // cap 4
    this.liveColumns = new Map();
    this.endingNodes = [];
    this.endingStartVT = -1;
    this.activeChordGroups = new Set();

    // Mobile follow camera state
    this.camScale = 1;
    this.camOffset = 0;
    this.recentPitchWindow = [];
  }

  setPaletteName(name) {
    if (PALETTES[name]) {
      this.paletteTargetName = name;
    }
  }

  setSong(song) {
    this.song = song;
    this.noteCursor = 0;
    this.climaxCursor = 0;
    this.keyTimelineIdx = 0;
    this.lastConfidentWarmth = 0;
    this.lastVisualSongTime = -1;
    this.activeChordGroups.clear();
    this.endingNodes = [];
    this.endingStartVT = -1;
    this.energyInst = 0;
    this.energy = 0;
    this.bassImpact = 0;
    this.lastArpNote = null;
  }

  resetTimelineAt(songTime) {
    this.lastVisualSongTime = songTime;
    this.activeChordGroups.clear();
    this.lastArpNote = null;
    if (!this.song) {
      this.noteCursor = 0;
      this.climaxCursor = 0;
      return;
    }
    const notes = this.song.notes;
    let lo = 0;
    let hi = notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (notes[mid].t < songTime) lo = mid + 1;
      else hi = mid;
    }
    this.noteCursor = lo;

    const climaxes = this.song.analysis.climaxes;
    let cIdx = 0;
    while (cIdx < climaxes.length && climaxes[cIdx] < songTime) cIdx += 1;
    this.climaxCursor = cIdx;
  }

  clearDynamicVisuals() {
    this.flashes.length = 0;
    this.ripples.length = 0;
    this.streaks.length = 0;
    this.pillars.length = 0;
    this.trebleStars.clear();
    this.melodyStars.length = 0;
    this.lastMelodyStar = null;
    this.ribbons.length = 0;
    this.shootingStars.length = 0;
    this.swells.length = 0;
    this.columns.length = 0;
    this.particles.length = 0;
    this.liveColumns.clear();
    this.lastArpNote = null;
  }

  triggerAurora(vtNow) {
    this.auroraUntilVT = vtNow + 20.0;
  }

  triggerDao(vtNow) {
    this.daoStartVT = vtNow;
  }

  triggerRippleOnly(uNorm, vtNow) {
    if (this.ripples.length >= 256) this.ripples.shift();
    this.ripples.push({
      x: uNorm,
      midi: 64,
      vel: 0.3,
      dur: 1.5,
      spawnVT: vtNow,
      delay: 0,
      scaleMul: 0.5,
      isUser: false,
      isClimax: false,
      alphaMul: 0.14 / Math.pow(0.3, 1.8)
    });
  }

  startEnding(vtNow, vw, vh) {
    this.endingStartVT = vtNow;
    this.endingNodes = computeStarmapNodes(this.song, vw, vh);
  }

  spawnNoteVisuals(note, spawnVT, rate, isUser, keyboardLayer, qualityCfg, reducedMotion) {
    const x = midiToX(note.midi);
    const vel = clamp(note.vel, 0.05, 1);
    const dur = Math.max(0.05, (note.soundEnd - note.t) / rate);
    const held = Math.max(0.03, (note.keyUp - note.t) / rate);
    const reg = note.register || (note.midi < 48 ? 'bass' : note.midi >= 84 ? 'treble' : 'mid');

    this.recentPitchWindow.push({ vt: spawnVT, midi: note.midi });

    // Accumulate musical impulse for climax tracking
    this.energyInst = Math.min(2.8, this.energyInst + 0.055 * (0.4 + vel * 1.1));
    if (reg === 'bass') {
      const pairBoost = spawnVT - this.lastBassVT < 0.045 ? 0.35 : 0;
      this.bassImpact = Math.min(1.0, this.bassImpact + vel * 0.42 + pairBoost);
      this.lastBassVT = spawnVT;
    }

    const isAccent = vel > 0.72 || (this.energy > 0.58 && vel > 0.55);

    this.flashes.push({
      x,
      midi: note.midi,
      reg,
      vel,
      spawnVT,
      isUser,
      isAccent
    });
    if (this.flashes.length > 140) this.flashes.shift();

    // Sea register visuals
    if (reg === 'bass') {
      if (!reducedMotion) {
        this.swells.push({ x, t0: spawnVT, amp: vel });
        if (this.swells.length > 8) this.swells.shift();
      }
      // Bass shock ripple near viewer on heavy octaves
      if (vel > 0.58 || this.energy > 0.48) {
        this.ripples.push({
          x,
          midi: 49,
          vel: vel * 0.85,
          dur: 2.0,
          spawnVT,
          delay: 0,
          scaleMul: 1.25,
          isUser,
          isClimax: true,
          alphaMul: 0.75
        });
        if (this.ripples.length > 256) this.ripples.shift();
      }
    } else if (reg === 'mid') {
      this.streaks.push({
        x,
        midi: note.midi,
        vel,
        spawnVT,
        keyUpVT: spawnVT + held,
        soundEndVT: spawnVT + dur,
        phase: hash01(note.midi * 7.3 + spawnVT),
        isUser
      });
      if (this.streaks.length > 256) this.streaks.shift();

      if (note.groupSize >= 2 && !isUser) {
        if (!this.activeChordGroups.has(note.group)) {
          this.activeChordGroups.add(note.group);
          this.ripples.push({
            x,
            midi: note.midi,
            vel,
            dur,
            spawnVT,
            delay: 0,
            scaleMul: 1,
            isUser: false,
            isClimax: this.energy > 0.55,
            alphaMul: 1
          });
          this.ripples.push({
            x,
            midi: note.midi,
            vel,
            dur,
            spawnVT,
            delay: 0.09,
            scaleMul: 0.72,
            isUser: false,
            isClimax: this.energy > 0.55,
            alphaMul: 0.65
          });
          while (this.ripples.length > 256) this.ripples.shift();
        }
      } else {
        this.ripples.push({
          x,
          midi: note.midi,
          vel,
          dur,
          spawnVT,
          delay: 0,
          scaleMul: 1,
          isUser,
          isClimax: isAccent && this.energy > 0.55,
          alphaMul: 1
        });
        if (this.ripples.length > 256) this.ripples.shift();
      }
    } else {
      this.trebleStars.set(note.midi, {
        midi: note.midi,
        x,
        yFrac: 0.08 + 0.34 * hash01(note.midi),
        vel,
        dur,
        spawnVT,
        isUser
      });
      // Shooting star during high-energy treble notes
      if (!reducedMotion && (this.energy > 0.45 || vel > 0.76) && hash01(spawnVT * 19.3 + note.midi) > 0.65) {
        const dir = x < 0.5 ? 1 : -1;
        this.shootingStars.push({
          x0: x,
          y0: 0.06 + 0.24 * hash01(note.midi * 3.1),
          vx: dir * (0.14 + 0.12 * vel),
          vy: 0.05 + 0.06 * hash01(spawnVT),
          spawnVT,
          life: 0.85,
          vel
        });
        if (this.shootingStars.length > 12) this.shootingStars.shift();
      }
    }

    // Climax volumetric sky light pillar (Sawano chords / Animenz heavy hits)
    if (!reducedMotion && ((vel > 0.72 && (note.groupSize >= 2 || reg === 'bass')) || (this.energy > 0.54 && vel > 0.58))) {
      this.pillars.push({
        x,
        heightFrac: 0.14 + 0.28 * vel * (0.5 + 0.6 * this.energy),
        widthPx: 3.5 + 4.5 * vel,
        vel,
        spawnVT,
        life: 1.15 + 0.7 * vel,
        isUser
      });
      if (this.pillars.length > 40) this.pillars.shift();
    }

    // Fast Arpeggio Comet Ribbon linking rapid runs
    if (this.lastArpNote) {
      const dtArp = spawnVT - this.lastArpNote.spawnVT;
      const dPitch = Math.abs(note.midi - this.lastArpNote.midi);
      if (dtArp > 0.012 && dtArp < 0.19 && dPitch > 0 && dPitch <= 17) {
        this.ribbons.push({
          x0: this.lastArpNote.x,
          y0Frac: this.lastArpNote.yOff,
          x1: x,
          y1Frac: 0.018 + 0.045 * clamp((note.midi - 36) / 60, 0, 1),
          spawnVT,
          life: 1.45,
          vel: Math.max(vel, this.lastArpNote.vel),
          isUser
        });
        if (this.ribbons.length > 140) this.ribbons.shift();
      }
    }
    this.lastArpNote = {
      spawnVT,
      midi: note.midi,
      x,
      vel,
      yOff: 0.018 + 0.045 * clamp((note.midi - 36) / 60, 0, 1)
    };

    // Melody star
    if (note.isMelody) {
      const linkFrom =
        this.lastMelodyStar && spawnVT - this.lastMelodyStar.spawnVT < VIS.melodyLinkGap
          ? { x: this.lastMelodyStar.x, spawnVT: this.lastMelodyStar.spawnVT }
          : null;
      const star = { x, vel, spawnVT, isUser, linkFrom };
      this.melodyStars.push(star);
      if (this.melodyStars.length > 160) this.melodyStars.shift();
      this.lastMelodyStar = star;
    }

    // Piano view: key press, rising column, particles
    const soundEndVT = spawnVT + dur;
    keyboardLayer.noteOn(note.midi, vel, isUser, soundEndVT);

    const col = {
      midi: note.midi,
      x,
      vel,
      spawnVT,
      keyUpVT: isUser && note.isLive ? Infinity : spawnVT + held,
      soundEndVT: isUser && note.isLive ? Infinity : soundEndVT,
      isUser
    };
    this.columns.push(col);
    if (this.columns.length > 512) this.columns.shift();
    if (isUser && note.isLive) {
      this.liveColumns.set(note.midi, col);
    }

    const pCount = Math.round((3 + 7 * vel) * qualityCfg.particleScale);
    const keyW = 0.92 / 52;
    for (let p = 0; p < pCount; p += 1) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * keyW * 1.4,
        vx: (Math.random() - 0.5) * 0.016,
        vy: 0.025 + Math.random() * 0.065 * (0.7 + 0.6 * this.energy),
        rad: 1.0 + Math.random() * 1.8,
        vel,
        spawnVT,
        life: 1.3 + Math.random() * 1.1,
        isUser
      });
      if (this.particles.length > 2048) this.particles.shift();
    }
  }

  releaseLiveNote(midi, vtNow, soundEndVT, keyboardLayer) {
    keyboardLayer.noteUp(midi, vtNow, soundEndVT);
    const col = this.liveColumns.get(midi);
    if (col) {
      col.keyUpVT = vtNow;
      col.soundEndVT = soundEndVT;
      this.liveColumns.delete(midi);
    }
  }

  update(params) {
    const {
      vt,
      dt,
      songTime,
      rate,
      playing,
      phase,
      vw,
      vh,
      H,
      view,
      keyWidth,
      horizonLayer,
      keyboardLayer,
      batch,
      qualityCfg,
      reducedMotion,
      livePedalDown,
      onWebGLFallbackFlash,
      beforeDrawBatches
    } = params;

    // 1. Trigger scheduled notes whose onset was crossed
    if (this.song && playing) {
      const notes = this.song.notes;
      const deltaSong = songTime - this.lastVisualSongTime;
      if (deltaSong > TIME.resumeSkipSec && this.lastVisualSongTime >= 0) {
        this.resetTimelineAt(songTime);
      } else {
        while (this.noteCursor < notes.length) {
          const n = notes[this.noteCursor];
          if (n.t > songTime) break;
          const spawnVT = vt - Math.max(0, songTime - n.t) / rate;
          if (vt - spawnVT <= TIME.resumeSkipSec) {
            this.spawnNoteVisuals(n, spawnVT, rate, false, keyboardLayer, qualityCfg, reducedMotion);
            horizonLayer?.injectNote(midiToX(n.midi), n.vel, n.register === 'bass');
            if (onWebGLFallbackFlash) onWebGLFallbackFlash(midiToX(n.midi), n.vel);
          }
          this.noteCursor += 1;
        }

        for (let i = 0; i < 88; i += 1) {
          const ks = keyboardLayer.keyStates[i];
          if (ks.pressed && !ks.isUser && ks.soundEndVT <= vt) {
            keyboardLayer.noteUp(21 + i, vt, ks.soundEndVT);
          }
        }

        const climaxes = this.song.analysis.climaxes;
        while (this.climaxCursor < climaxes.length && climaxes[this.climaxCursor] <= songTime) {
          this.lighthouses.push({ spawnVT: vt });
          if (this.lighthouses.length > 4) this.lighthouses.shift();
          this.climaxCursor += 1;
        }
      }
      this.lastVisualSongTime = songTime;
    }

    // 2. Smooth global musical energy, bass impact, pedal, warmth, rest & palette
    this.energyInst *= Math.exp(-dt / 0.55);
    const eTarget = clamp(this.energyInst, 0, 1);
    const eTau = eTarget > this.energy ? 0.16 : 1.35;
    this.energy += (eTarget - this.energy) * (1 - Math.exp(-dt / eTau));
    this.bassImpact *= Math.exp(-dt / 0.42);

    const targetPal = clonePaletteLinear(PALETTES[this.paletteTargetName] || PALETTES.moon);
    const palK = 1 - Math.exp(-dt / 1.4);
    for (const k of Object.keys(this.paletteCurrent)) {
      this.paletteCurrent[k] = lerpVec(this.paletteCurrent[k], targetPal[k], palK);
    }

    let targetPedal = livePedalDown ? 1 : 0;
    if (this.song && playing) {
      const pedals = this.song.pedals;
      for (let i = pedals.length - 1; i >= 0; i -= 1) {
        if (pedals[i].t <= songTime) {
          targetPedal = pedals[i].down ? 1 : 0;
          break;
        }
      }
    }
    const pedalTau = targetPedal > this.pedal ? VIS.pedalAttack : VIS.pedalRelease;
    this.pedal += (targetPedal - this.pedal) * (1 - Math.exp(-dt / pedalTau));

    let targetWarmth = this.lastConfidentWarmth;
    if (this.song && playing && this.song.analysis.keyTimeline.length) {
      const kt = this.song.analysis.keyTimeline;
      const idx = clamp(Math.floor(songTime), 0, kt.length - 1);
      const kf = kt[idx];
      if (kf && kf.conf >= 0.05) {
        targetWarmth = (kf.mode === 'major' ? 1 : -1) * clamp(kf.conf * 4, 0, 1);
        this.lastConfidentWarmth = targetWarmth;
      }
    }
    this.warmth += (targetWarmth - this.warmth) * (1 - Math.exp(-dt / VIS.warmthTau));

    let inRest = phase === 'Interlude';
    if (this.song && playing) {
      for (const r of this.song.analysis.rests) {
        if (songTime >= r.t0 && songTime <= r.t1) {
          inRest = true;
          break;
        }
      }
    }
    const stillTarget = inRest ? 1 : 0;
    const stillTau = stillTarget > this.still ? VIS.stillAttack : VIS.stillRelease;
    this.still += (stillTarget - this.still) * (1 - Math.exp(-dt / stillTau));

    // Blend primary palette color slightly warm/cool by harmonic mode
    const wt = (this.warmth + 1) * 0.5;
    const coolLin = toLinearVec(COLORS.coolLight);
    const warmLin = toLinearVec(COLORS.warmLight);
    const modeLight = lerpVec(coolLin, warmLin, wt);
    const lightColor = lerpVec(this.paletteCurrent.primary, modeLight, 0.25);

    // Mobile follow camera (portrait & vw < 600)
    const isMobileFollow = vw < 600 && vh > vw && view > 0.01;
    let targetCamScale = 1;
    let targetCamOffset = 0;
    if (isMobileFollow) {
      while (this.recentPitchWindow.length && vt - this.recentPitchWindow[0].vt > 4) {
        this.recentPitchWindow.shift();
      }
      if (this.recentPitchWindow.length) {
        let minM = 108;
        let maxM = 21;
        for (const p of this.recentPitchWindow) {
          if (p.midi < minM) minM = p.midi;
          if (p.midi > maxM) maxM = p.midi;
        }
        minM = Math.max(21, minM - 2);
        maxM = Math.min(108, maxM + 2);
        if (maxM - minM < 24) {
          const mid = Math.round((minM + maxM) * 0.5);
          minM = clamp(mid - 12, 21, 84);
          maxM = minM + 24;
        }
        const xL = midiToX(minM) - keyWidth;
        const xR = midiToX(maxM) + keyWidth;
        const span = Math.max(0.25, xR - xL);
        targetCamScale = 1 / span;
        targetCamOffset = -xL * targetCamScale;
      }
    }
    const camK = 1 - Math.exp(-dt / 1.2);
    this.camScale += (targetCamScale - this.camScale) * camK;
    this.camOffset += (targetCamOffset - this.camOffset) * camK;

    for (let i = this.swells.length - 1; i >= 0; i -= 1) {
      if (vt - this.swells[i].t0 > VIS.swellLife) this.swells.splice(i, 1);
    }
    const swellsFlat = new Float32Array(8 * 4);
    for (let i = 0; i < Math.min(8, this.swells.length); i += 1) {
      const s = this.swells[i];
      swellsFlat[i * 4] = s.x;
      swellsFlat[i * 4 + 1] = vt - s.t0;
      swellsFlat[i * 4 + 2] = s.amp;
      swellsFlat[i * 4 + 3] = 1;
    }

    let auroraAlpha = 0;
    if (this.auroraUntilVT > vt) {
      const rem = this.auroraUntilVT - vt;
      const elapsed = 20 - rem;
      const fadeIn = smoothstep(0, 4, elapsed);
      const fadeOut = smoothstep(0, 4, rem);
      auroraAlpha = 0.35 * Math.min(fadeIn, fadeOut);
    }

    let daoFactor = 0;
    if (this.daoStartVT >= 0) {
      const dAge = vt - this.daoStartVT;
      if (dAge < 2.0) daoFactor = smoothstep(0, 2.0, dAge);
      else if (dAge < 2.5) daoFactor = 1.0;
      else if (dAge < 4.5) daoFactor = 1.0 - smoothstep(2.5, 4.5, dAge);
      else this.daoStartVT = -1;
    }

    const rState = {
      vw,
      vh,
      vt,
      H,
      view,
      keyWidth,
      camScale: mix(1, this.camScale, view),
      camOffset: mix(0, this.camOffset, view),
      palette: this.paletteCurrent,
      lightColor,
      secondaryColor: this.paletteCurrent.secondary,
      climaxColor: this.paletteCurrent.climax,
      userColor: toLinearVec(COLORS.glass),
      amberColor: this.paletteCurrent.climax,
      energy: this.energy,
      bassImpact: this.bassImpact,
      pedal: this.pedal,
      still: this.still,
      swellsFlat,
      auroraAlpha,
      daoFactor,
      reducedMotion
    };

    if (!batch) return rState;
    if (beforeDrawBatches) beforeDrawBatches(rState);

    const seaVis = 1 - view;
    const pianoVis = view;

    // 3. Sea-view instanced additive layers
    if (seaVis > 0.005) {
      // 3a) Starburst onset flashes & lighthouse
      batch.reset();
      for (let i = this.flashes.length - 1; i >= 0; i -= 1) {
        const f = this.flashes[i];
        const age = vt - f.spawnVT;
        if (age < 0) continue;
        if (age > 1.2) {
          this.flashes.splice(i, 1);
          continue;
        }
        const env = smoothstep(0, 0.015, age) * Math.exp(-age / VIS.flashTau);
        const alpha = env * (f.reg === 'bass' ? 0.55 : 1.0) * f.vel;
        let fy = H;
        if (f.reg === 'treble') {
          fy = H - (0.08 + 0.34 * hash01(f.midi)) * (H / 0.58);
        }
        const rad = (9 + 14 * f.vel) * (1 + 0.35 * this.energy);
        batch.push(f.x, fy, rad, alpha, f.isUser ? 1 : 0, 0, f.isAccent ? 1 : 0, 0);
      }
      for (let i = this.lighthouses.length - 1; i >= 0; i -= 1) {
        const lh = this.lighthouses[i];
        const age = vt - lh.spawnVT;
        if (age > 3.2) {
          this.lighthouses.splice(i, 1);
          continue;
        }
        const p1 = Math.exp(-Math.pow((age - 0.35) / 0.28, 2));
        const p2 = Math.exp(-Math.pow((age - 1.55) / 0.32, 2));
        const a = Math.max(p1, p2) * 1.1;
        batch.push(0.12, H, 32, a, 0, 1, 1, 0);
      }
      batch.draw(0, seaVis, rState);

      // 3b) Ripples
      batch.reset();
      for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
        const rp = this.ripples[i];
        const age = vt - rp.spawnVT - rp.delay;
        if (age < 0) continue;
        const life = clamp(rp.dur, 1.2, 6.0);
        if (age > life) {
          this.ripples.splice(i, 1);
          continue;
        }
        const p = clamp((rp.midi - 48) / 35, 0, 1);
        const yOff = mix(0.16, 0.025, p) * ((1 - H) / 0.42);
        const s = yOff / 0.16;
        const rMax =
          (0.038 + 0.085 * Math.pow(rp.vel, 0.7)) *
          s *
          (0.6 + 0.4 * (Math.min(rp.dur, 4) / 4)) *
          rp.scaleMul;
        const rx = rMax * (1 - Math.exp(-age / VIS.rippleTau));
        const ry = rx * mix(VIS.rippleAspectNear, VIS.rippleAspectFar, p) * (vw / Math.max(1, vh));
        const alpha =
          Math.pow(rp.vel, 1.55) * (1 - smoothstep(0, life, age)) * (rp.alphaMul ?? 1);
        batch.push(rp.x, H + yOff, rx, ry, alpha, rp.isUser ? 1 : 0, rp.isClimax ? 1 : 0, 0);
      }
      batch.draw(1, seaVis, rState);

      // 3c) Water reflection streaks & Climax volumetric sky pillars (both Kind 2)
      batch.reset();
      for (let i = this.streaks.length - 1; i >= 0; i -= 1) {
        const sk = this.streaks[i];
        if (vt < sk.spawnVT) continue;
        const p = clamp((sk.midi - 48) / 35, 0, 1);
        const yOff = mix(0.16, 0.025, p) * ((1 - H) / 0.42);
        let env = 0;
        if (vt <= sk.keyUpVT) {
          env = 0.85;
        } else if (vt <= sk.soundEndVT) {
          const fastFade = 0.85 * Math.exp(-(vt - sk.keyUpVT) / 0.35);
          env = Math.max(fastFade, 0.85 * 0.35);
        } else {
          const dtEnd = vt - sk.soundEndVT;
          env = 0.85 * 0.35 * Math.exp(-dtEnd / 0.65);
          if (env < 0.005) {
            this.streaks.splice(i, 1);
            continue;
          }
        }
        const alpha = env * Math.pow(sk.vel, 1.5);
        const widthPx = 1.6 + 2.8 * sk.vel;
        batch.push(sk.x, H, H + yOff + 0.025, widthPx, alpha, sk.phase, sk.isUser ? 1 : 0, 0);
      }
      for (let i = this.pillars.length - 1; i >= 0; i -= 1) {
        const pl = this.pillars[i];
        const age = vt - pl.spawnVT;
        if (age < 0) continue;
        if (age > pl.life) {
          this.pillars.splice(i, 1);
          continue;
        }
        const env = smoothstep(0, 0.04, age) * Math.pow(1 - age / pl.life, 1.5);
        const curTop = H - pl.heightFrac * (0.45 + 0.55 * smoothstep(0, 0.45, age));
        batch.push(pl.x, curTop, H, pl.widthPx, env * pl.vel * 0.85, 0, pl.isUser ? 1 : 0, 1);
      }
      batch.draw(2, seaVis, rState);

      // 3d) Treble fixed stars + Melody stars + Shooting star heads (Kind 3)
      batch.reset();
      for (const [midi, ts] of this.trebleStars.entries()) {
        const age = vt - ts.spawnVT;
        if (age < 0) continue;
        const tau = 0.5 + 1.5 * (Math.min(ts.dur, 3) / 3);
        const env = smoothstep(0, 0.01, age) * Math.exp(-age / tau);
        if (env < 0.005) {
          this.trebleStars.delete(midi);
          continue;
        }
        const sy = H - ts.yFrac * (H / 0.58);
        const rad = 1.8 + 2.8 * ts.vel;
        batch.push(ts.x, sy, rad, env * ts.vel, ts.isUser ? 1 : 0, 1, 0, 0);
      }

      for (let i = this.melodyStars.length - 1; i >= 0; i -= 1) {
        const ms = this.melodyStars[i];
        const age = vt - ms.spawnVT;
        if (age < 0) continue;
        if (age > VIS.melodyLife) {
          this.melodyStars.splice(i, 1);
          continue;
        }
        const rise = reducedMotion ? 0 : VIS.melodyRise * age;
        const sy = H - 0.012 - rise;
        const fade = age > VIS.melodyLife - VIS.melodyFade ? (VIS.melodyLife - age) / VIS.melodyFade : 1;
        const alpha = 0.82 * Math.pow(ms.vel, 1.15) * fade;
        batch.push(ms.x, sy, 2.4 + 1.8 * ms.vel, alpha, ms.isUser ? 1 : 0, 1, 0, 0);
      }

      for (let i = this.shootingStars.length - 1; i >= 0; i -= 1) {
        const ss = this.shootingStars[i];
        const age = vt - ss.spawnVT;
        if (age < 0 || age > ss.life) {
          if (age > ss.life) this.shootingStars.splice(i, 1);
          continue;
        }
        const headX = ss.x0 + ss.vx * age;
        const headY = ss.y0 + ss.vy * age;
        const fade = smoothstep(0, 0.08, age) * (1 - smoothstep(ss.life * 0.45, ss.life, age));
        batch.push(headX, headY, 2.8 + 1.6 * ss.vel, fade * 0.95, 0, 1, 0, 0);
      }
      batch.draw(3, seaVis, rState);

      // 3e) Constellation lines, Arpeggio comet ribbons & Shooting star tails (Kind 4)
      batch.reset();
      for (const ms of this.melodyStars) {
        if (!ms.linkFrom) continue;
        const age0 = vt - ms.spawnVT;
        const age1 = vt - ms.linkFrom.spawnVT;
        if (age0 < 0 || age0 > VIS.melodyLife || age1 > VIS.melodyLife) continue;
        const y0 = H - 0.012 - (reducedMotion ? 0 : VIS.melodyRise * age0);
        const y1 = H - 0.012 - (reducedMotion ? 0 : VIS.melodyRise * age1);
        const fade = Math.min(
          age0 > VIS.melodyLife - VIS.melodyFade ? (VIS.melodyLife - age0) / VIS.melodyFade : 1,
          age1 > VIS.melodyLife - VIS.melodyFade ? (VIS.melodyLife - age1) / VIS.melodyFade : 1
        );
        batch.push(ms.linkFrom.x, y1, ms.x, y0, 0.28 * fade, 1.2, ms.isUser ? 1 : 0, 0);
      }
      for (let i = this.ribbons.length - 1; i >= 0; i -= 1) {
        const rb = this.ribbons[i];
        const age = vt - rb.spawnVT;
        if (age < 0) continue;
        if (age > rb.life) {
          this.ribbons.splice(i, 1);
          continue;
        }
        const fade = Math.pow(1 - age / rb.life, 1.4);
        const floatY = age * 0.018;
        batch.push(
          rb.x0,
          H - rb.y0Frac - floatY,
          rb.x1,
          H - rb.y1Frac - floatY,
          0.55 * rb.vel * fade,
          1.8 + 1.4 * rb.vel,
          rb.isUser ? 1 : 0,
          1
        );
      }
      for (const ss of this.shootingStars) {
        const age = vt - ss.spawnVT;
        if (age < 0 || age > ss.life) continue;
        const headX = ss.x0 + ss.vx * age;
        const headY = ss.y0 + ss.vy * age;
        const tailAge = Math.max(0, age - 0.16);
        const tailX = ss.x0 + ss.vx * tailAge;
        const tailY = ss.y0 + ss.vy * tailAge;
        const fade = smoothstep(0, 0.08, age) * (1 - smoothstep(ss.life * 0.45, ss.life, age));
        batch.push(tailX, tailY, headX, headY, 0.65 * fade, 1.9, 0, 1);
      }
      batch.draw(4, seaVis, rState);
    }

    // 4. Ending constellation star map (sky)
    if (this.endingStartVT >= 0 && this.endingNodes.length) {
      const eAge = vt - this.endingStartVT;
      const revealFrac = clamp(eAge / 3.0, 0, 1);
      const maxIdx = Math.floor(revealFrac * this.endingNodes.length);

      batch.reset();
      for (let i = 1; i < maxIdx; i += 1) {
        const a = this.endingNodes[i - 1];
        const b = this.endingNodes[i];
        batch.push(a.x, a.y, b.x, b.y, 0.22, 1.2, 0, 1);
      }
      batch.draw(4, 1.0, rState);

      batch.reset();
      for (let i = 0; i < maxIdx; i += 1) {
        const nd = this.endingNodes[i];
        batch.push(nd.x, nd.y, nd.rad * 1.15, 0.95, 0, 1, 0, 0);
      }
      batch.draw(3, 1.0, rState);
    }

    // 5. Piano-view rising columns & Climax stardust particles (Kind 5 & 6)
    if (pianoVis > 0.005) {
      batch.reset();
      const colW = keyWidth * 0.72;
      for (let i = this.columns.length - 1; i >= 0; i -= 1) {
        const c = this.columns[i];
        if (vt < c.spawnVT) continue;
        const speed = VIS.columnSpeed;
        const topY = H - speed * (vt - c.spawnVT);
        const botY = vt <= c.soundEndVT ? H : H - speed * (vt - c.soundEndVT);
        if (botY < H - 0.6) {
          this.columns.splice(i, 1);
          continue;
        }
        const totalSpan = Math.max(1e-4, botY - topY);
        const keyUpY = vt <= c.keyUpVT ? H : H - speed * (vt - c.keyUpVT);
        const tailStartFrac =
          c.soundEndVT > c.keyUpVT && vt > c.keyUpVT
            ? clamp((keyUpY - topY) / totalSpan, 0, 1)
            : 0;
        const alpha = 0.95 * Math.pow(c.vel, 1.15);
        batch.push(c.x, topY, botY, colW, alpha, tailStartFrac, c.isUser ? 1 : 0, 0);
      }
      batch.draw(5, pianoVis, rState, true);
    }

    const seaSparks = seaVis * smoothstep(0.42, 0.88, this.energy) * 0.78;
    const particleOpacity = Math.max(pianoVis, seaSparks);
    if (particleOpacity > 0.005) {
      batch.reset();
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const pt = this.particles[i];
        const age = vt - pt.spawnVT;
        if (age < 0) continue;
        if (age > pt.life) {
          this.particles.splice(i, 1);
          continue;
        }
        const px = pt.x + pt.vx * age;
        const py = H - pt.vy * age;
        const alpha = 0.82 * pt.vel * Math.pow(1 - age / pt.life, 1.2);
        batch.push(px, py, pt.rad, alpha, pt.isUser ? 1 : 0, 0, 0, 0);
      }
      batch.draw(6, particleOpacity, rState, pianoVis > 0.5);
    }

    return rState;
  }
}
