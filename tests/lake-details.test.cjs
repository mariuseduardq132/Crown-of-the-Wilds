const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function harness(){
 const c=vm.createContext({Math,level:3,faction:2,region:{flow:1,pool:{x:180,h:15,w:24}},crossings:[],waterY:x=>155+.15*(x-180),lakeWidth:x=>15*Math.max(0,1-((x-180)/24)**2)**1.35,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),terrainMotion:()=>true,quality:{value:'High'},lightVisible:()=>true,seed:444})
 vm.runInContext(read('terrain-ambient').slice(read('terrain-ambient').indexOf('function lakeFishPose')),c)
 return {c,run:s=>vm.runInContext(s,c)}
}
test('occasional seeded fish leaps remain inside broad lake, not shore or bridge',()=>{
 const {c,run}=harness()
 const poses=run('Array.from({length:4000},(_,i)=>lakeFishPose(i*.025)).filter(Boolean)')
 assert(poses.length>50&&poses.length<650,'occasional, not continuous')
 assert(poses.some(p=>p.flight&&p.fy<p.y-3))
 assert(poses.some(p=>!p.flight&&p.t>1.3))
 for(const p of poses){
  for(const dx of [-7,-3.5,0,3.5,7])assert(Math.abs(p.y-c.waterY(p.x+dx))+3.9<=c.lakeWidth(p.x+dx)+4.4)
 }
 assert.deepEqual(run('lakeFishPose(10)'),run('lakeFishPose(10)'))
 assert.equal(c.seed,444)
 c.crossings=[{x:180}];assert(run('Array.from({length:4000},(_,i)=>lakeFishPose(i*.025)).every(p=>p===null)'))
 c.crossings=[];c.region.pool=null;assert.equal(run('lakeFishPose(3)'),null)
})
test('fish draw culls invisible, Low and reduced motion and caps paint operations',()=>{
 const {c,run}=harness(),calls=[],bakeCalls=[];let created=0
 const ink=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{bakeCalls.push(k);if(k==='createLinearGradient')return{addColorStop(){}}},set:(o,k,v)=>(o[k]=v,true)})
 c.document={createElement(){created++;return{getContext:()=>ink}}}
 c.c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...args)=>{calls.push(k);if(k==='ellipse'||k==='arc')assert(args.every(Number.isFinite))},set:(o,k,v)=>(o[k]=v,true)})
 const time=run('Array.from({length:2000},(_,i)=>i*.025).find(t=>{const p=lakeFishPose(t);return p?.flight&&p.f>.4&&p.f<.6})')
 assert(Number.isFinite(time))
 run('lakeFishArt('+time+')');assert(calls.includes('ellipse')&&calls.includes('drawImage')&&calls.length<75)
 const frame=run('lakeFishFrame()');assert.equal(frame.width,144);assert.equal(frame.height,72);assert.equal(created,1);assert(bakeCalls.filter(x=>x==='quadraticCurveTo').length>24)
 const painted=bakeCalls.length;run('lakeFishArt('+time+')');assert.equal(run('lakeFishFrame()'),frame);assert.equal(created,1);assert.equal(bakeCalls.length,painted)
 for(const state of ['low','reduced','hidden','dry']){
  calls.length=0;c.quality.value=state==='low'?'Low':'High';c.terrainMotion=()=>state!=='reduced';c.lightVisible=()=>state!=='hidden';c.region.flow=state==='dry'?0:1
  run('lakeFishArt('+time+')');assert.equal(calls.length,0,state)
 }
})
test('lake-specific margins and pebbles remain local, do not consume RNG and leave no geometry changes',()=>{
 const terrain=read('terrain'),a=terrain.indexOf('function lakeVisualOffset'),z=terrain.indexOf('function river(g)')
 const c=vm.createContext({Math,region:{pool:{x:180,h:15,w:24}},crossings:[],waterY:x=>155+.15*(x-180),lakeWidth:x=>15*Math.max(0,1-((x-180)/24)**2)**1.35,tributaryEase:t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},subduedBiomeAt:()=>1,seed:444})
 vm.runInContext(terrain.slice(a,z),c)
 const before=JSON.stringify(c.region),points=[],g={beginPath(){},moveTo(x,y){points.push({x,y})},lineTo(x,y){points.push({x,y})},closePath(){}}
 c.g=g;vm.runInContext('lakeMarginBand(g,region.pool,1,(f,s)=>-f*.22,(f,s)=>-f*(.65+2.6*s))',c)
 assert(points.length>20)
 assert(points.every(p=>Math.abs(p.x-180)<=24.01&&p.y<=vm.runInContext('lakeVisualEdge('+p.x+',1)',c)+1e-8))
 const accents=vm.runInContext('lakeBankAccents(region.pool,()=>true)',c)
 assert(accents.length>6&&accents.length<=36)
 for(const p of accents)assert(Math.abs(p.y-c.waterY(p.x))>c.lakeWidth(p.x)+5)
 assert.equal(JSON.stringify(c.region),before);assert.equal(c.seed,444)
 assert.equal(vm.runInContext('lakeBankAccents(region.pool,()=>false).length',c),0)
})

