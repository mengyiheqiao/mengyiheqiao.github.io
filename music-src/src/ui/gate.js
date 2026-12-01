import { COPY } from '../config.js';

export function createGate(root, onStart) {
  const el = document.createElement('div');
  el.className = 'gate-overlay';
  el.innerHTML = `
    <p class="gate-prompt">${COPY.gatePrompt}</p>
    <button type="button" class="gate-action" aria-label="${COPY.gateButton}">
      <span class="gate-dot" aria-hidden="true"></span>
      <span>${COPY.gateButton}</span>
    </button>
  `;
  root.appendChild(el);

  let triggered = false;
  const trigger = () => {
    if (triggered) return;
    triggered = true;
    onStart();
  };

  el.addEventListener('click', trigger);

  return {
    setVisible(vis) {
      el.classList.toggle('is-hidden', !vis);
      if (vis) triggered = false;
    }
  };
}
