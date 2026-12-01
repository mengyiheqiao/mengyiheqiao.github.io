'use strict';

function stripContent(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ');
}

function countParts(content) {
  const text = stripContent(content);
  const cnMatches = text.match(/[\u4E00-\u9FA5\u3400-\u4DBF\uF900-\uFAFF]/g);
  const enMatches = text
    .replace(/[\u4E00-\u9FA5\u3400-\u4DBF\uF900-\uFAFF]/g, ' ')
    .match(/[A-Za-z0-9_]+(?:['’-][A-Za-z0-9_]+)*/g);
  return {
    cn: cnMatches ? cnMatches.length : 0,
    en: enMatches ? enMatches.length : 0
  };
}

function formatCount(total) {
  if (total < 1000) {
    return String(total);
  }
  return `${Math.round(total / 100) / 10}k`;
}

hexo.extend.helper.register('wordcount', function wordcountHelper(content) {
  const { cn, en } = countParts(content);
  return formatCount(cn + en);
});

hexo.extend.helper.register('min2read', function min2readHelper(content, opts) {
  const { cn = 350, en = 160 } = opts || {};
  const counts = countParts(content);
  const minutes = Math.round(counts.cn / cn + counts.en / en);
  return minutes < 1 ? 1 : minutes;
});

hexo.extend.helper.register('totalcount', function totalcountHelper(site) {
  let total = 0;
  if (site && site.posts) {
    site.posts.forEach(post => {
      const { cn, en } = countParts(post.content);
      total += cn + en;
    });
  }
  return formatCount(total);
});
