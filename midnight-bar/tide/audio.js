/* ==========================================================================
   《涨潮拍卖》钢琴声景与动态混响模块 (tide/audio.js)
   - 直接复用 MidnightBarHost.getSound() 中的真钢琴采样与胡桃木混响
   - 1~9 -> C 大调音阶，0（方糖）-> 高八度清脆单音
   - 揭牌双音：胜者延音、败者衰减；积潮低频水波；满潮静音+不协和撞音+重击
   ========================================================================== */
(function (root) {
  'use strict';

  var SCALE_MIDI = {
    0: 84, // C6 (高八度清脆方糖音)
    1: 60, // C4
    2: 62, // D4
    3: 64, // E4
    4: 65, // F4
    5: 67, // G4
    6: 69, // A4
    7: 71, // B4
    8: 72, // C5
    9: 74  // D5
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function createTideAudio() {
    var tideSrc = null;
    var tideFilter = null;
    var tideGain = null;
    var heartbeatTimer = null;
    var prevTrack = null;
    var prevMood = null;
    var bgmDucking = false;

    function getSound() {
      return root.MidnightBarHost && root.MidnightBarHost.getSound ? root.MidnightBarHost.getSound() : null;
    }

    function unlock() {
      var s = getSound();
      if (s && typeof s.unlock === 'function') s.unlock();
      return s;
    }

    function playPianoNote(midi, vel, dur, delay) {
      var s = unlock();
      if (!s || s.muted || !s.ctx) return;
      var dest = s.getSfxDest ? s.getSfxDest() : s.ctx.destination;
      if (s.pianoPlayer && s.pianoPlayer.samplesReady && typeof s.pianoPlayer.playSamplePluck === 'function') {
        s.pianoPlayer.playSamplePluck(midi, vel, dur, delay || 0, dest);
      } else if (typeof s.playTone === 'function') {
        s.playTone(midiToFreq(midi), dur, 'triangle', Math.min(0.14, vel * 0.22), delay || 0, true, false);
      }
    }

    function playCardSelect(card) {
      var midi = SCALE_MIDI[Number(card)] || 60;
      playPianoNote(midi, card === 0 ? 0.42 : 0.34, card === 0 ? 0.35 : 0.45, 0);
    }

    function playWaxBreak() {
      var s = unlock();
      if (!s || s.muted) return;
      if (typeof s.playWaxSeal === 'function') {
        s.playWaxSeal(false);
      } else if (typeof s.playTone === 'function') {
        s.playTone(320, 0.08, 'triangle', 0.05, 0, false, true);
      }
    }

    function playRevealChord(playerCard, xiCard, outcome) {
      var mP = SCALE_MIDI[Number(playerCard)] || 60;
      var mX = SCALE_MIDI[Number(xiCard)] || 60;
      if (outcome === 'player_win') {
        playPianoNote(mP, 0.56, 1.65, 0);
        playPianoNote(mX, 0.24, 0.18, 0.02);
      } else if (outcome === 'xi_win') {
        playPianoNote(mX, 0.56, 1.65, 0);
        playPianoNote(mP, 0.24, 0.18, 0.02);
      } else {
        playPianoNote(mP, 0.40, 0.62, 0);
        playPianoNote(mX, 0.40, 0.62, 0.015);
      }
    }

    function ensureTideBed() {
      var s = getSound();
      if (!s || !s.ctx || tideSrc) return;
      try {
        var ctx = s.ctx;
        var sr = ctx.sampleRate;
        var len = sr * 3;
        var buf = ctx.createBuffer(1, len, sr);
        var data = buf.getChannelData(0);
        var last = 0;
        for (var i = 0; i < len; i++) {
          var w = Math.random() * 2 - 1;
          last = (last + 0.03 * w) / 1.03;
          data[i] = last * 3.0;
        }
        tideSrc = ctx.createBufferSource();
        tideSrc.buffer = buf;
        tideSrc.loop = true;

        tideFilter = ctx.createBiquadFilter();
        tideFilter.type = 'lowpass';
        tideFilter.frequency.value = 180;

        tideGain = ctx.createGain();
        tideGain.gain.value = 0;

        tideSrc.connect(tideFilter);
        tideFilter.connect(tideGain);
        tideGain.connect(ctx.destination);
        tideSrc.start();
      } catch (e) {
        tideSrc = null;
      }
    }

    function updateTideBed(pot) {
      var s = getSound();
      if (!s || !s.ctx) return;
      ensureTideBed();
      if (!tideGain || !tideFilter) return;
      var now = s.ctx.currentTime;
      var p = Math.max(0, Number(pot) || 0);
      var targetGain = (s.muted || bgmDucking || p <= 0) ? 0 : Math.min(0.032, 0.004 + p * 0.0014);
      var targetFreq = Math.min(460, 160 + p * 14);
      tideGain.gain.setTargetAtTime(targetGain, now, 0.35);
      tideFilter.frequency.setTargetAtTime(targetFreq, now, 0.35);
    }

    function playTieSurge(pot) {
      var s = unlock();
      if (!s || s.muted || !s.ctx) return;
      updateTideBed(pot);
      if (tideFilter) {
        var now = s.ctx.currentTime;
        tideFilter.frequency.cancelScheduledValues(now);
        tideFilter.frequency.setValueAtTime(160, now);
        tideFilter.frequency.exponentialRampToValueAtTime(520, now + 0.35);
        tideFilter.frequency.exponentialRampToValueAtTime(Math.min(460, 160 + (pot || 0) * 14), now + 0.9);
      }
      playPianoNote(62, 0.28, 0.7, 0.08);
    }

    function stopHeartbeat() {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function startHeartbeat() {
      stopHeartbeat();
      var s = getSound();
      if (!s || !s.ctx || s.muted) return;
      var beat = function () {
        var snd = getSound();
        if (!snd || snd.muted || !snd.ctx) return;
        if (typeof snd.playTone === 'function') {
          snd.playTone(62, 0.14, 'sine', 0.048, 0, true, true);
          snd.playTone(54, 0.16, 'sine', 0.036, 0.22, true, true);
        }
      };
      beat();
      heartbeatTimer = setInterval(beat, 940);
    }

    function playFullTideClimax(potAfter) {
      var s = unlock();
      if (!s || !s.ctx) return;
      var now = s.ctx.currentTime;
      bgmDucking = true;
      stopHeartbeat();

      if (s.pianoBus) {
        s.pianoBus.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      if (tideGain) {
        tideGain.gain.setTargetAtTime(0, now, 0.04);
      }

      if (!s.muted) {
        // 300ms 全静之后，两颗高八度方糖音撞成不协和音，再接重击低音 C 八度
        playPianoNote(84, 0.62, 0.55, 0.31);
        playPianoNote(85, 0.60, 0.55, 0.32);
        playPianoNote(36, 0.74, 2.5, 0.48);
        playPianoNote(48, 0.68, 2.3, 0.49);
      }

      setTimeout(function () {
        bgmDucking = false;
        var snd = getSound();
        if (snd && snd.ctx && snd.pianoBus) {
          var target = snd.getTargetPianoGain ? snd.getTargetPianoGain() : 0.2;
          snd.pianoBus.gain.setTargetAtTime(target, snd.ctx.currentTime, 0.45);
        }
        updateTideBed(potAfter);
      }, 2200);
    }

    function initMatchBgm(state) {
      var s = unlock();
      if (!s) return;
      if (prevTrack == null) prevTrack = s.pianoTrack || 'clair-de-lune';
      if (prevMood == null) prevMood = s.musicMood || 'chat';
      if (s.pianoEnabled && s.pianoTrack !== 'clair-de-lune' && typeof s.setPianoTrack === 'function') {
        s.setPianoTrack('clair-de-lune');
      }
      syncBgm(state);
    }

    function syncBgm(state) {
      var s = getSound();
      if (!s || !state) return;
      updateTideBed(state.pot);

      if (state.phase === 'end') {
        stopHeartbeat();
        if (typeof s.setMusicMood === 'function') s.setMusicMood('chat');
        if (s.ctx && s.pianoBus) {
          s.pianoBus.gain.setTargetAtTime(s.getTargetPianoGain ? s.getTargetPianoGain() : 0.2, s.ctx.currentTime, 0.35);
        }
        return;
      }

      var isLastRound = state.round >= state.totalRounds && state.maxCard === 9 && state.phase === 'commit';
      if (isLastRound) {
        if (s.ctx && s.pianoBus && !bgmDucking) {
          s.pianoBus.gain.setTargetAtTime(0.012, s.ctx.currentTime, 0.28);
        }
        startHeartbeat();
        return;
      }

      stopHeartbeat();
      if (s.ctx && s.pianoBus && !bgmDucking) {
        s.pianoBus.gain.setTargetAtTime(s.getTargetPianoGain ? s.getTargetPianoGain() : 0.2, s.ctx.currentTime, 0.35);
      }

      var mood = 'duel';
      if (state.maxCard === 3) {
        mood = state.round >= 3 ? 'climax' : 'duel';
      } else if (state.round >= 7) {
        mood = 'climax';
      } else {
        mood = 'duel';
      }
      if (typeof s.setMusicMood === 'function') {
        s.setMusicMood(mood);
      }
    }

    function cleanup() {
      stopHeartbeat();
      bgmDucking = false;
      try {
        if (tideSrc) {
          tideSrc.stop();
          tideSrc.disconnect();
        }
        if (tideFilter) tideFilter.disconnect();
        if (tideGain) tideGain.disconnect();
      } catch (e) {}
      tideSrc = null;
      tideFilter = null;
      tideGain = null;

      var s = getSound();
      if (s) {
        if (prevTrack && s.pianoEnabled && s.pianoTrack !== prevTrack && typeof s.setPianoTrack === 'function') {
          s.setPianoTrack(prevTrack);
        }
        if (typeof s.setMusicMood === 'function') {
          s.setMusicMood(prevMood || 'chat');
        }
        if (s.ctx && s.pianoBus && s.getTargetPianoGain) {
          s.pianoBus.gain.setTargetAtTime(s.getTargetPianoGain(), s.ctx.currentTime, 0.3);
        }
      }
      prevTrack = null;
      prevMood = null;
    }

    return {
      playCardSelect: playCardSelect,
      playWaxBreak: playWaxBreak,
      playRevealChord: playRevealChord,
      updateTideBed: updateTideBed,
      playTieSurge: playTieSurge,
      playFullTideClimax: playFullTideClimax,
      initMatchBgm: initMatchBgm,
      syncBgm: syncBgm,
      stopHeartbeat: stopHeartbeat,
      cleanup: cleanup
    };
  }

  root.MidnightTideAudio = {
    create: createTideAudio,
    SCALE_MIDI: SCALE_MIDI
  };
})(typeof window !== 'undefined' ? window : globalThis);
