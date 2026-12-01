import { VIS } from '../../config.js';
import { createFBO, createProgram } from '../gl.js';
import quadVS from '../shaders/quad.vert.glsl?raw';
import bloomFS from '../shaders/bloom.frag.glsl?raw';

export class DualKawaseBloom {
  constructor(gl, useFloat) {
    this.gl = gl;
    this.useFloat = useFloat;
    this.prog = createProgram(gl, quadVS, bloomFS);
    this.uTex = gl.getUniformLocation(this.prog, 'uTex');
    this.uTexelSize = gl.getUniformLocation(this.prog, 'uTexelSize');
    this.uMode = gl.getUniformLocation(this.prog, 'uMode');
    this.uThreshold = gl.getUniformLocation(this.prog, 'uThreshold');
    this.uUpsampleScale = gl.getUniformLocation(this.prog, 'uUpsampleScale');
    this.mips = [];
    this.width = 0;
    this.height = 0;
    this.levels = 5;
  }

  resize(width, height, levels = 5) {
    const gl = this.gl;
    this.destroyMips();
    this.width = width;
    this.height = height;
    this.levels = Math.max(1, levels);
    let w = Math.max(2, width >> 1);
    let h = Math.max(2, height >> 1);
    for (let i = 0; i < this.levels; i += 1) {
      this.mips.push(createFBO(gl, w, h, this.useFloat));
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
    }
  }

  destroyMips() {
    const gl = this.gl;
    for (const m of this.mips) {
      gl.deleteFramebuffer(m.fbo);
      gl.deleteTexture(m.tex);
    }
    this.mips.length = 0;
  }

  render(sceneTex, sceneW, sceneH, quadVAO) {
    const gl = this.gl;
    if (!this.mips.length) return sceneTex;

    gl.useProgram(this.prog);
    gl.bindVertexArray(quadVAO);
    gl.disable(gl.BLEND);
    gl.uniform1f(this.uThreshold, VIS.bloomThreshold);
    gl.uniform1f(this.uUpsampleScale, 0.65);
    gl.uniform1i(this.uTex, 0);

    // Downsample chain
    let srcTex = sceneTex;
    let srcW = sceneW;
    let srcH = sceneH;
    for (let i = 0; i < this.mips.length; i += 1) {
      const dst = this.mips[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.width, dst.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform2f(this.uTexelSize, 1 / srcW, 1 / srcH);
      gl.uniform1i(this.uMode, i === 0 ? 0 : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      srcTex = dst.tex;
      srcW = dst.width;
      srcH = dst.height;
    }

    // Cumulative additive upsample chain (merges wide halo back into fine corona)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = this.mips.length - 2; i >= 0; i -= 1) {
      const src = this.mips[i + 1];
      const dst = this.mips[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.width, dst.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2f(this.uTexelSize, 1 / src.width, 1 / src.height);
      gl.uniform1i(this.uMode, 2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    return this.mips[0].tex;
  }
}
