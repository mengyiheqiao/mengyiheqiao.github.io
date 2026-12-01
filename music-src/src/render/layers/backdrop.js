import { createProgram } from '../gl.js';
import quadVS from '../shaders/quad.vert.glsl?raw';
import backdropFS from '../shaders/backdrop.frag.glsl?raw';

export class BackdropLayer {
  constructor(gl) {
    this.gl = gl;
    this.prog = createProgram(gl, quadVS, backdropFS);
    this.loc = {
      uRes: gl.getUniformLocation(this.prog, 'uRes'),
      uTime: gl.getUniformLocation(this.prog, 'uTime'),
      uH: gl.getUniformLocation(this.prog, 'uH'),
      uView: gl.getUniformLocation(this.prog, 'uView'),
      uPedal: gl.getUniformLocation(this.prog, 'uPedal'),
      uStill: gl.getUniformLocation(this.prog, 'uStill'),
      uBreath: gl.getUniformLocation(this.prog, 'uBreath'),
      uEnergy: gl.getUniformLocation(this.prog, 'uEnergy'),
      uBassImpact: gl.getUniformLocation(this.prog, 'uBassImpact'),
      uMoonPhase: gl.getUniformLocation(this.prog, 'uMoonPhase'),
      uTwoOctave: gl.getUniformLocation(this.prog, 'uTwoOctave'),
      uSkyAlpha: gl.getUniformLocation(this.prog, 'uSkyAlpha'),
      uAuroraAlpha: gl.getUniformLocation(this.prog, 'uAuroraAlpha'),
      uDaoFactor: gl.getUniformLocation(this.prog, 'uDaoFactor'),
      uSwells: gl.getUniformLocation(this.prog, 'uSwells'),
      uSkyTop: gl.getUniformLocation(this.prog, 'uSkyTop'),
      uSkyHor: gl.getUniformLocation(this.prog, 'uSkyHor'),
      uHorGlow: gl.getUniformLocation(this.prog, 'uHorGlow'),
      uSeaTop: gl.getUniformLocation(this.prog, 'uSeaTop'),
      uSeaDeep: gl.getUniformLocation(this.prog, 'uSeaDeep'),
      uLightColor: gl.getUniformLocation(this.prog, 'uLightColor'),
      uSecondaryColor: gl.getUniformLocation(this.prog, 'uSecondaryColor'),
      uClimaxColor: gl.getUniformLocation(this.prog, 'uClimaxColor'),
      uEnergyTex: gl.getUniformLocation(this.prog, 'uEnergyTex')
    };
  }

  render(state, energyTex, quadVAO) {
    const gl = this.gl;
    gl.useProgram(this.prog);
    gl.bindVertexArray(quadVAO);
    gl.disable(gl.BLEND);

    gl.uniform2f(this.loc.uRes, state.vw, state.vh);
    gl.uniform1f(this.loc.uTime, state.vt);
    gl.uniform1f(this.loc.uH, state.H);
    gl.uniform1f(this.loc.uView, state.view);
    gl.uniform1f(this.loc.uPedal, state.pedal);
    gl.uniform1f(this.loc.uStill, state.still);
    gl.uniform1f(this.loc.uBreath, state.breath);
    gl.uniform1f(this.loc.uEnergy, state.energy || 0);
    gl.uniform1f(this.loc.uBassImpact, state.bassImpact || 0);
    gl.uniform1f(this.loc.uMoonPhase, state.moonPhase);
    gl.uniform1f(this.loc.uTwoOctave, state.twoOctave ? 1.0 : 0.0);
    gl.uniform1f(this.loc.uSkyAlpha, state.skyAlpha);
    gl.uniform1f(this.loc.uAuroraAlpha, state.auroraAlpha);
    gl.uniform1f(this.loc.uDaoFactor, state.daoFactor);
    gl.uniform4fv(this.loc.uSwells, state.swellsFlat);

    const pal = state.palette;
    gl.uniform3fv(this.loc.uSkyTop, pal.skyTop);
    gl.uniform3fv(this.loc.uSkyHor, pal.skyHorizon);
    gl.uniform3fv(this.loc.uHorGlow, pal.horizonGlow);
    gl.uniform3fv(this.loc.uSeaTop, pal.seaTop);
    gl.uniform3fv(this.loc.uSeaDeep, pal.seaDeep);
    gl.uniform3fv(this.loc.uLightColor, state.lightColor);
    gl.uniform3fv(this.loc.uSecondaryColor, state.secondaryColor);
    gl.uniform3fv(this.loc.uClimaxColor, state.climaxColor);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, energyTex);
    gl.uniform1i(this.loc.uEnergyTex, 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
}
