export const LAYOUT = {
  horizonSea: 0.58,
  sideMargin: 0.04,
  kbMinPx: 64,
  kbVh: 0.11,
  kbMaxPx: 120,
  progressPx: 32
};

export const AUDIO = {
  dry: 0.80,
  wet: 0.22,
  irSeconds: 3.2,
  irDecay: 0.55,
  irPreDelay: 0.02,
  maxVoices: 96,
  attackSec: 0.003,
  releaseTau: 0.08,
  releaseTailSec: 1.2,
  retriggerTau: 0.03,
  noDamperFrom: 89,
  panSpread: 0.35,
  velGamma: 1.7,
  cutoffBase: 700,
  cutoffOctaves: 4.6,
  compThreshold: -14,
  compRatio: 3,
  compKnee: 10,
  compAttack: 0.01,
  compRelease: 0.25,
  ambienceDb: -32,
  maxTrimSec: 8,
  mobileTrimSec: 6,
  fadeTrimSec: 0.5,
  loaderConcurrency: 6,
  loaderTimeoutMs: 20000
};

export const TIME = {
  tickMs: 25,
  lookahead: 0.12,
  lookaheadHidden: 2.0,
  chordWindow: 0.03,
  seekFadeTau: 0.06,
  resumeSkipSec: 1.0,
  introDuration: 2.4,
  interludeDuration: 4.5,
  endingDelay: 1.5,
  autoNextDelay: 8.0
};

export const VIS = {
  rippleTau: 0.6,
  rippleAspectNear: 0.22,
  rippleAspectFar: 0.10,
  horizonEnergyTau: 0.6,
  flashTau: 0.25,
  melodyRise: 0.012,
  melodyLife: 12,
  melodyFade: 4,
  melodyLinkGap: 1.6,
  columnSpeed: 0.12,
  bloomThreshold: 0.24,
  bloomStrength: 0.72,
  grain: 0.009,
  vignette: 0.22,
  viewMorphSec: 1.4,
  reducedMorphSec: 0.4,
  keyReleaseMs: 280,
  swellSpeed: 0.08,
  swellLife: 4.0,
  warmthTau: 3.0,
  pedalAttack: 0.15,
  pedalRelease: 0.4,
  stillAttack: 1.5,
  stillRelease: 0.3
};

export const ANALYSIS = {
  keyWindow: 4,
  keyHop: 1,
  densityBins: 240,
  densityStep: 0.5,
  climaxPct: 0.88,
  climaxMinGap: 25,
  climaxMaxCount: 3,
  climaxEdgeSec: 10,
  restMin: 2,
  flatStd: 0.03,
  melodyMinMidi: 60,
  melodyMinGap: 0.08,
  maxFileBytes: 5 * 1024 * 1024
};

export const PALETTES = {
  moon: {
    label: '月白',
    skyTop: [5 / 255, 8 / 255, 17 / 255],
    skyHorizon: [14 / 255, 29 / 255, 53 / 255],
    horizonGlow: [36 / 255, 64 / 255, 107 / 255],
    seaTop: [9 / 255, 21 / 255, 38 / 255],
    seaDeep: [3 / 255, 6 / 255, 11 / 255],
    primary: [244 / 255, 235 / 255, 217 / 255],
    secondary: [169 / 255, 201 / 255, 255 / 255],
    climax: [255 / 255, 184 / 255, 108 / 255]
  },
  avid: {
    label: '苍蓝',
    skyTop: [4 / 255, 7 / 255, 16 / 255],
    skyHorizon: [11 / 255, 33 / 255, 66 / 255],
    horizonGlow: [30 / 255, 78 / 255, 140 / 255],
    seaTop: [7 / 255, 22 / 255, 44 / 255],
    seaDeep: [2 / 255, 5 / 255, 10 / 255],
    primary: [144 / 255, 236 / 255, 255 / 255],
    secondary: [91 / 255, 155 / 255, 255 / 255],
    climax: [255 / 255, 77 / 255, 109 / 255]
  },
  crimson: {
    label: '暮绯',
    skyTop: [7 / 255, 6 / 255, 15 / 255],
    skyHorizon: [28 / 255, 17 / 255, 43 / 255],
    horizonGlow: [82 / 255, 35 / 255, 68 / 255],
    seaTop: [17 / 255, 11 / 255, 28 / 255],
    seaDeep: [4 / 255, 3 / 255, 8 / 255],
    primary: [255 / 255, 194 / 255, 166 / 255],
    secondary: [155 / 255, 178 / 255, 255 / 255],
    climax: [255 / 255, 107 / 255, 87 / 255]
  },
  shinkai: {
    label: '星穹',
    skyTop: [4 / 255, 9 / 255, 26 / 255],
    skyHorizon: [18 / 255, 46 / 255, 84 / 255],
    horizonGlow: [74 / 255, 50 / 255, 96 / 255],
    seaTop: [10 / 255, 29 / 255, 54 / 255],
    seaDeep: [3 / 255, 7 / 255, 16 / 255],
    primary: [232 / 255, 246 / 255, 255 / 255],
    secondary: [140 / 255, 224 / 255, 255 / 255],
    climax: [255 / 255, 158 / 255, 199 / 255]
  }
};

