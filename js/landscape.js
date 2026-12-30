// Soil, shaded stone, lit facet, ground cover, highlights. Draw once per land change.
const geology=[
 ['#917349','#515045','#b4ac8b','#586a26','#bec75e'],
 ['#9caec0','#455869','#c2d7e2','#4e737b','#f4ffff'],
 ['#cc9154','#824733','#e3ad69','#827439','#ffe4a0'],
 ['#715365','#3c3042','#ad839c','#643655','#dc91bc'],
 ['#675451','#342e33','#968175','#6c4633','#ddac76'],
 ['#ae9262','#525c53','#cfbd95','#397253','#bbd985'],
 ['#8b5748','#503335','#b47a57','#902d1d','#ffa137'],
 ['#766e9e','#394165','#a2acd6','#4f5890','#d3eaff']
]
function softSpot(g,x,y,w,h,tone){
 g.save();g.translate(x,y);g.scale(w,h)
 const s=g.createRadialGradient(0,0,0,0,0,1)
 s.addColorStop(0,tone);s.addColorStop(.55,tone.slice(0,7)+'79');s.addColorStop(1,tone.slice(0,7)+'00')
 g.fillStyle=s;g.fillRect(-1,-1,2,2);g.restore()
}
// A single small cached ground-contact texture; no per-frame gradients.
let contactTexture
function contactShadow(g,x,y,w,h){
 if(!contactTexture){
  contactTexture=document.createElement('canvas')
  contactTexture.width=contactTexture.height=64
  const ink=contactTexture.getContext('2d')
  const fade=ink.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#1b100bc4')
  fade.addColorStop(.45,'#1b100b86')
  fade.addColorStop(1,'#1b100b00')
  ink.fillStyle=fade;ink.fillRect(0,0,64,64)
 }
 g.drawImage(contactTexture,x-w,y-h,w*2,h*2)
}
// Shared 2D light profile. No render effect advances the simulation clock.
// Reduced motion leaves shadow geometry and decorative flicker stationary.
function sceneLighting(now,animate=true){
 const t=Math.max(0,Number.isFinite(now)?now:0),clock=animate?t:0,angle=clock*.035
 const dusk=(1-Math.cos(t*.035))*.5
 return {clock,dusk,dx:.16+.25*Math.sin(angle),dy:.075+.045*(1-Math.cos(angle)),spread:1+.16*(1-Math.cos(angle)),cast:.43-.12*dusk}
}
function actorShadow(g,x,y,w,h,light,layered=false){
 // The soft projected portion follows the light; a tight occlusion footprint
 // stays attached to the actor's feet regardless of direction or motion.
 const opacity=g.globalAlpha
 if(layered){
  g.globalAlpha=opacity*light.cast
  contactShadow(g,x+w*light.dx*1.6,y+h*light.dy,w*light.spread,h*.94)
 }
 g.globalAlpha=opacity*.82
 contactShadow(g,x,y,w*(layered?.65:.92),h*.88)
 g.globalAlpha=opacity
}
// A separable-looking soft edge made of bounded, cached silhouette taps.
// This also works on iOS/embedded Canvas implementations lacking filter blur.
function bakedSoftShadow(g,shade){
 g.save();const opacity=g.globalAlpha;g.globalCompositeOperation='source-over'
 for(const [radius,strength] of [[8,.066],[3.6,.105]]){
  g.globalAlpha=opacity*strength
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;g.drawImage(shade,Math.cos(angle)*radius,Math.sin(angle)*radius)
  }
 }
 g.globalAlpha=opacity*.36;g.drawImage(shade,0,0);g.restore()
}
// Selective luminance bloom: cached soft sprites, never blur the entire game
// canvas or its labels. A fixed-size cache also handles faction-colour lights.
const bloomFrames=new Map()
function bloomFrame(tone){
 const key=/^#[0-9a-f]{6}$/i.test(tone)?tone.toLowerCase():'#ffbf79'
 if(bloomFrames.has(key))return bloomFrames.get(key)
 if(bloomFrames.size>=18)bloomFrames.delete(bloomFrames.keys().next().value)
 const tile=document.createElement('canvas');tile.width=tile.height=64
 const g=tile.getContext('2d'),fade=g.createRadialGradient(32,32,0,32,32,32)
 fade.addColorStop(0,key+'c4');fade.addColorStop(.21,key+'8c')
 fade.addColorStop(.47,key+'3e');fade.addColorStop(.73,key+'15');fade.addColorStop(1,key+'00')
 g.fillStyle=fade;g.fillRect(0,0,64,64);bloomFrames.set(key,tile);return tile
}
function bloomSpot(g,x,y,w,h,tone){
 if(w>0&&h>0)g.drawImage(bloomFrame(tone),x-w,y-h,w*2,h*2)
}
function lightVisible(x,y,r){
 return x+r>=view.x&&x-r<=view.x+640/view.z&&y+r>=view.y&&y-r<=view.y+332/view.z
}
// Low, layered ground mist gives a 2D approximation of volume without
// obscuring banners, units or text; it is composited below the army layer.
function groundMistPass(){
 if(quality.value==='Low')return
 const high=quality.value==='High',count=high?(touchPlots.matches?3:4):2
 const sky=sceneLighting(typeof ambientClock==='function'?ambientClock():time,pilotMotion())
 c.save();c.globalCompositeOperation='screen'
 for(let i=0;i<count;i++){
  const x=(level*37+i*179+sky.clock*(1.15+i*.18))%780-50
  const y=region.flow?waterY(x)+7+5*Math.sin(i*2.7):42+i*82+5*Math.sin(level+i)
  const zone=landAt(Math.max(0,Math.min(639,x)),Math.max(0,Math.min(331,y)))
  if(!region.flow&&zone!==3&&zone!==7)continue
  const w=region.flow?75+i*7:98+i*8,h=region.flow?12+i*2:21+i*3
  if(!lightVisible(x,y,w))continue
  const tone=zone===3?'#c2afc5':zone===7?'#c2cbed':'#b9d8d8'
  const strength=(region.flow?.05:.07)+sky.dusk*.026+((zone===3||zone===7)?.018:0)
  c.globalAlpha=strength;bloomSpot(c,x,y,w,h,tone)
  if(high&&i<2&&pilotMotion()){
  // A quiet shaft of sunlight catches the same moving mist.
  c.save();c.translate(x,y);c.transform(1,0,-.38,1,0,0)
  c.globalAlpha=.045*(1-sky.dusk);bloomSpot(c,0,-34,11,76,'#ffebb2')
  c.restore()
  if(zone===0||zone===3||zone===5){
   c.fillStyle=zone===3?'#ffafce':'#e5c86f'
   for(let j=0;j<3;j++){
    const f=(sky.clock*.14+j*.33)%1
    c.globalAlpha=.65*Math.sin(f*Math.PI)
    c.beginPath();c.ellipse(x+22*j+6*Math.sin(f*10),y-32+32*f,1.15,.42,f*8,0,7);c.fill()
   }
  }
 }
 else if(high){c.globalAlpha=strength*.53;bloomSpot(c,x+17,y+4,w*.63,h*.69,tone)}
 }
 c.restore()
}
// Keep the atlas artwork and its exact transparency. A one-time directional
// colour wash brings out the material, without filters on every tree or rock.
const sceneryFrames=new WeakMap()
function sceneryFrame(sheet,key,sx,sy,sw,sh,highlight,shade,baseTone=null,foot=.86,trim=null){
 let frames=sceneryFrames.get(sheet)
 if(!frames){frames=new Map();sceneryFrames.set(sheet,frames)}
 if(frames.has(key))return frames.get(key)
 const canvas=document.createElement('canvas')
 canvas.width=Math.ceil(sw);canvas.height=Math.ceil(sh)
 const g=canvas.getContext('2d');g.imageSmoothingQuality='high'
 g.drawImage(sheet,sx,sy,sw,sh,0,0,canvas.width,canvas.height)
 if(trim)trim(g,canvas.width,canvas.height)
 g.globalCompositeOperation='source-atop'
 const light=g.createLinearGradient(0,0,canvas.width*.65,canvas.height)
 light.addColorStop(0,highlight);light.addColorStop(.52,'#ffffff00')
 light.addColorStop(1,shade);g.fillStyle=light;g.fillRect(0,0,canvas.width,canvas.height)
 // The atlas base often carries a bright little patch of its own dirt. Tint
 // that patch toward the local biome and soften only the very bottom edge.
 // Leaves, branches and the rock face keep their original transparency.
 if(baseTone){
  const base=g.createLinearGradient(0,canvas.height*.64,0,canvas.height)
  base.addColorStop(0,baseTone+'00');base.addColorStop(.48,baseTone+'10');base.addColorStop(.78,baseTone+'49');base.addColorStop(1,baseTone+'96')
  g.fillStyle=base;g.fillRect(0,0,canvas.width,canvas.height)
  g.globalCompositeOperation='destination-in'
  const fade=g.createLinearGradient(0,0,0,canvas.height)
  fade.addColorStop(0,'#000');fade.addColorStop(foot,'#000');fade.addColorStop(Math.min(1,foot+.09),'#000d');fade.addColorStop(1,'#0002')
  g.fillStyle=fade;g.fillRect(0,0,canvas.width,canvas.height)
 }
 g.globalCompositeOperation='source-over';frames.set(key,canvas)
 return canvas
}
// A miniature projected silhouette of only the object's lower portion.
// Alpha remains in the original frame. Each mask is cached with its source
// in a WeakMap, shared by all copies of the atlas species or architecture.
const groundedFootprints=new WeakMap()
function groundedFootprint(frame){
 if(groundedFootprints.has(frame))return groundedFootprints.get(frame)
 const mask=document.createElement('canvas');mask.width=128;mask.height=48
 const ink=mask.getContext('2d'),h=frame.height
 ink.drawImage(frame,0,h*.53,frame.width,h*.47,8,8,112,32)
 ink.globalCompositeOperation='source-in';ink.fillStyle='#201c19b8';ink.fillRect(0,0,128,48)
 const soft=document.createElement('canvas');soft.width=128;soft.height=48
 const g=soft.getContext('2d')
 for(const [dx,dy] of [[-3,0],[3,0],[0,-2],[0,2]]){
  g.globalAlpha=.19;g.drawImage(mask,dx,dy)
 }
 g.globalAlpha=.68;g.drawImage(mask,0,0)
 groundedFootprints.set(frame,soft)
 return soft
}
function groundedContact(g,frame,x,y,rx,ry,strength){
 const opacity=g.globalAlpha
 g.globalAlpha=opacity*strength
 g.drawImage(groundedFootprint(frame),x-rx,y-ry,rx*2,ry*2)
 g.globalAlpha=opacity
}
// A compact irregular patch of local leaf litter and fine scree. All eight
// biomes share four deterministic variants (32 small sprites, 1 MiB RGBA).
// These are painted into the terrain cache, not rebuilt in the animation loop.
const sceneryContacts=new Map()
function sceneryNoise(x,y,j){
 const n=Math.imul(Math.round(x*17)+307,374761393)^Math.imul(Math.round(y*23)+j*59,668265263)
 return ((n^n>>>13)>>>0)/4294967296
}
// A few tiny angular pebbles have a shadow, body and sunlit facet.
// This is sprite-space only; they are not new objects or blockers.
function sceneryPebble(g,x,y,w,h,p){
 function facet(tone,...points){
  g.fillStyle=tone;g.beginPath()
  for(let i=0;i<points.length;i+=2){const a=x+points[i]*w,b=y+points[i+1]*h;i?g.lineTo(a,b):g.moveTo(a,b)}
  g.closePath();g.fill()
 }
 facet(p[1]+'82',-.49,.18,.40,.12,.56,.35,.13,.56,-.40,.47)
 facet(p[1]+'e5',-.50,.15,-.36,-.36,.04,-.60,.46,-.15,.50,.19,.10,.34,-.28,.31)
 facet(p[2]+'e8',-.50,.15,-.36,-.36,.04,-.60,.46,-.15,.03,.10,-.29,.03)
 facet('#fff4d454',-.36,-.36,.04,-.60,.30,-.31,-.02,-.29)
}
function sceneryContactFrame(realm,variant=0){
 const key=realm*4+variant
 if(sceneryContacts.has(key))return sceneryContacts.get(key)
 const tile=document.createElement('canvas');tile.width=128;tile.height=64
 const g=tile.getContext('2d'),p=geology[realm]
 softSpot(g,64,32,58,28,p[0]+'63')
 // Fine pieces of soil, roots and chipped stone form broken edges rather
 // than a uniform colored disk around the atlas cutout.
 for(let j=0;j<44;j++){
  const a=sceneryNoise(realm,variant,j*4)*Math.PI*2,t=sceneryNoise(variant,realm,j*4+1)
  // Replace six existing flecks, rather than increase global vegetation
  // density. Place the pebbles near the visible outer fringe of the root.
  const pebble=j%8===0,r=pebble?.64+.25*t:.24+.76*t
  const x=64+Math.cos(a)*r*53,y=32+Math.sin(a)*r*25
  const u=sceneryNoise(realm,variant,j*4+2),v=sceneryNoise(variant,realm,j*4+3)
  if(pebble){sceneryPebble(g,x,y,4+u*4,2+v*3,p);continue}
  const w=1.3+u*4,h=.8+v*1.7
  const tone=j%5===0?p[4]:j%3===0?p[2]:j%2?p[3]:p[1]
  g.fillStyle=tone+(j%5===0||j%3===0?'88':'9c')
  g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w*.38,y-h);g.lineTo(x+w,y+.2);g.lineTo(x-w*.15,y+h);g.closePath();g.fill()
 }
 sceneryContacts.set(key,tile)
 return tile
}
function sceneryRootContact(g,x,y,w,h,realm,record=false){
 const variant=Math.floor(sceneryNoise(x,y,7)*4),tile=sceneryContactFrame(realm,variant)
 g.drawImage(tile,x-w/2,y-h/2,w,h)
 sceneryFringe(g,x,y,w*.5,realm,record)
}
// Two small clumps of existing biome-colored blades beside the root. No rand()
// calls, no geometry/state mutation. Both the baked rest pose and animated
// blades use the same world positions and palette.
function sceneryFringe(g,x,y,r,realm,record=false){
 if(![0,3,5].includes(realm))return
 const p=geology[realm]
 for(const side of [-1,1]){
  const u=x+side*r*(.58+.26*sceneryNoise(x,y,side+5)),v=y+r*(.11+.17*sceneryNoise(y,x,side+9))
  const size=Math.max(1.65,Math.min(2.9,r*.24)),spot={x:u,y:v}
  if(u<6||u>634||v<8||v>324||subduedBiomeAt(u,v)!==realm||onRoadAt(u,v)||roadCost[indexAt(spot)]<1||
    Math.abs(v-waterY(u))<12+lakeWidth(u)+size||
    typeof tributaryNear==='function'&&tributaryNear(spot,size+2)||
    typeof guardianClearance==='function'&&guardianClearance(spot,size+2))continue
  const tuft=record?rememberWindGrass(u,v,size,p):null
  if(tuft)tuft.narrow=true
  for(let j=0;j<5;j++){
   const dx=sceneryNoise(u,v,j*2)*1.8-.9,tip=-.32-.78*sceneryNoise(v,u,j*2+1),lit=j%3===0
   if(tuft&&(j===0||j===2||j===4))tuft.blades.push([dx,tip,lit])
   g.fillStyle=p[lit?4:3]+(lit?'c0':'ae')
   g.beginPath();g.moveTo(u-.075*size,v)
   g.quadraticCurveTo(u+(dx*.37-.035)*size,v+tip*size*.58,u+dx*size,v+tip*size)
   g.quadraticCurveTo(u+(dx*.42+.045)*size,v+tip*size*.57,u+.075*size,v+.065*size)
   g.closePath();g.fill()
  }
 }
}
// Soft cast shadow from the canopy and smaller contact shadow under the trunk.
function treeGroundShadow(g,p,record=false){
 const {x,y,w}=p,base=y+w*.29
 sceneryRootContact(g,x,y+w*.32,w*1.10,w*.44,p.biome,record)
 if(typeof paintProceduralDecal==='function')paintProceduralDecal(g,p)
 // The atlas' opaque roots end above its transparent lower border.
 // Put the tight shadow directly beneath that material, not under the
 // padded sprite rectangle (which looks as if the tree is floating).
 g.save();const opacity=g.globalAlpha
 if(quality.value==='High'){
  g.globalAlpha=opacity*.42
  contactShadow(g,x+w*.21,base,w*.58,w*.19)
 }
 g.globalAlpha=opacity*.36;contactShadow(g,x+w*.12,base-w*.01,w*.60,w*.15)
 g.globalAlpha=opacity*.69;contactShadow(g,x+w*.015,base-w*.025,w*.40,w*.085)
 g.globalAlpha=opacity
 if(typeof treeFrame==='function'){const tree=treeFrame(p);if(tree)groundedContact(g,tree,x,base-w*.035,w*.54,w*.105,.77)}
 g.restore()
}
// Local gust phase only. Species-specific canopy frames consume the same
// clock without moving the trunk or roots, including at Low / reduced motion.
function treeSway(x,y,moving){
 const now=typeof terrainAmbientTime==='function'?terrainAmbientTime():time, motion=typeof terrainMotion==='function'?terrainMotion():pilotMotion()
 return moving&&quality.value!=='Low'&&motion?.027*Math.sin(x*.085+now*1.35+(quality.value==='High'?.48*Math.sin(now*.65+x*.012):0))+.011*Math.cos(now*.7+y):0
}
function rock(g,x,y,r,p){
 const h=r*(.53+rand()*.63)
 softSpot(g,x+r*.23,y,r*1.52,h*.59,'#201712da')
 g.save();g.translate(x,y);g.scale(r,h)
 const top=-.85-rand()*.3
 function face(k,...v){
 g.fillStyle=k;g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fill()
 }
 face(p[1],-1,0,-.8,-.72,-.3,top,.49,top+.15,1,-.28,.87,.07,.2,.26,-.66,.19)
 face(p[2],-1,0,-.8,-.72,-.3,top,.49,top+.15,.18,-.49,-.65,-.27)
 face('#ffffff55',-.8,-.72,-.3,top,.49,top+.15,-.28,top+.18)
 face('#ffffff2c',-.65,-.27,.18,-.49,.2,.26,-.66,.19)
 face('#150e163f',.2,.26,.49,top+.15,1,-.28,.87,.07)
 // The small native facets remain legible at map scale; on larger stones add
 // broken mineral seams and a lit ridge, using no extra random samples.
 if(r>2.6){
  g.strokeStyle=p[1]+'74';g.lineWidth=.055;g.lineCap='round'
  g.beginPath();g.moveTo(-.55,-.33);g.lineTo(-.29,-.44);g.lineTo(-.04,-.35);g.lineTo(.12,-.14);g.stroke()
  g.beginPath();g.moveTo(.39,-.63);g.lineTo(.27,-.47);g.lineTo(.53,-.35);g.stroke()
  g.strokeStyle=p[4]+'88';g.lineWidth=.048
  g.beginPath();g.moveTo(-.72,-.61);g.lineTo(-.32,top+.07);g.lineTo(.01,top+.13);g.stroke()
 }
 g.restore()
}
// A bounded selection of EXISTING painted grass clumps. The static grass is
// retained at every quality; only a few of its original blades bend in wind.
const windTufts=[]
function rememberWindGrass(x,y,r,p){
 const realm=p===geology[0]?0:p===geology[3]?3:p===geology[5]?5:-1
 if(realm<0||windTufts.length>=72||r<1.6||x<6||x>634||y<8||y>324)return null
 if(onRoadAt(x,y)||roadCost[indexAt({x,y})]<1||Math.abs(y-waterY(x))<12+lakeWidth(x)+r)return null
 const hash=(Math.imul(Math.round(x*13)+37,374761393)^Math.imul(Math.round(y*17)+53,668265263))>>>0
 if(hash%3!==0||windTufts.some(t=>Math.abs(t.x-x)<5&&Math.abs(t.y-y)<5))return null
 const tuft={x,y,r,realm,blades:[]};windTufts.push(tuft);return tuft
}
function rushes(g,x,y,r,p,record=false){
 const tuft=record?rememberWindGrass(x,y,r,p):null
 g.save();g.translate(x,y);g.scale(r,r)
 const fine=quality.value==='High'&&r>1
 if(fine){
  g.fillStyle=p[1]+'69';g.beginPath();g.moveTo(-.63,0);g.quadraticCurveTo(.16,-.15,.94,.08);g.quadraticCurveTo(-.12,.24,-.63,0);g.fill()
 }
 for(let j=0;j<8;j++){
 const dx=rand()*2-1,tip=-rand()*.92-.16
 if(tuft&&(j===1||j===4||j===6))tuft.blades.push([dx,tip,j%3===0])
 if(fine){
  const root=(j-3.5)*.103,bend=dx*.55+root*.45+.13*Math.sin(x+j),t=tip*(.82+.2*Math.sin(y+j))
  g.fillStyle=j%3?p[3]:p[4]
  g.beginPath();g.moveTo(root-.09,.03);g.quadraticCurveTo(bend-.11,t*.72,dx,t);g.quadraticCurveTo(bend+.08,t*.58,root+.085,.02);g.fill()
  g.fillStyle=j%2?p[2]+'96':p[1]+'a4'
  g.beginPath();g.moveTo(root,0);g.quadraticCurveTo(bend,t*.68,dx,t);g.quadraticCurveTo(bend+.055,t*.67,root+.026,0);g.fill()
  continue
 }
 g.fillStyle=j%3?p[3]:p[4]
 g.beginPath();g.moveTo(-.22,0);g.quadraticCurveTo(dx*.4-.12,tip*.5,dx,tip);g.quadraticCurveTo(dx*.65+.12,tip*.52,.18,.1);g.closePath();g.fill()
 if(j%3===0){g.fillStyle=p[2]+'70';g.beginPath();g.moveTo(-.06,.02);g.quadraticCurveTo(dx*.51,tip*.61,dx,tip);g.quadraticCurveTo(dx*.35,tip*.51,.04,.06);g.closePath();g.fill()}
 }
 g.restore()
}
function grassBreeze(){
 if(quality.value==='Low'||!(typeof terrainMotion==='function'?terrainMotion():pilotMotion())||fadingGround||!windTufts.length)return
 const now=typeof terrainAmbientTime==='function'?terrainAmbientTime():time,limit=quality.value==='Medium'?18:touchPlots.matches?26:40,right=view.x+640/view.z,bottom=view.y+332/view.z
 const visible=[]
 for(const t of windTufts){
  if(t.x+4<view.x||t.x-4>right||t.y+2<view.y||t.y-5>bottom)continue
  const wind=.32*Math.sin(now*1.65+t.x*.045+t.y*.018)+.12*Math.sin(now*2.9+t.y*.07)
  visible.push([t,wind]);if(visible.length>=limit)break
 }
 if(!visible.length)return
 c.save()
 // Batch by biome and highlight so a frame needs at most six fills, rather
 // than creating temporary canvases or gradients for each blade.
 for(const realm of [0,3,5])for(const highlight of [false,true]){
  c.fillStyle=geology[realm][highlight?4:3];c.globalAlpha=highlight?.8:.67;c.beginPath()
  for(const [t,wind] of visible){
   if(t.realm!==realm)continue
   for(const [dx,dy,lit] of t.blades){
    if(lit!==highlight)continue
    const r=t.r,x=t.x,y=t.y,bend=wind*r*dy*dy,tipX=x+dx*r+bend,tipY=y+dy*r+Math.abs(wind)*.13*r
    // Fixed roots and a bending upper half instead of translating grass.
    const narrow=t.narrow
    c.moveTo(x-(narrow?.075:.22)*r,y)
    c.quadraticCurveTo(x+(dx*.37-(narrow?.035:.05))*r+bend*.18,y+dy*r*.58,tipX,tipY)
    c.quadraticCurveTo(x+(dx*.42+(narrow?.045:.11))*r+bend*.28,y+dy*r*.57,x+(narrow?.075:.18)*r,y+(narrow?.065:.1)*r)
    c.closePath()
   }
  }
  c.fill()
 }
 c.restore()
}
function scatterStone(g,trees,detail,obstacles){
 const placed=[]
 for(let j=0;j<(region.ridge?390:225);j++){
 const x=rand()*640,y=rand()*332,v={x,y},p=geology[subduedBiomeAt(x,y)],r=1.5+rand()**3*6
 if(typeof guardianClearance==="function"&&guardianClearance(v,r+4))continue
 if(trees.some(t=>Math.abs(t.x-x)<26&&dist(t,v)<t.w*.4+r*1.35))continue
 if(Math.abs(y-waterY(x))<12+r+lakeWidth(x)||lots.some(q=>dist(q,v)<17+r)||nodes.some(n=>dist(n,v)<39)||lanes.some(l=>l.some(q=>dist(v,q)<r*1.75+15))||placed.some(q=>dist(q,v)<18))continue
 if(r>4&&subduedBiomeAt(x+r,y)!==subduedBiomeAt(x-r,y))continue
 placed.push(v)
 if(obstacles)obstacles.push({x,y,r:r*2.2})
 softSpot(g,x,y,r*2,r,p[0]+'bd')
 sceneryRootContact(g,x,y+r*.32,r*3.1,r*1.45,subduedBiomeAt(x,y),!detail)
 if(r>3.1&&crags.naturalWidth){
 const realm=subduedBiomeAt(x,y)
 if(!detail&&typeof registerProceduralLava==='function')registerProceduralLava(x,y,r,realm)
 if(pilot()){
  if(!detail)foreground.push({x,y,w:r*3.25,realm,foot:y+r*.36})
 }else{
 if(r>5.6){basalt(g,x-4,y-2,r*2.35,realm);basalt(g,x+6,y-2,r*2.8,realm)}
 basalt(g,x,y,r*3.25,realm)
 }
 }
 else{rock(g,x,y,r,p);rock(g,x-r*.92,y+r*.14,r*.5,p)}
 rushes(g,x+r*.5,y+r*.22,r*.57,p,!detail)
 for(let k=0;k<6;k++)rock(g,x+(rand()-.5)*r*3,y+rand()*r*.62,.4+rand()*.8,p)
 }
}
const aprons=new Map()
// Irregular, softened chips are static paint, sampled at the same positions
// as the old rectangles. Phase changes the edge without advancing rand().
function groundFleck(g,x,y,w,h,phase=0){
 const n=.14*Math.sin(phase*7.3+x*1.7+y),a=x+w,b=y+h
 g.beginPath();g.moveTo(x+w*.17,y+h*.24)
 g.quadraticCurveTo(x+w*(.42+n),y-h*.12,a-w*.13,y+h*.18)
 g.quadraticCurveTo(a+w*.08,y+h*.53,a-w*.2,b-h*.12)
 g.quadraticCurveTo(x+w*.43,b+h*.09,x+w*.06,b-h*.21)
 g.quadraticCurveTo(x-w*.06,y+h*.55,x+w*.17,y+h*.24);g.closePath();g.fill()
}
function courtyard(g,a){
 const {x,y,castle,tower}=a,w=castle?26:tower?15:19,p=geology[visualBiomeOf(a)]
 g.save();g.translate(x,y);g.lineCap='round'
 // Carry the road surface through the gate, with a softer edge on the verge.
 const trails=[]
 const gateY=castle?5:tower?3:3.5
 const realm=visualBiomeOf(a),snow=realm===1||realm===7
 const dust=roadMetals[realm]
 const onPath=(dx,dy)=>trails.some(q=>(q.x-dx)**2+(q.y-dy)**2<q.r*q.r)
 // Broken contours in the local soil, underneath roads and threshold stones.
 const saved=seed
 seed=13+Math.floor(x*19+y*103)
 softSpot(g,0,0,w*1.12,w*.48,p[0]+'94')
 for(let j=0;j<68;j++){
  const t=j*2.4,r=.64+rand()*.42
  const dx=Math.cos(t)*w*r,dy=Math.sin(t)*w*r*.47
  if(!onRoadAt(x+dx,y+dy))softSpot(g,dx,dy,2+rand()*4,1+rand()*2,p[j%4?0:3]+'36')
 }
 seed=saved
 function pathTo(dx,dy,side){
  // A road arriving from behind turns around the flank before reaching the door.
  const flank=dy<gateY+3
  const sign=dx<0?-1:1
  const ax=flank?sign*w*.8:dx*.12,ay=gateY+(flank?11:6)
  const bx=flank?sign*Math.max(w+6,Math.abs(dx)):dx*.78,by=flank?gateY+4:dy*.86
  for(let j=0;j<=26;j++){
   const t=j/26,u=1-t
   const xx=3*u*u*t*ax+3*u*t*t*bx+t*t*t*dx
   const yy=u*u*u*gateY+3*u*u*t*ay+3*u*t*t*by+t*t*t*dy
   const r=side?2.45:3.9+1.6*t
   trails.push({x:xx,y:yy,r:r+.8})
   if(!j){g.beginPath();g.moveTo(xx,yy)}
   else g.lineTo(xx,yy)
   if(j===26){
    // The existing curved driveway/footpath gets a soft worn shoulder,
    // then a smaller mineral-rich walking surface. Never change its survey.
    g.strokeStyle=p[0]+'32';g.lineWidth=r*2.28;g.stroke()
    g.strokeStyle=dust+(side?'38':'53');g.lineWidth=r*1.94;g.stroke()
    g.strokeStyle=dust+(side?'45':'63');g.lineWidth=r*1.31;g.stroke()
    g.strokeStyle=p[2]+'12';g.lineWidth=r*.55;g.stroke()
   }
  }
 }
 for(const l of lanes){
 const rev=l.at(-1)===a
 if(!rev&&l[0]!==a)continue
 const line=rev?l.slice().reverse():l
 if(l.start!=null){
  for(const q of line){
   trails.push({x:q.x-x,y:q.y-y,r:5})
   if(q.junction!=null)break
  }
  break
 }
 const q=line.find(q=>dist(a,q)>w+9)||line.at(-1)
 pathTo(q.x-x,q.y-y,false)
 }
 if(a.o)for(const lot of lots)if(lot.a===a){
 const dx=lot.x-x,dy=lot.y-y
 if(Math.sign(y-waterY(x))===Math.sign(lot.y-waterY(lot.x)))pathTo(dx,dy,true)
 softSpot(g,dx,dy,18,11,p[0]+'9f')
 softSpot(g,dx,dy,14,7,p[1]+'43')
 }
 softSpot(g,0,gateY,w*.65,5,dust+'93')
 for(const q of trails){
 for(let j=0;j<11;j++){
 const xx=q.x+(rand()-.5)*q.r*2,yy=q.y+(rand()-.5)*q.r*1.55
 g.fillStyle=[p[1]+'35',p[2]+'58',p[2]+'45',p[0]+'55'][j%4]
 groundFleck(g,xx,yy,.5+rand()*1.45,.3+rand()*.45,j)
 }
 }
 // Irregular courses extend beyond the wall, with broken flags merging into the road.
 function slab(r){g.beginPath();g.moveTo(-r,-.56);g.lineTo(-r+.5,-.88);g.lineTo(r-.26,-.78);g.lineTo(r,.42);g.lineTo(r*.62,.84);g.lineTo(-r,.7);g.closePath()}
 for(let row=0;row<8;row++){
 const step=castle?4.4:3.6
 for(let col=-9;col<=9;col++){
 const xx=(col+row%2*.5)*step,yy=row*1.65+1-xx*xx*.009
 const edge=Math.hypot(xx/(w+5),row/8)
 if(edge>.84+rand()*.32)continue
 g.save();g.translate(xx,yy);g.rotate(-.015*xx+.12*(rand()-.5))
 const r=step*(.39+rand()*.1)
 g.globalAlpha=Math.min(.88,Math.max(.04,(1-edge)*1.45+.16))
 slab(r)
 g.fillStyle=p[1];g.fill();g.translate(0,-.32)
 slab(r)
 g.fillStyle=rand()<.72?p[2]:'#ceb593';g.fill()
 g.fillStyle='#ffedbc65';groundFleck(g,-r+.54,-.74,r*1.26,.24,row)
 g.restore()
 }
 }
 g.globalAlpha=1
 softSpot(g,1,1,w*1.07,w*.25,p[1]+'85')
 // Contact darkening at the wall line, with a continuous route out of the doorway.
 for(let j=-12;j<=12;j++){
 const t=j/12
 if(Math.abs(t)>.17)softSpot(g,w*.87*t,gateY-1-w*.18*t*t,w*.21,w*.079,p[1]+'ac')
 }
 const front=document.createElement('canvas');front.width=270;front.height=150
 const h=front.getContext('2d');h.scale(3,3);h.translate(45,28)
 aprons.set(a,front)
 // The gate stays open. Small banks and local foliage overlap the outer courses.
 const oldSeed=seed
 const local=subduedBiomeAt(x,y)
 // Match the outer foot to the actual soil rather than the controlling
 // faction, and leave the gate and existing road approaches unobstructed.
 for(const side of [-1,1]){
  const dx=side*w*.82,dy=gateY-1
  const localX=x+dx,localY=y+dy
  if([-5,0,5].every(u=>!onPath(dx+u,dy)&&!onRoadAt(localX+u,localY)&&subduedBiomeAt(localX+u,localY)===local)&&!lots.some(q=>dist(q,{x:localX,y:localY})<13))
   h.drawImage(sceneryContactFrame(local,Math.floor(sceneryNoise(x,y,side+3)*4)),dx-6,dy-2.5,12,5)
 }
 seed=41+Math.floor(113*x+53*y)
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const t=.4+.13*i,dx=side*w*t,dy=gateY-w*.16*t*t+rand()*.9
   softSpot(h,dx,dy,5,2.1,p[0]+'9c')
   if(i%2===0)rock(h,dx,dy,1.4+rand()*1.25,p)
   else{
    softSpot(h,dx,dy-1,3.8,2.6,p[3]+'bd')
    for(let k=-1;k<=1;k++)rushes(h,dx+k*1.2,dy+.3,2+rand()*2.2,p)
   }
  }
 }
 seed=oldSeed
 for(let j=0;j<90;j++){
 const t=Math.sin(j*2.39)*.93
 if(Math.abs(t)<.21)continue
 const fx=w*t,fy=w*(.24-.29*t*t)+Math.sin(17*j)*1.25
 if(j%13===0)rock(h,fx,fy,1.35,p)
 h.fillStyle=p[j%3]+'a8'
 h.beginPath();h.ellipse(fx,fy,.32+(j%5)*.24,.23+(j%4)*.11,t*.21,0,7);h.fill()
 if(j%11===0&&!onPath(fx,fy))rushes(h,fx,fy,1.8,p)
 }
 for(let sign of [-1,1]){
 const xx=(w+6)*sign
 for(let j=0;j<16;j++){
 const dx=xx+rand()*9-4,dy=rand()*17-9
 if(onPath(dx,dy))continue
 if(j%3)rushes(g,dx,dy,1+rand()*3,p)
 else rock(g,dx,dy,.7+rand()*2.2,p)
 }
 if(!tower&&!castle&&![0,1,2,3].some(j=>onPath(xx*(1-.097*j),j*2.33))){
 // The same two rails and four posts, with a contact shadow and timber
 // faces; frosty realms receive a restrained cap of snow.
 g.strokeStyle='#2e27236b';g.lineWidth=1.7;g.beginPath();g.moveTo(xx,3);g.lineTo(xx*.71,10);g.stroke()
 for(let rail of [0,2]){
 g.strokeStyle=snow?'#72675b':'#65462a';g.lineWidth=1.25
 g.beginPath();g.moveTo(xx,1-rail);g.lineTo(xx*.71,8-rail);g.stroke()
 g.strokeStyle=snow?'#d8e2e6a5':'#d2ab798f';g.lineWidth=.38
 g.beginPath();g.moveTo(xx,0.5-rail);g.lineTo(xx*.71,7.5-rail);g.stroke()
 }
 for(let j=0;j<4;j++){
 const px=xx*(1-.097*j),py=j*2.33
 g.fillStyle='#342c266a';g.beginPath();g.ellipse(px+.7,py+2,1.6,.66,0,0,Math.PI*2);g.fill()
 g.fillStyle=snow?'#63584c':'#583b29';g.beginPath();g.moveTo(px-.32,py-3.7);g.lineTo(px+.55,py-4.35);g.lineTo(px+1.35,py-3.65);g.lineTo(px+1.25,py+1.65);g.lineTo(px-.25,py+2);g.closePath();g.fill()
 g.fillStyle=snow?'#e0eaf0b8':'#e3bc80c9';g.beginPath();g.moveTo(px-.32,py-3.7);g.lineTo(px+.55,py-4.35);g.lineTo(px+1.35,py-3.65);g.lineTo(px+.55,py-3.3);g.closePath();g.fill()
 }
 }
 for(let j=0;j<19;j++){
 const dx=sign*w*(.26+rand()*.74),dy=6-3*(dx/w)**2+rand()*2
 if(onPath(dx,dy))continue
 if(j%3===0)rock(h,dx,dy,.4+rand()*1.4,p)
 else rushes(h,dx,dy,.65+rand()*2.5,p)
 }
 }
 g.restore()
}
function settlementLights(a,w){
 if(a.ruin||a.rebuilding||quality.value==='Low'||!lightVisible(a.x,a.y,w*1.15))return
 const moving=pilotMotion(),t=(moving?(typeof ambientClock==='function'?ambientClock():time):0)+a.x
 if(a.tower){
 const y=a.y-w*.78,tone=tones[architecture(a)]
 c.save();c.globalAlpha=.72+.12*Math.sin(t*2);c.globalCompositeOperation='screen'
 bloomSpot(c,a.x,y,10.5,10.5,tone)
 c.globalCompositeOperation='source-over';c.globalAlpha=.86
 c.fillStyle=tone;c.beginPath();c.arc(a.x,y,1.15,0,Math.PI*2);c.fill()
 for(let j=0;j<4;j++){
 const s=(t*.36+j*.25)%1
 c.fillStyle='#fff9cc';c.fillRect(a.x+Math.sin(j*4+t)*3,y-s*8,.72,.72)
 }
 c.restore()
 }else if(!a.castle){
 c.save()
 for(let j=0;j<7;j++){
 const s=(t*.25+j/7)%1
 c.globalAlpha=.26*(1-s);c.fillStyle='#eae0ca'
 c.beginPath();c.arc(a.x+4+s*s*9+Math.sin(7*s+t)*s*2,a.y-w*.67-14*s,.8+s*2.1,0,7);c.fill()
 }
 c.restore()
 }
}
// Precompose the graded foot of each atlas frame at maximum zoom.
const keepFrames=new Map()
const highSites=['townships','spires','citadels'].map(name=>{
 const img=new Image()
 img.fetchPriority="low"
 img.onload=()=>{dirty=true;if(typeof loop==="function")loop.still=false}
 img.src='assets/models/buildings/'+name+'.webp'
 return img
})
const royalKeeps=new Image()
royalKeeps.onload=()=>{dirty=true;if(typeof loop==="function")loop.still=false}
royalKeeps.src='assets/models/buildings/citadels-detail.webp'
// Two restrained silhouette passes, baked only with a new architecture
// frame. Neither alters the source interior or the projected shadow. The
// warm upper/side rim also separates a dark keep from a dark biome; both
// fade before the footprint so the building remains part of its terrain.
function settlementContour(g,stamp){
 const size=stamp.width,h=stamp.height,edge=document.createElement('canvas')
 edge.width=size;edge.height=h
 const ink=edge.getContext('2d')
 function layer(taps,colour){
  ink.globalCompositeOperation='source-over';ink.clearRect(0,0,size,h)
  for(const [x,y] of taps)ink.drawImage(stamp,x,y)
  ink.globalCompositeOperation='source-in';ink.fillStyle=colour;ink.fillRect(0,0,size,h)
  ink.globalCompositeOperation='destination-in'
  const fade=ink.createLinearGradient(0,h*.72,0,h*.95)
  fade.addColorStop(0,'black');fade.addColorStop(1,'transparent')
  ink.fillStyle=fade;ink.fillRect(0,0,size,h)
  g.drawImage(edge,0,0)
 }
 g.save();g.globalCompositeOperation='destination-over'
 layer([[-2,-2.5],[0,-3],[2,-2.5],[-2.2,0],[2.2,0]],'#ead9b25c')
 layer([[-4.5,0],[4.5,0],[0,-4.5],[0,2.4],[-3.2,-3.2],[3.2,-3.2],[-3.2,1.8],[3.2,1.8]],'#24202986')
 g.restore()
}
// Compact buildings need slightly clearer source masonry and roof materials
// at overview scale. Large keeps retain their existing tonal grade.
function settlementTextureGrade(castle){return castle?'saturate(.89) contrast(.96)':'saturate(.97) contrast(1.08)'}
function keepFrame(sheet,nation,castle,tower,tier=1,design=tier===2?level%2:-1,material=-1){
 const unique=castle&&design>=0&&royalKeeps.naturalWidth
 const kind=castle?2:tower?1:0
 const upgraded=tier===3&&highSites[kind].naturalWidth>0
 const key=(unique?48+nation*2+design:nation*3+kind+(upgraded?24:0))+':'+(castle?tier+':'+material:'')+(castle&&typeof proceduralHigh==='function'&&proceduralHigh()?':procedural':'')
 const cache=castle?castleFrameCache:keepFrames
 if(cache.has(key)){
  const frame=cache.get(key);if(castle){cache.delete(key);cache.set(key,frame)}return frame
 }
 const col=nation%4,row=nation>>2
 const sy=castle?[0,423][row]:[0,298,633,914][row*2+Number(!!tower)]
 const sh=castle?[420,446][row]:[297,332,276,331][row*2+Number(!!tower)]
 const sw=sheet.width/4,stamp=document.createElement('canvas')
 stamp.width=stamp.height=480
 const g=stamp.getContext('2d')
 g.filter=settlementTextureGrade(castle)
 if(unique){
 const i=nation*2+design,r=i>>2,ys=[0,305,616,926,1254],w=royalKeeps.width/4
 g.drawImage(royalKeeps,i%4*w,ys[r],w,ys[r+1]-ys[r],28,28,424,424)
 }else if(upgraded){
 const img=highSites[kind],cw=img.width/4,ch=img.height/2
 g.drawImage(img,col*cw+3,row*ch+2,cw-6,ch-5,28,28,424,424)
 if(kind===0){
 g.filter="none"
 // Suppress translucent matte around the village without reading pixels on file://.
 g.globalCompositeOperation='destination-in'
 for(let i=0;i<5;i++)g.drawImage(stamp,0,0)
 g.globalCompositeOperation='source-over'
 for(let i=0;i<3;i++)g.drawImage(stamp,0,0)
 }
 }else g.drawImage(sheet,col*sw+3,sy,sw-6,sh,28,28,424,424)
 g.filter='none'
 if(castle&&material>=0)castleMaterialDetail(g,nation,material)
 g.shadowColor='transparent'
 const wash=g.createLinearGradient(0,346,0,452)
 wash.addColorStop(0,'#0000');wash.addColorStop(.63,geology[nation][1]+'24');wash.addColorStop(.85,geology[nation][0]+'52');wash.addColorStop(1,geology[nation][0]+'a8')
 g.globalCompositeOperation='source-atop';g.fillStyle=wash;g.fillRect(0,346,480,108)
 const edge=g.createLinearGradient(0,391,0,450)
 edge.addColorStop(0,'#000');edge.addColorStop(1,'#0000')
 g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(0,0,480,480)
 // Project the actual roof profile onto the ground, cache it with the atlas frame.
 const shade=document.createElement('canvas')
 shade.width=660;shade.height=240
 const ctx=shade.getContext('2d')
 ctx.setTransform(1,0,-.39,.31,182,-8)
 ctx.drawImage(stamp,0,0)
 ctx.resetTransform();ctx.globalCompositeOperation='source-in'
 ctx.fillStyle='#2e1e1ace';ctx.fillRect(0,0,660,240)
 const shadow=document.createElement('canvas')
 shadow.width=660;shadow.height=240
 const blur=shadow.getContext('2d')
 bakedSoftShadow(blur,shade)
 stamp.shadow=shadow
 // Match local ambient light and settle the last courses of masonry into the soil.
 g.globalCompositeOperation='source-atop'
 if(castle&&typeof proceduralHigh==='function'&&proceduralHigh()){
  const glaze=g.createLinearGradient(90,34,162,438)
  glaze.addColorStop(0,'#ffe4aa37');glaze.addColorStop(.43,'#ffdc9d00')
  glaze.addColorStop(.78,'#29193312');glaze.addColorStop(1,'#180d22a8')
  g.fillStyle=glaze;g.fillRect(0,0,480,480)
 }
 g.fillStyle=geology[nation][1]+'1c';g.fillRect(0,0,480,480)
 settlementContour(g,stamp)
 cache.set(key,stamp)
 if(castle&&cache.size>16)cache.delete(cache.keys().next().value)
 return stamp
}
// Original stronghold atlas designs appear in different missions, independently
// of randomness and ownership. Tier II always advances to a distinct picture.
const castleFrameCache=new Map()
function castleVariant(mission,realm,index,tier=1,mode='Story'){
 const variant=mode==='Story'&&mission>=2?((mission+realm*2+index)%3+3)%3:0
 const design=tier>=3?-1:tier===2?(variant===1?1:variant===2?0:(mission+index)%2):variant-1
 return {design,material:(mission+realm+index+2*tier)%3}
}
function castleMaterialDetail(g,nation,style){
 // Read only the original sprite once per bounded cached variant. Fine wear
 // follows low-saturation stone; roofs, magical crystals, banners, silhouettes
 // and transparent edges are preserved. file:// restrictions fall back to the
 // original detailed atlas without interrupting the game.
 try{
  const image=g.getImageData(28,28,424,424),data=image.data
  const stone=typeof proceduralRelief==='function'?proceduralRelief('stone_wall'):()=>0,brick=typeof proceduralRelief==='function'&&[2,6].includes(nation)?proceduralRelief('brick'):stone
  const relief=typeof proceduralHigh==='function'&&proceduralHigh()
  const hash=(xx,yy)=>{let v=Math.imul(xx+29,374761393)^Math.imul(yy+37+style*19+nation*11,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295-.5}
  for(let y=1;y<423;y++)for(let x=1;x<423;x++){
   const k=(y*424+x)*4
   if(data[k+3]<248||data[k-1]<248||data[k+7]<248||y>377)continue
   const r=data[k],b=data[k+2],h=data[k+1],high=Math.max(r,h,b),low=Math.min(r,h,b),sat=(high-low)/Math.max(1,high),lum=.299*r+.587*h+.114*b
   if(sat>.48||lum<42||lum>222)continue
   const mask=(1-sat/.48)*Math.min(1,(lum-42)/35,(222-lum)/35)
   const grit=hash(x,y)*8+hash(Math.floor(x/4),Math.floor(y/3))*5
   const course=(Math.floor(y/11)%2?5:0)-2
   // Stagger joints only on neutral masonry. Cap highlights below the roof.
   const joint=relief&&y>178?((x+course*2)%19===0||y%11===0?-18:y%11===1?12:0):0
   const wear=(joint+grit+course*hash(Math.floor(x/9),Math.floor(y/11))*2+brick(x*.66,y*.66)*10)*mask
   const patina=(style-1)*mask*3
   data[k]=r+wear+patina;data[k+1]=h+wear;data[k+2]=b+wear-patina
  }
  g.putImageData(image,28,28)
 }catch{}
}
function settlementFrame(sheet,nation,a,index=nodes.indexOf(a)){
 if(!a.castle)return keepFrame(sheet,nation,a.castle,a.tower,a.tier)
 const v=castleVariant(level,nation,Math.max(0,index),a.tier,session)
 return keepFrame(sheet,nation,true,false,a.tier,v.design,quality.value==='Low'?-1:v.material)
}
const crags=new Image()
crags.onload=()=>ground=null
crags.src='assets/models/scenery/rocks.webp'
function basaltFlipped(x,y){return Math.sin(x*11+y)<0}
function basaltFrame(realm){
 const sx=crags.width/4,sy=crags.height/2
 if(!sx||!sy)return null
 const bright=[1,7].includes(realm)?'#dcf4ff24':'#ffe6b224'
 const groundColour=geology[realm][realm===0||realm===5?3:0]
 return sceneryFrame(crags,realm,sx*(realm%4)+2,sy*(realm>>2)+1,sx-4,sy-2,bright,'#1918262b',groundColour,.76)
}
function basalt(g,x,y,w,realm){
 const stone=basaltFrame(realm)
 g.save();g.translate(x,y)
 const opacity=g.globalAlpha
 g.globalAlpha=opacity*.66;contactShadow(g,w*.10,-w*.01,w*.63,w*.17)
 g.globalAlpha=opacity*.87;contactShadow(g,0,-w*.026,w*.44,w*.12);g.globalAlpha=opacity
 if(basaltFlipped(x,y))g.scale(-1,1)
 if(stone){
  groundedContact(g,stone,0,w*.018,w*.57,w*.12,.75)
  g.drawImage(stone,-w*.5,-w*.64,w,w*.76)
 }
 g.restore()
}
// Small glints on rivers and sparks on parapets, animated in world space.
function battlefieldEffects(){
 if(quality.value==='Low')return
 c.save()
 for(const a of nodes){
 const age=time-a.hitAt
 if(!(age>=0&&age<.45)||a.ruin)continue
 const r=a.castle?21:13
 for(let j=0;j<10;j++){
 const t=(age*2+j*.31+time*1.6)%1
 const x=a.x+r*Math.sin(16*j+a.x),y=a.y-4-10*Math.sin(t*2.7)
 c.globalAlpha=.78*(1-t);c.fillStyle=j%3?'#ffc365':'#fff9ce'
 c.beginPath();c.ellipse(x+Math.cos(j)*t*9,y,.43+(.2*(1-t)),.66,Math.sin(j)*.42,0,Math.PI*2);c.fill()
 }
 }
 c.lineCap='round';c.lineWidth=.48
 const now=typeof ambientClock==='function'?ambientClock():time
 if(!pilot()&&region.flow&&pilotMotion())for(let j=0;j<24;j++){
 const x=(640+j*73+region.flow*now*5%640)%640
 if(crossings.some(v=>Math.abs(v.x-x)<14))continue
 const y=waterY(x)+Math.sin(j*72+now*.6)*3
 const t=Math.max(0,Math.sin(now*2.4+j*72))
 c.globalAlpha=t*.9;c.strokeStyle='#e2ffff';c.beginPath()
 c.moveTo(x-2*t,y);c.lineTo(x+2*t,y);c.moveTo(x,y-t);c.lineTo(x,y+t);c.stroke()
 }
 c.restore()
}
// Rare little background moments, not units or simulation state. Their cycles
// follow saved in-game time, and no render path consumes random numbers.
function wildlifePhase(now,start,period,duration){
 if(now<start)return -1
 const age=(now-start)%period
 return age<=duration?age/duration:-1
}
function fishSite(cycle){
 if(!region.flow)return null
 const base=(level*71+faction*37+cycle*117)%548
 for(let i=0;i<19;i++){
  const x=i===0&&region.pool?region.pool.x:44+(base+i*31+548)%548
  if(x<35||x>605||crossings.some(p=>Math.abs(p.x-x)<28))continue
  const y=waterY(x)
  if(y>14&&y<318)return {x,y}
 }
 return null
}
// Cached articulation from the original painted 256px cells. All sampled
// pixels come from sky-drake.webp; no recolouring or replacement artwork.
const skyDrake=new Image()
let skyShade,skyFlight
const drakeFrameCount=16
function drakePose(beat){
 const cycle=((beat%1)+1)%1,flap=Math.cos(cycle*2*Math.PI),lag=Math.sin(cycle*2*Math.PI)
 return {flap,lag,wingScale:.17+.83*Math.abs(flap),pitch:.035*lag,head:-.04*lag,tail:.045*Math.sin(cycle*2*Math.PI-.65),leg:.065*Math.sin(cycle*2*Math.PI+.4)}
}
function drakeSilhouette(g,cell,polygon,px,py,tx,ty,angle=0,sx=1,sy=1){
 g.save();g.translate(tx,ty);g.rotate(angle);g.scale(sx,sy);g.translate(-px,-py)
 g.beginPath();g.moveTo(polygon[0],polygon[1]);for(let k=2;k<polygon.length;k+=2)g.lineTo(polygon[k],polygon[k+1]);g.closePath();g.clip()
 g.drawImage(skyDrake,(cell%2)*256,(cell>>1)*256,256,256,0,0,256,256);g.restore()
}
function paintDrakePose(g,p){
 // The two wings use their original upstroke/underside textures, with
 // continuously folded membrane span around a shared shoulder. The body
 // parts overlap at joints so the tail and neck never detach at frame changes.
 const down=p.flap<0,cell=down?2:0,wing=p.wingScale
 g.save();g.translate(145,164);g.rotate(p.pitch);g.translate(-145,-164)
 if(down){
  drakeSilhouette(g,cell,[151,143,191,151,226,174,228,228,205,251,146,253,137,190],161,155,161,150,-.035*p.lag,1,wing)
  drakeSilhouette(g,cell,[47,165,113,160,143,133,164,147,178,180,158,242,99,255,42,247],153,165,151,153,.035*p.lag,1,wing)
 }else{
  drakeSilhouette(g,cell,[139,0,204,0,207,96,189,115,169,153,148,166,135,105],161,149,161,150,-.035*p.lag,1,wing)
  drakeSilhouette(g,cell,[31,0,145,0,171,56,169,102,157,150,141,169,125,155,104,144,36,116],149,154,151,153,.035*p.lag,1,wing)
 }
 // Tail, tucked feet, torso, and head use the same gliding source. Their
 // overlapping roots remain inside the central painted body at all poses.
 drakeSilhouette(g,2,[0,144,103,145,133,135,144,160,140,183,0,188],126,164,126,164,p.tail)
 drakeSilhouette(g,1,[108,163,168,162,183,180,170,201,109,203],144,174,144,174,p.leg)
 drakeSilhouette(g,1,[101,153,128,142,146,135,165,146,182,139,203,149,197,173,170,186,126,183,103,176],146,164,146,164)
 drakeSilhouette(g,2,[166,150,180,125,194,105,217,106,253,124,256,150,225,151,209,148,202,166,180,182,170,174],181,160,181,160,p.head)
 g.restore()
}
function bakeDrakeFlight(){
 const art=document.createElement('canvas'),shade=document.createElement('canvas')
 art.width=art.height=shade.width=shade.height=1024
 const g=art.getContext('2d')
 for(let f=0;f<drakeFrameCount;f++){
  g.save();g.translate((f%4)*256,(f>>2)*256);g.beginPath();g.rect(0,0,256,256);g.clip();paintDrakePose(g,drakePose(f/drakeFrameCount));g.restore()
 }
 const shadow=shade.getContext('2d');shadow.drawImage(art,0,0);shadow.globalCompositeOperation='source-in';shadow.fillStyle='#14202a';shadow.fillRect(0,0,1024,1024)
 skyFlight=art;skyShade=shade
 if(typeof loop==='function')loop.still=false
}
skyDrake.onload=bakeDrakeFlight
// Alternate species rather than scheduling a second wildlife loop.
function skyPass(){
 const clear=()=>{if(typeof clearDragonPaint==='function')clearDragonPaint()}
 const now=typeof ambientClock==='function'?ambientClock():time
 if(quality.value==='Low'||!pilotMotion()){clear();return}
 const start=23+level%7*3,period=67+faction%3*5
 const phase=wildlifePhase(now,start,period*2,13)
 if(phase<0){clear();return}
 if(!skyDrake.src){skyDrake.src='assets/models/scenery/sky-drake.webp';clear();return}
 if(!skyShade||!skyFlight){clear();return}
 const dir=(level+faction)%2?1:-1,x=320+dir*(704*phase-352)
 const y=72+16*Math.sin(phase*Math.PI)+2*Math.sin(now*2.4)
 if(x+26<view.x||x-26>view.x+640/view.z||y+56<view.y||y-24>view.y+332/view.z){clear();return}
 const beat=(phase*13*.94)%1,frame=Math.floor(beat*drakeFrameCount)%drakeFrameCount
 const sx=(frame%4)*256,sy=(frame>>2)*256
 c.save();c.translate(x,y);c.scale(dir,1)
 const lift=Math.sin(beat*2*Math.PI)
 c.globalAlpha=.33-.024*lift
 c.drawImage(skyShade,sx,sy,256,256,dir*8-20,18+lift*.65,40,25)
 c.restore()
 return {x,y,dir,sx,sy}
}
// Separate the ground shadow from the airborne body; both share the exact pose.
function skyBodyPass(pose){
 if(!pose)return
 const {x,y,dir,sx,sy}=pose
 c.save();c.translate(x,y);c.scale(dir,1)
 c.globalAlpha=.97
 c.drawImage(skyFlight,sx,sy,256,256,-23,-29,46,46)
 // Optional achievements hook receives the exact actually painted crop.
 if(typeof rememberDragonPaint==='function')rememberDragonPaint(skyFlight,sx,sy,256,256,x,y,-23,-29,46,46,dir)
 c.restore()
}
function wildlifeArt(){
 const now=typeof ambientClock==='function'?ambientClock():time
 if(quality.value==='Low'||!pilotMotion())return
 const visible=(x,y,r)=>x+r>=view.x&&x-r<=view.x+640/view.z&&y+r>=view.y&&y-r<=view.y+332/view.z
 c.save()
 // A fish appears at most once in forty-odd seconds, in the water only.
 // Ripple and droplets stay on the water even while the fish arcs over it.
 const wait=14+level%4*4,period=41+faction%3*3,fish=wildlifePhase(now,wait,period,1.4)
 if(fish>=0&&region.flow){
  const p=fishSite(Math.floor((now-wait)/period)),dir=Math.sign(region.flow)
  if(p&&visible(p.x,p.y,25)){
   const start=p.x-dir*6,end=p.x+dir*9,x=start+(end-start)*fish,y=waterY(x)-8.8*Math.sin(fish*Math.PI)
   const splash=(at,phase)=>{
    if(phase<0||phase>1)return
    c.globalAlpha=.72*(1-phase);c.strokeStyle='#c1fff4';c.lineWidth=.46
    c.beginPath();c.ellipse(at,waterY(at),1.1+phase*5,.44+phase*1.8,0,0,Math.PI*2);c.stroke()
   }
   splash(start,fish*2.7);splash(end,(fish-.72)/.28)
   c.save();c.translate(x,y);c.scale(dir,1);c.rotate(Math.atan2(-Math.PI*8.8*Math.cos(fish*Math.PI),15))
   c.globalAlpha=Math.min(1,fish*8,(1-fish)*8)*.89
   c.fillStyle='#426b63';c.beginPath();c.ellipse(0,0,2.4,.94,0,0,Math.PI*2);c.fill()
   c.fillStyle='#728e84';c.beginPath();c.moveTo(-1.9,0);c.lineTo(-3.2,-1.05);c.lineTo(-3.0,.95);c.fill()
   c.strokeStyle='#ecfff2';c.lineWidth=.42;c.beginPath();c.moveTo(-1,.37);c.quadraticCurveTo(.65,.72,1.85,.1);c.stroke();c.restore()
  }
 }
 // An occasional distant bird crosses the upper part of the battlefield.
 const periodBird=67+faction%3*5
 const bird=wildlifePhase(now,23+level%7*3+periodBird,periodBird*2,7.2)
 if(bird>=0){
  const dir=(level+faction)%2?1:-1,x=320+dir*(-352+704*bird),y=29+8*Math.sin(bird*Math.PI)+2.5*Math.sin(bird*11+level)
  if(visible(x,y,9)){
   const flap=1.35+2.25*Math.sin(now*8.2)
   c.save();c.translate(x,y);c.scale(dir,1);c.globalAlpha=.84
   c.fillStyle='#273341';c.beginPath();c.moveTo(3.6,.2);c.quadraticCurveTo(1,-1.05,-1.9,-.45)
   c.lineTo(-6,-flap);c.quadraticCurveTo(-3.4,1.65,-.55,.7)
   c.lineTo(-2,2.15);c.lineTo(.9,1.2);c.quadraticCurveTo(4.5,1.1,5.6,-flap*.72);c.lineTo(1.7,-.15);c.closePath();c.fill()
   c.strokeStyle='#bdcabd80';c.lineWidth=.38;c.beginPath();c.moveTo(1.4,.1);c.lineTo(3.1,.3);c.stroke();c.restore()
  }
 }
 c.restore()
}
function eveningLights(){
 const sky=sceneLighting(typeof ambientClock==='function'?ambientClock():time,pilotMotion()),dusk=sky.dusk,t=sky.clock
 if(dusk<.06||quality.value==='Low')return
 c.save();c.globalCompositeOperation='screen'
 for(const a of nodes){
 if(a.ruin||a.rebuilding||a.n<a.cap*.4||!lightVisible(a.x,a.y,35))continue
 const n=a.castle?5:a.tower?1:3
 for(let j=0;j<n;j++){
 const phase=a.x+j*21
 const x=a.x+(j-(n-1)/2)*(a.castle?8:7),y=a.y-(a.tower?13:5+3*Math.sin(phase))
 c.globalAlpha=dusk*(.73+.08*Math.sin(t*5+phase)+.055*Math.sin(t*8+j))
 bloomSpot(c,x,y,9,8,'#ffc376')
 c.globalAlpha=dusk*.9;c.fillStyle='#ffdc86';c.fillRect(x-.49,y-1,.98,1.95)
 }
 }
 for(const p of crossings){
 if(!lightVisible(p.x,p.y,25))continue
 for(const side of [-1,1])for(const end of [-1,1]){
  const x=p.x+side*11.7,y=p.y+end*13.9-2.6
  c.globalAlpha=dusk*(.72+.08*Math.cos(t*7+p.x))
  bloomSpot(c,x,y,9.5,9,'#ffbf79')
  c.globalAlpha=dusk*.78;c.fillStyle='#ffdc91';c.fillRect(x-.35,y-.4,.7,.9)
 }
 }
 c.restore()
}

// A gentle toe/shoulder curve rolls back the brightest pixels and keeps
// textured dark soil legible without lifting the whole scene. Apply only
// luminance (the same delta to RGB) on the existing cached terrain bake.
function terrainToneDelta(value){
 const v=Math.max(0,Math.min(255,value))/255
 return 3.8*(1-v)*(1-v)-7.2*v*v*Math.max(0,(v-.70)/.30)
}
const terrainToneLUT=Float32Array.from({length:256},(_,i)=>terrainToneDelta(i))
// Local contrast in luminance only, before roads, sprites or labels are painted.
// The second, wider sampling radius restores relief on half-size atlas regions.
let soilLightScratch=null
function soilRelief(g){
 const {width:w,height:h}=g.canvas
 // Treat the image data as raster pixels, never world coordinates. Resetting
 // explicitly also protects the viewport from backend-specific transforms.
 g.save();g.resetTransform()
 try{
 let frame
 try{frame=g.getImageData(0,0,w,h)}catch(e){if(e.name==='SecurityError')return;throw e}
 if(soilLightScratch?.length!==w*h)soilLightScratch=new Uint8Array(w*h)
 const rgba=frame.data,light=soilLightScratch
 for(let i=0,k=0;i<light.length;i++,k+=4)light[i]=(rgba[k]+2*rgba[k+1]+rgba[k+2])>>2
 let noise=417
 for(let y=5;y<h-5;y++)for(let i=y*w+5,end=i+w-10;i<end;i++){
 const fine=light[i]-(light[i-2]+light[i+2]+light[i-2*w]+light[i+2*w])*.25
 const broad=light[i]-(light[i-5]+light[i+5]+light[i-5*w]+light[i+5*w])*.25
 noise=Math.imul(noise,1664525)+1013904223|0
 const grain=(noise>>29)*.65
 const delta=clamp(.72*fine+.32*broad,-18,18)+grain+.5+terrainToneLUT[light[i]]
 const k=4*i
 rgba[k]+=delta;rgba[k+1]+=delta;rgba[k+2]+=delta
 }
 g.putImageData(frame,0,0)
 }finally{g.restore()}
}

// Place the canopy as well as the trunk outside the travel corridor.
// Full sprite bounds, including the painted ridge and corner outcrops in the base textures.
function clearCanopy(x,y,w,biome){
 const edge=Math.min(x,640-x)-w*.5
 const bank=Math.min(y-w*.62,332-y-w*.38)
 if(edge<24||bank<20||edge+bank*1.35<136)return false
 for(const dx of [-.5,0,.5])for(const dy of [-.62,-.12,.38]){
  if(landAt(x+w*dx,y+w*dy)!==biome)return false
 }
 return true
}
function roadsideWoods(){
 // Ownership changes recolour existing vegetation without moving distant trees.
 if(woodPlan){
  const visible=[]
  for(const p of woodPlan){
   const biome=landAt(p.x,p.y+p.w*.33)
   if(clearCanopy(p.x,p.y,p.w,biome)&&!visible.some(q=>q.biome!==biome&&dist(q,p)<(q.w+p.w)*.58))visible.push({...p,biome})
  }
  return visible
 }
 const trees=[],centres=[]
 function plant(x,y,w,cluster){
 const p={x,y,w,cluster},root=y+w*.33
 if(typeof guardianClearance==="function"&&guardianClearance(p,w*.55))return false
 if(x<w*.35||x>640-w*.35||y<5||root>331)return false
 if(Math.abs(y-waterY(x))<w*.52+10+lakeWidth(x)||lots.some(q=>dist(q,p)<w*.5+13)||
 nodes.some(q=>dist(q,p)<w*.5+(q.castle?37:30)))return false
 if(trees.some(q=>dist(q,p)<(w+q.w)*(cluster&&q.cluster===cluster ? .21 : .35)))return false
 const clearance=ROAD/2+3+w*.48
 if(lanes.some(l=>l.some(v=>Math.abs(v.x-x)<clearance&&dist(v,p)<clearance)))return false
 const biome=landAt(x,root)
 if(!clearCanopy(x,y,w,biome)||trees.some(q=>q.biome!==biome&&dist(q,p)<(q.w+w)*.58))return false
 if(cluster&&cluster.biome!==biome)return false
 if(!cluster&&[2,4,6].includes(biome)&&rand()<.65)return false
 trees.push({...p,biome})
 return true
 }
 for(const lane of lanes){
 for(let attempt=0;attempt<24&&centres.length<(region.woods?18:8);attempt++){
 const j=10+Math.floor(rand()*(lane.length-21)),p=lane[j],v=lane[j+1]
 const angle=Math.atan2(v.y-p.y,v.x-p.x),dx=Math.cos(angle),dy=Math.sin(angle)
 const off=(rand()<.5?-1:1)*(ROAD/2+20+rand()*12)
 const x=p.x-dy*off,y=p.y+dx*off
 if(centres.some(q=>dist(q,{x,y})<68))continue
 const cl={x,y,biome:landAt(x,y)},start=trees.length
 const count=region.woods?11:[2,4,6].includes(cl.biome)?4:6+Math.floor(rand()*4)
 for(let k=0;k<48&&trees.length-start<count;k++){
 const along=(rand()-.5)*53,across=(rand()-.5)*32
 plant(x+along*dx-across*dy,y+along*dy+across*dx,30+rand()*6-Math.abs(along)*.43,cl)
 }
 if(trees.length-start>=3){centres.push(cl);break}
 trees.length=start
 }
 }
 for(let i=0;i<(region.woods?1020:510)&&trees.length<(region.woods?185:region.ridge?76:110);i++)plant(rand()*640,rand()*332,16+rand()*19,null)
 woodPlan=trees.sort((a,b)=>a.y+a.w*.33-b.y-b.w*.33)
 return woodPlan
}

// Broken edges of grass, shale and leaf litter, baked below the canopies.
function understory(g,trees,record=false){
 for(const p of trees){
 if(!p.cluster)continue
 const soil=geology[p.biome],base=p.y+p.w*.33
 for(let j=0;j<24;j++){
 const angle=rand()*Math.PI*2,r=p.w*(.23+rand()*.36)
 const x=p.x+Math.cos(angle)*r,y=base+Math.sin(angle)*r*.38
 if(roadCost[indexAt({x,y})]<1||Math.abs(y-waterY(x))<12||subduedBiomeAt(x,y)!==p.biome)continue
 if(j%8===0)rushes(g,x,y,1+rand()*1.8,soil,record&&Math.abs(x-p.x)>p.w*.4)
 else if(j%7===0)rock(g,x,y,.55+rand()*.85,soil)
 else{
 g.fillStyle=soil[j%2?1:4]+'75'
 const w=.6+rand()*1.2,h=.35+rand()*.44
 // Same two seeded samples as before, but irregular leaf-like flecks
 // rather than square pixels that become obvious when the camera zooms.
 g.beginPath();g.ellipse(x,y,w*.55,h*.42,angle,0,Math.PI*2);g.fill()
 }
 }
 }
}

// Broken gables, exposed rafters and fallen tiles baked into town outskirts.
function abandonedHomes(g,trees,obstacles){
 const occupied=[]
 seed=913+level*77+faction
 for(const a of nodes){
  if(occupied.length>=12)break
  let left=a.castle?3:2
  for(let i=0;i<55&&left;i++){
   const angle=rand()*6.283,r=48+rand()*39
   const x=a.x+r*Math.cos(angle),y=a.y+r*Math.sin(angle),p={x,y}
   if(typeof guardianClearance==="function"&&guardianClearance(p,16))continue
   if(x<15||x>625||y<21||y>324||Math.abs(y-waterY(x))<25||
    occupied.some(q=>dist(p,q)<26)||nodes.some(q=>dist(p,q)<45)||
    lots.some(q=>dist(p,q)<25)||trees.some(q=>dist(p,q)<q.w*.45+9)||
    lanes.some(l=>l.some(q=>dist(p,q)<ROAD*.5+14)))continue
   occupied.push(p);left--;if(obstacles)obstacles.push({x,y,r:15})
   const nation=subduedBiomeAt(x,y),palette=geology[nation]
   sceneryRootContact(g,x,y,19,7,nation,false)
   softSpot(g,x,y,10,4,'#291f18b0')
   g.save();g.translate(x,y)
   const size=.49+rand()*.16
   g.rotate((rand()-.5)*.24)
   g.scale(rand()<.5?size:-size,size)
   // Clip the local house texture along a broken roofline. Use stable
   // variations so redrawing the terrain never flips an existing ruin.
   const notch=rand()*8-4,depth=rand()*4
   g.save()
   g.beginPath();g.moveTo(-13,4);g.lineTo(-13,-12)
   for(let j=-12;j<=12;j+=2){
    const gap=Math.max(0,1-Math.abs(j-notch)/9)
    g.lineTo(j,-16+gap*(8+depth)+rand()*3)
   }
   g.lineTo(13,4);g.closePath();g.clip()
   plotArt(g,{o:0,culture:nation},5,-12,-21,24)
   const ash=g.createLinearGradient(0,-17,0,2)
   ash.addColorStop(0,'#1c130cc9');ash.addColorStop(.63,'#30241d45');ash.addColorStop(1,palette[0]+'69')
   g.fillStyle=ash;g.fillRect(-10,-16,20,17)
   g.restore()
   for(let j=0;j<3;j++){
    const u=notch+j*2-3
    g.strokeStyle=j===1?'#866342':'#39291d';g.lineWidth=1.1
    const endX=u+rand()*6-3,endY=-10-rand()*5
    g.beginPath();g.moveTo(u,-5);g.lineTo(endX,endY);g.stroke()
    g.strokeStyle='#c2a17b60';g.lineWidth=.25;g.beginPath();g.moveTo(u-.37,-5);g.lineTo(endX-.32,endY);g.stroke()
   }
   for(let j=0;j<14;j++)rock(g,rand()*25-12,rand()*4-1,.55+rand()*1.5,palette)
   g.restore()
  }
 }
 return occupied.length
}

// Sparse facet-lit stones and grain at the base of the mine. Leave the
// front-left rail approach free and keep every bit of paint inside the
// already surveyed parcel. Stable variants never consult the game RNG.
function mineFootingStones(variant){
 const roots=[[-11.7,-3.3],[-9.9,-2.7],[-12.2,-5.2],[4.4,4.1],[6.2,3.7],[9.3,4.2],[11.8,2.1],[12.3,-.7],[10.8,-3.8]]
 return roots.map(([x,y],i)=>{
  const w=.7+.96*sceneryNoise(variant,i,41),h=w*(.5+.2*sceneryNoise(i,variant,37))
  return {x:x+.23*Math.sin(variant*3+i*2),y:y+.2*Math.cos(variant+i*4),w,h}
 })
}
const mineGroundFrames=new Map()
function mineGroundFrame(realm,variant){
 const key=realm*4+variant
 if(mineGroundFrames.has(key))return mineGroundFrames.get(key)
 const tile=document.createElement('canvas');tile.width=224;tile.height=112
 const g=tile.getContext('2d'),p=geology[realm]
 g.scale(8,8);g.translate(14,8)
 // Irregular ground pigments and small faceted aggregate, like the
 // existing road shoulder, rather than a large uniform soil disk.
 for(const [x,y,w,h] of [[-10,-2,3.1,1.7],[-6,1.5,3.6,1.7],[2,2.6,4.1,1.9],[8,2.4,3.8,2.1],[11,-2.5,2.6,2.3]]){
  softSpot(g,x,y,w,h,p[0]+'8a')
  softSpot(g,x+.24,y+.15,w*.77,h*.65,p[1]+'63')
 }
 for(let i=0;i<65;i++){
  const a=i*2.4+variant*.7,r=.52+.48*sceneryNoise(variant,i,51)
  const x=Math.cos(a)*12.5*r,y=Math.sin(a)*5.1*r-.7
  if(x<1&&y>-1)continue
  const w=.16+.49*sceneryNoise(i,variant,53)
  g.fillStyle=p[i%3]+'9e';g.beginPath();g.ellipse(x,y,w,w*.45,a,0,7);g.fill()
 }
 // A broad, feathered cast shadow beneath the building and tight dark
 // contact at the stone foot. No frame-sized shadow raster or new paths
 // are allocated by drawPlots.
 g.globalAlpha=.58;contactShadow(g,4,1.7,9.5,3.9)
 g.globalAlpha=.43;contactShadow(g,2,-.3,10,4.7)
 g.globalAlpha=.76;contactShadow(g,1,-.9,8.7,2.8)
 g.globalAlpha=1
 for(const a of mineFootingStones(variant))sceneryPebble(g,a.x,a.y,a.w,a.h,p)
 mineGroundFrames.set(key,tile);return tile
}
function farmEdgeStones(n){
 const roots=[[-24.9,4.1],[-23.4,5.4],[-24.7,6.4],[-17.5,8.1],[-16.3,7.8],[-11.1,9.9],[-10.3,11],[-4.6,10.7],[-3.8,11.4],[1.8,6.3],[17.6,5.5],[19.2,3.6]]
 return roots.map(([x,y],i)=>{
  const w=.48+1.23*sceneryNoise(n,i,49),h=w*(.53+.15*sceneryNoise(i,n,47))
  return {x:x+.3*Math.sin(n*2+i*3.1),y:y+.18*Math.cos(n+i*2),w,h}
 })
}
function farmEdgeArt(g,n){
 const p=geology[n]
 for(const [i,a] of farmEdgeStones(n).entries()){
  softSpot(g,a.x,a.y,a.w*1.45,a.h*1.65,p[0]+'8a')
  for(let j=0;j<5;j++){
   const angle=j*2.4+i*1.7,r=.65+.6*sceneryNoise(n,i,j+73)
   const u=a.x+a.w*r*Math.cos(angle),v=a.y+a.h*r*Math.sin(angle)
   const size=.16+.25*sceneryNoise(n,i,j+79)
   g.fillStyle=p[j%3]+'b0';g.beginPath();g.ellipse(u,v,size,size*.51,angle,0,7);g.fill()
  }
  sceneryPebble(g,a.x,a.y,a.w,a.h,p)
 }
}
// A single decorative homestead remains within its existing footprint.
let farmBreezeTufts=[]
const cropTones=[['#756b2e','#c7aa43','#f0d67f'],['#52696b','#9cbaaa','#e2e7c5'],['#9e6633','#ddb24b','#ffe19a'],['#5d334f','#a35f87','#d99aba'],['#744425','#c98248','#e7b16c'],['#37685a','#6ba653','#b1cb80'],['#79461c','#d8943b','#f4cf74'],['#3b597c','#719ac6','#c1d9f0']]
function farmCropLayout(n){
 const rows=[]
 for(let row=0;row<9;row++)for(let j=0;j<15;j++){
  const u=1.1+j*1.39+.34*Math.sin(j*13+row*11+n),v=1.15+row*2.17+.21*Math.sin(j*.8+row*2+n)
  if(Math.sin(j*7.1+row*5+n)<-.78)continue
  rows.push({u,v,h:.65+.75*Math.sin(j*3.7+row*2.2+n)**2,phase:j*1.8+row*3})
 }
 return rows
}
function farmCropTip(x,y,h,now){return {x:x+.21*h*Math.sin(now*2+x*.19+y*.07),y:y-h}}
function farmField(g,n,x,y,flip,record){
 const soil=geology[n],crop=cropTones[n]
 g.save();g.transform(1,.21,-.57,.58,-15,-7)
 // Feather the tilled soil into the same ground the farm sits on. The
 // raised furrows end naturally rather than forming a clipped rectangle.
 for(let row=0;row<9;row++){
  const v=1.15+row*2.17,start=.55+.65*Math.sin(row*1.9)**2,end=21.45-.65*Math.cos(row*1.7)**2
  for(let j=1;j<11;j++)softSpot(g,j*2,v,2.35,1.35,soil[0]+'8a')
  g.lineCap='round'
  for(const [off,w,col] of [[.63,1.1,soil[1]+'a4'],[-.43,1.25,soil[0]+'db'],[-.63,.35,soil[2]+'71']]){
   g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(start,v+off)
   for(let j=start+1.9;j<end;j+=1.9)g.lineTo(j,v+off+.28*Math.sin(j*.58+row*1.7)+.10*Math.sin(j*2.1))
   g.lineTo(end,v+off);g.stroke()
  }
 }
 for(let i=0;i<165;i++){
  const u=.35+sceneryNoise(n,i,17)*21.3,v=.3+sceneryNoise(i,n,19)*19.4,r=.10+.32*sceneryNoise(i,n,21)
  g.fillStyle=soil[i%3]+'9a';g.beginPath();g.ellipse(u,v,r,r*.52,i*.83,0,7);g.fill()
 }
 g.restore()
 // Rooted stems are drawn upright in world space, rather than flattened
 // solid bands of rectangles. A few small head highlights sway separately.
 for(const [i,p] of farmCropLayout(n).entries()){
  const u=p.u-.57*p.v-15,v=.21*p.u+.58*p.v-7,h=p.h
  const tip=farmCropTip(u,v,h,0),lean=.2*Math.sin(p.phase)
  g.strokeStyle=soil[1]+'a6';g.lineWidth=.28;g.beginPath();g.moveTo(u,v);g.lineTo(u+h*.54,v+h*.19);g.stroke()
  g.strokeStyle=crop[0];g.lineWidth=.24;g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+lean,v-h*.5,tip.x,tip.y);g.stroke()
  g.fillStyle=crop[1];g.beginPath();g.ellipse(tip.x,tip.y+.15,.22+.12*Math.sin(p.phase)**2,.36+.15*Math.cos(p.phase)**2,lean,0,7);g.fill()
  g.beginPath();g.moveTo(u,v-.1);g.quadraticCurveTo(u-.34,v-h*.38,u-.46,v-h*.67);g.quadraticCurveTo(u+.02,v-h*.49,u+.06,v);g.fill()
  g.fillStyle=crop[2]+'a5';g.beginPath();g.ellipse(tip.x-.08,tip.y-.09,.14,.26,-.18,0,7);g.fill()
  if(record&&u<-3&&farmBreezeTufts.length<14&&i%9===0)farmBreezeTufts.push({x:x+flip*u,y:y+v,h,realm:n})
 }
}
function farmBreeze(){
 if(quality.value==='Low'||!(typeof terrainMotion==='function'?terrainMotion():pilotMotion())||fadingGround)return
 const now=typeof terrainAmbientTime==='function'?terrainAmbientTime():time
 c.save();c.globalAlpha=.56
 for(const p of farmBreezeTufts){
  if(!lightVisible(p.x,p.y,4))continue
  const t=farmCropTip(p.x,p.y,p.h,now)
  c.fillStyle=cropTones[p.realm][2];c.beginPath();c.ellipse(t.x,t.y,.14,.26,-.18,0,7);c.fill()
 }
 c.restore()
}

