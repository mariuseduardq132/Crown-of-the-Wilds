// Short original procedural game effects. No recording, song or melody is
// synthesized here: noise, aperiodic resonances and impacts only. Buffers
// are populated lazily and retained for four variants per family.
const clips=['assets/audio/effects/strike.mp3','assets/audio/effects/spell.mp3','assets/audio/effects/build.mp3','assets/audio/effects/upgrade.mp3','assets/audio/ambience/battlefield.mp3']
const effectSpecs={
 melee:[.27,.45,140,0],'heavy-clash':[.38,.49,220,-1],'shield-clash':[.26,.40,170,-1],
 'royal-charge':[.78,.39,700,-1],'royal-impact':[.52,.51,700,-1],'royal-phase':[.66,.44,900,-1],arrow:[.31,.36,165,0],siege:[.48,.50,380,0],
 'spell-hit':[.33,.36,230,1],guardian:[.52,.47,380,0],spell:[.62,.49,320,1],
 build:[.49,.48,290,2],upgrade:[.52,.44,350,3],
 recruit:[.33,.42,230,2],order:[.16,.34,140,2],click:[.085,.23,85,-1]
}
const effectBuffers=new Map(),effectVoices=new Set(),effectLast=new Map(),effectVariants=new Map(),streams=[]
let effectContext=null,effectMaster=null,effectLimiter=null,effectUnavailable=false,effectUnlocked=false,combatAudioAt=-Infinity
let ambientVoice=null,ambientBuffer=null
// Unit lifecycle is deliberately separate from repeated attack/action cues.
// Keys identify stable troop models, not mutable stats, names, IDs or RNG.
const troopSpawned=new WeakSet(),troopEnded=new WeakSet(),troopCacheKeys=new Set(),troopFallback=new Map()
// Media fallback retains distinct procedural cues for these otherwise shared or silent families.
const distinctFallbackKeys=new Set(['arrow','siege','guardian','spell-hit','click','order','heavy-clash','shield-clash','royal-charge','royal-impact','royal-phase']),distinctFallback=new Map()
const fallbackObjectURLs=new WeakMap()
const troopBurst={spawn:-Infinity,death:-Infinity}
const troopCacheLimit=32
const troopBurstGap={spawn:180,death:150}
const troopBaseMaterial=[5,0,4,2,0,3,4,1,1,2,5,4,3]
const troopNationMaterial=[[1,0,2],[6,1,6],[1,0,4],[0,3,2],[2,1,2],[5,0,5],[4,3,2],[3,3,1]]
const unitIndex=(n,max)=>Number.isInteger(n)&&n>=0&&n<max?n:-1
function troopSoundId(u){
 const i=unitIndex(u.i,13),nation=unitIndex(u.nation,8),role=unitIndex(u.role,5),skin=unitIndex(u.skin,148)
 if(u.boss)return u.title==='Varkhul'?149:u.title==='Morga'?150:u.title==='Seneth'?151:136+Math.max(0,i)
 if(u.engine&&nation>=0)return 56+nation
 if(u.guard&&role===4&&nation>=0&&nation<4)return nation===1&&!u.frostTroll?52:48+nation
 if(u.guard&&role>=0&&role<3&&skin>=13&&skin<=17)return 64+(skin-13)*3+role
 if(u.guard&&role>=0&&role<3&&nation>=0)return 16+nation*3+role
 if(skin>=74&&skin<130)return 80+skin-74
 return Math.max(0,i)
}
// Soft material gestures: cloth/wood, metal, heavy armour, magic, creatures,
// water and crystalline frost. Each identity also has its own resonances.
function troopSoundMaterial(id){
 if(id<13)return troopBaseMaterial[id]
 if(id>=16&&id<40){const n=Math.floor((id-16)/3),r=(id-16)%3;return troopNationMaterial[n][r]}
 if(id>=48&&id<=52)return [3,6,0,1,3][id-48]
 if(id>=56&&id<64)return 2
 if(id>=64&&id<79)return [0,3,2,4,3][Math.floor((id-64)/3)]
 if(id>=80&&id<136)return troopBaseMaterial[(id-80)%7]
 return 2
}
function troopSoundKey(event,u){
 const id=troopSoundId(u)
 return 'troop-'+event+'-'+id+'-'+troopSoundMaterial(id)
}
function troopSpec(key){
 const m=/^troop-(spawn|death)-(\d{1,3})-([0-6])$/.exec(key)
 if(!m||+m[2]>151)return null
 const spawn=m[1]==='spawn',id=+m[2],material=+m[3]
 if(troopSoundMaterial(id)!==material)return null
 const duration=(spawn?.24:.28)+[.01,.025,.065,.09,.04,.03,.075][material]+id%5*.006
 return [duration,spawn?.36:.29,spawn?310:270,-1,{event:m[1],id,material}]
}
// Presentation only: use the existing fantasy unit class/target, not RNG or damage.
function combatCueFamily(u,t,role,defense){
 if(u.engine)return 'siege'
 if(u.range>22)return role===1?'arrow':'spell-hit'
 if(t.hp!=null&&defense===3&&!u.boss)return 'shield-clash'
 if(u.boss||role===4||role===6||t.castle!=null)return 'heavy-clash'
 return 'melee'
}
function bossCombatCue(u,key){
 if(u&&typeof seen==='function'&&seen(u))cue(key)
}
function silenceRestoredTroopDeaths(list){for(const u of list)if(u.hp<=0)troopEnded.add(u)}
function troopCue(event,u){
 if(!u||(event!=='spawn'&&event!=='death'))return
 if(event==='spawn'?!(u.hp>0):!(u.hp<=0))return
 const handled=event==='spawn'?troopSpawned:troopEnded
 if(handled.has(u))return
 handled.add(u)
 // The purchase feedback is for a whole company. Enemy cues must not give
 // away an unseen enemy behind fog, nor reveal a concealed new garrison.
 try{
  if(!effectUnlocked||!effectLevel()||!battleAudioActive()||performance.now()-troopBurst[event]<troopBurstGap[event])return
  if(u.o!==1&&(typeof seen!=='function'||!seen(u)||event==='spawn'&&u.inside>=0))return
  cue(troopSoundKey(event,u))
 }catch{/* An audio error must never interrupt a game event. */}
}
// One small LRU for the new families; the ordinary action cues keep their
// established cache. No synth work if muted, paused, throttled or voice-full.
function troopCacheUse(id){
 troopCacheKeys.delete(id);troopCacheKeys.add(id)
 if(troopCacheKeys.size>troopCacheLimit){const first=troopCacheKeys.values().next().value;troopCacheKeys.delete(first);effectBuffers.delete(first)}
}
const masterScale=()=>effectLimiter ? .58 : .31
const effectLevel=()=>Math.max(0,Math.min(1,(+effects.value||0)/100))
const battleAudioActive=()=>!document.hidden&&!game.hidden&&!game.inert&&!paused&&!end&&!options.open&&!book.open
// Fixed pseudo-random data per family/variant: independently seeded, never
// calls game rand() or Math.random(). All sounds have a click-free envelope.
function synthesizeEffect(key,variant,rate){
 const spec=effectSpecs[key]||troopSpec(key),duration=spec[0]
 const sampled=typeof renderMedievalFoley==='function'?renderMedievalFoley(key,variant,rate,duration):null
 if(sampled)return sampled
 const length=Math.ceil(duration*rate),data=new Float32Array(length)
 let seed=(key.split('').reduce((n,v)=>Math.imul(n,31)+v.charCodeAt(0),981)+(variant+1)*7279)>>>0,lo=0,prev=0,metal=0
 const shift=.92+variant*.053,troop=spec[4],birth=troop?.event==='spawn',id=troop?.id||0
 const pitch=.87+(id%23)*.019+(Math.floor(id/23)%7)*.034,decay=birth?27:17
 const echoAt=(birth?.077:.105)+(id%7-3)*.003
 const hit=(t,start,decay)=>t<start?0:Math.min(1,(t-start)/.003)*Math.exp(-(t-start)*decay)
 for(let i=0;i<length;i++){
  const t=i/rate
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const n=seed/2147483648-1;lo+=.055*(n-lo);metal+=.34*(n-metal)
  const hi=n-prev;prev=n
  // Resonances are inharmonic, individually damped transient materials.
  const ring=(f,d)=>Math.sin(6.2831853*f*shift*t)*Math.exp(-d*t)
  const thump=(f,d)=>Math.sin(6.2831853*shift*f*(t-t*t*.5))*Math.exp(-d*t)
  let v=0
  if(troop){
   const material=troop.material
   const burst=hit(t,.009,decay),echo=hit(t,echoAt,decay*1.1)
   const fade=Math.sin(Math.PI*Math.min(1,t/duration))**2
   const resonance=(f,d)=>ring(f*pitch,d)
   const base=thump((birth?151:86)*pitch,decay*.75)
   switch(material){
    case 0:v=(lo*.54+metal*.41)*burst+.17*base+.31*metal*echo+.12*resonance(593,30);break
    case 1:v=(hi*.20+metal*.38)*burst+.18*base+.20*resonance(1213,28)+.11*resonance(2017,38)+.27*metal*echo;break
    case 2:v=lo*.88*burst+.30*base+.38*metal*echo+.16*resonance(447,22)+.09*resonance(991,26);break
    case 3:v=(metal*.45+.17*resonance(874,9)+.12*resonance(1477,13))*fade+.23*lo*burst+.10*base;break
    case 4:v=(lo*.75+metal*.19)*burst+.29*base+.27*lo*echo+.10*resonance(373,17);break
    case 5:v=(lo*.67+metal*.22)*fade+.18*base+.23*metal*echo+.07*resonance(663,18);break
    case 6:v=(hi*.13+metal*.44)*burst+.14*base+.17*resonance(1649,24)+.10*resonance(2731,32)+.23*metal*echo;break
   }
   // Different envelopes keep appearance lively and disappearance soft.
   v*=birth?1:.86*(1-t/duration)
  }else switch(key){
   case 'heavy-clash':v=.41*thump(93,20)+lo*.89*hit(t,0,17)+metal*.55*hit(t,.012,25)+.16*ring(947,24)+.12*ring(1847,33)+lo*.47*hit(t,.081,28);break
   case 'shield-clash':v=(hi*.19+metal*.56)*hit(t,0,39)+.24*ring(997,22)+.16*ring(1733,31)+.12*thump(169,30)+metal*.27*hit(t,.056,32);break
   case 'royal-charge':{const rise=Math.sin(Math.PI*Math.min(1,t/duration))**2;v=(lo*.52+metal*.24)*rise+.16*Math.sin(6.2831853*shift*(91*t+83*t*t))*rise+.16*ring(383,6)+.14*metal*hit(t,.56,22);break}
   case 'royal-impact':v=.48*thump(63,14)+lo*.97*hit(t,0,10)+metal*.47*hit(t,.036,17)+.17*ring(427,14)+lo*.63*hit(t,.22,14)+metal*.21*hit(t,.26,25);break
   case 'royal-phase':{const rise=Math.sin(Math.PI*t/duration)**2;v=.38*lo*rise+.25*thump(80,9)+.14*ring(487,9)+.12*ring(753,12)+metal*.36*hit(t,.36,20);break}
   case 'melee':v=(hi*.24+metal*.35)*hit(t,0,27)+.17*ring(1387,31)+.11*ring(2371,38)+.26*thump(126,21)+lo*.25*hit(t,.035,16);break
   case 'arrow':v=(hi*.19+metal*.56)*Math.sin(Math.PI*Math.min(1,t/.08))**2+.12*ring(1971,42)+(lo*.7+n*.12)*hit(t,.012,33);break
   case 'guardian':v=.36*thump(78,17)+lo*.89*hit(t,0,13)+metal*.58*hit(t,.018,22)+.12*ring(413,25)+lo*.52*hit(t,.19,21)+metal*.24*hit(t,.23,28);break
   case 'siege':v=.36*thump(73,17)+lo*.8*hit(t,0,13)+n*.12*hit(t,.025,19)+lo*.65*hit(t,.015,15)+metal*.3*hit(t,.024,27);break
   case 'spell-hit':case 'spell':{
    const big=key==='spell',sweep=Math.sin(6.2831853*shift*(180*t+540*t*t))
    v=(metal*.32+sweep*.23)*Math.sin(Math.PI*t/duration)**2+.14*ring(1207,17)+.1*ring(1897,29)+lo*.52*hit(t,big?.31:.015,16)
    break}
   case 'build':v=(lo*.85+n*.17)*hit(t,.015,31)+.21*thump(110,20)+metal*.65*hit(t,.14,30)+metal*.44*hit(t,.30,34)+.16*ring(721,24);break
   case 'upgrade':v=(metal*.45+hi*.12)*hit(t,.02,21)+.24*ring(1133,16)+.14*ring(1913,24)+.18*thump(160,13)+metal*.47*hit(t,.24,19);break
   case 'recruit':v=(lo*.7+metal*.42)*hit(t,0,26)+metal*.46*hit(t,.09,34)+.19*thump(107,20)+.13*ring(839,27);break
   case 'order':v=(metal*.55+hi*.14)*hit(t,0,42)+.17*ring(1349,48)+lo*.35*hit(t,.045,31);break
   case 'click':v=(hi*.25+metal*.50)*hit(t,0,70)+.18*ring(1751,65);break
  }
  const edge=Math.min(1,t/.004,(duration-t)/.012)
  data[i]=Math.max(-.78,Math.min(.78,v*1.25))*Math.max(0,edge)
 }
 return data
}
function mediaFor(i){
 if(!streams[i]){const a=new Audio(clips[i]);a.preload='auto';streams[i]=a}
 return streams[i]
}
function startMedia(a){try{const p=a.play();if(p?.catch)p.catch(()=>{})}catch{}}
function stopEffects(){
 for(const voice of effectVoices){try{voice.stop()}catch{}try{voice.disconnect()}catch{}}
 effectVoices.clear()
 for(let i=0;i<4;i++)if(streams[i])streams[i].pause()
 for(const a of troopFallback.values()){a.pause();releaseFallbackURL(a)}
 for(const a of distinctFallback.values()){a.pause();releaseFallbackURL(a)}
}
function syncGameAudio(){
 const level=effectLevel()
 if(effectMaster)effectMaster.gain.value=level*masterScale()
 for(let i=0;i<4;i++)if(streams[i])streams[i].volume=level*.30
 for(const a of troopFallback.values())a.volume=level*.22
 for(const a of distinctFallback.values())a.volume=level*.24
 if(!level||document.hidden||!battleAudioActive())stopEffects()
 ambience()
}
function unlockGameAudio(){
 if(document.hidden)return
 effectUnlocked=true
 if(!effectContext&&!effectUnavailable){
  try{
   const Constructor=typeof AudioContext==='function'?AudioContext:window.webkitAudioContext
   if(!Constructor)throw Error('unsupported')
   effectContext=new Constructor()
   effectMaster=effectContext.createGain()
   if(typeof effectContext.createDynamicsCompressor==='function'){
    effectLimiter=effectContext.createDynamicsCompressor()
    effectLimiter.threshold.value=-9;effectLimiter.knee.value=6;effectLimiter.ratio.value=12
    effectLimiter.attack.value=.003;effectLimiter.release.value=.13
    effectMaster.connect(effectLimiter);effectLimiter.connect(effectContext.destination)
   }else effectMaster.connect(effectContext.destination)
   effectMaster.gain.value=effectLevel()*masterScale()
  }catch{effectUnavailable=true;effectContext=null;effectMaster=null;effectLimiter=null}
 }
 if(effectContext&&effectContext.state!=='running'&&effectContext.state!=='closed')try{effectContext.resume()?.catch(()=>{})}catch{}
 ambience()
}
function cue(i){
 const key=typeof i==='number'?['melee','spell','build','upgrade'][i]:i,spec=effectSpecs[key]||troopSpec(key)
 if(!spec||!effectUnlocked||!effectLevel()||document.hidden)return
 if(key!=='click'&&!battleAudioActive())return
 const now=performance.now(),combat=['melee','heavy-clash','shield-clash','arrow','siege','spell-hit','guardian'].includes(key),troop=spec[4]
 if(now-(effectLast.get(key)??-Infinity)<spec[2]||combat&&now-combatAudioAt<120||troop&&now-troopBurst[troop.event]<troopBurstGap[troop.event])return
 effectLast.set(key,now);if(combat)combatAudioAt=now
 if(troop)troopBurst[troop.event]=now
 if(effectContext?.state==='running'&&effectMaster){
  if(effectVoices.size>=8)return
  const variant=(effectVariants.get(key)||0)%4;effectVariants.set(key,variant+1)
  const id=key+':'+variant
  try{
   if(!effectBuffers.has(id)){
    const rate=effectContext.sampleRate||44100,samples=synthesizeEffect(key,variant,rate),a=effectContext.createBuffer(1,samples.length,rate)
    a.getChannelData(0).set(samples);effectBuffers.set(id,a)
   }
   if(troop)troopCacheUse(id)
   const voice=effectContext.createBufferSource(),gain=effectContext.createGain()
   gain.gain.value=spec[1];voice.buffer=effectBuffers.get(id);voice.connect(gain);gain.connect(effectMaster)
   effectVoices.add(voice)
   voice.onended=()=>{effectVoices.delete(voice);try{voice.disconnect();gain.disconnect()}catch{}}
   try{voice.start()}catch{voice.onended()}
  }catch{/* Audio failure must not interfere with input or simulation. */}
 }else if(effectUnavailable&&troop){
  // Retain distinct synthesized unit effects even on the media fallback.
  // At most one HTMLAudio element per lifecycle event; no accumulation.
  try{
   const variant=(effectVariants.get(key)||0)%4;effectVariants.set(key,variant+1)
   let a=troopFallback.get(troop.event)
   if(!a){a=new Audio();troopFallback.set(troop.event,a)}else a.pause()
   setFallbackSource(a,synthesizeEffect(key,variant,12000),12000);a.volume=effectLevel()*.22
   startMedia(a)
  }catch{}
 }else if(effectUnavailable&&(distinctFallbackKeys.has(key)||typeof renderMedievalFoley==='function')){
  // Bounded one media element per family, no external recordings or extra files.
  // When the medieval bank is available, all action families retain the sampled foley.
  try{
   const variant=(effectVariants.get(key)||0)%4;effectVariants.set(key,variant+1)
   let a=distinctFallback.get(key)
   if(!a){a=new Audio();distinctFallback.set(key,a)}else a.pause()
   setFallbackSource(a,synthesizeEffect(key,variant,12000),12000);a.volume=effectLevel()*.24
   startMedia(a)
  }catch{}
 }else if(effectUnavailable&&spec[3]>=0){
  const a=mediaFor(spec[3]);a.volume=effectLevel()*.30
  try{a.currentTime=0}catch{}startMedia(a)
 }
}
// Tiny PCM WAV, dependency-free. The desktop CSP permits blob media,
// not data: media; use a revocable object URL when the browser supports it.
function troopWaveBytes(samples,rate){
 const bytes=new Uint8Array(44+samples.length*2),view=new DataView(bytes.buffer)
 function tag(n,v){for(let i=0;i<v.length;i++)bytes[n+i]=v.charCodeAt(i)}
 tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ')
 view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true)
 view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true)
 tag(36,'data');view.setUint32(40,samples.length*2,true)
 for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,Math.round(samples[i]*32767),true)
 return bytes
}
function troopWaveURI(samples,rate){return waveDataURI(troopWaveBytes(samples,rate))}
function waveDataURI(bytes){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 let encoded=''
 for(let i=0;i<bytes.length;i+=3){
  const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0)
  encoded+=alphabet[n>>>18]+alphabet[n>>>12&63]+(i+1<bytes.length?alphabet[n>>>6&63]:'=')+(i+2<bytes.length?alphabet[n&63]:'=')
 }
 return 'data:audio/wav;base64,'+encoded
}
function releaseFallbackURL(a){
 const previous=fallbackObjectURLs.get(a)
 if(!previous)return
 fallbackObjectURLs.delete(a)
 try{URL.revokeObjectURL(previous)}catch{}
}
function setFallbackSource(a,samples,rate){
 releaseFallbackURL(a)
 const bytes=troopWaveBytes(samples,rate)
 if(typeof Blob==='function'&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'&&typeof URL.revokeObjectURL==='function'){
  const url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
  fallbackObjectURLs.set(a,url)
  a.onended=a.onerror=()=>{if(fallbackObjectURLs.get(a)===url)releaseFallbackURL(a)}
  try{a.src=url}catch(e){releaseFallbackURL(a);throw e}
 }else a.src=waveDataURI(bytes)
}
// Quiet, non-musical airy wind and rustle; six seconds are generated once,
// with zero-ended envelope for an unobtrusive loop. Kept separate from the
// effects voice limit and stopped whenever the battlefield is not active.
function synthesizeAmbience(rate){
 const size=rate*6,buffer=new Float32Array(size)
 let x=52919,low=0,mid=0
 for(let i=0;i<size;i++){
  x=(Math.imul(x,1664525)+1013904223)>>>0
  const n=x/2147483648-1,t=i/rate
  low+=.008*(n-low);mid+=.054*(n-mid)
  const gust=.55+.22*Math.sin(t*1.048)+.12*Math.sin(t*3.14)
  const edge=Math.min(1,t/.2,(6-t)/.2)
  buffer[i]=(low*.7+(mid-low)*.13)*gust*edge
 }
 return buffer
}
function stopAmbientVoice(){
 if(!ambientVoice)return
 const voice=ambientVoice;ambientVoice=null
 try{voice.stop();voice.disconnect()}catch{}
}
function ambience(){
 const level=effectLevel(),allowed=effectUnlocked&&level&&battleAudioActive()
 if(!allowed){if(streams[4])streams[4].pause();stopAmbientVoice();if(end||document.hidden)stopEffects();return}
 // Existing local soundscape is extremely quiet; retain its original texture
 // but let the separate generated wind supply a little audible atmosphere.
 const a=mediaFor(4);a.loop=true;a.volume=level*.60;a.muted=!level
 if(a.paused)startMedia(a)
 if(effectContext?.state==='running'&&effectMaster&&!ambientVoice){
  try{
   if(!ambientBuffer){
    const rate=effectContext.sampleRate||44100,samples=synthesizeAmbience(rate)
    ambientBuffer=effectContext.createBuffer(1,samples.length,rate)
    ambientBuffer.getChannelData(0).set(samples)
   }
   const voice=effectContext.createBufferSource(),gain=effectContext.createGain()
   voice.buffer=ambientBuffer;voice.loop=true;gain.gain.value=.72
   voice.connect(gain);gain.connect(effectMaster)
   voice.onended=()=>{try{voice.disconnect();gain.disconnect()}catch{}}
   ambientVoice=voice;try{voice.start()}catch{stopAmbientVoice()}
  }catch{}
 }
}
effects.addEventListener('input',syncGameAudio)
effects.addEventListener('change',syncGameAudio)
document.addEventListener('visibilitychange',syncGameAudio)
document.addEventListener('pointerdown',unlockGameAudio,{passive:true,capture:true})
document.addEventListener('keydown',unlockGameAudio,{capture:true})
document.addEventListener('click',e=>{
 if(!e.target.closest?.('button,canvas,input')||e.target.closest?.('button:disabled'))return
 unlockGameAudio();cue('click');ambience()
})
new MutationObserver(syncGameAudio).observe(game,{attributes:true,attributeFilter:['hidden','inert']})
for(const el of [book,options])new MutationObserver(syncGameAudio).observe(el,{attributes:true,attributeFilter:['open']})
const pool=Array.from({length:110},()=>({ttl:0}))
function ray(x,y,tx,ty,k,ranged=true,arrow=false,engine=false,impactStyle='',resolved=false){let f=pool.find(v=>v.ttl<=0);if(!f)return
 const distance=Math.hypot(tx-x,ty-y)
 const flight=!ranged||resolved?0:engine?.32:arrow?clamp(distance*.0036,.11,.29):.21
 const duration=ranged?flight+.14:.35
 Object.assign(f,{x,y,tx,ty,k,ttl:duration,duration,flight,ranged,arrow,engine:!!engine,impactStyle})
 fx.push(f)
}
function weather(){
 if(quality.value=='Low')return
 const clock=terrainAmbientTime()
 c.save()
 if(seasonIndex()===3){
 c.fillStyle='#e2f3ffac'
 for(let i=0;i<(quality.value==='High'?95:36);i++)c.fillRect((i*149+Math.sin(i+clock)*4+640)%640,(i*73+clock*17)%332,.92,.92)
 }
 const n=quality.value==='High'?(touchPlots.matches?80:125):35
 {
 c.strokeStyle='#e2ffff66';c.lineWidth=.42;c.beginPath()
 for(let j=0;j<n;j++){let x=(j*171+clock*24)%640,y=(j*59+clock*138)%332;if(terrainRainAt(x,y)){c.moveTo(x,y);c.lineTo(x+2,y+7)}}
 c.stroke()
 }
 // Ground fog is now the cached low-altitude pass below the army and UI.
 c.restore()
}
let combatUntil=-1,wasInCombat=false
function soundscape(){
 ambience()
 if(player.paused||song>2)return
 const now=time<combatUntil
 if(now!=wasInCombat){wasInCombat=now;choose(now?2:0)}
}
