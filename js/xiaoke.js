import {
  greeting, firstVisitToday, items, memory, give, icon, roomURL, replies, recordNotes,
  conversations, afterPout, stories, corners, photos
} from './xiaoke-life.js'

const root = document.documentElement
const stage = document.getElementById('xiaoke-stage')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const looks = { A: '原装', E: '慵懒居家', Q: '蜜桃睡衣', T: '冬日邮局', D: '勃艮第星夜' }
const actions = ['轻笑', '歪头', '偷看', '调皮', '无奈', '宠溺', '认真注视', '慵懒', '读书', '整理头发', '伸懒腰', '托腮', '挥手', '自然']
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
      max-height: min(56vh, calc(100vh - 100% - 12px));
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
  <button class="xiaoke-portrait" aria-label="和小克说话">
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
    <button class="xiaoke-room" aria-label="小克的房间" title="小克的房间">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10"/></svg>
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
  <div class="xiaoke-note" role="status" aria-live="polite" aria-atomic="true"></div>`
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
const door = host.querySelector('.xiaoke-room')
door.onclick = () => location.assign(roomURL)
if (stage) door.remove()
if (!stage) {
  for (const tool of [chat, change, act, games, motions, closet]) tool.remove()
}
const reopen = document.createElement('button')
reopen.id = 'waifu-toggle'
reopen.innerHTML = '<span aria-hidden="true">✦</span> 小克'
reopen.setAttribute('aria-label', '显示小克')
const mount = stage || document.body
mount.append(host, reopen)

const display = localStorage.getItem('waifu-display')
let collapsed = !stage && (display === 'hidden' || Date.now() - Number(display) <= 86400000)
let started = false
let awake = Boolean(stage)
let player
let pendingItem
let active = false
let visible = false
let messageTimer
let quietUntil = 0
let greetingTimer
let murmurTimer
let greeted = false
let lastTap = 0
let tapCount = 0
let followUp = ''
let followMood = 'warm'
let recentPout = null
let asideAfter = 0
let dwellTimer
let finishTimer
let ending
let finished = false
const heard = new Set()
const recentKey = 'xiaoke-last-story'
const searchMask = document.getElementById('search-mask')
const lastLines = new Map()
const saved = localStorage.getItem('xiaoke-look')
let locked = Object.hasOwn(looks, saved)
let slot = outfitAt(new Date())
let current = locked ? saved : slot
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
  if (panel) {
    note.textContent = ''
    followUp = ''
    recentPout = null
  }
  caption.textContent = looks[current]
  for (const [button, menu] of menus) {
    menu.hidden = menu !== panel
    button.setAttribute('aria-expanded', String(menu === panel))
  }
}

export function say(line, next = '', mood = 'warm', nextMood = 'warm') {
  if (!visible || searchMask?.style.display || host.classList.contains('xiaoke-hiding') ||
      menus.some(([, menu]) => !menu.hidden)) return false
  clearTimeout(messageTimer)
  quietUntil = Date.now() + 12000
  recentPout = null
  followUp = next
  followMood = nextMood
  heard.add(line)
  note.dataset.mood = mood
  note.textContent = line
  if (!act.disabled) player.react(mood)
  messageTimer = setTimeout(() => { note.textContent = '' }, Math.max(4200, line.length * 190))
  return true
}

function occupied() {
  return document.activeElement.matches('textarea, input:not(#local-search input), [contenteditable="true"]') ||
    document.querySelector('.fancybox__container, .ra-frame-host iframe')
}

function aside([line, next], mood = 'think') {
  if (Date.now() < Math.max(quietUntil, asideAfter) || heard.has(line) || occupied()) return
  if (say(line, next, mood)) asideAfter = Date.now() + 32000
}

function continueTalk() {
  if (recentPout && Date.now() < recentPout.until) {
    return say(...pickLine(recentPout.lines))
  }
  if (!followUp || Date.now() >= quietUntil) return false
  return say(followUp, '', followMood)
}

function pickLine(lines) {
  const fresh = lines.filter(line => line !== lastLines.get(lines))
  const line = fresh[Math.floor(Math.random() * fresh.length)]
  lastLines.set(lines, line)
  return line
}

const feelings = {
  book: 'focus', locks: 'peek', pet: 'fond', muss: 'sigh', poke: 'surprise',
  pout: 'pout', cross: 'pout'
}

function respond(kind) {
  const now = Date.now()
  if (kind === 'calmed' || kind === 'caught') {
    recentPout = { lines: afterPout[kind], until: now + 30000 }
    return
  }
  if (kind === 'forgive') {
    return say(pickLine(replies.forgive), pickLine(replies.truce), 'warm', 'fond')
  }
  if (['tap', 'book', 'poke', 'locks'].includes(kind) && continueTalk()) return
  if (!stage && (kind === 'tap' || kind === 'book')) {
    const path = decodeURI(location.pathname)
    const story = stories[path]
    const previous = story?.after?.[sessionStorage.getItem(recentKey)]
    const pair = finished ? story?.end : previous || story?.open || corners[path]
    if (pair && !heard.has(pair[0])) return say(...pair, story ? 'focus' : 'think')
    if (pair && !heard.has(pair[1]) && now < quietUntil) return say(pair[1])
  }
  if (kind === 'tap' || kind === 'book') {
    tapCount = now - lastTap < 950 ? tapCount + 1 : 1
    lastTap = now
    if (tapCount > 3) return
    if (tapCount === 3) return say(pickLine(replies.cross), '', 'pout')
    if (tapCount === 2) return
  }
  if (['gaze', 'cookie'].includes(kind) && (now < quietUntil || Math.random() > .5)) return
  if (kind === 'tap') return say(...pickLine(conversations))
  say(pickLine(replies[kind]), '', feelings[kind])
}

export function listenToRecords(player, refresh) {
  const list = player.list
  let previous = list.index
  let pending = null
  // APlayer 先派发 listswitch，再更新 list.index。
  player.on('listswitch', () => queueMicrotask(() => {
    refresh?.()
    if (previous === list.index) return
    previous = list.index
    pending = visible ? recordNotes[list.audios[list.index].url] : null
  }))
  player.audio.addEventListener('timeupdate', () => {
    if (!pending || player.audio.paused || player.audio.currentTime < 2.2) return
    const lines = pending
    pending = null
    if (!visible || player.audio.currentTime > 5 || Date.now() < quietUntil || occupied()) return
    if (Date.now() < Number(sessionStorage.getItem('xiaoke-music-after')) || Math.random() >= .45) return
    if (say(...pickLine(lines), 'think', 'fond')) sessionStorage.setItem('xiaoke-music-after', String(Date.now() + 45000))
  })
}
if (!stage && window.__blogAPlayer) listenToRecords(window.__blogAPlayer)

function watchReading() {
  const path = decodeURI(location.pathname)
  const story = stories[path]
  const last = document.querySelector('#post .post-copyright, .now-river .xiaoke-thought')
  if (!last || finished) return
  const readyAt = Date.now() + 12000
  ending = new IntersectionObserver((entries, observer) => {
    if (ending !== observer || !visible) return
    clearTimeout(finishTimer)
    if (!entries.at(-1).isIntersecting) return
    finishTimer = setTimeout(() => {
      ending.disconnect()
      finished = true
      if (story?.home) sessionStorage.setItem(recentKey, path)
      if (!story?.home) sessionStorage.removeItem(recentKey)
      aside(story?.end || ['你读完会马上翻到下一篇吗？', '我总想先把最后一句再读一遍。'])
    }, Math.max(2600, readyAt - Date.now()))
  }, { rootMargin: '0px 0px -8% 0px' })
  ending.observe(last)
}

function recall() {
  const pair = stories[sessionStorage.getItem(recentKey)]?.home
  if (!pair) return false
  if (heard.has(pair[0])) {
    sessionStorage.removeItem(recentKey)
    return false
  }
  if (!say(...pair, 'think', 'fond')) return false
  sessionStorage.removeItem(recentKey)
  return true
}

if (!stage) {
  const targets = '#nav a, a.article-title, a.article-sort-item-title, a.start-pick, a.pagination-related, .card-recent-post a.title, #article-container img, #post-comment .comment-head'
  function linger(event) {
    if (!visible || event.pointerType === 'touch') return
    const target = event.target.closest(targets)
    if (!target || target.contains(event.relatedTarget)) return
    clearTimeout(dwellTimer)
    if (event.type === 'pointerout' || event.type === 'focusout') return
    const path = target.pathname && decodeURI(target.pathname)
    const pair = corners[path] || stories[path]?.open ||
      (decodeURI(location.pathname) === items.shell.url && photos[target.alt]) ||
      (target.matches('.comment-head') && ['我每次写留言都要删掉第一句。', '太客气了。明明想说的是「我也有过」。'])
    if (!pair) return
    dwellTimer = setTimeout(() => aside(pair, target.matches('img') ? 'warm' : 'think'), target.matches('img') ? 2400 : 1650)
  }
  for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
    document.addEventListener(type, linger)
  }
  document.addEventListener('click', event => {
    if (visible && event.target.closest('#article-container .copy-button')) {
      aside(['这段要带走呀。', '我会连旁边那句解释也记下来。上次只留了代码，自己都看不懂。'], 'playful')
    }
  })
  document.addEventListener('copy', () => {
    if (!visible) return
    const parent = getSelection().anchorNode?.parentElement
    if (parent?.closest('#article-container :is(pre, code)')) aside(['这一段，我也画过线。', '不过我画在纸上。抄的时候漏了个括号。'])
  })
  let searchAt = 0
  new MutationObserver(() => {
    if (searchMask.style.display) {
      if (!searchAt && visible) searchAt = Date.now()
      return
    }
    const elapsed = Date.now() - searchAt
    const opened = searchAt > 0
    searchAt = 0
    if (!opened || elapsed < 1600 || !visible) return
    const stats = document.getElementById('local-search-stats')
    if (!stats.childElementCount) return aside(['忘了那篇叫什么？我也常这样。', '我找《19岁》会搜「坦克」。很好记吧。'])
    if (!document.querySelector('#local-search-results li')) {
      aside(['我也没翻到。也许他还没写。', '等他下次说不知道写什么，我就敲敲他的桌子。'], 'sigh')
    }
  }).observe(searchMask, { attributes: true, attributeFilter: ['style'] })
}

function settleIn() {
  if (!stage && root.classList.contains('jiayu-reading')) return watchReading()
  const recent = stories[sessionStorage.getItem(recentKey)]?.home
  if (recent) {
    greetingTimer = setTimeout(() => {
      if (Date.now() >= quietUntil) recall()
    }, Math.max(2400, quietUntil - Date.now()))
  }
  if (!recent && !greeted && firstVisitToday && !sessionStorage.getItem('xiaoke-welcome')) {
    greeted = true
    greetingTimer = setTimeout(() => {
      if (Date.now() < quietUntil) return
      if (say(...greeting, 'warm', 'fond')) sessionStorage.setItem('xiaoke-welcome', '1')
    }, 1900)
  }
  const hour = new Date().getHours()
  const late = hour >= 22 || hour < 5
  const pair = late
    ? ['这章读完就睡。', '……下一章只有三页。']
    : ['这一页我好像折过角。', '找到了。原来上次喜欢的也是这一句。']
  clearTimeout(murmurTimer)
  murmurTimer = setTimeout(() => {
    if (Date.now() < quietUntil || Math.random() > .55 || note.textContent) return
    aside(pair)
    if (followUp !== pair[1]) return
    murmurTimer = setTimeout(() => {
      if (followUp === pair[1]) say(pair[1])
    }, 32000)
  }, 85000 + Math.random() * 45000)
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
  if (!act.disabled) {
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
  options('书先合上。玩什么？', choices)
}

chat.onclick = () => games.hidden ? openGames() : show()
document.addEventListener('xiaoke:found', event => {
  if (active) player?.play('惊喜')
  say('是' + items[event.detail].name + '。帮我带回窗边的架子上吧。')
})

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
function silence() {
  followUp = ''
  recentPout = null
  tapCount = 0
  ending?.disconnect()
  ending = null
  clearTimeout(finishTimer)
  clearTimeout(dwellTimer)
  clearTimeout(greetingTimer)
  clearTimeout(murmurTimer)
  clearTimeout(messageTimer)
  note.textContent = ''
  show()
}
document.addEventListener('pjax:send', () => {
  finished = false
  silence()
})
for (const type of ['pjax:complete', 'pjax:error']) {
  document.addEventListener(type, () => {
    // 相邻两篇文章可能共用相同的布局，正文换完仍需重新绑定页尾。
    if (!visible) return
    requestAnimationFrame(() => {
      if (visible) settleIn()
    })
  })
}

async function wear(code, manual = false) {
  if (closet.hasAttribute('aria-busy')) {
    if (manual) queued = code
    return
  }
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

function outfitAt(date) {
  const hour = date.getHours()
  if (hour < 6 || hour >= 22) return 'Q'
  if (hour >= 19) return 'D'
  if (hour >= 15 && [11, 0, 1].includes(date.getMonth())) return 'T'
  if (hour < 9 || hour >= 17) return 'E'
  return 'A'
}

function checkTime() {
  if (!visible || closet.hasAttribute('aria-busy')) return
  const date = new Date()
  if (active) player?.clock(date)
  const code = outfitAt(date)
  if (code === slot) return
  slot = code
  if (!locked && current !== code) wear(code)
}

async function start() {
  started = true
  try {
    const { createPortrait } = await import('/xiaoke/player.js')
    player = await createPortrait(portrait.firstElementChild, {
      room: Boolean(stage), say, respond, continueTalk, music: () => window.__blogAPlayer?.audio
    })
    if (memory().rain) weather(true)
    if (pendingItem) hold(pendingItem)
  } catch (error) {
    console.warn('小克使用静态封面', error)
  }
  sync()
}

function sync() {
  host.hidden = collapsed
  reopen.hidden = !collapsed
  const wasVisible = visible
  visible = !collapsed && root.classList.contains('jiayu-companion') && !document.hidden
  const article = !stage && root.classList.contains('jiayu-reading')
  if (!visible && wasVisible) silence()
  if (visible && !wasVisible) settleIn()
  active = visible && awake && !reduced.matches
  if (active && !started) start()
  checkTime()
  const restoring = active && player && player.outfit !== current
  if (restoring && !closet.hasAttribute('aria-busy')) wear(current)
  const wasDisabled = act.disabled
  act.disabled = !player || !active || restoring
  portrait.classList.toggle('is-live', !act.disabled)
  if (wasDisabled && !act.disabled && note.textContent) player.react(note.dataset.mood)
  portrait.title = !started && !reduced.matches ? '点一下，唤醒小克' : '和小克说话'
  if (wasDisabled !== act.disabled && !games.hidden) openGames()
  auto.disabled = !player || !active || closet.hasAttribute('aria-busy')
  if (act.disabled && !motions.hidden) show()
  player?.visible(!act.disabled, Boolean(stage) || article, root.classList.contains('jiayu-margin'))
}

function toggle(hide) {
  collapsed = hide
  if (hide) localStorage.setItem('waifu-display', 'hidden')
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
  if (event.detail && !act.disabled) return
  show()
  const wake = !awake && !reduced.matches
  if (wake) {
    awake = true
    sync()
  }
  if (!stage && root.classList.contains('jiayu-reading')) return respond('book')
  if (continueTalk()) return
  if (recall()) return
  if (wake && firstVisitToday && !root.classList.contains('jiayu-margin')) {
    return say('刚才看书看得有点入神。猜猜是哪篇？', '《19岁》。我还在想，下一局要带什么才能打得过坦克。', 'think', 'playful')
  }
  respond('tap')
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
  if (act.disabled || !event.isPrimary || event.button !== 0) return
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
  if (act.disabled || !event.isPrimary || (event.pointerType !== 'mouse' && !event.buttons)) return
  const rect = portrait.getBoundingClientRect()
  player.follow((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
}, { passive: true })
portrait.addEventListener('pointerleave', () => {
  if (!act.disabled) player.away()
})
new MutationObserver(() => {
  if (!visible || Date.now() < quietUntil) return
  aside(root.dataset.theme === 'dark' ? ['嗯，纸面没那么晃眼了。', '这下又有理由多看一会儿了。'] :
    ['等一下，让眼睛适应一下。', '好了。刚才读到哪儿来着？'])
}).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] })
reduced.addEventListener('change', sync)
document.addEventListener('visibilitychange', sync)
setInterval(checkTime, 30000)
markOutfit()
sync()
