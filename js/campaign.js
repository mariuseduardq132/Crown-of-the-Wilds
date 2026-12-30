const factions=['Kingdom of Dawn','Frostveil Elves','Desert Scorpions','The Forsaken'],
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
 stock[1]=46
 nodes[0].n=38;nodes[1].cap=70;nodes[1].n=32+level
 nodes[4].n=12
 if(level>=10){if(session!=='Story')nodes[3].o=2;nodes[3].n=16}
 }
 goalText()
}
function escortObjective(q){
 const send=document.getElementById('escortOrder'),cover=document.getElementById('escortCover')
 cover.hidden=q?.kind!=='escort'||end||!convoyGuards(q,true).length
 if(!cover.hidden){
  cover.textContent=tr(convoyVanguard(q)?'Hold midpoint':'Send reserve')
  cover.disabled=paused
 }
 send.hidden=q?.kind!=='escort'||end||q.status==='moving'&&team.some(u=>u.o===1&&u.hp>0&&!sheltered(u)&&!(u.guard&&u.role===1))
 objective.classList.toggle('escort',q?.kind==='escort')
 if(q?.kind==='escort'){
  const label={waiting:'Waiting',moving:'Moving',contested:'Blocked'}[q.status]
  objective.textContent=tr(label)+' · '+Math.ceil(q.hp)+' HP · '+Math.floor(100*q.progress/q.route.at(-1).s)+'% · '+clockText(Math.ceil(Math.max(0,q.until-time)))
  send.textContent=tr(convoyGuards(q).length?'Send guards':'Hire & send')+(convoyGuards(q).length?'':' · '+priceAt(0,true,nodes[q.keep])+' 🪙')
  send.disabled=paused
  return true
 }
}
function emberObjective(q){
 const [send,left,right]=['emberSend','emberLeft','emberRight'].map(id=>document.getElementById(id))
 const active=q?.kind==='ember'&&!end
 send.parentElement.classList.toggle('ember',active)
 for(const b of [send,left,right]){b.hidden=true;b.disabled=paused}
 if(!active){
  if(q?.kind==='ember'){objective.textContent=tr(victory?'Titan banished!':time>=90?'Time expired':q.seals<=0?'Seals broken':'Route lost');return true}
  return
 }
 const rest=q.phase===3,warning=q.target>=0
 const place=q.target===0?'Shield Keep':'Shield Shrine'
 const label=q.phase===1?'Break ward':rest?'Recover':warning?place:emberPresent(q)?'Draining':'Reinforce'
 const seconds=q.due?Math.ceil(Math.max(0,q.due-time))+'s':''
 objective.classList.add('escort')
 objective.textContent=['','I','II','✦','III'][q.phase]+' · '+tr(label)+' '+seconds+' · '+Math.ceil(q.hp)+' HP · ◆'+q.seals+' · '+clockText(Math.ceil(90-time))
 if(q.phase===1||q.phase===4&&!emberPresent(q)){
  send.hidden=false
  send.textContent=tr(convoyGuards(q).length?'Send guards':'Hire & send')+(convoyGuards(q).length?'':' · '+priceAt(0,true,nodes[q.keep])+' 🪙')
 }
 if(warning||rest){
  for(const [i,b] of [left,right].entries()){
   b.hidden=false
   b.disabled=paused||rest&&!!q.boon
   b.textContent=((rest?q.boon===i+1:q.shield===i)?'✓ ':'')+tr((rest?['Repair seal','Double drain']:['Keep rune','Shrine'])[i])
  }
 }
 return true
}
function goalText(){
 const q=typeof state!=='undefined'?state?.challenge:null,a=q?.kind==='defense'?nodes[q.keep]:null
 const escort=escortObjective(q)
 if(emberObjective(q)||escort)return
 objective.textContent=q?.kind==='defense'?'Defend the keep · '+clockText(Math.max(0,Math.ceil(q.until-time)))+' · '+Math.max(0,Math.ceil(a?.n||0))+'/'+(a?.cap||48):'Capture all sites · '+owned().length+'/'+nodes.length
}
// Prefer an already paid, complete company instead of delaying a scheduled
// Story turn at an empty keep. During an urgent defense, use existing friendly
// connections; an isolated or already threatened donor stays at its own site.
// Opening missions, Easy, and other modes retain the previous behavior.
function competitiveSource(forts,source,danger,urgency,risk){
 if(session!=="Story"||level<2||difficulty.selectedIndex===0)return source
 const route=(a,b)=>paths[nodes.indexOf(a)][nodes.indexOf(b)]
 const ready=a=>readyCompanies(a).length>0
 const connected=(a,b)=>route(a,b).p.every(p=>!nodes.includes(p)||p.o===a.o)
 let candidates=forts.filter(a=>operational(a)&&risk(a)<=0&&ready(a))
 if(urgency){
  candidates=candidates.filter(a=>a!==danger&&connected(a,danger))
  candidates.sort((a,b)=>route(a,danger).d-route(b,danger).d)
  const nearest=candidates[0]
  if(!nearest)return source
  if(source!==danger&&ready(source)&&connected(source,danger)&&route(source,danger).d<=route(nearest,danger).d+20)return source
  return nearest
 }
 if(ready(source))return source
 const borderDistance=a=>Math.min(...nodes.filter(v=>v.o!==a.o).map(v=>route(a,v).d))
 candidates.sort((a,b)=>borderDistance(a)-borderDistance(b))
 return candidates[0]||source
}
// Visibility for one decision, independent of the player's fog and research.
// Only living field units and owned sites report contacts. Garrison rosters
// are private even when the site itself is visible.
function strategyContacts(side){
 const observers=nodes.filter(n=>n.o===side)
 const visible=[]
 for(const u of team)if(u.hp>0&&!sheltered(u)){
  if(u.o===side)observers.push(u)
  else visible.push(u)
 }
 return visible.filter(u=>observers.some(v=>{
  const radius=v.castle?99:74
  return (u.x-v.x)**2+(u.y-v.y)**2<radius*radius
 }))
}
function commander(side=2,budget=state){
 ai=time+(state.crownSupply&&owned().length<=3?18:14)
 const forts=nodes.filter(n=>n.o===side)
 if(!forts.length)return
 const contacts=strategyContacts(side)
 const pressure=n=>contacts.reduce((s,u)=>s+(u.o!==side&&(u.dest===n||dist(u,n)<52)?u.hp:0),0)
 const strength=n=>n.n+(n.o===side?defenders(n).reduce((s,u)=>s+u.hp,0):0)
 const risk=n=>pressure(n)-strength(n)
 const danger=forts.slice().sort((a,b)=>risk(b)-risk(a))[0]
 const urgency=risk(danger)>0
 let source=forts.filter(operational).sort((a,b)=>
 (defenders(b).length+Number(b.castle)*5-risk(b))-(defenders(a).length+Number(a.castle)*5-risk(a)))[0]
 if(!source)return
 source=competitiveSource(forts,source,danger,urgency,risk)
 const plan=architecture(source)
 // Intercept the first hostile gate on the actual road, including a breach.
 const routes=paths[nodes.indexOf(source)]
 const frontier=new Set()
 for(const path of routes){
 const gate=path.p.find(p=>p.o!=null&&p.o!==side&&nodes.includes(p))
 if(gate)frontier.add(gate)
 }
 const rank=n=>strength(n)+routes[nodes.indexOf(n)].d/9+enemyPriority(plan,n,contacts,side)
 const target=urgency?danger:[...frontier].sort((a,b)=>rank(a)-rank(b))[0]
 if(!target)return
 const ranged=contacts.filter(u=>u.o!==side&&u.range>22).length
 const nation=architecture(source)
 const ready=readyCompanies(source)
 const openingLimit=state.crownSupply&&owned().length<=2&&time<95?[2,3,3,4,4][difficulty.selectedIndex]:Infinity
 if(ready.length<3&&squadCount(side)<openingLimit){
  let recruitAt=source
  if(!urgency&&session==='Story'&&faction<4&&level>=2&&level<12&&difficulty.selectedIndex>0){
   const open=forts.filter(a=>operational(a)&&risk(a)<=0&&readyCompanies(a).length<2&&a!==source)
   // Share actual paid reserves between adjacent safe sites rather than
   // repeatedly building one huge castle garrison. Keep one reserve ready
   // at the dispatch source; other companies will leave on the next turn.
   const nearest=open.filter(a=>(a.musters||0)<(source.musters||0)&&paths[nodes.indexOf(a)][nodes.indexOf(source)].p.every(p=>!nodes.includes(p)||p.o===side)).sort((a,b)=>(a.musters||0)-(b.musters||0)||dist(a,danger)-dist(b,danger))[0]
   if(ready.length&&nearest)recruitAt=nearest
  }
  raiseReserve(recruitAt,architecture(recruitAt),ranged,budget)
 }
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
 if(state.challenge?.kind==='defense'&&target===nodes[state.challenge.keep]&&!urgency)alertGame('Enemy troops are approaching your keep!')
 if(!urgency)budget.nextRaid=time+Math.max(30,(49-level*.75+(state.crownSupply&&owned().length<=3?10:0))/mod())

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
 // Tower volleys use the same bounded projectile pool as recruited archers.
 ray(a.x,a.y-20,t.x,t.y,colors[a.o],true,true)
 }
}
function atmosphere(){
 const now=typeof ambientClock==='function'?ambientClock():time
 if(quality.value==='Low'||!pilotMotion())return
 const high=quality.value==='High',count=high?(touchPlots.matches?36:68):(touchPlots.matches?14:22)
 const tint=['#ffef87','#f4faff','#ffe896','#c98aff','#ff9d49','#d7ffff','#ffad64','#fff6b8']
 c.save()
 for(let j=0;j<count;j++){
  const wind=enemy===1||enemy===6?14:-8
  const x=((j*127.91+now*8+9*Math.sin(now+j))%640+640)%640,y=((j*53.5+now*wind)%332+332)%332
  if(!lightVisible(x,y,3))continue
  const land=landAt(x,y),pulse=.5+.5*Math.sin(now*1.35+j*2.39)
  // Soft, sparse map-scale motes rather than bright flashing pixel dots;
  // warm embers and cool glints remain distinct while preserving unit edges.
  const radius=(land===6?1.15:.66)+.24*pulse
  c.fillStyle=tint[land]||tint[0];c.globalAlpha=.16+.34*pulse
  c.beginPath();c.ellipse(x,y,radius,Math.max(.35,radius*.57),now*.23+j,0,Math.PI*2);c.fill()
 }
 c.restore()
}

