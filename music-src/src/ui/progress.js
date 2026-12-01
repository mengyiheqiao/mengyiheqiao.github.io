import { clamp } from '../util/easing.js';
import { formatPrimeDuration } from '../util/format.js';

export function buildDensityPath(density, width, height) {
  if (!density || !density.length) return '';
  const n = density.length;
  let d = `M 0 ${height}`;
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1)) * width;
    const y = height - density[i] * (height - 2);
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  d += ` L ${width} ${height} Z`;
  return d;
}

export function createProgressBar(root, onSeek) {
  const wrap = document.createElement('div');
  wrap.className = 'progress-hit';
  wrap.innerHTML = `
    <div class="progress-line"><div class="progress-line-fill"></div></div>
    <svg class="progress-silhouette" viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id="prog-played-clip">
          <rect id="prog-clip-rect" x="0" y="0" width="0" height="24"></rect>
        </clipPath>
      </defs>
      <path id="prog-path-bg" fill="rgba(237,230,214,0.28)"></path>
      <path id="prog-path-fg" fill="rgba(237,230,214,0.55)" clip-path="url(#prog-played-clip)"></path>
      <line id="prog-preview-line" x1="0" y1="0" x2="0" y2="24" stroke="rgba(237,230,214,0.78)" stroke-width="0.6" opacity="0"></line>
    </svg>
    <div class="progress-time-tip">0′00″</div>
  `;
  root.appendChild(wrap);

  const lineFill = wrap.querySelector('.progress-line-fill');
  const pathBg = wrap.querySelector('#prog-path-bg');
  const pathFg = wrap.querySelector('#prog-path-fg');
  const clipRect = wrap.querySelector('#prog-clip-rect');
  const previewLine = wrap.querySelector('#prog-preview-line');
  const timeTip = wrap.querySelector('.progress-time-tip');

  let duration = 0;
  let dragging = false;
  let hoverFrac = 0;

  function updateHover(clientX) {
    const rect = wrap.getBoundingClientRect();
    hoverFrac = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const xSvg = hoverFrac * 240;
    previewLine.setAttribute('x1', xSvg.toFixed(2));
    previewLine.setAttribute('x2', xSvg.toFixed(2));
    previewLine.setAttribute('opacity', '1');
    timeTip.style.left = `${clamp(clientX, 24, window.innerWidth - 24)}px`;
    timeTip.textContent = formatPrimeDuration(hoverFrac * duration);
  }

  wrap.addEventListener('pointerdown', ev => {
    if (!duration) return;
    dragging = true;
    wrap.classList.add('is-dragging');
    wrap.setPointerCapture(ev.pointerId);
    updateHover(ev.clientX);
  });

  wrap.addEventListener('pointermove', ev => {
    if (!duration) return;
    updateHover(ev.clientX);
  });

  wrap.addEventListener('pointerup', ev => {
    if (!dragging) return;
    dragging = false;
    wrap.classList.remove('is-dragging');
    updateHover(ev.clientX);
    onSeek(hoverFrac * duration);
  });

  wrap.addEventListener('pointerleave', () => {
    if (!dragging) previewLine.setAttribute('opacity', '0');
  });

  return {
    setSong(song) {
      duration = song ? song.duration : 0;
      const d = song ? buildDensityPath(song.analysis.density, 240, 24) : '';
      pathBg.setAttribute('d', d);
      pathFg.setAttribute('d', d);
    },
    setTime(t) {
      const frac = duration > 0 ? clamp(t / duration, 0, 1) : 0;
      lineFill.style.width = `${(frac * 100).toFixed(3)}%`;
      clipRect.setAttribute('width', (frac * 240).toFixed(2));
    }
  };
}
