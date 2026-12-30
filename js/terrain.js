const sources=['assets/textures/terrain/forest.webp', 'assets/textures/terrain/ice.webp', 'assets/textures/terrain/dunes.webp', 'assets/textures/terrain/marsh.webp', 'assets/textures/terrain/details.webp'];const art=sources.map(()=>new Image())
const meadowWash=new Image()
meadowWash.onload=()=>{ground=null;landKey='';dirty=true}
function loadLand(i){
 if(quality.value==='High'&&!meadowWash.src)meadowWash.src='assets/textures/terrain/meadow-wash.webp'
 if(!art[4].src)art[4].src=sources[4]
 if(i<4&&!art[i].src)art[i].src=sources[i]
 if(i>=4&&!terrainTwo.src)terrainTwo.src='assets/textures/terrain/shores.webp'
}
const ROAD=22
let groundBase,detailTile,foreground=[],stableAt=0,lastCamera=''
const tracks=[],lastStep=new WeakMap(),propCache=new Map()
let links,paths,ground,lanes
const patterns=[
[[130,134],[85,77],[83,208],[248,145],[388,82],[394,205],[340,138]],
[[65,140],[138,71],[144,202],[242,120],[360,85],[345,214],[418,145],[245,201]],
[[151,131],[65,75],[74,198],[246,203],[420,71],[402,201],[328,134],[239,64]],
[[75,130],[135,65],[128,210],[230,144],[375,80],[355,209],[408,148],[251,57],[265,214]],
[[163,157],[65,83],[71,209],[254,117],[393,66],[412,203],[339,156],[166,63],[248,213]],
[[53,139],[118,69],[113,211],[238,143],[363,67],[361,212],[423,140],[228,61],[242,215],[147,141],[333,140]]]
// Two rival domains meet at the ford. The player can choose either approach.
const compactMissions=[8,10,16,13,7,17]
let legacyFull=false
function smallFront(){
 return (typeof sideMission==='undefined'||sideMission<0)&&!legacyFull&&session==='Story'&&compactMissions.includes(level)&&(legacyAtlas||localRivals(level,faction).length===2)
}
function fiveSites(){
 const kind=compactMissions.indexOf(level)%4
 const points=[
  [[68,136],[417,71],[410,212],[224,63],[248,205]],
  [[243,63],[71,210],[412,210],[103,83],[356,97]],
  [[61,77],[413,62],[342,213],[256,86],[113,205]],
  [[67,207],[243,60],[414,203],[76,77],[244,199]]
 ][kind]
 nodes=points.map(([x,y],i)=>({
  x:faction%2?480-x:x,y:faction%4>1?274-y:y,
  o:i===0?1:2,n:0,castle:i===1||i===2||i===0&&kind===0,
  tower:i===0&&kind===1||i===3&&kind!==1||i===4&&kind===1
 }))
 links=[[0,3],[3,1],[1,2],[2,4],[4,0]]
}
// Retain the old junction as the road centre. The gate gets its own short spur.
function placeGates(){
 const roadPoints=lanes.flat()
 const drives=nodes.map((a,i)=>{
  const hub={x:a.x,y:a.y,junction:i}
  const radius=a.castle?29:a.tower?22:25
  const nearby=roadPoints.filter(p=>dist(p,a)<radius+36)
  let best=-Infinity,gate=hub
  for(const length of [radius,radius*.79,radius*.58]){
   for(let j=-12;j<12;j++){
    const angle=j*Math.PI/12
    const x=hub.x+Math.sin(angle)*length,y=hub.y-Math.cos(angle)*length
    if(x<33||x>607||y<54||y>296||Math.abs(y-waterY(x))<23)continue
    if(nodes.some(b=>a!==b&&dist({x,y},b)<72))continue
    let safe=true
    for(let k=1;k<=6;k++){
     const px=hub.x+(x-hub.x)*k/6,py=hub.y+(y-hub.y)*k/6
     if(Math.abs(py-waterY(px))<18){safe=false;break}
    }
    if(!safe)continue
    let gap=length
    for(const p of nearby)gap=Math.min(gap,Math.hypot(p.x-x,p.y-y))
    const score=gap+Math.cos(angle)*5+length*.1
    if(score>best){best=score;gate={x,y}}
   }
  }
  if(best<0)return [a]
  Object.assign(a,gate)
  return [a,...[.25,.5,.75].map(t=>({x:a.x+(hub.x-a.x)*t,y:a.y+(hub.y-a.y)*t})),hub]
 })
 for(const [k,l] of lanes.entries()){
  const [i,j]=links[k]
  const lane=[...drives[i],...l.slice(1,-1),...drives[j].slice().reverse()]
  lane.start=drives[i].length-1;lane.end=lane.length-drives[j].length
  lanes[k]=lane
  paths[i][j].p=lane;paths[j][i].p=lane.slice().reverse()
 }
}

