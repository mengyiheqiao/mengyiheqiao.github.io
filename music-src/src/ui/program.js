import { COPY, PALETTES } from '../config.js';
import { formatPrimeDuration } from '../util/format.js';
import { buildDensityPath } from './progress.js';

function isNightWindow() {
  const h = new Date().getHours();
  return h >= 23 || h < 5;
}

function makeTrackItem(track, { isActive, durationSec, density, onPick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'program-item' + (isActive ? ' is-active' : '');

  const row = document.createElement('div');
  row.className = 'program-row';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'program-title-wrap';

  const dot = document.createElement('span');
  dot.className = 'program-dot';
  titleWrap.appendChild(dot);

  const zh = document.createElement('span');
  zh.className = 'program-title-zh';
  zh.textContent = track.title || track.fileName || 'Untitled';
  titleWrap.appendChild(zh);

  if (track.titleLatin) {
    const latin = document.createElement('span');
    latin.className = 'program-title-latin';
    latin.textContent = track.titleLatin;
    titleWrap.appendChild(latin);
  }

  const right = document.createElement('span');
  right.className = 'program-right';
  const parts = [];
  if (track.key) parts.push(track.key);
  if (durationSec > 0) parts.push(formatPrimeDuration(durationSec));
  right.textContent = parts.join('  ');

  row.appendChild(titleWrap);
  row.appendChild(right);
  btn.appendChild(row);

  const palLabel = track.palette && PALETTES[track.palette] ? PALETTES[track.palette].label : '';
  const compText = [track.composerZh, track.composer, track.year].filter(Boolean).join(' · ');
  if (compText || palLabel) {
    const comp = document.createElement('div');
    comp.className = 'program-composer';
    comp.textContent = compText;
    if (palLabel) {
      const pTag = document.createElement('span');
      pTag.className = 'program-palette-tag';
      pTag.textContent = `[${palLabel}]`;
      comp.appendChild(pTag);
    }
    btn.appendChild(comp);
  }

  if (density && density.length) {
    const densWrap = document.createElement('div');
    densWrap.className = 'program-density';
    densWrap.innerHTML = `<svg width="240" height="18" viewBox="0 0 240 18" aria-hidden="true"><path fill="rgba(237,230,214,0.28)" d="${buildDensityPath(density, 240, 18)}"></path></svg>`;
    btn.appendChild(densWrap);
  }

  btn.addEventListener('click', () => onPick(track));
  return btn;
}

export function createProgramModal(root, { onSelect, onLocalFiles, onOpenColophon, onClose }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', COPY.programTitle);

  backdrop.innerHTML = `
    <div class="program-panel">
      <h2 class="panel-heading">${COPY.programTitle}</h2>
      <div class="program-tabs" role="tablist" aria-label="曲目分类">
        <button type="button" data-cat="all" class="is-on">全部</button>
        <button type="button" data-cat="acg">ACG · 臻选</button>
        <button type="button" data-cat="classical">古典 · 夜曲</button>
      </div>
      <div id="program-list"></div>
      <div class="program-footer">
        <button type="button" class="open-local-btn" id="btn-open-local">${COPY.openFile}</button>
        <input type="file" id="input-local-midi" accept=".mid,.midi" multiple hidden>
        <span class="subtle">${COPY.dropHint}</span>
        <span class="subtle">${COPY.privacyNote}</span>
        <button type="button" class="subtle" id="btn-program-colophon">关于与致谢</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  const listEl = backdrop.querySelector('#program-list');
  const fileInput = backdrop.querySelector('#input-local-midi');
  const openLocalBtn = backdrop.querySelector('#btn-open-local');
  const colophonBtn = backdrop.querySelector('#btn-program-colophon');
  const tabBtns = backdrop.querySelectorAll('.program-tabs button');

  let activeCategory = 'all';
  let state = {
    tracks: [],
    localTracks: [],
    activeId: null,
    durations: new Map(),
    densities: new Map()
  };

  function close() {
    backdrop.classList.remove('is-open');
    onClose?.();
  }

  function renderTracks(tracks, labelText) {
    if (!tracks.length) return;
    if (labelText) {
      const label = document.createElement('div');
      label.className = 'program-group-label';
      label.textContent = labelText;
      listEl.appendChild(label);
    }
    for (const t of tracks) {
      listEl.appendChild(makeTrackItem(t, {
        isActive: t.id === state.activeId,
        durationSec: state.durations.get(t.id) || t.durationSec || 0,
        density: state.densities.get(t.id),
        onPick: (picked) => {
          close();
          onSelect(picked, false);
        }
      }));
    }
  }

  function render() {
    listEl.textContent = '';
    const nightFirst = isNightWindow();
    const sorter = (a, b) => (nightFirst ? (b.night ? 1 : 0) - (a.night ? 1 : 0) : 0);

    if (state.localTracks.length > 0) {
      const label = document.createElement('div');
      label.className = 'program-group-label';
      label.textContent = COPY.localGroup;
      listEl.appendChild(label);
      for (const t of state.localTracks) {
        listEl.appendChild(makeTrackItem(t, {
          isActive: t.id === state.activeId,
          durationSec: state.durations.get(t.id) || t.durationSec || 0,
          density: state.densities.get(t.id),
          onPick: (picked) => {
            close();
            onSelect(picked, true);
          }
        }));
      }
    }

    const acgTracks = state.tracks.filter(t => t.category === 'acg').sort(sorter);
    const classicalTracks = state.tracks.filter(t => t.category !== 'acg').sort(sorter);

    if (activeCategory === 'all') {
      renderTracks(acgTracks, 'ACG · 臻选');
      renderTracks(classicalTracks, '古典 · 夜曲');
    } else if (activeCategory === 'acg') {
      renderTracks(acgTracks, null);
    } else {
      renderTracks(classicalTracks, null);
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      tabBtns.forEach(b => b.classList.toggle('is-on', b === btn));
      render();
    });
  });

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  openLocalBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      close();
      onLocalFiles(fileInput.files);
      fileInput.value = '';
    }
  });
  colophonBtn.addEventListener('click', () => {
    close();
    onOpenColophon?.();
  });

  return {
    setData(partial) {
      state = { ...state, ...partial };
      render();
    },
    open() {
      render();
      backdrop.classList.add('is-open');
    },
    close,
    isOpen() {
      return backdrop.classList.contains('is-open');
    }
  };
}
