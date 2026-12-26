(function () {
  var AUDIO_LIST = [
    {
      name: "永遠の零時",
      artist: "小克",
      url: "/bgm/eternal-midnight.mp3",
      cover: "/bgm/cover-eternal-midnight.webp"
    },
    {
      name: "夜猫の時間",
      artist: "小克",
      url: "/bgm/night-owl-time.mp3",
      cover: "/bgm/cover-night-owl-time.webp"
    },
    {
      name: "さくら ~あなたに出会えてよかった~",
      artist: "夜明け / 佐天Tamako",
      url: "/bgm/sakura.mp3",
      cover: "/bgm/cover-sakura.webp"
    }
  ];

  var BUS_CHANNEL = "jiayu-music-bus";
  var MUTEX_KEY = "jiayu-music-mutex";

  function setupMutex(player) {
    var bus = null;
    var inBar = false;
    var resumeAfterBar = false;

    // APlayer 的 audio 没有插入文档，始终通过同一个实例暂停和恢复。
    document.addEventListener("midnight-bar:open", function () {
      if (inBar) return;
      inBar = true;
      resumeAfterBar = !player.audio.paused && !player.audio.ended;
      if (resumeAfterBar) player.pause();
    });
    document.addEventListener("midnight-bar:closed", function (event) {
      var resume = inBar && resumeAfterBar && event.detail.resume;
      inBar = false;
      resumeAfterBar = false;
      if (resume && player.audio.paused && !player.audio.ended) player.play();
    });

    // BroadcastChannel 和 storage 事件都不会回送到本发送者。
    function otherPlayerStarted(data) {
      if (!data || data.action !== "play" || !["mini", "yechao", "room"].includes(data.source)) return;
      resumeAfterBar = false;
      if (!player.audio.paused) player.pause();
    }

    if (typeof window.BroadcastChannel === "function") {
      try {
        bus = new window.BroadcastChannel(BUS_CHANNEL);
        bus.onmessage = function (ev) {
          otherPlayerStarted(ev.data);
        };
      } catch (e) {
        bus = null;
      }
    }

    window.addEventListener("storage", function (ev) {
      if (ev.key !== MUTEX_KEY || !ev.newValue) return;
      try {
        otherPlayerStarted(JSON.parse(ev.newValue));
      } catch (e) {
        /* ignore */
      }
    });

    player.on("play", function () {
      if (player.audio.paused) return;
      if (inBar) {
        player.pause();
        return;
      }
      var msg = { source: "mini", action: "play", ts: Date.now() };
      if (bus) {
        try {
          bus.postMessage(msg);
        } catch (e) {
          /* ignore */
        }
      }
      try {
        localStorage.setItem(MUTEX_KEY, JSON.stringify(msg));
      } catch (e) {
        /* ignore */
      }
    });
  }

  // 手机面板只操作现有播放器。面板在 body 下常驻，PJAX 只重建顶栏按钮。
  function setupMobileControls(player) {
    const compact = window.matchMedia("(max-width: 768px)");
    const audio = player.audio;
    const list = player.list;
    const panel = document.createElement("dialog");
    panel.id = "blog-music-panel";
    panel.setAttribute("aria-label", "博客音乐");
    panel.innerHTML =
      '<div class="music-heading"><img alt="" width="56" height="56">' +
      '<div><strong></strong><small></small></div>' +
      '<button type="button" class="music-close" aria-label="收起播放器"><i class="fas fa-times" aria-hidden="true"></i></button></div>' +
      '<div class="music-progress"><time></time><input type="range" min="0" step="1" value="0" aria-label="播放进度"><time></time></div>' +
      '<div class="music-controls">' +
      '<button type="button" aria-label="上一首"><i class="fas fa-step-backward" aria-hidden="true"></i></button>' +
      '<button type="button" class="music-play"></button>' +
      '<button type="button" aria-label="下一首"><i class="fas fa-step-forward" aria-hidden="true"></i></button></div>' +
      '<div class="music-queue"></div>';
    document.body.appendChild(panel);
    const cover = panel.querySelector("img");
    const title = panel.querySelector("strong");
    const artist = panel.querySelector("small");
    const progress = panel.querySelector("input");
    const [current, total] = panel.querySelectorAll("time");
    const [previous, play, next] = panel.querySelectorAll(".music-controls button");
    const queue = panel.querySelector(".music-queue");
    let trigger;
    let shownTrack = -1;

    function choose(index) {
      if (index !== list.index) list.switch(index);
      if (audio.paused) player.play();
      update();
    }
    list.audios.forEach(function (track, index) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = track.name;
      item.addEventListener("click", () => choose(index));
      queue.appendChild(item);
    });
    function clock(seconds) {
      return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
    }
    function updateTime() {
      if (!panel.open) return;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      progress.disabled = !duration;
      progress.max = duration;
      progress.value = audio.currentTime;
      current.textContent = clock(audio.currentTime);
      total.textContent = duration ? clock(duration) : "--:--";
      progress.setAttribute("aria-valuetext", current.textContent);
    }
    function update() {
      const track = list.audios[list.index];
      if (!track) return;
      if (trigger) {
        trigger.classList.toggle("is-playing", !audio.paused);
        trigger.setAttribute("aria-label", audio.paused ? "打开播放器" : "正在播放 " + track.name + "，打开播放器");
      }
      if (!panel.open) return;
      if (list.index !== shownTrack) {
        shownTrack = list.index;
        cover.src = track.cover;
        title.textContent = track.name;
        artist.textContent = track.artist;
        Array.from(queue.children).forEach((item, index) => {
          item.setAttribute("aria-current", String(index === shownTrack));
        });
      }
      play.textContent = audio.paused ? "播放" : "暂停";
      updateTime();
    }
    function close(restoreFocus) {
      if (!panel.open) return;
      panel.close();
      if (trigger && restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
    }
    function mount() {
      const menus = document.querySelector("#nav #menus");
      if (!compact.matches || !menus) {
        close(false);
        if (trigger) trigger.remove();
        trigger = null;
        return;
      }
      if (trigger && menus.contains(trigger)) return;
      trigger = document.createElement("button");
      trigger.id = "blog-music-button";
      trigger.type = "button";
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", panel.id);
      trigger.innerHTML = '<span class="site-page"><i class="fas fa-music fa-fw" aria-hidden="true"></i></span>';
      trigger.addEventListener("click", () => {
        if (!panel.open) panel.showModal();
        update();
      });
      menus.insertBefore(trigger, menus.querySelector("#toggle-menu"));
      update();
    }
    panel.querySelector(".music-close").addEventListener("click", () => close(true));
    panel.addEventListener("cancel", event => {
      event.preventDefault();
      close(true);
    });
    panel.addEventListener("click", event => {
      if (event.target !== panel) return;
      const box = panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) close(true);
    });
    play.addEventListener("click", () => audio.paused ? player.play() : player.pause());
    previous.addEventListener("click", () => choose((list.index + list.audios.length - 1) % list.audios.length));
    next.addEventListener("click", () => choose((list.index + 1) % list.audios.length));
    progress.addEventListener("input", () => {
      if (!progress.disabled) player.seek(Number(progress.value));
      updateTime();
    });
    ["play", "pause", "ended", "error"].forEach(event => audio.addEventListener(event, update));
    ["timeupdate", "durationchange", "loadedmetadata"].forEach(event => audio.addEventListener(event, updateTime));
    // APlayer 在更新 list.index 之前触发 listswitch。
    player.on("listswitch", () => queueMicrotask(update));
    compact.addEventListener("change", mount);
    document.addEventListener("midnight-bar:open", () => close(false));
    document.addEventListener("pjax:send", () => close(false));
    document.addEventListener("pjax:complete", mount);
    window.addEventListener("pagehide", () => close(false));
    window.addEventListener("pageshow", mount);
    mount();
  }

  function initBlogPlayer() {
    if (window.__blogAPlayer || typeof window.APlayer !== "function") {
      return;
    }

    var container = document.getElementById("blog-aplayer");
    if (!container) {
      return;
    }

    var player = new window.APlayer({
      container: container,
      fixed: true,
      autoplay: false,
      theme: "#49b1f5",
      loop: "all",
      order: "list",
      preload: "metadata",
      volume: 0.7,
      mutex: true,
      listFolded: true,
      lrcType: 0,
      audio: AUDIO_LIST
    });

    window.__blogAPlayer = player;
    setupMutex(player);
    if (window.matchMedia && typeof HTMLDialogElement !== "undefined" && HTMLDialogElement.prototype.showModal) {
      setupMobileControls(player);
      container.classList.add("has-mobile-controls");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBlogPlayer);
  } else {
    initBlogPlayer();
  }
})();
