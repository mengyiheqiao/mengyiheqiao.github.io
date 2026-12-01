import { createInstancedVAO, createProgram } from '../gl.js';
import instVS from '../shaders/instance.vert.glsl?raw';
import addFS from '../shaders/additive.frag.glsl?raw';

/**
 * Shared instanced additive layer driver for HDR flashes, ripples, streaks,
 * pillars, stars, ribbons, rising columns, and particles.
 */
export class InstancedAdditiveBatch {
  constructor(gl, maxCapacity) {
    this.gl = gl;
    this.maxCapacity = maxCapacity;
    this.prog = createProgram(gl, instVS, addFS);
    this.geom = createInstancedVAO(gl, maxCapacity, [4, 4]);
    this.cpuBuf = new Float32Array(maxCapacity * 8);
    this.count = 0;

    this.loc = {
      uRes: gl.getUniformLocation(this.prog, 'uRes'),
      uKind: gl.getUniformLocation(this.prog, 'uKind'),
      uH: gl.getUniformLocation(this.prog, 'uH'),
      uTime: gl.getUniformLocation(this.prog, 'uTime'),
      uOpacity: gl.getUniformLocation(this.prog, 'uOpacity'),
      uEnergy: gl.getUniformLocation(this.prog, 'uEnergy'),
      uCamScale: gl.getUniformLocation(this.prog, 'uCamScale'),
      uCamOffset: gl.getUniformLocation(this.prog, 'uCamOffset'),
      uLightColor: gl.getUniformLocation(this.prog, 'uLightColor'),
      uSecondaryColor: gl.getUniformLocation(this.prog, 'uSecondaryColor'),
      uClimaxColor: gl.getUniformLocation(this.prog, 'uClimaxColor'),
      uUserColor: gl.getUniformLocation(this.prog, 'uUserColor'),
      uAmberColor: gl.getUniformLocation(this.prog, 'uAmberColor')
    };
  }

  reset() {
    this.count = 0;
  }

  push(a0, a1, a2, a3, b0, b1, b2, b3) {
    if (this.count >= this.maxCapacity) return;
    const base = this.count * 8;
    this.cpuBuf[base] = a0;
    this.cpuBuf[base + 1] = a1;
    this.cpuBuf[base + 2] = a2;
    this.cpuBuf[base + 3] = a3;
    this.cpuBuf[base + 4] = b0;
    this.cpuBuf[base + 5] = b1;
    this.cpuBuf[base + 6] = b2;
    this.cpuBuf[base + 7] = b3;
    this.count += 1;
  }

  draw(kind, opacity, state, useCam = false) {
    if (this.count === 0 || opacity <= 0.001) return;
    const gl = this.gl;

    gl.useProgram(this.prog);
    gl.bindVertexArray(this.geom.vao);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.geom.instBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.cpuBuf.subarray(0, this.count * 8));

    gl.uniform2f(this.loc.uRes, state.vw, state.vh);
    gl.uniform1f(this.loc.uKind, kind);
    gl.uniform1f(this.loc.uH, state.H);
    gl.uniform1f(this.loc.uTime, state.vt);
    gl.uniform1f(this.loc.uOpacity, opacity);
    gl.uniform1f(this.loc.uEnergy, state.energy || 0);
    gl.uniform1f(this.loc.uCamScale, useCam ? state.camScale : 1.0);
    gl.uniform1f(this.loc.uCamOffset, useCam ? state.camOffset : 0.0);
    gl.uniform3fv(this.loc.uLightColor, state.lightColor);
    gl.uniform3fv(this.loc.uSecondaryColor, state.secondaryColor);
    gl.uniform3fv(this.loc.uClimaxColor, state.climaxColor);
    gl.uniform3fv(this.loc.uUserColor, state.userColor);
    gl.uniform3fv(this.loc.uAmberColor, state.amberColor);

    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
    gl.bindVertexArray(null);
  }
}
