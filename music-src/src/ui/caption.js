import { COPY } from '../config.js';
import { formatPrimeDuration } from '../util/format.js';

export function createCaption(root, { onRawPlay, onSaveStarmap }) {
  const el = document.createElement('div');
  el.className = 'center-caption';
  root.appendChild(el);

  const liveAnnouncer = document.createElement('div');
  liveAnnouncer.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);';
  liveAnnouncer.setAttribute('aria-live', 'polite');
  root.appendChild(liveAnnouncer);

  let hideTimer = null;

  function clearTimer() {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  return {
    announceTrack(title) {
      liveAnnouncer.textContent = title ? `正在演奏：${title}` : '';
    },
    showInterlude(meta) {
      clearTimer();
      el.classList.remove('at-ending', 'is-interactive');
      const yearStr = meta.year ? `, ${meta.year}` : '';
      const comp = [meta.composerZh, meta.composer].filter(Boolean).join('  ');
      el.innerHTML = `
        <p class="cap-zh">${meta.title || ''}</p>
        ${meta.titleLatin ? `<p class="cap-latin">${meta.titleLatin}</p>` : ''}
        ${comp ? `<p class="cap-sub">${comp}${yearStr}</p>` : ''}
      `;
      el.classList.add('is-visible');
    },
    showParseCard(song) {
      clearTimer();
      el.classList.remove('at-ending');
      el.classList.add('is-interactive');
      const summary = `${song.stats.voiceCount} 个声部，${song.stats.noteCount} 个音符，${formatPrimeDuration(song.duration)}`;
      el.innerHTML = `
        <p class="cap-zh"></p>
        <p class="cap-sub">${summary}</p>
        ${
          song.stats.flatVelocity
            ? `<p class="cap-sub">${COPY.humanizeNote}</p>
               <button type="button" class="cap-btn" id="cap-raw-btn">${COPY.playRawBtn}</button>`
            : ''
        }
      `;
      el.querySelector('.cap-zh').textContent = song.title || '';
      const btn = el.querySelector('#cap-raw-btn');
      if (btn) {
        btn.addEventListener('click', () => {
          onRawPlay();
          btn.remove();
        });
      }
      el.classList.add('is-visible');
      hideTimer = setTimeout(() => this.hide(), 2500);
    },
    showEnding(song) {
      clearTimer();
      el.classList.add('at-ending', 'is-interactive');
      const txt = COPY.endingStats
        .replace('{notes}', String(song.stats.noteCount))
        .replace('{dur}', formatPrimeDuration(song.duration));
      el.innerHTML = `
        <p class="cap-sub">${txt}</p>
        <button type="button" class="cap-btn" id="cap-save-btn">${COPY.saveStarmap}</button>
      `;
      el.querySelector('#cap-save-btn').addEventListener('click', () => onSaveStarmap());
      el.classList.add('is-visible');
    },
    hide() {
      clearTimer();
      el.classList.remove('is-visible', 'is-interactive');
    }
  };
}
