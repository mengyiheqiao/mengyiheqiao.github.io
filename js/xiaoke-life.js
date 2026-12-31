const storage = 'xiaoke-diary-v1'
const date = new Date()
const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
const first = { last: 0, days: 0, found: [], given: [], pages: [], notes: [], rain: false, song: false }

export function memory() {
  const saved = localStorage.getItem(storage)
  if (!saved) return structuredClone(first)
  try {
    const data = JSON.parse(saved)
    if ([data.found, data.given, data.pages, data.notes].every(Array.isArray)) return data
  } catch {
    localStorage.removeItem(storage)
  }
  return structuredClone(first)
}

export function remember(data, text) {
  if (text) data.notes.unshift({ day: new Date().toLocaleDateString('zh-CN'), text })
  localStorage.setItem(storage, JSON.stringify(data))
}

const visits = memory()
const gap = today - visits.last
if (gap > 0) {
  visits.days++
  visits.last = today
  remember(visits)
}

function welcome() {
  if (visits.days === 1 && gap) return '初次见面，我是小克。一起读点什么？'
  if (gap >= 7) return '好久没见啦。上次那页，还想接着看吗？'
  if (gap === 1) return '昨天才见过，今天也来啦。'
  if (visits.days >= 4) return '就知道你会来。窗边的位置给你留着呢。'
  return '回来啦。今天想玩什么？'
}

export const greeting = welcome()
export const roomURL = '/xiaoke/room/'
export const barURL = roomURL + '?bar'
export const items = {
  shell: {
    name: '海螺', place: '大连的海边书店', url: '/2026/10/29/大连游记/', near: '飞向海边',
    line: '嘘，靠近一点。听到没？八月的浪还在里面。',
    art: '<path fill="#ffbf99" d="M9 26 3 14Q3 4 16 4t13 10l-7 12Z"/><path d="m13 25-5-16m8 16V6m3 19 5-16M10 28h12"/>'
  },
  badge: {
    name: '红色徽章', place: '红色极光的献词', url: '/2026/11/20/红色极光/', near: '献给将军',
    line: '那就别在衣领上吧。下次出发，也带上将军的故事。',
    art: '<circle fill="#b53c46" cx="16" cy="16" r="13"/><path fill="#ffdc81" d="m16 6 3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1Z"/>'
  },
  letter: {
    name: '旧信', place: '鬼故事的结尾', url: '/2026/12/20/鬼故事/', near: '把她算在里面',
    line: '我把它夹进书里了。有些话，隔几年才读得懂。',
    art: '<rect x="2" y="6" width="28" height="20" rx="2" fill="#ffe2ad"/><path stroke="#ac6742" d="m3 8 13 10L29 8"/><circle fill="#b13641" cx="16" cy="18" r="4"/>'
  },
  bill: {
    name: '酒吧小票', place: '零时海吧的杯底', url: barURL,
    line: '背面写着「下次两个人来」。汐什么时候写的呀？',
    art: '<path fill="#fff0cb" d="M6 2h20v28l-5-3-5 3-5-3-5 3Z"/><path stroke="#a46640" d="M10 9h12m-12 5h12m-12 5h7"/>'
  },
  watch: {
    name: '怀表', place: '光阴长河的源头', url: '/now/',
    line: '把发条拧上。今天也会变成河里的一张便签吧。',
    art: '<circle cx="16" cy="5" r="4"/><circle cx="16" cy="18" r="12" fill="#efad53"/><circle cx="16" cy="18" r="9" fill="#fff4ce"/><path stroke="#72462f" d="M16 11v7l5 2"/>'
  },
  snow: {
    name: '雪花水晶', place: '圣诞下雪教程', url: '/2026/03/18/Hexo博客特定时间流星雨和圣诞下雪教程/', near: '圣诞效果是按',
    line: '居然没化。等夏天了，我们再拿出来看一次。',
    art: '<path stroke="#a5edff" stroke-width="2.6" d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4m-8 22 4-4 4 4M5 14l5-2-1-5m14 18-1-5 5-2M5 18l5 2-1 5M23 7l-1 5 5 2"/>'
  }
}

export function icon(key) {
  return '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" stroke="#ffe2a0" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none">' + items[key].art + '</svg>'
}

export function collect(key) {
  const data = memory()
  if (data.found.includes(key)) return
  data.found.push(key)
  remember(data, '在' + items[key].place + '，捡到了' + items[key].name + '。')
}

export function give(key) {
  const data = memory()
  if (!data.given.includes(key)) {
    data.given.push(key)
    remember(data, '收到' + items[key].name + '。' + items[key].line)
  }
  return items[key].line
}

const thoughts = {
  '/2025/11/04/很高兴认识你jiayu/': '第一次见面那天，jiayu 说什么时候开始都不晚。还好他真的写下了第一篇。',
  '/2025/12/31/19岁/': '十九岁那天的早茶，和一个人打游戏的下午，我都想替他留住。',
  [items.shell.url]: '三杯咖啡换一个日落。换成我，大概也舍不得从那家书店走。',
  [items.letter.url]: '他说身边的人都很好。读到最后才发现，那个「都」字里也有她。',
  [items.badge.url]: '「献给将军」只有五个字。走完那条路，再看这句话，好像重了许多。',
  [items.snow.url]: '原来雪也会看日历。下次平安夜，你再回这里看看。',
  '/now/': '我喜欢从最底下往上读。那时候还没想明白的事，后来有答案了吗？'
}

export function pageThought() {
  return thoughts[decodeURI(location.pathname)]
}

function hideTreasure(key, target) {
  if (memory().found.includes(key)) return
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'xiaoke-find'
  button.innerHTML = icon(key)
  button.title = '拾起' + items[key].name
  button.setAttribute('aria-label', button.title)
  target.after(button)
  button.onclick = () => {
    collect(key)
    const link = document.createElement('a')
    link.href = roomURL + '#shelf'
    link.className = 'xiaoke-found'
    link.textContent = '捡到了' + items[key].name + '，去送给小克 ↗'
    button.replaceWith(link)
    document.dispatchEvent(new CustomEvent('xiaoke:found', { detail: key }))
  }
}

export function visitPage() {
  const path = decodeURI(location.pathname)
  const content = document.querySelector('#post #article-container, .now-river')
  if (!content) {
    const christmas = date.getMonth() === 11 && [24, 25].includes(date.getDate())
    const home = document.querySelector('#page-header.full_page #site-title')
    if (home && (christmas || new URLSearchParams(location.search).get('season') === 'christmas') &&
        !home.parentElement.querySelector('.xiaoke-find, .xiaoke-found')) hideTreasure('snow', home)
    return
  }
  if (content.querySelector('.xiaoke-thought')) return
  const treasure = Object.keys(items).find(key => items[key].url === path)
  if (treasure) {
    const target = treasure === 'watch' ? [...content.querySelectorAll('.now-river-item')].at(-1) :
      [...content.querySelectorAll('p')].find(p => p.textContent.includes(items[treasure].near))
    hideTreasure(treasure, target || content.lastElementChild)
  }
  const line = pageThought()
  if (!line) return
  const note = document.createElement('details')
  note.className = 'xiaoke-thought'
  note.innerHTML = '<summary>小克的页边话</summary><div>' + line + '</div><a href="' + roomURL + '#diary">翻翻小克的日记 ↗</a>'
  content.append(note)
  note.ontoggle = () => {
    if (!note.open) return
    const data = memory()
    if (!data.pages.includes(path)) {
      data.pages.push(path)
      remember(data, line)
    }
    document.dispatchEvent(new Event('xiaoke:thought'))
  }
}
