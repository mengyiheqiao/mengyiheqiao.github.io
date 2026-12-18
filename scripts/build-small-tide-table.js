'use strict';

/**
 * 构建《涨潮拍卖 · 小潮（手牌 0~3 / 酒单 1~3）》离线精确零和纳什均衡表
 * 输出：D:\blog\source\midnight-bar\tide\ai\small-tide.json (< 50 KB)
 */

const fs = require('node:fs');
const path = require('node:path');
const rules = require('../source/midnight-bar/tide/rules.js');

const OUT_PATH = path.join(__dirname, '..', 'source', 'midnight-bar', 'tide', 'ai', 'small-tide.json');

function roundProbs3(probs) {
  const scaled = probs.map(p => Math.max(0, Math.round(p * 1000)));
  let sum = scaled.reduce((a, b) => a + b, 0);
  if (sum <= 0) {
    const u = Math.floor(1000 / scaled.length);
    const arr = scaled.map((_, idx) => (idx === 0 ? 1000 - u * (scaled.length - 1) : u));
    return arr.map(v => v / 1000);
  }
  if (sum !== 1000) {
    let bestIdx = 0;
    for (let i = 1; i < scaled.length; i++) {
      if (scaled[i] > scaled[bestIdx]) bestIdx = i;
    }
    scaled[bestIdx] += 1000 - sum;
  }
  return scaled.map(v => Number((v / 1000).toFixed(3)));
}

function solveLinearSystem(A, b) {
  const n = A.length;
  const M = A.map((row, i) => row.concat([b[i]]));

  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivot = r;
      }
    }
    if (maxAbs < 1e-10) return null;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const div = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (Math.abs(factor) < 1e-13) continue;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map(row => row[n]);
}

function* combinations(arr, k, start = 0, cur = []) {
  if (cur.length === k) {
    yield cur.slice();
    return;
  }
  for (let i = start; i <= arr.length - (k - cur.length); i++) {
    cur.push(arr[i]);
    yield* combinations(arr, k, i + 1, cur);
    cur.pop();
  }
}

function saddleGap(M, p, q) {
  const m = M.length;
  const n = M[0].length;
  let minRowVal = Infinity;
  for (let j = 0; j < n; j++) {
    let s = 0;
    for (let i = 0; i < m; i++) s += p[i] * M[i][j];
    if (s < minRowVal) minRowVal = s;
  }
  let maxColVal = -Infinity;
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += M[i][j] * q[j];
    if (s > maxColVal) maxColVal = s;
  }
  return { gap: maxColVal - minRowVal, vLow: minRowVal, vHigh: maxColVal };
}

