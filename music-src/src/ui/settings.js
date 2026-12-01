export function createSettingsPanel(root, { onChange, onTestLatency, onOpenColophon, onClose }) {
  const panel = document.createElement('div');
  panel.className = 'settings-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '更多设置');

  panel.innerHTML = `
    <div class="setting-row">
      <span>音量</span>
      <input id="set-vol" type="range" min="0" max="1" step="0.01" aria-label="音量">
    </div>
    <div class="setting-row">
      <span>海浪声</span>
      <div class="seg-btns">
        <button type="button" data-ambience="0">关</button>
        <button type="button" data-ambience="1">开</button>
      </div>
    </div>
    <div class="setting-row">
      <span>视觉色调</span>
      <div class="seg-btns">
        <button type="button" data-palette="auto">自动</button>
        <button type="button" data-palette="moon">月白</button>
        <button type="button" data-palette="avid">苍蓝</button>
        <button type="button" data-palette="crimson">暮绯</button>
        <button type="button" data-palette="shinkai">星穹</button>
      </div>
    </div>
    <div class="setting-row">
      <span>慢一点 (0.85×)</span>
      <div class="seg-btns">
        <button type="button" data-slow="0">正常</button>
        <button type="button" data-slow="1">舒缓</button>
      </div>
    </div>
    <div class="setting-row">
      <span>入眠定时</span>
      <div class="seg-btns">
        <button type="button" data-sleep="0">关</button>
        <button type="button" data-sleep="15">15m</button>
        <button type="button" data-sleep="30">30m</button>
        <button type="button" data-sleep="60">60m</button>
      </div>
    </div>
    <div class="setting-row">
      <span>耳机延迟</span>
      <div class="latency-group">
        <input id="set-latency" type="range" min="-100" max="400" step="5" aria-label="耳机延迟毫秒">
        <span id="set-latency-val" class="program-right" style="min-width:44px;text-align:right">0ms</span>
        <button type="button" id="btn-test-latency" class="program-right" style="color:var(--t1)">试听</button>
      </div>
    </div>
    <div class="setting-row">
      <span>和声辅助</span>
      <div class="seg-btns">
        <button type="button" data-assist="1">开</button>
        <button type="button" data-assist="0">关</button>
      </div>
    </div>
    <div class="setting-row">
      <span>连续播放</span>
      <div class="seg-btns">
        <button type="button" data-cont="1">开</button>
        <button type="button" data-cont="0">关</button>
      </div>
    </div>
    <div class="setting-row" style="padding-top:4px">
      <button type="button" id="btn-settings-colophon" class="subtle" style="font-size:12px;color:var(--t3)">关于与致谢</button>
      <button type="button" id="btn-settings-close" class="subtle" style="font-size:12px;color:var(--t2)">收起</button>
    </div>
  `;
  root.appendChild(panel);

  const volSlider = panel.querySelector('#set-vol');
  const latencySlider = panel.querySelector('#set-latency');
  const latencyVal = panel.querySelector('#set-latency-val');
  const testBtn = panel.querySelector('#btn-test-latency');

  volSlider.addEventListener('input', () => {
    onChange({ volume: parseFloat(volSlider.value), muted: false });
  });

  latencySlider.addEventListener('input', () => {
    const ms = parseInt(latencySlider.value, 10);
    latencyVal.textContent = `${ms > 0 ? '+' : ''}${ms}ms`;
    onChange({ latencyOffsetMs: ms });
  });

  panel.querySelectorAll('[data-ambience]').forEach((btn) => {
    btn.addEventListener('click', () => onChange({ ambience: btn.dataset.ambience === '1' }));
  });
  panel.querySelectorAll('[data-palette]').forEach((btn) => {
    btn.addEventListener('click', () => onChange({ paletteMode: btn.dataset.palette }));
  });
  panel.querySelectorAll('[data-slow]').forEach((btn) => {
    btn.addEventListener('click', () => onChange({ slowMode: btn.dataset.slow === '1' }));
  });
  panel.querySelectorAll('[data-sleep]').forEach((btn) => {
    btn.addEventListener('click', () => onChange({ sleepMinutes: parseInt(btn.dataset.sleep, 10) }));
  });
  panel.querySelectorAll('[data-assist]').forEach((btn) => {
    btn.addEventListener('click', () => onChange({ harmonicAssist: btn.dataset.assist === '1' }));
  });
  panel.querySelectorAll('[data-cont]').forEach((btn) => {
    btn.addEventListener('click', () => onChange({ continuousPlay: btn.dataset.cont === '1' }));
  });

  testBtn.addEventListener('click', () => onTestLatency?.());
  panel.querySelector('#btn-settings-colophon').addEventListener('click', () => {
    panel.classList.remove('is-open');
    onOpenColophon?.();
  });
  panel.querySelector('#btn-settings-close').addEventListener('click', () => {
    panel.classList.remove('is-open');
    onClose?.();
  });

  return {
    sync(settings) {
      volSlider.value = String(settings.muted ? 0 : settings.volume);
      const ms = settings.latencyOffsetMs || 0;
      latencySlider.value = String(ms);
      latencyVal.textContent = `${ms > 0 ? '+' : ''}${ms}ms`;

      panel.querySelectorAll('[data-ambience]').forEach((b) => {
        b.classList.toggle('is-on', (b.dataset.ambience === '1') === !!settings.ambience);
      });
      panel.querySelectorAll('[data-palette]').forEach((b) => {
        b.classList.toggle('is-on', b.dataset.palette === (settings.paletteMode || 'auto'));
      });
      panel.querySelectorAll('[data-slow]').forEach((b) => {
        b.classList.toggle('is-on', (b.dataset.slow === '1') === !!settings.slowMode);
      });
      panel.querySelectorAll('[data-sleep]').forEach((b) => {
        b.classList.toggle('is-on', parseInt(b.dataset.sleep, 10) === (settings.sleepMinutes || 0));
      });
      panel.querySelectorAll('[data-assist]').forEach((b) => {
        b.classList.toggle('is-on', (b.dataset.assist === '1') === !!settings.harmonicAssist);
      });
      panel.querySelectorAll('[data-cont]').forEach((b) => {
        b.classList.toggle('is-on', (b.dataset.cont === '1') === !!settings.continuousPlay);
      });
    },
    setTestActive(on) {
      testBtn.textContent = on ? '停止' : '试听';
    },
    open() {
      panel.classList.add('is-open');
    },
    close() {
      panel.classList.remove('is-open');
    },
    isOpen() {
      return panel.classList.contains('is-open');
    }
  };
}
