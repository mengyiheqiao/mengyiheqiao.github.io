'use strict';

/**
 * Hexo 构建期数据生成器：为沈知岚的《十一的窗台》输出静态数据与版本号
 * - /zhilan/data/windowsill.json：编译自 source/_data/zhilan-windowsill.yml
 * - /zhilan/data/neighbor-feed.json：读取主站公开最新文章与 Now 页状态
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

let cachedZhilanVer = null;

function computeZhilanVersion(baseDir) {
  const hash = crypto.createHash('sha256');
  const zlDir = path.join(baseDir, 'source', 'zhilan');
  const files = [
    path.join(baseDir, 'source', '_data', 'zhilan-windowsill.yml'),
    path.join(baseDir, 'source', 'now', 'index.md'),
    path.join(zlDir, 'index.html'),
    path.join(zlDir, 'style.css'),
    path.join(zlDir, 'app.js')
  ];

  for (const filePath of files) {
    if (!fs.existsSync(filePath)) continue;
    hash.update(path.relative(baseDir, filePath).replace(/\\/g, '/'));
    hash.update('\0');
    hash.update(fs.readFileSync(filePath));
    hash.update('\0');
  }

  return hash.digest('hex').slice(0, 10);
}

function getZhilanVersion(baseDir) {
  if (!cachedZhilanVer) {
    cachedZhilanVer = computeZhilanVersion(baseDir);
  }
  return cachedZhilanVer;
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

function normalizeDateStr(raw) {
  const m = String(raw || '').match(/(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})/);
  if (!m) return '';
  return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
}

function formatDate(d) {
  if (!d) return '';
  if (typeof d.format === 'function') return d.format('YYYY-MM-DD');
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function parseNowSummary(baseDir) {
  const nowFile = path.join(baseDir, 'source', 'now', 'index.md');
  if (!fs.existsSync(nowFile)) return { updated: '', updatedDate: '', summary: '' };
  const raw = fs.readFileSync(nowFile, 'utf8');
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const updatedMatch = body.match(/最后更新[:：]\s*([^<\n]+)/);
  const updated = updatedMatch ? collapseWs(stripHtml(updatedMatch[1])) : '';
  const updatedDate = normalizeDateStr(updated);
  const introMatch = body.match(/<div class="now-intro">([\s\S]*?)<\/div>/i);
  const intro = introMatch ? stripHtml(introMatch[1]) : '';

  const parts = [];
  const secRe = /<section class="now-card">([\s\S]*?)<\/section>/gi;
  let m = secRe.exec(body);
  while (m && parts.length < 2) {
    const titleM = m[1].match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const pM = m[1].match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const title = titleM ? stripHtml(titleM[1]) : '';
    const content = pM ? stripHtml(pM[1]) : '';
    if (title || content) {
      parts.push(title && content ? `${title}：${content}` : (content || title));
    }
    m = secRe.exec(body);
  }

  return {
    updated,
    updatedDate,
    summary: collapseWs(parts.join(' / ').replace(/[，,]\s*$/, '')) || intro
  };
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

hexo.extend.generator.register('zhilan-feed', function zhilanFeedGenerator(locals) {
  const baseDir = hexo.base_dir;
  const posts = (locals.posts ? locals.posts.toArray() : [])
    .filter(p => p && p.published !== false && !p.password)
    .sort((a, b) => (b.date ? b.date.valueOf() : 0) - (a.date ? a.date.valueOf() : 0));

  const latestPosts = posts.slice(0, 5).map(p => ({
    title: String(p.title || ''),
    date: formatDate(p.date),
    path: '/' + String(p.path || '').replace(/^\/+/, '')
  }));

  const nowInfo = parseNowSummary(baseDir);
  const newestPostDate = latestPosts[0] && latestPosts[0].date ? latestPosts[0].date : '';
  let lastActivityDate = newestPostDate;
  if (nowInfo.updatedDate && (!lastActivityDate || nowInfo.updatedDate > lastActivityDate)) {
    lastActivityDate = nowInfo.updatedDate;
  }

  const windowsillFromHexo = locals.data && locals.data['zhilan-windowsill'];
  const windowsillData = windowsillFromHexo || loadYamlSafe(path.join(baseDir, 'source', '_data', 'zhilan-windowsill.yml')) || {};

  const neighborFeed = {
    generatedAt: formatDate(new Date()),
    lastActivityDate,
    latestPosts,
    now: {
      updated: nowInfo.updated,
      summary: nowInfo.summary
    }
  };

  return [
    {
      path: 'zhilan/data/windowsill.json',
      data: JSON.stringify(windowsillData, null, 2)
    },
    {
      path: 'zhilan/data/neighbor-feed.json',
      data: JSON.stringify(neighborFeed, null, 2)
    }
  ];
});

hexo.extend.filter.register('before_generate', function resetZhilanVersion() {
  cachedZhilanVer = computeZhilanVersion(hexo.base_dir);
});

hexo.extend.filter.register('after_generate', async function stampZhilanRoutes() {
  const route = this.route;
  const ver = getZhilanVersion(this.base_dir);

  const indexHtml = await readRouteUtf8(route, 'zhilan/index.html');
  if (indexHtml != null) {
    const stampedHtml = indexHtml.replace(
      /((?:href|src)=["'])(\.\/(?:style\.css|app\.js))(?:\?[^"']*)?(["'])/g,
      `$1$2?v=${ver}$3`
    );
    route.set('zhilan/index.html', stampedHtml);
  }

  const appJs = await readRouteUtf8(route, 'zhilan/app.js');
  if (appJs != null && appJs.includes('__ZL_VER__')) {
    route.set('zhilan/app.js', appJs.replace(/__ZL_VER__/g, ver));
  }
});
