// A completely optional neutral encounter, independent from victory sites and factions.
const guardianLevels=new Set([4,8,16])
const guardianMax=150
const guardianGold=220
function guardianPoint(p){
 return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=8&&p.x<=632&&p.y>=12&&p.y<=324
}
function validGuardian(g){
 return !!g&&[g,g.anchor,g.approach,g.chest].every(guardianPoint)&&g.max===guardianMax&&
 Number.isFinite(g.hp)&&g.hp>=0&&g.hp<=g.max&&typeof g.claimed==='boolean'&&g.claimed===(g.hp===0)&&
 Number.isFinite(g.nextStrike)&&g.nextStrike>=0&&dist(g.anchor,g.approach)>20&&dist(g.anchor,g)<90&&
 dist(g.approach,g)>=10&&dist(g.approach,g)<=22&&dist(g,g.chest)>=8&&dist(g,g.chest)<=25
}
function guardianSegmentDistance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/Math.max(1,dx*dx+dy*dy),0,1)
 return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)
}
function guardianClearance(p,r=0){
 const g=state?.guardian
 return !!g&&(guardianSegmentDistance(p,g.anchor,g.chest)<r+8||dist(p,{x:g.x,y:g.y-10})<r+25||dist(p,g.chest)<r+12)
}
function guardianDry(p){
 return guardianPoint(p)&&!blocked[indexAt(p)]&&Math.abs(p.y-waterY(p.x))>13+lakeWidth(p.x)
}
function guardianPlacementSafe(g,roadClear=parcelRoads()){
 if(!validGuardian(g))return false
 const body={left:g.x-20,right:g.x+20,top:g.y-31,bottom:g.y+7}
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
 nodes.every(a=>dist(a,g)>52&&dist(a,g.chest)>42)&&[g.approach,g].every(guardianDry)
}
function spawnGuardian(){
 if(session!=='Story'||sideMission>=0||!guardianLevels.has(level))return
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
  if(guardianPlacementSafe(g,roadClear)){state.guardian=g;return}
 }
}
// Only the bonus approach uses the same crowd compression as a painted road.
function guardianSpurAt(x,y){
 const g=state?.guardian
 return !!g&&guardianSegmentDistance({x,y},g.anchor,g.approach)<8.6
}
function guardianDestination(p){
 const g=state?.guardian
 return !!g&&!!p&&dist(p,g.approach)<.05
}
function guardianHit(p){
 const g=state?.guardian
 return !!g&&!g.claimed&&seen(g)&&(dist(p,{x:g.x,y:g.y-11})<22||dist(p,g.chest)<11)
}
function guardianTick(){
 const g=state?.guardian
 if(!g||g.claimed||g.hp<=0||state.peace>time)return
 const attackers=field.filter(u=>u.o===1&&u.hp>0&&!sheltered(u)&&guardianDestination(u.dest)&&!(u.frozen>time)&&dist(u,g)<=u.range+11&&straight(u,g))
 for(const u of attackers){
  if(u.cd>0||g.hp<=0)continue
  u.cd=u.engine?2.45:.95;u.lastAttack=time
  faceAlong(u,g.x-u.x,g.y-u.y)
  g.hp=Math.max(0,g.hp-u.atk)
  pulse(g,'−'+Math.round(u.atk),'#ffda89')
 }
 if(g.hp<=0){
  g.claimed=true
  const amount=Math.max(0,Math.min(guardianGold,capacity()-stock[0]))
  stock[0]+=amount
  alertGame('Stone Guardian defeated! +'+Math.floor(amount)+' gold');dirty=true;return
 }
 if(attackers.length&&time>=g.nextStrike){
  const target=attackers.reduce((a,b)=>dist(a,g)<dist(b,g)?a:b)
  g.nextStrike=time+2.1;target.hp-=10;target.hit=.15
  pulse(target,'Stone strike','#ff8762')
 }
}
// Draw the narrow spur separately: it never changes the ordinary road/nav graph.
function guardianTrailArt(g){
 const v=state?.guardian
 if(!v)return
 g.save();g.lineCap='round';g.lineJoin='round'
 g.beginPath();g.moveTo(v.anchor.x,v.anchor.y);g.lineTo(v.chest.x,v.chest.y)
 // The same muted layered surface as existing paths; deterministic grit
 // follows the spur, leaving the ordinary movement graph untouched.
 for(const [w,color] of [[17,'#44332a22'],[14,'#78614a55'],[11,'#aa8a6caa'],[8,'#c7aa86aa']]){
  g.strokeStyle=color;g.lineWidth=w;g.stroke()
 }
 if(typeof surfaceGrain==='function'){
  g.globalAlpha=.78;g.strokeStyle=surfaceGrain(g,true);g.lineWidth=9;g.stroke()
 }
 const dx=v.chest.x-v.anchor.x,dy=v.chest.y-v.anchor.y,d=Math.hypot(dx,dy)||1
 g.globalAlpha=.62
 for(let j=2;j<d-2;j+=1.8){
  const n=Math.sin(j*23.317+v.x*4.6),side=Math.sin(j*9.137+v.y)
  const x=v.anchor.x+dx*j/d-dy/d*side*5.7,y=v.anchor.y+dy*j/d+dx/d*side*5.7
  g.fillStyle=n>0?'#ead4ad88':'#60483577'
  g.beginPath();g.ellipse(x,y,.4+Math.abs(n)*.85,.35+Math.abs(side)*.32,Math.atan2(dy,dx),0,Math.PI*2);g.fill()
 }
 g.restore()
}
let guardianSprite=null
function guardianArt(){
 const g=state?.guardian
 if(!g||!seen(g))return
 c.save();c.translate(g.chest.x,g.chest.y)
 softSpot(c,0,4,13,5,'#2d231bb0')
 const wood=c.createLinearGradient(0,-7,0,6);wood.addColorStop(0,'#bc8145');wood.addColorStop(.4,'#925728');wood.addColorStop(1,'#482b15')
 const gold=c.createLinearGradient(-10,-8,8,7);gold.addColorStop(0,'#fff0b0');gold.addColorStop(.38,'#d6a64c');gold.addColorStop(1,'#8a5427')
 c.lineWidth=.8;c.strokeStyle='#352216';c.fillStyle=wood
 c.beginPath();c.moveTo(-9,-5);c.lineTo(7,-5);c.lineTo(11,-8);c.lineTo(11,2);c.lineTo(7,6);c.lineTo(-9,6);c.closePath();c.fill();c.stroke()
 c.fillStyle='#56371c';c.beginPath();c.moveTo(7,-5);c.lineTo(11,-8);c.lineTo(11,2);c.lineTo(7,6);c.closePath();c.fill()
 c.lineWidth=.65;c.strokeStyle='#db9c5955'
 for(let i=0;i<5;i++){c.beginPath();c.moveTo(-8,-3+i*1.7);c.lineTo(6,-3+i*1.7);c.stroke()}
 c.fillStyle=gold;c.fillRect(-8,-5,1.8,11);c.fillRect(4.5,-5,1.8,11);c.fillRect(-2.2,-2.5,4.4,5)
 c.strokeStyle='#6b441c';c.strokeRect(-2.2,-2.5,4.4,5);c.fillStyle='#432811';c.fillRect(-.65,-.6,1.3,1.5)
 c.fillStyle=g.claimed?'#372a1e':'#c38b47';c.strokeStyle='#51341a'
 c.beginPath();c.moveTo(-9,-5);c.lineTo(7,-5);c.lineTo(11,g.claimed?-15:-8);c.lineTo(-5,g.claimed?-15:-8);c.closePath();c.fill();c.stroke()
 c.strokeStyle=gold;c.lineWidth=1.1;c.beginPath();c.moveTo(-8,-5);c.lineTo(6,-5);c.lineTo(10,g.claimed?-15:-8);c.stroke()
 c.restore()
 if(g.claimed)return
 c.save()
 softSpot(c,g.x,g.y+3,19,7,'#211d1999')
 if(!guardianSprite&&marchArt[1].naturalWidth){
  // Use the alpha-clean front view of the existing Lava Golem march atlas.
  const sprite=document.createElement('canvas');sprite.width=sprite.height=228
  const ctx=sprite.getContext('2d');ctx.imageSmoothingQuality='high';ctx.filter='saturate(.58) brightness(.93)'
  ctx.drawImage(marchArt[1],1,833,207,198,0,0,228,228);guardianSprite=sprite
 }
 if(guardianSprite){
  const motion=quality.value!=='Low'&&!quieterMotion.matches&&!paused&&!end?Math.sin(time*1.5)*.8:0
  c.drawImage(guardianSprite,g.x-25,g.y-38+motion,50,45-motion)
 }else{
  c.fillStyle='#898e83';c.beginPath();c.arc(g.x,g.y-13,15,0,7);c.fill()
 }
 c.restore()
 bar(g.x,g.y-41,g.hp/g.max,'#d4ba71')
 c.save();c.font='bold 5px Georgia';c.textAlign='center';c.lineWidth=1.2;c.strokeStyle='#241b13';c.fillStyle='#eeddac'
 c.strokeText('STONE GUARDIAN',g.x,g.y-45);c.fillText('STONE GUARDIAN',g.x,g.y-45);c.restore()
}
