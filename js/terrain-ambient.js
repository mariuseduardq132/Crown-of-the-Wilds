// Decorative terrain-only clock for standalone builds. In the combined
// motion revision, delegate to its single authoritative ambientClock and
// effective motion preference; do not advance a second simulation clock.
// Low/reduced motion remain static; game-time and weather assignment stay intact.
let terrainAmbientElapsed=0,terrainPuddlePlan=null,terrainPuddleNodes=null
function terrainMotion(){return quality.value!=='Low'&&(typeof ambientClock==='function'?pilotMotion():!quieterMotion.matches)}
function advanceTerrainAmbientClock(ms){
 if(typeof ambientClock==='function'||!terrainMotion()||paused||end||options.open||book.open)return
 terrainAmbientElapsed+=Math.min(.1,Math.max(0,ms/1000))
}
function terrainAmbientTime(){return terrainMotion()?(typeof ambientClock==='function'?ambientClock():terrainAmbientElapsed):0}
function resetTerrainAmbient(){terrainAmbientElapsed=0;terrainPuddleNodes=terrainPuddlePlan=null;livestockPlan=dawnSheepPrototype=null;livestockWalkers=new Set();livestockFrames.clear();dawnSheepFrames.clear();realmCowFrames.clear()}
// Weather assignments remain exactly the original seasonal/logical rule.
function terrainRainAt(x,y){const land=landAt(x,y);return seasonIndex()===0&&(land===0||land===5)}
function terrainPuddles(){
 if(terrainPuddleNodes===nodes)return terrainPuddlePlan
 const plan=[]
 for(let i=0;i<190&&plan.length<24;i++){
  const x=10+620*sceneryNoise(level+5,faction+9,i*3),y=14+304*sceneryNoise(faction+11,level+13,i*3+1),r=2.3+2.7*sceneryNoise(level,faction,i*3+2),p={x,y,r}
  if(region.flow&&Math.abs(y-waterY(x))<12+lakeWidth(x)+r||tributaryNear(p,r+5)||forest[indexAt(p)]||roadCost[indexAt(p)]<1||onRoadAt(x,y)||onRoadAt(x-r-2,y)||onRoadAt(x+r+2,y)||nodes.some(a=>dist(a,p)<(a.castle?37:30))||lots.some(a=>dist(a,p)<18)||plan.some(a=>dist(a,p)<23))continue
  plan.push(p)
 }
 terrainPuddleNodes=nodes;return terrainPuddlePlan=plan
}
function rainPuddles(now){
 if(seasonIndex()!==0||quality.value==='Low')return
 const high=quality.value==='High',limit=high?24:12
 c.save()
 for(const [i,p] of terrainPuddles().entries()){
  if(i>=limit)break;const {x,y,r}=p;if(!terrainRainAt(x,y)||!lightVisible(x,y,r+3))continue
  // Muted irregular wet-soil rim, a reflection and tiny fading raindrop rings.
  softSpot(c,x,y,r*1.5,r*.70,'#3b34295d')
  for(let k=0;k<4;k++){const a=i*2.7+k*1.6;softSpot(c,x+Math.cos(a)*r*.90,y+Math.sin(a)*r*.42,r*.30,r*.13,'#66584377')}
  c.save();c.translate(x,y);c.scale(r,r*.46);c.beginPath();c.moveTo(-1,-.08);c.bezierCurveTo(-.97,-.65,-.31,-.87,-.08,-.63);c.bezierCurveTo(.20,-.94,.52,-.65,.62,-.48);c.bezierCurveTo(1.05,-.45,1.03,.22,.71,.37);c.bezierCurveTo(.56,.76,.18,.70,-.06,.53);c.bezierCurveTo(-.39,.89,-.97,.60,-1,-.08);c.closePath();c.clip();const grad=c.createLinearGradient(-1,-1,1,1);grad.addColorStop(0,'#a5b4b1a6');grad.addColorStop(.52,'#5e7776a6');grad.addColorStop(1,'#35464b90');c.fillStyle=grad;c.fillRect(-1.1,-1.1,2.2,2.2)
  c.strokeStyle='#e7e9c84e';c.lineWidth=.055;c.beginPath();c.moveTo(-.75,-.27);c.quadraticCurveTo(-.52,-.55,-.11,-.39);c.stroke();c.strokeStyle='#263c3a9c';c.lineWidth=.09;c.beginPath();c.moveTo(-.67,.31);c.quadraticCurveTo(-.13,.68,.54,.43);c.stroke()
  for(let k=0;k<(high?2:1);k++){const f=(now*.91+i*.617+k*.49)%1;c.globalAlpha=.52*Math.sin(f*Math.PI);c.strokeStyle='#e7ffff';c.lineWidth=.035;c.beginPath();c.ellipse(-.23+k*.50,-.13+k*.18,.05+.53*f,.05+.46*f,0,0,7);c.stroke()}c.restore()
 }
 c.restore()
}
// Floating prop moves with the existing flow, wraps invisibly past the map
// edge, ducks behind existing deck footprints, and never enters navigation.
function floatingLogPose(now,flow){
 const dir=Math.sign(flow)||1,x=((now*8*dir+115+640)%640+640)%640,near=crossings.some(p=>Math.abs(p.x-x)<23)
 return {x,y:waterY(x)+.65*Math.sin(now*1.8),angle:Math.atan2(waterY(Math.min(640,x+1))-waterY(Math.max(0,x-1)),2)+.08*Math.sin(now*1.2),alpha:near?0:Math.min(1,x/15,(640-x)/15),dir}
}
function floatingLogArt(now){
 if(!region.flow||!terrainMotion()||quality.value==='Low')return
 const p=floatingLogPose(now,region.flow);if(p.alpha<=0||!lightVisible(p.x,p.y,13))return
 c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=p.alpha;const dir=p.dir
 const length=8.5,depth=1.6
 c.fillStyle='#15364b68';c.beginPath();c.ellipse(0,1.1,length*.56,depth*.72,0,0,7);c.fill()
 c.strokeStyle='#d5fff29c';c.lineWidth=.35;for(let i=0;i<3;i++){const t=(now*.62+i*.32)%1;c.globalAlpha=p.alpha*(1-t)*.62;c.beginPath();c.moveTo(-dir*(length*.42+4*t),.8+t);c.quadraticCurveTo(-dir*(length*.75+5*t),.2,-dir*(length+7*t),-1.6*t);c.stroke()}
 c.globalAlpha=p.alpha;const bark=c.createLinearGradient(0,-depth,0,depth);bark.addColorStop(0,'#c79b5a');bark.addColorStop(.35,'#98643d');bark.addColorStop(1,'#483022');c.fillStyle=bark;c.beginPath();c.moveTo(-length*.48,-.35);c.quadraticCurveTo(-length*.44,-depth,-length*.12,-depth*.79);c.lineTo(length*.34,-depth*.88);c.quadraticCurveTo(length*.52,-.75,length*.47,.88);c.quadraticCurveTo(length*.33,depth,length*.03,depth*.72);c.lineTo(-length*.35,depth*.69);c.quadraticCurveTo(-length*.54,.7,-length*.48,-.35);c.closePath();c.fill();c.strokeStyle='#392517';c.lineWidth=.33;c.stroke()
 for(let i=0;i<4;i++){const y=-.86+i*.48;c.strokeStyle=i%2?'#d3a46b98':'#4a2d1f9c';c.lineWidth=i%2?.17:.23;c.beginPath();c.moveTo(-length*.36,y);c.quadraticCurveTo(-length*.05,y+.32*Math.sin(i*2.4),length*.30,y+.06*Math.cos(i));c.stroke()}
 c.fillStyle='#d0a76c';c.beginPath();c.ellipse(length*.42,0,.7,1.26,-.1,0,7);c.fill();c.strokeStyle='#90633d';c.lineWidth=.28;c.beginPath();c.ellipse(length*.42,0,.36,.78,-.1,0,7);c.stroke();c.strokeStyle='#e4bc806d';c.beginPath();c.moveTo(-length*.39,-.55);c.lineTo(length*.25,-.78);c.stroke();c.restore()
}
// Broader moving glints spread over genuinely wide pools while the existing
// river channel/tributaries keep their native flow and bank geometry.
function lakeGlints(now){
 if(!region.flow||!terrainMotion())return
 const n=quality.value==='High'?(touchPlots.matches?10:17):6
 let clipped=false
 for(let i=0;i<n;i++){
  const x=((i*97+now*(3.7+i%3)*Math.sign(region.flow))%640+640)%640,w=lakeWidth(x);if(w<6||crossings.some(p=>Math.abs(p.x-x)<21))continue
  const y=waterY(x)+w*.67*Math.sin(i*12.3),f=.5+.5*Math.sin(now*.96+i*2.7),len=2+5*f;if(!lightVisible(x,y,len))continue
  if(!clipped){c.save();waterBandPath(c,3.8,.87);c.clip();c.lineCap='round';clipped=true}
  c.globalAlpha=.18+.24*f;c.strokeStyle='#d9fff4';c.lineWidth=.42+f*.23;c.beginPath();c.moveTo(x-len,y);c.quadraticCurveTo(x,y-.8,x+len,y+.2);c.stroke()
 }
 if(clipped)c.restore()
}

