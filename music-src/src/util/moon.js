const SYNODIC = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 864e5;

/**
 * Compute real lunar phase for a given date.
 * @param {Date} [date]
 */
export function moonPhase(date = new Date()) {
  const days = date.getTime() / 864e5 - REF_NEW_MOON;
  const phase = ((days / SYNODIC) % 1 + 1) % 1;
  const illum = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  const names = ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'];
  return { phase, illum, name: names[Math.round(phase * 8) % 8] };
}
