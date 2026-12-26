const atlasCache=new Map()
// Keep the old 76px miniature for overview/Low and use larger, discrete
// cache buckets only when a troop really occupies more backing pixels.
function troopTextureSize(preset,pixels){
 if(preset==='Low')return 76
 if(preset==='Medium')return pixels>80?152:76
 return pixels>152?228:pixels>65?152:76
}
function troopTextureFilter(preset,scale,count){
 if(preset==='Low')return 'low'
 // High-resolution art already carries the detail; avoid a costly high
 // quality resample per soldier on crowded frames.
 if(preset==='High')return scale>=3&&count<=60?'medium':'low'
 return scale>=4&&count<=24?'medium':'low'
}
function retainMiniature(key,im){
 atlasCache.set(key,im)
 if(im.width<=76)return
 // Only detailed tiers consume this separate 12 MiB RGBA budget. Use the
 // same Map so all existing art-arrival invalidations clear every tier.
 const budget=12*1024*1024
 let bytes=0
 for(const c of atlasCache.values())if(c.width>76)bytes+=4*c.width*c.height
 if(bytes<=budget)return
 for(const [id,c] of atlasCache){
  if(id===key||c.width<=76)continue
  atlasCache.delete(id);bytes-=4*c.width*c.height
  if(bytes<=budget)break
 }
}
const marchArt=['wilds','shores','hosts'].map(name=>{
 const img=new Image()
 img.fetchPriority="low"
 img.onload=()=>{atlasCache.clear();dirty=true;if(typeof loop==="function")loop.still=false}
 img.src='assets/models/units/march-'+name+'.webp'
 return img
})
const detailSheets=['wilds','shores','profile'].map(name=>{
 const img=new Image()
 img.fetchPriority='low'
 img.onload=()=>{atlasCache.clear();dirty=true;if(typeof loop==="function")loop.still=false}
 img.src='assets/models/units/'+name+'-detail.webp'
 return img
})
// Original Wilds specialists: 11 fixed columns, side/front/rear rows.
const wildsSpecialists=new Image()
wildsSpecialists.fetchPriority='low'
wildsSpecialists.onload=()=>{
 atlasCache.clear();dirty=true
 if(typeof stationed!=='undefined')stationed.dataset.key=''
 if(typeof loop==='function')loop.still=false
}
wildsSpecialists.src='assets/models/units/wilds-specialists.webp'
const wildsArtSkins=[26,28,29,27,20,19,79,22,89,96,86]
function wildsArtColumn(skin){
 return typeof session!=='undefined'&&session==='Story'?wildsArtSkins.indexOf(skin):-1
}
function wildsUnitArt(u){
 if(typeof wildsNative!=='function'||!wildsNative(u)||u.nation===1&&u.role===4&&u.frostTroll!==true)return -1
 return wildsArtColumn(u.skin)
}
function drawWildsArt(g,col,axis,x,y,w){
 if(col<0||!wildsSpecialists.naturalWidth)return false
 g.save()
 if(axis===0){g.translate(x+w,0);g.scale(-1,1);x=0}
 g.imageSmoothingQuality='high'
 g.drawImage(wildsSpecialists,col*256,(axis===2?2:axis===3?1:0)*256,256,256,x,y,w,w)
 g.restore()
 return true
}
function hasWildsArt(u){return wildsUnitArt(u)>=0&&!!wildsSpecialists.naturalWidth}
function detailedUnit(g,nation,axis,bow){
 const page=axis===0?2:nation>>2
 const sheet=detailSheets[page]
 if(!sheet?.naturalWidth)return false
 const i=nation*2+Number(bow)
 const row=page===2?i>>2:nation%4
 const col=page===2?i%4:3*Number(bow)+(axis===3?0:axis===2?1:2)
 const xs=[[0,256,516,768,1024,1280,1536],[0,272,530,760,1036,1284,1536],[0,313,627,939,1254]][page]
 const ys=[[0,248,511,770,1024],[0,254,516,772,1024],[0,312,626,935,1254]][page]
 g.imageSmoothingQuality='high'
 const pad=page===2?6:2
 g.drawImage(sheet,xs[col]+pad,ys[row]+2,xs[col+1]-xs[col]-2*pad,ys[row+1]-ys[row]-4,-36,-36,72,72)
 // The Wilds artwork has a translucent matte. Steepen alpha on the cached
 // miniature, then restore opacity in highlights. No pixel reads on file://.
 if(page===0){
  g.save();g.resetTransform()
  g.globalCompositeOperation='destination-in'
  for(let i=0;i<4;i++)g.drawImage(g.canvas,0,0)
  g.globalCompositeOperation='source-over'
  for(let i=0;i<4;i++)g.drawImage(g.canvas,0,0)
  g.restore()
 }
 return true
}
function uniform(g,u,axis,nation){
 if(drawWildsArt(g,wildsUnitArt(u),axis,-37,-37,74))return true
 const regular=u.guard&&u.skin>=18&&u.skin<42
 if((regular&&(u.role===0&&nation!==6||u.role===1&&classOf(u)===1)||u.skin>=74&&u.i===1&&nation===6)
    &&detailedUnit(g,nation,axis,regular&&u.role===1))return true
 if(!u.engine&&u.skin>=74&&axis<2&&hosts.naturalWidth)return false
 const native=u.guard&&u.skin>=18&&u.skin<42
 const id=native?u.skin-18:u.i
 const page=native?Math.floor(id/12):2
 const sheet=marchArt[page]
 if(!sheet?.naturalWidth||!Number.isInteger(id)||id<0||(!native&&(u.guard&&u.role!==4||id>6&&id!==12)))return false
 const index=native?id%12:id===12?11:id
 const row=Math.floor(index/2),col=index%2*3+(axis===3?0:axis===2?1:2)
 const cuts=[[0,207,421,626,836,1023,1254],[0,202,415,625,832,1032,1254],[0,201,414,626,828,1046,1254]][page]
 const left=page===2&&row===1&&col===2?394:col*209
 const right=page===2&&row===1&&col===1?394:(col+1)*209
 if(axis===0)g.scale(-1,1)
 g.imageSmoothingQuality='high'
 g.filter='contrast(1.09) saturate(1.06)'
 g.drawImage(sheet,left+1,cuts[row]+1,right-left-2,cuts[row+1]-cuts[row]-2,-37,-37,74,74)
 g.filter='none'
 if(!native&&u.skin>=74){
 g.fillStyle=tones[nation];g.strokeStyle='#352313';g.lineWidth=1.5
 g.beginPath();g.moveTo(-20,5);g.lineTo(-10,5);g.lineTo(-10,14);g.lineTo(-15,19);g.lineTo(-20,14);g.closePath();g.fill();g.stroke()
 }
 return true
}
function miniature(u,size=76){
 const nation=u.nation??u.banner??(u.o===1?faction:enemy)
 const axis=u.heading==='north'?2:u.heading==='south'?3:Number(u.face>0)
 const side=size===228?228:size===152?152:76,scale=side/76
 const uniformKey=((((u.skin??u.i)*16+nation)*8+classOf(u))*2+Number(!!u.guard))*8+axis*2+Number(u.face>0)
 const key=hasWildsArt(u)?'wilds:'+uniformKey+':'+scale:uniformKey*3+scale-1
 const cached=atlasCache.get(key)
 if(cached){
  // Refresh only the close-up entries; overview lookups stay cheap.
  if(side>76){atlasCache.delete(key);atlasCache.set(key,cached)}
  return cached
 }
 const im=document.createElement('canvas');im.width=im.height=side
 const g=im.getContext('2d')
 g.translate(side/2,side/2);if(scale!==1)g.scale(scale,scale)
 if(side>76)g.imageSmoothingQuality='high'
 if(u.engine){
 g.scale(u.face,1);siegeSprite(g,nation,-37,-37,74)
 if(siegeAtlas.naturalWidth)retainMiniature(key,im)
 return im
 }
 if(uniform(g,u,axis,nation)){retainMiniature(key,im);return im}
 if(u.heading==='north'||u.heading==='south'){
 drawAxial(g,u,nation,u.heading==='north')
 retainMiniature(key,im);return im
 }
 g.scale(u.face,1)
 g.shadowColor='#fff6d0';g.shadowBlur=4*scale
 g.filter='brightness(1.2) saturate(1.16)'
 portrait(g,u.skin||u.i,-35,-35,70)
 if(sheet.naturalWidth&&folk.naturalWidth&&newArt.naturalWidth&&nationals.naturalWidth)retainMiniature(key,im)
 return im
}
// Visual-only pose blending: the accepted-distance gait stays authoritative.
// A smooth amplitude transition, rather than a hard switch between unrelated
// angles at pace .05, makes stops, starts and brief collision pauses softer.
function troopMotionPose(phase,gait,seconds,role,pace,cycle,engine,quiet,staticPose,pose={}){
 if(staticPose){pose.beat=pose.stride=pose.swing=pose.idle=pose.blend=pose.rise=0;pose.quiet=true;return pose}
 const beat=Number.isFinite(gait)?gait:phase,stride=Math.sin(beat)
 const amount=clamp(pace/.32,0,1),blend=amount*amount*(3-2*amount)
 const idle=quiet||blend===1?0:Math.sin(phase+seconds*(2.4+role*.19))
 pose.beat=beat;pose.stride=stride;pose.idle=idle;pose.blend=blend;pose.quiet=quiet
 pose.swing=idle+(stride-idle)*blend
 pose.rise=(1-blend)*idle*(engine?0:.1)+blend*pace*2*stride*stride*cycle
 return pose
}
function drawRanks(){
 drawn=0
 const right=view.x+640/view.z+14,bottom=view.y+332/view.z+21
 const list=team.filter(u=>u.x>=view.x-14&&u.x<=right&&u.y>=view.y-5&&u.y<=bottom&&!sheltered(u)&&u.hp>0&&seen(u)).sort((a,b)=>a.y-b.y)
 // Interleave sprites by ground contact. Keep original indices for selections.
 const sites=nodes.map((a,i)=>({a,i,foot:a.y+(a.ruin?0:a.castle?8:5)})).sort((a,b)=>a.foot-b.foot)
 const demo=pilot(),motion=pilotMotion(),animated=demo&&motion,light=sceneLighting(time,motion&&quality.value!=='Low')
 const pixelScale=map.width*view.z/640,spriteQuality=troopTextureFilter(quality.value,pixelScale,list.length)
 if(demo){
  for(const p of foreground)if(!cachedScenery?.has(p)&&p.x+p.w>view.x&&p.x-p.w<right&&p.foot+p.w*.15>view.y&&p.foot-p.w<bottom)sites.push(p)
  sites.sort((a,b)=>a.foot-b.foot)
 }
 let cursor=0
 function paintUntil(y){
  if(cursor===sites.length||sites[cursor].foot>=y)return
  c.imageSmoothingQuality=quality.value.toLowerCase()
  while(cursor<sites.length&&sites[cursor].foot<y){
   const p=sites[cursor++]
   if(!p.a){paintProp(p,list,animated);continue}
   const {a,i}=p
   drawSettlement(a,i,light)
  }
  c.imageSmoothingQuality=spriteQuality
 }
 // Reuse a single transient pose per draw, not one allocation per soldier.
 const shade=light.dx*1.5,poseScratch={},layeredShadows=quality.value==='High'&&list.length<=(touchPlots.matches?72:120)
 c.imageSmoothingQuality=spriteQuality
 for(let u of list){
 paintUntil(u.y)
 let k=colors[u.o]
 const z=u.engine?12:u.boss?19:u.frostTroll===true?(u.trainingTier===3?14.5:12.5):u.veterancy===3?8.1:7.25
 const pace=u.frozen>time||!Number.isFinite(u.pace)?0:clamp(u.pace,0,1)
 const walking=pace>.05,role=classOf(u),running=walking&&(u.haste>time||u.speed>=40||u.retreat)
 const cycle=u.engine?.05:role===4?.38:running?.31:.21
 const pose=troopMotionPose(u.phase,u.gait,time,role,pace,cycle,u.engine,!motion||u.frozen>time,demo&&!animated,poseScratch)
 const {beat,rise}=pose
 const age=time-(u.lastAttack??-1)
 const prep=time-u.aimTime<.08&&u.cd>0?clamp(1-u.cd/(role===1?.32:.2),0,1):0
 const wind=demo&&!animated?0:prep*prep*(3-2*prep)
 const recovery=u.engine?.48:role===1?.21:.34
 const thrust=(!demo||animated)&&age>=0&&age<recovery?Math.cos(age/recovery*Math.PI*.5)**2:0
 const reach=(u.range>=28?-.38:role===2?1.55:1.04)*thrust-wind*.45
 const impact=clamp(u.hit/.15,0,1)
 const aimX=u.aimX??u.face,aimY=u.aimY||0
 const sway=walking?pose.stride*pace*(animated?.32:.16)+(motion?(u.laneShift||0):0):0
 let x=u.x+aimX*(reach-impact*.58)-(u.dirY||0)*sway
 let y=u.y-rise+aimY*(reach*.86-impact*.46)+(u.dirX||0)*sway*.45
 let on=picked.has(u.id)||selected==u
 if(animated&&walking&&u.moving)stepMark(u,beat)
 if(!demo&&walking&&quality.value!=='Low'&&(list.length<100||u.id%3===0)&&Math.abs(u.y-waterY(u.x))>10){
 const puff=(time*2.2+u.phase)%1
 c.globalAlpha=.42*(1-puff);c.fillStyle=geology[landAt(u.x,u.y)][2]
 c.beginPath();c.ellipse(u.x-(u.dirX??u.face)*(2+4*puff),u.y-(u.dirY||0)*(2+4*puff)-puff*2,1.3+puff,1+puff,0,0,7);c.fill()
 c.globalAlpha=1
 }
 if(quality.value!=='Low'&&list.length<180){
  actorShadow(c,u.x,u.y+.12,z*.72,z*.25,light,layeredShadows)
 }else{
  c.fillStyle='#120e10a0';c.beginPath();c.ellipse(u.x+shade,u.y,z*(animated?.53-rise*.07:.5),z*.17,0,0,7);c.fill()
 }
 c.fillStyle='#0a1119';c.fillRect(u.x-z*.41,u.y-.25,z*.82,1.45)
 c.fillStyle=on?'#fff5a8':k;c.fillRect(u.x-z*.34,u.y,z*.68,on?1.2:.68)
 if(u.protect>time||u.frozen>time){
 c.strokeStyle='#abedff';c.lineWidth=.55
 c.beginPath();c.arc(x,y-z*.5,z*.64+pose.swing*.45,0,7);c.stroke()
 }
 const im=miniature(u,troopTextureSize(quality.value,z*pixelScale))
 if(u.hit>0)c.globalAlpha=.72
 if(quality.value!=='High'&&list.length>(quality.value==='Low'?42:110)&&view.z<1.6&&!on&&!wind&&!thrust&&u.hit<=0&&!u.veterancy){
 // Keep a planted foot and a moving foot without rotating hundreds of canvases.
 const step=walking?pace*pose.stride:0
 if(walking&&!u.engine&&!hasWildsArt(u)){
  c.fillStyle='#37251d'
  c.fillRect(x-1.3+step,y-.8+Math.min(0,step),1.2,1.3)
  c.fillRect(x+.1-step,y-.8-Math.max(0,step),1.2,1.3)
 }
 c.drawImage(im,x-z/2+step*.18,y-z,z,z-Math.abs(step)*.42)
 }else drawFighter(u,im,x,y,z,role,walking&&(!demo||animated),running,beat,thrust,wind,pace,rise,pose)
 drawn++;c.globalAlpha=1
 if(u.hp<u.max||on||u.boss){
 let w=u.boss?21:u.frostTroll===true?12:touchPlots.matches?8:7
 c.fillStyle='#191523';c.fillRect(x-w*.5,y-z-1,w,2.1)
 c.fillStyle=u.frozen>time?'#ceffff':k;c.fillRect(x-w*.5,y-z-.5,w*u.hp/u.max,.7)
 }
 }
 paintUntil(Infinity)
 // Keep the existing insignia and overlay filtering unchanged.
 c.imageSmoothingQuality='low'
 eveningLights()
 drawBadges()
 c.imageSmoothingQuality=quality.value.toLowerCase()
}
let badges=[],badgeHistory=new Map()
// Follow ordinary movement exactly; ease re-anchoring smoothly after casualties or fog changes.
function followBadge(b,base,prev,left,right,top,bottom){
 const dt=prev?time-prev.at:Infinity
 if(prev&&dt>=0&&dt<.6&&!quieterMotion.matches){
  const carry=b.count===prev.count?Math.min(1,dt*120/(dist(base,prev.base)||1)):0
  const x=prev.x+(base.x-prev.base.x)*carry,y=prev.y+(base.y-prev.base.y)*carry
  const dx=b.x-x,dy=b.y-y
  const blend=Math.min(1-Math.exp(-dt*6),dt*45/(Math.hypot(dx,dy)||1))
  b.x=clamp(x+dx*blend,left,right)
  b.y=clamp(y+dy*blend,top,bottom)
 }
 b.at=time;b.base=base
}
function badgeAt(p){
 // Choose the closest visible seal when two touch targets overlap.
 let best=null,limit=10+Math.min(4,4/view.z)
 for(const b of badges){
 const u=b.unit,d=dist(b,p)
 if(d>=limit||u.o!==1||u.hp<=0||b.site!==(sheltered(u)?u.inside:null)||!team.includes(u))continue
 best=b;limit=d
 }
 return best
}
function drawBadges(){
 const groups=new Map(),living=new Map()
 badges=[]
 for(const u of team){
 if(u.hp<=0)continue
 living.set(u.squad,(living.get(u.squad)||0)+1)
 if(!seen(u))continue
 const key=u.squad
 let b=groups.get(key)
 if(!b){
 b={unit:u,site:null,x:0,y:Infinity,count:0,active:false,stationed:0}
 groups.set(key,b)
 }
 b.active||=picked.has(u.id)
 if(sheltered(u)){
  b.stationed++
  if(!b.guard||(u.veterancy||0)>(b.guard.veterancy||0))b.guard=u
 }else{
  if(!b.count||(u.veterancy||0)>(b.unit.veterancy||0))b.unit=u
  b.count++;b.x+=u.x;b.y=Math.min(b.y,u.y)
 }
 }
 const occupied=new Map()
 const square=(x,y)=>Math.floor(x/20)+84*Math.floor(y/20)
 function overlaps(x,y){
 const cell=square(x,y)
 for(const d of neighborOffsets){
 const list=occupied.get(cell+d)
 if(list)for(const other of list)if((x-other.x)**2+(y-other.y)**2<400)return true
 }
 return false
 }
 const previous=badgeHistory
 badgeHistory=new Map()
 const banners=[...groups].sort((a,b)=>a[0]-b[0])
 const atGate=new Map()
 for(const [,b] of banners)if(b.stationed>b.count){
  const site=b.guard.inside
  if(!atGate.has(site))atGate.set(site,[])
  atGate.get(site).push(b)
 }
 for(const [key,b] of banners){
 // Anchor the single badge over the larger part of a returning squad.
 if(b.stationed>b.count){b.unit=b.guard;b.site=b.guard.inside;b.count=b.stationed}
 const u=b.unit,site=nodes[b.site]
 const base=site?bannerPoint(site):{x:b.x/b.count,y:b.y-(u.frostTroll===true?29:23)}
 const left=view.x+10,right=view.x+640/view.z-10,top=view.y+10,bottom=view.y+332/view.z-10
 if(site&&atGate.get(b.site).length>1){
  const row=atGate.get(b.site),slot=row.indexOf(b)
  const columns=Math.max(1,Math.min(5,Math.floor((right-left)/21)+1))
  const width=Math.min(columns,row.length-Math.floor(slot/columns)*columns)
  const half=(width-1)*10.5
  base.x=clamp(site.x,left+half,right-half)-half+slot%columns*21
  base.y=clamp(base.y,top,bottom)+(base.y<top+24?1:-1)*Math.floor(slot/columns)*21
 }
 if(base.x<left-25||base.x>right+25||base.y<top-36||base.y>bottom+14)continue
 b.x=clamp(base.x,left,right);b.y=clamp(base.y,top,bottom)
 const prev=previous.get(key)
 if(site){
 for(let n=0;n<40;n++){
 const x=clamp(base.x+(n%5===0?0:(n%5%2?1:-1)*Math.ceil(n%5/2)*21),left,right)
 const row=Math.floor(n/5)
 const offset=base.y<view.y+166/view.z?row:-row
 const y=clamp(base.y+offset*20,top,bottom)
 if(overlaps(x,y))continue
 b.x=x;b.y=y;break
 }
 const cell=square(b.x,b.y)
 if(!occupied.has(cell))occupied.set(cell,[])
 occupied.get(cell).push(b)
 }else{
  followBadge(b,base,prev,left,right,top,bottom)
  badgeHistory.set(key,b)
 }
 b.fraction=u.frostTroll===true?clamp(u.hp/u.max,0,1):Math.min(1,living.get(u.squad)/(u.initialSize||squadSize(u)))
 badges.push(b)
 c.save();c.translate(b.x,b.y)
 insignia(b,u);c.restore()
 }
}
function inspectTroops(p){
 if(!team||game.hidden||drag)return
 const b=badgeAt(p)||badges.find(b=>dist(b,p)<10)
 const u=b?.unit||field.find(v=>!sheltered(v)&&dist(v,p)<6&&seen(v))
 map.title=u?(troopTitle(u))+' · '+className(u)+' · Tier '+tierMark[u.trainingTier||1]+' · Veteran Lv '+(1+(u.veterancy||0))+' · '+(u.drill||0)+' XP · '+counters[classOf(u)]+(u.o>1?' · Enemy':sheltered(u)?' · Select this squad':' · Select squad'):''
}
map.addEventListener('pointermove',e=>inspectTroops(cursor(e)))

