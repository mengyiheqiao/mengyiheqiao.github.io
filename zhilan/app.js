(function () {
  'use strict';

  var BUILD_VER = 'd9159e58ca';
  var activeCategory = 'all';
  var siteData = null;
  var neighborFeed = null;

  function withVer(url) {
    if (!BUILD_VER || BUILD_VER === '__' + 'ZL_VER__') return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(BUILD_VER);
  }

  function $(id) {
    return document.getElementById(id);
  }

  function getLocalDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function diffDays(fromStr, toStr) {
    if (!fromStr || !toStr) return 0;
    var a = fromStr.split('-').map(Number);
    var b = toStr.split('-').map(Number);
    if (a.length !== 3 || b.length !== 3) return 0;
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
  }

  function isHourInRange(hour, range) {
    if (!Array.isArray(range) || range.length !== 2) return false;
    var start = Number(range[0]);
    var end = Number(range[1]);
    if (start <= end) return hour >= start && hour <= end;
    return hour >= start || hour <= end;
  }

  function switchView(viewName) {
    var valid = ['desk', 'neighbor', 'outside'];
    var target = valid.indexOf(viewName) >= 0 ? viewName : 'desk';

    for (var i = 0; i < valid.length; i++) {
      var name = valid[i];
      var sec = $('view-' + name);
      if (sec) sec.hidden = name !== target;
    }

    var links = document.querySelectorAll('[data-view-link]');
    for (var j = 0; j < links.length; j++) {
      var link = links[j];
      var isNav = link.classList.contains('zl-nav-link');
      if (isNav) {
        link.classList.toggle('is-active', link.getAttribute('data-view-link') === target);
      }
    }
  }

  function renderDesk() {
    if (!siteData) return;
    var meta = siteData.meta || {};
    if (meta.author) $('zl-author').textContent = meta.author;
    if (meta.tagline) $('zl-tagline').textContent = meta.tagline;
    if (meta.siteTitle) document.title = meta.siteTitle;
    if (meta.siteTitle && meta.author) {
      $('zl-footer-text').textContent = meta.siteTitle + ' · ' + meta.author;
    }

    var busyList = $('zl-busy-list');
    busyList.innerHTML = '';
    var items = Array.isArray(siteData.busyList) ? siteData.busyList : [];
    for (var i = 0; i < items.length; i++) {
      var li = document.createElement('li');
      li.textContent = items[i];
      busyList.appendChild(li);
    }

    renderFilters();
    renderNotes();
    maybeMountOriginalAudio(meta.originalAudio);
  }

  function renderFilters() {
    var bar = $('zl-filter-bar');
    bar.innerHTML = '';
    var cats = (siteData && siteData.categories) || {
      all: '全部',
      food: '今天吃了什么',
      violin: '练琴记',
      small: '看到的小事'
    };

    var keys = Object.keys(cats);
    for (var i = 0; i < keys.length; i++) {
      (function (key) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'zl-filter-btn' + (activeCategory === key ? ' is-active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', activeCategory === key ? 'true' : 'false');
        btn.textContent = cats[key];
        btn.addEventListener('click', function () {
          activeCategory = key;
          renderFilters();
          renderNotes();
        });
        bar.appendChild(btn);
      })(keys[i]);
    }
  }

  function renderNotes() {
    var grid = $('zl-notes-grid');
    grid.innerHTML = '';
    var allNotes = Array.isArray(siteData && siteData.notes) ? siteData.notes.slice() : [];

    allNotes.sort(function (a, b) {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return String(b.date || '').localeCompare(String(a.date || ''));
    });

    var filtered = allNotes.filter(function (note) {
      if (activeCategory === 'all') return true;
      return note.category === activeCategory;
    });

    for (var i = 0; i < filtered.length; i++) {
      var note = filtered[i];
      var card = document.createElement('article');
      var cls = 'zl-note-card';
      if (note.pinned) cls += ' is-pinned';
      else if (i % 3 === 1) cls += ' is-tinted';
      if (i % 4 === 1) cls += ' is-tilt-a';
      else if (i % 4 === 2) cls += ' is-tilt-b';
      card.className = cls;

      var meta = document.createElement('div');
      meta.className = 'zl-note-meta';

      var dateEl = document.createElement('span');
      dateEl.className = 'zl-note-date';
      dateEl.textContent = note.date || '';

      var catEl = document.createElement('span');
      catEl.className = 'zl-note-cat';
      catEl.textContent = note.categoryLabel || '';

      meta.appendChild(dateEl);
      if (note.categoryLabel) meta.appendChild(catEl);

      var bodyEl = document.createElement('p');
      bodyEl.className = 'zl-note-body';
      bodyEl.textContent = String(note.body || '').trim();

      card.appendChild(meta);
      card.appendChild(bodyEl);
      grid.appendChild(card);
    }
  }

  function findCommentForPost(title, nb) {
    var map = (nb && nb.postComments) || {};
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) {
      if (String(title || '').indexOf(keys[i]) >= 0) {
        return map[keys[i]];
      }
    }
    return (nb && nb.fallbackComment) || '';
  }

  function renderNeighbor() {
    var nb = (siteData && siteData.neighbor) || {};
    var feed = neighborFeed || {};
    $('zl-neighbor-title').textContent = nb.title || '邻站';

    var linkEl = $('zl-neighbor-link');
    linkEl.href = nb.siteUrl || '/';
    linkEl.textContent = (nb.linkLabel || '去隔壁看看') + ' →';

    var statusWrap = $('zl-neighbor-status');
    statusWrap.innerHTML = '';

    var hour = new Date().getHours();
    var lines = [];
    if (nb.lateNightLine && isHourInRange(hour, nb.lateNightHours || [23, 4])) {
      lines.push(nb.lateNightLine);
    }

    var inactiveThreshold = Number(nb.inactiveDays) || 14;
    var daysSince = feed.lastActivityDate ? diffDays(feed.lastActivityDate, getLocalDateStr()) : 0;
    if (nb.inactiveLine && feed.lastActivityDate && daysSince >= inactiveThreshold) {
      lines.push(nb.inactiveLine);
    }

    if (!lines.length && nb.activeLine) {
      lines.push(nb.activeLine);
    }

    for (var i = 0; i < lines.length; i++) {
      var p = document.createElement('p');
      p.className = 'zl-status-note';
      p.textContent = lines[i];
      statusWrap.appendChild(p);
    }

    var postsWrap = $('zl-neighbor-posts');
    postsWrap.innerHTML = '';
    var posts = Array.isArray(feed.latestPosts) ? feed.latestPosts.slice(0, 3) : [];
    for (var j = 0; j < posts.length; j++) {
      var post = posts[j];
      var item = document.createElement('article');
      item.className = 'zl-neighbor-post';

      var top = document.createElement('div');
      top.className = 'zl-neighbor-post-top';

      var dateSpan = document.createElement('span');
      dateSpan.className = 'zl-note-date';
      dateSpan.textContent = post.date || '';

      var a = document.createElement('a');
      a.href = post.path || '/';
      a.textContent = post.title || '';

      top.appendChild(dateSpan);
      top.appendChild(a);

      var comment = document.createElement('p');
      comment.className = 'zl-neighbor-comment';
      comment.textContent = findCommentForPost(post.title, nb);

      item.appendChild(top);
      item.appendChild(comment);
      postsWrap.appendChild(item);
    }

    var nowEl = $('zl-neighbor-now');
    if (feed.now && feed.now.summary) {
      nowEl.hidden = false;
      nowEl.textContent = '隔壁最近的近况：' + feed.now.summary;
    } else {
      nowEl.hidden = true;
    }

    $('zl-rules-title').textContent = nb.rulesTitle || '几条规矩';
    var rulesList = $('zl-rules-list');
    rulesList.innerHTML = '';
    var rules = Array.isArray(nb.rules) ? nb.rules : [];
    for (var k = 0; k < rules.length; k++) {
      var rli = document.createElement('li');
      rli.textContent = rules[k];
      rulesList.appendChild(rli);
    }
  }

  function renderOutside() {
    var out = (siteData && siteData.outside) || {};
    if (out.line) $('zl-outside-line').textContent = out.line;
  }

  function maybeMountOriginalAudio(audioUrl) {
    if (!audioUrl) return;
    if ($('zl-audio-toggle')) return;
    var footer = $('zl-footer');
    var audio = document.createElement('audio');
    audio.src = audioUrl;
    audio.loop = true;
    audio.preload = 'none';

    var btn = document.createElement('button');
    btn.id = 'zl-audio-toggle';
    btn.type = 'button';
    btn.className = 'zl-audio-btn';
    btn.textContent = '放一首站长的曲子';
    btn.addEventListener('click', function () {
      if (audio.paused) {
        audio.play().then(function () {
          btn.textContent = '停下曲子';
        }, function () {});
      } else {
        audio.pause();
        btn.textContent = '放一首站长的曲子';
      }
    });

    footer.appendChild(btn);
    footer.appendChild(audio);
  }

  function bindNav() {
    var links = document.querySelectorAll('[data-view-link]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function () {
        var name = this.getAttribute('data-view-link');
        switchView(name);
      });
    }

    window.addEventListener('hashchange', function () {
      var h = String(window.location.hash || '').replace(/^#/, '');
      switchView(h || 'desk');
    });

    var initHash = String(window.location.hash || '').replace(/^#/, '');
    switchView(initHash || 'desk');
  }

  bindNav();

  Promise.all([
    fetch(withVer('./data/windowsill.json'), { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; }),
    fetch(withVer('./data/neighbor-feed.json'), { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
  ]).then(function (res) {
    siteData = res[0] || {};
    neighborFeed = res[1] || {};
    renderDesk();
    renderNeighbor();
    renderOutside();
  });
})();
