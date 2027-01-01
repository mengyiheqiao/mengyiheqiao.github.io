import { memory, remember, items, icon, give, collect } from '/js/xiaoke-life.js'
import { hold, weather, say, listenToRecords } from '/js/xiaoke.js'

const nav = document.querySelector('#xiaoke-stage nav')
const drawer = document.getElementById('drawer')
const paper = drawer.querySelector('section')
const places = document.getElementById('places')
const windowPane = document.querySelector('.window')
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
  if (!data.found.includes('bill')) {
    entry('取出夹页里的小票', () => {
      collect('bill')
      close()
      say('这张小票居然还在。帮我收到陈列架上吧。')
    }, 'bill')
  }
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
      entry('去' + item.place + '找找 ↗', key === 'bill' ? diary : item.url)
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
rain(memory().rain)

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
  open('唱片机')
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
}

const actions = []
function spot(name, x, y, action) {
  actions.push([name, action])
  const link = typeof action === 'string'
  const target = document.createElement(link ? 'a' : 'button')
  target.className = 'spot'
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

spot('衣柜', 6, 49, () => {
  close()
  document.querySelector('.xiaoke-change').click()
})
spot('陈列架', 19, 39, shelf)
spot('唱片机', 13, 80, record)
spot('窗景', 34, 32, windowView)
spot('零时海吧', 90, 43, '/midnight-bar/')
spot('冲杯热茶', 83, 71, () => {
  close()
  hold('tea')
  say('先暖暖手。你的那杯也放在桌上了。')
})
spot('窗边日记', 84, 85, diary)
spot('光阴长河', 68, 61, '/now/')

places.onclick = () => {
  if (places.getAttribute('aria-expanded') === 'true') return close()
  open('四处看看')
  places.setAttribute('aria-expanded', 'true')
  document.body.classList.add('explore')
  for (const [name, action] of actions) entry(name, action)
}
document.addEventListener('DOMContentLoaded', () => {
  const player = window.__blogAPlayer
  for (const event of ['play', 'pause']) player.on(event, () => queueMicrotask(refreshRecord))
  listenToRecords(player, refreshRecord)
  if (location.hash === '#shelf') shelf()
  if (location.hash === '#diary') diary()
})
