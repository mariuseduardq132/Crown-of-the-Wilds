const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../js/legions.js','utf8'),heraldry=fs.readFileSync(__dirname+'/../js/heraldry.js','utf8')
function setup(){const c=vm.createContext({Math,Map,WeakMap,Set,Float32Array,Uint8ClampedArray,Uint16Array,Image:class{},clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});vm.runInContext(source.slice(0,source.indexOf('function drawRanks')),c);return {c,run:s=>vm.runInContext(s,c)}}
const movement=v=>Math.hypot(v[0],v[1])
test('11 boss shapes x four facings have independent head, arms/claws, weapon or tail, and walking leg masks with planted support foot',()=>{
 const {run}=setup();for(let id=0;id<11;id++)for(let axis=0;axis<4;axis++){
  const r=run(`(()=>{const p=bossRigPlan(${id},${axis}),hit=bossRigRecipe('strike',0,1),walk=bossRigRecipe('walk',1,1);return {head:bossRigVector(p,hit,p.head[0],p.head[1]),left:bossRigVector(p,hit,p.left[0],p.left[1]),right:bossRigVector(p,hit,p.right[0],p.right[1]),weapon:p.weapon?bossRigVector(p,hit,p.weapon[0][0],p.weapon[0][1]):p.tail?bossRigVector(p,hit,p.tail[0],p.tail[1]):null,lift:bossRigVector(p,walk,p.feet[0],.96),plant:bossRigVector(p,walk,p.feet[1],.96)}})()`)
  assert(movement(r.head)>.0005,`head ${id}/${axis}`);assert(movement(r.left)>.001,`left ${id}/${axis}`);assert(movement(r.right)>.001,`right ${id}/${axis}`);if(r.weapon)assert(movement(r.weapon)>.001,`weapon ${id}/${axis}`);assert(movement(r.lift)>.005,`lift ${id}/${axis}`);assert(movement(r.plant)<.000001,`support ${id}/${axis}`)
 }
})
test('actual movement/attack/royal phases choose bounded visual poses; reduced motion, Low and frozen state stay still',()=>{
 const {run}=setup();assert.equal(run("bossPoseKey({}, {quiet:true},true,1,1,1,'High',0)"),null);assert.equal(run("bossPoseKey({}, {quiet:false},true,1,1,1,'Low',0)"),null);assert.equal(run("bossPoseKey({frozen:2}, {quiet:false},true,1,1,1,'High',0)"),null)
 for(const [kind,expr] of [['walk',"bossPoseKey({},{quiet:false,blend:1,beat:1},true,.8,0,0,'High',0)"],['wind',"bossPoseKey({royalCast:1.05},{quiet:false},false,0,0,0,'High',0)"],['strike',"bossPoseKey({royalImpact:.7},{quiet:false},false,0,0,0,'High',0)"],['hurt',"bossPoseKey({hit:.1},{quiet:false},false,0,0,0,'High',0)"]])assert.equal(run(expr)[0],kind)
 assert.equal(run("bossPoseKey({},{quiet:false,idle:0},false,0,0,0,'High',0)"),null)
})
test('continuous source warp moves actual pixels and keeps fixed texture pixels, no duplicate layer or ordinary troop change',()=>{
 const {c,run}=setup(),w=64,h=64,pad=8,d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)d.set([x*3,y*3,90,x>5&&x<59?255:0],(y*w+x)*4);c.d=d;c.w=w;c.h=h;c.pad=pad
 const a=run("bossWarpPixels(d,w,h,pad,bossWarpField(bossRigPlan(0,3),bossRigRecipe('walk',1,1)))"),b=run("bossWarpPixels(d,w,h,pad,bossWarpField(bossRigPlan(0,3),bossRigRecipe('strike',0,1)))")
 assert.notDeepEqual(a,b);const idx=(Math.floor(.96*h)+pad)*(w+2*pad)*4+(Math.floor(.61*w)+pad)*4,src=(Math.floor(.96*h)*w+Math.floor(.61*w))*4;assert.deepEqual(a.slice(idx,idx+4),d.slice(src,src+4));assert.match(heraldry,/paintNamedBossPose\(c,u,img,x,y,z,pose,walk,pace,wind,thrust\);return/);assert.doesNotThrow(()=>new vm.Script(source))
})
test('High has 16 distinct gait phases, Medium eight, and attack key poses use six substeps',()=>{
 const {run}=setup();for(const [quality,count] of [['High',16],['Medium',8]]){const keys=run(`Array.from({length:64},(_,i)=>bossPoseKey({},{quiet:false,blend:1,beat:i*Math.PI/32},true,1,0,0,'${quality}',0)[1])`);assert.equal(new Set(keys).size,count,quality)}
 const steps=run("Array.from({length:6},(_,i)=>bossPoseKey({},{quiet:false,blend:0},false,0,0,(i+1)/6,'High',0)[2])");assert.equal(new Set(steps).size,6)
})
test('Leviathan has a real independent tail mask in visible side and rear facings, not a fictional front tail',()=>{const {run}=setup();for(const axis of [0,1,2]){const r=run(`(()=>{const p=bossRigPlan(5,${axis}),q=bossRigRecipe('walk',0,1),v=bossRigVector(p,q,p.tail[0],p.tail[1]),s=bossRigVector(p,{...q,tail:0},p.tail[0],p.tail[1]);return [v,s]})()`);assert(movement([r[0][0]-r[1][0],r[0][1]-r[1][1]])>.004)}assert.equal(run('bossRigPlan(5,3).tail'),null)})
test('Glass Fang has multiple individually authored legs in all facings and its tail phase differs from its leg phase',()=>{const {run}=setup();for(let axis=0;axis<4;axis++){const r=run(`(()=>{const p=bossRigPlan(2,${axis}),a=bossRigRecipe('walk',1,1),b=bossRigRecipe('walk',9,1);return {count:p.legs.length,phases:p.legs.map(l=>[bossRigVector(p,a,l[0],l[1]),bossRigVector(p,b,l[0],l[1])])}})()`);assert(r.count>=4);assert(r.phases.filter(([a,b])=>movement([a[0]-b[0],a[1]-b[1]])>.005).length>=4)}})
test('original scorpion texture gets its own rig outside Story; mounted Desert Story cavalry does not',()=>{const {c,run}=setup();c.wildsNative=u=>u.native===true;assert.equal(run('scorpionVisual({guard:true,skin:26})?.id'),2);assert.equal(run('scorpionVisual({guard:true,skin:26,native:true})'),null);assert.equal(run('scorpionVisual({guard:true,skin:25})'),null);assert.equal(run('scorpionVisual({guard:true,skin:26,boss:true})'),null)})
test('legacy scorpion body uses the exact world-space support anchor rather than whole-sprite bob',()=>{
 const {c,run}=setup();c.wildsNative=u=>u.native===true;run(heraldry.slice(heraldry.indexOf('function footedActor'),heraldry.indexOf('function attackFootAccent')));assert.equal(run('footedActor({guard:true,skin:26})'),true);assert.equal(run('footedActor({guard:true,skin:26,native:true})'),false)
})
test('rigid boss parts have connected parent pivots and production frame uses rotation, not pixel warp',()=>{
 const {run}=setup();for(const id of [2,5])for(const axis of [0,1,2]){const r=run(`rigidBossPlan(bossRigPlan(${id},${axis}),${id},${axis}).filter(p=>p.kind==='tail')`);assert(r.length>=2,`tail segments ${id}/${axis}`);assert(r.some(p=>p.parent!=null));assert(r.every(p=>p.pivot.length===2))}
 const body=source.slice(source.indexOf('function bossAnimFrame'),source.indexOf('function paintNamedBossPose'));assert.match(body,/drawRigidBossFrame/);assert.doesNotMatch(body,/bossWarpPixels\(|bossWarpMesh\(/)
 const rigid=source.slice(source.indexOf('function drawRigidBossFrame'),source.indexOf('const bossAnimSources'));assert.match(rigid,/\.rotate\(/);assert.doesNotMatch(rigid,/\.scale\(|\.transform\(/)
})
test('multi-polygon weapon masks normalize winding so overlapping polygons union rather than cancel',()=>{
 const {run}=setup();const r=run("[rigidBossWinding([[0,0],[1,0],[1,1],[0,1]]),rigidBossWinding([[0,1],[1,1],[1,0],[0,0]])]");const area=p=>p.reduce((v,a,i)=>{const b=p[(i+1)%p.length];return v+a[0]*b[1]-b[0]*a[1]},0);assert(area(r[0])>0&&area(r[1])>0)
})
test('named gait is distance locked and visual only, preserving frozen, idle and ordinary gait',()=>{
 const {run}=setup()
 for(const title of ['Glass Fang','Leviathan','Ash Titan','Ruby Talon']){
  run('globalThis.actor={title:'+JSON.stringify(title)+',boss:true,phase:0,gait:0}; globalThis.prior=JSON.stringify(actor)')
  run('noteBossTravel(actor,bossStride(bossVisual(actor).id)*.5)')
  assert(Math.abs(run('bossBeats.get(actor)')-Math.PI)<1e-12)
  run('noteBossTravel(actor,0)')
  assert(Math.abs(run('bossBeats.get(actor)')-Math.PI)<1e-12)
  assert(run('JSON.stringify(actor)===prior'))
 }
 assert(run('bossStride(4)>bossStride(5)&&bossStride(5)>bossStride(2)&&bossStride(2)>9'))
})
test('rigid profile foot keeps world contact during support, lifts on return, mirrors without scale',()=>{
 const {run}=setup()
 for(const id of [2,4,5,9])for(const sign of [-1,1]){
  const samples=run('Array.from({length:17},(_,i)=>bossStep('+id+',i/16,0,'+sign+'))')
  for(let i=0;i<=(id===2?6:8);i++){
   assert.equal(samples[i].lift,0)
   const displacement=(samples[i].travel-samples[0].travel)*25+sign*i*run('bossStride('+id+')')/16
   assert(Math.abs(displacement)<1e-6)
  }
  assert(samples[12].lift>0)
  assert.equal(samples[16].travel,samples[0].travel)
 }
})
