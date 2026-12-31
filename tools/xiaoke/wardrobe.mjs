import {installContact} from 'portrait/contact.mjs'

// 橘光 3.0 的面料、发束与手腕适配。网页只保留手动换装。
function fabric(material){
 material.customProgramCacheKey=()=> 'citrus-clothes-30'
 material.onBeforeCompile=shader=>{
  shader.vertexShader=`
    attribute vec4 _wash;
    attribute vec3 _patch;
    attribute vec2 citrusFiber;
    varying vec2 finishWeight;
    varying vec4 dye;
    varying vec3 threadUV;
    varying vec3 clothNormal;
  `+shader.vertexShader.replace('#include <skinning_vertex>',`
    #include <skinning_vertex>
    mat4 posed=skinWeight.x*boneMatX + skinWeight.y*boneMatY + skinWeight.z*boneMatZ + skinWeight.w*boneMatW;
    clothNormal=normalize(normalMatrix*mat3(bindMatrixInverse*posed*bindMatrix)*normal);
    dye=_wash;
    finishWeight=citrusFiber;
    threadUV=_patch;`)
  shader.fragmentShader=`
    varying vec2 finishWeight;
    varying vec4 dye;
    varying vec3 threadUV;
    varying vec3 clothNormal;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #ifdef USE_MAP
     if(threadUV.z>.001) diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,threadUV.xy).rgb,threadUV.z);
    #endif
    #include <color_fragment>
    vec3 clothN=normalize(clothNormal)*(gl_FrontFacing?1.:-1.);
    float light=clamp(dot(clothN,normalize(vec3(-.48,.50,.715))),0.,1.);
    float rim=pow(max(0.,1.-abs(clothN.z)),3.);
    vec3 pigment=mix(diffuseColor.rgb,dye.rgb,dye.a);
    float skin=smoothstep(.48,.72,pigment.r)*smoothstep(.27,.48,pigment.g);
    float sheen=clamp(dot(clothN,normalize(vec3(-.27,.26,.93))),0.,1.);
    float gloss=finishWeight.x*(1.-skin)*pow(sheen,8.);
    float weave=smoothstep(-.37,.68,clothN.y*.48+clothN.z*.57);
    vec3 fabricLight=pigment*(.878+.126*light+.019*weave)+vec3(.015,.009,.007)*rim*(.4+.6*light);
    vec3 bare=pigment*(.955+.056*light)+vec3(.030,.013,.008)*rim;
    diffuseColor.rgb=mix(fabricLight,bare,skin)+gloss*vec3(.026,.017,.012)
      +finishWeight.y*pow(sheen,27.)*vec3(.197,.131,.067);`)
 }
}

function release(group){
 const maps=new Set(),materials=new Set(),geometries=new Set(),rigs=new Set()
 group.traverse(m=>{
  if(!m.isSkinnedMesh)return
  geometries.add(m.geometry)
  materials.add(m.material)
  if(m.material.map)maps.add(m.material.map)
  rigs.add(m.skeleton)
 })
 for(const map of maps)map.image.close?.()
 for(const resource of [...maps,...materials,...geometries,...rigs])resource.dispose()
}

