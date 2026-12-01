import { createFBO, createGLContext, createQuadVAO } from './gl.js';
import { computeLayoutMetrics } from './layout.js';
import { QualityManager } from './quality.js';
import { DualKawaseBloom } from './post/bloom.js';
import { CompositePass } from './post/composite.js';
import { BackdropLayer } from './layers/backdrop.js';
import { HorizonLayer } from './layers/horizon.js';
import { InstancedAdditiveBatch } from './layers/instanced.js';
import { KeyboardLayer } from './layers/keyboard.js';
import { clamp, smoothstep } from '../util/easing.js';
import { moonPhase } from '../util/moon.js';

export class Renderer {
  constructor(canvas, fallbackContainer) {
    this.canvas = canvas;
    this.fallbackContainer = fallbackContainer;
    this.glCtx = createGLContext(canvas);
    this.webgl2 = Boolean(this.glCtx);
    this.lastTimeMs = performance.now();
    this.sceneFbo = null;
    this.fallbackPool = [];
    this.fallbackIdx = 0;

    if (this.webgl2) {
      const { gl, hasFloatFbo } = this.glCtx;
      this.gl = gl;
      this.quality = new QualityManager(hasFloatFbo);
      this.quad = createQuadVAO(gl);
      this.backdrop = new BackdropLayer(gl);
      this.horizon = new HorizonLayer(gl);
      this.batch = new InstancedAdditiveBatch(gl, 2048);
      this.keyboard = new KeyboardLayer(gl);
      this.bloom = new DualKawaseBloom(gl, hasFloatFbo);
      this.composite = new CompositePass(gl);
      this.resize();
    } else {
      this.initFallbackDOM();
    }
  }

  initFallbackDOM() {
    if (!this.fallbackContainer) return;
    this.fallbackContainer.hidden = false;
    for (let i = 0; i < 32; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'fb-dot';
      this.fallbackContainer.appendChild(dot);
      this.fallbackPool.push(dot);
    }
  }

  spawnFallbackDot(xNorm, vel) {
    if (!this.fallbackPool.length) return;
    const dot = this.fallbackPool[this.fallbackIdx];
    this.fallbackIdx = (this.fallbackIdx + 1) % this.fallbackPool.length;
    dot.style.left = `${(xNorm * 100).toFixed(2)}%`;
    dot.style.opacity = String(0.35 + vel * 0.65);
    dot.classList.remove('is-pop');
    void dot.offsetWidth;
    dot.classList.add('is-pop');
  }

  resize() {
    if (!this.webgl2) return;
    const gl = this.gl;
    const dpr = this.quality.getDpr();
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (this.canvas.width === w && this.canvas.height === h && this.sceneFbo) return;

    this.canvas.width = w;
    this.canvas.height = h;

    if (this.sceneFbo) {
      gl.deleteFramebuffer(this.sceneFbo.fbo);
      gl.deleteTexture(this.sceneFbo.tex);
    }
    const cfg = this.quality.config;
    this.sceneFbo = createFBO(gl, w, h, this.glCtx.hasFloatFbo);
    if (cfg.bloomEnabled) {
      this.bloom.resize(w, h, cfg.bloomLevels);
    }
  }