// Decorative grazing herds. Map-local placements never consult rand(), and
// remain fixed across ownership changes, zoom bakes and quality changes.
let livestockPlan=null,dawnSheepPrototype=null,livestockWalkers=new Set()
const livestockCoats=[
 ['#f4e3bf','#c5b495','#847966','#d4a875','#9b6b42','#573e2f','#f4e2be','#806955'],
 ['#fff8e9','#d6dce1','#8996a7','#c8b7a5','#8f9ea8','#4b5864','#35414d','#a99f9e'],
 ['#f6d5a5','#d0a571','#977346','#ecd09e','#bd8956','#76502e','#734a32','#a47a57'],
 ['#ddd1d2','#9f8c9d','#685864','#a2959b','#726373','#3f374a','#d2c4bd','#8c727b'],
 ['#cdc0a7','#9c8c75','#61594c','#a49780','#6a6051','#393732','#c7b7a0','#776352'],
 ['#f7edd6','#c7c1aa','#827d68','#fff1d2','#c9b698','#7f6d54','#765542','#aa8572'],
 ['#ccaa8d','#9b7564','#644a42','#d49b6a','#a45a41','#653d34','#4c302a','#bc7f63'],
 ['#e7e5f1','#b2b1d1','#77758f','#d4d1e2','#9691b1','#54556f','#555370','#b2a1b6']
]
function livestockNoise(i,salt){
 let n=Math.imul(i+1,1597334677)^Math.imul(salt+1,3812015801)^Math.imul(level+31,2246822519)^Math.imul(faction+1,3266489917)
 n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b)
 return ((n^n>>>16)>>>0)/4294967296
}
// The large rock faces at the edge are part of the authored terrain raster,
// not scatterStone objects. Keep the whole animal and its walk inside the
// same conservative relief contour used for water, plus a side-rim buffer.
function livestockGroundClear(p){
 return p.x>=58&&p.x<=582&&p.y>=36&&p.y<=296&&
  (typeof tributaryReliefClear!=='function'||tributaryReliefClear(p,12))
}
function planLivestock(obstacles){
 const plan=[],buckets=Array.from({length:8},()=>[]),roadMargin=21
 const roadCells=new Set(),cell=16,key=(x,y)=>x+64*y
 for(const lane of lanes)for(let j=0;j<lane.length;j++){
  const a=lane[j],b=lane[j+1]||a,n=Math.max(1,Math.ceil(dist(a,b)/5))
  for(let k=0;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n
   for(let iy=Math.floor((y-roadMargin)/cell);iy<=Math.floor((y+roadMargin)/cell);iy++)for(let ix=Math.floor((x-roadMargin)/cell);ix<=Math.floor((x+roadMargin)/cell);ix++){
    const dx=Math.max(ix*cell-x,0,x-(ix+1)*cell),dy=Math.max(iy*cell-y,0,y-(iy+1)*cell)
    if(dx*dx+dy*dy<roadMargin*roadMargin)roadCells.add(key(ix,iy))
   }
  }
 }
 for(let i=0;i<1800;i++){
  const x=15+610*livestockNoise(i,1),y=18+296*livestockNoise(i,2),p={x,y}
  if(!livestockGroundClear(p)||roadCells.has(key(Math.floor(x/cell),Math.floor(y/cell)))||onRoadAt(x,y)||blocked[indexAt(p)]||forest[indexAt(p)])continue
  if(region.flow&&Math.abs(y-waterY(x))<22+lakeWidth(x)||tributaryNear(p,12)||crossings.some(q=>dist(p,q)<30))continue
  if(nodes.some(q=>dist(p,q)<(q.castle?47:38))||lots.some(q=>dist(p,q)<28)||obstacles.some(q=>dist(p,q)<q.r+8))continue
  if(typeof guardianClearance==='function'&&guardianClearance(p,16))continue
  const realm=subduedBiomeAt(x,y);if(buckets[realm])buckets[realm].push({...p,realm,i})
 }
 const counts=Array(8).fill(0)
 for(let round=0;round<24&&plan.length<24;round++)for(let j=0;j<8&&plan.length<24;j++){
  const realm=(j+faction)%8,b=buckets[realm]
  while(b.length){const p=b.pop();if(plan.some(q=>dist(p,q)<15))continue
   const species=counts[realm]++%2?'cow':'sheep',scale=.91+.18*livestockNoise(p.i,3)
   plan.push({x:p.x,y:p.y,realm,species,scale,flip:livestockNoise(p.i,4)<.5?-1:1,phase:livestockNoise(p.i,5)*6});break
  }
 }
 return plan.sort((a,b)=>a.y-b.y)
}
function livestockPose(now,phase,motion){
 if(!motion)return 0
 const t=((now+phase)%6+6)%6
 const amount=t<.65?0:t<1.6?(t-.65)/.95:t<3.9?1:t<5?(5-t)/1.1:0
 return Math.round(6*amount*amount*(3-2*amount))
}
function livestockWoolClumps(){return [
 {x:-3.03,y:-3.69,rx:1.04,ry:1.05},{x:-1.71,y:-3.11,rx:1.42,ry:.83},{x:.12,y:-3.06,rx:1.52,ry:.89},{x:1.93,y:-3.33,rx:1.20,ry:1.04},{x:3.05,y:-3.87,rx:.92,ry:1.10},
 {x:-3.18,y:-5.16,rx:1.18,ry:1.05},{x:-1.92,y:-5.48,rx:1.52,ry:1.13},{x:-.22,y:-5.58,rx:1.63,ry:1.09},{x:1.50,y:-5.39,rx:1.37,ry:1.12},{x:2.86,y:-5.03,rx:1.04,ry:1.00},
 {x:-2.26,y:-4.27,rx:1.47,ry:.98},{x:-.48,y:-4.26,rx:1.66,ry:1.08},{x:1.32,y:-4.27,rx:1.38,ry:1.00}
]}
function livestockTint(a,b,t){const n=parseInt(a.slice(1,7),16),m=parseInt(b.slice(1,7),16);return '#'+[16,8,0].map(k=>Math.round((n>>k&255)*(1-t)+(m>>k&255)*t).toString(16).padStart(2,'0')).join('')}
const livestockFrames=new Map()
function livestockFrameKey(realm,species,pose,flip){return (((realm*2+(species==='cow'?1:0))*7+pose)*2+(flip===1?1:0))}
function livestockCanvas(){const tile=document.createElement('canvas');tile.width=112;tile.height=88;return tile}
function livestockPainter(g,flip,cow){
 g.scale(7,7);g.translate(8,9.5);g.scale(flip,1);const k=cow?1:.76;g.scale(k,k)
 g.lineCap='round';g.lineJoin='round'
 function oval(x,y,w,h,angle,tone,edge=null,weight=.14){g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fillStyle=tone;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke()}}
 function line(tone,w,...pts){g.strokeStyle=tone;g.lineWidth=w;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke()}
 function curve(tone,w,x,y,cx,cy,ex,ey){g.strokeStyle=tone;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,ex,ey);g.stroke()}
 function paint(fill,edge=null,w=.2){g.fillStyle=fill;g.fill();if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}}
 function gradient(x,y,x2,y2,stops){const g2=g.createLinearGradient(x,y,x2,y2);for(const [at,col] of stops)g2.addColorStop(at,col);return g2}
 return {oval,line,curve,paint,gradient}
}
function livestockLegRig(species){
 const cow=species==='cow',w=cow?[.72,.47,.29]:[.56,.37,.22]
 return [
  {far:true,hind:true,root:[-2.72,-4.35],knee:[-1.70,-2.34],hock:[-2.20,-1.19],foot:[-1.86,-.38],w},
  {far:true,hind:false,root:[1.55,-4.22],knee:[1.56,-2.18],hock:[1.49,-1.24],foot:[1.69,-.38],w},
  {far:false,hind:true,root:[-3.34,-4.17],knee:[-2.78,-2.23],hock:[-3.68,-.68],foot:[-3.31,.86],w},
  {far:false,hind:false,root:[2.78,-4.38],knee:[2.93,-1.76],hock:[2.75,-.61],foot:[2.94,.83],w}
 ]
}
function livestockBarrelPath(g,cow){
 g.beginPath()
 if(cow){
  g.moveTo(-4.22,-5.27);g.bezierCurveTo(-3.88,-6.29,-3.04,-6.53,-2.05,-6.26);g.bezierCurveTo(-.60,-5.99,.53,-6.22,1.53,-6.42);g.quadraticCurveTo(2.84,-6.85,3.55,-6.00)
  g.bezierCurveTo(4.19,-5.27,4.35,-4.55,3.98,-3.79);g.quadraticCurveTo(3.64,-2.93,2.77,-2.75);g.bezierCurveTo(1.50,-2.54,.59,-2.05,-.86,-2.17)
  g.quadraticCurveTo(-1.75,-2.18,-2.43,-2.58);g.quadraticCurveTo(-3.99,-2.54,-4.36,-4.01);g.quadraticCurveTo(-4.51,-4.72,-4.22,-5.27)
 }else{
  g.moveTo(-4.14,-4.30);g.quadraticCurveTo(-4.68,-5.16,-3.92,-5.73);g.quadraticCurveTo(-3.87,-6.49,-2.86,-6.46);g.quadraticCurveTo(-2.28,-7.00,-1.34,-6.69)
  g.quadraticCurveTo(-.56,-7.00,.20,-6.65);g.quadraticCurveTo(1.21,-6.92,1.90,-6.36);g.quadraticCurveTo(2.91,-6.65,3.27,-5.87);g.quadraticCurveTo(4.17,-5.55,4.03,-4.73)
  g.quadraticCurveTo(4.43,-3.93,3.75,-3.41);g.quadraticCurveTo(3.70,-2.66,2.68,-2.63);g.quadraticCurveTo(1.98,-2.10,1.12,-2.40);g.quadraticCurveTo(.24,-1.88,-.65,-2.29)
  g.quadraticCurveTo(-1.50,-1.93,-2.34,-2.42);g.quadraticCurveTo(-3.42,-2.32,-3.68,-3.19);g.quadraticCurveTo(-4.51,-3.50,-4.14,-4.30)
 }
 g.closePath()
}
function livestockBodyFrame(realm,species,flip){
 const tile=livestockCanvas(),g=tile.getContext('2d'),p=livestockCoats[realm],cow=species==='cow'
 const {oval,line,curve,paint,gradient}=livestockPainter(g,flip,cow)
 const shade=cow?p[5]:p[2],middle=cow?p[4]:p[1],light=cow?p[3]:p[0],edge=livestockTint(shade,'#291e20',.62),sun=livestockTint(light,'#fff5d5',.38),deep=livestockTint(shade,'#442d33',.12)
 contactShadow(g,.28,.40,5.75,2.02)
 for(const leg of livestockLegRig(species)){
  const {far,root,knee,hock,foot,w}=leg,[a,b,d]=w,[rx,ry]=root,[kx,ky]=knee,[hx,hy]=hock,[fx,fy]=foot
  const bone=gradient(rx-.5,ry,rx+.55,ry+.2,[[0,far?middle:light],[.52,far?shade:middle],[1,deep]])
  g.beginPath();g.moveTo(rx-a,ry);g.quadraticCurveTo(rx-a-.13,ry+.91,kx-b,ky-.13);g.quadraticCurveTo(kx-b-.05,ky+.25,hx-b*.72,hy-.1);g.quadraticCurveTo(hx-d-.12,hy+.2,fx-d,fy-.18);g.lineTo(fx+d,fy-.18);g.quadraticCurveTo(hx+d+.08,hy+.25,hx+b*.73,hy-.05);g.quadraticCurveTo(kx+b+.04,ky+.1,kx+b,ky-.14);g.quadraticCurveTo(rx+a+.08,ry+.83,rx+a,ry);g.closePath();paint(bone,edge,.24)
  if(!far)curve(sun+'ba',.16,rx-a*.43,ry+.7,kx-b*.65,ky-.4,kx-b*.48,ky+.06)
  const fw=cow?.45:.34,fh=far?.21:.27
  g.beginPath();g.moveTo(fx-d-.10,fy-.30);g.quadraticCurveTo(fx+.09,fy-.35,fx+fw-.06,fy-.14);g.lineTo(fx+fw,fy+fh*.35);g.quadraticCurveTo(fx+.03,fy+fh*.66,fx-fw,fy+fh*.35);g.closePath();paint('#463a37',edge,.21)
  curve('#a0907c',.10,fx-fw*.65,fy-.13,fx+.03,fy-.20,fx+fw*.55,fy-.08);line(edge,.10,fx+.07,fy-.03,fx+.07,fy+fh*.4)
 }
 if(cow){curve(edge,.42,-4.01,-5.37,-4.91,-4.10,-4.68,-2.62);curve(middle,.23,-4.01,-5.37,-4.91,-4.10,-4.68,-2.62);g.beginPath();g.moveTo(-4.68,-2.93);g.quadraticCurveTo(-5.12,-2.48,-4.92,-2.03);g.quadraticCurveTo(-4.30,-2.14,-4.44,-2.65);g.closePath();paint(deep,edge,.16)
  oval(-2.05,-2.52,.83,.57,-.1,p[7],edge,.15);line(p[7],.19,-2.38,-2.15,-2.38,-1.89);line(p[7],.18,-1.73,-2.16,-1.70,-1.90)
 }else{g.beginPath();g.moveTo(-3.92,-4.88);g.quadraticCurveTo(-4.88,-4.75,-4.85,-4.20);g.quadraticCurveTo(-4.48,-3.45,-4.00,-3.87);g.closePath();paint(light,edge,.20);curve(sun,.17,-4.48,-4.44,-4.63,-4.25,-4.52,-4.04)}
 const base=gradient(-.8,-6.6,1.15,-2.0,[[0,sun],[.32,light],[.63,middle],[1,shade]])
 livestockBarrelPath(g,cow);paint(base,edge,.30)
 g.save();livestockBarrelPath(g,cow);g.clip()
 if(cow){
  const marking=p[6],patchShade=livestockTint(marking,shade,.66),patchLight=livestockTint(marking,'#fff5da',.21),ink=gradient(0,-6.5,.4,-2.5,[[0,patchLight],[.48,marking],[1,patchShade]])
  if(realm%4===0||realm%4===2){
   g.beginPath();g.moveTo(-4.45,-6.11);g.quadraticCurveTo(-3.47,-6.75,-2.58,-5.99);g.quadraticCurveTo(-2.68,-5.36,-2.21,-5.15);g.quadraticCurveTo(-1.55,-4.36,-2.16,-3.91);g.quadraticCurveTo(-2.86,-3.49,-3.64,-3.83);g.lineTo(-4.5,-4.33);g.closePath();paint(ink)
   g.beginPath();g.moveTo(1.37,-6.54);g.quadraticCurveTo(2.93,-6.90,4.14,-5.57);g.quadraticCurveTo(3.51,-5.57,3.48,-4.90);g.quadraticCurveTo(3.38,-4.32,2.72,-4.22);g.quadraticCurveTo(2.04,-4.37,2.16,-5.16);g.closePath();paint(ink)
  }else if(realm%4===1){g.beginPath();g.moveTo(-.95,-7);g.quadraticCurveTo(.38,-6.59,.78,-6.11);g.quadraticCurveTo(1.28,-5.39,.83,-4.75);g.quadraticCurveTo(.57,-4.30,1.18,-3.50);g.quadraticCurveTo(.80,-2.06,-.57,-1.99);g.quadraticCurveTo(-1.61,-2.95,-1.26,-4.03);g.quadraticCurveTo(-.78,-4.98,-1.35,-5.88);g.closePath();paint(ink);oval(-3.27,-3.45,.84,.59,-.3,ink)
  }else{g.beginPath();g.moveTo(-4.6,-6.50);g.quadraticCurveTo(-1.48,-6.62,4.28,-6.53);g.lineTo(4.2,-5.66);g.quadraticCurveTo(3.13,-5.11,1.75,-5.43);g.quadraticCurveTo(.75,-4.72,-.30,-5.19);g.quadraticCurveTo(-1.83,-5.77,-3.24,-4.91);g.lineTo(-4.6,-5.18);g.closePath();paint(ink);oval(2.12,-3.41,.63,.40,.25,ink)}
  g.beginPath();g.moveTo(-4.09,-5.54);g.quadraticCurveTo(-3.73,-6.29,-2.66,-6.22);g.quadraticCurveTo(-1.17,-6.10,.33,-6.22);g.quadraticCurveTo(1.84,-6.49,2.79,-6.18);g.quadraticCurveTo(2.40,-5.72,1.29,-5.57);g.quadraticCurveTo(-.15,-5.46,-1.23,-5.65);g.quadraticCurveTo(-2.82,-5.50,-3.25,-4.94);g.quadraticCurveTo(-3.89,-4.90,-4.09,-5.54);g.closePath();paint(sun+'57')
  g.beginPath();g.moveTo(-3.98,-4.21);g.quadraticCurveTo(-3.46,-3.38,-2.62,-3.18);g.quadraticCurveTo(-1.34,-2.81,.10,-3.08);g.quadraticCurveTo(1.95,-3.05,3.73,-3.77);g.lineTo(3.97,-2.45);g.lineTo(-4.20,-2.02);g.closePath();paint(deep+'70')
  curve(sun+'c0',.26,-3.52,-5.85,-2.78,-6.20,-1.84,-5.96);curve(sun+'99',.24,.75,-6.02,1.84,-6.33,2.68,-5.92)
  curve(shade+'8c',.24,-3.15,-4.96,-2.39,-4.32,-2.77,-3.44);curve(sun+'8e',.17,-3.35,-4.97,-3.03,-4.86,-2.76,-4.55)
  curve(shade+'aa',.28,1.71,-5.55,2.95,-4.67,2.61,-3.69);curve(sun+'a0',.21,1.86,-5.70,2.48,-5.45,2.67,-4.96)
 }else{
  function tuft(x,y,rx,ry,j){
   const low=y>-3.95,lit=low?light:sun,tone=gradient(x-rx*.26,y-ry,x+rx*.35,y+ry,[[0,lit],[.55,low?middle:light],[1,low?shade:middle]])
   g.beginPath();g.moveTo(x-rx*.79,y+ry*.20);g.quadraticCurveTo(x-rx*1.14,y-ry*.33,x-rx*.58,y-ry*.65);g.quadraticCurveTo(x-rx*.22,y-ry*1.08,x+rx*.30,y-ry*.76);g.quadraticCurveTo(x+rx*.84,y-ry*.89,x+rx*.91,y-ry*.35);g.quadraticCurveTo(x+rx*1.15,y+ry*.10,x+rx*.67,y+ry*.50);g.quadraticCurveTo(x+rx*.20,y+ry*.94,x-rx*.39,y+ry*.65);g.quadraticCurveTo(x-rx*.83,y+ry*.73,x-rx*.79,y+ry*.20);g.closePath()
   paint(tone)
   curve(shade+'64',.18,x-rx*.50,y+ry*.37,x+rx*.05,y+ry*.91,x+rx*.67,y+ry*.43)
   curve(sun+'ce',.23,x-rx*.55,y-ry*.25,x-rx*.28,y-ry*.73,x+rx*.17,y-ry*.54)
   if(j===1||j===6||j===9||j===11){curve(shade+'85',.19,x+rx*.12,y-ry*.27,x+rx*.64,y+ry*.01,x+rx*.05,y+ry*.29);curve(sun+'d0',.13,x+rx*.11,y-ry*.25,x+rx*.40,y-ry*.06,x+rx*.11,y+ry*.08)}
  }
  for(const [j,t] of livestockWoolClumps().entries())tuft(t.x,t.y,t.rx,t.ry,j)
 }
 g.restore();livestockBarrelPath(g,cow);g.strokeStyle=edge;g.lineWidth=.25;g.stroke();return tile
}
function livestockFrame(realm,species,pose,flip,body=null){
 const key=livestockFrameKey(realm,species,pose,flip)
 if(livestockFrames.has(key))return livestockFrames.get(key)
 const tile=livestockCanvas(),g=tile.getContext('2d'),p=livestockCoats[realm],cow=species==='cow',bend=pose/6
 g.drawImage(body||livestockBodyFrame(realm,species,flip),0,0)
 const {oval,line,curve,paint,gradient}=livestockPainter(g,flip,cow)
 const shade=cow?p[5]:p[2],middle=cow?p[4]:p[1],light=cow?p[3]:p[0],edge=livestockTint(shade,'#291e20',.62),sun=livestockTint(light,'#fff5d5',.38)
 const shoulderX=cow?2.89:2.90,shoulderY=cow?-4.44:-4.12,neckLength=cow?2.75:2.26,neckAngle=-.40+1.50*bend,angle=.26+1.03*bend
 const hx=shoulderX+neckLength*Math.cos(neckAngle),hy=shoulderY+neckLength*Math.sin(neckAngle)
 g.save();g.translate(shoulderX,shoulderY);g.rotate(neckAngle)
 const width=cow?1.42:.90,neckShade=gradient(0,-width,0,width,[[0,sun],[.38,light],[.68,middle],[1,shade]])
 g.beginPath();g.moveTo(-.61,-width*.88);g.bezierCurveTo(.30,-width*1.00,neckLength-.64,-width*.65,neckLength,-width*.50);g.quadraticCurveTo(neckLength+.28,.02,neckLength,width*.56);g.bezierCurveTo(neckLength-.46,width*.63,.46,width*1.00,-.46,width*.92);g.quadraticCurveTo(-1.04,.02,-.61,-width*.88);g.closePath();paint(neckShade)
 curve(edge,.26,-.43,-width*.90,.95,-width*.93,neckLength,-width*.50);curve(edge,.25,-.40,width*.91,1.19,width*.78,neckLength,width*.54)
 curve(sun+'d8',.22,.04,-width*.66,1.17,-width*.68,neckLength-.31,-width*.38)
 if(!cow){for(const [x,y,r] of [[-.35,-.24,.67],[.20,-.26,.60],[.75,-.14,.47]]){g.beginPath();g.moveTo(x-r*.74,y+.12);g.quadraticCurveTo(x-r,y-r*.56,x-.17,y-r*.68);g.quadraticCurveTo(x+r*.60,y-r*.82,x+r*.85,y-.07);g.quadraticCurveTo(x+r*.50,y+r*.60,x-r*.20,y+r*.52);g.closePath();paint(light,livestockTint(shade,middle,.35),.13);curve(sun,.13,x-r*.47,y-r*.22,x-r*.18,y-r*.56,x+r*.22,y-r*.45)}}
 g.restore()
 g.save();g.translate(hx,hy);g.rotate(angle);if(!cow)g.scale(1.13,1.18)
 function ear(x,y,turn,far){g.save();g.translate(x,y);g.rotate(turn);g.beginPath();g.moveTo(.10,-.18);g.quadraticCurveTo(-.56,-.68,-1.32,-.33);g.quadraticCurveTo(-1.00,.43,-.23,.42);g.closePath();paint(far?shade:middle,edge,.21);curve(p[7],.18,-.31,.11,-.74,-.18,-1.05,-.20);g.restore()}
 if(cow){ear(-.38,-.55,.59,true);ear(-.44,.30,-.30,false);curve(edge,.43,-.36,-.62,-.51,-1.41,.01,-1.69);curve('#e8d7ac',.28,-.35,-.65,-.48,-1.34,.01,-1.63);curve(edge,.38,-.43,.39,-.77,1.03,-.27,1.25);curve('#ceba91',.23,-.43,.4,-.73,.99,-.27,1.21)}
 else {ear(-.43,-.38,.66,true);ear(-.45,.30,-.39,false)}
 const face=cow?middle:shade,headShade=gradient(-.24,-1.02,.58,.82,[[0,cow?sun:middle],[.42,cow?light:shade],[.73,face],[1,shade]])
 g.beginPath()
 if(cow){g.moveTo(-.79,-.67);g.quadraticCurveTo(-.10,-1.03,.47,-.74);g.quadraticCurveTo(.96,-.44,1.47,-.38);g.quadraticCurveTo(2.04,-.47,2.02,.20);g.quadraticCurveTo(2.02,.85,1.40,.89);g.lineTo(.65,.66);g.quadraticCurveTo(-.10,1.01,-.63,.65);g.quadraticCurveTo(-1.02,.09,-.79,-.67)}
 else {g.moveTo(-.72,-.55);g.quadraticCurveTo(-.21,-.85,.30,-.60);g.quadraticCurveTo(.71,-.28,1.31,.10);g.quadraticCurveTo(1.58,.40,1.19,.67);g.quadraticCurveTo(.87,.75,.53,.52);g.quadraticCurveTo(.04,.90,-.55,.55);g.quadraticCurveTo(-.91,.13,-.72,-.55)}
 g.closePath();paint(headShade,edge,.24)
 if(!cow){g.beginPath();g.moveTo(-.82,-.32);g.quadraticCurveTo(-1.02,-.66,-.61,-.87);g.quadraticCurveTo(-.27,-1.16,.00,-.79);g.quadraticCurveTo(.55,-.84,.49,-.43);g.quadraticCurveTo(.30,-.09,-.04,-.28);g.quadraticCurveTo(-.52,.02,-.82,-.32);g.closePath();paint(light,edge,.14);curve(sun,.17,-.61,-.57,-.35,-.78,-.13,-.60)}
 else{curve(sun+'d0',.20,-.52,-.65,.03,-.81,.57,-.49);curve(shade+'ac',.18,-.30,.27,.15,.69,.50,.44)}
 const noseCol=cow?p[7]:middle,muzzle=gradient(.90,-.32,1.6,.68,[[0,livestockTint(noseCol,'#f4c9a5',.22)],[.55,noseCol],[1,shade]])
 g.beginPath();g.moveTo(cow?1.08:.82,cow?-.32:.02);g.quadraticCurveTo(cow?1.75:1.25,cow?-.44:.04,cow?1.95:1.36,cow?.02:.32);g.quadraticCurveTo(cow?2.02:1.31,.82,cow?1.38:1.02,.66);g.quadraticCurveTo(cow?.97:.76,.44,cow?1.08:.82,cow?-.32:.02);g.closePath();paint(muzzle,edge,.18)
 oval(cow?1.67:1.15,cow?.02:.20,cow?.17:.11,cow?.12:.08,.25,edge);oval(cow?1.44:1.05,.42,cow?.12:.08,.075,-.25,edge)
 curve(livestockTint(noseCol,'#fff1c9',.45),.12,cow?1.23:.89,cow?-.15:.12,cow?1.45:1.09,cow?-.25:.05,cow?1.65:1.18,cow?-.16:.10)
 oval(.05,-.32,cow?.30:.27,cow?.24:.21,-.13,edge);oval(.05,-.33,cow?.19:.16,cow?.16:.13,-.13,'#231d1b');oval(-.015,-.39,cow?.073:.052,cow?.065:.046,0,'#fff1cf')
 curve(cow?sun:middle,.14,-.24,-.56,.02,-.68,.29,-.51)
 g.restore()
 for(let j=0;j<3;j++){const x=4.4+j*.48,y=.54+.24*Math.sin(j*2.3);line(geology[realm][3],.22,x,y,x-.25,y-.65-j*.13);line(geology[realm][4],.15,x,y-.12,x+.31,y-.63)}
 livestockFrames.set(key,tile);return tile
}
// One experimental Dawn ewe, and only on a Dawn player's map. Existing
// placements and all other species/realms retain their prior renderer.
function selectDawnSheepPrototype(plan,obstacles){
 if(faction!==0)return null
 const candidates=plan.filter(p=>p.realm===0&&p.species==='sheep'&&p.x>18&&p.x<622&&p.y>23&&p.y<309)
 const safe=candidates.filter(p=>[-3,0,3].every(dx=>{
  const q={x:p.x+dx,y:p.y};return livestockGroundClear(q)&&!onRoadAt(q.x,q.y)&&!blocked[indexAt(q)]&&!forest[indexAt(q)]&&!tributaryNear(q,10)&&(!region.flow||Math.abs(q.y-waterY(q.x))>=20+lakeWidth(q.x))&&
   !obstacles.some(o=>dist(q,o)<o.r+7)&&!plan.some(a=>a!==p&&dist(q,a)<12)&&!(typeof guardianClearance==='function'&&guardianClearance(q,13))
 }))
 const room=p=>Math.min(p.x,640-p.x,p.y,332-p.y,...plan.filter(a=>a!==p).map(a=>dist(a,p)))
 return safe.sort((a,b)=>room(b)-room(a))[0]||null
}
function dawnSheepMotion(p,now,motion){
 if(!motion)return {x:p.x,flip:p.flip,step:-1,bend:0}
 const t=((now+p.phase)%12+12)%12,clamp01=v=>Math.max(0,Math.min(1,v)),smooth=v=>v*v*(3-2*v)
 let x=p.x,flip=p.flip,step=-1,bend=0
 if(t>=1&&t<3){const f=(t-1)/2;x+=p.flip*2.8*f;step=Math.floor((t-1)*6)%6}
 else if(t>=3&&t<7){x+=p.flip*2.8;bend=Math.round(6*smooth(clamp01(t<4?t-3:t<6?1:7-t)))}
 else if(t>=7&&t<9){const f=(t-7)/2;x+=p.flip*2.8*(1-f);flip=-p.flip;step=Math.floor((t-7)*6)%6}
 return {x,flip,step,bend}
}
// Preserve the exact approved Dawn ewe's cycle. Other animals use the
// same gait on an individually surveyed clear strip, otherwise they graze
// at their untouched placement. These positions never enter navigation.
function livestockVisualMotion(p,now,motion,walking){
 if(!motion)return {x:p.x,flip:p.flip,step:-1,bend:0}
 if(!walking)return {x:p.x,flip:p.flip,step:-1,bend:livestockPose(now,p.phase,true)}
 const m=dawnSheepMotion(p,now,motion)
 if(p.species==='cow')m.x=p.x+(m.x-p.x)*.82
 return m
}
function livestockHasWalkStrip(p,plan,obstacles){
 const cow=p.species==='cow',clearance=cow?9:7
 if(p.x<19||p.x>621||p.y<23||p.y>309||plan.some(q=>q!==p&&dist(p,q)<18))return false
 return [-3,0,3].every(dx=>{const q={x:p.x+dx,y:p.y};return livestockGroundClear(q)&&!onRoadAt(q.x,q.y)&&!blocked[indexAt(q)]&&!forest[indexAt(q)]&&!tributaryNear(q,10)&&(!region.flow||Math.abs(q.y-waterY(q.x))>=20+lakeWidth(q.x))&&!obstacles.some(o=>dist(q,o)<o.r+clearance)&&!(typeof guardianClearance==='function'&&guardianClearance(q,13))})
}
function dawnSheepFoot(leg,step){
 if(step<0)return {dx:0,lift:0}
 const cycle=(step/6+[0,.5,.75,.25][leg])%1
 if(cycle<.62)return {dx:.78-1.56*cycle/.62,lift:0}
 const f=(cycle-.62)/.38;return {dx:-.78+1.56*f,lift:.63*Math.sin(f*Math.PI)}
}
// Recovery copy of the isolated Dawn ewe artwork. Replace the preceding
// dawnSheepFrames/dawnSheepFrame block only in the recovered cb56d90 tree.
function dawnSheepAnatomy(bend){
 const b=bend/6,shoulder={x:2.55,y:-4.0},neckLength=2.35,neckAngle=-.35+1.56*b,headAngle=.25+1.10*b
 const head={x:shoulder.x+neckLength*Math.cos(neckAngle),y:shoulder.y+neckLength*Math.sin(neckAngle)}
 const headScale=1.14,muzzle={x:head.x+headScale*(1.45*Math.cos(headAngle)-.45*Math.sin(headAngle)),y:head.y+headScale*(1.45*Math.sin(headAngle)+.45*Math.cos(headAngle))}
 return {shoulder,neckLength,neckAngle,headAngle,head,headScale,muzzle}
}
// Keep the approved Dawn art bit-for-bit: realm zero is always identity.
// Other biome palettes use the same sculpted fleece anatomy but map the
// wool, face, internal fibre shadows and highlights to the local material.
const sheepWoolColors=new Set(['#897355','#ceb58b','#fff1d4','#fff8e8','#fff4da','#f0daba','#d7bc91','#b89b73','#8b7559','#8a7056','#fff8e7','#ebd4b1','#ceb38a','#ad946d','#f0d8b1','#d5b88b','#b29975','#99805d','#876e50','#f8e6ca','#e6c99f','#e5c99d','#b59b75'])
const sheepFacePalettes=[null,['#373b43','#66778a','#adbdc9'],['#463322','#8f6b44','#ccaa74'],['#392f40','#76647c','#aa94ae'],['#37312c','#73695a','#b0a392'],['#2e4039','#627967','#b5c8a5'],['#442928','#985d47','#d69d71'],['#37354a','#726b9b','#b4b4d3']]
function realmSheepTone(color,realm){
 if(!realm||typeof color!=='string'||!/^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(color))return color
 const base=color.slice(0,7).toLowerCase(),alpha=color.slice(7),n=parseInt(base.slice(1),16),l=(.25*(n>>16)+.55*(n>>8&255)+.20*(n&255))
 let colors,lo,mid,hi
 if(sheepWoolColors.has(base)){const p=livestockCoats[realm];colors=[p[2],p[1],p[0]];lo=96;mid=188;hi=246}
 else if(['#201b1b','#211b1b','#271f20','#171616','#211b19','#fff0c8'].includes(base))return color
 else{colors=sheepFacePalettes[realm];lo=35;mid=102;hi=173}
 const t=l<mid?Math.max(0,Math.min(1,(l-lo)/(mid-lo))):Math.max(0,Math.min(1,(l-mid)/(hi-mid)))
 return livestockTint(colors[l<mid?0:1],colors[l<mid?1:2],t)+alpha
}
function realmSheepPainter(g,flip,realm){
 const ink=livestockPainter(g,flip,false)
 if(!realm)return ink
 const tint=c=>realmSheepTone(c,realm)
 return {oval:(x,y,w,h,a,col,edge=null,weight=.14)=>ink.oval(x,y,w,h,a,tint(col),tint(edge),weight),line:(col,w,...pts)=>ink.line(tint(col),w,...pts),curve:(col,w,...pts)=>ink.curve(tint(col),w,...pts),paint:(fill,edge=null,w=.2)=>ink.paint(tint(fill),tint(edge),w),gradient:(x,y,x2,y2,stops)=>ink.gradient(x,y,x2,y2,stops.map(([at,col])=>[at,tint(col)]))}
}
const dawnSheepFrames=new Map(),realmCowFrames=new Map()
function dawnSheepFrame(flip,step,bend,realm=0){
 const key=realm*26+(flip===1?13:0)+(step<0?bend:7+step)
 if(dawnSheepFrames.has(key))return dawnSheepFrames.get(key)
 const tile=livestockCanvas(),g=tile.getContext('2d'),{oval,line,curve,paint,gradient}=realmSheepPainter(g,flip,realm)
 g.scale(1.08,1.08)
 const edge='#302a27',deep='#3d3531',dark='#4e4540',middle='#74675c',rim='#a99a82',hoof='#2a2524',woolShade='#897355',woolMid='#ceb58b',woolLight='#fff1d4',woolRim='#fff8e8'
 const bob=step<0?0:.10*Math.sin(step*Math.PI/3)
 const legs=[
  {x:-1.96,y:-3.15,kx:-1.42,ky:-1.64,hx:-1.69,hy:-.86,fx:-1.29,fy:-.35,far:true},
  {x:1.09,y:-3.32,kx:1.10,ky:-1.65,hx:1.04,hy:-.85,fx:1.26,fy:-.38,far:true},
  {x:-2.68,y:-3.18,kx:-2.22,ky:-1.64,hx:-2.95,hy:-.36,fx:-2.68,fy:.80,far:false},
  {x:2.32,y:-3.37,kx:2.45,ky:-1.48,hx:2.32,hy:-.39,fx:2.54,fy:.82,far:false}
 ]
 // Shallow cast shadow and local contact beneath every planted hoof.
 g.save();g.globalAlpha=.67;contactShadow(g,.44,.42,5.34,1.88);g.globalAlpha=.47;contactShadow(g,1.0,.33,3.80,1.15)
 for(const [i,p] of legs.entries()){const {dx,lift}=dawnSheepFoot(i,step);g.globalAlpha=(p.far?.52:.79)*(1-lift*.8);contactShadow(g,p.fx+dx,p.fy+.12,.72,.32)}g.restore()
 for(const [i,p] of legs.entries()){
  const {dx,lift}=dawnSheepFoot(i,step),fx=p.fx+dx,fy=p.fy-lift,kx=p.kx+dx*.32,ky=p.ky-lift*.27,hx=p.hx+dx*.75,hy=p.hy-lift*.72,x=p.x,y=p.y+bob
  const fill=gradient(x-.67,y,x+.61,fy,[[0,p.far?deep:middle],[.48,p.far?deep:dark],[1,edge]])
  g.beginPath();g.moveTo(x-.64,y+.02);g.quadraticCurveTo(x-.72,y+.70,kx-.46,ky-.10);g.quadraticCurveTo(kx-.49,ky+.28,hx-.35,hy-.10);g.quadraticCurveTo(hx-.28,hy+.20,fx-.31,fy-.25);g.lineTo(fx+.32,fy-.20);g.quadraticCurveTo(hx+.43,hy+.13,hx+.43,hy-.08);g.quadraticCurveTo(kx+.55,ky+.14,kx+.50,ky-.13);g.quadraticCurveTo(x+.70,y+.77,x+.65,y);g.closePath();paint(fill,edge,.22)
  if(!p.far){curve(rim+'c2',.22,x-.40,y+.63,kx-.24,ky-.32,kx-.20,ky+.07);curve('#82776c',.14,hx-.16,hy+.02,fx-.20,fy-.30,fx-.16,fy-.21)}
  g.beginPath();g.moveTo(fx-.30,fy-.34);g.quadraticCurveTo(fx+.08,fy-.45,fx+.43,fy-.19);g.lineTo(fx+.46,fy+.18);g.quadraticCurveTo(fx+.08,fy+.34,fx-.46,fy+.18);g.closePath();paint(hoof,edge,.19);curve('#c0ad92',.12,fx-.24,fy-.24,fx+.03,fy-.32,fx+.23,fy-.21);line('#171616',.13,fx+.06,fy-.07,fx+.06,fy+.19)
 }
 g.save();g.translate(0,bob)
 g.beginPath();g.moveTo(-3.49,-4.74);g.quadraticCurveTo(-4.25,-5.38,-4.60,-4.90);g.quadraticCurveTo(-4.93,-4.45,-4.28,-4.14);g.quadraticCurveTo(-3.81,-3.87,-3.59,-4.42);g.closePath();paint(woolMid,edge,.23);curve(woolLight,.25,-4.45,-4.72,-4.32,-4.96,-4.10,-4.77)
 const base=gradient(-.9,-6.72,.5,-1.70,[[0,'#fff4da'],[.33,'#f0daba'],[.59,'#d7bc91'],[.83,'#b89b73'],[1,'#8b7559']])
 function bodyPath(){g.beginPath();g.moveTo(-3.89,-4.13);g.bezierCurveTo(-4.0,-4.93,-3.84,-5.42,-3.37,-5.66);g.quadraticCurveTo(-3.27,-6.53,-2.41,-6.52);g.quadraticCurveTo(-2.03,-7.05,-1.27,-6.73);g.quadraticCurveTo(-.65,-7.02,-.04,-6.70);g.quadraticCurveTo(.72,-6.96,1.31,-6.40);g.quadraticCurveTo(2.13,-6.62,2.54,-6.02);g.quadraticCurveTo(3.18,-6.07,3.45,-5.47);g.quadraticCurveTo(4.00,-5.05,3.69,-4.44);g.quadraticCurveTo(4.08,-3.82,3.59,-3.25);g.quadraticCurveTo(3.59,-2.65,2.87,-2.39);g.quadraticCurveTo(2.53,-1.89,1.74,-2.02);g.quadraticCurveTo(1.16,-1.65,.46,-1.96);g.quadraticCurveTo(-.19,-1.55,-.88,-1.95);g.quadraticCurveTo(-1.63,-1.63,-2.14,-2.10);g.quadraticCurveTo(-2.88,-1.99,-3.08,-2.72);g.quadraticCurveTo(-3.91,-2.96,-3.89,-4.13);g.closePath()}
 bodyPath();paint(base,edge,.25)
 g.save();bodyPath();g.clip()
 g.beginPath();g.moveTo(-3.79,-4.14);g.quadraticCurveTo(-3.09,-3.30,-2.31,-3.58);g.quadraticCurveTo(-1.54,-2.91,-.63,-3.33);g.quadraticCurveTo(.39,-2.97,1.24,-3.38);g.quadraticCurveTo(2.21,-3.03,3.76,-3.81);g.lineTo(4.25,-1.61);g.lineTo(-4.10,-1.61);g.closePath();paint('#8a70566e')
 function woolLock(x,y,rx,ry,turn,lightness,accent){
  g.save();g.translate(x,y);g.rotate(turn)
  const tone=gradient(-rx*.38,-ry,rx*.35,ry,lightness?[[0,'#fff8e7'],[.43,'#ebd4b1'],[.84,'#ceb38a'],[1,'#ad946d']]:[[0,'#f0d8b1'],[.40,'#d5b88b'],[.80,'#b29975'],[1,'#99805d']])
  g.beginPath();g.moveTo(-rx*.86,ry*.14);g.quadraticCurveTo(-rx*1.05,-ry*.49,-rx*.52,-ry*.61);g.quadraticCurveTo(-rx*.18,-ry*1.05,rx*.30,-ry*.76);g.quadraticCurveTo(rx*.85,-ry*.85,rx*.94,-ry*.30);g.quadraticCurveTo(rx*1.10,ry*.24,rx*.60,ry*.46);g.quadraticCurveTo(rx*.38,ry*.91,-rx*.04,ry*.58);g.quadraticCurveTo(-rx*.63,ry*.75,-rx*.86,ry*.14);g.closePath();paint(tone)
  curve(woolShade+'a2',.20,-rx*.51,ry*.43,rx*.06,ry*.72,rx*.63,ry*.39)
  curve(woolRim+'dd',.23,-rx*.59,-ry*.20,-rx*.33,-ry*.68,rx*.12,-ry*.53)
  if(realm?((accent+realm)%3!==0):accent){curve('#876e50a9',.21,-rx*.10,-ry*.19,rx*.63,-ry*.30,rx*.46,ry*.16);curve('#876e50a9',.18,rx*.46,ry*.16,rx*.02,ry*.44,rx*.02,ry*.03)}
  g.restore()
 }
 for(const q of [[-2.65,-3.24,1.00,.95,-.2,0,0],[-1.21,-2.90,1.14,.92,.12,0,1],[.25,-2.88,1.10,.93,-.12,0,0],[1.62,-3.03,1.03,1.10,.25,0,0],[2.73,-3.72,.81,1.09,.18,0,1],[-2.75,-5.22,1.12,1.13,-.30,1,0],[-1.28,-5.66,1.29,1.13,.10,1,1],[.34,-5.52,1.36,1.15,-.17,1,0],[1.88,-5.11,1.23,1.11,.26,1,1],[-2.15,-4.29,1.48,1.12,-.08,1,1],[-.35,-4.35,1.42,1.18,.20,1,0],[1.29,-4.30,1.25,1.16,-.26,1,1]])woolLock(...q)
 g.restore();bodyPath();g.strokeStyle=realmSheepTone(edge,realm);g.lineWidth=.24;g.stroke()
 const {shoulder,neckLength,neckAngle,headAngle,head,headScale}=dawnSheepAnatomy(bend)
 g.save();g.translate(shoulder.x,shoulder.y);g.rotate(neckAngle)
 const neck=gradient(-.12,-1.11,.5,1.02,[[0,'#f8e6ca'],[.38,'#e6c99f'],[.7,woolMid],[1,woolShade]])
 g.beginPath();g.moveTo(-.91,-1.01);g.quadraticCurveTo(-.34,-1.36,.48,-1.02);g.quadraticCurveTo(1.29,-.90,neckLength,-.48);g.quadraticCurveTo(neckLength+.32,.04,neckLength,.50);g.quadraticCurveTo(1.12,.86,-.62,1.0);g.quadraticCurveTo(-1.10,.51,-.91,-1.01);g.closePath();paint(neck);curve(edge,.21,-.29,-1.10,.97,-.94,neckLength,-.48);curve(edge,.21,-.40,.95,1.03,.87,neckLength,.50)
 g.beginPath();g.moveTo(-.64,-.36);g.quadraticCurveTo(-.45,-.96,.14,-.81);g.quadraticCurveTo(.64,-1.06,.90,-.51);g.quadraticCurveTo(1.01,-.14,.50,.12);g.quadraticCurveTo(.17,.42,-.30,.22);g.quadraticCurveTo(-.83,.11,-.64,-.36);g.closePath();paint(woolLight);curve(woolShade+'ab',.21,-.46,.06,.13,.48,.49,.13)
 g.beginPath();g.moveTo(.52,-.42);g.quadraticCurveTo(.80,-.90,1.36,-.55);g.quadraticCurveTo(1.88,-.64,1.96,-.12);g.quadraticCurveTo(1.78,.45,1.24,.39);g.quadraticCurveTo(.77,.51,.52,-.42);g.closePath();paint('#e5c99d');curve(woolShade+'9e',.19,1.02,.29,1.40,.52,1.72,.26)
 g.restore()
 g.save();g.translate(head.x,head.y);g.rotate(headAngle);g.scale(headScale,headScale)
 g.beginPath();g.moveTo(-.35,-.81);g.quadraticCurveTo(-.32,-1.53,.19,-1.79);g.quadraticCurveTo(.50,-1.83,.59,-1.48);g.quadraticCurveTo(.53,-.98,.08,-.69);g.closePath();paint(deep,edge,.22)
 g.beginPath();g.moveTo(.26,-1.63);g.quadraticCurveTo(.45,-1.37,.11,-.91);g.quadraticCurveTo(-.12,-1.18,.26,-1.63);g.closePath();paint('#a68776')
 g.beginPath();g.moveTo(-.29,.06);g.quadraticCurveTo(-1.12,-.06,-1.95,.39);g.quadraticCurveTo(-2.14,.55,-1.93,.82);g.quadraticCurveTo(-1.12,1.23,-.32,.65);g.closePath();paint(dark,edge,.23)
 g.beginPath();g.moveTo(-1.83,.58);g.quadraticCurveTo(-1.12,.18,-.42,.33);g.quadraticCurveTo(-1.03,.97,-1.83,.58);g.closePath();paint('#ac8e7d')
 const face=gradient(-.50,-1.02,.96,.92,[[0,'#a69884'],[.30,'#796b5f'],[.65,'#504541'],[1,'#3b322f']])
 g.beginPath();g.moveTo(-.92,-.79);g.quadraticCurveTo(-.57,-1.22,.07,-1.05);g.quadraticCurveTo(.68,-1.00,.84,-.51);g.quadraticCurveTo(.98,-.11,1.31,.02);g.quadraticCurveTo(1.74,.17,1.66,.62);g.quadraticCurveTo(1.57,1.00,1.09,.84);g.lineTo(.57,.61);g.quadraticCurveTo(.08,.94,-.52,.73);g.quadraticCurveTo(-.91,.58,-.97,.15);g.quadraticCurveTo(-1.13,-.34,-.92,-.79);g.closePath();paint(face,edge,.23)
 g.beginPath();g.moveTo(-1.02,-.57);g.quadraticCurveTo(-1.17,-.99,-.73,-1.23);g.quadraticCurveTo(-.49,-1.57,-.04,-1.37);g.quadraticCurveTo(.40,-1.46,.62,-1.09);g.quadraticCurveTo(.91,-.75,.49,-.57);g.quadraticCurveTo(.20,-.36,-.11,-.61);g.quadraticCurveTo(-.49,-.39,-.68,-.65);g.quadraticCurveTo(-.91,-.41,-1.02,-.57);g.closePath();paint(woolLight,edge,.17)
 curve(woolRim,.23,-.72,-1.07,-.37,-1.38,-.09,-1.20);curve('#b59b75',.16,.12,-.95,.39,-1.03,.51,-.85)
 curve('#c3ac90',.19,.49,-.59,.85,-.47,1.02,-.10);curve('#322b28',.22,-.26,.26,.10,.76,.53,.55)
 const nose=gradient(1.0,-.02,1.52,.79,[[0,'#6c5951'],[.46,'#4d3b3a'],[1,'#352c2b']])
 g.beginPath();g.moveTo(.99,-.08);g.quadraticCurveTo(1.43,-.12,1.67,.19);g.quadraticCurveTo(1.91,.55,1.60,.79);g.quadraticCurveTo(1.29,.97,.98,.59);g.quadraticCurveTo(.80,.28,.99,-.08);g.closePath();paint(nose,edge,.18)
 oval(1.46,.15,.15,.10,.25,'#201b1b');oval(1.42,.54,.10,.065,-.27,'#211b1b');curve('#b39b90',.14,1.07,.15,1.20,-.01,1.35,.04)
 curve('#271f20',.14,.99,.60,1.26,.75,1.53,.70)
 oval(.15,-.39,.35,.27,-.11,edge);oval(.15,-.40,.24,.19,-.11,'#926c42');oval(.15,-.42,.15,.13,-.11,'#211b19');oval(.10,-.48,.079,.068,0,'#fff0c8');curve('#43372c',.20,-.15,-.63,.13,-.78,.44,-.56)
 g.restore();g.restore()
 for(let j=0;j<3;j++){const x=4.2+j*.40,y=.58+.16*Math.sin(j*2.3);line('#667838',.18,x,y,x-.27,y-.65-j*.10);line('#c3c77a',.12,x,y-.12,x+.28,y-.61)}
 dawnSheepFrames.set(key,tile);return tile
}
// Compact horned bovine rig, distinct from the sheep's domed fleece. The
// broad nose descends on a fixed-length neck to the grazing plane.
function realmCowAnatomy(bend){
 const b=bend/6,shoulder={x:2.61,y:-4.35},neckLength=3.05,neckAngle=-.34+1.54*b,headAngle=.21+1.10*b
 const head={x:shoulder.x+neckLength*Math.cos(neckAngle),y:shoulder.y+neckLength*Math.sin(neckAngle)}
 const muzzle={x:head.x+1.73*Math.cos(headAngle)-.38*Math.sin(headAngle),y:head.y+1.73*Math.sin(headAngle)+.38*Math.cos(headAngle)}
 return {shoulder,neckLength,neckAngle,headAngle,head,muzzle}
}
function realmCowFrame(realm,flip,step,bend){
 const key=realm*26+(flip===1?13:0)+(step<0?bend:7+step)
 if(realmCowFrames.has(key))return realmCowFrames.get(key)
 const tile=livestockCanvas(),g=tile.getContext('2d'),{oval,line,curve,paint,gradient}=livestockPainter(g,flip,true),p=livestockCoats[realm]
 const light=p[3],mid=p[4],shade=p[5],mark=p[6],nose=p[7],edge=livestockTint(shade,'#302421',.70),sun=livestockTint(light,'#fff2d5',.32),deep=livestockTint(shade,'#362829',.35),bob=step<0?0:.11*Math.sin(step*Math.PI/3),legs=[
  {x:-2.90,y:-3.6,kx:-2.04,ky:-1.96,hx:-2.35,hy:-.98,fx:-1.94,fy:-.34,far:true},
  {x:1.18,y:-3.55,kx:1.24,ky:-1.84,hx:1.12,hy:-.87,fx:1.37,fy:-.33,far:true},
  {x:-3.48,y:-3.75,kx:-2.93,ky:-1.89,hx:-3.62,hy:-.44,fx:-3.27,fy:.83,far:false},
  {x:2.63,y:-3.73,kx:2.72,ky:-1.60,hx:2.58,hy:-.38,fx:2.78,fy:.83,far:false}
 ]
 g.save();g.globalAlpha=.70;contactShadow(g,.25,.46,5.94,2.18);g.globalAlpha=.43;contactShadow(g,1.11,.37,4.02,1.18)
 for(const [i,l] of legs.entries()){const {dx,lift}=dawnSheepFoot(i,step);g.globalAlpha=(l.far?.50:.77)*(1-lift*.8);contactShadow(g,l.fx+dx,l.fy+.12,.89,.35)}g.restore()
 // Substantial bovine legs: thick thighs, knees/hocks, pale coronets and
 // dark cloven hooves. Four deliberately offset stance/swing cycles.
 for(const [i,l] of legs.entries()){
  const {dx,lift}=dawnSheepFoot(i,step),x=l.x,y=l.y+bob,kx=l.kx+dx*.31,ky=l.ky-lift*.24,hx=l.hx+dx*.72,hy=l.hy-lift*.7,fx=l.fx+dx,fy=l.fy-lift
  const bone=gradient(x-.92,y,x+.82,fy,[[0,l.far?mid:light],[.46,l.far?shade:mid],[.78,shade],[1,deep]])
  g.beginPath();g.moveTo(x-.83,y);g.quadraticCurveTo(x-.9,y+.8,kx-.49,ky-.10);g.quadraticCurveTo(kx-.49,ky+.28,hx-.34,hy-.1);g.quadraticCurveTo(hx-.29,hy+.1,fx-.32,fy-.26);g.lineTo(fx+.36,fy-.21);g.quadraticCurveTo(hx+.43,hy+.14,hx+.42,hy-.08);g.quadraticCurveTo(kx+.63,ky+.10,kx+.52,ky-.12);g.quadraticCurveTo(x+.83,y+.77,x+.82,y);g.closePath();paint(bone,edge,.25)
  if(!l.far){curve(sun+'cc',.23,x-.48,y+.58,kx-.32,ky-.35,kx-.21,ky+.03);curve(light+'b0',.16,hx-.18,hy+.04,fx-.25,fy-.25,fx-.17,fy-.22)}
  g.beginPath();g.moveTo(fx-.37,fy-.34);g.quadraticCurveTo(fx+.06,fy-.43,fx+.48,fy-.17);g.lineTo(fx+.53,fy+.18);g.quadraticCurveTo(fx+.10,fy+.34,fx-.48,fy+.19);g.closePath();paint('#38302e',edge,.22);curve('#d5c2a0',.14,fx-.30,fy-.25,fx+.04,fy-.35,fx+.29,fy-.23);line('#1f1b1b',.15,fx+.07,fy-.08,fx+.07,fy+.2)
 }
 g.save();g.translate(0,bob)
 // The tail hangs from the high rump, with a clearly separated coarse tuft.
 curve(edge,.47,-4.15,-5.33,-5.06,-4.07,-4.92,-2.48);curve(mid,.28,-4.15,-5.33,-5.06,-4.07,-4.92,-2.48)
 g.beginPath();g.moveTo(-4.93,-2.85);g.quadraticCurveTo(-5.45,-2.42,-5.21,-1.94);g.quadraticCurveTo(-4.43,-2.07,-4.63,-2.64);g.closePath();paint(deep,edge,.20);curve(light+'80',.14,-5.03,-2.62,-5.14,-2.37,-5.04,-2.13)
 const udder=gradient(-2.45,-2.8,-1.65,-1.64,[[0,shade],[.47,livestockTint(nose,'#e3b0a0',.48)],[1,shade]])
 g.beginPath();g.moveTo(-2.78,-2.58);g.quadraticCurveTo(-2.78,-1.74,-2.15,-1.62);g.quadraticCurveTo(-1.38,-1.58,-1.34,-2.45);g.closePath();paint(udder,edge,.18)
 curve(livestockTint(nose,'#e4c0a4',.36),.22,-2.41,-1.91,-2.42,-1.71,-2.41,-1.53);curve(livestockTint(nose,'#e4c0a4',.36),.20,-1.80,-1.91,-1.76,-1.73,-1.80,-1.57)
 // Cow's broad, squared barrel and sloping high withers are very unlike
 // the sheep's domed body. Belly and hip planes define the heavy animal.
 function barrel(){g.beginPath();g.moveTo(-4.54,-5.11);g.quadraticCurveTo(-4.35,-6.35,-3.37,-6.52);g.quadraticCurveTo(-2.48,-6.64,-1.47,-6.34);g.quadraticCurveTo(.37,-6.31,1.80,-6.52);g.quadraticCurveTo(2.92,-6.68,3.62,-5.90);g.quadraticCurveTo(4.20,-5.32,3.95,-4.56);g.quadraticCurveTo(4.28,-3.81,3.74,-3.10);g.quadraticCurveTo(3.40,-2.51,2.54,-2.56);g.quadraticCurveTo(1.45,-2.48,.62,-2.04);g.bezierCurveTo(-.40,-1.84,-1.53,-1.95,-2.19,-2.35);g.quadraticCurveTo(-3.15,-2.34,-3.86,-2.86);g.quadraticCurveTo(-4.58,-3.54,-4.54,-5.11);g.closePath()}
 const hide=gradient(-1.11,-6.55,.65,-1.75,[[0,sun],[.34,light],[.64,mid],[1,shade]])
 barrel();paint(hide,edge,.29);g.save();barrel();g.clip()
 const patchInk=gradient(-.50,-6.60,.18,-2.0,[[0,livestockTint(mark,'#fff4d8',.20)],[.5,mark],[1,livestockTint(mark,shade,.58)]])
 // Large irregular markings vary by nation while retaining the same paint
 // direction. Rounded shapes taper over the rump and shoulder, never dots.
 if(realm%4===0||realm%4===2){
  g.beginPath();g.moveTo(-4.7,-6.36);g.quadraticCurveTo(-3.27,-6.81,-2.52,-5.98);g.quadraticCurveTo(-2.59,-5.29,-2.0,-4.91);g.quadraticCurveTo(-1.45,-4.27,-2.08,-3.89);g.quadraticCurveTo(-2.59,-3.48,-3.24,-3.85);g.quadraticCurveTo(-4.02,-3.51,-4.7,-4.20);g.closePath();paint(patchInk)
  g.beginPath();g.moveTo(1.23,-6.59);g.quadraticCurveTo(2.43,-6.93,3.92,-5.74);g.quadraticCurveTo(3.85,-5.22,3.28,-5.19);g.quadraticCurveTo(2.70,-4.24,2.01,-4.54);g.quadraticCurveTo(1.43,-4.83,1.61,-5.54);g.closePath();paint(patchInk)
 }else if(realm%4===1){g.beginPath();g.moveTo(-.96,-6.82);g.quadraticCurveTo(.07,-6.77,.78,-6.20);g.quadraticCurveTo(1.15,-5.48,.66,-4.81);g.quadraticCurveTo(.44,-4.34,1.15,-3.61);g.quadraticCurveTo(.98,-2.28,-.37,-2.03);g.quadraticCurveTo(-1.42,-2.50,-1.23,-3.52);g.quadraticCurveTo(-.72,-4.39,-1.10,-5.48);g.closePath();paint(patchInk);oval(-3.27,-3.10,.86,.61,-.38,patchInk)
 }else{g.beginPath();g.moveTo(-4.6,-6.70);g.quadraticCurveTo(-1.4,-6.75,3.98,-6.54);g.lineTo(4.10,-5.57);g.quadraticCurveTo(3.22,-5.21,1.70,-5.52);g.quadraticCurveTo(.84,-4.86,-.40,-5.19);g.quadraticCurveTo(-2.01,-5.52,-3.34,-4.89);g.lineTo(-4.6,-5.24);g.closePath();paint(patchInk);oval(2.11,-3.28,.69,.41,.24,patchInk)}
 // Paint the top ridge, belly and broad shoulders as overlapping planes.
 g.beginPath();g.moveTo(-4.28,-5.69);g.quadraticCurveTo(-3.86,-6.39,-2.61,-6.26);g.quadraticCurveTo(-.74,-6.12,.98,-6.37);g.quadraticCurveTo(2.20,-6.57,3.10,-6.00);g.quadraticCurveTo(2.74,-5.55,1.52,-5.46);g.quadraticCurveTo(-.10,-5.27,-1.27,-5.50);g.quadraticCurveTo(-3.14,-5.35,-3.77,-4.99);g.quadraticCurveTo(-4.21,-5.03,-4.28,-5.69);g.closePath();paint(sun+'6b')
 g.beginPath();g.moveTo(-4.23,-4.01);g.quadraticCurveTo(-3.16,-3.31,-2.46,-3.19);g.quadraticCurveTo(-.68,-2.88,.73,-3.06);g.quadraticCurveTo(2.44,-3.00,3.92,-3.97);g.lineTo(4.20,-1.94);g.lineTo(-4.6,-1.94);g.closePath();paint(deep+'77')
 curve(sun+'bc',.25,-3.84,-5.84,-2.91,-6.35,-1.78,-6.04);curve(sun+'a2',.24,.63,-6.06,1.80,-6.33,2.81,-5.91)
 curve(deep+'8c',.25,-3.48,-5.35,-2.47,-4.65,-2.90,-3.52);curve(sun+'9e',.20,-3.72,-5.31,-3.17,-5.07,-3.02,-4.66)
 curve(deep+'a5',.31,1.67,-5.62,3.07,-4.60,2.64,-3.56);curve(sun+'b0',.21,1.89,-5.79,2.61,-5.40,2.79,-4.96)
 for(let i=0;i<4;i++){const x=-1.60+i*.59,y=-4.35+.18*Math.sin(i*3+realm);curve(light+'70',.15,x,y,x+.34,y+.14,x+.52,y+.05)}
 g.restore();barrel();g.strokeStyle=edge;g.lineWidth=.27;g.stroke()
 // Neck folds from the heavy shoulder. Dewlap and upper neck form readable
 // curved planes without a mechanical seam across the chest.
 const {shoulder,neckLength,neckAngle,headAngle,head}=realmCowAnatomy(bend)
 g.save();g.translate(shoulder.x,shoulder.y);g.rotate(neckAngle)
 const nk=gradient(0,-1.55,.25,1.32,[[0,sun],[.36,light],[.68,mid],[1,shade]])
 g.beginPath();g.moveTo(-.66,-1.32);g.quadraticCurveTo(.08,-1.65,.95,-1.16);g.quadraticCurveTo(1.85,-.83,neckLength,-.54);g.quadraticCurveTo(neckLength+.23,.03,neckLength,.66);g.quadraticCurveTo(2.12,.94,1.35,1.14);g.quadraticCurveTo(.38,1.44,-.55,1.23);g.quadraticCurveTo(-1.04,.45,-.66,-1.32);g.closePath();paint(nk)
 curve(edge,.27,-.44,-1.37,1.23,-1.10,neckLength,-.54);curve(edge,.27,-.40,1.22,1.24,1.14,neckLength,.65);curve(sun+'d1',.24,.02,-1.08,1.29,-.86,neckLength-.49,-.38);curve(shade+'99',.19,.52,.76,1.26,.84,2.10,.54)
 g.restore();g.save();g.translate(head.x,head.y);g.rotate(headAngle)
 // Two lateral leaf ears and short gently curved ivory horns sit behind
 // a broad poll; the outer ear/inside hide uses the local muzzle pigment.
 g.beginPath();g.moveTo(-.45,-.69);g.quadraticCurveTo(-.66,-1.53,-1.35,-1.53);g.quadraticCurveTo(-1.66,-1.35,-1.33,-.88);g.quadraticCurveTo(-.97,-.45,-.39,-.32);g.closePath();paint(shade,edge,.23);curve(livestockTint(nose,'#deb9a0',.35),.19,-1.31,-1.24,-.89,-.79,-.52,-.53)
 g.beginPath();g.moveTo(-.50,.26);g.quadraticCurveTo(-1.23,.09,-1.98,.56);g.quadraticCurveTo(-2.18,.79,-1.83,1.03);g.quadraticCurveTo(-1.09,1.12,-.45,.72);g.closePath();paint(mid,edge,.25);g.beginPath();g.moveTo(-1.81,.74);g.quadraticCurveTo(-1.30,.26,-.66,.51);g.quadraticCurveTo(-1.27,.98,-1.81,.74);g.closePath();paint(nose)
 curve(edge,.51,-.45,-.82,-.98,-1.74,-.58,-2.03);curve('#e1cfad',.32,-.45,-.87,-.92,-1.69,-.58,-1.99);curve(edge,.44,-.55,.49,-.97,1.28,-.44,1.51);curve('#d9c59d',.29,-.55,.51,-.89,1.24,-.44,1.45)
 const skull=gradient(-.52,-1.22,1.05,.98,[[0,sun],[.40,light],[.70,mid],[1,shade]])
 g.beginPath();g.moveTo(-.93,-.81);g.quadraticCurveTo(-.62,-1.23,.19,-1.12);g.quadraticCurveTo(.91,-.95,1.07,-.48);g.quadraticCurveTo(1.41,-.32,1.92,-.22);g.quadraticCurveTo(2.22,-.04,2.10,.62);g.quadraticCurveTo(2.02,1.03,1.46,1.02);g.quadraticCurveTo(1.02,.93,.62,.66);g.quadraticCurveTo(.02,1.04,-.62,.73);g.quadraticCurveTo(-1.11,.42,-1.01,-.19);g.closePath();paint(skull,edge,.27)
 // Face markings adapt to the existing hide palette, a forehead blaze or
 // a small poll patch. The wide nose leather and both nostrils dominate.
 if(realm%3===0||realm%3===1){g.beginPath();g.moveTo(-.48,-.98);g.quadraticCurveTo(.08,-1.13,.57,-.77);g.quadraticCurveTo(.40,-.55,.74,-.34);g.quadraticCurveTo(.28,-.29,.01,-.57);g.quadraticCurveTo(-.39,-.43,-.48,-.98);g.closePath();paint(mark+'d4')}
 curve(sun+'dd',.22,-.65,-.75,-.08,-1.05,.62,-.65);curve(shade+'ad',.21,-.34,.31,-.02,.79,.60,.52)
 const muzzle=gradient(.75,-.30,1.95,.92,[[0,livestockTint(nose,'#f0c6a7',.23)],[.46,nose],[1,deep]])
 g.beginPath();g.moveTo(.97,-.26);g.quadraticCurveTo(1.47,-.53,1.98,-.21);g.quadraticCurveTo(2.25,.06,2.11,.64);g.quadraticCurveTo(1.91,1.04,1.37,.95);g.quadraticCurveTo(.80,.85,.83,.26);g.quadraticCurveTo(.81,-.04,.97,-.26);g.closePath();paint(muzzle,edge,.23)
 oval(1.89,.13,.20,.15,.25,edge);oval(1.59,.70,.14,.10,-.18,edge);curve(livestockTint(nose,'#fff0c9',.46),.14,1.07,-.01,1.37,-.26,1.66,-.20)
 curve(edge,.17,1.03,.63,1.50,.95,1.93,.78)
 oval(.17,-.45,.34,.26,-.12,edge);oval(.17,-.45,.22,.17,-.12,'#8f6340');oval(.17,-.46,.14,.13,-.12,'#201b1b');oval(.12,-.53,.078,.065,0,'#fff1ce');curve(shade,.19,-.12,-.70,.20,-.88,.49,-.66)
 g.restore();g.restore()
 for(let j=0;j<3;j++){const x=4.5+j*.49,y=.61+.16*Math.sin(j*2.3);line(geology[realm][3],.18,x,y,x-.27,y-.67-j*.10);line(geology[realm][4],.12,x,y-.12,x+.28,y-.63)}
 realmCowFrames.set(key,tile);return tile
}
function prepareLivestock(obstacles){
 if(livestockPlan)return
 livestockPlan=planLivestock(obstacles)
 dawnSheepPrototype=selectDawnSheepPrototype(livestockPlan,obstacles)
 livestockWalkers=new Set(livestockPlan.filter(p=>p===dawnSheepPrototype||livestockHasWalkStrip(p,livestockPlan,obstacles)))
 // Pre-cache only species/palettes/orientations in the current map. A new
 // map releases these cached canvases, with no unbounded campaign growth.
 for(const p of livestockPlan){
  const walking=livestockWalkers.has(p),flips=walking?[-1,1]:[p.flip]
  for(const flip of flips){const painter=p.species==='cow'?(step,bend)=>realmCowFrame(p.realm,flip,step,bend):(step,bend)=>dawnSheepFrame(flip,step,bend,p.realm)
   for(let bend=0;bend<=6;bend++)painter(-1,bend)
   if(walking)for(let step=0;step<6;step++)painter(step,0)
  }
 }
}
function livestockArt(){
 if(!livestockPlan?.length)return
 const motion=terrainMotion(),now=motion?terrainAmbientTime():0
 const right=view.x+640/view.z,bottom=view.y+332/view.z
 for(const p of livestockPlan){
  const m=p===dawnSheepPrototype?dawnSheepMotion(p,now,motion):livestockVisualMotion(p,now,motion,livestockWalkers.has(p)),{y,scale}=p,x=m.x
  if(x+9<view.x||x-9>right||y+3<view.y||y-11>bottom)continue
  const tile=p.species==='cow'?realmCowFrame(p.realm,m.flip,m.step,m.bend):dawnSheepFrame(m.flip,m.step,m.bend,p.realm)
  c.drawImage(tile,x-8*scale,y-9.5*scale,16*scale,88/7*scale)
 }
}

