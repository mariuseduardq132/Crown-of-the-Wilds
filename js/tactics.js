// The class is independent of sprite and squad identity, including imported units.
const classes=['Knight','Archer','Lancer','Defender','Cavalry','Mage','Siege','Healer']
const nativeRoles=[[0,1,0],[2,1,3],[0,1,4],[0,5,3],[0,6,3],[0,1,3],[4,5,6],[2,7,3]]
const classOf=u=>u.engine?6:u.guard&&nativeRoles[u.nation??u.banner]?.[u.role]!=null?nativeRoles[u.nation??u.banner][u.role]:[3,0,4,3,2,5,6,0,2,3,1,4,7][u.i]??0
const opposing=[2,0,4,1,5,3,3,5]
const counters=['Breaks spear lines','Pierces knights','Braces against cavalry','Resists arrows','Hunts casters','Cracks shields','Breaks walls','Mends nearby allies']
const stances=['Ranks','Shield wall','Wedge','Volley']
const stanceTips=['Balanced ranks','−20% incoming damage, −20% speed','+18% melee damage, exposed to arrows','Wide ranks, +15% ranged damage, vulnerable in melee']
const schools=[
 ['Oak guard','Longbow drill',0,1],['Ice points','Snow fletching',2,1],
 ['Dune riders','Viper blades',4,0],['Shadow pact','Blood steel',5,0],
 ['Stone sentries','Powder shot',3,6],['Deck guard','Reef marksmen',3,1],
 ['Ember charge','Ash volley',4,5],['Sun rites','Dawn lances',7,2]]
const policies=['Hold','Skirmish','Raid','Ambush','Siege','Coastal raids','Assault','Support']
const className=u=>classes[classOf(u)]
function doctrineTree(act){
 const row=schools[faction]
 for(let i=0;i<2;i++){
 const role=row[i+2],lvl=state.training?.[role]||0
 act(row[i]+' · '+classes[role]+' '+lvl+'/2 · '+(lvl?'Veterans gain +12% armor':'Gain +12% power'),[55+35*lvl,8+6*lvl],()=>{
 state.training??={};state.training[role]=lvl+1
 },lvl<2&&(!lvl||state.tech>=1))
 }
}
function combatFactor(u,t){
 const role=classOf(u),stance=u.stance||0
 let k=(u.o===1&&state.training?.[role]?1.12:1)
 if(stance===2&&u.range<26)k*=1.18
 if(stance===3&&u.range>=26)k*=1.15
 const season=seasonIndex()
 if(season===0&&u.range>25)k*=.94
 if(season===1&&role===4)k*=1.08
 if(season===2&&t.hp!=null&&forest[indexAt(t)])k*=.92
 if(u.o>1)k*=.7+((state.realms?.[u.o]||state).enemyMorale??80)*.004
 if(u.engine)k*=t.hp==null?1.55:.5
 if(t.hp==null)return k*(role===6?1.45:role===7?.65:1)
 const other=classOf(t)
 if(opposing[role]===other)k*=1.23
 if(other===3&&u.range>25&&role!==5)k*=.84
 if(t.stance===1)k*=.8
 if(t.stance===2&&u.range>=26||t.stance===3&&u.range<26)k*=1.18
 if(t.o===1&&state.training?.[other]===2&&t.veterancy)k*=.88
 if(role===4&&forest[indexAt(u)])k*=.82
 if(role===1&&forest[indexAt(u)])k*=1.12
 if(role===2&&Math.abs(t.y-waterY(t.x))<18)k*=1.12
 return k
}
function experience(u,n){
 if(u.boss||(u.veterancy||0)>=3)return
 u.drill=(u.drill||0)+n
 if(u.drill<12+8*(u.veterancy||0))return
 u.drill=0;u.veterancy=(u.veterancy||0)+1
 u.max+=2;u.hp=Math.min(u.max,u.hp+2);u.atk*=1.08
 pulse(u,u.veterancy===3?'Elite':'Lv '+(u.veterancy+1),'#ffdf75')
}
function fieldMedicine(u){
 if(classOf(u)!==7||time<(u.mendAt||0))return
 u.mendAt=time+2.5
 let best=null
 for(const v of field)if(v.o===u.o&&v!==u&&v.hp>0&&v.hp<v.max&&dist(u,v)<38&&(!best||v.hp/v.max<best.hp/best.max))best=v
 if(best){
 best.hp=Math.min(best.max,best.hp+u.atk*.62*(u.o===1&&state.training?.[7]?1.12:1))
 ray(u.x,u.y,best.x,best.y,'#a4ffbf',true);experience(u,2)
 }
}
function captureBonus(a,side){
 const key=side===1?'morale':'enemyMorale'
 const budget=state.realms?.[side]||state
 budget[key]=Math.min(100,(budget[key]??80)+7)
 if(!a.rewarded)a.rewarded=0
 if(a.rewarded&side)return
 a.rewarded|=side
 for(const u of field)if(u.o===side&&dist(u,a)<48&&u.hp>0){
 experience(u,5)
 if(a.tower)u.protect=time+10
 else if(a.castle)u.haste=time+12
 else u.hp=Math.min(u.max,u.hp+u.max*.25)
 }
 if(side===1)alertGame(a.place+' · +7 morale · '+(a.tower?'Ward 10s':a.castle?'Haste 12s':'Field healing'))
}
function chooseStance(){
 const group=selection()
 const next=((selected.stance||0)+1)%4
 for(const u of group)u.stance=next
 ui()
}
function stanceUI(){
 stanceBtn.hidden=!selected
 if(!selected)return
 const i=selected.stance||0
 stanceBtn.textContent='Lv '+(1+(selected.veterancy||0))+' · '+stances[i]+' ▸'
 stanceBtn.title=stanceTips[i]+' · Click to change formation'
}
const stanceBtn=document.createElement('button')
stanceBtn.id='stanceBtn';stanceBtn.hidden=true;stanceBtn.onclick=chooseStance;fieldTools.append(stanceBtn)