// A small roadside homestead, seeded independently of combat and decoration order.
function roadsideFarm(g,trees,record=false,obstacles){
 const candidates=[]
 for(let i=0;i<lanes.length;i++){
  const lane=lanes[i]
  for(let j=12;j<lane.length-12;j+=4){
   const a=lane[j],b=lane[j+1],d=dist(a,b)||1
   for(const side of [-1,1]){
    const x=a.x+side*35*(b.y-a.y)/d,y=a.y-side*35*(b.x-a.x)/d,p={x,y}
    if(typeof guardianClearance==="function"&&guardianClearance(p,29))continue
    if(x<55||x>585||y<46||y>291||Math.abs(y-waterY(x))<37+lakeWidth(x))continue
    if(nodes.some(q=>dist(q,p)<63)||lots.some(q=>dist(q,p)<38)||trees.some(q=>dist(q,p)<24+q.w*.42))continue
    if(lanes.some(l=>l.some(q=>dist(q,p)<32)))continue
    candidates.push(p)
   }
  }
 }
 if(!candidates.length)return
 const {x,y}=candidates[(level*17+faction*7)%candidates.length],n=subduedBiomeAt(x,y)
 if(obstacles)obstacles.push({x,y,r:33})
 g.save();g.translate(x,y)
 if(level%2)g.scale(-1,1)
 const soil=geology[n],flip=level%2?-1:1
 softSpot(g,-9,2,19,10,soil[1]+'82')
 farmField(g,n,x,y,flip,record)
 farmEdgeArt(g,n)
 // The homestead gets the same rooted material contact as other plots.
 g.drawImage(sceneryContactFrame(n,Math.floor(sceneryNoise(x,y,7)*4)),-6,-3,28,12)
 g.save();g.globalAlpha=.58;contactShadow(g,11,3.2,10.9,4.5)
 g.globalAlpha=.91;contactShadow(g,8,3.8,8.4,2.4);g.restore()
 plotArt(g,{o:2,realm:n},5,-2,-15,21)
 g.restore()
}

