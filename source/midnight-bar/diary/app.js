(function () {
  'use strict';

  var BUILD_VER = '__MB_VER__';
  var activeTag = 'all';
  var lifeData = null;

  var PERIODS = [
    { key: 'dawn', label: '03:00–05:59 · 天亮前', start: 3, end: 5 },
    { key: 'morning', label: '06:00–09:59 · 清晨', start: 6, end: 9 },
    { key: 'forenoon', label: '10:00–12:59 · 上午', start: 10, end: 12 },
    { key: 'afternoon', label: '13:00–17:59 · 午后', start: 13, end: 17 },
    { key: 'evening', label: '18:00–21:59 · 傍晚', start: 18, end: 21 },
    { key: 'lateNight', label: '22:00–02:59 · 深夜', start: 22, end: 2 }
  ];

  function withVer(url) {
    if (!BUILD_VER || BUILD_VER === '__' + 'MB_VER__') return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(BUILD_VER);
  }

  function $(id) {
    return document.getElementById(id);
  }

  function getPeriodKey(hour) {
    if (hour >= 3 && hour <= 5) return 'dawn';
    if (hour >= 6 && hour <= 9) return 'morning';
    if (hour >= 10 && hour <= 12) return 'forenoon';
    if (hour >= 13 && hour <= 17) return 'afternoon';
    if (hour >= 18 && hour <= 21) return 'evening';
    return 'lateNight';
  }

  function pickByDay(list, seed) {
    if (!Array.isArray(list) || !list.length) return null;
    return list[Math.abs(seed) % list.length];
  }

  function renderNowCard() {
    var life = lifeData || {};
    var now = new Date();
    var hour = now.getHours();
    var day = now.getDay();
    var dateSeed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
    var periodKey = getPeriodKey(hour);

    var periods = life.scheduleByPeriod || {};
    var currentSlot = pickByDay(periods[periodKey], dateSeed) || {};
    var weekdayMap = life.weekdayRoutines || {};
    var routine = weekdayMap[String(day)] || weekdayMap[day] || '';

    var hh = String(hour).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    $('xd-now-time').textContent = (life.nowPrefix || '此刻 · ') + hh + ':' + mm;
    $('xd-now-place').textContent = currentSlot.place ? '📍 ' + currentSlot.place : '';
    $('xd-now-mood').textContent = currentSlot.mood ? '心情：' + currentSlot.mood : '';
    $('xd-now-doing').textContent = currentSlot.doing || currentSlot.short || '';
    $('xd-now-routine').textContent = routine ? '今日固定日程：' + routine : '';

    var grid = $('xd-schedule-grid');
    grid.innerHTML = '';
    for (var i = 0; i < PERIODS.length; i++) {
      var p = PERIODS[i];
      var slot = pickByDay(periods[p.key], dateSeed);
      if (!slot) continue;
      var item = document.createElement('div');
      item.className = 'xd-sched-item' + (p.key === periodKey ? ' is-now' : '');

      var t = document.createElement('div');
      t.className = 'xd-sched-time';
      t.textContent = p.label + (p.key === periodKey ? '（现在）' : '');

      var tx = document.createElement('div');
      tx.className = 'xd-sched-text';
      tx.textContent = (slot.short || slot.doing || '') + (slot.place ? ' · ' + slot.place : '');

      item.appendChild(t);
      item.appendChild(tx);
      grid.appendChild(item);
    }
  }

  function renderGoals() {
    var list = $('xd-goals-list');
    list.innerHTML = '';
    var goals = Array.isArray(lifeData && lifeData.weeklyGoals) ? lifeData.weeklyGoals : [];
    for (var i = 0; i < goals.length; i++) {
      var li = document.createElement('li');
      li.textContent = goals[i];
      list.appendChild(li);
    }
  }

  function renderFilters() {
    var bar = $('xd-filter-bar');
    bar.innerHTML = '';
    var entries = Array.isArray(lifeData && lifeData.entries) ? lifeData.entries : [];
    var tags = ['all'];
    for (var i = 0; i < entries.length; i++) {
      var tag = entries[i].tag;
      if (tag && tags.indexOf(tag) < 0) tags.push(tag);
    }

    for (var j = 0; j < tags.length; j++) {
      (function (tag) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'xd-filter-btn' + (activeTag === tag ? ' is-active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', activeTag === tag ? 'true' : 'false');
        btn.textContent = tag === 'all' ? '全部' : tag;
        btn.addEventListener('click', function () {
          activeTag = tag;
          renderFilters();
          renderEntries();
        });
        bar.appendChild(btn);
      })(tags[j]);
    }
  }

  function renderEntries() {
    var wrap = $('xd-entries');
    wrap.innerHTML = '';
    var all = Array.isArray(lifeData && lifeData.entries) ? lifeData.entries : [];
    var filtered = all.filter(function (e) {
      return activeTag === 'all' || e.tag === activeTag;
    });

    for (var i = 0; i < filtered.length; i++) {
      var e = filtered[i];
      var card = document.createElement('article');
      card.className = 'xd-entry-card';

      var meta = document.createElement('div');
      meta.className = 'xd-entry-meta';

      var dateSpan = document.createElement('span');
      dateSpan.textContent = (e.date || '') + (e.weather ? ' · ' + e.weather : '');

      var tagSpan = document.createElement('span');
      tagSpan.className = 'xd-entry-tag';
      tagSpan.textContent = e.tag || '';

      meta.appendChild(dateSpan);
      if (e.tag) meta.appendChild(tagSpan);

      var h3 = document.createElement('h3');
      h3.className = 'xd-entry-title';
      h3.textContent = e.title || '';

      var body = document.createElement('p');
      body.className = 'xd-entry-body';
      body.textContent = String(e.body || '').trim();

      card.appendChild(meta);
      card.appendChild(h3);
      card.appendChild(body);
      wrap.appendChild(card);
    }
  }

  function bindEvents() {
    var toggle = $('xd-schedule-toggle');
    var grid = $('xd-schedule-grid');
    toggle.addEventListener('click', function () {
      var open = grid.hidden;
      grid.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? '收起全天安排 ∧' : '顺手看她今天全天安排 ∨';
    });
  }

  bindEvents();

  Promise.all([
    fetch(withVer('/midnight-bar/data/lore.json'), { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; }),
    fetch(withVer('/midnight-bar/data/blog-feed.json'), { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
  ]).then(function (res) {
    var lore = res[0] || {};
    var feed = res[1] || {};
    lifeData = lore.xiLife || {};

    if (lifeData.diaryTitle) {
      document.title = lifeData.diaryTitle;
      $('xd-title').textContent = lifeData.diaryTitle;
    }
    if (lifeData.diarySubtitle) {
      $('xd-subtitle').textContent = lifeData.diarySubtitle;
    }
    if (feed.latestPosts && feed.latestPosts[0] && feed.latestPosts[0].title) {
      $('xd-footer-feed').textContent = '前几天顺手翻了站长的新文章《' + feed.latestPosts[0].title + '》，写得挺稳。';
    }

    renderNowCard();
    renderGoals();
    renderFilters();
    renderEntries();
  });
})();
