const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=n=>fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8')
const sound=read('sound')
function harness(unsupported=false){
 let now=1000;const events=[],voices=[],media=[],gainNodes=[],contexts=[]
 class Audio{constructor(src){this.src=src;this.paused=true;this.volume=1;media.push(this)}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 class AC{constructor(){this.state='running';this.currentTime=0;this.sampleRate=48000;this.destination={};contexts.push(this)}createGain(){const g={gain:{value:1},connect(){},disconnect(){}};gainNodes.push(g);return g}createBuffer(n,len,rate){const x=new Float32Array(len);return{getChannelData:()=>x}}createBufferSource(){const s={start(){voices.push(s)},stop(){this.onended?.()},disconnect(){},connect(){}};return s}resume(){this.state='running';return Promise.resolve()}}
 const target=()=>({addEventListener:(...a)=>events.push(a)}),effects={...target(),value:'100'},ctx=vm.createContext({Audio,AudioContext:unsupported?undefined:AC,performance:{now:()=>now},effects,document:{...target(),hidden:false},window:{},game:{...target(),hidden:false,inert:false},paused:false,end:false,options:{open:false,...target()},book:{open:false,...target()},MutationObserver:class{observe(){}},Math})
 vm.runInContext(sound.slice(0,sound.indexOf('const pool=')),ctx)
 return{run:s=>vm.runInContext(s,ctx),ctx,voices,media,gainNodes,contexts,advance:v=>now+=v}
}
test('all original effect families have bounded unique short waveforms and click-free endpoints',()=>{
 const h=harness(),families=h.run('Object.keys(effectSpecs)')
 assert.deepEqual([...families].sort(),['arrow','build','click','guardian','melee','order','recruit','siege','spell','spell-hit','upgrade'])
 for(const key of families){
  const a=h.run('synthesizeEffect('+JSON.stringify(key)+',0,48000)'),b=h.run('synthesizeEffect('+JSON.stringify(key)+',1,48000)')
  assert(a.length>=960&&a.length<=48000,key);assert.notDeepEqual(a,b,key)
  let peak=0,energy=0;for(const n of a){assert(Number.isFinite(n),key);peak=Math.max(peak,Math.abs(n));energy+=n*n}
  assert(peak>.05&&peak<=.8,key);assert(energy/a.length>.00001,key)
  assert(Math.abs(a[0])<.001&&Math.abs(a.at(-1))<.001,key)
 }
})
test('one unlocked audio context; bounded active voices, cached variants, immediate mute and visibility cleanup',()=>{
 const h=harness()
 h.run('unlockGameAudio()')
 for(let i=0;i<50;i++){h.advance(250);h.run("cue(['melee','arrow','siege','spell-hit'][Math.floor("+i+"/2)%4])")}
 assert.equal(h.contexts.length,1);assert(h.run('effectVoices.size')<=8)
 assert(h.run('effectBuffers.size')<=44)
 h.ctx.effects.value='0';h.run('syncGameAudio()');assert.equal(h.run('effectVoices.size'),0)
 assert(h.gainNodes.some(g=>g.gain.value===0))
 const played=h.voices.length;h.run("cue('recruit')");assert.equal(h.voices.length,played)
 h.ctx.effects.value='60';h.run('syncGameAudio()');h.advance(400);h.run("cue('recruit')")
 assert(h.voices.length>played);h.ctx.document.hidden=true;h.run('syncGameAudio()')
 assert.equal(h.run('effectVoices.size'),0)
})
test('unsupported Web Audio falls back to existing local clips, and ambient follows pause and mute',()=>{
 const h=harness(true);h.run('unlockGameAudio();cue(0);ambience()')
 assert(h.media.some(a=>a.src?.endsWith('strike.mp3')&&!a.paused))
 const amb=h.media.find(a=>a.src?.endsWith('battlefield.mp3'));assert(amb&&!amb.paused)
 h.ctx.paused=true;h.run('syncGameAudio()');assert(amb.paused)
 h.ctx.effects.value='0';h.run('syncGameAudio()');assert(h.media.every(a=>a.paused))
})
test('existing successful gameplay events route to distinct cues, not per-soldier recruit/order spam',()=>{
 assert.match(read('battle'),/cue\(u\.engine\?'siege'/)
 assert.match(read('army'),/cue\('recruit'\)/);assert.match(read('army'),/cue\('order'\)/)
 assert.match(read('tiers'),/cue\(3\)/)
 assert.match(read('music'),/syncGameAudio/)
})
test('ambient wind is a bounded quiet click-free non-musical loop and stops on pause',()=>{
 const h=harness(),pcm=h.run('synthesizeAmbience(8000)')
 assert.equal(pcm.length,48000);assert(Math.abs(pcm[0])<.001&&Math.abs(pcm.at(-1))<.001)
 let p=0,rms=0;for(const n of pcm){p=Math.max(p,Math.abs(n));rms+=n*n}
 assert(p<.2&&Math.sqrt(rms/pcm.length)>.001)
 h.run('unlockGameAudio()');assert(h.run('ambientVoice.loop'));const first=h.run('ambientBuffer')
 h.ctx.paused=true;h.run('syncGameAudio()');assert.equal(h.run('ambientVoice'),null)
 h.ctx.paused=false;h.run('syncGameAudio()');assert.equal(h.run('ambientBuffer'),first)
})
test('existing music tracks fade on a single player, slider mute cancels timers and hidden playback pauses',()=>{
 let handle=0,intervals=new Map(),media=[]
 class Audio{constructor(){this.paused=true;this.ended=false;this.volume=1;media.push(this)}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 const e=(id,value)=>({id,value,checked:false}),volume=e('volume',100),effects=e('effects',80)
 const ctx=vm.createContext({Audio,volume,effects,limit:e('limit',60),quality:e('quality','High'),counter:e('counter',false),percent:{},amount:{},meter:{},document:{hidden:false,querySelector:()=>null,addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},setInterval(fn){intervals.set(++handle,fn);return handle},clearInterval(id){intervals.delete(id)}})
 vm.runInContext(read('music'),ctx);const run=s=>vm.runInContext(s,ctx),a=media[0]
 assert.equal(media.length,1);assert(a.src.endsWith('dawn-in-the-vale.mp3'))
 run('choose(2)');const step=()=>[...intervals.values()].forEach(f=>f())
 step();assert(a.volume<.83&&a.volume>0)
 for(let i=0;i<5;i++)step();assert(a.src.endsWith('march-of-the-wilds.mp3'))
 for(let i=0;i<8;i++)step();assert.equal(a.volume,.83);assert.equal(intervals.size,0)
 run('choose(0)');volume.value=0;volume.oninput();assert(a.muted&&a.paused);assert.equal(intervals.size,0)
 volume.value=70;volume.oninput();assert(!a.muted&&!a.paused)
 ctx.document.hidden=true;run('syncMusicVisibility()');assert(a.paused)
})

test('guardian stone impact uses its own short original effect, with mute and battle gating',()=>{
 const h=harness();h.run('unlockGameAudio()');assert.equal(h.run("effectVoices.size"),0);h.run("cue('guardian')");assert(h.run("effectBuffers.has('guardian:0')"));assert.equal(h.run('effectVoices.size'),1)
 h.advance(450);h.run("cue('guardian')");assert(h.run("effectBuffers.has('guardian:1')"));h.ctx.effects.value='0';h.run('syncGameAudio()');assert.equal(h.run('effectVoices.size'),0)
})
