const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function part(n,start,end){const t=read(n);return t.slice(t.indexOf(start),end?t.indexOf(end):undefined)}
const exists=fs.existsSync(path.join(__dirname,'../js/guardian.js'))
const source=`let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,view,state,stock,time=0,dirty=false,seed=12
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const capacity=()=>1400,pulse=()=>{},alertGame=()=>{},fog={checked:false},sounds=[],effectSpecs={guardian:true},cue=s=>sounds.push(s)
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+(exists?read('guardian'):'')+`
function setup(f,j,optional=-1){
 faction=f
 `+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`
 level=j;sideMission=optional;enemy=route[level+1];session='Story'
 plan();makeGrid();layoutPlots();state={peace:0,origin:campaignBases()[0]};stock=[100,0];field=[];time=0
}
function sweep(){
 const report={placed:0,levels:new Set(),failed:[]}
 for(let f=0;f<8;f++)for(let j=0;j<24;j++){
  setup(f,j);const geometry=JSON.stringify([nodes,links,lanes]),seedBefore=seed
  spawnGuardian();const g=state.guardian
  if(g){
   report.placed++;report.levels.add(j)
   if(!guardianPlacementSafe(g)||!validGuardian(g)||geometry!==JSON.stringify([nodes,links,lanes])||seed!==seedBefore)report.failed.push([f,j,'geometry'])
   const line=astar(nodes[campaignBases()[0]],g.approach)
   if(!line.length||dist(line.at(-1),g.approach)>.001||!line.every(p=>!blocked[indexAt(p)]))report.failed.push([f,j,'route'])
   const target=movementTarget({x:g.x,y:g.y-10},null)
   if(!target||!guardianDestination(target))report.failed.push([f,j,'click'])
   const encoded=JSON.stringify(g);delete state.guardian;spawnGuardian()
   if(encoded!==JSON.stringify(state.guardian))report.failed.push([f,j,'determinism'])
  }
 }
 return report
}
function combat(){
 setup(0,4)
 let g
 for(let f=0;f<8&&!g;f++){setup(f,4);spawnGuardian();g=state.guardian}
 if(!g)throw Error('Missing optional encounter')
 const unit={x:g.approach.x,y:g.approach.y,o:1,inside:-1,hp:25,range:20,atk:6,cd:0,phase:0}
 const enemy={...unit,o:2,dest:g.approach},passer={...unit,dest:{x:1,y:1}}
 field=[enemy,passer];guardianTick(.05)
 const passive=[g.hp,stock[0],passer.hp,enemy.hp]
 const silent=sounds.length
 const hero={...unit,dest:{...g.approach},atk:60}
 field=[hero,enemy];guardianTick(.05)
 const windup=[g.slamAt,hero.hp];time=.59;guardianTick(.05);const active=[g.hp,hero.hp,enemy.hp,hero.cd];guardianTick(.05);const afterImpact=hero.hp
 for(let i=0;i<5;i++){time+=1;hero.cd=0;guardianTick(.05)}
 const reward=[g.claimed,g.hp,stock[0],hero.hp]
 const old=stock[0];hero.cd=0;guardianTick(.05)
 return {passive,active,windup,afterImpact,reward,after:stock[0],old,valid:validGuardian(JSON.parse(JSON.stringify(g))),silent,sounds:[...sounds]}
}

