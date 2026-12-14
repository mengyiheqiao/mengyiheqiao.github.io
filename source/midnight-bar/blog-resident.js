/* ==========================================================================
   《零时海吧》博客常驻居民脚本（blog-resident.js）
   让汐与 Claude & Gemini 自然地「住在博客里」：
   1. 在博客侧边栏常驻一张原生冰蓝毛玻璃画风的「零时海吧」卡片，
      展示完整精绘插画 cg-xi-smile.webp 与随早晚时段变化的随性近况
   2. 点击卡片插画、按钮或顶部导航「海吧」，直接在当前页面原地无缝推门展开海吧，
      自动暂歇博客 BGM 防止声音打架，关上门立刻回到刚才读到一半的位置
   3. 全程兼容 Butterfly PJAX 路由切换与明暗双主题
   ========================================================================== */
(function () {
  'use strict';

  var EXCLUDED_PREFIXES = ['/midnight-bar', '/music', '/red-aurora', '/cidian'];
  for (var i = 0; i < EXCLUDED_PREFIXES.length; i++) {
    if (window.location.pathname.indexOf(EXCLUDED_PREFIXES[i]) === 0) return;
  }
  if (window.__midnightBarResidentInit) return;
  window.__midnightBarResidentInit = true;

  var STORAGE_KEY = 'jiayu_midnight_bar_v4';
  var SESSION_KEY = 'jiayu_midnight_bar_session_v4';
  var ART_SRC = '/midnight-bar/assets/cg-xi-smile.webp';

  function getMemory() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { visits: 0, wins: 0, losses: 0 };
    } catch (e) {
      return { visits: 0, wins: 0, losses: 0 };
    }
  }

  function getSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function getTimeProfile() {
    var h = new Date().getHours();
    var mem = getMemory();
    var sess = getSession();

    var statusText = '营业中';
    var isDaytime = false;
    var lines = [];

    if (h >= 22 || h < 5) {
      statusText = '零时营业中';
      lines = [
        '这么晚还没睡？门没锁，路过就进来坐会儿吧。',
        '刚弹完半首德彪西，海风正舒服——要来杯热的吗？',
        'Claude 和 Gemini 都还醒着，陪你把这篇文章看完。'
      ];
    } else if (h >= 18) {
      statusText = '刚点亮暖灯';
      lines = [
        '天刚擦黑，吧台的灯一盏盏亮起来了。随时可以进来坐坐。',
        '刚调了杯新配方的星海蓝酒，顺路的话进来帮我试一口？',
        '文章慢慢看，海吧这边不着急打烊。'
      ];
    } else if (h >= 12) {
      statusText = '午后备料中';
      isDaytime = true;
      lines = [
        '午后店里清静，我正对着酒架算几组新牌局概率。',
        '看累了就进来歇会儿，白天也能点首钢琴曲听。',
        '悄悄说——没客人的时候我在吧台偷泡苦茶配两颗方糖。'
      ];
    } else {
      statusText = '早潮歇息中';
      isDaytime = true;
      lines = [
        '海雾还没散呢……稍微眯一会儿，不过门照样给你留着。',
        '起得真早呀。进来听首慢一点的肖邦再开始今天吧。',
        'Gemini 已经在吧台打盹了，我喝完这口清醒茶就开工。'
      ];
    }

    if (sess.studyOpened) {
      lines.unshift('书房那边看过了？别忘了随时回吧台喝一杯。');
    } else if (mem.wins > 0) {
      lines.unshift('上次那局算你手气好——什么时候再来过两招？');
    }

    return { statusText: statusText, isDaytime: isDaytime, lines: lines };
  }

  /* ------------------------------------------------------------------------
     挂载侧边栏「零时海吧」原生冰蓝毛玻璃卡片（PJAX 每次切页自动续挂）
     ------------------------------------------------------------------------ */
  var whisperIdx = 0;

  function mountSidebarCard() {
    var aside = document.getElementById('aside-content');
    if (!aside) return;

    var existing = document.getElementById('card-midnight-bar');
    if (existing) existing.remove();

    var prof = getTimeProfile();
    var card = document.createElement('div');
    card.id = 'card-midnight-bar';
    card.className = 'card-widget card-midnight-bar' + (prof.isDaytime ? ' is-daytime' : '');

    card.innerHTML =
      '<div class="mb-win-header">' +
        '<span class="mb-win-title"><span class="mb-lamp-dot"></span>零时海吧</span>' +
        '<span class="mb-win-status">' + prof.statusText + '</span>' +
      '</div>' +
      '<div class="mb-win-art" role="button" tabindex="0" aria-label="推门进入零时海吧" title="推门进入零时海吧">' +
        '<img class="mb-win-art-img" src="' + ART_SRC + '" alt="汐与零时海吧" loading="lazy">' +
      '</div>' +
      '<div class="mb-win-whisper-row">' +
        '<p class="mb-win-whisper">' + prof.lines[whisperIdx % prof.lines.length] + '</p>' +
        '<button class="mb-win-next-line" type="button" aria-label="听汐再说一句" title="听汐再说一句">↻</button>' +
      '</div>' +
      '<button class="mb-win-open-btn" type="button">推门坐坐 <span class="mb-win-arrow">→</span></button>';

    // 插入到公告卡片后面，若无公告则插入到个人资料卡片后面
    var anchor = aside.querySelector('.card-announcement') || aside.querySelector('.card-info');
    if (anchor && anchor.parentNode === aside) {
      anchor.insertAdjacentElement('afterend', card);
    } else {
      aside.insertBefore(card, aside.firstChild);
    }

    var artEl = card.querySelector('.mb-win-art');
    var openBtn = card.querySelector('.mb-win-open-btn');
    var nextBtn = card.querySelector('.mb-win-next-line');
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
      var latest = getTimeProfile();
      whisperIdx = (whisperIdx + 1) % latest.lines.length;
      whisperEl.classList.add('is-fading');
      setTimeout(function () {
        whisperEl.textContent = latest.lines[whisperIdx];
        whisperEl.classList.remove('is-fading');
      }, 150);
    });
  }

  /* ------------------------------------------------------------------------
     原地无缝推门剧场浮层（自动暂歇博客 APlayer，关闭后瞬间回到当前阅读位置）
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
    drawerEl = document.createElement('div');
    drawerEl.id = 'mb-drawer-backdrop';
    drawerEl.className = 'mb-drawer-backdrop no-destroy';
    drawerEl.innerHTML =
      '<div class="mb-drawer-shell" role="dialog" aria-modal="true" aria-label="零时海吧">' +
        '<div class="mb-drawer-topbar">' +
          '<span class="mb-drawer-brand"><span class="mb-lamp-dot"></span>零时海吧 · 汐的夜半角落</span>' +
          '<div class="mb-drawer-controls">' +
            '<button id="mb-drawer-fs" class="mb-drawer-btn" type="button">⛶ 全屏</button>' +
            '<a class="mb-drawer-btn" href="/midnight-bar/" target="_blank" rel="noopener">新标签 ↗</a>' +
            '<button id="mb-drawer-close" class="mb-drawer-btn" type="button">✕ 轻掩木门，回到博客</button>' +
          '</div>' +
        '</div>' +
        '<div id="mb-drawer-host" style="flex:1;position:relative;width:100%;height:100%;"></div>' +
      '</div>';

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
      iframe.src = '/midnight-bar/?embed=1&host=blog';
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
        mountSidebarCard();
      }
    }, 280);
  }

  window.addEventListener('message', function (e) {
    if (!e || !e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'midnight-bar:close') {
      closeTavernDrawer();
    } else if (e.data.type === 'midnight-bar:sync') {
      mountSidebarCard();
    }
  });

  // 拦截顶部导航「海吧」左键点击，原地无缝展开海吧（保留中键/Ctrl新标签独立打开）
  document.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var link = e.target && e.target.closest('a[href="/midnight-bar/"]');
    if (!link) return;
    if (link.closest('.mb-drawer-topbar')) return;
    e.preventDefault();
    openTavernDrawer();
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
