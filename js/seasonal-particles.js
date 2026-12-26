(() => {
  if (window.__seasonalParticlesInit) return
  window.__seasonalParticlesInit = true

  const STORAGE_KEY = 'jiayu-seasonal-effect'
  const VALID_MODES = ['auto', 'spring', 'summer', 'autumn', 'winter', 'off']
  const EXCLUDED_PATHS = ['/music', '/red-aurora', '/cidian', '/midnight-bar']
  const SEASON_LABELS = {
    spring: '春樱',
    summer: '夏萤',
    autumn: '秋叶',
    winter: '冬雪'
  }

  const state = {
    canvas: null,
    ctx: null,
    rafId: 0,
    lastTime: 0,
    width: 0,
    height: 0,
    dpr: 1,
    isMobile: false,
    userMode: 'auto',
    queryMode: null,
    activeSeason: 'winter',
    effectiveSummerNight: false,
    isDark: false,
    isChristmas: false,
    isMeteorActive: false,
    bgmSeason: null,
    bgmNight: false,
    bgmAttached: false,
    sprites: [],
    particles: [],
    meteors: [],
    sparks: [],
    meteorTimer: 0,
    pointerX: -9999,
    pointerY: -9999,
    pointerActive: false,
    scrollImpulse: 0,
    lastScrollY: window.scrollY || 0,
    toastTimer: 0,
    resizeTimer: 0,
    splashObserver: null,
    readObserver: null,
    themeObserver: null
  }

  const prefersReducedMotion = () =>
    !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const isTouchOnly = () =>
    !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) &&
    window.innerWidth <= 1024

  const isExcludedRoute = () => {
    const p = location.pathname || '/'
    return EXCLUDED_PATHS.some(prefix => p === prefix || p.startsWith(prefix + '/'))
  }

  const isDarkTheme = () =>
    document.documentElement.getAttribute('data-theme') === 'dark'

  const isNightHour = (d = new Date()) => {
    const h = d.getHours()
    return h >= 19 || h < 6
  }

  const getCalendarSeason = (d = new Date()) => {
    const m = d.getMonth() + 1
    if (m >= 3 && m <= 5) return 'spring'
    if (m >= 6 && m <= 8) return 'summer'
    if (m >= 9 && m <= 11) return 'autumn'
    return 'winter'
  }

  const isChristmasDate = (d = new Date()) =>
    d.getMonth() + 1 === 12 && (d.getDate() === 24 || d.getDate() === 25)

  const isMidnightMeteorWindow = (d = new Date()) => {
    const mins = d.getHours() * 60 + d.getMinutes()
    return mins >= 23 * 60 + 59 || mins <= 5
  }

  const parseQueryMode = () => {
    try {
      const val = new URLSearchParams(location.search).get('season')
      if (!val) return null
      const lower = val.toLowerCase()
      if (['auto', 'spring', 'summer', 'autumn', 'winter', 'christmas', 'meteor', 'off'].includes(lower)) {
        return lower
      }
    } catch (e) {
      /* ignore */
    }
    return null
  }

  const loadUserMode = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved && VALID_MODES.includes(saved)) return saved
    } catch (e) {
      /* ignore */
    }
    return 'auto'
  }

  const saveUserMode = mode => {
    try {
      localStorage.setItem(STORAGE_KEY, mode)
    } catch (e) {
      /* ignore */
    }
  }

  const computeEffectiveConfig = () => {
    const now = new Date()
    const q = state.queryMode
    const mode = q && q !== 'auto' ? q : state.userMode

    if (mode === 'off') {
      return { enabled: false, season: getCalendarSeason(now), christmas: false, meteor: false, summerNight: false }
    }

    if (mode === 'auto' && !q && prefersReducedMotion()) {
      return { enabled: false, season: getCalendarSeason(now), christmas: false, meteor: false, summerNight: false }
    }

    if (mode === 'christmas') {
      return { enabled: true, season: 'winter', christmas: true, meteor: isMidnightMeteorWindow(now), summerNight: false }
    }

    if (mode === 'meteor') {
      const cal = getCalendarSeason(now)
      return {
        enabled: true,
        season: cal,
        christmas: isChristmasDate(now),
        meteor: true,
        summerNight: state.isDark || isNightHour(now)
      }
    }

    if (mode === 'spring' || mode === 'summer' || mode === 'autumn' || mode === 'winter') {
      return {
        enabled: true,
        season: mode,
        christmas: mode === 'winter' && isChristmasDate(now),
        meteor: isMidnightMeteorWindow(now),
        summerNight: mode === 'summer' && (state.isDark || isNightHour(now))
      }
    }

    // auto 模式（支持 BGM 软联动）
    const baseSeason = state.bgmSeason || getCalendarSeason(now)
    const christmas = baseSeason === 'winter' && isChristmasDate(now)
    const summerNight = baseSeason === 'summer' && (state.bgmNight || state.isDark || isNightHour(now))
    return {
      enabled: true,
      season: baseSeason,
      christmas,
      meteor: isMidnightMeteorWindow(now),
      summerNight
    }
  }

  /* ===== 离屏精灵贴图生成（零主循环路径开销） ===== */
  const makeSprite = (size, drawFn) => {
    const c = document.createElement('canvas')
    c.width = size
    c.height = size
    const g = c.getContext('2d')
    drawFn(g, size)
    return c
  }

  const bakeSakuraSprites = dark => {
    const palettes = dark
      ? [
          ['rgba(255, 210, 226, 0.86)', 'rgba(244, 154, 188, 0.68)', 'rgba(255, 232, 240, 0.35)'],
          ['rgba(255, 194, 214, 0.82)', 'rgba(235, 134, 174, 0.65)', 'rgba(255, 224, 236, 0.3)'],
          ['rgba(248, 224, 236, 0.84)', 'rgba(236, 165, 196, 0.62)', 'rgba(255, 240, 246, 0.35)']
        ]
      : [
          ['rgba(255, 216, 229, 0.88)', 'rgba(240, 152, 184, 0.78)', 'rgba(218, 124, 158, 0.42)'],
          ['rgba(255, 200, 218, 0.86)', 'rgba(232, 138, 172, 0.76)', 'rgba(208, 114, 148, 0.4)'],
          ['rgba(255, 232, 240, 0.9)', 'rgba(244, 174, 200, 0.74)', 'rgba(216, 136, 166, 0.38)']
        ]

    return palettes.map(([c1, c2, stroke]) =>
      makeSprite(48, (g, s) => {
        const cx = s / 2
        const cy = s / 2
        g.translate(cx, cy)
        g.beginPath()
        g.moveTo(0, -15)
        g.bezierCurveTo(10, -14, 14, -2, 8, 9)
        g.bezierCurveTo(5, 14, 2, 14, 0, 10)
        g.bezierCurveTo(-2, 14, -5, 14, -8, 9)
        g.bezierCurveTo(-14, -2, -10, -14, 0, -15)
        g.closePath()
        const grad = g.createLinearGradient(0, -15, 0, 14)
        grad.addColorStop(0, c1)
        grad.addColorStop(1, c2)
        g.fillStyle = grad
        g.fill()
        g.lineWidth = 0.9
        g.strokeStyle = stroke
        g.stroke()
      })
    )
  }

  const bakeSummerSprites = (dark, isNight) => {
    if (isNight) {
      const colors = dark
        ? [
            ['rgba(255, 250, 200, 0.95)', 'rgba(190, 245, 130, 0.52)', 'rgba(130, 230, 180, 0)'],
            ['rgba(235, 255, 220, 0.92)', 'rgba(130, 235, 200, 0.48)', 'rgba(90, 200, 220, 0)'],
            ['rgba(255, 235, 175, 0.92)', 'rgba(245, 198, 92, 0.48)', 'rgba(245, 180, 80, 0)']
          ]
        : [
            ['rgba(255, 248, 188, 0.95)', 'rgba(176, 224, 105, 0.5)', 'rgba(130, 210, 160, 0)'],
            ['rgba(230, 252, 215, 0.9)', 'rgba(115, 215, 185, 0.45)', 'rgba(90, 190, 200, 0)']
          ]
      return colors.map(([c0, c1, c2]) =>
        makeSprite(48, (g, s) => {
          const r = s / 2
          const grad = g.createRadialGradient(r, r, 0, r, r, r)
          grad.addColorStop(0, c0)
          grad.addColorStop(0.22, c1)
          grad.addColorStop(1, c2)
          g.fillStyle = grad
          g.beginPath()
          g.arc(r, r, r, 0, Math.PI * 2)
          g.fill()
        })
      )
    }

    // 白天微光浮尘 / 蒲公英绒毛
    return [
      makeSprite(36, (g, s) => {
        const r = s / 2
        const grad = g.createRadialGradient(r, r, 0, r, r, r)
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
        grad.addColorStop(0.32, 'rgba(205, 238, 255, 0.48)')
        grad.addColorStop(1, 'rgba(205, 238, 255, 0)')
        g.fillStyle = grad
        g.beginPath()
        g.arc(r, r, r, 0, Math.PI * 2)
        g.fill()
      }),
      makeSprite(44, (g, s) => {
        const r = s / 2
        g.translate(r, r)
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)'
        g.lineWidth = 0.9
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8
          g.beginPath()
          g.moveTo(0, 0)
          g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12)
          g.stroke()
        }
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, 6)
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
        g.fillStyle = grad
        g.beginPath()
        g.arc(0, 0, 6, 0, Math.PI * 2)
        g.fill()
      })
    ]
  }

  const bakeAutumnSprites = dark => {
    const ginkgoColors = dark
      ? [
          ['rgba(246, 206, 102, 0.84)', 'rgba(212, 152, 54, 0.72)'],
          ['rgba(238, 186, 86, 0.82)', 'rgba(196, 128, 46, 0.7)']
        ]
      : [
          ['rgba(245, 202, 84, 0.88)', 'rgba(218, 154, 42, 0.78)'],
          ['rgba(236, 182, 68, 0.86)', 'rgba(204, 134, 38, 0.76)']
        ]

    const ginkgoSprites = ginkgoColors.map(([c1, c2]) =>
      makeSprite(52, (g, s) => {
        g.translate(s / 2, s / 2 + 2)
        g.beginPath()
        g.moveTo(0, 13)
        g.lineTo(0, 6)
        g.bezierCurveTo(-11, 2, -16, -7, -11, -14)
        g.quadraticCurveTo(-5, -17, -1, -11)
        g.lineTo(0, -7)
        g.lineTo(1, -11)
        g.quadraticCurveTo(5, -17, 11, -14)
        g.bezierCurveTo(16, -7, 11, 2, 0, 6)
        g.closePath()
        const grad = g.createLinearGradient(0, -16, 0, 12)
        grad.addColorStop(0, c1)
        grad.addColorStop(1, c2)
        g.fillStyle = grad
        g.fill()
        g.strokeStyle = dark ? 'rgba(255, 224, 145, 0.32)' : 'rgba(176, 110, 24, 0.35)'
        g.lineWidth = 0.85
        g.stroke()
      })
    )

    const mapleSprite = makeSprite(56, (g, s) => {
      g.translate(s / 2, s / 2)
      const pts = [
        [0, -17], [3, -8], [13, -11], [9, -3], [16, 3], [6, 5],
        [7, 13], [1, 9], [0, 17], [-1, 9], [-7, 13], [-6, 5],
        [-16, 3], [-9, -3], [-13, -11], [-3, -8]
      ]
      g.beginPath()
      g.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
      g.closePath()
      const grad = g.createLinearGradient(0, -17, 0, 16)
      grad.addColorStop(0, dark ? 'rgba(236, 128, 86, 0.84)' : 'rgba(228, 108, 66, 0.86)')
      grad.addColorStop(1, dark ? 'rgba(196, 84, 52, 0.72)' : 'rgba(186, 72, 42, 0.76)')
      g.fillStyle = grad
      g.fill()
    })

    return [...ginkgoSprites, mapleSprite]
  }

  const bakeWinterSprites = dark => {
    const farDot = makeSprite(24, (g, s) => {
      const r = s / 2
      const grad = g.createRadialGradient(r, r, 0, r, r, r)
      if (dark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
        grad.addColorStop(0.45, 'rgba(224, 240, 255, 0.48)')
        grad.addColorStop(1, 'rgba(224, 240, 255, 0)')
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)')
        grad.addColorStop(0.45, 'rgba(165, 202, 238, 0.55)')
        grad.addColorStop(1, 'rgba(165, 202, 238, 0)')
      }
      g.fillStyle = grad
      g.beginPath()
      g.arc(r, r, r, 0, Math.PI * 2)
      g.fill()
    })

    const midFlake = makeSprite(36, (g, s) => {
      const r = s / 2
      const grad = g.createRadialGradient(r, r, 0, r, r, r)
      if (dark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)')
        grad.addColorStop(0.42, 'rgba(225, 240, 255, 0.56)')
        grad.addColorStop(1, 'rgba(225, 240, 255, 0)')
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)')
        grad.addColorStop(0.48, 'rgba(155, 190, 230, 0.58)')
        grad.addColorStop(0.76, 'rgba(145, 185, 228, 0.22)')
        grad.addColorStop(1, 'rgba(145, 185, 228, 0)')
      }
      g.fillStyle = grad
      g.beginPath()
      g.arc(r, r, r, 0, Math.PI * 2)
      g.fill()
    })

    const crystal = makeSprite(48, (g, s) => {
      const r = s / 2
      g.translate(r, r)
      g.strokeStyle = dark ? 'rgba(244, 250, 255, 0.88)' : 'rgba(168, 204, 240, 0.85)'
      g.lineWidth = 1.3
      g.lineCap = 'round'
      for (let i = 0; i < 6; i++) {
        g.save()
        g.rotate((Math.PI * i) / 3)
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(0, -15)
        g.moveTo(0, -8)
        g.lineTo(-4, -12)
        g.moveTo(0, -8)
        g.lineTo(4, -12)
        g.stroke()
        g.restore()
      }
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, 10)
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
      g.fillStyle = glow
      g.beginPath()
      g.arc(0, 0, 10, 0, Math.PI * 2)
      g.fill()
    })

    return [farDot, midFlake, crystal]
  }

  const rebakeSprites = () => {
    if (state.activeSeason === 'spring') {
      state.sprites = bakeSakuraSprites(state.isDark)
    } else if (state.activeSeason === 'summer') {
      state.sprites = bakeSummerSprites(state.isDark, state.effectiveSummerNight)
    } else if (state.activeSeason === 'autumn') {
      state.sprites = bakeAutumnSprites(state.isDark)
    } else {
      state.sprites = bakeWinterSprites(state.isDark)
    }
  }

  /* ===== 粒子生成与物理更新 ===== */
  const targetParticleCount = () => {
    const mobile = state.isMobile
    switch (state.activeSeason) {
      case 'spring':
        return mobile ? 12 : 24
      case 'summer':
        return state.effectiveSummerNight ? (mobile ? 12 : 24) : (mobile ? 10 : 22)
      case 'autumn':
        return mobile ? 9 : 18
      case 'winter':
      default:
        if (state.isChristmas) return mobile ? 24 : 48
        return mobile ? 16 : 34
    }
  }

  const createParticle = (randomY = true) => {
    const w = state.width || window.innerWidth
    const h = state.height || window.innerHeight
    const season = state.activeSeason

    if (season === 'summer') {
      const isFirefly = state.effectiveSummerNight
      const spriteIdx = Math.floor(Math.random() * state.sprites.length)
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : (isFirefly ? Math.random() * h : h + 16),
        vx: (Math.random() - 0.5) * (isFirefly ? 24 : 12),
        vy: isFirefly ? (Math.random() - 0.5) * 18 : -(10 + Math.random() * 14),
        size: isFirefly ? 12 + Math.random() * 14 : 10 + Math.random() * 12,
        alpha: isFirefly ? 0.35 + Math.random() * 0.55 : 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: isFirefly ? 1.2 + Math.random() * 1.4 : 0.8 + Math.random() * 0.9,
        wanderAngle: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.5,
        flipPhase: 0,
        flipSpeed: 0,
        depth: 0.6 + Math.random() * 0.6,
        spriteIdx
      }
    }

    if (season === 'spring') {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -24 - Math.random() * 60,
        vx: 14 + Math.random() * 20,
        vy: 28 + Math.random() * 26,
        size: 13 + Math.random() * 11,
        alpha: 0.55 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 1.1 + Math.random() * 1.0,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.2,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: 1.4 + Math.random() * 1.6,
        depth: 0.7 + Math.random() * 0.5,
        spriteIdx: Math.floor(Math.random() * state.sprites.length)
      }
    }

    if (season === 'autumn') {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -28 - Math.random() * 60,
        vx: (Math.random() - 0.35) * 16,
        vy: 24 + Math.random() * 22,
        size: 16 + Math.random() * 12,
        alpha: 0.58 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 1.0 + Math.random() * 0.9,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.9,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: 0.9 + Math.random() * 1.0,
        depth: 0.75 + Math.random() * 0.5,
        spriteIdx: Math.floor(Math.random() * state.sprites.length)
      }
    }

    // winter: 3 层景深雪粒（远微尘 / 中柔雪 / 偶现六角晶）
    const roll = Math.random()
    let depthLayer = 1
    let spriteIdx = 1
    if (roll < 0.48) {
      depthLayer = 0
      spriteIdx = 0
    } else if (roll > 0.88) {
      depthLayer = 2
      spriteIdx = 2
    }

    const sizeByLayer = [8 + Math.random() * 5, 13 + Math.random() * 7, 18 + Math.random() * 8]
    const speedByLayer = [22 + Math.random() * 14, 34 + Math.random() * 18, 46 + Math.random() * 22]
    const alphaByLayer = [0.42 + Math.random() * 0.25, 0.56 + Math.random() * 0.3, 0.65 + Math.random() * 0.28]

    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -24 - Math.random() * 80,
      vx: -8 + Math.random() * 18,
      vy: speedByLayer[depthLayer],
      size: sizeByLayer[depthLayer],
      alpha: alphaByLayer[depthLayer],
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.8 + Math.random() * 1.0,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: depthLayer === 2 ? (Math.random() - 0.5) * 0.7 : 0,
      flipPhase: 0,
      flipSpeed: 0,
      depth: 0.65 + depthLayer * 0.3,
      spriteIdx
    }
  }

  const rebuildParticles = () => {
    const count = targetParticleCount()
    state.particles = []
    for (let i = 0; i < count; i++) {
      state.particles.push(createParticle(true))
    }
  }

  /* ===== 克制型午夜流星叠层 ===== */
  const spawnMeteor = () => {
    const w = state.width
    const fromRight = Math.random() > 0.3
    const startX = fromRight ? w * (0.45 + Math.random() * 0.55) : Math.random() * w * 0.7
    const startY = -40 - Math.random() * 60
    const speed = 780 + Math.random() * 520
    const angle = (Math.PI / 180) * (132 + Math.random() * 14)

    state.meteors.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: 110 + Math.random() * 130,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.45,
      width: 1.2 + Math.random() * 1.3,
      hue: 205 + Math.random() * 35
    })
  }

  const addMeteorSpark = (x, y, hue) => {
    const count = 4 + Math.floor(Math.random() * 4)
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 28 + Math.random() * 65
      state.sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.25,
        size: 0.9 + Math.random() * 1.4,
        hue
      })
    }
  }

  const stepAndDrawMeteors = (ctx, dt) => {
    if (state.isMeteorActive) {
      state.meteorTimer -= dt
      if (state.meteorTimer <= 0 && state.meteors.length < 2) {
        spawnMeteor()
        state.meteorTimer = 1.6 + Math.random() * 2.6
      }
    }

    for (let i = state.meteors.length - 1; i >= 0; i--) {
      const m = state.meteors[i]
      m.x += m.vx * dt
      m.y += m.vy * dt
      m.life += dt

      const progress = m.life / m.maxLife
      const fade = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8)
      const norm = Math.hypot(m.vx, m.vy) || 1
      const tx = m.x - (m.vx / norm) * m.len
      const ty = m.y - (m.vy / norm) * m.len

      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty)
      grad.addColorStop(0, `hsla(${m.hue}, 95%, 88%, ${0.82 * fade})`)
      grad.addColorStop(0.25, `hsla(${m.hue}, 95%, 76%, ${0.42 * fade})`)
      grad.addColorStop(1, `hsla(${m.hue}, 95%, 65%, 0)`)

      ctx.save()
      ctx.lineCap = 'round'
      ctx.strokeStyle = grad
      ctx.lineWidth = m.width
      ctx.beginPath()
      ctx.moveTo(m.x, m.y)
      ctx.lineTo(tx, ty)
      ctx.stroke()

      ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * fade})`
      ctx.beginPath()
      ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      if (m.life >= m.maxLife || m.x < -250 || m.y > state.height + 160) {
        if (Math.random() > 0.45) addMeteorSpark(m.x, m.y, m.hue)
        state.meteors.splice(i, 1)
      }
    }

    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i]
      s.life += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= 0.96
      s.vy = s.vy * 0.96 + 18 * dt

      const alpha = Math.max(0, 1 - s.life / s.maxLife) * 0.7
      ctx.fillStyle = `hsla(${s.hue}, 95%, 80%, ${alpha})`
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
      ctx.fill()

      if (s.life >= s.maxLife) state.sparks.splice(i, 1)
    }
  }

  /* ===== 主渲染循环 ===== */
  const renderFrame = now => {
    const ctx = state.ctx
    if (!ctx) return

    const dt = Math.min(Math.max((now - state.lastTime) / 1000, 0.001), 0.04)
    state.lastTime = now

    const w = state.width
    const h = state.height
    ctx.clearRect(0, 0, w, h)

    const season = state.activeSeason
    const isSummerNight = season === 'summer' && state.effectiveSummerNight
    const scrollBoost = state.scrollImpulse
    state.scrollImpulse *= 0.88
    if (Math.abs(state.scrollImpulse) < 0.05) state.scrollImpulse = 0

    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i]
      p.phase += p.phaseSpeed * dt
      p.rot += p.rotSpeed * dt
      if (p.flipSpeed) p.flipPhase += p.flipSpeed * dt

      let swayX = 0
      if (season === 'spring') {
        swayX = Math.sin(p.phase) * 20
      } else if (season === 'autumn') {
        swayX = Math.sin(p.phase) * 28
      } else if (season === 'winter') {
        swayX = Math.sin(p.phase) * 11
      } else if (season === 'summer') {
        if (isSummerNight) {
          p.wanderAngle += (Math.random() - 0.5) * 2.4 * dt
          p.vx += (Math.cos(p.wanderAngle) * 18 - p.vx) * 1.6 * dt
          p.vy += (Math.sin(p.wanderAngle) * 14 - p.vy) * 1.6 * dt
        } else {
          swayX = Math.sin(p.phase) * 9
        }
      }

      // 极轻量的袖风鼠标交互（仅在桌面端且非触摸设备上生效）
      let breezeX = 0
      let breezeY = 0
      if (state.pointerActive) {
        const dx = p.x - state.pointerX
        const dy = p.y - state.pointerY
        const distSq = dx * dx + dy * dy
        const radius = 110
        if (distSq > 9 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq)
          const factor = (1 - dist / radius) * (isSummerNight ? -18 : 34) * p.depth
          breezeX = (dx / dist) * factor
          breezeY = (dy / dist) * factor
        }
      }

      p.x += (p.vx + swayX + breezeX) * dt
      p.y += (p.vy + breezeY - scrollBoost * 22 * p.depth) * dt

      // 边界环绕
      const pad = 32
      if (season === 'summer') {
        if (p.x < -pad) p.x = w + pad
        if (p.x > w + pad) p.x = -pad
        if (isSummerNight) {
          if (p.y < -pad) p.y = h + pad
          if (p.y > h + pad) p.y = -pad
        } else if (p.y < -pad) {
          p.y = h + pad
          p.x = Math.random() * w
        } else if (p.y > h + pad * 2) {
          p.y = h + pad
        }
      } else {
        if (p.x > w + pad) p.x = -pad
        if (p.x < -pad) p.x = w + pad
        if (p.y > h + pad) {
          p.y = -pad
          p.x = Math.random() * w
        } else if (p.y < -pad * 2) {
          p.y = h + pad
        }
      }

      const sprite = state.sprites[p.spriteIdx] || state.sprites[0]
      if (!sprite) continue

      let alpha = p.alpha
      if (isSummerNight) {
        alpha *= 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.phase))
      }

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(p.x, p.y)
      if (p.rot) ctx.rotate(p.rot)
      if (p.flipSpeed) {
        const scaleX = 0.35 + 0.65 * Math.abs(Math.cos(p.flipPhase))
        ctx.scale(scaleX, 1)
      }
      ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size)
      ctx.restore()
    }

    if (state.isMeteorActive || state.meteors.length > 0 || state.sparks.length > 0) {
      stepAndDrawMeteors(ctx, dt)
    }

    state.rafId = requestAnimationFrame(renderFrame)
  }

  /* ===== 画布生命周期与环境控制 ===== */
  const resizeCanvas = () => {
    if (!state.canvas || !state.ctx) return
    const prevMobile = state.isMobile
    state.isMobile = window.innerWidth <= 768
    state.dpr = Math.min(window.devicePixelRatio || 1, 2)
    state.width = window.innerWidth
    state.height = window.innerHeight
    state.canvas.width = Math.floor(state.width * state.dpr)
    state.canvas.height = Math.floor(state.height * state.dpr)
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0)
    if (prevMobile !== state.isMobile && state.particles.length > 0) {
      rebuildParticles()
    }
  }

  const ensureCanvas = () => {
    if (state.canvas && document.body.contains(state.canvas)) return state.canvas
    const canvas = document.createElement('canvas')
    canvas.id = 'seasonal-particles'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.appendChild(canvas)
    state.canvas = canvas
    state.ctx = canvas.getContext('2d')
    resizeCanvas()
    return canvas
  }

  const startLoop = () => {
    if (state.rafId) return
    ensureCanvas()
    state.canvas.classList.remove('is-hidden')
    requestAnimationFrame(() => {
      if (state.canvas && state.rafId) state.canvas.classList.add('is-visible')
    })
    state.lastTime = performance.now()
    state.rafId = requestAnimationFrame(renderFrame)
  }

  const stopLoop = () => {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId)
      state.rafId = 0
    }
    if (state.canvas) {
      state.canvas.classList.remove('is-visible')
      state.canvas.classList.add('is-hidden')
    }
  }

  const syncChristmasHat = shouldAttach => {
    const avatarBox = document.querySelector('.card-widget.card-info .avatar-img')
    if (!avatarBox) return
    const existing = avatarBox.querySelector('.christmas-hat')
    if (!shouldAttach) {
      if (existing) existing.remove()
      avatarBox.classList.remove('has-christmas-hat')
      return
    }
    avatarBox.classList.add('has-christmas-hat')
    if (existing) return
    const hat = document.createElement('img')
    hat.className = 'christmas-hat'
    hat.src = '/img/christmas-hat.png'
    hat.alt = ''
    hat.decoding = 'async'
    avatarBox.appendChild(hat)
  }

  const canRunNow = () => {
    if (isExcludedRoute()) return false
    if (document.hidden) return false
    if (document.body.classList.contains('read-mode')) return false
    if (document.documentElement.classList.contains('wy-splash-on')) return false
    return true
  }

  const syncAll = () => {
    state.isDark = isDarkTheme()
    const cfg = computeEffectiveConfig()
    state.isChristmas = cfg.christmas
    state.isMeteorActive = cfg.meteor

    syncChristmasHat(cfg.enabled && cfg.christmas && !isExcludedRoute())
    updateRightsideButtonUI(cfg)

    if (!cfg.enabled || !canRunNow()) {
      stopLoop()
      return
    }

    const needRebake =
      state.activeSeason !== cfg.season ||
      state.effectiveSummerNight !== cfg.summerNight ||
      state.sprites.length === 0

    const seasonChanged = state.activeSeason !== cfg.season || state.effectiveSummerNight !== cfg.summerNight
    state.activeSeason = cfg.season
    state.effectiveSummerNight = cfg.summerNight

    if (needRebake) rebakeSprites()
    if (seasonChanged || state.particles.length === 0 || state.particles.length !== targetParticleCount()) {
      rebuildParticles()
    }

    startLoop()
  }

  /* ===== 右下角按钮与轻提示 ===== */
  const showToast = text => {
    let toast = document.getElementById('seasonal-toast')
    if (!toast) {
      toast = document.createElement('div')
      toast.id = 'seasonal-toast'
      toast.setAttribute('aria-live', 'polite')
      document.body.appendChild(toast)
    }
    toast.textContent = text
    toast.classList.add('is-shown')
    clearTimeout(state.toastTimer)
    state.toastTimer = setTimeout(() => {
      toast.classList.remove('is-shown')
    }, 1600)
  }

  const getButtonIconAndTitle = cfg => {
    const mode = state.userMode
    if (mode === 'off') {
      return { icon: 'fas fa-eye-slash', title: '四季特效：已关闭（点击切换）', off: true }
    }
    if (mode === 'auto') {
      const label = SEASON_LABELS[cfg.season] || '自动'
      return { icon: 'fas fa-magic', title: `四季特效：自动（${label}）`, off: false }
    }
    const map = {
      spring: { icon: 'fas fa-seedling', title: '四季特效：春樱' },
      summer: { icon: 'fas fa-sun', title: '四季特效：夏萤' },
      autumn: { icon: 'fas fa-leaf', title: '四季特效：秋叶' },
      winter: { icon: 'fas fa-snowflake', title: '四季特效：冬雪' }
    }
    return { ...(map[mode] || { icon: 'fas fa-magic', title: '四季特效' }), off: false }
  }

  const updateRightsideButtonUI = cfg => {
    const btn = document.getElementById('seasonal-effect-btn')
    if (!btn) return
    const info = getButtonIconAndTitle(cfg || computeEffectiveConfig())
    btn.title = info.title
    btn.setAttribute('aria-label', info.title)
    btn.classList.toggle('is-off', !!info.off)
    const iconEl = btn.querySelector('i')
    if (iconEl) iconEl.className = info.icon
  }

  const ensureRightsideButton = () => {
    if (isExcludedRoute()) return
    const container = document.getElementById('rightside-config-hide')
    if (!container) return
    let btn = document.getElementById('seasonal-effect-btn')
    if (!btn) {
      btn = document.createElement('button')
      btn.id = 'seasonal-effect-btn'
      btn.type = 'button'
      const icon = document.createElement('i')
      btn.appendChild(icon)
      btn.addEventListener('click', () => {
        if (state.queryMode) state.queryMode = null
        const idx = VALID_MODES.indexOf(state.userMode)
        const nextMode = VALID_MODES[(idx + 1) % VALID_MODES.length]
        state.userMode = nextMode
        saveUserMode(nextMode)
        syncAll()
        const cfg = computeEffectiveConfig()
        const toastMsg =
          nextMode === 'auto'
            ? `四季特效：自动（${SEASON_LABELS[cfg.season]}）`
            : nextMode === 'off'
              ? '四季特效：已关闭'
              : `四季特效：${SEASON_LABELS[nextMode]}`
        showToast(toastMsg)
      })
      const darkBtn = document.getElementById('darkmode')
      if (darkBtn && darkBtn.parentNode === container) {
        container.insertBefore(btn, darkBtn)
      } else {
        container.appendChild(btn)
      }
    }
    updateRightsideButtonUI()
  }

  /* ===== BGM 软联动（与 /bgm/player.js 共存） ===== */
  const attachBgmSync = () => {
    if (state.bgmAttached) return
    const ap = window.__blogAPlayer
    if (!ap || typeof ap.on !== 'function') return
    state.bgmAttached = true

    const applyTrackMood = () => {
      if (!ap.audio || ap.audio.paused) {
        if (state.bgmSeason !== null || state.bgmNight) {
          state.bgmSeason = null
          state.bgmNight = false
          syncAll()
        }
        return
      }
      const list = ap.list && ap.list.audios
      const idx = ap.list ? ap.list.index : 0
      const current = list && list[idx]
      const title = (current && current.name) || ''

      let nextSeason = null
      let nextNight = false
      if (title.includes('さくら')) {
        nextSeason = 'spring'
      } else if (title.includes('永遠の零時') || title.includes('夜猫の時間')) {
        nextSeason = 'summer'
        nextNight = true
      }

      if (state.bgmSeason !== nextSeason || state.bgmNight !== nextNight) {
        state.bgmSeason = nextSeason
        state.bgmNight = nextNight
        syncAll()
      }
    }

    ap.on('play', applyTrackMood)
    ap.on('pause', applyTrackMood)
    ap.on('ended', applyTrackMood)
    ap.on('listswitch', () => setTimeout(applyTrackMood, 40))
    applyTrackMood()
  }

  const pollBgmPlayer = () => {
    let tries = 0
    const timer = setInterval(() => {
      attachBgmSync()
      tries += 1
      if (state.bgmAttached || tries >= 25) clearInterval(timer)
    }, 200)
  }

  /* ===== 监听与初始化 ===== */
  const bindGlobalObservers = () => {
    if (!state.themeObserver) {
      state.themeObserver = new MutationObserver(() => {
        const nowDark = isDarkTheme()
        if (nowDark !== state.isDark) {
          state.isDark = nowDark
          rebakeSprites()
          syncAll()
        }
      })
      state.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme']
      })
    }

    if (!state.splashObserver) {
      // 从文章经 PJAX 返回首页，也可能首次触发开场。
      state.splashObserver = new MutationObserver(syncAll)
      state.splashObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      })
    }

    if (!state.readObserver) {
      state.readObserver = new MutationObserver(() => syncAll())
      state.readObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
      })
    }
  }

  const bindInteractions = () => {
    document.addEventListener('visibilitychange', () => syncAll())
    window.addEventListener('pagehide', stopLoop)
    window.addEventListener('pageshow', syncAll)
    if (window.matchMedia) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
      if (reduced.addEventListener) reduced.addEventListener('change', syncAll)
    }

    window.addEventListener('resize', () => {
      clearTimeout(state.resizeTimer)
      state.resizeTimer = setTimeout(resizeCanvas, 150)
    }, { passive: true })

    window.addEventListener('scroll', () => {
      const y = window.scrollY || 0
      const delta = Math.max(-40, Math.min(40, y - state.lastScrollY))
      state.lastScrollY = y
      state.scrollImpulse = Math.max(-3.5, Math.min(3.5, state.scrollImpulse + delta * 0.06))
    }, { passive: true })

    if (!isTouchOnly()) {
      window.addEventListener('mousemove', ev => {
        state.pointerX = ev.clientX
        state.pointerY = ev.clientY
        state.pointerActive = true
      }, { passive: true })

      document.addEventListener('mouseleave', () => {
        state.pointerActive = false
      }, { passive: true })
    }
  }

  const onPageReady = () => {
    state.queryMode = parseQueryMode()
    ensureRightsideButton()
    bindGlobalObservers()
    syncAll()
  }

  const init = () => {
    state.userMode = loadUserMode()
    state.queryMode = parseQueryMode()
    bindInteractions()
    onPageReady()
    pollBgmPlayer()

    // 定期同步昼夜与午夜流星窗（每 30 秒检查一次）
    setInterval(syncAll, 30000)

    if (window.btf && typeof window.btf.addGlobalFn === 'function') {
      window.btf.addGlobalFn('pjaxComplete', onPageReady, 'seasonalParticles')
    } else {
      window.addEventListener('pjax:complete', onPageReady)
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true })
  } else {
    init()
  }
})()
