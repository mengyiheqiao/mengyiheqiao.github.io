import { ANALYSIS } from '../config.js';
import { parseMidiBuffer } from '../midi/parse.js';
import { analyzeSong } from '../midi/analyze.js';
import { applyHumanize } from '../midi/humanize.js';

function stripExt(name) {
  return String(name || '').replace(/\.(mid|midi)$/i, '');
}

/**
 * Validate and parse a local File into { song, rawVelocities }.
 * @param {File} file
 */
export async function loadLocalMidiFile(file) {
  if (!file) throw new Error('INVALID');
  if (file.size > ANALYSIS.maxFileBytes) {
    const err = new Error('TOO_LARGE');
    err.code = 'TOO_LARGE';
    throw err;
  }

  const buf = await file.arrayBuffer();
  const parsed = parseMidiBuffer(buf);
  const title = stripExt(file.name) || '本地曲谱';
  const palette = /avid|86|sawano|voices|sky|blue/i.test(file.name)
    ? 'avid'
    : /silence|titan|aot|unravel|crimson|flame|guren/i.test(file.name)
      ? 'crimson'
      : 'shinkai';
  const meta = {
    id: `local-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    title,
    titleLatin: '',
    composer: '本地曲谱',
    composerZh: '',
    year: null,
    key: '',
    palette,
    source: 'local',
    fileName: file.name
  };
  const song = analyzeSong(parsed, meta);
  const rawVelocities = song.notes.map(n => n.vel);
  if (song.stats.flatVelocity) {
    applyHumanize(song, true, rawVelocities);
  }
  return { song, rawVelocities, meta };
}

export function bindDropAndPicker(fileInput, { onDragState, onFiles }) {
  let dragDepth = 0;

  window.addEventListener('dragenter', ev => {
    if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types).includes('Files')) return;
    dragDepth += 1;
    onDragState(true);
  });

  window.addEventListener('dragover', ev => {
    ev.preventDefault();
  });

  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      onDragState(false);
    }
  });

  window.addEventListener('drop', ev => {
    ev.preventDefault();
    dragDepth = 0;
    onDragState(false);
    if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
      onFiles(Array.from(ev.dataTransfer.files));
    }
  });

  if (fileInput) {
    fileInput.addEventListener('change', ev => {
      const files = Array.from(ev.target.files || []);
      ev.target.value = '';
      if (files.length) onFiles(files);
    });
  }
}
