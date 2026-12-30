const regions=['Primordial Forest','Frozen Kingdom','Spirit Desert','Dark Marsh','Volcanic Reach','Magic Archipelago','Crystal Mountains','Ancient Citadel']
const wardens=['Thornheart','Winter Maw','Glass Fang','Mire King','Ash Titan','Leviathan','Ruby Talon','The Last Oracle']
const climate=['Rain','Snow','Dust','Mist','Embers','Squall','Leaves','Starlight']
const elements=['Water','Earth','Frost','Earth','Venom','Arcane','Fire','Iron','Venom','Iron','Water','Fire','Arcane']
const sitesList=['Barracks','Academy','Forge','Treasury','Warehouse','Magic tower','Training hall','Altar','Portal']
const rarities=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Divine']

const styles=['Greenwatch','Glacial lore','Dune steel','Soul drain','Molten core','Ocean song','Skycraft','Star charts']
const stories=[
 ['At first light','The village sent a rider. We can still reach them.'],
 ['Broken gates','Their champion waits behind the wall. Save your strongest spell.'],
 ['The long road','Scouts have lost the trail. Visit the settlements before dusk.'],
 ['Crown of thorns','Their archers command the pass. Draw them out.'],
 ['Silent banners','Our allies need supplies. Keep the markets standing.'],
 ['The black gate','Only the gatekeeper stands between us and the sea.'],
 ['Landfall','Hold the crossroads while the fleet unloads.'],
 ['High tide','We have one chance to take the capital.'],
 ['A divided realm','Raise our colors over seven sites in ten.'],
 ['The red oath','Break the siege before their reinforcements arrive.'],
 ['The watch','The old keep must stand until our signal fires burn.'],
 ['Seat of power','Overrun the keep. We must hold it against the counterattack.'],
 ['Sky bridge','Our last convoy is crossing. Protect the central tower.'],
 ['The final bell','Defeat the guardian and claim the throne.']
]
let session='Story',state,custom={rich:1,count:1,land:0},journal={},scene=0
const mod=()=>[.72,1,1.18,1.37,1.62][difficulty.selectedIndex]||1
const owned=()=>nodes.filter(a=>a.o==1)
const has=n=>nodes.some(a=>a.o==1&&a.extra?.includes(n))
const capacity=()=>1400+owned().length*55+owned().filter(n=>n.extra.includes(4)).length*300
const waveMode=()=>session=='Survival'||session=='Endless'
function worldStart(resumeSaved=false){
 combatUntil=-1;makeGrid();scene=session=='Story'?enemy:custom.land
 loadLand(scene);if(session==='Tutorial')stock[0]+=260;ai=session==='Story'&&level===0?50/mod():12
 state={origin:sel,nextRaid:Math.max(38,65/mod()-level),exp:0,foe:100,nextWave:12,wave:0,peace:0,rep:0,morale:80,tech:0,loss:0,gear:[0,0,0,0],trade:false,choice:0,allies:false,scout:0,used:0,alert:'',until:0}
 // Unassigned campaign sites wear the defending realm's colors from turn one.
 if(session==='Story')for(const a of nodes)if(a.o===0&&!a.ruin){a.o=2;a.realm=enemy}
 if(session==="Story"){
 frontierCourts()
 state.deadline=missionDeadline();prepareStarGoals()
 if(!resumeSaved){prepareRoyalFinale();adjustStartingTerritory();
 if(decree(0))state.treasuryReward=true;
 // Keep the first levy window viable after reducing the player opening
 // purse; normal income, recruit pricing, AI choices and raids thereafter remain.
 // Dawn Ridge Easy uses the early campaign levy window on new starts only.
 if(faction===6&&level===2&&sideMission<0&&difficulty.selectedIndex===0)ai=42/mod()
 if(faction<4&&level<12&&sideMission<0){
  // The first mission recruits early and marches without player input.
  if(level===0){ai=24/mod();state.nextRaid=48/mod()}
  else if(level===1&&faction===2)state.nextRaid+=30
  else if(level>0)ai=(faction===3&&level<=2?65:42)/mod()
 }
 if(faction<4&&level>=2&&level<12&&(typeof sideMission==='undefined'||sideMission<0)&&owned().length<=3){
  state.crownSupply=true;state.nextRaid+=owned().length===1?22:owned().length===2?14:7
  if(state.realms)for(const rival of Object.values(state.realms))rival.nextRaid+=14
 }
 }
 }
 for(let a of nodes){a.extra=[];a.heat=0}
 try{journal=JSON.parse(campaignStore.getItem('wilds.notes'+faction))||{}}catch{}
 if(session!='Story'){
 stock[1]*=custom.rich
 // Optional resource presets are intentional; both sides receive the same setting.
 if(session!=='Tutorial'){stock[0]*=custom.rich;state.foe=stock[0]}
 }
 if(!resumeSaved&&session==='Skirmish'&&custom.challenge==='defense')prepareDefenseChallenge()
 if(!resumeSaved&&session==='Skirmish'&&custom.challenge==='ember'){
  if(!prepareEscortChallenge())throw Error('Missing shrine')
  state.challenge=newEmber(state.origin,state.challenge.dest)
  ai=22/mod();state.nextRaid=35/mod()
  state.alert='Send guards to the shrine to break the ward.'
 }
 if(!resumeSaved&&session==='Skirmish'&&custom.challenge==='escort'){
  if(!prepareEscortChallenge())throw Error('No connected escort road')
  if(difficulty.selectedIndex>0)stageConvoyPatrol(state.challenge)
 }
 if(session=='Sandbox')stock.fill(9999)
 if(session=='Custom Battle'){
 let candidates=nodes.filter(n=>n.o==2).sort((a,b)=>Number(b.castle)-Number(a.castle))
 for(let i=0;i<custom.count;i++){
 let n=candidates[i]||nodes.find(a=>!a.castle&&!a.tower&&a.o!=2&&a!=nodes[sel]);if(!n)break;n.o=2
 n.command=i+1;n.realm=[enemy,...factions.map((_,j)=>j).filter(j=>j!=enemy&&j!=faction)][i];n.castle=true;n.tower=false;n.plots=Array(parcelCount(n)).fill(-1);n.wallet=stock[0];n.cap=60;n.n=26
 }
 }
 if(waveMode()){for(let a of nodes)if(a.o==2){a.o=0;a.n=6}}
 if(session=='Story'&&level%2==1&&!(!resumeSaved&&faction<4&&level<12&&(typeof sideMission==='undefined'||sideMission<0))){
 const fort=nodes.find(a=>a.castle&&a.o==2)
 const royal=faction<4&&level===11&&(typeof sideMission==='undefined'||sideMission<0)
 const boss=spawn(fort,royal?3:[0,2,8,3,9,10,11,12][enemy])
 if(royal){boss.banner=3;fort.realm=3;boss.nation=3}
 // A named warden keeps its existing combat record/classes, but new
 // encounters must not display the retired generic slime/wolf portraits.
 if(!royal&&(boss.i===0||boss.i===2))boss.skin=nationalSkin(enemy,2)
 Object.assign(boss,{boss:true,title:royal?'Varkhul':enemy===3&&level<12?(level<6?'Morga':'Seneth'):wardens[enemy],max:32+level*4,hp:32+level*4,atk:3+level*.38,speed:14,ability:7})
 }
 nameSettlements();visited=nodes.map(a=>a.o===1);chapterQuest();sight()
}
// The defender holds the original castle for two minutes. Both sides start
// at 100 gold; modest support helps a single keep withstand actual raids.
function prepareDefenseChallenge(){
 state.challenge={kind:'defense',keep:state.origin,until:120}
 for(const [i,a] of nodes.entries()){a.o=i===state.origin?1:2;a.realm=i===state.origin?faction:enemy}
 ai=12/mod();state.nextRaid=28/mod()
 state.alert='Recruit and defend your castle until the timer ends. If its walls fall, you lose.';state.until=8
}
function defenseChallengeOutcome(){
 const q=state.challenge
 if(q?.kind!=='defense')return null
 const keep=nodes[q.keep]
 if(!keep||keep.o!==1||keep.ruin||keep.n<=0)return false
 return time>=q.until?true:null
}
// Escort trials use the existing road centreline, never a straight-line shortcut.
// The convoy's progress is distance in world units, independent of lane tessellation.
function escortTrack(points,startInset=55,endInset=32){
 const path=[]
 for(const p of points){
  const prev=path.at(-1),d=prev?dist(prev,p):0
  if(prev&&d<.0001)continue
  path.push({x:p.x,y:p.y,s:prev?prev.s+d:0})
 }
 const length=path.at(-1)?.s||0,end=length-endInset
 if(end-startInset<24)return null
 const first=escortPosition({route:path,progress:startInset}),last=escortPosition({route:path,progress:end})
 return [{...first,s:0},...path.filter(p=>p.s>startInset&&p.s<end).map(p=>({...p,s:p.s-startInset})),{...last,s:end-startInset}]
}
function escortPosition(q){
 const route=q.route,d=Math.max(0,Math.min(q.progress,route.at(-1).s))
 let lo=0,hi=route.length-1
 while(hi-lo>1){const mid=(lo+hi)>>1;if(route[mid].s<=d)lo=mid;else hi=mid}
 const a=route[lo],b=route[hi],t=(d-a.s)/(b.s-a.s)
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
}
function escortChoice(keep){
 const options=[]
 for(const [k,[a,b]] of links.entries()){
  if(a!==keep&&b!==keep)continue
  const dest=a===keep?b:a
  if(nodes[dest].castle)continue
  const lane=a===keep?lanes[k]:lanes[k].slice().reverse(),route=escortTrack(lane)
  if(route)options.push({dest,route})
 }
 options.sort((a,b)=>b.route.at(-1).s-a.route.at(-1).s||a.dest-b.dest)
 return options[0]
}
function emberPresent(q){
 const shrine=nodes[q.dest]
 return team.some(u=>u.o===1&&u.hp>0&&(sheltered(u)?u.inside===q.dest:dist(u,shrine)<=38))
}
function newEmber(keep,dest){
 return {kind:'ember',keep,dest,until:90,phase:1,hp:90,seals:difficulty.selectedIndex===0?3:2,
  target:-1,shield:-1,due:0,round:0,boon:0}
}
function emberChoice(q,i){
 if(q.phase===2||q.phase===4&&q.round===2){
  if(i===0||i===1)q.shield=i
 }else if(q.phase===3&&!q.boon&&(i===1||i===2))q.boon=i
}
function emberTick(q,dt){
 if(time>=q.until||[q.keep,q.dest].some(i=>nodes[i].o!==1||nodes[i].ruin||nodes[i].n<=0))return false
 const easy=difficulty.selectedIndex===0
 if(q.phase===1){
  if(emberPresent(q)){
   q.hp=60;q.phase=2;q.target=Math.random()<.5?0:1;q.due=time+(easy?8:6)
  }
 }else if(q.phase===3){
  if(time>=q.due){
   if(!q.boon)q.boon=1
   if(q.boon===1)q.seals=Math.min(easy?3:2,q.seals+1)
   q.phase=4;q.target=1;q.due=time+(easy?6:4)
  }
 }else{
  if(q.phase===4&&emberPresent(q)){
   q.hp=Math.max(0,q.hp-dt*(q.boon===2?6:3))
   if(q.hp<1e-7){q.hp=0;return true}
  }
  if(q.round<3&&time>=q.due){
   const site=nodes[q.target?q.dest:q.keep],blocked=q.shield===q.target
   if(typeof pulse==='function')pulse(site,blocked?'◆':'−'+Math.min(6,Math.max(0,Math.ceil(site.n)-1)),blocked?'#90ffff':'#ff9060')
   if(!blocked){
    site.n-=Math.min(6,Math.max(0,site.n-1))
    if(--q.seals===0)return false
   }
   q.shield=-1;q.round++
   if(q.round===1){q.hp=45;q.target=1-q.target;q.due=time+(easy?8:6)}
   else if(q.round===2){q.hp=30;q.phase=3;q.target=-1;q.due=time+4}
   else{q.target=-1;q.due=0}
  }
 }
 return null
}
function emberOrder(i){
 const q=state?.challenge
 if(q?.kind!=='ember'||end||paused||book.open||options.open)return
 if(i===-1){
  if(q.phase===1||q.phase===4)sendConvoyGuard()
  return
 }
 emberChoice(q,i);dirty=true;ui()
}
function prepareEscortChallenge(){
 const keep=state.origin,chosen=escortChoice(keep)
 if(!chosen)return false
 state.challenge={kind:'escort',keep,...chosen,until:150,hp:64,max:64,progress:0,status:'waiting'}
 for(const [i,a] of nodes.entries()){
  const ally=i===keep||i===chosen.dest;a.o=ally?1:2;a.realm=ally?faction:enemy
 }
 ai=7/mod();state.nextRaid=12/mod()
 state.alert='Send guards from the keep. Stay close and clear enemies before time runs out.';state.until=8
 return true
}
// Two finite starting companies on Normal and above. They use ordinary
// nation stats, squad slots, orders and combat. A restore loads the survivors.
function stageConvoyPatrol(q){
 const keep=nodes[q.keep],base=nodes.find(a=>a.o===2&&a.castle)
 // On Dawn Normal leave the leading patrol slot empty so relief can reach a stalled convoy.
 const leadSlot=faction===0&&difficulty.selectedIndex===1?1:0
 const patrol=Array.from({length:realmCompanySize(enemy,2)-leadSlot},(_,i)=>{
  const u=enlist(base,enemy,2)
  const p=escortPosition({route:q.route,progress:q.route.at(-1).s*.65+(i+leadSlot-2)*3})
  return Object.assign(u,p,{inside:-1,home:null,dest:{...p,roadStop:true},assigned:true})
 })
 organise(patrol)
 const support=Array.from({length:realmCompanySize(faction,1)},()=>enlist(keep,faction,1))
 organise(support)
 for(const u of support){u.assigned=true;enter(u,keep)}
 state.alert='Patrol ahead! Send guards to deliver. The reserve can hold the midpoint or join the guards.'
}
function escortChallengeTick(dt){
 const q=state.challenge
 if(q?.kind!=='escort')return null
 const keep=nodes[q.keep],dest=nodes[q.dest]
 if(!keep||keep.o!==1||keep.ruin||keep.n<=0||!dest||dest.o!==1||dest.ruin||dest.n<=0||q.hp<=0||time>=q.until)return false
 const p=escortPosition(q)
 const next=escortPosition({route:q.route,progress:q.progress+1})
 let escort=0,hostile=0,lead=-34
 for(const u of team){
  if(u.hp<=0||sheltered(u))continue
  const d=dist(u,p)
  if(u.frozen>time)continue
  if(u.o===1&&d<=34){
   escort++
   lead=Math.max(lead,(u.x-p.x)*(next.x-p.x)+(u.y-p.y)*(next.y-p.y))
  }
  else if(u.o>1&&d<=23)hostile++
 }
 if(hostile){
  q.status='contested'
  q.hp=Math.max(0,q.hp-dt*Math.min(9,hostile*2.2)*(escort?.45:1))
  if(q.hp<=0)return false
 }else if(escort){
  q.status='moving'
  q.progress=Math.min(q.route.at(-1).s,q.progress+dt*Math.max(3,Math.min(11,8+(lead+14)*.55)))
 }else q.status='waiting'
 return q.progress>=q.route.at(-1).s?true:null
}
// One standard paid company, or reuse a garrison already at the keep.
function convoyGuards(q,support=false){
 return defenders(nodes[q.keep]).filter(u=>u.o===1&&!!(u.guard&&u.role===1)===support)
}
function convoyVanguard(q){return q.progress===0&&!team.some(u=>u.o===1&&u.hp>0&&!sheltered(u))}
function sendConvoyCover(){
 const q=state.challenge
 if(q?.kind!=='escort'||paused||end||options.open||book.open||nodes[q.keep].o!==1)return
 const support=convoyGuards(q,true)
 if(!support.length)return
 closeMarket();casting=false;selectUnits([])
 const target=convoyVanguard(q)?{...escortPosition({route:q.route,progress:q.route.at(-1).s*.48}),roadStop:true}:nodes[q.dest]
 marchUnits(support.filter(u=>u.squad===support[0].squad),target)
 dirty=true;ui()
}
function sendConvoyGuard(){
 const q=state.challenge
 if(!['escort','ember'].includes(q?.kind)||paused||end||options.open||book.open||nodes[q.keep].o!==1)return
 closeMarket();sel=q.keep;casting=false
 let guards=convoyGuards(q)
 if(!guards.length){levy(0);guards=convoyGuards(q)}
 if(!guards.length){alertGame('Need gold or squad space.');return}
 selectUnits([])
 marchUnits(guards.filter(u=>u.squad===guards[0].squad),nodes[q.dest])
 dirty=true;ui()
}
function alertGame(text){state.alert=text;state.until=time+4}
// Per-second settlement income. Both treasuries use the same rates.
const mageIncome=a=>operational(a)?2*Number(!!a.tower)+Number(a.extra.includes(5)):0
function crownRelief(){return state.crownSupply&&nodes[state.origin]?.o===1&&owned().length<6?Math.max(0,6-owned().length):0}
function yieldAt(a,i){
 if(!operational(a))return 0
 const base=i===0?(a.castle?3:a.tower?1:2):Number(a.castle)+mageIncome(a)
 const plots=2*built(a,i===0?0:3)
 const extra=i===0?Number(a.extra.includes(3)):(a.extra.includes(7)?.8:0)
 const multiplier=(i===0&&a.o===1&&decree(2)?1.15:1)*(1+(a.tier-1)*.65)
 return (base+plots+extra)*multiplier+(a===nodes[state.origin]&&a.o===1&&i===0?crownRelief()+(state.challenge?.kind==='defense'?3:0):0)
}
function passiveBonus(i){return i===0?(state.trade?.8:0):((state.trade?.16:0)+(state.branch===2?.5:0))}
function incomeRate(i){return owned().reduce((sum,a)=>sum+yieldAt(a,i),passiveBonus(i))}
function upkeep(dt){
 royalFinaleTick()

 for(let u of team){
 if(u.hp<=0)continue

 if(sheltered(u))continue
 if(u.regen>time)u.hp=Math.min(u.max,u.hp+dt*1.6)
 if(!u.royalBoss&&state.peace<=time&&u.boss&&time>=u.ability&&u.hp>0){
 u.ability=time+9
 for(let v of team)if(v.o!==u.o&&!sheltered(v)&&dist(u,v)<46){v.hp-=3;v.slow=3}
 if(u.hp<u.max*.5&&!u.rage){u.atk*=1.5;u.rage=true;u.protect=time+5}
 pulse(u,'Shockwave','#ff8762')
 }
 }
 const cap=capacity()
 if(session!='Sandbox'){
 state.morale=clamp(state.morale+dt*.6,15,100)
 for(const b of Object.values(state.realms||[state]))b.enemyMorale=clamp((b.enemyMorale??80)+dt*.6,15,100)
 }
 for(let i=0;i<2;i++){
  stock[i]+=dt*passiveBonus(i)
  if(session!=='Sandbox')stock[i]=clamp(stock[i],0,cap)
 }
 if(waveMode())state.foe+=dt*12*mod()
 else rivalIncome(dt)
 resolveOrder()
 if(waveMode()&&time>=state.nextWave){
 state.nextWave=time+22;state.wave++
 const origin=nodes[1]
 for(let j=0;j<Math.min(3,1+Math.floor(state.wave/5));j++){
 const active=[1,3,4,5,6]
 const column=raiseCompany({...origin,o:2},enemy,active[(state.wave+j)%active.length],false)
 if(!column.length)break
 for(const u of column)u.atk*=1+state.wave*.08
 deploy(column,origin)
 marchUnits(column,owned()[0]||team.find(v=>v.o==1)||nodes[0])
 }
 alertGame('Wave '+state.wave)
 }

 if(time>=state.scout){state.scout=time+.3;sight();soundscape()
 for(let [i,a] of nodes.entries())if(a.o==1||team.some(u=>u.o==1&&dist(a,u)<56))visited[i]=true}
}
function damageOf(u,t){
 const magic=[0,5,6,10,12].includes(u.i),e=elements[u.i]
 let d=u.atk*combatFactor(u,t),def=t.hp!=null?(magic?[2,5,10,12]:[3,7,9]).includes(t.i)?.21:.06:t.castle?.08*t.tier:0
 if(t.nation===0)def+=.18
 if(u.nation===4&&t.castle!=null)d*=1.55
 if(u.nation===5&&Math.abs(u.y-waterY(u.x))<28)d*=1.3
 if(t.hp!=null&&elements[t.i]==e)def+=.15
 if(t.protect>time)def+=.32
 if(t.hp!=null&&forest[indexAt(t)]&&u.range>25)def+=.12
 if(u.o==1){
 d*=(.7+state.morale*.004)*(decree(5)?1.12:1)
 d*=1+state.gear[magic?3:0]*.05+(has(magic?1:2)?.16:0)+state.tech*.045
 if(state.gear.every(v=>v))d*=1.12

 }else{d*=1+(mod()-1)*.5;def+=state.gear[1]*.03}
 if(Math.random()<.08+(u.o==1?state.gear[2]*.02:0)){d*=1.65;pulse(u,'Critical','#ffcf59')}
 return Math.max(.4,d*(1-Math.min(.72,def)))
}
function strategy(){
 if(session=='Sandbox'||waveMode()||state.peace>time){ai=time+1;return}
 if(session=='Custom Battle'){councilAI();return}
 for(const [id,budget] of Object.entries(state.realms||{2:state})){
  developRealm(null,budget,'foe',+id)
  commander(+id,budget)
 }
 ai=time+(ai-time)/mod()

}
function clockText(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function missionDeadline(){
 const original=180+Math.max(0,nodes.length-5)*20+nodes.filter(a=>a.castle&&a.o!==1).length*6+Object.keys(state.realms||{}).length*10
 return session==='Story'?Math.ceil(original*1.25/5)*5:original
}
// The larger Chapter I Wilds maps allow a limited recovered village breach.
// Keep older in-progress battles, optional missions and DLC rules unchanged.
function prepareStarGoals(){
 if(session!=='Story'||faction>=4||level>=12||sideMission>=0||nodes.length<8)return
 state.villageAllowance=nodes.length>=11?2:1
 state.villageLosses=0
}
function trackedVillageLosses(){
 return (state.villageAllowance===1||state.villageAllowance===2)&&Number.isInteger(state.villageLosses)&&state.villageLosses>=0
}
function starGoals(){
 const limit=state.deadline??(state.deadline=missionDeadline())
 const safe=trackedVillageLosses()?state.villageLosses<=state.villageAllowance:!state.villageLost
 return [Math.round(time*1000)/1000<=limit,safe]
}
function starGuide(finished=false){
 const [fast,safe]=starGoals()
 const protection=trackedVillageLosses()?tr('Village losses')+' '+state.villageLosses+'/'+state.villageAllowance:tr('No village lost')
 const status=ok=>tr(ok?(finished?'Met':'On track'):'Missed')
 return tr('Win for 1★')+' · '+tr('Time limit')+' '+clockText(state.deadline)+' (1★ · '+status(fast)+') · '+protection+' (1★ · '+status(safe)+')'
}
function missionScore(){
 return 1+starGoals().filter(Boolean).length
}
// missionScore() remains the award calculation. The battle HUD only
// shows a possible total until victory, never already-earned stars.
function battleStarLabel(finished=false,won=false){
 return tr(finished?'Earned':'Up to')+' '+(finished&&!won?0:missionScore())+'★'
}
function battleStarDetails(finished=false,won=false){
 return battleStarLabel(finished,won)+' · '+starGuide(finished)
}
function report(){
 const k=missionScore(),gain=addMedals(faction,level,k)
 if(typeof recordSwiftVictory==='function')recordSwiftVictory()
 const sideOrder=state.orderWon||contract().done
 journal[level]={order:!!(sideOrder||journal[level]?.order),stars:medals[faction].scores[level],choice:state.choice,best:Math.min(time,journal[level]?.best??Infinity)}
 try{campaignStore.setItem('wilds.notes'+faction,JSON.stringify(journal))}catch{}
 return (sideOrder?' · Order fulfilled':'')+' · '+clockText(time)+' · '+tr('Earned')+' '+'★'.repeat(k)+'☆'.repeat(3-k)+' · +'+gain+' ★ · '+starGuide(true)
}

// Opening ownership is assigned only after the authored road graph and realm
// borders exist. Never move a site, change its role, remove a home castle or
// transfer an isolated interior parcel. A challenge replay starts this way;
// loading a saved battle keeps its existing map state and medal deadline.
// Curated zero-based campaign levels. Values select the first or second
// eligible edge village in descending route distance from home. Paired
// Normal/Hard play probes ruled out other boundaries. No new map geometry.
const openingTransfers=[
 {11:1,22:1},
 {5:0,11:0,22:1},
 {2:0,3:0,5:0,9:0,11:0,14:0,20:0,22:0},
 {2:0,9:0,11:1,14:0,22:1},
 {2:0},
 {9:0,22:0},
 {10:0,21:0,22:1},
 {12:1,21:1,22:0}
]
// Royal missions are a presentation/combat overlay, never a layout input.
// Legacy in-progress battles have no royal state and retain their old rules.
function prepareRoyalFinale(){
 if(session!=='Story'||(typeof sideMission!=='undefined'&&sideMission>=0))return
 const nation=royalOpponent(level,faction)
 if(nation==null)return
 enemy=nation;route[level+1]=nation;colors[2]=tones[nation];delete state.realms
 const [home,anchor]=campaignBases()
 for(const [i,a] of nodes.entries()){a.o=i===home?1:2;a.realm=i===home?faction:nation}
 const two=faction===0||faction===3&&level>=10
 if(two){
  const extra=nodes.map((a,i)=>({a,i})).filter(({a,i})=>!a.castle&&i!==home).sort((a,b)=>paths[home][a.i].d-paths[home][b.i].d||a.i-b.i)[0]
  if(extra){extra.a.o=1;extra.a.realm=faction}
 }
 state.royal={nation,status:0,anchor}
 state.deadline=missionDeadline()+45
}
const royalBossTitles=['Thornheart','Winter Maw','Glass Fang','Varkhul']
const royalBossColors=['#edc86a','#9be9ff','#ffc46d','#d5a5ff']
const royalBossAttacks=['Crownquake','Glacial pulse','Glass storm','Void shockwave']
function royalVictoryAllowed(){return !state.royal||state.royal.status===2}
function royalFinaleTick(){
 const r=state.royal
 if(!r||r.status===2)return
 if(r.status===0){
  const remaining=nodes.map((a,i)=>({a,i})).filter(({a})=>a.o>1&&!a.ruin)
  if(remaining.length>1)return
  // Rebuild can capture two contested sites in one tick. Remember the final
  // anchor; even simultaneous loss cannot bypass or duplicate the encounter.
  const last=remaining[0];if(last)r.anchor=last.i
  const site=nodes[r.anchor];if(!site)return
  const n=r.nation,u=spawn({...site,o:2},[7,7,8,3][n])
  const hp=Math.round(([154,164,158,174][n])*([.88,1,1.08,1.16,1.24][typeof difficulty==='undefined'?1:difficulty.selectedIndex]||1))
  Object.assign(u,{...siegePosition(u,site),home:null,boss:true,royalBoss:true,guard:true,nation:n,banner:n,role:2,skin:18+n*3+2,title:royalBossTitles[n],max:hp,hp,atk:[6,5.7,6.1,6.4][n],range:24,speed:19,ability:time+5,royalPhase:1})
  r.status=1;r.id=u.id;dirty=true;alertGame(u.title+' · '+'Defeat the royal champion');pulse(u,u.title,royalBossColors[n]);return
 }
 const u=team.find(v=>v.id===r.id&&v.royalBoss)
 if(!u||u.hp<=0){r.status=2;dirty=true;alertGame(royalBossTitles[r.nation]+' · '+'Defeated');return}
 const phase=u.hp>u.max*.66?1:u.hp>u.max*.33?2:3
 if(phase!==u.royalPhase){u.royalPhase=phase;u.protect=time+1.3;u.ability=Math.min(u.ability,time+2);pulse(u,phase===2?'II':'III',royalBossColors[r.nation]);if(typeof bossCombatCue==='function')bossCombatCue(u,'royal-phase');dirty=true}
 if(state.peace>time)return
 if(time>=u.ability&&!u.royalCast){u.royalCast=time+1.05;pulse(u,royalBossAttacks[r.nation],royalBossColors[r.nation]);if(typeof bossCombatCue==='function')bossCombatCue(u,'royal-charge')}
 if(u.royalCast&&time>=u.royalCast){
  const radius=30+phase*4
  for(const v of team)if(v.o!==u.o&&v.hp>0&&!sheltered(v)&&dist(u,v)<radius){
   v.hp-=Math.max(1,(3+phase*2)*(1-dist(u,v)/radius*.48));v.hit=.15
   if(r.nation===1)v.slow=Math.max(v.slow||0,2)
   if(r.nation===2)v.poison=Math.max(v.poison||0,1.5)
   if(r.nation===3)u.hp=Math.min(u.max,u.hp+1)
  }
  u.royalCast=0;u.royalImpact=time+0.7;if(typeof bossCombatCue==='function')bossCombatCue(u,'royal-impact');u.ability=time+Math.max(5,9-phase);pulse(u,royalBossAttacks[r.nation],royalBossColors[r.nation])
 }
}
// Four reusable washes. Keep the exact outer warning boundary on every tier.
const royalWashes=new Map()
function royalWash(tone){
 if(!royalWashes.has(tone)){
  const tile=document.createElement('canvas');tile.width=tile.height=256
  const g=tile.getContext('2d'),wash=g.createRadialGradient(128,128,0,128,128,128)
  for(const [r,a] of [[0,'18'],[.55,'09'],[.81,'22'],[.96,'70'],[1,'00']])wash.addColorStop(r,tone+a)
  g.fillStyle=wash;g.fillRect(0,0,256,256);royalWashes.set(tone,tile)
 }
 return royalWashes.get(tone)
}
function royalBossAura(u){
 if(!u.royalBoss)return
 const tone=royalBossColors[u.nation],r=30+u.royalPhase*4,charging=u.royalCast>time,impact=u.royalImpact>time
 c.save();c.translate(u.x,u.y);c.lineCap='round';c.strokeStyle=tone;c.globalAlpha=.52;c.lineWidth=.85
 c.beginPath();c.ellipse(0,0,9,4,0,0,Math.PI*2);c.stroke()
 if(charging||impact){
  const progress=charging?clamp(1-(u.royalCast-time)/1.05,0,1):clamp(1-(u.royalImpact-time)/.7,0,1)
  const radius=charging?r:Math.max(4,r*progress)
  const detailed=quality.value!=='Low',fade=charging?1:1-progress
  c.globalAlpha=fade*(charging?.7+.3*progress:.8)
  if(detailed)c.drawImage(royalWash(tone),-radius,-radius*.65,radius*2,radius*1.3)
  c.beginPath();c.ellipse(0,0,radius,radius*.65,0,0,Math.PI*2)
  if(!detailed){c.globalAlpha=.16*fade;c.fillStyle=tone;c.fill()}
  c.globalAlpha=.84*fade;c.lineWidth=charging?.62:1.25;c.stroke()
  if(detailed){
   c.globalAlpha=.62*fade;c.lineWidth=.36
   c.beginPath()
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    c.moveTo(Math.cos(a+.09)*radius*.9,Math.sin(a+.09)*radius*.585)
    c.ellipse(0,0,radius*.9,radius*.585,0,a+.09,a+Math.PI/4-.09)
   }
   c.stroke()
  }
  c.scale(1,.65);c.fillStyle=tone;c.globalAlpha=.94*fade
  for(let i=0;i<8;i++){
   c.rotate(Math.PI/4)
   const tip=radius*(.85-.035*u.royalPhase)
   c.beginPath();c.moveTo(radius,0);c.lineTo(radius*.91,1.25);c.lineTo(tip,0);c.lineTo(radius*.91,-1.25);c.closePath();c.fill()
  }
 }
 c.restore()
}
function adjustStartingTerritory(){
 if(state.royal)return
 if(session==='Story'&&faction<4&&level<12&&(typeof sideMission==='undefined'||sideMission<0)){
  const home=state.origin,keep=new Set([home]),limit=nodes.length>=11&&(level===8||faction===1&&level===5)?3:2
  // Only sites connected to our home along original links can remain owned.
  while(keep.size<limit){
   const adjacent=[...new Set(links.filter(e=>e.some(i=>keep.has(i))).flatMap(e=>e).filter(i=>!keep.has(i)&&nodes[i].o===1&&!nodes[i].castle))]
   if(!adjacent.length)break
   adjacent.sort((a,b)=>paths[home][a].d-paths[home][b].d||a-b);keep.add(adjacent[0])
  }
  const hostile=nodes.map((a,i)=>({a,i})).filter(({a})=>a.o>1)
  if(!hostile.length)return
  for(const [i,a] of nodes.entries())if(a.o===1&&!keep.has(i)){
   const nearest=hostile.reduce((best,v)=>paths[i][v.i].d<paths[i][best.i].d?v:best)
   a.o=nearest.a.o;a.realm=state.realms?.[a.o]?.nation??nearest.a.realm??enemy
  }
  return
 }

 if(session!=="Story"||level<2||(typeof sideMission!=="undefined"&&sideMission>=0)||smallFront()||nodes.length<9)return
 const choice=openingTransfers[faction]?.[level]
 if(choice==null)return
 const player=owned(),home=nodes[state.origin]
 if(player.length<4||home?.o!==1)return
 const native=landmark(level,faction).realms
 if(native.length===1&&native[0]===faction&&player.length>nodes.length/2&&player.length-1<=nodes.length/2)return
 const adjacent=nodes.map(()=>[])
 for(const [a,b] of links){adjacent[a].push(b);adjacent[b].push(a)}
 const reachable=skip=>{
  const seen=new Set([state.origin])
  for(const i of seen)for(const j of adjacent[i])if(j!==skip&&nodes[j].o===1)seen.add(j)
  return seen
 }
 const connected=reachable(-1)
 const candidates=[]
 for(const [i,a] of nodes.entries()){
  if(a.o!==1||a===home||a.castle||a.tower)continue
  const neighbors=adjacent[i].filter(j=>nodes[j].o>1)
  if(!neighbors.length)continue
  const rest=reachable(i)
  if([...connected].some(j=>j!==i&&!rest.has(j)))continue
  neighbors.sort((x,y)=>paths[i][x].d-paths[i][y].d||x-y)
  candidates.push({i,to:neighbors[0],distance:paths[state.origin][i].d})
 }
 candidates.sort((a,b)=>b.distance-a.distance||a.i-b.i)
 if(!candidates[choice])return
 const {i,to}=candidates[choice],side=nodes[to].o
 nodes[i].o=side;nodes[i].realm=state.realms?.[side]?.nation??nodes[to].realm??enemy
}

