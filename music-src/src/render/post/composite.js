import { VIS } from '../../config.js';
import { createProgram } from '../gl.js';
import quadVS from '../shaders/quad.vert.glsl?raw';
import compositeFS from '../shaders/composite.frag.glsl?raw';

export class CompositePass {
  constructor(gl) {
    this.gl = gl;
    this.prog = createProgram(gl, quadVS, compositeFS);
    this.uScene = gl.getUniformLocation(this.prog, 'uScene');
    this.uBloom = gl.getUniformLocation(this.prog, 'uBloom');
    this.uBloomStrength = gl.getUniformLocation(this.prog, 'uBloomStrength');
    this.uHasBloom = gl.getUniformLocation(this.prog, 'uHasBloom');
    this.uVignette = gl.getUniformLocation(this.prog, 'uVignette');
    this.uGrain = gl.getUniformLocation(this.prog, 'uGrain');
    this.uTime = gl.getUniformLocation(this.prog, 'uTime');
    this.uDim = gl.getUniformLocation(this.prog, 'uDim');
    this.uEnergy = gl.getUniformLocation(this.prog, 'uEnergy');
  }

  render(sceneTex, bloomTex, hasBloom, width, height, vt, dim, energy, quadVAO) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);

    gl.useProgram(this.prog);
    gl.bindVertexArray(quadVAO);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.uniform1i(this.uScene, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bloomTex || sceneTex);
    gl.uniform1i(this.uBloom, 1);

    gl.uniform1f(this.uHasBloom, hasBloom ? 1.0 : 0.0);
    gl.uniform1f(this.uBloomStrength, VIS.bloomStrength);
    gl.uniform1f(this.uVignette, VIS.vignette);
    gl.uniform1f(this.uGrain, VIS.grain);
    gl.uniform1f(this.uTime, vt);
    gl.uniform1f(this.uDim, dim);
    gl.uniform1f(this.uEnergy, energy);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
}
