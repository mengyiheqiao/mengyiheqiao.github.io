import { AUDIO, COLORS, VIS } from '../../config.js';
import { clamp, easeInOutCubic } from '../../util/easing.js';
import { createInstancedVAO, createProgram } from '../gl.js';
import { BLACK_KEYS, KEYS_88, WHITE_KEYS } from '../layout.js';
import kbVS from '../shaders/keyboard.vert.glsl?raw';
import kbFS from '../shaders/keyboard.frag.glsl?raw';

export class KeyboardLayer {
  constructor(gl) {
    this.gl = gl;
    this.prog = createProgram(gl, kbVS, kbFS);
    this.whiteGeom = createInstancedVAO(gl, WHITE_KEYS.length, [4, 4]);
    this.blackGeom = createInstancedVAO(gl, BLACK_KEYS.length, [4, 4]);

    this.whiteBuf = new Float32Array(WHITE_KEYS.length * 8);
    this.blackBuf = new Float32Array(BLACK_KEYS.length * 8);

    this.loc = {
      uH: gl.getUniformLocation(this.prog, 'uH'),
      uKbNormH: gl.getUniformLocation(this.prog, 'uKbNormH'),
      uResY: gl.getUniformLocation(this.prog, 'uResY'),
      uRes: gl.getUniformLocation(this.prog, 'uRes'),
      uCamScale: gl.getUniformLocation(this.prog, 'uCamScale'),
      uCamOffset: gl.getUniformLocation(this.prog, 'uCamOffset'),
      uOpacity: gl.getUniformLocation(this.prog, 'uOpacity'),
      uLightColor: gl.getUniformLocation(this.prog, 'uLightColor'),
      uSecondaryColor: gl.getUniformLocation(this.prog, 'uSecondaryColor'),
      uUserColor: gl.getUniformLocation(this.prog, 'uUserColor')
    };

    // Per-key live state (indexed 0..87 for MIDI 21..108)
    this.keyStates = KEYS_88.map(() => ({
      pressed: false,
      vel: 0,
      pressAmt: 0,
      glow: 0,
      isUser: false,
      releaseVT: -1,
      soundEndVT: -1
    }));
  }

  noteOn(midi, vel, isUser, soundEndVT) {
    const idx = clamp(Math.round(midi) - 21, 0, 87);
    const st = this.keyStates[idx];
    st.pressed = true;
    st.vel = vel;
    st.pressAmt = 1;
    st.glow = Math.pow(vel, 1.4);
    st.isUser = isUser;
    st.soundEndVT = soundEndVT;
    st.releaseVT = -1;
  }

  noteUp(midi, vtNow, soundEndVT) {
    const idx = clamp(Math.round(midi) - 21, 0, 87);
    const st = this.keyStates[idx];
    st.pressed = false;
    st.releaseVT = vtNow;
    if (soundEndVT != null) st.soundEndVT = soundEndVT;
  }

  resetAll() {
    for (const st of this.keyStates) {
      st.pressed = false;
      st.pressAmt = 0;
      st.glow = 0;
      st.isUser = false;
      st.releaseVT = -1;
      st.soundEndVT = -1;
    }
  }

  render(state) {
    if (state.view <= 0.005) return;
    const gl = this.gl;
    const vt = state.vt;
    const releaseSec = VIS.keyReleaseMs / 1000;

    // Update per-key glow & press interpolation
    for (let i = 0; i < 88; i += 1) {
      const st = this.keyStates[i];
      const midi = 21 + i;
      if (st.pressed) {
        st.pressAmt = 1;
        st.glow = Math.pow(st.vel, 1.4);
      } else if (st.releaseVT >= 0) {
        const dtRel = vt - st.releaseVT;
        st.pressAmt = Math.max(0, 1 - dtRel / 0.08);
        const fade = Math.max(0, 1 - dtRel / releaseSec);
        const baseGlow = Math.pow(st.vel, 1.4) * fade;
        // Pedal residual 15% glow until soundEnd (unless midi >= 89 no damper)
        const hasPedalResidual =
          midi < AUDIO.noDamperFrom && st.soundEndVT > vt && st.soundEndVT - st.releaseVT > 0.05;
        st.glow = hasPedalResidual ? Math.max(baseGlow, Math.pow(st.vel, 1.4) * 0.15) : baseGlow;
      } else {
        st.pressAmt = 0;
        st.glow = 0;
      }
    }

    const whiteWidth = state.keyWidth;
    const blackWidth = whiteWidth * 0.58;

    // Fill white keys buffer
    for (let i = 0; i < WHITE_KEYS.length; i += 1) {
      const k = WHITE_KEYS[i];
      const st = this.keyStates[k.midi - 21];
      const delay = 0.35 * (Math.abs(i - 25.5) / 25.5);
      const prog = state.reducedMotion
        ? state.view
        : easeInOutCubic(clamp((state.view - delay) / 0.65, 0, 1));
      const base = i * 8;
      this.whiteBuf[base] = k.x;
      this.whiteBuf[base + 1] = whiteWidth;
      this.whiteBuf[base + 2] = 0;
      this.whiteBuf[base + 3] = prog;
      this.whiteBuf[base + 4] = st.pressAmt;
      this.whiteBuf[base + 5] = st.glow;
      this.whiteBuf[base + 6] = st.isUser ? 1 : 0;
      this.whiteBuf[base + 7] = k.isC4 ? 2 : k.isC ? 1 : 0;
    }

    // Fill black keys buffer (extra 0.15 delay)
    for (let i = 0; i < BLACK_KEYS.length; i += 1) {
      const k = BLACK_KEYS[i];
      const st = this.keyStates[k.midi - 21];
      const delay = 0.35 * (Math.abs(k.whiteIdx - 25.5) / 25.5) + 0.15;
      const prog = state.reducedMotion
        ? state.view
        : easeInOutCubic(clamp((state.view - delay) / 0.5, 0, 1));
      const base = i * 8;
      this.blackBuf[base] = k.x;
      this.blackBuf[base + 1] = blackWidth;
      this.blackBuf[base + 2] = 1;
      this.blackBuf[base + 3] = prog;
      this.blackBuf[base + 4] = st.pressAmt;
      this.blackBuf[base + 5] = st.glow;
      this.blackBuf[base + 6] = st.isUser ? 1 : 0;
      this.blackBuf[base + 7] = 0;
    }

    gl.useProgram(this.prog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.uniform1f(this.loc.uH, state.H);
    gl.uniform1f(this.loc.uKbNormH, state.keyboardNormH);
    gl.uniform1f(this.loc.uResY, state.vh);
    gl.uniform2f(this.loc.uRes, state.vw, state.vh);
    gl.uniform1f(this.loc.uCamScale, state.camScale);
    gl.uniform1f(this.loc.uCamOffset, state.camOffset);
    gl.uniform1f(this.loc.uOpacity, state.reducedMotion ? state.view : 1.0);
    gl.uniform3fv(this.loc.uLightColor, state.lightColor);
    gl.uniform3fv(this.loc.uSecondaryColor, state.secondaryColor);
    gl.uniform3fv(this.loc.uUserColor, state.userColor || COLORS.glass);

    // Draw white keys
    gl.bindVertexArray(this.whiteGeom.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.whiteGeom.instBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.whiteBuf);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, WHITE_KEYS.length);

    // Draw black keys on top
    gl.bindVertexArray(this.blackGeom.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.blackGeom.instBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.blackBuf);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BLACK_KEYS.length);

    gl.bindVertexArray(null);
  }
}
