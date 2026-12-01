/**
 * Format seconds as m′ss″
 * @param {number} sec
 */
export function formatPrimeDuration(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0′00″';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}′${String(s).padStart(2, '0')}″`;
}

/**
 * Simple deterministic 32-bit FNV-1a + Mulberry32 seeded PRNG
 * @param {string} seedStr
 */
export function createSeededRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
