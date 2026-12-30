const baseSites=j=>[4,6,8,9,9,11,7,8,9,9,10,11,12,13,8,8,9,9,10,10,11,12,12,13][j]
const keyOf=s=>'wilds.v5.'+s
function capture(){
 const ref=v=>v==null?null:nodes.includes(v)?{node:nodes.indexOf(v)}:team.includes(v)?{unit:team.indexOf(v)}:{x:v.x,y:v.y,roadStop:v.roadStop}
 // Persist a directed road ID, never accept arbitrary waypoint geometry.
 const convoy=state.challenge?.kind==='escort'?state.challenge:null
 const savedState=convoy?{...state,challenge:{...convoy,route:[convoy.keep,convoy.dest]}}:state
 return {version:7,atlas:region.legacy?1:region.oldBorders?2:3,roads:lanes.some(l=>l.start!=null)?6:5,worldWidth:640,medals,serial,company,formations:[...formations],picked:[...picked],date:new Date().toLocaleString(),session,custom,faction,enemy,level,sideMission,route,progress,learn,journal,stock,state:savedState,time,ai,held,readyAt,run,sel,visited,view,nodes,ratings:difficulty.selectedIndex,
 team:team.map(({path,dest,home,...u})=>({...u,path:path.map(ref),dest:ref(dest),home:ref(home)})),
 records:factions.map((_,i)=>['quest','skills','notes'].map(k=>campaignStore.getItem('wilds.'+k+i)))}
}
function saveGame(slot,silent=false){
 try{campaignStore.setItem(keyOf(slot),JSON.stringify(capture()));if(!silent){showBook('Saves');logline.textContent='Saved.'}}
 catch{if(!silent)logline.textContent='Storage unavailable. Use Export.'}
}
// Reject implausible imported coordinates and references before restoring a
// session. The pre-640 atlas was 480x249; modern saves record width 640.
function validateSaveBounds(d){
 if(d.worldWidth!==undefined&&d.worldWidth!==480&&d.worldWidth!==640)throw Error('Invalid world dimensions')
 const width=d.worldWidth===640?640:480,height=d.worldWidth===640?332:249
 const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 const bounded=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
 const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 // A small padding allowance accommodates a legacy staging/formation point
 // near a map edge, not nodes or the camera, which always stay in the world.
 const point=(p,pad=0)=>record(p)&&bounded(p.x,-pad,width+pad)&&bounded(p.y,-pad,height+pad)
 const money=v=>bounded(v,0,1e9)
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
 const optional=(v,check)=>v==null||check(v)
 const actualSide=o=>index(o,3)||(d.session==='Story'&&[4,8,16,32,64,128].includes(o)&&index(d.state.realms?.[o]?.nation,8))
 const z=d.view.z,maxX=width-width/z,maxY=height-height/z
 if(!record(d.view)||!bounded(d.view.x,-.05,maxX+.05)||!bounded(d.view.y,-.05,maxY+.05)||
  !d.stock.every(money)||!bounded(d.time,0,1e9)||![d.ai,d.held,d.readyAt].every(n=>bounded(n,-1e9,1e9)))
  throw Error('Invalid positions or resources')
 if(!record(d.state)||!money(d.state.foe)||!bounded(d.state.morale,0,1000)||
  !d.state.gear.every(v=>typeof v==='boolean'||bounded(v,0,100))||!optional(d.state.origin,v=>index(v,d.nodes.length))||
  !optional(d.state.foeMana,money)||!optional(d.state.nationalReadyAt,v=>bounded(v,0,1e9+60))||!optional(d.state.tech,v=>bounded(v,0,100))||
  !optional(d.state.deadline,v=>bounded(v,0,1e9)))throw Error('Invalid battle state')
 if(!optional(d.state.treasuryReward,v=>typeof v==='boolean'))throw Error('Invalid treasury reward')
 if(!optional(d.state.journeyReward,v=>typeof v==='boolean'))throw Error('Invalid journey reward')
 if(!optional(d.state.crownSupply,v=>typeof v==='boolean'))throw Error('Invalid crown supply')
 if(d.state.royal!=null){const r=d.state.royal;if(!record(r)||r.nation!==royalOpponent(d.level,d.faction)||d.session!=='Story'||(d.sideMission??-1)>=0||!index(r.status,3)||!index(r.anchor,d.nodes.length)||r.status===1&&(!integer(r.id,1,1e9)||!d.team.some(u=>u.id===r.id&&u.royalBoss===true&&u.boss===true&&u.nation===r.nation&&u.o===2)))throw Error('Invalid royal encounter')}
 if(!record(d.custom)||!optional(d.custom.rich,v=>bounded(v,.1,100))||
  !optional(d.custom.count,v=>integer(v,1,16))||!bounded(d.state.rep,-1000,1000))throw Error('Invalid mission setup')
 if(d.custom.challenge==='escort'||d.custom.challenge==='ember'){
  const q=d.state.challenge
  // Atlas 3, skirmish layout 2. Pin the road and terminal coordinates so
  // corrupted imports cannot redirect the convoy or skip the delivery.
  const layout=[[1,7,64,92,329,77,187.09480641],[4,7,592,77,306,77,206.49700663],[2,1,83,273,61,89,113.15822578],[5,6,564,289,465,182,73.42240638]][d.faction]
  if(!layout||d.version!==7||d.atlas!==3||d.roads!==5||d.worldWidth!==640||d.session!=='Skirmish'||d.level!==2||(d.sideMission??-1)!==-1||d.custom.land!==d.faction||d.enemy!==campaignEnemy(2,d.faction)||!record(q)||q.kind!==d.custom.challenge)throw Error('Invalid escort setup')
  const [from,to,x,y,tx,ty,length]=layout,a=d.nodes[from],b=d.nodes[to]
  if(!a?.castle||!b||b.castle||a.o!==1||b.o!==1||a.ruin||b.ruin||a.n<=0||b.n<=0||Math.round(a.x)!==x||Math.round(a.y)!==y||Math.round(b.x)!==tx||Math.round(b.y)!==ty||d.state.origin!==from||q.keep!==from||q.dest!==to||q.kind==='escort'&&(!Array.isArray(q.route)||q.route.length!==2||q.route[0]!==from||q.route[1]!==to))throw Error('Invalid escort road')
  if(q.kind==='ember'){
   const easy=d.ratings===0,span=easy?8:6,cast=q.phase===4?span-2:span,rest=q.phase===3,warning=q.phase===2||q.phase===4&&q.round===2
   if(q.until!==90||!bounded(d.time,0,90)||d.time>=90||!integer(q.phase,1,4)||!integer(q.round,0,3)||!integer(q.boon,0,2)||!integer(q.seals,1,easy?3:2)||!bounded(q.hp,0,90)||!q.hp||!integer(q.shield,-1,1)||!integer(q.target,-1,1))throw Error('Invalid Titan')
   if(warning?q.target<0:q.target!==-1||q.shield!==-1)throw Error('Invalid mark')
   if(warning||rest){
    if(!bounded(q.due,d.time,d.time+(rest?4:cast)+.00001)||q.due<=d.time||q.due+1e-6<q.round*span+(rest?4:cast)+(q.phase===4?4:0))throw Error('Invalid cast')
   }else if(q.due!==0)throw Error('Invalid cooldown')
   if(q.seals<(easy?3:2)-q.round||q.phase===4&&q.round===2&&q.hp+1e-6<30-(cast-q.due+d.time)*(q.boon===2?6:3))throw Error('Invalid seal history')
   if(q.phase===1&&(q.round||q.hp!==90)||q.phase===2&&(q.round>1||q.hp!==60-15*q.round)||q.phase<3&&q.boon||rest&&(q.round!==2||q.hp!==30)||q.phase===4&&(!q.boon||q.round<2||q.hp>30||q.target===0||d.time<2*span+4||q.round===3&&d.time<3*span+2))throw Error('Invalid phase')
  }else if(q.max!==64||!bounded(q.hp,0,64)||q.hp===0||q.until!==150||!bounded(d.time,0,150)||d.time>=150||!bounded(q.progress,0,Math.min(length,11*d.time+.00001))||q.progress>=length||!['waiting','moving','contested'].includes(q.status))throw Error('Invalid convoy')
 }else if(d.custom.challenge!=null||d.state.challenge!=null){const q=d.state.challenge;if(d.version!==7||d.session!=='Skirmish'||d.faction>=4||d.level!==2||(d.sideMission??-1)!==-1||d.custom.challenge!=='defense'||!record(q)||q.kind!=='defense'||!index(q.keep,d.nodes.length)||q.keep!==d.state.origin||!d.nodes[q.keep].castle||q.until!==120)throw Error('Invalid defense challenge')}
 if(d.state.realms!=null&&(!record(d.state.realms)||Object.entries(d.state.realms).some(([key,b])=>
  ![2,4,8,16,32,64,128].includes(+key)||String(+key)!==key||!record(b)||!index(b.nation,8)||
  !optional(b.foe,money)||!optional(b.foeMana,money)||!optional(b.nationalReadyAt,v=>bounded(v,0,1e9+60))||!optional(b.enemyMorale,v=>bounded(v,0,1000)))))throw Error('Invalid realm state')
 if(!d.nodes.every(a=>point(a)&&bounded(a.n,0,1e6)&&bounded(a.cap,.01,1e6)&&integer(a.tier,0,10)&&
  a.extra.length<=32&&a.extra.every(v=>index(v,32))&&optional(a.wallet,money)&&optional(a.foeMana,money)&&
  optional(a.conqueredBiome,v=>index(v,8))&&optional(a.nationalReadyAt,v=>bounded(v,0,1e9+60))&&optional(a.claim,actualSide)&&optional(a.realm,v=>index(v,8))&&optional(a.culture,v=>index(v,8))&&
  optional(a.castle,v=>typeof v==='boolean')&&optional(a.tower,v=>typeof v==='boolean')))
  throw Error('Invalid settlement bounds')
 // Captured route references are index-tagged objects or bounded free
 // points. No invalid index may be silently resolved/filtered after battle().
 const ref=r=>{
  if(!record(r))return false
  const node='node'in r,unit='unit'in r
  return node&&unit?false:node?index(r.node,d.nodes.length):unit?index(r.unit,d.team.length):point(r,8)
 }
 if(!d.team.every(u=>point(u,8)&&actualSide(u.o)&&bounded(u.hp,-1e6,1e6)&&bounded(u.max,.01,1e6)&&
  bounded(u.atk,0,1e6)&&bounded(u.speed,0,1e5)&&bounded(u.range,0,1e5)&&
  u.path.every(ref)&&optional(u.dest,ref)&&optional(u.home,ref)&&
  optional(u.slot,p=>point(p,8))&&optional(u.post,v=>index(v,d.nodes.length))&&
  optional(u.nation,v=>index(v,8))&&optional(u.banner,v=>index(v,8))&&optional(u.converted,v=>typeof v==='boolean')))throw Error('Invalid unit reference')
 if(d.version>=6){
  if(!integer(d.serial,0,1e9)||!integer(d.company,0,1e9)||d.formations.length>1250||d.picked.length>1250||
   !d.picked.every(id=>integer(id,1,d.serial))||new Set(d.picked).size!==d.picked.length||
   !d.team.every(u=>optional(u.company,v=>integer(v,0,d.company))&&optional(u.squad,v=>integer(v,0,d.company))))
   throw Error('Invalid army identifiers')
  const ids=new Set()
  for(const [id,f] of d.formations){
   if(!integer(id,1,d.company)||ids.has(id)||!record(f)||!optional(f.id,v=>v===id)||
    !point(f,8)||!point(f.goal,8)||!integer(f.target,-1,d.nodes.length-1)||
    f.path.length>4096||!f.path.every(p=>point(p,8))||
    !optional(f.slots,a=>Array.isArray(a)&&a.length<=1250&&a.every(p=>point(p,8)))||
    !optional(f.progress,v=>bounded(v,0,1e7))||
    !optional(f.track,a=>Array.isArray(a)&&a.length>0&&a.length<=4096&&a.every((p,k)=>
     point(p,8)&&bounded(p.s,0,1e7)&&(!k||p.s>a[k-1].s&&Math.hypot(p.x-a[k-1].x,p.y-a[k-1].y)>.00001))))
    throw Error('Invalid formation reference')
   ids.add(id)
  }
 }
}
function validateSave(d){
 const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 const list=(a,n)=>Array.isArray(a)&&a.length==n
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)
 if(![5,6,7].includes(d?.version)||!int(d.faction,8)||!int(d.enemy,8)||!int(d.level,24)||!list(d.stock,d.version===7?2:6)||!d.stock.every(Number.isFinite)||(!list(d.route,15)&&!list(d.route,25))||!d.route.every(i=>int(i,8))||!list(d.progress,8)||!d.progress.every(i=>int(i,25))||!list(d.learn,7)||!d.learn.every(l=>int(l.rank,10)&&Number.isFinite(l.xp))||!d.state||!list(d.state.gear,4)||!point(d.view)||!Number.isFinite(d.time)||!Array.isArray(d.nodes)||d.nodes.length>16||d.nodes.length<4||!d.nodes.every(n=>point(n)&&Array.isArray(n.extra))||!Array.isArray(d.team)||d.team.length>1250||!d.team.every(u=>point(u)&&Array.isArray(u.path)&&u.path.length<3000&&int(u.i,13))||!['Story',...modes].includes(d.session))throw Error('Invalid save')
 const side=d.sideMission===undefined?-1:d.sideMission
 if(side!==-1&&(!int(side,sideFields.length)||d.session!=='Story'||d.faction>=4||sideLevels[side]!==d.level))throw Error('Invalid optional mission')
 const compact=side<0&&d.session==='Story'&&compactMissions.includes(d.level)&&d.nodes.length===5
 const baseCount=side<0?baseSites(d.level):sideFields[side].length
 const expectedEnemy=rivalryAt(side,d.faction)?.foe??(side>=0&&sideRealms[side]!==d.faction?sideRealms[side]:d.route[d.level+1])
 const validSide=o=>int(o,3)||(d.session==='Story'&&[4,8,16,32,64,128].includes(o)&&int(d.state.realms?.[o]?.nation,8))
 if((!compact&&d.nodes.length!==baseCount+Number(!!d.nodes.at(-1).tower))||!int(d.ratings,5)||!int(d.custom?.land,8)||!int(d.custom?.house||0,6)||!Array.isArray(d.visited)||!d.journal||!Number.isFinite(d.view.z)||d.view.z<1||d.view.z>3||!Number.isFinite(d.ai)||!Number.isFinite(d.held)||d.team.some(u=>!Number.isFinite(u.hp+u.atk+u.max+u.speed+u.range))||d.nodes.some(a=>!validSide(a.o)||!Number.isFinite(a.n+a.cap+a.tier)))throw Error('Malformed state')
 if(!Array.isArray(d.records)||!list(d.records,8)||d.records.some(v=>!list(v,3))||expectedEnemy!==d.enemy||!(d.sel==null||int(d.sel,d.nodes.length))||!Number.isFinite(d.state.morale)||!Number.isFinite(d.state.rep)||!Number.isFinite(d.state.foe)||!Number.isFinite(d.readyAt))throw Error('Invalid campaign')
 for(const record of d.records){
 if(record[1]){const data=JSON.parse(record[1]);if(!list(data,7)||!data.every(l=>int(l.rank,10)&&Number.isFinite(l.xp)))throw Error('Invalid evolution')}
 if(record[2]&&!(JSON.parse(record[2]) instanceof Object))throw Error('Invalid history')
 }
 if(d.version>=6&&(!Number.isSafeInteger(d.company)||new Set(d.team.map(u=>u.id)).size!==d.team.length||!Array.isArray(d.formations)||!d.formations.every(f=>list(f,2)&&point(f[1])&&point(f[1].goal)&&int(f[1].target+1,d.nodes.length+1)&&Number.isFinite(f[1].angle)&&(!f[1].slots||Array.isArray(f[1].slots)&&f[1].slots.every(point))&&Array.isArray(f[1].path)&&f[1].path.every(point))||!Array.isArray(d.picked)||!Number.isSafeInteger(d.serial)||!d.team.every(u=>int(u.inside+1,d.nodes.length+1)&&Number.isFinite(u.phase)&&Number.isSafeInteger(u.id)&&u.id>0&&u.id<=d.serial&&(!u.slot||point(u.slot)))))throw Error('Invalid army')
 validateSaveBounds(d)
 if(d.medals!==undefined&&!validMedals(d.medals))throw Error('Invalid medals')
 if(d.state.guardian!==undefined&&(side>=0||d.version!==7||d.worldWidth!==640||d.session!=='Story'||!guardianLevels.has(d.level)||!validGuardian(d.state.guardian)))throw Error('Invalid guardian')
 if(d.state.wolves!==undefined&&(side>=0||d.version!==7||d.worldWidth!==640||d.session!=='Story'||!wolfLevel(d.faction,d.level)||!validWolves(d.state.wolves)))throw Error('Invalid wolves')
 return d
}
function migrateSaveWorld(d){
 if(d.worldWidth!==640){
 const scale=p=>{if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)){p.x*=4/3;p.y*=4/3}}
 scale(d.view);d.nodes.forEach(scale)
 for(const [,f] of d.version>=6?d.formations:[]){
  [f,f.goal,...f.path,...f.slots||[],...f.track||[]].forEach(scale)
  if(Array.isArray(f.track))for(const p of f.track)if(Number.isFinite(p.s))p.s*=4/3
  if(Number.isFinite(f.progress))f.progress*=4/3
 }
 for(const u of d.team)[u,u.slot,u.dest,u.home,...u.path].forEach(scale)
 d.worldWidth=640
 }
 return d
}
function restore(raw){
 const d=validateSave(raw)
 const side=d.sideMission===undefined?-1:d.sideMission
 if(d.session==='Story'&&needsShores(d.faction,d.level))return expansion.open()
 const chapterTwo=d.session==='Story'&&d.level>=12
 if(chapterTwo&&!expansion.testing()&&Math.max(progress[d.faction],d.progress[d.faction])<12)throw Error('Chapter I incomplete')
 migrateSaveWorld(d)
 if(chapterTwo)progress[d.faction]=Math.max(progress[d.faction],d.progress[d.faction])
 importMedals(d)
 session=d.session;custom=d.custom;faction=d.faction;route=d.route;pageRealm=faction>>2;chapter=Math.floor(d.level/12)
 legacyFull=side<0&&d.nodes.length>5&&compactMissions.includes(d.level)
 legacyAtlas=!(d.atlas>=2);oldBorders=!(d.atlas>=3)
 legacyRoads=d.roads!==6;oldLayout=d.nodes.length===(side<0?baseSites(d.level):sideFields[side].length);try{battle(d.level,side,true)}finally{oldBorders=false;legacyAtlas=false;oldLayout=false;legacyFull=false;legacyRoads=false}
 if(d.state?.challenge?.kind==='escort'){
  const q=d.state.challenge,road=escortChoice(q.keep)
  if(!road||road.dest!==q.dest||q.progress>=road.route.at(-1).s)throw Error('Incompatible convoy route')
  d.state={...d.state,challenge:{...q,route:road.route}}
 }
 d.nodes.forEach((v,i)=>Object.assign(nodes[i],Object.fromEntries(Object.entries(v).filter(([k])=>k!='__proto__'))))
 for(const a of nodes){
 a.tier=clamp(a.tier,1,3)
 const slots=Array(parcelCount(a)).fill(-1)
 if(Array.isArray(d.nodes[nodes.indexOf(a)].plots)){
  slots.forEach((_,i)=>{if([0,1,2,3,5].includes(a.plots[i]))slots[i]=a.plots[i]})
 }else if(a.build>=0)slots[0]=a.build
 a.plots=slots.map(id=>id===1||id===2?0:id)
 }
 layoutPlots()
 // Restore the final conquered visual state directly, without replaying a
 // conquest or cross-fading from the freshly opened initial map.
 ground=groundBase=fadingGround=null;landKey=''
 const resolve=r=>r==null?null:r.node!=null?nodes[r.node]:r.unit!=null?team[r.unit]:r
 team=d.team
 if(typeof silenceRestoredTroopDeaths==='function')silenceRestoredTroopDeaths(team)
 for(const u of team){if(u.o===1)u.stance=0;restoreMountedSpeed(u)}
 if(d.version>=6){
 serial=d.serial;company=d.company;formations=new Map(d.formations);selectUnits(team.filter(v=>d.picked.includes(v.id)))
 }else for(let u of team){u.id=++serial;u.phase=u.id*2.399963;u.company=0;u.inside=-1}
 if(team.some(v=>!Number.isSafeInteger(v.squad)))organise(team)
 for(const u of team)u.assigned=true
 field=team.filter(v=>!sheltered(v))
 for(let u of team){u.dest=resolve(u.dest);u.home=resolve(u.home);u.path=u.path.map(resolve).filter(Boolean)}
 if(![5,6].includes(d.roads)){
 for(const u of field){
 if(blocked[indexAt(u)])Object.assign(u,walkablePoint(u))
 if(!formations.has(u.company)&&u.dest)u.path=astar(u,u.dest)
 }
 for(const f of formations.values()){
 if(blocked[indexAt(f)])Object.assign(f,walkablePoint(f))
 f.goal=walkablePoint(f.goal);f.path=astar(f,nodes[f.target]||f.goal);f.slots=null;f.track=null;f.progress=0;f.road=f.target>=0||onRoadAt(f.goal.x,f.goal.y)
 }
 }
 const originalDeadline=state.deadline
 state=d.state;if(state.guardian&&!guardianPlacementSafe(state.guardian))delete state.guardian;if(state.wolves&&(!guardianPlacementSafe(state.wolves)||!validWolves(state.wolves)))delete state.wolves;state.deadline??=originalDeadline;state.nextRaid??=d.time+45;state.origin??=nodes.findIndex(a=>a.o==1);stock=d.version===7?d.stock.slice():[d.stock[0],d.stock[3]];time=d.time;held=d.held;readyAt=d.readyAt;ai=d.ai;sel=d.sel;visited=d.visited;view=d.view;run=d.run;lastSight=-1;difficulty.selectedIndex=d.ratings
 progress=progress.map((p,i)=>Math.max(p,d.progress[i]));journal=d.journal
 const localHistory=readRecord('wilds.notes'+faction,{})
 medals[faction].scores.forEach((stars,j)=>{
 if(stars)journal[j]={...(journal[j]||localHistory[j]),stars}
 })
 try{
 progress.forEach((v,i)=>{campaignStore.setItem('wilds.quest'+i,v)
 if(i!=faction&&d.records?.[i])for(let [n,k] of [[1,'skills'],[2,'notes']])if(d.records[i][n]&&!campaignStore.getItem('wilds.'+k+i))campaignStore.setItem('wilds.'+k+i,d.records[i][n])
 })
 if(session=='Story'){campaignStore.setItem('wilds.notes'+faction,JSON.stringify(journal))}
 }catch{}
 dirty=true;sight();ui();book.close();if(!started)playMusic()
}
function saveTab(active){
 notes.textContent=active?'Save your current battle in a slot or export it to a file.':'Campaign progress is saved. Unfinished missions restart from the beginning unless manually saved.'
 for(let id of ['auto','I','II','III']){
 let d
 try{d=validateSave(JSON.parse(campaignStore.getItem(keyOf(id))))}catch{}
 if(active&&!end&&id!='auto')button(choices,'Save '+id,()=>saveGame(id))
 button(choices,'Load '+id+(d?' · '+factions[d.faction]+' · '+d.date:' · Empty'),()=>restore(d),!!d)
 }
 if(active&&!end)button(choices,'Export JSON',()=>{
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(capture())],{type:'application/json'}));a.download='Crown-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 })
 button(choices,'Import JSON',()=>uploadSave.click())
}
uploadSave.onchange=async()=>{
 try{const f=uploadSave.files[0];if(f.size>8000000)throw Error();restore(JSON.parse(await f.text()))}
 catch{logline.textContent='Invalid or incompatible save.'}
 uploadSave.value=''
}
