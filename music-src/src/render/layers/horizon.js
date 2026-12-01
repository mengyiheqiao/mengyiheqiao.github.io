import { VIS } from '../../config.js';
import { createProgram } from '../gl.js';
import quadVS from '../shaders/quad.vert.glsl?raw';
import horizonFS from '../shaders/horizon.frag.glsl?raw';

export class HorizonLayer {
  constructor(gl) {
    this.gl = gl;
    this.prog = createProgram(gl, quadVS, horizonFS);
    this.loc = {
      uRes: gl.getUniformLocation(this.prog, 'uRes'),
      uH: gl.getUniformLocation(this.prog, 'uH'),
      uView: gl.getUniformLocation(this.prog, 'uView'),
      uLoadProgress: gl.getUniformLocation(this.prog, 'uLoadProgress'),
      uIntroPhase: gl.getUniformLocation(this.prog, 'uIntroPhase'),
      uEnergy: gl.getUniformLocation(this.prog, 'uEnergy'),
      uLightColor: gl.getUniformLocation(this.prog, 'uLightColor'),
      uSecondaryColor: gl.getUniformLocation(this.prog, 'uSecondaryColor'),
      uClimaxColor: gl.getUniformLocation(this.prog, 'uClimaxColor'),
      uEnergyTex: gl.getUniformLocation(this.prog, 'uEnergyTex')
    };

    this.energyWidth = 512;
    this.energy = new Float32Array(this.energyWidth);
    this.bassEnergy = new Float32Array(this.energyWidth);
    this.texData = new Uint8Array(this.energyWidth * 4);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      this.energyWidth,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.texData
    );
  }

  injectNote(xNorm, vel, isBass = false) {
    const center = xNorm * this.energyWidth;
    const sigma = isBass ? 11.0 : 6.5;
    const amp = 0.35 + 1.45 * Math.pow(vel, 1.25);
    const minI = Math.max(0, Math.floor(center - sigma * 3));
    const maxI = Math.min(this.energyWidth - 1, Math.ceil(center + sigma * 3));
    for (let i = minI; i <= maxI; i += 1) {
      const d = (i - center) / sigma;
      const g = Math.exp(-0.5 * d * d);
      this.energy[i] = Math.min(2.5, this.energy[i] + amp * g);
      if (isBass) {
        this.bassEnergy[i] = Math.min(1.5, this.bassEnergy[i] + amp * 0.65 * g);
      }
    }
  }

  stepDecay(dt) {
    const decay = Math.exp(-dt / VIS.horizonEnergyTau);
    const bassDecay = Math.exp(-dt / 0.45);
    for (let i = 0; i < this.energyWidth; i += 1) {
      this.energy[i] *= decay;
      this.bassEnergy[i] *= bassDecay;
      const r = Math.min(255, Math.floor((Math.min(2.5, this.energy[i]) / 2.5) * 255));
      const g = Math.min(255, Math.floor(Math.min(1.0, this.bassEnergy[i]) * 255));
      const base = i * 4;
      this.texData[base] = r;
      this.texData[base + 1] = g;
      this.texData[base + 2] = 0;
      this.texData[base + 3] = 255;
    }

    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      this.energyWidth,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.texData
    );
  }

  render(state, quadVAO) {
    const gl = this.gl;
    gl.useProgram(this.prog);
    gl.bindVertexArray(quadVAO);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.uniform2f(this.loc.uRes, state.vw, state.vh);
    gl.uniform1f(this.loc.uH, state.H);
    gl.uniform1f(this.loc.uView, state.view);
    gl.uniform1f(this.loc.uLoadProgress, state.loadProgress);
    gl.uniform1f(this.loc.uIntroPhase, state.introPhase);
    gl.uniform1f(this.loc.uEnergy, state.energy || 0);
    gl.uniform3fv(this.loc.uLightColor, state.lightColor);
    gl.uniform3fv(this.loc.uSecondaryColor, state.secondaryColor);
    gl.uniform3fv(this.loc.uClimaxColor, state.climaxColor);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(this.loc.uEnergyTex, 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
}
