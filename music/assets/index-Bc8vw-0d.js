(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))i(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function n(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function i(o){if(o.ep)return;o.ep=!0;const s=n(o);fetch(o.href,s)}})();const de={horizonSea:.58,sideMargin:.04,kbMinPx:64,kbVh:.11,kbMaxPx:120,progressPx:32},F={dry:.8,wet:.22,irSeconds:3.2,irDecay:.55,irPreDelay:.02,maxVoices:96,attackSec:.003,releaseTau:.08,releaseTailSec:1.2,retriggerTau:.03,noDamperFrom:89,panSpread:.35,velGamma:1.7,cutoffBase:700,cutoffOctaves:4.6,compThreshold:-14,compRatio:3,compKnee:10,compAttack:.01,compRelease:.25,ambienceDb:-32,maxTrimSec:8,mobileTrimSec:6,fadeTrimSec:.5,loaderConcurrency:6,loaderTimeoutMs:2e4},te={tickMs:25,lookahead:.12,lookaheadHidden:2,chordWindow:.03,seekFadeTau:.06,resumeSkipSec:1,introDuration:2.4,interludeDuration:4.5,endingDelay:1.5,autoNextDelay:8},U={rippleTau:.6,rippleAspectNear:.22,rippleAspectFar:.1,horizonEnergyTau:.6,flashTau:.25,melodyRise:.012,melodyLife:12,melodyFade:4,melodyLinkGap:1.6,columnSpeed:.12,bloomThreshold:.24,bloomStrength:.72,grain:.009,vignette:.22,keyReleaseMs:280,swellLife:4,warmthTau:3,pedalAttack:.15,pedalRelease:.4,stillAttack:1.5,stillRelease:.3},W={keyWindow:4,keyHop:1,densityBins:240,densityStep:.5,climaxPct:.88,climaxMinGap:25,climaxMaxCount:3,climaxEdgeSec:10,restMin:2,flatStd:.03,melodyMinMidi:60,melodyMinGap:.08,maxFileBytes:5*1024*1024},Ae={moon:{label:"月白",skyTop:[5/255,8/255,17/255],skyHorizon:[14/255,29/255,53/255],horizonGlow:[36/255,64/255,107/255],seaTop:[9/255,21/255,38/255],seaDeep:[3/255,6/255,11/255],primary:[244/255,235/255,217/255],secondary:[169/255,201/255,255/255],climax:[255/255,184/255,108/255]},avid:{label:"苍蓝",skyTop:[4/255,7/255,16/255],skyHorizon:[11/255,33/255,66/255],horizonGlow:[30/255,78/255,140/255],seaTop:[7/255,22/255,44/255],seaDeep:[2/255,5/255,10/255],primary:[144/255,236/255,255/255],secondary:[91/255,155/255,255/255],climax:[255/255,77/255,109/255]},crimson:{label:"暮绯",skyTop:[7/255,6/255,15/255],skyHorizon:[28/255,17/255,43/255],horizonGlow:[82/255,35/255,68/255],seaTop:[17/255,11/255,28/255],seaDeep:[4/255,3/255,8/255],primary:[255/255,194/255,166/255],secondary:[155/255,178/255,255/255],climax:[255/255,107/255,87/255]},shinkai:{label:"星穹",skyTop:[4/255,9/255,26/255],skyHorizon:[18/255,46/255,84/255],horizonGlow:[74/255,50/255,96/255],seaTop:[10/255,29/255,54/255],seaDeep:[3/255,7/255,16/255],primary:[232/255,246/255,255/255],secondary:[140/255,224/255,255/255],climax:[255/255,158/255,199/255]}},et={coolLight:[220/255,227/255,230/255],warmLight:[242/255,230/255,207/255],glass:[143/255,184/255,180/255]},He=[{name:"A0",midi:21},{name:"C1",midi:24},{name:"Ds1",midi:27},{name:"Fs1",midi:30},{name:"A1",midi:33},{name:"C2",midi:36},{name:"Ds2",midi:39},{name:"Fs2",midi:42},{name:"A2",midi:45},{name:"C3",midi:48},{name:"Ds3",midi:51},{name:"Fs3",midi:54},{name:"A3",midi:57},{name:"C4",midi:60},{name:"Ds4",midi:63},{name:"Fs4",midi:66},{name:"A4",midi:69},{name:"C5",midi:72},{name:"Ds5",midi:75},{name:"Fs5",midi:78},{name:"A5",midi:81},{name:"C6",midi:84},{name:"Ds6",midi:87},{name:"Fs6",midi:90},{name:"A6",midi:93},{name:"C7",midi:96},{name:"Ds7",midi:99},{name:"Fs7",midi:102},{name:"A7",midi:105},{name:"C8",midi:108}],H={gatePrompt:"夜深了，戴上耳机。",gateButton:"轻触开始",loading:"正在为钢琴调音",programTitle:"今夜曲目",localGroup:"此刻",openFile:"打开本地曲谱",dropHint:"也可以把 .mid 文件直接拖进来",privacyNote:"曲谱只在你的浏览器里演奏，不会上传。",dropping:"松手，交给海。",errInvalid:"这不是一份曲谱",errEmpty:"这份曲谱里没有钢琴的声音",errTooLarge:"曲谱太大了（上限 5MB）",humanizeNote:"这份曲谱的力度很平，已经轻轻润色过。",playRawBtn:"原样演奏",playHint:"试着按下 A S D F",midiConnected:"已连接 {name}",pureHint:"Esc 离开",endingStats:"此曲共 {notes} 个音符，历时 {dur}",saveStarmap:"留下这一夜的星图",audioError:"声音没有出来，轻触重试"},cn="yechao:";function ie(t,e){try{const n=localStorage.getItem(cn+t);return n===null?e:JSON.parse(n)}catch{return e}}function Fn(t,e){try{localStorage.setItem(cn+t,JSON.stringify(e))}catch{}}const Bn={volume:ie("volume",.8),muted:ie("muted",!1),ambience:ie("ambience",!1),slowMode:ie("slowMode",!1),sleepMinutes:ie("sleepMinutes",0),latencyOffsetMs:ie("latencyOffsetMs",0),harmonicAssist:ie("harmonicAssist",!0),continuousPlay:ie("continuousPlay",!0),paletteMode:ie("paletteMode","auto"),playHintSeen:ie("playHintSeen",!1),pureHintSeen:ie("pureHintSeen",!1)},Le={phase:"Gate",loadProgress:0,view:0,viewTarget:0,pure:!1,programOpen:!1,dragOver:!1,settingsOpen:!1,helpOpen:!1,colophonOpen:!1,sleepRemainingSec:0,builtinTracks:[],localTracks:[],activeTrackMeta:null,song:null,rawNotesSnapshot:null,errorText:"",qualityTier:"High",fps:60,settings:Bn},ln=new Set;function A(){return Le}function I(t){Object.assign(Le,t);for(const e of ln)e(Le,t)}function ce(t,e){Le.settings[t]=e,Fn(t,e);for(const n of ln)n(Le,{settings:Le.settings,changedSetting:t})}async function Nn(t){const e=t.sampleRate,n=Math.floor(e*F.irSeconds),o=new OfflineAudioContext(2,n,e).createBuffer(2,n,e),s=Math.floor(e*F.irPreDelay);for(let r=0;r<2;r+=1){const l=o.getChannelData(r);let h=0;for(let c=s;c<n;c+=1){const d=(c-s)/e,u=Math.random()*2-1,a=Math.exp(-d/F.irDecay),f=9e3*Math.exp(-d*1.1)+900,g=Math.min(1,2*Math.PI*f/e);h+=g*(u-h),l[c]=h*a*.45}}return o}function Rn(){const t=typeof navigator.deviceMemory=="number"?navigator.deviceMemory:8,e=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);return t<=4||e}function Dn(t,e,n){const i=n?F.mobileTrimSec:F.maxTrimSec,o=Math.min(e.length,Math.floor(e.sampleRate*i)),s=Math.min(o,Math.floor(e.sampleRate*F.fadeTrimSec)),r=n?1:e.numberOfChannels,l=t.createBuffer(r,o,e.sampleRate);if(n&&e.numberOfChannels>1){const c=l.getChannelData(0),d=e.getChannelData(0),u=e.getChannelData(1);for(let a=0;a<o;a+=1)c[a]=.5*(d[a]+u[a])}else for(let c=0;c<r;c+=1){const d=e.getChannelData(c);l.getChannelData(c).set(d.subarray(0,o))}const h=o-s;for(let c=0;c<r;c+=1){const d=l.getChannelData(c);for(let u=0;u<s;u+=1)d[h+u]*=1-u/s}return l}async function Hn(t,e){const n=He.slice().sort((u,a)=>Math.abs(u.midi-60)-Math.abs(a.midi-60)),i=Rn(),o="/music/samples/piano/",s=new Map;let r=0,l=0;const h=new AbortController,c=setTimeout(()=>h.abort(new Error("TIMEOUT")),F.loaderTimeoutMs);async function d(){for(;l<n.length;){const u=n[l];l+=1;const a=await fetch(`${o}${u.name}.mp3`,{signal:h.signal});if(!a.ok)throw new Error(`HTTP ${a.status}`);const f=await a.arrayBuffer(),g=await t.decodeAudioData(f);s.set(u.midi,Dn(t,g,i)),r+=1,e&&e(r/n.length)}}try{const u=[];for(let a=0;a<F.loaderConcurrency;a+=1)u.push(d());return await Promise.all(u),s}finally{clearTimeout(c)}}const C=(t,e,n)=>Math.max(e,Math.min(n,t)),ae=(t,e,n)=>t+(e-t)*n,Y=(t,e,n)=>{const i=C((n-t)/(e-t),0,1);return i*i*(3-2*i)};function Lt(t){const e=C(t,0,1);return e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2}class Vn{constructor(e,n,i){this.ctx=e,this.bus=n,this.buffers=i,this.activeVoices=[],this.liveNotes=new Map,this.sustainedNotes=new Set,this.pedalDown=!1,this.softPedal=!1}findNearestSampleMidi(e){let n=He[0].midi,i=Math.abs(e-n);for(let o=1;o<He.length;o+=1){const s=Math.abs(e-He[o].midi);s<i&&(i=s,n=He[o].midi)}return n}evictVoiceIfNeeded(){for(;this.activeVoices.length>=F.maxVoices;){let e=-1;for(let n=0;n<this.activeVoices.length;n+=1)if(this.activeVoices[n].released){e=n;break}if(e===-1){let n=1/0;for(let i=0;i<this.activeVoices.length;i+=1)this.activeVoices[i].targetGain<n&&(n=this.activeVoices[i].targetGain,e=i)}if(e>=0){const[n]=this.activeVoices.splice(e,1);this.forceStopVoice(n,this.ctx.currentTime,.02)}else break}}forceStopVoice(e,n,i=.03){if(!e.stopped){e.stopped=!0,e.released=!0;try{e.envGain.gain.cancelScheduledValues(n),e.envGain.gain.setTargetAtTime(0,n,i),e.src.stop(n+i*6+.05)}catch{}}}spawnVoice(e,n,i){const o=this.findNearestSampleMidi(e),s=this.buffers.get(o);if(!s)return null;for(let f=this.activeVoices.length-1;f>=0;f-=1){const g=this.activeVoices[f];g.midi===e&&!g.stopped&&i>=g.startTime&&(this.forceStopVoice(g,i,F.retriggerTau),this.activeVoices.splice(f,1))}this.evictVoiceIfNeeded();const r=this.ctx.createBufferSource();r.buffer=s,r.playbackRate.setValueAtTime(Math.pow(2,(e-o)/12),i);const l=this.ctx.createGain(),h=.04+.96*Math.pow(C(n,.01,1),F.velGamma);l.gain.setValueAtTime(1e-4,i),l.gain.linearRampToValueAtTime(h,i+F.attackSec);const c=this.ctx.createBiquadFilter();c.type="lowpass",c.Q.setValueAtTime(.5,i);const d=F.cutoffBase*Math.pow(2,C(n,0,1)*F.cutoffOctaves);c.frequency.setValueAtTime(Math.min(18e3,d),i);const u=this.ctx.createStereoPanner();u.pan.setValueAtTime(C((e-64)/44,-1,1)*F.panSpread,i),r.connect(l),l.connect(c),c.connect(u),u.connect(this.bus),r.start(i);const a={midi:e,startTime:i,targetGain:h,src:r,envGain:l,released:!1,stopped:!1};return r.onended=()=>{a.stopped=!0;const f=this.activeVoices.indexOf(a);f>=0&&this.activeVoices.splice(f,1);try{r.disconnect(),l.disconnect(),c.disconnect(),u.disconnect()}catch{}},this.activeVoices.push(a),a}triggerScheduledNote(e,n,i,o){const s=this.spawnVoice(e,n,i);if(!s)return;if(e>=F.noDamperFrom){s.released=!0;return}const r=Math.max(i+.02,o);try{s.envGain.gain.setTargetAtTime(0,r,F.releaseTau),s.src.stop(r+F.releaseTailSec),s.released=!0}catch{}}noteOn(e,n){const i=this.ctx.currentTime,o=this.softPedal?n*.8:n,s=this.spawnVoice(e,o,i);s&&(this.sustainedNotes.delete(e),this.liveNotes.set(e,s))}noteOff(e){const n=this.liveNotes.get(e);if(!n)return;if(this.liveNotes.delete(e),e>=F.noDamperFrom){n.released=!0;return}if(this.pedalDown){this.sustainedNotes.add(n);return}const i=this.ctx.currentTime;try{n.envGain.gain.setTargetAtTime(0,i,F.releaseTau),n.src.stop(i+F.releaseTailSec),n.released=!0}catch{}}setLivePedal(e){if(this.pedalDown=!!e,!this.pedalDown&&this.sustainedNotes.size>0){const n=this.ctx.currentTime;for(const i of this.sustainedNotes)if(!i.stopped)try{i.envGain.gain.setTargetAtTime(0,n,F.releaseTau),i.src.stop(n+F.releaseTailSec),i.released=!0}catch{}this.sustainedNotes.clear()}}setSoftPedal(e){this.softPedal=!!e}releaseAll(e=.06){const n=this.ctx.currentTime;for(const i of this.activeVoices.slice())this.forceStopVoice(i,n,e);this.activeVoices.length=0,this.liveNotes.clear(),this.sustainedNotes.clear()}}class _n{constructor(e,n){this.ctx=e,this.dest=n,this.started=!1,this.enabled=!1,this.master=e.createGain(),this.master.gain.value=0,this.master.connect(n),this.targetLevel=Math.pow(10,F.ambienceDb/20)}initNodes(){if(this.started)return;this.started=!0;const e=this.ctx.sampleRate,n=e*4,i=this.ctx.createBuffer(2,n,e);for(let u=0;u<2;u+=1){const a=i.getChannelData(u);let f=0;for(let p=0;p<n;p+=1){const v=Math.random()*2-1;f=(f+.02*v)/1.02,a[p]=f*2.8}const g=Math.floor(e*.08);for(let p=0;p<g;p+=1){const v=p/g;a[p]=a[p]*v+a[n-g+p]*(1-v)}}const o=this.ctx.createBufferSource();o.buffer=i,o.loop=!0;const s=this.ctx.createBiquadFilter();s.type="lowpass",s.frequency.value=650,s.Q.value=.7;const r=this.ctx.createOscillator();r.type="sine",r.frequency.value=.08;const l=this.ctx.createGain();l.gain.value=250,r.connect(l),l.connect(s.frequency);const h=this.ctx.createGain();h.gain.value=.65;const c=this.ctx.createOscillator();c.type="sine",c.frequency.value=.1;const d=this.ctx.createGain();d.gain.value=.325,c.connect(d),d.connect(h.gain),o.connect(s),s.connect(h),h.connect(this.master),o.start(),r.start(),c.start()}setEnabled(e){this.enabled=!!e,this.enabled&&this.initNodes();const n=this.ctx.currentTime;this.master.gain.setTargetAtTime(this.enabled?this.targetLevel:0,n,.35)}}const Gn="jiayu-music-bus",jt="jiayu-music-mutex";class zn{constructor(){this.ctx=null,this.sampler=null,this.ambience=null,this.masterGain=null,this.volume=.8,this.muted=!1,this.sleepFade=1,this.bus=typeof window.BroadcastChannel=="function"?new BroadcastChannel(Gn):null}async init(e){if(this.ctx&&this.sampler){this.ctx.state==="suspended"&&await this.ctx.resume();return}if(navigator.audioSession&&"type"in navigator.audioSession)try{navigator.audioSession.type="playback"}catch{}const n=window.AudioContext||window.webkitAudioContext;if(!n)throw new Error("NO_WEBAUDIO");this.ctx=new n({latencyHint:"playback"}),this.ctx.state==="suspended"&&await this.ctx.resume();const i=this.ctx.createGain(),o=this.ctx.createGain();o.gain.value=F.dry;const s=this.ctx.createGain();s.gain.value=F.wet;const r=this.ctx.createConvolver(),l=this.ctx.createDynamicsCompressor();l.threshold.value=F.compThreshold,l.ratio.value=F.compRatio,l.knee.value=F.compKnee,l.attack.value=F.compAttack,l.release.value=F.compRelease,this.masterGain=this.ctx.createGain(),this.applyMasterGain(),i.connect(o),i.connect(r),r.connect(s),o.connect(l),s.connect(l),l.connect(this.masterGain),this.masterGain.connect(this.ctx.destination),this.ambience=new _n(this.ctx,l);const[h,c]=await Promise.all([Nn(this.ctx),Hn(this.ctx,e)]);r.buffer=h,this.sampler=new Vn(this.ctx,i,c)}setVolume(e,n=this.muted){this.volume=Math.max(0,Math.min(1,e)),this.muted=!!n,this.applyMasterGain()}setSleepFade(e){this.sleepFade=Math.max(0,Math.min(1,e)),this.applyMasterGain()}applyMasterGain(){if(!this.masterGain||!this.ctx)return;const e=(this.muted?0:this.volume)*this.sleepFade;this.masterGain.gain.setTargetAtTime(e,this.ctx.currentTime,.04)}setAmbience(e){this.ambience&&this.ambience.setEnabled(e)}notifyPlayingMutex(){const e={source:"yechao",action:"play",ts:Date.now()};if(this.bus)try{this.bus.postMessage(e)}catch{}try{localStorage.setItem(jt,JSON.stringify(e))}catch{}}onExternalPlay(e){this.bus&&(this.bus.onmessage=n=>{n?.data?.source==="mini"&&n?.data?.action==="play"&&e()}),window.addEventListener("storage",n=>{if(!(n.key!==jt||!n.newValue))try{const i=JSON.parse(n.newValue);i?.source==="mini"&&i?.action==="play"&&e()}catch{}})}}class qn{constructor(){this.ctx=null,this.playing=!1,this.startCtx=0,this.songOffset=0,this.rate=1,this.latencyOffsetMs=0}attachContext(e){this.ctx=e}setLatencyOffsetMs(e){this.latencyOffsetMs=Number(e)||0}setRate(e){const n=e===.85?.85:1;if(n!==this.rate){if(this.playing&&this.ctx){const i=this.songAt(this.ctx.currentTime);this.songOffset=i,this.startCtx=this.ctx.currentTime}this.rate=n}}songAt(e){return this.playing?this.songOffset+(e-this.startCtx)*this.rate:this.songOffset}ctxAt(e){return this.startCtx+(e-this.songOffset)/this.rate}start(e=this.songOffset){this.ctx&&(this.songOffset=e,this.startCtx=this.ctx.currentTime,this.playing=!0)}pause(){!this.ctx||!this.playing||(this.songOffset=Math.max(0,this.songAt(this.ctx.currentTime)),this.playing=!1)}seek(e){this.songOffset=Math.max(-.5,e),this.playing&&this.ctx&&(this.startCtx=this.ctx.currentTime)}visualClockNow(){return performance.now()/1e3}visualSongTime(){if(!this.ctx||!this.playing)return this.songOffset;const e=typeof this.ctx.getOutputTimestamp=="function"?this.ctx.getOutputTimestamp():null,n=e&&e.contextTime!=null&&e.performanceTime!=null?e.contextTime+(performance.now()-e.performanceTime)/1e3:this.ctx.currentTime,i=this.ctx.outputLatency||this.ctx.baseLatency||0,o=this.latencyOffsetMs/1e3;return this.songAt(n-i-o)}}class Kn{constructor(e,n){this.clock=e,this.sampler=n,this.notes=[],this.cursor=0,this.running=!1,this.worker=new Worker(new URL("/music/assets/ticker.worker-DsbCND7J.js",import.meta.url),{type:"module"}),this.worker.onmessage=()=>this.tick()}setSong(e){this.notes=e?e.notes:[],this.cursor=0}findCursorForTime(e){const n=this.notes;let i=0,o=n.length;for(;i<o;){const s=i+o>>>1;n[s].t<e?i=s+1:o=s}return i}start(e=this.clock.songOffset){this.cursor=this.findCursorForTime(e),this.clock.start(e),this.running=!0,this.worker.postMessage({cmd:"start",intervalMs:te.tickMs}),this.tick()}pause(){this.running=!1,this.worker.postMessage({cmd:"stop"}),this.clock.pause(),this.sampler.releaseAll(te.seekFadeTau)}seek(e){const n=this.running;this.sampler.releaseAll(te.seekFadeTau),this.clock.seek(e),this.cursor=this.findCursorForTime(e),n&&this.tick()}tick(){if(!this.running||!this.clock.ctx||!this.notes.length)return;const e=document.hidden?te.lookaheadHidden:te.lookahead,n=this.clock.songAt(this.clock.ctx.currentTime+e);for(;this.cursor<this.notes.length;){const i=this.notes[this.cursor];if(i.t>=n)break;const o=Math.max(this.clock.ctx.currentTime+.002,this.clock.ctxAt(i.t)),s=Math.max(o+.03,this.clock.ctxAt(i.soundEnd));this.sampler.triggerScheduledNote(i.midi,i.vel,o,s),this.cursor+=1}}dispose(){this.worker.postMessage({cmd:"stop"}),this.worker.terminate()}}var Ee=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};function Wn(t){if(t.__esModule)return t;var e=t.default;if(typeof e=="function"){var n=function i(){return this instanceof i?Reflect.construct(e,arguments,this.constructor):e.apply(this,arguments)};n.prototype=e.prototype}else n={};return Object.defineProperty(n,"__esModule",{value:!0}),Object.keys(t).forEach(function(i){var o=Object.getOwnPropertyDescriptor(t,i);Object.defineProperty(n,i,o.get?o:{enumerable:!0,get:function(){return t[i]}})}),n}var un={},ft={};function $n(t){var e=new J(t),n=e.readChunk();if(n.id!="MThd")throw"Bad MIDI file.  Expected 'MHdr', got: '"+n.id+"'";for(var i=jn(n.data),o=[],s=0;!e.eof()&&s<i.numTracks;s++){var r=e.readChunk();if(r.id!="MTrk")throw"Bad MIDI file.  Expected 'MTrk', got: '"+r.id+"'";var l=Yn(r.data);o.push(l)}return{header:i,tracks:o}}function jn(t){var e=new J(t),n=e.readUInt16(),i=e.readUInt16(),o={format:n,numTracks:i},s=e.readUInt16();return s&32768?(o.framesPerSecond=256-(s>>8),o.ticksPerFrame=s&255):o.ticksPerBeat=s,o}function Yn(t){for(var e=new J(t),n=[];!e.eof();){var i=s();n.push(i)}return n;var o;function s(){var r={};r.deltaTime=e.readVarInt();var l=e.readUInt8();if((l&240)===240)if(l===255){r.meta=!0;var h=e.readUInt8(),c=e.readVarInt();switch(h){case 0:if(r.type="sequenceNumber",c!==2)throw"Expected length for sequenceNumber event is 2, got "+c;return r.number=e.readUInt16(),r;case 1:return r.type="text",r.text=e.readString(c),r;case 2:return r.type="copyrightNotice",r.text=e.readString(c),r;case 3:return r.type="trackName",r.text=e.readString(c),r;case 4:return r.type="instrumentName",r.text=e.readString(c),r;case 5:return r.type="lyrics",r.text=e.readString(c),r;case 6:return r.type="marker",r.text=e.readString(c),r;case 7:return r.type="cuePoint",r.text=e.readString(c),r;case 32:if(r.type="channelPrefix",c!=1)throw"Expected length for channelPrefix event is 1, got "+c;return r.channel=e.readUInt8(),r;case 33:if(r.type="portPrefix",c!=1)throw"Expected length for portPrefix event is 1, got "+c;return r.port=e.readUInt8(),r;case 47:if(r.type="endOfTrack",c!=0)throw"Expected length for endOfTrack event is 0, got "+c;return r;case 81:if(r.type="setTempo",c!=3)throw"Expected length for setTempo event is 3, got "+c;return r.microsecondsPerBeat=e.readUInt24(),r;case 84:if(r.type="smpteOffset",c!=5)throw"Expected length for smpteOffset event is 5, got "+c;var d=e.readUInt8(),u={0:24,32:25,64:29,96:30};return r.frameRate=u[d&96],r.hour=d&31,r.min=e.readUInt8(),r.sec=e.readUInt8(),r.frame=e.readUInt8(),r.subFrame=e.readUInt8(),r;case 88:if(r.type="timeSignature",c!=2&&c!=4)throw"Expected length for timeSignature event is 4 or 2, got "+c;return r.numerator=e.readUInt8(),r.denominator=1<<e.readUInt8(),c===4?(r.metronome=e.readUInt8(),r.thirtyseconds=e.readUInt8()):(r.metronome=36,r.thirtyseconds=8),r;case 89:if(r.type="keySignature",c!=2)throw"Expected length for keySignature event is 2, got "+c;return r.key=e.readInt8(),r.scale=e.readUInt8(),r;case 127:return r.type="sequencerSpecific",r.data=e.readBytes(c),r;default:return r.type="unknownMeta",r.data=e.readBytes(c),r.metatypeByte=h,r}}else if(l==240){r.type="sysEx";var c=e.readVarInt();return r.data=e.readBytes(c),r}else if(l==247){r.type="endSysEx";var c=e.readVarInt();return r.data=e.readBytes(c),r}else throw"Unrecognised MIDI event type byte: "+l;else{var a;if(l&128)a=e.readUInt8(),o=l;else{if(o===null)throw"Running status byte encountered before status byte";a=l,l=o,r.running=!0}var f=l>>4;switch(r.channel=l&15,f){case 8:return r.type="noteOff",r.noteNumber=a,r.velocity=e.readUInt8(),r;case 9:var g=e.readUInt8();return r.type=g===0?"noteOff":"noteOn",r.noteNumber=a,r.velocity=g,g===0&&(r.byte9=!0),r;case 10:return r.type="noteAftertouch",r.noteNumber=a,r.amount=e.readUInt8(),r;case 11:return r.type="controller",r.controllerType=a,r.value=e.readUInt8(),r;case 12:return r.type="programChange",r.programNumber=a,r;case 13:return r.type="channelAftertouch",r.amount=a,r;case 14:return r.type="pitchBend",r.value=a+(e.readUInt8()<<7)-8192,r;default:throw"Unrecognised MIDI event type: "+f}}}}function J(t){this.buffer=t,this.bufferLen=this.buffer.length,this.pos=0}J.prototype.eof=function(){return this.pos>=this.bufferLen};J.prototype.readUInt8=function(){var t=this.buffer[this.pos];return this.pos+=1,t};J.prototype.readInt8=function(){var t=this.readUInt8();return t&128?t-256:t};J.prototype.readUInt16=function(){var t=this.readUInt8(),e=this.readUInt8();return(t<<8)+e};J.prototype.readInt16=function(){var t=this.readUInt16();return t&32768?t-65536:t};J.prototype.readUInt24=function(){var t=this.readUInt8(),e=this.readUInt8(),n=this.readUInt8();return(t<<16)+(e<<8)+n};J.prototype.readInt24=function(){var t=this.readUInt24();return t&8388608?t-16777216:t};J.prototype.readUInt32=function(){var t=this.readUInt8(),e=this.readUInt8(),n=this.readUInt8(),i=this.readUInt8();return(t<<24)+(e<<16)+(n<<8)+i};J.prototype.readBytes=function(t){var e=this.buffer.slice(this.pos,this.pos+t);return this.pos+=t,e};J.prototype.readString=function(t){var e=this.readBytes(t);return String.fromCharCode.apply(null,e)};J.prototype.readVarInt=function(){for(var t=0;!this.eof();){var e=this.readUInt8();if(e&128)t+=e&127,t<<=7;else return t+e}return t};J.prototype.readChunk=function(){var t=this.readString(4),e=this.readUInt32(),n=this.readBytes(e);return{id:t,length:e,data:n}};var Xn=$n;function Jn(t,e){if(typeof t!="object")throw"Invalid MIDI data";e=e||{};var n=t.header||{},i=t.tracks||[],o,s=i.length,r=new z;for(Zn(r,n,s),o=0;o<s;o++)Qn(r,i[o],e);return r.buffer}function Zn(t,e,n){var i=e.format==null?1:e.format,o=128;e.timeDivision?o=e.timeDivision:e.ticksPerFrame&&e.framesPerSecond?o=-(e.framesPerSecond&255)<<8|e.ticksPerFrame&255:e.ticksPerBeat&&(o=e.ticksPerBeat&32767);var s=new z;s.writeUInt16(i),s.writeUInt16(n),s.writeUInt16(o),t.writeChunk("MThd",s.buffer)}function Qn(t,e,n){var i=new z,o,s=e.length,r=null;for(o=0;o<s;o++)(n.running===!1||!n.running&&!e[o].running)&&(r=null),r=ei(i,e[o],r,n.useByte9ForNoteOff);t.writeChunk("MTrk",i.buffer)}function ei(t,e,n,i){var o=e.type,s=e.deltaTime,r=e.text||"",l=e.data||[],h=null;switch(t.writeVarInt(s),o){case"sequenceNumber":t.writeUInt8(255),t.writeUInt8(0),t.writeVarInt(2),t.writeUInt16(e.number);break;case"text":t.writeUInt8(255),t.writeUInt8(1),t.writeVarInt(r.length),t.writeString(r);break;case"copyrightNotice":t.writeUInt8(255),t.writeUInt8(2),t.writeVarInt(r.length),t.writeString(r);break;case"trackName":t.writeUInt8(255),t.writeUInt8(3),t.writeVarInt(r.length),t.writeString(r);break;case"instrumentName":t.writeUInt8(255),t.writeUInt8(4),t.writeVarInt(r.length),t.writeString(r);break;case"lyrics":t.writeUInt8(255),t.writeUInt8(5),t.writeVarInt(r.length),t.writeString(r);break;case"marker":t.writeUInt8(255),t.writeUInt8(6),t.writeVarInt(r.length),t.writeString(r);break;case"cuePoint":t.writeUInt8(255),t.writeUInt8(7),t.writeVarInt(r.length),t.writeString(r);break;case"channelPrefix":t.writeUInt8(255),t.writeUInt8(32),t.writeVarInt(1),t.writeUInt8(e.channel);break;case"portPrefix":t.writeUInt8(255),t.writeUInt8(33),t.writeVarInt(1),t.writeUInt8(e.port);break;case"endOfTrack":t.writeUInt8(255),t.writeUInt8(47),t.writeVarInt(0);break;case"setTempo":t.writeUInt8(255),t.writeUInt8(81),t.writeVarInt(3),t.writeUInt24(e.microsecondsPerBeat);break;case"smpteOffset":t.writeUInt8(255),t.writeUInt8(84),t.writeVarInt(5);var c={24:0,25:32,29:64,30:96},d=e.hour&31|c[e.frameRate];t.writeUInt8(d),t.writeUInt8(e.min),t.writeUInt8(e.sec),t.writeUInt8(e.frame),t.writeUInt8(e.subFrame);break;case"timeSignature":t.writeUInt8(255),t.writeUInt8(88),t.writeVarInt(4),t.writeUInt8(e.numerator);var u=Math.floor(Math.log(e.denominator)/Math.LN2)&255;t.writeUInt8(u),t.writeUInt8(e.metronome),t.writeUInt8(e.thirtyseconds||8);break;case"keySignature":t.writeUInt8(255),t.writeUInt8(89),t.writeVarInt(2),t.writeInt8(e.key),t.writeUInt8(e.scale);break;case"sequencerSpecific":t.writeUInt8(255),t.writeUInt8(127),t.writeVarInt(l.length),t.writeBytes(l);break;case"unknownMeta":e.metatypeByte!=null&&(t.writeUInt8(255),t.writeUInt8(e.metatypeByte),t.writeVarInt(l.length),t.writeBytes(l));break;case"sysEx":t.writeUInt8(240),t.writeVarInt(l.length),t.writeBytes(l);break;case"endSysEx":t.writeUInt8(247),t.writeVarInt(l.length),t.writeBytes(l);break;case"noteOff":var a=i!==!1&&e.byte9||i&&e.velocity==0?144:128;h=a|e.channel,h!==n&&t.writeUInt8(h),t.writeUInt8(e.noteNumber),t.writeUInt8(e.velocity);break;case"noteOn":h=144|e.channel,h!==n&&t.writeUInt8(h),t.writeUInt8(e.noteNumber),t.writeUInt8(e.velocity);break;case"noteAftertouch":h=160|e.channel,h!==n&&t.writeUInt8(h),t.writeUInt8(e.noteNumber),t.writeUInt8(e.amount);break;case"controller":h=176|e.channel,h!==n&&t.writeUInt8(h),t.writeUInt8(e.controllerType),t.writeUInt8(e.value);break;case"programChange":h=192|e.channel,h!==n&&t.writeUInt8(h),t.writeUInt8(e.programNumber);break;case"channelAftertouch":h=208|e.channel,h!==n&&t.writeUInt8(h),t.writeUInt8(e.amount);break;case"pitchBend":h=224|e.channel,h!==n&&t.writeUInt8(h);var f=8192+e.value,g=f&127,p=f>>7&127;t.writeUInt8(g),t.writeUInt8(p);break;default:throw"Unrecognized event type: "+o}return h}function z(){this.buffer=[]}z.prototype.writeUInt8=function(t){this.buffer.push(t&255)};z.prototype.writeInt8=z.prototype.writeUInt8;z.prototype.writeUInt16=function(t){var e=t>>8&255,n=t&255;this.writeUInt8(e),this.writeUInt8(n)};z.prototype.writeInt16=z.prototype.writeUInt16;z.prototype.writeUInt24=function(t){var e=t>>16&255,n=t>>8&255,i=t&255;this.writeUInt8(e),this.writeUInt8(n),this.writeUInt8(i)};z.prototype.writeInt24=z.prototype.writeUInt24;z.prototype.writeUInt32=function(t){var e=t>>24&255,n=t>>16&255,i=t>>8&255,o=t&255;this.writeUInt8(e),this.writeUInt8(n),this.writeUInt8(i),this.writeUInt8(o)};z.prototype.writeInt32=z.prototype.writeUInt32;z.prototype.writeBytes=function(t){this.buffer=this.buffer.concat(Array.prototype.slice.call(t,0))};z.prototype.writeString=function(t){var e,n=t.length,i=[];for(e=0;e<n;e++)i.push(t.codePointAt(e));this.writeBytes(i)};z.prototype.writeVarInt=function(t){if(t<0)throw"Cannot write negative variable-length integer";if(t<=127)this.writeUInt8(t);else{var e=t,n=[];for(n.push(e&127),e>>=7;e;){var i=e&127|128;n.push(i),e>>=7}this.writeBytes(n.reverse())}};z.prototype.writeChunk=function(t,e){this.writeString(t),this.writeUInt32(e.length),this.writeBytes(e)};var ti=Jn;ft.parseMidi=Xn;ft.writeMidi=ti;var ot={},we={};Object.defineProperty(we,"__esModule",{value:!0});we.insert=we.search=void 0;function hn(t,e,n){n===void 0&&(n="ticks");var i=0,o=t.length,s=o;if(o>0&&t[o-1][n]<=e)return o-1;for(;i<s;){var r=Math.floor(i+(s-i)/2),l=t[r],h=t[r+1];if(l[n]===e){for(var c=r;c<t.length;c++){var d=t[c];d[n]===e&&(r=c)}return r}else{if(l[n]<e&&h[n]>e)return r;l[n]>e?s=r:l[n]<e&&(i=r+1)}}return-1}we.search=hn;function ni(t,e,n){if(n===void 0&&(n="ticks"),t.length){var i=hn(t,e[n],n);t.splice(i+1,0,e)}else t.push(e)}we.insert=ni;(function(t){Object.defineProperty(t,"__esModule",{value:!0}),t.Header=t.keySignatureKeys=void 0;var e=we,n=new WeakMap;t.keySignatureKeys=["Cb","Gb","Db","Ab","Eb","Bb","F","C","G","D","A","E","B","F#","C#"];var i=function(){function o(s){var r=this;if(this.tempos=[],this.timeSignatures=[],this.keySignatures=[],this.meta=[],this.name="",n.set(this,480),s){n.set(this,s.header.ticksPerBeat),s.tracks.forEach(function(h){h.forEach(function(c){c.meta&&(c.type==="timeSignature"?r.timeSignatures.push({ticks:c.absoluteTime,timeSignature:[c.numerator,c.denominator]}):c.type==="setTempo"?r.tempos.push({bpm:6e7/c.microsecondsPerBeat,ticks:c.absoluteTime}):c.type==="keySignature"&&r.keySignatures.push({key:t.keySignatureKeys[c.key+7],scale:c.scale===0?"major":"minor",ticks:c.absoluteTime}))})});var l=0;s.tracks[0].forEach(function(h){l+=h.deltaTime,h.meta&&(h.type==="trackName"?r.name=h.text:(h.type==="text"||h.type==="cuePoint"||h.type==="marker"||h.type==="lyrics")&&r.meta.push({text:h.text,ticks:l,type:h.type}))}),this.update()}}return o.prototype.update=function(){var s=this,r=0,l=0;this.tempos.sort(function(h,c){return h.ticks-c.ticks}),this.tempos.forEach(function(h,c){var d=c>0?s.tempos[c-1].bpm:s.tempos[0].bpm,u=h.ticks/s.ppq-l,a=60/d*u;h.time=a+r,r=h.time,l+=u}),this.timeSignatures.sort(function(h,c){return h.ticks-c.ticks}),this.timeSignatures.forEach(function(h,c){var d=c>0?s.timeSignatures[c-1]:s.timeSignatures[0],u=(h.ticks-d.ticks)/s.ppq,a=u/d.timeSignature[0]/(d.timeSignature[1]/4);d.measures=d.measures||0,h.measures=a+d.measures})},o.prototype.ticksToSeconds=function(s){var r=(0,e.search)(this.tempos,s);if(r!==-1){var l=this.tempos[r],h=l.time,c=(s-l.ticks)/this.ppq;return h+60/l.bpm*c}else{var d=s/this.ppq;return 60/120*d}},o.prototype.ticksToMeasures=function(s){var r=(0,e.search)(this.timeSignatures,s);if(r!==-1){var l=this.timeSignatures[r],h=(s-l.ticks)/this.ppq;return l.measures+h/(l.timeSignature[0]/l.timeSignature[1])/4}else return s/this.ppq/4},Object.defineProperty(o.prototype,"ppq",{get:function(){return n.get(this)},enumerable:!1,configurable:!0}),o.prototype.secondsToTicks=function(s){var r=(0,e.search)(this.tempos,s,"time");if(r!==-1){var l=this.tempos[r],h=l.time,c=s-h,d=c/(60/l.bpm);return Math.round(l.ticks+d*this.ppq)}else{var u=s/.5;return Math.round(u*this.ppq)}},o.prototype.toJSON=function(){return{keySignatures:this.keySignatures,meta:this.meta,name:this.name,ppq:this.ppq,tempos:this.tempos.map(function(s){return{bpm:s.bpm,ticks:s.ticks}}),timeSignatures:this.timeSignatures}},o.prototype.fromJSON=function(s){this.name=s.name,this.tempos=s.tempos.map(function(r){return Object.assign({},r)}),this.timeSignatures=s.timeSignatures.map(function(r){return Object.assign({},r)}),this.keySignatures=s.keySignatures.map(function(r){return Object.assign({},r)}),this.meta=s.meta.map(function(r){return Object.assign({},r)}),n.set(this,s.ppq),this.update()},o.prototype.setTempo=function(s){this.tempos=[{bpm:s,ticks:0}],this.update()},o}();t.Header=i})(ot);var Ge={},Ot={};(function(t){Object.defineProperty(t,"__esModule",{value:!0}),t.ControlChange=t.controlChangeIds=t.controlChangeNames=void 0,t.controlChangeNames={1:"modulationWheel",2:"breath",4:"footController",5:"portamentoTime",7:"volume",8:"balance",10:"pan",64:"sustain",65:"portamentoTime",66:"sostenuto",67:"softPedal",68:"legatoFootswitch",84:"portamentoControl"},t.controlChangeIds=Object.keys(t.controlChangeNames).reduce(function(o,s){return o[t.controlChangeNames[s]]=s,o},{});var e=new WeakMap,n=new WeakMap,i=function(){function o(s,r){e.set(this,r),n.set(this,s.controllerType),this.ticks=s.absoluteTime,this.value=s.value}return Object.defineProperty(o.prototype,"number",{get:function(){return n.get(this)},enumerable:!1,configurable:!0}),Object.defineProperty(o.prototype,"name",{get:function(){return t.controlChangeNames[this.number]?t.controlChangeNames[this.number]:null},enumerable:!1,configurable:!0}),Object.defineProperty(o.prototype,"time",{get:function(){var s=e.get(this);return s.ticksToSeconds(this.ticks)},set:function(s){var r=e.get(this);this.ticks=r.secondsToTicks(s)},enumerable:!1,configurable:!0}),o.prototype.toJSON=function(){return{number:this.number,ticks:this.ticks,time:this.time,value:this.value}},o}();t.ControlChange=i})(Ot);var pt={};Object.defineProperty(pt,"__esModule",{value:!0});pt.createControlChanges=void 0;var Xe=Ot;function ii(){return new Proxy({},{get:function(t,e){if(t[e])return t[e];if(Xe.controlChangeIds.hasOwnProperty(e))return t[Xe.controlChangeIds[e]]},set:function(t,e,n){return Xe.controlChangeIds.hasOwnProperty(e)?t[Xe.controlChangeIds[e]]=n:t[e]=n,!0}})}pt.createControlChanges=ii;var mt={};Object.defineProperty(mt,"__esModule",{value:!0});mt.PitchBend=void 0;var Mt=new WeakMap,oi=function(){function t(e,n){Mt.set(this,n),this.ticks=e.absoluteTime,this.value=e.value}return Object.defineProperty(t.prototype,"time",{get:function(){var e=Mt.get(this);return e.ticksToSeconds(this.ticks)},set:function(e){var n=Mt.get(this);this.ticks=n.secondsToTicks(e)},enumerable:!1,configurable:!0}),t.prototype.toJSON=function(){return{ticks:this.ticks,time:this.time,value:this.value}},t}();mt.PitchBend=oi;var gt={},pe={};Object.defineProperty(pe,"__esModule",{value:!0});pe.DrumKitByPatchID=pe.InstrumentFamilyByID=pe.instrumentByPatchID=void 0;pe.instrumentByPatchID=["acoustic grand piano","bright acoustic piano","electric grand piano","honky-tonk piano","electric piano 1","electric piano 2","harpsichord","clavi","celesta","glockenspiel","music box","vibraphone","marimba","xylophone","tubular bells","dulcimer","drawbar organ","percussive organ","rock organ","church organ","reed organ","accordion","harmonica","tango accordion","acoustic guitar (nylon)","acoustic guitar (steel)","electric guitar (jazz)","electric guitar (clean)","electric guitar (muted)","overdriven guitar","distortion guitar","guitar harmonics","acoustic bass","electric bass (finger)","electric bass (pick)","fretless bass","slap bass 1","slap bass 2","synth bass 1","synth bass 2","violin","viola","cello","contrabass","tremolo strings","pizzicato strings","orchestral harp","timpani","string ensemble 1","string ensemble 2","synthstrings 1","synthstrings 2","choir aahs","voice oohs","synth voice","orchestra hit","trumpet","trombone","tuba","muted trumpet","french horn","brass section","synthbrass 1","synthbrass 2","soprano sax","alto sax","tenor sax","baritone sax","oboe","english horn","bassoon","clarinet","piccolo","flute","recorder","pan flute","blown bottle","shakuhachi","whistle","ocarina","lead 1 (square)","lead 2 (sawtooth)","lead 3 (calliope)","lead 4 (chiff)","lead 5 (charang)","lead 6 (voice)","lead 7 (fifths)","lead 8 (bass + lead)","pad 1 (new age)","pad 2 (warm)","pad 3 (polysynth)","pad 4 (choir)","pad 5 (bowed)","pad 6 (metallic)","pad 7 (halo)","pad 8 (sweep)","fx 1 (rain)","fx 2 (soundtrack)","fx 3 (crystal)","fx 4 (atmosphere)","fx 5 (brightness)","fx 6 (goblins)","fx 7 (echoes)","fx 8 (sci-fi)","sitar","banjo","shamisen","koto","kalimba","bag pipe","fiddle","shanai","tinkle bell","agogo","steel drums","woodblock","taiko drum","melodic tom","synth drum","reverse cymbal","guitar fret noise","breath noise","seashore","bird tweet","telephone ring","helicopter","applause","gunshot"];pe.InstrumentFamilyByID=["piano","chromatic percussion","organ","guitar","bass","strings","ensemble","brass","reed","pipe","synth lead","synth pad","synth effects","world","percussive","sound effects"];pe.DrumKitByPatchID={0:"standard kit",8:"room kit",16:"power kit",24:"electronic kit",25:"tr-808 kit",32:"jazz kit",40:"brush kit",48:"orchestra kit",56:"sound fx kit"};Object.defineProperty(gt,"__esModule",{value:!0});gt.Instrument=void 0;var Je=pe,Yt=new WeakMap,si=function(){function t(e,n){if(this.number=0,Yt.set(this,n),this.number=0,e){var i=e.find(function(o){return o.type==="programChange"});i&&(this.number=i.programNumber)}}return Object.defineProperty(t.prototype,"name",{get:function(){return this.percussion?Je.DrumKitByPatchID[this.number]:Je.instrumentByPatchID[this.number]},set:function(e){var n=Je.instrumentByPatchID.indexOf(e);n!==-1&&(this.number=n)},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"family",{get:function(){return this.percussion?"drums":Je.InstrumentFamilyByID[Math.floor(this.number/8)]},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"percussion",{get:function(){var e=Yt.get(this);return e.channel===9},enumerable:!1,configurable:!0}),t.prototype.toJSON=function(){return{family:this.family,number:this.number,name:this.name}},t.prototype.fromJSON=function(e){this.number=e.number},t}();gt.Instrument=si;var yt={};Object.defineProperty(yt,"__esModule",{value:!0});yt.Note=void 0;function ri(t){var e=Math.floor(t/12)-1;return dn(t)+e.toString()}function dn(t){var e=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],n=t%12;return e[n]}function ai(t){var e=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];return e.indexOf(t)}var ci=function(){var t=/^([a-g]{1}(?:b|#|x|bb)?)(-?[0-9]+)/i,e={cbb:-2,cb:-1,c:0,"c#":1,cx:2,dbb:0,db:1,d:2,"d#":3,dx:4,ebb:2,eb:3,e:4,"e#":5,ex:6,fbb:3,fb:4,f:5,"f#":6,fx:7,gbb:5,gb:6,g:7,"g#":8,gx:9,abb:7,ab:8,a:9,"a#":10,ax:11,bbb:9,bb:10,b:11,"b#":12,bx:13};return function(n){var i=t.exec(n),o=i[1],s=i[2],r=e[o.toLowerCase()];return r+(parseInt(s,10)+1)*12}}(),ke=new WeakMap,li=function(){function t(e,n,i){ke.set(this,i),this.midi=e.midi,this.velocity=e.velocity,this.noteOffVelocity=n.velocity,this.ticks=e.ticks,this.durationTicks=n.ticks-e.ticks}return Object.defineProperty(t.prototype,"name",{get:function(){return ri(this.midi)},set:function(e){this.midi=ci(e)},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"octave",{get:function(){return Math.floor(this.midi/12)-1},set:function(e){var n=e-this.octave;this.midi+=n*12},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"pitch",{get:function(){return dn(this.midi)},set:function(e){this.midi=12*(this.octave+1)+ai(e)},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"duration",{get:function(){var e=ke.get(this);return e.ticksToSeconds(this.ticks+this.durationTicks)-e.ticksToSeconds(this.ticks)},set:function(e){var n=ke.get(this),i=n.secondsToTicks(this.time+e);this.durationTicks=i-this.ticks},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"time",{get:function(){var e=ke.get(this);return e.ticksToSeconds(this.ticks)},set:function(e){var n=ke.get(this);this.ticks=n.secondsToTicks(e)},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"bars",{get:function(){var e=ke.get(this);return e.ticksToMeasures(this.ticks)},enumerable:!1,configurable:!0}),t.prototype.toJSON=function(){return{duration:this.duration,durationTicks:this.durationTicks,midi:this.midi,name:this.name,ticks:this.ticks,time:this.time,velocity:this.velocity}},t}();yt.Note=li;Object.defineProperty(Ge,"__esModule",{value:!0});Ge.Track=void 0;var At=we,ui=Ot,hi=pt,di=mt,Xt=gt,fi=yt,Ze=new WeakMap,pi=function(){function t(e,n){var i=this;if(this.name="",this.notes=[],this.controlChanges=(0,hi.createControlChanges)(),this.pitchBends=[],Ze.set(this,n),e){var o=e.find(function(a){return a.type==="trackName"});this.name=o?o.text:""}if(this.instrument=new Xt.Instrument(e,this),this.channel=0,e){for(var s=e.filter(function(a){return a.type==="noteOn"}),r=e.filter(function(a){return a.type==="noteOff"}),l=function(){var a=s.shift();h.channel=a.channel;var f=r.findIndex(function(p){return p.noteNumber===a.noteNumber&&p.absoluteTime>=a.absoluteTime});if(f!==-1){var g=r.splice(f,1)[0];h.addNote({durationTicks:g.absoluteTime-a.absoluteTime,midi:a.noteNumber,noteOffVelocity:g.velocity/127,ticks:a.absoluteTime,velocity:a.velocity/127})}},h=this;s.length;)l();var c=e.filter(function(a){return a.type==="controller"});c.forEach(function(a){i.addCC({number:a.controllerType,ticks:a.absoluteTime,value:a.value/127})});var d=e.filter(function(a){return a.type==="pitchBend"});d.forEach(function(a){i.addPitchBend({ticks:a.absoluteTime,value:a.value/Math.pow(2,13)})});var u=e.find(function(a){return a.type==="endOfTrack"});this.endOfTrackTicks=u!==void 0?u.absoluteTime:void 0}}return t.prototype.addNote=function(e){var n=Ze.get(this),i=new fi.Note({midi:0,ticks:0,velocity:1},{ticks:0,velocity:0},n);return Object.assign(i,e),(0,At.insert)(this.notes,i,"ticks"),this},t.prototype.addCC=function(e){var n=Ze.get(this),i=new ui.ControlChange({controllerType:e.number},n);return delete e.number,Object.assign(i,e),Array.isArray(this.controlChanges[i.number])||(this.controlChanges[i.number]=[]),(0,At.insert)(this.controlChanges[i.number],i,"ticks"),this},t.prototype.addPitchBend=function(e){var n=Ze.get(this),i=new di.PitchBend({},n);return Object.assign(i,e),(0,At.insert)(this.pitchBends,i,"ticks"),this},Object.defineProperty(t.prototype,"duration",{get:function(){if(!this.notes.length)return 0;for(var e=this.notes[this.notes.length-1].time+this.notes[this.notes.length-1].duration,n=0;n<this.notes.length-1;n++){var i=this.notes[n].time+this.notes[n].duration;e<i&&(e=i)}return e},enumerable:!1,configurable:!0}),Object.defineProperty(t.prototype,"durationTicks",{get:function(){if(!this.notes.length)return 0;for(var e=this.notes[this.notes.length-1].ticks+this.notes[this.notes.length-1].durationTicks,n=0;n<this.notes.length-1;n++){var i=this.notes[n].ticks+this.notes[n].durationTicks;e<i&&(e=i)}return e},enumerable:!1,configurable:!0}),t.prototype.fromJSON=function(e){var n=this;this.name=e.name,this.channel=e.channel,this.instrument=new Xt.Instrument(void 0,this),this.instrument.fromJSON(e.instrument),e.endOfTrackTicks!==void 0&&(this.endOfTrackTicks=e.endOfTrackTicks);for(var i in e.controlChanges)e.controlChanges[i]&&e.controlChanges[i].forEach(function(o){n.addCC({number:o.number,ticks:o.ticks,value:o.value})});e.notes.forEach(function(o){n.addNote({durationTicks:o.durationTicks,midi:o.midi,ticks:o.ticks,velocity:o.velocity})})},t.prototype.toJSON=function(){for(var e={},n=0;n<127;n++)this.controlChanges.hasOwnProperty(n)&&(e[n]=this.controlChanges[n].map(function(o){return o.toJSON()}));var i={channel:this.channel,controlChanges:e,pitchBends:this.pitchBends.map(function(o){return o.toJSON()}),instrument:this.instrument.toJSON(),name:this.name,notes:this.notes.map(function(o){return o.toJSON()})};return this.endOfTrackTicks!==void 0&&(i.endOfTrackTicks=this.endOfTrackTicks),i},t}();Ge.Track=pi;var vt={};function mi(t){var e=[];return fn(t,e),e}function fn(t,e){for(var n=0;n<t.length;n++){var i=t[n];Array.isArray(i)?fn(i,e):e.push(i)}}const gi=Object.freeze(Object.defineProperty({__proto__:null,flatten:mi},Symbol.toStringTag,{value:"Module"})),yi=Wn(gi);var he=Ee&&Ee.__spreadArray||function(t,e,n){if(n||arguments.length===2)for(var i=0,o=e.length,s;i<o;i++)(s||!(i in e))&&(s||(s=Array.prototype.slice.call(e,0,i)),s[i]=e[i]);return t.concat(s||Array.prototype.slice.call(e))};Object.defineProperty(vt,"__esModule",{value:!0});vt.encode=void 0;var vi=ft,xi=ot,bi=yi;function wi(t,e){return[{absoluteTime:t.ticks,channel:e,deltaTime:0,noteNumber:t.midi,type:"noteOn",velocity:Math.floor(t.velocity*127)},{absoluteTime:t.ticks+t.durationTicks,channel:e,deltaTime:0,noteNumber:t.midi,type:"noteOff",velocity:Math.floor(t.noteOffVelocity*127)}]}function Ti(t){return(0,bi.flatten)(t.notes.map(function(e){return wi(e,t.channel)}))}function Si(t,e){return{absoluteTime:t.ticks,channel:e,controllerType:t.number,deltaTime:0,type:"controller",value:Math.floor(t.value*127)}}function ki(t){for(var e=[],n=0;n<127;n++)t.controlChanges.hasOwnProperty(n)&&t.controlChanges[n].forEach(function(i){e.push(Si(i,t.channel))});return e}function Ci(t,e){return{absoluteTime:t.ticks,channel:e,deltaTime:0,type:"pitchBend",value:t.value}}function Mi(t){var e=[];return t.pitchBends.forEach(function(n){e.push(Ci(n,t.channel))}),e}function Ai(t){return{absoluteTime:0,channel:t.channel,deltaTime:0,programNumber:t.instrument.number,type:"programChange"}}function Ei(t){return{absoluteTime:0,deltaTime:0,meta:!0,text:t,type:"trackName"}}function Li(t){return{absoluteTime:t.ticks,deltaTime:0,meta:!0,microsecondsPerBeat:Math.floor(6e7/t.bpm),type:"setTempo"}}function Ui(t){return{absoluteTime:t.ticks,deltaTime:0,denominator:t.timeSignature[1],meta:!0,metronome:24,numerator:t.timeSignature[0],thirtyseconds:8,type:"timeSignature"}}function Ii(t){var e=xi.keySignatureKeys.indexOf(t.key);return{absoluteTime:t.ticks,deltaTime:0,key:e+7,meta:!0,scale:t.scale==="major"?0:1,type:"keySignature"}}function Pi(t){return{absoluteTime:t.ticks,deltaTime:0,meta:!0,text:t.text,type:t.type}}function Oi(t){var e={header:{format:1,numTracks:t.tracks.length+1,ticksPerBeat:t.header.ppq},tracks:he([he(he(he(he([{absoluteTime:0,deltaTime:0,meta:!0,text:t.header.name,type:"trackName"}],t.header.keySignatures.map(function(n){return Ii(n)}),!0),t.header.meta.map(function(n){return Pi(n)}),!0),t.header.tempos.map(function(n){return Li(n)}),!0),t.header.timeSignatures.map(function(n){return Ui(n)}),!0)],t.tracks.map(function(n){return he(he(he([Ei(n.name),Ai(n)],Ti(n),!0),ki(n),!0),Mi(n),!0)}),!0)};return e.tracks=e.tracks.map(function(n){n=n.sort(function(o,s){return o.absoluteTime-s.absoluteTime});var i=0;return n.forEach(function(o){o.deltaTime=o.absoluteTime-i,i=o.absoluteTime,delete o.absoluteTime}),n.push({deltaTime:0,meta:!0,type:"endOfTrack"}),n}),new Uint8Array((0,vi.writeMidi)(e))}vt.encode=Oi;(function(t){var e=Ee&&Ee.__awaiter||function(u,a,f,g){function p(v){return v instanceof f?v:new f(function(E){E(v)})}return new(f||(f=Promise))(function(v,E){function k(M){try{b(g.next(M))}catch(j){E(j)}}function B(M){try{b(g.throw(M))}catch(j){E(j)}}function b(M){M.done?v(M.value):p(M.value).then(k,B)}b((g=g.apply(u,a||[])).next())})},n=Ee&&Ee.__generator||function(u,a){var f={label:0,sent:function(){if(v[0]&1)throw v[1];return v[1]},trys:[],ops:[]},g,p,v,E;return E={next:k(0),throw:k(1),return:k(2)},typeof Symbol=="function"&&(E[Symbol.iterator]=function(){return this}),E;function k(b){return function(M){return B([b,M])}}function B(b){if(g)throw new TypeError("Generator is already executing.");for(;f;)try{if(g=1,p&&(v=b[0]&2?p.return:b[0]?p.throw||((v=p.return)&&v.call(p),0):p.next)&&!(v=v.call(p,b[1])).done)return v;switch(p=0,v&&(b=[b[0]&2,v.value]),b[0]){case 0:case 1:v=b;break;case 4:return f.label++,{value:b[1],done:!1};case 5:f.label++,p=b[1],b=[0];continue;case 7:b=f.ops.pop(),f.trys.pop();continue;default:if(v=f.trys,!(v=v.length>0&&v[v.length-1])&&(b[0]===6||b[0]===2)){f=0;continue}if(b[0]===3&&(!v||b[1]>v[0]&&b[1]<v[3])){f.label=b[1];break}if(b[0]===6&&f.label<v[1]){f.label=v[1],v=b;break}if(v&&f.label<v[2]){f.label=v[2],f.ops.push(b);break}v[2]&&f.ops.pop(),f.trys.pop();continue}b=a.call(u,f)}catch(M){b=[6,M],p=0}finally{g=v=0}if(b[0]&5)throw b[1];return{value:b[0]?b[1]:void 0,done:!0}}};Object.defineProperty(t,"__esModule",{value:!0}),t.Header=t.Track=t.Midi=void 0;var i=ft,o=ot,s=Ge,r=vt,l=function(){function u(a){var f=this,g=null;if(a){var p=a instanceof ArrayBuffer?new Uint8Array(a):a;g=(0,i.parseMidi)(p),g.tracks.forEach(function(v){var E=0;v.forEach(function(k){E+=k.deltaTime,k.absoluteTime=E})}),g.tracks=d(g.tracks)}this.header=new o.Header(g),this.tracks=[],a&&(this.tracks=g.tracks.map(function(v){return new s.Track(v,f.header)}),g.header.format===1&&this.tracks[0].duration===0&&this.tracks.shift())}return u.fromUrl=function(a){return e(this,void 0,void 0,function(){var f,g;return n(this,function(p){switch(p.label){case 0:return[4,fetch(a)];case 1:return f=p.sent(),f.ok?[4,f.arrayBuffer()]:[3,3];case 2:return g=p.sent(),[2,new u(g)];case 3:throw new Error("Could not load '".concat(a,"'"))}})})},Object.defineProperty(u.prototype,"name",{get:function(){return this.header.name},set:function(a){this.header.name=a},enumerable:!1,configurable:!0}),Object.defineProperty(u.prototype,"duration",{get:function(){var a=this.tracks.map(function(f){return f.duration});return Math.max.apply(Math,a)},enumerable:!1,configurable:!0}),Object.defineProperty(u.prototype,"durationTicks",{get:function(){var a=this.tracks.map(function(f){return f.durationTicks});return Math.max.apply(Math,a)},enumerable:!1,configurable:!0}),u.prototype.addTrack=function(){var a=new s.Track(void 0,this.header);return this.tracks.push(a),a},u.prototype.toArray=function(){return(0,r.encode)(this)},u.prototype.toJSON=function(){return{header:this.header.toJSON(),tracks:this.tracks.map(function(a){return a.toJSON()})}},u.prototype.fromJSON=function(a){var f=this;this.header=new o.Header,this.header.fromJSON(a.header),this.tracks=a.tracks.map(function(g){var p=new s.Track(void 0,f.header);return p.fromJSON(g),p})},u.prototype.clone=function(){var a=new u;return a.fromJSON(this.toJSON()),a},u}();t.Midi=l;var h=Ge;Object.defineProperty(t,"Track",{enumerable:!0,get:function(){return h.Track}});var c=ot;Object.defineProperty(t,"Header",{enumerable:!0,get:function(){return c.Header}});function d(u){for(var a=[],f=0;f<u.length;f++)for(var g=a.length,p=new Map,v=Array(16).fill(0),E=0,k=u[f];E<k.length;E++){var B=k[E],b=g,M=B.channel;if(M!==void 0){B.type==="programChange"&&(v[M]=B.programNumber);var j=v[M],G="".concat(j," ").concat(M);p.has(G)?b=p.get(G):(b=g+p.size,p.set(G,b))}a[b]||a.push([]),a[b].push(B)}return a}})(un);function Fi(t){let e=Math.round(t);for(;e<21;)e+=12;for(;e>108;)e-=12;return C(e,21,108)}function pn(t){if(!t||t.byteLength>W.maxFileBytes){const u=new Error("TOO_LARGE");throw u.code="TOO_LARGE",u}const e=new Uint8Array(t,0,Math.min(4,t.byteLength));if(e.length<4||e[0]!==77||e[1]!==84||e[2]!==104||e[3]!==100){const u=new Error("INVALID");throw u.code="INVALID",u}let n;try{n=new un.Midi(t)}catch{const u=new Error("INVALID");throw u.code="INVALID",u}const i=[],o=[];let s=0;for(const u of n.tracks){if(u.channel===9)continue;if(u.notes&&u.notes.length>0){s+=1;for(const f of u.notes){const g=Math.max(.03,f.duration||0),p=Math.max(0,f.time||0);i.push({t:p,keyUp:p+g,soundEnd:p+g,midi:Fi(f.midi),vel:C(f.velocity??.5,.01,1),group:0,groupSize:1,isMelody:!1,register:"mid"})}}const a=u.controlChanges&&u.controlChanges[64];if(Array.isArray(a))for(const f of a)o.push({t:Math.max(0,f.time||0),down:(f.value??0)>=.5})}if(i.length===0){const u=new Error("EMPTY");throw u.code="EMPTY",u}i.sort((u,a)=>u.t!==a.t?u.t-a.t:u.midi-a.midi),o.sort((u,a)=>u.t-a.t);const r=[];for(const u of o)if(r.length===0)r.push(u);else{const a=r[r.length-1];Math.abs(u.t-a.t)<1e-4?a.down=u.down:u.down!==a.down&&r.push(u)}const l=r.length===0;if(l){let u=i[0].t;r.push({t:u,down:!0});for(let f=1;f<i.length;f+=1){const g=i[f],p=g.t-u;(g.midi<52&&p>=.75||p>=2)&&(r.push({t:Math.max(0,g.t-.025),down:!1}),r.push({t:g.t,down:!0}),u=g.t)}const a=i.reduce((f,g)=>Math.max(f,g.keyUp),0);r.push({t:a+.5,down:!1})}const h=l?1.8:12;let c=0;const d=i.slice().sort((u,a)=>u.keyUp-a.keyUp);for(const u of d){const a=u.keyUp;for(;c<r.length&&r[c].t<=a;)c+=1;if(!(c>0?r[c-1].down:!1))u.soundEnd=a;else{let g=a+h;for(let p=c;p<r.length;p+=1)if(!r[p].down){g=r[p].t;break}u.soundEnd=Math.min(g,a+h)}}return{notes:i,pedals:r,voiceCount:s}}const Bi=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],Ni=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];function Ri(t,e){let n=0,i=0,o=0,s=0,r=0;const l=t.length;for(let u=0;u<l;u+=1)n+=t[u],i+=e[u];const h=n/l,c=i/l;for(let u=0;u<l;u+=1){const a=t[u]-h,f=e[u]-c;o+=a*a,s+=f*f,r+=a*f}const d=Math.sqrt(o*s);return d>1e-9?r/d:0}const st=[];for(let t=0;t<12;t+=1){const e=new Array(12),n=new Array(12);for(let i=0;i<12;i+=1){const o=(i-t+12)%12;e[i]=Bi[o],n[i]=Ni[o]}st.push({tonic:t,mode:"major",vec:e}),st.push({tonic:t,mode:"minor",vec:n})}function Di(t){let e=0;for(let s=0;s<12;s+=1)e+=t[s];if(e<=0)return{tonic:0,mode:"major",conf:0};let n=-2,i=-2,o=st[0];for(const s of st){const r=Ri(t,s.vec);r>n?(i=n,n=r,o=s):r>i&&(i=r)}return{tonic:o.tonic,mode:o.mode,conf:Math.max(0,n-i)}}function mn(t,e){const{notes:n,pedals:i,voiceCount:o}=t;let s=0,r=0;for(const S of n)S.register=S.midi<48?"bass":S.midi>=84?"treble":"mid",S.soundEnd>s&&(s=S.soundEnd),r+=S.vel;const l=r/n.length;let h=0;for(const S of n)h+=(S.vel-l)**2;const d=Math.sqrt(h/n.length)<W.flatStd,u=[];let a=0,f=0,g=-1;const p=[];let v=0;for(;f<n.length;){const S=n[f].t;let N=f+1;for(;N<n.length&&n[N].t-S<=te.chordWindow;)N+=1;const K=N-f;let q=-1;for(;v<p.length&&p[v].keyUp<=S;)v+=1;for(let O=v;O<p.length;O+=1)p[O].keyUp>S&&p[O].midi>q&&(q=p[O].midi);let V=f;for(let O=f;O<N;O+=1)n[O].group=a,n[O].groupSize=K,n[O].isMelody=!1,n[O].midi>=n[V].midi&&(V=O),p.push(n[O]);const L=n[V];L.midi>=W.melodyMinMidi&&L.midi>=q&&L.t-g>=W.melodyMinGap&&(L.isMelody=!0,u.push(V),g=L.t),a+=1,f=N}const E=[],k=Math.ceil(s);let B=0;for(let S=0;S<=k;S+=W.keyHop){const N=S+W.keyWindow,K=new Float64Array(12);for(;B<n.length&&n[B].soundEnd<S;)B+=1;for(let V=B;V<n.length;V+=1){const L=n[V];if(L.t>=N)break;const O=Math.min(L.soundEnd,N)-Math.max(L.t,S);O>0&&(K[L.midi%12]+=O*L.vel)}const q=Di(K);E.push({t:S,tonic:q.tonic,mode:q.mode,conf:q.conf})}const b=W.densityStep,M=Math.max(1,Math.ceil(s/b)),j=new Float32Array(M);for(const S of n){const N=C(Math.floor(S.t/b),0,M-1);j[N]+=S.vel}const G=new Float32Array(M),Fe=[.064,.121,.176,.199,.176,.121,.064];for(let S=0;S<M;S+=1){let N=0,K=0;for(let q=-3;q<=3;q+=1){const V=S+q;if(V>=0&&V<M){const L=Fe[q+3];N+=j[V]*L,K+=L}}G[S]=K>0?N/K:0}let le=0;for(let S=0;S<M;S+=1)G[S]>le&&(le=G[S]);const Ke=new Float32Array(W.densityBins);for(let S=0;S<W.densityBins;S+=1){const N=S/Math.max(1,W.densityBins-1)*(M-1),K=Math.floor(N),q=Math.min(M-1,K+1),V=N-K,L=G[K]*(1-V)+G[q]*V;Ke[S]=le>0?C(L/le,0,1):0}const re=[];if(M>24&&s>30){const S=Math.round(4/b),N=new Float32Array(M);for(let L=0;L<M;L+=1){let O=0;const Ne=Math.max(0,L-Math.floor(S/2)),We=Math.min(M-1,L+Math.floor(S/2));for(let Se=Ne;Se<=We;Se+=1)O+=j[Se];N[L]=O}const K=Array.from(N).sort((L,O)=>L-O),q=K[Math.floor(K.length*W.climaxPct)]||0,V=[];for(let L=1;L<M-1;L+=1){const O=L*b;O<W.climaxEdgeSec||O>s-W.climaxEdgeSec||N[L]>=q&&N[L]>=N[L-1]&&N[L]>=N[L+1]&&V.push({time:O,energy:N[L]})}V.sort((L,O)=>O.energy-L.energy);for(const L of V){if(re.length>=W.climaxMaxCount)break;re.every(O=>Math.abs(O-L.time)>=W.climaxMinGap)&&re.push(L.time)}re.sort((L,O)=>L-O)}const Be=[];let ge=0;for(const S of n)S.t-ge>=W.restMin&&Be.push({t0:ge,t1:S.t}),S.soundEnd>ge&&(ge=S.soundEnd);return{id:e.id,title:e.title,titleLatin:e.titleLatin||"",composer:e.composer||"",composerZh:e.composerZh||"",year:e.year,keyName:e.key||"",source:e.source||"builtin",fileName:e.fileName||"",notes:n,pedals:i,duration:s,stats:{noteCount:n.length,voiceCount:o,flatVelocity:d,humanized:!1},analysis:{keyTimeline:E,density:Ke,climaxes:re,rests:Be,melody:u}}}function rt(t){if(!Number.isFinite(t)||t<0)return"0′00″";const e=Math.floor(t),n=Math.floor(e/60),i=e%60;return`${n}′${String(i).padStart(2,"0")}″`}function Hi(t){let e=2166136261;for(let i=0;i<t.length;i+=1)e^=t.charCodeAt(i),e=Math.imul(e,16777619);let n=e>>>0;return()=>{n+=1831565813;let i=n;return i=Math.imul(i^i>>>15,i|1),i^=i+Math.imul(i^i>>>7,i|61),((i^i>>>14)>>>0)/4294967296}}function Ft(t,e,n){const{notes:i,analysis:o}=t;if(!e){for(let p=0;p<i.length;p+=1)i[p].vel=n[p];t.stats.humanized=!1;return}const s=o.melody;let r=127,l=0;for(const p of s){const v=i[p].midi;v<r&&(r=v),v>l&&(l=v)}const h=Math.max(1,l-r),c=new Float32Array(i.length);let d=0,u=0,a=0,f=0;for(let p=0;p<i.length;p+=1){const v=i[p].t;for(;u<s.length&&i[s[u]].t<=v+4;)a+=i[s[u]].midi,f+=1,u+=1;for(;d<s.length&&i[s[d]].t<v-4;)a-=i[s[d]].midi,f-=1,d+=1;const E=f>0?a/f:(r+l)*.5;c[p]=C((E-r)/h,0,1)}const g=Hi(t.fileName||t.title||"yechao");for(let p=0;p<i.length;p+=1){const v=i[p],E=n[p],k=v.isMelody?1.12:v.register==="bass"?.95:.9,B=.92+.16*c[p],b=.96+g()*.08;v.vel=C(E*k*B*b,.15,.95)}t.stats.humanized=!0}const Vi=[0,1,0,1,0,0,1,0,1,0,1,0],Jt=[0,0,1,1,2,3,3,4,4,5,5,6],_i={1:-.1,3:.1,6:-.12,8:0,10:.12},xt=[],ve=[],Me=[];for(let t=21;t<=108;t+=1){const e=t%12,n=Vi[e]===1;let i=0;if(t===21)i=0;else if(t===23)i=1;else if(!n)i=2+(Math.floor(t/12)-1-1)*7+Jt[e];else{const l=t-1,h=Math.floor(l/12)-1;i=l===21?0:2+(h-1)*7+Jt[l%12]}let o;if(!n)o=(i+.5)/52;else{const l=(i+1)/52,h=(_i[e]||0)/52;o=l+h}const s=de.sideMargin+o*(1-de.sideMargin*2),r={midi:t,pc:e,isBlack:n,whiteIdx:i,kx:o,x:s,isC:e===0,isC4:t===60};xt.push(r),n?Me.push(r):ve.push(r)}function De(t){const e=C(Math.round(t)-21,0,87);return xt[e].x}function Zt(t,e=1,n=0,i=!1){const o=(t-n)/e,s=i?xt:ve;let r=s[0],l=Math.abs(o-r.x);for(let h=1;h<s.length;h+=1){const c=Math.abs(o-s[h].x);c<l&&(l=c,r=s[h])}return r.midi}function at(t,e,n){const i=C(n*de.kbVh,de.kbMinPx,de.kbMaxPx),o=(n-de.progressPx-i)/Math.max(1,n),s=ae(de.horizonSea,o,Lt(t)),r=(1-de.sideMargin*2)/52;return{H:s,HPiano:o,keyboardPx:i,keyboardNormH:i/Math.max(1,n),keyWidth:r}}function Gi(t,e,n){if(!t||!t.analysis.melody.length)return[];const i=Math.max(1,t.duration),o=Math.min(e,n),s=.5,r=.3,l=[];for(const h of t.analysis.melody){const c=t.notes[h],d=c.t/i*Math.PI*2-Math.PI/2,u=(.12+.28*C((c.midi-60)/48,0,1))*o,a=s+Math.cos(d)*u/e,f=r+Math.sin(d)*u/n;l.push({x:a,y:f,tNorm:c.t/i,rad:1+2*c.vel})}return l}function zi(t){if(!t)return;const e=1080,n=1350,i=document.createElement("canvas");i.width=e,i.height=n;const o=i.getContext("2d");if(!o)return;const s=o.createLinearGradient(0,0,0,n);s.addColorStop(0,"#060911"),s.addColorStop(.65,"#0E1726"),s.addColorStop(1,"#04070C"),o.fillStyle=s,o.fillRect(0,0,e,n),o.strokeStyle="rgba(237, 230, 214, 0.14)",o.lineWidth=1,o.beginPath(),o.moveTo(0,n*.72),o.lineTo(e,n*.72),o.stroke();const r=Math.max(1,t.duration),l=e*.5,h=n*.42,c=t.analysis.melody.map(u=>{const a=t.notes[u],f=a.t/r*Math.PI*2-Math.PI/2,g=(.12+.28*C((a.midi-60)/48,0,1))*e;return{x:l+Math.cos(f)*g,y:h+Math.sin(f)*g,rad:(1+2*a.vel)*1.4}});o.strokeStyle="rgba(237, 230, 214, 0.18)",o.lineWidth=1.2;for(let u=1;u<c.length;u+=1)o.beginPath(),o.moveTo(c[u-1].x,c[u-1].y),o.lineTo(c[u].x,c[u].y),o.stroke();for(const u of c){const a=o.createRadialGradient(u.x,u.y,0,u.x,u.y,u.rad*3.2);a.addColorStop(0,"rgba(237, 230, 214, 0.95)"),a.addColorStop(.4,"rgba(237, 230, 214, 0.35)"),a.addColorStop(1,"rgba(237, 230, 214, 0)"),o.fillStyle=a,o.beginPath(),o.arc(u.x,u.y,u.rad*3.2,0,Math.PI*2),o.fill()}const d=new Date().toISOString().slice(0,10);o.fillStyle="rgba(237, 230, 214, 0.85)",o.textAlign="center",o.font='300 40px "Noto Serif SC", "Songti SC", serif',o.fillText(t.title||"夜潮",l,n*.81),t.titleLatin&&(o.fillStyle="rgba(237, 230, 214, 0.56)",o.font='italic 26px "Cormorant Garamond", Georgia, serif',o.fillText(t.titleLatin,l,n*.855)),o.fillStyle="rgba(237, 230, 214, 0.35)",o.font='20px "IBM Plex Mono", monospace',o.fillText(`${d} · jiayulee.com/music`,l,n*.92),i.toBlob(u=>{if(!u)return;const a=URL.createObjectURL(u),f=document.createElement("a");f.href=a,f.download=`yechao-${t.id||"starmap"}-${d}.png`,document.body.appendChild(f),f.click(),f.remove(),setTimeout(()=>URL.revokeObjectURL(a),5e3)},"image/png")}function Ce(t){const e=Math.sin(t*127.1+311.7)*43758.5453123;return e-Math.floor(e)}function oe(t){return[Math.pow(C(t[0],0,1),2.2),Math.pow(C(t[1],0,1),2.2),Math.pow(C(t[2],0,1),2.2)]}function Et(t,e,n){return[ae(t[0],e[0],n),ae(t[1],e[1],n),ae(t[2],e[2],n)]}function Qt(t){return{skyTop:oe(t.skyTop),skyHorizon:oe(t.skyHorizon),horizonGlow:oe(t.horizonGlow),seaTop:oe(t.seaTop),seaDeep:oe(t.seaDeep),primary:oe(t.primary),secondary:oe(t.secondary),climax:oe(t.climax)}}class qi{constructor(){this.song=null,this.noteCursor=0,this.lastVisualSongTime=0,this.keyTimelineIdx=0,this.lastConfidentWarmth=0,this.warmth=0,this.pedal=0,this.still=0,this.auroraUntilVT=-1,this.daoStartVT=-1,this.climaxCursor=0,this.energyInst=0,this.energy=0,this.bassImpact=0,this.lastBassVT=-10,this.lastArpNote=null,this.paletteTargetName="moon",this.paletteCurrent=Qt(Ae.moon),this.flashes=[],this.ripples=[],this.streaks=[],this.pillars=[],this.trebleStars=new Map,this.melodyStars=[],this.lastMelodyStar=null,this.ribbons=[],this.shootingStars=[],this.swells=[],this.columns=[],this.particles=[],this.lighthouses=[],this.liveColumns=new Map,this.endingNodes=[],this.endingStartVT=-1,this.activeChordGroups=new Set,this.camScale=1,this.camOffset=0,this.recentPitchWindow=[]}setPaletteName(e){Ae[e]&&(this.paletteTargetName=e)}setSong(e){this.song=e,this.noteCursor=0,this.climaxCursor=0,this.keyTimelineIdx=0,this.lastConfidentWarmth=0,this.lastVisualSongTime=-1,this.activeChordGroups.clear(),this.endingNodes=[],this.endingStartVT=-1,this.energyInst=0,this.energy=0,this.bassImpact=0,this.lastArpNote=null}resetTimelineAt(e){if(this.lastVisualSongTime=e,this.activeChordGroups.clear(),this.lastArpNote=null,!this.song){this.noteCursor=0,this.climaxCursor=0;return}const n=this.song.notes;let i=0,o=n.length;for(;i<o;){const l=i+o>>>1;n[l].t<e?i=l+1:o=l}this.noteCursor=i;const s=this.song.analysis.climaxes;let r=0;for(;r<s.length&&s[r]<e;)r+=1;this.climaxCursor=r}clearDynamicVisuals(){this.flashes.length=0,this.ripples.length=0,this.streaks.length=0,this.pillars.length=0,this.trebleStars.clear(),this.melodyStars.length=0,this.lastMelodyStar=null,this.ribbons.length=0,this.shootingStars.length=0,this.swells.length=0,this.columns.length=0,this.particles.length=0,this.liveColumns.clear(),this.lastArpNote=null}triggerAurora(e){this.auroraUntilVT=e+20}triggerDao(e){this.daoStartVT=e}triggerRippleOnly(e,n){this.ripples.length>=256&&this.ripples.shift(),this.ripples.push({x:e,midi:64,vel:.3,dur:1.5,spawnVT:n,delay:0,scaleMul:.5,isUser:!1,isClimax:!1,alphaMul:.14/Math.pow(.3,1.8)})}startEnding(e,n,i){this.endingStartVT=e,this.endingNodes=Gi(this.song,n,i)}spawnNoteVisuals(e,n,i,o,s,r,l){const h=De(e.midi),c=C(e.vel,.05,1),d=Math.max(.05,(e.soundEnd-e.t)/i),u=Math.max(.03,(e.keyUp-e.t)/i),a=e.register||(e.midi<48?"bass":e.midi>=84?"treble":"mid");if(this.recentPitchWindow.push({vt:n,midi:e.midi}),this.energyInst=Math.min(2.8,this.energyInst+.055*(.4+c*1.1)),a==="bass"){const k=n-this.lastBassVT<.045?.35:0;this.bassImpact=Math.min(1,this.bassImpact+c*.42+k),this.lastBassVT=n}const f=c>.72||this.energy>.58&&c>.55;if(this.flashes.push({x:h,midi:e.midi,reg:a,vel:c,spawnVT:n,isUser:o,isAccent:f}),this.flashes.length>140&&this.flashes.shift(),a==="bass")l||(this.swells.push({x:h,t0:n,amp:c}),this.swells.length>8&&this.swells.shift()),(c>.58||this.energy>.48)&&(this.ripples.push({x:h,midi:49,vel:c*.85,dur:2,spawnVT:n,delay:0,scaleMul:1.25,isUser:o,isClimax:!0,alphaMul:.75}),this.ripples.length>256&&this.ripples.shift());else if(a==="mid")if(this.streaks.push({x:h,midi:e.midi,vel:c,spawnVT:n,keyUpVT:n+u,soundEndVT:n+d,phase:Ce(e.midi*7.3+n),isUser:o}),this.streaks.length>256&&this.streaks.shift(),e.groupSize>=2&&!o){if(!this.activeChordGroups.has(e.group))for(this.activeChordGroups.add(e.group),this.ripples.push({x:h,midi:e.midi,vel:c,dur:d,spawnVT:n,delay:0,scaleMul:1,isUser:!1,isClimax:this.energy>.55,alphaMul:1}),this.ripples.push({x:h,midi:e.midi,vel:c,dur:d,spawnVT:n,delay:.09,scaleMul:.72,isUser:!1,isClimax:this.energy>.55,alphaMul:.65});this.ripples.length>256;)this.ripples.shift()}else this.ripples.push({x:h,midi:e.midi,vel:c,dur:d,spawnVT:n,delay:0,scaleMul:1,isUser:o,isClimax:f&&this.energy>.55,alphaMul:1}),this.ripples.length>256&&this.ripples.shift();else if(this.trebleStars.set(e.midi,{midi:e.midi,x:h,yFrac:.08+.34*Ce(e.midi),vel:c,dur:d,spawnVT:n,isUser:o}),!l&&(this.energy>.45||c>.76)&&Ce(n*19.3+e.midi)>.65){const k=h<.5?1:-1;this.shootingStars.push({x0:h,y0:.06+.24*Ce(e.midi*3.1),vx:k*(.14+.12*c),vy:.05+.06*Ce(n),spawnVT:n,life:.85,vel:c}),this.shootingStars.length>12&&this.shootingStars.shift()}if(!l&&(c>.72&&(e.groupSize>=2||a==="bass")||this.energy>.54&&c>.58)&&(this.pillars.push({x:h,heightFrac:.14+.28*c*(.5+.6*this.energy),widthPx:3.5+4.5*c,vel:c,spawnVT:n,life:1.15+.7*c,isUser:o}),this.pillars.length>40&&this.pillars.shift()),this.lastArpNote){const k=n-this.lastArpNote.spawnVT,B=Math.abs(e.midi-this.lastArpNote.midi);k>.012&&k<.19&&B>0&&B<=17&&(this.ribbons.push({x0:this.lastArpNote.x,y0Frac:this.lastArpNote.yOff,x1:h,y1Frac:.018+.045*C((e.midi-36)/60,0,1),spawnVT:n,life:1.45,vel:Math.max(c,this.lastArpNote.vel),isUser:o}),this.ribbons.length>140&&this.ribbons.shift())}if(this.lastArpNote={spawnVT:n,midi:e.midi,x:h,vel:c,yOff:.018+.045*C((e.midi-36)/60,0,1)},e.isMelody){const k=this.lastMelodyStar&&n-this.lastMelodyStar.spawnVT<U.melodyLinkGap?{x:this.lastMelodyStar.x,spawnVT:this.lastMelodyStar.spawnVT}:null,B={x:h,vel:c,spawnVT:n,isUser:o,linkFrom:k};this.melodyStars.push(B),this.melodyStars.length>160&&this.melodyStars.shift(),this.lastMelodyStar=B}const g=n+d;s.noteOn(e.midi,c,o,g);const p={midi:e.midi,x:h,vel:c,spawnVT:n,keyUpVT:o&&e.isLive?1/0:n+u,soundEndVT:o&&e.isLive?1/0:g,isUser:o};this.columns.push(p),this.columns.length>512&&this.columns.shift(),o&&e.isLive&&this.liveColumns.set(e.midi,p);const v=Math.round((3+7*c)*r.particleScale),E=.92/52;for(let k=0;k<v;k+=1)this.particles.push({x:h+(Math.random()-.5)*E*1.4,vx:(Math.random()-.5)*.016,vy:.025+Math.random()*.065*(.7+.6*this.energy),rad:1+Math.random()*1.8,vel:c,spawnVT:n,life:1.3+Math.random()*1.1,isUser:o}),this.particles.length>2048&&this.particles.shift()}releaseLiveNote(e,n,i,o){o.noteUp(e,n,i);const s=this.liveColumns.get(e);s&&(s.keyUpVT=n,s.soundEndVT=i,this.liveColumns.delete(e))}update(e){const{vt:n,dt:i,songTime:o,rate:s,playing:r,phase:l,vw:h,vh:c,H:d,view:u,keyWidth:a,horizonLayer:f,keyboardLayer:g,batch:p,qualityCfg:v,reducedMotion:E,livePedalDown:k,onWebGLFallbackFlash:B,beforeDrawBatches:b}=e;if(this.song&&r){const y=this.song.notes;if(o-this.lastVisualSongTime>te.resumeSkipSec&&this.lastVisualSongTime>=0)this.resetTimelineAt(o);else{for(;this.noteCursor<y.length;){const w=y[this.noteCursor];if(w.t>o)break;const T=n-Math.max(0,o-w.t)/s;n-T<=te.resumeSkipSec&&(this.spawnNoteVisuals(w,T,s,!1,g,v,E),f?.injectNote(De(w.midi),w.vel,w.register==="bass"),B&&B(De(w.midi),w.vel)),this.noteCursor+=1}for(let w=0;w<88;w+=1){const T=g.keyStates[w];T.pressed&&!T.isUser&&T.soundEndVT<=n&&g.noteUp(21+w,n,T.soundEndVT)}const x=this.song.analysis.climaxes;for(;this.climaxCursor<x.length&&x[this.climaxCursor]<=o;)this.lighthouses.push({spawnVT:n}),this.lighthouses.length>4&&this.lighthouses.shift(),this.climaxCursor+=1}this.lastVisualSongTime=o}this.energyInst*=Math.exp(-i/.55);const M=C(this.energyInst,0,1),j=M>this.energy?.16:1.35;this.energy+=(M-this.energy)*(1-Math.exp(-i/j)),this.bassImpact*=Math.exp(-i/.42);const G=Qt(Ae[this.paletteTargetName]||Ae.moon),Fe=1-Math.exp(-i/1.4);for(const y of Object.keys(this.paletteCurrent))this.paletteCurrent[y]=Et(this.paletteCurrent[y],G[y],Fe);let le=k?1:0;if(this.song&&r){const y=this.song.pedals;for(let m=y.length-1;m>=0;m-=1)if(y[m].t<=o){le=y[m].down?1:0;break}}const Ke=le>this.pedal?U.pedalAttack:U.pedalRelease;this.pedal+=(le-this.pedal)*(1-Math.exp(-i/Ke));let re=this.lastConfidentWarmth;if(this.song&&r&&this.song.analysis.keyTimeline.length){const y=this.song.analysis.keyTimeline,m=C(Math.floor(o),0,y.length-1),x=y[m];x&&x.conf>=.05&&(re=(x.mode==="major"?1:-1)*C(x.conf*4,0,1),this.lastConfidentWarmth=re)}this.warmth+=(re-this.warmth)*(1-Math.exp(-i/U.warmthTau));let Be=l==="Interlude";if(this.song&&r){for(const y of this.song.analysis.rests)if(o>=y.t0&&o<=y.t1){Be=!0;break}}const ge=Be?1:0,S=ge>this.still?U.stillAttack:U.stillRelease;this.still+=(ge-this.still)*(1-Math.exp(-i/S));const N=(this.warmth+1)*.5,K=oe(et.coolLight),q=oe(et.warmLight),V=Et(K,q,N),L=Et(this.paletteCurrent.primary,V,.25),O=h<600&&c>h&&u>.01;let Ne=1,We=0;if(O){for(;this.recentPitchWindow.length&&n-this.recentPitchWindow[0].vt>4;)this.recentPitchWindow.shift();if(this.recentPitchWindow.length){let y=108,m=21;for(const P of this.recentPitchWindow)P.midi<y&&(y=P.midi),P.midi>m&&(m=P.midi);if(y=Math.max(21,y-2),m=Math.min(108,m+2),m-y<24){const P=Math.round((y+m)*.5);y=C(P-12,21,84),m=y+24}const x=De(y)-a,w=De(m)+a;Ne=1/Math.max(.25,w-x),We=-x*Ne}}const Se=1-Math.exp(-i/1.2);this.camScale+=(Ne-this.camScale)*Se,this.camOffset+=(We-this.camOffset)*Se;for(let y=this.swells.length-1;y>=0;y-=1)n-this.swells[y].t0>U.swellLife&&this.swells.splice(y,1);const Re=new Float32Array(8*4);for(let y=0;y<Math.min(8,this.swells.length);y+=1){const m=this.swells[y];Re[y*4]=m.x,Re[y*4+1]=n-m.t0,Re[y*4+2]=m.amp,Re[y*4+3]=1}let Wt=0;if(this.auroraUntilVT>n){const y=this.auroraUntilVT-n,m=20-y,x=Y(0,4,m),w=Y(0,4,y);Wt=.35*Math.min(x,w)}let $e=0;if(this.daoStartVT>=0){const y=n-this.daoStartVT;y<2?$e=Y(0,2,y):y<2.5?$e=1:y<4.5?$e=1-Y(2.5,4.5,y):this.daoStartVT=-1}const ee={vw:h,vh:c,vt:n,H:d,view:u,keyWidth:a,camScale:ae(1,this.camScale,u),camOffset:ae(0,this.camOffset,u),palette:this.paletteCurrent,lightColor:L,secondaryColor:this.paletteCurrent.secondary,climaxColor:this.paletteCurrent.climax,userColor:oe(et.glass),amberColor:this.paletteCurrent.climax,energy:this.energy,bassImpact:this.bassImpact,pedal:this.pedal,still:this.still,swellsFlat:Re,auroraAlpha:Wt,daoFactor:$e,reducedMotion:E};if(!p)return ee;b&&b(ee);const ye=1-u,je=u;if(ye>.005){p.reset();for(let y=this.flashes.length-1;y>=0;y-=1){const m=this.flashes[y],x=n-m.spawnVT;if(x<0)continue;if(x>1.2){this.flashes.splice(y,1);continue}const T=Y(0,.015,x)*Math.exp(-x/U.flashTau)*(m.reg==="bass"?.55:1)*m.vel;let P=d;m.reg==="treble"&&(P=d-(.08+.34*Ce(m.midi))*(d/.58));const Q=(9+14*m.vel)*(1+.35*this.energy);p.push(m.x,P,Q,T,m.isUser?1:0,0,m.isAccent?1:0,0)}for(let y=this.lighthouses.length-1;y>=0;y-=1){const m=this.lighthouses[y],x=n-m.spawnVT;if(x>3.2){this.lighthouses.splice(y,1);continue}const w=Math.exp(-Math.pow((x-.35)/.28,2)),T=Math.exp(-Math.pow((x-1.55)/.32,2)),P=Math.max(w,T)*1.1;p.push(.12,d,32,P,0,1,1,0)}p.draw(0,ye,ee),p.reset();for(let y=this.ripples.length-1;y>=0;y-=1){const m=this.ripples[y],x=n-m.spawnVT-m.delay;if(x<0)continue;const w=C(m.dur,1.2,6);if(x>w){this.ripples.splice(y,1);continue}const T=C((m.midi-48)/35,0,1),P=ae(.16,.025,T)*((1-d)/.42),Q=P/.16,Ye=(.038+.085*Math.pow(m.vel,.7))*Q*(.6+.4*(Math.min(m.dur,4)/4))*m.scaleMul*(1-Math.exp(-x/U.rippleTau)),Ct=Ye*ae(U.rippleAspectNear,U.rippleAspectFar,T)*(h/Math.max(1,c)),On=Math.pow(m.vel,1.55)*(1-Y(0,w,x))*(m.alphaMul??1);p.push(m.x,d+P,Ye,Ct,On,m.isUser?1:0,m.isClimax?1:0,0)}p.draw(1,ye,ee),p.reset();for(let y=this.streaks.length-1;y>=0;y-=1){const m=this.streaks[y];if(n<m.spawnVT)continue;const x=C((m.midi-48)/35,0,1),w=ae(.16,.025,x)*((1-d)/.42);let T=0;if(n<=m.keyUpVT)T=.85;else if(n<=m.soundEndVT){const ue=.85*Math.exp(-(n-m.keyUpVT)/.35);T=Math.max(ue,.85*.35)}else{const ue=n-m.soundEndVT;if(T=.85*.35*Math.exp(-ue/.65),T<.005){this.streaks.splice(y,1);continue}}const P=T*Math.pow(m.vel,1.5),Q=1.6+2.8*m.vel;p.push(m.x,d,d+w+.025,Q,P,m.phase,m.isUser?1:0,0)}for(let y=this.pillars.length-1;y>=0;y-=1){const m=this.pillars[y],x=n-m.spawnVT;if(x<0)continue;if(x>m.life){this.pillars.splice(y,1);continue}const w=Y(0,.04,x)*Math.pow(1-x/m.life,1.5),T=d-m.heightFrac*(.45+.55*Y(0,.45,x));p.push(m.x,T,d,m.widthPx,w*m.vel*.85,0,m.isUser?1:0,1)}p.draw(2,ye,ee),p.reset();for(const[y,m]of this.trebleStars.entries()){const x=n-m.spawnVT;if(x<0)continue;const w=.5+1.5*(Math.min(m.dur,3)/3),T=Y(0,.01,x)*Math.exp(-x/w);if(T<.005){this.trebleStars.delete(y);continue}const P=d-m.yFrac*(d/.58),Q=1.8+2.8*m.vel;p.push(m.x,P,Q,T*m.vel,m.isUser?1:0,1,0,0)}for(let y=this.melodyStars.length-1;y>=0;y-=1){const m=this.melodyStars[y],x=n-m.spawnVT;if(x<0)continue;if(x>U.melodyLife){this.melodyStars.splice(y,1);continue}const w=E?0:U.melodyRise*x,T=d-.012-w,P=x>U.melodyLife-U.melodyFade?(U.melodyLife-x)/U.melodyFade:1,Q=.82*Math.pow(m.vel,1.15)*P;p.push(m.x,T,2.4+1.8*m.vel,Q,m.isUser?1:0,1,0,0)}for(let y=this.shootingStars.length-1;y>=0;y-=1){const m=this.shootingStars[y],x=n-m.spawnVT;if(x<0||x>m.life){x>m.life&&this.shootingStars.splice(y,1);continue}const w=m.x0+m.vx*x,T=m.y0+m.vy*x,P=Y(0,.08,x)*(1-Y(m.life*.45,m.life,x));p.push(w,T,2.8+1.6*m.vel,P*.95,0,1,0,0)}p.draw(3,ye,ee),p.reset();for(const y of this.melodyStars){if(!y.linkFrom)continue;const m=n-y.spawnVT,x=n-y.linkFrom.spawnVT;if(m<0||m>U.melodyLife||x>U.melodyLife)continue;const w=d-.012-(E?0:U.melodyRise*m),T=d-.012-(E?0:U.melodyRise*x),P=Math.min(m>U.melodyLife-U.melodyFade?(U.melodyLife-m)/U.melodyFade:1,x>U.melodyLife-U.melodyFade?(U.melodyLife-x)/U.melodyFade:1);p.push(y.linkFrom.x,T,y.x,w,.28*P,1.2,y.isUser?1:0,0)}for(let y=this.ribbons.length-1;y>=0;y-=1){const m=this.ribbons[y],x=n-m.spawnVT;if(x<0)continue;if(x>m.life){this.ribbons.splice(y,1);continue}const w=Math.pow(1-x/m.life,1.4),T=x*.018;p.push(m.x0,d-m.y0Frac-T,m.x1,d-m.y1Frac-T,.55*m.vel*w,1.8+1.4*m.vel,m.isUser?1:0,1)}for(const y of this.shootingStars){const m=n-y.spawnVT;if(m<0||m>y.life)continue;const x=y.x0+y.vx*m,w=y.y0+y.vy*m,T=Math.max(0,m-.16),P=y.x0+y.vx*T,Q=y.y0+y.vy*T,ue=Y(0,.08,m)*(1-Y(y.life*.45,y.life,m));p.push(P,Q,x,w,.65*ue,1.9,0,1)}p.draw(4,ye,ee)}if(this.endingStartVT>=0&&this.endingNodes.length){const y=n-this.endingStartVT,m=C(y/3,0,1),x=Math.floor(m*this.endingNodes.length);p.reset();for(let w=1;w<x;w+=1){const T=this.endingNodes[w-1],P=this.endingNodes[w];p.push(T.x,T.y,P.x,P.y,.22,1.2,0,1)}p.draw(4,1,ee),p.reset();for(let w=0;w<x;w+=1){const T=this.endingNodes[w];p.push(T.x,T.y,T.rad*1.15,.95,0,1,0,0)}p.draw(3,1,ee)}if(je>.005){p.reset();const y=a*.72;for(let m=this.columns.length-1;m>=0;m-=1){const x=this.columns[m];if(n<x.spawnVT)continue;const w=U.columnSpeed,T=d-w*(n-x.spawnVT),P=n<=x.soundEndVT?d:d-w*(n-x.soundEndVT);if(P<d-.6){this.columns.splice(m,1);continue}const Q=Math.max(1e-4,P-T),ue=n<=x.keyUpVT?d:d-w*(n-x.keyUpVT),Ye=x.soundEndVT>x.keyUpVT&&n>x.keyUpVT?C((ue-T)/Q,0,1):0,Ct=.95*Math.pow(x.vel,1.15);p.push(x.x,T,P,y,Ct,Ye,x.isUser?1:0,0)}p.draw(5,je,ee,!0)}const Pn=ye*Y(.42,.88,this.energy)*.78,$t=Math.max(je,Pn);if($t>.005){p.reset();for(let y=this.particles.length-1;y>=0;y-=1){const m=this.particles[y],x=n-m.spawnVT;if(x<0)continue;if(x>m.life){this.particles.splice(y,1);continue}const w=m.x+m.vx*x,T=d-m.vy*x,P=.82*m.vel*Math.pow(1-x/m.life,1.2);p.push(w,T,m.rad,P,m.isUser?1:0,0,0,0)}p.draw(6,$t,ee,je>.5)}return ee}}function Ki(t){const e=t.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1});if(!e)return null;const n=!!e.getExtension("EXT_color_buffer_float");return e.getExtension("OES_texture_float_linear"),{gl:e,hasFloatFbo:n}}function en(t,e,n){const i=t.createShader(e);if(t.shaderSource(i,n),t.compileShader(i),!t.getShaderParameter(i,t.COMPILE_STATUS)){const o=t.getShaderInfoLog(i);throw t.deleteShader(i),new Error(`Shader compile error: ${o}`)}return i}function Oe(t,e,n){const i=en(t,t.VERTEX_SHADER,e),o=en(t,t.FRAGMENT_SHADER,n),s=t.createProgram();if(t.attachShader(s,i),t.attachShader(s,o),t.linkProgram(s),t.deleteShader(i),t.deleteShader(o),!t.getProgramParameter(s,t.LINK_STATUS)){const r=t.getProgramInfoLog(s);throw t.deleteProgram(s),new Error(`Program link error: ${r}`)}return s}function Wi(t){const e=t.createVertexArray();t.bindVertexArray(e);const n=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.bindVertexArray(null),{vao:e,buf:n}}function Ut(t,e,n){const i=t.createVertexArray();t.bindVertexArray(i);const o=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,o),t.bufferData(t.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);const s=n.reduce((h,c)=>h+c,0),r=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,e*s*4,t.DYNAMIC_DRAW);let l=0;for(let h=0;h<n.length;h+=1){const c=n[h],d=h+1;t.enableVertexAttribArray(d),t.vertexAttribPointer(d,c,t.FLOAT,!1,s*4,l*4),t.vertexAttribDivisor(d,1),l+=c}return t.bindVertexArray(null),{vao:i,quadBuf:o,instBuf:r,strideFloats:s}}function gn(t,e,n,i){const o=t.createTexture();t.bindTexture(t.TEXTURE_2D,o),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);const s=i?t.RGBA16F:t.RGBA8,r=i?t.HALF_FLOAT:t.UNSIGNED_BYTE;t.texImage2D(t.TEXTURE_2D,0,s,e,n,0,t.RGBA,r,null);const l=t.createFramebuffer();return t.bindFramebuffer(t.FRAMEBUFFER,l),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,o,0),t.bindFramebuffer(t.FRAMEBUFFER,null),{fbo:l,tex:o,width:e,height:n}}const $i=["Low","Medium","High"],ji={High:{tier:"High",maxDpr:2,bloomLevels:5,bloomEnabled:!0,particleScale:1,twoOctaveSea:!0},Medium:{tier:"Medium",maxDpr:1.25,bloomLevels:4,bloomEnabled:!0,particleScale:.6,twoOctaveSea:!0},Low:{tier:"Low",maxDpr:1,bloomLevels:0,bloomEnabled:!1,particleScale:.3,twoOctaveSea:!1}};class Yi{constructor(e){this.hasFloatFbo=e;const n=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);this.tierIdx=n?1:2,this.emaMs=16.6,this.slowAccum=0,this.fastAccum=0,this.upgradedOnce=!1,this.reducedMotion=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches),window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change",o=>{this.reducedMotion=o.matches})}get config(){const e={...ji[$i[this.tierIdx]]};return this.hasFloatFbo||(e.bloomEnabled=!1),this.reducedMotion&&(e.particleScale=Math.min(e.particleScale,.3)),e}getDpr(){const e=window.devicePixelRatio||1;return Math.min(e,this.config.maxDpr)}sampleFrame(e){if(e>200)return!1;if(this.emaMs=this.emaMs*.92+e*.08,this.emaMs>20){if(this.slowAccum+=e/1e3,this.fastAccum=0,this.slowAccum>=3&&this.tierIdx>0)return this.tierIdx-=1,this.slowAccum=0,!0}else if(this.emaMs<12&&!this.upgradedOnce){if(this.fastAccum+=e/1e3,this.slowAccum=0,this.fastAccum>=10&&this.tierIdx<2)return this.tierIdx+=1,this.fastAccum=0,this.upgradedOnce=!0,!0}else this.slowAccum=Math.max(0,this.slowAccum-e/2e3),this.fastAccum=0;return!1}}const bt=`#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Xi=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;
uniform vec2 uTexelSize;
uniform int uMode; // 0: soft-knee prefilter + down, 1: down, 2: up
uniform float uThreshold;
uniform float uUpsampleScale;

vec3 prefilter(vec3 c) {
  float br = max(c.r, max(c.g, c.b));
  float knee = 0.18;
  float rq = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
  float soft = (rq * rq) / max(4.0 * knee, 1e-4);
  float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
  return min(c * clamp(contrib, 0.0, 1.0), vec3(16.0));
}

void main() {
  vec2 h = uTexelSize;
  if (uMode == 0) {
    vec3 c = prefilter(texture(uTex, vUv).rgb) * 4.0;
    c += prefilter(texture(uTex, vUv + vec2(-h.x, -h.y)).rgb);
    c += prefilter(texture(uTex, vUv + vec2( h.x, -h.y)).rgb);
    c += prefilter(texture(uTex, vUv + vec2(-h.x,  h.y)).rgb);
    c += prefilter(texture(uTex, vUv + vec2( h.x,  h.y)).rgb);
    fragColor = vec4(c / 8.0, 1.0);
  } else if (uMode == 1) {
    vec3 c = texture(uTex, vUv).rgb * 4.0;
    c += texture(uTex, vUv + vec2(-h.x, -h.y)).rgb;
    c += texture(uTex, vUv + vec2( h.x, -h.y)).rgb;
    c += texture(uTex, vUv + vec2(-h.x,  h.y)).rgb;
    c += texture(uTex, vUv + vec2( h.x,  h.y)).rgb;
    fragColor = vec4(c / 8.0, 1.0);
  } else {
    vec3 c = texture(uTex, vUv + vec2(-h.x * 2.0, 0.0)).rgb;
    c += texture(uTex, vUv + vec2( h.x * 2.0, 0.0)).rgb;
    c += texture(uTex, vUv + vec2(0.0, -h.y * 2.0)).rgb;
    c += texture(uTex, vUv + vec2(0.0,  h.y * 2.0)).rgb;
    c += texture(uTex, vUv + vec2(-h.x, -h.y)).rgb * 2.0;
    c += texture(uTex, vUv + vec2( h.x, -h.y)).rgb * 2.0;
    c += texture(uTex, vUv + vec2(-h.x,  h.y)).rgb * 2.0;
    c += texture(uTex, vUv + vec2( h.x,  h.y)).rgb * 2.0;
    fragColor = vec4((c / 12.0) * uUpsampleScale, 1.0);
  }
}
`;class Ji{constructor(e,n){this.gl=e,this.useFloat=n,this.prog=Oe(e,bt,Xi),this.uTex=e.getUniformLocation(this.prog,"uTex"),this.uTexelSize=e.getUniformLocation(this.prog,"uTexelSize"),this.uMode=e.getUniformLocation(this.prog,"uMode"),this.uThreshold=e.getUniformLocation(this.prog,"uThreshold"),this.uUpsampleScale=e.getUniformLocation(this.prog,"uUpsampleScale"),this.mips=[],this.width=0,this.height=0,this.levels=5}resize(e,n,i=5){const o=this.gl;this.destroyMips(),this.width=e,this.height=n,this.levels=Math.max(1,i);let s=Math.max(2,e>>1),r=Math.max(2,n>>1);for(let l=0;l<this.levels;l+=1)this.mips.push(gn(o,s,r,this.useFloat)),s=Math.max(2,s>>1),r=Math.max(2,r>>1)}destroyMips(){const e=this.gl;for(const n of this.mips)e.deleteFramebuffer(n.fbo),e.deleteTexture(n.tex);this.mips.length=0}render(e,n,i,o){const s=this.gl;if(!this.mips.length)return e;s.useProgram(this.prog),s.bindVertexArray(o),s.disable(s.BLEND),s.uniform1f(this.uThreshold,U.bloomThreshold),s.uniform1f(this.uUpsampleScale,.65),s.uniform1i(this.uTex,0);let r=e,l=n,h=i;for(let c=0;c<this.mips.length;c+=1){const d=this.mips[c];s.bindFramebuffer(s.FRAMEBUFFER,d.fbo),s.viewport(0,0,d.width,d.height),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,r),s.uniform2f(this.uTexelSize,1/l,1/h),s.uniform1i(this.uMode,c===0?0:1),s.drawArrays(s.TRIANGLE_STRIP,0,4),r=d.tex,l=d.width,h=d.height}s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE);for(let c=this.mips.length-2;c>=0;c-=1){const d=this.mips[c+1],u=this.mips[c];s.bindFramebuffer(s.FRAMEBUFFER,u.fbo),s.viewport(0,0,u.width,u.height),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,d.tex),s.uniform2f(this.uTexelSize,1/d.width,1/d.height),s.uniform1i(this.uMode,2),s.drawArrays(s.TRIANGLE_STRIP,0,4)}return s.disable(s.BLEND),s.bindVertexArray(null),this.mips[0].tex}}const Zi=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uHasBloom;
uniform float uVignette;
uniform float uGrain;
uniform float uTime;
uniform float uDim;
uniform float uEnergy;

vec3 aces(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 centered = vUv - 0.5;
  float dist2 = dot(centered, centered);

  // Subtle edge chromatic dispersion during high-energy drops
  float disp = max(0.0, uEnergy - 0.45) * dist2 * 0.0045;
  vec3 col;
  if (disp > 0.0001) {
    vec2 off = centered * disp;
    col.r = texture(uScene, vUv + off).r;
    col.g = texture(uScene, vUv).g;
    col.b = texture(uScene, vUv - off).b;
  } else {
    col = texture(uScene, vUv).rgb;
  }

  if (uHasBloom > 0.5) {
    float bStr = uBloomStrength * (1.0 + uEnergy * 0.42);
    col += texture(uBloom, vUv).rgb * bStr;
  }

  col *= uDim;
  col = aces(col * 1.15);
  col = pow(col, vec3(1.0 / 2.2));

  // Soft edge vignette (applied in display space)
  col *= 1.0 - dist2 * (uVignette * 1.8);

  // Subtle film grain + anti-banding dither
  float n = hash12(gl_FragCoord.xy + fract(uTime * 17.13) * 100.0) - 0.5;
  col += n * uGrain;

  float dither = (hash12(gl_FragCoord.xy + 19.37) - 0.5) / 255.0;
  col += dither;

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;class Qi{constructor(e){this.gl=e,this.prog=Oe(e,bt,Zi),this.uScene=e.getUniformLocation(this.prog,"uScene"),this.uBloom=e.getUniformLocation(this.prog,"uBloom"),this.uBloomStrength=e.getUniformLocation(this.prog,"uBloomStrength"),this.uHasBloom=e.getUniformLocation(this.prog,"uHasBloom"),this.uVignette=e.getUniformLocation(this.prog,"uVignette"),this.uGrain=e.getUniformLocation(this.prog,"uGrain"),this.uTime=e.getUniformLocation(this.prog,"uTime"),this.uDim=e.getUniformLocation(this.prog,"uDim"),this.uEnergy=e.getUniformLocation(this.prog,"uEnergy")}render(e,n,i,o,s,r,l,h,c){const d=this.gl;d.bindFramebuffer(d.FRAMEBUFFER,null),d.viewport(0,0,o,s),d.disable(d.BLEND),d.useProgram(this.prog),d.bindVertexArray(c),d.activeTexture(d.TEXTURE0),d.bindTexture(d.TEXTURE_2D,e),d.uniform1i(this.uScene,0),d.activeTexture(d.TEXTURE1),d.bindTexture(d.TEXTURE_2D,n||e),d.uniform1i(this.uBloom,1),d.uniform1f(this.uHasBloom,i?1:0),d.uniform1f(this.uBloomStrength,U.bloomStrength),d.uniform1f(this.uVignette,U.vignette),d.uniform1f(this.uGrain,U.grain),d.uniform1f(this.uTime,r),d.uniform1f(this.uDim,l),d.uniform1f(this.uEnergy,h),d.drawArrays(d.TRIANGLE_STRIP,0,4),d.bindVertexArray(null)}}const eo=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uH;
uniform float uView;
uniform float uPedal;
uniform float uStill;
uniform float uBreath;
uniform float uEnergy;
uniform float uBassImpact;
uniform float uMoonPhase;
uniform float uTwoOctave;
uniform float uSkyAlpha;
uniform float uAuroraAlpha;
uniform float uDaoFactor;
uniform vec4 uSwells[8];

// Linear-space palette colors
uniform vec3 uSkyTop;
uniform vec3 uSkyHor;
uniform vec3 uHorGlow;
uniform vec3 uSeaTop;
uniform vec3 uSeaDeep;
uniform vec3 uLightColor;
uniform vec3 uSecondaryColor;
uniform vec3 uClimaxColor;
uniform sampler2D uEnergyTex;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i += 1) {
    v += a * vnoise(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

vec3 starLayer(vec2 px, float scale, float density, float time, float brightMul) {
  vec2 uv = px / scale;
  vec2 id = floor(uv);
  vec2 gv = fract(uv) - 0.5;
  vec2 rnd = hash22(id);
  if (rnd.x > density) return vec3(0.0);

  vec2 pos = (rnd - 0.5) * 0.68;
  vec2 d = gv - pos;
  float dist = length(d);
  float size = 0.042 + 0.055 * fract(rnd.y * 19.7);
  float core = smoothstep(size, 0.0, dist);
  // Subtle 4-ray diffraction spike on brightest hero stars
  float spike = (exp(-abs(d.x) * 44.0) * exp(-abs(d.y) * 8.0) +
                 exp(-abs(d.y) * 44.0) * exp(-abs(d.x) * 8.0)) *
                step(0.65, fract(rnd.x * 41.3));
  float freq = 0.25 + 0.55 * fract(rnd.x * 31.7);
  float twinkle = 0.62 + 0.38 * sin(time * freq * 6.28318 + rnd.y * 27.0);
  float mag = (0.35 + 1.65 * pow(fract(rnd.x * 53.1), 2.2)) * brightMul;

  vec3 tint = mix(uLightColor, uSecondaryColor, fract(rnd.y * 13.7) * 0.75);
  return tint * (core + spike * 0.45) * twinkle * mag;
}

vec3 evaluateSky(vec2 screenUv, float H, float aspect, bool forReflection) {
  float skyT = clamp(screenUv.y / max(H, 0.01), 0.0, 1.0);
  vec3 col = mix(uSkyTop, uSkyHor, pow(skyT, 1.35));

  // Atmospheric twilight horizon band (reacts to sustain pedal + musical energy)
  float distH = max(0.0, H - screenUv.y) / 0.14;
  float horAtm = exp(-distH * distH * 2.2) * (0.42 + uEnergy * 0.65 + uPedal * 0.25);
  col += uHorGlow * horAtm * uSkyAlpha;

  // Shinkai-style wispy clouds catching horizon glow
  if (!forReflection) {
    float cw = fbm(vec2(screenUv.x * 4.5 + uTime * 0.008, screenUv.y * 14.0 - uTime * 0.004));
    float cloudMask = smoothstep(0.50, 0.80, cw) * exp(-pow((screenUv.y - H * 0.78) / 0.14, 2.0));
    vec3 cloudCol = mix(uHorGlow * 0.9, uClimaxColor * 0.45, uEnergy * 0.65);
    col += cloudCol * cloudMask * 0.32 * uSkyAlpha;
  }

  // Milky Way diagonal galactic band + cosmic dust
  vec2 centered = vec2((screenUv.x - 0.5) * aspect, screenUv.y / max(H, 0.01) - 0.48);
  vec2 rotUv = vec2(centered.x * 0.86 - centered.y * 0.50, centered.x * 0.50 + centered.y * 0.86);
  float bandEnv = exp(-pow(rotUv.y / 0.28, 2.0));
  float nebNoise = fbm(rotUv * 3.8 + vec2(uTime * 0.003, 0.0));
  float rift = smoothstep(0.32, 0.78, nebNoise);
  float mwEnergyBoost = 0.55 + uEnergy * 0.85;
  vec3 mwCol = mix(uSecondaryColor * 0.14, uClimaxColor * 0.09, smoothstep(0.45, 0.82, nebNoise));
  col += mwCol * bandEnv * rift * mwEnergyBoost * smoothstep(H, H * 0.55, screenUv.y) * uSkyAlpha;

  // Climax / Easter-egg Astral Aurora Curtain
  float autoAurora = max(uAuroraAlpha, smoothstep(0.42, 0.92, uEnergy) * 0.45);
  if (autoAurora > 0.002) {
    float a1 = vnoise(vec2(screenUv.x * 4.2 + uTime * 0.06, screenUv.y * 2.8 - uTime * 0.03));
    float a2 = vnoise(vec2(screenUv.x * 8.5 - uTime * 0.08, screenUv.y * 5.2 + uTime * 0.04));
    float curtain = smoothstep(0.34, 0.86, a1 * 0.62 + a2 * 0.38);
    float aBand = exp(-pow((screenUv.y - H * 0.36) / (H * 0.30), 2.0));
    vec3 auroraTint = mix(uSecondaryColor, uClimaxColor, clamp(uAuroraAlpha * 4.5 + a1 * 0.5, 0.0, 1.0));
    col += auroraTint * curtain * aBand * autoAurora * 0.52 * uSkyAlpha;
  }

  // Stars (with optional Dao gathering warp)
  vec2 starUv = screenUv;
  if (uDaoFactor > 0.001) {
    vec2 sCenter = vec2(0.5, H * 0.46);
    starUv = mix(starUv, sCenter, uDaoFactor * 0.88);
  }
  vec2 starPx = starUv * uRes;
  float starFade = smoothstep(H, H * 0.62, screenUv.y);
  vec3 stars =
    starLayer(starPx, 42.0, 0.24, uTime, 1.35) +
    starLayer(starPx + 137.0, 22.0, 0.16, uTime, 0.85);
  if (!forReflection) {
    stars += starLayer(starPx + 311.0, 12.0, 0.11, uTime, 0.42);
  }
  col += stars * starFade * (1.0 + bandEnv * 0.9) * uSkyAlpha;

  // Real-date HDR Moon
  vec2 moonPos = vec2(0.78, 0.16 * H / 0.58);
  vec2 delta = (screenUv - moonPos) * vec2(aspect, 1.0);
  float minSide = min(uRes.x, uRes.y);
  float rNorm = 0.019 * (minSide / uRes.y);
  float dist = length(delta);

  float halo = exp(-dist / (rNorm * 3.8)) * 0.26 + exp(-dist / (rNorm * 11.0)) * 0.06;
  col += mix(uLightColor, uSecondaryColor, 0.25) * halo * uSkyAlpha;

  if (dist < rNorm * 1.15) {
    float aa = fwidth(dist);
    float disc = smoothstep(rNorm + aa, rNorm - aa, dist);
    vec2 nxy = delta / max(rNorm, 1e-5);
    float nz = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
    vec3 normal = vec3(nxy.x, -nxy.y, nz);
    float ang = uMoonPhase * 6.2831853;
    vec3 sunDir = normalize(vec3(-sin(ang), 0.12, -cos(ang)));
    float lit = smoothstep(-0.08, 0.14, dot(normal, sunDir));
    float limb = 0.78 + 0.22 * nz;
    vec3 moonCol = uLightColor * (0.04 + 2.35 * lit) * limb;
    col = mix(col, moonCol, disc * uSkyAlpha);
  }

  return col;
}

float waveHeight(vec2 p, float t, float energyScale) {
  float h = 0.0;
  h += (vnoise(vec2(p.x * 3.6 + t * 0.22, p.y * 1.6 - t * 0.28)) - 0.5) * 0.55;
  h += (vnoise(vec2(p.x * 8.4 - t * 0.18, p.y * 3.4 + t * 0.24)) - 0.5) * 0.30;
  if (uTwoOctave > 0.5) {
    h += (vnoise(vec2(p.x * 18.0 + t * 0.35, p.y * 8.5 - t * 0.32)) - 0.5) * 0.15;
  }
  return h * energyScale;
}

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uRes.x / max(uRes.y, 1.0);
  float H = uH;
  float seaVis = mix(1.0, 0.35, uView);

  if (screenUv.y < H) {
    vec3 skyCol = evaluateSky(screenUv, H, aspect, false);
    fragColor = vec4(skyCol, 1.0);
    return;
  }

  // Ocean perspective projection
  float dy = max(screenUv.y - H, 0.0008);
  float seaT = clamp(dy / max(1.0 - H, 0.01), 0.0, 1.0);
  float planeZ = 0.055 / dy;
  float planeX = (screenUv.x - 0.5) * planeZ * aspect;

  // Wave normal from multi-octave perspective noise (calms under rest/stillness)
  float waveScale = mix(1.0 + uEnergy * 0.48 + uBassImpact * 0.35, 0.15, uStill);
  float waveSpeed = 1.0 + uEnergy * 0.45;
  float tWave = uTime * waveSpeed;
  vec2 wp = vec2(planeX, planeZ);
  float eps = 0.025;
  float hC = waveHeight(wp, tWave, waveScale);
  float hX = waveHeight(wp + vec2(eps, 0.0), tWave, waveScale);
  float hZ = waveHeight(wp + vec2(0.0, eps), tWave, waveScale);
  vec3 N = normalize(vec3((hC - hX) * 1.4, 1.0, (hC - hZ) * 0.85));

  vec3 V = normalize(vec3((0.5 - screenUv.x) * 0.35, 0.14 + seaT * 0.55, -1.0));
  float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.8);

  // Reflected sky sample distorted by water ripples
  vec2 reflUv = vec2(
    clamp(screenUv.x + N.x * (0.04 + seaT * 0.03), 0.0, 1.0),
    clamp(H - dy * (1.15 - N.z * 0.25), 0.0, H - 0.002)
  );
  vec3 reflSky = evaluateSky(reflUv, H, aspect, true);

  vec3 baseSea = mix(uSeaTop, uSeaDeep, pow(seaT, 0.82));
  baseSea *= 1.0 + uBreath * 0.025 * sin(uTime * 0.628);

  // Physical Fresnel water mix
  vec3 col = mix(baseSea, reflSky, clamp(fresnel * (0.45 + 0.45 * uStill), 0.0, 0.92) * seaVis * uSkyAlpha);

  // Moonlit HDR specular glitter path on dark waves
  float stripW = 0.015 + seaT * 0.085;
  float dxMoon = abs((screenUv.x + N.x * 0.02) - 0.78);
  float stripMask = exp(-pow(dxMoon / stripW, 2.0));
  float spec = pow(clamp(0.55 + N.x * 2.2 + N.z * 1.4, 0.0, 1.0), 10.0);
  col += uLightColor * (spec * stripMask * (0.55 + 1.85 * pow(max(0.0, hC + 0.35), 2.0))) * seaVis * uSkyAlpha;

  // Dynamic horizon note energy refracted along ocean ripples
  float refrX = clamp(screenUv.x + N.x * (0.016 + 0.035 * seaT), 0.0, 1.0);
  vec2 horSample = texture(uEnergyTex, vec2(refrX, 0.5)).rg;
  float horNote = horSample.r * 2.4;
  float horBass = horSample.g;
  float distFade = exp(-seaT * mix(3.8, 1.9, clamp(horNote * 0.5 + uEnergy * 0.5, 0.0, 1.0)));
  vec3 noteReflCol = mix(uLightColor, uSecondaryColor, 0.45);
  noteReflCol = mix(noteReflCol, uClimaxColor, clamp(horBass * 0.7, 0.0, 0.8));
  float rippleHighlight = 0.45 + 1.4 * clamp(N.z + 0.35, 0.0, 1.2);
  col += noteReflCol * horNote * distFade * rippleHighlight * 0.32 * seaVis * uSkyAlpha;

  // Bass swells expanding across water plane
  for (int i = 0; i < 8; i += 1) {
    vec4 sw = uSwells[i];
    if (sw.w > 0.5) {
      float age = sw.y;
      float srcX = (sw.x - 0.5) * 1.6 * aspect;
      float d = length(vec2(planeX - srcX, planeZ - 0.25));
      float R = 0.08 * age * 6.5;
      float w = 0.32 + age * 0.14;
      float ring = exp(-pow((d - R) / w, 2.0)) * exp(-age / 3.6);
      col += mix(uSecondaryColor, uClimaxColor, uEnergy * 0.5) * (sw.z * 0.14 * ring) * seaVis;
    }
  }

  fragColor = vec4(col, 1.0);
}
`;class to{constructor(e){this.gl=e,this.prog=Oe(e,bt,eo),this.loc={uRes:e.getUniformLocation(this.prog,"uRes"),uTime:e.getUniformLocation(this.prog,"uTime"),uH:e.getUniformLocation(this.prog,"uH"),uView:e.getUniformLocation(this.prog,"uView"),uPedal:e.getUniformLocation(this.prog,"uPedal"),uStill:e.getUniformLocation(this.prog,"uStill"),uBreath:e.getUniformLocation(this.prog,"uBreath"),uEnergy:e.getUniformLocation(this.prog,"uEnergy"),uBassImpact:e.getUniformLocation(this.prog,"uBassImpact"),uMoonPhase:e.getUniformLocation(this.prog,"uMoonPhase"),uTwoOctave:e.getUniformLocation(this.prog,"uTwoOctave"),uSkyAlpha:e.getUniformLocation(this.prog,"uSkyAlpha"),uAuroraAlpha:e.getUniformLocation(this.prog,"uAuroraAlpha"),uDaoFactor:e.getUniformLocation(this.prog,"uDaoFactor"),uSwells:e.getUniformLocation(this.prog,"uSwells"),uSkyTop:e.getUniformLocation(this.prog,"uSkyTop"),uSkyHor:e.getUniformLocation(this.prog,"uSkyHor"),uHorGlow:e.getUniformLocation(this.prog,"uHorGlow"),uSeaTop:e.getUniformLocation(this.prog,"uSeaTop"),uSeaDeep:e.getUniformLocation(this.prog,"uSeaDeep"),uLightColor:e.getUniformLocation(this.prog,"uLightColor"),uSecondaryColor:e.getUniformLocation(this.prog,"uSecondaryColor"),uClimaxColor:e.getUniformLocation(this.prog,"uClimaxColor"),uEnergyTex:e.getUniformLocation(this.prog,"uEnergyTex")}}render(e,n,i){const o=this.gl;o.useProgram(this.prog),o.bindVertexArray(i),o.disable(o.BLEND),o.uniform2f(this.loc.uRes,e.vw,e.vh),o.uniform1f(this.loc.uTime,e.vt),o.uniform1f(this.loc.uH,e.H),o.uniform1f(this.loc.uView,e.view),o.uniform1f(this.loc.uPedal,e.pedal),o.uniform1f(this.loc.uStill,e.still),o.uniform1f(this.loc.uBreath,e.breath),o.uniform1f(this.loc.uEnergy,e.energy||0),o.uniform1f(this.loc.uBassImpact,e.bassImpact||0),o.uniform1f(this.loc.uMoonPhase,e.moonPhase),o.uniform1f(this.loc.uTwoOctave,e.twoOctave?1:0),o.uniform1f(this.loc.uSkyAlpha,e.skyAlpha),o.uniform1f(this.loc.uAuroraAlpha,e.auroraAlpha),o.uniform1f(this.loc.uDaoFactor,e.daoFactor),o.uniform4fv(this.loc.uSwells,e.swellsFlat);const s=e.palette;o.uniform3fv(this.loc.uSkyTop,s.skyTop),o.uniform3fv(this.loc.uSkyHor,s.skyHorizon),o.uniform3fv(this.loc.uHorGlow,s.horizonGlow),o.uniform3fv(this.loc.uSeaTop,s.seaTop),o.uniform3fv(this.loc.uSeaDeep,s.seaDeep),o.uniform3fv(this.loc.uLightColor,e.lightColor),o.uniform3fv(this.loc.uSecondaryColor,e.secondaryColor),o.uniform3fv(this.loc.uClimaxColor,e.climaxColor),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,n),o.uniform1i(this.loc.uEnergyTex,0),o.drawArrays(o.TRIANGLE_STRIP,0,4),o.bindVertexArray(null)}}const no=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uH;
uniform float uView;
uniform float uLoadProgress; // 0..1 while loading, 1 when ready
uniform float uIntroPhase;   // 0..1 during 2.4s intro, 1 when done
uniform float uEnergy;       // 0..1 global musical intensity
uniform vec3 uLightColor;    // linear primary
uniform vec3 uSecondaryColor;// linear secondary
uniform vec3 uClimaxColor;   // linear climax accent
uniform sampler2D uEnergyTex;

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  float dyPx = abs(screenUv.y - uH) * uRes.y;
  float coreLine = exp(-pow(dyPx / 1.15, 2.0));

  // Loading wipe outward from center
  float halfSpan = clamp(uLoadProgress, 0.0, 1.0) * 0.5;
  float spanMask = smoothstep(halfSpan + 0.004, halfSpan - 0.004, abs(screenUv.x - 0.5));
  if (uLoadProgress >= 0.999) spanMask = 1.0;

  vec2 eSample = texture(uEnergyTex, vec2(screenUv.x, 0.5)).rg;
  float noteEnergy = eSample.r * 2.5 * mix(1.0, 0.45, uView);
  float bassShock = eSample.g * mix(1.0, 0.35, uView);

  float baseLine = mix(0.14, 0.42, uView);
  vec3 tint = mix(uLightColor, uSecondaryColor, clamp(uEnergy * 0.6, 0.0, 0.7));
  tint = mix(tint, uClimaxColor, clamp(bassShock * 0.65, 0.0, 0.75));

  // Crisp HDR core at the horizon / key rail
  vec3 col = tint * coreLine * spanMask * (baseLine + noteEnergy * 1.45 + uEnergy * 0.45);

  // Soft upward atmospheric light-curtain above horizon driven by active notes
  float dyAbove = max(0.0, uH - screenUv.y);
  float curtainH = mix(0.025, 0.095, clamp(noteEnergy * 0.5 + uEnergy * 0.6, 0.0, 1.0));
  float curtain = exp(-dyAbove / curtainH) * step(screenUv.y, uH + 0.002);
  col += mix(uSecondaryColor, uClimaxColor, clamp(bassShock, 0.0, 0.8))
    * curtain * spanMask * (noteEnergy * 0.28 + bassShock * 0.22) * (1.0 - uView * 0.6);

  // Intro 0..1.2s twin photon dots splitting outward
  if (uIntroPhase < 0.999) {
    float p = clamp(uIntroPhase, 0.0, 1.0);
    float sep = smoothstep(0.25, 0.55, p) * 0.22;
    float fade = 1.0 - smoothstep(0.65, 1.0, p);
    float dL = length((screenUv - vec2(0.5 - sep, uH)) * vec2(uRes.x, uRes.y));
    float dR = length((screenUv - vec2(0.5 + sep, uH)) * vec2(uRes.x, uRes.y));
    float dots = (exp(-dL / 4.5) + exp(-dR / 4.5)) * 2.4 * fade;
    col += uLightColor * dots;
  }

  fragColor = vec4(col, 1.0);
}
`;class io{constructor(e){this.gl=e,this.prog=Oe(e,bt,no),this.loc={uRes:e.getUniformLocation(this.prog,"uRes"),uH:e.getUniformLocation(this.prog,"uH"),uView:e.getUniformLocation(this.prog,"uView"),uLoadProgress:e.getUniformLocation(this.prog,"uLoadProgress"),uIntroPhase:e.getUniformLocation(this.prog,"uIntroPhase"),uEnergy:e.getUniformLocation(this.prog,"uEnergy"),uLightColor:e.getUniformLocation(this.prog,"uLightColor"),uSecondaryColor:e.getUniformLocation(this.prog,"uSecondaryColor"),uClimaxColor:e.getUniformLocation(this.prog,"uClimaxColor"),uEnergyTex:e.getUniformLocation(this.prog,"uEnergyTex")},this.energyWidth=512,this.energy=new Float32Array(this.energyWidth),this.bassEnergy=new Float32Array(this.energyWidth),this.texData=new Uint8Array(this.energyWidth*4),this.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.tex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,this.energyWidth,1,0,e.RGBA,e.UNSIGNED_BYTE,this.texData)}injectNote(e,n,i=!1){const o=e*this.energyWidth,s=i?11:6.5,r=.35+1.45*Math.pow(n,1.25),l=Math.max(0,Math.floor(o-s*3)),h=Math.min(this.energyWidth-1,Math.ceil(o+s*3));for(let c=l;c<=h;c+=1){const d=(c-o)/s,u=Math.exp(-.5*d*d);this.energy[c]=Math.min(2.5,this.energy[c]+r*u),i&&(this.bassEnergy[c]=Math.min(1.5,this.bassEnergy[c]+r*.65*u))}}stepDecay(e){const n=Math.exp(-e/U.horizonEnergyTau),i=Math.exp(-e/.45);for(let s=0;s<this.energyWidth;s+=1){this.energy[s]*=n,this.bassEnergy[s]*=i;const r=Math.min(255,Math.floor(Math.min(2.5,this.energy[s])/2.5*255)),l=Math.min(255,Math.floor(Math.min(1,this.bassEnergy[s])*255)),h=s*4;this.texData[h]=r,this.texData[h+1]=l,this.texData[h+2]=0,this.texData[h+3]=255}const o=this.gl;o.bindTexture(o.TEXTURE_2D,this.tex),o.texSubImage2D(o.TEXTURE_2D,0,0,0,this.energyWidth,1,o.RGBA,o.UNSIGNED_BYTE,this.texData)}render(e,n){const i=this.gl;i.useProgram(this.prog),i.bindVertexArray(n),i.enable(i.BLEND),i.blendFunc(i.ONE,i.ONE),i.uniform2f(this.loc.uRes,e.vw,e.vh),i.uniform1f(this.loc.uH,e.H),i.uniform1f(this.loc.uView,e.view),i.uniform1f(this.loc.uLoadProgress,e.loadProgress),i.uniform1f(this.loc.uIntroPhase,e.introPhase),i.uniform1f(this.loc.uEnergy,e.energy||0),i.uniform3fv(this.loc.uLightColor,e.lightColor),i.uniform3fv(this.loc.uSecondaryColor,e.secondaryColor),i.uniform3fv(this.loc.uClimaxColor,e.climaxColor),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.tex),i.uniform1i(this.loc.uEnergyTex,0),i.drawArrays(i.TRIANGLE_STRIP,0,4),i.bindVertexArray(null)}}const oo=`#version 300 es
layout(location = 0) in vec2 aCorner; // 0..1 quad corner
layout(location = 1) in vec4 aA;
layout(location = 2) in vec4 aB;

uniform vec2 uRes;
uniform float uKind;
uniform float uH;
uniform float uCamScale;
uniform float uCamOffset;

out vec2 vLocal;
out vec4 vA;
out vec4 vB;

void main() {
  vA = aA;
  vB = aB;
  vLocal = aCorner * 2.0 - 1.0;

  vec2 center = vec2(0.0);
  vec2 halfSize = vec2(0.0);
  float kind = uKind;

  if (kind < 0.5) {
    // 0: Starburst flash / lighthouse: aA=(x,y,radPx,alpha), aB=(isUser, isAmber, isAccent, 0)
    center = vec2(aA.x * uCamScale + uCamOffset, aA.y);
    halfSize = vec2((aA.z * 2.2) / uRes.x, (aA.z * 2.2) / uRes.y);
  } else if (kind < 1.5) {
    // 1: Perspective ellipse ripple: aA=(x,y,rx,ry), aB=(alpha, isUser, isClimax, 0)
    center = vec2(aA.x, aA.y);
    halfSize = vec2(aA.z + 4.0 / uRes.x, aA.w + 4.0 / uRes.y);
  } else if (kind < 2.5) {
    // 2: Water reflection streak OR climax sky pillar:
    // aA=(x,yTop,yBot,widthPx), aB=(alpha,phase,isUser,isPillar)
    center = vec2(aA.x, 0.5 * (aA.y + aA.z));
    float wMul = aB.w > 0.5 ? 5.5 : 2.5;
    halfSize = vec2((aA.w * wMul) / uRes.x, max(0.002, 0.5 * abs(aA.z - aA.y)));
  } else if (kind < 3.5) {
    // 3: HDR diffraction star: aA=(x,y,radPx,alpha), aB=(isUser, spikeFlag, 0, 0)
    center = vec2(aA.x, aA.y);
    float mul = aB.y > 0.5 ? 3.8 : 2.8;
    halfSize = vec2((aA.z * mul) / uRes.x, (aA.z * mul) / uRes.y);
  } else if (kind < 4.5) {
    // 4: Constellation / arpeggio comet / shooting star: aA=(x0,y0,x1,y1), aB=(alpha,widthPx,isUser,isAccent)
    vec2 p0 = aA.xy;
    vec2 p1 = aA.zw;
    vec2 dir = p1 - p0;
    float len = max(length(dir * uRes), 1e-4);
    vec2 nPx = vec2(-dir.y * uRes.y, dir.x * uRes.x) / len;
    vec2 halfW = (nPx * (aB.y + 3.0)) / uRes;
    vec2 posScreen = mix(p0, p1, aCorner.x) + halfW * (aCorner.y * 2.0 - 1.0);
    vLocal = vec2(aCorner.x, aCorner.y * 2.0 - 1.0);
    gl_Position = vec4(posScreen.x * 2.0 - 1.0, (1.0 - posScreen.y) * 2.0 - 1.0, 0.0, 1.0);
    return;
  } else if (kind < 5.5) {
    // 5: Rising piano column: aA=(x,yTop,yBot,widthNorm), aB=(alpha,tailStartFrac,isUser,0)
    center = vec2(aA.x * uCamScale + uCamOffset, 0.5 * (aA.y + aA.z));
    halfSize = vec2(0.5 * aA.w * uCamScale + 3.0 / uRes.x, max(0.001, 0.5 * abs(aA.z - aA.y)));
  } else {
    // 6: Stardust ember particle: aA=(x,y,radPx,alpha), aB=(isUser,0,0,0)
    center = vec2(aA.x * uCamScale + uCamOffset, aA.y);
    halfSize = vec2((aA.z * 2.6) / uRes.x, (aA.z * 2.6) / uRes.y);
  }

  vec2 posScreen = center + vLocal * halfSize;
  gl_Position = vec4(posScreen.x * 2.0 - 1.0, (1.0 - posScreen.y) * 2.0 - 1.0, 0.0, 1.0);
}
`,so=`#version 300 es
precision highp float;

in vec2 vLocal;
in vec4 vA;
in vec4 vB;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uKind;
uniform float uTime;
uniform float uH;
uniform float uOpacity;
uniform float uEnergy;
uniform vec3 uLightColor;
uniform vec3 uSecondaryColor;
uniform vec3 uClimaxColor;
uniform vec3 uUserColor;
uniform vec3 uAmberColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  float alpha = 0.0;
  vec3 col = uLightColor;

  if (uKind < 0.5) {
    // 0: HDR Starburst onset flash / lighthouse
    float d = length(vLocal);
    float core = exp(-d * d * 12.0) * 1.9;
    float halo = exp(-d * d * 3.2) * 0.42;
    float flare = (exp(-abs(vLocal.x) * 14.0) * exp(-abs(vLocal.y) * 3.0) +
                   exp(-abs(vLocal.y) * 14.0) * exp(-abs(vLocal.x) * 3.0)) * 0.45;
    alpha = (core + halo + flare) * vA.w;
    if (vB.y > 0.5) {
      col = uAmberColor * 1.5;
      alpha += exp(-abs(vLocal.y) * 7.0) * (1.0 - abs(vLocal.x)) * 0.65 * vA.w;
    } else if (vB.x > 0.5) {
      col = uUserColor;
    } else if (vB.z > 0.5) {
      col = mix(uLightColor, uClimaxColor, 0.45 + 0.35 * uEnergy);
    } else {
      col = mix(uLightColor, uSecondaryColor, 0.25);
    }
  } else if (uKind < 1.5) {
    // 1: Perspective ellipse ripple (HDR crisp rim + soft aura)
    float rxPx = max(1.0, vA.z * uRes.x);
    float ryPx = max(1.0, vA.w * uRes.y);
    float distToUnit = abs(length(vLocal) - 1.0);
    vec2 g = vec2(vLocal.x / rxPx, vLocal.y / ryPx);
    float pxDist = distToUnit / max(length(g), 1e-5);
    float rim = exp(-pow(pxDist / 1.15, 2.0)) * 1.45 + exp(-pow(pxDist / 3.8, 2.0)) * 0.28;
    alpha = rim * vB.x;
    if (vB.y > 0.5) col = uUserColor;
    else if (vB.z > 0.5) col = mix(uSecondaryColor, uClimaxColor, 0.5);
    else col = mix(uLightColor, uSecondaryColor, 0.35);
  } else if (uKind < 2.5) {
    if (vB.w > 0.5) {
      // 2B: Upward climax volumetric astral light pillar (vLocal.y: -1=top, +1=horizon)
      float xCore = exp(-vLocal.x * vLocal.x * 16.0);
      float xWide = exp(-vLocal.x * vLocal.x * 2.8) * 0.45;
      float t = clamp(vLocal.y * 0.5 + 0.5, 0.0, 1.0); // 0=top, 1=horizon
      float yGrad = pow(t, 2.1) * smoothstep(1.0, 0.90, t);
      alpha = (xCore + xWide) * yGrad * vB.x * 1.35;
      col = vB.z > 0.5 ? uUserColor : mix(uSecondaryColor, uClimaxColor, 0.45 * (1.0 - t) + uEnergy * 0.35);
    } else {
      // 2A: Shimmering water reflection streak
      float xEnv = exp(-vLocal.x * vLocal.x * 4.0);
      float yMask = smoothstep(-1.0, -0.7, vLocal.y) * smoothstep(1.0, 0.65, vLocal.y);
      float n = vnoise(vec2(vB.y * 13.7, vLocal.y * 9.0 - uTime * 1.5));
      float chop = smoothstep(0.25, 0.78, n);
      alpha = xEnv * yMask * (0.4 + 0.75 * chop) * vB.x * 1.35;
      col = vB.z > 0.5 ? uUserColor : mix(uLightColor, uSecondaryColor, 0.35);
    }
  } else if (uKind < 3.5) {
    // 3: HDR diffraction star
    float d = length(vLocal);
    float core = exp(-d * d * 16.0) * 2.2;
    float halo = exp(-d * d * 3.5) * 0.5;
    float spike = vB.y > 0.5
      ? (exp(-abs(vLocal.x) * 16.0) * exp(-abs(vLocal.y) * 3.5) +
         exp(-abs(vLocal.y) * 16.0) * exp(-abs(vLocal.x) * 3.5)) * 0.6
      : 0.0;
    alpha = (core + halo + spike) * vA.w;
    col = vB.x > 0.5 ? uUserColor : mix(uLightColor, uSecondaryColor, 0.3);
  } else if (uKind < 4.5) {
    // 4: Comet ribbon / constellation / shooting star trail
    float wDist = abs(vLocal.y);
    float core = exp(-wDist * wDist * 14.0) * 1.45;
    float glow = exp(-wDist * wDist * 2.6) * 0.4;
    float taper = vB.w > 0.5 ? smoothstep(0.0, 0.85, vLocal.x) : 1.0;
    alpha = (core + glow) * vB.x * taper;
    if (vB.z > 0.5) col = uUserColor;
    else if (vB.w > 0.5) col = mix(uSecondaryColor, uClimaxColor, vLocal.x * (0.35 + uEnergy * 0.4));
    else col = mix(uLightColor, uSecondaryColor, 0.4);
  } else if (uKind < 5.5) {
    // 5: Rising piano column with glowing glass edges & leading top cap
    float fracY = vLocal.y * 0.5 + 0.5; // 0=top leading edge, 1=bottom
    float edgeMask = smoothstep(1.0, 0.72, abs(vLocal.x));
    float sideRim = exp(-pow((abs(vLocal.x) - 0.78) * 5.5, 2.0)) * 0.65;
    float topCap = exp(-fracY * 18.0) * 1.35 * smoothstep(1.0, 0.6, abs(vLocal.x));
    float yCorner = smoothstep(1.0, 0.88, abs(vLocal.y));
    float screenY = mix(vA.y, vA.z, fracY);
    float heightFade = smoothstep(uH - 0.58, uH, screenY);
    float bodyAlpha = vB.x * 0.85;
    if (vB.y > 0.001 && fracY > vB.y) {
      bodyAlpha *= 0.25;
    }
    alpha = (edgeMask * bodyAlpha + sideRim * bodyAlpha + topCap * vB.x) * yCorner * heightFade;
    col = vB.z > 0.5
      ? uUserColor
      : mix(mix(uLightColor, uClimaxColor, uEnergy * 0.4), uSecondaryColor, fracY * 0.8);
  } else {
    // 6: HDR Stardust ember particle
    float d = length(vLocal);
    float bokeh = exp(-d * d * 8.0) * 1.85 + exp(-d * d * 2.5) * 0.35;
    alpha = bokeh * vA.w;
    col = vB.x > 0.5 ? uUserColor : mix(uSecondaryColor, uClimaxColor, fract(vA.x * 37.1) * 0.55);
  }

  alpha *= uOpacity;
  if (alpha <= 0.001) discard;
  fragColor = vec4(col * alpha, alpha);
}
`;class ro{constructor(e,n){this.gl=e,this.maxCapacity=n,this.prog=Oe(e,oo,so),this.geom=Ut(e,n,[4,4]),this.cpuBuf=new Float32Array(n*8),this.count=0,this.loc={uRes:e.getUniformLocation(this.prog,"uRes"),uKind:e.getUniformLocation(this.prog,"uKind"),uH:e.getUniformLocation(this.prog,"uH"),uTime:e.getUniformLocation(this.prog,"uTime"),uOpacity:e.getUniformLocation(this.prog,"uOpacity"),uEnergy:e.getUniformLocation(this.prog,"uEnergy"),uCamScale:e.getUniformLocation(this.prog,"uCamScale"),uCamOffset:e.getUniformLocation(this.prog,"uCamOffset"),uLightColor:e.getUniformLocation(this.prog,"uLightColor"),uSecondaryColor:e.getUniformLocation(this.prog,"uSecondaryColor"),uClimaxColor:e.getUniformLocation(this.prog,"uClimaxColor"),uUserColor:e.getUniformLocation(this.prog,"uUserColor"),uAmberColor:e.getUniformLocation(this.prog,"uAmberColor")}}reset(){this.count=0}push(e,n,i,o,s,r,l,h){if(this.count>=this.maxCapacity)return;const c=this.count*8;this.cpuBuf[c]=e,this.cpuBuf[c+1]=n,this.cpuBuf[c+2]=i,this.cpuBuf[c+3]=o,this.cpuBuf[c+4]=s,this.cpuBuf[c+5]=r,this.cpuBuf[c+6]=l,this.cpuBuf[c+7]=h,this.count+=1}draw(e,n,i,o=!1){if(this.count===0||n<=.001)return;const s=this.gl;s.useProgram(this.prog),s.bindVertexArray(this.geom.vao),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE),s.bindBuffer(s.ARRAY_BUFFER,this.geom.instBuf),s.bufferSubData(s.ARRAY_BUFFER,0,this.cpuBuf.subarray(0,this.count*8)),s.uniform2f(this.loc.uRes,i.vw,i.vh),s.uniform1f(this.loc.uKind,e),s.uniform1f(this.loc.uH,i.H),s.uniform1f(this.loc.uTime,i.vt),s.uniform1f(this.loc.uOpacity,n),s.uniform1f(this.loc.uEnergy,i.energy||0),s.uniform1f(this.loc.uCamScale,o?i.camScale:1),s.uniform1f(this.loc.uCamOffset,o?i.camOffset:0),s.uniform3fv(this.loc.uLightColor,i.lightColor),s.uniform3fv(this.loc.uSecondaryColor,i.secondaryColor),s.uniform3fv(this.loc.uClimaxColor,i.climaxColor),s.uniform3fv(this.loc.uUserColor,i.userColor),s.uniform3fv(this.loc.uAmberColor,i.amberColor),s.drawArraysInstanced(s.TRIANGLE_STRIP,0,4,this.count),s.bindVertexArray(null)}}const ao=`#version 300 es
layout(location = 0) in vec2 aCorner; // 0..1
layout(location = 1) in vec4 aKeyGeom; // (x, width, isBlack, morphProgress)
layout(location = 2) in vec4 aKeyState; // (pressAmt, glowAlpha, isUser, isC4orC)