test('organic lake paint stays within original wet collision envelope and tapers into the unchanged channel',()=>{
 const src=read('terrain'),c=vm.createContext({Math,waterY:x=>166+.08*x,lakeWidth:x=>15*Math.max(0,1-((x-180)/24)**2)**1.35,tributaryEase:t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}})
 vm.runInContext(src.slice(src.indexOf('function lakeVisualOffset'),src.indexOf('// Conservative whole-silhouette')),c)
 const samples=vm.runInContext('Array.from({length:641},(_,x)=>({x,l:lakeVisualOffset(x,-1),r:lakeVisualOffset(x,1),edge:lakeVisualEdge(x,1)}))',c)
 assert(samples.some(v=>Math.abs(v.l-v.r)>.45))
 for(const v of samples){assert(Math.abs(v.l)<.941&&Math.abs(v.r)<.941);assert(v.edge<c.waterY(v.x)+c.lakeWidth(v.x)+6.4);if(c.lakeWidth(v.x)===0)assert(v.l===0&&v.r===0)}
})
test('littoral plants and submerged stones are seeded, sparse, biome-aware and complete footprints stay in the lake',()=>{
 const src=read('terrain'),a=src.indexOf('function lakeVisualOffset'),z=src.indexOf('function river(g)'),c=vm.createContext({Math,region:{pool:{x:180,h:15,w:24}},crossings:[],waterY:x=>155+.15*(x-180),lakeWidth:x=>15*Math.max(0,1-((x-180)/24)**2)**1.35,tributaryEase:t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},subduedBiomeAt:()=>0,seed:444})
 vm.runInContext(src.slice(a,z),c)
 const plan=vm.runInContext('lakeLittoralPlan(region.pool,()=>true)',c)
 assert(plan.length>3&&plan.length<=13&&plan.some(p=>p.lily))
 assert(plan.filter(p=>p.lily).length<=4)
 assert.deepEqual(plan,vm.runInContext('lakeLittoralPlan(region.pool,()=>true)',c))
 for(const p of plan){const side=Math.sign(p.y-c.waterY(p.x));for(const dx of [-p.r,0,p.r])assert(side*(vm.runInContext('lakeVisualEdge('+(p.x+dx)+','+side+')',c)-p.y)>=p.r*.70+.25)}
 c.subduedBiomeAt=()=>1;assert(vm.runInContext('lakeLittoralPlan(region.pool,()=>true)',c).every(p=>!p.lily));c.crossings=[{x:180}];assert.equal(vm.runInContext('lakeLittoralPlan(region.pool,()=>true)',c).length,0);assert.equal(c.seed,444)
})

test('slow local lake ripples are bounded, deterministic, respect motion and cull hidden or dry basins',()=>{
 const {c,run}=harness(),calls=[]
 c.c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...v)=>{calls.push([k,...v])},set:(o,k,v)=>(o[k]=v,true)})
 const one=run('lakeSurfaceRipplePose(10,1)'),two=run('lakeSurfaceRipplePose(11,1)')
 assert(one&&two&&Math.abs(one.x-two.x)<1)
 assert.deepEqual(one,run('lakeSurfaceRipplePose(10,1)'))
 run('lakeSurfaceRipples(10)');assert(calls.length>0&&calls.length<50)
 for(const state of ['reduced','hidden','dry']){calls.length=0;c.terrainMotion=()=>state!=='reduced';c.lightVisible=()=>state!=='hidden';c.region.flow=state==='dry'?0:1;run('lakeSurfaceRipples(10)');assert.equal(calls.length,0,state)}
 assert.equal(c.seed,444)
})