  renderFrame(director, appState, clock, introStartVT, sleepDimFactor, livePedalDown) {
    const nowMs = performance.now();
    const dtMs = Math.max(1, nowMs - this.lastTimeMs);
    this.lastTimeMs = nowMs;
    const dt = Math.min(0.1, dtMs / 1000);
    const vt = clock.visualClockNow();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Smooth view transition (1.4s or 400ms reduced motion)
    const morphDur = this.quality?.reducedMotion ? 0.4 : 1.4;
    if (Math.abs(appState.view - appState.viewTarget) > 0.001) {
      const dir = appState.viewTarget > appState.view ? 1 : -1;
      appState.view = clamp(appState.view + (dir * dt) / morphDur, 0, 1);
    } else {
      appState.view = appState.viewTarget;
    }

    const metrics = computeLayoutMetrics(appState.view, vw, vh);

    if (!this.webgl2) {
      director.update({
        vt,
        dt,
        songTime: clock.visualSongTime(),
        rate: clock.rate,
        playing: appState.phase === 'Playing',
        phase: appState.phase,
        vw,
        vh,
        H: metrics.H,
        view: appState.view,
        keyWidth: metrics.keyWidth,
        horizonLayer: null,
        keyboardLayer: { keyStates: [], noteOn() {}, noteUp() {} },
        batch: null,
        qualityCfg: { particleScale: 0 },
        reducedMotion: true,
        livePedalDown,
        onWebGLFallbackFlash: (x, vel) => this.spawnFallbackDot(x, vel)
      });
      return;
    }

    if (this.quality.sampleFrame(dtMs)) {
      this.resize();
      appState.qualityTier = this.quality.config.tier;
    }

    this.horizon.stepDecay(dt);
    const cfg = this.quality.config;

    // Intro & Loading shading params
    let skyAlpha = 1;
    let loadProgress = 1;
    let introPhase = 1;
    if (appState.phase === 'Gate') {
      skyAlpha = 0.0;
      loadProgress = 0.0;
    } else if (appState.phase === 'Loading') {
      skyAlpha = 0.0;
      loadProgress = appState.loadProgress;
    } else if (appState.phase === 'Intro' && introStartVT >= 0) {
      const iAge = vt - introStartVT;
      introPhase = clamp(iAge / 2.4, 0, 1);
      skyAlpha = smoothstep(0.5, 1.0, introPhase);
    }

    const moon = moonPhase();
    const gl = this.gl;

    // 1. Bind HDR scene FBO and prepare background state first, wait:
    // director.update() triggers batch.draw(), so bind sceneFbo BEFORE director.update()
    // Wait: backdrop clears the scene, so we should draw backdrop AFTER advancing state OR draw backdrop first!
    // Let's advance state cleanly: run backdrop with previous frame's smooth uniforms?
    // Even better: draw backdrop & horizon AFTER computing uniforms, OR split director.step() vs director.draw()?
    // Since director.update() only executes batch.draw() at the bottom, let's clear sceneFbo, bind it,
    // draw backdrop first using director's uniforms? Let's make sure backdrop draws BEFORE batch.draw()!
    // We can pass `drawBackdropFn` into director.update() right before step 3!
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo.fbo);
    gl.viewport(0, 0, this.sceneFbo.width, this.sceneFbo.height);

    const rState = director.update({
      vt,
      dt,
      songTime: clock.visualSongTime(),
      rate: clock.rate,
      playing: appState.phase === 'Playing',
      phase: appState.phase,
      vw,
      vh,
      H: metrics.H,
      view: appState.view,
      keyWidth: metrics.keyWidth,
      horizonLayer: this.horizon,
      keyboardLayer: this.keyboard,
      batch: this.batch,
      qualityCfg: cfg,
      reducedMotion: this.quality.reducedMotion,
      livePedalDown,
      beforeDrawBatches: baseState => {
        this.backdrop.render(
          {
            ...baseState,
            moonPhase: moon.phase,
            twoOctave: cfg.twoOctaveSea,
            skyAlpha,
            breath:
              appState.phase === 'Paused' || appState.phase === 'Interlude' || appState.phase === 'Gate'
                ? 1
                : 0
          },
          this.horizon.tex,
          this.quad.vao
        );

        this.horizon.render(
          {
            ...baseState,
            loadProgress,
            introPhase
          },
          this.quad.vao
        );
      }
    });

    // Draw Piano 88-key morph layer (blended into sceneFbo on top of sea/horizon)
    this.keyboard.render({
      ...rState,
      keyboardNormH: metrics.keyboardNormH
    });

    // 2. Bloom pass
    let bloomTex = null;
    if (cfg.bloomEnabled) {
      bloomTex = this.bloom.render(
        this.sceneFbo.tex,
        this.sceneFbo.width,
        this.sceneFbo.height,
        this.quad.vao
      );
    }

    // 3. Composite ACES + Vignette + Grain + Dither to screen
    this.composite.render(
      this.sceneFbo.tex,
      bloomTex,
      cfg.bloomEnabled,
      this.canvas.width,
      this.canvas.height,
      vt,
      sleepDimFactor,
      rState.energy || 0,
      this.quad.vao
    );
  }
}
