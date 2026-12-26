const read=n=>require('fs').readFileSync('js/'+n+'.js','utf8')
function part(n,start,end){let t=read(n);return t.slice(t.indexOf(start),end?t.indexOf(end):undefined)}
eval(`
let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','function expedition','function battle')+`
let team,time,run,badges,arrived=0,tries=0,marchRate=.58;let outside=0,samples=0,reroutes=0;let bad=0,spans=0,under=0,missing=0,count=0,stuck=0
for(faction=0;faction<8;faction++){
`+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`
for(level=0;level<24;level++){
enemy=route[level+1];plan()
if(nodes.some(a=>a.o!==1&&a.o!==2))throw Error("Unassigned campaign site")
if(links.filter(([i,j])=>nodes[i].o!==nodes[j].o).length>2)throw Error('Excessive frontier')
for(const base of campaignBases()){
 const reached=new Set([base])
 for(const i of reached)for(const edge of links)if(edge.includes(i))for(const j of edge)if(nodes[i].o===nodes[j].o)reached.add(j)
 if(reached.size!==nodes.filter(a=>a.o===nodes[base].o).length)throw Error('Enclave '+[faction,level])
}
if(links.length>nodes.length+1||paths.some(row=>row.some(r=>!isFinite(r.d))))throw Error('Disconnected or dense roads')
if(nodes.some((a,i)=>links.filter(l=>l.includes(i)).length>(a.castle?2:3)))throw Error('Too many approaches')
makeGrid();layoutPlots();for(const a of nodes)if(lots.filter(p=>p.a===a).length!==parcelCount(a))throw Error('Missing plot');for(const p of lots)if(blocked[indexAt(p)]||lots.some(q=>q!==p&&dist(q,p)<20))throw Error('Invalid lot '+[faction,level,p.x,p.y])
if(level===(faction*3)%24||process.env.ALL){
 const line=lanes.filter(l=>(l[0].y-waterY(l[0].x))*(l.at(-1).y-waterY(l.at(-1).x))<0).sort((a,b)=>dist(b[0],b.at(-1))-dist(a[0],a.at(-1)))[0]||(!region.flow?lanes[0]:null)
 if(!line&&region.flow)throw Error('No river crossing')
 const a=line[0],b=line.at(-1)
 const turn=astar({...line[21]},b)
 if(turn.some(p=>!line.some(q=>dist(p,q)<ROAD/2)))reroutes++
 team=[];resetArmy();a.o=b.o=1;time=0
 for(let j=0;j<16;j++)enter(spawn(a,process.env.MIXED&&j>=9?2:1),a)
 const outbound=team.slice()
 const inbound=Array.from({length:16},()=>spawn(b,1))
 organise(outbound);organise(inbound)
 for(const u of inbound)enter(u,b)
 send(a,b);send(b,a);tries+=team.length
 if(process.env.MIXED){
 const slow=outbound[0],fast=outbound[9]
 if(slow.company===fast.company||outbound.some(u=>u.company!==(u.i===1?slow:fast).company))throw Error('Incorrect pace groups')
 const initial=formations.get(slow.company).progress
 field=team.filter(u=>!sheltered(u));updateRanks(.05)
 const advance=u=>formations.get(u.company).progress-initial
 if(Math.abs(advance(fast)/advance(slow)-fast.speed/slow.speed)>.001)throw Error('Lost speed in mixed order')
 }
 for(let j=0;j<1550;j++){
 field=team.filter(u=>!sheltered(u));if(!field.length)break
 for(const u of field){u.safeX=u.x;u.safeY=u.y}
 time+=.05;updateRanks(.05)
 for(const u of field)if(dist(u,u.dest)<21)enter(u,u.dest);else soldierStep(u,.05)
 separate(.05)
 if(j%8===0)for(const u of field){
 if(dist(u,a)<40||dist(u,b)<35)continue
 samples++
 if(!line.some(q=>Math.abs(u.x-q.x)<ROAD/2&&dist(u,q)<=ROAD/2))outside++
 }
 for(const u of field)if(blocked[indexAt(u)]||inStream(u.x,u.y))throw Error('Water '+[faction,level,u.x,u.y])
 }
 if(field.length)console.log('stranded',faction,level,field.length,field[0].x,field[0].y)
 arrived+=outbound.filter(u=>nodes[u.inside]===b).length+inbound.filter(u=>nodes[u.inside]===a).length
}
spans+=crossings.length
if(Boolean(region.flow)!==Boolean(crossings.length))missing++
for(const a of nodes)if(Math.abs(a.y-waterY(a.x))<22)under++
for(const l of lanes){
 count++
 if(l.some(p=>blocked[indexAt(p)])){if(bad<4)console.log(faction,level,l.find(p=>blocked[indexAt(p)]));bad++}
 if(l.some((p,i)=>i&&!straight(l[i-1],p)))stuck++
}
}}
console.log({outside,samples,reroutes,arrived,tries,bad,under,missing,spans,count,stuck})
if(reroutes||outside>samples*.025||tries!==arrived||bad||under||missing||stuck)process.exitCode=1
`)
