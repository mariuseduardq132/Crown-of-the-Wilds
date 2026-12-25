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
// Village centres and former castle precincts on each painting (720 × 405).
// The third coordinate is the village width. Flags stay independent of these sites.
const atlasSettlements=[
 [[122,81,73],[256,110,33],[216,137,24],[187,165,31],[619,81,71],[472,123,42],
  [457,81,27],[426,76,23],[505,157,31],[105,282,72],[209,228,33],[260,237,24],
  [231,261,31],[270,282,27],[613,273,70],[475,260,32],[432,328,28],[359,205,36]],
 [[153,84,71],[241,101,32],[111,123,26],[572,66,68],[467,88,31],[631,92,29],
  [118,255,68],[169,292,35],[606,249,74],[524,272,33],[654,266,29]]
]
function occupiedVillages(f,ch,won,w,h,plan){
 const sites=atlasSettlements[Number((f>=4)!==!!ch)]
 return sites.filter(([x,y])=>plan(x/7.2,y/4.05)<=won)
  .map(([x,y,size])=>[x*w/720,y*h/405,size*w/720])
}
// SVG progress dots and the road in the terrain bitmap use one centreline.
function atlasCurve([x,y],[xx,yy]){
 // The northern pass crosses the meltwater at a narrow ford, not along its bank.
 if(x===50&&y===32&&xx===81)return 'M50 32 C58 34 61 34 65 28 S73 24 81 27'
 if(x===81&&xx===50&&yy===32)return 'M81 27 C73 24 69 22 65 28 S58 34 50 32'
 if(x===21&&xx===23)return 'M21 26 C24 34 15 37 19 43 S23 49 23 54'
 if(x===23&&xx===21)return 'M23 54 C23 49 23 49 19 43 S24 34 21 26'
 const dx=xx-x,dy=yy-y
 return 'M'+x+' '+y+' c'+[dx*.35-dy*.18,dy*.35+dx*.22,dx*.68+dy*.11,dy*.68-dx*.18,dx,dy].join(' ')
}
// Trace the actual streams in the paintings. The mask protects original pixels,
// including the shallows, reeds and waterfalls. Its core marks bridge crossings.
function atlasWater(f,ch,w,h){
 const far=(f>=4)!==!!ch
 const mask=document.createElement('canvas')
 mask.width=w;mask.height=h
 const g=mask.getContext('2d',{willReadFrequently:true})
 g.scale(w/(far?760:950),h/(far?428:535))
 g.lineJoin=g.lineCap='round'
 const streams=far?[
  ['M198 153 Q216 162 226 184 C181 228 253 226 245 240 S175 242 264 275 Q318 288 274 298 T310 312 Q246 336 252 369 C261 389 315 380 270 402 L308 421',7],
  ['M288 168 Q302 187 291 209 T270 224 M458 207 Q436 234 443 264 Q383 284 422 298 T400 308 L434 322 Q477 332 468 376 L485 403',9],
  ['M439 71 Q480 105 524 104 L628 128 Q663 142 695 159',15],
  ['M544 369 L615 350 L672 301',13]
 ]:[
  ['M323 117 Q282 108 303 100 L284 93',8],
  ['M152 137 C172 160 204 148 169 169 S207 184 177 212 Q174 231 204 229 T236 245 Q151 238 160 250 L75 252',7],
  ['M122 207 Q149 200 179 211 M231 230 Q314 240 302 211 L290 207',6],
  ['M714 89 Q740 107 681 119 C631 135 697 134 637 145 Q607 154 599 172',6],

 ]
 const lakes=far?[[660,149,37,19],[521,119,38,12],[582,362,49,21],[446,319,19,8]]:
 [[340,117,43,9],[268,317,27,6],[284,447,32,12],[288,227,18,6]]
 for(const [margin,tone] of [[11,42],[7,96],[4,166],[2,211],[0,255]]){
  g.strokeStyle=g.fillStyle='rgb('+tone+',0,0)'
  for(const [path,size] of streams){
   // Meltwater is part of the landscape, but its original snowbanks are not.
   g.strokeStyle='rgb('+tone+','+(!far&&path.startsWith('M714')?tone:0)+',0)'
   g.lineWidth=size+margin*2
   g.stroke(new Path2D(path))
  }
  for(const [x,y,a,b] of lakes){
   g.beginPath();g.ellipse(x,y,a+margin,b+margin,0,0,7);g.fill()
  }
 }
 return g.getImageData(0,0,w,h).data
}
function atlasBridges(g,pins,water,w,h){
 const built=[]
 for(let i=1;i<pins.length;i++){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',atlasCurve(pins[i-1],pins[i]))
  const length=path.getTotalLength()
  const at=t=>{
   const p=path.getPointAtLength(clamp(t,0,length))
   return {x:p.x*w/100,y:p.y*h/100}
  }
  let start=null
  for(let t=0;t<=length+.1;t+=.1){
   const p=at(t)
   if(t<length&&water[4*(Math.floor(p.y)*w+Math.floor(p.x))]>210){
    if(start===null)start=t
    continue
   }
   if(start===null)continue
   const a=at(start-.28),b=at(t+.28),mid=at((start+t)/2)
   start=null
   if(built.some(q=>dist(q,mid)<42))continue
   built.push(mid)
   const size=clamp(dist(a,b)+26,50,93)
   g.save();g.translate(mid.x,mid.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2)
   g.scale(1.13,size/42)
   bridge(g,0,0,0)
   g.restore()
  }
 }
}
function atlasRoadBed(g,pins,w,h){
 // Accumulate a soft shoulder and wheel tracks, then blend with the soil below.
 const mask=document.createElement('canvas')
 mask.width=w;mask.height=h
 const m=mask.getContext('2d',{willReadFrequently:true})
 const line=new Path2D()
 for(let i=1;i<pins.length;i++)line.addPath(new Path2D(atlasCurve(pins[i-1],pins[i])))
 m.scale(w/100,h/100);m.lineCap=m.lineJoin='round'
 for(const [width,shade] of [[2.6,12],[2.25,25],[1.95,55],[1.57,102],[1.32,165],[1.06,228],[.84,203],[.61,245]]){
  m.strokeStyle='rgb('+shade+',0,0)';m.lineWidth=width;m.stroke(line)
 }
 const intensity=m.getImageData(0,0,w,h).data
 const frame=g.getImageData(0,0,w,h),p=frame.data
 for(let k=0;k<p.length;k+=4){
  const grade=intensity[k]
  if(!grade)continue
  const grain=((Math.imul(k,2654435761)>>>24)/255-.5)
  const light=(p[k]+p[k+1]*2+p[k+2])*.25
  const wear=(light-112)*.16+grain*46
  const blend=Math.min(.91,grade/260*(1+grain*.42))
  const edge=grade<120
  const tint=edge?[77,55,31]:[214,173,110]
  for(let j=0;j<3;j++)p[k+j]+=(tint[j]+wear-p[k+j])*blend
 }
 g.putImageData(frame,0,0)
 return intensity
}
// One cosmetic seed per profile. Village layouts don't consume simulation randomness.
let atlasSeed
function villageLayout(f,x,y,big){
 if(!atlasSeed){
  try{atlasSeed=Number(campaignStore.getItem('wilds.atlas.seed'))}catch{}
  if(!atlasSeed){
   atlasSeed=Math.floor(Math.random()*2147483646)+1
   try{campaignStore.setItem('wilds.atlas.seed',atlasSeed)}catch{}
  }
 }
 let seed=(atlasSeed+Math.round(x*15731+y*3943)+f*1013903)%2147483647||1
 const pick=()=>((seed=seed*16807%2147483647)/2147483647)
 const mirror=pick()<.5?-1:1,scale=.89+.16*pick()
 const angles=[-.5,.45,1.34,2.14,3.05,3.8]
 const parts=[]
 for(let i=0,n=(big?3:1)+Math.floor(pick()*2);i<n;i++){
  const a=angles.splice(Math.floor(pick()*angles.length),1)[0]+pick()*.21
  parts.push({x:Math.cos(a)*.38,y:.1+Math.sin(a)*.26,size:.26+pick()*.13,id:i?5:(f===3?[0,3,5]:[0,5,5])[Math.floor(pick()*3)]})
 }
 return {mirror,scale,parts:parts.sort((a,b)=>a.y-b.y)}
}
function paintVillages(g,sites,f){
 if(!sites.length)return
 const town=keepFrame(hamlets,f,false,false,3),hamlet=keepFrame(hamlets,f,false,false,1)
 for(const [x,y,size] of sites){
  const big=size>=100,village=big?town:hamlet
  const {mirror,scale,parts}=villageLayout(f,x,y,big)
  g.save()
  g.translate(x,y)
  g.scale(size*scale*mirror,size*scale)
  softSpot(g,0,.24,.46,.17,'#39260ec9')
  const annex=p=>{
   softSpot(g,p.x,p.y+p.size*.28,p.size*.58,p.size*.22,'#251703ba')
   plotArt(g,{o:2,realm:f},p.id,p.x-p.size/2,p.y-p.size*.58,p.size)
  }
  for(const p of parts)if(p.y<.1)annex(p)
  g.drawImage(village.shadow,-.5,.04,1.375,.5)
  g.drawImage(village,-.5,-.5,1,1)
  for(const p of parts)if(p.y>=.1)annex(p)
  g.restore()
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
 await Promise.all([map.decode(),soil.decode(),woodland.decode(),crags.decode(),highSites[0].decode(),hamlets.decode(),realmPlots.decode(),stoneBridge.decode()])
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
 // Feather shared boundaries, extending edge samples beyond the coast.
 const matte=document.createElement('canvas')
 matte.width=cols;matte.height=rows
 const m=matte.getContext('2d',{willReadFrequently:true}),mask=m.createImageData(cols,rows)
 for(let i=0;i<owner.length;i++)mask.data[i*4+3]=owner[i]<=won?255:0
 m.putImageData(mask,0,0)
 m.filter='blur(8px)';m.globalCompositeOperation='copy';m.drawImage(matte,0,0)
 const edges=m.getImageData(0,0,cols,rows).data
 const water=atlasWater(f,ch,w,h)
 // Estimate water coverage over a neighbourhood, not isolated blue highlights
 // in the old roofs, cliffs and snow. The outer coast stays continuous.
 const sums=new Uint32Array((w+1)*(h+1)),pitch=w+1
 for(let y=0;y<h;y++){
  let row=0
  for(let x=0;x<w;x++){
   const k=(y*w+x)*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2]
   if(g>r*1.36&&b>r*1.3&&g>=b*.95&&b>g*.82)row++
   sums[(y+1)*pitch+x+1]=sums[y*pitch+x+1]+row
  }
 }
 const changed=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=(y>>1)*cols+(x>>1),turn=owner[t]
  const k=y*w+x,i=k*4,r=pixels[i],green=pixels[i+1],b=pixels[i+2]
  if((x<6||y<6||x>=w-6||y>=h-6)&&r>b*1.45&&r>=green)continue
  const left=Math.max(0,x-6),right=Math.min(w,x+7),top=Math.max(0,y-6)*pitch,bottom=Math.min(h,y+7)*pitch
  const coverage=(sums[bottom+right]-sums[bottom+left]-sums[top+right]+sums[top+left])*pitch/((right-left)*(bottom-top))
  let a=edges[t*4+3]/255
  if(x<40||x>w-40||y<40||y>h-40)a=turn<=won?1:0
  // Protect the blue river pixels without preserving unrelated snow and buildings.
  const wet=water[i]/255
  const blue=clamp((b-r+green-r)/48,0,1)
  const melt=water[i+1]/255
  const sea=clamp((coverage-.27)*2.1,0,1)*clamp((green-r)/30,0,1)
  a*=1-Math.max(sea,melt?0:wet*blue)
  if(melt&&a){
   const ripple=9*Math.sin(x*.15+y*.7)+7*Math.cos(y*.33+x*.21)
   const depth=clamp((melt-.62)*2.65,0,1)
   const strength=clamp((melt-.23)*2.2,0,1)
   const waterTone=[159-122*depth,179-48*depth,132+12*depth]
   for(let j=0;j<3;j++)land[i+j]+=(waterTone[j]+ripple-land[i+j])*strength
  }
  if(!a)continue
  const relief=((r+green*2+b)/4-116)*.28*(1-melt)
  changed[k]=Math.round(255*a)
  for(let j=0;j<3;j++)pixels[i+j]+=(land[i+j]+relief-pixels[i+j])*a
 }
 g.putImageData(original,0,0)
 const road=atlasRoadBed(g,campaignPins(f,ch),w,h)
 function obstructed(x,y,r){
  for(let j=-r;j<=r;j+=5)for(let i=-r;i<=r;i+=5){
   const p=Math.round(y+j)*w+Math.round(x+i)
   if(road[p*4]>20||water[p*4]>55||changed[p]<40)return true
  }
  return false
 }
 const pins=campaignPins(f,ch).map(([x,y])=>[x*w/100,y*h/100])
 const villages=occupiedVillages(f,ch,won,w,h,plan)
 for(const site of villages){
  const [x,y,size]=site
  for(let j=0;j<120;j++){
   const r=6*Math.sqrt(j),a=x+r*Math.cos(j*2.4),b=y+r*Math.sin(j*2.4)
   if(!obstructed(a,b,size*.33)&&plan(a*100/w,b*100/h)===plan(x*100/w,y*100/h)){
    site[0]=a;site[1]=b;break
   }
  }
 }
 let seed=873+f
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let y=40;y<h-24;y+=20)for(let x=26;x<w-30;x+=24){
  const px=x+Math.floor(random()*20),py=y+Math.floor(random()*14)
  const size=29+random()*30,roll=random()
  const density=.46+.32*Math.sin(px*.036+py*.044)+.19*Math.sin(px*.07-py*.013)
  const pos=py*w+px
  if(changed[pos]<145||obstructed(px,py,size*.43))continue
  if(!changed[pos]||!changed[pos-32*w]||!changed[pos+20*w]||!changed[pos-19]||!changed[pos+19])continue
  if(pins.some(([a,b])=>Math.hypot(a-px,b-py)<77))continue
  if(villages.some(([a,b,size])=>Math.hypot(a-px,b-py)<size*.42+17))continue
  if(roll>.94&&density<.56){basalt(g,px,py,size*.83,f);continue}
  if(roll>density*(f===2?.32:1))continue
  treeArt(g,{x:px,y:py,w:size,biome:f})
 }
 paintVillages(g,villages,f)
 atlasBridges(g,campaignPins(f,ch),water,w,h)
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
 const d=atlasCurve(a,b)
 ribbons.push(`<g fill="none" stroke-linecap="round" opacity="${lit?1:.8}"><path d="${d}" stroke="#42200eb0" stroke-width=".71" stroke-dasharray=".08 1.26"/><path d="${d}" stroke="${lit?'#fff1a7':'#ead5aa'}" stroke-width=".39" stroke-dasharray=".08 1.26"/></g>`)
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
 b.innerHTML='<em aria-hidden="true">'+'★'.repeat(best)+'☆'.repeat(3-best)+'</em>'+campaignPennant(j,active,b.disabled,j<=done?[]:neighbours)+'<span>'+label+'</span>'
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
