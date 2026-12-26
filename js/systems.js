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
 loadLand(scene);stock[0]+=260+(decree(0)?60:0);ai=session==='Story'&&level===0?32/mod():12
 state={origin:sel,nextRaid:Math.max(38,65/mod()-level),exp:0,foe:100,nextWave:12,wave:0,peace:0,rep:0,morale:80,tech:0,loss:0,gear:[0,0,0,0],trade:false,choice:0,allies:false,scout:0,used:0,alert:'',until:0}
 // Unassigned campaign sites wear the defending realm's colors from turn one.
 if(session==='Story')for(const a of nodes)if(a.o===0&&!a.ruin){a.o=2;a.realm=enemy}
 if(session==="Story"){
 frontierCourts()
 state.deadline=missionDeadline();prepareStarGoals()
 if(!resumeSaved)adjustStartingTerritory()
 }
 for(let a of nodes){a.extra=[];a.heat=0}
 try{journal=JSON.parse(campaignStore.getItem('wilds.notes'+faction))||{}}catch{}
 if(session!='Story'){
 stock=stock.map(n=>n*custom.rich)
 }
 if(session=='Sandbox')stock.fill(9999)
 if(session=='Custom Battle'){
 let candidates=nodes.filter(n=>n.o==2).sort((a,b)=>Number(b.castle)-Number(a.castle))
 for(let i=0;i<custom.count;i++){
 let n=candidates[i]||nodes.find(a=>!a.castle&&!a.tower&&a.o!=2&&a!=nodes[sel]);if(!n)break;n.o=2
 n.command=i+1;n.realm=[enemy,...factions.map((_,j)=>j).filter(j=>j!=enemy&&j!=faction)][i];n.castle=true;n.tower=false;n.plots=Array(parcelCount(n)).fill(-1);n.wallet=150;n.cap=60;n.n=26
 }
 }
 if(waveMode()){for(let a of nodes)if(a.o==2){a.o=0;a.n=6}}
 if(session=='Story'&&level%2==1){
 const fort=nodes.find(a=>a.castle&&a.o==2)
 const royal=faction<4&&level===11&&(typeof sideMission==='undefined'||sideMission<0)
 const boss=spawn(fort,royal?3:[0,2,8,3,9,10,11,12][enemy])
 if(royal){boss.banner=3;fort.realm=3;boss.nation=3}
 Object.assign(boss,{boss:true,title:royal?'Varkhul':enemy===3&&level<12?(level<6?'Morga':'Seneth'):wardens[enemy],max:32+level*4,hp:32+level*4,atk:3+level*.38,speed:14,ability:7})
 }
 nameSettlements();visited=nodes.map(a=>a.o===1);chapterQuest();sight()
}
function alertGame(text){state.alert=text;state.until=time+4}
// Per-second settlement income. Both treasuries use the same rates.
const mageIncome=a=>operational(a)?2*Number(!!a.tower)+Number(a.extra.includes(5)):0
function yieldAt(a,i){
 if(!operational(a))return 0
 const base=i===0?(a.castle?3:a.tower?1:2):Number(a.castle)+mageIncome(a)
 const plots=2*built(a,i===0?0:3)
 const extra=i===0?Number(a.extra.includes(3)):(a.extra.includes(7)?.8:0)
 const multiplier=(i===0&&a.o===1&&decree(2)?1.15:1)*(1+(a.tier-1)*.65)
 return (base+plots+extra)*multiplier
}
function passiveBonus(i){return i===0?(state.trade?.8:0):((state.trade?.16:0)+(state.branch===2?.5:0))}
function incomeRate(i){return owned().reduce((sum,a)=>sum+yieldAt(a,i),passiveBonus(i))}
function upkeep(dt){

 for(let u of team){
 if(u.hp<=0)continue

 if(sheltered(u))continue
 if(u.regen>time)u.hp=Math.min(u.max,u.hp+dt*1.6)
 if(state.peace<=time&&u.boss&&time>=u.ability&&u.hp>0){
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
 const column=raiseCompany({...origin,o:2},enemy,(state.wave+j)%7,false)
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
 return 180+Math.max(0,nodes.length-5)*20+nodes.filter(a=>a.castle&&a.o!==1).length*6+Object.keys(state.realms||{}).length*10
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
function adjustStartingTerritory(){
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
