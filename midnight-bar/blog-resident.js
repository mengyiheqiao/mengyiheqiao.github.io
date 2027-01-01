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

  var BUILD_VER = 'd2921d83e5';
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
        frame.contentWindow.postMessage({ type: 'midnight-bar:clear-memory' }, location.origin);
      } catch (e) {}
    }
  }

  function ensureDataLoaded(cb) {
    if (cachedLore && cachedFeed) {
      if (cb) cb();
      return;
    }
    if (dataLoading || typeof fetch !== 'function') return;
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
    var period = h < 5 || h >= 22 ? 'lateNight' : h >= 18 ? 'evening' : h >= 12 ? 'afternoon' : 'morning';
    var statusText = st[period] || '';
    var isDaytime = period === 'morning' || period === 'afternoon';
    var lines = (wh[period] || []).slice();

    // 博客构建期动态文章与 Now 联动
    if (feed.latestPosts && feed.latestPosts[0] && feed.latestPosts[0].title && wh.latestPostTemplate) {
      lines.unshift(formatStr(wh.latestPostTemplate, { title: feed.latestPosts[0].title }));
    }
    if (feed.now && feed.now.summary && wh.nowStatusTemplate) {
      var stale = diffDays(feed.now.updated, getLocalDateStr()) > 30;
      var template = stale ? wh.pastNoteTemplate : wh.nowStatusTemplate;
      if (template) lines.splice(1, 0, formatStr(template, { date: feed.now.updated, summary: feed.now.summary }));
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
      noteTitle: sb.noteTitle || sb.title,
      shortNote: (sb.shortNotes && sb.shortNotes[period]) || statusText,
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

  var mobile = window.matchMedia('(max-width: 768px)');
  var navigating = false;

  function mountSidebarCard() {
    if (navigating) return;
    var aside = document.getElementById('aside-content');
    var first = mobile.matches && /^\/(index\.html)?$/.test(location.pathname) &&
      document.querySelector('#recent-posts > .recent-post-items > .recent-post-item');
    var existing = document.getElementById('card-midnight-bar');
    var note = document.getElementById('mb-home-note');
    if (mobile.matches && existing) existing.remove();
    if (!first && note) note.remove();
    if (mobile.matches ? !first : !aside) return;

    // 普通链接先挂载，文案未到或离线时仍可从这里直接进店。
    if (!cachedLore || !cachedLore.sidebar || !cachedLore.sidebar.openBtn) {
      if ((first && !note) || (!mobile.matches && !existing)) {
        var link = document.createElement('a');
        link.id = first ? 'mb-home-note' : 'card-midnight-bar';
        link.className = first ? 'mb-home-note' : 'card-widget';
        link.href = '/midnight-bar/';
        link.dataset.barDirect = 'true';
        link.textContent = '零时海吧 →';
        if (first) first.after(link);
        else aside.prepend(link);
      }
      if (!cachedLore) ensureDataLoaded(mountSidebarCard);
      return;
    }

    var prof = buildTimeProfile();
    if (first) {
      if (!note) {
        note = document.createElement('a');
        note.id = 'mb-home-note';
        note.className = 'mb-home-note';
        note.href = '/midnight-bar/';
        first.after(note);
      }
      delete note.dataset.barDirect;
      note.innerHTML = '<span><strong></strong><span></span></span><span class="mb-note-go"></span>';
      note.querySelector('strong').textContent = prof.noteTitle;
      note.querySelector('strong + span').textContent = prof.shortNote;
      note.querySelector('.mb-note-go').textContent = prof.openBtn + ' →';
      return;
    }
    if (existing) existing.remove();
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

    artEl.addEventListener('click', function () { openTavernDrawer(artEl); });
    artEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openTavernDrawer(artEl);
      }
    });
    openBtn.addEventListener('click', function () { openTavernDrawer(openBtn); });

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
  var returnTo = null;
  var previousOverflow = '';
  var closeTimer = 0;
  var openingFrame = 0;

  function ensureDrawer() {
    if (drawerEl && document.body.contains(drawerEl)) return drawerEl;
    var lore = cachedLore || {};
    var brandTitle = (lore.sidebar && lore.sidebar.title) || '零时海吧';
    var fanNote = (lore.meta && lore.meta.fanDisclaimer) || '';

    drawerEl = document.createElement('dialog');
    drawerEl.id = 'mb-drawer-backdrop';
    drawerEl.className = 'mb-drawer-backdrop no-destroy';
    drawerEl.setAttribute('aria-labelledby', 'mb-drawer-brand-text');
    drawerEl.innerHTML =
      '<div class="mb-drawer-shell">' +
        '<div class="mb-drawer-topbar">' +
          '<span class="mb-drawer-brand"><span class="mb-lamp-dot"></span><span id="mb-drawer-brand-text"></span></span>' +
          '<div class="mb-drawer-controls">' +
            '<button id="mb-drawer-fs" class="mb-drawer-btn" type="button" aria-label="全屏">⛶</button>' +
            '<a class="mb-drawer-btn" href="' + withVer('/midnight-bar/') + '" target="_blank" rel="noopener" aria-label="在新标签页打开海吧">↗</a>' +
            '<button id="mb-drawer-close" class="mb-drawer-btn" type="button" autofocus aria-label="关门，返回博客">✕</button>' +
          '</div>' +
        '</div>' +
        '<div id="mb-drawer-host" style="flex:1;position:relative;width:100%;min-height:0;"></div>' +
      '</div>';

    drawerEl.querySelector('#mb-drawer-brand-text').textContent = brandTitle + (fanNote ? ' · ' + fanNote : '');
    document.body.appendChild(drawerEl);

    drawerEl.addEventListener('click', function (e) {
      if (e.target === drawerEl) closeTavernDrawer();
    });
    drawerEl.addEventListener('cancel', function (e) {
      e.preventDefault();
      closeTavernDrawer();
    });
    drawerEl.querySelector('#mb-drawer-close').addEventListener('click', closeTavernDrawer);
    drawerEl.querySelector('#mb-drawer-fs').addEventListener('click', function () {
      var f = drawerEl.querySelector('iframe');
      if (f && f.requestFullscreen) f.requestFullscreen();
    });

    return drawerEl;
  }

  var articleTop = null;
  var readEnding = false;

  function articleScene(trigger) {
    if (trigger.id !== 'mb-article-visit' || trigger.dataset.scene !== 'ghost-story' ||
        !trigger.matches('#post > #article-container + a')) return '';
    try {
      var path = decodeURIComponent(location.pathname).replace(/\/(?:index\.html)?$/, '') + '/';
      return path === trigger.dataset.post ? trigger.dataset.scene : '';
    } catch (err) { return ''; }
  }

  function openTavernDrawer(trigger) {
    var el = ensureDrawer();
    if (!el.showModal) {
      location.assign('/midnight-bar/');
      return;
    }
    if (el.open && !closeTimer) return;
    var scene = articleScene(trigger);
    var host = el.querySelector('#mb-drawer-host');
    // 同一入口快速重开时复用 iframe，不同入口之间不复用文章问候。
    if (el.open && returnTo !== trigger) host.replaceChildren();
    clearTimeout(closeTimer);
    closeTimer = 0;
    readEnding = false;
    articleTop = scene ? trigger.getBoundingClientRect().top : null;
    if (!el.open || returnTo !== trigger) {
      returnTo = trigger;
      if (trigger.closest('#sidebar-menus')) {
        var mask = document.getElementById('menu-mask');
        if (mask) mask.click();
        returnTo = document.getElementById('toggle-menu');
      } else if (trigger.closest('#nav .menus_item_child')) {
        returnTo = trigger.closest('.menus_item_child').previousElementSibling;
      }
    }
    if (!el.open) {
      previousOverflow = document.documentElement.style.overflow;
      document.dispatchEvent(new Event('midnight-bar:open'));
      document.documentElement.style.overflow = 'hidden';
      el.showModal();
    }
    if (!host.querySelector('iframe')) {
      var iframe = document.createElement('iframe');
      iframe.className = 'mb-drawer-frame';
      iframe.title = '零时海吧';
      iframe.src = withVer('/midnight-bar/?embed=1&host=blog' +
        (scene ? '&scene=' + encodeURIComponent(scene) : ''));
      iframe.allow = 'fullscreen; autoplay';
      iframe.allowFullscreen = true;
      host.appendChild(iframe);
    }
    openingFrame = requestAnimationFrame(function () {
      el.classList.add('is-open');
    });
  }

  function releaseDrawer(resume, restoreFocus) {
    if (!drawerEl || !drawerEl.open) return;
    cancelAnimationFrame(openingFrame);
    clearTimeout(closeTimer);
    closeTimer = 0;
    drawerEl.classList.remove('is-open');
    drawerEl.querySelector('#mb-drawer-host').replaceChildren();
    drawerEl.close();
    document.documentElement.style.overflow = previousOverflow;
    document.dispatchEvent(new CustomEvent('midnight-bar:closed', { detail: { resume: resume } }));
    clearedOverrideLine = null;
    if (restoreFocus) {
      mountSidebarCard();
      var target = returnTo;
      if (target && !target.isConnected) {
        target = document.querySelector('#mb-home-note, #card-midnight-bar .mb-win-open-btn');
      }
      if (target) target.focus({ preventScroll: true });
      if (articleTop != null && target && articleScene(target)) {
        // 保持邀请相对视口的位置。只有主动选「读回」且末段在屏幕外才重新定位。
        var delta = target.getBoundingClientRect().top - articleTop;
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
        var hint = target.previousElementSibling.lastElementChild;
        var last = hint && hint.previousElementSibling;
        if (readEnding && last) {
          var rect = last.getBoundingClientRect();
          if (rect.top < 72 || rect.bottom > innerHeight) {
            last.scrollIntoView({ block: 'center', behavior: 'instant' });
          }
        }
      }
    }
    returnTo = null;
  }

  function closeTavernDrawer() {
    if (!drawerEl || !drawerEl.open || closeTimer) return;
    cancelAnimationFrame(openingFrame);
    drawerEl.classList.remove('is-open');
    closeTimer = setTimeout(function () { releaseDrawer(true, true); }, 280);
  }

  window.addEventListener('message', function (e) {
    var frame = drawerEl && drawerEl.querySelector('iframe');
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (!e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'midnight-bar:read' && articleTop != null) {
      readEnding = true;
      closeTavernDrawer();
    } else if (e.data.type === 'midnight-bar:close') {
      closeTavernDrawer();
    } else if (e.data.type === 'midnight-bar:sync') {
      clearedOverrideLine = null;
      mountSidebarCard();
    }
  });

  document.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var link = e.target && e.target.closest('a[href="/midnight-bar/"]');
    if (!link || link.dataset.barDirect || link.target === '_blank') return;
    if (link.closest('.mb-drawer-topbar')) return;
    e.preventDefault();
    openTavernDrawer(link);
  });

  // 离开页面时不让延迟回调误删新页面的浮层。
  document.addEventListener('pjax:send', function () {
    navigating = true;
    releaseDrawer(true, false);
  });
  window.addEventListener('pagehide', function () { releaseDrawer(false, false); });

  function boot() {
    navigating = false;
    mountSidebarCard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  document.addEventListener('pjax:complete', boot);
  document.addEventListener('pjax:error', boot);
  window.addEventListener('pageshow', function (e) { if (e.persisted) boot(); });
  mobile.addEventListener('change', mountSidebarCard);
})();
