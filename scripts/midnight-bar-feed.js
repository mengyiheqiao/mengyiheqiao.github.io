'use strict';

/**
 * Hexo 构建期数据生成器：为《零时海吧》自动输出零后端动态数据
 * 1. /midnight-bar/data/blog-feed.json：最新 5 篇文章、Now 页面状态、/music/ 曲单、公开年份记忆
 * 2. /midnight-bar/data/lore.json：编译自 source/_data/midnight-bar-lore.yml
 *
 * 隐私硬红线（v2.1 第 0 节）：
 * - 绝不读取任何桌面目录（尤其是 Desktop/将军蒸馏/）。
 * - source/_data/private/ 已加入 .gitignore；公开构建默认完全跳过，
 *   仅在显式开启本地环境变量 MIDNIGHT_BAR_INCLUDE_PRIVATE=1 且文件存在时才读取。
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

let cachedBuildVer = null;

function computeMidnightBarVersion(baseDir) {
  const hash = crypto.createHash('sha256');
  const mbDir = path.join(baseDir, 'source', 'midnight-bar');
  const fixedFiles = [
    path.join(mbDir, 'index.html'),
    path.join(mbDir, 'blog-resident.css'),
    path.join(mbDir, 'blog-resident.js'),
    path.join(mbDir, 'diary', 'index.html'),
    path.join(mbDir, 'diary', 'style.css'),
    path.join(mbDir, 'diary', 'app.js'),
    path.join(baseDir, 'source', '_data', 'midnight-bar-lore.yml'),
    path.join(baseDir, 'source', 'now', 'index.md'),
    path.join(baseDir, 'source', 'music', 'tracks.json')
  ];

  for (const sub of ['css', 'js', 'tide', 'tide/ai']) {
    const dir = path.join(mbDir, sub);
    if (fs.existsSync(dir)) {
      const names = fs.readdirSync(dir).sort();
      for (const name of names) {
        if (name.endsWith('.css') || name.endsWith('.js') || name.endsWith('.json')) {
          fixedFiles.push(path.join(dir, name));
        }
      }
    }
  }

  for (const filePath of fixedFiles) {
    if (!fs.existsSync(filePath)) continue;
    hash.update(path.relative(baseDir, filePath).replace(/\\/g, '/'));
    hash.update('\0');
    hash.update(fs.readFileSync(filePath));
    hash.update('\0');
  }

  return hash.digest('hex').slice(0, 10);
}

function getBuildVersion(baseDir) {
  if (!cachedBuildVer) {
    cachedBuildVer = computeMidnightBarVersion(baseDir);
  }
  return cachedBuildVer;
}

async function readRouteUtf8(route, routePath) {
  const stream = route.get(routePath);
  if (!stream) return null;
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

function collapseWs(str) {
  return String(str || '').replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

function stripHtml(html) {
  return collapseWs(
    String(html || '')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\{%[\s\S]*?%\}/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
  );
}

function parseNowPage(baseDir) {
  const nowFile = path.join(baseDir, 'source', 'now', 'index.md');
  if (!fs.existsSync(nowFile)) {
    return { updated: '', intro: '', summary: '', cards: [] };
  }
  const raw = fs.readFileSync(nowFile, 'utf8');
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const updatedMatch = body.match(/最后更新[:：]\s*([^<\n]+)/);
  const updated = updatedMatch ? collapseWs(stripHtml(updatedMatch[1])) : '';
  const introMatch = body.match(/<div class="now-intro">([\s\S]*?)<\/div>/i);
  const intro = introMatch ? stripHtml(introMatch[1]) : '';

  const cards = [];
  const secRe = /<section class="now-card">([\s\S]*?)<\/section>/gi;
  let m = secRe.exec(body);
  while (m) {
    const titleM = m[1].match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const pM = m[1].match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const title = titleM ? stripHtml(titleM[1]) : '';
    const content = pM ? stripHtml(pM[1]) : '';
    if (title || content) {
      cards.push({ title, content });
    }
    m = secRe.exec(body);
  }

  const firstParts = cards.slice(0, 2).map(c => (c.title && c.content ? `${c.title}：${c.content}` : (c.content || c.title)));
  const summary = collapseWs(firstParts.join(' / ').replace(/[，,]\s*$/, '')) || intro;

  return { updated, intro, summary, cards };
}

function parseMusicTracks(baseDir) {
  const tracksFile = path.join(baseDir, 'source', 'music', 'tracks.json');
  if (!fs.existsSync(tracksFile)) return [];
  try {
    const list = JSON.parse(fs.readFileSync(tracksFile, 'utf8'));
    if (!Array.isArray(list)) return [];
    return list
      .filter(item => item && item.id && item.file)
      .map(item => ({
        id: String(item.id),
        title: String(item.title || item.id),
        titleLatin: String(item.titleLatin || ''),
        composer: String(item.composerZh || item.composer || ''),
        file: '/music/' + String(item.file).replace(/^\/+/, ''),
        serious: item.id === 'this-game-animenz',
        night: !!item.night
      }));
  } catch (e) {
    return [];
  }
}

function loadYamlSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    const yaml = require('js-yaml');
    return yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return null;
  }
}

function formatDate(d) {
  if (!d) return '';
  if (typeof d.format === 'function') return d.format('YYYY-MM-DD');
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const da = String(dt.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

hexo.extend.generator.register('midnight-bar-feed', function midnightBarFeedGenerator(locals) {
  const baseDir = hexo.base_dir;
  const posts = (locals.posts ? locals.posts.toArray() : [])
    .filter(p => p && p.published !== false && !p.password)
    .sort((a, b) => (b.date ? b.date.valueOf() : 0) - (a.date ? a.date.valueOf() : 0));

  const latestPosts = posts.slice(0, 5).map(p => {
    const dateStr = formatDate(p.date);
    return {
      title: String(p.title || ''),
      date: dateStr,
      year: dateStr ? dateStr.slice(0, 4) : '',
      path: '/' + String(p.path || '').replace(/^\/+/, '')
    };
  });

  // 按年份整理公开博客记忆（供第三层秘密抽屉公开构建使用）
  const yearMap = new Map();
  for (const p of posts) {
    const dateStr = formatDate(p.date);
    const year = dateStr ? dateStr.slice(0, 4) : '';
    if (!year) continue;
    if (!yearMap.has(year)) yearMap.set(year, []);
    const bucket = yearMap.get(year);
    if (bucket.length < 2) {
      bucket.push({
        title: String(p.title || ''),
        date: dateStr,
        path: '/' + String(p.path || '').replace(/^\/+/, '')
      });
    }
  }
  const yearMemories = Array.from(yearMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, items]) => ({ year, count: posts.filter(p => formatDate(p.date).startsWith(year)).length, items }));

  const nowInfo = parseNowPage(baseDir);
  const musicTracks = parseMusicTracks(baseDir);

  // 私人抽屉条目默认永不进入公开构建（source/_data/private/ 已 gitignore）
  let privateDrawerEntries = [];
  if (process.env.MIDNIGHT_BAR_INCLUDE_PRIVATE === '1') {
    const privPath = path.join(baseDir, 'source', '_data', 'private', 'drawer.yml');
    const privData = loadYamlSafe(privPath);
    if (privData && Array.isArray(privData.entries)) {
      privateDrawerEntries = privData.entries;
    }
  }

  const blogFeed = {
    generatedAt: formatDate(new Date()),
    totalPosts: posts.length,
    latestPosts,
    yearMemories,
    now: nowInfo,
    musicTracks,
    privateDrawerEntries
  };

  // 编译 source/_data/midnight-bar-lore.yml -> /midnight-bar/data/lore.json
  const loreFromHexo = locals.data && locals.data['midnight-bar-lore'];
  const loreData = loreFromHexo || loadYamlSafe(path.join(baseDir, 'source', '_data', 'midnight-bar-lore.yml')) || {};

  return [
    {
      path: 'midnight-bar/data/blog-feed.json',
      data: JSON.stringify(blogFeed, null, 2)
    },
    {
      path: 'midnight-bar/data/lore.json',
      data: JSON.stringify(loreData, null, 2)
    }
  ];
});

// 每次构建重新计算内容哈希，确保修改代码/样式/台词后自动刷新浏览器与 CDN 缓存
hexo.extend.filter.register('before_generate', function resetMidnightBarVersion() {
  cachedBuildVer = computeMidnightBarVersion(hexo.base_dir);
});

// 自动为博客所有 HTML 页面中注入的 blog-resident.css/js 写入当前构建版本号
hexo.extend.filter.register('after_render:html', function stampResidentAssets(html) {
  if (typeof html !== 'string' || !html.includes('/midnight-bar/blog-resident.')) return html;
  const ver = getBuildVersion(hexo.base_dir);
  return html.replace(
    /((?:href|src)=["'])(\/midnight-bar\/blog-resident\.(?:css|js))(?:\?[^"']*)?(["'])/g,
    `$1$2?v=${ver}$3`
  );
});

// 自动为 skip_render 的 midnight-bar 入口页、iframe 地址、子脚本/样式和 JSON 拉取打上同批次版本号
hexo.extend.filter.register('after_generate', async function stampMidnightBarRoutes() {
  const route = this.route;
  const ver = getBuildVersion(this.base_dir);

  // 只在文章的最终页面加邀请，正文、摘要、搜索和 RSS 均不包含场景文案。
  const lore = JSON.parse(await readRouteUtf8(route, 'midnight-bar/data/lore.json') || '{}');
  const visit = lore.articleVisit;
  if (visit && visit.id === 'ghost-story' && visit.invitation && /^\/[\w\u4e00-\u9fff/-]+\/$/.test(visit.path)) {
    const postPath = visit.path.slice(1) + 'index.html';
    const post = await readRouteUtf8(route, postPath);
    if (post && !post.includes('id="mb-article-visit"')) {
      const text = visit.invitation.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const link = '<a id="mb-article-visit" href="/midnight-bar/" data-scene="' + visit.id +
        '" data-post="' + visit.path + '">' + text + '</a>';
      const marked = post.replace(/<article\b[^>]*\bid="article-container"[^>]*>[\s\S]*?<\/article>/,
        article => article + link);
      if (marked !== post) route.set(postPath, marked);
    }
  }

  const indexHtml = await readRouteUtf8(route, 'midnight-bar/index.html');
  if (indexHtml != null) {
    const stampedHtml = indexHtml.replace(
      /((?:href|src)=["'])((?:css|js)\/[^"'?]+\.(?:css|js))(?:\?[^"']*)?(["'])/g,
      `$1$2?v=${ver}$3`
    );
    route.set('midnight-bar/index.html', stampedHtml);
  }

  const diaryHtml = await readRouteUtf8(route, 'midnight-bar/diary/index.html');
  if (diaryHtml != null) {
    const stampedDiary = diaryHtml.replace(
      /((?:href|src)=["'])(\.\/(?:style\.css|app\.js))(?:\?[^"']*)?(["'])/g,
      `$1$2?v=${ver}$3`
    );
    route.set('midnight-bar/diary/index.html', stampedDiary);
  }

  for (const scriptRoute of ['midnight-bar/blog-resident.js', 'midnight-bar/js/lore-store.js', 'midnight-bar/js/app.js', 'midnight-bar/tide/tide.js', 'midnight-bar/diary/app.js']) {
    const jsText = await readRouteUtf8(route, scriptRoute);
    if (jsText != null && jsText.includes('__MB_VER__')) {
      route.set(scriptRoute, jsText.replace(/__MB_VER__/g, ver));
    }
  }
});
