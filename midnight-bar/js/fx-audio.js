/* ==========================================================================
   《零时海吧》纯前端动效与程序化音效模块
   - SoundStage: 零外部音频文件依赖，纯 Web Audio API 合成海浪与吧台拟音
   - AmbientCanvas: 2.5D 海面月光微光 / 室内暖灯空气微尘粒子
   - GlassSVG: 免费迎宾特调矢量液面波纹 + 三杯试饮磨砂瓷盅 SVG
   - CupAnimator: 60fps 贝塞尔圆弧交错换位动画
   ========================================================================== */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Web Audio 合成声场
     ------------------------------------------------------------------------ */
  function SoundStage() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.oceanNode = null;
    this.oceanGain = null;
    this.oceanFilter = null;
    this.indoor = false;
    this.gramophoneOn = false;
    this.gramoGain = null;
    this.gramoNodes = [];
    this.pianoTrack = 'clair-de-lune';
    this.pianoEnabled = true;
    this.pianoTimer = null;
    this.pianoStep = 0;
    this.pianoBus = null;
    this.pianoFilter = null;
    this.pianoPlayer = null;
    this.pianoProximity = 0.35; // 0 = far, 1 = right beside piano
    this.musicMood = 'door'; // door | chat | duel | climax | midnight
    this.useSynthFallback = false;
    this.sfxInput = null;
    this.sfxConvolver = null;
    this.suspenseTimer = null;
    this.suspenseDucking = false;
    this.lastHoverAt = 0;
    this.lastStepAt = 0;
    this.lastSfxAt = {};
  }

  SoundStage.prototype.randPitch = function (span) {
    var s = span == null ? 0.03 : span;
    return 1 + (Math.random() * 2 - 1) * s;
  };

  SoundStage.prototype.randGain = function (span) {
    var s = span == null ? 0.15 : span;
    return 1 + (Math.random() * 2 - 1) * s;
  };

  SoundStage.prototype.canPlaySfx = function (key, minGapMs) {
    var nowMs = Date.now();
    var prev = this.lastSfxAt[key] || 0;
    if (nowMs - prev < (minGapMs || 60)) return false;
    this.lastSfxAt[key] = nowMs;
    return true;
  };

  SoundStage.prototype.getSfxDest = function () {
    return this.sfxInput || (this.ctx && this.ctx.destination);
  };

  SoundStage.prototype.initSfxBus = function () {
    if (!this.ctx || this.sfxInput) return;
    try {
      var input = this.ctx.createGain();
      var dry = this.ctx.createGain();
      var wet = this.ctx.createGain();
      dry.gain.value = 0.88;
      wet.gain.value = 0.12;

      var sr = this.ctx.sampleRate;
      var len = Math.floor(sr * 0.55);
      var irBuf = this.ctx.createBuffer(2, len, sr);
      for (var ch = 0; ch < 2; ch++) {
        var data = irBuf.getChannelData(ch);
        var lp = 0;
        for (var i = 0; i < len; i++) {
          var t = i / len;
          var env = Math.pow(1 - t, 3.4) * Math.exp(-4.6 * t);
          var raw = (Math.random() * 2 - 1) * env;
          // 1-pole lowpass so the impulse sounds like warm walnut wood rather than bright metal
          lp = lp * 0.62 + raw * 0.38;
          data[i] = lp * 0.72;
        }
      }

      var conv = this.ctx.createConvolver();
      conv.buffer = irBuf;

      input.connect(dry);
      dry.connect(this.ctx.destination);
      input.connect(conv);
      conv.connect(wet);
      wet.connect(this.ctx.destination);

      this.sfxInput = input;
      this.sfxConvolver = conv;
    } catch (e) {
      this.sfxInput = null;
    }
  };

  SoundStage.prototype.unlock = function () {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
      return;
    }
    var AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.unlocked = true;
      this.initSfxBus();
      this.startOceanBed();
    } catch (e) {
      this.ctx = null;
    }
  };

  SoundStage.prototype.setMuted = function (flag) {
    this.muted = !!flag;
    if (this.oceanGain && this.ctx) {
      var target = this.muted ? 0 : (this.indoor ? 0.014 : 0.032);
      this.oceanGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    if (this.gramoGain && this.ctx) {
      this.gramoGain.gain.setTargetAtTime(this.muted || !this.gramophoneOn ? 0 : 0.018, this.ctx.currentTime, 0.25);
    }
    if (this.pianoBus && this.ctx && !this.suspenseDucking) {
      this.pianoBus.gain.setTargetAtTime(this.getTargetPianoGain(), this.ctx.currentTime, 0.25);
    }
    if (this.pianoPlayer) {
      this.pianoPlayer.setMuted(this.muted || !this.pianoEnabled);
    }
  };

  SoundStage.prototype.getTargetPianoGain = function () {
    if (this.muted || !this.pianoEnabled) return 0;
    if (!this.indoor) return 0.14;
    // 室内靠近立式钢琴时，木腔钢琴音量柔和上扬
    return 0.17 + this.pianoProximity * 0.14;
  };

  SoundStage.prototype.setMusicMood = function (mood) {
    var m = mood || (this.indoor ? 'chat' : 'door');
    if (this.musicMood === m && (!this.pianoPlayer || this.pianoPlayer.mood === m)) return;
    this.musicMood = m;
    if (this.pianoPlayer && typeof this.pianoPlayer.setMood === 'function') {
      this.pianoPlayer.setMood(m);
    }
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    var cutoffMap = { door: 420, chat: 3200, duel: 2500, climax: 4200, midnight: 2100 };
    if (this.pianoFilter) {
      this.pianoFilter.frequency.setTargetAtTime(cutoffMap[m] || 3200, now, 0.45);
    }
    if (this.pianoBus && !this.suspenseDucking) {
      this.pianoBus.gain.setTargetAtTime(this.getTargetPianoGain(), now, 0.35);
    }
  };

  SoundStage.prototype.getBeatIntervalMs = function () {
    if (this.pianoPlayer && typeof this.pianoPlayer.getBeatIntervalMs === 'function') {
      return this.pianoPlayer.getBeatIntervalMs();
    }
    return 520;
  };

  SoundStage.prototype.setPianoProximity = function (prox) {
    var clamped = Math.max(0, Math.min(1, Number(prox) || 0));
    if (Math.abs(clamped - this.pianoProximity) < 0.03) return;
    this.pianoProximity = clamped;
    if (this.pianoBus && this.ctx && this.indoor && !this.muted && this.pianoEnabled && !this.suspenseDucking) {
      this.pianoBus.gain.setTargetAtTime(this.getTargetPianoGain(), this.ctx.currentTime, 0.28);
    }
  };

  SoundStage.prototype.setIndoorMode = function (indoor) {
    this.indoor = !!indoor;
    if (!this.indoor) {
      this.setMusicMood('door');
    } else if (this.musicMood === 'door') {
      this.setMusicMood('chat');
    }
    if (!this.ctx || !this.oceanGain || !this.oceanFilter) return;
    var now = this.ctx.currentTime;
    var targetGain = this.muted ? 0 : (this.indoor ? 0.012 : 0.032);
    var targetFreq = this.indoor ? 300 : 680;
    this.oceanGain.gain.setTargetAtTime(targetGain, now, 0.45);
    this.oceanFilter.frequency.setTargetAtTime(targetFreq, now, 0.45);
    if (this.pianoBus && !this.suspenseDucking) {
      this.pianoBus.gain.setTargetAtTime(this.getTargetPianoGain(), now, 0.45);
    }
  };

  SoundStage.prototype.startOceanBed = function () {
    if (!this.ctx || this.oceanNode) return;
    try {
      var sr = this.ctx.sampleRate;
      var len = sr * 4;
      var buf = this.ctx.createBuffer(1, len, sr);
      var data = buf.getChannelData(0);
      var lastOut = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      }

      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      var filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = this.indoor ? 320 : 680;

      var gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : (this.indoor ? 0.014 : 0.032);

      // 用极慢的 LFO 模拟海浪轻拍起伏
      var lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      var lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      src.start();
      lfo.start();

      this.oceanNode = src;
      this.oceanFilter = filter;
      this.oceanGain = gain;
      this.initPianoBus();
    } catch (e) {}
  };

  var PIANO_MOTIFS = {
    'clair-de-lune': {
      stepMs: 420,
      notes: [277.18, 349.23, 415.30, 554.37, 415.30, 349.23, 261.63, 329.63, 392.00, 523.25, 392.00, 329.63]
    },
    'nocturne-op27-2': {
      stepMs: 390,
      notes: [277.18, 415.30, 554.37, 622.25, 554.37, 415.30, 246.94, 369.99, 493.88, 554.37, 493.88, 369.99]
    },
    'raindrop': {
      stepMs: 340,
      notes: [415.30, 277.18, 415.30, 349.23, 415.30, 277.18, 415.30, 311.13, 415.30, 261.63, 415.30, 311.13]
    },
    'this-game-animenz': {
      stepMs: 210,
      notes: [246.94, 369.99, 493.88, 587.33, 554.37, 493.88, 369.99, 440.00, 220.00, 329.63, 440.00, 554.37]
    }
  };

  SoundStage.prototype.initPianoBus = function () {
    if (!this.ctx || this.pianoBus) return;
    try {
      var filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = this.indoor ? 3200 : 420;
      var bus = this.ctx.createGain();
      bus.gain.value = this.getTargetPianoGain();
      filter.connect(bus);
      bus.connect(this.ctx.destination);
      this.pianoFilter = filter;
      this.pianoBus = bus;

      var self = this;
      if (root.MidnightMidiPiano && root.MidnightMidiPiano.MidiPianoPlayer) {
        this.pianoPlayer = new root.MidnightMidiPiano.MidiPianoPlayer(this.ctx, filter, {
          sampleBase: '/music/samples/piano/',
          onFallback: function () {
            self.useSynthFallback = true;
            self.startPianoLoop();
          }
        });
        this.pianoPlayer.setMuted(this.muted || !this.pianoEnabled);
        if (typeof this.pianoPlayer.setMood === 'function') {
          this.pianoPlayer.setMood(this.musicMood);
        }
        if (this.pianoEnabled) {
          this.pianoPlayer.playTrack(this.pianoTrack);
        }
      } else {
        this.useSynthFallback = true;
        this.startPianoLoop();
      }
    } catch (e) {}
  };

  SoundStage.prototype.setPianoTrack = function (trackId) {
    this.unlock();
    if (trackId === 'off') {
      this.pianoEnabled = false;
      if (this.pianoPlayer) this.pianoPlayer.stop();
      if (this.pianoTimer) { clearInterval(this.pianoTimer); this.pianoTimer = null; }
      if (this.pianoBus && this.ctx) {
        this.pianoBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      return;
    }
    this.pianoEnabled = true;
    var validMidi = root.MidnightMidiPiano && root.MidnightMidiPiano.TRACK_FILES && root.MidnightMidiPiano.TRACK_FILES[trackId];
    this.pianoTrack = (validMidi || PIANO_MOTIFS[trackId]) ? trackId : 'clair-de-lune';
    this.pianoStep = 0;
    if (this.pianoBus && this.ctx) {
      this.pianoBus.gain.setTargetAtTime(this.getTargetPianoGain(), this.ctx.currentTime, 0.25);
    }
    if (this.pianoPlayer && !this.useSynthFallback) {
      this.pianoPlayer.setMuted(this.muted);
      this.pianoPlayer.playTrack(this.pianoTrack);
    } else {
      this.startPianoLoop();
    }
  };

  SoundStage.prototype.startPianoLoop = function () {
    if (this.pianoTimer) {
      clearInterval(this.pianoTimer);
      this.pianoTimer = null;
    }
    if (!this.ctx || !this.pianoEnabled) return;
    var self = this;
    var motif = PIANO_MOTIFS[this.pianoTrack] || PIANO_MOTIFS['clair-de-lune'];
    this.pianoTimer = setInterval(function () {
      if (!self.ctx || self.muted || !self.pianoEnabled || !self.pianoBus) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      var freq = motif.notes[self.pianoStep % motif.notes.length];
      self.pianoStep += 1;
      self.playFeltNote(freq);
    }, motif.stepMs);
  };

  SoundStage.prototype.playFeltNote = function (freq) {
    if (!this.ctx || !this.pianoFilter) return;
    try {
      var now = this.ctx.currentTime;
      var osc1 = this.ctx.createOscillator();
      var osc2 = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      var g2 = this.ctx.createGain();
      g2.gain.value = 0.12;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

      osc1.connect(g);
      osc2.connect(g2);
      g2.connect(g);
      g.connect(this.pianoFilter);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.4);
      osc2.stop(now + 1.4);
    } catch (e) {}
  };

  SoundStage.prototype.playCutInSting = function () {
    this.unlock();
    this.playTone(880, 0.22, 'triangle', 0.055, 0);
    this.playTone(1318.5, 0.28, 'sine', 0.05, 0.04);
    this.playTone(1760, 0.35, 'sine', 0.04, 0.09);
  };

  SoundStage.prototype.playTone = function (freq, duration, type, volume, delay, noRand, dryOnly) {
    if (this.muted || !this.ctx) return;
    try {
      var now = this.ctx.currentTime + (delay || 0);
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      var f = noRand ? freq : (freq * this.randPitch(0.03));
      var v = noRand ? (volume || 0.06) : ((volume || 0.06) * this.randGain(0.15));
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(f, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 0.35));

      osc.connect(g);
      g.connect(dryOnly ? this.ctx.destination : this.getSfxDest());
      osc.start(now);
      osc.stop(now + (duration || 0.35) + 0.03);
    } catch (e) {}
  };

  SoundStage.prototype.cancelSuspenseReveal = function () {
    if (this.suspenseTimer) {
      clearTimeout(this.suspenseTimer);
      this.suspenseTimer = null;
    }
    this.suspenseDucking = false;
    if (this.ctx) {
      var now = this.ctx.currentTime;
      if (this.pianoBus) {
        this.pianoBus.gain.setTargetAtTime(this.getTargetPianoGain(), now, 0.2);
      }
      if (this.oceanGain) {
        var target = this.muted ? 0 : (this.indoor ? 0.012 : 0.032);
        this.oceanGain.gain.setTargetAtTime(target, now, 0.25);
      }
    }
  };

  SoundStage.prototype.playSuspenseReveal = function (durationMs, onReveal) {
    this.unlock();
    this.cancelSuspenseReveal();
    var reduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var dur = reduced ? 220 : Math.max(240, durationMs || 1100);
    var self = this;

    if (!this.muted && this.ctx) {
      var now = this.ctx.currentTime;
      this.suspenseDucking = true;
      if (this.pianoBus) {
        this.pianoBus.gain.setTargetAtTime(Math.max(0.015, this.getTargetPianoGain() * 0.28), now, 0.13);
      }
      if (this.oceanGain) {
        this.oceanGain.gain.setTargetAtTime(0.006, now, 0.1);
      }
      // 轻柔干声脉搏起搏，不再用沉重低频闷响打断BGM
      this.playTone(68, 0.16, 'sine', 0.055, 0.05, true, true);
      if (dur >= 700) {
        this.playTone(64, 0.17, 'sine', 0.045, 0.44, true, true);
      }
    }

    this.suspenseTimer = setTimeout(function () {
      self.suspenseTimer = null;
      self.suspenseDucking = false;
      if (self.ctx) {
        var t = self.ctx.currentTime;
        if (self.pianoBus) {
          self.pianoBus.gain.setTargetAtTime(self.getTargetPianoGain(), t, 0.16);
        }
        if (self.oceanGain) {
          var target = self.muted ? 0 : (self.indoor ? 0.012 : 0.032);
          self.oceanGain.gain.setTargetAtTime(target, t, 0.22);
        }
      }
      if (!self.muted && self.ctx) {
        self.playTone(440, 0.18, 'sine', 0.022, 0, true, true);
      }
      if (typeof onReveal === 'function') onReveal();
    }, dur);
  };

  SoundStage.prototype.playWindChime = function () {
    this.unlock();
    if (this.muted || !this.ctx) return;
    if (this.pianoPlayer && this.pianoPlayer.samplesReady && this.pianoPlayer.playSamplePluck) {
      try {
        var hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1150;
        hp.connect(this.getSfxDest());
        var midis = [96, 100, 103, 108];
        for (var i = 0; i < midis.length; i++) {
          var v = (0.34 - i * 0.03) * this.randGain(0.15);
          this.pianoPlayer.playSamplePluck(midis[i], v, 0.45, i * 0.085 + Math.random() * 0.02, hp);
        }
        return;
      } catch (e) {}
    }
    var notes = [1046.5, 1318.5, 1567.98, 2093.0];
    for (var j = 0; j < notes.length; j++) {
      this.playTone(notes[j], 0.9 - j * 0.1, 'sine', 0.045, j * 0.09);
    }
  };

  SoundStage.prototype.playIceClink = function () {
    this.unlock();
    if (this.muted || !this.ctx) return;
    if (this.pianoPlayer && this.pianoPlayer.samplesReady && this.pianoPlayer.playSamplePluck) {
      try {
        var hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2100;
        hp.connect(this.getSfxDest());
        var notes = [
          { m: 105, v: 0.28, d: 0 },
          { m: 108, v: 0.24, d: 0.075 },
          { m: 102, v: 0.20, d: 0.19 }
        ];
        for (var i = 0; i < notes.length; i++) {
          this.pianoPlayer.playSamplePluck(notes[i].m, notes[i].v * this.randGain(0.15), 0.14, notes[i].d, hp);
        }
        return;
      } catch (e) {}
    }
    this.playTone(2340, 0.18, 'triangle', 0.04, 0);
    this.playTone(2960, 0.22, 'sine', 0.035, 0.08);
    this.playTone(2120, 0.24, 'sine', 0.03, 0.22);
  };

  SoundStage.prototype.playPour = function () {
    this.unlock();
    if (this.muted || !this.ctx) return;
    try {
      var dur = 0.7;
      var sr = this.ctx.sampleRate;
      var buf = this.ctx.createBuffer(1, Math.floor(sr * dur), sr);
      var data = buf.getChannelData(0);
      for (var i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
      }
      var src = this.ctx.createBufferSource();
      src.buffer = buf;

      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      var pScale = this.randPitch(0.03);
      bp.frequency.setValueAtTime(950 * pScale, this.ctx.currentTime);
      bp.frequency.linearRampToValueAtTime(1750 * pScale, this.ctx.currentTime + dur);
      bp.Q.value = 2.2;

      var g = this.ctx.createGain();
      g.gain.value = 0.045 * this.randGain(0.15);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.getSfxDest());
      src.start();
    } catch (e) {}
  };

  SoundStage.prototype.playCupSlide = function () {
    this.unlock();
    if (this.muted || !this.ctx) return;
    try {
      var now = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      var pScale = this.randPitch(0.03);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195 * pScale, now);
      osc.frequency.exponentialRampToValueAtTime(115 * pScale, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.055 * this.randGain(0.15), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g);
      g.connect(this.getSfxDest());
      osc.start(now);
      osc.stop(now + 0.2);
    } catch (e) {}
  };

  SoundStage.prototype.playCardFlip = function () {
    this.unlock();
    if (!this.canPlaySfx('cardFlip', 55)) return;
    this.playTone(520, 0.09, 'sine', 0.035, 0, false, true);
    this.playTone(780, 0.12, 'triangle', 0.03, 0.04, false, true);
  };

  /* 纸牌从牌堆抽出的清脆纸面摩擦 + 轻微星铃 */
  SoundStage.prototype.playCardDeal = function () {
    this.unlock();
    if (this.muted || !this.ctx || !this.canPlaySfx('cardDeal', 90)) return;
    try {
      var now = this.ctx.currentTime;
      var dur = 0.13;
      var len = Math.floor(this.ctx.sampleRate * dur);
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        var env = Math.sin(t * Math.PI) * (1 - t * 0.35);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      var pScale = this.randPitch(0.03);
      bp.frequency.setValueAtTime(1600 * pScale, now);
      bp.frequency.exponentialRampToValueAtTime(3400 * pScale, now + dur);
      bp.Q.value = 1.4;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(0.055 * this.randGain(0.15), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.getSfxDest());
      src.start(now);
      this.playTone(987.77, 0.08, 'sine', 0.016, 0.04);
    } catch (e) {}
  };

  /* 卡牌飞向酒盅发动时的呼啸 + 金箔叮响 */
  SoundStage.prototype.playCardCast = function () {
    this.unlock();
    if (this.muted || !this.ctx || !this.canPlaySfx('cardCast', 65)) return;
    try {
      var now = this.ctx.currentTime;
      var dur = 0.22;
      var len = Math.floor(this.ctx.sampleRate * dur);
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
      }
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      var pScale = this.randPitch(0.03);
      bp.frequency.setValueAtTime(900 * pScale, now);
      bp.frequency.exponentialRampToValueAtTime(2600 * pScale, now + dur);
      bp.Q.value = 1.8;
      var g = this.ctx.createGain();
      g.gain.value = 0.048 * this.randGain(0.15);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.getSfxDest());
      src.start(now);
      this.playTone(659.25, 0.16, 'triangle', 0.032, 0.04);
      this.playTone(1318.5, 0.24, 'sine', 0.028, 0.1);
    } catch (e) {}
  };

  /* 星月筹码清脆碰击声（推注/赢筹码） */
  SoundStage.prototype.playChipClink = function (count) {
    this.unlock();
    if (!this.canPlaySfx('chipClink', 70)) return;
    var n = Math.max(1, Math.min(3, count || 1));
    for (var i = 0; i < n; i++) {
      var d = i * 0.055;
      this.playTone(2180 + i * 160, 0.09, 'triangle', 0.032, d);
      this.playTone(3290 + i * 190, 0.12, 'sine', 0.022, d + 0.012);
    }
  };

  /* 火漆盖印轻叩 / 验印脆裂声 */
  SoundStage.prototype.playWaxSeal = function (isCrack) {
    this.unlock();
    if (!this.canPlaySfx('waxSeal', 90)) return;
    if (isCrack) {
      this.playTone(1480, 0.07, 'triangle', 0.034, 0);
      this.playTone(2217, 0.11, 'sine', 0.028, 0.035);
      this.playTone(987, 0.14, 'triangle', 0.024, 0.06);
    } else {
      this.playTone(240, 0.09, 'triangle', 0.028, 0, false, true);
      this.playTone(660, 0.07, 'sine', 0.014, 0.025, false, true);
    }
  };

  SoundStage.prototype.playRevealChime = function (isHeavy) {
    this.unlock();
    if (isHeavy) {
      this.playTone(392, 0.45, 'triangle', 0.05, 0);
      this.playTone(466.16, 0.55, 'sine', 0.045, 0.09);
    } else {
      this.playTone(523.25, 0.4, 'sine', 0.045, 0);
      this.playTone(659.25, 0.5, 'sine', 0.04, 0.08);
    }
  };

  SoundStage.prototype.playHeartbeatSoft = function () {
    this.unlock();
    this.playTone(72, 0.16, 'sine', 0.06, 0);
    this.playTone(64, 0.22, 'sine', 0.045, 0.18);
  };

  SoundStage.prototype.playHoverTick = function () {
    if (this.muted || !this.ctx) return;
    var nowMs = Date.now();
    if (nowMs - this.lastHoverAt < 120) return;
    this.lastHoverAt = nowMs;
    this.playTone(1580, 0.045, 'triangle', 0.015, 0, false, true);
  };

  SoundStage.prototype.playFootstep = function (isWood) {
    if (this.muted || !this.ctx) return;
    var nowMs = Date.now();
    if (nowMs - this.lastStepAt < 340) return;
    this.lastStepAt = nowMs;
    var baseFreq = isWood ? (115 + Math.random() * 24) : (165 + Math.random() * 30);
    this.playTone(baseFreq, 0.065, 'triangle', isWood ? 0.024 : 0.018, 0);
  };

  SoundStage.prototype.playKeyUnlock = function () {
    this.unlock();
    this.playTone(1180, 0.09, 'triangle', 0.045, 0);
    this.playTone(880, 0.14, 'sine', 0.05, 0.09);
    this.playTone(1320, 0.42, 'sine', 0.045, 0.22);
  };

  SoundStage.prototype.playPetChirp = function (petId) {
    this.unlock();
    if (petId === 'claude') {
      this.playTone(660, 0.08, 'square', 0.018, 0);
      this.playTone(880, 0.11, 'triangle', 0.022, 0.06);
      this.playTone(1174, 0.14, 'sine', 0.022, 0.12);
    } else {
      // Gemini 软萌小猫呼噜喵呜
      this.playTone(780, 0.12, 'sine', 0.024, 0);
      this.playTone(990, 0.15, 'sine', 0.022, 0.07);
      this.playTone(740, 0.18, 'triangle', 0.018, 0.15);
    }
  };

  /* 弹丸论破「论破 BREAK！」玻璃碎裂强冲击音效 */
  SoundStage.prototype.playBreakShatter = function () {
    this.unlock();
    this.playTone(1174.66, 0.18, 'sawtooth', 0.055, 0);
    this.playTone(1567.98, 0.24, 'triangle', 0.06, 0.03);
    this.playTone(2349.32, 0.35, 'sine', 0.05, 0.06);
    this.playTone(196, 0.32, 'triangle', 0.08, 0);
  };

  /* 误击真话「反驳弹回」金属反弹音效 */
  SoundStage.prototype.playCounterRebound = function () {
    this.unlock();
    this.playTone(466.16, 0.14, 'sawtooth', 0.05, 0);
    this.playTone(311.13, 0.28, 'sawtooth', 0.055, 0.08);
    this.playTone(146.83, 0.36, 'triangle', 0.07, 0.12);
  };

  /* 高压倒计时心跳滴答 */
  SoundStage.prototype.playTickUrgent = function (critical) {
    if (this.muted || !this.ctx) return;
    if (critical) {
      this.playTone(980, 0.06, 'square', 0.028, 0, false, true);
      this.playTone(68, 0.14, 'sine', 0.065, 0, false, true);
    } else {
      this.playTone(740, 0.04, 'triangle', 0.016, 0, false, true);
    }
  };

  /* 囚徒困境暗扣翻牌 / 胆小鬼对撞重击 */
  SoundStage.prototype.playClashSlam = function (isCrash) {
    this.unlock();
    if (isCrash) {
      this.playTone(110, 0.42, 'sawtooth', 0.085, 0);
      this.playTone(220, 0.36, 'square', 0.05, 0.04);
      this.playTone(880, 0.32, 'triangle', 0.055, 0.06);
    } else {
      this.playTone(260, 0.18, 'triangle', 0.055, 0);
      this.playTone(520, 0.22, 'sine', 0.045, 0.05);
    }
  };

  SoundStage.prototype.toggleGramophone = function () {
    this.unlock();
    this.gramophoneOn = !this.gramophoneOn;
    if (!this.ctx) return this.gramophoneOn;
    try {
      if (!this.gramoGain) {
        var filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 540;

        var master = this.ctx.createGain();
        master.gain.value = 0;

        // 温暖低通深夜 Cmaj9 和弦衬底
        var freqs = [130.81, 196.0, 246.94, 293.66];
        for (var i = 0; i < freqs.length; i++) {
          var osc = this.ctx.createOscillator();
          osc.type = i % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.value = freqs[i];
          osc.detune.value = (i - 1.5) * 4;
          var g = this.ctx.createGain();
          g.gain.value = 0.24;
          osc.connect(g);
          g.connect(filter);
          osc.start();
          this.gramoNodes.push(osc);
        }

        filter.connect(master);
        master.connect(this.ctx.destination);
        this.gramoGain = master;
      }

      var target = (!this.muted && this.gramophoneOn) ? 0.018 : 0;
      this.gramoGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.5);
    } catch (e) {}
    return this.gramophoneOn;
  };

  /* ------------------------------------------------------------------------
     2. 2.5D Canvas 环境微尘与月海微光粒子
     ------------------------------------------------------------------------ */
  function AmbientCanvas(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.mode = 'exterior'; // exterior | corridor | counter
    this.particles = [];
    this.rafId = null;
    this.reducedMotion = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.init();
  }

  AmbientCanvas.prototype.init = function () {
    if (!this.canvas || !this.ctx) return;
    var self = this;
    this.resize();
    this.seedParticles();

    root.addEventListener('resize', function () {
      self.resize();
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) self.stop();
        else if (!self.reducedMotion) self.start();
      });
    }
    if (!this.reducedMotion) {
      this.start();
    }
  };

  AmbientCanvas.prototype.resize = function () {
    if (!this.canvas) return;
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth || root.innerWidth || 1280;
    this.height = this.canvas.clientHeight || root.innerHeight || 720;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  AmbientCanvas.prototype.setMode = function (mode) {
    this.mode = mode || 'exterior';
    this.seedParticles();
  };

  AmbientCanvas.prototype.seedParticles = function () {
    var count = this.mode === 'exterior' ? 38 : 28;
    this.particles = [];
    for (var i = 0; i < count; i++) {
      var isSeaGlint = this.mode === 'exterior' && i < 16;
      this.particles.push({
        kind: isSeaGlint ? 'glint' : 'mote',
        x: Math.random() * (this.width || 1280),
        y: isSeaGlint
          ? (this.height || 720) * (0.55 + Math.random() * 0.35)
          : Math.random() * (this.height || 720),
        r: isSeaGlint ? (8 + Math.random() * 18) : (1.1 + Math.random() * 2.1),
        vx: isSeaGlint ? (Math.random() - 0.5) * 0.16 : (Math.random() - 0.5) * 0.18,
        vy: isSeaGlint ? 0 : (-0.08 - Math.random() * 0.18),
        phase: Math.random() * Math.PI * 2,
        speed: 0.012 + Math.random() * 0.02
      });
    }
  };

  AmbientCanvas.prototype.start = function () {
    if (this.rafId || !this.ctx) return;
    var self = this;
    function tick() {
      self.drawFrame();
      self.rafId = root.requestAnimationFrame(tick);
    }
    this.rafId = root.requestAnimationFrame(tick);
  };

  AmbientCanvas.prototype.stop = function () {
    if (this.rafId) {
      root.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  };

  AmbientCanvas.prototype.drawFrame = function () {
    if (!this.ctx) return;
    var ctx = this.ctx;
    var w = this.width;
    var h = this.height;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.phase += p.speed;

      if (p.y < -10) p.y = h + 10;
      if (p.x < -25) p.x = w + 25;
      if (p.x > w + 25) p.x = -25;

      var pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));
      if (p.kind === 'glint') {
        if (p.x > w * 0.56) continue; // 只在左侧海面区域闪烁
        ctx.fillStyle = 'rgba(164, 210, 255, ' + (0.09 * pulse).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        var rgb = this.mode === 'exterior' ? '255, 214, 152' : '248, 198, 128';
        var alpha = (this.mode === 'exterior' ? 0.32 : 0.42) * pulse;
        ctx.fillStyle = 'rgba(' + rgb + ', ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  /* ------------------------------------------------------------------------
     3. 动态矢量特调酒杯 & 磨砂试饮盅 SVG
     ------------------------------------------------------------------------ */
  var GlassSVG = {
    renderCocktailSVG: function (drink, fillPct) {
      var color = (drink && drink.liquidColor) || '#d98a3c';
      var garnish = (drink && drink.garnish) || 'orange';
      var pct = typeof fillPct === 'number' ? fillPct : 66;
      var topY = Math.round(118 - (pct / 100) * 62);

      var garnishMarkup = '';
      if (garnish === 'orange') {
        garnishMarkup =
          '<circle cx="94" cy="48" r="14" fill="#f39c42" opacity="0.92"/>' +
          '<circle cx="94" cy="48" r="10.5" fill="#ffd18c" opacity="0.88"/>' +
          '<path d="M94 37 L94 59 M83 48 L105 48 M86 40 L102 56 M86 56 L102 40" stroke="#e67e22" stroke-width="1.3" opacity="0.75"/>';
      } else if (garnish === 'lime') {
        garnishMarkup =
          '<circle cx="95" cy="49" r="13" fill="#4aa876" opacity="0.92"/>' +
          '<circle cx="95" cy="49" r="9.5" fill="#b4f0c8" opacity="0.9"/>' +
          '<path d="M95 39 L95 59 M85 49 L105 49" stroke="#3c9163" stroke-width="1.2" opacity="0.75"/>';
      } else if (garnish === 'ice') {
        garnishMarkup =
          '<rect x="48" y="' + (topY + 8) + '" width="18" height="18" rx="4" transform="rotate(14 57 ' + (topY + 17) + ')" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.55)" stroke-width="1"/>' +
          '<rect x="66" y="' + (topY + 15) + '" width="15" height="15" rx="3" transform="rotate(-18 73 ' + (topY + 22) + ')" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.48)" stroke-width="1"/>';
      } else {
        garnishMarkup =
          '<path d="M68 ' + (topY + 18) + ' L71 ' + (topY + 25) + ' L78 ' + (topY + 26) + ' L73 ' + (topY + 31) + ' L74 ' + (topY + 38) + ' L68 ' + (topY + 34) + ' L62 ' + (topY + 38) + ' L63 ' + (topY + 31) + ' L58 ' + (topY + 26) + ' L65 ' + (topY + 25) + ' Z" fill="rgba(255,244,214,0.72)"/>';
      }

      var uid = 'g_' + Math.random().toString(36).slice(2, 7);
      return (
        '<svg class="cocktail-svg" viewBox="0 0 136 150" aria-hidden="true">' +
          '<defs>' +
            '<clipPath id="' + uid + '_clip"><path d="M36 42 L100 42 L92 118 Q91 128 68 128 Q45 128 44 118 Z"/></clipPath>' +
            '<linearGradient id="' + uid + '_liq" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.88"/>' +
              '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.98"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<ellipse cx="68" cy="134" rx="34" ry="7" fill="rgba(0,0,0,0.42)"/>' +
          garnishMarkup +
          '<g clip-path="url(#' + uid + '_clip)">' +
            '<path class="cocktail-wave" d="M26 ' + topY + ' Q48 ' + (topY - 5) + ' 68 ' + topY + ' T110 ' + topY + ' L110 134 L26 134 Z" fill="url(#' + uid + '_liq)"/>' +
            '<circle class="cocktail-bubble b1" cx="54" cy="' + (topY + 28) + '" r="2" fill="rgba(255,255,255,0.55)"/>' +
            '<circle class="cocktail-bubble b2" cx="76" cy="' + (topY + 38) + '" r="1.5" fill="rgba(255,255,255,0.45)"/>' +
            '<circle class="cocktail-bubble b3" cx="64" cy="' + (topY + 46) + '" r="1.8" fill="rgba(255,255,255,0.5)"/>' +
          '</g>' +
          '<path d="M36 42 L100 42 L92 118 Q91 128 68 128 Q45 128 44 118 Z" fill="rgba(255,255,255,0.06)" stroke="rgba(255,244,228,0.52)" stroke-width="2"/>' +
          '<path d="M44 50 L49 114" stroke="rgba(255,255,255,0.28)" stroke-width="2.4" stroke-linecap="round"/>' +
          '<ellipse cx="68" cy="42" rx="32" ry="5.5" fill="rgba(255,255,255,0.07)" stroke="rgba(255,244,228,0.62)" stroke-width="1.6"/>' +
        '</svg>'
      );
    },

    renderPorcelainCupSVG: function (cupView) {
      var open = cupView && cupView.inspected;
      var liqColor = (cupView && cupView.color) || '#8da2be';
      var lidClass = open ? 'porcelain-lid is-open' : 'porcelain-lid';
      var aura = (cupView && (cupView.xiSpiked || cupView.guestSpiked))
        ? '<ellipse cx="60" cy="96" rx="38" ry="10" fill="rgba(232,169,91,0.24)"/>'
        : '<ellipse cx="60" cy="96" rx="34" ry="8" fill="rgba(0,0,0,0.45)"/>';

      return (
        '<svg class="porcelain-svg" viewBox="0 0 120 112" aria-hidden="true">' +
          aura +
          // 盅身内部酒液（揭开或查验后透出颜色）
          '<ellipse cx="60" cy="46" rx="28" ry="8" fill="' + (open ? liqColor : '#1c2331') + '" opacity="' + (open ? '0.92' : '0.85') + '"/>' +
          // 磨砂瓷盅杯体
          '<path d="M30 46 L90 46 L82 88 Q80 96 60 96 Q40 96 38 88 Z" fill="rgba(232, 224, 212, 0.16)" stroke="rgba(245, 232, 214, 0.56)" stroke-width="1.8"/>' +
          '<path d="M38 54 L43 84" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-linecap="round"/>' +
          '<ellipse cx="60" cy="46" rx="30" ry="8.5" fill="none" stroke="rgba(255, 244, 228, 0.64)" stroke-width="1.6"/>' +
          // 盖子（盖上时严实遮住酒液，揭开时优雅升起虚化）
          '<g class="' + lidClass + '">' +
            '<ellipse cx="60" cy="44" rx="31" ry="9" fill="#2a303f" stroke="rgba(232, 169, 91, 0.6)" stroke-width="1.6"/>' +
            '<path d="M31 43 Q60 22 89 43 Z" fill="#323a4c" stroke="rgba(245, 232, 214, 0.45)" stroke-width="1.3"/>' +
            '<circle cx="60" cy="27" r="4.5" fill="#e8a95b" stroke="#fff3dc" stroke-width="1"/>' +
          '</g>' +
        '</svg>'
      );
    }
  };

  /* ------------------------------------------------------------------------
     4. 60fps 圆弧交错洗杯 / 移杯动画器
     ------------------------------------------------------------------------ */
  var CupAnimator = {
    animateSwap: function (elA, elB, durationMs) {
      if (!elA || !elB || typeof elA.animate !== 'function') {
        return Promise.resolve();
      }
      var dur = durationMs || 440;
      var rectA = elA.getBoundingClientRect();
      var rectB = elB.getBoundingClientRect();
      var dx = rectB.left - rectA.left;
      var dy = rectB.top - rectA.top;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return Promise.resolve();

      var arc = 26;
      var animA = elA.animate([
        { transform: 'translate(0px, 0px) scale(1)' },
        { transform: 'translate(' + (dx * 0.5) + 'px, ' + (dy * 0.5 - arc) + 'px) scale(1.05)' },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(1)' }
      ], { duration: dur, easing: 'cubic-bezier(0.42, 0, 0.22, 1)' });

      var animB = elB.animate([
        { transform: 'translate(0px, 0px) scale(1)' },
        { transform: 'translate(' + (-dx * 0.5) + 'px, ' + (-dy * 0.5 + arc) + 'px) scale(0.96)' },
        { transform: 'translate(' + (-dx) + 'px, ' + (-dy) + 'px) scale(1)' }
      ], { duration: dur, easing: 'cubic-bezier(0.42, 0, 0.22, 1)' });

      return Promise.all([animA.finished, animB.finished]).catch(function () {});
    }
  };

  root.MidnightFX = {
    SoundStage: SoundStage,
    AmbientCanvas: AmbientCanvas,
    GlassSVG: GlassSVG,
    CupAnimator: CupAnimator
  };
})(typeof window !== 'undefined' ? window : globalThis);
