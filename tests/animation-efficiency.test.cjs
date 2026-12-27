const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8')
function frameHarness(){
 let id=0,clock=0,draws=0,ticks=[],fpsWrites=0,queue=new Map(),observer,visibility
 const ctx=vm.createContext({
  game:{hidden:true,inert:false,classList:{remove(){}}},document:{hidden:false,addEventListener(n,fn){if(n==='visibilitychange')visibility=fn}},
  MutationObserver:class{constructor(fn){observer=fn}observe(){}},performance:{now:()=>clock},
  requestAnimationFrame(fn){queue.set(++id,fn);return id},cancelAnimationFrame(id){queue.delete(id)},
  limit:{value:'60'},meter:{hidden:true,set textContent(v){fpsWrites++}},options:{open:false},book:{open:false},
  run:true,paused:false,end:false,rate:1,pendingArt:[],artDeadline:0,panCamera(){},tick:dt=>ticks.push(dt),draw(){draws++}
 })
 const src=read('js/loop.js');vm.runInContext(src.slice(0,src.indexOf('// Texture arrivals')),ctx)
 return {ctx,queue,ticks,count:()=>draws,fpsWrites:()=>fpsWrites,
  show(active){ctx.game.hidden=!active;observer?.()},
  story(active){ctx.game.inert=active;observer?.()},
  hidden(active){ctx.document.hidden=active;visibility?.()},
  step(ms){clock=ms;let tasks=[...queue.values()];queue.clear();for(const fn of tasks)fn(ms)},
  clock(ms){clock=ms}
 }
}
test('battle animation stops completely on menus, background tabs and inert story, resumes without catch-up',()=>{
 const h=frameHarness()
 assert.equal(h.queue.size,0,'no invisible RAF at startup')
 h.show(true);assert.equal(h.queue.size,1)
 h.show(true);assert.equal(h.queue.size,1,'no duplicate callback')
 h.step(16.7);assert.equal(h.count(),1);assert.equal(h.queue.size,1)
 h.step(33.4);assert(h.ticks.length>0)
 h.story(true);assert.equal(h.queue.size,0)
 const before=h.count(),t=h.ticks.length
 h.step(100000);assert.equal(h.count(),before);assert.equal(h.ticks.length,t)
 h.story(false);assert.equal(h.queue.size,1);h.step(100016.7)
 assert(h.ticks.slice(t).reduce((s,v)=>s+v,0)<.03,'hidden time must not enter simulation')
 h.hidden(true);assert.equal(h.queue.size,0)
 h.clock(200000);h.hidden(false);assert.equal(h.queue.size,1)
 h.step(200016.7);assert.equal(h.queue.size,1)
 h.show(false);assert.equal(h.queue.size,0)
 assert.equal(h.fpsWrites(),0,'hidden meter does not update DOM')
})
test('ambient phase advances before first recruit, independent of speed; pauses and hidden time contribute nothing',()=>{
 const h=frameHarness(),phase=()=>vm.runInContext('ambientClock()',h.ctx)
 h.ctx.run=false;h.ctx.rate=4;h.show(true);h.step(16.7);h.step(33.4)
 const first=phase();assert(first>.03&&first<.05);assert.equal(h.ticks.length,0)
 h.ctx.run=true;h.step(50.1);assert(Math.abs(phase()-first-.0167)<.001);assert(h.ticks.reduce((a,b)=>a+b,0)>.05)
 h.ctx.paused=true;h.step(67);const frozen=phase();h.step(1000);assert.equal(phase(),frozen)
 h.ctx.paused=false;h.ctx.options.open=true;h.step(1017);assert.equal(phase(),frozen)
 h.ctx.options.open=false;h.hidden(true);h.clock(90000);h.hidden(false);h.step(90017);assert(phase()-frozen<.03)
 h.ctx.pilotMotion=()=>false;const off=phase();h.step(90034);assert.equal(phase(),off)
 vm.runInContext('resetAmbientClock()',h.ctx);assert.equal(phase(),0)
})
test('detailed sprite LRU eviction uses tracked bytes and never scans overview entries',()=>{
 const ctx=vm.createContext({Image:class{},document:{},Map,Set})
 const s=read('js/legions.js');vm.runInContext(s.slice(0,s.indexOf('const marchArt')),ctx)
 vm.runInContext(`for(let i=0;i<400;i++)retainMiniature('overview'+i,{width:76,height:76})
 atlasCache.values=()=>{throw Error('full-cache scan')}
 for(let i=0;i<70;i++)retainMiniature('detail'+i,{width:228,height:228})
 `,ctx)
 assert.equal(vm.runInContext("atlasCache.has('overview0')&&atlasCache.has('overview399')",ctx),true)
 assert.equal(vm.runInContext("atlasCache.has('detail0')",ctx),false)
 assert.equal(vm.runInContext("atlasCache.has('detail69')",ctx),true)
 assert(vm.runInContext('atlasCache.detailBytes<=12*1024*1024',ctx))
 vm.runInContext('atlasCache.clear()',ctx);assert.equal(vm.runInContext('atlasCache.detailBytes',ctx),0)
 vm.runInContext("retainMiniature('a',{width:152,height:152});retainMiniature('a',{width:228,height:228})",ctx)
 assert.equal(vm.runInContext('atlasCache.detailBytes',ctx),228*228*4)
})
test('menu dragon travel moves by transform rather than per-frame left layout',()=>{
 const css=read('css/dawn.css'),rule=css.match(/@keyframes crossSky\{[^\n]+/)[0]
 assert.match(rule,/transform:translateX/)
 assert.doesNotMatch(rule,/left:/)
})
test('story typing follows visible elapsed time, pauses hidden work, catches up after a dropped frame and skips instantly',()=>{
 const src=read('js/awakening.js'),start=src.indexOf('function createStoryTyping'),end=src.indexOf('const wildChronicle')
 assert(start>=0,'story scheduler helper exists')
 let clock=0,id=0,done=0,text='',writes=0,queue=new Map()
 const doc={hidden:false}
 const ctx=vm.createContext({document:doc,performance:{now:()=>clock},requestAnimationFrame(fn){queue.set(++id,fn);return id},cancelAnimationFrame(id){queue.delete(id)},write:s=>{text+=s;writes++},complete:()=>done++})
 vm.runInContext(src.slice(start,end),ctx)
 const typer=vm.runInContext('createStoryTyping(write,complete)',ctx)
 const step=ms=>{clock=ms;const tasks=[...queue.values()];queue.clear();for(const fn of tasks)fn(ms)}
 typer.start('abcdefghij');assert.equal(queue.size,1)
 step(100);assert.equal(text,'abc');assert.equal(writes,1)
 doc.hidden=true;typer.pause();assert.equal(queue.size,0);clock=100000
 assert.equal(text,'abc')
 doc.hidden=false;typer.resume();step(100027);assert.equal(text,'abcd')
 typer.finish();assert.equal(text,'abcdefghij');assert.equal(done,1);assert.equal(queue.size,0)
 text='';typer.start('short',true);assert.equal(text,'short');assert.equal(done,2);assert.equal(queue.size,0)
 text='';typer.start('cancel me');typer.stop();assert.equal(queue.size,0);assert.equal(text,'')
})
test('homepage waterfall cancels pending work while story covers it and resumes only when visible',()=>{
 const source=read('js/dawn.js'),start=source.indexOf(' let frame=0,last=0'),end=source.indexOf(' setting.onchange=',start)
 assert(start>=0&&end>start)
 let id=0,queue=new Map()
 const sky={isConnected:true,remove(){this.isConnected=false}}
 const home={hidden:false,inert:false,prepend(){sky.isConnected=true}}
 const doc={hidden:false,documentElement:{classList:{toggle(){}}}}
 const ctx=vm.createContext({home,sky,document:doc,setting:{value:'on'},motion:{matches:false},quality:{value:'High'},align(){},falls:[],g:{clearRect(){}},requestAnimationFrame(fn){queue.set(++id,fn);return id},cancelAnimationFrame(id){queue.delete(id)}})
 vm.runInContext(source.slice(start,end),ctx)
 const sync=()=>vm.runInContext('sync()',ctx)
 sync();assert.equal(queue.size,1)
 home.inert=true;sync();assert.equal(queue.size,0)
 home.inert=false;sync();assert.equal(queue.size,1)
 doc.hidden=true;sync();assert.equal(queue.size,0)
 doc.hidden=false;sync();assert.equal(queue.size,1)
 home.hidden=true;sync();assert.equal(queue.size,0)
 home.hidden=false;sync();assert.equal(queue.size,1)
 ctx.quality.value='Low';sync();assert.equal(queue.size,0);assert.equal(sky.isConnected,false)
 ctx.quality.value='High';sync();assert.equal(queue.size,1)
 ctx.setting.value='off';sync();assert.equal(queue.size,0);assert.equal(sky.isConnected,false)
})
test('warm troop rendering accepts already-computed visual metadata without repeating class/art lookups',()=>{
 const src=read('js/legions.js')
 let classes=0,artChecks=0,created=0
 const c=vm.createContext({Image:class{constructor(){this.naturalWidth=1536}},document:{createElement(){created++;return{width:0,height:0,getContext(){return{canvas:this,translate(){},scale(){},drawImage(){},save(){},restore(){},resetTransform(){}}}}}},classOf(){classes++;return 0},tones:[],clamp:(n,a,b)=>Math.max(a,Math.min(b,n))})
 vm.runInContext(src.slice(0,src.indexOf('function drawRanks')),c)
 c.u={i:1,o:1,nation:0,face:1,heading:'east'}
 vm.runInContext('hasWildsArt=()=>{artCheck();return false}',Object.assign(c,{artCheck:()=>artChecks++}))
 const initial=vm.runInContext('miniature(u,152)',c)
 classes=artChecks=0
 for(let i=0;i<100;i++)assert.equal(vm.runInContext('miniature(u,152,0,false)',c),initial)
 assert.equal(created,1);assert.equal(classes,0);assert.equal(artChecks,0)
})
test('visible battle keeps frame cap, pause still-frame invalidation and FPS display behavior',()=>{
 const h=frameHarness();h.ctx.limit.value='30';h.ctx.meter.hidden=false;h.show(true)
 for(let i=1;i<=60;i++)h.step(i*1000/60)
 assert(h.count()>=29&&h.count()<=31)
 assert(h.fpsWrites()>=1)
 const elapsed=h.ticks.reduce((s,v)=>s+v,0);assert(elapsed>.94&&elapsed<1.01)
 h.ctx.paused=true;h.step(1034);const count=h.count();h.step(1068);assert.equal(h.count(),count)
 h.ctx.loop.still=false;h.step(1102);assert.equal(h.count(),count+1)
})
test('recently drawn detailed sprite survives eviction while older detailed entry is evicted',()=>{
 const ctx=vm.createContext({Image:class{},document:{}})
 const src=read('js/legions.js');vm.runInContext(src.slice(0,src.indexOf('const marchArt')),ctx)
 vm.runInContext("for(let i=0;i<60;i++)retainMiniature(i,{width:228,height:228});atlasCache.touch(0);retainMiniature(60,{width:228,height:228})",ctx)
 assert.equal(vm.runInContext('atlasCache.has(0)',ctx),true)
 assert.equal(vm.runInContext('atlasCache.has(1)',ctx),false)
 assert.equal(vm.runInContext('atlasCache.has(60)',ctx),true)
})