uniform float uH;
uniform float uKbNormH;
uniform float uResY;
uniform float uCamScale;
uniform float uCamOffset;

out vec2 vUv;
out vec4 vGeom;
out vec4 vState;

void main() {
  vUv = aCorner;
  vGeom = aKeyGeom;
  vState = aKeyState;

  float x = aKeyGeom.x * uCamScale + uCamOffset;
  float w = aKeyGeom.y * uCamScale;
  float isBlack = aKeyGeom.z;
  float prog = aKeyGeom.w;

  float keyH = (isBlack > 0.5 ? uKbNormH * 0.62 : uKbNormH) * prog;
  float pressDrop = (aKeyState.x * 1.5) / uResY;
  float topY = uH + pressDrop;
  float botY = topY + keyH;

  float sx = x + (aCorner.x - 0.5) * w;
  float sy = mix(topY, botY, aCorner.y);

  gl_Position = vec4(sx * 2.0 - 1.0, (1.0 - sy) * 2.0 - 1.0, 0.0, 1.0);
}
`,co=`#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vGeom;
in vec4 vState;
out vec4 fragColor;

uniform float uOpacity;
uniform vec2 uRes;
uniform float uKbNormH;
uniform vec3 uLightColor;    // linear primary
uniform vec3 uSecondaryColor;// linear secondary
uniform vec3 uUserColor;     // linear user glass color

