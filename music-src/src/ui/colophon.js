export function createColophonModal(root, { onClose }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', '关于与致谢');

  backdrop.innerHTML = `
    <div class="program-panel">
      <h2 class="panel-heading">关于夜潮</h2>
      <div class="colophon-body">
        <p>「海平线就是琴键。」这是一个写给深夜的独立自动演奏钢琴页面：逐音读取标准 MIDI 乐谱，用真实钢琴采样发声，低音化作近海涌浪，中音荡开海面涟漪，高音点亮夜空星尘。</p>
        <p><strong>钢琴音源</strong>：Salamander Grand Piano V3（Alexander Holm，CC BY 3.0）。全页零音频压缩流，30 组采样随踏板、制音与力度实时混响。</p>
        <p><strong>MIDI 曲谱</strong>：<a href="http://www.piano-midi.de/" target="_blank" rel="noopener">Bernd Krüger</a>（Classical Piano MIDI Page，CC BY-SA 3.0 DE），由 <span id="colophon-tracks-list"></span> 等古典曲目组成。</p>
        <p><strong>本地演奏隐私</strong>：你拖入或打开的任何 <code>.mid</code> 文件只在当前浏览器内存中解析与演奏，绝不上传服务器。</p>
        <p><strong>字体与解析</strong>：Cormorant Garamond、IBM Plex Mono（SIL Open Font License 1.1），乐谱解析基于 <code>@tonejs/midi</code>。</p>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  const trackSpan = backdrop.querySelector('#colophon-tracks-list');

  function close() {
    backdrop.classList.remove('is-open');
    onClose?.();
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  return {
    setTracks(tracks) {
      trackSpan.textContent = tracks.map((t) => `《${t.title}》`).join('、');
    },
    open() {
      backdrop.classList.add('is-open');
    },
    close,
    isOpen() {
      return backdrop.classList.contains('is-open');
    }
  };
}
