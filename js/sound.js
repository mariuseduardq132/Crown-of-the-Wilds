// Short original procedural game effects. No recording, song or melody is
// synthesized here: noise, aperiodic resonances and impacts only. Buffers
// are populated lazily and retained for four variants per family.
const clips=['assets/audio/effects/strike.mp3','assets/audio/effects/spell.mp3','assets/audio/effects/build.mp3','assets/audio/effects/upgrade.mp3','assets/audio/ambience/battlefield.mp3']
const effectSpecs={
 melee:[.27,.45,140,0],arrow:[.31,.36,165,0],siege:[.48,.50,380,0],
 'spell-hit':[.33,.36,230,1],guardian:[.52,.47,380,0],spell:[.62,.49,320,1],
 build:[.49,.48,290,2],upgrade:[.52,.44,350,3],
 recruit:[.33,.42,230,2],order:[.16,.34,140,2],click:[.085,.23,85,-1]
}
const effectBuffers=new Map(),effectVoices=new Set(),effectLast=new Map(),effectVariants=new Map(),streams=[]
let effectContext=null,effectMaster=null,effectLimiter=null,effectUnavailable=false,effectUnlocked=false,combatAudioAt=-Infinity
let ambientVoice=null,ambientBuffer=null
const masterScale=()=>effectLimiter ? .58 : .31
const effectLevel=()=>Math.max(0,Math.min(1,(+effects.value||0)/100))
const battleAudioActive=()=>!document.hidden&&!game.hidden&&!game.inert&&!paused&&!end&&!options.open&&!book.open
// Fixed pseudo-random data per family/variant: independently seeded, never
// calls game rand() or Math.random(). All sounds have a click-free envelope.
function synthesizeEffect(key,variant,rate){
 const spec=effectSpecs[key],duration=spec[0],length=Math.ceil(duration*rate),data=new Float32Array(length)
 let seed=(key.split('').reduce((n,v)=>Math.imul(n,31)+v.charCodeAt(0),981)+(variant+1)*7279)>>>0,lo=0,prev=0,metal=0
 const shift=.92+variant*.053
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
  switch(key){
   case 'melee':v=(hi*.24+metal*.35)*hit(t,0,27)+.17*ring(1387,31)+.11*ring(2371,38)+.26*thump(126,21)+lo*.25*hit(t,.035,16);break
   case 'arrow':v=(hi*.19+metal*.56)*Math.sin(Math.PI*Math.min(1,t/.18))**2+.12*ring(1971,42)+(lo*.7+n*.12)*hit(t,.20,33);break
   case 'guardian':v=.36*thump(78,17)+lo*.89*hit(t,0,13)+metal*.58*hit(t,.018,22)+.12*ring(413,25)+lo*.52*hit(t,.19,21)+metal*.24*hit(t,.23,28);break
   case 'siege':v=.36*thump(73,17)+lo*.8*hit(t,0,13)+n*.12*hit(t,.025,19)+lo*.65*hit(t,.26,15)+metal*.3*hit(t,.26,27);break
   case 'spell-hit':case 'spell':{
    const big=key==='spell',sweep=Math.sin(6.2831853*shift*(180*t+540*t*t))
    v=(metal*.32+sweep*.23)*Math.sin(Math.PI*t/duration)**2+.14*ring(1207,17)+.1*ring(1897,29)+lo*.52*hit(t,big?.31:.16,16)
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
}
function syncGameAudio(){
 const level=effectLevel()
 if(effectMaster)effectMaster.gain.value=level*masterScale()
 for(let i=0;i<4;i++)if(streams[i])streams[i].volume=level*.30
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
 const key=typeof i==='number'?['melee','spell','build','upgrade'][i]:i,spec=effectSpecs[key]
 if(!spec||!effectUnlocked||!effectLevel()||document.hidden)return
 if(key!=='click'&&!battleAudioActive())return
 const now=performance.now(),combat=['melee','arrow','siege','spell-hit','guardian'].includes(key)
 if(now-(effectLast.get(key)??-Infinity)<spec[2]||combat&&now-combatAudioAt<120)return
 effectLast.set(key,now);if(combat)combatAudioAt=now
 if(effectContext?.state==='running'&&effectMaster){
  if(effectVoices.size>=8)return
  const variant=(effectVariants.get(key)||0)%4;effectVariants.set(key,variant+1)
  const id=key+':'+variant
  try{
   if(!effectBuffers.has(id)){
    const rate=effectContext.sampleRate||44100,samples=synthesizeEffect(key,variant,rate),a=effectContext.createBuffer(1,samples.length,rate)
    a.getChannelData(0).set(samples);effectBuffers.set(id,a)
   }
   const voice=effectContext.createBufferSource(),gain=effectContext.createGain()
   gain.gain.value=spec[1];voice.buffer=effectBuffers.get(id);voice.connect(gain);gain.connect(effectMaster)
   effectVoices.add(voice)
   voice.onended=()=>{effectVoices.delete(voice);try{voice.disconnect();gain.disconnect()}catch{}}
   try{voice.start()}catch{voice.onended()}
  }catch{/* Audio failure must not interfere with input or simulation. */}
 }else if(effectUnavailable&&spec[3]>=0){
  const a=mediaFor(spec[3]);a.volume=effectLevel()*.30
  try{a.currentTime=0}catch{}startMedia(a)
 }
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
function ray(x,y,tx,ty,k,ranged=true,arrow=false,engine=false){let f=pool.find(v=>v.ttl<=0);if(!f)return
 const distance=Math.hypot(tx-x,ty-y)
 const flight=!ranged?0:engine?.32:arrow?clamp(distance*.0036,.11,.29):.21
 const duration=ranged?flight+.14:.35
 Object.assign(f,{x,y,tx,ty,k,ttl:duration,duration,flight,ranged,arrow,engine:!!engine})
 fx.push(f)
}
function weather(){
 if(quality.value=='Low')return
 const clock=pilotMotion()?time:0
 c.save()
 if(seasonIndex()===3){
 c.fillStyle='#e2f3ffac'
 for(let i=0;i<(quality.value==='High'?95:36);i++)c.fillRect((i*149+Math.sin(i+clock)*4+640)%640,(i*73+clock*17)%332,.92,.92)
 }
 const n=quality.value==='High'?(touchPlots.matches?80:125):35
 {
 c.strokeStyle='#e2ffff66';c.lineWidth=.42;c.beginPath()
 for(let j=0;j<n;j++){let x=(j*171+clock*24)%640,y=(j*59+clock*138)%332;const land=landAt(x,y);if(seasonIndex()===0&&(land===0||land===5)){c.moveTo(x,y);c.lineTo(x+2,y+7)}}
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