const seasons=['Spring','Summer','Autumn','Winter']
const seasonEffects=['Rain softens ranged hits by 6%','Dry roads favor cavalry by 8%','Forest cover reduces incoming damage by 8%','Cold slows marches by 8%']
function seasonIndex(){return (level+Math.floor(time/90))%4}
function seasonSpeed(){return seasonIndex()===3?.92:1}
function resolveOrder(){
 if(session!=='Story'||state.orderWon||state.nextOrderCheck>time)return
 state.nextOrderCheck=time+1
 const task=contract()
 if(!task.done||task.atVictory)return
 state.orderWon=true;state.morale=Math.min(100,state.morale+10)
 for(const u of team)if(u.o===1&&u.hp>0)experience(u,4)
 alertGame(task.name+' · +10 morale · +4 XP')
}
const traits=[
 [1.12,.96,.96],[.93,1.08,1.04],[.94,1.02,1.12],[.92,1.13,1.02],
 [1.2,1.04,.83],[1.04,.98,1.08],[.9,1.18,.97],[1.06,1.03,.96]
]
function trainSpecialist(u,nation){
 u.nation=nation;u.title=recruitsByRealm[nation][u.i];u.skin=74+nation*7+u.i
 const [life,power,speed]=traits[nation]
 u.hp=u.max=Math.round(u.max*life)
 u.atk*=power;u.speed*=speed
}
function enemyPriority(n,a,rivals,side=2){
 const role=classOf({guard:true,nation:n,role:1})
 const priority=a.tower?[5,18,4,13,0,9,6,19]:a.castle?[9,0,0,3,18,4,15,2]:[0,2,16,6,0,11,0,3]
 let risk=0
 for(const u of rivals)if(u.o!==side&&u.hp>0&&dist(a,u)<55){
 risk+=opposing[classOf(u)]===role?3:opposing[role]===classOf(u)?.6:1.6
 }
 return risk*mod()-priority[n]-built(a,5)*6
}

function fieldGuide(){
 const board=document.createElement('div')
 board.className='fieldGuide'
 for(let i=0;i<8;i++){
 const item=document.createElement('div'),icon=document.createElement('canvas'),text=document.createElement('span')
 icon.width=icon.height=84
 icon.getContext('2d').drawImage(seal(i,faction),0,0,84,84)
 const title=document.createElement('b')
 title.textContent=classes[i]
 text.append(title,document.createTextNode(counters[i]))
 item.append(icon,text);board.append(item)
 }
 choices.append(board)
 const tips=document.createElement('p')
 tips.textContent=stances.map((s,i)=>s+' · '+stanceTips[i]).join('   /   ')
 choices.append(tips)
 notes.textContent=factions[faction]+' · '+nationTraits[faction]+'. Select a squad and click its formation to cycle. Each promotion adds 2 HP and 8% attack. Elite at level 4.'
}
