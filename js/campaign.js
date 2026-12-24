const factions=['Kingdom of Down','Frostveil Elves','Desert Scorpions','Violet Legion'],
tones=['#69f38a','#71dbff','#ffad38','#db8aff'],shades=['#155536','#155987','#974111','#602785'],
units=[['Swordsman','Longbow','Knight'],['Ice Lancer','Elf Archer','Frost Guard'],['Dune Blade','Sand Sniper','Scorpion'],['Goblin Rogue','Warlock','Orc Chief']],
sites=[[[18,22],[35,33]],[[84,20],[65,33]],[[18,73],[36,64]],[[82,72],[65,63]]],
places=[['Down Keep','Oak Pass'],['Frostveil','Ice Crossing'],['Sunspire','Amber Dunes'],['Nightfall','Ash Ridge']]
let faction=0,level=0,enemy=1,route=[],victory=false
factions.push('Ironpeak Hold','Tideborn Court','Emberwing Clan','Astral Order')
tones.push('#ff6858','#32ffd9','#ff9970','#fff198')
shades.push('#85281b','#116575','#91252a','#293478')
places.push(['Ironpeak','Cinder Mine'],['Pearl Keep','Coral Bay'],['Sunroost','Maple Vale'],['Starfall','Moon Gate'])
units.push(['Axeman','Gunner','Ironbreaker'],['Corsair','Tide Hunter','Shellguard'],['Drake Scout','Fire Mage','Lava Golem'],['Sky Lancer','Sun Priest','Paladin'])
spells.push('Forge Fire','Tidal Hymn','Tailwind','Starfall')
spellTips.push('Deal 15 siege damage to enemy buildings','Heal allies and cleanse poison and frost','Allied squads move and attack faster for 10s','Damage and briefly stun enemy troops')
const newArt=new Image(),terrainTwo=new Image()
newArt.onload=()=>{ground=null;dirty=true}
newArt.src='assets/models/units/shores.webp'

let pageRealm=0,chapter=0
function switchRealms(n){
 pageRealm=n;selectRealm()
}
let grouping=false
function factionBonus(u,realm){
 if(realm==4){u.max+=4;u.hp+=4;u.speed*=.85}
 if(realm==5)u.range+=9
 if(realm==6)u.speed*=1.35
 if(realm==7)u.atk*=1.22
}

let held=0,objectiveType=0
function prepareSiege(){
 held=0;objectiveType=level<6?0:[1,2,3,2,1,3,1,2][level-6]
 ai=Math.max(5,10-level*.55)
 if(level>=6){
 stock=[155,46]
 nodes[0].n=38;nodes[1].cap=70;nodes[1].n=32+level
 nodes[4].n=12
 if(level>=10){nodes[3].o=2;nodes[3].n=16}
 }
 goalText()
}
function goalText(){
 objective.textContent=['Conquer the realm','Hold the central keep · '+Math.floor(held)+' / 35s','Take and hold the enemy capital · '+Math.floor(held)+' / 15s','Control 70% of sites · '+Math.floor(held)+' / 25s'][objectiveType]
}
function victoryCheck(dt){
 if(!objectiveType)return false
 const met=objectiveType==1?nodes[4].o==1:objectiveType==2?nodes[1].o==1:nodes.filter(a=>a.o==1).length>=Math.ceil(nodes.length*.7)
 held=met?held+dt:0
 return held>=[0,35,15,25][objectiveType]
}
function commander(){
 ai=time+14
 const forts=nodes.filter(n=>n.o==2)
 if(!forts.length)return
 const pressure=n=>team.reduce((s,u)=>s+(u.o==1&&(u.dest===n||dist(u,n)<52)?u.hp:0),0)
 const strength=n=>n.n+defenders(n).reduce((s,u)=>s+u.hp,0)
 const risk=n=>pressure(n)-strength(n)
 const danger=forts.slice().sort((a,b)=>risk(b)-risk(a))[0]
 const urgency=risk(danger)>0
 const source=forts.filter(operational).sort((a,b)=>
 (defenders(b).length+Number(b.castle)*5-risk(b))-(defenders(a).length+Number(a.castle)*5-risk(a)))[0]
 if(!source)return
 const rank=n=>strength(n)+dist(source,n)/9-(n.tower?8:0)-(objectiveType==1&&n===nodes[4]?24:0)
 const target=urgency?danger:nodes.filter(n=>n.o!==2&&!n.ruin).sort((a,b)=>rank(a)-rank(b))[0]
 if(!target)return
 const ranged=team.filter(u=>u.o===1&&u.range>22).length
 const nation=architecture(source)
 const ready=readyCompanies(source)
 if(ready.length<3)raiseReserve(source,nation,ranged)
 if(target===source||(!urgency&&time<state.nextRaid))return
 const columns=readyCompanies(source)
 if(!columns.length)return
 const count=urgency||level>=9&&columns.length>=3?2:1
 marchUnits(columns.slice(0,count).flat(),target)
 if(!urgency)state.nextRaid=time+Math.max(28,48/mod()-level)

}
function siegeTick(dt){
 if(state.peace>time)return
 for(let a of nodes){
 if(!operational(a))continue
 if((!a.castle||level<2)&&!a.tower&&!a.extra.includes(5)||!a.o||a.n<2||(a.volley||0)>time)continue
 let t=field.filter(u=>u.o!=a.o&&u.hp>0&&dist(a,u)<(a.tier>=2?53:39)).sort((u,v)=>dist(a,u)-dist(a,v))[0]
 if(!t)continue
 a.volley=time+2.3
 t.hp-=a.tier*(a.o==1&&state.branch==1?1.9:1.3);t.hit=.15
 fx.push({x:a.x,y:a.y-20,tx:t.x,ty:t.y,k:colors[a.o],ttl:.35,ranged:true})
 }
}
function atmosphere(){
 c.save()
 const mark=objectiveType==1?nodes[4]:objectiveType==2?nodes[1]:null
 if(mark){
 c.strokeStyle='#ffdb68';c.lineWidth=1.6;c.setLineDash([6,3]);c.lineDashOffset=-time*4
 c.beginPath();c.ellipse(mark.x,mark.y,37,15,0,0,7);c.stroke()
 c.setLineDash([])
 }
 if(["High","Ultra"].includes(quality.value)){
 const tint=['#ffef87','#fff','#ffe896','#c98aff','#ff9d49','#d7ffff','#ff7427','#fff6b8']
 for(let j=0;j<68;j++){
 const x=(j*127.91+time*8+9*Math.sin(time+j))%650,y=(j*53.5+time*(enemy==1||enemy==6?14:-8)%338+338)%338
 const land=landAt(x,y);c.fillStyle=tint[land]
 c.globalAlpha=.55+.32*Math.sin(time*2+j)
 c.beginPath();c.ellipse(x,y,land==6?1.8:.8,.67,time+j,0,7);c.fill()
 }}
 c.restore()
}

