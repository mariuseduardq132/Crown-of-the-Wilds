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
 const active=[g.hp,hero.hp,enemy.hp,hero.cd]
 for(let i=0;i<5;i++){time+=1;hero.cd=0;guardianTick(.05)}
 const reward=[g.claimed,g.hp,stock[0],hero.hp]
 const old=stock[0];hero.cd=0;guardianTick(.05)
 return {passive,active,reward,after:stock[0],old,valid:validGuardian(JSON.parse(JSON.stringify(g))),silent,sounds:[...sounds]}
}
return {sweep,combat}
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
 assert.deepEqual(r.passive,[150,100,25,25])
 assert.ok(r.active[0]<150&&r.active[1]<25&&r.active[2]===25&&r.active[3]>0)
 assert.deepEqual(r.reward.slice(0,3),[true,0,320])
 assert.equal(r.after,r.old);assert.equal(r.valid,true)
 assert.equal(r.silent,0);assert.deepEqual(r.sounds,['guardian'],'one strike cue at the actual damage event')
})
