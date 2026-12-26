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
return {audit,example,journey,optionalAndLegacy}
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
