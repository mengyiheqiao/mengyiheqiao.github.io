import { roomURL, barURL, memory, remember, items, icon, give, collect } from '/js/xiaoke-life.js'
import { hold, weather, say } from '/js/xiaoke.js'

const bar = new URLSearchParams(location.search).has('bar')
const nav = document.querySelector('#xiaoke-stage nav')
const drawer = document.getElementById('drawer')
const paper = drawer.querySelector('section')
const places = document.getElementById('places')
const windowPane = document.querySelector('.window')
const title = bar ? '零时海吧 · 夜谈' : '小克的房间'
document.title = document.querySelector('h1').textContent = title
document.body.classList.toggle('bar', bar)
const time = document.querySelector('time')
function clock() {
  const now = new Date()
  const hour = now.getHours()
  time.textContent = now.toTimeString().slice(0, 5)
  document.body.classList.toggle('morning', hour >= 6 && hour < 16)
  document.body.classList.toggle('night', hour < 6 || hour >= 19)
}
clock()
setInterval(clock, 15000)

function close() {
  drawer.hidden = true
  document.body.classList.remove('explore')
  places.setAttribute('aria-expanded', 'false')
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
}
document.getElementById('close').onclick = close
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') close()
})
document.addEventListener('pointerdown', event => {
  if (!drawer.hidden && !drawer.contains(event.target) && event.target !== places) close()
})

function open(name) {
  document.body.classList.remove('explore')
  places.setAttribute('aria-expanded', 'false')
  paper.replaceChildren()
  drawer.querySelector('h2').textContent = name
  drawer.hidden = false
  drawer.scrollTop = 0
}

function paragraph(text) {
  const line = document.createElement('p')
  line.textContent = text
  paper.append(line)
}

function entry(name, action, key) {
  const link = typeof action === 'string'
  const control = document.createElement(link ? 'a' : 'button')
  if (key) control.innerHTML = icon(key)
  control.append(name)
  if (link) control.href = action
  if (!link) control.onclick = action
  paper.append(control)
}

function diary() {
  open('窗边日记')
  const data = memory()
  if (!data.notes.length) paragraph('今天把窗边的位置收拾出来了。等你读完一篇，翻到末尾，听听我的页边话吧。')
  for (const note of data.notes) {
    const date = document.createElement('small')
    date.textContent = note.day
    paper.append(date)
    paragraph(note.text)
  }
  entry('去光阴长河 ↗', '/now/')
  entry('从第一篇读起 ↗', '/2025/11/04/很高兴认识你jiayu/')
}

function shelf() {
  open('陈列架')
  const data = memory()
  for (const [key, item] of Object.entries(items)) {
    if (!data.found.includes(key)) {
      entry('去' + item.place + '找找 ↗', item.url)
      continue
    }
    const owned = data.given.includes(key)
    entry(owned ? item.name + ' · 看看' : '送给小克 · ' + item.name, () => {
      close()
      hold(key)
      say(give(key))
    }, key)
  }
}

function rain(on) {
  document.body.classList.toggle('rain', on)
  windowPane.replaceChildren()
  if (!on) return
  for (let i = 0; i < 65; i++) {
    const drop = document.createElement('i')
    drop.style.left = Math.random() * 105 + '%'
    drop.style.animationDelay = -Math.random() + 's'
    drop.style.opacity = .2 + Math.random() * .55
    windowPane.append(drop)
  }
}
if (!bar) rain(memory().rain)

function windowView() {
  open('窗外的海')
  const data = memory()
  const night = document.body.classList.contains('night')
  paragraph(night ? '灯塔还亮着。再往右看，汐的店也没打烊。' : '书翻到一半，潮水已经漫过了那片礁石。')
  entry(data.rain ? '等雨停' : '让窗外下雨', () => {
    data.rain = !data.rain
    remember(data)
    rain(data.rain)
    weather(data.rain)
    close()
  })
  entry('陪小克看书', () => {
    close()
    document.querySelector('[data-motion="读书"]').click()
  })
  entry('去大连看日落 ↗', items.shell.url)
}

function record() {
  open(bar ? '钢琴旁的唱片' : '唱片机')
  const player = window.__blogAPlayer
  const list = player.list
  const track = list.audios[list.index]
  const cover = document.createElement('img')
  cover.src = track.cover
  cover.alt = ''
  paper.append(cover)
  paragraph(track.name + ' · ' + track.artist)
  entry(player.audio.paused ? '播放' : '暂停', () => player.audio.paused ? player.play() : player.pause())
  entry('换一张唱片', () => {
    list.switch((list.index + 1) % list.audios.length)
    player.play()
  })
}