let progress=factions.map((_,i)=>{try{return Number(localStorage.getItem('wilds.quest'+i))||0}catch{return 0}})
function screenOf(el){queueMicrotask(ambience);for(let e of [home,campaigns,world,game])e.hidden=e!==el}
function selectRealm(){
 screenOf(campaigns); flags.replaceChildren()
 flags.classList.toggle('east',pageRealm==1)
 Array.from(continents.children).forEach((el,i)=>el.classList.toggle('current',i==pageRealm))
 factions.forEach((f,i)=>{if((i>>2)!=pageRealm)return
 let b=document.createElement('button');b.className='flag'
 b.style.cssText='--tone:'+tones[i]+';--shade:'+shades[i]+';--offset:'+(i%4)*100/3+'%'
 b.innerHTML='<div class=portrait></div><span>0'+(i+1)+' · '+['HUMANS','ICE ELVES','SCORPIONS','MONSTERS','DWARVES','SIRENS','EAGLES','OWLS'][i]+'</span><b>'+f+'</b><p>'+['Northwest','Northeast','Southwest','Southeast'][i%4]+'　◆　'+progress[i]+' / 14</p>'
 b.onclick=()=>{faction=i;showWorld()};flags.append(b)
 })
}
function showWorld(ch=progress[faction]>=6?1:0){
 if(typeof ch!='number')ch=progress[faction]>=6?1:0
 screenOf(world);chapter=ch
 const circle=[0,1,3,2],startIdx=circle.indexOf(faction%4),homeBase=faction<4?0:4
 const rivals=[1,2,3,4,5,6,7].map(d=>circle[(startIdx+d)%4]+(d<4?homeBase:4-homeBase))
 route=[faction,...rivals.flatMap(n=>[n,n])]
 const done=progress[faction]
 realmTitle.textContent=factions[faction]+' · '+(done==14?'Complete':done+' / 14')
 march.textContent=done==14?'Replay 1':'Mission '+(done+1)+' ›'
 march.onclick=()=>battle(done%14)
 atlas.classList.toggle('distant',!!homeBase!==!!ch)
 chapters.replaceChildren()
 for(let i=0;i<2;i++){
 let b=document.createElement('button')
 b.textContent=(i?'II · ':'I · ')+((!!homeBase!==!!i)?'The Far Shores':'The Wilds')+(i&&done<6?' · Win 6':'')
 b.disabled=i==1&&done<6;b.classList.toggle('current',ch==i)
 b.onclick=()=>showWorld(i);chapters.append(b)
 }
 const shopLink=document.createElement('button')
 shopLink.id='openGuildBtn';shopLink.textContent='Unlock recruits · '+balance(faction)+' ★';shopLink.onclick=openGuild;chapters.append(shopLink)
 const seat=button(chapters,'Council',openCourt);seat.id='courtBtn' 
 const nums=ch?[7,8,9,10,11,12,13,14]:[0,1,2,3,4,5,6]
 const locate=j=>sites[route[j]%4][j%2]
 // Rounded trails with a dark underlay for legibility on snow and sand.
 const trail=nums.map((j,i)=>{
  const [x,y]=locate(j)
  if(!i)return 'M'+x+' '+y
  const [px,py]=locate(nums[i-1])
  const bend=(i%2?1:-1)*Math.min(5,Math.hypot(x-px,y-py)*.12)
  return 'Q'+((x+px)/2+bend)+' '+((y+py)/2-bend*1.6)+' '+x+' '+y
 }).join(' ')
 atlas.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="'+trail+'" fill="none" stroke="#351f11aa" stroke-width=".92"/><path d="'+trail+'" fill="none" stroke="#ffda86" stroke-width=".53" stroke-linecap="round" stroke-dasharray=".32 1.22"/></svg>'
 for(let j of nums){
 let b=document.createElement('button'),[x,y]=locate(j),f=route[j]
 b.className='pin'+(j==done+1?' active':'');b.disabled=!j||j>done+1
 b.style.cssText='left:'+x+'%;top:'+y+'%;--tone:'+tones[j<=done?faction:f]
 const best=j?medals[faction].scores[j-1]:0
 b.title=places[f][j%2];b.innerHTML='<i>'+(!j?'♛':j)+'</i><span>'+places[f][j%2]+(j?'<em>'+'★'.repeat(best)+'☆'.repeat(3-best)+'</em>':'')+'</span>'
 b.onclick=()=>battle(j-1);atlas.append(b)
 }
}
function expedition(){
 const layout=level-6
 const coords=[[58,73],[420,209],[60,203],[421,69],[242,135],[157,69],[318,198],[143,186],[345,78],[247,57],[240,214],[60,139],[420,137]]
 const configs=[
 [0,1,2,3,4,5,6],[0,1,2,3,4,7,8,9],[0,1,2,3,4,5,6,7,8],[0,1,2,3,4,9,10,11,12],
 [0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7,8,10,11],[0,1,2,3,4,5,6,7,8,9,10,12],[0,1,2,3,4,5,6,7,8,9,10,11,12]]
 nodes=configs[layout].map((k,i)=>{
 let [x,y]=coords[k];x+=9*Math.sin(i+level);y+=5*Math.cos(i*2+level)
 return {x:faction%2?480-x:x,y:faction%4>1?274-y:y,o:0,n:0,castle:i<2||i==4||level>=10&&i==3}
 })
 links=[]
 const connected=new Set([0])
 while(connected.size<nodes.length){
 let best=Infinity,edge
 for(let i of connected)nodes.forEach((v,j)=>{if(!connected.has(j)&&dist(nodes[i],v)<best){best=dist(nodes[i],v);edge=[i,j]}})
 links.push(edge);connected.add(edge[1])
 }
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
 const a=nodes[i],b=nodes[j],d=dist(a,b)
 if(d>208||links.some(e=>e.includes(i)&&e.includes(j)))continue
 if(nodes.some(p=>dist(p,a)+dist(p,b)<d+19&&p!=a&&p!=b))continue
 if(d<145||links.filter(e=>e.includes(i)).length<2||links.filter(e=>e.includes(j)).length<2)links.push([i,j])
 }
}
function battle(j){
 level=j;enemy=route[j+1];colors[1]=tones[faction];colors[2]=tones[enemy]
 game.querySelector("strong").textContent=(j+1)+' · '+places[enemy][(j+1)%2]
 score.style.color=tones[faction]
 screenOf(game);init()
 if(session=='Story'&&faction>=2&&faction<=3&&level>=2&&level<=9)game.querySelector('strong').textContent=(level+1)+' · '+frontierOrders[(faction-2)*8+level-2][0]
}
function finish(won){queueMicrotask(ambience);
 victory=won;end=true
 if(session!='Story'){overlay(won?'Victory!':'Defeat','War Table');return}
 if(won){progress[faction]=Math.max(progress[faction],level+1);try{localStorage.setItem('wilds.quest'+faction,progress[faction])}catch{}}
 overlay(won?(level==13?'Campaign complete!':level%2?factions[enemy]+' conquered!':'Victory!')+report():'Defeat',won?'Campaign Map':'Try Again')
}
start.onclick=()=>{session='Story';selectRealm();if(!started)playMusic()}
back.onclick=()=>{if(!end)saveGame('auto',true);if(session=='Story')showWorld();else screenOf(home)}
go.onclick=()=>end&&session!='Story'?(screenOf(home),showBook('Battle')):end?(victory?showWorld():init()):pause.click()
const sheet=new Image()
sheet.onload=()=>{dirty=true;if(!game.hidden)ui()}
sheet.src='assets/models/units/species.webp'