function plan(resumeSaved=false){
 if(typeof resetTerrainAmbient==='function')resetTerrainAmbient()
 region=session==='Story'?regionAt(level,faction):{flow:1}
 groundBase=detailTile=null;foreground=[];tracks.length=0;propCache.clear()
 channel=null;woodPlan=null;tributaryPlan=null;riverClimate=riverStops=null;grove=[];ground=null;districts=fadingGround=null;lastRadar=-1
 const coords=patterns[level%6],layoutFoe=campaignLayoutEnemy()
 nodes=coords.map(([x,y],i)=>({x:x+Math.round(9*Math.cos(faction*2+i)),y:y+Math.round(4*Math.sin(faction+i)),o:0,n:0,castle:[1,4,2,5][faction%4]==i||[1,4,2,5][layoutFoe%4]==i||i==3&&level%2==1}))
 links=[[[1,0],[0,2],[0,3],[3,6],[4,6],[6,5],[1,4],[2,5]],
 [[1,0],[0,2],[2,7],[7,5],[5,6],[6,4],[4,3],[3,1],[3,7],[0,3]],
 [[1,7],[7,4],[1,0],[2,0],[0,7],[0,3],[3,6],[6,7],[6,4],[6,5],[3,2],[3,5]],
 [[1,7],[7,4],[4,6],[6,5],[5,8],[8,2],[2,0],[0,1],[0,3],[3,6],[7,3],[3,8]],
 [[1,7],[7,3],[3,4],[1,0],[0,2],[0,3],[0,8],[8,2],[8,6],[6,5],[6,4],[6,3],[8,5]],
 [[1,0],[0,2],[1,7],[7,4],[4,6],[6,5],[5,8],[8,2],[0,9],[9,3],[3,10],[10,6],[9,7],[9,8],[10,7],[10,8]]][level%6]
 if(level<2){
 const corners=[[85,72],[395,72],[85,203],[395,203]]
 const [a,b]=[corners[faction%4],corners[enemy%4]]
 const horizontal=a[1]==b[1]
 const village=([x,y])=>horizontal?[x<240?147:333,y<120?173:99]:[x<240?205:275,y<120?78:201]
 const coords=[a,b,village(a),village(b)]
 links=[[0,2],[2,3],[3,1],[0,1]]
 if(level==1){
 coords.push(...(horizontal?[[240,65],[240,205]]:[[a[0]<240?125:355,140],[a[0]<240?383:97,140]]))
 if(horizontal&&a[1]>120)[coords[4],coords[5]]=[coords[5],coords[4]]
 links=[[0,4],[4,1],[0,2],[2,5],[5,3],[3,1],[4,5]]
 }
 nodes=coords.map(([x,y],i)=>({x,y,castle:i<2,o:0,n:0}))
 }
 if(level>=6)expedition()
 frontierLayout()
 if(typeof sideMission!=='undefined'&&sideMission>=0&&session==='Story')sideField()
 if(smallFront())fiveSites()
 else expandMap()
 for(const a of nodes){a.x*=4/3;a.y*=4/3}
 const roadside=session==='Story'&&!legacyRoads
 if(roadside&&!smallFront()){
  const capitals=campaignBases()
  nodes.forEach((a,i)=>{if(!capitals.includes(i))a.castle=false})
 }
 surveyRiver();if(!smallFront())thinRoads()
 paths=nodes.map((a,i)=>nodes.map((b,j)=>({d:i==j?0:Infinity,p:[a]})))
 lanes=links.map(([i,j],index)=>{
 const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
 const sign=(index+level+faction)%2?1:-1
 const pts=[a],span=bridgeFor(a,b)
 let d=0
 for(let k=1;k<=64;k++){
 const t=k/64
 const q=k==64?b:roadPoint(a,b,t,sign,span)
 d+=Math.hypot(q.x-pts[k-1].x,q.y-pts[k-1].y);pts.push(q)
 }
 paths[i][j]={d,p:pts};paths[j][i]={d,p:pts.slice().reverse()}
 return pts
 })
 if(roadside)placeGates()
 for(let k in nodes)for(let i in nodes)for(let j in nodes){
 let a=paths[i][k],b=paths[k][j]
 if(a.d+b.d<paths[i][j].d)paths[i][j]={d:a.d+b.d,p:a.p.concat(b.p.slice(1))}
 }
 if(!resumeSaved)varyStoryTowers()
}
// Large, ordinary campaign fields gain a mage outpost on the side without
// one. Special encounters, early missions and capitals retain their authored
// roles. Assign after roads and gates so all previous geometry is identical.
// Curated zero-based campaign levels. Paired Normal/Hard play probes ruled
// out candidates with worse completion or earned stars; keep all other maps
// on their existing layouts, rather than adding towers globally.
const towerSpecializations=[[5,13,19],[13,19,21],[5,9,13,21],[19,21],[],[],[],[19,21]]
function varyStoryTowers(){
 if(session!=='Story'||legacyRoads||oldLayout||smallFront()||nodes.length<10||
  !towerSpecializations[faction]?.includes(level)||localRivals(level,faction).length>=2||
  (typeof sideMission!=='undefined'&&sideMission>=0))return
 const existing=nodes.filter(a=>a.tower)
 if(existing.length!==1||![1,2].includes(existing[0].o))return
 const side=3-existing[0].o,bases=campaignBases(),home=nodes[bases[side===1?0:1]]
 const enemySites=nodes.filter(a=>a.o!==side)
 const candidates=nodes.map((a,i)=>({a,i})).filter(({a,i})=>a.o===side&&!a.castle&&!a.tower&&
  !bases.includes(i)&&a.y>58&&dist(a,home)>60&&
  nodes.filter(b=>b!==a).every(b=>dist(a,b)>45)&&links.filter(l=>l.includes(i)).length>=2)
 // Keep the new spire off the immediate frontier; the other side already has
 // a tower. Score quiet, spacious junctions rather than the closest attack.
 candidates.sort((a,b)=>{
  const score=v=>Math.min(...enemySites.map(p=>dist(p,v.a)))-.15*dist(v.a,home)
  return score(b)-score(a)||a.i-b.i
 })
 if(candidates.length)candidates[0].a.tower=true
}
// Small, seamless world-space material tiles. The hashed noise is independent
// of the game's random stream, and the two rasters are created only once.
function surfaceGrainPixels(size,road){
 const pixels=new Uint8ClampedArray(size*size*4)
 const hash=(x,y,n)=>{
  let p=Math.imul(x%n+73,374761393)^Math.imul(y%n+97,668265263)^Math.imul(n,1274126177)
  p=Math.imul(p^(p>>>13),1274126177)
  return ((p^(p>>>16))>>>0)/4294967295-.5
 }
 // Cache the lattice and interpolation coordinates for each octave, so
 // the initial bake does not recompute the same hashes thousands of times.
 const octave=n=>{
  const stride=n+1,grid=new Float32Array(stride*stride)
  for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)grid[y*stride+x]=hash(x,y,n)
  const steps=new Uint16Array(size),ease=new Float32Array(size)
  for(let x=0;x<size;x++){
   const u=x*n/size,i=Math.floor(u),a=u-i
   steps[x]=i;ease[x]=a*a*(3-2*a)
  }
  return {stride,grid,steps,ease}
 }
 const noise=(x,y,l)=>{
  const i=l.steps[y]*l.stride+l.steps[x],a=l.ease[x],b=l.ease[y]
  const top=l.grid[i]*(1-a)+l.grid[i+1]*a
  const bottom=l.grid[i+l.stride]*(1-a)+l.grid[i+l.stride+1]*a
  return top*(1-b)+bottom*b
 }
 const fields=(road?[5,19,53]:[3,11,31]).map(octave),fine=size>=256?octave(road?97:69):null
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=(y*size+x)*4
  // Broad worn patches, irregular aggregate, then the fine mineral grain.
  const value=noise(x,y,fields[0])*.51+noise(x,y,fields[1])*.33+noise(x,y,fields[2])*.17+hash(x,y,size)*(road?.28:.12)+(fine?noise(x,y,fine)*.085:0)
  const light=value>0
  pixels[k]=light?239:43;pixels[k+1]=light?225:38;pixels[k+2]=light?201:36
  pixels[k+3]=Math.min(road?88:36,Math.abs(value)*(road?249:78))
 }
 return pixels
}
const surfaceTiles=[],surfaceTilesHigh=[]
function surfaceGrain(g,road=false,scale=road?.5:1){
 const high=typeof quality!=='undefined'&&quality.value==='High',ratio=high?2:1
 const tiles=high?surfaceTilesHigh:surfaceTiles,i=Number(road),size=128*ratio
 if(!tiles[i]){
  const tile=document.createElement('canvas');tile.width=tile.height=size
  const p=tile.getContext('2d'),image=p.createImageData(size,size)
  image.data.set(surfaceGrainPixels(size,road));p.putImageData(image,0,0)
  tiles[i]=tile
 }
 const pattern=g.createPattern(tiles[i],'repeat')
 pattern.setTransform(new DOMMatrix().scale(scale/ratio))
 return pattern
}
function terrainFinish(g,detail=false){
 // The painted biomes stay visible. A muted granular wash and directional
 // light make bare ground less uniformly flat, before roads or scenery.
 g.save();g.fillStyle=surfaceGrain(g);g.fillRect(0,0,640,332)
 const light=g.createLinearGradient(0,0,640,332)
 light.addColorStop(0,'#ffe9b619');light.addColorStop(.4,'#ffe9b605')
 light.addColorStop(.62,'#142d3e00');light.addColorStop(1,'#142d3e17')
 g.fillStyle=light;g.fillRect(0,0,640,332)
 if(detail){g.globalAlpha*=.72;g.fillStyle=surfaceGrain(g,false,.34);g.fillRect(0,0,640,332)}
 g.restore()
}
// Visual tributaries: a separate cached hydrography layer. These never feed
// navigation, waterY, the road mask, site placement, saves, or the game RNG.
let tributaryPlan=null
// The water remembers the original geographic biome layout. Capturing a
// settlement may recolor land, but never abruptly repaints a river or stream.
// Subtle offsets keep every realm recognizably blue/teal water.
const waterRealmTint=[[-5,7,-6],[2,6,18],[15,5,-8],[13,-8,12],[12,-5,-5],[-6,8,2],[9,-5,-10],[9,4,17]]
let riverClimate=null,riverStops=null
function freezeWaterClimate(){
 riverClimate=nodes.map(a=>({x:a.x,y:a.y,realm:architecture(a)}))
 riverStops=null
}
function waterClimateAt(x,y){
 if(!riverClimate)freezeWaterClimate()
 let total=0,tint=[0,0,0]
 for(const p of riverClimate){
  const v=waterRealmTint[p.realm]||waterRealmTint[0],d=((p.x-x)**2+(p.y-y)**2)/(52*52)
  const w=1/(1+d)**3;total+=w
  for(let j=0;j<3;j++)tint[j]+=v[j]*w
 }
 return total?tint.map(v=>v/total):tint
}
function riverTintAt(x){
 if(!riverStops)riverStops=Array.from({length:41},(_,i)=>waterClimateAt(i*16,waterY(i*16)))
 const p=clamp(x/16,0,40),i=Math.min(39,Math.floor(p)),t=p-i
 return riverStops[i].map((v,j)=>v+(riverStops[i+1][j]-v)*t)
}
function waterColor(base,tint,weight=1,alpha=1){
 const rgb=base.map((v,j)=>Math.round(clamp(v+tint[j]*weight,0,255)))
 return 'rgba('+rgb.join(',')+','+alpha+')'
}
function riverGradient(g,base,weight=1,alpha=1,lakeFade=0){
 const ink=g.createLinearGradient(0,0,640,0)
 const steps=lakeFade?80:40
 for(let i=0;i<=steps;i++){const x=i*640/steps;ink.addColorStop(i/steps,waterColor(base,riverTintAt(x),weight,lakeFade?alpha*(1-lakeFade*tributaryEase(lakeWidth(x)/7)):alpha))}
 return ink
}
function tributaryGradient(g,b,base,weight=1,water=false,alpha=1){
 const a=b.points[0],z=b.points.at(-1),ink=g.createLinearGradient(a.x,a.y,z.x,z.y)
 const mouth=riverTintAt(b.mouth)
 for(const t of [0,.12,.24,.36,.48,.6,.72,.84,.92,1]){
  const p=tributarySample(b,b.length*t),local=waterClimateAt(p.x,p.y),join=tributaryEase((t-.65)/.35)
  const tint=local.map((v,j)=>v+(mouth[j]-v)*join)
  const fade=water?(t===0?.89:t<.87?1:1-tributaryEase((t-.87)/.13)):1
  ink.addColorStop(t,waterColor(base,tint,weight,alpha*fade))
 }
 return ink
}
// One tiny transparent material tile for both waterways. Seedless fine
// mottling breaks the solid blue fill without adding per-frame paint work.
let waterMaterialTile
function waterMaterial(g){
 if(!waterMaterialTile){
  const tile=document.createElement('canvas');tile.width=160;tile.height=96
  const ink=tile.getContext('2d')
  function noise(i,k){let n=Math.imul(i+71,374761393)^Math.imul(k*83+101,668265263);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
  for(let i=0;i<240;i++){
   const x=noise(i,0)*160,y=noise(i,1)*96,a=noise(i,2),w=.7+2.6*noise(i,3),h=.42+.72*noise(i,4)
   ink.fillStyle=i%5===0?'#d0fff337':i%3===0?'#b0e7dc29':'#15364832'
   ink.beginPath();ink.ellipse(x,y,w,h,a*Math.PI,0,Math.PI*2);ink.fill()
  }
  waterMaterialTile=tile
 }
 const pattern=g.createPattern(waterMaterialTile,'repeat')
 pattern.setTransform(new DOMMatrix().scale(.42));return pattern
}
function paintWaterMaterial(g){
 g.save();g.clip();g.fillStyle=waterMaterial(g);g.fillRect(0,0,640,332);g.restore()
}
const tributaryEase=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
function tributaryDistance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/Math.max(.00001,dx*dx+dy*dy),0,1)
 return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)
}
function tributaryBoxDistance(p,b){return Math.hypot(Math.max(b.left-p.x,p.x-b.right,0),Math.max(b.top-p.y,p.y-b.bottom,0))}
// A 24px spatial index makes checking exact road segments and the complete
// site/parcel/carved-bridge footprints cheap even on a crowded map.
function tributaryClearance(opts){
 const cells=new Map(),cell=24,key=(x,y)=>x+40*y
 const reserve=(box,entry,expand=10)=>{
  for(let j=Math.floor((box.top-expand)/cell);j<=Math.floor((box.bottom+expand)/cell);j++)for(let i=Math.floor((box.left-expand)/cell);i<=Math.floor((box.right+expand)/cell);i++){
   const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(entry)
  }
 }
 const box=(left,right,top,bottom)=>{const b={left,right,top,bottom};reserve(b,{b})}
 for(const lane of opts.lanes)for(let k=1;k<lane.length;k++){
  const a=lane[k-1],b=lane[k],r=ROAD/2+4.5
  reserve({left:Math.min(a.x,b.x)-r,right:Math.max(a.x,b.x)+r,top:Math.min(a.y,b.y)-r,bottom:Math.max(a.y,b.y)+r},{a,b,r})
 }
 for(const a of opts.nodes){const w=a.castle?30:a.tower?19:23,top=a.castle?45:a.tower?46:34;box(a.x-w,a.x+w,a.y-top,a.y+10)}
 for(const a of opts.lots)box(a.x-14,a.x+14,a.y-22,a.y+6)
 for(const a of opts.crossings)box(a.x-34,a.x+34,a.y-25,a.y+25)
 for(const a of opts.trees){const w=a.w;box(a.x-w*.55,a.x+w*.55,a.y-w*.68,a.y+w*.42)}
 for(const a of opts.landmarks){const w=a.w;box(a.x-w*.58,a.x+w*.58,a.y-w*.58,a.y+w*.58)}
 return p=>{
  const margin=p.w+4.5
  if(opts.guardian&&opts.guardian(p,margin+2))return false
  for(const q of cells.get(key(Math.floor(p.x/cell),Math.floor(p.y/cell)))||[]){
   if(q.r!=null?tributaryDistance(p,q.a,q.b)<q.r+margin:tributaryBoxDistance(p,q.b)<margin)return false
  }
  return true
 }
}
function tributaryCurve(opts,clear,x,side,reach,run,bend){
 const y=opts.water(x),dir=Math.sign(opts.flow),sx=x-dir*run,sy=y+side*reach
 if(sx<10||sx>630||sy<10||sy>322||Math.abs(sy-opts.water(sx))<42||opts.lake(x)>10)return null
 const x1=sx+dir*run*.23+bend,y1=sy-side*reach*.27,x2=x-dir*Math.max(10,run*.32),y2=y+side*reach*.18
 const steps=Math.ceil((reach+run+Math.abs(bend)*.55)/2.65),points=[];let length=0
 for(let i=0;i<=steps;i++){
  const t=i/steps,u=1-t,phase=x*.077+opts.seed*.13+side
  // A small irregular meander is strongest inland, and vanishes at the
  // spring and mouth so the confluence still joins in the downstream angle.
  const meander=3.3*Math.sin(t*Math.PI*2.4+phase)*Math.sin(t*Math.PI)**2
  const px=u*u*u*sx+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x+meander
  const py=u*u*u*sy+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y+side*meander*.24
  const width=.28+(3.15+.32*Math.sin(phase)+.29*Math.sin(t*19+phase))*Math.sin(Math.min(1,t/.56)*Math.PI*.5)*(1-tributaryEase((t-.9)/.1))
  const bank=side*(py-opts.water(px))-opts.lake(px),p={x:px,y:py,w:width,bank,t,s:0}
  if(px<8||px>632||py<8||py>324||bank<-.7-opts.lake(px)||t<.63&&bank<10+width||!clear(p))return null
  if(i){length+=Math.hypot(px-points[i-1].x,py-points[i-1].y);p.s=length}
  points.push(p)
 }
 if(length<42||length>166)return null
 // Normals follow the curve (rather than fixed screen X/Y), and arc length
 // is stored once for the few light fragments animated toward the mouth.
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
  points[i].nx=-dy/d;points[i].ny=dx/d
 }
 const score=length+3*Math.sin(x*.173+opts.seed*17+side)-Math.abs(x-320)*.005
 return {points,length,side,mouth:x,score}
}
// Fixed edge relief traced conservatively from the eight authored terrain
// rasters (forest/ice/dunes/marsh and the four shores quadrants). Their
// foreground cliffs, rocks and canopies remain painted, even after capture.
// This world-space contour is independent of texture loading, zoom and owner.
const tributaryReliefRim=[[0,102,112],[24,72,80],[60,44,50],[100,35,38],[160,26,28],[240,23,24],[320,23,24]]
function tributaryReliefClear(p,margin=p.w+4.5){
 const edge=Math.min(p.x,640-p.x)-margin
 if(edge<18)return false
 let i=1
 while(i<tributaryReliefRim.length-1&&edge>tributaryReliefRim[i][0])i++
 const a=tributaryReliefRim[i-1],z=tributaryReliefRim[i],f=clamp((edge-a[0])/(z[0]-a[0]),0,1)
 const top=a[1]+(z[1]-a[1])*f,bottom=a[2]+(z[2]-a[2])*f
 return p.y-margin>=top&&p.y+margin<=332-bottom
}
function fitTributaryRelief(b,opts,clear){
 const points=b.points
 if(points.every(p=>tributaryReliefClear(p)))return b
 // Leave the surveyed mouth and safe downstream channel where they were.
 // Cut only the offending headwater, then bend its little spring into the
 // adjacent clearing; recheck every modified point and recompute arc length.
 let lastBad=-1
 for(let i=0;i<points.length;i++)if(!tributaryReliefClear(points[i]))lastBad=i
 if(lastBad<0||lastBad===points.length-1)return null
 const first=Math.max(0,lastBad-3)
 for(let start=first;start<=lastBad+2&&start<points.length-2;start++){
  const origin=points[start],inward=origin.x<320?1:-1
  for(const shift of [12,8,4,0]){
   const ps=[];let length=0,ok=true
   for(let i=start;i<points.length;i++){
    const p=points[i],d=p.s-origin.s,fade=1-tributaryEase(d/27)
    const x=p.x+inward*shift*fade,y=p.y,w=.28+(p.w-.28)*tributaryEase(d/22)
    const bank=b.side*(y-opts.water(x))-opts.lake(x),q={...p,x,y,w,bank,s:0}
    if(!tributaryReliefClear(q)||!clear(q)||bank<-.7-opts.lake(x)||p.t<.63&&bank<10+w){ok=false;break}
    if(ps.length){length+=Math.hypot(x-ps.at(-1).x,y-ps.at(-1).y);q.s=length}
    ps.push(q)
   }
   if(!ok||length<42||ps.length<=12||Math.abs(ps[0].y-opts.water(ps[0].x))<=40||ps[Math.floor(ps.length*.64)].w<=2.3)continue
   for(let i=0;i<ps.length;i++){
    const a=ps[Math.max(0,i-1)],z=ps[Math.min(ps.length-1,i+1)],dx=z.x-a.x,dy=z.y-a.y,d=Math.hypot(dx,dy)||1
    ps[i].nx=-dy/d;ps[i].ny=dx/d;ps[i].t=ps[i].s/length
   }
   return {...b,points:ps,length}
  }
 }
 return null
}
function surveyTributaries(opts){
 // Town maps have baked ruin art, so leave them untouched. Dry maps cannot
 // receive a new waterway; an obstructed map simply receives no branches.
 if(!opts.flow||opts.town)return []
 const clear=tributaryClearance(opts),candidates=[]
 for(let x=36;x<=604;x+=19)for(const side of [-1,1]){
  if(opts.crossings.some(b=>Math.abs(b.x-x)<42))continue
  const local=[]
  for(const reach of [50,72,96,116])for(const run of [25,43,61])for(const bend of [-15,14]){
   const b=tributaryCurve(opts,clear,x,side,reach,run,bend)
   if(b)local.push(b)
  }
  // If the longest choice touches the baked cliff and cannot be fitted,
  // retain a shorter safe spring at this mouth rather than remove water.
  for(const raw of local.sort((a,b)=>b.score-a.score)){const b=fitTributaryRelief(raw,opts,clear);if(b){candidates.push(b);break}}
 }
 const result=[]
 for(const b of candidates.sort((a,b)=>b.score-a.score)){
  if(result.some(a=>Math.abs(a.mouth-b.mouth)<84||a.points.some(p=>b.points.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<p.w+q.w+12))))continue
  result.push(b)
  if(result.length===(opts.seed%3===0?1:2))break
 }
 return result
}
function tributaryNear(p,margin=0,plan=tributaryPlan){
 return !!plan&&plan.some(b=>b.points.some((q,i)=>i&&tributaryDistance(p,b.points[i-1],q)<Math.max(q.w,b.points[i-1].w)+margin))
}
function tributarySample(branch,distance){
 const p=branch.points,d=clamp(distance,0,branch.length)
 let lo=0,hi=p.length-1
 while(hi-lo>1){const mid=(lo+hi)>>1;if(p[mid].s<d)lo=mid;else hi=mid}
 const a=p[lo],b=p[hi],t=clamp((d-a.s)/Math.max(.00001,b.s-a.s),0,1)
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,w:a.w+(b.w-a.w)*t,nx:a.nx+(b.nx-a.nx)*t,ny:a.ny+(b.ny-a.ny)*t}
}
// The spring opens into a small rounded wet pocket, using only the original
// surveyed bank allowance. Never modify width samples used by placement.
function tributaryPaintWidth(p){
 return p.w+1.55*(1-tributaryEase(p.s/24))
}
// Uneven banks are a local paint variation, never a new channel width. The
// eroded shoulder differs on the two sides and fades at the original mouth.
function tributaryEdgeWidth(p,side){
 const w=tributaryPaintWidth(p),fade=tributaryEase((p.bank-4)/8)
 return w*(1+fade*(.085*Math.sin(p.s*.53+side*2.7)+.045*Math.sin(p.s*.97-side*4.1)))
}
function tributarySoilGradient(g,b,slot,alpha){
 const a=b.points[0],z=b.points.at(-1),ink=g.createLinearGradient(a.x,a.y,z.x,z.y)
 for(let i=0;i<=12;i++){
  const t=i/12,p=tributarySample(b,b.length*t),soil=geology[subduedBiomeAt(p.x,p.y)]
  const opacity=Math.round(255*alpha*(1-tributaryEase((t-.85)/.15))).toString(16).padStart(2,'0')
  ink.addColorStop(t,soil[slot]+opacity)
 }
 return ink
}
function tributaryShoreGradient(g,b,alpha,soilWeight){
 const a=b.points[0],z=b.points.at(-1),ink=g.createLinearGradient(a.x,a.y,z.x,z.y)
 for(let i=0;i<=12;i++){
  const t=i/12,p=tributarySample(b,b.length*t),soil=geology[subduedBiomeAt(p.x,p.y)][2],rgb=[1,3,5].map(k=>parseInt(soil.slice(k,k+2),16)),join=tributaryEase((t-.65)/.35)
  const base=[99,150,151].map((v,j)=>v+(rgb[j]-v)*soilWeight*(1-join)),tint=waterClimateAt(p.x,p.y),mouth=riverTintAt(b.mouth)
  ink.addColorStop(t,waterColor(base,tint.map((v,j)=>v+(mouth[j]-v)*join),.55,alpha*(1-tributaryEase((t-.86)/.14))))
 }
 return ink
}
// Bank taper disappears into the existing main channel, leaving no brown
// crossbar across the confluence. The headwater has a rounded cap, not a blade.
function tributaryBand(g,branch,scale,extra=0,bank=false){
 const ps=branch.points
 // Only the painted bank's outer feather varies; keep the real water
 // band and maximum surveyed clearance unchanged.
 const width=(p,side)=>{const painted=tributaryEdgeWidth(p,side);return (painted*scale+extra*tributaryEase(painted/2)*(bank?.78+.22*Math.sin(p.x*.34+p.y*.21+side*2.8):1))*(bank?tributaryEase((p.bank-4)/6):1)}
 g.beginPath()
 for(let i=0;i<ps.length;i++){const p=ps[i],w=width(p,1);if(i)g.lineTo(p.x+p.nx*w,p.y+p.ny*w);else g.moveTo(p.x+p.nx*w,p.y+p.ny*w)}
 for(let i=ps.length-1;i>=0;i--){const p=ps[i],w=width(p,-1);g.lineTo(p.x-p.nx*w,p.y-p.ny*w)}
 // The normal's perpendicular points upstream. A single quadratic cap
 // stays inside the same clearance as the two rounded shoreline shoulders.
 const a=ps[0],left=width(a,1),right=width(a,-1),radius=Math.max(left,right)
 g.quadraticCurveTo(a.x-2*a.ny*radius,a.y+2*a.nx*radius,a.x+a.nx*left,a.y+a.ny*left)
 g.closePath()
}
// The main channel and its branch need a single visual depth field at
// the mouth. Taking the deeper of the overlapping channels removes the
// artificial shallow stripe and triangular bright tip through the join.
function confluenceDepth(b,x,y){
 const mainWidth=5+lakeWidth(x),mainDepth=mainWidth-Math.abs(y-waterY(x)-Math.sin(x*.31)*.39)
 let branchDepth=-Infinity,branchNorm=0
 for(let i=b.points.length-1;i>0;i--){
  const a=b.points[i-1],p=b.points[i],dx=p.x-a.x,dy=p.y-a.y
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/Math.max(.00001,dx*dx+dy*dy),0,1)
  const w=a.w+(p.w-a.w)*t,d=w-Math.hypot(x-a.x-dx*t,y-a.y-dy*t)
  if(d>branchDepth){branchDepth=d;branchNorm=d/Math.max(.28,w)}
 }
 return {depth:clamp(Math.max(mainDepth/mainWidth,branchNorm),0,1),coverage:tributaryEase((Math.max(mainDepth,branchDepth)+.12)/.24),branchDepth,mainDepth}
}
function paintConfluence(g,b){
 // Bounded, static detail patch (at most 256px each side). The fade is
 // radial in world space, and never covers land outside either channel.
 const cx=b.mouth,cy=waterY(cx),radius=15+Math.min(10,lakeWidth(cx)),size=Math.ceil(2*radius*5)
 const tile=document.createElement('canvas');tile.width=tile.height=size
 const ink=tile.getContext('2d'),image=ink.createImageData(size,size),data=image.data
 const scale=2*radius/size
 const palette=[[130,182,170],[83,157,160],[51,123,139],[34,87,110]]
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=cx-radius+(i+.5)*scale,y=cy-radius+(j+.5)*scale
  const fade=1-tributaryEase((Math.hypot(x-cx,y-cy)/radius-.46)/.54)
  if(fade<=0)continue
  const {depth,coverage,branchDepth,mainDepth}=confluenceDepth(b,x,y)
  if(coverage<=0)continue
  const d=clamp(depth/.67,0,1)*3,k=Math.min(2,Math.floor(d)),f=d-k,tint=riverTintAt(x)
  // Low-contrast strands oriented with the main river's flow.
  const along=y-waterY(x),riverWeight=tributaryEase((mainDepth+1)/3)
  // Retain a fine current texture across the reconstructed junction.
  // Patch opacity is concentrated around the branch instead of washing
  // away the existing water highlights on either side of the mouth.
  const stripe=Math.sin(along*7.8+Math.sin(x*.8)*.7)
  const glint=tributaryEase((stripe-.58)/.42)*tributaryEase((Math.sin(x*.94+Math.floor(along*2)*2.5)-.08)/.92)*24
  const ripple=Math.sin(along*9+Math.sin(x*.8)*.7)*1.4+Math.sin(x*4.8+along*11)*1.1+riverWeight*glint
  const localFade=1-tributaryEase((-branchDepth-.2)/4.3)
  const n=(j*size+i)*4
  for(let c=0;c<3;c++)data[n+c]=palette[k][c]+(palette[k+1][c]-palette[k][c])*f+tint[c]+ripple
  data[n+3]=Math.round(255*fade*coverage*localFade)
 }
 ink.putImageData(image,0,0);g.drawImage(tile,cx-radius,cy-radius,2*radius,2*radius)
}
function tributaryBankAccents(b){
 const accents=[]
 for(let i=2;i<b.points.length-2;i++){
  const p=b.points[i];if(p.bank<11||p.w<1.05)continue
  for(const side of [-1,1]){
   const phase=i*3.47+b.mouth*.37+side*2.9
   if(Math.sin(phase)<.16||Math.cos(i*.98+side*2)<-.65)continue
   const r=.56+.62*Math.sin(phase*2)**2,offset=Math.min(p.w+4.4-r*1.4,Math.max(p.w+r+.03,tributaryEdgeWidth(p,side)+r*.73+.12+.35*Math.sin(phase*1.4)**2))
   accents.push({x:p.x+p.nx*side*offset,y:p.y+p.ny*side*offset,r,offset,width:p.w,grass:Math.cos(phase)>-.45,phase})
  }
 }
 return accents
}
function paintTributaryAccents(g,b){
 for(const a of tributaryBankAccents(b)){
  const {x,y,r,grass,phase}=a,realm=subduedBiomeAt(x,y),p=geology[realm]
  // Mud contact, mottled sediment and short, rooted blades. Reuse the
  // shore geology, not an artificial solid beige border or loose dots.
  softSpot(g,x,y,r*1.28,r*.83,p[1]+'88')
  if(grass&&realm!==1&&realm!==4){
   for(let j=0;j<4;j++){
    const dx=Math.sin(phase+j*2.4)*r,dy=(.85+.65*Math.cos(phase+j)**2)*r
    g.fillStyle=p[j===2?4:3]+'ed';g.beginPath();g.moveTo(x-r*.15,y);g.quadraticCurveTo(x+dx*.25,y-dy*.5,x+dx,y-dy);g.lineTo(x+r*.13,y);g.fill()
   }
  }else{
   // Alternating broken mineral faces and tiny round cobbles; never an
   // evenly spaced chain of outlined circles on the snow.
   g.save();g.translate(x,y);g.rotate(.26*Math.sin(phase));g.scale(r,r)
   g.fillStyle=p[1]+'b9';g.beginPath();g.moveTo(-.95,.05);g.quadraticCurveTo(-.8,-.52,-.30,-.60);g.lineTo(.36,-.71);g.quadraticCurveTo(.83,-.35,.96,.04);g.lineTo(.45,.44);g.lineTo(-.43,.49);g.closePath();g.fill()
   g.fillStyle=p[2]+'c2';g.beginPath();g.moveTo(-.78,-.13);g.lineTo(-.30,-.60);g.lineTo(.36,-.71);g.lineTo(.71,-.32);g.lineTo(.27,.01);g.lineTo(-.43,.04);g.closePath();g.fill()
   if(Math.cos(phase)>.12){g.fillStyle=p[2]+'a2';g.beginPath();g.ellipse(-.62,.35,.27,.15,phase,0,7);g.fill()}
   g.restore()
  }
 }
}
function paintTributaries(g,plan){
 if(!plan?.length)return
 g.save();g.lineJoin=g.lineCap='round'
 for(const b of plan){
  const spring=b.points[0],soil=geology[subduedBiomeAt(spring.x,spring.y)]
  // A small damp headwater patch and tiny mineral pebbles make the taper
  // read as a natural seep rather than an abrupt pointed blue stripe.
  const damp=g.createRadialGradient(spring.x,spring.y,0,spring.x,spring.y,3.8)
  damp.addColorStop(0,soil[1]+'a0');damp.addColorStop(.48,soil[1]+'72');damp.addColorStop(.75,soil[0]+'34');damp.addColorStop(1,soil[0]+'00');g.fillStyle=damp;g.fillRect(spring.x-4,spring.y-4,8,8)
  for(let i=0;i<5;i++){const t=i*2.4+b.mouth,r=1.4+.39*i;g.fillStyle=soil[i%2?1:2]+'9a';g.beginPath();g.ellipse(spring.x+Math.cos(t)*r,spring.y+Math.sin(t)*r,.45+.12*(i%3),.33,t,0,7);g.fill()}
  // Broken, subdued damp earth shelves merge into the local material.
  // The faint outer strip fades into the local soil; the next bands
  // darken only the immediate contact edge. No hard parallel brown border.
  for(const [extra,slot,alpha] of [[1.95,0,.14],[1.52,1,.20],[.95,0,.27],[.48,2,.19]]){
   tributaryBand(g,b,1,extra,true);g.fillStyle=tributarySoilGradient(g,b,slot,alpha);g.fill()
  }
  for(let i=2;i<b.points.length-2;i+=3){
   const p=b.points[i];if(p.bank<11||p.w<1.05)continue
   for(const side of [-1,1]){
    const offset=Math.min(p.w+2.35,tributaryEdgeWidth(p,side)+.7+.35*Math.sin(i*3.4+side)),x=p.x+p.nx*offset*side,y=p.y+p.ny*offset*side,soil=geology[subduedBiomeAt(x,y)]
    softSpot(g,x,y,1.6+.45*Math.sin(i+side)**2,1.1,soil[1]+'66')
   }
  }
  // Sparse deterministic sediment fragments, never a call to rand().
  for(let i=2;i<b.points.length-3;i+=2){const p=b.points[i];if(p.bank<10||p.w<1.1)continue
   for(const side of [-1,1]){const x=p.x+p.nx*side*(tributaryEdgeWidth(p,side)+.8),y=p.y+p.ny*side*(tributaryEdgeWidth(p,side)+.8),soil=geology[subduedBiomeAt(x,y)],r=.45+.54*Math.sin(i*19+x*.7)**2
    // Irregular spacing/size avoids a chain of identical dots along the edge.
    if(Math.sin(i*1.73+side*4.7)<-.43)continue
    g.fillStyle=soil[0]+'62';g.beginPath();g.ellipse(x,y,r*1.6,r*.78,Math.atan2(p.ny,p.nx)+i*.27,0,7);g.fill()
    g.fillStyle=soil[i%3?1:2]+'85';g.beginPath();g.ellipse(x,y,r,r*.59,Math.atan2(p.ny,p.nx)+i*.27,0,7);g.fill()
    if(i%4===0){g.fillStyle=soil[3]+'77';g.beginPath();g.ellipse(x+p.nx*side*.8,y+p.ny*side*.8,r*.9,r*.43,Math.atan2(p.ny,p.nx),0,7);g.fill()}
   }
  }
  paintTributaryAccents(g,b)
  const fill=(scale,base,weight)=>{tributaryBand(g,b,scale);g.fillStyle=tributaryGradient(g,b,base,weight,true);g.fill()}
  // Layer a translucent shore contact over the terrain. The outer pixels
  // retain grass or snow texture; only the deeper narrow channel is opaque.
  for(const [scale,alpha,soilWeight] of [[1.13,.14,.54],[1.05,.26,.42],[.98,.49,.30],[.91,.80,.13]]){
   tributaryBand(g,b,scale);g.fillStyle=tributaryShoreGradient(g,b,alpha,soilWeight);g.fill()
  }
  for(let i=0;i<=8;i++){const t=i/8,col=[83,157,160].map((v,j)=>Math.round(v+([34,87,110][j]-v)*t));fill(.80-.43*t,col,.8+.2*t)}
  tributaryBand(g,b,.96);paintWaterMaterial(g)
  // Broken submerged sediment pockets and softly reflected edges disrupt
  // the uniform band, with tiny shapes entirely inside the water mask.
  g.save();tributaryBand(g,b,.98);g.clip()
  for(let i=1;i<b.points.length-2;i++){
   const p=b.points[i]
   if(p.bank<8)continue
   for(const side of [-1,1]){
    const phase=i*2.76+side*4.17+b.mouth*.23
    if(Math.sin(phase)<-.26)continue
    const w=tributaryEdgeWidth(p,side),offset=w*(.72+.14*Math.sin(phase*2)**2),x=p.x+p.nx*side*offset,y=p.y+p.ny*side*offset,soil=geology[subduedBiomeAt(p.x+p.nx*side*(w+1),p.y+p.ny*side*(w+1))],tint=waterClimateAt(x,y)
    const rgb=[1,3,5].map(k=>parseInt(soil[2].slice(k,k+2),16)),base=[110,165,155].map((v,j)=>v+(rgb[j]-v)*.40),angle=Math.atan2(-p.nx,p.ny)
    g.fillStyle=waterColor(base,tint,.45,.27+.13*Math.cos(phase)**2);g.beginPath();g.ellipse(x,y,.9+1.2*Math.sin(phase*1.3)**2,.26+.36*Math.cos(phase*2)**2,angle,0,Math.PI*2);g.fill()
    if(i%3===0){g.strokeStyle=waterColor([185,225,211],tint,.4,.27);g.lineWidth=.21;g.beginPath();g.ellipse(x,y,1.10,.33,angle,.4,2.4);g.stroke()}
   }
  }
  g.restore()
  // Varied broken reflections follow the flow, not an evenly spaced row
  // of white dashes. Keep the highlights low enough for a narrow creek.
  g.save();tributaryBand(g,b,.97);g.clip()
  // A few slender continuous strands suggest water volume like the main
  // channel. Their offsets undulate in the same downstream direction.
  for(let j=0;j<5;j++){
   const offset=(j-2)*.31
   g.strokeStyle=tributaryGradient(g,b,j%3?[88,156,164]:[29,78,100],.7,true,j%3?.29:.23)
   g.lineWidth=.22+.13*Math.sin(j*2.1)**2;g.beginPath()
   for(let i=0;i<b.points.length;i++){
    const p=b.points[i],d=p.w*(offset+.075*Math.sin(p.s*.23+j*1.7))
    if(i)g.lineTo(p.x+p.nx*d,p.y+p.ny*d);else g.moveTo(p.x+p.nx*d,p.y+p.ny*d)
   }
   g.stroke()
  }
  for(let i=2;i<b.points.length-2;i++){
   const p=b.points[i],q=b.points[i+1];if(p.w<1.15||p.bank<1||Math.sin(i*2.73+b.mouth)<-.68)continue
   const tint=waterClimateAt(p.x,p.y)
   for(let j=0;j<2;j++){
    const f=.78*Math.sin(i*7.13+b.mouth+j*3.7),t=.25+.62*Math.sin(i*1.8+j)**2
    const x=p.x+p.nx*p.w*f,y=p.y+p.ny*p.w*f,xx=x+(q.x-p.x)*t,yy=y+(q.y-p.y)*t
    g.strokeStyle=waterColor(j?[194,237,230]:[228,255,243],tint,.45,j?.21:.30);g.lineWidth=.16+.17*Math.sin(i*2.3+j)**2
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+xx)*.5+p.nx*.24,(y+yy)*.5+p.ny*.24,xx,yy);g.stroke()
   }
  }
  g.restore()
  paintConfluence(g,b)
  // The joining water fans gently into the existing downstream current.
  // This is a short visual reflection, not a new channel or collision.
  const dir=Math.sign(region.flow)
  if(dir){
   g.save();waterBandPath(g,4.6,1);g.clip();const tint=riverTintAt(b.mouth)
   for(let j=0;j<5;j++){
    const x=b.mouth+dir*(.7+j*.95),u=x+dir*(2.4+j*.75),d=b.side*(1.8-j*.34)
    g.strokeStyle=waterColor([211,248,238],tint,.36,.13+j*.022);g.lineWidth=.23+.11*Math.sin(j*2)**2
    g.beginPath();g.moveTo(x,waterY(x)+d);g.quadraticCurveTo((x+u)*.5,waterY((x+u)*.5)+d*.68,u,waterY(u)+d*.28);g.stroke()
   }
   g.restore()
  }
 }
 g.restore()
}
function tributaryCurrents(g,plan,now,small,medium,visible){
 if(!plan?.length)return
 const count=medium?3:small?5:7
 g.save();g.lineCap='round'
 for(const b of plan)for(let i=0;i<count;i++){
  const d=((i*.618+now*(5.1+i%3*.55)/b.length)%1+1)%1*b.length
  const start=tributarySample(b,d),end=tributarySample(b,Math.min(b.length,d+2.1+i%3))
  if(start.w<1.1||end.w<.9||!visible(start.x,start.y,6))continue
  const f=.55*Math.sin(i*11+b.mouth),alpha=.17+.23*Math.sin(Math.PI*d/b.length)
  g.globalAlpha=alpha;g.strokeStyle=i%3?'#b9f1e8':'#e7fffc';g.lineWidth=i%3?.35:.52
  g.beginPath();g.moveTo(start.x+start.nx*start.w*f,start.y+start.ny*start.w*f);g.lineTo(end.x+end.nx*end.w*f,end.y+end.ny*end.w*f);g.stroke()
 }
 g.restore()
}

