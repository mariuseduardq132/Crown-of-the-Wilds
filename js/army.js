// Fixed base strength keeps squad identity stable through upgrades and damage.
const squadCaps=[9,9,7,6,7,5,3,9,7,6,5,7,5]
const realmCaps=[9,5,5,2,5]
const realmCompanySize=(nation,role)=>session==='Story'&&nation===1&&role===4?1:realmCaps[role]
function squadSize(u){return u.guard?u.frostTroll===true?1:realmCaps[u.role]||6:squadCaps[u.i]}
function organise(list){
 const current=new Map()
 for(const u of list){
 const key=[u.o,u.i,u.role,u.title,u.banner].join('/')
 let g=current.get(key)
 if(!g||g.count>=squadSize(u)){
 g={id:++company,count:0};current.set(key,g)
 }
 u.squad=g.id;g.count++
 }
 const sizes=new Map()
 for(const v of list)sizes.set(v.squad,(sizes.get(v.squad)||0)+1)
 for(const v of list)v.initialSize=sizes.get(v.squad)
}
function ranksFor(list,cols){
 let row=-1,index=0,previous=null
 for(const u of list){
 if(previous!==u.squad||index===cols){row++;index=0}
 u.row=row;u.column=index++;previous=u.squad
 }
 let width=0
 for(let j=list.length-1;j>=0;j--){
 let u=list[j]
 if(list[j+1]?.row!==u.row)width=u.column+1
 u.lateral=u.column-(width-1)/2
 }
 return row+1
}
// One persistent record per combatant. Houses reference soldiers by site index.
const LIMIT=600,STEP=7.6
let serial=0,company=0,picked=new Set(),field=[],drawn=0,rowsById=new Map(),formations=new Map()
const sheltered=u=>u.inside>=0
const defenders=a=>team.filter(u=>sheltered(u)&&nodes[u.inside]===a&&u.hp>0)
const availableSpace=o=>LIMIT-team.reduce((n,u)=>n+Number(u.o==o),0)

