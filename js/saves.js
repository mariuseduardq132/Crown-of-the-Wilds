const baseSites=j=>[4,6,8,9,9,11,7,8,9,9,10,11,12,13,8,8,9,9,10,10,11,12,12,13][j]
const keyOf=s=>'wilds.v5.'+s
function capture(){
 const ref=v=>v==null?null:nodes.includes(v)?{node:nodes.indexOf(v)}:team.includes(v)?{unit:team.indexOf(v)}:{x:v.x,y:v.y,roadStop:v.roadStop}
 return {version:7,atlas:region.legacy?1:region.oldBorders?2:3,roads:lanes.some(l=>l.start!=null)?6:5,worldWidth:640,medals,serial,company,formations:[...formations],picked:[...picked],date:new Date().toLocaleString(),session,custom,faction,enemy,level,sideMission,route,progress,learn,journal,stock,state,time,ai,held,readyAt,run,sel,visited,view,nodes,ratings:difficulty.selectedIndex,
 team:team.map(({path,dest,home,...u})=>({...u,path:path.map(ref),dest:ref(dest),home:ref(home)})),
 records:factions.map((_,i)=>['quest','skills','notes'].map(k=>campaignStore.getItem('wilds.'+k+i)))}
}
function saveGame(slot,silent=false){
 try{campaignStore.setItem(keyOf(slot),JSON.stringify(capture()));if(!silent){showBook('Saves');logline.textContent='Saved.'}}
 catch{if(!silent)logline.textContent='Storage unavailable. Use Export.'}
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
 if(d.medals!==undefined&&!validMedals(d.medals))throw Error('Invalid medals')
 if(d.state.guardian!==undefined&&(side>=0||d.version!==7||d.worldWidth!==640||d.session!=='Story'||!guardianLevels.has(d.level)||!validGuardian(d.state.guardian)))throw Error('Invalid guardian')
 return d
}
function restore(raw){
 const d=validateSave(raw)
 const side=d.sideMission===undefined?-1:d.sideMission
 if(d.session==='Story'&&needsShores(d.faction,d.level))return expansion.open()
 if(d.worldWidth!==640){
 const scale=p=>{if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)){p.x*=4/3;p.y*=4/3}}
 scale(d.view);d.nodes.forEach(scale)
 for(const [,f] of d.formations||[])[f,f.goal,...f.path,...f.slots||[]].forEach(scale)
 for(const u of d.team)[u,u.slot,u.dest,u.home,...u.path].forEach(scale)
 d.worldWidth=640
 }
 if(d.session==='Story'&&d.level>=12){
 if(!expansion.testing()&&Math.max(progress[d.faction],d.progress[d.faction])<12)throw Error('Chapter I incomplete')
 progress[d.faction]=Math.max(progress[d.faction],d.progress[d.faction])
 }
 importMedals(d)
 session=d.session;custom=d.custom;faction=d.faction;route=d.route;pageRealm=faction>>2;chapter=Math.floor(d.level/12)
 legacyFull=side<0&&d.nodes.length>5&&compactMissions.includes(d.level)
 legacyAtlas=!(d.atlas>=2);oldBorders=!(d.atlas>=3)
 legacyRoads=d.roads!==6;oldLayout=d.nodes.length===(side<0?baseSites(d.level):sideFields[side].length);try{battle(d.level,side,true)}finally{oldBorders=false;legacyAtlas=false;oldLayout=false;legacyFull=false;legacyRoads=false}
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
 const resolve=r=>r==null?null:r.node!=null?nodes[r.node]:r.unit!=null?team[r.unit]:r
 team=d.team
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
 state=d.state;if(state.guardian&&!guardianPlacementSafe(state.guardian))delete state.guardian;state.deadline??=originalDeadline;state.nextRaid??=d.time+45;state.origin??=nodes.findIndex(a=>a.o==1);stock=d.version===7?d.stock.slice():[d.stock[0],d.stock[3]];time=d.time;held=d.held;readyAt=d.readyAt;ai=d.ai;sel=d.sel;visited=d.visited;view=d.view;run=d.run;lastSight=-1;difficulty.selectedIndex=d.ratings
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
