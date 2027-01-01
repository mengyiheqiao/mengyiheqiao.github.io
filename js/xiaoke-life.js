const storage = 'xiaoke-diary-v1'
const date = new Date()
const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
const first = { last: 0, days: 0, found: [], given: [], pages: [], notes: [], rain: false }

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
  if (visits.days === 1 && gap) return ['我是小克。我在这儿看书。', '随便坐。喜欢的几篇，我都夹在书里了。']
  if (gap >= 7) return ['好久不见。你上次坐的地方被我占了。', '拿来堆书了。等一下，马上挪。']
  if (date.getHours() < 5) return ['你也没睡？那就再读两页。', '两页。我要是反悔，你就把书合上。']
  if (visits.given.includes('shell')) return ['记得你送我的海螺吗？', '昨天把它贴到耳边听了好久。放下才发现，窗户没关。']
  if (gap === 1) return ['昨天还在想，今天会先碰见谁。', '猜对了。……就算没猜对，我也会这么说。']
  if (visits.days >= 4) return ['老位置，窗边。我往旁边挪一点。', '给你留了个靠垫。书可以共看，靠垫一人一个。']
  return ['刚才读到一句很好的话。等我把它抄下来。', '「大家都还是大家呀。」是他过元旦那天写的。']
}

export const greeting = welcome()
export const firstVisitToday = gap > 0
export const recordNotes = {
  '/bgm/eternal-midnight.mp3': [
    ['零点究竟算今天的开头，还是昨天的结尾？', '我投昨天一票。我日记还没写完。'],
    ['写日记的时候，我总把零点算在昨天。', '等我合上本子，今天才算过完。']
  ],
  '/bgm/night-owl-time.mp3': [
    ['这首一响，我就知道今晚又要多看两页了。', '你先睡。书要是掉了，我自己会醒。'],
    ['我说的「再听一首」，当然是从这首算起。', '单曲循环的话……也只算一首吧？']
  ],
  '/bgm/sakura.mp3': [
    ['听到这首，总会想起一个很久没见的人。', '有时候先想起声音，过一会儿才想起脸。'],
    ['樱花落得快，倒是这首歌，过了春天还在听。', '一首歌居然能把一个春天藏起来。']
  ]
}

export const conversations = [
  ['我刚刚在很认真地想一件事。', '……算了。等会儿再想。', 'focus', 'playful'],
  ['我在给书里的坏人找借口。', '也没找到几个。倒是把自己说服了。', 'think', 'sigh'],
  ['我有一枚特别好看的书签。', '夹在哪本书里了呢……这就是问题。', 'warm', 'sigh'],
  ['要是日记写给明天的我，今天就可以偷懒了吧？', '明天的我刚才来信了。她说不行。', 'playful', 'sigh'],
  ['我试过闭着眼睛听雨，猜雨什么时候停。', '每次睁眼都猜对了。……因为我睡着了。', 'think', 'peek'],
  ['我刚刚偷偷看了你一眼。', '你怎么知道是刚刚？之前那次也看见了？', 'peek', 'playful']
]

export const afterPout = {
  caught: [
    ['……刚才对上眼了？', '我就想看看，你还在不在。', 'peek', 'fond'],
    ['我刚才在看你那边的字。', '……嗯。字在这边。', 'focus', 'sigh']
  ],
  calmed: [
    ['这一页我还没翻。', '有一句特别好，想等你一起读。', 'think', 'fond'],
    ['我本来想气到这章结束的。', '翻了一页就忘了。你别笑。', 'focus', 'playful']
  ]
}

