const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8')
const part=(source,a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))
function context(){
 const names=['wilds-detail','shores-detail','profile-detail'].map(name=>({name,naturalWidth:1536}))
 const calls=[],transforms=[],g=new Proxy({canvas:{},drawImage(...args){calls.push(args)},save(){},restore(){},scale(...args){transforms.push(args)}},{get:(o,k)=>o[k]||(()=>{})})
 const cx=vm.createContext({detailSheets:names,hosts:{naturalWidth:1120},marchArt:[{}, {}, {naturalWidth:1254,name:'generic-hosts'}],classOf:u=>u.role,drawWildsArt:()=>false,wildsUnitArt:()=>-1,tones:[],g})
 vm.runInContext(part(read('legions'),'function detailMattePixels(','function miniature('),cx)
 return {cx,calls,transforms,g}
}
test('native left/right detail use the same authored side cell, mirroring only direction',()=>{
 const {cx,calls,transforms}=context()
 for(let n=0;n<8;n++)for(const bow of [false,true]){
  calls.length=0;transforms.length=0;assert(cx.detailedUnit(cx.g,n,1,bow));const right=calls[0].slice(0,5)
  calls.length=0;assert(cx.detailedUnit(cx.g,n,0,bow));assert.deepEqual(calls[0].slice(0,5),right,`nation ${n}, bow ${bow}`)
  assert.deepEqual(transforms.at(-1),[-1,1]);assert.equal(right[0].name,n<4?'wilds-detail':'shores-detail')
 }
})
test('faction-specialist portrait never switches into unrelated generic host art when turning axially',()=>{
 const {cx,calls}=context()
 for(let n=0;n<8;n++)for(let i=0;i<7;i++)for(let axis=0;axis<4;axis++){
  const u={nation:n,i,skin:74+n*7+i,role:0}
  calls.length=0;assert.equal(cx.uniform(cx.g,u,axis,n),false);assert.equal(calls.length,0)
 }
})
function motionHarness(){
 const source=read('heraldry'),calls=[];let created=0
 const c=new Proxy({drawImage(...args){calls.push(args)}},{get:(o,k)=>o[k]||(()=>{})})
 const cx=vm.createContext({Math,quality:{value:'High'},c,time:2,clamp:(x,a,b)=>Math.max(a,Math.min(x,b)),document:{createElement(){created++;return {getContext:()=>c}}}})
 vm.runInContext(part(source,'// Joint coordinates','function drawFighter'),cx)
 vm.runInContext(part(read('legions'),'function bootLift','function drawRanks'),cx)
 vm.runInContext(part(source,'function drawFighter','let orderMark'),cx)
 return {cx,calls,get created(){return created}}
}
test('melee leg sprites move on an attack while stopped, forward, rear and both profiles',()=>{
 const {cx,calls}=motionHarness(),im={width:152,height:152}
 for(const heading of ['east','west','south','north']){
  let u={face:heading==='west'?-1:1,guard:true,role:0,nation:0,skin:18,hit:0,heading,range:16}
  const draw=(quiet,thrust,wind=0)=>{calls.length=0;cx.drawFighter(u,im,0,0,10,0,false,false,0,thrust,wind,0,0,{stride:0,beat:0,idle:0,swing:0,blend:0,quiet,layers:true},true);return calls.slice()}
  // First warm the cache, then count actual texture draws: torso + two feet
  // and at most one articulated sleeve; a static full-body sprite is not enough.
  draw(false,1);const hit=draw(false,1)
  assert(hit.length>=3,heading+' needs independent lower texture slices during strike')
  const wind=draw(false,0,.7);assert(wind.length>=3,heading+' needs attack preparation leg movement')
  assert.equal(draw(true,1).length,1,heading+' reduced motion keeps stable full sprite')
 }
})
test('attack foot accent is bounded, continuous at rest, and does not apply to carriages, mounts or wing rigs',()=>{
 const {cx}=motionHarness()
 for(const t of ['blade','hammer','pike','shield']){
  const at=(w,h)=>cx.attackFootAccent(t,w,h)
  assert.equal(at(0,0),0);assert(Math.abs(at(0,1))>.04);assert(at(.7,0)*at(0,1)<0);assert(Math.abs(at(0,.01))<.003)
  for(let i=0;i<=100;i++)assert(Math.abs(at(i/100,1-i/100))<=.24)
 }
 for(const t of ['carriage','bow','rider','wing','staff','unknown'])assert.equal(cx.attackFootAccent(t,1,1),0)
})
test('west art mirroring reuses the same east-side joint plan without separate unrelated limb coordinates',()=>{
 const {cx}=motionHarness()
 for(let n=0;n<8;n++)for(let role=0;role<3;role++){
  const unit={nation:n,role,skin:18+n*3+role,guard:true}
  assert.equal(cx.jointPlan({...unit,face:1}),cx.jointPlan({...unit,face:-1}),`${n}/${role}`)
 }
})