// One occasional fish leap per genuinely wide lake. The stable decorative
// clock selects a quiet interior location and a repeatable, short event;
// no gameplay RNG, entities, collision, assets or per-frame caches.
function lakeFishPose(now){
 const pool=region.pool
 if(!region.flow||!pool||pool.h<8||!Number.isFinite(now))return null
 const hash=(k)=>{const a=Math.sin(pool.x*12.9898+k*78.233+level*13.7+faction*7.9)*43758.5453;return a-Math.floor(a)}
 const period=19+hash(0)*8,clock=now+hash(1)*period,cycle=Math.floor(clock/period),t=clock-cycle*period
 if(t>2.65)return null
 const x=pool.x+(hash(cycle*5+2)-.5)*Math.min(14,pool.w*.62),dir=hash(cycle*5+3)<.5?-1:1
 const y=waterY(x)+(hash(cycle*5+4)-.5)*Math.min(7,lakeWidth(x)*.53)
 // The complete takeoff, landing and maximum splash ring must fit inside
 // the broad-water interior, even against a curved channel or bridge.
 for(const dx of [-7,-3.5,0,3.5,7]){
  const u=x+dx,w=lakeWidth(u)
  if(w<5||Math.abs(y-waterY(u))+3.9>w+4.4||crossings.some(p=>Math.abs(p.x-u)<22))return null
 }
 const f=clamp((t-.18)/.86,0,1),flight=t>=.18&&t<=1.04
 return {x,y,dir,t,flight,fx:x+dir*(f-.5)*5.0,fy:y-3.8*Math.sin(f*Math.PI),angle:Math.atan2(-3.8*Math.PI*Math.cos(f*Math.PI),5),f}
}
// Native-resolution miniature of a silver river fish. Bake once, rather than
// drawing dozens of overlapping scales every frame of the brief jump.
let lakeFishSprite
function lakeFishFrame(){
 if(lakeFishSprite)return lakeFishSprite
 const tile=document.createElement('canvas');tile.width=144;tile.height=72
 const g=tile.getContext('2d');g.translate(72,36);g.scale(24,24);g.lineCap=g.lineJoin='round'
 // Forked translucent tail and dorsal fin behind the tapered body.
 const fin=g.createLinearGradient(-2.2,-1,1.3,1)
 fin.addColorStop(0,'#527d82');fin.addColorStop(.55,'#8eb6b4');fin.addColorStop(1,'#c7ddd5')
 g.fillStyle=fin;g.strokeStyle='#b8d7ce';g.lineWidth=.07
 g.beginPath();g.moveTo(-1.37,-.20);g.quadraticCurveTo(-2.05,-.75,-2.62,-.91);g.quadraticCurveTo(-2.43,-.29,-2.13,-.03);g.quadraticCurveTo(-2.47,.40,-2.64,.86);g.quadraticCurveTo(-1.98,.70,-1.37,.20);g.closePath();g.fill();g.stroke()
 g.beginPath();g.moveTo(-.77,-.60);g.quadraticCurveTo(-.47,-1.19,-.13,-1.30);g.lineTo(.18,-.78);g.lineTo(.56,-.63);g.closePath();g.fill();g.stroke()
 g.strokeStyle='#355f6a9c';g.lineWidth=.055
 for(const [x,y] of [[-2.49,-.68],[-2.31,-.34],[-2.34,.31],[-2.49,.67]]){g.beginPath();g.moveTo(-1.45,0);g.lineTo(x,y);g.stroke()}
 for(const [x,y] of [[-.40,-1.03],[-.16,-1.16],[.09,-.86]]){g.beginPath();g.moveTo(.12,-.60);g.lineTo(x,y);g.stroke()}
 const body=()=>{
  g.beginPath();g.moveTo(-1.60,-.18);g.bezierCurveTo(-1.05,-.46,-.57,-.80,.21,-.76);g.bezierCurveTo(.87,-.74,1.52,-.45,1.92,-.10);g.quadraticCurveTo(2.06,.02,1.82,.20);g.bezierCurveTo(1.20,.69,.32,.76,-.44,.55);g.quadraticCurveTo(-1.17,.40,-1.60,.16);g.closePath()
 }
 const silver=g.createLinearGradient(0,-.8,0,.72)
 silver.addColorStop(0,'#315a69');silver.addColorStop(.25,'#79a3a8');silver.addColorStop(.50,'#b4cfc8');silver.addColorStop(.79,'#edf2db');silver.addColorStop(1,'#9bbab6')
 body();g.fillStyle=silver;g.fill();g.strokeStyle='#315963';g.lineWidth=.085;g.stroke()
 // Three staggered rows of overlapping, curved scales. Edge highlights
 // catch the light; a finer blue-gray arc supplies the scale's shadow.
 g.save();body();g.clip()
 for(let row=0;row<3;row++)for(let i=0;i<7;i++){
  const x=-1.24+i*.30+(row%2)*.14,y=-.40+row*.30
  if(x>.83)continue
  g.strokeStyle=row===0?'#dae7d6a8':'#5b92948e';g.lineWidth=.052;g.beginPath();g.moveTo(x-.10,y-.13);g.quadraticCurveTo(x+.13,y-.07,x+.12,y+.09);g.stroke()
  g.strokeStyle='#f0f3dbb5';g.lineWidth=.047;g.beginPath();g.moveTo(x+.12,y+.08);g.quadraticCurveTo(x+.035,y+.14,x-.10,y+.12);g.stroke()
  if((i+row)%3===0){g.fillStyle='#eef4d8a6';g.beginPath();g.ellipse(x+.01,y-.055,.055,.028,0,0,Math.PI*2);g.fill()}
 }
 g.strokeStyle='#deeee290';g.lineWidth=.095;g.beginPath();g.moveTo(-1.32,-.25);g.quadraticCurveTo(-.43,-.69,.75,-.51);g.stroke()
 g.strokeStyle='#507e856b';g.lineWidth=.06;g.beginPath();g.moveTo(-1.42,.04);g.quadraticCurveTo(-.22,-.08,.87,.10);g.stroke();g.restore()
 // Pectoral fin, gill plate, mouth and a tiny reflective iris.
 g.fillStyle='#759d9ec9';g.strokeStyle='#3d6c75';g.lineWidth=.065
 g.beginPath();g.moveTo(.64,.15);g.quadraticCurveTo(.14,.57,-.37,.71);g.quadraticCurveTo(-.17,.36,.25,.07);g.closePath();g.fill();g.stroke()
 g.strokeStyle='#c9e0d5aa';g.lineWidth=.045;g.beginPath();g.moveTo(.48,.18);g.lineTo(-.18,.56);g.stroke()
 g.strokeStyle='#527b83';g.lineWidth=.075;g.beginPath();g.moveTo(.88,-.43);g.quadraticCurveTo(.58,-.06,.88,.42);g.stroke()
 g.strokeStyle='#e3eddbb0';g.lineWidth=.05;g.beginPath();g.moveTo(.98,-.40);g.quadraticCurveTo(.75,-.02,.97,.35);g.stroke()
 g.fillStyle='#d9dfc0';g.beginPath();g.ellipse(1.37,-.17,.20,.17,0,0,Math.PI*2);g.fill()
 g.fillStyle='#1b3d48';g.beginPath();g.arc(1.40,-.17,.135,0,Math.PI*2);g.fill()
 g.fillStyle='#f8fcf0';g.beginPath();g.arc(1.45,-.22,.046,0,Math.PI*2);g.fill()
 g.strokeStyle='#557d81';g.lineWidth=.06;g.beginPath();g.moveTo(1.70,.09);g.lineTo(1.93,.035);g.stroke()
 return lakeFishSprite=tile
}
function lakeFishArt(now){
 if(!terrainMotion()||quality.value==='Low')return
 const p=lakeFishPose(now);if(!p||!lightVisible(p.x,p.y,11))return
 c.save();c.lineCap='round'
 // Two small elliptical ring trains, first at takeoff then landing.
 for(const [x,age] of [[p.x-p.dir*2.5,p.t],[p.x+p.dir*2.5,p.t-1.04]]){
  if(age<0||age>1.6)continue
  for(let i=0;i<2;i++){
   const t=age-i*.19;if(t<0||t>1.4)continue
   const f=t/1.4;c.globalAlpha=(1-f)*.70;c.lineWidth=.25;c.strokeStyle='#d5fff3'
   c.beginPath();c.ellipse(x,p.y,.55+f*3.2,.23+f*1.42,0,0,Math.PI*2);c.stroke()
  }
  if(age<.43){
   const f=age/.43
   for(let i=0;i<5;i++){
    const dx=(i-2)*1.05*f,dy=(.9+i%3*.42)*Math.sin(f*Math.PI)
    c.globalAlpha=(1-f)*.85;c.fillStyle='#e7ffff';c.beginPath();c.ellipse(x+dx,p.y-dy,.25-f*.10,.29-f*.1,0,0,Math.PI*2);c.fill()
   }
  }
 }
 if(p.flight){
  c.globalAlpha=1;c.save();c.translate(p.fx,p.fy);c.scale(p.dir,1);c.rotate(p.angle)
  c.drawImage(lakeFishFrame(),-3,-1.5,6,3);c.restore()
 }
 c.restore()
}