// Test saves and campaign records never replace the player's profile.
const campaignStore=(()=>{
 let prefix=''
 try{if(localStorage.getItem('wilds.test.enabled')==='yes')prefix='wilds.test.'}catch{}
 return {getItem:k=>localStorage.getItem(prefix+k),setItem:(k,v)=>localStorage.setItem(prefix+k,v)}
})()
let progress=factions.map((_,i)=>{try{return Number(campaignStore.getItem('wilds.quest'+i))||0}catch{return 0}})
function screenOf(el){resetAtlasZoom();queueMicrotask(ambience);for(let e of [home,campaigns,world,game])e.hidden=e!==el}
// A new Wilds story opens after six completed levels of its immediate
// predecessor. An already-started faction remains playable for older saves.
function wildsCampaignLocked(i){return i>0&&i<4&&!(progress[i]>0)&&!(progress[i-1]>=6)}
function selectRealm(){
 warmRealm(pageRealm)
 if(!expansion.owned())pageRealm=0
 continents.children[1].textContent='The Far Shores'+(expansion.owned()?'':' · DLC')
 screenOf(campaigns); flags.replaceChildren()
 flags.classList.toggle('east',pageRealm==1)
 Array.from(continents.children).forEach((el,i)=>el.classList.toggle('current',i==pageRealm))
 factions.forEach((f,i)=>{if((i>>2)!=pageRealm)return
 const locked=wildsCampaignLocked(i)
 let b=document.createElement('button');b.className='flag';b.disabled=locked
 if(locked)b.classList.add('campaignLocked')
 b.style.cssText='--tone:'+tones[i]+';--shade:'+shades[i]+';--offset:'+(i%4)*100/3+'%'
 const lockIcon=locked?'<div class="campaignLockIcon" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M10 14V9a6 6 0 0 1 12 0v5" fill="none" stroke="currentColor" stroke-width="3"/><rect x="7" y="13" width="18" height="15" rx="3" fill="currentColor"/><path d="M16 19v4" stroke="#1b1410" stroke-width="2.5" stroke-linecap="round"/></svg></div>':''
 b.innerHTML='<div class=portrait>'+lockIcon+'</div><span>0'+(i+1)+' · '+['HUMANS','ICE ELVES','SCORPIONS','MONSTERS','DWARVES','SIRENS','EAGLES','OWLS'][i]+'</span><b>'+f+'</b><p>'+['Northwest','Northeast','Southwest','Southeast'][i%4]+'　◆　'+progress[i]+' / 24 levels</p>'
 if(i===3)b.classList.add('forsaken')
 if(locked){
  const requirement=['Complete 6 Human levels','Complete 6 Ice Elf levels','Complete 6 Scorpion levels'][i-1]
  const achieved=Math.min(6,Math.max(0,Math.floor(Number(progress[i-1])||0)))
  const hint=requirement+' · '+achieved+'/6'
  b.innerHTML += '<p class="campaignLockHint">'+hint+'</p>'
  b.title=hint;b.setAttribute('aria-label',f+' · '+hint)
 }
 b.onclick=()=>{if(wildsCampaignLocked(i))return;faction=i;showWorld()};flags.append(b)
 })
}
function missionLabel(j){
 const k=(j-1)%12
 if(!k&&j===1)return places[faction][0]
 if(faction<4&&j<=12){const royal=royalOpponent(j-1,faction);if(royal!=null)return places[royal][0]}
 if(faction<4&&wildDisplayOrder(faction,Math.floor((j-1)/12))[k]===2)return 'The Four Roads'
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
 const seats=f>=4?[[19,22],[80,21],[18,68],[82,67]]:[[19,21],[83,20],[18,68],[82,68]]
 const capitals=seats.map(([x,y],i)=>{
  // Far Shores pins sit on the marked approaches, not necessarily closest
  // to the centre of the enormous painted castle. Claim its precinct with
  // the corresponding starting flag when that flag is on this route.
  const start=f>=4?shoreOrders[f-4].indexOf([0,7,21,13][i]):-1
  const nearest=pins.reduce((best,p,j)=>{
   const d=q=>(q[0]-x)**2+.36*(q[1]-y)**2
   return d(p)<d(pins[best])?j:best
  },0)
  return [x,y,(start>=0?start:nearest)+1]
 })
 return (x,y)=>{
  const u=x+.75*Math.sin(y*.52)+.34*Math.sin(y*1.6+x*.6)
  const v=y+1.15*Math.sin(x*.31)+.42*Math.cos(x*1.2-y*.33)
  let best=Infinity,turn=0
  for(let i=0;i<pins.length;i++){
   const dx=u-pins[i][0],dy=v-pins[i][1]
   const d=(dx*dx+.36*dy*dy)*(i===11?2.45:1)
   if(d<best){best=d;turn=i+1}
  }
  // The annotated Far Shores trails place several distinct flags close
  // to the same castle. Protect their local provinces before the coastal
  // capital drainage, rather than letting one seat swallow a pink pin.
  if(f>=4&&best<10)return turn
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
// Village centres and former castle precincts on each painting (720 × 405).
// Width and site type are independent of the clickable mission flags.
const atlasSettlements=[
 [[122,81,108,'castle'],[256,110,33],[216,137,24],[187,165,31],[619,81,108,'castle'],[472,123,42],
  [457,81,27],[426,76,23],[505,157,31],[105,282,108,'castle'],[209,228,33],[260,237,24],
  [231,261,31],[270,282,27],[613,273,108,'castle'],[475,260,32],[432,328,28],[359,205,49,'tower']],
 [[153,84,108,'castle'],[241,101,43,'tower'],[111,123,26],[572,66,108,'castle'],[467,88,31],[631,92,29],
  [118,255,108,'castle'],[169,292,35],[606,249,108,'castle'],[524,272,43,'tower'],[654,266,29]]
]
function occupiedVillages(f,ch,won,w,h,plan){
 const sites=atlasSettlements[Number(f>=4)]
 return sites.filter(([x,y])=>plan(x/7.2,y/4.05)<=won)
  .map(([x,y,size,kind='village'])=>[x*w/720,y*h/405,size*w/720,kind])
}
// Every sample has exactly one source: original atlas or illustrated faction atlas.
// Ownership is stored as cropped binary masks. Neither image is tinted.
let atlasLayer=null,arrival=null
function provinceMasks(owner,cols,rows,sites,w,h,protectedPins=[]){
 // The marked Far Shores approach flags can sit just outside a broad
 // castle precinct. Keep their own local conquered terrain, without
 // changing the existing Wilds masks or the original castle-art alignment.
 const guardRadius=20*w/720,guard2=guardRadius*guardRadius
 const guards=protectedPins.map(([x,y],i)=>({x:x*w/100,y:y*h/100,turn:i+1}))
 for(const [x,y,size,kind] of sites){
  const turn=owner[(y>>1)*cols+(x>>1)],radius=size*(kind==='castle'?.61:.52)
  const nearby=guards.filter(p=>p.turn!==turn&&Math.hypot(p.x-x,p.y-y)<radius+guardRadius)
  for(let j=Math.max(0,(y-radius)>>1);j<rows&&2*j<=y+radius;j++)
   for(let i=Math.max(0,(x-radius)>>1);i<cols&&2*i<=x+radius;i++)
    if((i*2-x)**2+(j*2-y)**2<radius*radius&&(!nearby.length||!nearby.some(p=>(i*2-p.x)**2+(j*2-p.y)**2<guard2)))owner[j*cols+i]=turn
 }
 const masks=Array.from({length:owner.reduce((max,v)=>Math.max(max,v),0)},()=>({left:cols,right:0,top:rows,bottom:0}))
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const m=masks[owner[j*cols+i]-1]
  m.left=Math.min(m.left,i);m.right=Math.max(m.right,i)
  m.top=Math.min(m.top,j);m.bottom=Math.max(m.bottom,j)
 }
 for(const m of masks){
  m.width=m.right-m.left+1;m.height=m.bottom-m.top+1
  m.alpha=new Uint8Array(m.width*m.height)
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const m=masks[owner[j*cols+i]-1]
  m.alpha[(j-m.top)*m.width+i-m.left]=1
 }
 return {masks,cols,rows,w,h}
}
function applyProvinces(layer,won,animate){
 const {surface,base,land,masks,w,h}=layer
 const g=surface.getContext('2d')
 const extras=masks.length>12?sideScores(layer.f):[]
 const claimed=masks.map((_,i)=>i<12?i<won:!!extras[i-12])
 if(layer.claimed?.some((v,i)=>v&&!claimed[i])){
  layer.claimed=null;g.putImageData(base,0,0)
 }
 const ink=new Uint32Array(land.data.buffer)
 for(let turn=0;turn<masks.length;turn++){
  if(!claimed[turn]||layer.claimed?.[turn])continue
  const m=masks[turn]
  const x=m.left*2,y=m.top*2,width=Math.min(w-x,m.width*2),height=Math.min(h-y,m.height*2)
  const patch=g.getImageData(x,y,width,height)
  const motion=document.getElementById('menuMotion').value
  let veil
  if(animate===turn+1&&!world.hidden&&motion!=='off'&&
   (motion==='on'||!matchMedia('(prefers-reduced-motion: reduce)').matches)){
   veil=document.createElement('canvas');veil.width=width;veil.height=height
   veil.getContext('2d').putImageData(patch,0,0)
  }
  const pixels=new Uint32Array(patch.data.buffer)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
   if(m.alpha[(j>>1)*m.width+(i>>1)])pixels[j*width+i]=ink[(j+y)*w+i+x]
  }
  g.putImageData(patch,x,y)
  if(veil)spreadProvince(veil,surface,layer.pins[turn],x,y)
 }
 layer.count=won;layer.claimed=claimed
 paintAtlasAtmosphere(layer)
}
function spreadProvince(veil,surface,[px,py],x,y){
 const {width:w,height:h}=surface
 const cx=px*w/100-x,cy=py*h/100-y
 const reach=Math.hypot(Math.max(cx,veil.width-cx),Math.max(cy,veil.height-cy))
 veil.style.cssText='position:absolute;pointer-events:none;left:'+100*x/w+'%;top:'+100*y/h+'%;width:'+100*veil.width/w+'%;height:'+100*veil.height/h+'%'
 veil.className='provinceReveal'
 surface.after(veil)
 const g=veil.getContext('2d'),start=performance.now()
 g.globalCompositeOperation='destination-out'
 const outline=Array.from({length:192},(_,i)=>{
  const a=i*Math.PI/96,r=1+.07*Math.sin(a*7)+.035*Math.cos(a*17)+.019*Math.sin(a*37)
  return [Math.cos(a)*r,Math.sin(a)*r]
 })
 function expand(now){
  const t=clamp((now-start)/1350,0,1)
  if(t>=1||!veil.isConnected||world.hidden||document.getElementById('menuMotion').value==='off'){veil.remove();return}
  const radius=reach*1.16*t*(2-t)
  g.beginPath()
  for(const [dx,dy] of outline)g.lineTo(cx+dx*radius,cy+dy*radius)
  g.closePath();g.fill()
  requestAnimationFrame(expand)
 }
 requestAnimationFrame(expand)
}
// Ambient details follow the painted map, including the artwork of conquered
// provinces. Coordinates use the original 720 × 405 illustration space. The
// water corridors are hand-inspected; a glint must also fit in visible water.
const atlasWaterAreas=[
 [[225,79,280,96,3,2.4],[119,128,146,153,2,1.3],[91,153,128,162,2,1.4],
  [139,165,180,185,2,1.25],[199,159,230,174,3,1.7],[193,232,224,242,2,2.1],
  [209,333,238,347,3,2.1],[449,225,506,240,3,2.4],[478,331,516,347,3,2.2],
  [509,174,542,202,2,1.3],[635,143,681,160,2,2.5]],
 [[450,102,490,122,3,2.1],[525,106,586,117,3,2.6],[623,125,697,157,3,2.6],
  [196,217,264,248,3,1.2],[248,250,284,286,3,1.25],[237,351,281,378,3,1.45],
  [389,277,439,310,3,1.4],[413,217,442,254,2,1.3],[517,319,589,359,3,2.7],
  [493,350,536,365,2,2.4],[464,41,521,78,2,2.6]]
]
// Only visible chimney caps or already-painted smoke outlets. Do not animate
// roof peaks, towers, volcanoes or houses without a discernible chimney.
const atlasSmokeAnchors={wilds:[[192.7,154.6,1]],shores:[],
 3:[[191.5,156.8,.85]],
 4:[[127.8,36.1,1.25],[96.1,196.8,1.2],[598.7,29.3,1.05],[624.7,216.7,1.15],[412.4,42.4,.75]]}