// Prices are for complete squads, independent of formation size.
const realmPrice=[100,120,180,260,180]
const realmTypes=[[7,7,7],[7,5,7],[8,8,8],[0,2,3],[9,9,9],[10,10,10],[11,11,11],[12,12,12]]
function resetArmy(){
 serial=company=0;formations.clear();picked.clear();field=[];badges=[];if(typeof badgeHistory!=="undefined")badgeHistory.clear();rowsById.clear()
}
function priceAt(i,realm=false,a=nodes[sel]){
 const price=realm?realmPrice[i]:prices[i]
 return Math.max(1,Math.round(price*(a?.extra?.includes(0)?.8:1)))
}
function spawn(a,i,hp=0){
 const s=stats(i,a.o),id=++serial
 if(a.o>1&&typeof faction!=='undefined'&&typeof session!=="undefined"&&session==="Story"&&faction<4&&level<12&&a.realm===3){
  const power=1+.025*Math.floor(level/3)
  s.hp=Math.round(s.hp*power);s.atk*=power
 }
 const u={...s,id,initialSize:1,squad:++company,phase:id*2.399963,company:0,inside:-1,guard:!!hp,max:hp||s.hp,hp:hp||s.hp,i,o:a.o,home:a,x:a.x,y:a.y,cd:(id%13)*.036,path:[],slow:0,hit:0,face:a.x<320?1:-1}
 team.push(u);return u
}
function purchase(i,realm=false){
 const a=nodes[sel],n=realm?realmCompanySize(faction,i):squadCaps[i],price=priceAt(i,realm)
 if(!a||a.o!=1||!realm&&(i===0||i===2)||!allows(a,i,realm)||(!realm&&!unlockedAt(a,i))||price>stock[0]||n>availableSpace(1)||squadCount()>=squadLimit())return
 stock[0]-=price
 const recruits=[]
 for(let j=0;j<n;j++){
 const u=realm?enlist(a,faction,i):spawn(a,i)
 if(!realm)specialist(u)
 recruits.push(u)
 }
 if(decree(3))for(const u of recruits)u.hp=u.max=Math.ceil(u.max*1.12)
 organise(recruits)
 for(const u of recruits){equipRecruit(u,a);u.assigned=true;enter(u,a)}
 if(!realm)chosen=i
 if(typeof troopCue==='function')troopCue('spawn',recruits[0])
 else if(typeof cue==='function')cue('recruit')
 if(session==='Tutorial')closeMarket()
 selectUnits([])
 run=true;dirty=true;ui()
}
function recruit(i){purchase(i)}
function levy(i){purchase(i,true)}
function selectUnits(list){
 // A squad may be halfway through a gate. Orders still belong to everyone.
 if(list.length)list=expandSquads(list)
 picked=new Set(list.map(v=>v.id));selected=list[0]||null;grouping=list.length>1;transfer=false
 if(selected?.i<7)chosen=selected.i
}
function selection(){return selected?grouping?team.filter(u=>picked.has(u.id)&&u.hp>0):[selected]:[]}
function muster(){
 if(grouping)selectUnits([])
 else selectUnits(team.filter(u=>u.o==1&&!sheltered(u)&&u.hp>0))
 casting=false;mode='Recruit';dirty=true;ui()
}
function house(a,id){
 const list=defenders(a).filter(u=>u.o==1&&u.squad===id)
 if(!list.length){alertGame('No troops stationed here. Recruit first.');return}
 sel=nodes.indexOf(a);selectUnits(list);casting=false;mode='Recruit';dirty=true;ui()
}
function enter(u,a){
 haltRide(u)
 u.pace=0;u.rest=0;u.post=null;u.x=a.x;u.y=a.y;u.inside=nodes.indexOf(a);u.dest=null;u.home=a;u.company=0;u.path=[];u.retreat=false;u.reinforce=false;u.moving=false
}
// Road formations overlap in depth instead of increasing their footprint indefinitely.
const rankGap=(rows,length)=>Math.min(3.4,20/Math.max(1,rows-1),length/rows)
const roadColumn=3.8
function deploy(list,a,exit){
 if(!list.length)return
 if(list.every(u=>!u.assigned))organise(list)
 for(const u of list)u.assigned=true
 const existing=new Set(list),others=team.filter(u=>!existing.has(u)&&!sheltered(u))
 const spots=[],id=++company
 // Generate the large reserve grid only when the gate is obstructed.
 function reserve(){
 let cols=Math.ceil(Math.sqrt(list.length*1.35)),spacing=STEP
 let left=clamp(a.x-(cols-1)*spacing/2,8,632-(cols-1)*spacing)
 for(let row=0;row<85&&spots.length<list.length;row++){
 const y=a.y+(a.y<166?1:-1)*(26+row*spacing)
 if(y<10||y>326)break
 for(let j=0;j<cols;j++)spots.push({x:left+j*spacing,y})
 }
 for(let r=1;r<57&&spots.length<Math.max(300,(others.length+list.length)*12);r++)for(let j=-r;j<=r;j++)for(let [x,y] of [[j,r],[j,-r],[r,j],[-r,j]]){
 let p={x:a.x+x*spacing,y:a.y+y*spacing}
 if(p.x>6&&p.x<634&&p.y>9&&p.y<327)spots.push(p)
 }
 const shore=Math.sign(a.y-waterY(a.x))
 spots.sort((p,q)=>Number((p.y-waterY(p.x))*shore<6)-Number((q.y-waterY(q.x))*shore<6))
 }
 if(exit?.length){
 const track=makeTrack(a,exit)
 const gate=[]
 const lead=Math.min(track.at(-1).s,32)
 const rows=Math.ceil(list.length/3),gap=rankGap(rows,lead)
 for(let row=0;row<Math.max(6,rows);row++){
  for(const offset of [0,-roadColumn,roadColumn])gate.push(trackPoint(track,Math.max(0,lead-row*gap),offset))
 }
 spots.unshift(...gate)
 }
 let index=0,expanded=false
 for(let u of list){
 let p
 do{
 if(!expanded&&index===spots.length){spots.length=index=0;reserve();expanded=true}
 p=spots[index++]
 }while(p&&(inStream(p.x,p.y)||blocked[indexAt(p)]||nodes.some(n=>!(exit&&n===a)&&dist(n,p)<(n.castle?28:21))||others.some(v=>!(exit&&v.o===u.o)&&dist(v,p)<(exit?6.6:STEP-.1))))
 if(!p){
 outer:for(let y=10;y<328;y+=8)for(let x=6;x<635;x+=8){
 const q={x,y};if(!blocked[indexAt(q)]&&!inStream(x,y)&&others.every(v=>dist(q,v)>7.55)){p=q;break outer}
 }
 }
 if(!p)p={x:a.x,y:a.y}
 u.x=p.x;u.y=p.y;u.inside=-1;u.company=id;u.path=[];u.dest=null;u.home=a;others.push(u)
 }
}
function send(a,b,n=Infinity){
 const list=defenders(a).slice(0,n)
 if(!list.length)return
 marchUnits(list,b)
}
function marchUnits(list,dest){
 if(!list.length)return
 list=list.filter(u=>nodes[u.inside]!==dest)
 if(!list.length)return
 // Join near-gate stragglers to the same departure before assigning slots.
 const gates=new Map()
 for(const u of list)if(sheltered(u))gates.set(u.squad,nodes[u.inside])
 // Separate garrisons use the roads from their own gates, never a shared midpoint.
 const columns=new Map()
 for(const u of list){
 const gate=gates.get(u.squad)
 const start=nodes[u.inside]||(gate&&dist(u,gate)<36?gate:u.company||null)
 if(!columns.has(start))columns.set(start,[])
 columns.get(start).push(u)
 }
 if(columns.size>1){for(const column of columns.values())marchUnits(column,dest);return}
 // March independently by base pace, keeping all members of each squad
 // together even when one soldier has a temporary movement effect.
 const squadPace=new Map(),paceGroups=new Map()
 for(const u of list)squadPace.set(u.squad,Math.min(squadPace.get(u.squad)??Infinity,u.speed))
 for(const u of list){
  const pace=squadPace.get(u.squad)
  if(!paceGroups.has(pace))paceGroups.set(pace,[])
  paceGroups.get(pace).push(u)
 }
 if(paceGroups.size>1){for(const group of paceGroups.values())marchUnits(group,dest);return}
 const source=nodes[list.find(sheltered)?.inside]
 const exit=source?astar(source,dest):null
 for(let a of nodes){
 const group=list.filter(u=>sheltered(u)&&nodes[u.inside]===a)
 if(group.length)deploy(group,a,exit)
 }
 for(const u of list){u.post=null;u.orderedAt=time}
 if(list.length==1){order(list[0],dest);return}
 const id=++company
 let center={x:0,y:0}
 for(let u of list){center.x+=u.x/list.length;center.y+=u.y/list.length}
 const start=source||walkablePoint(center)
 const path=exit||astar(start,dest)
 let f={id,x:start.x,y:start.y,path:path.map(p=>({x:p.x,y:p.y})),target:nodes.indexOf(dest),goal:{x:dest.x,y:dest.y},angle:Math.atan2(dest.y-start.y,dest.x-start.x),progress:0}
 f.roadStop=dest.roadStop
 f.track=makeTrack(start,f.path)
 f.road=f.target>=0||onRoadAt(dest.x,dest.y)||path.length>2
 if(source&&f.track.at(-1).s>55){
 const lead=trackPoint(f.track,17,0)
 f.x=lead.x;f.y=lead.y;f.progress=17
 f.path=f.track.filter(p=>p.s>17)
 }
 formations.set(id,f)
 let ring=0;for(let u of list){u.ring=ring++;u.assaultSince=0;u.slot=null;u.detour=u.routeAfter=0;u.company=id;u.dest=dest;u.reinforce=dest.o==u.o;u.path=[];u.home=null;u.retreat=false}
 run=true
}
function sendFormation(dest,site){
 const target=movementTarget(dest,site)
 if(!target)return false
 orderMark={x:target.x,y:target.y,at:time,attack:site&&site.o!==1}
 if(typeof cue==='function')cue('order')
 marchUnits(expandSquads(selection()),target);selectUnits([]);dirty=true;ui()
 return true
}
function riding(u){
 return u.role===2&&typeof wildsNative==='function'&&wildsNative(u)&&!!wildsMountedMarch[u.nation]
}
function haltRide(u){
 if(u.ride){u.ride=0;u.dashUntil=0}
}
function rideFactor(u){
 if(!u.ride||!riding(u)||u.frozen>time||u.slow>0||!Number.isFinite(u.ride)||u.ride>2||u.ride<0)return 1
 return u.dashUntil>time&&u.dashUntil<=time+.46?1.55:1+.1*u.ride
}
// Measure forward travel after collision resolution. Times use the battle clock.
function advanceRide(u,forward,dt){
 if(!riding(u))return
 if(forward<dt*3||u.frozen>time||u.slow>0){haltRide(u);return}
 u.ride=Math.min(2,(Number.isFinite(u.ride)&&u.ride>=0?u.ride:0)+dt)
 if(u.ride===2&&!(u.dashReady>time&&u.dashReady<=time+8.01)){
  u.dashUntil=time+.45;u.dashReady=time+8
 }
}
function updateRanks(dt){
 rowsById.clear()
 for(let v of field)if(formations.has(v.company)){
 if(!rowsById.has(v.company))rowsById.set(v.company,[])
 rowsById.get(v.company).push(v)
 }
 for(let [id,f] of formations){
 let unitsHere=rowsById.get(id)
 if(!unitsHere){formations.delete(id);continue}
 unitsHere.sort((a,b)=>a.range-b.range||a.squad-b.squad||a.id-b.id)
 const stance=unitsHere[0].stance||0
 let n=unitsHere.length,cols=Math.ceil(Math.sqrt(n*[1.35,2.1,1.3,3][stance]))
 const river=Math.abs(f.y-waterY(f.x)),choke=river<42||forest[indexAt(f)]
 if((f.path.length||f.roadStop)&&f.road)cols=Math.min(cols,stance===2?2:3)
 else if(choke)cols=Math.min(cols,2)
 let speed=Infinity,bonus=0
 for(const u of unitsHere){
  bonus+=rideFactor(u)-1
  speed=Math.min(speed,u.speed*(u.stance===1?.8:1)*(u.haste>time?1.5:1))
 }
 // A brief wait for a marching slot must not brake the whole column.
 if(bonus&&unitsHere.every(riding))speed*=1+bonus/n
 let dz=speed*dt*marchRate*.88*(typeof seasonSpeed==="function"?seasonSpeed():1)
 // A friendly column ordered to the delivery gate matches the wagon
 // only while alongside it. Other orders retain ordinary march speed.
 const convoy=typeof state!=='undefined'&&state?.challenge
 if(convoy?.kind==='escort'&&f.target===convoy.dest&&unitsHere[0].o===1&&dist(f,escortPosition(convoy))<=36)
  dz=Math.min(dz,dt*8)
 // A marching squad waits at contact. Soldiers behind it still close ranks.
 if(f.path.length&&unitsHere.length>1&&unitsHere.every(u=>u.squad===unitsHere[0].squad)&&
    unitsHere.some(u=>time-u.lastAttack<.4&&nearest(u,u.range)))dz=0
 // Ease the front when the rear falls behind, without waiting forever
 // for a unit in combat. Measure along the route, not across the ranks.
 if(f.path.length){
 const tx=Math.cos(f.angle),ty=Math.sin(f.angle)
 let lag=0
 for(const u of unitsHere){
 if(u.frozen>time||time-u.lastAttack<1)continue
 lag=Math.max(lag,(f.x-u.x)*tx+(f.y-u.y)*ty)
 }
 const gap=lag-STEP*(Math.ceil(n/cols)*.5+1.6)
 dz*=clamp(1-gap/44,.78,1)
 }
 if(!f.track)f.track=makeTrack(f,f.path)
 const point=f.path[0]
 if(point){
 let next=f.path[Math.min(4,f.path.length-1)]
 let delta=Math.atan2(next.y-f.y,next.x-f.x)-f.angle
 f.angle+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*4,dt*4)
 }
 while(f.path.length&&dz>0){
 const p=f.path[0],d=dist(f,p)
 f.progress+=Math.min(d,dz)
 if(d>dz){f.x+=(p.x-f.x)*dz/d;f.y+=(p.y-f.y)*dz/d;break}
 f.x=p.x;f.y=p.y;dz-=d;f.path.shift()
 }
 const cx=Math.cos(f.angle),cy=Math.sin(f.angle),depth=ranksFor(unitsHere,cols),stride=choke?8.2:STEP
 const mixedLine=unitsHere[0].range<28&&unitsHere[n-1].range>=28
 const rally=!f.path.length&&f.target<0
 if(rally&&!f.roadStop)rallyRanks(f,unitsHere,cols,cx,cy)
 let finished=true
 for(let j=0;j<n;j++){
 const u=unitsHere[j],side=u.lateral*stride*(choke?1:stance===3?1.32:1)
 let front=((depth-1)/2-u.row)*stride
 if(mixedLine&&u.range>=28&&!choke)front-=STEP*1.5
 if(!choke&&stance===2)front-=Math.abs(side)*.8
 if(choke)front=clamp(front,-(Math.sqrt(n)*STEP),Math.sqrt(n)*STEP)
 let x=f.x+cx*front-cy*side,y=f.y+cy*front+cx*side
 if(f.road&&(f.path.length||f.roadStop||f.target>=0&&dist(u,f.goal)>40)){
 const lane=u.lateral*roadColumn+(u.row%2?.42:-.42)
 // Compress ranks along the curve, including the last bend before a road stop.
 const length=f.track.at(-1).s
 const spacing=rankGap(depth,length)
 const offset=((depth-1)/2-u.row)*spacing
 const s=f.roadStop?Math.min(f.progress+offset,length-u.row*spacing):f.progress+offset
 let slot=trackPoint(f.track,s,lane)
 // A delayed soldier follows the intervening bend instead of cutting across it.
 if(dist(u,slot)>14){
  // Recover the soldier's own position along the route, including long delays.
  let nearest=Infinity,along=0
  for(let k=1;k<f.track.length;k++){
   const a=f.track[k-1],b=f.track[k]
   if(a.s>s+16)break
   const dx=b.x-a.x,dy=b.y-a.y
   const t=clamp(((u.x-a.x)*dx+(u.y-a.y)*dy)/(dx*dx+dy*dy),0,1)
   const d=(u.x-a.x-t*dx)**2+(u.y-a.y-t*dy)**2
   if(d<nearest){nearest=d;along=a.s+t*(b.s-a.s)}
  }
  slot=trackPoint(f.track,Math.min(s,along+7),0)
  if(!straight(u,slot))slot=trackPoint(f.track,along,0)
 }
 x=slot.x;y=slot.y
 }
 if(!f.path.length&&f.target>=0&&dist(u,f.goal)<=40){
 const a=nodes[f.target]
 if(a.o==u.o){x=a.x;y=a.y}
 else{const t=j*2.39996,r=Math.min(u.range*.73,8+Math.sqrt(j)*3);x=a.x+Math.cos(t)*r;y=a.y+Math.sin(t)*r}
 }
 let p={x:clamp(x,6,634),y:clamp(y,9,326)}
 if(rally&&!f.roadStop)p=u.slot||f.goal
 if(blocked[indexAt(p)])p={x:f.x,y:f.y}
 if(rally&&dist(u,p)>1)finished=false
 const error=dist(u,p)
 u.catchup=f.path.length?clamp((error-5)/10,0,1):0
 if(error>6&&(!f.path.length||river<42||Math.abs(u.y-waterY(u.x))<28||error>16)){u.path=[straight(u,p)?p:passage(u,p)];continue}
 if(f.path.length&&u.detour>time&&u.path.length)continue
 u.path=dist(u,p)>1?[p]:[]
 }
 if(!f.path.length&&f.target<0&&finished)formations.delete(id)
 }
}
const bins=Array.from({length:84*45},()=>[])
const neighborOffsets=[0,-1,1,-84,84,83,-83,85,-85]
const cellOf=(x,y)=>(x>>3)+1+84*((y>>3)+1)
function freeSpot(u,x,y){
 if(x<5||x>635||y<9||y>327||inStream(x,y)||blocked[indexAt({x,y})])return false
 const k=cellOf(x,y),gap=42,paved=onRoadAt(x,y)||typeof guardianSpurAt==="function"&&guardianSpurAt(x,y)&&
  (guardianDestination(u.dest)||guardianSpurAt(u.x,u.y))
 // The waiting front rank must not seal its own gate.
 const gate=u.post!=null?nodes[u.post]:u.dest
 const arriving=gate?.o===u.o&&(gate.x-x)**2+(gate.y-y)**2<45*45
 for(let off of neighborOffsets)for(let v of bins[k+off]){
 const d=(v.x-x)**2+(v.y-y)**2
 if(d>=100)continue
 if(v.o===u.o&&(paved||arriving&&(v.dest===gate||nodes[v.post]===gate)||v.squad!==u.squad&&(v.company||u.company||u.path.length||v.path.length))){
  if(v.squad!==u.squad)u.passing=time
  continue
 }
 if(d<gap)return false
 }
 return true
}
const usedBins=[]
function occupyBin(u,x,y){
 const bin=bins[cellOf(x,y)]
 if(!bin.length)usedBins.push(bin)
 bin.push(u)
}
const attemptedWaypoints=new WeakMap()
function separate(dt){
 if(!field.length)return
 for(const bin of usedBins)bin.length=0
 usedBins.length=0
 for(let u of field)if(!sheltered(u)&&u.hp>0)occupyBin(u,u.safeX,u.safeY)
 // Reserve the previous position of every soldier until their movement is accepted.
 for(let u of field){u.wantX=u.x;u.wantY=u.y;u.x=u.safeX;u.y=u.safeY}
 for(let u of field){
 if(sheltered(u)){u.x=u.wantX;u.y=u.wantY;continue}
 if(u.hp<=0)continue
 let b=bins[cellOf(u.x,u.y)];b.splice(b.indexOf(u),1)
 u.laneShift=(u.laneShift||0)+((time-u.passing<.14?.75:0)-(u.laneShift||0))*Math.min(1,dt*11)
 let dx=u.wantX-u.x,dy=u.wantY-u.y
 const march=formations.get(u.company)
 const stay=u.closingAt!==time&&onRoadAt(u.x,u.y)&&(march?.roadStop||u.dest?.roadStop||
  march?.road&&(march.target>=0||onRoadAt(march.goal.x,march.goal.y))&&dist(u,march.goal)>24)
 if((!stay||onRoadAt(u.wantX,u.wantY))&&freeSpot(u,u.wantX,u.wantY)){u.x=u.wantX;u.y=u.wantY}
 else{
 const sign=u.id%2?1:-1
 for(let a of [.48,-.48,.96,-.96,1.42,-1.42]){
 const c=Math.cos(a),s=Math.sin(a)*sign,x=u.x+dx*c-dy*s,y=u.y+dx*s+dy*c
 if((!stay||onRoadAt(x,y))&&freeSpot(u,x,y)){u.x=x;u.y=y;break}
 }
 if(!stay&&!freeSpot(u,u.x,u.y)){
 outer:for(let r=1;r<640;r+=2)for(let j=0;j<20;j++){
 let x=u.x+r*Math.cos(j*2.4),y=u.y+r*Math.sin(j*2.4)
 if(freeSpot(u,x,y)){u.x=x;u.y=y;break outer}
 }
 }
 }
 const attempted=attemptedWaypoints.get(u)
 attemptedWaypoints.delete(u)
 if(attempted&&u.path===attempted.path&&u.path[0]===attempted.point&&dist(u,attempted.point)<.1)u.path.shift()
 occupyBin(u,u.x,u.y)
 // Drive the gait with accepted movement, so collision stops do not slide.
 const travel=Math.hypot(u.x-u.safeX,u.y-u.safeY)
 if(riding(u)){
  const dx=u.wantX-u.safeX,dy=u.wantY-u.safeY
  const forward=((u.x-u.safeX)*dx+(u.y-u.safeY)*dy)/(Math.hypot(dx,dy)||1)
  const slotWait=!dx&&!dy&&formations.get(u.company)?.path.length&&!(u.frozen>time||u.slow>0)
  if(forward>=dt*3)u.rideStep=time
  if(!slotWait||!(time-u.rideStep<.19&&time>=u.rideStep))advanceRide(u,forward,dt)
 }
 u.moving=travel>.015
 if(u.moving&&!(time-u.lastAttack<.22||u.aimTime===time&&u.cd<=.2))faceAlong(u,u.x-u.safeX,u.y-u.safeY,dt)
 if(u.boss&&typeof noteBossTravel==="function")noteBossTravel(u,travel)
 const stride=u.speed>=40?11:9
 u.gait=((u.gait??u.phase)+travel*2*Math.PI/stride)%(2*Math.PI)
 u.pace=(u.pace||0)+(Math.min(1,travel/(dt*13))-(u.pace||0))*Math.min(1,dt*12)
 }
}
function soldierStep(u,dt){
 attemptedWaypoints.delete(u)
 if(!u.path.length&&!u.company&&u.post==null&&u.dest&&(u.dest.roadStop||u.dest.castle!=null)&&!(u.frozen>time)&&dist(u,u.dest)>1&&!(u.routeAfter>time)){
  u.routeAfter=time+.6;u.path=astar(u,u.dest)
 }
 let p=u.path[0]
 const temporary=!formations.has(u.company)&&u.dest?.castle!=null&&u.detour>time
 if(temporary)p=passage(u,u.dest)
 if(!p)return
 let d=dist(u,p)
 if(d<.1){if(!temporary)u.path.shift();return}
 let t=Math.min(1,u.speed*rideFactor(u)*dt*marchRate*(formations.has(u.company)?1+.28*(u.catchup||0):1)*(typeof seasonSpeed==="function"?seasonSpeed():1)*(u.stance===1?.8:1)*(u.haste>time?1.55:1)*(u.slow>0?.48:1)/d)
 let x=u.x+(p.x-u.x)*t,y=u.y+(p.y-u.y)*t
 if(blocked[indexAt({x,y})]){
 if(!(u.routeAfter>time)){
 u.routeAfter=time+.6;u.detour=time+5
 const goal=formations.get(u.company)||u.dest||p
 u.path=[center(indexAt(u)),...astar(u,goal)]
 }
 return
 }
 u.x=x;u.y=y;if(t==1&&!temporary)attemptedWaypoints.set(u,{point:p,path:u.path})
}
function squadUI(){
 if(selected&&selected.hp<=0)selectUnits(selection().filter(v=>v.hp>0))
 if(!selected)grouping=false
 const army=team.filter(u=>u.o==1&&u.hp>0),marching=army.filter(v=>!sheltered(v))
 musterBtn.disabled=!marching.length||paused||end
 musterBtn.textContent=grouping?'Clear':'All'
 musterBtn.classList.toggle('on',grouping)
 let a=nodes[sel],n=a?defenders(a).length:0
 clearUnit.textContent=selected?'Deselect':'Garrison'
 clearUnit.disabled=!selected&&!n
 showSquad(selection())
 if(selected){
 const group=selection()
 const names=new Set(group.map(v=>troopTitle(v)))
 const health=group.reduce((sum,v)=>sum+v.hp,0)/group.reduce((sum,v)=>sum+v.max,0)
 statsLine.textContent=(names.size===1?[...names][0]:'Mixed force')+' · '+Math.ceil(health*100)+'% HP'
 hint.textContent=sheltered(selected)?'Stationed · Choose terrain or a different settlement to deploy.':'Choose terrain to march, a friendly site to station, or a hostile site to attack.'
 }else if(mode=='Recruit'){
 hint.textContent='Click a portrait for one squad. Right-drag around portraits to select several.'
 }
 troopStatus.textContent=selected?(sheltered(selected)?'Garrison selected':'Squad orders'):'Select a squad or garrison'
}
function bannerPoint(a){
 const side=a.x>320?-1:1
 return {x:a.x+side*(a.castle?29:19),y:Math.max(11,a.y-(a.castle||a.tower?44:32))}
}
function expandSquads(list){
 const ids=new Set(list.map(v=>v.squad))
 return team.filter(v=>v.o===1&&v.hp>0&&ids.has(v.squad))
}
let inspectedSite=null
function dispatchClick(p){
 closeMarket()
 inspectedSite=null
 const badge=badgeAt(p)
 let i=badge?.site??nodes.indexOf(siteAt(p)),a=nodes[i]
 if(badge?.site!=null&&a.o===1&&defenders(a).length){house(a,badge.unit.squad);return}
 const soldier=badge?.unit||team.filter(u=>!sheltered(u)&&u.o===1&&dist(u,p)<6).sort((a,b)=>dist(p,a)-dist(p,b))[0]
 if(soldier&&(!a||badge||dist(soldier,p)<3)){
 selectUnits(expandSquads([soldier]));casting=false;mode='Recruit'
 }else if(typeof guardianHit==="function"&&guardianHit(p)){
 if(selected){sendFormation(p,null);return}
 alertGame("Neutral guardian · Select a squad, then tap the guardian.");dirty=true;ui();return
 }else if(selectPlot(p)){return
 }else if(selected){
 if(a&&selected.inside===i){selectUnits([]);sel=i;openMarket(a);dirty=true;ui();return}
 sendFormation(p,a);return
 }else if(a?.o===1){
 sel=i;openMarket(a)
 }else {sel=null;inspectedSite=a}
 dirty=true;ui()
}

