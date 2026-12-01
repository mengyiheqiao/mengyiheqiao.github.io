const SHORTCUTS = [
  ['Space', '播放 / 暂停'],
  ['← / →', '后退 / 前进 10 秒'],
  ['N / B', '下一首 / 上一首'],
  ['V', '切换「海」与「琴」视图'],
  ['M', '打开节目单'],
  ['Enter', '进入 / 离开纯净模式'],
  ['↑ / ↓', '调节音量'],
  ['0', '静音 / 恢复'],
  ['Z / X', '弹奏键盘降八度 / 升八度'],
  ['A-L / W-P', '电脑键盘即兴弹奏（支持调内和声辅助）'],
  ['Esc', '退出纯净模式或关闭当前浮层'],
  ['?', '显示 / 收起本快捷键说明']
];

export function createHelpModal(root, onClose) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', '快捷键说明');

  const rows = SHORTCUTS.map(
    ([k, desc]) => `<span class="help-key">${k}</span><span>${desc}</span>`
  ).join('');

  backdrop.innerHTML = `
    <div class="program-panel">
      <h2 class="panel-heading">键位与微光</h2>
      <div class="help-grid">${rows}</div>
    </div>
  `;
  root.appendChild(backdrop);

  function close() {
    backdrop.classList.remove('is-open');
    onClose?.();
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  return {
    open() {
      backdrop.classList.add('is-open');
    },
    close,
    isOpen() {
      return backdrop.classList.contains('is-open');
    }
  };
}