function refreshRecord() {
  if (!drawer.hidden && paper.querySelector('img')) record()
  if (bar && !window.__blogAPlayer.audio.paused) revealNote()
}

function guestBook() {
  const data = memory()
  open('琴谱里的纸条')
  const lines = [
    '那晚我躲在钢琴后面，等最后一班船。汐明明看见了，却只把店里的钟往回拨了五分钟。',
    '后来我才知道，末班船早就开走了。她只是怕我连告别的时间都没有。',
    '所以我在小票背面写了一句「下次两个人来」。咦，你说那是汐的字？'
  ]
  if (data.song) {
    lines.forEach(paragraph)
    return
  }
  function read(index) {
    open('琴谱里的纸条')
    paragraph(lines[index])
    if (index < 2) return entry(index ? '那张小票呢？' : '赶上船了吗？', () => read(index + 1))
    remember({ ...memory(), song: true }, '零时海吧的钟慢了五分钟。今晚，终于有两个人一起听完了这首歌。')
    entry('把纸条夹回去', close)
  }
  read(0)
}

function revealNote() {
  if (!memory().drink || nav.querySelector('.music-note')) return
  spot('琴谱里的纸条', 82, 45, guestBook, 'music-note')
  say('琴谱里，好像夹着一张纸条。')
}

function drink() {
  const data = memory()
  open('今晚喝什么')
  if (data.drink) {
    paragraph('小克面前放着一杯' + data.drink + '。')
    if (!data.found.includes('bill')) {
      entry('拿起杯底的小票', () => {
        collect('bill')
        close()
        say('别弄丢了。回房间放在陈列架上吧。')
      }, 'bill')
    }
    entry('给钢琴旁的唱片翻个面', record)
  }
  for (const [name, text] of [
    ['海盐青柠苏打', '有一点咸。像那年夏天，风把海水吹到了嘴角。'],
    ['零时星海', '等气泡浮上来……看，星星都到杯口了。'],
    ['晚潮热托迪', '捧在手里慢慢暖着就好。我还不想回去。']
  ]) {
    entry(name, () => {
      const next = memory()
      next.drink = name
      remember(next)
      close()
      nav.querySelector('.order').classList.add('drink')
      if (name === '晚潮热托迪') hold('tea')
      say(text + ' 杯底好像压着什么。')
      if (!window.__blogAPlayer.audio.paused) revealNote()
    })
  }
}

const actions = []
function spot(name, x, y, action, extra = '') {
  actions.push([name, action])
  const link = typeof action === 'string'
  const target = document.createElement(link ? 'a' : 'button')
  target.className = 'spot ' + extra
  target.style.left = x + '%'
  target.style.top = y + '%'
  target.setAttribute('aria-label', name)
  const label = document.createElement('span')
  label.textContent = name
  target.append(label)
  if (link) target.href = action
  if (!link) target.onclick = action
  nav.append(target)
}

if (bar) {
  spot('回房间', 12, 54, roomURL)
  spot('找汐点单', 29, 61, '/midnight-bar/')
  spot('酒单与杯底', 61, 61, drink, 'order')
  spot('放一张唱片', 79, 62, record)
  if (memory().drink) nav.querySelector('.order').classList.add('drink')
  if (memory().song) revealNote()
}
if (!bar) {
  spot('衣柜', 6, 49, () => {
    close()
    document.querySelector('.xiaoke-change').click()
  })
  spot('陈列架', 19, 39, shelf)
  spot('唱片机', 13, 80, record)
  spot('窗景', 34, 32, windowView)
  spot('零时海吧', 90, 43, barURL)
  spot('冲杯热茶', 83, 71, () => {
    close()
    hold('tea')
    say('先暖暖手。你的那杯也放在桌上了。')
  })
  spot('窗边日记', 84, 85, diary)
  spot('光阴长河', 68, 61, '/now/')
}

places.onclick = () => {
  if (places.getAttribute('aria-expanded') === 'true') return close()
  open('四处看看')
  places.setAttribute('aria-expanded', 'true')
  document.body.classList.add('explore')
  for (const [name, action] of actions) entry(name, action)
}
document.addEventListener('DOMContentLoaded', () => {
  const player = window.__blogAPlayer
  for (const event of ['play', 'pause', 'listswitch']) player.on(event, () => queueMicrotask(refreshRecord))
  if (!bar && location.hash === '#shelf') shelf()
  if (!bar && location.hash === '#diary') diary()
})
