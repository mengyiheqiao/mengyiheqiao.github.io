// Butterfly 会随 PJAX 更换顶栏，移动侧栏则一直保留。
(() => {
  'use strict'
  // Fancybox 是先于本脚本执行的外部依赖。断网时图片仍按原尺寸显示，
  // 避免 Butterfly 的文章初始化在绑定菜单和整理表格之前中断。
  if (typeof GLOBAL_CONFIG !== 'undefined' && GLOBAL_CONFIG.lightbox === 'fancybox' &&
      typeof window.Fancybox?.bind !== 'function') {
    GLOBAL_CONFIG.lightbox = undefined
  }

  const groups = '.site-page.group'
  let active = null

  function close() {
    if (!active) return
    active.setAttribute('aria-expanded', 'false')
    active = null
  }

  function open(button) {
    if (active !== button) close()
    active = button
    button.setAttribute('aria-expanded', 'true')
  }

  // Butterfly 自带的图标控件只监听 click，保留原处理器并补齐键盘操作。
  function enableButton(button, label) {
    if (!button || button.hasAttribute('data-key-ready')) return
    button.dataset.keyReady = 'true'
    button.setAttribute('role', 'button')
    if (label) button.setAttribute('aria-label', label)
    button.tabIndex = 0
    button.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) button.click()
    })
  }

  // 侧栏在 PJAX 的替换范围外，切页必须走主题的关闭逻辑，才能一并解除滚动锁。
  function dismissSidebar() {
    const panel = document.getElementById('sidebar-menus')
    if (!panel?.classList.contains('open')) return false
    document.getElementById('menu-mask')?.click()
    return true
  }

  function setupControls() {
    enableButton(document.querySelector('#search-button > .search'), '搜索文章')
    document.querySelector('#local-search .search-close-button')?.setAttribute('aria-label', '关闭搜索')
    enableButton(document.getElementById('scroll-down'), '向下浏览文章')
    const toggle = document.getElementById('toggle-menu')
    const panel = document.getElementById('sidebar-menus')
    if (!toggle || !panel) return
    enableButton(toggle, '站点导航')
    toggle.setAttribute('aria-controls', panel.id)
    toggle.setAttribute('aria-expanded', String(panel.classList.contains('open')))
    if (panel.dataset.dialogReady) return
    panel.dataset.dialogReady = 'true'
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-label', '站点导航')
    const exit = document.createElement('button')
    exit.type = 'button'
    exit.id = 'close-site-menu'
    exit.setAttribute('aria-label', '关闭导航')
    exit.textContent = '×'
    exit.addEventListener('click', dismissSidebar)
    panel.prepend(exit)
    let background = []
    let previousOpen
    const sync = () => {
      const isOpen = panel.classList.contains('open')
      if (isOpen === previousOpen) return
      previousOpen = isOpen
      const trigger = document.getElementById('toggle-menu')
      trigger?.setAttribute('aria-expanded', String(isOpen))
      const focused = panel.contains(document.activeElement)
      panel.inert = !isOpen
      if (isOpen) {
        background = Array.from(document.querySelectorAll('#body-wrap, #rightside, #blog-aplayer'))
          .filter(el => !el.inert)
        background.forEach(el => { el.inert = true })
        panel.scrollTop = 0
        exit.focus({ preventScroll: true })
      } else {
        background.forEach(el => { el.inert = false })
        background = []
        if (focused) trigger?.focus({ preventScroll: true })
      }
    }
    sync()
    new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['class'] })
  }

  function setup(root, mobile) {
    if (!root || root.dataset.groupsReady) return
    root.dataset.groupsReady = 'true'
    if (!mobile) {
      // 旋转屏幕后，等主题真正展开桌面导航再关闭侧栏。
      new MutationObserver(() => {
        if (root.isConnected && !root.classList.contains('hide-menu')) dismissSidebar()
      }).observe(root, { attributes: true, attributeFilter: ['class'] })
    }
    root.querySelectorAll(groups).forEach((button, index) => {
      const panel = button.nextElementSibling
      const item = button.parentElement
      panel.id = root.id + '-links-' + index
      button.setAttribute('aria-controls', panel.id)
      enableButton(button)

      if (mobile) {
        // 由主题的 clickFnOfSubMenu 切换 hide，这里只同步无障碍状态。
        const sync = () => {
          const hidden = button.classList.contains('hide')
          panel.inert = hidden
          button.setAttribute('aria-expanded', String(!hidden))
        }
        button.classList.add('hide')
        sync()
        new MutationObserver(sync).observe(button, { attributes: true, attributeFilter: ['class'] })
        return
      }

      button.setAttribute('aria-expanded', 'false')
      let pinned = false
      item.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || active === button) return
        pinned = false
        open(button)
      })
      item.addEventListener('pointerleave', () => {
        if (active === button && !pinned && !item.contains(document.activeElement)) close()
      })
      button.addEventListener('click', () => {
        if (active === button && pinned) return close()
        pinned = true
        open(button)
      })
      button.addEventListener('keydown', event => {
        if (event.key !== 'ArrowDown') return
        event.preventDefault()
        open(button)
        panel.querySelector('a').focus()
      })
      panel.addEventListener('click', close)
    })
  }

  // 只在顶端的主封面加载看板娘。切页和缩放只改显隐，保留用户的关闭状态。
  const root = document.documentElement
  let cover = null
  let frame = 0

  function syncCover() {
    frame = 0
    const visible = Boolean(cover && cover.isConnected && !document.hidden &&
      window.innerWidth > 768 && !root.classList.contains('wy-splash-on') &&
      cover.getBoundingClientRect().bottom >= window.innerHeight - 1)
    root.classList.toggle('jiayu-cover-active', visible)
    if (!visible || document.getElementById('jiayu-live2d-loader')) return
    const loader = document.createElement('script')
    loader.id = 'jiayu-live2d-loader'
    loader.src = '/live2d-widget/dist/autoload.js'
    loader.onerror = () => loader.remove()
    document.head.appendChild(loader)
  }

  function scheduleCover() {
    if (cover && !frame) frame = requestAnimationFrame(syncCover)
  }

  function leave() {
    dismissSidebar()
    close()
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    cover = null
    root.classList.remove('jiayu-cover-active')
  }

  function init() {
    leave()
    setupControls()
    setup(document.getElementById('nav'), false)
    setup(document.getElementById('sidebar-menus'), true)
    if (/^\/(index\.html)?$/.test(location.pathname)) {
      cover = document.querySelector('#page-header.full_page')
      scheduleCover()
    }
  }
  function outside(event) {
    if (active && !active.parentElement.contains(event.target)) close()
  }
  document.addEventListener('click', outside)
  document.addEventListener('focusin', outside)
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || dismissSidebar() || !active) return
    const button = active
    close()
    button.focus({ preventScroll: true })
  })
  new MutationObserver(scheduleCover).observe(root, { attributes: true, attributeFilter: ['class'] })
  window.addEventListener('resize', scheduleCover, { passive: true })
  window.addEventListener('scroll', scheduleCover, { passive: true })
  document.addEventListener('visibilitychange', scheduleCover)
  window.addEventListener('pagehide', leave)
  document.addEventListener('pjax:send', leave)
  document.addEventListener('pjax:complete', init)
  document.addEventListener('pjax:error', init)
  window.addEventListener('pageshow', init)
  init()
})()