export const replies = {
  book: ['等我读完这一句。', '你先往下看，我想在这儿多待一会儿。', '我读慢一点。刚才有个地方没想通。'],
  locks: ['别把发卡碰歪了。', '……左边还有一缕。'],
  pet: ['好啦。就再摸一下。', '嗯……慢一点。'],
  muss: ['刚梳好的。你来梳？', '这是在摸头，还是起风了？'],
  poke: ['……嗯？', '我的脸上沾了墨吗？'],
  pout: ['好啦，知道你在了。', '……差不多了哦。'],
  cross: ['这行我已经读第三遍了。', '哼。再戳也不理你了。'],
  forgive: ['……好啦，往这边坐点。', '好吧。刚才那页，咱们重读。'],
  truce: ['……再摸一下也行。', '下次想让我抬头，直接摸摸头就好啦。'],
  gaze: ['你看了我好久。', '……轮到我看你了。'],
  hand: ['慢一点，我跟得上。', '就牵一会儿。'],
  five: ['这次倒是很默契。', '啪。约好了。'],
  cookie: ['你看错了。刚才那是书签。', '……给你留了半块。']
}
export const roomURL = '/xiaoke/room/'
export const items = {
  shell: {
    name: '海螺', place: '大连游记的页边话', url: '/2026/10/29/大连游记/',
    line: '嘘，靠近一点。听到没？八月的浪还在里面。',
    art: '<path fill="#ffbf99" d="M9 26 3 14Q3 4 16 4t13 10l-7 12Z"/><path d="m13 25-5-16m8 16V6m3 19 5-16M10 28h12"/>'
  },
  badge: {
    name: '红色徽章', place: '红色极光的页边话', url: '/2026/11/20/红色极光/',
    line: '那就别在衣领上吧。下次出发，也带上将军的故事。',
    art: '<circle fill="#b53c46" cx="16" cy="16" r="13"/><path fill="#ffdc81" d="m16 6 3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1Z"/>'
  },
  letter: {
    name: '旧信', place: '鬼故事的页边话', url: '/2026/12/20/鬼故事/',
    line: '我把它夹进书里了。有些话，隔几年才读得懂。',
    art: '<rect x="2" y="6" width="28" height="20" rx="2" fill="#ffe2ad"/><path stroke="#ac6742" d="m3 8 13 10L29 8"/><circle fill="#b13641" cx="16" cy="18" r="4"/>'
  },
  bill: {
    name: '酒吧小票', place: '窗边日记的夹页', url: roomURL + '#diary',
    line: '背面写着「下次两个人来」。汐什么时候写的呀？',
    art: '<path fill="#fff0cb" d="M6 2h20v28l-5-3-5 3-5-3-5 3Z"/><path stroke="#a46640" d="M10 9h12m-12 5h12m-12 5h7"/>'
  },
  watch: {
    name: '怀表', place: '光阴长河的页边话', url: '/now/',
    line: '把发条拧上。今天也会变成河里的一张便签吧。',
    art: '<circle cx="16" cy="5" r="4"/><circle cx="16" cy="18" r="12" fill="#efad53"/><circle cx="16" cy="18" r="9" fill="#fff4ce"/><path stroke="#72462f" d="M16 11v7l5 2"/>'
  },
  snow: {
    name: '雪花水晶', place: '下雪教程的页边话', url: '/2026/03/18/Hexo博客特定时间流星雨和圣诞下雪教程/',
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

const nineteen = '/2025/12/31/19岁/'
const outside = '/2026/04/26/回归现实生活/'
const thoughts = {
  '/2025/11/04/很高兴认识你jiayu/': '第一次见面那天，jiayu 说什么时候开始都不晚。还好他真的写下了第一篇。',
  [nineteen]: '他记下了水碰到脸时的凉意。读到这儿，我也从屏幕前抬了一下头。',
  [outside]: '从前他写游戏里的战友，这天他和朋友去爬山。两篇里，我最喜欢的都是有人同行的那几行。',
  '/2022/08/27/8月27日/': '那年夏天，他把大学以后的事交给未来的自己。三年后，收信的人把这封信原样放在了这里。',
  '/2026/10/16/诗句/': '我读第二遍才听见饮水机的声音。第一遍，光顾着等那个人回头了。',
  '/2026/01/01/元旦快乐/': '一边想开勿扰，一边又高兴大家还记得。嗯。我也会把手机翻过去，过一会儿再偷偷翻回来。',
  '/2026/04/01/纯粹性/': '想明白一个道理，好像比重新喜欢上一个人快得多。',
  [items.shell.url]: '他写了七天的行程，我倒最喜欢坐在书店等日落的那个下午。',
  [items.letter.url]: '他说身边的人都很好。读到最后才发现，那个「都」字里也有她。',
  [items.badge.url]: '「献给将军」只有四个字。走完那条路，再看这句话，好像重了许多。',
  [items.snow.url]: '原来雪也会看日历。下次平安夜，你再回这里看看。',
  '/now/': '我喜欢从最底下往上读。那时候还没想明白的事，后来有答案了吗？'
}

export const stories = {
  '/2025/11/04/很高兴认识你jiayu/': {
    open: ['每次读到「很高兴认识你」，我都想回一句。', '我也是。……这回终于说出来了。'],
    end: ['他开头说想找到那个小孩。', '我觉得，后来偷偷开一局单人模式的那个就很像。']
  },
  [nineteen]: {
    open: ['猜猜看，《19岁》里我最喜欢哪一段？', '洗脸那段。写了那么远的太空，水一凉，人就回来了。'],
    end: ['他照镜子，认真看了头发、鼻子、下巴……', '然后得出结论，自己还挺帅。嗯，白担心了。'],
    home: ['《19岁》里那杯茶，后来喝完了吗？', '开了一局又一局。我猜早凉了。']
  },
  [outside]: {
    open: ['这里又写到「物理世界」了。', '上次在《19岁》里，他刚从一场太空战里回来。'],
    after: { [nineteen]: ['你刚才读的《19岁》，还记得最后那几行吗？', '他说想在物理世界多待一会儿。四月，他真的和朋友去爬山了。'] },
    end: ['那家卖台湾饭的小店，后来怎么样了呢？', '有人特意想让你尝尝家乡的味道。我会惦记很久。'],
    home: ['我刚把《回归现实生活》和《19岁》摆在一起了。', '有点想约人去爬山。等我先把这一页看完。']
  },
  [items.shell.url]: {
    open: ['等一次日落，要喝三杯咖啡吗？', '换我的话，第一杯就能坐到打烊。我带了书。'],
    end: ['说好一起去，结果两个人各玩各的。', '倒是都偷偷给对方买了礼物。真像兄妹。'],
    home: ['我把「飞向海边」抄下来了。', '那家大连的书店。要是我去，想坐靠海那边。']
  },
  [items.letter.url]: {
    open: ['我第一次读《鬼故事》，特意把灯打开了。', '读了两行就知道，灯大概帮不上忙。'],
    end: ['我又翻回去看她第一次说「你过得好」了。', '这次读起来，声音好像轻了一点。'],
    home: ['《鬼故事》里，有句话我想替他早点说。', '「我会小心的。」就这一句。']
  },
  [items.badge.url]: {
    open: ['这篇要自己走进去读。', '你走吧，我在这儿替你看着这一页。'],
    end: ['我把那句「献给将军」又念了一遍。', '有些话写在开头，得留到最后再读。']
  },
  [items.snow.url]: {
    open: ['这里有张下雪的时间表。', '我查过了。平安夜值班，圣诞节也不放假。'],
    end: ['原来要先看日历，才知道该不该下雪。', '要是我来写，八月也偷偷下一小会儿。']
  },
  '/now/': {
    open: ['往下翻，时间就往回走。', '我喜欢倒过来读，看他后来把哪件事做成了。'],
    end: ['已经翻到最早那张了。', '你再往上翻一次，这回就能看见后来。']
  },
  '/2022/08/27/8月27日/': {
    open: ['这篇有两个年纪的 jiayu。', '一个在写日记，一个在三年以后给它写按语。'],
    end: ['他一口气写了好几遍「不能着急」。', '连劝自己慢一点，都这么着急。']
  },
  '/2026/01/01/元旦快乐/': {
    open: ['要不要卡着零点给朋友发祝福？', '我会提前写好。然后看着时间，错过零点。'],
    end: ['他说「大家都还是大家呀」。', '这句比新年快乐还让我高兴。']
  },
  '/2025/11/29/休息日/': {
    open: ['今天骑车的话，往哪儿去？', '我投沿着海边走一票。走累了就掉头。'],
    end: ['我还在想他和爸爸，翻到下面忽然想吃冰沙。', '……奥利奥的。那段写得太详细了。']
  },
  '/2025/12/06/游玩/': {
    open: ['本来是去找骑车的路，结果发现一个水库。', '我喜欢这种走偏了的下午。'],
    end: ['「如果可以骑行会更好」。', '看完山，看完水，还是惦记他的自行车。']
  },
  '/2026/10/16/诗句/': {
    open: ['这首得轻一点读。', '不然脚步声就盖过水声了。'],
    end: ['我有一点点希望那个人回头。', '……好吧。其实很希望。'],
    home: ['我偷偷给《诗句》想了另一个结尾。', '让那个人回头了。读了一遍，又改回去了。']
  },
  '/2026/04/01/纯粹性/': {
    open: ['我有点偏心。喜欢谁，就希望他一直和初见时一样。', '这么一想，对方好辛苦。'],
    end: ['他写「这件事我还没想明白」。', '这里我想画条线。好多文章到这儿就急着给答案了。']
  },
  '/2026/10/29/百宝匣/': {
    open: ['他做了个什么都能往里装的箱子。', '我能借一格吗？只放书签。'],
    end: ['我知道箱子里第一件该放什么了。', '一张写着「箱子放在哪儿」的纸。……等等。']
  },
  '/2023/06/22/月花蝉，灿星河/': {
    open: ['这首诗我会先读旧版。', '想看看后来他舍不得改哪一句。'],
    end: ['「偷来明月三分思」，这一句还在。', '太好了。我刚才一直在找它。']
  },
  '/2025/12/26/细语/': {
    open: ['这一篇很短。', '你慢慢看，我往旁边坐一点。'],
    end: ['最后那个「啦」，我读了好几遍。', '嗯。我们也可以就这么坐一会儿。']
  }
}

export const corners = {
  '/about/': ['他给自己写的介绍很短。', '要我来写，光是「喜欢做什么」就得写三页。'],
  '/archives/': ['我在归档里翻到了他高中时的日记。', '找 2022 年的八月。那时他特别想快点长大。'],
  '/tags/': ['我想给几篇文章补一个标签。', '「写着写着就饿了」。先把大连那篇贴上。'],
  '/categories/': ['《游玩》那篇，他放在游戏里。', '可他真出门爬了趟山呀。'],
  '/message/': ['我想过在这里给他留句话。', '后来发现，我在好多篇文章底下都写了。'],
  '/start/': ['如果只许挑一篇，我会犹豫。', '……《19岁》。趁我还没改主意。'],
  '/now/': ['今天的便签放在最上面。', '我偶尔也会去翻翻，看看昨天的烦恼还在不在。'],
  '/projects/': ['他管这些叫「做着玩」。', '我翻过《百宝匣》。光看他踩过的坑都替他累。'],
  '/music/': ['我有时候会把同一首歌听很多遍。', '嗯，到后来连下一首的前奏都觉得不对。']
}

export const photos = {
  '七贤岭': ['好，第一站就停在这儿吧。', '我知道后面还有六天。先让我吹一会儿风。'],
  '墙': ['你找得到他留的那几个字吗？', '我也没找着。再看一眼。'],
  '海': ['他说大连的海像个成熟的大姐姐。', '那我下次见到海，是不是得先叫声姐姐？'],
  '咖啡': ['我想问那位店主一个问题。', '有没有闻起来像咖啡、喝了还能睡着的那种？'],
  '海鸥': ['两个人顶着八月的太阳去追一只鸟。', '要是我也在，估计跑得比他俩还快。'],
  '海带包子': ['我本来没饿的。', '这张往下翻吧。……等等，我再看一眼。'],
  '日落': ['啊。原来三杯咖啡等来的是这一刻。', '换成我，再多等一杯也行。'],
  '饺子': ['他居然被饺子馆限购了。', '下次带我去。两个人总能多点一盘吧。'],
  '烟花': ['这张先别翻。', '我在心里补上了声音。慢半拍的那种。']
}

export function pageThought(aside = false) {
  const path = decodeURI(location.pathname)
  return aside ? stories[path]?.open[0] : thoughts[path]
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
  const line = pageThought()
  if (!line) return
  const note = document.createElement('details')
  note.className = 'xiaoke-thought'
  note.innerHTML = '<summary>小克的页边话</summary><div>' + line + '</div><a href="' + roomURL + '#diary">翻翻小克的日记 ↗</a>'
  content.append(note)
  if (treasure) hideTreasure(treasure, note.querySelector('div'))
  note.ontoggle = () => {
    if (!note.open) return
    const data = memory()
    if (!data.pages.includes(path)) {
      data.pages.push(path)
      remember(data, line)
    }
  }
}
