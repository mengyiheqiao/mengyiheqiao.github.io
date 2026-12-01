import { moonPhase } from '../util/moon.js';

export function createHud(root, handlers) {
  const el = document.createElement('div');
  el.className = 'hud-layer';
  const moon = moonPhase();

  el.innerHTML = `
    <div class="hud-top-left">
      <a href="/" aria-label="返回 jiayulee 首页">jiayulee</a>
      <span>/</span>
      <span>夜潮</span>
    </div>
    <div class="hud-top-right">
      <span>今夜 ${moon.name}</span>
      <span id="hud-sleep-badge" hidden></span>
    </div>
    <div class="hud-bottom" id="hud-bottom">
      <div class="track-block">
        <p class="track-title-zh" id="hud-title-zh"></p>
        <p class="track-title-latin" id="hud-title-latin"></p>
        <p class="track-meta" id="hud-meta"></p>
      </div>
      <div class="controls-row">
        <button class="icon-ctrl" id="btn-play" type="button" aria-label="播放或暂停">
          <svg id="ic-play" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
          <svg id="ic-pause" viewBox="0 0 24 24" hidden><line x1="8" y1="5" x2="8" y2="19"></line><line x1="16" y1="5" x2="16" y2="19"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-next" type="button" aria-label="下一首">
          <svg viewBox="0 0 24 24"><polygon points="5 4 15 12 5 20 5 4"></polygon><line x1="19" y1="5" x2="19" y2="19"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-program" type="button" aria-label="节目单">
          <svg viewBox="0 0 24 24"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-view" type="button" aria-label="切换海与琴视图">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"></circle><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none"></path></svg>
        </button>
        <button class="icon-ctrl" id="btn-pure" type="button" aria-label="纯净模式">
          <svg viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-more" type="button" aria-label="更多设置">
          <svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1" fill="currentColor"></circle><circle cx="12" cy="12" r="1" fill="currentColor"></circle><circle cx="19" cy="12" r="1" fill="currentColor"></circle></svg>
        </button>
      </div>
    </div>
  `;
  root.appendChild(el);

  const hudBottom = el.querySelector('#hud-bottom');
  const titleZh = el.querySelector('#hud-title-zh');
  const titleLatin = el.querySelector('#hud-title-latin');
  const metaEl = el.querySelector('#hud-meta');
  const sleepBadge = el.querySelector('#hud-sleep-badge');
  const icPlay = el.querySelector('#ic-play');
  const icPause = el.querySelector('#ic-pause');

  el.querySelector('#btn-play').addEventListener('click', handlers.onTogglePlay);
  el.querySelector('#btn-next').addEventListener('click', handlers.onNext);
  el.querySelector('#btn-program').addEventListener('click', handlers.onToggleProgram);
  el.querySelector('#btn-view').addEventListener('click', handlers.onToggleView);
  el.querySelector('#btn-pure').addEventListener('click', handlers.onTogglePure);
  el.querySelector('#btn-more').addEventListener('click', handlers.onToggleSettings);

  return {
    setTrack(meta) {
      if (!meta) return;
      titleZh.textContent = meta.title || '';
      titleLatin.textContent = meta.titleLatin || '';
      titleLatin.hidden = !meta.titleLatin;
      const year = meta.year ? `, ${meta.year}` : '';
      const comp = [meta.composerZh, meta.composer].filter(Boolean).join('  ');
      metaEl.textContent = comp ? `${comp}${year}` : '';
    },
    setPlaying(playing) {
      icPlay.hidden = playing;
      icPause.hidden = !playing;
    },
    setSleepRemaining(sec) {
      if (sec > 0) {
        const m = Math.ceil(sec / 60);
        sleepBadge.textContent = `${m}m`;
        sleepBadge.hidden = false;
      } else {
        sleepBadge.hidden = true;
      }
    },
    setPianoOffset(isPianoView, keyboardPx) {
      hudBottom.style.transform = isPianoView
        ? `translateY(-${Math.round(keyboardPx + 16)}px)`
        : 'translateY(0)';
    }
  };
}