// Prepare expensive ownership repaint passes on an offscreen canvas. Only
// the final swap invalidates the displayed terrain and spatial art caches.
function makeLandscapeJob(){
 const next=document.createElement('canvas')
 next.bakedQuality=quality.value
 next.width=Math.max(pilot()?1672:1920,quality.value==='High'?640*screenRatio():0)
 next.height=Math.round(next.width*332/640)
 const g=next.getContext('2d',{willReadFrequently:true});g.scale(next.width/640,next.height/332)
 let base=null,stage=0
 const passes=[()=>paintLands(g),()=>prepareSites(g),()=>{soilRelief(g);terrainFinish(g,true)},()=>roadPaint(g),()=>{
  guardianTrailArt(g);if(typeof state!=='undefined'&&state?.wolves)guardianTrailArt(g,state.wolves)
  if(quality.value!=='Low'){base=document.createElement('canvas');base.width=next.width;base.height=next.height;base.getContext('2d').drawImage(next,0,0)}
 }]
 return {step(){if(stage<passes.length)passes[stage++]();return stage===passes.length},finish(){
  detailTile=null;lastCamera='';if(pilot())propCache.clear();groundBase=base;return next
 }}
}
function landscape(){const job=makeLandscapeJob();while(!job.step()){}return job.finish()}
// A world-space pigment mask keeps intersections continuous even where three
// territories meet. Blur the colours only, never the wheel tracks or stones.
const roadMetals=['#c8a576','#b4cbd7','#dda85e','#9a778e','#98877c','#c7ba8a','#a06147','#aba3c8']
const roadMetalRGB=roadMetals.map(col=>{const n=parseInt(col.slice(1),16);return [n>>16,n>>8&255,n&255]})
let roadPaintGeometry=null
function roadPaintPlan(){
 if(roadPaintGeometry?.lanes===lanes)return roadPaintGeometry
 const roads=lanes.map(l=>l.start==null?l:l.slice(l.start,l.end+1)),cells=new Map(),unit=ROAD
 const key=(x,y)=>x+4096*y
 for(const lane of roads)for(const p of lane){const k=key(Math.floor(p.x/unit),Math.floor(p.y/unit)),row=cells.get(k)||[];if(!cells.has(k))cells.set(k,row);row.push({lane,p})}
 const joins=roads.map(lane=>Uint8Array.from(lane.slice(0,-1),p=>{
  const x=Math.floor(p.x/unit),y=Math.floor(p.y/unit)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const q of cells.get(key(x+dx,y+dy))||[]){if(q.lane!==lane&&Math.abs(p.x-q.p.x)<ROAD&&dist(p,q.p)<ROAD)return 1}
  return 0
 }))
 return roadPaintGeometry={lanes,roads,joins}
}
function roadPigmentPixels(biomeAt=subduedBiomeAt){
 const pixels=new Uint8ClampedArray(160*83*4)
 for(let y=0,i=0;y<83;y++)for(let x=0;x<160;x++,i+=4){const rgb=roadMetalRGB[biomeAt(4*x+2,4*y+2)];pixels[i]=rgb[0];pixels[i+1]=rgb[1];pixels[i+2]=rgb[2];pixels[i+3]=255}
 return pixels
}
function roadSurface(g){
 const swatch=document.createElement('canvas'),blend=document.createElement('canvas')
 swatch.width=blend.width=160;swatch.height=blend.height=83
 const s=swatch.getContext('2d'),b=blend.getContext('2d')
 s.putImageData(new ImageData(roadPigmentPixels(),160,83),0,0)
 b.filter='blur(3px)';b.drawImage(swatch,0,0)
 const pattern=g.createPattern(blend,'repeat')
 pattern.setTransform(new DOMMatrix().scale(4))
 return pattern
}
// Paint only dry approaches: the existing continuous road/navigation lane
// still passes across its bridge; dirt must not shine through the shallows.
function clipRoadDryLand(g){
 if(!region.flow)return
 g.beginPath();g.rect(0,0,640,332)
 for(let x=0;x<=640;x+=2){const y=waterY(x)+Math.sin(x*.31)*.39-lakeWidth(x)-5.8;x?g.lineTo(x,y):g.moveTo(x,y)}
 for(let x=640;x>=0;x-=2)g.lineTo(x,waterY(x)+Math.sin(x*.31)*.39+lakeWidth(x)+5.8)
 g.closePath();g.clip('evenodd')
}
function roadPaint(g){
 g.save();clipRoadDryLand(g)
 seed=413+97*level+faction
 g.lineJoin=g.lineCap='round'
 const surface=roadSurface(g)
 const {roads,joins}=roadPaintPlan()
 // Broken dust and stone shoulders extend just past the continuous stroke.
 // Their width varies along the route, but the road's actual width never does.
 g.save()
 for(const lane of roads)for(let j=2;j<lane.length-2;j+=3){
  const p=lane[j],v=lane[j+1],a=lane[j-1],dx=v.x-a.x,dy=v.y-a.y,d=Math.hypot(dx,dy)
  if(!d)continue
  const theta=Math.atan2(dy,dx)
  for(const side of [-1,1]){
   const offset=side*(ROAD*.49+1.6*Math.sin(p.x*.39+p.y*.27+side))
   const x=p.x-dy*offset/d,y=p.y+dx*offset/d
   g.fillStyle=geology[subduedBiomeAt(x,y)][1]+'37'
   g.beginPath();g.ellipse(x,y,3.8+1.9*Math.sin(x*.31+y*.12),2.6,theta,0,Math.PI*2);g.fill()
   g.fillStyle=roadMetals[subduedBiomeAt(x,y)]+'58'
   g.beginPath();g.ellipse(x-dy*side*.3/d,y+dx*side*.3/d,3.5,1.9,theta,0,Math.PI*2);g.fill()
  }
 }
 g.restore()
 // Stroke every branch together so the shoulders stay outside the junctions.
 g.beginPath()
 for(const lane of roads){
  g.moveTo(lane[0].x,lane[0].y)
  for(const q of lane)g.lineTo(q.x,q.y)
 }
 for(let [w,k] of [[ROAD+5,'#482b1628'],[ROAD+2,'#81614051'],[ROAD,'#b8977096'],[ROAD-3,'#ceae84be'],[ROAD-7,'#ceac88bb'],[ROAD-11,'#dabb9494']]){g.strokeStyle=k;g.lineWidth=w;g.stroke()}
 g.save();g.strokeStyle=surface
 for(const [w,alpha] of [[ROAD+1,.32],[ROAD-2,.67],[ROAD-5,.72]]){
  g.lineWidth=w;g.globalAlpha=alpha;g.stroke()
 }
 g.restore()
 // The aggregate follows the whole road network in world space, avoiding
 // the seams of per-segment textures; softly fade it into the shoulders.
 g.save();g.strokeStyle=surfaceGrain(g,true)
 g.globalAlpha=.38;g.lineWidth=ROAD+3;g.stroke()
 g.globalAlpha=.96;g.lineWidth=ROAD-3;g.stroke();g.restore()
 // Soft wheel wear is continuous through bends rather than a chain of little
 // rectangles. Stop the tracks short of shared junctions and gate paving.
 g.save()
 for(const side of [-1,1]){
  g.beginPath()
  for(const lane of roads){
   let started=false
   for(let j=3;j<lane.length-3;j++){
    const p=lane[j],a=lane[j-1],b=lane[j+1],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
    if(!d)continue
    const offset=side*(4.35+.48*Math.sin(p.x*.11+p.y*.19))
    const x=p.x-dy*offset/d,y=p.y+dx*offset/d
    if(started)g.lineTo(x,y);else{g.moveTo(x,y);started=true}
   }
  }
  g.strokeStyle='#513e3225';g.lineWidth=2.65;g.stroke()
  g.strokeStyle='#66513b28';g.lineWidth=1.0;g.stroke()
 }
 g.restore()
 // Draw each driveway only once, regardless of the number of outgoing roads.
 const connected=new Set()
 // Paving fades into dirt at the edge of each settlement, once per terrain bake.
 for(const a of nodes){
 const reach=a.castle?52:a.tower?35:30
 const cold=[1,7].includes(architecture(a))
 for(const lane of lanes){
 if(lane[0]!==a&&lane.at(-1)!==a)continue
 const road=lane[0]===a?lane:lane.slice().reverse()
 if(lane.start!=null){
  if(connected.has(a))continue
  connected.add(a)
  const hub=road.find(p=>p.junction!=null)
  if(hub){
   // The apron ends beneath the gate, not in a hard rounded road cap.
   // The center line, three stroke widths and road graph are unchanged.
   // A short feathered gravel fan merges the wide road's end into
   // the narrow gate approach without adding a road or changing its mask.
   g.save();g.translate(hub.x,hub.y);g.rotate(Math.atan2(a.y-hub.y,a.x-hub.x))
   softSpot(g,3,0,11,10,roadMetals[architecture(a)]+'59')
   g.restore()
   g.save();g.lineCap='butt'
   g.beginPath();g.moveTo(a.x,a.y);g.lineTo(hub.x,hub.y)
   for(const [width,colour] of [[15,'#54372836'],[12,surface],[8,'#fff0cc20']]){
    g.strokeStyle=colour;g.lineWidth=width;g.stroke()
   }
   g.restore()
  }
 }
 let distance=0,next=7,row=0
 for(let j=1;j<road.length&&next<reach;j++){
 const p=road[j-1],q=road[j],d=dist(p,q)
 if(!d)continue
 while(next<=distance+d&&next<reach){
 const t=(next-distance)/d
 g.save();g.translate(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t);g.rotate(Math.atan2(q.y-p.y,q.x-p.x))
 for(let i=-2;i<=2;i++){
 const y=i*2.95+(row%2?1.4:0)
 const fade=(1-next/reach)*Math.min(1,(11-Math.abs(y))*.4)
 const noise=.5+.5*Math.sin(j*51+i*13+row*19)
 if(noise>fade+.32)continue
 g.globalAlpha=fade**1.25*.68
 g.fillStyle='#58402c';groundFleck(g,0,y-1.4,2.2,2.81,row+i)
 g.fillStyle=cold?(noise>.4?'#b9bbc2':'#969ca7'):(noise>.4?'#cead88':'#b49371')
 groundFleck(g,0,y-1.4,1.92,2.6,row+i)
 g.fillStyle='#fff0c963';groundFleck(g,0,y-1.35,1.7,.32,row+i)
 }
 g.restore();row++;next+=2.24
 }
 distance+=d
 }
 }
 }
 // Press local chips into the road margins, baked once per terrain change.
 for(const [i,lane] of roads.entries()){
 // Wear along the curved road, painted once into the terrain cache.
 for(let j=1;j<lane.length;j++){
 const a=lane[j-1],b=lane[j],d=dist(a,b)
 if(!d)continue
 const join=joins[i][j-1],stone=geology[subduedBiomeAt(a.x,a.y)]
 g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
 for(let side of [-1,1]){
 for(let l=0;l<d*4;l++){
 const offset=rand()*11,xx=rand()*d,yy=side*offset
 g.fillStyle=l%3?stone[1]+'38':stone[2]+'69'
 g.beginPath();g.ellipse(xx,yy,.3+rand()*1.7,.2+rand()*.63,rand()*.5,0,7);g.fill()
 }
 if(join)continue
 if(j%3===0){
  const verge=geology[subduedBiomeAt(a.x,a.y)]
  const edge=side*(ROAD*.45+rand()*1.8)
  const width=1+rand()*2.2
  g.fillStyle=verge[1]+'74'
  g.beginPath();g.ellipse(0,edge,width,.62,.18*side,0,7);g.fill()
  g.fillStyle=verge[2]+'82';groundFleck(g,-width*.8,edge-.5,width*1.35,.46,j)
 }
 // Road masonry and soil speckles reflect the local stone.
 if(j%2===0){
  g.fillStyle=stone[1]+'38'
  groundFleck(g,0,side*7,d*.85,.85,j+side)
  g.fillStyle=stone[2]+'66';groundFleck(g,0,side*7-.33,d*.78,.38,j+side)
 }
 const rut=side*4+.3*Math.sin(j*.5)
 g.fillStyle=stone[1]+'22';g.fillRect(0,rut,d+.2,1.1)
 g.fillStyle=stone[2]+'62';g.fillRect(0,rut+1,d,.4)
 for(let m=0;m<d*2;m++){
 const x=rand()*d,y=side*(ROAD/2-2+rand()*4),w=.4+rand()*1.7
 g.fillStyle=stone[1]+'54';groundFleck(g,x,y,w,w*.69,m)
 if(m%4===0){
 g.fillStyle=geology[subduedBiomeAt(a.x,a.y)][3]+'88'
 g.beginPath();g.ellipse(x,y+side*1.6,w,w*.6,.2,0,7);g.fill()
 }
 g.fillStyle=stone[m%2?2:0]+(m%2?'83':'77');groundFleck(g,x,y-.32,w,w*.53,m)
 }
 }
 g.restore()
 }
 for(let n=0;n<440;n++){let q=lane[Math.floor(rand()*lane.length)];const soil=geology[subduedBiomeAt(q.x,q.y)];g.fillStyle=soil[n%2?1:2]+(n%2?'34':'58');groundFleck(g,q.x+(rand()-.5)*(ROAD-2),q.y+(rand()-.5)*(ROAD-2),rand()*1.6,.6,n)}
 }
 g.restore()
}
const goods=new Image()
goods.onload=()=>{dirty=true;if(!game.hidden)ui()}
const worksite=new Image()
worksite.src='assets/models/buildings/worksite.webp'
const cottage=new Image()
cottage.onload=()=>{dirty=true;if(typeof loop==="function")loop.still=false}
cottage.src='assets/models/buildings/cottage.webp'
const quieterMotion=matchMedia('(prefers-reduced-motion: reduce)')
goods.src='assets/textures/ui/resources.webp'
let transfer=false,signals=[]
function tile(g,i,row,x,y,w){
 if(!goods.naturalWidth)return
 g.drawImage(goods,i*443.5+5,5+row*443.5,433,433,x,y,w,w)
}
function resourceLine(){
 if(!gold.children.length){
 icons.forEach((v,i)=>{
 let b=document.createElement('b'),pic=document.createElement('canvas')
 pic.width=pic.height=80;b.append(pic,document.createElement('span'));gold.append(b)
 })
 }
 Array.from(gold.children).forEach((b,i)=>{
 const pic=b.firstChild
 if(goods.naturalWidth&&!pic.ready){tile(pic.getContext('2d'),i?3:0,1,0,0,80);pic.ready=true}
 const towers=i?owned().reduce((n,a)=>n+mageIncome(a),0):0
 const rate=Number(incomeRate(i).toFixed(2))
 b.title=icons[i]+' · +'+rate+'/s'+(i?' · Mage towers: +'+towers+'/s':'')
 const value=Math.floor(stock[i])+'<em>+'+rate+'/s'+'</em>'
 if(b.lastChild.innerHTML!==value)b.lastChild.innerHTML=value
 })
}
function showCost(detail,cost){
 detail.replaceChildren()
 cost.forEach((n,i)=>{
 if(!n)return
 let icon=document.createElement('canvas');icon.width=icon.height=48;tile(icon.getContext('2d'),i,1,0,0,48)
 detail.append(icon,document.createTextNode(n))
 })
}
function pulse(a,txt,k){
 signals.push({x:a.x,y:a.y,txt,k,born:time})
}
function overlays(){
 c.save()
 signals=signals.filter(f=>time-f.born<1.15)
 c.font='bold 8px Georgia';c.textAlign='center'
 for(let f of signals){
 let t=time-f.born;c.globalAlpha=Math.min(1,(1.15-t)*3)
 c.strokeStyle='#191321';c.lineWidth=2;c.fillStyle=f.k
 c.strokeText(f.txt,f.x,f.y-26-16*t);c.fillText(f.txt,f.x,f.y-26-16*t)
 }
 c.restore()
}
// Projectile presentation only. A resolved strike already changed HP. Show the last span of its path
// and a single contact at age zero. Other rays retain their flight.
const projectileFrames=new Map(),projectileCurveScratch={},projectileHeadScratch={},projectileTailA={},projectileTailB={}
function projectileCurve(f,out={}){
 const arrow=f.arrow&&!f.engine
 const y=f.y-(arrow?5.8:6),endY=f.ty-(arrow?5:6),dx=f.tx-f.x,dy=endY-y,distance=Math.hypot(dx,dy)
 out.x=f.x;out.y=y;out.dx=dx;out.dy=dy;out.distance=distance;out.lift=distance<1?0:f.engine?59:clamp(distance*.50,7,39)
 out.kind=f.engine?'siege':arrow?'arrow':'magic'
 return out
}
function projectilePoint(curve,progress,out={}){
 const t=clamp(progress,0,1),s=t===0||t===1?t:t+.055*Math.sin(Math.PI*t)
 // Mild release ease gives a smooth path, but the existing normalized
 // flight endpoints and exact arrival time are unchanged for every shot.
 out.x=curve.x+curve.dx*s;out.y=curve.y+curve.dy*s-curve.lift*s*(1-s)
 out.angle=Math.atan2(curve.dy+curve.lift*(2*s-1),curve.dx);out.progress=s
 return out
}
function projectileTrailBudget(preset,count,mobile,motion){
 if(!motion)return 0
 if(preset==='Low')return 1
 if(preset==='Medium'||count>(mobile?36:64))return 2
 return mobile?3:4
}
function projectileTrailStart(curve,progress){
 const r=clamp(progress,0,1),max=curve.kind==='arrow'?15:curve.kind==='siege'?10:14
 return Math.max(0,r-Math.min(.24,max/Math.max(1,curve.distance)))
}
function projectileVisualScale(cssScale){return clamp(1.13/Math.max(.5,cssScale),.9,1.32)}
function projectileTone(tone){return /^#[0-9a-f]{6}$/i.test(tone)?tone.toLowerCase():'#ffd38e'}
// Small pre-rendered, contrast-balanced vector emblems. The same bounded
// cache is shared by all active volleys; never rasterise a stamp per frame.
function projectileStamp(kind,tone){
 const color=projectileTone(tone),key=kind==='siege'?kind:kind+':'+color
 if(projectileFrames.has(key))return projectileFrames.get(key)
 if(projectileFrames.size>=24)projectileFrames.delete(projectileFrames.keys().next().value)
 const tile=document.createElement('canvas');tile.width=96;tile.height=48
 const g=tile.getContext('2d');g.translate(66,24);g.scale(6,6);g.lineCap=g.lineJoin='round'
 if(kind==='arrow'){
  g.strokeStyle='#291d24';g.lineWidth=1.78;g.beginPath();g.moveTo(-9.5,0);g.lineTo(.15,0);g.stroke()
  g.strokeStyle='#ffe6a2';g.lineWidth=.87;g.stroke()
  g.strokeStyle='#fff9e4';g.lineWidth=.38;g.beginPath();g.moveTo(-7.2,-.14);g.lineTo(-.8,-.14);g.stroke()
  g.fillStyle='#fff6d6';g.strokeStyle='#563a28';g.lineWidth=.28;g.beginPath();g.moveTo(1.05,0);g.lineTo(-1.95,-1.26);g.lineTo(-1.45,0);g.lineTo(-1.95,1.26);g.closePath();g.fill();g.stroke()
  g.fillStyle=color;g.strokeStyle='#36253b';g.lineWidth=.25
  for(const side of [-1,1]){g.beginPath();g.moveTo(-6.7,0);g.lineTo(-9.1,side*1.25);g.lineTo(-10.35,side*.97);g.lineTo(-8.5,0);g.closePath();g.fill();g.stroke()}
 }else if(kind==='siege'){
  g.fillStyle='#322b2c';g.strokeStyle='#e1b66b';g.lineWidth=.52;g.beginPath();g.arc(0,0,2.48,0,7);g.fill();g.stroke()
  g.fillStyle='#967c67';g.beginPath();g.ellipse(-.68,-.85,1.35,.71,-.45,0,7);g.fill()
  g.fillStyle='#eed6ad';g.fillRect(-1.32,-1.13,1.38,.48)
 }else{
  const glow=g.createRadialGradient(0,0,0,0,0,3.5)
  glow.addColorStop(0,'#fff9d8');glow.addColorStop(.34,color);glow.addColorStop(.57,color+'b0');glow.addColorStop(1,color+'00');g.fillStyle=glow;g.fillRect(-3.5,-3.5,7,7)
  g.strokeStyle='#221a32';g.lineWidth=.48;g.beginPath();g.arc(0,0,1.91,0,7);g.stroke()
  g.fillStyle='#fffbe7';g.beginPath();g.arc(-.14,-.16,1.47,0,7);g.fill()
 }
 projectileFrames.set(key,tile);return tile
}
function projectileTrail(g,curve,r,tone,steps,scale,opacity=1){
 if(!steps||r<=.004)return
 const tail=projectileTrailStart(curve,r),span=r-tail,color=curve.kind==='arrow'?'#ffe7a8':curve.kind==='siege'?'#c2a081':projectileTone(tone)
 projectilePoint(curve,tail,projectileTailA)
 for(let i=1;i<=steps;i++){
  const p=projectilePoint(curve,tail+span*i/steps,projectileTailB),q=projectileTailA,t=i/steps
  // Successive samples follow the same curved trajectory rather than a
  // long detached tangent. No fragment can precede the initial release.
  g.globalAlpha=(curve.kind==='magic'?.73:.48)*t*t*opacity;g.strokeStyle=curve.kind==='magic'&&i===steps?'#eefcff':color;g.lineWidth=(curve.kind==='magic'?1.68:curve.kind==='siege'?1.16:.82)*scale*(.48+.52*t)
  g.beginPath();g.moveTo(q.x,q.y);g.lineTo(p.x,p.y);g.stroke()
  q.x=p.x;q.y=p.y
 }
 g.globalAlpha=1
}
function projectileImpact(g,f,x,y,r,scale,steps,motion,angle=0){
 const t=clamp(r,0,1),fade=(1-t)*(1-t*.37),ease=1-(1-t)*(1-t),kind=f.engine?'siege':f.arrow&&f.ranged?'arrow':f.ranged?'magic':'melee',color=projectileTone(f.k)
 const rich=motion&&quality.value==='High'&&fx.length<=(touchPlots.matches?36:64),heavy=f.impactStyle==='heavy-clash',shield=f.impactStyle==='shield-clash'
 if(heavy)scale*=1.24
 if(shield&&rich){g.globalAlpha=.48*fade;g.strokeStyle='#c8e7ff';g.lineWidth=.72*scale;g.beginPath();g.ellipse(x,y,(2+5*ease)*scale,(2+4*ease)*scale,angle,0,7);g.stroke()}
 if(rich&&kind==='magic'){
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=fade*.46;bloomSpot(g,x,y,5.5+2*ease,5.5+2*ease,color);g.restore()
 }
 // Reuse the strike lifetime and cap. No particle objects or extra timers.
 if(rich&&(kind==='siege'||heavy)){
  g.globalAlpha=.44*fade
  bloomSpot(g,x,y+scale,(3+6*ease)*scale,(1.6+2*ease)*scale,'#bd916a')
 }
 const radius=(kind==='siege'?2.2+5.7*ease:1.3+4.0*ease)*scale
 // A crisp, expanding double-ring remains visible on Low and quiet motion.
 g.globalAlpha=fade*.72;g.strokeStyle='#251b28';g.lineWidth=1.45*scale;g.beginPath();g.arc(x,y,radius,0,7);g.stroke()
 g.strokeStyle=kind==='magic'?color:'#ffdf98';g.lineWidth=.76*scale;g.stroke()
 g.globalAlpha=fade*.87;g.fillStyle='#fff8dd';g.beginPath();g.arc(x,y,(.52+1.28*(1-t))*scale,0,7);g.fill()
 if(motion&&quality.value!=='Low'&&steps){
  const count=steps>=3?5:3,length=(kind==='siege'?5.2:3.7)*scale
  g.globalAlpha=fade*.8;g.strokeStyle=kind==='magic'?color:!rich?'#fff0b5':kind==='melee'?'#ffba62':kind==='arrow'?'#f9e2ae':'#ff964c';g.lineWidth=.64*scale
  g.beginPath()
  for(let i=0;i<count;i++){
   const a=kind==='arrow'?angle+(i-(count-1)*.5)*.72:angle+i*2.399963,dx=Math.cos(a),dy=Math.sin(a),start=(1.25+4.3*ease)*scale
   const end=start+length*(1-t*.55)
   const fall=rich?(kind==='magic'?-1.6:3)*t*t*scale:0
   g.moveTo(x+dx*start,y+dy*start+fall)
   g.lineTo(x+dx*end,y+dy*end+fall*1.38)
  }
  g.stroke()
 }
}
function strikeArt(f){
 if(f.ttl<=0)return
 const duration=f.duration||.35,flight=f.ranged?(f.flight??.21):0,age=clamp(duration-f.ttl,0,duration),t=age/duration
 const scale=projectileVisualScale((map.clientWidth||640)*view.z/640),motion=pilotMotion(),steps=projectileTrailBudget(quality.value,fx.length,touchPlots.matches,motion)
 if(f.ranged){
  const curve=projectileCurve(f,projectileCurveScratch)
  if(flight===0){
   const p=projectilePoint(curve,1,projectileHeadScratch)
   if(!lightVisible(p.x,p.y,24*scale))return
   c.save();c.lineCap='round'
   if(motion&&t<.65){
    const fade=1-t/.65
    projectileTrail(c,curve,1,f.k,steps,scale,fade)
    c.save();c.globalAlpha=fade;c.translate(p.x,p.y);c.rotate(p.angle)
    c.drawImage(projectileStamp(curve.kind,f.k),-14*scale,-4*scale,16*scale,8*scale);c.restore()
   }
   projectileImpact(c,f,p.x,p.y,t,scale,steps,motion,p.angle);c.restore();return
  }
  if(age<flight){
   const r=age/flight,p=projectilePoint(curve,r,projectileHeadScratch)
   if(!lightVisible(p.x,p.y,24*scale))return
   c.save();c.lineCap='round';projectileTrail(c,curve,r,f.k,steps,scale)
   c.translate(p.x,p.y);c.rotate(p.angle);c.drawImage(projectileStamp(curve.kind,f.k),-11*scale,-4*scale,16*scale,8*scale);c.restore();return
  }
  const p=projectilePoint(curve,1,projectileHeadScratch)
  if(!lightVisible(p.x,p.y,13*scale))return
  c.save();c.lineCap='round';projectileImpact(c,f,p.x,p.y,clamp((age-flight)/Math.max(.001,duration-flight),0,1),scale,steps,motion,p.angle);c.restore();return
 }
 // Existing melee crescent, with a contrasting border and continuous ease.
 const x=f.tx,y=f.ty-6,heavy=f.impactStyle==='heavy-clash',shield=f.impactStyle==='shield-clash',swing=heavy?1.16:1
 if(!lightVisible(x,y,16*scale))return
 const angle=Math.atan2(f.y-f.ty,f.x-f.tx),sweep=t+.055*Math.sin(t*Math.PI)
 c.save();c.lineCap='round';c.save();c.translate(x,y);c.rotate(angle+sweep*1.6-.8);c.scale(scale*swing,scale*swing);c.globalAlpha=(1-t)*.87
 c.beginPath();c.arc(0,0,6.3,shield?-.55:-.83,shield?.55:.78);c.arc(0,.8,5.32,shield?.55:.78,shield?-.55:-.83,true);c.closePath();c.fillStyle=shield?'#d8edff':heavy?'#ffd18a':'#fff5cd';c.fill();c.strokeStyle='#48312b';c.lineWidth=.5;c.stroke();c.restore()
 projectileImpact(c,f,x,y,t,scale*.85,steps,motion,angle);c.restore()
}
map.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('keydown',e=>{
 if(game.hidden||game.inert||options.open||book.open||end||e.repeat||e.defaultPrevented)return
 if(e.key=='Escape'){
 e.preventDefault();casting=transfer=false;options.showModal()
 }
 // Space belongs to the focused control (including native buttons,
 // editable fields, and custom keyboard-operable widgets), not the map.
 if(e.code==='Space'||e.key===' '){
  const control=e.target?.closest?.('button,input,select,textarea,a[href],summary,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="checkbox"],[role="radio"],[role="switch"],[role="slider"],[role="tab"],[role="menuitem"],[role="link"],[tabindex]:not([tabindex="-1"])')
  if(control)return
  e.preventDefault();pause.click()
 }
})

const scenery=new Image()
scenery.onload=()=>ground=null
scenery.src='assets/models/scenery/wilds.webp'
let grove=[],woodPlan=null
function decorate(g,detail=false){
 if(!detail){forest.fill(0);aprons.clear();foreground=[];windTufts.length=0;farmBreezeTufts=[]}
 if(!detail&&typeof resetProceduralLava==='function')resetProceduralLava()
 const monuments=region.rivalry?rivalLandmarks():[]
 const logicalProps=roadsideWoods().filter(tree=>!monuments.some(m=>dist(m,tree)<(m.w+tree.w)*.48))
 // Keep the original woodland plan and its navigation/cover raster exactly.
 const props=logicalProps.map(p=>({...p,biome:subduedFoliageBiome(p.x,p.y+p.w*.33)}))
 // Geometry is planned once, after the existing forest, plots and guardian
 // have been fixed. Territory and close-zoom rebakes use the same branches.
 if(tributaryPlan===null)tributaryPlan=surveyTributaries({flow:region.flow,water:waterY,lake:lakeWidth,lanes,nodes,lots,crossings,trees:woodPlan||logicalProps,landmarks:monuments,guardian:typeof guardianClearance==='function'?guardianClearance:null,town:region.town,seed:level*67+faction})
 for(const p of props){
 const y=p.y+p.w*.33
 if(!detail)forest[indexAt({x:p.x,y})]=1
 if(p.cluster)softSpot(g,p.x,y,p.w*.78,p.w*.37,geology[p.biome][0]+'34')
 }
 seed=227+level*41+faction
 const livestockObstacles=!detail&&typeof prepareLivestock==='function'&&!livestockPlan?[...props.map(p=>({x:p.x,y:p.y+p.w*.15,r:p.w*.55})),...monuments.map(p=>({x:p.x,y:p.y,r:p.w*.65}))]:null
 scatterStone(g,props,detail,livestockObstacles)
 understory(g,props,!detail)
 if(region.rivalry)drawRivalLandmarks(g,monuments)
 else if(region.town)abandonedHomes(g,props,livestockObstacles)
 else if(session==='Story'&&!region.lake){
  // A nearby decorative farm stays on dry land; its existing deterministic
  // choice remains independent of battle state and the seeded random stream.
  const bankProps=tributaryPlan.flatMap(b=>b.points.filter((_,i)=>i%3===0).map(p=>({x:p.x,y:p.y,w:13})))
  roadsideFarm(g,bankProps.length?[...props,...bankProps]:props,!detail,livestockObstacles)
 }
 // Match the shoulder plants to the adjacent biome, away from gates and river crossings.
 for(const lane of lanes)for(let j=7;j<58;j+=4){
 const p=lane[j],v=lane[j+1],d=dist(p,v)||1
 const offset=(j%8===3?-1:1)*(ROAD*.5+3)
 const x=p.x+(p.y-v.y)*offset/d,y=p.y+(v.x-p.x)*offset/d
 if(typeof guardianClearance==="function"&&guardianClearance({x,y},2))continue
 if(Math.abs(y-waterY(x))<12||nodes.some(a=>dist(a,{x,y})<33)||roadCost[indexAt({x,y})]<1)continue
 const soil=geology[subduedBiomeAt(x,y)]
 rushes(g,x,y,1.3+rand()*2.2,soil,!detail)
 if(j%3===0)rock(g,x+1,y+1,.6+rand()*1.25,soil)
 }
 if(!detail)grove=[];for(const p of props){
 treeGroundShadow(g,p,!detail)
 if(pilot()){if(!detail)foreground.push({...p,foot:p.y+p.w*.36});continue}
 if(detail){if(grove.some(q=>q.x===p.x&&q.y===p.y))continue}
 else if(!p.cluster&&p.biome!==7&&grove.length<26&&p.w>=30){grove.push(p);continue}
 treeArt(g,p)
 }
 const spans=crossings
 for(const a of nodes)courtyard(g,a)
 if(region.flow){river(g);paintTributaries(g,tributaryPlan)}
 if(!detail&&tributaryPlan.length)for(let i=windTufts.length-1;i>=0;i--)if(tributaryNear(windTufts[i],4))windTufts.splice(i,1)
 if(!pilot())for(const p of spans)bridge(g,p.x,p.y,p.angle)
 if(livestockObstacles)prepareLivestock(livestockObstacles)
 if(!detail&&typeof prepareProceduralWater==='function'){prepareProceduralWater();prepareProceduralLava()}
 let shade=g.createRadialGradient(320,160,130,320,160,370);shade.addColorStop(0,'#251e3000');shade.addColorStop(1,'#251e3099');g.fillStyle=shade;g.fillRect(0,0,640,332)
}
const spells=['Royal Blessing','Frost Prison','Sandstorm','Soul Binding']
const spellTips=['Restore 14 HP to nearby allies and settlements','Freeze enemy soldiers for 4 seconds','Poison nearby enemies and damage their walls','Convert ordinary enemy soldiers']
let readyAt=0,casting=false,pointer=null,wave=null
function spellUI(){
 const left=Math.max(0,Math.ceil(readyAt-time))
 const spell=renderAbility(magic,'spell'+faction,spells[faction],nationalDescription(faction,nationalRank(faction)),NATIONAL_MANA,left,end||paused||(!casting&&(left>0||stock[1]<NATIONAL_MANA)),casting,nationalCooldown(),nationalRank(faction))
 if(magic.getAttribute('aria-pressed')!==String(casting))magic.setAttribute('aria-pressed',String(casting))
 updateSquadAbility()
 if(casting)hint.textContent=spell.label+' · '+spell.description+' · '+(abilityLanguage()?'Atinge zona țintă':'Tap a target area')
}
magic.onclick=()=>{if(magic.disabled)return;transfer=false;casting=!casting;ui()}
function cast(p){
 if(time<readyAt||stock[1]<NATIONAL_MANA||paused||end)return
 const rank=nationalRank(faction)
 if(!applyNationalPower(faction,1,rank,p)){hint.textContent=(faction===3&&nationalConversionCapacity(faction,1)<=0?(abilityLanguage()?'Limita de trupe a fost atinsă. ':'Army capacity reached. '):(abilityLanguage()?'Nicio țintă validă. ':'No valid targets here. '))+nationalDescription(faction,rank);return}
 run=true;cue(1);stock[1]-=NATIONAL_MANA;readyAt=time+nationalCooldown();wave={...p,start:time,key:"spell"+faction,radius:NATIONAL_RADIUS};casting=false
 ui()
}
function cursor(e){const q=local(e);return {x:view.x+q.x/view.z,y:view.y+q.y/view.z}}
map.addEventListener('pointermove',e=>pointer=cursor(e))
// Show exact aim on touch-down before the existing pointer-up cast.
map.addEventListener('pointerdown',e=>{if(casting&&e.button===0)pointer=cursor(e)})
map.onpointerleave=()=>pointer=null
let previewPath
function movePreview(source,p){
 const start=indexAt(source)
 if(previewPath?.map===lanes&&previewPath.start===start&&previewPath.p===p)return previewPath.line
 const target=movementTarget(p,nodes.includes(p)?p:siteAt(p))
 const line=target?astar(source,target):[]
 previewPath={map:lanes,start,p,line}
 return line
}
function tactics(){
 c.save()
 const source=selected&&(nodes[selected.inside]||selected)
 if(pointer&&source&&!casting&&!drag&&mode!='Build'){
 const site=siteAt(pointer)
 marchLine(source,movePreview(source,site||pointer),site&&site.o!==1)
 }else if(!casting){
 const marked=new Set()
 for(const u of field){
 if(u.o!==1||!u.dest||marked.has(u.company)||(!picked.has(u.id)&&time-u.orderedAt>2.8)||u.orderedAt==null)continue
 const f=formations.get(u.company)
 if(!f)continue
 marked.add(u.company)
 marchLine(f,f.path,u.dest.o!=null&&u.dest.o!==1,.76)
 }
 }
 if(selected&&!grouping){c.strokeStyle='#fff9';c.beginPath();c.arc(selected.x,selected.y,selected.range,0,7);c.stroke()}
 if(!casting&&wave&&time-wave.start<1)drawAbilityField(c,wave,wave.key||'spell'+faction,false,time-wave.start,view.z,!pilotMotion(),quality.value==='Low',wave.radius||48)
 drawNationalWaves(c,view.z,!pilotMotion(),quality.value==='Low')
 c.restore()
}
// The targeting guide is UI, not hidden-unit information; draw it over the fog.
function abilityTargetPreview(){if(casting&&pointer)drawAbilityField(c,pointer,'spell'+faction,true,0,view.z,!pilotMotion(),quality.value==='Low',48)}
function draw(){
 refreshLands()
 const ratio=screenRatio()
 if(map.width!==640*ratio){map.width=640*ratio;map.height=332*ratio}
 const scale=ratio*view.z
 // Use the native 2D antialias and resolution-aware sprite sampling. No
 // screen-wide blur or extra full-resolution framebuffer on mobile.
 c.imageSmoothingEnabled=true
 c.setTransform(scale,0,0,scale,-scale*view.x,-scale*view.y);if(pilot())drawPilotGround(scale)
 else drawZoomGround(scale)
 revealLand()
 if(typeof paintProceduralLava==='function')paintProceduralLava(c,terrainAmbientTime())
 rainPuddles(terrainAmbientTime());drawFootprints()
 if(!hamlets.naturalWidth||!keeps.naturalWidth||!sheet.naturalWidth||!newArt.naturalWidth){if(typeof clearDragonPaint==='function')clearDragonPaint();return}
 c.imageSmoothingQuality=quality.value.toLowerCase()
 grassBreeze();farmBreeze();if(typeof livestockArt==='function')livestockArt()
 for(const p of grove){
 const {x,y,w}=p
 c.save();c.translate(x,y+w*.36);const wind=treeWindPhase(x,y,true)
 const prior=previousVisualBiomeAt(x,y+w*.33)
 if(prior!=null&&prior!==p.biome){const t=conquestVisualProgress();c.globalAlpha=1-t;treeArt(c,{...p,biome:prior},true,wind);c.globalAlpha=t;treeArt(c,p,true,wind)}else treeArt(c,p,true,wind);c.restore()}
 cloudPass();groundMistPass();sunAndRiver();const skyPose=skyPass();tactics();destinationArt();drawPlots();guardianArt();if(typeof state!=='undefined'&&state?.wolves)guardianArt(state.wolves)
 drawTeam();battlefieldEffects();sceneArt();skyBodyPass(skyPose);wildlifeArt();atmosphere();weather();veilMap();abilityTargetPreview();selectionBox();if(trainingContext||typeof campaignGuide!=='undefined'&&campaignGuide)guideLight()}
function portrait(g,i,x,y,w,realmArt=false){
 if(realmArt&&typeof drawWildsArt==='function'&&drawWildsArt(g,wildsArtColumn(i),3,x,y,w))return
 if(i>=140&&i<148)return siegeSprite(g,i-140,x,y,w)
 if(i>=74){specialistPortrait(g,i,x,y,w);return}
 if(i>=18){
 const id=i-18,nation=Math.floor(id/3),role=id%3
 if((role===0&&nation!==6||role===1&&nativeRoles[nation]?.[role]===1)&&detailSheets[nation>>2]?.naturalWidth){
  const front=miniature({guard:true,nation,role,skin:i,heading:'south',face:1})
  g.drawImage(front,x,y,w,w)
  return
 }
 if(nationals.naturalWidth)g.drawImage(nationals,id%6*256+2,Math.floor(id/6)*256+2,252,252,x,y,w,w)
 return
 }
 if(i>=13){specialArt(g,i,x,y,w);return}
 if(i>=9){if(newArt.naturalWidth)g.drawImage(newArt,(i-9)*443.5+2,427,439,460,x,y,w,w);return}
 if(!sheet.naturalWidth)return
 const h=[0,404,813,1254],r=Math.floor(i/3)
 g.drawImage(sheet,i%3*418,h[r],418,h[r+1]-h[r],x,y,w,w)
}
function bar(x,y,v,col){
 const w=touchPlots.matches?34:30,h=touchPlots.matches?5:3.8
 c.fillStyle='#10151b';c.fillRect(x-w/2,y,w,h);c.fillStyle=col;c.fillRect(x-w/2+1,y+.75,(w-2)*clamp(v,0,1),h-1.5)
}
let lastRadar=-1,lastView
let convoyArt
function paintConvoy(q){
 if(!convoyArt){
  convoyArt=new Image()
  convoyArt.onload=()=>{dirty=true;loop.still=false}
  convoyArt.src='assets/models/units/convoy.webp'
 }
 const p=escortPosition(q),last=q.route.at(-1),next=escortPosition({route:q.route,progress:q.progress+6})
 const tone=q.status==='contested'?'#ff9478':'#ffe09c'
 c.save();c.beginPath();c.moveTo(p.x,p.y)
 for(const v of q.route)if(v.s>q.progress)c.lineTo(v.x,v.y)
 c.setLineDash([3,5]);c.strokeStyle=tone;c.lineWidth=1.3;c.stroke();c.setLineDash([])
 c.beginPath();c.arc(last.x,last.y,5,0,Math.PI*2);c.stroke()
 c.translate(p.x,p.y)
 const w=34,h=w*319/450
 c.fillStyle='rgba(30,17,11,.35)';c.beginPath();c.ellipse(0,0,16,3,0,0,7);c.fill()
 c.save()
 if(next.x<p.x)c.scale(-1,1)
 if(convoyArt.naturalWidth)c.drawImage(convoyArt,-w/2,-h+1,w,h)
 else{c.fillStyle='#824920';c.fillRect(-10,-9,20,9);c.fillStyle='#ffe1ad';c.fillRect(-10,-14,20,6)}
 c.restore()
 c.fillStyle='#281923';c.fillRect(-14,-h-6,28,4)
 c.fillStyle=tone;c.fillRect(-13,-h-5,26*q.hp/q.max,2)
 c.restore()
}
function paintEmber(q){
 const a=nodes[q.keep],b=nodes[q.dest],dir=b.x>320?-1:1
 c.save()
 for(const [i,p] of [a,b].entries()){
  const warning=q.target===i,covered=q.shield===i
  const color=covered?'#8ffaff':warning?'#ff794d':'#ffd887'
  c.beginPath();c.arc(p.x,p.y,38,0,Math.PI*2)
  c.fillStyle=warning?'#ff603425':'#ffdc7312';c.fill()
  c.lineWidth=warning?1.7:.8;c.strokeStyle=color;c.stroke()
  if(warning){
   const remaining=Math.max(0,q.due-time)/((difficulty.selectedIndex===0?8:6)-(q.phase===4?2:0))
   c.beginPath();c.arc(p.x,p.y,41,-Math.PI/2,-Math.PI/2+remaining*Math.PI*2)
   c.strokeStyle='#fff2ce';c.lineWidth=2;c.stroke()
  }
  c.fillStyle='#1b1125ee';c.fillRect(p.x-23,p.y+26,46,10)
  c.fillStyle=color;c.textAlign='center';c.font='bold 7px Georgia'
  c.fillText((covered?'✓ ':warning?'! ':'')+tr(i?'Shrine':'Keep rune'),p.x,p.y+33,44)
 }
 const x=b.x+dir*52,y=b.y+16
 const titan={title:'Ash Titan',boss:true,nation:3,i:8,face:-dir,royalCast:q.target>=0?q.due:0}
 const art=miniature(titan,quality.value==='Low'?76:152,2,true)
 c.fillStyle='#250c1bad';c.beginPath();c.ellipse(x,y,15,4,0,0,7);c.fill()
 paintNamedBossPose(c,titan,art,x,y,42,{quiet:!pilotMotion(),idle:Math.sin(time*2)},false,0,0,0)
 c.fillStyle='#28132c';c.fillRect(x-17,y-42,34,4)
 c.fillStyle=q.phase===1?'#97ecfe':'#ff9564';c.fillRect(x-16,y-41,32*q.hp/90,2)
 c.restore()
}
function drawTeam(){
 if(state?.challenge?.kind==='ember')paintEmber(state.challenge)
 if(state?.challenge?.kind==='escort')paintConvoy(state.challenge)
 drawRanks()
 for(let f of fx)strikeArt(f)
 overlays()
 if(radar.hidden)return
 if(time>=lastRadar&&time-lastRadar<.09&&lastView===view.x+view.y*640+view.z*150000)return
 lastRadar=time;lastView=view.x+view.y*640+view.z*150000
 const g=mini.getContext('2d');g.setTransform(.45,0,0,.45,0,0);g.drawImage(ground,0,0,640,332)
 for(let a of [...nodes,...team].filter(v=>!sheltered(v)&&seen(v))){
 let w=a.castle?21:a.n!=null?15:4
 g.fillStyle=colors[a.o];g.fillRect(a.x-w/2,a.y-w/2,w,w);g.strokeStyle='#111';g.lineWidth=2;g.strokeRect(a.x-w/2,a.y-w/2,w,w)
 }
 g.strokeStyle='white';g.lineWidth=3;g.strokeRect(view.x,view.y,640/view.z,332/view.z)
}
// Symmetric visual water band following the unmodified navigation channel.
// A smaller expansion factor makes the deepest part of a lake narrower.
// The surveyed lake remains collision-identical. Its painted water edge may
// feather by less than one world unit inside the original 1.4-unit wet margin.
function lakeVisualOffset(x,side){
 const w=lakeWidth(x);if(w<=0)return 0
 const fade=tributaryEase(w/7)
 return fade*(.49*Math.sin(x*.29+side*1.8)+.28*Math.sin(x*.53-side*3.1)+.17*Math.sin(x*.86+side*2.7))
}
function lakeVisualEdge(x,side){
 return waterY(x)+Math.sin(x*.31)*.39+side*(5+lakeWidth(x)+lakeVisualOffset(x,side))
}
function waterBandPath(g,half,expansion=1,organic=false){
 g.beginPath()
 for(let x=0;x<=640;x++){
  const y=waterY(x)+Math.sin(x*.31)*.39-lakeWidth(x)*expansion-half-(organic?lakeVisualOffset(x,-1)*expansion:0)
  if(x===0)g.moveTo(x,y);else g.lineTo(x,y)
 }
 for(let x=640;x>=0;x--)g.lineTo(x,waterY(x)+Math.sin(x*.31)*.39+lakeWidth(x)*expansion+half+(organic?lakeVisualOffset(x,1)*expansion:0))
 g.closePath()
}
// Conservative whole-silhouette dry clearance, including the upper extent
// of the projected stone and the sloped channel under its horizontal width.
function dryBankStoneY(x,y,r,side){
 let edge=side>0?-Infinity:Infinity
 for(const dx of [-r,-r*.5,0,r*.5,r]){const xx=x+dx,bank=waterY(xx)+Math.sin(xx*.31)*.39+side*(lakeWidth(xx)+6.2);edge=side>0?Math.max(edge,bank):Math.min(edge,bank)}
 return side>0?Math.max(y,edge+r*1.5):Math.min(y,edge-r*.38)
}
// Wide-pool shore finish. All winding shore geometry is derived from the
// existing collision-aware basin; these thin cached material shelves never
// change the actual shoreline. Keep the narrow river outside the pool intact.
function lakeMarginBand(g,pool,side,outer,inner){
 const points=[]
 for(let x=pool.x-pool.w;x<=pool.x+pool.w+.01;x+=1.3){
  const w=lakeWidth(x),fade=tributaryEase(w/5),edge=lakeVisualEdge(x,side)
  const shape=.55+.25*Math.sin(x*.49+side*2.7)+.20*Math.sin(x*.87-side*3.1)
  points.push({x,a:edge+side*outer(fade,shape),b:edge+side*inner(fade,shape)})
 }
 if(points.length<2)return false
 g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.a):g.moveTo(p.x,p.a))
 for(let i=points.length-1;i>=0;i--)g.lineTo(points[i].x,points[i].b)
 g.closePath();return true
}
function paintLakeMargins(g,dry){
 const pool=region.pool;if(!pool)return
 g.save()
 for(const side of [-1,1]){
  const ink=g.createLinearGradient(pool.x-pool.w,0,pool.x+pool.w,0)
  for(const t of [0,.15,.3,.5,.7,.85,1]){
   const x=pool.x-pool.w+2*pool.w*t,y=waterY(x)+side*(lakeWidth(x)+6),realm=subduedBiomeAt(x,y)
   ink.addColorStop(t,dry?geology[realm][1]+(t===0||t===1?'00':'54'):waterColor([154,198,174],riverTintAt(x),.6,t===0||t===1?0:.43))
  }
  g.fillStyle=ink
  if(dry){
   if(lakeMarginBand(g,pool,side,(f,s)=>f*(2.5+1.1*s),(f,s)=>f*.75))g.fill()
  }else{
   if(lakeMarginBand(g,pool,side,(f,s)=>-f*.22,(f,s)=>-f*(.65+3.1*s)))g.fill()
   // Submerged sediment pockets follow the shoreline instead of painting
   // another perfectly parallel line; clip all of them to shallow water.
   g.save()
   if(lakeMarginBand(g,pool,side,(f,s)=>-f*.28,(f,s)=>-f*(2.6+2.0*s))){
    g.clip()
    for(let i=0;i<20;i++){
     const phase=i*2.83+pool.x*.47+side*2.1,x=pool.x-pool.w+(i+.7+.46*Math.sin(phase))*pool.w/10,w=lakeWidth(x)
     if(w<4.2||Math.sin(phase)<-.29)continue
     const edge=lakeVisualEdge(x,side),y=edge-side*(1.4+1.2*Math.sin(phase*1.7)**2),slope=Math.atan2(waterY(x+1.2)-waterY(x-1.2)+side*(lakeWidth(x+1.2)-lakeWidth(x-1.2)),2.4)
     g.fillStyle=waterColor([132,181,157],riverTintAt(x),.72,.27)
     g.beginPath();g.ellipse(x,y,1.3+1.2*Math.sin(phase*1.4)**2,.48+.39*Math.cos(phase)**2,slope,0,Math.PI*2);g.fill()
     if(i%3===0){g.strokeStyle=waterColor([214,242,219],riverTintAt(x),.3,.33);g.lineWidth=.25;g.beginPath();g.ellipse(x,y,1.4,.53,slope,.3,2.4);g.stroke()}
    }
   }
   g.restore()
  }
 }
 g.restore()
}
// Wet soil blends gradually into the surrounding terrain. Use a few
// feathered local patches (one static bake), clipped to the dry littoral band.
function paintLakeWetContact(g){
 const pool=region.pool;if(!pool)return
 for(const side of [-1,1]){
  g.save()
  if(lakeMarginBand(g,pool,side,(f,s)=>f*(3.1+1.2*s),(f,s)=>f*.05)){
   g.clip()
   for(let i=0;i<19;i++){
    const phase=i*3.781+pool.x*.23+side*1.81,x=pool.x-pool.w+(i+.6+.39*Math.sin(phase))*2*pool.w/19,w=lakeWidth(x)
    if(w<2.1||Math.sin(phase)<-.64||crossings.some(q=>Math.abs(q.x-x)<23))continue
    const edge=lakeVisualEdge(x,side),y=edge+side*(.9+1.8*Math.cos(phase)**2),p=geology[subduedBiomeAt(x,y)]
    const slope=Math.atan2(lakeVisualEdge(x+1,side)-lakeVisualEdge(x-1,side),2)
    g.save();g.translate(x,y);g.rotate(slope);g.scale(1.7+1.6*Math.sin(phase*1.3)**2,.54+1.05*Math.cos(phase*2)**2)
    const wet=g.createRadialGradient(0,0,0,0,0,1)
    wet.addColorStop(0,p[1]+'84');wet.addColorStop(.48,p[0]+'52');wet.addColorStop(1,p[0]+'00')
    g.fillStyle=wet;g.fillRect(-1,-1,2,2);g.restore()
   }
  }
  g.restore()
 }
}
// Choose a sparse handful of small floating pads and submerged stones.
// Only compatible biomes grow lilies; no bridge, road, branch, lot or
// settlement can be covered, and the full drawn footprint stays in water.
function lakeLittoralPlan(pool,safe){
 if(!pool)return []
 const result=[]
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const phase=pool.x*.317+i*2.751+side*4.7,x=pool.x-pool.w+(i+.7+.44*Math.sin(phase))*pool.w/6,w=lakeWidth(x)
  if(w<4.5||Math.sin(phase)<-.25||crossings.some(q=>Math.abs(q.x-x)<23))continue
  const edge=lakeVisualEdge(x,side),realm=subduedBiomeAt(x,edge+side*1.5),lily=[0,3,5,6].includes(realm)&&Math.cos(phase*1.4)>.20
  const r=lily?.90+.48*Math.sin(phase*2)**2:.48+.53*Math.sin(phase*1.81)**2,y=edge-side*(1.65+1.35*Math.cos(phase*1.2)**2)
  if(!safe(x,y,r+1)||result.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+r+.9))continue
  if([-r,0,r].some(dx=>side*(lakeVisualEdge(x+dx,side)-y)<r*.70+.25))continue
  if(lily&&result.filter(p=>p.lily).length>=4)continue
  if(!lily&&result.filter(p=>!p.lily).length>=9)continue
  result.push({x,y,r,realm,lily,phase})
 }
 return result
}
function paintLakeLittoral(g){
 const pool=region.pool;if(!pool)return
 const safe=(x,y,r)=>!onRoadAt(x,y)&&!onRoadAt(x-r,y)&&!onRoadAt(x+r,y)&&!tributaryNear({x,y},r+2)&&nodes.every(p=>dist(p,{x,y})>34+r)&&lots.every(p=>dist(p,{x,y})>20+r)
 for(const {x,y,r,realm,lily,phase} of lakeLittoralPlan(pool,safe)){
  const p=geology[realm],tint=riverTintAt(x)
  g.save();g.translate(x,y);g.rotate(phase*.27);g.scale(r,r*.64)
  if(lily){
   // Rootless floating pads sit on the water plane, with a small reflection,
   // a characteristic notch, veins and occasional pale blossom.
   g.fillStyle='#17393d69';g.beginPath();g.ellipse(.06,.25,1.06,.75,0,0,Math.PI*2);g.fill()
   const leaf=g.createLinearGradient(-.7,-.8,.7,.8);leaf.addColorStop(0,p[4]);leaf.addColorStop(.35,p[3]);leaf.addColorStop(1,p[1])
   g.fillStyle=leaf;g.beginPath();g.moveTo(0,0);g.arc(0,0,1,.4,Math.PI*2-.40);g.closePath();g.fill()
   g.strokeStyle='#e6ebbb8c';g.lineWidth=.09;g.beginPath();g.arc(0,0,.85,1.8,4.8);g.stroke()
   for(let j=0;j<4;j++){const a=.8+j*1.4;g.strokeStyle=p[4]+'8e';g.lineWidth=.055;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.39*Math.cos(a+.13),.39*Math.sin(a+.13),.78*Math.cos(a),.78*Math.sin(a));g.stroke()}
   if(Math.sin(phase*2.9)>.74){g.fillStyle='#eee5d6';for(let j=0;j<4;j++){const a=j*Math.PI/2;g.beginPath();g.ellipse(-.18+Math.cos(a)*.24,-.23+Math.sin(a)*.23,.24,.14,a,0,Math.PI*2);g.fill()}g.fillStyle='#dbb666';g.beginPath();g.arc(-.18,-.23,.13,0,Math.PI*2);g.fill()}
  }else{
   const shade=[1,3,5].map(k=>parseInt(p[1].slice(k,k+2),16)),light=[1,3,5].map(k=>parseInt(p[2].slice(k,k+2),16))
   g.fillStyle=waterColor(shade.map((v,j)=>v*.44+[70,132,144][j]*.56),tint,.35,.48);g.beginPath();g.ellipse(0,.12,1,.77,0,0,Math.PI*2);g.fill()
   g.fillStyle=waterColor(light.map((v,j)=>v*.40+[110,172,168][j]*.60),tint,.35,.43);g.beginPath();g.ellipse(-.13,-.13,.73,.47,0,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
}
function lakeBankAccents(pool,visible){
 const result=[]
 if(!pool)return result
 // Deterministic irregular clusters, no RNG calls and no changes to props.
 for(const side of [-1,1])for(let i=0;i<18;i++){
  const phase=i*2.47+pool.x*.37+side*1.7,x=pool.x-pool.w+(i+.7+.46*Math.sin(phase))*pool.w/9,w=lakeWidth(x)
  if(w<4.2||Math.sin(phase*1.7)<-.38||crossings.some(p=>Math.abs(p.x-x)<22))continue
  const r=.72+.60*Math.sin(phase*2)**2,y=dryBankStoneY(x,waterY(x)+side*(w+6+.8*Math.cos(phase)),r,side)
  if(!visible(x,y,r+2))continue
  result.push({x,y,r,side,phase,realm:subduedBiomeAt(x,y)})
 }
 return result
}
function paintLakeBankAccents(g){
 const pool=region.pool;if(!pool)return
 const safe=(x,y,r)=>!onRoadAt(x,y)&&!onRoadAt(x-r,y)&&!onRoadAt(x+r,y)&&!tributaryNear({x,y},r+3)&&nodes.every(p=>Math.hypot(p.x-x,p.y-y)>34+r)&&lots.every(p=>Math.hypot(p.x-x,p.y-y)>20+r)
 g.save();g.lineCap='round'
 for(const {x,y,r,side,phase,realm} of lakeBankAccents(pool,safe)){
  const soil=geology[realm]
  // Rounded wet pebbles: soft contact, three rounded mineral faces, small
  // reflected highlight. Size and grouping vary along the curved shore.
  softSpot(g,x,y,r*1.45,r*.69,soil[0]+'78')
  g.fillStyle=soil[1]+'e0';g.beginPath();g.ellipse(x,y-.15*r,r,r*.62,phase*.24,0,Math.PI*2);g.fill()
  g.fillStyle=soil[2]+'ab';g.beginPath();g.ellipse(x-r*.16,y-r*.29,r*.72,r*.31,phase*.24,0,Math.PI*2);g.fill()
  g.strokeStyle='#d5ede58a';g.lineWidth=.21;g.beginPath();g.ellipse(x-r*.08,y-r*.22,r*.64,r*.26,phase*.24,3.55,5.25);g.stroke()
  const sx=x+r*.9,sy=dryBankStoneY(sx,y+side*r*.35,r*.44,side)
  if(safe(sx,sy,r*.44)){g.fillStyle=soil[1]+'d4';g.beginPath();g.ellipse(sx,sy,r*.47,r*.30,phase,0,Math.PI*2);g.fill()}
  // Sparse water-edge sedges only in compatible biomes; icy and volcanic
  // shelves retain stone instead. Their bases are always on dry soil.
  if([0,2,3,5,6,7].includes(realm)&&Math.cos(phase*1.2)>.15){
   const gx=x-r*.8,gy=y+side*.8
   if(!safe(gx,gy,2))continue
   for(let j=0;j<4;j++){
    const dx=Math.sin(phase+j*1.9)*1.45,dy=1.5+1.5*Math.cos(phase+j*2)**2
    g.strokeStyle=soil[j%3===0?4:3]+'d4';g.lineWidth=.32+.10*(j%2);g.beginPath();g.moveTo(gx,gy);g.quadraticCurveTo(gx+dx*.32,gy-dy*.54,gx+dx,gy-dy);g.stroke()
   }
  }
 }
 g.restore()
}
// Static, water-side contact only. Keep the bridge deck, lake finish and
// navigable centre clear. Do not consume the scenery generator's sequence.
function bankShelfDepth(x,side){
 let fade=Math.max(0,1-lakeWidth(x)/5)
 for(const b of crossings)fade=Math.min(fade,Math.max(0,(Math.abs(b.x-x)-16)/9))
 const shape=1.16+.77*Math.sin(.137*x+side*2)+.46*Math.sin(.41*x-side)+.29*Math.sin(.91*x+side)
 return fade*Math.max(0,shape)
}
function paintBankShelves(g){
 if(quality.value==='Low')return
 g.save()
 waterBandPath(g,5,1,!!region.pool);g.clip()
 for(const side of [-1,1]){
  const lip=[],depth=[],ink=g.createLinearGradient(0,0,640,0)
  for(let x=0;x<=640;x++){
   const y=lakeVisualEdge(x,side)
   lip.push(y);depth.push(bankShelfDepth(x,side))
   if(x%16===0)ink.addColorStop(x/640,geology[subduedBiomeAt(x,y+side*3)][2]+'83')
  }
  // Mineral wash over submerged gravel, then the narrower overhang shadow.
  const layers=quality.value==='High'?[[1,ink],[.68,'#23464145'],[.39,side<0?'#132e36a8':'#24373576']]:[[1,ink],[.45,'#182f3788']]
  for(const [width,tint] of layers){
   g.beginPath();g.moveTo(0,lip[0])
   for(let x=1;x<=640;x++)g.lineTo(x,lip[x])
   for(let x=640;x>=0;x--)g.lineTo(x,lip[x]-side*depth[x]*width)
   g.closePath();g.fillStyle=tint;g.fill()
  }
 }
 g.restore()
}
function river(g){
 const organic=!!region.pool
 g.save()
 // Broken alluvial shelves, tinted by the land on each side.
 for(let side of [-1,1])for(let x=2;x<640;x+=3){
 const y=waterY(x)+side*(lakeWidth(x)+7+1.6*Math.sin(x*.13)+.6*Math.sin(x*.49))
 const p=geology[subduedBiomeAt(x,y)]
 g.fillStyle=p[0]+'69'
 g.beginPath();g.ellipse(x,y,5,2.1,Math.atan2(waterY(x+2)-waterY(x-2),4),0,7);g.fill()
 if(x%9===2)softSpot(g,x,y+side*.9,4.3,1.8,p[3]+'46')
 }
 // The same outer bank width as before, now with symmetric shallow shelves
 // and an expanding deep channel. A still lake shows both shores clearly.
 for(const [w,base,weight,alpha] of [[8.5,[67,47,39],.48,.10],[7.95,[67,47,39],.48,.12],[7.35,[108,86,64],.48,.28],[6.4,[162,158,123],.5,.40],[5,[130,182,170],.72,1]]){
  waterBandPath(g,w,1,organic);g.fillStyle=riverGradient(g,base,weight,alpha,organic&&w===5?.28:0);g.fill()
 }
 // Interpolate the depth tint in narrow steps so a large pool transitions
 // from turquoise shallows to deep blue, rather than forming hard stripes.
 const waterColours=[[4.45,.98,[83,157,160]],[3.35,.76,[51,123,139]],[1.65,.45,[34,87,110]]]
 for(let k=1;k<waterColours.length;k++){
  const [a,b,light]=waterColours[k-1],[u,v,dark]=waterColours[k]
  for(let j=0;j<=8;j++){
   const f=j/8,col=light.map((n,i)=>Math.round(n+(dark[i]-n)*f))
   waterBandPath(g,a+(u-a)*f,b+(v-b)*f,organic);g.fillStyle=riverGradient(g,col,.8+.2*(k-1+f)/2);g.fill()
  }
 }
 paintLakeMargins(g,true);paintLakeWetContact(g);paintLakeMargins(g,false)
 if(quality.value==='High'){
  // Narrow shelf of reflected sky, fading toward the deep channel.
  for(const [width,opacity] of [[4.85,.32],[4.53,.22],[4.2,.14]]){
   g.save();waterBandPath(g,width,1,organic);g.clip()
   g.strokeStyle=region.pool?riverGradient(g,[185,249,218],0,opacity,.69):'rgba(185,249,218,'+opacity+')';g.lineWidth=.82;g.stroke();g.restore()
  }
 }
 waterBandPath(g,4.8,1,organic);paintWaterMaterial(g)
 paintBankShelves(g)
 // Curved fragments of reflected light on the shallow shelf, clipped into
 // the water. They're spatially stable, without touching the seeded RNG.
 g.save();waterBandPath(g,4.7,1,organic);g.clip();g.lineCap='round'
 for(let x=5;x<637;x+=7)for(const side of [-1,1]){
  const len=2.7+1.6*(1+Math.sin(x*.19+side)),d=side*(2.8+lakeWidth(x)*.76)
  const y=waterY(x)+d
  g.strokeStyle=x%3?'#adf0db48':'#d6fff35b';g.lineWidth=.48
  g.beginPath();g.moveTo(x,y)
  g.quadraticCurveTo(x+len*.5,y+.9*Math.sin(x*.31+side),x+len,waterY(x+len)+side*(2.8+lakeWidth(x+len)*.76));g.stroke()
 }
 g.restore()
 const lightStrand=region.pool?riverGradient(g,[100,219,206],0,.14,.48):'#64dbce24',darkStrand=region.pool?riverGradient(g,[8,47,81],0,.165,.50):'#082f512a'
 for(let j=0;j<20;j++){
 const off=(rand()-.5)*8
 g.beginPath()
 for(let x=0;x<=640;x+=2)g.lineTo(x,waterY(x)+off*(1+lakeWidth(x)/5)+Math.sin(x*.17+j)*.58)
 g.lineWidth=rand()*.86;g.strokeStyle=j%3?lightStrand:darkStrand;g.stroke()
 }
 for(let i=0;i<2000;i++){
 let x=rand()*640,y=waterY(x),r=rand()
 if(r<.76){
 let side=rand()<.5?1:-1,d=side*(lakeWidth(x)+5+rand()*3.2)
 const dry=dryBankStoneY(x,y+d,1.4,side),stone=geology[subduedBiomeAt(x,dry)]
 const rx=.28+rand()*1.1,ry=.2+rand()*.65,tilt=Math.sin(i*3.9)
 if(quality.value==='High'&&rx>.65){
  // Keep the dry footprint and the same two RNG draws. Wet shale has a dark
  // underside and a broken sunlit lip, not a row of opaque circles.
  g.save();g.translate(x,dry);g.rotate(tilt*.45);g.scale(rx,ry)
  g.fillStyle=stone[1]+'ad';g.beginPath();g.moveTo(-.96,.1);g.lineTo(-.41,-.63);g.lineTo(.3,-.77);g.lineTo(.94,.06);g.lineTo(.42,.65);g.lineTo(-.51,.53);g.fill()
  g.fillStyle=stone[2]+'98';g.beginPath();g.moveTo(-.91,.08);g.lineTo(-.41,-.63);g.lineTo(.3,-.77);g.lineTo(.56,-.3);g.lineTo(-.28,-.06);g.fill()
  g.restore()
 }else{
  g.fillStyle=stone[i%5===0?2:i%3===0?1:0]+'92'
  g.beginPath();g.ellipse(x,dry,rx,ry,tilt,0,7);g.fill()
 }
 }else{
 let d=(rand()-.5)*(8+2*lakeWidth(x)),len=rand()*6+.6
 g.beginPath();g.moveTo(x,y+d);g.lineTo(x+len,waterY(x+len)+d)
 g.strokeStyle=i%3?'#aeebea43':'#e7ffff73';g.lineWidth=.2+rand()*.38;g.stroke()
 }
 }
 // Shallows, foam and clusters of reeds are baked once with the ground.
 for(let x=4;x<637;x+=5+rand()*12){
 if(crossings.some(v=>Math.abs(v.x-x)<18))continue
 const side=rand()<.5?1:-1,y=waterY(x),p=geology[subduedBiomeAt(x,y+side*9)]
 const bank=y+side*(lakeWidth(x)+6+rand()*2)
 const size=1.1+rand()*1.8
 if(quality.value==='High'){
  g.fillStyle='#1538402c';g.beginPath()
  g.ellipse(x+.7,bank-side*1.1,size*1.6,size*.6,0,0,7);g.fill()
  g.strokeStyle='#cff9df58';g.lineWidth=.27
  g.beginPath();g.ellipse(x,bank-side*1.4,size*1.6,size*.56,0,side>0?3.4:.3,side>0?6:2.9);g.stroke()
 }
 const dry=dryBankStoneY(x,bank,size,side),realm=subduedBiomeAt(x,dry)
 if(size>=1.8&&crags.naturalWidth){rand();rand();basalt(g,x,dry,size*2.25,realm)}else rock(g,x,dry,size,geology[realm])
 const sub=size*.52,sx=x+size*1.3,sy=dryBankStoneY(sx,dry+.35,sub,side)
 rock(g,sx,sy,sub,geology[subduedBiomeAt(sx,sy)])
 if(!onRoadAt(x,dry+side*3))rushes(g,x-1,dry+side*1.3,size*1.45,geology[realm])
 g.strokeStyle='#d5fff377';g.lineWidth=.32
 g.beginPath();g.moveTo(x-3,y+side*(4+lakeWidth(x-3)))
 g.quadraticCurveTo(x,y+side*(2.7+lakeWidth(x)),x+4,waterY(x+4)+side*(4.2+lakeWidth(x+4)));g.stroke()
 }
 paintLakeBankAccents(g);paintLakeLittoral(g)
 g.restore()
}
const realmPlots=new Image()
realmPlots.onload=()=>{ground=null;dirty=true;if(typeof loop==="function")loop.still=false}
realmPlots.src='assets/models/buildings/realm-plots.webp'

// Visual pilot: Down, chapter I, fifth mission only. All motion uses simulation time.
const pilot=()=>session==='Story'&&level===4&&faction===0
// One effective preference for Canvas and CSS: explicit On overrides the OS,
// System follows it, Off suppresses presentation motion only.
const pilotMotion=()=>{
 const preference=document.getElementById('menuMotion')?.value||'system'
 return preference==='on'||preference==='system'&&!quieterMotion.matches
}
// Resolution, particles and cache policy are visual only. Keep the simulation
// step and the user's independent frame cap identical on every preset.
function screenRatio(){
 const mobile=touchPlots.matches
 if(quality.value==='Low')return mobile?1.25:1.5
 if(quality.value==='Medium')return mobile?2:2.25
 return clamp(Math.ceil(map.clientWidth*devicePixelRatio/160)*.25,3,mobile?3:4)
}
quality.addEventListener('change',function invalidateQuality(){
 // Changing multiple presets in Settings needs just one background bake.
 // While the modal stays open the battlefield is paused behind it.
 if(typeof options!=='undefined'&&options.open){
  if(!invalidateQuality.pending){
   invalidateQuality.pending=true
   options.addEventListener('close',()=>{
    invalidateQuality.pending=false
    if(ground?.bakedQuality!==quality.value)invalidateQuality()
   },{once:true})
  }
  return
 }
 propCache.clear();detailTile=null;cachedScenery=null;tracks.length=0
 // The cached ground is quality-dependent. Rebuild it once on a preset
 // switch; never carry its old raster/material or start a conquest fade.
 ground=groundBase=fadingGround=null;landKey=''

 if(typeof loop==='function')loop.still=false
})
// At overview scale cache distant scenery with the static ground. Fall back
// to sorted props when a unit actually needs to pass behind one.
let cachedScenery=null
// Native-source close zoom: sharpen scenery in an idle viewport without
// repainting the underlying soil and roads in camera coordinates. Preserve
// their exact sampled detail and use the same preset resampling on both
// sides of the cache switch. Only the scenery receives the native bake.
function paintZoomScenery(g){
 const saved=seed
 try{
  g.imageSmoothingQuality=quality.value.toLowerCase()
  g.drawImage(groundBase,0,0,640,332)
  g.imageSmoothingQuality='high'
  if(typeof paintNativeSoilDetail==='function')paintNativeSoilDetail(g)
  if(typeof paintNativeRoadDetail==='function')paintNativeRoadDetail(g)
  decorate(g,true)
 }finally{seed=saved}
}
function drawZoomGround(scale){
 c.imageSmoothingQuality=quality.value.toLowerCase()
 const threshold=quality.value==='High'?1.8:quality.value==='Medium'?2.35:Infinity
 if(view.z<threshold||fadingGround||!groundBase){
  if(view.z<threshold)detailTile=null
  c.drawImage(ground,0,0,640,332);return
 }
 const {x,y}=view,key=[x,y,scale].join('/')
 const now=performance.now()
 if(key!==lastCamera){lastCamera=key;stableAt=now+(quality.value==='High'?220:380)}
 if(now>=stableAt&&detailTile?.key!==key){
  const tile=detailTile?.tile||document.createElement('canvas')
  tile.width=map.width;tile.height=map.height
  const g=tile.getContext('2d')
  g.setTransform(scale,0,0,scale,-x*scale,-y*scale)
  paintZoomScenery(g)
  detailTile={key,tile}
 }
 if(detailTile?.key===key){c.save();c.resetTransform();c.drawImage(detailTile.tile,0,0);c.restore()}
 else c.drawImage(ground,0,0,640,332)
}
function drawPilotGround(scale){
 cachedScenery=null
 const {x,y,z}=view,w=640/z,h=332/z
 const key=[x,y,scale].join('/')
 if(key!==lastCamera){lastCamera=key;stableAt=performance.now()+120}
 // Only repaint once the camera settles. Never allocate a full 3x world.
 if(quality.value!=='Low'&&performance.now()>=stableAt&&detailTile?.key!==key&&groundBase&&!fadingGround){
  const tile=detailTile?.tile||document.createElement('canvas')
  tile.width=map.width;tile.height=map.height
  const g=tile.getContext('2d')
  g.setTransform(scale,0,0,scale,-x*scale,-y*scale)
  g.imageSmoothingQuality='high'
  const staticProps=new Set()
  if(scale<=2.65)g.drawImage(ground,0,0,640,332)
  else paintZoomScenery(g)
  if(z===1){
   for(const p of foreground.slice().sort((a,b)=>a.foot-b.foot)){
    if(p.realm==null&&p.w>=30&&!p.cluster)continue
    paintProp(p,[],false,g)
    staticProps.add(p)
   }
  }
  detailTile={key,tile,staticProps}
 }
 c.imageSmoothingQuality=quality.value.toLowerCase()
 let useTile=detailTile?.key===key
 if(useTile&&z===1){
  for(const p of detailTile.staticProps){
   if(field.some(u=>u.y<=p.foot&&u.y>p.foot-p.w&&Math.abs(u.x-p.x)<p.w*.5)){
    useTile=false;break
   }
  }
 }
 if(useTile){
  cachedScenery=detailTile.staticProps
  c.save();c.resetTransform();c.drawImage(detailTile.tile,0,0);c.restore()
 }else c.drawImage(ground,0,0,640,332)
 for(const p of crossings)if(p.x>x-34&&p.x<x+w+34&&p.y>y-25&&p.y<y+h+25)drawSpan(p)
}
// All battlefields share a small, transient ground overlay; it is not baked
// into terrain, not saved, and never modifies collision or movement.
function drawFootprints(){
 if(!pilotMotion()||quality.value==='Low'){tracks.length=0;return}
 let keep=0
 for(const m of tracks){
  const age=time-m.at;if(age<0||age>=m.life)continue
  tracks[keep++]=m
  if(!lightVisible(m.x,m.y,5)||!seen(m))continue
  const fade=1-age/m.life,size=m.kind==='claw'?1.3:1.15,depth=m.snow?.76:m.road?.46:.58
  c.save();c.translate(m.x,m.y);c.rotate(m.angle);c.scale(size,1)
  // Small embossed heels / hooves / claw tips, with a matching raised edge.
  c.globalAlpha=depth*fade;c.fillStyle=m.snow?'#526f83':m.sand?'#876947':'#412c20'
  if(m.kind==='hoof'){
   c.beginPath();c.ellipse(-.25,0,.92,.78,0,0,7);c.fill()
   c.fillStyle=m.snow?'#e4f6fb':'#ae9870';c.globalAlpha=depth*fade*.53;c.fillRect(-.65,-.13,1.05,.26)
  }else if(m.kind==='claw'){
   c.beginPath();c.ellipse(-.42,0,.70,.65,0,0,7);for(let n=-1;n<=1;n++){c.moveTo(.73,n*.49);c.ellipse(.73,n*.49,.36,.19,n*.17,0,7)}c.fill()
  }else{
   c.beginPath();c.ellipse(.38,0,.89,.53,0,0,7);c.moveTo(-.38,0);c.ellipse(-.74,0,.36,.39,0,0,7);c.fill()
   c.fillStyle=m.snow?'#e4f6fb':'#a18b64';c.globalAlpha=depth*fade*.36;c.fillRect(-.5,.38,1.27,.20)
  }
  c.restore()
 }
 tracks.length=keep
}
function footprintKind(u){
 if(u.engine||!u.guard&&[0,6].includes(u.i))return null
 if(u.skin===26||['Glass Fang','Leviathan','Ruby Talon','Winter Maw'].includes(u.title)||!u.guard&&u.i===2)return 'claw'
 return riding(u)?'hoof':'boot'
}
function stepMark(u){
 if(quality.value==='Low'||paused||!run||!pilotMotion()||!u.moving||u.frozen>time)return
 const kind=footprintKind(u);if(!kind)return
 const prev=lastStep.get(u)
 if(!prev||time<prev.at||time-prev.at>1.3){lastStep.set(u,{x:u.x,y:u.y,at:time,side:u.id%2?1:-1});return}
 const dx=u.x-prev.x,dy=u.y-prev.y,travel=Math.hypot(dx,dy)
 if(travel<4.2)return
 const side=-prev.side;lastStep.set(u,{x:u.x,y:u.y,at:time,side})
 // A large discontinuity is a gate / relocation, not a series of steps.
 if(travel>24)return
 const x=u.x-dx/travel-dy/travel*side*1.1,y=u.y-dy/travel+dx/travel*side*1.1
 if(x<2||x>638||y<2||y>330||Math.abs(y-waterY(x))<7+lakeWidth(x)||tributaryNear({x,y},1))return
 const biome=visualLandAt(x,y),snow=biome===1,sand=biome===2,road=!!onRoadAt(x,y)
 const cap=quality.value==='Medium'?(touchPlots.matches?32:48):(touchPlots.matches?68:128)
 if(tracks.length>=cap)tracks.shift()
 tracks.push({x,y,o:u.o,kind,snow,sand,road,angle:Math.atan2(dy,dx),at:time,life:snow?3.7:sand?3.2:road?2.3:3.0})
}
// Two sizes per species, shared by every instance on the map.
function propFrame(id,size,paint){
 const key=id+':'+size
 if(propCache.has(key))return propCache.get(key)
 const sprite=document.createElement('canvas')
 sprite.width=sprite.height=size
 const g=sprite.getContext('2d')
 g.translate(size/2,size/2);g.imageSmoothingQuality='high'
 paint(g)
 propCache.set(key,sprite)
 return sprite
}
function drawSpan(p){
 if(!stoneBridge.naturalWidth)return
 const size=quality.value==='Low'?128:view.z<1.6?192:touchPlots.matches?384:512
 const biomes=bridgeBiomePair(p.x,p.y)
 const span=propFrame('span:'+biomes.join(':'),size,g=>{
  g.scale(size/80,size/80)
  bridge(g,0,0,p.angle,false,biomes)
 })
 bridgeBankContact(c,p.x,p.y,p)
 c.drawImage(span,p.x-40,p.y-40,80,80)
}
function paintProp(p,list,moving,c=ctx){
 const {x,w,foot}=p
 c.save()
 // Reveal a company through a canopy, keeping its marker fully opaque.
 if(list.some(u=>u.y<=foot&&u.y>foot-w&&Math.abs(u.x-x)<w*.44))c.globalAlpha=.42
 c.imageSmoothingQuality=quality.value.toLowerCase()
 const size=quality.value==='Low'?64:view.z<1.6?96:touchPlots.matches?160:240
 const prior=previousVisualBiomeAt(x,p.realm!=null?p.y:p.y+w*.33),current=p.realm??p.biome,fade=prior!=null&&prior!==current?conquestVisualProgress():1,alpha=c.globalAlpha
 const blend=paint=>{if(fade<1){c.globalAlpha=alpha*(1-fade);paint(prior);c.globalAlpha=alpha*fade}paint(current)}
 if(p.realm!=null){
  c.translate(x,p.y)
  if(Math.sin(x*11+p.y)<0)c.scale(-1,1)
  blend(realm=>{const stone=propFrame('r'+realm,size,g=>basalt(g,0,0,size*.68,realm));c.drawImage(stone,-w*.735,-w*.735,w*1.47,w*1.47)})
 }
 else{
  c.translate(x,foot)
  const wind=treeWindPhase(x,p.y,moving||c===ctx&&terrainMotion())
  blend(biome=>{const row=flora[biome],id=row[Math.floor(x*19+p.y*23+10000)%row.length];const tree=propFrame('t'+id+':'+biome,size,g=>{g.translate(0,size*.48);treeArt(g,{...p,biome,w:size},true)});paintTreeWind(c,tree,id,-w/2,-w*.98,w,wind)})
 }
 c.restore()
}
function currentArt(now=terrainAmbientTime()){
 if(typeof paintProceduralWater==='function')paintProceduralWater(c,now)
 const small=touchPlots.matches||quality.value==='Medium',n=quality.value==='Medium'?22:small?40:65
 c.lineCap='round'
 const flow=region.flow
 if(flow)for(let i=0;i<n;i++){
  const x=(640+i*93+flow*now*(6+i%4)%640)%640
  const len=2.4+i%6,dir=Math.sign(flow)
  if(x<8||x>632||x+12<view.x||x-12>view.x+640/view.z||crossings.some(v=>Math.abs(v.x-x)<19))continue
  const fraction=.79*Math.sin(i*37)
  c.globalAlpha=.16+.20*(1+Math.sin(i+now*1.8))
  c.strokeStyle=i%4?'#b9f1e8':'#e7fffc';c.lineWidth=i%4?.44:.68
  c.beginPath();c.moveTo(x,waterY(x)+fraction*(3.9+lakeWidth(x)))
  for(let j=1;j<=3;j++){
   const u=x+dir*len*j/3
   c.lineTo(u,waterY(u)+fraction*(3.9+lakeWidth(u))+.25*Math.sin(j+now*2))
  }
  c.stroke()
  if(!small&&i%4===0){
   c.globalAlpha*=.5;c.lineWidth=.35
   c.beginPath();c.ellipse(x,waterY(x),1.7+Math.sin(i+now*2)*.6,.59,0,.2,2.95);c.stroke()
  }
 }
 c.fillStyle='#edffff';c.strokeStyle='#d5fff9';c.lineWidth=.52
 for(const p of crossings)for(let i=0;i<(small?9:18);i++){
  const t=(now*.76+i*.618)%1,x=p.x+region.flow*(13+10*t)
  c.globalAlpha=.75*Math.sin(t*Math.PI)
  c.beginPath();c.ellipse(x,waterY(x)+(i%2?1:-1)*(2+i%4*.8+Math.sin(i+t*5)),.55+t,.46,0,0,7);c.fill()
 }
 // Narrow wakes pull away from the piers on the downstream side.
 for(const p of crossings)for(const side of [-1,1]){
  for(let i=0;i<(small?2:4);i++){
   const t=(now*.65+i*.25)%1
   const x=p.x+region.flow*(14+13*t),d=side*(2.3+1.6*t)
   c.globalAlpha=.6*Math.sin(t*Math.PI)
   c.beginPath();c.moveTo(x,waterY(x)+d)
   for(let j=1;j<=5;j++){
    const u=x+region.flow*j
    c.lineTo(u,waterY(u)+d+side*Math.sin(j*.6+t)*.7)
   }
   c.stroke()
  }
 }
 if(flow&&quality.value!=='Low'&&terrainMotion())tributaryCurrents(c,tributaryPlan,now,small,quality.value==='Medium',lightVisible)
 lakeGlints(now);if(typeof lakeSurfaceRipples==='function')lakeSurfaceRipples(now);if(typeof lakeFishArt==='function')lakeFishArt(now);floatingLogArt(now)
 if(!pilot())return
 // Wind follows existing road samples, never the simulation random stream.
 for(let i=0;i<lanes.length;i+=small?3:2){
  const t=(now*.26+i*.37)%1,p=lanes[i][31]
  if(Math.abs(p.y-waterY(p.x))<20||subduedBiomeAt(p.x,p.y)!==0)continue
  c.globalAlpha=.8*Math.sin(t*Math.PI);c.fillStyle=i%4?'#aab545':'#d99b37'
  c.beginPath();c.ellipse(p.x-14+28*t,p.y-8+16*t+2*Math.sin(t*12),1.35,.58,t*7,0,7);c.fill()
 }

}

// A single cached, feathered silhouette per layer. Its drift follows the game clock.
const cloudLevels=new Set([1,4,8,12,16,19,22])
function cloudPass(){
 const now=typeof ambientClock==='function'?ambientClock():time
 if(session!=='Story'||quality.value==='Low'||!pilotMotion())return
 const windy=cloudLevels.has(level),medium=quality.value==='Medium',count=windy?(medium?2:3):(medium?1:2)
 const shape=(key,color)=>propFrame(key,192,g=>{
  for(const [x,y,r] of [[-48,5,39],[-17,-9,46],[18,4,48],[49,-2,37],[5,-26,29]]){
   const grad=g.createRadialGradient(x,y,0,x,y,r)
   grad.addColorStop(0,color+'c0');grad.addColorStop(.52,color+'77');grad.addColorStop(1,color+'00')
   g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
  }
 })
 const shade=shape('cloud-shadow','#18203a'),mist=shape('cloud-light','#fffbec')
 c.save()
 // These cached radial gradients have no edges or fine texture. Linear
 // interpolation avoids cubic filtering across most of the zoomed viewport.
 c.imageSmoothingQuality='medium'
 for(let i=0;i<count;i++){
  const x=(level*47+i*343+now*((windy?4:2.9)+i*.86))%1020-190
  const y=55+i*103+Math.sin(now*.057+i+level)*28
  const w=265+39*i
  if(x+w*.6<view.x||x-w*.6>view.x+640/view.z)continue
  c.globalAlpha=windy?.23:.18;c.drawImage(shade,x-w*.5+16,y-w*.29+9,w,w*.58)
  c.globalAlpha=windy?.14:.10;c.drawImage(mist,x-w*.5-29+(medium?0:view.x*.038),y-w*.29-27+(medium?0:view.y*.028),w,w*.58)
 }
 c.restore()
}