export const COLORS = {
  skyTop: [6 / 255, 9 / 255, 17 / 255],
  skyHorizon: [14 / 255, 23 / 255, 38 / 255],
  seaTop: [10 / 255, 19 / 255, 32 / 255],
  seaDeep: [4 / 255, 7 / 255, 12 / 255],
  ivory: [237 / 255, 230 / 255, 214 / 255],
  coolLight: [220 / 255, 227 / 255, 230 / 255],
  warmLight: [242 / 255, 230 / 255, 207 / 255],
  glass: [143 / 255, 184 / 255, 180 / 255],
  amber: [217 / 255, 168 / 255, 108 / 255],
  aurora: [140 / 255, 59 / 255, 74 / 255]
};

export const SAMPLE_NOTES = [
  { name: 'A0', midi: 21 },
  { name: 'C1', midi: 24 },
  { name: 'Ds1', midi: 27 },
  { name: 'Fs1', midi: 30 },
  { name: 'A1', midi: 33 },
  { name: 'C2', midi: 36 },
  { name: 'Ds2', midi: 39 },
  { name: 'Fs2', midi: 42 },
  { name: 'A2', midi: 45 },
  { name: 'C3', midi: 48 },
  { name: 'Ds3', midi: 51 },
  { name: 'Fs3', midi: 54 },
  { name: 'A3', midi: 57 },
  { name: 'C4', midi: 60 },
  { name: 'Ds4', midi: 63 },
  { name: 'Fs4', midi: 66 },
  { name: 'A4', midi: 69 },
  { name: 'C5', midi: 72 },
  { name: 'Ds5', midi: 75 },
  { name: 'Fs5', midi: 78 },
  { name: 'A5', midi: 81 },
  { name: 'C6', midi: 84 },
  { name: 'Ds6', midi: 87 },
  { name: 'Fs6', midi: 90 },
  { name: 'A6', midi: 93 },
  { name: 'C7', midi: 96 },
  { name: 'Ds7', midi: 99 },
  { name: 'Fs7', midi: 102 },
  { name: 'A7', midi: 105 },
  { name: 'C8', midi: 108 }
];

export const COPY = {
  title: '夜潮',
  gatePrompt: '夜深了，戴上耳机。',
  gateButton: '轻触开始',
  loading: '正在为钢琴调音',
  programTitle: '今夜曲目',
  localGroup: '此刻',
  openFile: '打开本地曲谱',
  dropHint: '也可以把 .mid 文件直接拖进来',
  privacyNote: '曲谱只在你的浏览器里演奏，不会上传。',
  dropping: '松手，交给海。',
  errInvalid: '这不是一份曲谱',
  errEmpty: '这份曲谱里没有钢琴的声音',
  errTooLarge: '曲谱太大了（上限 5MB）',
  humanizeNote: '这份曲谱的力度很平，已经轻轻润色过。',
  playRawBtn: '原样演奏',
  playHint: '试着按下 A S D F',
  midiConnected: '已连接 {name}',
  pureHint: 'Esc 离开',
  endingStats: '此曲共 {notes} 个音符，历时 {dur}',
  saveStarmap: '留下这一夜的星图',
  audioError: '声音没有出来，轻触重试',
  noWebGL2: '这片海暂时无法在你的浏览器里显现，但琴声仍在。'
};
