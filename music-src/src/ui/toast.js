export function createToast(root) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  root.appendChild(el);

  let timer = null;
  return {
    show(text, ms = 4000) {
      el.textContent = text;
      el.classList.add('is-visible');
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        el.classList.remove('is-visible');
      }, ms);
    }
  };
}
