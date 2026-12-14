/* ==========================================================================
   《零时海吧》v4.0 会动的吉祥物双宠引擎（Claude & Gemini）
   - 实时离屏高精像素画布，直接作为 3D 吧台立牌纹理 + 牌桌迷你应援挂件
   - Claude：棕橘像素方块 + 悬浮旋转银灰菱形（呼吸、小跳、吃方糖、打瞌睡、牌桌流汗）
   - Gemini：紫色像素小猫（眨眼、抖耳、摇尾、自主在吧台踱步巡逻、呼噜冒爱心、偷瞄加料）
   ========================================================================== */
(function (root) {
  'use strict';

  function MascotStage() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 320;
    this.canvas.height = 180;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.time = 0;
    this.idleTimer = 0;
    this.particles = [];
    this.context = {
      nearPlayer: false,
      inDuel: false,
      guestTipsy: 0
    };

    this.claude = {
      x: 84,
      baseY: 138,
      state: 'idle', // idle | happy | sugar | nervous | sleepy | curious
      stateTimer: 0,
      blinkTimer: 2.2,
      blinking: false,
      hopPhase: 0
    };

    this.gemini = {
      x: 224,
      targetX: 224,
      minX: 178,
      maxX: 266,
      facing: -1, // -1 left, 1 right
      baseY: 140,
      state: 'idle', // idle | walk | happy | sugar | alert | cheer
      stateTimer: 0,
      patrolCooldown: 4.5,
      blinkTimer: 3.1,
      blinking: false,
      walkPhase: 0,
      earTwitch: 0
    };

    this.draw();
  }

  MascotStage.prototype.setContext = function (ctxObj) {
    if (!ctxObj) return;
    if (typeof ctxObj.nearPlayer === 'boolean') {
      if (ctxObj.nearPlayer && !this.context.nearPlayer) {
        this.idleTimer = 0;
        if (this.claude.state === 'sleepy') this.claude.state = 'curious';
        if (this.claude.state === 'idle') {
          this.claude.state = 'curious';
          this.claude.stateTimer = 1.8;
          this.spawnParticle(this.claude.x, 42, '?', '#ffdca8');
        }
      }
      this.context.nearPlayer = ctxObj.nearPlayer;
    }
    if (typeof ctxObj.inDuel === 'boolean') this.context.inDuel = ctxObj.inDuel;
    if (typeof ctxObj.guestTipsy === 'number') this.context.guestTipsy = ctxObj.guestTipsy;
  };

  MascotStage.prototype.trigger = function (who, newState, durationSec) {
    var dur = durationSec || 2.4;
    this.idleTimer = 0;

    if (who === 'claude' || who === 'both') {
      this.claude.state = newState;
      this.claude.stateTimer = dur;
      this.claude.hopPhase = 0;
      if (newState === 'happy') {
        this.spawnParticle(this.claude.x - 10, 46, '♥', '#ff9db0');
        this.spawnParticle(this.claude.x + 14, 52, '♪', '#ffd494');
      } else if (newState === 'sugar') {
        this.spawnParticle(this.claude.x, 54, '✦', '#ffffff');
        this.spawnParticle(this.claude.x + 14, 44, '♥', '#ffd494');
      } else if (newState === 'nervous') {
        this.spawnParticle(this.claude.x + 24, 72, '💧', '#8fd8ff');
      }
    }

    if (who === 'gemini' || who === 'both') {
      this.gemini.state = newState === 'nervous' ? 'alert' : newState;
      this.gemini.stateTimer = dur;
      if (newState === 'happy' || newState === 'cheer') {
        this.spawnParticle(this.gemini.x, 52, '♥', '#d9a7ff');
        this.spawnParticle(this.gemini.x + 16, 46, '✦', '#fff0c4');
      } else if (newState === 'sugar') {
        this.spawnParticle(this.gemini.x - 10, 56, '✦', '#ffffff');
        this.spawnParticle(this.gemini.x + 12, 48, '♥', '#d9a7ff');
      } else if (newState === 'alert' || newState === 'nervous') {
        this.spawnParticle(this.gemini.x, 48, '!', '#ff92a5');
      }
    }
  };

  MascotStage.prototype.hitTest = function (uNorm) {
    return uNorm < 0.48 ? 'claude' : 'gemini';
  };

  MascotStage.prototype.spawnParticle = function (x, y, symbol, color) {
    this.particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 14,
      vy: -20 - Math.random() * 12,
      life: 1.35,
      maxLife: 1.35,
      symbol: symbol,
      color: color
    });
  };

  MascotStage.prototype.update = function (dt) {
    var step = Math.min(0.05, dt || 0.016);
    this.time += step;
    this.idleTimer += step;

    // --- Claude state machine ---
    var c = this.claude;
    if (c.stateTimer > 0) {
      c.stateTimer -= step;
      c.hopPhase += step * 8.5;
      if (c.stateTimer <= 0) {
        c.state = 'idle';
      }
    } else if (this.context.inDuel && this.context.guestTipsy >= 65) {
      c.state = 'nervous';
    } else if (!this.context.inDuel && this.idleTimer > 18 && c.state === 'idle') {
      c.state = 'sleepy';
    }

    if (c.state === 'sleepy' && Math.random() < step * 0.7) {
      this.spawnParticle(c.x + 18, 62, 'z', '#9eb8e8');
    }

    c.blinkTimer -= step;
    if (c.blinkTimer <= 0) {
      c.blinking = !c.blinking;
      c.blinkTimer = c.blinking ? 0.13 : (2.4 + Math.random() * 2.8);
    }

    // --- Gemini state machine (with adorable counter patrol!) ---
    var g = this.gemini;
    if (g.stateTimer > 0) {
      g.stateTimer -= step;
      if (g.stateTimer <= 0) {
        g.state = 'idle';
      }
    } else {
      g.patrolCooldown -= step;
      if (g.state === 'idle' && g.patrolCooldown <= 0) {
        g.targetX = g.minX + Math.random() * (g.maxX - g.minX);
        if (Math.abs(g.targetX - g.x) > 10) {
          g.state = 'walk';
          g.facing = g.targetX > g.x ? 1 : -1;
        }
        g.patrolCooldown = 4.2 + Math.random() * 4.5;
      } else if (g.state === 'walk') {
        var dx = g.targetX - g.x;
        var speed = 26;
        if (Math.abs(dx) <= speed * step) {
          g.x = g.targetX;
          g.state = 'idle';
          g.facing = -1; // Face back slightly toward Claude / center
        } else {
          g.x += Math.sign(dx) * speed * step;
          g.walkPhase += step * 11;
        }
      }
    }

    g.blinkTimer -= step;
    if (g.blinkTimer <= 0) {
      g.blinking = !g.blinking;
      g.blinkTimer = g.blinking ? 0.14 : (2.6 + Math.random() * 3.1);
    }
    if (Math.random() < step * 0.45) {
      g.earTwitch = 0.22;
    }
    if (g.earTwitch > 0) g.earTwitch = Math.max(0, g.earTwitch - step);

    // --- Floating pixel particles ---
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.life -= step;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    this.draw();
  };

  MascotStage.prototype.draw = function () {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawClaude(ctx);
    this.drawGemini(ctx);
    this.drawParticles(ctx);
  };

  MascotStage.prototype.drawClaude = function (ctx) {
    var c = this.claude;
    var t = this.time;
    var px = 4; // 1 pixel unit = 4x4 canvas px

    var jumpY = 0;
    var scaleX = 1;
    var scaleY = 1;
    var shakeX = 0;

    if (c.state === 'happy' || c.state === 'sugar') {
      var bounce = Math.abs(Math.sin(c.hopPhase));
      jumpY = -bounce * 18;
      scaleX = 1 - bounce * 0.08;
      scaleY = 1 + bounce * 0.1;
      if (c.state === 'sugar') shakeX = Math.sin(t * 22) * 2.5;
    } else if (c.state === 'nervous') {
      shakeX = Math.sin(t * 34) * 2.2;
      scaleY = 0.96 + Math.sin(t * 14) * 0.03;
    } else if (c.state === 'sleepy') {
      scaleY = 0.92 + Math.sin(t * 1.8) * 0.03;
      scaleX = 1.06 - Math.sin(t * 1.8) * 0.02;
    } else {
      var breathe = Math.sin(t * 3.1);
      scaleY = 1 + breathe * 0.035;
      scaleX = 1 - breathe * 0.025;
    }

    // Soft shadow on counter
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.baseY + 12, 28 * (1 + jumpY * 0.01), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(Math.round(c.x + shakeX), Math.round(c.baseY + jumpY));
    ctx.scale(scaleX, scaleY);

    // Floating silver diamond above head
    var diaY = -56 + Math.sin(t * 3.6) * 5;
    var diaGlow = (c.state === 'happy' || c.state === 'sugar');
    var diaW = Math.round(3 + Math.abs(Math.cos(t * (diaGlow ? 5.5 : 1.6))) * 2);

    if (diaGlow) {
      ctx.fillStyle = 'rgba(255, 224, 150, 0.34)';
      ctx.beginPath();
      ctx.arc(0, diaY, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp pixel diamond
    ctx.fillStyle = diaGlow ? '#fff4d2' : '#e2e8f2';
    ctx.fillRect(-px, diaY - 3 * px, px * 2, px);
    ctx.fillStyle = diaGlow ? '#f5cb78' : '#b2bdce';
    ctx.fillRect(-diaW * px * 0.5, diaY - 2 * px, diaW * px, px);
    ctx.fillStyle = diaGlow ? '#e8a95b' : '#8d99ad';
    ctx.fillRect(-(diaW + 1) * px * 0.5, diaY - px, (diaW + 1) * px, px);
    ctx.fillStyle = diaGlow ? '#c98038' : '#6c778c';
    ctx.fillRect(-diaW * px * 0.5, diaY, diaW * px, px);
    ctx.fillRect(-px, diaY + px, px * 2, px);

    // Legs (animated tiny wiggle on jump)
    var legOff = (c.state === 'happy' || c.state === 'sugar') ? Math.sin(c.hopPhase * 2) * 3 : 0;
    ctx.fillStyle = '#9c522e';
    ctx.fillRect(-4 * px, 0 + legOff, 2 * px, 3 * px);
    ctx.fillRect(2 * px, 0 - legOff, 2 * px, 3 * px);

    // Side nub arms
    var armY = (c.state === 'happy' || c.state === 'sugar') ? -7 * px : -4 * px;
    ctx.fillStyle = '#c97549';
    ctx.fillRect(-7 * px, armY, 2 * px, 2.5 * px);
    ctx.fillRect(5 * px, armY, 2 * px, 2.5 * px);

    // Main terracotta block body
    ctx.fillStyle = '#d9875b';
    ctx.fillRect(-5 * px, -9 * px, 10 * px, 9 * px);
    // Top warm highlight rim
    ctx.fillStyle = '#f0a87e';
    ctx.fillRect(-5 * px, -9 * px, 10 * px, 2 * px);
    // Bottom subtle shading
    ctx.fillStyle = '#be6d44';
    ctx.fillRect(-5 * px, -1.5 * px, 10 * px, 1.5 * px);

    // Eyes
    ctx.fillStyle = '#241a15';
    if (c.state === 'happy' || c.state === 'sugar') {
      // Cute ^ ^ eyes
      ctx.fillRect(-3.5 * px, -5.5 * px, px, px);
      ctx.fillRect(-2.5 * px, -6.5 * px, px, px);
      ctx.fillRect(-1.5 * px, -5.5 * px, px, px);
      ctx.fillRect(1.5 * px, -5.5 * px, px, px);
      ctx.fillRect(2.5 * px, -6.5 * px, px, px);
      ctx.fillRect(3.5 * px, -5.5 * px, px, px);
      // Rosy pixel cheeks
      ctx.fillStyle = '#ff9ba8';
      ctx.fillRect(-4.5 * px, -4 * px, 1.5 * px, px);
      ctx.fillRect(3 * px, -4 * px, 1.5 * px, px);
    } else if (c.state === 'sleepy' || c.blinking) {
      ctx.fillRect(-3.5 * px, -5 * px, 2 * px, px);
      ctx.fillRect(1.5 * px, -5 * px, 2 * px, px);
    } else {
      ctx.fillRect(-3.2 * px, -6.5 * px, 1.6 * px, 2.6 * px);
      ctx.fillRect(1.6 * px, -6.5 * px, 1.6 * px, 2.6 * px);
      // Tiny eye shine
      ctx.fillStyle = '#fff5e8';
      ctx.fillRect(-3.2 * px, -6.5 * px, 0.7 * px, 0.8 * px);
      ctx.fillRect(1.6 * px, -6.5 * px, 0.7 * px, 0.8 * px);
    }

    // Sugar cube held in mouth when fed!
    if (c.state === 'sugar') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.2 * px, -3.5 * px, 2.4 * px, 2.2 * px);
      ctx.fillStyle = '#dfd6c8';
      ctx.fillRect(-1.2 * px, -1.8 * px, 2.4 * px, 0.6 * px);
    }

    ctx.restore();
  };

  MascotStage.prototype.drawGemini = function (ctx) {
    var g = this.gemini;
    var t = this.time;
    var px = 4;

    var jumpY = 0;
    var scaleX = 1;
    var scaleY = 1;
    var purrX = 0;

    if (g.state === 'walk') {
      jumpY = -Math.abs(Math.sin(g.walkPhase)) * 5;
    } else if (g.state === 'happy' || g.state === 'sugar') {
      purrX = Math.sin(t * 28) * 1.4;
      scaleX = 1.07;
      scaleY = 0.93 + Math.sin(t * 9) * 0.03;
    } else if (g.state === 'cheer' || g.state === 'alert') {
      jumpY = -Math.abs(Math.sin(t * 10)) * 12;
      scaleY = 1.06;
    } else {
      var breathe = Math.sin(t * 2.7 + 1.2);
      scaleY = 1 + breathe * 0.03;
      scaleX = 1 - breathe * 0.02;
    }

    // Soft shadow on counter
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(g.x, g.baseY + 10, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(Math.round(g.x + purrX), Math.round(g.baseY + jumpY));
    ctx.scale(g.facing * scaleX, scaleY);

    // Animated curling purple tail (behind body)
    var tailWag = Math.sin(t * (g.state === 'happy' ? 9 : 3.4)) * 0.25;
    ctx.save();
    ctx.translate(-5.5 * px, -3 * px);
    ctx.rotate(tailWag);
    ctx.fillStyle = '#9269c7';
    ctx.fillRect(-2.5 * px, -1 * px, 3 * px, 1.6 * px);
    ctx.fillStyle = '#bd96ec';
    ctx.fillRect(-3.5 * px, -5 * px, 1.8 * px, 4.5 * px);
    ctx.fillRect(-2.5 * px, -6 * px, 1.6 * px, 1.5 * px);
    ctx.restore();

    // Paws (walk cycle!)
    var p1 = g.state === 'walk' ? Math.sin(g.walkPhase) * 3 : 0;
    var p2 = g.state === 'walk' ? -Math.sin(g.walkPhase) * 3 : 0;
    ctx.fillStyle = '#7c57ad';
    ctx.fillRect(-4 * px + p1, -0.5 * px, 2 * px, 2.8 * px);
    ctx.fillRect(2 * px + p2, -0.5 * px, 2 * px, 2.8 * px);

    // Main cat body
    ctx.fillStyle = '#a982da';
    ctx.fillRect(-5.5 * px, -8.5 * px, 11 * px, 8.2 * px);
    // Top soft lavender rim
    ctx.fillStyle = '#c4a2f0';
    ctx.fillRect(-5.5 * px, -8.5 * px, 11 * px, 2 * px);
    // Belly tint
    ctx.fillStyle = '#d8bff7';
    ctx.fillRect(-2.5 * px, -3.2 * px, 5 * px, 2.6 * px);

    // Pointy cat ears (with occasional cute twitch!)
    var twitchL = g.earTwitch > 0 ? 1.5 : 0;
    ctx.fillStyle = '#9a72cc';
    ctx.fillRect(-5.5 * px, -11.5 * px + twitchL, 2.5 * px, 3.2 * px);
    ctx.fillRect(3 * px, -11.5 * px, 2.5 * px, 3.2 * px);
    // Pinkish inner ears
    ctx.fillStyle = '#ebb6de';
    ctx.fillRect(-4.8 * px, -10.5 * px + twitchL, 1.2 * px, 1.8 * px);
    ctx.fillRect(3.6 * px, -10.5 * px, 1.2 * px, 1.8 * px);

    // Cat face
    ctx.fillStyle = '#231830';
    if (g.state === 'happy' || g.state === 'sugar') {
      // Purring happy ^ ^ eyes
      ctx.fillRect(-3.6 * px, -5.4 * px, px, px);
      ctx.fillRect(-2.6 * px, -6.2 * px, px, px);
      ctx.fillRect(-1.6 * px, -5.4 * px, px, px);
      ctx.fillRect(1.6 * px, -5.4 * px, px, px);
      ctx.fillRect(2.6 * px, -6.2 * px, px, px);
      ctx.fillRect(3.6 * px, -5.4 * px, px, px);
      ctx.fillStyle = '#f7a5c8';
      ctx.fillRect(-4.6 * px, -4 * px, 1.4 * px, px);
      ctx.fillRect(3.2 * px, -4 * px, 1.4 * px, px);
    } else if (g.blinking) {
      ctx.fillRect(-3.6 * px, -5.2 * px, 2 * px, px);
      ctx.fillRect(1.6 * px, -5.2 * px, 2 * px, px);
    } else {
      ctx.fillRect(-3.4 * px, -6.4 * px, 1.6 * px, 2.4 * px);
      ctx.fillRect(1.8 * px, -6.4 * px, 1.6 * px, 2.4 * px);
      // Sparkling cat eyes
      ctx.fillStyle = '#fff5ff';
      ctx.fillRect(-3.2 * px, -6.2 * px, 0.7 * px, 0.8 * px);
      ctx.fillRect(2.0 * px, -6.2 * px, 0.7 * px, 0.8 * px);
    }

    // Tiny pink nose + :3 mouth
    ctx.fillStyle = '#f5a6c7';
    ctx.fillRect(-0.5 * px, -4.4 * px, 1.1 * px, 0.8 * px);

    // Sugar cube beside paw when fed!
    if (g.state === 'sugar') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6 * px, -2.2 * px, 2.2 * px, 2.2 * px);
    }

    ctx.restore();
  };

  MascotStage.prototype.drawParticles = function (ctx) {
    ctx.font = 'bold 16px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillText(p.symbol, Math.round(p.x), Math.round(p.y));
    }
    ctx.globalAlpha = 1;
  };

  root.MidnightMascots = {
    MascotStage: MascotStage
  };
})(typeof window !== 'undefined' ? window : globalThis);
