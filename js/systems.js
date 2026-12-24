const regions=['Primordial Forest','Frozen Kingdom','Spirit Desert','Dark Marsh','Volcanic Reach','Magic Archipelago','Crystal Mountains','Ancient Citadel']
const wardens=['Thornheart','Winter Maw','Glass Fang','Mire King','Ash Titan','Leviathan','Ruby Talon','The Last Oracle']
const climate=['Rain','Snow','Dust','Mist','Embers','Squall','Leaves','Starlight']
const elements=['Water','Earth','Frost','Earth','Venom','Arcane','Fire','Iron','Venom','Iron','Water','Fire','Arcane']
const sitesList=['Barracks','Academy','Forge','Mine','Warehouse','Magic tower','Training hall','Altar','Portal']
const rarities=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Divine']
const treaties=['Trade pact','Armistice','Call allies']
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
function worldStart(){
 combatUntil=-1;makeGrid();scene=session=='Story'?enemy:custom.land
 loadLand(scene);stock[0]+=260+(decree(0)?60:0);ai=12;baseKind.value='Castle'
 state={origin:sel,nextRaid:Math.max(38,65/mod()-level),exp:0,foe:85,next:35,nextWave:12,wave:0,peace:0,rep:0,morale:80,tech:0,loss:0,gear:[0,0,0,0],trade:false,choice:0,allies:false,scout:0,used:0,alert:'',until:0}
 // Unassigned campaign sites wear the defending realm's colors from turn one.
 if(session==='Story')for(const a of nodes)if(a.o===0&&!a.ruin){a.o=2;a.realm=enemy}
 for(let a of nodes){a.extra=[];a.heat=0}
 try{journal=JSON.parse(localStorage.getItem('wilds.notes'+faction))||{}}catch{}
 if(session!='Story'){
 stock=stock.map(n=>n*custom.rich)
 }
 if(session=='Sandbox')stock.fill(9999)
 if(session=='Custom Battle'){
 let candidates=nodes.filter(n=>n.o==2).sort((a,b)=>Number(b.castle)-Number(a.castle))
 for(let i=0;i<custom.count;i++){
 let n=candidates[i]||nodes.find(a=>!a.castle&&!a.tower&&a.o!=2&&a!=nodes[sel]);if(!n)break;n.o=2
 n.command=i+1;n.realm=[enemy,...factions.map((_,j)=>j).filter(j=>j!=enemy&&j!=faction)][i];n.castle=true;n.cap=60;n.n=26
 }
 }
 if(waveMode()){for(let a of nodes)if(a.o==2){a.o=0;a.n=6}}
 if(session=='Story'&&level%2==1){
 const fort=nodes.find(a=>a.castle&&a.o==2)
 const boss=spawn(fort,[0,2,8,3,9,10,11,12][enemy])
 Object.assign(boss,{boss:true,title:wardens[enemy],max:32+level*4,hp:32+level*4,atk:3+level*.38,speed:14,ability:7})
 }
 nameSettlements();visited=nodes.map(a=>a.o===1);chapterQuest();sight()
}
function alertGame(text){state.alert=text;state.until=time+4}
const productionRate=.85
const mageIncome=a=>operational(a)?Number(!!a.tower)+Number(a.extra.includes(5)):0
function yieldAt(a,i){return productionRate*baseYield(a,i)+(i===1?mageIncome(a):0)}
function baseYield(a,i){
 if(!operational(a))return 0
 const coins=i===0
 const base=coins?(a.castle?1:3):.24
 const bonus=coins?(built(a,0)*1.5+built(a,2))+(a.extra.includes(3)?1:0)
  :(built(a,3)*1.5+built(a,2)*.4)+(a.extra.includes(7)?.8:0)
 const multiplier=(coins&&a.o===1&&decree(2)?1.15:1)*(1+(a.tier-1)*.65)*(weatherResource()===i?1.35:1)
 return (base+bonus)*multiplier
}
function weatherResource(){return [1,1,0,1,0,0,0,1][scene]}
function passiveBonus(i){return productionRate*(i===0?(state.trade?.8:0):((state.trade?.16:0)+(state.branch===2?.5:0)))}
function incomeRate(i){return owned().reduce((sum,a)=>sum+yieldAt(a,i),passiveBonus(i))}
function upkeep(dt){

 for(let u of team){
 if(u.hp<=0)continue

 if(sheltered(u)){if(operational(nodes[u.inside]))u.hp=Math.min(u.max,u.hp+dt*u.max*(nodes[u.inside].extra.includes(6)?.055:.035));continue}
 if(u.regen>time)u.hp=Math.min(u.max,u.hp+dt*1.6)
 if(state.peace<=time&&u.boss&&time>=u.ability&&u.hp>0){
 u.ability=time+9
 for(let v of team)if(v.o==1&&!sheltered(v)&&dist(u,v)<46){v.hp-=3;v.slow=3}
 if(u.hp<u.max*.5&&!u.rage){u.atk*=1.5;u.rage=true;u.protect=time+5}
 pulse(u,'Shockwave','#ff8762')
 }
 }
 const cap=capacity()
 if(session!='Sandbox'){
 state.morale=clamp(state.morale+dt*.6,15,100)
 }
 for(let i=0;i<2;i++){
  stock[i]+=dt*passiveBonus(i)
  if(session!=='Sandbox')stock[i]=clamp(stock[i],0,cap)
 }
 state.foe+=dt*productionRate*(waveMode()?16:nodes.filter(n=>n.o==2).length*1.85)*mod()
 if(time>=state.next){
 state.next+=40
 const i=weatherResource()
 stock[i]+=24
 alertGame(climate[scene]+' · +24 '+icons[i])
 for(const u of team){
 const region=landAt(u.x,u.y)
 if(region===3||region===4)u.slow=2
 if(region===1||region===5)u.regen=time+4
 }
 }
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
 let d=u.atk,def=t.hp!=null?(magic?[2,5,10,12]:[3,7,9]).includes(t.i)?.21:.06:t.castle?.08*t.tier:0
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
 if(team.some(v=>v.commander&&v.o==1&&dist(v,u)<55))d*=1.15
 }else{d*=mod();def+=state.gear[1]*.03}
 if(Math.random()<.08+(u.o==1?state.gear[2]*.02:0)){d*=1.65;pulse(u,'Critical','#ffcf59')}
 return Math.max(.4,d*(1-Math.min(.72,def)))
}
function strategy(){
 if(session=='Sandbox'||waveMode()||state.peace>time){ai=time+1;return}
 if(session=='Custom Battle'){councilAI();return}
 let forts=nodes.filter(a=>a.o==2)
 if(state.foe>65&&level>=2){
 let site=forts.find(a=>operational(a)&&a.tier<3)
 if(site){site.tier++;site.cap+=10;site.n+=10;site.plots[0]=site.castle?0:2;state.foe-=42}
 }
 commander()
 ai=time+(ai-time)/mod()

}
function clockText(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function starLimits(){
 const fast=180+Math.max(0,nodes.length-5)*20
 return [fast,fast+120]
}
function starGuide(){
 const [fast,normal]=starLimits()
 return '3★ ≤ '+clockText(fast)+' · 2★ ≤ '+clockText(normal)
}
function missionScore(){
 const [fast,normal]=starLimits()
 const elapsed=Math.round(time*1000)/1000
 return 1+Number(elapsed<=normal)+Number(elapsed<=fast)
}
function report(){
 const k=missionScore(),gain=addMedals(faction,level,k)
 journal[level]={stars:medals[faction].scores[level],choice:state.choice,best:Math.min(time,journal[level]?.best??Infinity)}
 try{localStorage.setItem('wilds.notes'+faction,JSON.stringify(journal))}catch{}
 return ' · '+clockText(time)+' · '+'★'.repeat(k)+'☆'.repeat(3-k)+' · +'+gain+' ★'
}
