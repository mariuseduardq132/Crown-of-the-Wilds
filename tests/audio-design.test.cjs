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
 assert.deepEqual([...families].sort(),['arrow','build','click','guardian','heavy-clash','melee','order','recruit','royal-charge','royal-impact','royal-phase','shield-clash','siege','spell','spell-hit','upgrade'])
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
 assert.match(read('battle'),/combatCueFamily\(u,t,role/);assert.match(read('battle'),/cue\(impactStyle\)/)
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

test('unit audio identities cover every base, national, support, siege, lineage and guild troop',()=>{
 const h=harness()
 const troops=[...Array.from({length:13},(_,i)=>({i})),...Array.from({length:8},(_,nation)=>Array.from({length:3},(_,role)=>({i:0,nation,role,skin:18+nation*3+role,guard:true}))).flat(),
  ...Array.from({length:4},(_,nation)=>({i:5,nation,role:4,guard:true,frostTroll:nation===1})),{i:5,nation:1,role:4,guard:true},
  ...Array.from({length:8},(_,nation)=>({i:6,nation,role:3,engine:true,skin:140+nation})),
  ...Array.from({length:5},(_,k)=>Array.from({length:3},(_,role)=>({i:0,role,guard:true,skin:13+k}))).flat(),
  ...Array.from({length:8},(_,nation)=>Array.from({length:7},(_,i)=>({nation,i,skin:74+nation*7+i}))).flat(),
  ...Array.from({length:13},(_,i)=>({i,boss:true})),...['Varkhul','Morga','Seneth'].map(title=>({i:3,boss:true,title}))]
 const keys=troops.map(u=>h.run(`troopSoundKey('spawn',${JSON.stringify(u)})`))
 assert.equal(new Set(keys).size,troops.length)
 const waves=new Set()
 for(const event of ['spawn','death'])for(const u of troops){
  const key=h.run(`troopSoundKey('${event}',${JSON.stringify(u)})`)
  const pcm=h.run(`synthesizeEffect('${key}',0,8000)`),next=h.run(`synthesizeEffect('${key}',1,8000)`)
  const fingerprint=Buffer.from(pcm.buffer,pcm.byteOffset,pcm.byteLength).toString('base64')
  assert(!waves.has(fingerprint),key);waves.add(fingerprint)
  assert(pcm.length>=1200&&pcm.length<4000,key);assert.notDeepEqual(pcm,next,key)
  let peak=0,sum=0;for(const x of pcm){assert(Number.isFinite(x),key);peak=Math.max(peak,Math.abs(x));sum+=x*x}
  assert(peak>.035&&peak<=.8,key);assert(sum/pcm.length>1e-5,key);assert(Math.abs(pcm[0])<.001&&Math.abs(pcm.at(-1))<.001,key)
 }
})
test('troop lifecycle limits simultaneous deaths, ignores repeat/hidden/stale deaths and caps cache',()=>{
 const h=harness();h.run('unlockGameAudio()')
 h.run("var unit={i:0,o:1,hp:3};troopCue('spawn',unit)")
 assert.equal(h.run('effectVoices.size'),1)
 h.advance(500);h.run("troopCue('spawn',unit)");assert.equal(h.run('effectVoices.size'),1)
 h.run("unit.hp=0;troopCue('death',unit)");assert.equal(h.run('effectVoices.size'),2)
 h.advance(500);h.run("troopCue('death',unit);var stale={i:2,o:1,hp:0};silenceRestoredTroopDeaths([stale]);troopCue('death',stale)")
 assert.equal(h.run('effectVoices.size'),2)
 h.run("troopCue('death',{i:5,o:2,hp:0})");assert.equal(h.run('effectVoices.size'),2)
 h.run("var seen=()=>true;troopCue('spawn',{i:6,o:2,hp:1,inside:2})");assert.equal(h.run('effectVoices.size'),2)
 h.run("for(let i=0;i<600;i++)troopCue('death',{i:i%13,o:1,hp:0})");assert(h.run('effectVoices.size')<=3)
 for(let i=0;i<150;i++){h.advance(500);h.run("stopEffects();troopCue('spawn',{i:"+(i%13)+",skin:"+(74+i%56)+",o:1,hp:1})")}
 assert(h.run("[...effectBuffers.keys()].filter(k=>k.startsWith('troop-')).length")<=32)
 h.ctx.effects.value='0';h.run("syncGameAudio();troopCue('spawn',{i:4,o:1,hp:1});troopCue('death',{i:5,o:1,hp:0})");assert.equal(h.run('effectVoices.size'),0)
})
test('unsupported audio generates a distinct bounded WAV fallback and honors mute',()=>{
 const h=harness(true);h.run("unlockGameAudio();troopCue('spawn',{i:1,o:1,hp:1});troopCue('death',{i:2,o:1,hp:0})")
 const clips=h.media.filter(a=>a.src?.startsWith('data:audio/wav;base64,'))
 assert.equal(clips.length,2);assert.notEqual(clips[0].src,clips[1].src)
 for(const a of clips){const data=Buffer.from(a.src.split(',')[1],'base64');assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WAVE');assert(data.length<20000)}
 h.ctx.effects.value='0';h.run('syncGameAudio()');assert(clips.every(a=>a.paused))
})

// The only lifecycle hooks sit on successful company construction/recovery
// and the one central casualty sweep, not the low-level sprite or restore.
test('game lifecycle hooks follow real successful recruitment, garrison recovery, death and restore',()=>{
 const army=read('army'),battle=read('battle'),company=read('companies'),save=read('saves')
 assert.match(army,/recruits\.push\(u\)[\s\S]*?organise\(recruits\)[\s\S]*?enter\(u,a\)[\s\S]*?troopCue\('spawn',recruits\[0\]\)/)
 assert.match(army,/function recoverGarrisons\(dt\)[\s\S]*?enter\(v,a\)\s*if\(typeof troopCue==='function'\)troopCue\('spawn',v\)/)
 assert.match(company,/budget\[key\]-=price\s*if\(typeof troopCue==='function'\)troopCue\('spawn',group\[0\]\)/)
 assert.match(battle,/admitSquads\(\)[\s\S]*?troopCue\('death',u\)[\s\S]*?troopCue\('death',u\)[\s\S]*?team=team\.filter\(u=>u\.hp>0\)/)
 assert.match(save,/team=d\.team\s*if\(typeof silenceRestoredTroopDeaths==='function'\)silenceRestoredTroopDeaths\(team\)/)
})

test('media fallback distinguishes projectile, siege and UI click without loading extra files and honours mute',()=>{
 const h=harness(true);h.run("unlockGameAudio();cue('arrow')");h.advance(500);h.run("cue('siege')");h.advance(500);h.run("cue('click')")
 const sounds=h.media.filter(a=>a.src?.startsWith('data:audio/wav;base64,'))
 assert.equal(sounds.length,3);assert.equal(new Set(sounds.map(a=>a.src)).size,3)
 h.ctx.effects.value='0';h.run('syncGameAudio()');assert(sounds.every(a=>a.paused))
})

test('fallback uses CSP-compatible blob WAV when available and revokes replaced and ended URLs',()=>{
 const h=harness(true),created=[],revoked=[]
 h.ctx.Blob=class{constructor(parts,opts){this.parts=parts;this.type=opts.type}}
 h.ctx.URL={createObjectURL(blob){assert.equal(blob.type,'audio/wav');created.push(blob);return 'blob:test-'+created.length},revokeObjectURL(url){revoked.push(url)}}
 h.run("unlockGameAudio();cue('arrow')")
 const a=h.media.find(a=>a.src==='blob:test-1');assert(a)
 h.advance(500);h.run("cue('arrow')")
 assert.equal(a.src,'blob:test-2');assert.deepEqual(revoked,['blob:test-1'])
 a.onended();assert.deepEqual(revoked,['blob:test-1','blob:test-2'])
 h.advance(500);h.run("troopCue('spawn',{i:0,o:1,hp:3})")
 assert(h.media.some(a=>a.src==='blob:test-3'))
})

test('fantasy battle impacts distinguish heavy, shield and royal telegraph cues without changing combat state',()=>{
 const h=harness();h.run('unlockGameAudio()')
 for(const [u,t,role,defense,want] of [[{range:16},{hp:10},0,0,'melee'],[{range:17,boss:true},{hp:10},0,0,'heavy-clash'],[{range:20},{hp:10},4,0,'heavy-clash'],[{range:16},{hp:10},0,3,'shield-clash'],[{range:50},{hp:10},1,0,'arrow'],[{range:54},{hp:10},5,0,'spell-hit'],[{engine:true,range:50},{},6,0,'siege']]){
  h.ctx.u=u;h.ctx.t=t;assert.equal(h.run(`combatCueFamily(u,t,${role},${defense})`),want)
 }
 for(const k of ['heavy-clash','shield-clash','royal-charge','royal-impact','royal-phase']){
  const pcm=h.run(`synthesizeEffect('${k}',0,48000)`),other=h.run(`synthesizeEffect('${k}',1,48000)`)
  assert.notDeepEqual(pcm,other);assert(pcm.length>=960&&pcm.length<48000);assert(Math.abs(pcm[0])<.001&&Math.abs(pcm.at(-1))<.001)
  h.advance(900);h.run(`cue('${k}')`);assert(h.run(`effectBuffers.has('${k}:0')`))
 }
 h.ctx.effects.value='0';h.run('syncGameAudio()');assert.equal(h.run('effectVoices.size'),0)
})
