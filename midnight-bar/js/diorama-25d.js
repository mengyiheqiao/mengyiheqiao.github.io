/* ==========================================================================
   《零时海吧》v4.1 — 正统《弹丸论破》2.5D 立体景深分层剧场引擎
   - 彻底零黑边：全屏锁定 16:9 过扫描舞台（max(124vw, 114vh*16/9)），全分辨率零裁切偏移
   - 真分层视差：背景层(0.85x) / 光影层(0.95x) / 汐纸板立牌(1.06x) / 真实雕花前景吧台(1.18x)
   - 自由漫步：WASD / 方向键 / 虚拟摇杆实现平滑左右漫游 + 前后推拉变焦(W走近/S退远)
   - 室内四区联动：到达画面左右边缘或点击弹丸斜切方向箭头，丝滑切入相邻机位
   ========================================================================== */
(function (root) {
  'use strict';

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function Diorama25D(options) {
    this.stageEl = options.stageEl;
    this.viewportEl = options.viewportEl;
    this.appEl = options.appEl;
    this.onFootstep = options.onFootstep || function () {};
    this.onEdgeSwitch = options.onEdgeSwitch || function () {};
    this.onCameraMove = options.onCameraMove || function () {};

    this.mode = 'explore'; // explore | duel
    this.room = 'exterior';

    // Normalized panX (-1..1), panY (-1..1), dolly zoom (0..1 => scale 1.00..1.22)
    this.targetX = 0;
    this.targetY = 0;
    this.curX = 0;
    this.curY = 0;
    this.targetZoom = 0;
    this.curZoom = 0;
    this.mouseX = 0;
    this.mouseY = 0;

    this.keys = {};
    this.joy = { x: 0, y: 0 };
    this.dragging = false;
    this.lastTouch = { x: 0, y: 0 };

    this.edgeHoldLeft = 0;
    this.edgeHoldRight = 0;
    this.edgeCooldown = 0;
    this.bobPhase = 0;
    this.rafId = null;
    this.lastTime = performance.now();

    this.bindInputs();
    this.start();
  }

  Diorama25D.prototype.setRoom = function (roomName, entryBiasX) {
    this.room = roomName;
    this.targetX = clamp(typeof entryBiasX === 'number' ? entryBiasX : 0, -0.75, 0.75);
    this.targetY = 0;
    this.targetZoom = 0;
    this.curX = this.targetX;
    this.curY = 0;
    this.curZoom = 0;
    this.edgeHoldLeft = 0;
    this.edgeHoldRight = 0;
    this.edgeCooldown = 0.65;
  };

  Diorama25D.prototype.setMode = function (mode) {
    this.mode = mode;
    if (mode === 'duel') {
      this.targetX = 0;
      this.targetY = 0.08;
      this.targetZoom = 0.35;
    } else {
      this.targetZoom = 0;
    }
  };

  Diorama25D.prototype.focusPoint = function (xPct, yPct, zoomLevel) {
    this.targetX = clamp((xPct / 100 - 0.5) * 1.85, -0.95, 0.95);
    this.targetY = clamp((yPct / 100 - 0.5) * 1.4, -0.8, 0.8);
    this.targetZoom = clamp(typeof zoomLevel === 'number' ? zoomLevel : 0.45, 0, 1);
  };

  Diorama25D.prototype.resetZoom = function () {
    if (this.mode === 'explore') {
      this.targetZoom = 0;
      this.targetY = 0;
    }
  };

  Diorama25D.prototype.setJoystick = function (jx, jy) {
    this.joy.x = clamp(jx || 0, -1, 1);
    this.joy.y = clamp(jy || 0, -1, 1);
  };

  Diorama25D.prototype.bindInputs = function () {
    var self = this;

    document.addEventListener('keydown', function (e) {
      self.keys[e.code] = true;
    });
    document.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });

    document.addEventListener('pointermove', function (e) {
      var w = Math.max(1, window.innerWidth);
      var h = Math.max(1, window.innerHeight);
      self.mouseX = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      self.mouseY = clamp((e.clientY / h - 0.5) * 2, -1, 1);

      if (self.dragging && self.mode === 'explore') {
        var dx = (e.clientX - self.lastTouch.x) / w;
        var dy = (e.clientY - self.lastTouch.y) / h;
        self.lastTouch.x = e.clientX;
        self.lastTouch.y = e.clientY;
        self.targetX = clamp(self.targetX - dx * 2.1, -1, 1);
        self.targetY = clamp(self.targetY - dy * 1.4, -1, 1);
      }
    });

    if (this.viewportEl) {
      this.viewportEl.addEventListener('pointerdown', function (e) {
        if (self.mode !== 'explore') return;
        if (e.target && e.target.closest('button, a, .vn-layer, .mobile-joystick')) return;
        if (e.pointerType !== 'mouse') {
          self.dragging = true;
          self.lastTouch.x = e.clientX;
          self.lastTouch.y = e.clientY;
        }
      });
      window.addEventListener('pointerup', function () {
        self.dragging = false;
      });
      this.viewportEl.addEventListener('wheel', function (e) {
        if (self.mode !== 'explore') return;
        self.targetZoom = clamp(self.targetZoom - Math.sign(e.deltaY) * 0.14, 0, 1);
      }, { passive: true });
    }
  };

  Diorama25D.prototype.start = function () {
    var self = this;
    function loop(now) {
      self.rafId = requestAnimationFrame(loop);
      var dt = Math.min(0.05, Math.max(0.001, (now - self.lastTime) / 1000));
      self.lastTime = now;
      self.update(dt);
    }
    this.rafId = requestAnimationFrame(loop);
  };

  Diorama25D.prototype.update = function (dt) {
    if (this.edgeCooldown > 0) this.edgeCooldown = Math.max(0, this.edgeCooldown - dt);

    var moveX = 0;
    var moveZ = 0;
    if (this.mode === 'explore') {
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ -= 1;

      moveX += this.joy.x;
      moveZ -= this.joy.y;
    }

    var moving = Math.abs(moveX) > 0.08 || Math.abs(moveZ) > 0.08;
    if (moving && this.mode === 'explore') {
      this.targetX = clamp(this.targetX + moveX * 1.15 * dt, -1, 1);
      this.targetZoom = clamp(this.targetZoom + moveZ * 0.72 * dt, 0, 1);
      this.bobPhase += dt * 8.6;
      this.onFootstep(this.room !== 'exterior');

      // 走到左右边缘继续推 0.42s 自动平滑跨入酒馆相邻区域！
      if (this.edgeCooldown <= 0) {
        if (moveX < -0.35 && this.targetX <= -0.96) {
          this.edgeHoldLeft += dt;
          if (this.edgeHoldLeft > 0.42) {
            this.edgeHoldLeft = 0;
            this.edgeCooldown = 0.9;
            this.onEdgeSwitch('left');
          }
        } else {
          this.edgeHoldLeft = 0;
        }

        if (moveX > 0.35 && this.targetX >= 0.96) {
          this.edgeHoldRight += dt;
          if (this.edgeHoldRight > 0.42) {
            this.edgeHoldRight = 0;
            this.edgeCooldown = 0.9;
            this.onEdgeSwitch('right');
          }
        } else {
          this.edgeHoldRight = 0;
        }
      }
    } else {
      this.edgeHoldLeft = 0;
      this.edgeHoldRight = 0;
    }

    // Blend explicit walk position + subtle live mouse parallax
    var mouseBlend = this.mode === 'duel' ? 0.12 : 0.24;
    var goalX = clamp(this.targetX + this.mouseX * mouseBlend, -1, 1);
    var goalY = clamp(this.targetY + this.mouseY * (mouseBlend * 0.85), -1, 1);

    var smooth = 1 - Math.exp(-8.5 * dt);
    this.curX += (goalX - this.curX) * smooth;
    this.curY += (goalY - this.curY) * smooth;
    this.curZoom += (this.targetZoom - this.curZoom) * smooth;

    // Calculate EXACT safe pixel pan bounds so ZERO black void can EVER appear on any aspect ratio!
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var scale = 1 + this.curZoom * 0.22;
    var stageW = Math.max(vw * 1.24, vh * 1.14 * (16 / 9));
    var stageH = stageW * (9 / 16);

    // Keep extra 18px safety margin for 3D perspective tilt + foreground parallax
    var maxPanX = Math.max(0, (stageW * scale - vw) * 0.5 - 24);
    var maxPanY = Math.max(0, (stageH * scale - vh) * 0.5 - 18);

    var bobPx = (moving && this.mode === 'explore') ? Math.sin(this.bobPhase) * 3.2 : 0;
    var panPxX = -this.curX * maxPanX;
    var panPxY = -this.curY * maxPanY + bobPx;

    if (this.appEl) {
      this.appEl.style.setProperty('--pan-x', panPxX.toFixed(1) + 'px');
      this.appEl.style.setProperty('--pan-y', panPxY.toFixed(1) + 'px');
      this.appEl.style.setProperty('--cam-x', this.curX.toFixed(4));
      this.appEl.style.setProperty('--cam-y', this.curY.toFixed(4));
      this.appEl.style.setProperty('--cam-zoom', scale.toFixed(4));
    }

    this.onCameraMove(this.curX, this.curZoom);
  };

  root.MidnightDiorama25D = {
    Diorama25D: Diorama25D
  };
})(typeof window !== 'undefined' ? window : globalThis);
