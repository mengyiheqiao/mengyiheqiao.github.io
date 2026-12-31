// node tools/xiaoke/pack.cjs <橘光 resources/app> <装有 esbuild、three 0.188、@pixiv/three-vrm 3.7 的目录>
const fs = require('node:fs')
const path = require('node:path')
const { gzipSync } = require('node:zlib')
const { execFileSync } = require('node:child_process')
const [app, deps] = process.argv.slice(2).map(p => path.resolve(p))
const modules = path.join(deps, 'node_modules')
const out = path.resolve(__dirname, '../../source/xiaoke')
fs.mkdirSync(out, { recursive: true })

function packModel(code) {
  const original = code === 'A'
  const file = fs.readFileSync(path.join(app, 'wardrobe', original ? 'A.vrm' : code + '.glb'))
  const end = 20 + file.readUInt32LE(12)
  const gltf = JSON.parse(file.toString('utf8', 20, end))
  const bin = file.subarray(end + 8)
  const blocks = gltf.bufferViews.map(v => bin.subarray(v.byteOffset, v.byteOffset + v.byteLength))

  // 仅对独立浮点缓冲舍入，保留表情、权重和弹簧骨的索引。
  for (const mesh of gltf.meshes) {
    for (const part of mesh.primitives) {
      for (const attrs of [part.attributes, ...(part.targets || [])]) {
        for (const [key, id] of Object.entries(attrs)) {
          const scale = { POSITION: 65536, NORMAL: 2048, TEXCOORD_0: 32768 }[key]
          if (!scale) continue
          const accessor = gltf.accessors[id]
          const data = blocks[accessor.bufferView]
          if (accessor.componentType !== 5126 || gltf.bufferViews[accessor.bufferView].byteStride)
            throw Error(code + ' 的顶点格式有变化')
          const floats = new Float32Array(data.buffer, data.byteOffset, data.length / 4)
          for (let i = 0; i < floats.length; i++) floats[i] = Math.round(floats[i] * scale) / scale
          for (const bounds of ['min', 'max']) {
            if (accessor[bounds]) accessor[bounds] = accessor[bounds].map(v => Math.round(v * scale) / scale)
          }
        }
      }
    }
  }

  for (const image of gltf.images) {
    const id = image.bufferView
    const size = !original || /铜橙发丝/.test(image.name) ? 1536 : /H08|eyelids|Face MToon/.test(image.name) ? 1024 : 512
    blocks[id] = execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-vf',
      'scale=min(iw\\,' + size + '):min(ih\\,' + size + '):flags=lanczos',
      '-c:v', 'libwebp', '-quality', size > 512 ? '90' : '83', '-f', 'webp', 'pipe:1'],
      { input: blocks[id], windowsHide: true, maxBuffer: 8 << 20 })
    image.mimeType = 'image/webp'
  }
  gltf.extensionsUsed.push('EXT_texture_webp')
  gltf.extensionsRequired = [...(gltf.extensionsRequired || []), 'EXT_texture_webp']
  for (const texture of gltf.textures) {
    texture.extensions = { ...texture.extensions, EXT_texture_webp: { source: texture.source } }
    delete texture.source
  }

  let offset = 0
  const body = Buffer.concat(blocks.flatMap((block, i) => {
    Object.assign(gltf.bufferViews[i], { byteOffset: offset, byteLength: block.length })
    const pad = Buffer.alloc((4 - block.length % 4) % 4)
    offset += block.length + pad.length
    return [block, pad]
  }))
  gltf.buffers[0].byteLength = body.length
  const json = Buffer.from(JSON.stringify(gltf))
  const header = Buffer.alloc(20 + Math.ceil(json.length / 4) * 4 + 8, 32)
  file.copy(header, 0, 0, 20)
  header.writeUInt32LE(header.length + body.length, 8)
  header.writeUInt32LE(header.length - 28, 12)
  json.copy(header, 20)
  header.writeUInt32LE(body.length, header.length - 8)
  header.writeUInt32LE(0x004e4942, header.length - 4)
  const output = original ? 'portrait.bin' : code + '.bin'
  fs.writeFileSync(path.join(out, output), gzipSync(Buffer.concat([header, body]), { level: 9 }))
}

if (require.main === module) {
  if (!process.env.PLAYER_ONLY) {
    for (const code of ['E', 'Q', 'T', 'D', 'A']) packModel(code)
  }
  const licenses = ['three', '@pixiv/three-vrm'].map(pkg => fs.readFileSync(path.join(modules, pkg, 'LICENSE'), 'utf8'))
  require(path.join(modules, 'esbuild')).buildSync({
    entryPoints: [path.join(__dirname, 'player.mjs')],
    bundle: true, minify: true, format: 'esm', target: 'es2022', nodePaths: [modules],
    alias: { portrait: app }, outfile: path.join(out, 'player.js'),
    banner: { js: '/*!\n' + licenses.join('\n') + '\n*/' }
  })
}