function solveZeroSumExact(M) {
  const m = M.length;
  const n = M[0].length;

  // 1. Check pure saddle points
  const rowMins = M.map(row => Math.min(...row));
  const colMaxs = [];
  for (let j = 0; j < n; j++) {
    let mx = -Infinity;
    for (let i = 0; i < m; i++) if (M[i][j] > mx) mx = M[i][j];
    colMaxs.push(mx);
  }
  const maxMin = Math.max(...rowMins);
  const minMax = Math.min(...colMaxs);
  if (Math.abs(maxMin - minMax) <= 1e-9) {
    const iBest = rowMins.indexOf(maxMin);
    const jBest = colMaxs.indexOf(minMax);
    const p = Array(m).fill(0);
    const q = Array(n).fill(0);
    p[iBest] = 1;
    q[jBest] = 1;
    return { p, q, value: maxMin, gap: 0 };
  }

  // 2. Support enumeration (exact linear systems for support size k <= 4)
  const rowIndices = Array.from({ length: m }, (_, i) => i);
  const colIndices = Array.from({ length: n }, (_, j) => j);
  const maxK = Math.min(m, n);

  for (let k = 2; k <= maxK; k++) {
    for (const I of combinations(rowIndices, k)) {
      for (const J of combinations(colIndices, k)) {
        // Solve for col player q_J (M[I][J] q_J - v = 0, sum q_J = 1)
        const Aq = [];
        const bq = [];
        for (let r = 0; r < k; r++) {
          const row = [];
          for (let c = 0; c < k; c++) row.push(M[I[r]][J[c]]);
          row.push(-1);
          Aq.push(row);
          bq.push(0);
        }
        Aq.push(Array(k).fill(1).concat([0]));
        bq.push(1);

        const solQ = solveLinearSystem(Aq, bq);
        if (!solQ) continue;
        const qSub = solQ.slice(0, k);
        const vQ = solQ[k];
        if (qSub.some(v => v < -1e-7)) continue;

        // Solve for row player p_I (p_I^T M[I][J] - v = 0, sum p_I = 1)
        const Ap = [];
        const bp = [];
        for (let c = 0; c < k; c++) {
          const row = [];
          for (let r = 0; r < k; r++) row.push(M[I[r]][J[c]]);
          row.push(-1);
          Ap.push(row);
          bp.push(0);
        }
        Ap.push(Array(k).fill(1).concat([0]));
        bp.push(1);

        const solP = solveLinearSystem(Ap, bp);
        if (!solP) continue;
        const pSub = solP.slice(0, k);
        if (pSub.some(v => v < -1e-7)) continue;

        const p = Array(m).fill(0);
        const q = Array(n).fill(0);
        for (let idx = 0; idx < k; idx++) {
          p[I[idx]] = Math.max(0, pSub[idx]);
          q[J[idx]] = Math.max(0, qSub[idx]);
        }
        const sumP = p.reduce((a, b) => a + b, 0);
        const sumQ = q.reduce((a, b) => a + b, 0);
        for (let i = 0; i < m; i++) p[i] /= sumP;
        for (let j = 0; j < n; j++) q[j] /= sumQ;

        const g = saddleGap(M, p, q);
        if (g.gap < 1e-5 && vQ >= g.vLow - 1e-5 && vQ <= g.vHigh + 1e-5) {
          return { p, q, value: (g.vLow + g.vHigh) * 0.5, gap: g.gap };
        }
      }
    }
  }

  // 3. Fallback: high-iteration extragradient / smoothed FP if degenerate rectangular support
  let xSum = Array(m).fill(0);
  let ySum = Array(n).fill(0);
  const rowCounts = Array(m).fill(0);
  const colCounts = Array(n).fill(0);
  const iters = 25000;
  for (let it = 1; it <= iters; it++) {
    let bestI = 0;
    let bestRowPay = -Infinity;
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += M[i][j] * ySum[j];
      if (s > bestRowPay) {
        bestRowPay = s;
        bestI = i;
      }
    }
    let bestJ = 0;
    let bestColPay = Infinity;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += xSum[i] * M[i][j];
      if (s < bestColPay) {
        bestColPay = s;
        bestJ = j;
      }
    }
    rowCounts[bestI] += 1;
    colCounts[bestJ] += 1;
    xSum[bestI] += 1;
    ySum[bestJ] += 1;
  }
  const p = rowCounts.map(c => c / iters);
  const q = colCounts.map(c => c / iters);
  const g = saddleGap(M, p, q);
  return { p, q, value: (g.vLow + g.vHigh) * 0.5, gap: g.gap };
}

function resolveDelta(drink, pot, xiBonus, plBonus, xCard, pCard, isFinalRound) {
  const stake = pot + drink;
  const cupBonus = 0.001; // exact primary objective: delta score, tie-break: delta cups

  if (xCard === 0 && pCard === 0) {
    return {
      deltaScore: 0,
      nextPot: isFinalRound ? 0 : stake * 2,
      nextXiBonus: 3,
      nextPlBonus: 3
    };
  }
  if (xCard === 0) {
    return {
      deltaScore: -stake - cupBonus,
      nextPot: 0,
      nextXiBonus: 3,
      nextPlBonus: 0
    };
  }
  if (pCard === 0) {
    return {
      deltaScore: stake + cupBonus,
      nextPot: 0,
      nextXiBonus: 0,
      nextPlBonus: 3
    };
  }

  const effX = xCard + xiBonus;
  const effP = pCard + plBonus;
  if (effX > effP) {
    return {
      deltaScore: stake + cupBonus,
      nextPot: 0,
      nextXiBonus: 0,
      nextPlBonus: 0
    };
  }
  if (effP > effX) {
    return {
      deltaScore: -stake - cupBonus,
      nextPot: 0,
      nextXiBonus: 0,
      nextPlBonus: 0
    };
  }
  return {
    deltaScore: 0,
    nextPot: isFinalRound ? 0 : stake,
    nextXiBonus: 0,
    nextPlBonus: 0
  };
}