// Allocate unique ground tiles and pair rows in spatial order to reduce crossings.
function rallyRanks(f,list,cols,cx,cy){
 const n=list.length
 const shape=list[0].stance||0
 if(f.slots?.length!==n||f.shape!==shape){
 f.shape=shape
 const slots=[]
 for(let ring=0;slots.length<n&&ring<64;ring++){
 for(let a=-ring;a<=ring;a++)for(let b=-ring;b<=ring;b++){
 if(Math.max(Math.abs(a),Math.abs(b))!==ring)continue
 let x=f.x+STEP*(a*cx-b*cy),y=f.y+STEP*(a*cy+b*cx)
 if(x<6||x>634||y<10||y>326||blocked[indexAt({x,y})])continue
 if(nodes.some(t=>Math.hypot(x-t.x,y-t.y)<(t.castle?23:16)))continue
 slots.push({x,y,cost:shape===2?(a+Math.abs(b)*.8)**2+b*b:[1.35,3,1,6][shape]*a*a+b*b})
 }
 }
 f.slots=slots.sort((a,b)=>a.cost-b.cost).slice(0,n)
 f.assign=0
 }
 const front=(a,b)=>(b.x-a.x)*cx+(b.y-a.y)*cy
 const side=(a,b)=>(a.y-b.y)*cx-(a.x-b.x)*cy
 if(!(f.assign>time)){
 f.assign=time+.85
 list.sort(front);f.slots.sort(front)
 for(let i=0;i<n;i+=cols){
 const row=list.slice(i,i+cols).sort(side),spots=f.slots.slice(i,i+cols).sort(side)
 row.forEach((v,j)=>v.slot=spots[j]||f.goal)
 }
 }
}