// A quiet basin carries a few slow, almost stationary reflected ripples.
// Pure poses, no per-frame clip raster, particles or random draws.
function lakeSurfaceRipplePose(now,i){
 const pool=region.pool;if(!region.flow||!pool)return null
 const phase=pool.x*.13+i*2.41,f=(now*(.10+.017*i)+.24*i)%1
 const x=pool.x+Math.sin(phase)*pool.w*.31+Math.sign(region.flow)*(f-.5)*2.4,w=lakeWidth(x)
 const y=waterY(x)+Math.cos(phase*1.9)*w*.42,len=1.4+f*2.6
 if(w<5||crossings.some(q=>Math.abs(q.x-x)<24))return null
 for(const dx of [-len,0,len])if(Math.abs(y-waterY(x+dx))+1.3>lakeWidth(x+dx)+3.8)return null
 return {x,y,len,alpha:.10+.20*Math.sin(f*Math.PI),bend:.28+.30*Math.sin(phase+now*.43)}
}
function lakeSurfaceRipples(now){
 if(!region.pool||!terrainMotion())return
 const n=quality.value==='High'?4:2
 let saved=false
 for(let i=0;i<n;i++){
  const p=lakeSurfaceRipplePose(now,i)
  if(!p||!lightVisible(p.x,p.y,p.len+2))continue
  if(!saved){c.save();c.lineCap='round';saved=true}
  c.globalAlpha=p.alpha;c.strokeStyle='#cbeee2';c.lineWidth=.23
  c.beginPath();c.moveTo(p.x-p.len,p.y);c.quadraticCurveTo(p.x,p.y-p.bend,p.x+p.len,p.y+.15);c.stroke()
  if(quality.value==='High'){c.globalAlpha*=.48;c.beginPath();c.moveTo(p.x-p.len*.71,p.y+.75);c.quadraticCurveTo(p.x,p.y+.31,p.x+p.len*.63,p.y+.80);c.stroke()}
 }
 if(saved)c.restore()
}
