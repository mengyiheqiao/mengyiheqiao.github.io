import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Midi } = require('@tonejs/midi');

const root = path.resolve(import.meta.dirname, '..');
const midiRoot = path.join(root, 'public', 'midi');
const acgDir = path.join(midiRoot, 'acg');
const tracksPath = path.join(root, 'public', 'tracks.json');

fs.mkdirSync(midiRoot, { recursive: true });
fs.mkdirSync(acgDir, { recursive: true });

const tracks = fs.existsSync(tracksPath) ? JSON.parse(fs.readFileSync(tracksPath, 'utf8')) : [];
const knownFiles = new Set(tracks.map(t => String(t.file || '').replace(/\\/g, '/').toLowerCase()));

function slugify(name) {
  return name
    .replace(/\.(mid|midi)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '') || `track-${Date.now()}`;
}

function guessPalette(name, category) {
  if (/avid|86|sawano|voices|sky|blue/i.test(name)) return 'avid';
  if (/silence|titan|aot|unravel|crimson|flame|guren/i.test(name)) return 'crimson';
  if (category === 'acg') return 'shinkai';
  return 'moon';
}

function scanDir(dir, category, relPrefix) {
  const added = [];
  if (!fs.existsSync(dir)) return added;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(mid|midi)$/i.test(entry.name)) continue;
    const relPath = `${relPrefix}/${entry.name}`;
    if (knownFiles.has(relPath.toLowerCase())) continue;

    const fullPath = path.join(dir, entry.name);
    try {
      const buf = fs.readFileSync(fullPath);
      const midi = new Midi(buf);
      const noteCount = midi.tracks.reduce(
        (sum, tr) => (tr.channel === 9 ? sum : sum + tr.notes.length),
        0
      );
      if (noteCount === 0) {
        console.warn(`[SKIP EMPTY] ${relPath}`);
        continue;
      }
      const cleanTitle = entry.name.replace(/\.(mid|midi)$/i, '').replace(/[_-]+/g, ' ').trim();
      const baseId = slugify(entry.name);
      let id = baseId;
      let n = 2;
      while (tracks.some(t => t.id === id)) {
        id = `${baseId}-${n++}`;
      }
      const item = {
        id,
        category,
        palette: guessPalette(entry.name, category),
        title: cleanTitle,
        titleLatin: category === 'acg' ? 'Anime Piano Arrangement' : '',
        composer: category === 'acg' ? 'Local ACG Collection' : 'Piano Solo',
        composerZh: category === 'acg' ? '动漫钢琴曲' : '',
        file: relPath,
        night: true
      };
      tracks.push(item);
      knownFiles.add(relPath.toLowerCase());
      added.push(item);
      console.log(`[ADDED] ${relPath} -> id="${item.id}" palette="${item.palette}" notes=${noteCount}`);
    } catch (err) {
      console.warn(`[SKIP INVALID] ${relPath}: ${err.message}`);
    }
  }
  return added;
}

const addedClassical = scanDir(midiRoot, 'classical', 'midi');
const addedAcg = scanDir(acgDir, 'acg', 'midi/acg');

if (addedClassical.length || addedAcg.length) {
  fs.writeFileSync(tracksPath, JSON.stringify(tracks, null, 2) + '\n', 'utf8');
  console.log(`Updated public/tracks.json (+${addedClassical.length + addedAcg.length} tracks).`);
} else {
  console.log('No new MIDI files found under public/midi or public/midi/acg.');
}

execFileSync(process.execPath, [path.join(import.meta.dirname, 'check-midi.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(import.meta.dirname, 'subset-fonts.mjs')], { stdio: 'inherit' });