// Count every living squad member, including stragglers and split garrisons.
// Only the time of uninterrupted rest shared by the whole squad counts.
const restingSquads=new Map()
function recoverGarrisons(dt){
 restingSquads.clear()
 for(const u of team){
 if(u.hp<=0||u.boss)continue
 const a=nodes[u.inside]
 const safe=sheltered(u)&&operational(a)&&a.o===u.o&&!a.pressure
 if(safe){
 u.hp=Math.min(u.max,u.hp+dt*u.max*(a.extra.includes(6)?.035:.02))
 u.rest=(u.rest||0)+dt
 }else u.rest=0
 if(!(u.initialSize>1))continue
 const first=restingSquads.get(u.squad)
 if(!first){
 u.present=1;u.ready=u.rest
 restingSquads.set(u.squad,u)
 }else{
 first.present++
 first.ready=first.inside===u.inside?Math.min(first.ready,u.rest):0
 }
 }
 for(const u of restingSquads.values()){
 if(u.ready<12||u.present>=u.initialSize||!availableSpace(u.o)||!u.guard&&!u.engine&&(u.i===0||u.i===2))continue
 for(const member of team)if(member.squad===u.squad)member.rest=0
 const a=nodes[u.inside],v=spawn(a,u.i)
 // Start as a recruit without the veteran's XP, stat bonuses or status effects.
 for(const k of ['guard','engine','trainingTier','role','title','skin','nation','banner','range','speed','stance','assigned','squad','initialSize'])v[k]=u[k]
 v.max=v.hp=u.max-2*(u.veterancy||0)
 v.atk=u.atk/Math.pow(1.08,u.veterancy||0)
 enter(v,a)
 if(typeof troopCue==='function')troopCue('spawn',v)
 if(picked.has(u.id)){picked.add(v.id);grouping=true}
 pulse(a,'+1 '+(troopTitle(u)),colors[u.o])
 dirty=true
 }
}

// Resolve direction after collision handling. Keep the current axis near diagonals.
function faceAlong(u,x,y,dt){
 const d=Math.hypot(x,y)
 if(d<.001)return
 const k=dt?1-Math.exp(-dt*15):1
 u.dirX=(u.dirX||0)*(1-k)+k*x/d
 u.dirY=(u.dirY||0)*(1-k)+k*y/d
 if(Math.max(Math.abs(u.dirX),Math.abs(u.dirY))<.24)return
 const vertical=u.heading==='north'||u.heading==='south'
 if(Math.abs(u.dirY)>Math.abs(u.dirX)*(dt?(vertical?.82:1.22):1)){
 u.heading=u.dirY<0?'north':'south'
 }else{
 u.face=Math.sign(u.dirX)
 u.heading=u.face<0?'west':'east'
 }
}