// Front and back views are drawn once per uniform and cached at atlas resolution.
function drawAxial(g,u,n,rear){
 const role=classOf(u),kind=u.guard?-1:u.i
 const cloth=['#198049','#408cdb','#cc6420','#9040bd','#bd3020','#138da1','#fb5810','#f2d293'][n]||'#697488'
 const gold='#ffd577',ink='#291b24',steel='#bfcfe0'
 g.lineWidth=1.6;g.lineJoin='round';g.strokeStyle=ink
 function shape(color,...p){
 g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.closePath()
 const sheen=g.createLinearGradient(-18,-12,16,11)
 sheen.addColorStop(0,color);sheen.addColorStop(.4,color);sheen.addColorStop(1,'#302335')
 g.fillStyle=sheen;g.fill();g.stroke()
 }
 function oval(x,y,w,h,color){
 const grad=g.createRadialGradient(x-w*.32,y-h*.46,0,x,y,Math.max(w,h))
 grad.addColorStop(0,'#fff8df');grad.addColorStop(.33,color);grad.addColorStop(1,'#302335')
 g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=grad;g.fill();g.stroke()
 }
 function eyes(y){
 for(const s of [-1,1]){g.fillStyle=ink;g.fillRect(s*6-3,y,6,6);g.fillStyle='white';g.fillRect(s*6-2,y,2,2)}
 }
 if(kind===0){
 oval(0,12,26,21,cloth)
 for(const s of [-1,1])oval(s*12,rear?17:5,3,3,'#9ff6fa')
 if(!rear)eyes(12)
 return
 }
 if(kind===2||kind===6){
 const fur=kind===2?'#4370c4':cloth,y=rear?-15:11
 for(const s of [-1,1]){
 if(kind===6)shape(cloth,s*8,-4,s*36,-25,s*31,12,s*21,8,s*14,22)
 oval(s*10,19,6,11,fur)
 }
 oval(0,0,15,26,fur)
 shape('#8eeaff',-10,0,0,9,10,0,0,18)
 shape(fur,-6,-y,4,-y,10,rear?34:-34)
 shape(fur,-16,y,-17,y-18,-4,y-8,5,y-8,17,y-18,16,y,0,y+19)
 if(!rear){eyes(y);oval(0,y+11,5,4,ink)}
 return
 }
 const mage=role===5||role===7,bow=role===1
 const armor=mage||bow?cloth:steel
 for(const s of [-1,1])oval(s*8,26,6,8,'#875742')
 shape(cloth,-12,-6,12,-6,21,27,0,23,-21,27)
 oval(0,7,15,18,armor)
 for(const s of [-1,1]){oval(s*16,6,6,13,'#75533c');oval(s*15,0,9,7,armor)}
 if(rear){
 shape(cloth,-14,-4,14,-4,17,26,0,30,-17,26)
 shape(gold,0,2,6,10,0,20,-6,10)
 for(const s of [-1,1])shape(cloth,s*9,2,s*14,24,s*7,22)
 g.strokeStyle=gold;g.beginPath();g.moveTo(-16,23);g.lineTo(0,27);g.lineTo(16,23);g.stroke();g.strokeStyle=ink
 if(bow)shape('#8c532d',-12,14,9,-14,16,-10,-6,21)
 }else{
 shape('#67391e',-13,12,13,12,13,17,-13,17)
 oval(0,14,4,3,gold)
 }
 const skin=[1,3,4].includes(kind)?'#8bc553':n===2?'#bc7747':'#f3bf80'
 if(kind===1||n===1)shape(skin,-9,-5,-26,-20,0,-13,26,-20,9,-5)
 oval(0,-12,16,15,mage||bow?cloth:steel)
 if(!rear){
 shape(mage||bow||kind===1?skin:'#554050',-13,-15,13,-15,10,-4,0,0,-10,-4)
 eyes(-12)
 if(!mage&&!bow)shape(steel,-2,-18,2,-18,2,-6,0,-3,-2,-6)
 }
 if(mage)shape(cloth,-21,-15,-11,-22,5,-36,11,-22,21,-15)
 else if(!bow)shape(gold,-3,-18,-3,-30,6,-36,11,-31,3,-29,3,-18)
 const side=rear?1:-1
 g.scale(side,1)
 if(bow){
 shape(gold,17,-23,30,-8,32,8,17,26,25,7,25,-7)
 g.fillStyle='#ffefc0';g.fillRect(17,-22,1.6,47)
 }else{
 shape('#854825',21,role===2||mage?31:14,26,role===2||mage?31:14,26,-20,21,-20)
 if(mage)oval(24,-23,7,8,'#66edff')
 else{
 shape(steel,19,role===2?-18:2,24,-33,29,role===2?-18:2,24,role===2?-12:5)
 if(role!==2)shape(gold,15,1,33,1,33,5,15,5)
 }
 if(!rear&&!mage)shape(cloth,-30,2,-19,-2,-8,2,-11,16,-19,23,-28,16)
 }
 oval(23,9,5,5,steel)
}
