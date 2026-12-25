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
 if(n===1&&!expansion.owned())return expansion.open()
 pageRealm=n;selectRealm()
}
let grouping=false
function factionBonus(u,realm){
 if(realm==4){u.max+=4;u.hp+=4;u.speed*=.85}
 if(realm==5)u.range+=9
 if(realm==6)u.speed*=1.35
 if(realm==7)u.atk*=1.22
}

let held=0
function prepareSiege(){
 held=0
 ai=Math.max(5,10-level*.55)
 if(level>=6){
 stock=[155,46]
 nodes[0].n=38;nodes[1].cap=70;nodes[1].n=32+level
 nodes[4].n=12
 if(level>=10){if(session!=='Story')nodes[3].o=2;nodes[3].n=16}
 }
 goalText()
}
function goalText(){
 objective.textContent='Capture all sites · '+owned().length+'/'+nodes.length
}
function commander(side=2,budget=state){
 ai=time+14
 const forts=nodes.filter(n=>n.o===side)
 if(!forts.length)return
 const pressure=n=>team.reduce((s,u)=>s+(u.o!==side&&(u.dest===n||dist(u,n)<52)?u.hp:0),0)
 const strength=n=>n.n+defenders(n).reduce((s,u)=>s+u.hp,0)
 const risk=n=>pressure(n)-strength(n)
 const danger=forts.slice().sort((a,b)=>risk(b)-risk(a))[0]
 const urgency=risk(danger)>0
 const source=forts.filter(operational).sort((a,b)=>
 (defenders(b).length+Number(b.castle)*5-risk(b))-(defenders(a).length+Number(a.castle)*5-risk(a)))[0]
 if(!source)return
 const plan=architecture(source)
 // Intercept the first hostile gate on the actual road, including a breach.
 const routes=paths[nodes.indexOf(source)]
 const frontier=new Set()
 for(const path of routes){
 const gate=path.p.find(p=>p.o!=null&&p.o!==side&&nodes.includes(p))
 if(gate)frontier.add(gate)
 }
 const rank=n=>strength(n)+routes[nodes.indexOf(n)].d/9+enemyPriority(plan,n,team,side)
 const target=urgency?danger:[...frontier].sort((a,b)=>rank(a)-rank(b))[0]
 if(!target)return
 const ranged=team.filter(u=>u.o!==side&&u.range>22).length
 const nation=architecture(source)
 const ready=readyCompanies(source)
 if(ready.length<3)raiseReserve(source,nation,ranged,budget)
 if(target===source||(!urgency&&time<budget.nextRaid))return
 const columns=readyCompanies(source)
 if(!columns.length){
 // A depleted company must not wait forever for a full muster.
 if(squadCount(side)>=squadLimit(side)){
  const survivors=defenders(source).filter(u=>!u.boss)
  if(survivors.length)marchUnits(survivors,target)
 }
 return
 }
 const count=urgency?2:level>=9&&columns.length>=3?2:1
 const march=columns.slice(0,count).flat()
 for(const u of march)u.stance=urgency||ranged>=6?1:[1,3,2,2,1,3,2,0][plan]
 marchUnits(march,target)
 if(!urgency)budget.nextRaid=time+Math.max(30,(49-level*.75)/mod())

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
 if(quality.value==='High'){
 const tint=['#ffef87','#fff','#ffe896','#c98aff','#ff9d49','#d7ffff','#ff7427','#fff6b8']
 for(let j=0;j<68;j++){
 const x=(j*127.91+time*8+9*Math.sin(time+j))%650,y=(j*53.5+time*(enemy==1||enemy==6?14:-8)%338+338)%338
 const land=landAt(x,y);c.fillStyle=tint[land]
 c.globalAlpha=.55+.32*Math.sin(time*2+j)
 c.beginPath();c.ellipse(x,y,land==6?1.8:.8,.67,time+j,0,7);c.fill()
 }}
 c.restore()
}

