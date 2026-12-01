import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Midi } = require('@tonejs/midi');

const root = path.resolve(import.meta.dirname, '..');
const midiDir = path.join(root, 'public', 'midi');
const tracksPath = path.join(root, 'public', 'tracks.json');

const files = fs.existsSync(tracksPath)
  ? JSON.parse(fs.readFileSync(tracksPath, 'utf8')).map(t => t.file.replace(/^midi\//, ''))
  : fs.readdirSync(midiDir).filter(f => /\.mid$/i.test(f));

let failed = false;

for (const file of files) {
  const full = path.join(midiDir, file);
  if (!fs.existsSync(full)) {
    console.error(`[MISSING] ${file}`);
    failed = true;
    continue;
  }
  const buf = fs.readFileSync(full);
  const midi = new Midi(buf);

  const notes = [];
  let voiceCount = 0;
  let pedalEvents = 0;

  for (const track of midi.tracks) {
    if (track.channel === 9) continue;
    if (track.notes.length > 0) voiceCount += 1;
    for (const n of track.notes) {
      notes.push({
        t: n.time,
        dur: Math.max(0.03, n.duration),
        midi: n.midi,
        vel: n.velocity
      });
    }
    const cc64 = track.controlChanges && track.controlChanges[64];
    if (Array.isArray(cc64)) {
      pedalEvents += cc64.length;
    }
  }

  let minMidi = 127;
  let maxMidi = 0;
  let sumVel = 0;
  let maxEnd = 0;
  for (const n of notes) {
    if (n.midi < minMidi) minMidi = n.midi;
    if (n.midi > maxMidi) maxMidi = n.midi;
    sumVel += n.vel;
    if (n.t + n.dur > maxEnd) maxEnd = n.t + n.dur;
  }

  const meanVel = notes.length ? sumVel / notes.length : 0;
  let varVel = 0;
  for (const n of notes) {
    varVel += (n.vel - meanVel) ** 2;
  }
  const stdVel = notes.length ? Math.sqrt(varVel / notes.length) : 0;
  const ok = notes.length > 0;
  if (!ok) failed = true;
  const tag = !ok ? '[FAIL]' : stdVel < 0.03 ? '[OK* ]' : '[OK  ]';

  console.log(
    `${tag} ${file.padEnd(28)} notes=${String(notes.length).padStart(5)} voices=${voiceCount} range=${minMidi}-${maxMidi} pedal=${String(pedalEvents).padStart(4)} dur=${maxEnd.toFixed(1)}s velStd=${stdVel.toFixed(4)}`
  );
}

if (failed) {
  process.exitCode = 1;
}
