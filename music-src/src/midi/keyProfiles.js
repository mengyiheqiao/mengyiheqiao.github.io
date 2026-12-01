export const KK_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
export const KK_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export const KEY_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

function pearson(x, y) {
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  const n = x.length;
  for (let i = 0; i < n; i += 1) {
    sx += x[i];
    sy += y[i];
  }
  const mx = sx / n;
  const my = sy / n;
  for (let i = 0; i < n; i += 1) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const denom = Math.sqrt(sxx * syy);
  return denom > 1e-9 ? sxy / denom : 0;
}

const PROFILES = [];
for (let k = 0; k < 12; k += 1) {
  const maj = new Array(12);
  const min = new Array(12);
  for (let pc = 0; pc < 12; pc += 1) {
    const idx = (pc - k + 12) % 12;
    maj[pc] = KK_MAJOR[idx];
    min[pc] = KK_MINOR[idx];
  }
  PROFILES.push({ tonic: k, mode: 'major', vec: maj });
  PROFILES.push({ tonic: k, mode: 'minor', vec: min });
}

/**
 * Estimate key from a 12-bin pitch-class histogram.
 * @param {Float64Array|number[]} hist
 */
export function detectKey(hist) {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += hist[i];
  if (sum <= 0) {
    return { tonic: 0, mode: 'major', conf: 0 };
  }

  let r1 = -2;
  let r2 = -2;
  let best = PROFILES[0];

  for (const prof of PROFILES) {
    const r = pearson(hist, prof.vec);
    if (r > r1) {
      r2 = r1;
      r1 = r;
      best = prof;
    } else if (r > r2) {
      r2 = r;
    }
  }

  return {
    tonic: best.tonic,
    mode: best.mode,
    conf: Math.max(0, r1 - r2)
  };
}