export function wardrobe(T, doc, volumes) {
 const v = doc.userData.vrm
 const home=new T.Group()
 const original=doc.scene.children.filter(o=>/^A\d\d/.test(o.name))
 home.add(...original)
 v.scene.add(home)
 const base=home.children.find(m=>m.isSkinnedMesh).skeleton
 const tresses=[]
 v.scene.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const key=(m.parent.name+' '+m.name).match(/C(03|04|05|11|15|33)/)?.[0]
  if(!key)return
  const pos=m.geometry.attributes.position
  const rest=pos.array.slice()
  const weights=m.geometry.attributes.skinWeight
  const relaxed=weights.array.slice()
  const head=m.skeleton.bones.indexOf(v.humanoid.getRawBoneNode('head'))
  // Each of these locks uses at most three slots. Let the fourth support it as the arms rise.
  for(let i=0;i<pos.count;i++)m.geometry.attributes.skinIndex.setW(i,head)
  m.geometry.attributes.skinIndex.needsUpdate=true
  const range=T.MathUtils.smoothstep
  const collar=new Float32Array(rest.length),support=new Float32Array(rest.length),drape=new Float32Array(rest.length)
  for(let i=0;i<rest.length;i+=3){
   const h=rest[i+1]-.024
   const spread=(1-range(h,1.265,1.41))*range(h,.98,1.175)
   collar[i]=spread*({C03:.050,C04:-.010,C05:.012,C15:0,C11:.028,C33:-.004})[key]
   collar[i+2]=spread*.003
   const side=rest[i]>0?1:-1
   // Keep the tips between the sleeves and chest when the forearms come forward.
   const fall=1-range(h,1.10,1.345)
   drape[i]=(.045*side-rest[i])*.87*fall
   drape[i+1]=.029*fall
   drape[i+2]=.009*fall
   const curve=1-range(h,1.239,1.448)
   support[i]=side*(curve*(.016-.028*(1-range(h,1.127,1.285)))+.023*(1-range(h,1.328,1.413))*range(h,1.255,1.335))
   support[i+1]=curve*.014+.019*curve*(1-curve)
   support[i+2]=-curve*(.213+.48*(rest[i+2]-.12)-.012*(1-range(h,1.03,1.239)))
  }
  tresses.push({pos,rest,collar,support,drape,weights,relaxed,left:['C03','C05','C11'].includes(key)})
 })
 const state = { current: 'A', group: home, shapes: [] }

 function garment(code, model) {
  const group=new T.Group()
  const meshes=[]
  model.scene.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
  const rig=new T.Skeleton(base.bones,meshes[0].skeleton.boneInverses)
  for(const m of meshes){
   const g=m.geometry
   for(const [attr,size] of [['_wash',4],['_patch',3]]){
    if(!g.getAttribute(attr))g.setAttribute(attr,new T.BufferAttribute(new Float32Array(g.attributes.position.count*size),size))
   }
   if(code==='D'&&m.name.includes('酒红礼裙')){
    const {position,normal,_wash}=g.attributes
    const sit=g.morphAttributes.position[m.morphTargetDictionary.sit]
    const bend=g.morphAttributes.position[m.morphTargetDictionary.bend]
    const smooth=T.MathUtils.smoothstep
    for(let i=0;i<position.count;i++){
     const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
     if(y<.12||y>.82||z>=0)continue
     const rear=smooth(-z,.001,.034)*(1-smooth(Math.abs(x+.079),.052,.148))
     const calf=smooth(y,.12,.30)*(1-smooth(y,.52,.72))*rear
     const knee=smooth(y,.17,.30)*(1-smooth(y,.58,.82))*rear
     position.setZ(i,z-.036*calf)
     sit.setZ(i,sit.getZ(i)+.036*calf-.066*knee)
     bend.setZ(i,bend.getZ(i)-.048*knee)
    }
    // The closed sleeve ends on this dress are offset from the wrist bones.
    for(let i=0;i<position.count;i++){
     const x=position.getX(i)
     const along=Math.abs(x)
     if(along<.492)continue
     const taper=T.MathUtils.smoothstep(along,.492,.56)
     const y=position.getY(i)
     const z=position.getZ(i)
     position.setY(i,y+taper*(.002-.21*(y-1.275)))
     position.setZ(i,z+taper*(.014-.32*(z+.016)))
     if(along<.559)continue
     const radius=Math.hypot((y-1.275)/.023,(z+.016)/.035)
     const inset=1-T.MathUtils.smoothstep(radius,.52,.88)
     position.setX(i,x-Math.sign(x)*inset*.005)
     if(inset>0||Math.abs(normal.getX(i))>.76)_wash.setXYZW(i,.055,.004,.012,1)
    }
   }
   if(code==='D'&&m.name.includes('手与腕')&&m.name.endsWith('R'))group.userData.lowerHand=g.attributes
   const satin=/缎面|滚边长裤/.test(m.name)?1:/酒红礼裙|侧垂褶/.test(m.name)?.48:0
   const metal=/金链|星轨|星芒|黄铜|珍珠扣/.test(m.name)?1:0
   const fiber=new Uint8Array(g.attributes.position.count*2)
   for(let i=0;i<fiber.length;i+=2){
     fiber[i]=Math.round(255*satin)
     fiber[i+1]=255*metal
   }
   g.setAttribute('citrusFiber',new T.BufferAttribute(fiber,2,true))
   fabric(m.material)
   m.frustumCulled=false
   m.bind(rig,new T.Matrix4())
   if(/手与腕|原手指|手套/.test(m.name))m.name=(m.name.endsWith('R')?'A10':'A19')+m.name
   group.add(m)
  }
  return group
 }

 state.wear = (code, model) => {
  const group = code === 'A' ? home : garment(code, model)
  const previous = state.group
  v.contact19.release(true)
  v.contact19.run(-1, {})
  previous.removeFromParent()
  state.current = code
  state.group = group
  state.shapes = group.children.filter(mesh => mesh.morphTargetDictionary?.sit !== undefined)
  v.scene.add(group)
  v.contact19 = null
  installContact(T, v)
  volumes.refit(code)
  if (previous !== home) release(previous)
 }

 let priorSpread=-1,priorChin=-1,priorFold=-1,priorDrape=-1
 state.pose=(seat,step,action,lag)=>{
  const ease=seat
  for(const mesh of state.shapes){
   const keys=mesh.morphTargetDictionary,values=mesh.morphTargetInfluences
   values[keys.sit]=ease
   if(keys.left===undefined)continue
   values[keys.bend]=4*seat*(1-seat)
   values[keys.sway]=lag*(1-seat)/.012
   values[keys.left]=Math.max(0,step)*(1-ease)
   values[keys.right]=Math.max(0,-step)*(1-ease)
  }
  const lower=state.group.userData.lowerHand
  const shade=T.MathUtils.smoothstep(action.clasp||0,.78,1)
  if(lower&&state.group.userData.shade!==shade){
   state.group.userData.shade=shade
   const {position,_wash}=lower
   for(let i=0;i<position.count;i++){
    const back=1-T.MathUtils.smoothstep(Math.abs(position.getX(i)+.614),.013,.077)
    _wash.setXYZW(i,.26,.075,.045,.34*back*shade)
   }
   _wash.needsUpdate=true
  }
  const spread=({A:0,E:0,Q:.92,T:1,D:.83})[state.current]
  const chin=T.MathUtils.smoothstep(action.chin||0,0,.86)
  const fold=T.MathUtils.smoothstep(action.fold||0,0,.75)
  const holding=(action.book||0)*(1-.43*(action.bookRest||0))
  const reach=T.MathUtils.smoothstep(Math.max(action.cuff||0,holding),.06,.78)
  if(priorSpread===spread&&priorChin===chin&&priorFold===fold&&priorDrape===reach)return
  for(const {pos,rest,collar,support,drape,weights,relaxed,left} of tresses){
   const sweep=left?Math.max(fold,chin):fold
   const front=reach*(1-sweep)
   for(let i=0;i<rest.length;i++){
    pos.array[i]=rest[i]+collar[i]*spread*(1-.76*front)+support[i]*sweep+drape[i]*front
   }
   const hold=.87*sweep+.76*front
   for(let i=0;i<relaxed.length;i+=4){
    weights.array[i]=relaxed[i]*(1-hold)
    weights.array[i+1]=relaxed[i+1]*(1-hold)
    weights.array[i+2]=relaxed[i+2]*(1-hold)
    weights.array[i+3]=hold
   }
   weights.needsUpdate=true
   pos.needsUpdate=true
  }
  priorSpread=spread
  priorChin=chin
  priorFold=fold
  priorDrape=reach
 }
 volumes.refit('A')
 v.wardrobe = state
 return state
}
