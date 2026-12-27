const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function part(n,start,end){let t=read(n);return t.slice(t.indexOf(start),end?t.indexOf(end):undefined)}
const src=`
let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,seed=12,state,stock,time=0,dirty=false,team=[],badges=[],run=false,marchRate=.58
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const capacity=()=>1400,pulse=()=>{},alertGame=()=>{},fog={checked:false}
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+read('guardian')+`
const results=[]
for(faction=0;faction<8;faction++){
 `+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`
 for(level of guardianLevels){
  enemy=route[level+1];sideMission=-1;plan();makeGrid();layoutPlots()
  state={origin:campaignBases()[0],peace:0};stock=[100,0];time=0;team=[];resetArmy()
  spawnGuardian();const g=state.guardian
  if(!g)throw Error('Missing guardian')
  const a=nodes[state.origin];a.o=1
  const list=Array.from({length:9},()=>spawn(a,3))
  organise(list);for(const u of list)enter(u,a)
  marchUnits(list,g.approach)
  for(let j=0;j<2400&&!g.claimed&&team.some(u=>u.hp>0);j++){
   field=team.filter(u=>!sheltered(u)&&u.hp>0)
   for(const u of field){u.safeX=u.x;u.safeY=u.y;u.cd-=.05}
   time+=.05;regroup();updateRanks(.05)
   for(const u of field)soldierStep(u,.05)
   separate(.05);guardianTick()
   team=team.filter(u=>u.hp>0)
   for(const u of field)if(blocked[indexAt(u)]||inStream(u.x,u.y))throw Error('Water '+[faction,level,u.x,u.y])
  }
  const survivors=team.length,claimed=g.claimed,health=g.hp,timeSpent=time
  if(claimed){
   marchUnits(team,a)
   for(let j=0;j<2400;j++){
    field=team.filter(u=>!sheltered(u));if(!field.length)break
    for(const u of field){u.safeX=u.x;u.safeY=u.y}
    time+=.05;regroup();updateRanks(.05)
    for(const u of field)if(dist(u,u.dest)<21)enter(u,u.dest);else soldierStep(u,.05)
    separate(.05)
   }
  }
  results.push({faction,level,claimed,health,timeSpent:Math.round(timeSpent),survivors,returned:team.filter(u=>sheltered(u)).length})
 }
}
return results
`
test('all 24 guardian routes allow a real squad to reach, claim and return to its gate',()=>{
 const r=new Function(src)();assert.equal(r.length,24)
 const failed=r.filter(x=>!x.claimed||x.returned!==x.survivors)
 assert.deepEqual(failed,[]);console.log('Guardian squad journeys:',r.length,'max seconds to claim',Math.max(...r.map(x=>x.timeSpent)))
})

const wolfSrc=`
let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,seed=12,state,stock,time=0,dirty=false,team=[],badges=[],run=false,marchRate=.58
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const capacity=()=>1400,pulse=()=>{},alertGame=()=>{},fog={checked:false}
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+read('guardian')+`
const results=[]
for(faction=0;faction<8;faction++){
 `+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`
 for(level of [6,10,16,18]){
  if(!wolfLevel(faction,level))continue
  enemy=route[level+1];sideMission=-1;plan();makeGrid();layoutPlots()
  state={origin:campaignBases()[0],peace:0};stock=[100,0];time=0;team=[];resetArmy()
  spawnGuardian();const g=state.wolves
  if(!g)throw Error('Missing wolf pack')
  const a=nodes[state.origin];a.o=1
  const list=Array.from({length:9},()=>spawn(a,3))
  organise(list);for(const u of list)enter(u,a)
  marchUnits(list,g.approach)
  for(let j=0;j<2400&&!g.claimed&&team.some(u=>u.hp>0);j++){
   field=team.filter(u=>!sheltered(u)&&u.hp>0)
   for(const u of field){u.safeX=u.x;u.safeY=u.y;u.cd-=.05}
   time+=.05;regroup();updateRanks(.05)
   for(const u of field)soldierStep(u,.05)
   separate(.05);guardianTick()
   team=team.filter(u=>u.hp>0)
   for(const u of field)if(blocked[indexAt(u)]||inStream(u.x,u.y))throw Error('Water '+[faction,level,u.x,u.y])
  }
  const survivors=team.length,claimed=g.claimed,health=g.hp,timeSpent=time
  if(claimed){
   marchUnits(team,a)
   for(let j=0;j<2400;j++){
    field=team.filter(u=>!sheltered(u));if(!field.length)break
    for(const u of field){u.safeX=u.x;u.safeY=u.y}
    time+=.05;regroup();updateRanks(.05)
    for(const u of field)if(dist(u,u.dest)<21)enter(u,u.dest);else soldierStep(u,.05)
    separate(.05)
   }
  }
  if(claimed&&stock[1]!==42)throw Error('Wrong reward')
  results.push({faction,level,claimed,health,timeSpent:Math.round(timeSpent),survivors,returned:team.filter(u=>sheltered(u)).length})
 }
}
return results
`
test('all 26 wolf packs allow a real squad to reach, claim and return to its gate',()=>{
 const r=new Function(wolfSrc)();assert.equal(r.length,26)
 const failed=r.filter(x=>!x.claimed||x.returned!==x.survivors)
 assert.deepEqual(failed,[]);console.log('Wolf squad journeys:',r.length,'max seconds to claim',Math.max(...r.map(x=>x.timeSpent)))
})