void main() {
  float isBlack = vGeom.z;
  float prog = vGeom.w;
  if (prog <= 0.01 || uOpacity <= 0.01) discard;

  float keyWpx = max(1.0, vGeom.y * uRes.x);
  float keyHpx = max(1.0, (isBlack > 0.5 ? uKbNormH * 0.62 : uKbNormH) * uRes.y * prog);
  vec2 px = vec2(vUv.x * keyWpx, vUv.y * keyHpx);

  // Linear dark obsidian key surfaces (proper contrast in HDR linear pipeline)
  vec3 col;
  if (isBlack > 0.5) {
    vec3 topB = vec3(0.002, 0.003, 0.006);
    vec3 botB = vec3(0.005, 0.008, 0.016);
    col = mix(topB, botB, vUv.y);
    if (px.y < 1.5) {
      col += uSecondaryColor * 0.04;
    }
    if (px.x < 1.0 || px.x > keyWpx - 1.0) {
      col += uSecondaryColor * 0.02;
    }
  } else {
    vec3 topC = vec3(0.006, 0.010, 0.020);
    vec3 botC = vec3(0.013, 0.020, 0.036);
    col = mix(topC, botC, vUv.y);

    // Subtle key rail highlight at horizon
    if (px.y < 1.5) {
      col += uLightColor * 0.045;
    }
    // Crisp 1px etched key gap separator
    if (px.x < 1.0 || px.x > keyWpx - 1.0) {
      col += uLightColor * 0.028;
    }

    // C-key anchor dot (brighter on C4)
    float cFlag = vState.w;
    if (cFlag > 0.5) {
      vec2 dotPos = vec2(keyWpx * 0.5, keyHpx - 12.0);
      float d = length(px - dotPos);
      float dotAlpha = cFlag > 1.5 ? 0.45 : 0.18;
      float dotMask = smoothstep(2.2, 1.0, d);
      col = mix(col, uLightColor * 0.8, dotMask * dotAlpha);
    }
  }

  // Luminous HDR key press glow rising from bottom strike point
  float glow = vState.y;
  if (glow > 0.002) {
    vec2 gDelta = vec2((vUv.x - 0.5) * 1.45, (vUv.y - 0.90) * 1.12);
    float rad = exp(-dot(gDelta, gDelta) * 3.8);
    float topBar = exp(-vUv.y * 12.0) * 0.65;
    vec3 gCol = vState.z > 0.5 ? uUserColor : mix(uLightColor, uSecondaryColor, (1.0 - vUv.y) * 0.5);
    col += gCol * glow * (0.45 + 1.85 * rad + topBar);
  }

  fragColor = vec4(col, uOpacity * prog);
}
`;class lo{constructor(e){this.gl=e,this.prog=Oe(e,ao,co),this.whiteGeom=Ut(e,ve.length,[4,4]),this.blackGeom=Ut(e,Me.length,[4,4]),this.whiteBuf=new Float32Array(ve.length*8),this.blackBuf=new Float32Array(Me.length*8),this.loc={uH:e.getUniformLocation(this.prog,"uH"),uKbNormH:e.getUniformLocation(this.prog,"uKbNormH"),uResY:e.getUniformLocation(this.prog,"uResY"),uRes:e.getUniformLocation(this.prog,"uRes"),uCamScale:e.getUniformLocation(this.prog,"uCamScale"),uCamOffset:e.getUniformLocation(this.prog,"uCamOffset"),uOpacity:e.getUniformLocation(this.prog,"uOpacity"),uLightColor:e.getUniformLocation(this.prog,"uLightColor"),uSecondaryColor:e.getUniformLocation(this.prog,"uSecondaryColor"),uUserColor:e.getUniformLocation(this.prog,"uUserColor")},this.keyStates=xt.map(()=>({pressed:!1,vel:0,pressAmt:0,glow:0,isUser:!1,releaseVT:-1,soundEndVT:-1}))}noteOn(e,n,i,o){const s=C(Math.round(e)-21,0,87),r=this.keyStates[s];r.pressed=!0,r.vel=n,r.pressAmt=1,r.glow=Math.pow(n,1.4),r.isUser=i,r.soundEndVT=o,r.releaseVT=-1}noteUp(e,n,i){const o=C(Math.round(e)-21,0,87),s=this.keyStates[o];s.pressed=!1,s.releaseVT=n,i!=null&&(s.soundEndVT=i)}resetAll(){for(const e of this.keyStates)e.pressed=!1,e.pressAmt=0,e.glow=0,e.isUser=!1,e.releaseVT=-1,e.soundEndVT=-1}render(e){if(e.view<=.005)return;const n=this.gl,i=e.vt,o=U.keyReleaseMs/1e3;for(let l=0;l<88;l+=1){const h=this.keyStates[l],c=21+l;if(h.pressed)h.pressAmt=1,h.glow=Math.pow(h.vel,1.4);else if(h.releaseVT>=0){const d=i-h.releaseVT;h.pressAmt=Math.max(0,1-d/.08);const u=Math.max(0,1-d/o),a=Math.pow(h.vel,1.4)*u,f=c<F.noDamperFrom&&h.soundEndVT>i&&h.soundEndVT-h.releaseVT>.05;h.glow=f?Math.max(a,Math.pow(h.vel,1.4)*.15):a}else h.pressAmt=0,h.glow=0}const s=e.keyWidth,r=s*.58;for(let l=0;l<ve.length;l+=1){const h=ve[l],c=this.keyStates[h.midi-21],d=.35*(Math.abs(l-25.5)/25.5),u=e.reducedMotion?e.view:Lt(C((e.view-d)/.65,0,1)),a=l*8;this.whiteBuf[a]=h.x,this.whiteBuf[a+1]=s,this.whiteBuf[a+2]=0,this.whiteBuf[a+3]=u,this.whiteBuf[a+4]=c.pressAmt,this.whiteBuf[a+5]=c.glow,this.whiteBuf[a+6]=c.isUser?1:0,this.whiteBuf[a+7]=h.isC4?2:h.isC?1:0}for(let l=0;l<Me.length;l+=1){const h=Me[l],c=this.keyStates[h.midi-21],d=.35*(Math.abs(h.whiteIdx-25.5)/25.5)+.15,u=e.reducedMotion?e.view:Lt(C((e.view-d)/.5,0,1)),a=l*8;this.blackBuf[a]=h.x,this.blackBuf[a+1]=r,this.blackBuf[a+2]=1,this.blackBuf[a+3]=u,this.blackBuf[a+4]=c.pressAmt,this.blackBuf[a+5]=c.glow,this.blackBuf[a+6]=c.isUser?1:0,this.blackBuf[a+7]=0}n.useProgram(this.prog),n.enable(n.BLEND),n.blendFunc(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA),n.uniform1f(this.loc.uH,e.H),n.uniform1f(this.loc.uKbNormH,e.keyboardNormH),n.uniform1f(this.loc.uResY,e.vh),n.uniform2f(this.loc.uRes,e.vw,e.vh),n.uniform1f(this.loc.uCamScale,e.camScale),n.uniform1f(this.loc.uCamOffset,e.camOffset),n.uniform1f(this.loc.uOpacity,e.reducedMotion?e.view:1),n.uniform3fv(this.loc.uLightColor,e.lightColor),n.uniform3fv(this.loc.uSecondaryColor,e.secondaryColor),n.uniform3fv(this.loc.uUserColor,e.userColor||et.glass),n.bindVertexArray(this.whiteGeom.vao),n.bindBuffer(n.ARRAY_BUFFER,this.whiteGeom.instBuf),n.bufferSubData(n.ARRAY_BUFFER,0,this.whiteBuf),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,ve.length),n.bindVertexArray(this.blackGeom.vao),n.bindBuffer(n.ARRAY_BUFFER,this.blackGeom.instBuf),n.bufferSubData(n.ARRAY_BUFFER,0,this.blackBuf),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,Me.length),n.bindVertexArray(null)}}const uo=29.530588853,ho=Date.UTC(2e3,0,6,18,14)/864e5;function yn(t=new Date){const n=((t.getTime()/864e5-ho)/uo%1+1)%1,i=(1-Math.cos(n*2*Math.PI))/2;return{phase:n,illum:i,name:["新月","娥眉月","上弦月","盈凸月","满月","亏凸月","下弦月","残月"][Math.round(n*8)%8]}}class fo{constructor(e,n){if(this.canvas=e,this.fallbackContainer=n,this.glCtx=Ki(e),this.webgl2=!!this.glCtx,this.lastTimeMs=performance.now(),this.sceneFbo=null,this.fallbackPool=[],this.fallbackIdx=0,this.webgl2){const{gl:i,hasFloatFbo:o}=this.glCtx;this.gl=i,this.quality=new Yi(o),this.quad=Wi(i),this.backdrop=new to(i),this.horizon=new io(i),this.batch=new ro(i,2048),this.keyboard=new lo(i),this.bloom=new Ji(i,o),this.composite=new Qi(i),this.resize()}else this.initFallbackDOM()}initFallbackDOM(){if(this.fallbackContainer){this.fallbackContainer.hidden=!1;for(let e=0;e<32;e+=1){const n=document.createElement("span");n.className="fb-dot",this.fallbackContainer.appendChild(n),this.fallbackPool.push(n)}}}spawnFallbackDot(e,n){if(!this.fallbackPool.length)return;const i=this.fallbackPool[this.fallbackIdx];this.fallbackIdx=(this.fallbackIdx+1)%this.fallbackPool.length,i.style.left=`${(e*100).toFixed(2)}%`,i.style.opacity=String(.35+n*.65),i.classList.remove("is-pop"),i.offsetWidth,i.classList.add("is-pop")}resize(){if(!this.webgl2)return;const e=this.gl,n=this.quality.getDpr(),i=Math.max(1,Math.floor(window.innerWidth*n)),o=Math.max(1,Math.floor(window.innerHeight*n));if(this.canvas.width===i&&this.canvas.height===o&&this.sceneFbo)return;this.canvas.width=i,this.canvas.height=o,this.sceneFbo&&(e.deleteFramebuffer(this.sceneFbo.fbo),e.deleteTexture(this.sceneFbo.tex));const s=this.quality.config;this.sceneFbo=gn(e,i,o,this.glCtx.hasFloatFbo),s.bloomEnabled&&this.bloom.resize(i,o,s.bloomLevels)}renderFrame(e,n,i,o,s,r){const l=performance.now(),h=Math.max(1,l-this.lastTimeMs);this.lastTimeMs=l;const c=Math.min(.1,h/1e3),d=i.visualClockNow(),u=window.innerWidth,a=window.innerHeight,f=this.quality?.reducedMotion?.4:1.4;if(Math.abs(n.view-n.viewTarget)>.001){const G=n.viewTarget>n.view?1:-1;n.view=C(n.view+G*c/f,0,1)}else n.view=n.viewTarget;const g=at(n.view,u,a);if(!this.webgl2){e.update({vt:d,dt:c,songTime:i.visualSongTime(),rate:i.rate,playing:n.phase==="Playing",phase:n.phase,vw:u,vh:a,H:g.H,view:n.view,keyWidth:g.keyWidth,horizonLayer:null,keyboardLayer:{keyStates:[],noteOn(){},noteUp(){}},batch:null,qualityCfg:{particleScale:0},reducedMotion:!0,livePedalDown:r,onWebGLFallbackFlash:(G,Fe)=>this.spawnFallbackDot(G,Fe)});return}this.quality.sampleFrame(h)&&(this.resize(),n.qualityTier=this.quality.config.tier),this.horizon.stepDecay(c);const p=this.quality.config;let v=1,E=1,k=1;if(n.phase==="Gate")v=0,E=0;else if(n.phase==="Loading")v=0,E=n.loadProgress;else if(n.phase==="Intro"&&o>=0){const G=d-o;k=C(G/2.4,0,1),v=Y(.5,1,k)}const B=yn(),b=this.gl;b.bindFramebuffer(b.FRAMEBUFFER,this.sceneFbo.fbo),b.viewport(0,0,this.sceneFbo.width,this.sceneFbo.height);const M=e.update({vt:d,dt:c,songTime:i.visualSongTime(),rate:i.rate,playing:n.phase==="Playing",phase:n.phase,vw:u,vh:a,H:g.H,view:n.view,keyWidth:g.keyWidth,horizonLayer:this.horizon,keyboardLayer:this.keyboard,batch:this.batch,qualityCfg:p,reducedMotion:this.quality.reducedMotion,livePedalDown:r,beforeDrawBatches:G=>{this.backdrop.render({...G,moonPhase:B.phase,twoOctave:p.twoOctaveSea,skyAlpha:v,breath:n.phase==="Paused"||n.phase==="Interlude"||n.phase==="Gate"?1:0},this.horizon.tex,this.quad.vao),this.horizon.render({...G,loadProgress:E,introPhase:k},this.quad.vao)}});this.keyboard.render({...M,keyboardNormH:g.keyboardNormH});let j=null;p.bloomEnabled&&(j=this.bloom.render(this.sceneFbo.tex,this.sceneFbo.width,this.sceneFbo.height,this.quad.vao)),this.composite.render(this.sceneFbo.tex,j,p.bloomEnabled,this.canvas.width,this.canvas.height,d,s,M.energy||0,this.quad.vao)}}const tn={KeyA:0,KeyW:1,KeyS:2,KeyE:3,KeyD:4,KeyF:5,KeyT:6,KeyG:7,KeyY:8,KeyH:9,KeyU:10,KeyJ:11,KeyK:12,KeyO:13,KeyL:14,KeyP:15,Semicolon:16,Quote:17},po=["KeyA","KeyS","KeyD","KeyF","KeyG","KeyH","KeyJ","KeyK","KeyL","Semicolon","Quote"],mo=["KeyW","KeyE","KeyT","KeyY","KeyU","KeyO","KeyP"],go=[0,2,4,5,7,9,11],yo=[0,2,3,5,7,8,10];class vo{constructor(e){this.deps=e,this.octaveShift=0,this.heldKeys=new Map,this.letterRing="",this.midiRequested=!1}getScalePitchForIndex(e,n){const{song:i,songTime:o}=this.deps.getSongContext();let s=0,r="major";if(i&&i.analysis.keyTimeline.length){const a=i.analysis.keyTimeline,f=C(Math.floor(o),0,a.length-1);for(let g=f;g>=0;g-=1)if(a[g].conf>=.05){s=a[g].tonic,r=a[g].mode;break}}let l=60;if(i&&i.analysis.melody.length){const a=[];for(const f of i.analysis.melody){const g=i.notes[f];g.t>=o-8&&g.t<=o+.5&&a.push(g.midi)}if(a.length){a.sort((p,v)=>p-v);const f=a[Math.floor(a.length/2)],g=Math.floor(f/12)*12;l=C(g,48,72)}}const h=r==="minor"?yo:go,c=e%7,d=Math.floor(e/7)+(n?1:0);let u=l+s+h[c]+d*12+this.octaveShift*12;if(i&&i.notes.length){const a=new Float32Array(12);for(let p=i.notes.length-1;p>=0;p-=1){const v=i.notes[p];if(!(v.t>o)){if(v.t<o-1.5)break;a[v.midi%12]+=v.vel}}const f=Array.from({length:12},(p,v)=>({pc:v,s:a[v]})).filter(p=>p.s>0).sort((p,v)=>v.s-p.s).slice(0,3).map(p=>p.pc),g=(u%12+12)%12;if(f.length&&!f.includes(g))for(const p of f){if((g+1)%12===p){u+=1;break}if((g+11)%12===p){u-=1;break}}}return C(u,21,108)}resolvePlayableMidi(e){const n=this.deps.getState();if(n.phase==="Playing"&&n.settings.harmonicAssist){const s=po.indexOf(e);if(s>=0)return{midi:this.getScalePitchForIndex(s,!1),assist:!0};const r=mo.indexOf(e);if(r>=0)return{midi:this.getScalePitchForIndex(r,!0),assist:!0}}return e in tn?{midi:C(60+tn[e]+this.octaveShift*12,21,108),assist:!1}:null}bind(){window.addEventListener("keydown",e=>{if(e.isComposing||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const n=e.target&&e.target.tagName;if(n==="INPUT"||n==="TEXTAREA")return;if(this.deps.getState().phase==="Gate"){(e.code==="Enter"||e.code==="Space")&&(e.preventDefault(),this.deps.onEnterGate());return}if(/^[a-zA-Z]$/.test(e.key)&&(this.letterRing=(this.letterRing+e.key.toLowerCase()).slice(-8),this.letterRing.endsWith("aurora")?this.deps.onEasterEgg("aurora"):this.letterRing.endsWith("dao")&&this.deps.onEasterEgg("dao")),e.code==="Space"){e.preventDefault(),this.deps.onControl("togglePlay");return}if(e.code==="ArrowLeft"){e.preventDefault(),this.deps.onControl(e.shiftKey?"prevTrack":"seekBack");return}if(e.code==="ArrowRight"){e.preventDefault(),this.deps.onControl(e.shiftKey?"nextTrack":"seekForward");return}if(e.code==="ArrowUp"){e.preventDefault(),this.deps.onControl("volUp");return}if(e.code==="ArrowDown"){e.preventDefault(),this.deps.onControl("volDown");return}if(e.code==="KeyV"){this.deps.onControl("toggleView");return}if(e.code==="KeyM"){this.deps.onControl("toggleProgram");return}if(e.code==="KeyN"){this.deps.onControl("nextTrack");return}if(e.code==="KeyB"){this.deps.onControl("prevTrack");return}if(e.code==="Enter"){e.preventDefault(),this.deps.onControl("togglePure");return}if(e.code==="Escape"){this.deps.onControl("escape");return}if(e.key==="0"){this.deps.onControl("toggleMute");return}if(e.key==="?"||e.code==="Slash"&&e.shiftKey){this.deps.onControl("toggleHelp");return}if(e.code==="KeyZ"){this.octaveShift=Math.max(-2,this.octaveShift-1);return}if(e.code==="KeyX"){this.octaveShift=Math.min(2,this.octaveShift+1);return}if(this.heldKeys.has(e.code))return;const o=this.resolvePlayableMidi(e.code);if(!o)return;this.midiRequested||(this.midiRequested=!0,this.deps.onLazyWebMIDI());const s=e.shiftKey?.85:.55,r=C(s+(Math.random()-.5)*.1,.1,.98);this.heldKeys.set(e.code,{midi:o.midi,assist:o.assist}),this.deps.onNoteOn(o.midi,r,o.assist)}),window.addEventListener("keyup",e=>{const n=this.heldKeys.get(e.code);n&&(this.heldKeys.delete(e.code),this.deps.onNoteOff(n.midi,n.assist))}),window.addEventListener("blur",()=>{for(const e of this.heldKeys.values())this.deps.onNoteOff(e.midi,e.assist);this.heldKeys.clear()})}}class xo{constructor({onNoteOn:e,onNoteOff:n,onPedal:i,onSoftPedal:o,onConnected:s}){this.onNoteOn=e,this.onNoteOff=n,this.onPedal=i,this.onSoftPedal=o,this.onConnected=s,this.access=null,this.requested=!1,this.announced=new Set}async ensureConnected(){if(!(this.requested||!navigator.requestMIDIAccess)){this.requested=!0;try{this.access=await navigator.requestMIDIAccess({sysex:!1}),this.bindInputs(),this.access.onstatechange=()=>this.bindInputs()}catch{}}}bindInputs(){if(this.access)for(const e of this.access.inputs.values())!this.announced.has(e.id)&&e.state==="connected"&&(this.announced.add(e.id),this.onConnected?.(e.name||"MIDI Keyboard")),e.onmidimessage=n=>this.handleMessage(n.data)}handleMessage(e){if(!e||e.length<2)return;const n=e[0]&240,i=e[1],o=e.length>2?e[2]:0;n===144&&o>0?this.onNoteOn(i,o/127):n===128||n===144&&o===0?this.onNoteOff(i):n===176&&(i===64?this.onPedal(o>=64):i===67&&this.onSoftPedal(o>=64))}}const bo=[0,2,4,5,7,9,11],wo=[0,2,3,5,7,8,10];class To{constructor(e,n){this.canvas=e,this.deps=n,this.activePointers=new Map,this.lastSeaHoverTime=0}snapHarmonic(e){const n=this.deps.getState();if(n.phase!=="Playing"||!n.settings.harmonicAssist)return e;const{song:i,songTime:o}=this.deps.getSongContext();let s=0,r="major";if(i&&i.analysis.keyTimeline.length){const d=i.analysis.keyTimeline,u=C(Math.floor(o),0,d.length-1);for(let a=u;a>=0;a-=1)if(d[a].conf>=.05){s=d[a].tonic,r=d[a].mode;break}}const l=r==="minor"?wo:bo;let h=e,c=99;for(let d=-2;d<=2;d+=1){const u=C(e+d,21,108),a=((u-s)%12+12)%12;l.includes(a)&&Math.abs(d)<c&&(c=Math.abs(d),h=u)}return h}bind(){this.canvas.addEventListener("pointerdown",n=>{const i=this.deps.getState();if(i.phase==="Gate"||i.programOpen||i.settingsOpen||i.helpOpen)return;const o=window.innerWidth,s=window.innerHeight,r=n.clientX/Math.max(1,o),l=n.clientY/Math.max(1,s),h=at(i.view,o,s),{camScale:c,camOffset:d}=this.deps.getCamera();let u=null;if(i.view>.5&&l>=h.H){const a=h.H+h.keyboardNormH*.62,f=l<=a;u=Zt(r,c,d,f)}else i.view<=.5&&l>=h.H-.08&&(u=this.snapHarmonic(Zt(r,1,0,!1)));u!==null&&(this.activePointers.set(n.pointerId,u),this.deps.onNoteOn(u,.6,i.settings.harmonicAssist))});const e=n=>{const i=this.activePointers.get(n.pointerId);if(i==null)return;this.activePointers.delete(n.pointerId);const o=this.deps.getState();this.deps.onNoteOff(i,o.settings.harmonicAssist)};this.canvas.addEventListener("pointerup",e),this.canvas.addEventListener("pointercancel",e),this.canvas.addEventListener("pointermove",n=>{const i=this.deps.getState();if(i.view>.5||i.phase==="Gate")return;const o=window.innerHeight,s=window.innerWidth,r=at(i.view,s,o);if(n.clientY/Math.max(1,o)>r.H+.01){const h=performance.now();h-this.lastSeaHoverTime>=400&&(this.lastSeaHoverTime=h,this.deps.onSeaHoverRipple(n.clientX/Math.max(1,s)))}}),this.canvas.addEventListener("dblclick",()=>{this.deps.getState().phase!=="Gate"&&this.deps.onTogglePure()})}}function So(t){return String(t||"").replace(/\.(mid|midi)$/i,"")}async function ko(t){if(!t)throw new Error("INVALID");if(t.size>W.maxFileBytes){const h=new Error("TOO_LARGE");throw h.code="TOO_LARGE",h}const e=await t.arrayBuffer(),n=pn(e),i=So(t.name)||"本地曲谱",o=/avid|86|sawano|voices|sky|blue/i.test(t.name)?"avid":/silence|titan|aot|unravel|crimson|flame|guren/i.test(t.name)?"crimson":"shinkai",s={id:`local-${Date.now()}-${Math.random().toString(16).slice(2,7)}`,title:i,titleLatin:"",composer:"本地曲谱",composerZh:"",year:null,key:"",palette:o,source:"local",fileName:t.name},r=mn(n,s),l=r.notes.map(h=>h.vel);return r.stats.flatVelocity&&Ft(r,!0,l),{song:r,rawVelocities:l,meta:s}}function Co(t,{onDragState:e,onFiles:n}){let i=0;window.addEventListener("dragenter",o=>{!o.dataTransfer||!Array.from(o.dataTransfer.types).includes("Files")||(i+=1,e(!0))}),window.addEventListener("dragover",o=>{o.preventDefault()}),window.addEventListener("dragleave",()=>{i=Math.max(0,i-1),i===0&&e(!1)}),window.addEventListener("drop",o=>{o.preventDefault(),i=0,e(!1),o.dataTransfer&&o.dataTransfer.files&&o.dataTransfer.files.length&&n(Array.from(o.dataTransfer.files))})}function Mo(t,e){const n=document.createElement("div");n.className="gate-overlay",n.innerHTML=`
    <p class="gate-prompt">${H.gatePrompt}</p>
    <button type="button" class="gate-action" aria-label="${H.gateButton}">
      <span class="gate-dot" aria-hidden="true"></span>
      <span>${H.gateButton}</span>
    </button>
  `,t.appendChild(n);let i=!1;const o=()=>{i||(i=!0,e())};return n.addEventListener("click",o),{setVisible(s){n.classList.toggle("is-hidden",!s),s&&(i=!1)}}}function Ao(t,e){const n=document.createElement("div");n.className="hud-layer";const i=yn();n.innerHTML=`
    <div class="hud-top-left">
      <a href="/" aria-label="返回 jiayulee 首页">jiayulee</a>
      <span>/</span>
      <span>夜潮</span>
    </div>
    <div class="hud-top-right">
      <span>今夜 ${i.name}</span>
      <span id="hud-sleep-badge" hidden></span>
    </div>
    <div class="hud-bottom" id="hud-bottom">
      <div class="track-block">
        <p class="track-title-zh" id="hud-title-zh"></p>
        <p class="track-title-latin" id="hud-title-latin"></p>
        <p class="track-meta" id="hud-meta"></p>
      </div>
      <div class="controls-row">
        <button class="icon-ctrl" id="btn-play" type="button" aria-label="播放或暂停">
          <svg id="ic-play" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
          <svg id="ic-pause" viewBox="0 0 24 24" hidden><line x1="8" y1="5" x2="8" y2="19"></line><line x1="16" y1="5" x2="16" y2="19"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-next" type="button" aria-label="下一首">
          <svg viewBox="0 0 24 24"><polygon points="5 4 15 12 5 20 5 4"></polygon><line x1="19" y1="5" x2="19" y2="19"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-program" type="button" aria-label="节目单">
          <svg viewBox="0 0 24 24"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-view" type="button" aria-label="切换海与琴视图">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"></circle><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none"></path></svg>
        </button>
        <button class="icon-ctrl" id="btn-pure" type="button" aria-label="纯净模式">
          <svg viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
        </button>
        <button class="icon-ctrl" id="btn-more" type="button" aria-label="更多设置">
          <svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1" fill="currentColor"></circle><circle cx="12" cy="12" r="1" fill="currentColor"></circle><circle cx="19" cy="12" r="1" fill="currentColor"></circle></svg>
        </button>
      </div>
    </div>
  `,t.appendChild(n);const o=n.querySelector("#hud-bottom"),s=n.querySelector("#hud-title-zh"),r=n.querySelector("#hud-title-latin"),l=n.querySelector("#hud-meta"),h=n.querySelector("#hud-sleep-badge"),c=n.querySelector("#ic-play"),d=n.querySelector("#ic-pause");return n.querySelector("#btn-play").addEventListener("click",e.onTogglePlay),n.querySelector("#btn-next").addEventListener("click",e.onNext),n.querySelector("#btn-program").addEventListener("click",e.onToggleProgram),n.querySelector("#btn-view").addEventListener("click",e.onToggleView),n.querySelector("#btn-pure").addEventListener("click",e.onTogglePure),n.querySelector("#btn-more").addEventListener("click",e.onToggleSettings),{setTrack(u){if(!u)return;s.textContent=u.title||"",r.textContent=u.titleLatin||"",r.hidden=!u.titleLatin;const a=u.year?`, ${u.year}`:"",f=[u.composerZh,u.composer].filter(Boolean).join("  ");l.textContent=f?`${f}${a}`:""},setPlaying(u){c.hidden=u,d.hidden=!u},setSleepRemaining(u){if(u>0){const a=Math.ceil(u/60);h.textContent=`${a}m`,h.hidden=!1}else h.hidden=!0},setPianoOffset(u,a){o.style.transform=u?`translateY(-${Math.round(a+16)}px)`:"translateY(0)"}}}function vn(t,e,n){if(!t||!t.length)return"";const i=t.length;let o=`M 0 ${n}`;for(let s=0;s<i;s+=1){const r=s/(i-1)*e,l=n-t[s]*(n-2);o+=` L ${r.toFixed(1)} ${l.toFixed(1)}`}return o+=` L ${e} ${n} Z`,o}function Eo(t,e){const n=document.createElement("div");n.className="progress-hit",n.innerHTML=`
    <div class="progress-line"><div class="progress-line-fill"></div></div>
    <svg class="progress-silhouette" viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id="prog-played-clip">
          <rect id="prog-clip-rect" x="0" y="0" width="0" height="24"></rect>
        </clipPath>
      </defs>
      <path id="prog-path-bg" fill="rgba(237,230,214,0.28)"></path>
      <path id="prog-path-fg" fill="rgba(237,230,214,0.55)" clip-path="url(#prog-played-clip)"></path>
      <line id="prog-preview-line" x1="0" y1="0" x2="0" y2="24" stroke="rgba(237,230,214,0.78)" stroke-width="0.6" opacity="0"></line>
    </svg>
    <div class="progress-time-tip">0′00″</div>
  `,t.appendChild(n);const i=n.querySelector(".progress-line-fill"),o=n.querySelector("#prog-path-bg"),s=n.querySelector("#prog-path-fg"),r=n.querySelector("#prog-clip-rect"),l=n.querySelector("#prog-preview-line"),h=n.querySelector(".progress-time-tip");let c=0,d=!1,u=0;function a(f){const g=n.getBoundingClientRect();u=C((f-g.left)/Math.max(1,g.width),0,1);const p=u*240;l.setAttribute("x1",p.toFixed(2)),l.setAttribute("x2",p.toFixed(2)),l.setAttribute("opacity","1"),h.style.left=`${C(f,24,window.innerWidth-24)}px`,h.textContent=rt(u*c)}return n.addEventListener("pointerdown",f=>{c&&(d=!0,n.classList.add("is-dragging"),n.setPointerCapture(f.pointerId),a(f.clientX))}),n.addEventListener("pointermove",f=>{c&&a(f.clientX)}),n.addEventListener("pointerup",f=>{d&&(d=!1,n.classList.remove("is-dragging"),a(f.clientX),e(u*c))}),n.addEventListener("pointerleave",()=>{d||l.setAttribute("opacity","0")}),{setSong(f){c=f?f.duration:0;const g=f?vn(f.analysis.density,240,24):"";o.setAttribute("d",g),s.setAttribute("d",g)},setTime(f){const g=c>0?C(f/c,0,1):0;i.style.width=`${(g*100).toFixed(3)}%`,r.setAttribute("width",(g*240).toFixed(2))}}}function Lo(t,{onRawPlay:e,onSaveStarmap:n}){const i=document.createElement("div");i.className="center-caption",t.appendChild(i);const o=document.createElement("div");o.style.cssText="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);",o.setAttribute("aria-live","polite"),t.appendChild(o);let s=null;function r(){s&&(clearTimeout(s),s=null)}return{announceTrack(l){o.textContent=l?`正在演奏：${l}`:""},showInterlude(l){r(),i.classList.remove("at-ending","is-interactive");const h=l.year?`, ${l.year}`:"",c=[l.composerZh,l.composer].filter(Boolean).join("  ");i.innerHTML=`
        <p class="cap-zh">${l.title||""}</p>
        ${l.titleLatin?`<p class="cap-latin">${l.titleLatin}</p>`:""}
        ${c?`<p class="cap-sub">${c}${h}</p>`:""}
      `,i.classList.add("is-visible")},showParseCard(l){r(),i.classList.remove("at-ending"),i.classList.add("is-interactive");const h=`${l.stats.voiceCount} 个声部，${l.stats.noteCount} 个音符，${rt(l.duration)}`;i.innerHTML=`
        <p class="cap-zh"></p>
        <p class="cap-sub">${h}</p>
        ${l.stats.flatVelocity?`<p class="cap-sub">${H.humanizeNote}</p>
               <button type="button" class="cap-btn" id="cap-raw-btn">${H.playRawBtn}</button>`:""}
      `,i.querySelector(".cap-zh").textContent=l.title||"";const c=i.querySelector("#cap-raw-btn");c&&c.addEventListener("click",()=>{e(),c.remove()}),i.classList.add("is-visible"),s=setTimeout(()=>this.hide(),2500)},showEnding(l){r(),i.classList.add("at-ending","is-interactive");const h=H.endingStats.replace("{notes}",String(l.stats.noteCount)).replace("{dur}",rt(l.duration));i.innerHTML=`
        <p class="cap-sub">${h}</p>
        <button type="button" class="cap-btn" id="cap-save-btn">${H.saveStarmap}</button>
      `,i.querySelector("#cap-save-btn").addEventListener("click",()=>n()),i.classList.add("is-visible")},hide(){r(),i.classList.remove("is-visible","is-interactive")}}}function Uo(t){const e=document.createElement("div");e.className="toast",e.setAttribute("role","status"),e.setAttribute("aria-live","polite"),t.appendChild(e);let n=null;return{show(i,o=4e3){e.textContent=i,e.classList.add("is-visible"),n&&clearTimeout(n),n=setTimeout(()=>{e.classList.remove("is-visible")},o)}}}function Io(){const t=new Date().getHours();return t>=23||t<5}function nn(t,{isActive:e,durationSec:n,density:i,onPick:o}){const s=document.createElement("button");s.type="button",s.className="program-item"+(e?" is-active":"");const r=document.createElement("div");r.className="program-row";const l=document.createElement("div");l.className="program-title-wrap";const h=document.createElement("span");h.className="program-dot",l.appendChild(h);const c=document.createElement("span");if(c.className="program-title-zh",c.textContent=t.title||t.fileName||"Untitled",l.appendChild(c),t.titleLatin){const g=document.createElement("span");g.className="program-title-latin",g.textContent=t.titleLatin,l.appendChild(g)}const d=document.createElement("span");d.className="program-right";const u=[];t.key&&u.push(t.key),n>0&&u.push(rt(n)),d.textContent=u.join("  "),r.appendChild(l),r.appendChild(d),s.appendChild(r);const a=t.palette&&Ae[t.palette]?Ae[t.palette].label:"",f=[t.composerZh,t.composer,t.year].filter(Boolean).join(" · ");if(f||a){const g=document.createElement("div");if(g.className="program-composer",g.textContent=f,a){const p=document.createElement("span");p.className="program-palette-tag",p.textContent=`[${a}]`,g.appendChild(p)}s.appendChild(g)}if(i&&i.length){const g=document.createElement("div");g.className="program-density",g.innerHTML=`<svg width="240" height="18" viewBox="0 0 240 18" aria-hidden="true"><path fill="rgba(237,230,214,0.28)" d="${vn(i,240,18)}"></path></svg>`,s.appendChild(g)}return s.addEventListener("click",()=>o(t)),s}function Po(t,{onSelect:e,onLocalFiles:n,onOpenColophon:i,onClose:o}){const s=document.createElement("div");s.className="modal-backdrop",s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true"),s.setAttribute("aria-label",H.programTitle),s.innerHTML=`
    <div class="program-panel">
      <h2 class="panel-heading">${H.programTitle}</h2>
      <div class="program-tabs" role="tablist" aria-label="曲目分类">
        <button type="button" data-cat="all" class="is-on">全部</button>
        <button type="button" data-cat="acg">ACG · 臻选</button>
        <button type="button" data-cat="classical">古典 · 夜曲</button>
      </div>
      <div id="program-list"></div>
      <div class="program-footer">
        <button type="button" class="open-local-btn" id="btn-open-local">${H.openFile}</button>
        <input type="file" id="input-local-midi" accept=".mid,.midi" multiple hidden>
        <span class="subtle">${H.dropHint}</span>
        <span class="subtle">${H.privacyNote}</span>
        <button type="button" class="subtle" id="btn-program-colophon">关于与致谢</button>
      </div>
    </div>
  `,t.appendChild(s);const r=s.querySelector("#program-list"),l=s.querySelector("#input-local-midi"),h=s.querySelector("#btn-open-local"),c=s.querySelector("#btn-program-colophon"),d=s.querySelectorAll(".program-tabs button");let u="all",a={tracks:[],localTracks:[],activeId:null,durations:new Map,densities:new Map};function f(){s.classList.remove("is-open"),o?.()}function g(v,E){if(v.length){if(E){const k=document.createElement("div");k.className="program-group-label",k.textContent=E,r.appendChild(k)}for(const k of v)r.appendChild(nn(k,{isActive:k.id===a.activeId,durationSec:a.durations.get(k.id)||k.durationSec||0,density:a.densities.get(k.id),onPick:B=>{f(),e(B,!1)}}))}}function p(){r.textContent="";const v=Io(),E=(b,M)=>v?(M.night?1:0)-(b.night?1:0):0;if(a.localTracks.length>0){const b=document.createElement("div");b.className="program-group-label",b.textContent=H.localGroup,r.appendChild(b);for(const M of a.localTracks)r.appendChild(nn(M,{isActive:M.id===a.activeId,durationSec:a.durations.get(M.id)||M.durationSec||0,density:a.densities.get(M.id),onPick:j=>{f(),e(j,!0)}}))}const k=a.tracks.filter(b=>b.category==="acg").sort(E),B=a.tracks.filter(b=>b.category!=="acg").sort(E);u==="all"?(g(k,"ACG · 臻选"),g(B,"古典 · 夜曲")):g(u==="acg"?k:B,null)}return d.forEach(v=>{v.addEventListener("click",()=>{u=v.dataset.cat,d.forEach(E=>E.classList.toggle("is-on",E===v)),p()})}),s.addEventListener("click",v=>{v.target===s&&f()}),h.addEventListener("click",()=>l.click()),l.addEventListener("change",()=>{l.files&&l.files.length>0&&(f(),n(l.files),l.value="")}),c.addEventListener("click",()=>{f(),i?.()}),{setData(v){a={...a,...v},p()},open(){p(),s.classList.add("is-open")},close:f,isOpen(){return s.classList.contains("is-open")}}}function Oo(t,{onChange:e,onTestLatency:n,onOpenColophon:i,onClose:o}){const s=document.createElement("div");s.className="settings-panel",s.setAttribute("role","dialog"),s.setAttribute("aria-label","更多设置"),s.innerHTML=`
    <div class="setting-row">
      <span>音量</span>
      <input id="set-vol" type="range" min="0" max="1" step="0.01" aria-label="音量">
    </div>
    <div class="setting-row">
      <span>海浪声</span>
      <div class="seg-btns">
        <button type="button" data-ambience="0">关</button>
        <button type="button" data-ambience="1">开</button>
      </div>
    </div>
    <div class="setting-row">
      <span>视觉色调</span>
      <div class="seg-btns">
        <button type="button" data-palette="auto">自动</button>
        <button type="button" data-palette="moon">月白</button>
        <button type="button" data-palette="avid">苍蓝</button>
        <button type="button" data-palette="crimson">暮绯</button>
        <button type="button" data-palette="shinkai">星穹</button>
      </div>
    </div>
    <div class="setting-row">
      <span>慢一点 (0.85×)</span>
      <div class="seg-btns">
        <button type="button" data-slow="0">正常</button>
        <button type="button" data-slow="1">舒缓</button>
      </div>
    </div>
    <div class="setting-row">
      <span>入眠定时</span>
      <div class="seg-btns">
        <button type="button" data-sleep="0">关</button>
        <button type="button" data-sleep="15">15m</button>
        <button type="button" data-sleep="30">30m</button>
        <button type="button" data-sleep="60">60m</button>
      </div>
    </div>
    <div class="setting-row">
      <span>耳机延迟</span>
      <div class="latency-group">
        <input id="set-latency" type="range" min="-100" max="400" step="5" aria-label="耳机延迟毫秒">
        <span id="set-latency-val" class="program-right" style="min-width:44px;text-align:right">0ms</span>
        <button type="button" id="btn-test-latency" class="program-right" style="color:var(--t1)">试听</button>
      </div>
    </div>
    <div class="setting-row">
      <span>和声辅助</span>
      <div class="seg-btns">
        <button type="button" data-assist="1">开</button>
        <button type="button" data-assist="0">关</button>
      </div>
    </div>
    <div class="setting-row">
      <span>连续播放</span>
      <div class="seg-btns">
        <button type="button" data-cont="1">开</button>
        <button type="button" data-cont="0">关</button>
      </div>
    </div>
    <div class="setting-row" style="padding-top:4px">
      <button type="button" id="btn-settings-colophon" class="subtle" style="font-size:12px;color:var(--t3)">关于与致谢</button>
      <button type="button" id="btn-settings-close" class="subtle" style="font-size:12px;color:var(--t2)">收起</button>
    </div>
  `,t.appendChild(s);const r=s.querySelector("#set-vol"),l=s.querySelector("#set-latency"),h=s.querySelector("#set-latency-val"),c=s.querySelector("#btn-test-latency");return r.addEventListener("input",()=>{e({volume:parseFloat(r.value),muted:!1})}),l.addEventListener("input",()=>{const d=parseInt(l.value,10);h.textContent=`${d>0?"+":""}${d}ms`,e({latencyOffsetMs:d})}),s.querySelectorAll("[data-ambience]").forEach(d=>{d.addEventListener("click",()=>e({ambience:d.dataset.ambience==="1"}))}),s.querySelectorAll("[data-palette]").forEach(d=>{d.addEventListener("click",()=>e({paletteMode:d.dataset.palette}))}),s.querySelectorAll("[data-slow]").forEach(d=>{d.addEventListener("click",()=>e({slowMode:d.dataset.slow==="1"}))}),s.querySelectorAll("[data-sleep]").forEach(d=>{d.addEventListener("click",()=>e({sleepMinutes:parseInt(d.dataset.sleep,10)}))}),s.querySelectorAll("[data-assist]").forEach(d=>{d.addEventListener("click",()=>e({harmonicAssist:d.dataset.assist==="1"}))}),s.querySelectorAll("[data-cont]").forEach(d=>{d.addEventListener("click",()=>e({continuousPlay:d.dataset.cont==="1"}))}),c.addEventListener("click",()=>n?.()),s.querySelector("#btn-settings-colophon").addEventListener("click",()=>{s.classList.remove("is-open"),i?.()}),s.querySelector("#btn-settings-close").addEventListener("click",()=>{s.classList.remove("is-open"),o?.()}),{sync(d){r.value=String(d.muted?0:d.volume);const u=d.latencyOffsetMs||0;l.value=String(u),h.textContent=`${u>0?"+":""}${u}ms`,s.querySelectorAll("[data-ambience]").forEach(a=>{a.classList.toggle("is-on",a.dataset.ambience==="1"==!!d.ambience)}),s.querySelectorAll("[data-palette]").forEach(a=>{a.classList.toggle("is-on",a.dataset.palette===(d.paletteMode||"auto"))}),s.querySelectorAll("[data-slow]").forEach(a=>{a.classList.toggle("is-on",a.dataset.slow==="1"==!!d.slowMode)}),s.querySelectorAll("[data-sleep]").forEach(a=>{a.classList.toggle("is-on",parseInt(a.dataset.sleep,10)===(d.sleepMinutes||0))}),s.querySelectorAll("[data-assist]").forEach(a=>{a.classList.toggle("is-on",a.dataset.assist==="1"==!!d.harmonicAssist)}),s.querySelectorAll("[data-cont]").forEach(a=>{a.classList.toggle("is-on",a.dataset.cont==="1"==!!d.continuousPlay)})},setTestActive(d){c.textContent=d?"停止":"试听"},open(){s.classList.add("is-open")},close(){s.classList.remove("is-open")},isOpen(){return s.classList.contains("is-open")}}}function Fo(t){const e=document.createElement("div");e.className="drop-overlay",e.innerHTML=`
    <div class="drop-ring" id="drop-ring"></div>
    <div class="drop-text" id="drop-text">${H.dropping}</div>
  `,t.appendChild(e);const n=e.querySelector("#drop-ring"),i=e.querySelector("#drop-text");let o=null;return{showDrag(s){o||(i.textContent=H.dropping,n.classList.remove("is-shake"),e.classList.toggle("is-visible",!!s))},showError(s){clearTimeout(o),i.textContent=s,n.classList.remove("is-shake"),n.offsetWidth,n.classList.add("is-shake"),e.classList.add("is-visible"),o=setTimeout(()=>{o=null,e.classList.remove("is-visible"),n.classList.remove("is-shake")},2e3)}}}const Bo=[["Space","播放 / 暂停"],["← / →","后退 / 前进 10 秒"],["N / B","下一首 / 上一首"],["V","切换「海」与「琴」视图"],["M","打开节目单"],["Enter","进入 / 离开纯净模式"],["↑ / ↓","调节音量"],["0","静音 / 恢复"],["Z / X","弹奏键盘降八度 / 升八度"],["A-L / W-P","电脑键盘即兴弹奏（支持调内和声辅助）"],["Esc","退出纯净模式或关闭当前浮层"],["?","显示 / 收起本快捷键说明"]];function No(t,e){const n=document.createElement("div");n.className="modal-backdrop",n.setAttribute("role","dialog"),n.setAttribute("aria-modal","true"),n.setAttribute("aria-label","快捷键说明");const i=Bo.map(([s,r])=>`<span class="help-key">${s}</span><span>${r}</span>`).join("");n.innerHTML=`
    <div class="program-panel">
      <h2 class="panel-heading">键位与微光</h2>
      <div class="help-grid">${i}</div>
    </div>
  `,t.appendChild(n);function o(){n.classList.remove("is-open"),e?.()}return n.addEventListener("click",s=>{s.target===n&&o()}),{open(){n.classList.add("is-open")},close:o,isOpen(){return n.classList.contains("is-open")}}}function Ro(t,{onClose:e}){const n=document.createElement("div");n.className="modal-backdrop",n.setAttribute("role","dialog"),n.setAttribute("aria-modal","true"),n.setAttribute("aria-label","关于与致谢"),n.innerHTML=`
    <div class="program-panel">
      <h2 class="panel-heading">关于夜潮</h2>
      <div class="colophon-body">
        <p>「海平线就是琴键。」这是一个写给深夜的独立自动演奏钢琴页面：逐音读取标准 MIDI 乐谱，用真实钢琴采样发声，低音化作近海涌浪，中音荡开海面涟漪，高音点亮夜空星尘。</p>
        <p><strong>钢琴音源</strong>：Salamander Grand Piano V3（Alexander Holm，CC BY 3.0）。全页零音频压缩流，30 组采样随踏板、制音与力度实时混响。</p>
        <p><strong>MIDI 曲谱</strong>：<a href="http://www.piano-midi.de/" target="_blank" rel="noopener">Bernd Krüger</a>（Classical Piano MIDI Page，CC BY-SA 3.0 DE），由 <span id="colophon-tracks-list"></span> 等古典曲目组成。</p>
        <p><strong>本地演奏隐私</strong>：你拖入或打开的任何 <code>.mid</code> 文件只在当前浏览器内存中解析与演奏，绝不上传服务器。</p>
        <p><strong>字体与解析</strong>：Cormorant Garamond、IBM Plex Mono（SIL Open Font License 1.1），乐谱解析基于 <code>@tonejs/midi</code>。</p>
      </div>
    </div>
  `,t.appendChild(n);const i=n.querySelector("#colophon-tracks-list");function o(){n.classList.remove("is-open"),e?.()}return n.addEventListener("click",s=>{s.target===n&&o()}),{setTracks(s){i.textContent=s.map(r=>`《${r.title}》`).join("、")},open(){n.classList.add("is-open")},close:o,isOpen(){return n.classList.contains("is-open")}}}const xn="/music/",bn=document.getElementById("scene-canvas"),Do=document.getElementById("fallback-sea"),Z=document.getElementById("ui-root"),R=new zn,_=new qn,D=new qi,Te=new fo(bn,Do);let $=null,tt=-1,Bt=null,wn=null,Tn=null,on=null,Qe=null,xe=null,Nt=!1,Sn=!1,fe=null,It=performance.now();const Ue=new Map,Rt=new Map,Dt=new Map,be=document.createElement("div");be.className="loading-label";be.textContent=H.loading;be.hidden=!0;Z.appendChild(be);const me=document.createElement("button");me.type="button";me.className="audio-err-btn";me.textContent=H.audioError;me.hidden=!0;Z.appendChild(me);const Ve=document.createElement("div");Ve.className="bottom-hint";Z.appendChild(Ve);const Ie=document.createElement("div");Ie.className="vol-indicator";Ie.innerHTML='<div class="vol-indicator-fill" id="vol-ind-fill"></div>';Z.appendChild(Ie);const Ho=Ie.querySelector("#vol-ind-fill");let sn=null;const _e=document.createElement("div");_e.className="custom-cursor";Z.appendChild(_e);const wt=Uo(Z),nt=Fo(Z),ct=Eo(Z,t=>{const e=A();if(!e.song||e.phase==="Gate"||e.phase==="Loading")return;ut(),se.hide(),e.phase==="Ending"&&I({phase:"Playing"});const n=Math.max(0,Math.min(e.song.duration,t));D.clearDynamicVisuals(),D.resetTimelineAt(n),$?.seek(n),ct.setTime(n)}),se=Lo(Z,{onRawPlay(){const t=A(),e=t.song?Ue.get(t.activeTrackMeta?.id):null;!t.song||!e||(Ft(t.song,!1,e.rawVelocities),D.setSong(t.song),$?.setSong(t.song),wt.show("已切换为原谱力度",2500))},onSaveStarmap(){const t=A();t.song&&zi(t.song)}}),X=Ao(Z,{onTogglePlay:()=>ze(),onNext:()=>Pe(1),onToggleProgram:()=>Ln(),onToggleView:()=>En(),onTogglePure:()=>dt(),onToggleSettings:()=>qo()}),Tt=Ro(Z,{onClose:()=>I({colophonOpen:!1})}),Pt=No(Z,()=>{I({helpOpen:!1})}),lt=Po(Z,{onSelect:(t,e)=>{I({programOpen:!1}),ht(t,{isLocal:e})},onLocalFiles:t=>{I({programOpen:!1}),Un(t)},onOpenColophon:()=>{I({programOpen:!1,colophonOpen:!0}),Tt.open()},onClose:()=>I({programOpen:!1})}),ne=Oo(Z,{onChange:t=>{for(const[e,n]of Object.entries(t))if(ce(e,n),e==="volume"||e==="muted"){const i=A().settings;R.setVolume(i.volume,i.muted),it()}else e==="ambience"?R.setAmbience(!!n):e==="slowMode"?_.setRate(n?.85:1):e==="latencyOffsetMs"?_.setLatencyOffsetMs(n):e==="sleepMinutes"?_o(n):e==="paletteMode"&&Vt();ne.sync(A().settings)},onTestLatency:()=>Ko(),onOpenColophon:()=>{I({settingsOpen:!1,colophonOpen:!0}),Tt.open()},onClose:()=>I({settingsOpen:!1})}),Vo=Mo(Z,()=>kt());function it(){const t=A().settings,e=t.muted?0:t.volume;Ho.style.height=`${Math.round(e*100)}%`,Ie.classList.add("is-visible"),clearTimeout(sn),sn=setTimeout(()=>Ie.classList.remove("is-visible"),1400)}function kn(t,e=4e3){Ve.textContent=t,Ve.classList.add("is-visible"),setTimeout(()=>Ve.classList.remove("is-visible"),e)}function Ht(){const t=A();lt.setData({tracks:t.builtinTracks,localTracks:t.localTracks,activeId:t.activeTrackMeta?.id,durations:Rt,densities:Dt})}function _o(t){const e=t>0?t*60:0;I({sleepRemainingSec:e}),X.setSleepRemaining(e),e===0&&R.setSleepFade(1)}function ut(){clearTimeout(wn),clearTimeout(Tn),clearTimeout(Bt)}async function St(){if(!(!navigator.wakeLock||xe))try{xe=await navigator.wakeLock.request("screen"),xe.addEventListener("release",()=>{xe=null})}catch{}}function Cn(){xe&&(xe.release().catch(()=>{}),xe=null)}function Go(t){if(!(!t||t.source==="local"))try{const e=new URL(window.location.href);e.searchParams.set("track",t.id),window.history.replaceState(null,"",e.toString())}catch{}}function zo(t){if(!(!("mediaSession"in navigator)||!t))try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title||"夜潮",artist:[t.composerZh,t.composer].filter(Boolean).join(" · ")||"Piano",album:"夜潮 · jiayulee"}),navigator.mediaSession.setActionHandler("play",()=>{A().phase==="Paused"&&ze()}),navigator.mediaSession.setActionHandler("pause",()=>{A().phase==="Playing"&&ze()}),navigator.mediaSession.setActionHandler("nexttrack",()=>Pe(1)),navigator.mediaSession.setActionHandler("previoustrack",()=>Pe(-1))}catch{}}async function Mn(t){if(Ue.has(t.id))return Ue.get(t.id);const e=await fetch(`${xn}${t.file}`);if(!e.ok)throw new Error(`HTTP ${e.status}`);const n=await e.arrayBuffer(),i=pn(n),o=mn(i,t),s=o.notes.map(l=>l.vel);o.stats.flatVelocity&&Ft(o,!0,s),Rt.set(t.id,o.duration),Dt.set(t.id,o.stats.density);const r={song:o,rawVelocities:s,meta:t};return Ue.set(t.id,r),r}function Vt(){const t=A(),e=t.settings.paletteMode||"auto";if(e!=="auto"){D.setPaletteName(e);return}const n=t.activeTrackMeta,i=n?.category==="acg"?"shinkai":"moon";D.setPaletteName(n?.palette||i)}function An(t,e=0){const{song:n,meta:i}=t;I({activeTrackMeta:i,song:n}),Vt(),X.setTrack(i),ct.setSong(n),ct.setTime(Math.max(0,e)),D.clearDynamicVisuals(),D.setSong(n),D.resetTimelineAt(e),$?.setSong(n),Go(i),zo(i),Ht(),se.announceTrack(i.title)}async function kt(){if(A().phase==="Loading")return;me.hidden=!0,Vo.setVisible(!1),I({phase:"Loading",loadProgress:0}),be.hidden=!1;const t=A(),e=t.activeTrackMeta||t.builtinTracks[0];try{const[,n]=await Promise.all([R.init(i=>I({loadProgress:i})),e?Mn(e):Promise.resolve(null)]);be.hidden=!0,_.attachContext(R.ctx),_.setRate(t.settings.slowMode?.85:1),_.setLatencyOffsetMs(t.settings.latencyOffsetMs),R.setVolume(t.settings.volume,t.settings.muted),R.setAmbience(t.settings.ambience),$=new Kn(_,R.sampler),n&&An(n,0),tt=_.visualClockNow(),I({phase:"Intro"}),St(),R.notifyPlayingMutex()}catch(n){console.error("[Yechao Audio/Load Error]",n),be.hidden=!0,I({phase:"Error"}),me.hidden=!1}}me.addEventListener("click",()=>kt());async function ht(t,{isLocal:e=!1,showInterlude:n=!0}={}){const i=A();if(!(i.phase==="Gate"||i.phase==="Loading")){ut(),$?.pause();try{const o=e?Ue.get(t.id):await Mn(t);if(!o)return;An(o,-.3),R.notifyPlayingMutex(),St(),o.song.source==="local"?(se.showParseCard(o.song),I({phase:"Playing"}),X.setPlaying(!0),$?.start(-.3)):n?(I({phase:"Interlude"}),X.setPlaying(!0),se.showInterlude(o.meta),Bt=setTimeout(()=>{se.hide(),I({phase:"Playing"}),$?.start(-.3)},te.interludeDuration*1e3)):(se.hide(),I({phase:"Playing"}),X.setPlaying(!0),$?.start(0))}catch(o){console.error("[Yechao Switch Track Error]",o),wt.show("曲谱加载失败，已跳过",3e3)}}}function Pe(t=1){const e=A(),n=[...e.localTracks,...e.builtinTracks];if(!n.length)return;const i=n.findIndex(r=>r.id===e.activeTrackMeta?.id),o=i<0?0:(i+t+n.length)%n.length,s=n[o];ht(s,{isLocal:s.source==="local",showInterlude:!0})}function ze(){const t=A();t.phase==="Gate"||t.phase==="Loading"||(t.phase==="Playing"?($?.pause(),I({phase:"Paused"}),X.setPlaying(!1),Cn()):t.phase==="Paused"?(R.ctx?.resume(),R.notifyPlayingMutex(),St(),ut(),se.hide(),I({phase:"Playing"}),X.setPlaying(!0),$?.start(Math.max(0,_.songOffset))):t.phase==="Ending"?(ut(),se.hide(),D.clearDynamicVisuals(),D.resetTimelineAt(0),I({phase:"Playing"}),X.setPlaying(!0),$?.start(0)):t.phase==="Interlude"&&(clearTimeout(Bt),se.hide(),I({phase:"Playing"}),X.setPlaying(!0),$?.start(-.3)))}function En(){const e=A().viewTarget>.5?0:1;I({viewTarget:e})}function dt(t){const e=A(),n=typeof t=="boolean"?t:!e.pure;n!==e.pure&&(I({pure:n}),document.body.classList.toggle("is-pure",n),n?(qe(),St(),e.settings.pureHintSeen||(ce("pureHintSeen",!0),kn(H.pureHint,3500)),document.documentElement.requestFullscreen&&!document.fullscreenElement&&document.documentElement.requestFullscreen().catch(()=>{})):document.fullscreenElement&&document.exitFullscreen().catch(()=>{}))}function qe(){lt.close(),ne.close(),Pt.close(),Tt.close(),I({programOpen:!1,settingsOpen:!1,helpOpen:!1,colophonOpen:!1})}function Ln(){const t=lt.isOpen();qe(),t||(I({programOpen:!0}),lt.open())}function qo(){const t=ne.isOpen();qe(),t||(In.ensureConnected(),ne.sync(A().settings),I({settingsOpen:!0}),ne.open())}const _t=()=>Te.keyboard||{noteOn(){},noteUp(){}};function Ko(){if(Qe){clearInterval(Qe),Qe=null,ne.setTestActive(!1);return}ne.setTestActive(!0);const t=()=>{const e=A(),n=_.visualClockNow(),i=(e.settings.latencyOffsetMs||0)/1e3;R.sampler?.noteOn(60,.65),setTimeout(()=>R.sampler?.noteOff(60),220),D.spawnNoteVisuals({midi:60,t:0,keyUp:.22,soundEnd:.45,vel:.65,register:"mid"},n+i,1,!0,_t(),Te.quality?.config||{particleScale:1},Te.quality?.reducedMotion)};t(),Qe=setInterval(t,500)}async function Un(t){const e=Array.from(t||[]);if(!e.length)return;let n=null;for(const i of e)try{const o=await ko(i);Ue.set(o.meta.id,o),Rt.set(o.meta.id,o.song.duration),Dt.set(o.meta.id,o.song.stats.density);const s=A();I({localTracks:[o.meta,...s.localTracks]}),n||(n=o)}catch(o){o.code==="TOO_LARGE"?nt.showError(H.errTooLarge):o.code==="EMPTY"?nt.showError(H.errEmpty):nt.showError(H.errInvalid)}Ht(),n&&(A().phase==="Gate"?(I({activeTrackMeta:n.meta}),await kt(),ht(n.meta,{isLocal:!0,showInterlude:!1})):ht(n.meta,{isLocal:!0,showInterlude:!1}))}function Gt(t,e,n){if(!R.sampler)return;R.sampler.noteOn(t,e);const i=_.visualClockNow();D.spawnNoteVisuals({midi:t,t:0,keyUp:.35,soundEnd:1.5,vel:e,isLive:!0,isMelody:t>=60,register:t<48?"bass":t>=84?"treble":"mid"},i,_.rate,!0,_t(),Te.quality?.config||{particleScale:1},Te.quality?.reducedMotion)}function zt(t,e){if(!R.sampler)return;R.sampler.noteOff(t);const n=_.visualClockNow();D.releaseLiveNote(t,n,Nt?n+4:n+.35,_t())}const In=new xo({onNoteOn:(t,e)=>Gt(t,e),onNoteOff:t=>zt(t),onPedal:t=>{Nt=t,R.sampler?.setLivePedal(t)},onSoftPedal:t=>{Sn=t,R.sampler?.setSoftPedal(t)},onConnected:t=>{wt.show(H.midiConnected.replace("{name}",t),3500)}}),Wo=new vo({getState:A,getSongContext:()=>({song:A().song,songTime:_.visualSongTime()}),onEnterGate:()=>kt(),onEasterEgg:t=>{const e=_.visualClockNow();t==="aurora"?D.triggerAurora(e):t==="dao"&&D.triggerDao(e)},onLazyWebMIDI:()=>In.ensureConnected(),onNoteOn:Gt,onNoteOff:zt,onControl:t=>{const e=A();if(t==="togglePlay")ze();else if(t==="seekBack"){const n=Math.max(0,_.visualSongTime()-10);D.clearDynamicVisuals(),D.resetTimelineAt(n),$?.seek(n)}else if(t==="seekForward"){const n=e.song?e.song.duration:0,i=Math.min(n,_.visualSongTime()+10);D.clearDynamicVisuals(),D.resetTimelineAt(i),$?.seek(i)}else if(t==="volUp")ce("muted",!1),ce("volume",Math.min(1,e.settings.volume+.08)),R.setVolume(A().settings.volume,!1),ne.sync(A().settings),it();else if(t==="volDown")ce("volume",Math.max(0,e.settings.volume-.08)),R.setVolume(A().settings.volume,A().settings.muted),ne.sync(A().settings),it();else if(t==="toggleMute")ce("muted",!e.settings.muted),R.setVolume(e.settings.volume,A().settings.muted),ne.sync(A().settings),it();else if(t==="toggleView")En();else if(t==="toggleProgram")Ln();else if(t==="nextTrack")Pe(1);else if(t==="prevTrack")Pe(-1);else if(t==="togglePure")dt();else if(t==="toggleHelp"){const n=Pt.isOpen();qe(),n||(I({helpOpen:!0}),Pt.open())}else t==="escape"&&(e.programOpen||e.settingsOpen||e.helpOpen||e.colophonOpen?qe():e.pure&&dt(!1))}});Wo.bind();const $o=new To(bn,{getState:A,getSongContext:()=>({song:A().song,songTime:_.visualSongTime()}),getCamera:()=>({camScale:D.camScale,camOffset:D.camOffset}),onNoteOn:Gt,onNoteOff:zt,onSeaHoverRipple:t=>D.triggerRippleOnly(t,_.visualClockNow()),onTogglePure:()=>dt()});$o.bind();Co(null,{onDragState:t=>nt.showDrag(t),onFiles:Un});let rn=null,an=null;function qt(t){document.body.classList.remove("ui-idle","cursor-hidden"),t&&typeof t.clientX=="number"&&(_e.style.left=`${t.clientX}px`,_e.style.top=`${t.clientY}px`,_e.style.opacity="1"),clearTimeout(rn),clearTimeout(an),rn=setTimeout(()=>{const e=A();e.phase==="Playing"&&!e.programOpen&&!e.settingsOpen&&!e.helpOpen&&!e.colophonOpen&&document.body.classList.add("ui-idle")},3e3),an=setTimeout(()=>{const e=A();(e.phase==="Playing"||e.pure)&&document.body.classList.add("cursor-hidden")},2e3)}window.addEventListener("pointermove",qt,{passive:!0});window.addEventListener("pointerdown",qt,{passive:!0});window.addEventListener("keydown",()=>qt(null));R.onExternalPlay(()=>{A().phase==="Playing"&&(ze(),wt.show("检测到另一页面正在播放，已轻轻暂停",3e3))});function Kt(){if(document.hidden){fe=null;return}const t=performance.now(),e=Math.min(.1,Math.max(.001,(t-It)/1e3));It=t;const n=A(),i=_.visualClockNow();if(n.phase==="Intro"&&tt>=0&&i-tt>=te.introDuration&&(I({phase:"Playing"}),X.setPlaying(!0),$?.start(0),n.settings.playHintSeen||(clearTimeout(on),on=setTimeout(()=>{const r=A();r.phase==="Playing"&&!r.settings.playHintSeen&&(ce("playHintSeen",!0),kn(H.playHint,4e3))},8e3))),n.phase==="Playing"&&n.song){const r=_.visualSongTime();ct.setTime(r),r>=n.song.duration+te.endingDelay&&($?.pause(),I({phase:"Ending"}),X.setPlaying(!1),D.startEnding(i,window.innerWidth,window.innerHeight),wn=setTimeout(()=>{A().phase==="Ending"&&A().song&&se.showEnding(A().song)},3e3),Tn=setTimeout(()=>{const l=A();l.phase==="Ending"&&l.settings.continuousPlay&&Pe(1)},(3+te.autoNextDelay)*1e3))}let o=1;if(n.sleepRemainingSec>0&&n.phase!=="Gate"&&n.phase!=="Paused"){const r=Math.max(0,n.sleepRemainingSec-e);I({sleepRemainingSec:r}),X.setSleepRemaining(r),r<=60&&R.setSleepFade(r/60),r<=90&&(o=.3+.7*(r/90)),r<=0&&($?.pause(),R.setAmbience(!1),ce("ambience",!1),ce("sleepMinutes",0),ne.sync(A().settings),I({phase:"Paused"}),X.setPlaying(!1),Cn())}const s=at(n.view,window.innerWidth,window.innerHeight);X.setPianoOffset(n.view>.02,s.keyboardNormH*window.innerHeight*n.view),Te.renderFrame(D,n,_,tt,o,Nt||Sn),fe=requestAnimationFrame(Kt)}document.addEventListener("visibilitychange",()=>{document.hidden?fe&&(cancelAnimationFrame(fe),fe=null):(It=performance.now(),fe||(fe=requestAnimationFrame(Kt)))});window.addEventListener("resize",()=>Te.resize());async function jo(){try{const e=await(await fetch(`${xn}tracks.json`)).json(),i=new URLSearchParams(window.location.search).get("track"),o=new Date().getHours(),s=o>=23||o<5;let r=e.find(l=>l.id===i);r||(r=s&&e.find(l=>l.night)||e[0]),I({builtinTracks:e,activeTrackMeta:r}),Vt(),Tt.setTracks(e),X.setTrack(r),Ht(),ne.sync(A().settings)}catch(t){console.error("[Yechao Bootstrap Error]",t)}fe=requestAnimationFrame(Kt)}jo();
