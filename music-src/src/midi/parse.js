import { Midi } from '@tonejs/midi';
import { ANALYSIS } from '../config.js';
import { clamp } from '../util/easing.js';

function foldMidi(m) {
  let v = Math.round(m);
  while (v < 21) v += 12;
  while (v > 108) v -= 12;
  return clamp(v, 21, 108);
}

/**
 * Parse raw MIDI ArrayBuffer into normalized notes & pedals.
 * @param {ArrayBuffer} arrayBuffer
 */
export function parseMidiBuffer(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength > ANALYSIS.maxFileBytes) {
    const err = new Error('TOO_LARGE');
    err.code = 'TOO_LARGE';
    throw err;
  }

  // Verify MThd header before handing to @tonejs/midi
  const head = new Uint8Array(arrayBuffer, 0, Math.min(4, arrayBuffer.byteLength));
  if (
    head.length < 4 ||
    head[0] !== 0x4d ||
    head[1] !== 0x54 ||
    head[2] !== 0x68 ||
    head[3] !== 0x64
  ) {
    const err = new Error('INVALID');
    err.code = 'INVALID';
    throw err;
  }

  let midiObj;
  try {
    midiObj = new Midi(arrayBuffer);
  } catch {
    const err = new Error('INVALID');
    err.code = 'INVALID';
    throw err;
  }

  const rawNotes = [];
  const rawPedals = [];
  let voiceCount = 0;

  for (const track of midiObj.tracks) {
    if (track.channel === 9) continue;
    if (track.notes && track.notes.length > 0) {
      voiceCount += 1;
      for (const n of track.notes) {
        const dur = Math.max(0.03, n.duration || 0);
        const t = Math.max(0, n.time || 0);
        rawNotes.push({
          t,
          keyUp: t + dur,
          soundEnd: t + dur,
          midi: foldMidi(n.midi),
          vel: clamp(n.velocity ?? 0.5, 0.01, 1),
          group: 0,
          groupSize: 1,
          isMelody: false,
          register: 'mid'
        });
      }
    }

    const cc64 = track.controlChanges && track.controlChanges[64];
    if (Array.isArray(cc64)) {
      for (const ev of cc64) {
        rawPedals.push({
          t: Math.max(0, ev.time || 0),
          down: (ev.value ?? 0) >= 0.5 // @tonejs/midi normalizes 0..1 (64/127 >= 0.5039)
        });
      }
    }
  }

  if (rawNotes.length === 0) {
    const err = new Error('EMPTY');
    err.code = 'EMPTY';
    throw err;
  }

  rawNotes.sort((a, b) => (a.t !== b.t ? a.t - b.t : a.midi - b.midi));

  // Sort & deduplicate consecutive identical pedal states
  rawPedals.sort((a, b) => a.t - b.t);
  const pedals = [];
  for (const ev of rawPedals) {
    if (pedals.length === 0) {
      pedals.push(ev);
    } else {
      const prev = pedals[pedals.length - 1];
      if (Math.abs(ev.t - prev.t) < 1e-4) {
        prev.down = ev.down;
      } else if (ev.down !== prev.down) {
        pedals.push(ev);
      }
    }
  }

  // Gentle auto-pedal fallback for sheet-music MIDI exports with zero CC64 events
  const syntheticPedal = pedals.length === 0;
  if (syntheticPedal) {
    let lastResetT = rawNotes[0].t;
    pedals.push({ t: lastResetT, down: true });
    for (let i = 1; i < rawNotes.length; i += 1) {
      const n = rawNotes[i];
      const dtSinceReset = n.t - lastResetT;
      if ((n.midi < 52 && dtSinceReset >= 0.75) || dtSinceReset >= 2.0) {
        pedals.push({ t: Math.max(0, n.t - 0.025), down: false });
        pedals.push({ t: n.t, down: true });
        lastResetT = n.t;
      }
    }
    const lastEnd = rawNotes.reduce((m, n) => Math.max(m, n.keyUp), 0);
    pedals.push({ t: lastEnd + 0.5, down: false });
  }

  // Compute soundEnd considering CC64 sustain pedal (capped at keyUp + maxExt)
  const maxExt = syntheticPedal ? 1.8 : 12;
  let pCursor = 0;
  const noteSortByUp = rawNotes.slice().sort((a, b) => a.keyUp - b.keyUp);
  for (const note of noteSortByUp) {
    const up = note.keyUp;
    while (pCursor < pedals.length && pedals[pCursor].t <= up) {
      pCursor += 1;
    }
    const downAtUp = pCursor > 0 ? pedals[pCursor - 1].down : false;
    if (!downAtUp) {
      note.soundEnd = up;
    } else {
      let releaseT = up + maxExt;
      for (let j = pCursor; j < pedals.length; j += 1) {
        if (!pedals[j].down) {
          releaseT = pedals[j].t;
          break;
        }
      }
      note.soundEnd = Math.min(releaseT, up + maxExt);
    }
  }

  return {
    notes: rawNotes,
    pedals,
    voiceCount
  };
}