function atlasAmbienceClaimed(layer,x,y){
 const px=Math.floor(x*layer.w/720)>>1,py=Math.floor(y*layer.h/405)>>1
 // Reuse the exact ownership grid after provinceMasks has aligned sites.
 return !!layer.claimed?.[layer.owners[py*layer.cols+px]-1]
}
function atlasPaintedWater([r,g,b]){
 // Saturated blue/teal pigment, not purple crystal, pale ice or warm shore.
 return g>=54&&b>=77&&g-r>=10&&b-r>=26&&b>=g*.72
}
function atlasAmbiencePixel(layer,x,y){
 const px=Math.floor(x*layer.w/720),py=Math.floor(y*layer.h/405)
 if(px<0||py<0||px>=layer.w||py>=layer.h)return false
 const data=(atlasAmbienceClaimed(layer,x,y)?layer.land:layer.base).data,k=(py*layer.w+px)*4
 return atlasPaintedWater([data[k],data[k+1],data[k+2]])
}
function atlasAtmospherePlan(layer){
 const continent=layer.f>=4?'shores':'wilds',ripples=[]
 for(const [left,top,right,bottom,count,width] of atlasWaterAreas[Number(layer.f>=4)]){
  const candidates=[]
  for(let y=top+1;y<bottom-1;y+=2)for(let x=left+width+1;x<right-width-1;x+=2.5){
   let wet=true
   // A conservative 3×5 sample keeps highlights off the banks even where
   // a province border crosses a river. No additional readback of the atlas.
   for(const dy of [-.6,0,.6])for(const dx of [-1,-.5,0,.5,1]){
    if(!atlasAmbiencePixel(layer,x+dx*width,y+dy)){wet=false;break}
   }
   if(wet)candidates.push([x,y,width])
  }
  // Stable, locally spaced glints: no RNG, no moving stroke outside a river.
  const rank=([x,y])=>Math.sin(x*12.9898+y*78.233)*43758.5453%1
  candidates.sort((a,b)=>rank(a)-rank(b))
  let added=0
  for(const p of candidates){
   if(ripples.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<49))continue
   ripples.push(p);if(++added===count)break
  }
 }
 const smoke=[...(atlasSmokeAnchors[continent]||[]).filter(([x,y])=>!atlasAmbienceClaimed(layer,x,y)),
  ...(atlasSmokeAnchors[layer.f]||[]).filter(([x,y])=>atlasAmbienceClaimed(layer,x,y))]
 return {ripples,smoke}
}
function paintAtlasAtmosphere(layer){
 atlas.querySelector('.atlasAtmosphere')?.remove()
 const {ripples,smoke}=atlasAtmospherePlan(layer)
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.classList.add('atlasAtmosphere');svg.setAttribute('viewBox','0 0 720 405')
 svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true')
 const glints=ripples.map(([x,y,w],i)=>`<path class="atlasRipple" style="--phase:-${(i*.83%5).toFixed(2)}s;--pace:${(3.8+i%5*.47).toFixed(2)}s" d="M${x-w} ${y}Q${x} ${y-.65} ${x+w} ${y}"/>`).join('')
 const chimneys=smoke.map(([x,y,size],i)=>`<g transform="translate(${x} ${y}) scale(${size})">${[0,1,2].map(j=>`<ellipse class="atlasSmoke" style="--phase:-${(j*1.7+i*.79).toFixed(2)}s" cx="0" cy="0" rx="1.7" ry="1.05" fill="url(#atlasSmokeTone)"/>`).join('')}</g>`).join('')
 svg.innerHTML='<defs><radialGradient id="atlasSmokeTone"><stop stop-color="#f2f1e7" stop-opacity=".87"/><stop offset=".55" stop-color="#dce1dc" stop-opacity=".58"/><stop offset="1" stop-color="#d5d9d4" stop-opacity="0"/></radialGradient></defs>'+glints+chimneys
 // This goes over the canvas but below reveal veils, roads and mission flags.
 layer.surface.after(svg)
}
async function paintConquests(f,ch,done){
 const won=clamp(done,0,12)
 const animate=arrival?.f===f&&arrival.ch===ch?arrival.turn:0
 arrival=null
 if(atlasLayer?.f===f){
  atlasLayer.ch=ch
  atlas.prepend(atlasLayer.surface)
  applyProvinces(atlasLayer,won,animate)
  return
 }
 atlasLayer=null
 const surface=document.createElement('canvas')
 surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 atlas.prepend(surface)
 const name=f>=4?'shores':'wilds'
 const source=new Image(),variant=new Image()
 source.src='assets/textures/maps/'+name+'.webp'
 variant.src='assets/textures/provinces/'+name+'-'+f+'.webp'
 await Promise.all([source.decode(),variant.decode()])
 if(!surface.isConnected)return
 const w=surface.width=source.naturalWidth,h=surface.height=source.naturalHeight
 const g=surface.getContext('2d',{willReadFrequently:true})
 g.drawImage(variant,0,0,w,h)
 const land=g.getImageData(0,0,w,h)
 g.drawImage(source,0,0)
 const base=g.getImageData(0,0,w,h)
 const plan=conquestPlan(f,ch),cols=Math.ceil(w/2),rows=Math.ceil(h/2)
 const owner=new Uint8Array(cols*rows)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  // Irregular cut lines follow the scale of tree crowns and rocky outcrops.
  const dx=3*Math.sin(j*.24)+2*Math.cos(i*.84+j*.26)
  const dy=3*Math.cos(i*.17)+2*Math.sin(j*.81+i*.16)
  owner[j*cols+i]=plan((200*i+100*dx)/w,(200*j+100*dy)/h)
 }
 const sites=occupiedVillages(f,ch,16,w,h,plan)
 const pins=campaignPins(f,ch)
 const layer={f,ch,surface,base,land,owners:owner,count:0,pins,...provinceMasks(owner,cols,rows,sites,w,h,f>=4?pins:[])}
 atlasLayer=layer
 applyProvinces(layer,won,animate)
 surface.dataset.ready='true'
}
// Hand-traced path centre lines. Shared forks are drawn only once.
const wildPaths=[
 [0,1,'M178 125 C177 145 206 130 218 143 S248 151 253 158 Q246 168 281 166'],
 [1,2,'M281 166 C295 178 304 178 314 187 S341 204 353 209 L368 211'],
 [2,3,'M368 211 Q384 215 404 198 C419 189 427 181 443 176 S460 171 474 156'],
 [3,4,'M474 156 C460 139 494 147 509 141 S536 130 546 125 Q553 122 556 112'],
 [4,5,'M556 112 C578 110 606 115 625 104'],
 [2,6,'M368 211 Q382 221 389 228 T417 243'],
 [6,7,'M417 243 C430 262 448 251 458 263 S480 273 505 285'],
 [7,8,'M505 285 Q514 297 532 296 T574 315'],
 [2,9,'M368 211 C354 225 348 228 328 233 S302 242 299 251 Q302 261 290 264'],
 [9,10,'M290 264 C279 267 285 278 261 279 S250 294 230 298 L217 304'],
 [10,11,'M217 304 Q203 307 196 314 Q172 314 156 331'],
 [1,12,'M251 151 C245 132 256 133 278 120 S297 111 286 102'],
 [4,13,'M556 112 Q532 112 498 115 C491 92 545 104 553 82 Q561 70 530 76'],
 [8,14,'M574 315 C540 344 557 350 545 361 Q543 368 520 373'],
 [11,15,'M156 331 C177 332 187 350 201 356 S222 364 220 373']
]
const sideNames=['Pinewatch','Glacier Gate','Ashen Coast','Oasis Road']
// Indexed by the existing spur IDs (forest, ice, volcanic coast, oasis).
const rivalries=[
 {player:0,foe:1,name:'The Frozen Threat'},
 {player:1,foe:0,name:'The Northern Invasion'},
 {player:3,foe:2,name:'The Desert Revenge'},
 {player:2,foe:3,name:'Shadows in the Sand'}
]
function rivalryAt(i,f){
 const r=rivalries[i]
 return r?.player===f?r:null
}
const sideParents=[1,4,8,11]
const sideLevels=[1,6,9,10]
const sideRealms=[0,1,3,3]
const sideFields=[
 [[62,151],[412,86],[141,74],[229,165],[322,81],[384,190]],
 [[408,183],[78,86],[168,154],[235,78],[314,173],[389,72],[94,205]],
 [[92,69],[415,202],[65,193],[186,153],[279,77],[314,199],[409,94],[218,221]],
 [[425,94],[55,204],[60,69],[165,122],[237,212],[279,91],[383,203]]
]
function sideField(){
 const duel=rivalryAt(sideMission,faction)
 nodes=sideFields[sideMission].map(([x,y],i)=>({x,y,castle:i<2,o:0,n:0}))
 links=[]
 region={...region,rivalry:duel,flow:[1,-1,0,1][sideMission],woods:sideMission===0,ridge:sideMission===1,lake:sideMission===3,town:sideMission===2}
}
let sideMission=-1
function sideScores(f){
 const scores=readRecord('wilds.side.'+f,[])
 return sideNames.map((_,i)=>clamp(Math.trunc(scores?.[i])||0,0,3))
}
let stopDiscovery=()=>{}
function followDiscovery(svg,pins,edges,won){
 const pending=edges.filter(e=>e.unlock===won)
 if(!pending.length)return
 const flags=[...atlas.querySelectorAll('.pin')]
 const effects=[]
 const play=(el,frames,options)=>effects.push(el.animate(frames,{fill:'backwards',...options}))
 const point=dot=>[100*dot.cx.baseVal.value/svg.viewBox.baseVal.width,100*dot.cy.baseVal.value/svg.viewBox.baseVal.height]
 const camera=[{transform:'none',time:0,easing:'ease-in-out'}]
 let time=600,at=won-1
 function focus([x,y],ms){
  time+=ms
  // Bound translation to the frame even at the coast.
  const shift=v=>clamp(50-1.6*v,-60,0)
  camera.push({time,transform:'translate('+shift(x)+'%,'+shift(y)+'%) scale(1.6)'})
 }
 focus(pins[at],0)
 // A branch can leave from an earlier crossroads. Retrace the revealed
 // tree to the fork, using the existing circles in reverse where needed.
 function trace(from,to,previous=-1){
  if(from===to)return []
  for(const e of edges){
   if(e.from!==from&&e.to!==from)continue
   const dest=e.from===from?e.to:e.from
   if(dest===previous)continue
   const rest=trace(dest,to,from)
   if(rest)return [...(from===e.from?e.dots:[...e.dots].reverse()),...rest]
  }
  return null
 }
 for(const edge of pending){
  const back=trace(at,edge.from)||[]
  for(const dot of back)focus(point(dot),Math.min(32,1250/back.length))
  if(back.length)focus(pins[edge.from],60)
  for(const dot of edge.dots){
   focus(point(dot),100)
   play(dot,[{opacity:0,transform:'scale(0)'},{opacity:1,transform:'scale(1.65)',fill:'#fffbd1',offset:.55},{transform:'scale(1)'}],{duration:240,delay:time,easing:'ease-out'})
  }
  at=edge.to
  focus(pins[at],100)
  play(flags[at],[
   {visibility:'hidden',opacity:0,scale:'.35'},
   {visibility:'visible',opacity:1,scale:'1.22',filter:'drop-shadow(0 0 .65cqw #ffdb67)',offset:.42},
   {scale:'.92',offset:.7},{scale:'1'}
  ],{duration:520,delay:time,easing:'ease-out'})
  focus(pins[at],560)
 }
 camera.at(-1).easing='ease-in-out'
 time+=650
 camera.push({time,transform:'none'})
 const frame=atlas.parentElement
 frame.classList.add('enlarged')
 play(atlas,camera.map(({time:t,...key})=>({...key,offset:t/time})),{duration:time})
 const flight=effects.at(-1)
 function stop(){
  flight.onfinish=null
  effects.forEach(a=>a.cancel())
  frame.classList.remove('enlarged')
  frame.removeEventListener('pointerdown',stop,true)
  stopDiscovery=()=>{}
 }
 stopDiscovery=stop
 frame.addEventListener('pointerdown',stop,true)
 flight.onfinish=stop
}
function dottedRoads(f,ch,done){
 const edges=[]
 const wild=isWilds(f,ch),order=wildDisplayOrder(f,ch)
 const pins=campaignPins(f,ch),won=clamp(done,0,12)
 const paths=wild?wildPaths:shoreRoutePaths(f)
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox',wild?'0 0 732 400':'0 0 1352 762')
 svg.setAttribute('preserveAspectRatio','none')
 svg.setAttribute('aria-hidden','true')
 svg.classList.add('campaignTrails')
 const motion=document.getElementById('menuMotion').value
 const reveal=arrival?.f===f&&arrival.ch===ch&&arrival.won===won&&motion!=='off'&&
  (motion==='on'||!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const orderOf=id=>wild?order.indexOf(id):id
 for(const [a,b,d] of paths){
  const optional=wild&&b>=12
  const unlock=optional?orderOf(a)+1:Math.max(orderOf(a),orderOf(b))
  if(won<unlock)continue
  const reverse=!optional&&orderOf(a)>orderOf(b)
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',d)
  const length=path.getTotalLength(),count=Math.max(2,Math.round(length/(wild?6.6:12.2)))
  const dots=[]
  for(let i=1;i<count;i++){
   const p=path.getPointAtLength(length*(reverse?1-i/count:i/count))
   dots.push('<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(wild?1.57:2.9)+'"/>')
  }
  svg.insertAdjacentHTML('beforeend','<g class="lit" stroke-width="'+(wild?.85:1.57)+'">'+dots.join('')+'</g>')
  if(reveal)edges.push({unlock,from:orderOf(reverse?b:a),to:optional?b:orderOf(reverse?a:b),dots:[...svg.lastElementChild.children]})
 }
 atlas.replaceChildren(svg)
 return ()=>{if(reveal)followDiscovery(svg,pins,edges,won)}
}
function optionalFlags(f,ch,done){
 const scores=sideScores(f)
 sideNames.forEach((original,i)=>{
  const duel=rivalryAt(i,f),name=duel?.name??original
  const [x,y]=wildPoint(i+12),b=document.createElement('button')
  const locked=done<=wildDisplayOrder(f,ch).indexOf(sideParents[i])
  b.disabled=b.hidden=locked;b.className='pin sidePin'
  b.style.cssText='left:'+x+'%;top:'+y+'%;--tone:'+(scores[i]?shades[f]:'#1d6574')
  b.title=name+' · '+(duel?[factions[f],factions[duel.foe]].join(' vs '):'Optional mission')
  b.setAttribute('aria-label',b.title+' · '+scores[i]+' / 3 ★')
  b.innerHTML='<em>'+'★'.repeat(scores[i])+'☆'.repeat(3-scores[i])+'</em>'+campaignPennant(25+i,!scores[i]&&!locked,locked,[])+'<span>'+name+'</span>'
  b.onclick=()=>battle(sideLevels[i],i)
  atlas.append(b)
 })
}
function showWorld(){
 if(needsShores(faction,0))return expansion.open()
 const unlocked=secondChapter(faction)
 const ch=unlocked&&progress[faction]>12?1:0
 screenOf(world);chapter=ch
 const homeBase=faction<4?0:4
 route=[faction,...Array.from({length:24},(_,n)=>campaignEnemy(n,faction))]
 const done=progress[faction],testing=expansion.testing()
 realmTitle.textContent=factions[faction]+' · '+(testing?'Test mode':done==24?'Complete':done+' / 24 levels')
 march.textContent=done==24?'Replay':done>=12&&!unlocked?'DLC ›':'Continue ›'
 march.onclick=()=>battle(done%24)
 atlas.classList.toggle('distant',!!homeBase)
 chapters.replaceChildren()
 const shopLink=document.createElement('button')
 shopLink.id='openGuildBtn';shopLink.textContent='Unlock recruits & powers · '+balance(faction)+' ★';shopLink.onclick=openGuild;chapters.append(shopLink)
 const seat=button(chapters,'Council',openCourt);seat.id='courtBtn' 
 button(chapters,'Journal',campaignJournal).id='journalBtn'
 if(faction<4)button(chapters,'Defend the keep'+(defenseChallengeCompleted()?' ✓':''),startDefenseChallenge).id='defenseChallengeBtn'
 if(faction<4){
  let done=false
  try{done=campaignStore.getItem('wilds.challenge.escort.'+faction)==='1'}catch{}
  let sealed=false
  try{sealed=campaignStore.getItem('wilds.challenge.ember.'+faction)==='1'}catch{}
  button(chapters,'Ash Titan'+(sealed?' ✓':''),()=>startDefenseChallenge('ember')).id='emberChallengeBtn'
  button(chapters,'Escort convoy'+(done?' ✓':''),()=>startDefenseChallenge('escort')).id='escortChallengeBtn'
 }
 // The opening story is shown on entering mission one, not on the atlas.
 // Each location exposes its next mission. Earlier victories remain playable in the journal.
 const nums=Array.from({length:12},(_,i)=>unlocked&&done>=12+i?13+i:1+i)
 const pins=campaignPins(faction,ch),locate=j=>pins[(j-1)%12]
 const discover=dottedRoads(faction,ch,done)
 paintConquests(faction,ch,done).catch(e=>console.warn("Atlas terrain unavailable",e))
 for(const j of nums){
 const b=document.createElement('button'),[x,y]=locate(j)
 const best=medals[faction].scores[j-1],active=j===done+1
 b.className='pin'+(active?' active':'')+(j%12===0?' finale':'')
 if(faction>=4){
  if(y<10)b.className+=' shoreNorth'
  if(x>94)b.className+=' shoreEast'
  if(y>89)b.className+=' shoreSouth'
 }
 b.disabled=b.hidden=j>done+1
 b.style.cssText='left:'+x+'%;top:'+y+'%;--tone:'+shades[faction]
 const label=j+' · '+missionLabel(j)
 const royal=royalOpponent(j-1,faction),neighbours=royal!=null?[faction,royal]:landmark(j-1,faction).realms
 const front=faction<4&&j<=12&&neighbours.length===2&&!neighbours.includes(faction)
 const participants=front?[faction,...neighbours]:neighbours
 b.title=neighbours.length===2?label+' · '+participants.map(i=>factions[i]).join(' / '):label
 b.setAttribute('aria-label',b.title+' · '+best+' of 3 stars')
 b.innerHTML='<em aria-hidden="true">'+'★'.repeat(best)+'☆'.repeat(3-best)+'</em>'+campaignPennant(j,active,b.disabled,j<=done?[]:neighbours)+'<span>'+label+'</span>'
 b.onclick=()=>battle(j-1);atlas.append(b)
 }
 if(isWilds(faction,ch))optionalFlags(faction,ch,done)
 discover()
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
// A distinct optional challenge reached from the existing campaign map.
// Ordinary campaign/side mission progress and medal records are untouched.
function defenseChallengeCompleted(){try{return campaignStore.getItem('wilds.challenge.defense.'+faction)==='1'}catch{return false}}
function startDefenseChallenge(kind='defense'){
 if(faction>=4)return
 session='Skirmish';custom={land:faction,rich:1,count:1,house:0,challenge:kind==='ember'?'ember':kind==='escort'?'escort':'defense'}
 const rival=campaignEnemy(2,faction);route=[faction,...Array(24).fill(rival)]
 battle(2,-1,false,true)
}
function returnDefenseCampaign(){
 session='Story';delete custom.challenge;showWorld()
}
function battle(j,side=-1,resumeSaved=false,skipIntro=false){
 if(!skipIntro&&!resumeSaved&&j===0&&side<0&&session==='Story'&&faction<4&&typeof wildChronicle!=='undefined'&&wildChronicle.intro)return wildChronicle.intro(()=>battle(j,side,resumeSaved,true))
 sideMission=side
 if(session==='Story'&&needsShores(faction,j))return expansion.open()
 if(session==='Story'&&j>=12&&!secondChapter(faction))return showWorld()
 level=j
 // A new encounter, including replay from an older campaign record, uses
 // the new duel. Manual saves of a battle already in progress remain intact.
 if(!resumeSaved&&session==='Story'&&side<0&&wildsMonsterDuel(j,faction))route[j+1]=3
 const duel=rivalryAt(side,faction)
 enemy=duel?.foe??(side>=0&&sideRealms[side]!==faction?sideRealms[side]:route[j+1])
 colors[1]=tones[faction];colors[2]=tones[enemy]
 game.querySelector("strong").textContent=session==='Skirmish'&&custom.challenge==='ember'?tr('Ash Titan'):session==='Skirmish'&&custom.challenge==='defense'?'Defend the keep':session==='Skirmish'&&custom.challenge==='escort'?'Escort convoy':session==='Story'?missionLabel(j+1):places[enemy][(j+1)%2]
 score.style.color=tones[faction]
 if(typeof endCampaignGuide==='function')endCampaignGuide(false)
 screenOf(game);init(resumeSaved)
 if(!resumeSaved&&typeof startCampaignGuide==='function')startCampaignGuide()
 if(session=='Story'&&faction>=2&&faction<=3&&level>=2&&level<=9&&(typeof state==='undefined'||!state.royal))game.querySelector('strong').textContent=(level+1)+' · '+frontierOrders[(faction-2)*8+level-2][0]
 if(session==='Story'&&faction<4&&level<12&&side<0&&(typeof state==='undefined'||!state.royal)&&localRivals(level,faction).length===2){
  game.querySelector('strong').title=[faction,...localRivals(level,faction)].map(i=>factions[i]).join(' / ')
 }else game.querySelector('strong').removeAttribute('title')
 if(side>=0)game.querySelector('strong').textContent=(duel?.name??sideNames[side])+' · '+tr('Optional mission')
}
function finish(won){queueMicrotask(ambience);
 if(typeof endCampaignGuide==='function')endCampaignGuide(won);
 victory=won;end=true
 // A final capture/defeat exits tick before its periodic UI redraw. Update
 // the terminal count and earned-star label from the just-completed state.
 if(typeof goalText==='function')goalText()
 if(typeof updateBattleClock==='function')updateBattleClock()
 if(session==='Skirmish'&&state?.challenge?.kind==='ember'){
  if(won)try{campaignStore.setItem('wilds.challenge.ember.'+faction,'1')}catch{}
  overlay(tr(won?'Titan banished!':time>=90?'Time expired':state.challenge.seals<=0?'Seals broken':'Route lost'),tr(won?'Campaign Map':'Try Again'))
  return
 }
 if(session==='Skirmish'&&state?.challenge?.kind==='escort'){
  const q=state.challenge
  if(won)try{campaignStore.setItem('wilds.challenge.escort.'+faction,'1')}catch{}
  overlay(tr(won?'Convoy delivered!':q.hp<=0?'Convoy lost':time>=q.until?'Time expired':'Route lost'),tr(won?'Campaign Map':'Try Again'))
  return
 }
 if(session==='Skirmish'&&state?.challenge?.kind==='defense'){if(won)try{campaignStore.setItem('wilds.challenge.defense.'+faction,'1')}catch{};overlay(won?'Keep defended!':'The keep has fallen',won?'Campaign Map':'Try Again');return}
 if(session!='Story'){overlay(won?'Victory!':'Defeat','War Table');return}
 arrival=null
 if(sideMission>=0){
  if(won){
   const scores=sideScores(faction),score=missionScore()
   if(!scores[sideMission])arrival={f:faction,ch:chapter,turn:13+sideMission}
   scores[sideMission]=Math.max(scores[sideMission],score)
   try{campaignStore.setItem('wilds.side.'+faction,JSON.stringify(scores))}catch{}
   overlay(tr('Victory!')+' · '+(rivalryAt(sideMission,faction)?.name??sideNames[sideMission])+' · '+tr('Earned')+' '+'★'.repeat(score)+'☆'.repeat(3-score)+' · '+starGuide(true),'Campaign Map')
  }else overlay('Defeat','Try Again')
  return
 }
 if(won&&level<12&&progress[faction]===level)arrival={f:faction,ch:Math.floor(level/12),won:level%12+1,turn:level%12+1}
 if(won){progress[faction]=Math.max(progress[faction],level+1);try{campaignStore.setItem('wilds.quest'+faction,progress[faction])}catch{}}
 overlay(won?(level==23?'Campaign complete!':level%2?factions[enemy]+' conquered!':'Victory!')+report():'Defeat',won?'Campaign Map':'Try Again')
}
function startStory(){session='Story';delete custom.challenge;selectRealm();if(!started)playMusic()}
start.onclick=e=>{if(!home.hidden&&!playerWelcome.open)requestStoryStart(e)}
function exitBattle(toMap){
 if(typeof endCampaignGuide==='function')endCampaignGuide(false)
 run=false;drag=null;closeMarket();options.close()
 if(trainingContext){leaveLesson();screenOf(home);return}
 if(toMap&&['defense','escort','ember'].includes(state.challenge?.kind))returnDefenseCampaign()
 else if(toMap&&session==='Story')showWorld()
 else {if(['defense','escort','ember'].includes(state.challenge?.kind))delete custom.challenge;screenOf(home)}
}
back.onclick=()=>exitBattle(true)
leaveBattle.onclick=()=>exitBattle(false)
go.onclick=()=>{
 if(!end)return pause.click()
 if(['defense','escort','ember'].includes(state.challenge?.kind)){if(!victory)return init();return returnDefenseCampaign()}
 if(session!=='Story'){screenOf(home);return showBook('Battle')}
 if(!victory)return init()
 if(sideMission<0&&faction<4&&level===11&&progress[faction]>=12)return wildChronicle.epilogue(showWorld)
 showWorld()
}
const sheet=new Image()
sheet.onload=()=>{dirty=true;if(!game.hidden)ui()}
sheet.src='assets/models/units/species.webp'

// Keep pinch and pan on the illustrated map, independent of the page and battle camera.
const resetAtlasZoom=(()=>{
 const frame=document.getElementById('atlasFrame')
 let z=1,x=0,y=0,last=null
 function reset(){
  stopDiscovery()
  z=1;x=y=0;last=null
  atlas.style.removeProperty('transform')
  frame.classList.remove('enlarged')
 }
 function sample(touches){
  const [a,b=a]=touches,r=frame.getBoundingClientRect()
  const u=(a.clientX+b.clientX)/2-r.left,v=(a.clientY+b.clientY)/2-r.top
  const portrait=matchMedia('(pointer:coarse) and (orientation:portrait)').matches
  return {x:portrait?v:u,y:portrait?r.width-u:v,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 }
 function start(e){last=e.touches.length?sample(e.touches):null}
 frame.addEventListener('touchstart',start,{passive:true})
 frame.addEventListener('touchend',start)
 frame.addEventListener('touchcancel',reset)
 frame.addEventListener('touchmove',e=>{
  if(!last||!e.touches.length)return
  const p=sample(e.touches)
  if(e.touches.length>1||z>1){
   if(e.cancelable)e.preventDefault()
   const next=last.d?clamp(z*p.d/last.d,1,3):z
   x=clamp(p.x-(last.x-x)*next/z,frame.clientWidth*(1-next),0)
   y=clamp(p.y-(last.y-y)*next/z,frame.clientHeight*(1-next),0)
   z=next
   frame.classList.toggle('enlarged',z>1)
   atlas.style.transform=z>1?'translate('+x+'px,'+y+'px) scale('+z+')':''
  }
  last=p
 },{passive:false})
 window.addEventListener('resize',reset)
 return reset
})()
