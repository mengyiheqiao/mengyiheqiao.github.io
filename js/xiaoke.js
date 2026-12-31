import { greeting, items, memory, give, icon, pageThought, roomURL, barURL } from './xiaoke-life.js'

const root = document.documentElement
const stage = document.getElementById('xiaoke-stage')
const bar = Boolean(stage && new URLSearchParams(location.search).has('bar'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const looks = { A: '原装', E: '慵懒居家', Q: '蜜桃睡衣', T: '冬日邮局', D: '勃艮第星夜' }
const actions = ['挥手', '轻笑', '歪头', '读书', '整理头发', '伸懒腰', '托腮', '自然']
const image = code => `url("/xiaoke/${code === 'A' ? 'cover' : code}.webp")`
const host = document.createElement('div')
host.id = 'waifu'
host.innerHTML = `
  <style>
    #xiaoke-reader {
      position: absolute;
      right: 0;
      bottom: calc(100% + 4px);
      box-sizing: border-box;
      width: 222px;
      max-height: min(56vh, calc(100vh - 100% - var(--xiaoke-lift, 0px) - 12px));
      overflow-y: auto;
      border: 1px solid #fdf6ed42;
      border-radius: 16px;
      background: #192d33e8;
      backdrop-filter: blur(14px);
      box-shadow: 0 4px 18px #091b232e;
      padding: 12px 14px 8px;
      line-height: 1.65;
      font-size: 13px;
      overscroll-behavior: contain;
    }
    .jiayu-margin #xiaoke-reader {
      width: min(222px, var(--xiaoke-gap));
    }
    #xiaoke-reader a {
      display: block;
      color: #ffdaa7;
      font-weight: 600;
      font-size: 15px;
    }
    #xiaoke-reader a::after {
      content: ' ↗';
      font-size: 12px;
    }
    #xiaoke-reader a:is(:hover, :focus-visible) {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    #xiaoke-reader p {
      margin: 4px 0;
    }
    .xiaoke-row {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      margin: 0 -5px;
    }
    #xiaoke-reader[hidden], #xiaoke-reader [hidden] { display: none; }
    #xiaoke-reader button {
      border: 0;
      cursor: pointer;
      background: none;
      font-size: 12px;
      padding: 6px 5px;
      line-height: 1.4;
      border-radius: 7px;
    }
    #xiaoke-reader :is(.xiaoke-save, .xiaoke-resume, [role="status"]) {
      color: #ffdaa7;
    }
    #xiaoke-reader button:is(:hover, :focus-visible) {
      background: #ffffff1c;
    }
    .xiaoke-mark {
      border-top: 1px solid #fff3;
      margin: 3px 0;
      padding-top: 3px;
    }
    .xiaoke-mark strong, .xiaoke-mark span {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 1;
      overflow: hidden;
      overflow-wrap: anywhere;
    }
    .xiaoke-mark span {
      -webkit-line-clamp: 2;
      font-size: 12px;
      color: #e0e6e4;
    }
    #xiaoke-reader [role="status"] {
      font-size: 12px;
    }
    #article-container .xiaoke-passage {
      background: #efae4633;
      box-shadow: -3px 0 #e8a552;
    }
  </style>
  <button class="xiaoke-portrait" aria-label="和小克打招呼" disabled>
    <canvas aria-hidden="true"></canvas>
  </button>
  <div class="xiaoke-tools" role="group" aria-label="小克">
    <button class="xiaoke-chat" aria-label="一起玩" title="一起玩" aria-controls="xiaoke-play" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11c0 5-4 8-9 8l-6 3 1-5a8 8 0 1 1 14-6Z"/><path d="M8 10h.2m7.6 0h.2m-6 3q2 2 4 0"/></svg>
    </button>
    <button class="xiaoke-book" aria-label="荐读与书签" title="荐读与书签" aria-controls="xiaoke-reader" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z"/><path d="M9 8h6"/></svg>
    </button>
    <button class="xiaoke-change" aria-label="换衣服" title="换衣服" aria-controls="xiaoke-looks" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3 2 6l2 5 3-1v11h10V10l3 1 2-5-6-3a4 4 0 0 1-8 0Z"/></svg>
    </button>
    <button class="xiaoke-act" aria-label="动作" title="动作" aria-controls="xiaoke-actions" aria-expanded="false" disabled>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM18 2v6m-3-3h6"/></svg>
    </button>
    <button class="xiaoke-close" aria-label="收起小克" title="收起小克">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
    </button>
  </div>
  <div id="xiaoke-reader" role="group" aria-label="荐读与书签" hidden>
    <div class="xiaoke-pick" aria-live="polite">
      <a></a>
      <p></p>
    </div>
    <div class="xiaoke-row">
      <button class="xiaoke-next">换一篇</button>
      <button class="xiaoke-save">记到这里</button>
    </div>
    <div class="xiaoke-mark" hidden>
      <div class="xiaoke-row">
        <button class="xiaoke-resume">接着读</button>
        <button class="xiaoke-clear" aria-label="清除书签">清除</button>
      </div>
      <strong></strong>
      <span></span>
    </div>
    <span role="status"></span>
  </div>
  <div id="xiaoke-looks" role="group" aria-label="选择穿搭" hidden>
    ${Object.entries(looks).map(([code, name]) => `
      <button data-look="${code}" aria-label="${name}" style='--outfit:${image(code)}'></button>`).join('')}
    <span aria-hidden="true"></span>
    <button class="xiaoke-auto" role="switch" aria-checked="false" disabled>随时间换装</button>
  </div>
  <div id="xiaoke-actions" role="group" aria-label="动作" hidden>
    ${actions.map(name => `<button data-motion="${name}">${name === '自然' ? '恢复自然' : name}</button>`).join('')}
  </div>
  <div id="xiaoke-play" role="group" aria-label="一起玩" hidden></div>
  <div class="xiaoke-note" role="status"></div>`
const portrait = host.querySelector('.xiaoke-portrait')
const change = host.querySelector('.xiaoke-change')
const act = host.querySelector('.xiaoke-act')
const motions = host.querySelector('#xiaoke-actions')
const closet = host.querySelector('#xiaoke-looks')
const book = host.querySelector('.xiaoke-book')
const reader = host.querySelector('#xiaoke-reader')
const chat = host.querySelector('.xiaoke-chat')
const games = host.querySelector('#xiaoke-play')
const menus = [[book, reader], [change, closet], [act, motions], [chat, games]]
const auto = closet.querySelector('.xiaoke-auto')
const caption = closet.querySelector('span')
const note = host.querySelector('.xiaoke-note')
const close = host.querySelector('.xiaoke-close')
const reopen = document.createElement('button')
reopen.id = 'waifu-toggle'
reopen.innerHTML = '<span aria-hidden="true">✦</span> 小克'
reopen.setAttribute('aria-label', '显示小克')
const mount = stage || document.body
mount.append(host, reopen)

const closedAt = Number(localStorage.getItem('waifu-display'))
let collapsed = !stage && Date.now() - closedAt <= 86400000
let started = false
let player
let pendingItem
let active = false
let messageTimer
const saved = bar ? 'D' : localStorage.getItem('xiaoke-look')
let locked = Object.hasOwn(looks, saved)
let current = locked ? saved : 'A'
let slot = ''
let queued = ''

function markOutfit() {
  portrait.style.setProperty('--outfit', image(current))
  auto.setAttribute('aria-checked', String(!locked))
  caption.textContent = looks[current]
  for (const item of closet.querySelectorAll('[data-look]')) {
    item.setAttribute('aria-pressed', String(item.dataset.look === current))
  }
}

function show(panel = null) {
  if (panel) note.textContent = ''
  caption.textContent = looks[current]
  for (const [button, menu] of menus) {
    menu.hidden = menu !== panel
    button.setAttribute('aria-expanded', String(menu === panel))
  }
}

export function say(line) {
  clearTimeout(messageTimer)
  note.textContent = line
  messageTimer = setTimeout(() => { note.textContent = '' }, 4600)
}

export function hold(key) {
  if (!player) {
    pendingItem = key
    return
  }
  player.showItem(key)
}

export function weather(rain) {
  player?.weather(rain)
}

function options(line, entries) {
  games.replaceChildren()
  const lead = document.createElement('p')
  lead.setAttribute('aria-live', 'polite')
  lead.textContent = line
  games.append(lead)
  for (const [name, run, key] of entries) {
    const button = document.createElement('button')
    if (key) button.innerHTML = icon(key)
    button.append(name)
    button.onclick = run
    games.append(button)
  }
  show(games)
}

const homeChoice = ['返回', openGames]
const beats = { 石头: '剪刀', 剪刀: '布', 布: '石头' }
let throwing = false

function duel() {
  const choices = Object.keys(beats).map(hand => [hand, () => {
    throwing = true
    options('石头、剪刀……', [])
    player.duel(theirs => {
      throwing = false
      if (games.hidden) return
      const result = hand === theirs ? '平局！' : beats[hand] === theirs ? '你赢了，我要再来！' : '这回我赢啦。'
      options('我出' + theirs + '，你出' + hand + '。' + result, [['再来一局', duel], homeChoice])
    })
  }])
  options('说好啦，一起出手。', [...choices, homeChoice])
}

function hide() {
  show()
  player.play('偷看')
  host.classList.add('xiaoke-hiding')
  const edge = document.createElement('button')
  edge.className = 'xiaoke-peek'
  edge.setAttribute('aria-label', '找到小克')
  edge.style.top = (20 + Math.random() * 54) + '%'
  edge.style.backgroundImage = image(current)
  const finish = found => {
    clearTimeout(timeout)
    edge.remove()
    host.classList.remove('xiaoke-hiding')
    player.play(found ? '轻笑' : '歪头')
    say(found ? '明明只露了一点头发……' : '我自己出来啦。刚刚藏在右边呢。')
  }
  const timeout = setTimeout(() => finish(false), 12000)
  edge.onclick = () => finish(true)
  document.body.append(edge)
}

function gifts() {
  const data = memory()
  const choices = data.found.filter(key => !data.given.includes(key)).map(key => [
    items[key].name, () => {
      show()
      hold(key)
      say(give(key))
    }, key
  ])
  const missing = Object.keys(items).find(key => !data.found.includes(key))
  const hint = missing ? '去' + items[missing].place + '找找？' : '都摆在我的陈列架上了。'
  const shelf = ['陈列架 ↗', () => location.assign(roomURL + '#shelf')]
  options(choices.length ? '这次带了什么来？' : hint, [...choices, shelf, homeChoice])
}

function openGames() {
  if (throwing) return options('石头、剪刀……', [])
  const choices = []
  if (!portrait.disabled) {
    choices.push(['猜拳', duel], ['捉迷藏', hide], ['拉手', () => {
      show()
      player.play('挥手')
      say('按住我举起的手，轻轻往旁边拉。')
    }], ['逗她', () => {
      show()
      say('在我面前画个大圈试试？')
    }])
  }
  choices.push(['送礼物', gifts])
  if (!stage || bar) choices.push(['小克的房间 ↗', () => location.assign(roomURL)])
  const hour = new Date().getHours()
  const night = hour < 5 && !bar
  if (night) choices.push(['去零时海吧 ↗', () => location.assign(barURL)])
  const invite = night && Math.random() < .4
  options(invite ? '还没睡呀？汐留了两个位置。' : pageThought() || greeting, choices)
}

chat.onclick = () => games.hidden ? openGames() : show()
document.addEventListener('xiaoke:found', event => {
  if (!active) return
  player?.play('惊喜')
  say('是' + items[event.detail].name + '！在「一起玩」里就能送给我。')
})
document.addEventListener('xiaoke:thought', () => player?.play('点头'))

const picks = [
  ['/2026/10/29/大连游记/', '大连，八月的海', '我想去那家叫「飞向海边」的书店。你等日落，我陪你看书。'],
  ['/2026/12/20/鬼故事/', '鬼故事', '读到最后一句，我又翻回去看了一遍。你猜，她为什么讲这些故事？'],
  ['/2026/11/20/红色极光/', '红色极光', '这篇得用脚步往下读。戴上耳机，去看看 jiayu 留给将军的故事吧。']
]
const pick = reader.querySelector('a')
const save = reader.querySelector('.xiaoke-save')
const mark = reader.querySelector('.xiaoke-mark')
const status = reader.querySelector('[role="status"]')
const markKey = 'xiaoke-bookmark'

function recommend() {
  const choices = picks.filter(([path]) => {
    const url = encodeURI(path)
    return url !== location.pathname && url !== pick.pathname
  })
  const [path, title, line] = choices[Math.floor(Math.random() * choices.length)]
  pick.href = path
  pick.textContent = title
  reader.querySelector('p').textContent = line
}

function bookmark() {
  const value = localStorage.getItem(markKey)
  if (!value) return null
  try {
    const data = JSON.parse(value)
    if (typeof data?.path === 'string' && /^\/\d{4}\/\d{2}\/\d{2}\//.test(data.path) && typeof data.title === 'string' &&
        typeof data.quote === 'string' && Number.isInteger(data.index)) return data
  } catch {
    localStorage.removeItem(markKey)
  }
  return null
}

function displayMark(data, message = '') {
  status.textContent = message
  mark.hidden = !data
  if (!data) return
  mark.querySelector('strong').textContent = data.title
  mark.querySelector('span').textContent = data.quote
}

function openReader() {
  recommend()
  save.hidden = !document.querySelector('#post #article-container')
  displayMark(bookmark())
  show(reader)
}

function paragraphs() {
  const blocks = document.querySelectorAll('#post #article-container :is(p, h2, h3, h4, li, pre)')
  return Array.from(blocks).filter(block => block.getClientRects().length && block.textContent.trim())
}

function quote(block) {
  return block.innerText.trim().replace(/\s+/g, ' ').slice(0, 48)
}

save.onclick = () => {
  const blocks = paragraphs()
  if (!blocks.length) {
    status.textContent = '这页没有可标记的段落'
    return
  }
  const line = innerHeight / 3
  const distance = block => {
    const rect = block.getBoundingClientRect()
    return Math.max(rect.top - line, line - rect.bottom, 0)
  }
  const target = blocks.reduce((best, block) => distance(block) < distance(best) ? block : best)
  const data = {
    path: location.pathname,
    title: document.querySelector('#post-info .post-title').textContent.trim(),
    index: blocks.indexOf(target),
    quote: quote(target)
  }
  localStorage.setItem(markKey, JSON.stringify(data))
  displayMark(data, '书签夹好了')
}
reader.querySelector('.xiaoke-clear').onclick = () => {
  localStorage.removeItem(markKey)
  book.focus({ preventScroll: true })
  displayMark(null, '书签已清除')
}

function resume(data) {
  const blocks = paragraphs()
  const indexed = blocks[data.index]
  const target = indexed && quote(indexed) === data.quote ? indexed :
    blocks.find(block => quote(block) === data.quote) || indexed
  if (!target) return
  const align = () => window.scrollBy({ top: target.getBoundingClientRect().top - innerHeight / 3, behavior: 'instant' })
  align()
  target.classList.add('xiaoke-passage')
  // 原生懒加载的图片会改变前文高度，读者开始操作后立即让出滚动控制。
  const layout = new ResizeObserver(align)
  layout.observe(document.getElementById('article-container'))
  const stop = new AbortController()
  const release = () => {
    layout.disconnect()
    stop.abort()
  }
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pjax:send']) {
    window.addEventListener(type, release, { signal: stop.signal, passive: true, capture: true })
  }
  setTimeout(() => {
    release()
    target.classList.remove('xiaoke-passage')
  }, 3000)
}

reader.querySelector('.xiaoke-resume').onclick = () => {
  const data = bookmark()
  if (!data) return displayMark(null, '书签已清除')
  show()
  if (data.path === location.pathname) return resume(data)
  if (!window.pjax) return location.assign(data.path + '#xiaoke-bookmark')
  document.addEventListener('pjax:complete', () => {
    if (location.pathname === data.path) requestAnimationFrame(() => resume(data))
  }, { once: true })
  window.pjax.loadUrl(data.path, { scrollTo: false })
}
if (location.hash === '#xiaoke-bookmark') {
  const data = bookmark()
  history.replaceState(history.state, '', location.pathname + location.search)
  if (data?.path === location.pathname) resume(data)
}
book.onclick = () => reader.hidden ? openReader() : show()
reader.querySelector('.xiaoke-next').onclick = recommend
window.pjax?.refresh(reader)
document.addEventListener('pjax:send', () => show())

async function wear(code, manual = false) {
  if (closet.hasAttribute('aria-busy')) {
    if (manual) queued = code
    return
  }
  clearTimeout(messageTimer)
  note.textContent = ''
  closet.setAttribute('aria-busy', 'true')
  auto.disabled = true
  auto.setAttribute('aria-busy', 'true')
  const item = closet.querySelector(`[data-look="${code}"]`)
  item.classList.add('loading')
  try {
    if (active && player) await player.wear(code)
    current = code
    if (manual) {
      locked = true
      localStorage.setItem('xiaoke-look', current)
      if (closet.contains(document.activeElement)) change.focus({ preventScroll: true })
      show()
    }
  } catch (error) {
    console.warn('小克换装失败', error)
    current = player.outfit
    note.textContent = '这套衣服没加载好，请再试一次'
    messageTimer = setTimeout(() => { note.textContent = '' }, 3200)
  } finally {
    item.classList.remove('loading')
    closet.removeAttribute('aria-busy')
    auto.removeAttribute('aria-busy')
    markOutfit()
    const next = queued
    queued = ''
    if (next) wear(next, true)
    if (!next) sync()
  }
}

function checkTime() {
  if (!active || !player || closet.hasAttribute('aria-busy')) return
  const code = player.clock(new Date())
  if (code === slot) return
  slot = code
  if (!locked && current !== code) wear(code)
}

async function start() {
  started = true
  try {
    const { createPortrait } = await import('/xiaoke/player.js')
    player = await createPortrait(portrait.firstElementChild, {
      room: Boolean(stage), bar, say, music: () => window.__blogAPlayer?.audio
    })
    if (memory().rain && !bar) weather(true)
    if (pendingItem) hold(pendingItem)
  } catch (error) {
    console.warn('小克使用静态封面', error)
  }
  sync()
}

function sync() {
  host.hidden = collapsed
  reopen.hidden = !collapsed
  const visible = !collapsed && root.classList.contains('jiayu-companion') && !document.hidden
  if (!visible) show()
  active = visible && !reduced.matches
  if (active && !started) start()
  checkTime()
  const restoring = active && player && player.outfit !== current
  if (restoring && !closet.hasAttribute('aria-busy')) wear(current)
  const wasDisabled = portrait.disabled
  portrait.disabled = act.disabled = !player || !active || restoring
  if (wasDisabled !== portrait.disabled && !games.hidden) openGames()
  auto.disabled = !player || !active || closet.hasAttribute('aria-busy')
  if (act.disabled && !motions.hidden) show()
  player?.visible(!portrait.disabled, root.classList.contains('jiayu-reading'))
}

function toggle(hide) {
  collapsed = hide
  if (hide) localStorage.setItem('waifu-display', String(Date.now()))
  if (!hide) localStorage.removeItem('waifu-display')
  sync()
  const target = hide ? reopen : close
  target.focus({ preventScroll: true })
}
close.onclick = () => toggle(true)
reopen.onclick = () => toggle(false)
change.onclick = () => show(closet.hidden ? closet : null)
act.onclick = () => show(motions.hidden ? motions : null)
auto.onclick = () => {
  locked = !locked
  if (locked) localStorage.setItem('xiaoke-look', current)
  if (!locked) localStorage.removeItem('xiaoke-look')
  markOutfit()
  if (!locked && current !== slot) wear(slot)
}
function previewLook(event) {
  caption.textContent = looks[event.target.dataset.look || current]
}
closet.addEventListener('pointerover', previewLook)
closet.addEventListener('focusin', previewLook)
closet.onpointerleave = () => { caption.textContent = looks[current] }
closet.onclick = event => {
  const item = event.target.closest('[data-look]')
  if (item) wear(item.dataset.look, true)
}
motions.onclick = event => {
  const item = event.target.closest('[data-motion]')
  if (!item) return
  act.focus({ preventScroll: true })
  show()
  player.play(item.dataset.motion)
}
portrait.onclick = event => {
  if (event.detail) return
  show()
  player.play('挥手')
}
document.addEventListener('pointerdown', event => {
  if (!host.contains(event.target) && menus.some(([, menu]) => !menu.hidden)) show()
})
host.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const button = host.querySelector('[aria-expanded="true"]')
  if (!button) return
  show()
  button.focus({ preventScroll: true })
})
host.addEventListener('focusout', event => {
  if (event.relatedTarget && !host.contains(event.relatedTarget)) show()
})
portrait.addEventListener('pointerdown', event => {
  if (portrait.disabled || !event.isPrimary || event.button !== 0) return
  show()
  const rect = portrait.getBoundingClientRect()
  portrait.setPointerCapture(event.pointerId)
  player.press((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height,
    event.pointerType === 'pen' ? Math.max(.25, event.pressure) : .92)
})
portrait.onpointerup = event => {
  if (portrait.hasPointerCapture(event.pointerId) && player.release() === 'book') openReader()
}
const cancelPress = () => player?.release(true)
portrait.addEventListener('pointercancel', cancelPress)
portrait.addEventListener('lostpointercapture', cancelPress)
window.addEventListener('blur', cancelPress)
portrait.addEventListener('pointermove', event => {
  if (portrait.disabled || !event.isPrimary || (event.pointerType !== 'mouse' && !event.buttons)) return
  const rect = portrait.getBoundingClientRect()
  player.follow((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
}, { passive: true })
portrait.addEventListener('pointerleave', () => player?.away())
new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] })
reduced.addEventListener('change', sync)
document.addEventListener('visibilitychange', sync)
setInterval(checkTime, 30000)
markOutfit()
sync()