function main() {
  const memoValue = new Map();
  const table = {};
  let maxGap = 0;

  function solveState(xiHand, plHand, remMenu, currentDrink, pot, xiBonus, plBonus) {
    const key = rules.encodeSmallTideKey(xiHand, plHand, remMenu, currentDrink, pot, xiBonus, plBonus);
    if (memoValue.has(key)) return memoValue.get(key);

    const isFinalRound = remMenu.length === 0;
    const m = xiHand.length;
    const n = plHand.length;
    const M = Array.from({ length: m }, () => Array(n).fill(0));

    for (let i = 0; i < m; i++) {
      const xCard = xiHand[i];
      const nextXiHand = xiHand.filter((_, idx) => idx !== i);
      for (let j = 0; j < n; j++) {
        const pCard = plHand[j];
        const nextPlHand = plHand.filter((_, idx) => idx !== j);
        const res = resolveDelta(currentDrink, pot, xiBonus, plBonus, xCard, pCard, isFinalRound);

        let contVal = 0;
        if (!isFinalRound) {
          for (let dIdx = 0; dIdx < remMenu.length; dIdx++) {
            const nextDrink = remMenu[dIdx];
            const nextRem = remMenu.filter((_, idx) => idx !== dIdx);
            contVal += solveState(nextXiHand, nextPlHand, nextRem, nextDrink, res.nextPot, res.nextXiBonus, res.nextPlBonus);
          }
          contVal /= remMenu.length;
        }
        M[i][j] = res.deltaScore + contVal;
      }
    }

    const eq = solveZeroSumExact(M);
    if (eq.gap > maxGap) maxGap = eq.gap;
    memoValue.set(key, eq.value);
    table[key] = roundProbs3(eq.p);
    return eq.value;
  }

  const startHand = [0, 1, 2, 3];
  const allDrinks = [1, 2, 3];
  let r1ValueSum = 0;
  for (const d of allDrinks) {
    const rem = allDrinks.filter(x => x !== d);
    r1ValueSum += solveState(startHand, startHand, rem, d, 0, 0, 0);
  }
  const r1AvgValue = r1ValueSum / allDrinks.length;

  const outObj = {
    meta: {
      version: 1,
      game: 'small-tide',
      states: Object.keys(table).length,
      r1AvgValue: Number(r1AvgValue.toFixed(6)),
      maxSaddleGap: Number(maxGap.toFixed(8))
    },
    table
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const jsonStr = JSON.stringify(outObj);
  fs.writeFileSync(OUT_PATH, jsonStr, 'utf8');

  const bytes = Buffer.byteLength(jsonStr, 'utf8');
  console.log('[small-tide] states=' + outObj.meta.states + ' r1AvgValue=' + outObj.meta.r1AvgValue + ' maxGap=' + outObj.meta.maxSaddleGap + ' bytes=' + bytes);
  if (Math.abs(r1AvgValue) > 1e-4) {
    throw new Error('Round 1 symmetry check failed: r1AvgValue=' + r1AvgValue);
  }
  if (maxGap > 5e-4) {
    throw new Error('Max saddle gap too large: ' + maxGap);
  }
  if (bytes >= 51200) {
    throw new Error('small-tide.json exceeds 50 KB budget: ' + bytes);
  }
}

main();
