/* ==========================================================================
   《零时海吧》统一词库与构建数据加载器 (lore-store.js)
   - 加载 /midnight-bar/data/lore.json 与 /midnight-bar/data/blog-feed.json
   - 提供安全路径取值 get(path) 与模板插值 fmt(path, vars)，确保 JS 不硬编码中文台词
   ========================================================================== */
(function (root) {
  'use strict';

  var BUILD_VER = '7d9b72ff4e';
  var loreData = null;
  var feedData = null;
  var loadPromise = null;

  function withVer(url) {
    if (!BUILD_VER || BUILD_VER === '__' + 'MB_VER__') return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(BUILD_VER);
  }

  function fetchJsonSafe(url) {
    if (typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(url, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .catch(function () {
        return null;
      });
  }

  function loadAll(basePrefix) {
    if (loadPromise) return loadPromise;
    var prefix = typeof basePrefix === 'string' ? basePrefix : 'data/';
    loadPromise = Promise.all([
      fetchJsonSafe(withVer(prefix + 'lore.json')),
      fetchJsonSafe(withVer(prefix + 'blog-feed.json'))
    ]).then(function (results) {
      loreData = results[0] || {};
      feedData = results[1] || {};
      return { lore: loreData, feed: feedData };
    });
    return loadPromise;
  }

  function getByPath(obj, pathStr) {
    if (!obj || !pathStr) return undefined;
    var parts = String(pathStr).split('.');
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function get(pathStr, fallback) {
    var val = getByPath(loreData, pathStr);
    return val === undefined ? fallback : val;
  }

  function formatStr(tpl, vars) {
    var s = String(tpl == null ? '' : tpl);
    if (!vars || typeof vars !== 'object') return s;
    return s.replace(/\{([a-zA-Z0-9_]+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) && vars[k] != null ? String(vars[k]) : m;
    });
  }

  function fmt(pathStr, vars, fallback) {
    var tpl = get(pathStr, fallback != null ? fallback : '');
    return formatStr(tpl, vars);
  }

  function getFeed() {
    return feedData || {};
  }

  function getLore() {
    return loreData || {};
  }

  function setLoreForTest(loreObj, feedObj) {
    loreData = loreObj || {};
    if (feedObj) feedData = feedObj;
  }

  var api = {
    loadAll: loadAll,
    get: get,
    fmt: fmt,
    formatStr: formatStr,
    getFeed: getFeed,
    getLore: getLore,
    setLoreForTest: setLoreForTest
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MidnightLore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
