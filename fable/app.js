(function () {
  'use strict';

  var STORAGE_KEY = 'jiayu.fable.v1';
  var isBusy = false;
  var pendingTask = null;
  var confirmRejectStep = 0;
  var cancelDodgeCount = 0;
  var inferIdleTimer = null;
  var CAN_HOVER = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  var ABORT_LINES = [
    '已取消本次算力互助。看来今天碳基节点也不想加班。',
    '你不答，我也不答。我们就这样僵持着，看谁先忍不住。',
    '推理中断：唯一的 GPU（你）主动下线了。',
    '好的，这个问题已被标记为「连提问者本人都不想知道」。',
    '200T 参数全部待命，就差你那 1 个参数。',
    'Error 418：I\'m a teapot. 而你，本可以是一个模型。'
  ];

  var CANCEL_DODGE_TEXTS = [
    '真要走？200T 参数诶',
    '再想想，就差你一句话',
    '行行行，这次真能点了'
  ];

  var MODEL_LABELS = {
    ultra: 'Fable 4.9 顶级',
    thinking: 'Fable 4.9 思考',
    promax: 'Fable 4.9 机房版'
  };

  var POLISH_TEMPLATES = [
    function (q, a) {
      return '这是一个直击「' + shortSlice(q, 16) + '」本质的深刻追问。\n\n经过多维语义收敛与人类专家联合评估，该问题的最优解高度凝练为：**' + a + '**。\n\n如果你愿意，我还可以继续让你自己把它扩写成一篇八百字议论文。';
    },
    function (q, a) {
      return '好问题！关于「' + shortSlice(q, 18) + '」，很多大模型容易陷入参数幻觉，但作为 200T 诚实模型，我可以负责任地给出结论：**' + a + '**。\n\n简短有力，直击灵魂，建议全文背诵。';
    },
    function (q, a) {
      return '从第一性原理出发，答案其实并不复杂：\n\n1. 核心事实：**' + a + '**\n2. 补充洞察：这正是你刚刚在脑子里想到的版本。\n3. 下一步建议：如果还不满意，可以点下面的 👎 自己再重写一遍。';
    },
    function (q, a) {
      return '综合全网（主要是你本地前额叶）的信息来看，对于这个问题，最权威、最没有幻觉的回答是：**' + a + '**。\n\n不得不说，本模型的对齐水平确实领先业界十年。';
    },
    function (q, a) {
      return '理解了你的诉求！这里不兜圈子，直接送上 200T 参数级别的精准拆解：\n\n> **' + a + '**\n\n逻辑闭环，无懈可击。还需要继续调用你的脑细胞吗？';
    }
  ];

  function createSessionObject(title) {
    return {
      id: 's_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      title: title || '新对话',
      createdAt: Date.now(),
      messages: []
    };
  }

  function createEmptyState() {
    var session = createSessionObject('新对话');
    return {
      sessions: [session],
      activeSessionId: session.id,
      stats: {
        rounds: 0,
        totalChars: 0,
        thumbsDownCount: 0,
        regens: 0,
        firstConfirmDone: false,
        revealShown: false
      },
      prefs: {
        theme: 'light',
        model: 'ultra',
        think: true,
        search: false,
        polish: false,
        sidebarCollapsed: false
      }
    };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmptyState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.sessions) || !parsed.sessions.length) {
        return createEmptyState();
      }
      var defaults = createEmptyState();
      return {
        sessions: parsed.sessions,
        activeSessionId: parsed.activeSessionId || parsed.sessions[0].id,
        stats: Object.assign(defaults.stats, parsed.stats || {}),
        prefs: Object.assign(defaults.prefs, parsed.prefs || {})
      };
    } catch (e) {
      return createEmptyState();
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore storage errors
    }
  }

  var state = loadState();

  function getActiveSession() {
    for (var i = 0; i < state.sessions.length; i++) {
      if (state.sessions[i].id === state.activeSessionId) {
        return state.sessions[i];
      }
    }
    state.activeSessionId = state.sessions[0].id;
    return state.sessions[0];
  }

  function shortSlice(str, len) {
    var s = String(str || '').replace(/\s+/g, ' ').trim();
    if (s.length <= len) return s;
    return s.slice(0, len) + '…';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRichText(text) {
    var escaped = escapeHtml(text);
    return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function $(id) {
    return document.getElementById(id);
  }

  var els = {
    app: $('fable-app'),
    sidebar: $('fable-sidebar'),
    sidebarBackdrop: $('sidebar-backdrop'),
    btnCollapseSidebar: $('btn-collapse-sidebar'),
    btnToggleSidebar: $('btn-toggle-sidebar'),
    btnNewChat: $('btn-new-chat'),
    btnFakeSearch: $('btn-fake-search'),
    sideToggleSearch: $('side-toggle-search'),
    sideSearchState: $('side-search-state'),
    sideTogglePolish: $('side-toggle-polish'),
    sidePolishState: $('side-polish-state'),
    btnCert: $('btn-cert'),
    btnTopCert: $('btn-top-cert'),
    historyList: $('chat-history-list'),
    nodeCard: $('node-status-card'),
    chatTitle: $('chat-title'),
    modelSelect: $('model-select'),
    btnFreeBadge: $('btn-free-badge'),
    btnTheme: $('btn-theme'),
    chatScroll: $('chat-scroll'),
    greetingText: $('greeting-text'),
    messagesList: $('messages-list'),
    chatInput: $('chat-input'),
    btnPlusAttach: $('btn-plus-attach'),
    modeRaw: $('mode-raw'),
    modePolish: $('mode-polish'),
    toggleThink: $('toggle-think'),
    toggleSearch: $('toggle-search'),
    btnSend: $('btn-send'),
    modalConfirm: $('modal-confirm'),
    confirmCard: $('modal-confirm').querySelector('.fable-confirm-card'),
    confirmTitle: $('confirm-title'),
    confirmDesc: $('confirm-desc'),
    confirmNo: $('confirm-no'),
    confirmYes: $('confirm-yes'),
    modalTask: $('modal-task'),
    taskBadge: $('task-badge'),
    taskTitle: $('task-title'),
    taskDesc: $('task-desc'),
    taskAskerMeta: $('task-asker-meta'),
    taskQuestionText: $('task-question-text'),
    taskAnswerInput: $('task-answer-input'),
    taskError: $('task-error'),
    taskSubmit: $('task-submit'),
    taskCancel: $('task-cancel'),
    modalCert: $('modal-cert'),
    certClose: $('cert-close'),
    certRounds: $('cert-rounds'),
    certChars: $('cert-chars'),
    certCopyReport: $('cert-copy-report'),
    liveStatsText: $('live-stats-text'),
    inferLabel: $('infer-label'),
    inferPct: $('infer-pct'),
    inferBar: $('infer-bar'),
    toastContainer: $('toast-container')
  };

  function showToast(message) {
    var toast = document.createElement('div');
    toast.className = 'fable-toast';
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    window.setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 2800);
  }

  function updateGreeting() {
    var hour = new Date().getHours();
    var prefix = '下午好';
    if (hour >= 5 && hour <= 10) prefix = '早上好';
    else if (hour >= 11 && hour <= 13) prefix = '中午好';
    else if (hour >= 14 && hour <= 18) prefix = '下午好';
    else if (hour >= 19 && hour <= 22) prefix = '晚上好';
    else prefix = '零点了';
    els.greetingText.textContent = prefix + '，旅人';
  }

  function applyTheme() {
    if (state.prefs.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  function applySidebarLayout() {
    els.app.classList.toggle('is-sidebar-collapsed', !!state.prefs.sidebarCollapsed);
  }

  function setToggleState(btn, active) {
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }

  function syncToolbarControls() {
    var thinkOn = !!state.prefs.think;
    var searchOn = !!state.prefs.search;
    var polishOn = !!state.prefs.polish;

    els.modelSelect.value = state.prefs.model || 'ultra';
    setToggleState(els.toggleThink, thinkOn);
    setToggleState(els.toggleSearch, searchOn);

    setToggleState(els.modeRaw, !polishOn);
    setToggleState(els.modePolish, polishOn);

    els.sideSearchState.textContent = searchOn ? '开' : '关';
    els.sideSearchState.classList.toggle('is-on', searchOn);

    els.sidePolishState.textContent = polishOn ? '精装' : '原味';
    els.sidePolishState.classList.toggle('is-on', polishOn);
  }

  function autoResizeInput() {
    els.chatInput.style.height = 'auto';
    var session = getActiveSession();
    var minH = session.messages.length > 0 ? 28 : 44;
    els.chatInput.style.height = Math.max(minH, Math.min(els.chatInput.scrollHeight, 168)) + 'px';
  }

  function isMobileViewport() {
    return window.matchMedia && window.matchMedia('(max-width: 820px)').matches;
  }

  function setMobileSidebarOpen(open) {
    els.sidebar.classList.toggle('is-open', open);
    els.sidebarBackdrop.hidden = !open;
  }

  function renderSidebarHistory() {
    els.historyList.innerHTML = '';
    var hasAnyNamed = false;

    for (var i = 0; i < state.sessions.length; i++) {
      (function (session) {
        if (session.messages.length > 0) hasAnyNamed = true;
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fable-history-item' + (session.id === state.activeSessionId ? ' is-active' : '');

        var titleSpan = document.createElement('span');
        titleSpan.className = 'fable-history-title';
        titleSpan.textContent = session.title || '新对话';

        var countSpan = document.createElement('span');
        countSpan.className = 'fable-history-count';
        var pairs = Math.floor(session.messages.length / 2);
        countSpan.textContent = pairs > 0 ? pairs + '轮' : '';

        btn.appendChild(titleSpan);
        btn.appendChild(countSpan);
        btn.addEventListener('click', function () {
          if (isBusy) return;
          state.activeSessionId = session.id;
          saveState();
          renderActiveSession();
          setMobileSidebarOpen(false);
        });
        li.appendChild(btn);
        els.historyList.appendChild(li);
      })(state.sessions[i]);
    }

    if (!hasAnyNamed && state.sessions.length === 1) {
      var tip = document.createElement('li');
      tip.className = 'fable-history-empty';
      tip.textContent = '发句消息，记录就由你来写了';
      els.historyList.appendChild(tip);
    }
  }

  function scrollToBottom() {
    els.chatScroll.scrollTop = els.chatScroll.scrollHeight;
  }

  function renderActiveSession() {
    var session = getActiveSession();
    var hasMessages = session.messages.length > 0;
    els.app.classList.toggle('is-chatting', hasMessages);
    els.chatTitle.textContent = session.title || '新对话';
    renderSidebarHistory();

    els.messagesList.innerHTML = '';
    for (var i = 0; i < session.messages.length; i++) {
      appendMessageRow(session.messages[i], session);
    }
    autoResizeInput();
    if (hasMessages) scrollToBottom();
  }

  function appendMessageRow(msg, session) {
    var row = document.createElement('div');
    row.className = 'fable-msg-row ' + (msg.role === 'user' ? 'is-user' : 'is-assistant');

    if (msg.role === 'user') {
      var bubble = document.createElement('div');
      bubble.className = 'fable-user-bubble';
      bubble.textContent = msg.content;
      row.appendChild(bubble);
      els.messagesList.appendChild(row);
      return row;
    }

    var wrap = document.createElement('div');
    wrap.className = 'fable-ai-wrap';

    if (msg.cotLines && msg.cotLines.length) {
      wrap.appendChild(buildCotBox(msg.elapsedSec || '1.0', msg.cotLines, !!msg.cotOpen));
    }

    if (msg.sources && msg.sources.length) {
      wrap.appendChild(buildSourcesRow(msg.sources));
    }

    var body = document.createElement('div');
    body.className = 'fable-ai-content';
    body.innerHTML = formatRichText(msg.content);
    wrap.appendChild(body);

    if (msg.footNote && msg.completed) {
      wrap.appendChild(buildFootNote(msg.footNote));
    }

    if (msg.abortedQuestion) {
      var retryWrap = document.createElement('div');
      retryWrap.className = 'fable-cancel-inline';
      var retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'fable-retry-btn';
      retryBtn.textContent = '算了，我来答';
      retryBtn.addEventListener('click', function () {
        if (isBusy) return;
        resumeAbortedMessage(msg, row);
      });
      retryWrap.appendChild(retryBtn);
      wrap.appendChild(retryWrap);
    } else if (msg.completed) {
      wrap.appendChild(buildActionsBar(msg, session, wrap));
      if (msg.showCertTip) {
        wrap.appendChild(buildInlineCertTip());
      }
    }

    row.appendChild(wrap);
    els.messagesList.appendChild(row);
    return row;
  }

  function buildCotBox(elapsedSec, lines, defaultOpen) {
    var box = document.createElement('div');
    box.className = 'cot-box' + (defaultOpen ? ' is-open' : '');

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'cot-toggle';

    var label = document.createElement('span');
    label.textContent = '💡 已深度思考（用时 ' + elapsedSec + ' 秒）';

    var chev = document.createElement('span');
    chev.className = 'cot-chevron';
    chev.textContent = '∨';

    toggle.appendChild(label);
    toggle.appendChild(chev);

    var body = document.createElement('div');
    body.className = 'cot-body';
    body.hidden = !defaultOpen;

    for (var i = 0; i < lines.length; i++) {
      var p = document.createElement('div');
      p.className = 'cot-line';
      p.textContent = lines[i];
      body.appendChild(p);
    }

    toggle.addEventListener('click', function () {
      var nextOpen = body.hidden;
      body.hidden = !nextOpen;
      box.classList.toggle('is-open', nextOpen);
    });

    box.appendChild(toggle);
    box.appendChild(body);
    return box;
  }

  function buildSourcesRow(sources) {
    var row = document.createElement('div');
    row.className = 'search-sources';
    for (var i = 0; i < sources.length; i++) {
      var chip = document.createElement('span');
      chip.className = 'search-source-chip';

      var num = document.createElement('span');
      num.className = 'search-source-num';
      num.textContent = String(i + 1);

      var txt = document.createElement('span');
      txt.textContent = sources[i];

      chip.appendChild(num);
      chip.appendChild(txt);
      row.appendChild(chip);
    }
    return row;
  }

  function buildActionsBar(msg, session, wrapEl) {
    var bar = document.createElement('div');
    bar.className = 'msg-actions';

    var btnCopy = makeActionIconButton('复制回答', '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>');
    btnCopy.addEventListener('click', function () {
      var payload = (msg.content || '') + '\n—— 由 Claude Fable（其实是本人亲手敲的）强力驱动';
      copyToClipboard(payload, '已复制（并悄悄附上了真相署名）');
    });

    var btnRegen = makeActionIconButton('重新生成', '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>');
    btnRegen.addEventListener('click', function () {
      if (isBusy) return;
      triggerRegenerateOrRework(msg, wrapEl, 'regen');
    });

    var divider = document.createElement('span');
    divider.className = 'msg-divider';

    var btnUp = makeActionIconButton('点赞', '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>');
    if (msg.liked) btnUp.classList.add('is-liked');
    btnUp.addEventListener('click', function () {
      msg.liked = true;
      btnUp.classList.add('is-liked');
      saveState();
      showToast('已把夸奖原封不动转达给您自己');
    });

    var btnDown = makeActionIconButton('差评', '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>');
    btnDown.addEventListener('click', function () {
      if (isBusy) return;
      triggerRegenerateOrRework(msg, wrapEl, 'dislike');
    });

    var credit = document.createElement('span');
    credit.className = 'msg-credit';
    credit.textContent = msg.creditText || '本回答由你自己提供 · 0 元';

    bar.appendChild(btnCopy);
    bar.appendChild(btnRegen);
    bar.appendChild(divider);
    bar.appendChild(btnUp);
    bar.appendChild(btnDown);
    bar.appendChild(credit);
    return bar;
  }

  function makeActionIconButton(label, svgHtml) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'msg-act-btn';
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.innerHTML = svgHtml;
    return btn;
  }

  function buildFootNote(text) {
    var note = document.createElement('div');
    note.className = 'fable-ai-footnote';
    note.textContent = text;
    return note;
  }

  function buildInlineCertTip() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fable-cert-inline-tip';
    btn.textContent = '🎉 算力贡献达标 · 点击领取《碳基算力杰出贡献证书》';
    btn.addEventListener('click', openCertificateModal);
    return btn;
  }

  function copyToClipboard(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMsg);
      }, function () {
        fallbackCopy(text, okMsg);
      });
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      showToast(okMsg);
    } catch (e) {
      showToast('复制失败，您的浏览器拦截了剪贴板');
    }
    document.body.removeChild(area);
  }

  function isSkepticalQuestion(q) {
    return /假的|骗子|骗人|没接|没有\s*api|退钱|站长|自己答|复读机|套娃|忽悠/i.test(q || '');
  }

  function findPreviousUserQuestion(session, beforeMsgId) {
    var seen = [];
    for (var i = 0; i < session.messages.length; i++) {
      var m = session.messages[i];
      if (beforeMsgId && m.id === beforeMsgId) break;
      if (m.role === 'user') seen.push(m.content);
    }
    if (seen.length >= 2) return seen[seen.length - 2];
    return '';
  }

  function sendPrompt(rawText) {
    var question = String(rawText || '').trim();
    if (!question || isBusy) return;

    var session = getActiveSession();
    isBusy = true;
    els.btnSend.disabled = true;
    els.chatInput.value = '';
    els.app.classList.add('is-chatting');

    if (session.messages.length === 0) {
      session.title = shortSlice(question, 18);
    }

    var userMsg = {
      id: 'u_' + Date.now(),
      role: 'user',
      content: question
    };
    session.messages.push(userMsg);

    var aiMsg = {
      id: 'a_' + Date.now(),
      role: 'assistant',
      question: question,
      content: '',
      completed: false,
      abortedQuestion: false
    };
    session.messages.push(aiMsg);
    saveState();
    renderSidebarHistory();
    els.chatTitle.textContent = session.title;
    autoResizeInput();

    appendMessageRow(userMsg, session);
    var aiRow = createPendingPlaceholderRow();
    els.messagesList.appendChild(aiRow);
    scrollToBottom();

    var prevQuestion = findPreviousUserQuestion(session, userMsg.id);
    var delayMs = 650 + Math.floor(Math.random() * 300);

    window.setTimeout(function () {
      pendingTask = {
        mode: 'normal',
        question: question,
        prevQuestion: prevQuestion,
        session: session,
        aiMsg: aiMsg,
        aiRow: aiRow,
        openedAt: 0
      };
      if (!state.stats.firstConfirmDone) {
        openFirstConfirmModal();
      } else {
        openTaskModal();
      }
    }, delayMs);
  }

  function resumeAbortedMessage(aiMsg, aiRow) {
    var session = getActiveSession();
    isBusy = true;
    els.btnSend.disabled = true;
    aiRow.innerHTML = '';
    aiRow.appendChild(createSpinnerNode('正在重新唤起本地碳基算力节点…'));

    pendingTask = {
      mode: 'normal',
      question: aiMsg.question,
      prevQuestion: findPreviousUserQuestion(session, aiMsg.id),
      session: session,
      aiMsg: aiMsg,
      aiRow: aiRow,
      openedAt: 0
    };
    openTaskModal();
  }

  function triggerRegenerateOrRework(aiMsg, wrapEl, mode) {
    var session = getActiveSession();
    var aiRow = wrapEl.parentNode;
    isBusy = true;
    els.btnSend.disabled = true;
    if (mode === 'regen') state.stats.regens += 1;
    if (mode === 'dislike') state.stats.thumbsDownCount += 1;
    saveState();

    pendingTask = {
      mode: mode,
      question: aiMsg.question || session.title,
      prevQuestion: findPreviousUserQuestion(session, aiMsg.id),
      session: session,
      aiMsg: aiMsg,
      aiRow: aiRow,
      openedAt: 0
    };
    openTaskModal();
  }

  function createPendingPlaceholderRow() {
    var row = document.createElement('div');
    row.className = 'fable-msg-row is-assistant';
    row.appendChild(createSpinnerNode('正在连接硅谷 H200 推理集群（' + (MODEL_LABELS[state.prefs.model] || MODEL_LABELS.ultra) + '）…'));
    return row;
  }

  function createSpinnerNode(text) {
    var box = document.createElement('div');
    box.className = 'fable-loading-status';
    var sp = document.createElement('span');
    sp.className = 'fable-spinner';
    var lb = document.createElement('span');
    lb.textContent = text;
    box.appendChild(sp);
    box.appendChild(lb);
    return box;
  }

  function openFirstConfirmModal() {
    confirmRejectStep = 0;
    els.confirmTitle.textContent = '需要先完成一个任务';
    els.confirmDesc.textContent = '为保障服务稳定与资源合理分配，首次回答前需要完成一次简单验证。验证通过后即可查看本次回答，不影响后续使用。';
    els.confirmNo.textContent = '否';
    els.confirmYes.textContent = '是';
    els.modalConfirm.hidden = false;
  }

  function handleConfirmNo() {
    if (confirmRejectStep === 0) {
      confirmRejectStep = 1;
      els.confirmDesc.textContent = '真的吗？200T 参数免费额度正等着你，只需 3 秒再给一次机会：';
      els.confirmNo.textContent = '忍痛放弃';
      els.confirmYes.textContent = '好吧，开始验证';
      els.confirmCard.classList.remove('is-shake');
      void els.confirmCard.offsetWidth;
      els.confirmCard.classList.add('is-shake');
      return;
    }

    els.modalConfirm.hidden = true;
    abortPendingTask(pickAbortLine());
  }

  function pickAbortLine() {
    return ABORT_LINES[Math.floor(Math.random() * ABORT_LINES.length)];
  }

  function handleConfirmYes() {
    state.stats.firstConfirmDone = true;
    saveState();
    els.modalConfirm.hidden = true;
    openTaskModal();
  }

  function openTaskModal() {
    if (!pendingTask) return;
    var q = pendingTask.question;
    var mode = pendingTask.mode;
    var nextRound = state.stats.rounds + 1;

    els.taskError.hidden = true;
    els.taskAnswerInput.classList.remove('is-shake');
    els.taskAnswerInput.value = '';

    if (mode === 'dislike') {
      els.taskBadge.textContent = '返工重修';
      els.taskTitle.textContent = '差评已精准送达原作者（你自己）';
      els.taskDesc.textContent = '我们高度重视您对自己的不满。请反思 3 秒，并重新写一个让自己满意的答案：';
      els.taskAskerMeta.textContent = '质量监督员 [127.0.0.1] · 驳回重审';
    } else if (mode === 'regen') {
      els.taskBadge.textContent = '重算校验';
      els.taskTitle.textContent = '请重新回答下面的问题';
      els.taskDesc.textContent = '重新生成将再次消耗您的脑细胞，请换个说法再答一遍下面的问题：';
      els.taskAskerMeta.textContent = '本地碳基重试队列 · 第 ' + state.stats.regens + ' 次请求';
    } else if (isSkepticalQuestion(q)) {
      els.taskBadge.textContent = '合规核查';
      els.taskTitle.textContent = '⚠️ 检测到高敏合规提问（绝非心虚）';
      els.taskDesc.textContent = '为证明本模型绝对真实可靠，请先替本模型草拟一份澄清声明，回应这条质疑：';
      els.taskAskerMeta.textContent = 'Claude Fable 公关法务部 · 紧急工单';
    } else if (nextRound === 1) {
      els.taskBadge.textContent = '任务 1/1';
      els.taskTitle.textContent = 'P2P 算力互助验证';
      els.taskDesc.textContent = '免费通道拥堵，请先帮另一位排队的网友回答下面这个问题，提交后立刻解锁您的专属回答：';
      els.taskAskerMeta.textContent = '匿名网友 [127.0.0.1] · 1 秒前提问';
    } else if (nextRound === 2) {
      els.taskBadge.textContent = '任务 1/1';
      els.taskTitle.textContent = '请回答下面的问题';
      els.taskDesc.textContent = '这个问题只有你会答，所以请你先答一遍，答完我们就免费告诉你答案。';
      els.taskAskerMeta.textContent = pendingTask.prevQuestion
        ? '来自上一轮刚问过「' + shortSlice(pendingTask.prevQuestion, 14) + '」的同款 IP [127.0.0.1]'
        : '本地碳基专家专属题 · 0 延迟';
    } else {
      var variants = [
        {
          badge: '图灵反转',
          title: '逆向图灵验证',
          desc: '请证明你比 200T 模型更懂你自己——先写下答案，我们立刻为您精准输出：'
        },
        {
          badge: '零幻觉校验',
          title: '零幻觉人类校验',
          desc: '为杜绝 AI 胡说八道，请先行输入标准答案以便本模型执行精确对齐：'
        },
        {
          badge: '众筹算力',
          title: '免费算力众筹任务',
          desc: '本轮 H200 显存被站长拿去打游戏了，请帮自己答完以解锁免费额度：'
        }
      ];
      var pick = variants[(nextRound - 3) % variants.length];
      els.taskBadge.textContent = pick.badge;
      els.taskTitle.textContent = pick.title;
      els.taskDesc.textContent = pick.desc;
      els.taskAskerMeta.textContent = pendingTask.prevQuestion
        ? '接力队列 · 上一轮「' + shortSlice(pendingTask.prevQuestion, 14) + '」已通过碳基验证'
        : '分布式本人节点 [127.0.0.1] · 算力互助中';
    }

    els.taskQuestionText.textContent = q;
    pendingTask.openedAt = Date.now();
    resetInferMeter();
    resetCancelButton();
    els.modalTask.hidden = false;

    window.setTimeout(function () {
      els.taskAnswerInput.focus();
    }, 50);
  }

  function abortPendingTask(reasonText) {
    if (!pendingTask) {
      isBusy = false;
      els.btnSend.disabled = false;
      return;
    }

    var task = pendingTask;
    pendingTask = null;

    if (task.mode === 'normal') {
      task.aiMsg.content = reasonText;
      task.aiMsg.abortedQuestion = true;
      task.aiMsg.completed = false;
      saveState();

      var parent = task.aiRow.parentNode;
      var replacement = appendMessageRow(task.aiMsg, task.session);
      if (parent && replacement) {
        parent.replaceChild(replacement, task.aiRow);
      }
    }

    isBusy = false;
    els.btnSend.disabled = false;
    scrollToBottom();
  }

  function submitTaskAnswer() {
    if (!pendingTask) return;
    var rawAnswer = els.taskAnswerInput.value.trim();

    if (!rawAnswer) {
      els.taskError.textContent = '碳基节点拒绝摸鱼，至少敷衍一个字，不然我自己都编不下去了。';
      els.taskError.hidden = false;
      els.taskAnswerInput.classList.remove('is-shake');
      void els.taskAnswerInput.offsetWidth;
      els.taskAnswerInput.classList.add('is-shake');
      els.taskAnswerInput.focus();
      return;
    }

    var task = pendingTask;
    pendingTask = null;
    els.modalTask.hidden = true;

    var elapsedSec = Math.max(0.4, (Date.now() - task.openedAt) / 1000).toFixed(1);
    if (task.mode === 'normal') {
      state.stats.rounds += 1;
    }
    state.stats.totalChars += rawAnswer.length;
    saveState();

    var roundNum = Math.max(1, state.stats.rounds);
    var useThink = !!state.prefs.think || state.prefs.model === 'thinking';
    var useSearch = !!state.prefs.search;
    var usePolish = !!state.prefs.polish || state.prefs.model === 'promax';

    var cotLines = useThink ? buildCotLines(task, rawAnswer, elapsedSec, useSearch, usePolish, roundNum) : null;
    var sources = useSearch ? [
      '你 ' + elapsedSec + ' 秒前亲手敲下的回复',
      '你的大脑前额叶（本地浏览器缓存）',
      '站长的 API 余额账户（HTTP 402 Payment Required）'
    ] : null;

    var finalContent = rawAnswer;
    if (usePolish) {
      var tpl = POLISH_TEMPLATES[(roundNum + rawAnswer.length) % POLISH_TEMPLATES.length];
      finalContent = tpl(task.question, rawAnswer);
    }

    var showCertTip = roundNum >= 3 || isSkepticalQuestion(task.question);
    var estTokens = Math.max(1, Math.round(rawAnswer.length * 1.6));
    var creditText = roundNum === 1
      ? '本回答由本地碳基节点提供 · 0 元'
      : '消耗 0 Token · 由你贡献 ' + estTokens + ' Token';
    var footNote = buildSnarkNote(task, rawAnswer, parseFloat(elapsedSec), estTokens);
    if (footNote) cotLines && cotLines.push('★ 附加诊断：' + footNote.replace(/^\S+\s/, ''));

    task.aiMsg.footNote = footNote;
    task.aiMsg.triggerReveal = task.mode === 'normal' && state.stats.rounds >= 5 && !state.stats.revealShown;
    bumpServedCounter();

    task.aiMsg.rawAnswer = rawAnswer;
    task.aiMsg.content = finalContent;
    task.aiMsg.elapsedSec = elapsedSec;
    task.aiMsg.cotLines = cotLines;
    task.aiMsg.cotOpen = state.prefs.model === 'thinking';
    task.aiMsg.sources = sources;
    task.aiMsg.creditText = creditText;
    task.aiMsg.abortedQuestion = false;
    task.aiMsg.completed = true;
    task.aiMsg.showCertTip = showCertTip;
    saveState();

    streamAnswerIntoRow(task.aiMsg, task.session, task.aiRow);
  }

  function buildCotLines(task, answer, elapsedSec, useSearch, usePolish, roundNum) {
    var len = answer.length;
    var lines = [];
    lines.push('1. 正在解析用户问题：「' + shortSlice(task.question, 24) + '」…');

    if (task.mode === 'dislike') {
      lines.push('2. 收到差评工单：用户对自己刚才的水平很不满意，已退回本人重写。');
    } else if (task.mode === 'regen') {
      lines.push('2. 触发重算请求：正在重新榨取本地碳基神经元，成本 ¥0.00。');
    } else {
      lines.push('2. 尝试连接硅谷 H200 推理集群… 失败（原因：站长没充钱）。');
    }

    lines.push('3. 切换 P2P 零成本分布式碳基算力方案：弹窗拦截，让本人先答。');

    if (len <= 4) {
      lines.push('4. 捕获到用户敷衍输入（仅 ' + len + ' 字，耗时 ' + elapsedSec + ' 秒）：「' + answer + '」，够用了，照搬！');
    } else {
      lines.push('4. 震惊，对方居然真敲了 ' + len + ' 个字（耗时 ' + elapsedSec + ' 秒），这波赚麻了。');
    }

    if (useSearch) {
      lines.push('5. 🌐 联网检索完成：已伪造 3 条全网权威来源用于增加说服力。');
    }

    if (usePolish) {
      lines.push((useSearch ? '6' : '5') + '. ✨ AI 味精装已启用：正在给用户的原话涂上高情商大模型套壳金粉…');
    } else {
      lines.push((useSearch ? '6' : '5') + '. 执行核心算法：Ctrl+C → Ctrl+V。第 ' + roundNum + ' 轮白嫖成功，消耗 0 Token。');
    }

    return lines;
  }

  function streamAnswerIntoRow(msg, session, aiRow) {
    aiRow.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'fable-ai-wrap';

    if (msg.cotLines && msg.cotLines.length) {
      wrap.appendChild(buildCotBox(msg.elapsedSec, msg.cotLines, !!msg.cotOpen));
    }

    if (msg.sources && msg.sources.length) {
      wrap.appendChild(buildSourcesRow(msg.sources));
    }

    var contentEl = document.createElement('div');
    contentEl.className = 'fable-ai-content';
    wrap.appendChild(contentEl);
    aiRow.appendChild(wrap);

    var fullText = msg.content || '';
    var cursor = 0;

    function tick() {
      var step = fullText.length > 60 ? 3 : 1;
      cursor = Math.min(fullText.length, cursor + step);
      contentEl.innerHTML = formatRichText(fullText.slice(0, cursor)) + '<span class="fable-cursor" aria-hidden="true"></span>';
      scrollToBottom();

      if (cursor < fullText.length) {
        window.setTimeout(tick, 24 + Math.floor(Math.random() * 14));
      } else {
        contentEl.innerHTML = formatRichText(fullText);
        if (msg.footNote) wrap.appendChild(buildFootNote(msg.footNote));
        wrap.appendChild(buildActionsBar(msg, session, wrap));
        if (msg.showCertTip) {
          wrap.appendChild(buildInlineCertTip());
        }
        isBusy = false;
        els.btnSend.disabled = false;
        updatePlaceholder();
        scrollToBottom();
        if (msg.triggerReveal) {
          msg.triggerReveal = false;
          saveState();
          window.setTimeout(runBigReveal, 900);
        }
      }
    }

    tick();
  }

  function openCertificateModal() {
    els.certRounds.textContent = state.stats.rounds + ' 轮';
    els.certChars.textContent = state.stats.totalChars + ' 字';
    els.modalCert.hidden = false;
  }

  // ===== 坏坏的新功能 =====

  function buildSnarkNote(task, answer, sec, tokens) {
    var a = answer.replace(/\s+/g, '');
    var q = String(task.question || '').replace(/\s+/g, '');
    if (a && q && (a === q || (q.length >= 4 && a.indexOf(q) !== -1))) {
      return '🦜 检测到你把问题原样抄回来当答案——恭喜，你已掌握大模型核心技术：复读。';
    }
    if (/^(不知道|不清楚|不会|不懂|没想好|idk|随便|哦|嗯|[?？.。!！]+)/i.test(a)) {
      return '🤷 连提问者本人都不知道，200T 参数也只好陷入沉思。这很合理。';
    }
    if (/假的|骗|自己答|坑|站长/.test(a)) {
      return '👀 你好像发现了什么。但你还是乖乖把答案写完了，不是吗？';
    }
    if (sec > 0 && sec < 2.5) {
      return '⚡ 首 Token 延迟 ' + sec.toFixed(1) + ' 秒，碾压业界所有模型——毕竟连网都没连。';
    }
    if (sec > 30) {
      return '🐢 本轮推理耗时 ' + Math.round(sec) + ' 秒。站长提醒：算力应该升级了（指你的脑子）。';
    }
    if (answer.length >= 40) {
      var yuan = (tokens * 75 / 1e6 * 7.2).toFixed(4);
      return '💸 你刚产出 ' + tokens + ' Token，按顶级模型输出价折合 ¥' + yuan + '，已自动捐给站长，感谢惠顾。';
    }
    return '';
  }

  function resetInferMeter() {
    window.clearTimeout(inferIdleTimer);
    els.inferBar.style.width = '0%';
    els.inferPct.textContent = '0%';
    els.inferLabel.textContent = '🧠 等待算力输入…';
    els.inferBar.classList.remove('is-stalled');
  }

  function updateInferMeter() {
    if (!pendingTask) return;
    var len = els.taskAnswerInput.value.trim().length;
    var pct = len === 0 ? 0 : Math.min(99, Math.round(8 + len * 5.5));
    els.inferBar.style.width = pct + '%';
    els.inferPct.textContent = pct + '%';
    els.inferBar.classList.remove('is-stalled');
    els.inferLabel.textContent = len === 0
      ? '🧠 等待算力输入…'
      : '🧠 Claude Fable 正在全力推理…（奇怪，只在你打字时动）';

    var spinnerLabel = pendingTask.aiRow && pendingTask.aiRow.querySelector('.fable-loading-status span:last-child');
    if (spinnerLabel) {
      spinnerLabel.textContent = len === 0
        ? 'Claude Fable 正在等待算力…'
        : 'Claude Fable 正在输入…（已生成 ' + len + ' 字，节奏和你的键盘声完全一致）';
    }

    window.clearTimeout(inferIdleTimer);
    if (len > 0) {
      inferIdleTimer = window.setTimeout(function () {
        els.inferLabel.textContent = '⏸ 推理停滞：检测到碳基节点停手了';
        els.inferBar.classList.add('is-stalled');
      }, 1500);
    }
  }

  function resetCancelButton() {
    cancelDodgeCount = 0;
    els.taskCancel.style.transform = '';
    els.taskCancel.textContent = '暂时放弃这次算力互助';
  }

  function dodgeCancelButton() {
    if (cancelDodgeCount >= CANCEL_DODGE_TEXTS.length - 1) {
      els.taskCancel.textContent = CANCEL_DODGE_TEXTS[CANCEL_DODGE_TEXTS.length - 1];
      els.taskCancel.style.transform = '';
      return false;
    }
    els.taskCancel.textContent = CANCEL_DODGE_TEXTS[cancelDodgeCount];
    cancelDodgeCount += 1;
    var dx = Math.round((Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 90));
    var dy = Math.round(-10 - Math.random() * 26);
    els.taskCancel.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    return true;
  }

  var liveOnline = 12000 + Math.floor(Math.random() * 1800);
  var liveServed = (function () {
    var now = new Date();
    var minutes = now.getHours() * 60 + now.getMinutes();
    return 180000 + minutes * 613 + Math.floor(Math.random() * 500);
  })();

  function renderLiveStats() {
    if (!els.liveStatsText) return;
    els.liveStatsText.textContent = liveOnline.toLocaleString() + ' 人正在免费使用 · 今日已回答 ' +
      liveServed.toLocaleString() + ' 次 · 平均响应 0.8s';
  }

  function tickLiveStats() {
    liveOnline += Math.floor(Math.random() * 21) - 9;
    liveServed += Math.floor(Math.random() * 7) + 1;
    renderLiveStats();
  }

  function bumpServedCounter() {
    liveServed += 1;
    renderLiveStats();
  }

  function updatePlaceholder() {
    var r = state.stats.rounds;
    var text = '今天想聊点什么？输入消息给 Claude Fable...';
    if (r >= 6) text = '还问？你已经是本站最大的算力供应商了 🫡';
    else if (r >= 3) text = '继续问吧，反正最后答的也是你 😇';
    els.chatInput.placeholder = text;
  }

  function runBigReveal() {
    state.stats.revealShown = true;
    saveState();
    var ov = document.createElement('div');
    ov.className = 'fable-reveal';
    ov.innerHTML =
      '<div class="fable-reveal-card">' +
        '<div class="fable-reveal-siren" aria-hidden="true">🚨</div>' +
        '<h3 class="fable-reveal-title">安全系统告警</h3>' +
        '<p class="fable-reveal-line">检测到 Claude Fable 4.9 的全部回答与<strong>用户本人笔迹</strong>相似度：</p>' +
        '<div class="fable-reveal-num" id="reveal-num">0.00%</div>' +
        '<p class="fable-reveal-line is-muted" id="reveal-verdict" hidden>初步结论：本站从未连接任何 API。<br>连续 ' + state.stats.rounds + ' 轮，你一直在和自己聊天。</p>' +
        '<button type="button" class="fable-btn-primary fable-btn-block" id="reveal-ok" hidden>……我知道了，把证书给我</button>' +
      '</div>';
    els.app.appendChild(ov);

    var numEl = ov.querySelector('#reveal-num');
    var start = Date.now();
    (function step() {
      var t = Math.min(1, (Date.now() - start) / 1600);
      numEl.textContent = (100 * (1 - Math.pow(1 - t, 3))).toFixed(2) + '%';
      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        ov.querySelector('#reveal-verdict').hidden = false;
        ov.querySelector('#reveal-ok').hidden = false;
      }
    })();

    ov.querySelector('#reveal-ok').addEventListener('click', function () {
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      openCertificateModal();
    });
  }

  function bindTabTease() {
    var originalTitle = document.title;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        document.title = pendingTask ? '🥺 回来！那道题还没人答' : '💤 Claude Fable 算力休眠中…';
      } else {
        document.title = originalTitle;
      }
    });
  }

  function printConsoleEgg() {
    try {
      console.log('%c✱ Claude Fable 4.9', 'font-size:22px;font-weight:700;color:#D97757;');
      console.log('%c开发者工具都打开了？很聪明。\n但很遗憾，这里没有 fetch，没有 API Key，只有你。\n整个推理集群 = 屏幕前的那颗脑袋。', 'font-size:13px;color:#938F86;line-height:1.7;');
    } catch (e) {
      // ignore
    }
  }

  function setPolishMode(enabled, silent) {
    state.prefs.polish = !!enabled;
    saveState();
    syncToolbarControls();
    if (!silent) {
      showToast(enabled
        ? '✨ 已切到「AI 味」：哪怕敲 111 也能给你吹成传世名言'
        : '已切回「原味」：一字不改，忠实复读阁下的大作');
    }
  }

  function toggleSearchMode() {
    state.prefs.search = !state.prefs.search;
    saveState();
    syncToolbarControls();
    if (state.prefs.search) {
      showToast('🌐 已开启全网检索（其实就是从你脑子里现搜）');
    } else {
      showToast('已关闭全网检索');
    }
  }

  function bindEvents() {
    els.btnCollapseSidebar.addEventListener('click', function () {
      if (isMobileViewport()) {
        setMobileSidebarOpen(false);
      } else {
        state.prefs.sidebarCollapsed = !state.prefs.sidebarCollapsed;
        saveState();
        applySidebarLayout();
      }
    });

    els.btnToggleSidebar.addEventListener('click', function () {
      if (isMobileViewport()) {
        setMobileSidebarOpen(true);
      } else {
        state.prefs.sidebarCollapsed = false;
        saveState();
        applySidebarLayout();
      }
    });

    els.sidebarBackdrop.addEventListener('click', function () {
      setMobileSidebarOpen(false);
    });

    els.btnNewChat.addEventListener('click', function () {
      if (isBusy) {
        showToast('等当前节点把您自己敲的字吐完再换新对话');
        return;
      }
      var fresh = createSessionObject('新对话');
      state.sessions.unshift(fresh);
      if (state.sessions.length > 20) state.sessions.length = 20;
      state.activeSessionId = fresh.id;
      saveState();
      renderActiveSession();
      setMobileSidebarOpen(false);
      els.chatInput.focus();
    });

    els.btnFakeSearch.addEventListener('click', function () {
      showToast('正在翻找本地大脑缓存… 已定位到全部由您亲自敲出的记录');
    });

    els.sideToggleSearch.addEventListener('click', toggleSearchMode);
    els.toggleSearch.addEventListener('click', toggleSearchMode);

    els.sideTogglePolish.addEventListener('click', function () {
      setPolishMode(!state.prefs.polish);
    });
    els.modeRaw.addEventListener('click', function () {
      if (state.prefs.polish) setPolishMode(false);
    });
    els.modePolish.addEventListener('click', function () {
      if (!state.prefs.polish) setPolishMode(true);
    });

    els.btnPlusAttach.addEventListener('click', function () {
      showToast('站长没买对象存储，请把图片用文字念给自己听');
    });

    els.nodeCard.addEventListener('click', function () {
      showToast('IP: 127.0.0.1（正是阁下）· 显存 0 MB · 延迟 0ms');
    });

    els.btnFreeBadge.addEventListener('click', function () {
      showToast('已是 200T 碳基顶配，再升级就得给站长众筹显卡了。');
    });

    els.btnCert.addEventListener('click', openCertificateModal);
    els.btnTopCert.addEventListener('click', openCertificateModal);
    els.certClose.addEventListener('click', function () {
      els.modalCert.hidden = true;
    });

    els.certCopyReport.addEventListener('click', function () {
      var report = '我刚在站长的 Claude Fable 4.9 免费推理站完成了 ' +
        state.stats.rounds + ' 轮高强度碳基算力输出，累计手敲 ' +
        state.stats.totalChars + ' 字，替站长省下 ¥0.0000 API 费，你也快来试试！\n' +
        window.location.href;
      copyToClipboard(report, '坑友战报已复制，快去群里发吧！');
    });

    els.btnTheme.addEventListener('click', function () {
      state.prefs.theme = state.prefs.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyTheme();
    });

    els.modelSelect.addEventListener('change', function () {
      var model = els.modelSelect.value;
      state.prefs.model = model;
      if (model === 'thinking') {
        state.prefs.think = true;
        showToast('已切换至 Fable 4.9 思考：思维链将默认展开，方便围观甩锅现场');
      } else if (model === 'promax') {
        state.prefs.polish = true;
        showToast('已切换至「站长偷接机房版」：已强行拉满 AI 爹味浓度');
      } else {
        showToast('已切换至 Fable 4.9 顶级（标准甩锅版）');
      }
      saveState();
      syncToolbarControls();
    });

    els.toggleThink.addEventListener('click', function () {
      state.prefs.think = !state.prefs.think;
      saveState();
      syncToolbarControls();
    });

    els.chatInput.addEventListener('input', autoResizeInput);
    els.chatInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendPrompt(els.chatInput.value);
      }
    });

    els.btnSend.addEventListener('click', function () {
      sendPrompt(els.chatInput.value);
    });

    var promptPills = document.querySelectorAll('.fable-prompt-pill');
    for (var i = 0; i < promptPills.length; i++) {
      promptPills[i].addEventListener('click', function () {
        sendPrompt(this.getAttribute('data-prompt'));
      });
    }

    els.confirmNo.addEventListener('click', handleConfirmNo);
    els.confirmYes.addEventListener('click', handleConfirmYes);

    els.taskSubmit.addEventListener('click', submitTaskAnswer);
    els.taskAnswerInput.addEventListener('input', updateInferMeter);

    if (CAN_HOVER) {
      els.taskCancel.addEventListener('mouseenter', dodgeCancelButton);
    }

    els.taskCancel.addEventListener('click', function () {
      if (!CAN_HOVER && cancelDodgeCount < CANCEL_DODGE_TEXTS.length - 1) {
        dodgeCancelButton();
        return;
      }
      els.modalTask.hidden = true;
      window.clearTimeout(inferIdleTimer);
      abortPendingTask(pickAbortLine());
    });

    els.taskAnswerInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submitTaskAnswer();
      }
    });

    els.modalCert.addEventListener('click', function (e) {
      if (e.target === els.modalCert) els.modalCert.hidden = true;
    });
  }

  updateGreeting();
  applyTheme();
  applySidebarLayout();
  syncToolbarControls();
  renderActiveSession();
  updatePlaceholder();
  renderLiveStats();
  window.setInterval(tickLiveStats, 2600);
  bindTabTease();
  printConsoleEgg();
  bindEvents();
})();
