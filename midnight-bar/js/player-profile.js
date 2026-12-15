/* ==========================================================================
   《零时海吧 · 博客三重守护神》跨关数据与行为侧写模块 (player-profile.js)
   - localStorage key: midnightBar.v1
   - 铁律：只采集有台词直接引用的 4 项事实指标，绝不采集冗余数据
   - 跨关映射：锋刃/逼酒 -> 争先；筑壁/稳饮 -> 守成；拆解/换杯 -> 试探
   - 作为第三层先验时按 Dirichlet 先验折合 2~3 次虚拟观测，无存档走默认人群分布
   ========================================================================== */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'midnightBar.v1';
  var LEGACY_KEYS = ['jiayu_midnight_bar_v4'];
  var LEGACY_SESSION_KEYS = ['jiayu_midnight_bar_session_v4'];
  var VISIT_SESSION_MARK = 'midnightBar.visitCounted.v1';

  var DEFAULT_DIST = { contest: 0.35, guard: 0.35, probe: 0.30 };

  function createEmptyStore() {
    return {
      visits: 0,
      lastVisit: null,
      l1Cleared: false,
      l2ClearedDate: null,
      l3Cleared: false,
      lastGameUsedReveal: false,
      admittedMistake: false,
      ecard: {
        wins: 0,
        losses: 0,
        midnightStamp: false,
        lastMatchLabel: null,
        lastKingTurn: null,
        lastSlaveTurn: null,
        lastRaiseRate: 0,
        kingTurnHist: [0, 0, 0, 0, 0],
        slaveTurnHist: [0, 0, 0, 0, 0],
        raiseShowdowns: 0,
        bluffShowdowns: 0
      },
      profile: {
        cupSwitchCount: 0,
        lastSwitchCup: null,
        aggressionCount: 0,
        defenseCount: 0,
        probeCount: 0,
        totalMoves: 0,
        slowestHoverSec: 0
      }
    };
  }

  function getLocalDateStr(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function diffDays(dateStrA, dateStrB) {
    if (!dateStrA || !dateStrB) return 0;
    var a = dateStrA.split('-').map(Number);
    var b = dateStrB.split('-').map(Number);
    if (a.length !== 3 || b.length !== 3) return 0;
    var ta = Date.UTC(a[0], a[1] - 1, a[2]);
    var tb = Date.UTC(b[0], b[1] - 1, b[2]);
    return Math.round((tb - ta) / 86400000);
  }

  function getStorage(kind, customStorage) {
    if (customStorage) return customStorage;
    try {
      return kind === 'session' ? root.sessionStorage : root.localStorage;
    } catch (e) {
      return null;
    }
  }

  function normalizeStore(raw) {
    var base = createEmptyStore();
    if (!raw || typeof raw !== 'object') return base;
    base.visits = Math.max(0, Number(raw.visits) || 0);
    base.lastVisit = typeof raw.lastVisit === 'string' ? raw.lastVisit : null;
    base.l1Cleared = !!raw.l1Cleared;
    base.l2ClearedDate = typeof raw.l2ClearedDate === 'string' ? raw.l2ClearedDate : null;
    base.l3Cleared = !!raw.l3Cleared;
    base.lastGameUsedReveal = !!raw.lastGameUsedReveal;
    base.admittedMistake = !!raw.admittedMistake;
    if (raw.ecard && typeof raw.ecard === 'object') {
      base.ecard.wins = Math.max(0, Number(raw.ecard.wins) || 0);
      base.ecard.losses = Math.max(0, Number(raw.ecard.losses) || 0);
      base.ecard.midnightStamp = !!raw.ecard.midnightStamp;
      base.ecard.lastMatchLabel = typeof raw.ecard.lastMatchLabel === 'string' ? raw.ecard.lastMatchLabel : null;
      base.ecard.lastKingTurn = raw.ecard.lastKingTurn != null ? Number(raw.ecard.lastKingTurn) : null;
      base.ecard.lastSlaveTurn = raw.ecard.lastSlaveTurn != null ? Number(raw.ecard.lastSlaveTurn) : null;
      base.ecard.lastRaiseRate = Math.max(0, Math.min(1, Number(raw.ecard.lastRaiseRate) || 0));
      if (Array.isArray(raw.ecard.kingTurnHist) && raw.ecard.kingTurnHist.length === 5) {
        base.ecard.kingTurnHist = raw.ecard.kingTurnHist.map(function (v) { return Math.max(0, Number(v) || 0); });
      }
      if (Array.isArray(raw.ecard.slaveTurnHist) && raw.ecard.slaveTurnHist.length === 5) {
        base.ecard.slaveTurnHist = raw.ecard.slaveTurnHist.map(function (v) { return Math.max(0, Number(v) || 0); });
      }
      base.ecard.raiseShowdowns = Math.max(0, Number(raw.ecard.raiseShowdowns) || 0);
      base.ecard.bluffShowdowns = Math.max(0, Number(raw.ecard.bluffShowdowns) || 0);
    }
    if (raw.profile && typeof raw.profile === 'object') {
      base.profile.cupSwitchCount = Math.max(0, Number(raw.profile.cupSwitchCount) || 0);
      base.profile.lastSwitchCup = raw.profile.lastSwitchCup != null ? Number(raw.profile.lastSwitchCup) : null;
      base.profile.aggressionCount = Math.max(0, Number(raw.profile.aggressionCount) || 0);
      base.profile.defenseCount = Math.max(0, Number(raw.profile.defenseCount) || 0);
      base.profile.probeCount = Math.max(0, Number(raw.profile.probeCount) || 0);
      base.profile.totalMoves = Math.max(0, Number(raw.profile.totalMoves) || 0);
      base.profile.slowestHoverSec = Math.max(0, Number(raw.profile.slowestHoverSec) || 0);
    }
    return base;
  }

  function createProfileManager(opts) {
    var ls = getStorage('local', opts && opts.localStorage);
    var ss = getStorage('session', opts && opts.sessionStorage);

    function load() {
      if (!ls) return createEmptyStore();
      try {
        var raw = ls.getItem(STORAGE_KEY);
        return raw ? normalizeStore(JSON.parse(raw)) : createEmptyStore();
      } catch (e) {
        return createEmptyStore();
      }
    }

    function save(data) {
      var clean = normalizeStore(data);
      if (ls) {
        try {
          ls.setItem(STORAGE_KEY, JSON.stringify(clean));
        } catch (e) {}
      }
      return clean;
    }

    function update(mutator) {
      var cur = load();
      mutator(cur);
      return save(cur);
    }

    function resetAll() {
      if (ls) {
        try {
          ls.removeItem(STORAGE_KEY);
          for (var i = 0; i < LEGACY_KEYS.length; i++) ls.removeItem(LEGACY_KEYS[i]);
        } catch (e) {}
      }
      if (ss) {
        try {
          ss.removeItem(VISIT_SESSION_MARK);
          for (var j = 0; j < LEGACY_SESSION_KEYS.length; j++) ss.removeItem(LEGACY_SESSION_KEYS[j]);
        } catch (e) {}
      }
      return createEmptyStore();
    }

    function recordVisit(todayStr) {
      var today = todayStr || getLocalDateStr();
      var cur = load();
      var prevLast = cur.lastVisit;
      var days = prevLast ? diffDays(prevLast, today) : 0;
      var alreadyCounted = false;
      if (ss) {
        try {
          alreadyCounted = ss.getItem(VISIT_SESSION_MARK) === '1';
        } catch (e) {}
      }
      if (!alreadyCounted) {
        cur.visits = (cur.visits || 0) + 1;
        cur.lastVisit = today;
        save(cur);
        if (ss) {
          try { ss.setItem(VISIT_SESSION_MARK, '1'); } catch (e) {}
        }
      }
      return {
        visits: cur.visits,
        prevLastVisit: prevLast,
        daysSinceLastVisit: days,
        isLongAbsence: !!(prevLast && days >= 7)
      };
    }

    // L1 换杯 -> 试探
    function recordL1MontySwitch(cupIndexOneBased, didSwitch) {
      if (!didSwitch) return load();
      return update(function (s) {
        s.profile.cupSwitchCount += 1;
        s.profile.lastSwitchCup = Number(cupIndexOneBased) || 1;
        s.profile.probeCount += 1;
        s.profile.totalMoves += 1;
      });
    }

    // L1 暗扣对撞：逼酒 -> 争先；稳饮 -> 守成
    function recordL1Clash(stance) {
      return update(function (s) {
        if (stance === 'push') {
          s.profile.aggressionCount += 1;
          s.profile.totalMoves += 1;
        } else if (stance === 'steady') {
          s.profile.defenseCount += 1;
          s.profile.totalMoves += 1;
        }
      });
    }

    // L2 透明博弈：锋刃 -> 争先；筑壁 -> 守成；拆解 -> 试探
    function recordL2Move(moveId) {
      return update(function (s) {
        if (moveId === 'blade') {
          s.profile.aggressionCount += 1;
          s.profile.totalMoves += 1;
        } else if (moveId === 'wall') {
          s.profile.defenseCount += 1;
          s.profile.totalMoves += 1;
        } else if (moveId === 'dissect') {
          s.profile.probeCount += 1;
          s.profile.totalMoves += 1;
        }
      });
    }

    // 出牌前最长停顿（仅 >=3s 才记录）
    function recordHoverDuration(seconds) {
      var sec = Number(seconds) || 0;
      if (sec < 3) return load();
      var rounded = Math.round(sec);
      return update(function (s) {
        if (rounded > s.profile.slowestHoverSec) {
          s.profile.slowestHoverSec = rounded;
        }
      });
    }

    function markL1Cleared() {
      return update(function (s) { s.l1Cleared = true; });
    }

    function markL2Cleared(todayStr, admittedMistake) {
      var today = todayStr || getLocalDateStr();
      return update(function (s) {
        if (!s.l2ClearedDate) {
          s.l2ClearedDate = today;
        }
        if (typeof admittedMistake === 'boolean') {
          s.admittedMistake = s.admittedMistake || admittedMistake;
        }
      });
    }

    function markL3Cleared() {
      return update(function (s) { s.l3Cleared = true; });
    }

    function setLastGameUsedReveal(used) {
      return update(function (s) { s.lastGameUsedReveal = !!used; });
    }

    function recordEcardMatch(summary) {
      if (!summary || typeof summary !== 'object') return load();
      return update(function (s) {
        if (!s.ecard) s.ecard = createEmptyStore().ecard;
        if (summary.winner === 'player') s.ecard.wins += 1;
        else if (summary.winner === 'xi') s.ecard.losses += 1;
        if (summary.realMidnightWin) s.ecard.midnightStamp = true;
        if (typeof summary.matchLabel === 'string') s.ecard.lastMatchLabel = summary.matchLabel;
        if (summary.lastKingTurn != null) s.ecard.lastKingTurn = Number(summary.lastKingTurn);
        if (summary.lastSlaveTurn != null) s.ecard.lastSlaveTurn = Number(summary.lastSlaveTurn);
        if (typeof summary.raiseRate === 'number') {
          s.ecard.lastRaiseRate = Math.max(0, Math.min(1, summary.raiseRate));
        }
        // 衰减叠加 5 回合出牌分布（保留近期习惯更重，让汐越打越懂你）
        if (!Array.isArray(s.ecard.kingTurnHist) || s.ecard.kingTurnHist.length !== 5) {
          s.ecard.kingTurnHist = [0, 0, 0, 0, 0];
        }
        if (!Array.isArray(s.ecard.slaveTurnHist) || s.ecard.slaveTurnHist.length !== 5) {
          s.ecard.slaveTurnHist = [0, 0, 0, 0, 0];
        }
        if (Array.isArray(summary.kingTurns) && summary.kingTurns.length) {
          s.ecard.kingTurnHist = s.ecard.kingTurnHist.map(function (v) { return +(v * 0.78).toFixed(3); });
          summary.kingTurns.forEach(function (t) {
            var idx = Math.max(0, Math.min(4, Number(t) - 1));
            s.ecard.kingTurnHist[idx] = +(s.ecard.kingTurnHist[idx] + 1).toFixed(3);
          });
        }
        if (Array.isArray(summary.slaveTurns) && summary.slaveTurns.length) {
          s.ecard.slaveTurnHist = s.ecard.slaveTurnHist.map(function (v) { return +(v * 0.78).toFixed(3); });
          summary.slaveTurns.forEach(function (t) {
            var idx = Math.max(0, Math.min(4, Number(t) - 1));
            s.ecard.slaveTurnHist[idx] = +(s.ecard.slaveTurnHist[idx] + 1).toFixed(3);
          });
        }
        if (summary.raiseShowdowns) {
          s.ecard.raiseShowdowns = Math.round((s.ecard.raiseShowdowns || 0) * 0.75) + Number(summary.raiseShowdowns);
        }
        if (summary.bluffShowdowns) {
          s.ecard.bluffShowdowns = Math.round((s.ecard.bluffShowdowns || 0) * 0.75) + Number(summary.bluffShowdowns);
        }
      });
    }

    /**
     * 计算第三层将军预测引擎的 Dirichlet 先验（总权重折合 2~3 次虚拟观测）
     * 无跨关操作数据时退回默认人群分布（0.35 / 0.35 / 0.30）
     */
    function getGeneralPrior() {
      var s = load();
      var p = s.profile;
      var total = p.totalMoves || (p.aggressionCount + p.defenseCount + p.probeCount);
      if (total <= 0) {
        return {
          hasData: false,
          virtualObs: 2.5,
          probs: {
            contest: DEFAULT_DIST.contest,
            guard: DEFAULT_DIST.guard,
            probe: DEFAULT_DIST.probe
          },
          pseudoCounts: {
            contest: DEFAULT_DIST.contest * 2.5,
            guard: DEFAULT_DIST.guard * 2.5,
            probe: DEFAULT_DIST.probe * 2.5
          },
          snapshot: s
        };
      }

      // 将真实跨关样本通过弱平滑映射到分布，再缩放到 2~3 次虚拟观测
      var empContest = (p.aggressionCount + DEFAULT_DIST.contest) / (total + 1);
      var empGuard = (p.defenseCount + DEFAULT_DIST.guard) / (total + 1);
      var empProbe = (p.probeCount + DEFAULT_DIST.probe) / (total + 1);
      var sum = empContest + empGuard + empProbe;
      empContest /= sum;
      empGuard /= sum;
      empProbe /= sum;

      var virtualObs = Math.min(3, Math.max(2, 2 + Math.min(1, total / 10)));
      return {
        hasData: true,
        virtualObs: virtualObs,
        probs: {
          contest: empContest,
          guard: empGuard,
          probe: empProbe
        },
        pseudoCounts: {
          contest: empContest * virtualObs,
          guard: empGuard * virtualObs,
          probe: empProbe * virtualObs
        },
        snapshot: s
      };
    }

    function isL3GateOpen(todayStr) {
      var s = load();
      if (!s.l2ClearedDate) return false;
      var today = todayStr || getLocalDateStr();
      return s.l2ClearedDate !== today;
    }

    return {
      STORAGE_KEY: STORAGE_KEY,
      DEFAULT_DIST: DEFAULT_DIST,
      getLocalDateStr: getLocalDateStr,
      diffDays: diffDays,
      load: load,
      save: save,
      resetAll: resetAll,
      recordVisit: recordVisit,
      recordL1MontySwitch: recordL1MontySwitch,
      recordL1Clash: recordL1Clash,
      recordL2Move: recordL2Move,
      recordHoverDuration: recordHoverDuration,
      markL1Cleared: markL1Cleared,
      markL2Cleared: markL2Cleared,
      markL3Cleared: markL3Cleared,
      setLastGameUsedReveal: setLastGameUsedReveal,
      recordEcardMatch: recordEcardMatch,
      getGeneralPrior: getGeneralPrior,
      isL3GateOpen: isL3GateOpen
    };
  }

  var singleton = createProfileManager();
  singleton.createProfileManager = createProfileManager;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = singleton;
  }
  if (root) {
    root.MidnightProfile = singleton;
  }
})(typeof window !== 'undefined' ? window : globalThis);
