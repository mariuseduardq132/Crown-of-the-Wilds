const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function harness(){const s=vm.createContext({Math,seed:91,Image:class{},quality:{value:'High'},pilotMotion:()=>true,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))})
 vm.runInContext(read('landscape')+'\n'+read('plots'),s)
 return q=>vm.runInContext(q,s)
}
test('one visual cart travels empty toward the portal, hides, then returns loaded on the same rails',()=>{
 const run=harness(),samples=run('Array.from({length:80},(_,i)=>mineCartState(i*.1,0))')
 const inbound=samples.filter(v=>v.visible&&!v.loaded),outbound=samples.filter(v=>v.visible&&v.loaded)
 assert(inbound.length>10&&outbound.length>10)
 assert(inbound.at(-1).progress>inbound[0].progress)
 assert(outbound.at(-1).progress<outbound[0].progress)
 assert(samples.some(v=>!v.visible));assert(samples.every(v=>v.progress>=0&&v.progress<=1))
 assert.deepEqual(run('mineCartState(2,0)'),run('mineCartState(10,0)'))
})
test('every realm has an independently registered baked cart silhouette and rail center; animation changes no RNG',()=>{
 const run=harness(),v=run('mineCartCuts')
 assert.equal(v.length,8);assert(v.every(a=>a.length===4&&a[0]+a[2]<256&&a[1]+a[3]<245))
 assert.equal(run('seed'),91)
})
test('farm projection keeps crop roots inside the old field footprint; deterministic wind affects tips only',()=>{
 const run=harness(),a=run('farmCropLayout(3)'),b=run('farmCropLayout(3)')
 assert.deepEqual(a,b);assert(a.length>80&&a.length<200)
 assert(a.every(p=>p.u>=0&&p.u<=22&&p.v>=0&&p.v<=20))
 const s=run('farmCropTip(100,90,1,0)'),t=run('farmCropTip(100,90,1,2)')
 assert.notDeepEqual(s,t);assert.equal(run('seed'),91)
})

test('cart animation uses original static art on Low, reduced motion, construction, or offscreen',()=>{
 const run=harness()
 assert.equal(run('mineMotionAllowed(true,"High",1,true)'),true)
 assert.equal(run('mineMotionAllowed(true,"Medium",1,true)'),true)
 for(const args of ['true,"Low",1,true','false,"High",1,true','true,"High",.6,true','true,"High",1,false'])
  assert.equal(run('mineMotionAllowed('+args+')'),false)
})

test('mine footing details stay in the already reserved parcel and leave the foreground rails clear',()=>{
 const run=harness()
 for(let i=0;i<4;i++){
  const a=run('mineFootingStones('+i+')')
  assert(a.length>=6&&a.length<=14)
  assert(a.every(p=>p.x-p.w>=-14&&p.x+p.w<=14&&p.y-p.h>=-8&&p.y+p.h<=6))
  assert(a.every(p=>p.x>1||p.y<-1))
 }
 assert.equal(run('seed'),91)
})
test('farm edge details remain outside crop rows yet within the existing farm footprint',()=>{
 const run=harness(),a=run('farmEdgeStones(3)')
 assert(a.length>=6&&a.length<=14)
 assert(a.every(p=>Math.hypot(p.x,p.y)+p.w<29))
 assert.deepEqual(a,run('farmEdgeStones(3)'))
 assert.equal(run('seed'),91)
})