// Test saves and campaign records never replace the player's profile.
const campaignStore=(()=>{
 let prefix=''
 try{if(localStorage.getItem('wilds.test.enabled')==='yes')prefix='wilds.test.'}catch{}
 return {getItem:k=>localStorage.getItem(prefix+k),setItem:(k,v)=>localStorage.setItem(prefix+k,v)}
})()
let progress=factions.map((_,i)=>{try{return Number(campaignStore.getItem('wilds.quest'+i))||0}catch{return 0}})
function screenOf(el){queueMicrotask(ambience);for(let e of [home,campaigns,world,game])e.hidden=e!==el}
function selectRealm(){
 warmRealm(pageRealm)
 if(!expansion.owned())pageRealm=0
 continents.children[1].textContent='The Far Shores'+(expansion.owned()?'':' · DLC')
 screenOf(campaigns); flags.replaceChildren()
 flags.classList.toggle('east',pageRealm==1)
 Array.from(continents.children).forEach((el,i)=>el.classList.toggle('current',i==pageRealm))
 factions.forEach((f,i)=>{if((i>>2)!=pageRealm)return
 let b=document.createElement('button');b.className='flag'
 b.style.cssText='--tone:'+tones[i]+';--shade:'+shades[i]+';--offset:'+(i%4)*100/3+'%'
 b.innerHTML='<div class=portrait></div><span>0'+(i+1)+' · '+['HUMANS','ICE ELVES','SCORPIONS','MONSTERS','DWARVES','SIRENS','EAGLES','OWLS'][i]+'</span><b>'+f+'</b><p>'+['Northwest','Northeast','Southwest','Southeast'][i%4]+'　◆　'+progress[i]+' / 24 levels</p>'
 b.onclick=()=>{faction=i;showWorld()};flags.append(b)
 })
}
function missionLabel(j){
 const k=(j-1)%12
 if(!k&&j===1)return places[faction][0]
 if(k===11)return j===12?'The Four Roads':'Crown of the Realms'
 const local=['Landing Point','Borderwatch','Dawn Ridge','Silver Ford','Stone Gate','Windward','Red Vale','Glass Creek','High Pass','Cinderwatch','Last Crossing']
 if(landmark(j-1,faction).realms.length===2)return local[k]
 if([4,6,10].includes(k))return places[route[j]][0]
 return local[k]
}
function needsShores(f,j){
 return (f>=4||j>=12)&&!expansion.owned()
}
function secondChapter(f){
 return expansion.testing() || progress[f]>=12 && expansion.owned()
}
function campaignPennant(j,active,locked,neighbours){
 const ribbons=neighbours.length===2?neighbours.map((n,k)=>
  `<path transform="translate(${24+12*k} 39)" d="M0 0H11V15L5.5 11L0 15Z" fill="${tones[n]}" stroke="#3b200e" stroke-width="2"/>`).join(''):''
 const cloth='M17 13 Q29 7 42 13 Q53 18 67 11 L58 26 L67 40 Q54 46 41 41 Q28 35 17 42Z'
 const crest=j%12===0?'M25 21L31 26L35 18L40 26L46 21L43 34H28Z':locked?
  'M30 25V22A5 5 0 0 1 40 22V25H37V22A2 2 0 0 0 33 22V25ZM28 25H42V35H28Z':active?
  'M35 16L38 23L45 26L38 29L35 37L32 29L25 26L32 23Z':
  'M25 25L32 30L43 18L46 21L32 36L23 28Z'
 return `<svg viewBox="0 0 72 64" aria-hidden="true">
 <defs><linearGradient id="fold${j}"><stop stop-color="#1b0e05" stop-opacity=".55"/><stop offset=".31" stop-color="#fff5c3" stop-opacity=".24"/><stop offset=".61" stop-color="#22090a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe9be" stop-opacity=".3"/></linearGradient></defs>
 <ellipse cx="15" cy="58" rx="13" ry="4" fill="#321b0d" stroke="#f3bf61" stroke-width="2"/>
 <path d="M15 57V8" stroke="#361909" stroke-width="7"/><path d="M15 57V8" stroke="#dfa347" stroke-width="3"/>
 <path d="M15 1L20 8L15 14L10 8Z" fill="#ffe395" stroke="#532b11" stroke-width="2"/>
 ${ribbons}<g class="silk"><path d="${cloth}" fill="var(--tone)" stroke="#391e0f" stroke-width="5"/>
 <path d="${cloth}" fill="url(#fold${j})" stroke="#ffe085" stroke-width="1.7"/>
 <path d="${crest}" fill="#fff5c2" stroke="#4b2614" stroke-linejoin="round" stroke-width="2.5" paint-order="stroke"/></g></svg>`
}
// One complete partition of the island, shared by borders and conquest.
// Each point has exactly one owner even at the coast or between three flags.
function conquestPlan(f,ch){
 const pins=campaignPins(f,ch)
 // Keep each painted capital inside its own province, even where the flag
 // sits on the approach road instead of in the middle of the city.
 const seats=(f>=4)!==!!ch?[[19,22],[80,21],[18,68],[82,67]]:[[19,21],[83,20],[18,68],[82,68]]
 const capitals=seats.map(([x,y])=>[x,y,pins.reduce((best,p,i)=>{
  const d=q=>(q[0]-x)**2+.36*(q[1]-y)**2
  return d(p)<d(pins[best])?i:best
 },0)+1])
 return (x,y)=>{
  const u=x+.75*Math.sin(y*.52)+.34*Math.sin(y*1.6+x*.6)
  const v=y+1.15*Math.sin(x*.31)+.42*Math.cos(x*1.2-y*.33)
  let best=Infinity,turn=0
  for(let i=0;i<pins.length;i++){
   const dx=u-pins[i][0],dy=v-pins[i][1]
   const d=(dx*dx+.36*dy*dy)*(i===11?2.45:1)
   if(d<best){best=d;turn=i+1}
  }
  // Coast beyond each capital drains to the same province as its flag.
  for(let i=0;i<capitals.length;i++){
   const [a,b,id]=capitals[i]
   const dx=i%2?Math.min(u-a+4,0):Math.max(u-a-4,0)
   const dy=i>=2?Math.min(v-b,0):Math.max(v-b,0)
   const d=(dx*dx+.36*dy*dy)*.73
   if(d<best){best=d;turn=id}
  }
  return turn
 }
}
async function paintConquests(f,ch,done){
 const won=clamp(done-12*ch,0,12)
 const surface=document.createElement('canvas')
 surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 atlas.prepend(surface)
 const map=new Image(),soil=new Image()
 map.src='assets/textures/maps/'+((f>=4)!==!!ch?'shores':'wilds')+'.webp'
 soil.src=f<4?sources[f]:'assets/textures/terrain/shores.webp'
 await Promise.all([map.decode(),soil.decode(),woodland.decode(),crags.decode()])
 if(!surface.isConnected)return
 const w=surface.width=map.naturalWidth,h=surface.height=map.naturalHeight
 const g=surface.getContext('2d',{willReadFrequently:true})
 g.drawImage(map,0,0)
 const original=g.getImageData(0,0,w,h),pixels=original.data
 const sw=soil.width/(f<4?1:2),sh=soil.height/(f<4?1:2)
 g.drawImage(soil,sw*((f>=4?f%2:0)+.13),sh*((f>=6?1:0)+.15),sw*.74,sh*.7,0,0,w,h)
 const land=g.getImageData(0,0,w,h).data
 const plan=conquestPlan(f,ch),cols=Math.ceil(w/2),rows=Math.ceil(h/2)
 const owner=new Uint8Array(cols*rows)
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)owner[y*cols+x]=plan(200*x/w,200*y/h)
 const changed=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=(y>>1)*cols+(x>>1),turn=owner[t]
  const k=y*w+x,i=k*4,r=pixels[i],green=pixels[i+1],b=pixels[i+2]
  // Keep the gilded frame and turquoise water; never exclude dark ground or cliffs.
  if((x<6||y<6||x>=w-6||y>=h-6)&&r>b*1.45&&r>=green)continue
  if(green>r*1.36&&b>r*1.3&&green>=b*.95&&b>green*.82)continue
  if(turn<=won){
   changed[k]=1
   const relief=((r+green*2+b)/4-116)*.28
   for(let j=0;j<3;j++)pixels[i+j]=land[i+j]+relief
  }
  // Draw only the remaining frontiers. Neighbouring victories merge seamlessly.
  const west=x>=2?owner[t-1]:turn,north=y>=2?owner[t-cols]:turn
  if((west!==turn&&Math.max(west,turn)>won)||(north!==turn&&Math.max(north,turn)>won)){
   for(let j=0;j<3;j++)pixels[i+j]=pixels[i+j]*.34+[67,39,19][j]
  }
 }
 g.putImageData(original,0,0)
 const pins=campaignPins(f,ch).map(([x,y])=>[x*w/100,y*h/100])
 let seed=873+f
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let y=40;y<h-24;y+=20)for(let x=26;x<w-30;x+=24){
  const px=x+Math.floor(random()*20),py=y+Math.floor(random()*14)
  const size=29+random()*30,roll=random()
  const density=.46+.32*Math.sin(px*.036+py*.044)+.19*Math.sin(px*.07-py*.013)
  const pos=py*w+px
  if(!changed[pos]||!changed[pos-32*w]||!changed[pos+20*w]||!changed[pos-19]||!changed[pos+19])continue
  if(pins.some(([a,b])=>Math.hypot(a-px,b-py)<77))continue
  if(roll>.94&&density<.56){basalt(g,px,py,size*.83,f);continue}
  if(roll>density*(f===2?.32:1))continue
  treeArt(g,{x:px,y:py,w:size,biome:f})
 }
}
function showWorld(ch){
 if(needsShores(faction,0))return expansion.open()
 const unlocked=secondChapter(faction)
 if(typeof ch!='number')ch=unlocked&&progress[faction]>=12?1:0
 if(!unlocked)ch=0
 screenOf(world);chapter=ch
 const homeBase=faction<4?0:4
 route=[faction,...Array.from({length:24},(_,n)=>campaignEnemy(n,faction))]
 const done=progress[faction],testing=expansion.testing()
 realmTitle.textContent=factions[faction]+' · '+(testing?'Test mode':done==24?'Complete':done+' / 24 levels')
 march.textContent=done==24?'Replay':done>=12&&!unlocked?'Chapter II · DLC':'Continue ›'
 march.onclick=()=>battle(done%24)
 atlas.classList.toggle('distant',!!homeBase!==!!ch)
 chapters.replaceChildren()
 for(let i=0;i<2;i++){
 let b=document.createElement('button')
 b.textContent=(i?'II · ':'I · ')+((!!homeBase!==!!i)?'The Far Shores':'The Wilds')+(i&&!expansion.owned()?' · DLC':i&&!unlocked&&done<12?' · Win 12':'')
 b.disabled=i==1&&!unlocked&&done<12&&expansion.owned();b.classList.toggle('current',ch==i)
 b.onclick=()=>i&&!unlocked?expansion.open():showWorld(i);chapters.append(b)
 }
 const shopLink=document.createElement('button')
 shopLink.id='openGuildBtn';shopLink.textContent='Unlock recruits · '+balance(faction)+' ★';shopLink.onclick=openGuild;chapters.append(shopLink)
 const seat=button(chapters,'Council',openCourt);seat.id='courtBtn' 
 button(chapters,'Journal',campaignJournal).id='journalBtn'
 const nums=Array.from({length:12},(_,i)=>ch*12+i+1)
 const pins=campaignPins(faction,ch),locate=j=>pins[(j-1)%12]
 const ribbons=[]
 function trail(a,b,lit){
 const [x,y]=a,[xx,yy]=b,dx=xx-x,dy=yy-y
 const d='M'+x+' '+y+' c'+[dx*.35-dy*.18,dy*.35+dx*.22,dx*.68+dy*.11,dy*.68-dx*.18,dx,dy].join(' ')
 ribbons.push(`<g fill="none" stroke-linecap="round" opacity="${lit?1:.8}"><path d="${d}" stroke="#42200eb0" stroke-width="1.05" stroke-dasharray=".1 1.24"/><path d="${d}" stroke="${lit?'#fff1a7':'#ead5aa'}" stroke-width=".58" stroke-dasharray=".1 1.24"/></g>`)
 }
 for(let i=1;i<nums.length;i++)trail(locate(nums[i-1]),locate(nums[i]),testing||nums[i]<=done+1)
 atlas.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+ribbons.join('')+'</svg>'
 paintConquests(faction,ch,done).catch(e=>console.warn("Atlas terrain unavailable",e))
 for(const j of nums){
 const b=document.createElement('button'),[x,y]=locate(j)
 const best=medals[faction].scores[j-1],active=j===done+1
 b.className='pin'+(active?' active':'')+(j%12===0?' finale':'')
 b.disabled=!testing&&j>done+1
 b.style.cssText='left:'+x+'%;top:'+y+'%;--tone:'+shades[faction]
 const label=missionLabel(j)
 const neighbours=landmark(j-1,faction).realms
 b.title=neighbours.length===2?label+' · '+neighbours.map(i=>factions[i]).join(' / '):label
 b.setAttribute('aria-label',b.title+' · '+best+' of 3 stars')
 b.innerHTML='<em aria-hidden="true">'+'★'.repeat(best)+'☆'.repeat(3-best)+'</em>'+campaignPennant(j,active,b.disabled,neighbours)+'<span>'+label+'</span>'
 b.onclick=()=>battle(j-1);atlas.append(b)
 }
}
function expedition(){
 const layout=level-6
 const coords=[[58,73],[420,209],[60,203],[421,69],[242,135],[157,69],[318,198],[143,186],[345,78],[247,57],[240,214],[60,139],[420,137]]
 const configs=[
 [0,1,2,3,4,5,6],[0,1,2,3,4,7,8,9],[0,1,2,3,4,5,6,7,8],[0,1,2,3,4,9,10,11,12],
 [0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7,8,10,11],[0,1,2,3,4,5,6,7,8,9,10,12],[0,1,2,3,4,5,6,7,8,9,10,11,12],
 [0,1,3,4,6,7,9,11],[0,1,2,4,5,8,10,12],[0,1,3,2,5,6,8,10,11],
 [0,1,2,3,4,7,8,10,12],[0,1,2,4,5,6,7,9,11,12],
 [0,1,3,4,5,6,7,8,10,11],[0,1,2,3,4,5,6,8,9,10,12],
 [0,1,3,2,4,5,6,7,8,9,11,12],[0,1,2,3,4,5,6,7,8,10,11,12],
 [0,4,2,3,1,5,6,7,8,9,10,11,12]]
 nodes=configs[layout].map((k,i)=>{
 let [x,y]=coords[k]
 if(level>=14&&level<23){
 x+=17*Math.sin(k*2+level);y+=14*Math.cos(k*3-level)
 if(level%2)y=274-y
 }
 x+=9*Math.sin(i+level);y+=5*Math.cos(i*2+level)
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
 if(session==='Story'&&needsShores(faction,j))return expansion.open()
 if(session==='Story'&&j>=12&&!secondChapter(faction))return showWorld(0)
 level=j;enemy=route[j+1];colors[1]=tones[faction];colors[2]=tones[enemy]
 game.querySelector("strong").textContent=session==='Story'?missionLabel(j+1):places[enemy][(j+1)%2]
 score.style.color=tones[faction]
 screenOf(game);init()
 if(session=='Story'&&faction>=2&&faction<=3&&level>=2&&level<=9)game.querySelector('strong').textContent=(level+1)+' · '+frontierOrders[(faction-2)*8+level-2][0]
}
function finish(won){queueMicrotask(ambience);
 victory=won;end=true
 if(session!='Story'){overlay(won?'Victory!':'Defeat','War Table');return}
 if(won){progress[faction]=Math.max(progress[faction],level+1);try{campaignStore.setItem('wilds.quest'+faction,progress[faction])}catch{}}
 overlay(won?(level==23?'Campaign complete!':level%2?factions[enemy]+' conquered!':'Victory!')+report():'Defeat',won?'Campaign Map':'Try Again')
}
start.onclick=()=>{session='Story';selectRealm();if(!started)playMusic()}
function exitBattle(toMap){
 run=false;drag=null;closeMarket();options.close()
 if(trainingContext){leaveLesson();screenOf(home);return}
 if(toMap&&session==='Story')showWorld(level>=12?1:0)
 else screenOf(home)
}
back.onclick=()=>exitBattle(true)
leaveBattle.onclick=()=>exitBattle(false)
go.onclick=()=>end&&session!='Story'?(screenOf(home),showBook('Battle')):end?(victory?showWorld():init()):pause.click()
const sheet=new Image()
sheet.onload=()=>{dirty=true;if(!game.hidden)ui()}
sheet.src='assets/models/units/species.webp'