// Decorative only. Keep the same clearings when districts change hands.
const rivalArt=new Image()
function rivalLandmarks(){
 if(region.clearings)return region.clearings
 const sites=[],size=[34,35,28,47][faction]
 const anchor=nodes[faction===3?0:1]
 const candidates=[]
 for(let y=42;y<294;y+=14)for(let x=45;x<596;x+=14){
  const p={x,y,w:size},radius=size*.5
  if(typeof guardianClearance==="function"&&guardianClearance(p,radius+4))continue
  if(Math.abs(y-waterY(x))<radius+18+lakeWidth(x))continue
  if(nodes.some(a=>dist(a,p)<radius+37)||lots.some(a=>dist(a,p)<radius+16))continue
  if(lanes.some(l=>l.some(v=>dist(v,p)<radius+14)))continue
  p.score=Math.abs(dist(anchor,p)-145)+Math.sin(x+y)*19
  candidates.push(p)
 }
 for(const p of candidates.sort((a,b)=>a.score-b.score)){
  if(sites.some(a=>dist(a,p)<size*2.7))continue
  sites.push(p)
  if(sites.length===[5,2,5,2][faction])break
 }
 return region.clearings=sites
}
function drawRivalLandmarks(g,sites){
 if(!rivalArt.naturalWidth)return
 const x=faction%2*384,y=faction>=2?384:0
 for(const p of sites){
  const w=p.w,realm=subduedBiomeAt(p.x,p.y+w*.29),soil=geology[realm],foot=p.y+w*.32
  // Preserve the landmark's canopy, palisade, crystal or glowing rock.
  // Its atlas dirt base alone is softened; no gameplay objects are added.
  const frame=sceneryFrame(rivalArt,faction+':'+realm,x+2,y+2,380,376,'#ffffff06','#231c2415',soil[0],.82)
  const tile=sceneryContactFrame(realm,Math.floor(sceneryNoise(p.x,p.y,5)*4))
  g.drawImage(tile,p.x-w*.54,foot-w*.18,w*1.08,w*.36)
  softSpot(g,p.x,foot,w*.48,w*.14,'#29132d97')
  groundedContact(g,frame,p.x,foot,w*.54,w*.13,.65)
  g.drawImage(frame,p.x-w/2,p.y-w/2,w,w)
 }
}
