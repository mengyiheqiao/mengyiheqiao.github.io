/* ==========================================================================
   《零时海吧》博客常驻居民脚本 (blog-resident.js)
   - 严格懒加载：侧边栏仅展示 1 张轻图 + 按需读取 tiny JSON (lore.json / blog-feed.json)
   - 立绘、采样、MIDI 与三层引擎仅在点击推门打开抽屉后加载
   - 所有中文台词来自 /midnight-bar/data/lore.json，JS 中不硬编码中文台词
   - 支持「清除记忆」按钮、7 天回访记忆、回眸/见将军后侧栏状态联动、PJAX 保活
   ========================================================================== */
(function () {
  'use strict';

  var EXCLUDED_PREFIXES = ['/midnight-bar', '/music', '/red-aurora', '/cidian', '/zhilan', '/fable'];
  for (var i = 0; i < EXCLUDED_PREFIXES.length; i++) {
    if (window.location.pathname.indexOf(EXCLUDED_PREFIXES[i]) === 0) return;
  }
  if (window.__midnightBarResidentInit) return;
  window.__midnightBarResidentInit = true;

  var BUILD_VER = '__MB_VER__';
  var PROFILE_KEY = 'midnightBar.v1';
  var LEGACY_MEM_KEY = 'jiayu_midnight_bar_v4';
  var LEGACY_SESS_KEY = 'jiayu_midnight_bar_session_v4';
  var ART_SRC = '/midnight-bar/assets/cg-xi-smile.webp';

  function withVer(url) {
    if (!BUILD_VER || BUILD_VER === '__' + 'MB_VER__') return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(BUILD_VER);
  }

  var cachedLore = null;
  var cachedFeed = null;
  var dataLoading = false;
  var clearedOverrideLine = null;
  var whisperIdx = 0;

  function formatStr(tpl, vars) {
    var s = String(tpl == null ? '' : tpl);
    if (!vars) return s;
    return s.replace(/\{([a-zA-Z0-9_]+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) && vars[k] != null ? String(vars[k]) : m;
    });
  }

  function getLocalDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function diffDays(aStr, bStr) {
    if (!aStr || !bStr) return 0;
    var a = aStr.split('-').map(Number);
    var b = bStr.split('-').map(Number);
    if (a.length !== 3 || b.length !== 3) return 0;
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
  }

  function readProfile() {
    try {
      var raw = localStorage.getItem(PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function readLegacyMem() {
    try {
      var raw = localStorage.getItem(LEGACY_MEM_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function readLegacySession() {
    try {
      var raw = sessionStorage.getItem(LEGACY_SESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function clearAllMemory() {
    try {
      localStorage.removeItem(PROFILE_KEY);
      localStorage.removeItem(LEGACY_MEM_KEY);
      sessionStorage.removeItem(LEGACY_SESS_KEY);
      sessionStorage.removeItem('midnightBar.visitCounted.v1');
    } catch (e) {}
    var frame = drawerEl && drawerEl.querySelector('iframe');
    if (frame && frame.contentWindow) {
      try {
        frame.contentWindow.postMessage({ type: 'midnight-bar:clear-memory' }, '*');
      } catch (e) {}
    }
  }

  function ensureDataLoaded(cb) {
    if (cachedLore && cachedFeed) {
      if (cb) cb();
      return;
    }
    if (dataLoading) return;
    dataLoading = true;

    Promise.all([
      fetch(withVer('/midnight-bar/data/lore.json'), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch(withVer('/midnight-bar/data/blog-feed.json'), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    ]).then(function (res) {
      cachedLore = res[0] || {};
      cachedFeed = res[1] || {};
      dataLoading = false;
      if (cb) cb();
    });
  }

  function pickXiCurrentActivity(xiLife) {
    if (!xiLife || !xiLife.scheduleByPeriod) return '';
    var now = new Date();
    var h = now.getHours();
    var key = 'lateNight';
    if (h >= 3 && h <= 5) key = 'dawn';
    else if (h >= 6 && h <= 9) key = 'morning';
    else if (h >= 10 && h <= 12) key = 'forenoon';
    else if (h >= 13 && h <= 17) key = 'afternoon';
    else if (h >= 18 && h <= 21) key = 'evening';
    var list = xiLife.scheduleByPeriod[key];
    if (!Array.isArray(list) || !list.length) return '';
    var seed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
    var picked = list[Math.abs(seed) % list.length];
    if (!picked || !picked.short) return '';
    return (xiLife.nowPrefix || '此刻 · ') + picked.short;
  }

  function buildTimeProfile() {
    var lore = cachedLore || {};
    var sb = lore.sidebar || {};
    var wh = sb.whispers || {};
    var st = sb.statusByTime || {};
    var feed = cachedFeed || {};
    var prof = readProfile() || {};
    var legacyMem = readLegacyMem();
    var legacySess = readLegacySession();

    var h = new Date().getHours();
    var statusText = '';
    var isDaytime = false;
    var lines = [];

    if (h >= 22 || h < 5) {
      statusText = st.lateNight || '';
      lines = (wh.lateNight || []).slice();
    } else if (h >= 18) {
      statusText = st.evening || '';
      lines = (wh.evening || []).slice();
    } else if (h >= 12) {
      statusText = st.afternoon || '';
      isDaytime = true;
      lines = (wh.afternoon || []).slice();
    } else {
      statusText = st.morning || '';
      isDaytime = true;
      lines = (wh.morning || []).slice();
    }

    // 博客构建期动态文章与 Now 联动
    if (feed.latestPosts && feed.latestPosts[0] && feed.latestPosts[0].title && wh.latestPostTemplate) {
      lines.unshift(formatStr(wh.latestPostTemplate, { title: feed.latestPosts[0].title }));
    }
    if (feed.now && feed.now.summary && wh.nowStatusTemplate) {
      lines.splice(1, 0, formatStr(wh.nowStatusTemplate, { summary: feed.now.summary }));
    }

    // 跨关进度与回访记忆优先级
    var daysSince = prof.lastVisit ? diffDays(prof.lastVisit, getLocalDateStr()) : 0;
    if (prof.l3Cleared && wh.afterGeneral) {
      lines.unshift(wh.afterGeneral);
    } else if (prof.l2ClearedDate && wh.afterGaze) {
      lines.unshift(wh.afterGaze);
    } else if (daysSince >= 7 && wh.longAbsence) {
      lines.unshift(wh.longAbsence);
    } else if (legacySess.studyOpened && wh.afterStudy) {
      lines.unshift(wh.afterStudy);
    } else if ((prof.l1Cleared || (legacyMem.wins || 0) > 0) && wh.afterWin) {
      lines.unshift(wh.afterWin);
    }

    if (clearedOverrideLine) {
      lines.unshift(clearedOverrideLine);
    }

    return {
      title: sb.title || '',
      openBtn: sb.openBtn || '',
      nextLineTitle: sb.nextLineTitle || '',
      clearBtnText: (lore.meta && lore.meta.clearMemoryBtn) || '',
      clearBtnTitle: sb.clearBtnTitle || '',
      fanDisclaimer: (lore.meta && lore.meta.fanDisclaimer) || '',
      currentActivity: pickXiCurrentActivity(lore.xiLife),
      diaryLinkText: (lore.xiLife && lore.xiLife.sidebarLinkText) || '',
      statusText: statusText,
      isDaytime: isDaytime,
      lines: lines
    };
  }

  function mountSidebarCard() {
    var aside = document.getElementById('aside-content');
    if (!aside) return;

    if (!cachedLore) {
      ensureDataLoaded(mountSidebarCard);
      return;
    }

    var existing = document.getElementById('card-midnight-bar');
    if (existing) existing.remove();

    var prof = buildTimeProfile();
    var card = document.createElement('div');
    card.id = 'card-midnight-bar';
    card.className = 'card-widget card-midnight-bar' + (prof.isDaytime ? ' is-daytime' : '');

    var initialLine = prof.lines.length ? prof.lines[whisperIdx % prof.lines.length] : '';

    card.innerHTML =
      '<div class="mb-win-header">' +
        '<span class="mb-win-title"><span class="mb-lamp-dot"></span><span class="mb-win-title-text"></span></span>' +
        '<span class="mb-win-status"></span>' +
      '</div>' +
      '<div class="mb-win-art" role="button" tabindex="0">' +
        '<img class="mb-win-art-img" src="' + ART_SRC + '" alt="" loading="lazy">' +
      '</div>' +
      '<div class="mb-win-activity"></div>' +
      '<div class="mb-win-whisper-row">' +
        '<p class="mb-win-whisper"></p>' +
        '<button class="mb-win-next-line" type="button">↻</button>' +
      '</div>' +
      '<button class="mb-win-open-btn" type="button"><span class="mb-win-open-text"></span> <span class="mb-win-arrow">→</span></button>' +
      '<div class="mb-win-footer">' +
        '<a class="mb-win-diary-link" href="/midnight-bar/diary/"></a>' +
        '<span class="mb-win-fan-note"></span>' +
        '<button class="mb-win-clear-btn" type="button"></button>' +
      '</div>';

    card.querySelector('.mb-win-title-text').textContent = prof.title;
    card.querySelector('.mb-win-status').textContent = prof.statusText;
    card.querySelector('.mb-win-art').setAttribute('aria-label', prof.openBtn);
    card.querySelector('.mb-win-art').setAttribute('title', prof.openBtn);
    card.querySelector('.mb-win-art-img').setAttribute('alt', prof.title);
    var actEl = card.querySelector('.mb-win-activity');
    if (actEl) {
      actEl.textContent = prof.currentActivity || '';
      if (!prof.currentActivity) actEl.style.display = 'none';
    }
    var diaryLinkEl = card.querySelector('.mb-win-diary-link');
    if (diaryLinkEl) {
      diaryLinkEl.textContent = prof.diaryLinkText ? prof.diaryLinkText + ' ↗' : '';
      if (!prof.diaryLinkText) diaryLinkEl.style.display = 'none';
    }
    card.querySelector('.mb-win-whisper').textContent = initialLine;
    card.querySelector('.mb-win-next-line').setAttribute('aria-label', prof.nextLineTitle);
    card.querySelector('.mb-win-next-line').setAttribute('title', prof.nextLineTitle);
    card.querySelector('.mb-win-open-text').textContent = prof.openBtn;
    var fanEl = card.querySelector('.mb-win-fan-note');
    if (fanEl) {
      fanEl.textContent = prof.fanDisclaimer;
      if (!prof.fanDisclaimer) fanEl.style.display = 'none';
    }
    card.querySelector('.mb-win-clear-btn').textContent = prof.clearBtnText;
    card.querySelector('.mb-win-clear-btn').setAttribute('title', prof.clearBtnTitle);

    var anchor = aside.querySelector('.card-announcement') || aside.querySelector('.card-info');
    if (anchor && anchor.parentNode === aside) {
      anchor.insertAdjacentElement('afterend', card);
    } else {
      aside.insertBefore(card, aside.firstChild);
    }

    var artEl = card.querySelector('.mb-win-art');
    var openBtn = card.querySelector('.mb-win-open-btn');
    var nextBtn = card.querySelector('.mb-win-next-line');
    var clearBtn = card.querySelector('.mb-win-clear-btn');
    var whisperEl = card.querySelector('.mb-win-whisper');

    artEl.addEventListener('click', openTavernDrawer);
    artEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openTavernDrawer();
      }
    });
    openBtn.addEventListener('click', openTavernDrawer);

    nextBtn.addEventListener('click', function () {
      clearedOverrideLine = null;
      var latest = buildTimeProfile();
      if (!latest.lines.length) return;
      whisperIdx = (whisperIdx + 1) % latest.lines.length;
      whisperEl.classList.add('is-fading');
      setTimeout(function () {
        whisperEl.textContent = latest.lines[whisperIdx];
        whisperEl.classList.remove('is-fading');
      }, 150);
    });

    clearBtn.addEventListener('click', function () {
      clearAllMemory();
      whisperIdx = 0;
      clearedOverrideLine = (cachedLore && cachedLore.meta && cachedLore.meta.clearMemoryXiLine) || '';
      whisperEl.classList.add('is-fading');
      setTimeout(function () {
        whisperEl.textContent = clearedOverrideLine;
        whisperEl.classList.remove('is-fading');
      }, 140);
    });
  }

  /* ------------------------------------------------------------------------
     原地无缝推门剧场浮层（PJAX 安全保活 + 懒加载 iframe + 关门释放音频）
     ------------------------------------------------------------------------ */
  var drawerEl = null;
  var bgmWasPlaying = false;

  function pauseBlogBgmIfPlaying() {
    bgmWasPlaying = false;
    try {
      var audio = document.querySelector('#blog-aplayer audio, .aplayer audio');
      if (audio && !audio.paused) {
        bgmWasPlaying = true;
        audio.pause();
      }
    } catch (e) {}
  }

  function resumeBlogBgmIfNeeded() {
    if (!bgmWasPlaying) return;
    bgmWasPlaying = false;
    try {
      var audio = document.querySelector('#blog-aplayer audio, .aplayer audio');
      if (audio && audio.paused) audio.play().catch(function () {});
    } catch (e) {}
  }

  function ensureDrawer() {
    if (drawerEl && document.body.contains(drawerEl)) return drawerEl;
    var lore = cachedLore || {};
    var brandTitle = (lore.sidebar && lore.sidebar.title) || '';
    var fanNote = (lore.meta && lore.meta.fanDisclaimer) || '';

    drawerEl = document.createElement('div');
    drawerEl.id = 'mb-drawer-backdrop';
    drawerEl.className = 'mb-drawer-backdrop no-destroy';
    drawerEl.innerHTML =
      '<div class="mb-drawer-shell" role="dialog" aria-modal="true">' +
        '<div class="mb-drawer-topbar">' +
          '<span class="mb-drawer-brand"><span class="mb-lamp-dot"></span><span id="mb-drawer-brand-text"></span></span>' +
          '<div class="mb-drawer-controls">' +
            '<button id="mb-drawer-fs" class="mb-drawer-btn" type="button">⛶</button>' +
            '<a class="mb-drawer-btn" href="' + withVer('/midnight-bar/') + '" target="_blank" rel="noopener">↗</a>' +
            '<button id="mb-drawer-close" class="mb-drawer-btn" type="button">✕</button>' +
          '</div>' +
        '</div>' +
        '<div id="mb-drawer-host" style="flex:1;position:relative;width:100%;height:100%;"></div>' +
      '</div>';

    drawerEl.querySelector('#mb-drawer-brand-text').textContent = brandTitle + (fanNote ? ' · ' + fanNote : '');
    document.body.appendChild(drawerEl);

    drawerEl.addEventListener('click', function (e) {
      if (e.target === drawerEl) closeTavernDrawer();
    });
    drawerEl.querySelector('#mb-drawer-close').addEventListener('click', closeTavernDrawer);
    drawerEl.querySelector('#mb-drawer-fs').addEventListener('click', function () {
      var f = drawerEl.querySelector('iframe');
      if (f && f.requestFullscreen) f.requestFullscreen();
    });

    return drawerEl;
  }

  function openTavernDrawer() {
    pauseBlogBgmIfPlaying();
    var el = ensureDrawer();
    var host = el.querySelector('#mb-drawer-host');
    if (!host.querySelector('iframe')) {
      var iframe = document.createElement('iframe');
      iframe.className = 'mb-drawer-frame';
      iframe.src = withVer('/midnight-bar/?embed=1&host=blog');
      iframe.allow = 'fullscreen; autoplay';
      iframe.allowFullscreen = true;
      host.appendChild(iframe);
    }
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      el.classList.add('is-open');
    });
  }

  function closeTavernDrawer() {
    if (!drawerEl) return;
    drawerEl.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    setTimeout(function () {
      if (!drawerEl.classList.contains('is-open')) {
        var host = drawerEl.querySelector('#mb-drawer-host');
        if (host) host.innerHTML = '';
        resumeBlogBgmIfNeeded();
        clearedOverrideLine = null;
        mountSidebarCard();
      }
    }, 280);
  }

  window.addEventListener('message', function (e) {
    if (!e || !e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'midnight-bar:close') {
      closeTavernDrawer();
    } else if (e.data.type === 'midnight-bar:sync') {
      clearedOverrideLine = null;
      mountSidebarCard();
    }
  });

  document.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var link = e.target && e.target.closest('a[href="/midnight-bar/"]');
    if (!link) return;
    if (link.closest('.mb-drawer-topbar')) return;
    e.preventDefault();
    openTavernDrawer();
  });

  // PJAX 切换前确保不破坏浮层；若未开启浮层则释放残留滚动锁
  document.addEventListener('pjax:send', function () {
    if (drawerEl && !drawerEl.classList.contains('is-open')) {
      document.documentElement.style.overflow = '';
    }
  });

  function boot() {
    mountSidebarCard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  document.addEventListener('pjax:complete', boot);
})();