test('attack indicator is two rounded, bounded ground accents, separate from objective progress rings',()=>{
 const s=read('settlements'),ellipses=[],strokes=[],state={}
 const c=new Proxy({ellipse(...args){ellipses.push(args)},stroke(){strokes.push({width:state.lineWidth,style:state.strokeStyle,cap:state.lineCap})}},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(state[k]=v,true)})
 const cx=vm.createContext({c,Math,faction:0,enemy:3,scene:1,clamp:(x,a,b)=>Math.max(a,Math.min(x,b))})
 vm.runInContext(s.match(/const architecture=.*$/m)[0]+'\n'+part(s,'function objectiveRing','function drawSettlement'),cx)
 cx.attackIndicator({x:10,y:15,n:25,cap:50},54)
 assert(ellipses.length>=2&&ellipses.length<=4)
 for(const a of ellipses){assert(Math.abs(a[6]-a[5])<Math.PI*.65);assert(a[2]<35&&a[3]<18)}
 assert(strokes.every(a=>a.width<=2.4&&a.cap==='round'))
 assert.match(s,/if\(a\.ruin\|\|a\.rebuilding\|\|a\.mending\)objectiveRing\(a,w\)\s*else if\(siege\)attackIndicator\(a,w\)/)
})
test('settlement silhouette contours are baked once into the existing frame and fade into the ground',()=>{
 const s=read('landscape'),draws=[],ops=[],stops=[]
 const ctx=new Proxy({drawImage(...args){draws.push(args)},createLinearGradient(){return{addColorStop(...args){stops.push(args)}}}},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>{if(k==='globalCompositeOperation')ops.push(v);o[k]=v;return true}})
 const cx=vm.createContext({document:{createElement(){return {getContext:()=>ctx}}},ctx,stamp:{width:480,height:480},Math})
 vm.runInContext(part(s,'function settlementContour(','function keepFrame('),cx)
 cx.settlementContour(cx.ctx,cx.stamp)
 assert(draws.some(a=>a[0]===cx.stamp&&a[1]!==0))
 assert(ops.includes('source-in')&&ops.includes('destination-in')&&ops.includes('destination-over'))
 assert(stops.some(a=>a[0]===1&&a[1]==='transparent'))
 assert.match(s,/settlementContour\(g,stamp\)\s*\n cache\.set\(key,stamp\)/)
})

test('translucent pale matte attached to frame border is cleaned without erasing opaque armour or enclosed pale detail',()=>{
 const s=read('legions'),cx=vm.createContext({Uint8Array,Int32Array,Math})
 vm.runInContext(part(s,'function detailMattePixels(','function detailedUnit('),cx)
 const data=new Uint8ClampedArray(7*7*4),pixel=(x,y)=>4*(y*7+x),set=(x,y,v)=>data.set(v,pixel(x,y));
 for(let y=1;y<6;y++)for(let x=1;x<6;x++)set(x,y,[233,231,228,220])
 // The compact opaque actor encloses its own pale fabric and white metal.
 for(let y=2;y<5;y++)for(let x=2;x<5;x++)set(x,y,[225,226,228,249])
 set(3,3,[230,230,229,226]);set(5,3,[225,220,217,235]);set(1,3,[235,235,231,180]);
 const before=data.slice();cx.detailMattePixels(data,7,7)
 assert(data[pixel(1,3)+3]<12);assert(data[pixel(5,3)+3]<200)
 assert.equal(data[pixel(2,2)+3],249);assert.equal(data[pixel(3,3)+3],226)
 for(let k=0;k<data.length;k++)if(k%4!==3)assert.equal(data[k],before[k])
})

test('limbless or ranged portrait does not receive a melee foot split when stationary',()=>{
 const {cx,calls}=motionHarness(),im={width:152,height:152}
 for(const u of [{nation:0,skin:74,i:0,face:1,hit:0,heading:'east',range:16}, {nation:0,skin:75,i:1,face:1,hit:0,heading:'east',range:40}]){
  const draw=()=>cx.drawFighter(u,im,0,0,10,0,false,false,0,1,0,0,0,{stride:0,beat:0,idle:0,swing:0,blend:0,quiet:false,layers:true},false)
  draw();calls.length=0;draw();assert.equal(calls.length,2,'body + existing animated sleeve, not artificial boot movement')
 }
})
test('56 recruit identities select dedicated axial cells, preserving authored sides',()=>{
 const {cx,g,calls}=context()
 cx.recruitTurns=[{naturalWidth:1120},{naturalWidth:1120}]
 for(let id=0;id<56;id++)for(let axis=2;axis<=3;axis++){
  calls.length=0
  cx.portraitView(g,{skin:id+74},axis)
  assert.deepEqual(calls[0].slice(0,5),[cx.recruitTurns[axis-2],id%7*160,Math.floor(id/7)*160,160,160])
 }
})
