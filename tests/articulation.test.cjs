const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../js/heraldry.js'),'utf8')
function harness(){
 const h=vm.createContext({Math})
 vm.runInContext(src.slice(src.indexOf('// Joint coordinates'),src.indexOf('function drawFighter')),h)
 return h
}
test('side poses bind to existing art across all nations without touching the unit',()=>{
 const h=harness()
 for(let n=0;n<8;n++)for(const face of [-1,1])for(let r=0;r<4;r++){
  const u=Object.freeze({guard:true,nation:n,face,role:r,skin:r===3?140+n:18+3*n+r,engine:r===3})
  const rig=h.jointPlan(u)
  assert(rig&&rig.arm.length>=8)
  if(u.engine)assert.equal(rig.wheels.length,8)
  else assert(rig.split>0&&rig.split<150&&rig.hip>=90)
 }
 assert.equal(h.jointPlan({i:4,skin:70}),null)
})
test('wind, release and recovery differ for separate role families and stop on rest',()=>{
 const h=harness(),poses=new Set()
 for(const type of ['blade','bow','staff','shield','rider','carriage','hammer','pike','wing']){
  const sample=(wind,hit)=>h.jointAngle(type,0,wind,hit,0)
  assert.equal(Math.abs(sample(0,0)),0)
  assert(sample(1,0)*sample(0,1)<0)
  assert(sample(0,.18)*sample(0,1)<0)
  poses.add(sample(0,1))
 }
 assert.equal(poses.size,9)
})
test('all specialist, support, dynasty and legacy families have a side rig',()=>{
 const h=harness()
 for(let n=0;n<8;n++)for(let i=0;i<7;i++)
  assert(h.jointPlan({nation:n,skin:74+n*7+i,i}))
 for(const skin of [79,86,89,96])assert(h.jointPlan({guard:true,role:4,skin}))
 for(let skin=13;skin<=17;skin++)for(let role=0;role<3;role++)
  assert(h.jointPlan({guard:true,role,skin}))
 for(let i=0;i<13;i++)assert(h.jointPlan({i,boss:true}))
})
test('renderer reuses layers, bypasses them on Low, quiet and crowded views and caps memory',()=>{
 const h=harness(),calls=[]
 let created=0
 const canvas=new Proxy({drawImage(...args){calls.push(args)}},{get:(o,k)=>o[k]||(()=>{})})
 Object.assign(h,{quality:{value:'High'},c:canvas,time:2,clamp:(x,a,b)=>Math.max(a,Math.min(x,b)),
  document:{createElement(){created++;return {getContext:()=>canvas}}}})
 const legion=fs.readFileSync(require.resolve('../js/legions.js'),'utf8')
 vm.runInContext(legion.slice(legion.indexOf('function bootLift'),legion.indexOf('function drawRanks')),h)
 vm.runInContext(src.slice(src.indexOf('function drawFighter'),src.indexOf('let orderMark')),h)
 const u=Object.freeze({face:1,guard:true,role:2,nation:0,skin:20,hit:0,heading:'east'})
 const image={width:152,height:152}
 function draw(quiet,layers,img=image){
  const pose={stride:.5,beat:.5,idle:0,swing:.5,blend:1,quiet,layers}
  calls.length=0
  h.drawFighter(u,img,0,0,10,0,!quiet,false,.5,0,0,1,0,pose,true)
  return calls.length
 }
 assert.equal(draw(true,true),1)
 assert.equal(draw(false,false),1)
 h.quality.value='Low';assert.equal(draw(false,true),1)
 assert.equal(created,0)
 h.quality.value='Medium';draw(false,true)
 assert.equal(draw(false,true),5) // rigid moving leg has separate hip + knee blits
 assert.equal(created,1)
 for(let i=0;i<130;i++)draw(false,true,{width:228,height:228})
 assert(vm.runInContext('jointSheets.size<=96&&jointBytes<=12*1024*1024',h))
})

test('original atlas alpha contact excludes transparent padding and isolated exterior equipment',()=>{
 const h=vm.createContext({Math});const legion=fs.readFileSync(require.resolve('../js/legions.js'),'utf8')
 vm.runInContext(legion.slice(legion.indexOf('function spriteGroundAnchor'),legion.indexOf('function readableMiniature')),h)
 h.rgba=new Uint8ClampedArray(20*20*4)
 for(let y=11;y<=16;y++)for(let x=7;x<12;x++)h.rgba[(y*20+x)*4+3]=255
 h.rgba[(19*20+1)*4+3]=255
 assert.equal(vm.runInContext('spriteGroundAnchor(rgba,20,20)',h),17/20)
})
test('High uses richer ordinary troop head and joint layers at overview within larger but bounded budgets',()=>{
 const fs=require('node:fs'),vm=require('node:vm');const s=fs.readFileSync(__dirname+'/../js/legions.js','utf8'),start=s.indexOf('function troopMotionBudget'),end=s.indexOf('function drawRanks',start);assert(start>=0&&end>start);const c=vm.createContext({});vm.runInContext(s.slice(start,end),c);
 const at=(quality,count,zoom,mobile)=>vm.runInContext(`troopMotionBudget('${quality}',${count},${zoom},${mobile})`,c)
 assert.equal(at('High',60,1,false).head,true);assert.equal(at('High',36,1,true).head,true);assert.equal(at('High',150,1,false).layers,true);assert.equal(at('High',250,1,false).layers,false);assert.equal(at('Medium',60,1,false).head,false);assert.equal(at('Low',10,1,false).layers,false)
})
test('ordinary boot gait hinges at hip and knee with unchanged segment scale, planted support has no rotation',()=>{
 const h=harness(),calls=[];h.c={save(){},restore(){},translate(...v){calls.push(['translate',...v])},rotate(v){calls.push(['rotate',v])},drawImage(...v){calls.push(['draw',...v])},transform(...v){calls.push(['transform',...v])}};h.sheet={};vm.runInContext('jointBoot(sheet,1,0,75,105,.25,.3)',h);assert(calls.filter(v=>v[0]==='rotate').length>=2);assert(!calls.some(v=>v[0]==='transform'));calls.length=0;vm.runInContext('jointBoot(sheet,1,0,75,105,0,0)',h);assert(!calls.some(v=>v[0]==='rotate'&&v[1]!==0))
})
