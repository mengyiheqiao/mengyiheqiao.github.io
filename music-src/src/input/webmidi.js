/**
 * Lazy Web MIDI connector (requested only on first play key or opening settings).
 */
export class WebMidiInput {
  constructor({ onNoteOn, onNoteOff, onPedal, onSoftPedal, onConnected }) {
    this.onNoteOn = onNoteOn;
    this.onNoteOff = onNoteOff;
    this.onPedal = onPedal;
    this.onSoftPedal = onSoftPedal;
    this.onConnected = onConnected;
    this.access = null;
    this.requested = false;
    this.announced = new Set();
  }

  async ensureConnected() {
    if (this.requested || !navigator.requestMIDIAccess) return;
    this.requested = true;
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.bindInputs();
      this.access.onstatechange = () => this.bindInputs();
    } catch {
      /* user denied or unsupported */
    }
  }

  bindInputs() {
    if (!this.access) return;
    for (const input of this.access.inputs.values()) {
      if (!this.announced.has(input.id) && input.state === 'connected') {
        this.announced.add(input.id);
        this.onConnected?.(input.name || 'MIDI Keyboard');
      }
      input.onmidimessage = ev => this.handleMessage(ev.data);
    }
  }

  handleMessage(data) {
    if (!data || data.length < 2) return;
    const status = data[0] & 0xf0;
    const d1 = data[1];
    const d2 = data.length > 2 ? data[2] : 0;

    if (status === 0x90 && d2 > 0) {
      this.onNoteOn(d1, d2 / 127);
    } else if (status === 0x80 || (status === 0x90 && d2 === 0)) {
      this.onNoteOff(d1);
    } else if (status === 0xb0) {
      if (d1 === 64) {
        this.onPedal(d2 >= 64);
      } else if (d1 === 67) {
        this.onSoftPedal(d2 >= 64);
      }
    }
  }
}
