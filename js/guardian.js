// A completely optional neutral encounter, independent from victory sites and factions.
const guardianLevels=new Set([4,8,16])
const guardianMax=190,guardianLeash=36,guardianWalk=13
const wolfLevels=new Set([6,10,18]),wolfHP=27,wolfMana=42
function wolfLevel(f,l){return wolfLevels.has(l)||(l===16&&(f===0||f===4))}
function guardians(){return [state?.guardian,state?.wolves].filter(Boolean)}
function guardianForDestination(p){return p&&guardians().find(g=>dist(p,g.approach)<.05)}
function guardianForSpur(p){return guardians().find(g=>guardianSegmentDistance(p,g.anchor,g.approach)<8.6||dist(p,g.approach)<23)}
const guardianGold=220
function guardianPoint(p){
 return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=8&&p.x<=632&&p.y>=12&&p.y<=324
}
function guardianHome(g){return g.home||g}
function validGuardian(g){
 if(!g)return false
 const home=guardianHome(g)
 return [g,home,g.anchor,g.approach,g.chest].every(guardianPoint)&&[150,guardianMax].includes(g.max)&&
 (g.home===undefined||!g.pack&&guardianPoint(g.home)&&dist(g,home)<=guardianLeash+.001)&&
 (g.provoked===undefined||!g.pack&&typeof g.provoked==='boolean'&&(!g.provoked||g.home&&!g.claimed))&&
 (g.slamAt===undefined||Number.isFinite(g.slamAt)&&g.slamAt>=0)&&
 (g.impactAt===undefined||Number.isFinite(g.impactAt)&&g.impactAt>=0)&&
 Number.isFinite(g.hp)&&g.hp>=0&&g.hp<=g.max&&typeof g.claimed==='boolean'&&g.claimed===(g.hp===0)&&
 Number.isFinite(g.nextStrike)&&g.nextStrike>=0&&dist(g.anchor,g.approach)>20&&dist(g.anchor,home)<90&&
 dist(g.approach,home)>=10&&dist(g.approach,home)<=22&&dist(home,g.chest)>=8&&dist(home,g.chest)<=25
}
function guardianSegmentDistance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/Math.max(1,dx*dx+dy*dy),0,1)
 return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)
}
function guardianClearance(p,r=0){
 return guardians().some(g=>guardianSegmentDistance(p,g.anchor,g.chest)<r+8||dist(p,{x:guardianHome(g).x,y:guardianHome(g).y-10})<r+25||dist(p,g.chest)<r+12)
}
function guardianDry(p){
 return guardianPoint(p)&&!blocked[indexAt(p)]&&Math.abs(p.y-waterY(p.x))>13+lakeWidth(p.x)
}
function guardianPlacementSafe(g,roadClear=parcelRoads()){
 if(!validGuardian(g))return false
 const home=guardianHome(g)
 const body={left:home.x-20,right:home.x+20,top:home.y-31,bottom:home.y+7}
 const chest={left:g.chest.x-10,right:g.chest.x+10,top:g.chest.y-12,bottom:g.chest.y+6}
 if(body.left<5||body.right>635||body.top<6||body.bottom>328||chest.left<5||chest.right>635||chest.top<6||chest.bottom>328)return false
 if(!roadClear(body)||!roadClear(chest)||!parcelDry(body)||!parcelDry(chest))return false
 if(!lanes.some(l=>l.some(p=>dist(p,g.anchor)<.05)))return false
 const n=Math.ceil(dist(g.anchor,g.chest)/3)
 for(let i=0;i<=n;i++){
  const t=i/n,p={x:g.anchor.x+(g.chest.x-g.anchor.x)*t,y:g.anchor.y+(g.chest.y-g.anchor.y)*t}
  if(!guardianDry(p)||nodes.some(a=>dist(a,p)<(a.castle?47:35)))return false
  if(lots.some(q=>parcelSegmentDistance(p,p,parcelFootprint(q))<100))return false
  if(dist(p,g.anchor)>24&&!roadClear({left:p.x-5,right:p.x+5,top:p.y-5,bottom:p.y+5}))return false
 }
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
 return lots.every(p=>!overlaps(body,parcelFootprint(p))&&!overlaps(chest,parcelFootprint(p)))&&
 nodes.every(a=>dist(a,home)>52&&dist(a,g.chest)>42)&&[g.approach,home].every(guardianDry)&&
 (!g.home||guardianMotionSafe(g,g))
}
function spawnGuardian(){
 if(session!=='Story'||sideMission>=0)return
 if(guardianLevels.has(level))spawnEncounter(false)
 if(wolfLevel(faction,level))spawnEncounter(true)
}
function spawnEncounter(wolf){
 const roadClear=parcelRoads()
 // Prefer the player's side, but do not place a reward directly at the gate.
 const origin=nodes[state.origin]||nodes[campaignBases()[0]]
 const anchors=[]
 for(const lane of lanes)for(let k=Math.max(2,lane.start??2);k<Math.min(lane.length-2,lane.end??lane.length-2);k+=3){
  const a=lane[k],b=lane[k+1],d=dist(a,b);if(d>.1)anchors.push({a,b,d})
 }
 anchors.sort((a,b)=>Math.abs(dist(a.a,origin)-100)-Math.abs(dist(b.a,origin)-100))
 for(const {a,b,d} of anchors)for(const sign of [-1,1])for(const length of [49,61,73]){
  const dx=sign*(b.y-a.y)/d,dy=-sign*(b.x-a.x)/d
  const p=r=>({x:a.x+dx*r,y:a.y+dy*r})
  const g={...p(length),anchor:{x:a.x,y:a.y},approach:p(length-16),chest:p(length+17),hp:guardianMax,max:guardianMax,claimed:false,nextStrike:0}
  if(!guardianPlacementSafe(g,roadClear))continue
  if(!wolf){g.home={x:g.x,y:g.y};g.provoked=false;state.guardian=g;return}
  if(state.guardian&&[g,g.chest,g.anchor].some(p=>guardianSegmentDistance(p,state.guardian.anchor,state.guardian.chest)<55))continue
  const pack=Array.from({length:8},(_,i)=>{
   const along=-19+Math.floor(i/2)*7.8,side=(i%2?1:-1)*4
   const x=g.x+dx*along-dy*side,y=g.y+dy*along+dx*side
   return {x,y,hx:x,hy:y,hp:wolfHP,nextStrike:0}
  })
  if(pack.some(p=>!guardianDry(p)||dist(p,g.chest)<13))continue
  state.wolves={...g,pack,nation:typeof landAt==='function'?landAt(g.x,g.y):faction};return
 }
}
// Only the bonus approach uses the same crowd compression as a painted road.
function guardianSpurAt(x,y){
 return guardians().some(g=>guardianSegmentDistance({x,y},g.anchor,g.approach)<8.6)
}
function guardianDestination(p){return !!guardianForDestination(p)}
function guardianHitAt(p){
 return guardians().find(g=>!g.claimed&&seen(g)&&(dist(p,{x:g.x,y:g.y-11})<22||dist(p,g.chest)<11||g.pack?.some(w=>w.hp>0&&dist(p,w)<9)))
}
function guardianHit(p){return !!guardianHitAt(p)}
function validWolves(g){
 return validGuardian(g)&&Number.isInteger(g.nation)&&g.nation>=0&&g.nation<8&&Array.isArray(g.pack)&&g.pack.length===8&&
 g.pack.every(w=>guardianPoint(w)&&guardianPoint({x:w.hx,y:w.hy})&&Number.isFinite(w.hp)&&w.hp>=0&&w.hp<=wolfHP&&Number.isFinite(w.nextStrike)&&w.nextStrike>=0&&dist(w,{x:w.hx,y:w.hy})<=16&&dist({x:w.hx,y:w.hy},g)<23)&&
 new Set(g.pack.map(w=>w.hx+','+w.hy)).size===8&&g.claimed===g.pack.every(w=>w.hp===0)&&g.hp===(g.claimed?0:g.max)
}
// Recovered design: dry, bounded, navigable movement and direct home corridor.
function guardianMotionSafe(g,p){
 const home=guardianHome(g)
 if(dist(home,p)>guardianLeash+.001||!guardianDry(p)||!guardianDry(home))return false
 const n=Math.max(1,Math.ceil(dist(home,p)/2.5))
 for(let i=0;i<=n;i++){
  const v={x:home.x+(p.x-home.x)*i/n,y:home.y+(p.y-home.y)*i/n}
  if(!guardianDry(v)||nodes.some(a=>dist(a,v)<(a.castle?35:25))||lots.some(q=>parcelSegmentDistance(v,v,parcelFootprint(q))<36))return false
 }
 return straight(home,p)
}
function guardianMove(g,p,dt,stop=0){
 const d=dist(g,p),step=Math.min(Math.max(0,d-stop),guardianWalk*clamp(dt,0,.1))
 if(!step||!d)return false
 const n={x:g.x+(p.x-g.x)*step/d,y:g.y+(p.y-g.y)*step/d}
 if(!guardianMotionSafe(g,n)||!straight(g,n))return false
 g.x=n.x;g.y=n.y;return true
}
function guardianTick(dt=.05){
 if(state.peace>time)return
 for(const g of guardians()){
 if(g.claimed)continue
 const attackers=field.filter(u=>u.o===1&&u.hp>0&&!sheltered(u)&&guardianForDestination(u.dest)===g&&!(u.frozen>time)&&dist(u,g)<=u.range+11&&straight(u,g))
 if(g.pack){
  for(const u of attackers){
   const w=g.pack.filter(w=>w.hp>0).sort((a,b)=>dist(a,u)-dist(b,u))[0]
   if(!w||u.cd>0)continue
   u.cd=u.engine?2.45:.95;u.lastAttack=time;faceAlong(u,w.x-u.x,w.y-u.y)
   w.hp=Math.max(0,w.hp-u.atk);pulse(w,'−'+Math.round(u.atk),'#ffda89')
  }
  for(const w of g.pack){
   if(w.hp<=0)continue
   const target=attackers.filter(u=>u.hp>0).sort((a,b)=>dist(w,a)-dist(w,b))[0]
   const home={x:w.hx,y:w.hy},p=target||home,d=dist(w,p)
   if(d>2){
    const step=Math.min(d,13*clamp(dt,0,.1)),n={x:w.x+(p.x-w.x)*step/d,y:w.y+(p.y-w.y)*step/d}
    if(dist(n,home)<=16&&guardianDry(n)&&straight(w,n)&&g.pack.every(v=>v===w||v.hp<=0||dist(n,v)>4))Object.assign(w,n)
   }
   if(target&&dist(w,target)<14&&time>=w.nextStrike){w.nextStrike=time+2.6;target.hp-=3;target.hit=.15}
  }
  if(g.pack.every(w=>w.hp<=0)){
   g.hp=0;g.claimed=true;const amount=Math.max(0,Math.min(wolfMana,capacity()-stock[1]));stock[1]+=amount
   alertGame('Wolf pack defeated! +'+Math.floor(amount)+' mana');dirty=true
  }
  continue
 }
 for(const u of attackers){
  if(u.cd>0||g.hp<=0)continue
  u.cd=u.engine?2.45:.95;u.lastAttack=time
  faceAlong(u,g.x-u.x,g.y-u.y)
  const hp=g.hp;g.hp=Math.max(0,g.hp-u.atk);pulse(g,'−'+Math.round(u.atk),'#ffda89')
  if(g.hp<hp){if(!g.home)g.home={x:g.x,y:g.y};g.provoked=true}
 }
 if(g.hp<=0){
  g.claimed=true;g.provoked=false;delete g.slamAt
  const amount=Math.max(0,Math.min(guardianGold,capacity()-stock[0]))
  stock[0]+=amount;alertGame('Stone Guardian defeated! +'+Math.floor(amount)+' gold');dirty=true;continue
 }
 // Only actual positive damage activates the guardian. Passing troops,
 // hostiles, frozen troops, and retasked units never keep the fight alive.
 const home=guardianHome(g)
 if(g.provoked){
  const targets=field.filter(u=>u.o===1&&u.hp>0&&!sheltered(u)&&guardianForDestination(u.dest)===g&&!(u.frozen>time)&&dist(u,home)<=guardianLeash+12&&straight(u,g)).sort((a,b)=>dist(g,a)-dist(g,b))
  const target=targets[0]
  if(target)guardianMove(g,target,dt,12)
  else{delete g.slamAt;guardianMove(g,home,dt);if(dist(g,home)<.001){g.x=home.x;g.y=home.y;g.provoked=false}}
 }
 if(g.provoked&&g.slamAt!==undefined&&time>=g.slamAt){
  delete g.slamAt;g.impactAt=time
  for(const u of attackers){const d=dist(u,g);if(d<=29){u.hp-=Math.max(5,Math.round(13-d*.26));u.hit=.15;pulse(u,'Stone slam','#ff8762')}}
  if(typeof cue==='function')cue(typeof effectSpecs!=='undefined'&&effectSpecs.guardian?'guardian':0)
 }
 if(g.provoked&&attackers.length&&g.slamAt===undefined&&time>=g.nextStrike){g.slamAt=time+.58;g.nextStrike=g.slamAt+3.2}
 }
}
// Draw the narrow spur separately: it never changes the ordinary road/nav graph.
function guardianTrailArt(g,v=state?.guardian){
 if(!v)return
 const dx=v.chest.x-v.anchor.x,dy=v.chest.y-v.anchor.y,d=Math.hypot(dx,dy)||1
 const ux=dx/d,uy=dy/d,angle=Math.atan2(dy,dx)
 const dry=(x,y)=>x>4&&x<636&&y>5&&y<327&&!onRoadAt(x,y)&&Math.abs(y-waterY(x))>12+lakeWidth(x)
 g.save();g.lineCap='round';g.lineJoin='round'
 // Broken shoulders blend the established main road into the narrower
 // approach. No new points are added to the route or collision data.
 for(let j=5;j<d-4;j+=3.6)for(const side of [-1,1]){
  const off=side*(6.3+1.05*Math.sin(j*.76+guardianHome(v).x*.19+side))
  const x=v.anchor.x+ux*j-uy*off,y=v.anchor.y+uy*j+ux*off
  if(!dry(x,y))continue
  const realm=landAt(x,y),p=geology[realm],n=Math.sin(j*12.61+side)
  g.fillStyle=p[1]+'35'
  g.beginPath();g.ellipse(x,y,2.6+Math.abs(n)*1.3,1.4,angle,0,Math.PI*2);g.fill()
  g.fillStyle=roadMetals[realm]+'50'
  g.beginPath();g.ellipse(x,y,2.2+Math.abs(n)*.9,1,angle,0,Math.PI*2);g.fill()
 }
 g.beginPath();g.moveTo(v.anchor.x,v.anchor.y);g.lineTo(v.chest.x,v.chest.y)
 // Retain the old exact widths and centerline. Use the same main-road
 // pigment per biome, smoothly interpolated along the spur's real length.
 const join=Math.min(.32,14/d)
 for(const [w,color] of [[17,'#482b1628'],[14,'#81614051'],[11,'#b8977096'],[8,'#ceae849e']]){
  const edge=g.createLinearGradient(v.anchor.x,v.anchor.y,v.chest.x,v.chest.y)
  edge.addColorStop(0,color.slice(0,7)+'00');edge.addColorStop(join,color);edge.addColorStop(1,color)
  g.strokeStyle=edge;g.lineWidth=w;g.stroke()
 }
 const material=g.createLinearGradient(v.anchor.x,v.anchor.y,v.chest.x,v.chest.y)
 const count=Math.max(3,Math.ceil(d/8))
 for(let i=0;i<=count;i++){
  const t=i/count,x=v.anchor.x+dx*t,y=v.anchor.y+dy*t
  const alpha=Math.round(255*Math.min(1,t/join)).toString(16).padStart(2,'0')
  material.addColorStop(t,roadMetals[landAt(x,y)]+alpha)
 }
 g.strokeStyle=material
 g.globalAlpha=.36;g.lineWidth=13;g.stroke()
 g.globalAlpha=.76;g.lineWidth=9;g.stroke()
 if(typeof surfaceGrain==='function'){
  // The junction itself already has this grain on the main road. Avoid a
  // second opaque stamp with a rounded cap there.
  g.beginPath();g.moveTo(v.anchor.x+ux*6,v.anchor.y+uy*6);g.lineTo(v.chest.x,v.chest.y)
  g.strokeStyle=surfaceGrain(g,true)
  g.globalAlpha=.40;g.lineWidth=14;g.stroke()
  g.globalAlpha=.91;g.lineWidth=9;g.stroke()
 }
 // Worn foot tracks inside the narrow trail rather than a wide roadway.
 for(const side of [-1,1]){
  g.beginPath()
  for(let j=10;j<d-6;j+=3){
   const off=side*(2.35+.24*Math.sin(j*.19+v.x))
   const x=v.anchor.x+ux*j-uy*off,y=v.anchor.y+uy*j+ux*off
   if(j===10)g.moveTo(x,y);else g.lineTo(x,y)
  }
  g.strokeStyle='#594b3928';g.globalAlpha=.8;g.lineWidth=.9;g.stroke()
 }
 // Small faceted gravel and irregular mineral flecks on the dry verge,
 // sampled deterministically from world coordinates. Never repaint water
 // or the existing main road at the junction.
 g.globalAlpha=.84
 for(let j=3;j<d-3;j+=1.9){
  const n=Math.sin(j*23.317+guardianHome(v).x*4.6),side=Math.sin(j*9.137+guardianHome(v).y)
  const x=v.anchor.x+ux*j-uy*side*6.15,y=v.anchor.y+uy*j+ux*side*6.15
  if(!dry(x,y))continue
  const p=geology[landAt(x,y)]
  if(Math.abs(n)>.79)sceneryPebble(g,x,y,.76+Math.abs(n)*.83,.52+Math.abs(side)*.38,p)
  else{
   g.fillStyle=(n>0?p[2]:p[1])+'98'
   groundFleck(g,x,y,.45+Math.abs(n)*1.05,.26+Math.abs(side)*.38,j)
  }
 }
 g.restore()
}
// Visual assets only. The guardian remains the original stationary optional
// encounter; no pose, body part, pebble or shadow participates in simulation.
let guardianSprite=null,guardianParts=null
const guardianChestCache=[],guardianChestShadowCache=[],guardianGroundCache=new Map(),guardianVisualTracks=new WeakMap()
function guardianPartsImage(){
 if(!guardianParts&&typeof Image!=='undefined'){
  guardianParts=new Image();guardianParts.fetchPriority='low'
  guardianParts.onload=()=>{if(typeof loop==='function')loop.still=false}
  guardianParts.src='assets/models/units/guardian-parts.webp'
 }
 return guardianParts
}
function guardianPolygon(g,points,fill,stroke=null,width=.35){
 g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function guardianGradient(g,x,y,xx,yy,stops){
 const ink=g.createLinearGradient(x,y,xx,yy)
 stops.forEach(([at,color])=>ink.addColorStop(at,color));return ink
}
// A small deterministic material pass, baked only once per chest state.
// Local seeded marks never consume the gameplay RNG or vary frame to frame.
function chestSurface(g,points,material,phase){
 let n=phase
 const sample=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top
 const metal=material==='metal'
 g.save();guardianPolygon(g,points,null);g.clip()
 if(!metal){
  // Irregular dense fibres and soft stain pools make this an aged timber
  // surface instead of a perfectly uniform fill between outline strokes.
  for(let i=0;i<35;i++){
   const x=left+sample()*w,y=top+sample()*h,r=.24+sample()*.62
   g.fillStyle=i%2?'#e7b77b26':'#482b2039'
   g.beginPath();g.ellipse(x,y,r,.06+sample()*.22,-.13,0,Math.PI*2);g.fill()
  }
 }
 for(let i=0;i<(metal?18:100);i++){
  const x=left+sample()*w,y=top+sample()*h,span=(metal?.15:.35)+sample()*(metal?.6:3.1),bend=(sample()-.5)*.42
  g.strokeStyle=metal?(i%3?'#462e1c57':'#fff0bb8f'):(i%3?'#4c2b1d69':'#ecb77d78')
  g.lineWidth=(metal?.075:.10)+sample()*.13;g.beginPath();g.moveTo(x,y)
  if(metal)g.lineTo(x+span*.23,y+span)
  else g.bezierCurveTo(x+span*.3,y+bend,x+span*.72,y-bend,x+span,y+bend*.4)
  g.stroke()
 }
 g.restore()
}
function guardianChestArt(open){
 const key=Number(!!open)
 if(guardianChestCache[key])return guardianChestCache[key]
 // The existing 21×14 world footprint, rasterized once at close-up detail.
 const pic=document.createElement('canvas');pic.width=256;pic.height=224
 const g=pic.getContext('2d');g.translate(128,144);g.scale(8,8)
 g.lineJoin='round';g.lineCap='round'
 const dark='#382218',edge='#53331e'
 const wood=guardianGradient(g,0,-6,0,6,[[0,'#bd8c57'],[.25,'#906039'],[.49,'#9b683c'],[.78,'#744723'],[1,'#492d1b']])
 const side=guardianGradient(g,7,-7,11,6,[[0,'#8d572d'],[.48,'#69401f'],[1,'#372316']])
 const lid=guardianGradient(g,-8,-13,11,-4,[[0,'#d79b59'],[.55,'#ad7138'],[1,'#744322']])
 const brass=guardianGradient(g,-1,-7,1,6,[[0,'#e6c793'],[.14,'#be9258'],[.41,'#87633c'],[.57,'#bba16c'],[.77,'#8e653e'],[1,'#503a24']])
 const front=[[-9,-5],[7,-5],[7,6],[-9,6]],right=[[7,-5],[11,-8],[11,2],[7,6]],top=[[-9,-5],[7,-5],[11,-8],[-5,-8]]
 if(open){
  // Open lid behind the box, leaving the dark, empty reward cavity clear.
  guardianPolygon(g,[[-5,-8],[11,-8],[11,-15],[-5,-15]],guardianGradient(g,0,-15,0,-8,[[0,'#a26a37'],[1,'#4b2d1b']]),dark,.65)
  guardianPolygon(g,[[-4.5,-14.5],[10.5,-14.5],[10.5,-13.8],[-4.5,-13.8]],brass,edge,.18)
  chestSurface(g,[[-5,-8],[11,-8],[11,-15],[-5,-15]],'wood',183)
  // Recessed inner boards and two worn hinges remain visible when opened.
  guardianPolygon(g,[[-3.4,-9],[8.8,-9],[8.8,-13.6],[-3.4,-13.6]],null,'#3f291b',.33)
  g.strokeStyle='#bc8e5e';g.lineWidth=.21;g.beginPath();g.moveTo(-3.2,-13.35);g.lineTo(8.5,-13.35);g.moveTo(-3.2,-11.2);g.lineTo(8.5,-11.2);g.stroke()
  g.fillStyle=brass;g.fillRect(-4.2,-14.7,1.1,6.6);g.fillRect(8.5,-14.7,1.1,6.6)
  for(const x of [-4.3,8.4])guardianPolygon(g,[[x,-9.6],[x+1.25,-9.6],[x+1.25,-8.25],[x,-8.25]],brass,edge,.24)
 }
 guardianPolygon(g,right,side,dark,.65);guardianPolygon(g,front,wood,dark,.65)
 chestSurface(g,front,'wood',319);chestSurface(g,right,'wood',702)
 // Real plank seams plus fine curved grain, clipped to each painted face.
 g.save();guardianPolygon(g,front,null);g.clip()
 for(let row=0;row<4;row++){
  const y=-5+row*2.75
  if(row){g.strokeStyle='#4c2b1bcc';g.lineWidth=.32;g.beginPath();g.moveTo(-9,y);g.lineTo(7,y+.10);g.stroke()}
  g.strokeStyle='#deb4829c';g.lineWidth=.22;g.beginPath();g.moveTo(-8.8,y+.35);g.lineTo(6.7,y+.35);g.stroke()
  for(let k=0;k<4;k++){
   const yy=y+.62+k*.44,phase=Math.sin(row*9+k*3.7)
   g.strokeStyle=k%2?'#d5a06866':'#56321d80';g.lineWidth=.14
   g.beginPath();g.moveTo(-9,yy);g.bezierCurveTo(-5,yy+phase*.35,-2,yy-.3,1,yy+.15);g.quadraticCurveTo(4,yy-.25,7,yy+.07);g.stroke()
  }
 }
 for(const [x,y] of [[-4.6,-.7],[2.6,3.7]]){
  g.strokeStyle='#51301e99';g.lineWidth=.2;g.beginPath();g.ellipse(x,y,1.1,.42,.18,0,Math.PI*2);g.stroke()
  g.strokeStyle='#e0a76a77';g.beginPath();g.ellipse(x,y,1.65,.68,.18,0,Math.PI*2);g.stroke()
 }
 g.restore()
 g.save();guardianPolygon(g,right,null);g.clip()
 for(let i=0;i<6;i++){
  const y=-4+i*1.7
  g.strokeStyle=i%2?'#b17a4966':'#35221799';g.lineWidth=.25
  g.beginPath();g.moveTo(7,y);g.lineTo(11,y-3.2);g.stroke()
 }
 g.restore()
 guardianPolygon(g,top,open?'#2d1b13':lid,dark,.65)
 if(open)guardianPolygon(g,[[-7,-5.3],[5.9,-5.3],[9.1,-7.2],[-4.2,-7.2]],'#17100c',edge,.3)
 else{
  chestSurface(g,top,'wood',173)
  g.save();guardianPolygon(g,top,null);g.clip()
  for(let i=0;i<6;i++){
   g.strokeStyle=i%2?'#efba7588':'#7a482b77';g.lineWidth=.17
   g.beginPath();g.moveTo(-8+i*.68,-5.2-i*.36);g.lineTo(6.8+i*.68,-5.2-i*.36);g.stroke()
  }
  g.restore()
  // A lid made from a dark end-grain chamfer and raised front rail.
  guardianPolygon(g,[[-9,-5],[7,-5],[7,-3.85],[-9,-3.85]],guardianGradient(g,0,-5,0,-3.85,[[0,'#e1b278'],[.26,'#af7847'],[1,'#56371f']]),edge,.28)
  guardianPolygon(g,[[7,-5],[11,-8],[11,-6.85],[7,-3.85]],guardianGradient(g,7,-5,11,-7,[[0,'#634127'],[1,'#a16b40']]),edge,.26)
  // A shallow raised lid panel and worn edge give the top actual relief.
  guardianPolygon(g,[[-7.7,-5.45],[5.9,-5.45],[9.2,-7.65],[-4.5,-7.65]],null,'#56371f',.28)
  g.strokeStyle='#e0b47c';g.lineWidth=.27;g.beginPath();g.moveTo(-7.7,-5.18);g.lineTo(5.9,-5.18);g.lineTo(9.4,-7.65);g.stroke()
 }
 // Bevelled bronze bands wrap all three visible surfaces and carry rivets.
 for(const x of [-7.8,4.5]){
  guardianPolygon(g,[[x,-5],[x+1.7,-5],[x+1.7,5.8],[x,5.8]],brass,edge,.32)
  chestSurface(g,[[x,-5],[x+1.7,-5],[x+1.7,5.8],[x,5.8]],'metal',x<0?97:239)
  if(!open)guardianPolygon(g,[[x,-5],[x+1.7,-5],[x+5.7,-8],[x+4,-8]],brass,edge,.22)
  g.strokeStyle='#efd4a4';g.lineWidth=.17;g.beginPath();g.moveTo(x+.38,-4.6);g.lineTo(x+.38,5.3);g.stroke()
  for(const y of [-3.6,3.8]){
   g.fillStyle='#4f301b';g.beginPath();g.arc(x+.85,y,.37,0,Math.PI*2);g.fill()
   g.fillStyle='#ecc785';g.beginPath();g.arc(x+.77,y-.1,.18,0,Math.PI*2);g.fill()
  }
 }
 guardianPolygon(g,[[9.5,-6.9],[10.5,-7.6],[10.5,2.4],[9.5,3.4]],brass,edge,.22)
 chestSurface(g,[[9.5,-6.9],[10.5,-7.6],[10.5,2.4],[9.5,3.4]],'metal',37)
 g.strokeStyle='#d9bb8a';g.lineWidth=.36;g.beginPath();g.moveTo(-8.8,-4.8);g.lineTo(6.9,-4.8);g.lineTo(10.7,-7.7);g.stroke()
 // Raised hinge, shaded under the lip. Bake wear into the two cached states.
 const lip=guardianGradient(g,0,-5,0,-3.4,[[0,'#30170dcc'],[1,'#30170d00']])
 g.fillStyle=lip;g.fillRect(-8.8,-4.72,15.5,1.32)
 if(!open){
  guardianPolygon(g,[[-1.43,-5],[1,-5],[1,-2],[-1.43,-2]],brass,edge,.27)
  guardianPolygon(g,[[-1.43,-5],[1,-5],[3,-6.5],[.57,-6.5]],brass,edge,.23)
 }
 for(const x of [-7.8,4.5]){
  g.fillStyle='#3f1f1399';g.fillRect(x+.1,-.25,1.5,.44)
  g.fillStyle='#d9b786';g.fillRect(x+.1,.19,1.5,.19)
 }
 // Low bevel on the solid wood sill, catches light above the occlusion.
 guardianPolygon(g,[[-8.75,4.93],[6.75,4.93],[6.75,5.92],[-8.75,5.92]],guardianGradient(g,0,4.9,0,6,[[0,'#b68654'],[.30,'#875633'],[1,'#3f291b']]),edge,.28)
 // Recessed lock on the centre board, readable at both viewing scales.
 guardianPolygon(g,[[-2.5,-2.8],[2.2,-2.8],[2.7,-2.2],[2.7,1.9],[2.1,2.5],[-2.5,2.5],[-3,1.9],[-3,-2.2]],'#39241a',dark,.3)
 guardianPolygon(g,[[-2.3,-2.5],[1.9,-2.5],[2.3,-2.1],[2.3,1.7],[1.9,2.1],[-2.3,2.1],[-2.65,1.7],[-2.65,-2.1]],brass,edge,.22)
 g.fillStyle='#302015';g.beginPath();g.arc(-.15,-.6,.56,0,Math.PI*2);g.fill();g.fillRect(-.39,-.3,.48,1.18)
 g.strokeStyle='#f6d58e';g.lineWidth=.22;g.beginPath();g.moveTo(-2.2,-2.1);g.lineTo(1.8,-2.1);g.stroke()
 for(const x of [-1.93,1.6])for(const y of [-1.68,1.32]){
  g.fillStyle=dark;g.beginPath();g.arc(x,y,.29,0,Math.PI*2);g.fill()
  g.fillStyle='#ffe5ae';g.beginPath();g.arc(x-.07,y-.09,.16,0,Math.PI*2);g.fill()
 }
 guardianChestCache[key]=pic;return pic
}
// The chest sits on a small parallelogram rather than a circular base.
// Bake the ground projection in two states so a single blit replaces the
// old displaced elliptical shadows, independent of resolution or quality.
function guardianChestShadow(open){
 const key=Number(!!open)
 if(guardianChestShadowCache[key])return guardianChestShadowCache[key]
 const pic=document.createElement('canvas');pic.width=320;pic.height=160
 const g=pic.getContext('2d');g.translate(128,48);g.scale(8,8)
 g.lineJoin='round';g.lineCap='round'
 const base=[[-9,6],[7,6],[11,2],[-5,2]]
 // The box's short cast shadow follows the upper-left scene light. The
 // opened raised lid extends the softer far edge, never the base contact.
 const dx=open?6.2:4.7,dy=open?2.45:1.75
 const cast=[[-9,6],[7+dx,6+dy],[11+dx,2+dy],[11,2],[-5,2]]
 guardianPolygon(g,cast,'#21191f25','#21191f08',4.1)
 guardianPolygon(g,cast,null,'#21191f0e',3.2)
 guardianPolygon(g,cast,null,'#21191f14',2.2)
 guardianPolygon(g,cast,null,'#21191f1a',1.25)
 // Exact solid contact under the sill and its right side; soft outer
 // strokes merge into the cast while the dark core touches the painted base.
 guardianPolygon(g,base,'#20171b48','#20171b13',3.3)
 guardianPolygon(g,base,null,'#20171b26',2.1)
 guardianPolygon(g,base,null,'#20171b3b',1.2)
 g.strokeStyle='#20171b65';g.lineWidth=.72
 g.beginPath();g.moveTo(-8.8,5.98);g.lineTo(7,5.98);g.lineTo(10.85,2.1);g.stroke()
 guardianChestShadowCache[key]=pic;return pic
}
function guardianGroundMark(kind,biome){
 const key=kind+':'+biome
 if(guardianGroundCache.has(key))return guardianGroundCache.get(key)
 const pic=document.createElement('canvas');pic.width=160;pic.height=80
 const g=pic.getContext('2d');g.translate(80,40);g.scale(4,4)
 const p=geology[biome]||geology[0]
 const radius=kind==='body'?19:12,fade=g.createRadialGradient(0,0,0,0,0,radius)
 // A nearly transparent local soil blend with no extra geometry/collider.
 fade.addColorStop(0,p[0]+'36');fade.addColorStop(.62,p[0]+'23');fade.addColorStop(1,p[0]+'00')
 g.save();g.scale(1,.32);g.fillStyle=fade;g.fillRect(-radius,-radius,2*radius,2*radius);g.restore()
 const stones=kind==='body'?[[-16,2,1.25],[-11,5,.9],[12,5,1.1],[17,2,.8],[4,7,.65]]:[[-10,3,.75],[9,4,1],[5,6,.65],[-6,6,.55]]
 for(const [x,y,r] of stones){
  g.fillStyle='#30251e66';g.beginPath();g.ellipse(x+.2,y+.35,r*1.22,r*.52,0,0,Math.PI*2);g.fill()
  guardianPolygon(g,[[x-r,y],[x-r*.5,y-r*.58],[x+r*.35,y-r*.65],[x+r,y-r*.12],[x+r*.48,y+r*.38],[x-r*.64,y+r*.37]],p[1],null)
  guardianPolygon(g,[[x-r,y],[x-r*.5,y-r*.58],[x+r*.35,y-r*.65],[x+r*.26,y-r*.15],[x-r*.2,y+r*.14]],p[2]+'ba',null)
 }
 guardianGroundCache.set(key,pic);return pic
}
function guardianPose(seconds,pace,gait,impact,hurt,quiet){
 if(quiet)return {torsoY:0,torsoAngle:0,leftArm:0,rightArm:0,leftLeg:0,rightLeg:0,leftLift:0,rightLift:0,impact:0}
 const sway=Math.sin(seconds*1.45),step=Math.sin(gait)*pace
 const settle=4*impact*(1-impact)
 // Heavy, opposing limb phases; small idle weight shifts keep both rocky
 // feet grounded. Strike recovery is tied to the real existing hit event.
 return {
  torsoY:.30*sway-.7*Math.abs(step)+1.65*impact-.76*settle+.45*hurt,
  torsoAngle:.018*sway+.034*step+.065*impact-.045*hurt,
  leftArm:-.028*sway-.24*step-.32*impact+.115*settle+.035*hurt,
  rightArm:.028*sway+.24*step+.63*impact-.255*settle-.035*hurt,
  leftLeg:.012*sway+.20*step-.047*impact,
  rightLeg:-.012*sway-.20*step+.047*impact,
  leftLift:Math.max(0,step)*1.8,
  rightLift:Math.max(0,-step)*1.8,impact
 }
}
function guardianVisualPose(g,seconds,quiet){
 let track=guardianVisualTracks.get(g)
 if(!track){track={x:g.x,y:g.y,t:seconds,hp:g.hp,gait:0,pace:0,hurtAt:-Infinity};guardianVisualTracks.set(g,track)}
 const dt=seconds-track.t,travel=Math.hypot(g.x-track.x,g.y-track.y)
 if(dt>0){
  if(dt<.5&&travel<20){
   track.gait=(track.gait+travel*.45)%(2*Math.PI)
   track.pace+=(clamp(travel/dt/22,0,1)-track.pace)*(1-Math.exp(-dt*10))
  }else track.pace=0
 }
 if(g.hp<track.hp)track.hurtAt=seconds
 if(quiet)track.pace=0
 Object.assign(track,{x:g.x,y:g.y,t:seconds,hp:g.hp})
 const age=seconds-(g.impactAt??(g.slamAt===undefined?g.nextStrike-2.1:Infinity))
 const impact=g.nextStrike>0&&age>=0&&age<.52?(1-age/.52)**2:0
 const hurt=clamp(1-(seconds-track.hurtAt)/.18,0,1)
 const pose=guardianPose(typeof ambientClock==='function'?ambientClock():seconds,track.pace,track.gait,impact,hurt,quiet)
 if(!quiet&&g.slamAt!==undefined){
  const wind=clamp(1-(g.slamAt-seconds)/.58,0,1)
  pose.leftArm=-1.35*wind;pose.rightArm=1.35*wind;pose.torsoY=-2*wind
 }else if(!quiet&&g.impactAt!==undefined&&impact>0){
  pose.leftArm=.9*impact;pose.rightArm=-.9*impact;pose.torsoY=2*impact
 }
 return pose
}
function guardianLayer(g,image,slot,x,y,angle,pivotX,pivotY,lift=0){
 const cell=320,w=50,h=45,px=pivotX*w/207,py=pivotY*h/198
 g.save();g.translate(x+px,y+py-lift);g.rotate(angle)
 g.drawImage(image,slot*cell,0,cell,cell,-px,-py,w,h);g.restore()
}
// Wolf artwork is a quadruped portrait with transparent canvas padding.
// The normal miniature cache measures its visible support baseline; the
// measured per-nation directional rows below cover restricted file:// readback.
const wolfFootRows=[[66,66,62],[68,68,64],[69,69,64],[67,68,63],[69,69,66],[69,70,67],[72,72,69],[65,66,61]]
function wolfFootAnchor(im,nation,heading){
 const row=heading==='north'?0:heading==='south'?1:2
 return im.footAnchor??(wolfFootRows[nation]||wolfFootRows[0])[row]/76
}
function guardianArt(g=state?.guardian){
 if(!g||!seen(g))return
 const quiet=quality.value==='Low'||(typeof pilotMotion==='function'?!pilotMotion():quieterMotion.matches)||paused||end
 const bodyBiome=landAt(g.x,g.y),chestBiome=landAt(g.chest.x,g.chest.y)
 // Local contact and scattered stones share the ground palette. Cached
 // decals sit below the objects and never alter navigation or hit tests.
 c.drawImage(guardianGroundMark('chest',chestBiome),g.chest.x-20,g.chest.y-8,40,20)
 c.drawImage(guardianChestShadow(g.claimed),g.chest.x-16,g.chest.y-6,40,20)
 c.drawImage(guardianChestArt(g.claimed),g.chest.x-16,g.chest.y-18,32,28)
 if(g.claimed)return
 if(g.pack){
  const quiet=quality.value==='Low'||(typeof pilotMotion==='function'?!pilotMotion():quieterMotion.matches)||paused||end
  for(const w of g.pack.filter(w=>w.hp>0).sort((a,b)=>a.y-b.y)){
   const face=g.approach.x<w.x?-1:1,heading=Math.abs(g.approach.y-w.y)>Math.abs(g.approach.x-w.x)?(g.approach.y<w.y?'north':'south'):'east'
   const u={i:2,skin:76+g.nation*7,nation:g.nation,o:0,face,heading}
   const im=miniature(u,76,2,false),breath=quiet?0:Math.sin((typeof ambientClock==='function'?ambientClock():time)*3+w.hx)*.14
   const height=13+breath,anchor=wolfFootAnchor(im,g.nation,heading)
   // A narrow cast shadow stays behind the body; dense paw contact stays
   // planted at the visible foot line even on low/reduced-motion quality.
   if(quality.value==='High'){c.save();c.globalAlpha=.48;contactShadow(c,w.x+.7,w.y+.38,5.5,1.8);c.restore()}
   const span=heading==='east'?2.9:1.55
   contactShadow(c,w.x-span,w.y-.16,2.25,1.18)
   contactShadow(c,w.x+span,w.y-.16,2.25,1.18)
   c.drawImage(im,w.x-6.5,w.y-height*anchor,13,height)
  }
  return
 }
 const pose=guardianVisualPose(g,time,quiet)
 c.drawImage(guardianGroundMark('body',bodyBiome),g.x-20,g.y-6,40,20)
 if(quality.value==='High'){
  c.save();c.globalAlpha=.63;contactShadow(c,g.x+4,g.y+4,23,7.8);c.restore()
 }
 contactShadow(c,g.x,g.y+3,19,6)
 c.save();c.globalAlpha=.75
 contactShadow(c,g.x-7,g.y+3,6,2.3)
 contactShadow(c,g.x+7,g.y+3,6,2.3)
 c.restore()
 // A brief grounded dust scatter follows the existing strike clock, not
 // an extra hit or simulation event. It stays beneath the rocky silhouette.
 if(pose.impact>.015){
  const spread=1-Math.sqrt(pose.impact),p=geology[bodyBiome]||geology[0]
  c.save();c.globalAlpha=.33*pose.impact;c.fillStyle=p[2]
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+.3,r=8+spread*12
   c.beginPath();c.ellipse(g.x+Math.cos(a)*r,g.y+3+Math.sin(a)*r*.3,.6+spread*1.1,.35+spread*.45,0,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
 if(!quiet&&(g.slamAt!==undefined||g.impactAt!==undefined&&time-g.impactAt<.5)){
  const impact=g.slamAt===undefined?clamp((time-g.impactAt)/.5,0,1):0
  c.save();c.globalAlpha=.38*(1-impact);c.strokeStyle='#e7c6a0';c.lineWidth=1.2
  c.beginPath();c.ellipse(g.x,g.y,9+impact*20,3+impact*8,0,0,Math.PI*2);c.stroke();c.restore()
 }
 const atlas=guardianPartsImage(),x=g.x-25,y=g.y-38
 if(atlas?.naturalWidth===1920&&atlas.naturalHeight===320){
  if(quiet)c.drawImage(atlas,0,0,320,320,x,y,50,45)
  else{
   guardianLayer(c,atlas,1,x,y,pose.leftLeg,77,115,pose.leftLift)
   guardianLayer(c,atlas,2,x,y,pose.rightLeg,130,115,pose.rightLift)
   // The head/torso and shoulders share a parent transform, maintaining
   // overlapping rocky joints rather than separating cutout fragments.
   c.save();c.translate(g.x,y+23+pose.torsoY);c.rotate(pose.torsoAngle);c.translate(-g.x,-y-23)
   guardianLayer(c,atlas,3,x,y,0,104,96)
   guardianLayer(c,atlas,4,x,y,pose.leftArm,63,55)
   guardianLayer(c,atlas,5,x,y,pose.rightArm,144,55)
   c.restore()
  }
 }else{
  // Keep the original sprite available while the optional enhanced sheet
  // loads, including offline installations without the new art yet.
  if(!guardianSprite&&marchArt[1].naturalWidth){
   const sprite=document.createElement('canvas');sprite.width=sprite.height=228
   const ctx=sprite.getContext('2d');ctx.imageSmoothingQuality='high';ctx.filter='saturate(.58) brightness(.93)'
   ctx.drawImage(marchArt[1],1,833,207,198,0,0,228,228);guardianSprite=sprite
  }
  if(guardianSprite)c.drawImage(guardianSprite,x,y,50,45)
  else{c.fillStyle='#898e83';c.beginPath();c.arc(g.x,g.y-13,15,0,7);c.fill()}
 }
 bar(g.x,g.y-41,g.hp/g.max,'#d4ba71')
 c.save();c.font='bold 5px Georgia';c.textAlign='center';c.lineWidth=1.2;c.strokeStyle='#241b13';c.fillStyle='#eeddac'
 c.strokeText('STONE GUARDIAN',g.x,g.y-45);c.fillText('STONE GUARDIAN',g.x,g.y-45);c.restore()
}
