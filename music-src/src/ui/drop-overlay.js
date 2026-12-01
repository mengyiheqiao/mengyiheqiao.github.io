import { COPY } from '../config.js';

export function createDropOverlay(root) {
  const el = document.createElement('div');
  el.className = 'drop-overlay';
  el.innerHTML = `
    <div class="drop-ring" id="drop-ring"></div>
    <div class="drop-text" id="drop-text">${COPY.dropping}</div>
  `;
  root.appendChild(el);

  const ring = el.querySelector('#drop-ring');
  const text = el.querySelector('#drop-text');
  let errTimer = null;

  return {
    showDrag(dragging) {
      if (errTimer) return;
      text.textContent = COPY.dropping;
      ring.classList.remove('is-shake');
      el.classList.toggle('is-visible', !!dragging);
    },
    showError(message) {
      clearTimeout(errTimer);
      text.textContent = message;
      ring.classList.remove('is-shake');
      void ring.offsetWidth;
      ring.classList.add('is-shake');
      el.classList.add('is-visible');
      errTimer = setTimeout(() => {
        errTimer = null;
        el.classList.remove('is-visible');
        ring.classList.remove('is-shake');
      }, 2000);
    }
  };
}
