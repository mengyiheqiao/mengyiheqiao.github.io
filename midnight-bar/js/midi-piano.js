/* ==========================================================================
   《零时海吧》真钢琴 MIDI 采样演奏引擎（零外部依赖）
   直接复用博客《夜潮》(/music/) 的 30 个 Salamander 真钢琴采样与 MIDI 曲库，
   支持门外闷音 / 室内木腔共鸣滤波与 3D 距离音量动态变化。
   ========================================================================== */
(function (root) {
  'use strict';

  var SAMPLE_NOTES = [
    { name: 'A0', midi: 21 },  { name: 'C1', midi: 24 },  { name: 'Ds1', midi: 27 }, { name: 'Fs1', midi: 30 },
    { name: 'A1', midi: 33 },  { name: 'C2', midi: 36 },  { name: 'Ds2', midi: 39 }, { name: 'Fs2', midi: 42 },
    { name: 'A2', midi: 45 },  { name: 'C3', midi: 48 },  { name: 'Ds3', midi: 51 }, { name: 'Fs3', midi: 54 },
    { name: 'A3', midi: 57 },  { name: 'C4', midi: 60 },  { name: 'Ds4', midi: 63 }, { name: 'Fs4', midi: 66 },
    { name: 'A4', midi: 69 },  { name: 'C5', midi: 72 },  { name: 'Ds5', midi: 75 }, { name: 'Fs5', midi: 78 },
    { name: 'A5', midi: 81 },  { name: 'C6', midi: 84 },  { name: 'Ds6', midi: 87 }, { name: 'Fs6', midi: 90 },
    { name: 'A6', midi: 93 },  { name: 'C7', midi: 96 },  { name: 'Ds7', midi: 99 }, { name: 'Fs7', midi: 102 },
    { name: 'A7', midi: 105 }, { name: 'C8', midi: 108 }
  ];

  var TRACK_FILES = {
    'clair-de-lune': '/music/midi/deb_clai.mid',
    'nocturne-op27-2': '/music/midi/chpn_op27_2.mid',
    'raindrop': '/music/midi/chpn-p15.mid',
    'moonlight-1': '/music/midi/mond_1.mid',
    'ashes-of-dreams': '/music/midi/acg/nier_ashes_of_dreams.mid',
    'this-game-animenz': '/music/midi/acg/animenz_this_game.mid'
  };

  /* ------------------------------------------------------------------------
     轻量标准 MIDI 文件（SMF Type 0/1）解析器
     ------------------------------------------------------------------------ */
  function parseMidiBuffer(arrayBuffer) {
    var view = new DataView(arrayBuffer);
    var len = view.byteLength;
    if (len < 14) throw new Error('MIDI too short');

    function readStr(pos, n) {
      var s = '';
      for (var i = 0; i < n; i++) s += String.fromCharCode(view.getUint8(pos + i));
      return s;
    }

    if (readStr(0, 4) !== 'MThd') throw new Error('Invalid MIDI header');
    var headerLen = view.getUint32(4);
    var numTracks = view.getUint16(10);
    var division = view.getUint16(12);
    var ticksPerQuarter = (division & 0x8000) ? 480 : division;

    var pos = 8 + headerLen;
    var tempoEvents = [{ tick: 0, usPerQuarter: 500000 }];
    var rawNotes = [];

    for (var t = 0; t < numTracks && pos + 8 <= len; t++) {
      var chunkId = readStr(pos, 4);
      var chunkLen = view.getUint32(pos + 4);
      pos += 8;
      var trackEnd = Math.min(len, pos + chunkLen);
      if (chunkId !== 'MTrk') {
        pos = trackEnd;
        continue;
      }

      var tick = 0;
      var runningStatus = 0;
      var activeNotes = {};

      while (pos < trackEnd) {
        // Variable-length delta time
        var delta = 0;
        var b = 0;
        do {
          if (pos >= trackEnd) break;
          b = view.getUint8(pos++);
          delta = (delta << 7) | (b & 0x7f);
        } while (b & 0x80);
        tick += delta;

        if (pos >= trackEnd) break;
        var status = view.getUint8(pos);
        if (status < 0x80) {
          status = runningStatus;
        } else {
          pos++;
          if (status < 0xf0) runningStatus = status;
        }

        if (status === 0xff) {
          // Meta event
          if (pos >= trackEnd) break;
          var metaType = view.getUint8(pos++);
          var mLen = 0;
          do {
            if (pos >= trackEnd) break;
            b = view.getUint8(pos++);
            mLen = (mLen << 7) | (b & 0x7f);
          } while (b & 0x80);

          if (metaType === 0x51 && mLen === 3 && pos + 3 <= trackEnd) {
            var us = (view.getUint8(pos) << 16) | (view.getUint8(pos + 1) << 8) | view.getUint8(pos + 2);
            tempoEvents.push({ tick: tick, usPerQuarter: us });
          }
          pos = Math.min(trackEnd, pos + mLen);
        } else if (status === 0xf0 || status === 0xf7) {
          var sLen = 0;
          do {
            if (pos >= trackEnd) break;
            b = view.getUint8(pos++);
            sLen = (sLen << 7) | (b & 0x7f);
          } while (b & 0x80);
          pos = Math.min(trackEnd, pos + sLen);
        } else {
          var cmd = status & 0xf0;
          var ch = status & 0x0f;
          if (cmd === 0x90 || cmd === 0x80) {
            if (pos + 2 > trackEnd) break;
            var note = view.getUint8(pos++);
            var vel = view.getUint8(pos++);
            var key = ch + '_' + note;
            if (cmd === 0x90 && vel > 0) {
              if (activeNotes[key]) {
                activeNotes[key].endTick = tick;
                rawNotes.push(activeNotes[key]);
              }
              activeNotes[key] = { midi: note, vel: vel / 127, startTick: tick, endTick: tick + ticksPerQuarter };
            } else if (activeNotes[key]) {
              activeNotes[key].endTick = Math.max(activeNotes[key].startTick + 1, tick);
              rawNotes.push(activeNotes[key]);
              delete activeNotes[key];
            }
          } else if (cmd === 0xc0 || cmd === 0xd0) {
            pos = Math.min(trackEnd, pos + 1);
          } else {
            pos = Math.min(trackEnd, pos + 2);
          }
        }
      }

      // Close any hanging notes
      var keys = Object.keys(activeNotes);
      for (var k = 0; k < keys.length; k++) {
        rawNotes.push(activeNotes[keys[k]]);
      }
      pos = trackEnd;
    }

    // Build tempo map to convert ticks -> seconds
    tempoEvents.sort(function (a, b) { return a.tick - b.tick; });
    var segments = [];
    var accSec = 0;
    var lastTick = 0;
    var curUs = 500000;
    for (var i = 0; i < tempoEvents.length; i++) {
      var ev = tempoEvents[i];
      if (ev.tick > lastTick) {
        accSec += ((ev.tick - lastTick) / ticksPerQuarter) * (curUs / 1e6);
      }
      curUs = ev.usPerQuarter;
      lastTick = ev.tick;
      segments.push({ tick: lastTick, sec: accSec, secPerTick: (curUs / 1e6) / ticksPerQuarter });
    }
    if (segments.length === 0) {
      segments.push({ tick: 0, sec: 0, secPerTick: 0.5 / ticksPerQuarter });
    }

    function tickToSec(tk) {
      var seg = segments[0];
      for (var s = segments.length - 1; s >= 0; s--) {
        if (tk >= segments[s].tick) {
          seg = segments[s];
          break;
        }
      }
      return seg.sec + (tk - seg.tick) * seg.secPerTick;
    }

    var notes = [];
    var maxEnd = 0;
    for (var n = 0; n < rawNotes.length; n++) {
      var rn = rawNotes[n];
      var st = tickToSec(rn.startTick);
      var et = tickToSec(rn.endTick);
      var dur = Math.max(0.12, Math.min(4.2, et - st));
      if (st + dur > maxEnd) maxEnd = st + dur;
      notes.push({ midi: rn.midi, vel: rn.vel, time: st, dur: dur });
    }

    notes.sort(function (a, b) { return a.time - b.time; });
    // Trim leading silence so music starts promptly
    var leadOffset = notes.length > 0 ? Math.max(0, notes[0].time - 0.15) : 0;
    if (leadOffset > 0.25) {
      for (var m = 0; m < notes.length; m++) notes[m].time -= leadOffset;
      maxEnd = Math.max(1, maxEnd - leadOffset);
    }

    var tempoMap = [];
    for (var s = 0; s < segments.length; s++) {
      tempoMap.push({
        time: Math.max(0, segments[s].sec - leadOffset),
        secPerQuarter: Math.max(0.24, Math.min(1.5, segments[s].secPerTick * ticksPerQuarter))
      });
    }
    if (tempoMap.length === 0) {
      tempoMap.push({ time: 0, secPerQuarter: 0.5 });
    }

    return { notes: notes, duration: maxEnd, tempoMap: tempoMap };
  }

  /* ------------------------------------------------------------------------
     真钢琴采样播放器（按需懒加载 + 五态自适应分层 + Lookahead 精确调度）
     ------------------------------------------------------------------------ */
  function MidiPianoPlayer(ctx, outputNode, options) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.sampleBase = (options && options.sampleBase) || '/music/samples/piano/';
    this.samples = {}; // midi -> AudioBuffer
    this.sampleList = []; // sorted available midi numbers
    this.samplesLoading = false;
    this.samplesReady = false;
    this.failed = false;

    this.midiCache = {}; // trackId -> { notes, duration, tempoMap }
    this.currentTrack = null;
    this.currentParsed = null;
    this.playing = false;
    this.muted = false;
    this.anchorAudioTime = 0;
    this.anchorSongTime = 0;
    this.noteCursor = 0;
    this.schedulerTimer = null;
    this.activeVoices = [];
    this.lastScheduledAudioTime = 0;
    this.onFallback = (options && options.onFallback) || null;

    this.mood = 'chat'; // door | chat | duel | climax | midnight
    this.tempoScale = 1.0;
    this.pitchScale = 1.0;
    this.velScale = 1.0;
    this.detuneCents = 0;
    this.octaveDouble = false;
  }

  MidiPianoPlayer.prototype.getSongPos = function (now) {
    var t = typeof now === 'number' ? now : (this.ctx ? this.ctx.currentTime : 0);
    return this.anchorSongTime + (t - this.anchorAudioTime) * this.tempoScale;
  };

  MidiPianoPlayer.prototype.reanchorTimeline = function (now, newTempoScale) {
    if (Math.abs(newTempoScale - this.tempoScale) < 0.0001) return;
    var anchorAt = Math.max(now, Math.min(now + 0.28, this.lastScheduledAudioTime || now));
    var pos = this.getSongPos(anchorAt);
    this.anchorSongTime = pos;
    this.anchorAudioTime = anchorAt;
    this.tempoScale = newTempoScale;
  };

  MidiPianoPlayer.prototype.setMood = function (mood) {
    var m = mood || 'chat';
    if (this.mood === m) return;
    var cfg = {
      door:     { tempo: 1.00, pitch: 1.00, vel: 0.85, detune: 0, oct: false },
      chat:     { tempo: 1.00, pitch: 1.00, vel: 1.00, detune: 0, oct: false },
      duel:     { tempo: 1.00, pitch: 1.00, vel: 1.00, detune: 0, oct: false },
      climax:   { tempo: 1.04, pitch: 1.00, vel: 1.10, detune: 0, oct: true  },
      midnight: { tempo: 0.90, pitch: 0.90, vel: 0.92, detune: 8, oct: false }
    }[m] || { tempo: 1.00, pitch: 1.00, vel: 1.00, detune: 0, oct: false };

    this.mood = m;
    if (this.ctx && this.playing && this.currentParsed) {
      this.reanchorTimeline(this.ctx.currentTime, cfg.tempo);
    } else {
      this.tempoScale = cfg.tempo;
    }
    this.pitchScale = cfg.pitch;
    this.velScale = cfg.vel;
    this.detuneCents = cfg.detune;
    this.octaveDouble = cfg.oct;
  };

  MidiPianoPlayer.prototype.getBeatIntervalMs = function () {
    var secPerQ = 0.5;
    if (this.currentParsed && this.currentParsed.tempoMap && this.currentParsed.tempoMap.length) {
      var pos = this.ctx ? this.getSongPos(this.ctx.currentTime) : 0;
      var tm = this.currentParsed.tempoMap;
      secPerQ = tm[0].secPerQuarter;
      for (var i = tm.length - 1; i >= 0; i--) {
        if (pos >= tm[i].time) {
          secPerQ = tm[i].secPerQuarter;
          break;
        }
      }
    }
    var ms = (secPerQ / (this.tempoScale || 1.0)) * 1000;
    return Math.max(320, Math.min(880, Math.round(ms)));
  };

  MidiPianoPlayer.prototype.ensureSamples = function () {
    if (this.samplesLoading || this.samplesReady || this.failed || !this.ctx) return Promise.resolve();
    this.samplesLoading = true;
    var self = this;

    // Load outward from C4 (midi 60) so mid-range notes are playable within ~200ms
    var ordered = SAMPLE_NOTES.slice().sort(function (a, b) {
      return Math.abs(a.midi - 60) - Math.abs(b.midi - 60);
    });

    var cursor = 0;
    var loadedCount = 0;
    var concurrency = 5;

    function worker() {
      if (cursor >= ordered.length) return Promise.resolve();
      var item = ordered[cursor++];
      return fetch(self.sampleBase + item.name + '.mp3')
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.arrayBuffer();
        })
        .then(function (buf) {
          return self.ctx.decodeAudioData(buf);
        })
        .then(function (audioBuf) {
          self.samples[item.midi] = audioBuf;
          self.sampleList = Object.keys(self.samples).map(Number).sort(function (a, b) { return a - b; });
          loadedCount += 1;
          if (loadedCount >= 6) self.samplesReady = true;
        })
        .catch(function () {
          // Ignore single missing sample
        })
        .then(worker);
    }

    var jobs = [];
    for (var i = 0; i < concurrency; i++) jobs.push(worker());
    return Promise.all(jobs).then(function () {
      self.samplesLoading = false;
      if (loadedCount === 0) {
        self.failed = true;
        if (typeof self.onFallback === 'function') self.onFallback();
      } else {
        self.samplesReady = true;
      }
    });
  };

  MidiPianoPlayer.prototype.loadTrack = function (trackId) {
    var self = this;
    var url = TRACK_FILES[trackId] || TRACK_FILES['clair-de-lune'];
    if (this.midiCache[trackId]) return Promise.resolve(this.midiCache[trackId]);

    return fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.arrayBuffer();
      })
      .then(function (buf) {
        var parsed = parseMidiBuffer(buf);
        self.midiCache[trackId] = parsed;
        return parsed;
      });
  };

  MidiPianoPlayer.prototype.playTrack = function (trackId) {
    var self = this;
    this.stop();
    this.currentTrack = trackId;
    this.playing = true;

    this.ensureSamples();
    this.loadTrack(trackId)
      .then(function (parsed) {
        if (!self.playing || self.currentTrack !== trackId) return;
        if (self.failed) return;
        self.currentParsed = parsed;
        self.anchorAudioTime = self.ctx.currentTime + 0.12;
        self.anchorSongTime = 0;
        self.noteCursor = 0;
        self.lastScheduledAudioTime = 0;
        self.startScheduler(parsed);
      })
      .catch(function () {
        self.failed = true;
        if (typeof self.onFallback === 'function') self.onFallback();
      });
  };

  MidiPianoPlayer.prototype.startScheduler = function (parsed) {
    var self = this;
    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.currentParsed = parsed;
    var lookaheadSec = 0.24;

    this.schedulerTimer = setInterval(function () {
      if (!self.playing || !self.ctx || self.ctx.state !== 'running') return;
      if (typeof document !== 'undefined' && document.hidden) {
        // Keep timeline paused while tab hidden
        self.anchorAudioTime += 0.08;
        return;
      }
      if (self.sampleList.length === 0) return;

      var now = self.ctx.currentTime;
      var songPos = self.getSongPos(now);
      var notes = parsed.notes;

      // Loop seamlessly after a gentle 2.2s breath
      if (songPos > parsed.duration + 2.2) {
        self.anchorAudioTime = now + 0.15;
        self.anchorSongTime = 0;
        self.noteCursor = 0;
        self.lastScheduledAudioTime = 0;
        return;
      }

      var scale = self.tempoScale || 1.0;
      while (self.noteCursor < notes.length) {
        var n = notes[self.noteCursor];
        var scheduledAt = self.anchorAudioTime + (n.time - self.anchorSongTime) / scale;
        if (scheduledAt > now + lookaheadSec) break;
        if (scheduledAt >= now - 0.06 && !self.muted) {
          var effectiveVel = n.vel * self.velScale;
          var skip = false;
          if (self.mood === 'door' && n.midi < 60) {
            skip = true;
          } else if (self.mood === 'duel') {
            effectiveVel = n.midi < 62 ? (n.vel * 0.92) : (n.vel * 0.64);
          }
          if (!skip) {
            var playAt = Math.max(now, scheduledAt);
            var scaledDur = n.dur / scale;
            self.triggerSampleNote(n.midi, effectiveVel, playAt, scaledDur);
            if (self.octaveDouble && n.midi >= 67 && n.midi <= 90 && n.vel >= 0.62) {
              self.triggerSampleNote(n.midi + 12, effectiveVel * 0.24, playAt, scaledDur * 0.9);
            }
            self.lastScheduledAudioTime = Math.max(self.lastScheduledAudioTime, playAt);
          }
        }
        self.noteCursor += 1;
      }
    }, 75);
  };

  MidiPianoPlayer.prototype.findNearestSample = function (midi) {
    var best = this.sampleList[0];
    var bestDiff = Math.abs(midi - best);
    for (var i = 1; i < this.sampleList.length; i++) {
      var diff = Math.abs(midi - this.sampleList[i]);
      if (diff < bestDiff) {
        best = this.sampleList[i];
        bestDiff = diff;
      }
    }
    return best;
  };

  MidiPianoPlayer.prototype.playSamplePluck = function (midi, vel, dur, delay, targetNode) {
    if (!this.ctx || this.sampleList.length === 0) return false;
    var when = this.ctx.currentTime + (delay || 0);
    this.triggerSampleNote(midi, vel || 0.35, when, dur || 0.4, {
      rawPitch: true,
      targetNode: targetNode || this.outputNode
    });
    return true;
  };

  MidiPianoPlayer.prototype.triggerSampleNote = function (midi, vel, when, dur, opts) {
    var dest = (opts && opts.targetNode) || this.outputNode;
    if (!this.ctx || !dest || this.sampleList.length === 0) return;
    // Cap concurrent voices with smooth fade-out so rapid passages never click
    if (this.activeVoices.length >= 56) {
      var oldest = this.activeVoices.shift();
      if (oldest) {
        try {
          var cutAt = this.ctx.currentTime;
          if (oldest.gain && oldest.gain.gain) {
            oldest.gain.gain.cancelScheduledValues(cutAt);
            oldest.gain.gain.setTargetAtTime(0.0001, cutAt, 0.012);
          }
          oldest.src.stop(cutAt + 0.055);
        } catch (e) {}
      }
    }

    var nearest = this.findNearestSample(midi);
    var buf = this.samples[nearest];
    if (!buf) return;

    try {
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var semitones = midi - nearest;
      var rate = Math.pow(2, semitones / 12);
      if (!(opts && opts.rawPitch) && this.pitchScale !== 1.0) {
        rate *= this.pitchScale;
      }
      if (!(opts && opts.rawPitch) && this.detuneCents > 0) {
        var cents = (Math.random() * 2 - 1) * this.detuneCents;
        rate *= Math.pow(2, cents / 1200);
      }
      if (Math.abs(rate - 1.0) > 0.0005) {
        src.playbackRate.setValueAtTime(rate, when);
      }

      var gain = this.ctx.createGain();
      var peak = Math.max(0.05, Math.min(0.74, vel * 0.56));
      var releaseEnd = when + Math.min(3.8, dur + 0.72);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(peak, when + 0.008);
      gain.gain.setValueAtTime(peak * 0.85, when + Math.min(dur, 2.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);

      src.connect(gain);
      gain.connect(dest);
      src.start(when);
      src.stop(releaseEnd + 0.05);

      var self = this;
      var voiceEntry = { src: src, gain: gain };
      this.activeVoices.push(voiceEntry);
      src.onended = function () {
        var idx = self.activeVoices.indexOf(voiceEntry);
        if (idx !== -1) self.activeVoices.splice(idx, 1);
      };
    } catch (e) {}
  };

  MidiPianoPlayer.prototype.setMuted = function (flag) {
    this.muted = !!flag;
  };

  MidiPianoPlayer.prototype.stop = function () {
    this.playing = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    for (var i = 0; i < this.activeVoices.length; i++) {
      try {
        if (this.activeVoices[i] && this.activeVoices[i].src) {
          this.activeVoices[i].src.stop();
        }
      } catch (e) {}
    }
    this.activeVoices = [];
  };

  function registerTrack(trackId, url) {
    if (trackId && url) {
      TRACK_FILES[trackId] = url;
    }
  }

  root.MidnightMidiPiano = {
    MidiPianoPlayer: MidiPianoPlayer,
    TRACK_FILES: TRACK_FILES,
    registerTrack: registerTrack,
    parseMidiBuffer: parseMidiBuffer
  };
})(typeof window !== 'undefined' ? window : globalThis);
