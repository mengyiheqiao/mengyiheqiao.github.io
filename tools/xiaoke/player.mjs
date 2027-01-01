import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { VRMLoaderPlugin, VRMSpringBoneCollider, VRMSpringBoneColliderShapeCapsule } from '@pixiv/three-vrm'
import { actor, Direction, finishPortrait, windField } from 'portrait/perform.mjs'
import { contactVolumes } from 'portrait/presence.mjs'
import { Response as Quiet } from 'portrait/tracking.mjs'
import { wardrobe } from './wardrobe.mjs'
import { keepsakes, throwHand } from './props.mjs'

const faces = { playful: '调皮', peek: '偷看', sigh: '无奈', fond: '宠溺', focus: '认真', surprise: '惊喜' }

async function loadModel(loader, name) {
  const response = await fetch('/xiaoke/' + name + '.bin')
  if (!response.ok) throw Error(name + ' HTTP ' + response.status)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return loader.parseAsync(await new Response(stream).arrayBuffer(), '')
}

export async function createPortrait(canvas, { room, music, say, respond, continueTalk } = {}) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw Error('当前浏览器未开启 WebGL 2')
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const loader = new GLTFLoader()
  loader.register(parser => new VRMLoaderPlugin(parser))
  const file = await loadModel(loader, 'portrait')
  const model = file.userData.vrm
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-.365, .365, .46, -.46, .03, 10)
  const angle = T.MathUtils.degToRad(17)
  camera.position.set(4 * Math.sin(angle), 1.238, 4 * Math.cos(angle))
  camera.lookAt(0, 1.238, 0)
  const sunlight = new T.DirectionalLight(0xffe8ce, 1.37)
  sunlight.position.set(-3.4, 2.8, 2.6)
  const rim = new T.DirectionalLight(0xffefdb, .72)
  rim.position.set(-3, 2, -2.3)
  scene.add(model.scene, new T.HemisphereLight(0xe2f6ff, 0xdfcec4, 1.45), sunlight, rim)
  model.scene.traverse(part => { if (part.isMesh) part.frustumCulled = false })
  for (const key of ['happy_eye', 'surprised_eye', 'relaxed_eye', 'angry_eye', 'blink_smile']) {
    const expression = model.expressionManager.getExpression(key)
    expression.overrideBlink = 'none'
    expression.overrideLookAt = 'none'
  }
  finishPortrait(T, model, scene)
  const volumes = contactVolumes(T, { VRMSpringBoneCollider, VRMSpringBoneColliderShapeCapsule }, model)
  const pose = actor(T, model)
  // actor 最后添加的凳子和桌子，在房间里由窗台代替。
  if (room) model.scene.remove(...model.scene.children.slice(-2))
  const props = keepsakes(scene, model, camera)
  // 在原有表情上叠加鼓腮，给按压回弹保留独立的顶点位移。
  const cheeks = []
  model.scene.traverse(mesh => {
    if (mesh.morphTargetDictionary?.CitrusCorner === undefined) return
    const position = mesh.geometry.attributes.position
    const puff = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) + .00116
      const dx = (Math.abs(x) - .042) / .033
      const dy = (position.getY(i) - 1.447) / .028
      const front = T.MathUtils.smoothstep(position.getZ(i), .015, .068)
      const weight = front * T.MathUtils.smoothstep(1 - dx * dx - dy * dy, 0, 1)
      puff.setXYZ(i, Math.sign(x) * .0065 * weight, 0, .004 * weight)
    }
    puff.name = 'Puff'
    mesh.morphTargetDictionary.Puff = mesh.morphTargetInfluences.length
    mesh.geometry.morphAttributes.position.push(puff)
    mesh.morphTargetInfluences.push(0)
    cheeks.push(mesh)
  })
  const outfits = wardrobe(T, file, volumes)
  const clothesLoader = new GLTFLoader()
  const wind = windField(model)
  const director = new Direction()
  const quiet = new Quiet()
  const life = director.life
  director.reset(0)
  if (room) {
    director.seat = 1
    director.seated = true
  }
  life.next = life.range(2.8, 4.6)
  life.reachAt = life.next
  const aim = new T.Vector2()
  const eyes = new T.Vector2()
  let time = 0
  let reading = Boolean(room)
  let bookAt = room ? life.range(2.2, 3.6) : life.range(16, 26)
  let noticeAt = Infinity
  let nextNotice = 0
  let attention = 0
  let response = 0
  let last = 0
  let frame = 0
  let shown = false
  let margin = false
  let restAt = Infinity
  let press = null
  let leftAt = Date.now()
  let hiddenAt = 0
  let readRequested = false
  let introEnd = 2.2
  const picker = new T.Raycaster()
  const journal = model.scene.getObjectByName('橘光 · 随身读本')
  let sweep = null
  let circle = null
  let dizzyAt = -Infinity
  let activity = null
  let dailyAt = 32
  let daily = 0
  let raining = false
  let winter = false
  let pull = 0
  let sway = 0
  let napAt = Infinity
  let waveAfter = 0
  let lastWave = -Infinity
  let raisedHand = false
  let petting = 0
  let pokes = 0
  let pokedAt = -Infinity
  let sulk
  let spokenAt = -Infinity
  let mood = ''
  const pokePoint = new T.Vector2()
  let recoil = 1
  let pout = 0
  let dodge = 0
  let laughAt = Infinity
  let gaze = null
  const leftEye = model.humanoid.getRawBoneNode('leftEye')
  const rightEye = model.humanoid.getRawBoneNode('rightEye')
  const eyePoint = new T.Vector3()
  const eyeCenter = new T.Vector3()
  let highFiveAt = -Infinity
  const sparks = new T.Group()
  sparks.quaternion.copy(camera.quaternion)
  scene.add(sparks)
  const star = new T.Shape()
  star.moveTo(0, 1)
  for (let i = 1; i <= 8; i++) {
    const radius = i % 2 ? .32 : 1
    star.lineTo(radius * Math.sin(i * Math.PI / 4), radius * Math.cos(i * Math.PI / 4))
  }
  const sparkle = new T.ShapeGeometry(star)
  const gold = new T.MeshBasicMaterial({ color: 0xffdf8b, transparent: true, depthWrite: false })
  for (let i = 0; i < 6; i++) sparks.add(new T.Mesh(sparkle, gold))

  function pick(x, y) {
    const meshes = []
    model.scene.traverseVisible(part => {
      if (!part.isSkinnedMesh) return
      // 换装或坐下后，导入模型的初始包围球不再覆盖当前位置。
      if (!part.boundingSphere || part.boundingSphere.radius < 3) part.boundingSphere = new T.Sphere(new T.Vector3(), 3)
      meshes.push(part)
    })
    picker.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, camera)
    const hit = picker.intersectObjects(meshes, false)[0]
    if (journal.visible) {
      const book = picker.intersectObject(journal, true)[0]
      if (book && (!hit || book.distance < hit.distance)) return { zone: 'book' }
    }
    if (!hit) return null
    const soft = model.contact19.resolveHit(hit)
    if (soft) return soft
    const name = hit.object.name + ' ' + hit.object.parent.name
    if (/^C(00|43|47)/.test(name)) return { zone: 'crown' }
    if (/^C\d\d/.test(name)) return { zone: 'locks' }
    return { zone: /面部|H1[34]|颌下|H08/.test(name) ? 'head' : 'body' }
  }

  function release(cancel = false) {
    if (!press) return
    const touch = press
    press = null
    if (touch.zone === 'book') return !cancel && !touch.dragged ? 'book' : null
    model.contact19.release(cancel)
    if (cancel) return
    if (touch.zone === 'palm' && touch.dragged) {
      respond('hand')
      director.cue('害羞', time)
      return
    }
    if (touch.highFive && !touch.dragged && time - touch.at < .7) {
      highFiveAt = time
      picker.ray.at(1, sparks.position)
      respond('five')
      director.conduct({ body: '轻笑', face: '眨眼' }, time)
      return
    }
    // 轻触后脸会偏开，允许在原位置继续点，拖过头发则仍按抚摸处理。
    const repeat = pokes && Math.hypot(touch.x - pokePoint.x, touch.y - pokePoint.y) < .042
    if (!touch.dragged && (touch.zone === 'cheek' || touch.zone === 'body' || repeat)) {
      if (pokes === 3) return
      if (pokes === 1 && time - pokedAt > .9 && continueTalk()) {
        pokes = 0
        return
      }
      pokes++
      pokedAt = time
      if (touch.zone === 'cheek' || touch.zone === 'body') {
        pokePoint.set(touch.x, touch.y)
        recoil = -touch.dir
      }
      laughAt = Infinity
      if (pokes === 1 && touch.zone === 'body') {
        respond(journal.visible ? 'book' : 'tap')
        life.respond(time, 'body', touch.dir)
        return
      }
      respond(['', 'poke', 'pout', 'cross'][pokes])
      if (pokes < 3) return life.pause(time, 4, true)
      sulk = {
        peekAt: time + life.range(2.1, 2.5),
        watchAt: Infinity,
        caughtAt: Infinity,
        calmAt: time + life.range(6.9, 7.5)
      }
      if (activity) activity.end = Math.min(activity.end, time + .36)
      if (reading && journal.visible) bookAt = sulk.calmAt + 1
      director.cue('抱臂', time, false, 1, 1.18)
      director.autoAfter = Math.max(director.autoAfter, sulk.calmAt + 1)
      return
    }
    if (touch.zone === 'crown' && touch.travel >= .12) {
      if (activity && ['tea', 'cookie', 'phone'].includes(activity.name)) {
        activity.end = Math.min(activity.end, time + .36)
      }
      if (touch.travel > .65 && touch.travel > time - touch.at) {
        return respond('muss')
      }
      const makingUp = pokes >= 2
      pokes = 0
      laughAt = makingUp ? time + 1.1 : Infinity
      if (makingUp) director.cue('偷看', time)
      return respond(makingUp ? 'forgive' : 'pet')
    }
    if (pokes === 3 || laughAt !== Infinity) return
    if (touch.zone === 'locks' || touch.zone === 'crown') respond('locks')
    if (touch.zone === 'head') respond('tap')
    if (time >= director.busyUntil && !life.reaching && !life.rhythm.anchor) {
      life.respond(time, touch.zone === 'crown' ? 'locks' : touch.zone, touch.dir)
    }
  }

  function notice(away) {
    noticeAt = Infinity
    attention = time + 1.8
    nextNotice = time + 9
    if (life.settled) life.pause(time, 4, true)
    if (life.reaching || life.rhythm.anchor || director.seat !== Number(director.seated)) return
    if (!life.moving && !director.clips.length) life.respond(time, 'hover', Math.sign(aim.x) || 1, away)
  }

  function tease(x, y) {
    const now = performance.now()
    const angle = Math.atan2(y - .39, x - .5)
    if (!circle || now - circle.start > 2100 || Math.hypot(x - .5, y - .39) < .09) {
      circle = { angle, start: now, total: 0 }
      return
    }
    const step = angle - circle.angle
    circle.total += Math.atan2(Math.sin(step), Math.cos(step))
    circle.angle = angle
    if (Math.abs(circle.total) < 5.8 || time < waveAfter) return
    dizzyAt = time
    waveAfter = time + 4
    nextNotice = waveAfter
    gaze = null
    noticeAt = Infinity
    director.cue('摇头', time)
    say('等一下……你怎么转成两个了？')
  }

  function wave(x, y) {
    if (time < waveAfter || time - lastWave < 45 || y > .55 || pokes || laughAt !== Infinity) {
      sweep = null
      return
    }
    const now = performance.now()
    if (!sweep || now - sweep.start > 1600 || Math.abs(y - sweep.y) > .14) {
      sweep = { start: now, x, y, direction: 0, passes: 0 }
      return
    }
    const dx = x - sweep.x
    if (Math.sign(dx) === sweep.direction) {
      sweep.x = x
      return
    }
    if (Math.abs(dx) < .28) return
    sweep.x = x
    sweep.direction = Math.sign(dx)
    sweep.passes++
    if (sweep.passes < 4) return
    sweep = null
    lastWave = time
    waveAfter = time + 5
    pokes = 0
    gaze = null
    noticeAt = Infinity
    attention = time + 3
    nextNotice = waveAfter
    director.conduct({ body: '挥手', face: '微笑', hold: 1.35 }, time)
  }

  function begin(name, choice, reveal) {
    if (activity?.reveal) return
    director.cue('自然', time)
    gaze = null
    pokes = 0
    laughAt = noticeAt = Infinity
    introEnd = Math.min(introEnd, time + .25)
    const end = time + (choice ? 4.1 : 5.6)
    activity = { name, choice, reveal, start: time, end }
    director.autoAfter = life.next = nextNotice = end + 1
    dailyAt = end + life.range(54, 96)
  }

  function draw(delta) {
    const firstFrame = time === 0
    time += delta
    const elapsed = time - pokedAt
    if (pokes < 3 && elapsed > 3) pokes = 0
    if (pokes === 3 && time >= sulk.watchAt) {
      sulk.caughtAt = time
      sulk.watchAt = Infinity
      sulk.calmAt += .8
    }
    if (pokes === 3 && !press && time >= sulk.calmAt) {
      pokes = 0
      const caught = sulk.caughtAt !== Infinity
      director.remember(caught ? '害羞' : '微笑', time, .52, .9)
      respond(caught ? 'caught' : 'calmed')
    }
    if (time >= laughAt) {
      laughAt = Infinity
      director.cue('轻笑', time)
    }
    if (gaze && time >= gaze.at) {
      const shy = gaze.met
      if (shy) respond('gaze')
      director.cue(shy ? '害羞' : '认真注视', time)
      attention = time + 2
      gaze.met = true
      gaze.at = shy ? Infinity : time + 1.85
    }
    const previous = life.event
    if (activity && time >= activity.end) activity = null
    const free = !pokes && !activity && !previous && !life.rhythm.anchor && !life.after && !director.clips.length && !press &&
      time > Math.max(director.autoAfter, director.lastSignal + 5.1)
    if (free) director.seated = reading
    if (free && director.seat === Number(reading) && (readRequested || time >= bookAt)) {
      life.audition(time, '翻读随身书')
      readRequested = false
    }
    if (free && !margin && !life.event && time >= dailyAt) {
      const items = ['cookie', 'phone']
      if (winter) items.unshift('tea')
      if (raining) items.unshift('rain')
      begin(items[daily++ % items.length])
    }
    if (time >= noticeAt) notice((Date.now() - leftAt) / 1000)
    const late = life.rhythm.hour >= 22 || life.rhythm.hour < 6
    const settled = time > 90
    life.mode = late || margin || (reading && settled) ? 'still' : 'easy'
    const action = director.step(time, delta, quiet)
    const age = activity ? time - activity.start : 0
    const amount = activity ? T.MathUtils.smoothstep(age, .22, .86) *
      T.MathUtils.smoothstep(activity.end - time, 0, .64) : 0
    if (activity?.choice) {
      action.wave = amount * (1 - .16 * Math.sin(age * 9) ** 2 * (1 - T.MathUtils.smoothstep(age, 1, 1.36)))
      if (activity.reveal && age >= 1.4) {
        activity.reveal(activity.choice)
        activity.reveal = null
      }
      action.smile += .52 * amount
    }
    if (activity && !activity.choice) {
      action.palm = amount
      action.nod += .72 * amount
      action.glance += .32 * amount
      action.tilt += .44 * amount * Math.sin(age * 1.5)
      action.smile += .48 * amount
      if (activity.name === 'watch' || activity.name === 'phone') action.study = amount
      if (activity.name === 'snow' || activity.name === 'badge') action.surprise += .58 * amount
      if (activity.name === 'letter' || activity.name === 'bill') action.serious += .45 * amount
      if (activity.name === 'shell') action.tilt += .64 * amount
      if (activity.name === 'cookie' || activity.name === 'tea') action.blink = Math.max(action.blink, amount * .85)
    }
    raisedHand = !activity && action.wave > .72 && time - highFiveAt > 1
    const flash = (time - highFiveAt) / .62
    sparks.visible = flash < 1
    if (sparks.visible) {
      const spread = .035 + .085 * (1 - (1 - flash) ** 3)
      gold.opacity = 1 - flash * flash
      sparks.children.forEach((spark, i) => {
        const angle = i * Math.PI / 3 + .35 * flash
        spark.position.set(spread * Math.cos(angle), spread * Math.sin(angle), 0)
        spark.scale.setScalar((i % 2 ? .012 : .021) * (1 - flash))
      })
    }
    if (life.event && life.event !== previous && !life.event.social) {
      const book = life.event.key === 'book'
      if (book) {
        napAt = late ? time + life.event.d * .53 : Infinity
        if (reading) life.event.d *= settled ? 1.55 : 1.28
        bookAt = time + (reading ? life.range(82, 138) : life.range(145, 220)) * life.profile.space
      }
      const end = time + life.event.d
      const next = end + life.range(7, 16) * life.profile.space
      life.next = book ? next : Math.min(life.next, next)
      if (life.reaching) life.reachAt = end + life.range(12, 25) * life.profile.reach
    }
    if (time > attention && noticeAt === Infinity) aim.set(0, 0)
    eyes.lerp(aim, 1 - Math.exp(-delta * 7))
    response = T.MathUtils.damp(response, time < attention ? 1 : 0, 5, delta)
    const focus = action.inspect || 0
    action.pointerX = 4.4 * eyes.x * (1 - focus)
    action.pointerY = 3 * eyes.y * (1 - focus)
    action.cameraYaw = angle
    action.turn += (12 + eyes.x * 3.4 + 3 * response) * (1 - focus)
    action.tilt += .28
    action.weight += .23
    action.lean += .09
    action.smile += .15 * (1 - focus) + .26 * response
    // 说话只叠加短暂的眼神和表情，给翻书、拉手和游戏让出动作。
    const speaking = time - spokenAt
    if (speaking < 2.6 && !press && !activity && pokes < 2 && time - dizzyAt > 2.7) {
      const easeIn = T.MathUtils.smoothstep(speaking, 0, .32)
      const easeOut = 1 - T.MathUtils.smoothstep(speaking, 1.55, 2.6)
      const busy = Math.max(action.book || 0, action.wave, action.stretch || 0, pull, petting)
      const strength = easeIn * easeOut * (1 - busy)
      const pause = T.MathUtils.smoothstep(speaking, .44, .96)
      const blink = Math.max(0, 1 - Math.abs(speaking - .62) / .13)
      if (mood === 'think') {
        action.glance -= .74 * (1 - pause) * strength
        action.tilt -= .52 * strength
        action.blink = Math.max(action.blink, blink * strength)
        action.meet = Math.max(action.meet || 0, pause * strength)
        action.smile += .26 * pause * strength
      }
      if (mood === 'warm') {
        action.meet = Math.max(action.meet || 0, .88 * strength)
        action.nod += .48 * Math.sin(Math.min(1, speaking / .82) * Math.PI) * strength
        action.smile += .47 * strength
        action.squint += .21 * pause * strength
      }
      if (mood === 'pout') {
        action.glance += .8 * strength
        action.smile *= 1 - strength
        action.serious += .45 * strength
      }
    }
    if (late && action.book && time > napAt) {
      const sleepy = T.MathUtils.smoothstep(time - napAt, 0, 2) * action.book
      action.blink = Math.max(action.blink, sleepy)
      action.nod += sleepy * (1.3 + .2 * Math.sin(time * 2))
    }
    const audio = music()
    const dancing = audio && !audio.paused && !audio.ended && !press && !activity && !pokes && !action.book
    sway = T.MathUtils.damp(sway, dancing ? 1 : 0, 3, delta)
    if (audio && sway > .01) {
      const beat = audio.currentTime * Math.PI * 1.6
      action.weight += .85 * Math.sin(beat) * sway
      action.tilt += .58 * Math.sin(beat - .52) * sway
      action.nod += .36 * Math.cos(beat * 2) * sway
      action.smile += .32 * sway
    }
    const dizzy = time - dizzyAt
    if (dizzy < 2.7) {
      const fade = 1 - dizzy / 2.7
      action.tilt += Math.sin(dizzy * 7) * fade * 1.8
      action.glance += Math.cos(dizzy * 9) * fade
      action.blink = Math.max(action.blink, fade)
    }
    const dragging = press?.zone === 'palm' && press.dragged
    pull = T.MathUtils.damp(pull, dragging ? 1 : 0, 7, delta)
    action.lean += 1.25 * pull
    if (dragging) {
      action.weight += press.stroke * 1.4 * pull
      action.tilt -= press.stroke * .7 * pull
      action.smile += .52 * pull
    }
    if (press && time - press.at > 6) release(true)
    const stroking = press?.zone === 'crown' && press.travel >= .12 && pokes < 2
    petting = T.MathUtils.damp(petting, stroking ? 1 : 0, 8, delta)
    action.blink = Math.max(action.blink, .92 * petting)
    action.nod += .85 * petting
    action.smile += .72 * petting
    action.tilt += .74 * petting
    if (press) {
      const held = T.MathUtils.smoothstep(time - press.at, 0, .216)
      if (press.zone === 'locks' || press.zone === 'crown') {
        action.hairTouch = press.dir * .73 * held + press.stroke * .65
        action.tilt += .32 * press.dir * held
        action.smile += .22 * held
      }
      if (press.zone === 'cheek' || press.zone === 'palm') {
        action.glance += press.dir * .42 * held
        action.squint += .12 * held
        action.smile += .14 * held
      }
    }
    if (pokes === 1) {
      const startle = T.MathUtils.smoothstep(elapsed, 0, .13) * (1 - T.MathUtils.smoothstep(elapsed, .32, .92))
      action.surprise += .95 * startle
      action.lean -= .74 * startle
      action.tilt += .52 * recoil * startle
      action.glance -= .65 * recoil * startle
    }
    let turned = 0
    let puff = pokes >= 2 ? 1 : 0
    if (pokes === 3) {
      const looking = time - sulk.peekAt
      const caught = time - sulk.caughtAt
      const remaining = sulk.calmAt - time
      // 眼睛先回来，头跟上半拍。对上视线时先眨眼，再低头躲开。
      const back = T.MathUtils.smoothstep(looking, 0, .23)
      const peek = back * (1 - T.MathUtils.smoothstep(caught, .05, .25))
      const shy = T.MathUtils.smoothstep(caught, .08, .48) * (1 - T.MathUtils.smoothstep(caught, .86, 1.72))
      const relax = T.MathUtils.smoothstep(remaining, .25, 2.2)
      const glance = peek * relax
      const turnBack = T.MathUtils.smoothstep(looking, .31, 1.02) * (1 - T.MathUtils.smoothstep(caught, .13, .62))
      turned = (1 - .42 * turnBack) * relax
      puff = (1 - .28 * peek - .19 * shy) * T.MathUtils.smoothstep(remaining, .48, 2.95)
      action.fixation = Math.max(action.fixation, glance, shy)
      action.pupilReturn = Math.max(action.pupilReturn, glance)
      action.glance -= recoil * 1.65 * glance
      action.sideBrow += .31 * glance
      action.blink = Math.max(action.blink, 1 - Math.abs(caught - .16) / .115)
      action.vertical += .83 * shy
      action.nod += .98 * shy
      action.tilt += recoil * (.32 * glance + .44 * shy)
      action.smile += .52 * (1 - relax) * T.MathUtils.smoothstep(remaining, 0, .9)
    }
    pout = T.MathUtils.damp(pout, puff, 8, delta)
    action.smile *= 1 - pout
    action.serious += .82 * pout
    action.nod -= .6 * pout
    dodge = T.MathUtils.damp(dodge, turned, 5, delta)
    action.turn += recoil * (5 * pout + 23 * dodge)
    action.lean -= .55 * dodge
    action.glance += recoil * dodge
    const intro = 1 - T.MathUtils.smoothstep(time, Math.min(.45, introEnd - .3), introEnd)
    action.clasp = Math.max(action.clasp || 0, intro * (1 - action.seat) * (1 - action.wave))
    pose(time, quiet, action)
    if (activity?.choice) throwHand(model, age < 1.32 ? '石头' : activity.choice, amount)
    if (dragging) {
      const arm = model.humanoid.getNormalizedBoneNode(press.side + 'UpperArm')
      arm.rotation.z += press.stroke * .3 * pull
      arm.rotation.x += press.lift * .28 * pull
    }
    for (const mesh of cheeks) mesh.morphTargetInfluences[mesh.morphTargetDictionary.Puff] = pout
    model.expressionManager.setValue('angry_mouth', .75 * pout)
    model.expressionManager.setValue('angry_eye', .46 * pout * (1 - action.blink))
    wind(time, .42, 1, action, delta)
    // 用首页的侧身姿态让发丝先垂稳，封面和动画从同一姿态开始。
    const duration = firstFrame ? .5 : delta
    const steps = Math.ceil(duration * 60)
    for (let i = 0; i < steps; i++) model.update(duration / steps)
    model.contact19.solve(time, action)
    props.update(activity?.name, time, amount)
    const raised = action.stretch || 0
    camera.position.y = 1.238 + .15 * raised - .373 * (1 - Math.cos(1.438 * action.seat))
    // 挥手时给右侧工具栏留出一个掌心的宽度。
    camera.left = -.365 + .045 * action.wave
    camera.right = .365 + .045 * action.wave
    camera.zoom = 1.09 - .22 * raised - .055 * action.wave + .05 * action.seat
    if (room) {
      camera.position.y = .82 - .11 * action.seat
      camera.zoom = .52
    }
    camera.zoom += .054 * pull
    if (!room && activity?.name === 'rain') camera.zoom -= .39 * amount
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    // 保留最后一帧。等她睁眼、落手或坐稳后再停，避免把动作截在半途。
    if (time < restAt || press || pokes || activity || director.clips.length || life.after) return false
    if (action.blink > .08 || action.wink > .08 || director.seat !== Number(reading)) return false
    if (!life.event) return true
    if (!life.settled) return false
    const page = (time - life.event.t) / life.event.d
    return life.event.key !== 'book' || page < .44 || page > .59
  }

  function tick(now) {
    const elapsed = now - last
    if (elapsed >= 1000 / 30 - 1) {
      last = now
      if (draw(Math.min(.12, elapsed / 1000))) {
        frame = 0
        return
      }
    }
    frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (!shown) return
    if (!room) restAt = time + (margin ? 12 : 45)
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  if (!room) music()?.addEventListener('play', wake)
  renderer.setSize(room ? 760 : 480, room ? 960 : 606, false)
  draw(1 / 60)
  return {
    get outfit() { return outfits.current },
    react(feeling) {
      wake()
      spokenAt = time
      mood = feeling
      if (activity?.choice || press || pokes >= 2 || time - dizzyAt < 2.7) return
      if (life.settled) life.pause(time, 3, true)
      const face = faces[feeling]
      if (!face || (life.reaching && !life.settled)) return
      const strength = feeling === 'focus' ? .58 : .84
      director.remember(face, time, strength, .9)
      director.overlay(face, time, strength, .9)
    },
    showItem: begin,
    duel(reveal) {
      begin('duel', ['石头', '剪刀', '布'][Math.floor(Math.random() * 3)], reveal)
    },
    weather(rain) {
      raining = rain
      if (rain) begin('rain')
      if (!rain && activity?.name === 'rain') activity.end = time + .6
    },
    clock(date) {
      const hour = date.getHours()
      life.rhythm.hour = hour
      props.clock(date)
      winter = [11, 0, 1].includes(date.getMonth())
    },
    async wear(code) {
      if (code === outfits.current) return
      const garment = code === 'A' ? null : await loadModel(clothesLoader, code)
      release(true)
      outfits.wear(code, garment)
      draw(1 / 60)
    },
    visible(active, article, inMargin) {
      if (shown === active && margin === inMargin && reading === article) return
      margin = inMargin
      if (active && reading !== article) {
        reading = article
        const cooldown = (life.lastUsed.get('book') ?? -Infinity) + 70
        bookAt = Math.max(cooldown, time + (reading ? life.range(2.2, 3.6) : life.range(16, 26)))
      }
      const returning = !shown && active
      shown = active
      if (active) {
        const elapsed = Date.now() - hiddenAt
        if (returning && hiddenAt && elapsed > 75000) notice(elapsed / 1000)
        wake()
        return
      }
      cancelAnimationFrame(frame)
      frame = 0
      spokenAt = -Infinity
      sweep = null
      circle = null
      gaze = null
      if (pokes === 3) director.cue('自然', time)
      pokes = 0
      pout = 0
      dodge = 0
      laughAt = Infinity
      highFiveAt = -Infinity
      petting = 0
      hiddenAt = Date.now()
      release(true)
      noticeAt = Infinity
      aim.set(0, 0)
    },
    press(x, y, strength) {
      wake()
      sweep = null
      gaze = null
      if (pokes === 3) sulk.watchAt = Infinity
      noticeAt = Infinity
      nextNotice = time + 4
      const hit = pick(x, y)
      if (!hit || activity?.reveal) return
      const dir = hit.zone === 'cheek' ? hit.dir : Math.sign(x - .5) || 1
      press = { zone: hit.zone, dir, at: time, x, y, stroke: 0 }
      if (hit.zone === 'palm') press.side = model.contact19.sideMap.get(hit.mesh) === 1 ? 'left' : 'right'
      if (hit.zone === 'book') return
      if (hit.zone === 'crown') {
        press.lastX = x
        press.travel = 0
      }
      press.highFive = raisedHand && hit.zone === 'palm' && model.contact19.sideMap.get(hit.mesh) === 1
      if (hit.mesh) model.contact19.press(hit, time, strength)
      if (life.settled) life.pause(time, 4, true)
      attention = time + 1.8
    },
    release,
    follow(x, y) {
      wake()
      if (press) {
        if (Math.hypot(x - press.x, y - press.y) > .05) press.dragged = true
        if (press.zone === 'crown') {
          press.travel += Math.abs(x - press.lastX)
          press.lastX = x
          if (press.travel >= .12) press.dragged = true
        }
        if (press.zone === 'book') return
        press.lift = T.MathUtils.clamp((press.y - y) * 5, -1, 1)
        press.stroke = T.MathUtils.clamp((x - press.x) * 5, -1, 1)
        return
      }
      aim.set(2 * x - 1, y * 1.6 - .4).clampScalar(-1, 1)
      if (activity?.name === 'cookie' && time - activity.start > .7 && activity.end > time + .36) {
        activity.end = Math.min(activity.end, time + .36)
        respond('cookie')
        director.cue('害羞', time)
      }
      if (activity) return
      if (pokes !== 3) {
        tease(x, y)
        wave(x, y)
        if (pokes || laughAt !== Infinity) return
      }
      eyeCenter.setFromMatrixPosition(leftEye.matrixWorld)
        .lerp(eyePoint.setFromMatrixPosition(rightEye.matrixWorld), .5).project(camera)
      const dx = x - (eyeCenter.x + 1) / 2
      const dy = y - (1 - eyeCenter.y) / 2
      if (pokes === 3) {
        if (sulk.caughtAt !== Infinity) return
        if (Math.abs(dx) > .11 || Math.abs(dy) > .055 || time > sulk.calmAt - 2.5) {
          sulk.watchAt = Infinity
          return
        }
        if (sulk.watchAt === Infinity) sulk.watchAt = Math.max(sulk.peekAt, time) + .22
        return
      }
      if (Math.abs(dx) <= .093 && Math.abs(dy) <= .04 && (gaze || time >= director.busyUntil)) {
        gaze ??= { at: time + .8, met: false }
        noticeAt = Infinity
        return
      }
      gaze = null
      if (time >= nextNotice && noticeAt === Infinity) noticeAt = time + .32
    },
    away() {
      circle = null
      gaze = null
      if (pokes === 3) sulk.watchAt = Infinity
      sweep = null
      leftAt = Date.now()
      noticeAt = Infinity
      aim.set(0, 0)
    },
    play(name) {
      if (activity?.reveal) return
      wake()
      activity = null
      gaze = null
      pokes = 0
      laughAt = Infinity
      noticeAt = Infinity
      nextNotice = time + 4
      introEnd = Math.min(introEnd, time + .3)
      readRequested = name === '读书'
      if (name === '自然') bookAt = Math.max(bookAt, time + 16)
      if (readRequested && life.event?.key === 'book' && life.event.end == null) {
        readRequested = false
        return
      }
      director.cue(readRequested ? '自然' : name, time)
    }
  }
}