// A bit per army lets occupation and first-capture rewards share the same IDs.
function frontierCourts(){
 if(typeof sideMission!=='undefined'&&sideMission>=0)return
 if(wildsMonsterDuel(level,faction)&&enemy===3){
  // Reuse the ordinary two-sided front; keep only the player and Monsters.
  for(const a of nodes)a.realm=a.o===1?faction:enemy
  return
 }
 const rivals=localRivals(level,faction)
 if(rivals.length<2)return
 const nations=[faction,enemy,...rivals.filter(n=>n!==enemy)]
 const seats=smallFront()?[0,1,2]:campaignBases()
 while(seats.length<nations.length){
  const gap=i=>Math.min(...seats.map(j=>paths[i][j].d))
  seats.push(nodes.map((_,i)=>i).filter(i=>!seats.includes(i)).sort((i,j)=>gap(j)-gap(i))[0])
 }
 state.realms={}
 seats.forEach((s,i)=>{
  const side=1<<i
  colors[side]=tones[nations[i]]
  if(i)state.realms[side]={nation:nations[i],foe:100,foeMana:25,nextRaid:state.nextRaid+i*2,enemyMorale:80}
 })
 nodes.forEach((a,i)=>{
  const k=smallFront()?[0,1,2,1,2][i]:seats.reduce((best,s,j)=>paths[i][s].d<paths[i][seats[best]].d?j:best,0)
  a.o=1<<k;a.realm=nations[k]
 })
}
