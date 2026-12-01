import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const fontsDir = path.join(root, 'public', 'fonts');
const scratchDir = path.join(root, '.font-cache');
fs.mkdirSync(fontsDir, { recursive: true });
fs.mkdirSync(scratchDir, { recursive: true });

// 收集 10.7 文案表 + tracks.json + 基础拉丁/数字/标点字符
const tracksJson = fs.readFileSync(path.join(root, 'public', 'tracks.json'), 'utf8');
const tracks = JSON.parse(tracksJson);

const copyChars = [
  '夜潮', 'jiayulee', '夜深了，戴上耳机。', '轻触开始', '正在为钢琴调音',
  '今夜曲目', '此刻', '打开本地曲谱', '也可以把 .mid 文件直接拖进来',
  '曲谱只在你的浏览器里演奏，不会上传。', '松手，交给海。', '这不是一份曲谱',
  '这份曲谱里没有钢琴的声音', '曲谱太大了（上限 5MB）', '个声部，个音符，',
  '这份曲谱的力度很平，已经轻轻润色过。〔原样演奏〕', '试着按下 A S D F',
  '已连接', 'Esc 离开', '此曲共 个音符，历时', '留下这一夜的星图',
  '今夜 新月 娥眉月 上弦月 盈凸月 满月 亏凸月 下弦月 残月',
  '声音没有出来，轻触重试', '这片海暂时无法在你的浏览器里显现，但琴声仍在。',
  '音量 海浪声 慢一点 入眠定时 关 15 30 60 分钟 耳机延迟 试听 和声辅助 连续播放 关于与致谢 视觉色调 自动 月白 苍蓝 暮绯 星穹',
  '全部 ACG 臻选 古典 夜曲 常备曲目',
  '快捷键 播放暂停 跳转 上一首 下一首 切换海琴视图 节目单 纯净模式 退出 静音 帮助',
  '返回 博客 未知作者 本地曲谱 调性 采样 来源 致谢 授权 字体',
  'Salamander Grand Piano V3 Alexander Holm Bernd Krüger piano-midi.de CC BY 3.0 BY-SA DE SIL OFL 1.1',
  '0123456789′″.:,;-—·/()[]{}!?@#$%^&*+=~♭♯♮',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
].join(' ');

const trackText = tracks
  .map(t => `${t.title || ''} ${t.titleLatin || ''} ${t.composer || ''} ${t.composerZh || ''} ${t.key || ''} ${t.year || ''}`)
  .join(' ');

const allChars = Array.from(new Set((copyChars + trackText).split(''))).join('');
const charsFile = path.join(scratchDir, 'chars.txt');
fs.writeFileSync(charsFile, allChars, 'utf8');

const monoChars = '0123456789′″.:-♭♯/#, ';
const monoFile = path.join(scratchDir, 'mono-chars.txt');
fs.writeFileSync(monoFile, monoChars, 'utf8');

const fontSources = [
  {
    name: 'cormorant-garamond-400-italic.woff2',
    url: 'https://github.com/google/fonts/raw/main/ofl/cormorantgaramond/CormorantGaramond-Italic%5Bwght%5D.ttf',
    unicodesFile: charsFile,
    extraArgs: []
  },
  {
    name: 'cormorant-garamond-500.woff2',
    url: 'https://github.com/google/fonts/raw/main/ofl/cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf',
    unicodesFile: charsFile,
    extraArgs: []
  },
  {
    name: 'ibm-plex-mono-400.woff2',
    url: 'https://github.com/google/fonts/raw/main/ofl/ibmplexmono/IBMPlexMono-Regular.ttf',
    unicodesFile: monoFile,
    extraArgs: []
  }
];

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': 'yechao-font-subset' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}

let totalBytes = 0;
for (const item of fontSources) {
  const ttfPath = path.join(scratchDir, item.name.replace('.woff2', '.ttf'));
  const outPath = path.join(fontsDir, item.name);
  try {
    if (!fs.existsSync(ttfPath)) {
      console.log(`Downloading ${item.url}...`);
      await download(item.url, ttfPath);
    }
    execFileSync(
      'python',
      [
        '-m',
        'fontTools.subset',
        ttfPath,
        `--text-file=${item.unicodesFile}`,
        '--flavor=woff2',
        `--output-file=${outPath}`,
        '--layout-features=kern,liga',
        ...item.extraArgs
      ],
      { stdio: 'inherit' }
    );
    const size = fs.statSync(outPath).size;
    totalBytes += size;
    console.log(`[OK] ${item.name}: ${(size / 1024).toFixed(1)} KB`);
  } catch (err) {
    console.warn(`[WARN] Skip ${item.name}: ${err.message}`);
  }
}

// 尝试从 Google Fonts CSS 拉取 Noto Serif SC 300 的中文子集，或使用已有本地字体子集
try {
  const subsetText = encodeURIComponent(Array.from(new Set(allChars.match(/[\u4E00-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/g) || [])).join(''));
  const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@300&text=${subsetText}`;
  const res = await fetch(cssUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
    }
  });
  if (res.ok) {
    const css = await res.text();
    const m = css.match(/url\((https:\/\/[^)]+\.woff2)\)/);
    if (m) {
      const outPath = path.join(fontsDir, 'noto-serif-sc-300.woff2');
      await download(m[1], outPath);
      const size = fs.statSync(outPath).size;
      totalBytes += size;
      console.log(`[OK] noto-serif-sc-300.woff2: ${(size / 1024).toFixed(1)} KB`);
    }
  }
} catch (err) {
  console.warn(`[WARN] Noto Serif SC subset skipped: ${err.message}`);
}

fs.rmSync(scratchDir, { recursive: true, force: true });
console.log(`Total font subset size: ${(totalBytes / 1024).toFixed(1)} KB`);
