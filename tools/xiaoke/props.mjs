import * as T from 'three'

const honey = 0xefad50
const ivory = 0xfff4dc
const berry = 0xaa2943

function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const part = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: .48 }))
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

function disc(parent, radius, depth, color, y = 0, z = 0) {
  const part = mesh(parent, new T.CylinderGeometry(radius, radius, depth, 32), color, 0, y, z)
  part.rotation.x = Math.PI / 2
  return part
}

function star(parent, points, color, radius) {
  const shape = new T.Shape()
  for (let i = 0; i < points * 2; i++) {
    const angle = i * Math.PI / points
    const length = radius * (i % 2 ? .43 : 1)
    shape.lineTo(Math.sin(angle) * length, Math.cos(angle) * length)
  }
  return mesh(parent, new T.ExtrudeGeometry(shape, { depth: .004, bevelThickness: .001, bevelSize: .001 }), color)
}

export function keepsakes(scene, model, camera) {
  const objects = new Map()
  function prop(name) {
    const group = new T.Group()
    group.visible = false
    group.quaternion.copy(camera.quaternion)
    objects.set(name, group)
    scene.add(group)
    return group
  }

  const mug = prop('tea')
  mesh(mug, new T.CylinderGeometry(.046, .037, .093, 32), 0x4a8a94)
  mesh(mug, new T.CylinderGeometry(.043, .043, .003, 32), 0x8f4930, 0, .047)
  mesh(mug, new T.TorusGeometry(.026, .007, 8, 24), ivory, .045)
  star(mug, 5, ivory, .016).position.z = .047
  const steam = Array.from({ length: 6 }, () => {
    const puff = mesh(mug, new T.SphereGeometry(.009, 8, 6), ivory)
    puff.material.transparent = true
    puff.material.depthWrite = false
    return puff
  })
  const cookie = prop('cookie')
  disc(cookie, .044, .017, 0xd68834)
  for (const [x, y] of [[-.02, .017], [.006, -.02], [.021, .015], [-.018, -.011], [0, .004]]) {
    mesh(cookie, new T.SphereGeometry(.006, 8, 6), 0x543428, x, y, .008)
  }

  const phone = prop('phone')
  mesh(phone, new T.BoxGeometry(.071, .142, .012), 0x2c383d)
  const screen = document.createElement('canvas')
  screen.width = 128
  screen.height = 256
  const ctx = screen.getContext('2d')
  const face = mesh(phone, new T.PlaneGeometry(.064, .128), ivory, 0, 0, .007)
  face.material = new T.MeshBasicMaterial({ map: new T.CanvasTexture(screen) })
  face.material.map.colorSpace = T.SRGBColorSpace
  const umbrella = prop('rain')
  mesh(umbrella, new T.CylinderGeometry(.006, .006, .56), honey, 0, .215)
  for (let i = 0; i < 10; i++) {
    const panel = mesh(umbrella, new T.SphereGeometry(.39, 8, 8, i * Math.PI / 5, Math.PI / 5, 0, 1.35),
      i % 2 ? ivory : 0x40899d, 0, .298)
    panel.scale.y = .55
    panel.material.side = T.DoubleSide
  }
  umbrella.rotateZ(-.12)

  const badge = prop('badge')
  disc(badge, .05, .012, honey)
  disc(badge, .045, .014, berry)
  star(badge, 5, ivory, .032).position.z = .008
  const shell = prop('shell')
  for (let i = -4; i <= 4; i++) {
    const rib = mesh(shell, new T.SphereGeometry(1, 12, 10), i % 2 ? 0xffba9b : 0xffe3c6,
      Math.sin(i * .27) * .031, Math.cos(i * .27) * .031 - .027)
    rib.scale.set(.011, .04, .015)
    rib.rotation.z = -i * .27
  }
  const watch = prop('watch')
  disc(watch, .046, .014, honey)
  disc(watch, .04, .016, ivory)
  mesh(watch, new T.TorusGeometry(.011, .003, 8, 18), honey, 0, .052)
  mesh(watch, new T.BoxGeometry(.004, .032, .003), 0x442e1e, 0, .015, .009)
  mesh(watch, new T.BoxGeometry(.023, .004, .003), 0x442e1e, .011, 0, .009)
  star(prop('snow'), 6, 0x9cecff, .056)
  const letter = prop('letter')
  mesh(letter, new T.BoxGeometry(.14, .083, .009), ivory)
  for (const side of [-1, 1]) {
    mesh(letter, new T.BoxGeometry(.08, .003, .003), honey, side * .034, .021, .005).rotation.z = side * .53
  }
  disc(letter, .013, .006, berry, 0, .008)
  const bill = prop('bill')
  mesh(bill, new T.BoxGeometry(.078, .132, .004), ivory)
  for (let i = 0; i < 6; i++) {
    mesh(bill, new T.BoxGeometry(.051, .004, .002), i ? 0x765244 : berry, 0, .043 - i * .016, .003)
  }

  const clip = new T.Group()
  model.humanoid.getRawBoneNode('head').add(clip)
  clip.position.set(.098, .079, .071)
  star(clip, 5, honey, .023)
  star(clip, 5, ivory, .012).position.set(-.026, .018, .008)
  const hand = model.humanoid.getRawBoneNode('leftMiddleProximal')
  const point = new T.Vector3()
  return {
    clock(date) {
      clip.visible = date.getDay() === 6 || date.getDate() === 1 || (date.getMonth() === 11 && date.getDate() === 25)
      ctx.fillStyle = '#315870'
      ctx.fillRect(0, 0, 128, 256)
      ctx.fillStyle = '#ffefdc'
      ctx.font = 'bold 38px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(date.toTimeString().slice(0, 5), 64, 106)
      face.material.map.needsUpdate = true
    },
    update(name, time, amount) {
      for (const [key, item] of objects) item.visible = key === name && amount > .01
      const item = objects.get(name)
      if (!item?.visible) return
      hand.getWorldPosition(item.position)
      item.position.add(point.set(.015, .034, .042).applyQuaternion(camera.quaternion))
      item.scale.setScalar(amount)
      if (name !== 'tea') return
      steam.forEach((puff, i) => {
        const phase = (time * .73 + i / steam.length) % 1
        puff.position.set(.012 * Math.sin(phase * 7 + time), .05 + .105 * phase, 0)
        puff.scale.setScalar(.55 + phase)
        puff.material.opacity = .52 * (1 - phase)
      })
    }
  }
}

export function throwHand(model, choice, amount) {
  const bone = name => model.humanoid.getNormalizedBoneNode('left' + name)
  const fingers = ['Index', 'Middle', 'Ring', 'Little']
  fingers.forEach((finger, i) => {
    const folded = choice === '石头' || (choice === '剪刀' && i >= 2)
    const base = bone(finger + 'Proximal')
    base.rotation.y += (choice === '剪刀' && i < 2 ? (i - .5) * .49 : (i - 1.5) * .09) * amount
    for (const [joint, angle] of [['Proximal', 1.18], ['Intermediate', 1.48], ['Distal', .91]]) {
      const node = bone(finger + joint)
      node.rotation.z = T.MathUtils.lerp(node.rotation.z, folded ? -angle : 0, amount)
    }
  })
  if (choice === '布') return
  bone('ThumbMetacarpal').rotation.y += .78 * amount
  bone('ThumbProximal').rotation.z -= .62 * amount
}
