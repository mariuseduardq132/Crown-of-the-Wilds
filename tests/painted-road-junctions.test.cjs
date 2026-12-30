const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function part(n,start,end){let t=read(n);return t.slice(t.indexOf(start),end?t.indexOf(end):undefined)}
const src=`
let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+`
let team,time,run,badges,marchRate=.58
function setup(f,j,optional=-1,legacy=false){
 sideMission=optional;legacyRoads=oldLayout=legacyAtlas=oldBorders=legacy;legacyFull=legacy
 faction=f;level=j;enemy=rivalryAt(sideMission,faction)?.foe??(optional>=0&&sideRealms[optional]!==faction?sideRealms[optional]:campaignEnemy(j,f));route=[faction,...Array.from({length:24},(_,n)=>campaignEnemy(n,faction))]
 plan();makeGrid();layoutPlots()
}
function oldSitePath(a,b){
 const lane=roadRoute(a,b),route=[],junctions=new Map()
 for(const p of lane){if(p.junction!=null){if(junctions.has(p)){route.length=junctions.get(p);continue}junctions.set(p,route.length+1)}route.push(p)}
 return route
}
const length=(a,p)=>makeTrack(a,p).at(-1).s
function audit(){
 let pairs=0,improved=0,totalBefore=0,totalAfter=0,bad=[],p95Before=[],p95After=[]
 for(let f=0;f<8;f++)for(let j=0;j<24;j++){
  setup(f,j)
  const snapshot=JSON.stringify([nodes.map(({x,y,castle,tower})=>[x,y,castle,tower]),lanes.map(l=>l.map(({x,y})=>[x,y])),crossings,lots.map(({x,y})=>[x,y])])
  for(let i=0;i<nodes.length;i++)for(let k=i+1;k<nodes.length;k++){
   const a=nodes[i],b=nodes[k],old=oldSitePath(a,b),route=astar(a,b),before=length(a,old),after=length(a,route)
   pairs++;totalBefore+=before;totalAfter+=after;p95Before.push(before/dist(a,b));p95After.push(after/dist(a,b))
   if(after>before+.001)bad.push([f,j,i,k,'longer'])
   if(before-after>.01){
    improved++
    if(links.some(l=>l.includes(i)&&l.includes(k)))bad.push([f,j,i,k,'direct route changed'])
    if(route.some((q,n)=>blocked[indexAt(q)]||inStream(q.x,q.y)||!straight(n?route[n-1]:a,q)||!pavedLine(n?route[n-1]:a,q)))bad.push([f,j,i,k,'unpainted or blocked'])
   }
  }
  if(snapshot!==JSON.stringify([nodes.map(({x,y,castle,tower})=>[x,y,castle,tower]),lanes.map(l=>l.map(({x,y})=>[x,y])),crossings,lots.map(({x,y})=>[x,y])]))bad.push([f,j,'layout changed'])
 }
 const p95=x=>x.sort((a,b)=>a-b)[Math.floor(x.length*.95)]
 return {pairs,improved,totalBefore,totalAfter,p95Before:p95(p95Before),p95After:p95(p95After),bad}
}
function example(f,i,j){
 setup(f,4);const a=nodes[i],b=nodes[j],old=oldSitePath(a,b),next=astar(a,b),before=length(a,old),after=length(a,next)
 return {before,after,old:old.map(({x,y})=>[x,y]),next:next.map(({x,y})=>[x,y]),lanes:lanes.map(l=>l.map(({x,y})=>[x,y])),nodes:nodes.map(({x,y,castle,tower})=>({x,y,castle,tower})),river:Array.from({length:641},(_,x)=>[x,waterY(x)]),crossings:crossings.map(({x,y})=>[x,y])}
}
function journey(f,i,j){
 setup(f,4);const a=nodes[i],b=nodes[j];a.o=b.o=1;team=[];resetArmy();time=0
 for(let n=0;n<12;n++)enter(spawn(a,1),a)
 const company=team.slice();send(a,b)
 for(let n=0;n<3200;n++){
  field=team.filter(u=>!sheltered(u));if(!field.length)break
  for(const u of field){u.safeX=u.x;u.safeY=u.y}
  time+=.05;updateRanks(.05)
  for(const u of field)if(dist(u,u.dest)<21)enter(u,u.dest);else soldierStep(u,.05)
  separate(.05)
  if(field.some(u=>blocked[indexAt(u)]||inStream(u.x,u.y)))return {error:'stream',time}
 }
 return {time,arrived:company.filter(u=>nodes[u.inside]===b).length}
}
function optionalAndLegacy(){
 let optional=0,legacy=0,bad=[]
 for(let f=0;f<4;f++)for(let side=0;side<4;side++){
  setup(f,sideLevels[side],side);optional++
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
   const a=nodes[i],b=nodes[j],route=astar(a,b),old=oldSitePath(a,b)
   if(route.some((q,n)=>blocked[indexAt(q)]||inStream(q.x,q.y)||!straight(n?route[n-1]:a,q))||length(a,route)>length(a,old)+.001)bad.push([f,side,i,j,'optional'])
  }
 }
 for(let f=0;f<8;f++)for(let j=0;j<24;j++){
  setup(f,j,-1,true);legacy++
  for(let i=0;i<nodes.length;i++)for(let k=i+1;k<nodes.length;k++){
   const a=nodes[i],b=nodes[k],old=oldSitePath(a,b)
   if(shorterPaintedRoute(a,b,old)!==old)bad.push([f,j,i,k,'legacy'])
  }
 }
 return {optional,legacy,bad}
}
function explicitExample(){
 setup(2,4)
 const snap=p=>movementTarget(p,null)
 const a=snap({x:361.4381,y:206.5476}),b=snap({x:385.43,y:214.01})
 if(!a||!b)throw Error('Missing road click fixture')
 const forward=astar(a,b),reverse=astar(b,a)
 return {a,b,forward:length(a,forward),reverse:length(b,reverse),safe:[...forward,...reverse].every(p=>!blocked[indexAt(p)]&&!inStream(p.x,p.y))}
}
function explicitAudit(){
 let pairs=0,improved=0,layouts=0,bad=[]
 for(let f=0;f<8;f++)for(let j=0;j<24;j++){
  setup(f,j);const g=paintedRoadJunctions();if(!g.joins)continue;layouts++
  const snapshot=JSON.stringify([nodes,links,lanes,crossings])
  const points=lanes.flatMap(l=>l.filter((p,i)=>i>=l.start&&i<=l.end&&i%8===0&&onRoadAt(p.x,p.y)&&!blocked[indexAt(p)]&&!inStream(p.x,p.y))).filter((p,i,a)=>a.indexOf(p)===i)
  const stops=points.filter((p,i)=>i%Math.max(1,Math.floor(points.length/18))===0).map(p=>({...p,roadStop:true}))
  const destinations=[...stops,...nodes]
  for(const a of stops)for(const b of destinations){
   if(a===b||dist(a,b)<4)continue
   const old=oldSitePath(a,b),next=astar(a,b);if(!old?.length||!next.length)continue
   const before=length(a,old),after=length(a,next);pairs++
   if(after>before+.001)bad.push([f,j,'longer',before,after])
   if(before-after>.01){improved++
    if(next.some((q,i)=>!exactPavedLine(i?next[i-1]:a,q)||!straight(i?next[i-1]:a,q)||blocked[indexAt(q)]||inStream(q.x,q.y)))bad.push([f,j,'unsafe'])
   }
  }
  if(g.fieldRoutes.size>8)bad.push([f,j,'cache'])
  if(snapshot!==JSON.stringify([nodes,links,lanes,crossings]))bad.push([f,j,'geometry'])
 }
 return {pairs,improved,layouts,bad}
}
function thinGap(){
 setup(2,4)
 const a={x:383.6852,y:210.2746},b={x:361.4381,y:206.5476}
 return {old:pavedLine(a,b),exact:exactPavedLine(a,b)}
}
function gateJourney(){
 setup(4,4);let choice=null
 for(const a of nodes.filter(n=>n.castle))for(const p of lanes.flatMap(l=>l.filter((q,i)=>i>=l.start&&i<=l.end&&i%5===0))){
  if(!onRoadAt(p.x,p.y)||blocked[indexAt(p)]||inStream(p.x,p.y))continue
  const b={x:p.x,y:p.y,roadStop:true},before=length(a,oldSitePath(a,b)),after=length(a,astar(a,b))
  if(before-after>(choice?.before-choice?.after||0))choice={a,b,before,after}
 }
 if(!choice)throw Error('Missing actual castle gate fixture')
 const {a,b,before,after}=choice;a.o=1;team=[];resetArmy();time=0
 const list=Array.from({length:9},()=>spawn(a,1));organise(list);for(const u of list)enter(u,a)
 function advance(toGate){
  let stray=0,n=0
  for(;n<3000;n++){
   field=team.filter(u=>!sheltered(u));if(!field.length||!formations.size)break
   for(const u of field){u.safeX=u.x;u.safeY=u.y}
   time+=.05;regroup();updateRanks(.05)
   for(const u of field)if(toGate&&dist(u,a)<21)enter(u,a);else soldierStep(u,.05)
   separate(.05)
   if(field.some(u=>blocked[indexAt(u)]||inStream(u.x,u.y)))stray++
  }
  return {n,stray,arrived:toGate?team.filter(u=>nodes[u.inside]===a).length:team.filter(u=>dist(u,b)<25).length}
 }
 marchUnits(list,b);const forward=advance(false)
 marchUnits(list,a);const reverse=advance(true)
 return {before,after,forward,reverse,gate:nodes.indexOf(a),point:b}
}
function frostford(){
 setup(0,4)
 const a=movementTarget({x:93.4,y:130.9}),b=movementTarget({x:185.5,y:206.3}),fork=movementTarget({x:118.77,y:118.32})
 if(!a||!b||!fork)throw Error('Marked points missing')
 const paths=[astar(a,b),astar(b,a),astar(fork,nodes[0]),astar(nodes[0],fork)]
 const safe=paths.slice(0,2).every((r,i)=>r.every((q,j)=>!blocked[indexAt(q)]&&!inStream(q.x,q.y)&&exactPavedLine(j?r[j-1]:i?b:a,q)))
 return {bankForward:length(a,paths[0]),bankReverse:length(b,paths[1]),forkForward:length(fork,paths[2]),forkReverse:length(nodes[0],paths[3]),safe}
}
function rejectedWaypoint(){
 setup(0,4);team=[];resetArmy();time=0
 const p=movementTarget({x:93.4,y:130.9}),friend={...nodes[0],o:1},enemy={...nodes[0],o:2}
 const u=spawn(friend,1),v=spawn(enemy,1)
 const prior=astar(p,movementTarget({x:185.5,y:206.3}))[0]
 const d=dist(prior,p),start={x:p.x+(prior.x-p.x)/d*.8,y:p.y+(prior.y-p.y)/d*.8}
 Object.assign(u,start,{dest:p,path:[p],company:0,inside:-1,safeX:start.x,safeY:start.y});Object.assign(v,p,{inside:-1,safeX:p.x,safeY:p.y})
 field=team;time+=.05;soldierStep(u,.05);separate(.05)
 const rejected=dist(u,p)>.1&&u.path.length===1
 team=[u];field=[u];u.safeX=u.x;u.safeY=u.y;time+=.05;soldierStep(u,.05);separate(.05)
 const recovered=dist(u,p)<.1&&u.path.length===0
 return {rejected,recovered}
}
return {audit,example,journey,optionalAndLegacy,explicitExample,explicitAudit,thinGap,gateJourney,frostford,rejectedWaypoint}
`
const h=new Function(src)()
test('genuine painted crossings shorten many existing journeys across the 192 campaign layouts, without altering geometry or direct roads',()=>{
 const report=h.audit();assert.equal(report.pairs,9648);assert(report.improved>150);assert(report.totalAfter<report.totalBefore);assert.deepEqual(report.bad,[]);console.log('Painted junction audit',report)
})
test('the Ironpeak and Scorpion real mission 5 detours no longer pass the extra gate',()=>{
 const iron=h.example(4,0,3),scorpion=h.example(2,2,8)
 assert(iron.after<iron.before*.55,{before:iron.before,after:iron.after});assert(scorpion.after<scorpion.before*.80,{before:scorpion.before,after:scorpion.after})
 console.log('Examples',[[iron.before,iron.after],[scorpion.before,scorpion.after]])
})
test('real squads traverse the shorter junctions safely and arrive',()=>{
 for(const [f,i,j] of [[4,0,3],[2,2,8]]){const r=h.journey(f,i,j);assert.equal(r.arrived,12,JSON.stringify(r));assert(!r.error);console.log('Arrival',{f,i,j,...r})}
})

test('all 16 optional layouts preserve safe arrivals and 192 legacy layouts keep their original road orders',()=>{
 const report=h.optionalAndLegacy();assert.equal(report.optional,16);assert.equal(report.legacy,192);assert.deepEqual(report.bad,[])
})

test('explicit Scorpion road orders use the painted crossing in both directions',()=>{
 const r=h.explicitExample();console.log('Scorpion explicit road journey',r)
 assert(r.forward<80&&r.reverse<80);assert(r.safe)
})

test('explicit field-order sweep preserves actual roads and bounds the junction cache',()=>{
 const r=h.explicitAudit();console.log('Explicit field-order audit',r);assert(r.pairs>10000&&r.improved>300);assert.deepEqual(r.bad,[])
})

test('one-pixel pavement break cannot strand a rank on the direct reverse chord',()=>{
 assert.deepEqual(h.thinGap(),{old:true,exact:false})
})

test('actual castle departure and return reach gate without an unnecessary detour or river crossing',()=>{
 const r=h.gateJourney();console.log('Real castle gate journey',r)
 assert(r.before-r.after>100);assert.equal(r.forward.arrived,9);assert.equal(r.reverse.arrived,9);assert.equal(r.forward.stray+r.reverse.stray,0)
})

test('marked Frostford bank turns and north fork use direct painted routes in both directions',()=>{
 const r=h.frostford();console.log('Frostford',r);assert(r.bankForward<165&&r.bankReverse<165&&r.forkForward<225&&r.forkReverse<225&&r.safe)
})
test('collision rejected destination does not consume the waypoint',()=>{assert.deepEqual(h.rejectedWaypoint(),{rejected:true,recovered:true})})
