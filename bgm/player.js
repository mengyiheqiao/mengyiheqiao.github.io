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
    if (typeof window.BroadcastChannel === "function") {
      try {
        bus = new window.BroadcastChannel(BUS_CHANNEL);
        bus.onmessage = function (ev) {
          var data = ev && ev.data;
          if (data && (data.source === "yechao" || data.source === "room") && data.action === "play") {
            player.pause();
          }
        };
      } catch (e) {
        bus = null;
      }
    }

    window.addEventListener("storage", function (ev) {
      if (ev.key !== MUTEX_KEY || !ev.newValue) return;
      try {
        var data = JSON.parse(ev.newValue);
        if (data && (data.source === "yechao" || data.source === "room") && data.action === "play") {
          player.pause();
        }
      } catch (e) {
        /* ignore */
      }
    });

    player.on("play", function () {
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
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBlogPlayer);
  } else {
    initBlogPlayer();
  }
})();
