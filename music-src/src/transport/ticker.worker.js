import { TIME } from '../config.js';

let timerId = null;

self.onmessage = ev => {
  const { cmd, intervalMs } = ev.data || {};
  if (cmd === 'start') {
    if (timerId !== null) clearInterval(timerId);
    timerId = setInterval(() => {
      self.postMessage('tick');
    }, intervalMs || TIME.tickMs);
  } else if (cmd === 'stop') {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }
};