function wolves(){
 const packs=[],mixed=[]
 for(let f=0;f<8;f++)for(let j of [6,10,16,18]){
  setup(f,j);const geometry=JSON.stringify([nodes,links,lanes]);spawnGuardian()
  const g=state.wolves
  if(!wolfLevel(f,j)){if(g)throw Error('unexpected pack');continue}
  if(!g||!validWolves(g)||!guardianPlacementSafe(g))throw Error('missing/invalid pack '+f+','+j)
  if(geometry!==JSON.stringify([nodes,links,lanes]))throw Error('changed map')
  if(g.pack.some(w=>guardianSegmentDistance(w,g.anchor,g.chest)>4.01||!guardianDry(w)))throw Error('invalid wolf formation')
  const target=movementTarget(g.chest,null)
  if(!target||guardianForDestination(target)!==g)throw Error('wrong hit')
  const line=astar(nodes[campaignBases()[0]],g.approach)
  if(!line.length||dist(line.at(-1),g.approach)>.001||!line.every(p=>!blocked[indexAt(p)]))throw Error('route')
  if(state.guardian)mixed.push([f,j])
  if(validWolves({...g,pack:g.pack.slice(0,7)}))throw Error('accepted broken save')
  if(!validWolves(JSON.parse(JSON.stringify(g))))throw Error('save round trip')
  const u={x:g.approach.x,y:g.approach.y,o:1,inside:-1,hp:500,range:20,atk:40,cd:0,phase:0,dest:g.approach}
  field=[u]
  for(let i=0;i<8;i++){time+=1;u.cd=0;guardianTick(.05)}
  if(!g.claimed||stock[1]!==42||stock[0]!==100||state.guardian?.claimed)throw Error('reward')
  guardianTick();if(stock[1]!==42)throw Error('repeat reward')
  packs.push([f,j])
 }
 return {packs,mixed}
}
function pursuit(){
 const results=[]
 for(let f=0;f<8;f++)for(let j of guardianLevels){
  setup(f,j);spawnGuardian();const g=state.guardian,home={...g.home},d=dist(g,g.approach),dir={x:(g.approach.x-g.x)/d,y:(g.approach.y-g.y)/d}
  const u={x:home.x+dir.x*32,y:home.y+dir.y*32,o:1,hp:500,inside:-1,range:43,atk:1,cd:1,dest:{...g.approach}}
  const passer={...u,dest:null};field=[u,passer];guardianTick(.05)
  if(dist(g,home)>.001||g.hp!==190)throw Error('proactive guardian')
  u.cd=0;guardianTick(.05);for(let i=0;i<60;i++){time+=.05;u.cd=1;guardianTick(.05)}
  const moved=dist(g,home),hp=g.hp,saved=JSON.parse(JSON.stringify(g));if(moved<6||!validGuardian(saved)||!guardianPlacementSafe(saved)||!g.provoked||passer.hp!==500)throw Error('chase '+[f,j,moved])
  state.guardian=saved;u.hp=0;for(let i=0;i<160;i++){time+=.05;guardianTick(.05)}
  if(dist(saved,home)>.001||saved.provoked||saved.hp!==hp||passer.hp!==500)throw Error('return '+[f,j])
  if(validGuardian({...saved,x:home.x+100}))throw Error('invalid leash accepted')
  results.push([f,j,moved])
 }
 return results
}
return {sweep,combat,wolves,pursuit}
`
test('optional neutral guardians are deterministic, route separately, preserve every real campaign map',()=>{
 assert.ok(exists,'Guardian feature absent')
 const {sweep}=new Function(source)()
 const r=sweep();console.log({placed:r.placed,levels:[...r.levels],failed:r.failed})
 assert.ok(r.placed>=8&&r.placed<=24)
 assert.deepEqual([...r.levels].sort((a,b)=>a-b),[4,8,16])
 assert.deepEqual(r.failed,[])
})
test('only explicit player orders trigger a tough guardian, then reward is granted exactly once',()=>{
 assert.ok(exists,'Guardian feature absent')
 const {combat}=new Function(source)();const r=combat()
 assert.deepEqual(r.passive,[190,100,25,25])
 assert.ok(r.active[0]<190&&r.active[1]<25&&r.active[2]===25&&r.active[3]>0)
 assert.deepEqual(r.windup,[.58,25]);assert.equal(r.afterImpact,r.active[1]);assert.deepEqual(r.reward.slice(0,3),[true,0,320])
 assert.equal(r.after,r.old);assert.equal(r.valid,true)
 assert.equal(r.silent,0);assert.deepEqual(r.sounds,['guardian'],'one strike cue at the actual damage event')
})

test('26 compact wolf encounters preserve real layouts and claims, two mixed independent camps',()=>{
 const r=new Function(source)().wolves();assert.equal(r.packs.length,26);assert.equal(r.mixed.length,2)
})

test("attacked golems pursue and walk exactly home across all 24 maps, including serialized mid-pursuit",()=>{const r=new Function(source)().pursuit();assert.equal(r.length,24);assert(r.every(x=>x[2]>6))})
