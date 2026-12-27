// Account only detailed canvases, keeping a separate LRU order. The
// ordinary overview cache is never scanned or evicted by this budget.
class MiniatureCache extends Map{
 constructor(){super();this.detailBytes=0;this.detailOrder=new Set();this.lastDetail=null}
 set(key,canvas){
  if(super.has(key))this.delete(key)
  super.set(key,canvas)
  if(canvas.width>76){
   this.detailBytes+=4*canvas.width*canvas.height
   this.detailOrder.add(key);this.lastDetail=key
  }
  return this
 }
 touch(key){
  if(this.lastDetail===key||!this.detailOrder.has(key))return
  this.detailOrder.delete(key);this.detailOrder.add(key);this.lastDetail=key
 }
 delete(key){
  if(this.detailOrder.delete(key)){
   const canvas=super.get(key);this.detailBytes-=4*canvas.width*canvas.height
   if(this.lastDetail===key)this.lastDetail=null
  }
  return super.delete(key)
 }
 clear(){super.clear();this.detailOrder.clear();this.detailBytes=0;this.lastDetail=null}
}
const atlasCache=new MiniatureCache()
// Keep the old 76px miniature for overview/Low and use larger, discrete
// cache buckets only when a troop really occupies more backing pixels.
function troopTextureSize(preset,pixels,zoom=1,count=Infinity,mobile=false){
 if(preset==='Low')return 76
 // At a close, uncrowded view the previous 76px bucket can still be selected
 // at a projected 50–80px. Sample the existing large atlas then; overview
 // and crowded scenes keep the original thresholds and bounded LRU cache.
 const close=zoom>=1.85&&count<=(mobile?72:100)
 if(preset==='Medium')return pixels>80||close&&pixels>48?152:76
 const deep=zoom>=2.45&&count<=(mobile?28:48)
 return pixels>152||deep&&pixels>104?228:pixels>65||close&&pixels>48?152:76
}
function troopTextureFilter(preset,scale,count,zoom=1,mobile=false){
 if(preset==='Low')return 'low'
 // Only a small close-up group gets the highest quality sampling. Dense
 // formations retain the cheaper .26 resampling path at every view scale.
 if(preset==='High'){
  if(zoom>=2.25&&scale>=6&&count<=(mobile?18:28))return 'high'
  return scale>=3&&count<=60?'medium':'low'
 }
 return scale>=4&&count<=24?'medium':'low'
}
// Only sprite presentation uses this scale. The simulation's positions,
// footprints, formation spacing and input hit tests keep their original units.
function troopDisplaySize(u,nation,cssScale=1,mobile=false,packed=false){
 if(u.engine)return 14
 if(u.boss)return u.royalBoss?27:19
 if(u.frostTroll===true)return u.trainingTier===3?16.4:14.7
 const veteran=u.veterancy===3?.8:0,dark=nation===3?.6:0
 // The square includes transparent margins on the source sprites. A modest
 // second lift in apparent size helps the ~675 CSS px iPhone battlefield,
 // while a conservative world-space cap preserves dense squad spacing.
 const base=11.2+veteran+dark,floor=(mobile?12.7:11.5)+veteran+dark*.6
 const ratio=Math.max(.5,cssScale),size=Math.max(base,Math.min(veteran?13.2:12.5,floor/ratio))
 if(!packed)return size
 // Road companies already compress visual depth to 3.4 world units. Keep
 // half of the additional size there, instead of enlarging the overlap.
 // This flag stays constant across the road company's facing/animation.
 const oldDark=nation===3?.65:0,oldBase=10.2+veteran+oldDark,oldFloor=(mobile?11.4:10.6)+veteran+oldDark*.6
 const old=Math.max(oldBase,Math.min(veteran?13:12.25,oldFloor/ratio))
 return old+(size-old)*.55
}
function troopPacked(u){return !!u.company&&typeof formations!=='undefined'&&!!formations.get(u.company)?.road}
// Keep the original field and garrison seal size. Soldier sprites may grow
// independently; the existing badgeAt hit area remains unchanged.
function badgeVisualScale(){return 1}
// Lift material in the shadows and add an INNER directional rim. No alpha
// values are changed: armour, weapons, limbs and transparency stay authentic.
// Only the miniature's first cache bake pays this bounded pixel pass.
// A small shared luminance lookup avoids repeated floating point curves
// for each non-transparent pixel of a cold 76/152/228px frame.
const troopLightTables=[[17,34],[40,94],[23,42]].map(([lift,rim])=>{
 const body=new Float32Array(256),edge=new Float32Array(256)
 for(let l=0;l<256;l++){const dark=Math.max(0,1-l/158);body[l]=lift*dark;edge[l]=rim*(.47+.53*dark)/255}
 return {body,edge}
})
function troopReadabilityPixels(rgba,w,h,nation){
 const monster=nation===3,radius=Math.max(1,Math.round(w/76*(monster?1.75:1))),table=troopLightTables[monster?1:nation===6?2:0],across=radius*4,down=radius*w*4
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  const a=rgba[k+3]
  if(a<12)continue
  const left=x>=radius?rgba[k-across+3]:0,right=x+radius<w?rgba[k+across+3]:0
  const top=y>=radius?rgba[k-down+3]:0,bottom=y+radius<h?rgba[k+down+3]:0
  const luma=(54*rgba[k]+183*rgba[k+1]+19*rgba[k+2])>>8,base=table.body[luma]
  const hmin=left<right?left:right,vmin=top<bottom?top:bottom,edge=a-(hmin<vmin?hmin:vmin)
  let rim=0
  if(edge>0){const lit=((a>left?a-left:0)+(a>top?a-top:0))/510;rim=table.edge[luma]*edge*(.55+.45*lit)}
  // Only the largest High atlas. Pick up neutral metal bevels facing
  // the key light from the original art, independent of sprite direction.
  if(w===228&&a===255&&bottom===255&&luma>78&&luma<222&&
     Math.max(rgba[k],rgba[k+1],rgba[k+2])-Math.min(rgba[k],rgba[k+1],rgba[k+2])<36){
   const bevel=Math.min(22,Math.max(0,(luma-rgba[k+down+1]-18)*.22))
   rgba[k]+=bevel;rgba[k+1]+=bevel;rgba[k+2]+=bevel*.85
  }
  // A neutral silver rim separates dark violet armour from violet terrain;
  // the interior retains its original hue and the brightest metal remains.
  rgba[k]+=(base+rim*(monster?1.14:1))*(1-rgba[k]/255)
  rgba[k+1]+=(base+rim*(monster?1.1:1))*(1-rgba[k+1]/255)
  rgba[k+2]+=(base+rim*(monster?.78:1))*(1-rgba[k+2]/255)
 }
}
function troopMarkerSize(u){
 // Keep the old ground marker footprint; enlarged images never widen the
 // position indicator or cover adjacent squad members' movement centers.
 return u.engine?12:u.boss?19:u.frostTroll===true?(u.trainingTier===3?14.5:12.5):u.veterancy===3?8.1:7.25
}
// Use the original visible boot/ground contact rather than the transparent
// atlas margin. A sword tip at the exterior edge is not a support foot.
// This is computed during the existing cold miniature pixel pass only.
function spriteGroundAnchor(rgba,w,h){
 const left=Math.floor(w*.27),right=Math.ceil(w*.73),minimum=Math.max(2,Math.round(w*.022))
 for(let y=h-1;y>=Math.floor(h*.55);y--){let occupied=0
  for(let x=left;x<right;x++)if(rgba[(y*w+x)*4+3]>88)occupied++
  if(occupied>=minimum)return Math.min(1,(y+1)/h)
 }
 return 1
}
function readableMiniature(g,nation){
 const w=g.canvas.width,h=g.canvas.height
 g.save();g.resetTransform()
 try{
  if(typeof g.getImageData==='function'&&typeof g.putImageData==='function'){
   try{const image=g.getImageData(0,0,w,h);g.canvas.footAnchor=spriteGroundAnchor(image.data,w,h);troopReadabilityPixels(image.data,w,h,nation);g.putImageData(image,0,0);return}
   catch(e){if(e.name!=='SecurityError'&&e.name!=='InvalidStateError')throw e}
  }
  // file:// or a restricted Canvas can disallow pixels readback. This one
  // in-place, source-atop light wash still preserves the exact silhouette.
  if(typeof g.createLinearGradient==='function'&&typeof g.fillRect==='function'){
   g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.globalAlpha=1;g.globalCompositeOperation='source-atop'
   const light=g.createLinearGradient(0,0,w*.72,h)
   light.addColorStop(0,nation===3?'#e9d9fe41':'#fff1cd20')
   light.addColorStop(.52,nation===3?'#cfc1e633':'#f5e6ca14')
   light.addColorStop(1,nation===3?'#b4a6ce27':'#c5d3de0d')
   g.fillStyle=light;g.fillRect(0,0,w,h)
  }
 }finally{g.restore()}
}
function finishMiniature(key,im,g,nation,ready=true){
 if(ready){readableMiniature(g,nation);retainMiniature(key,im)}
 return im
}
function retainMiniature(key,im){
 atlasCache.set(key,im)
 if(im.width<=76)return
 const budget=12*1024*1024
 while(atlasCache.detailBytes>budget&&atlasCache.detailOrder.size>1){
  atlasCache.delete(atlasCache.detailOrder.values().next().value)
 }
}
const marchArt=['wilds','shores','hosts'].map(name=>{
 const img=new Image()
 img.fetchPriority="low"
 img.onload=()=>{atlasCache.clear();dirty=true;if(typeof loop==="function")loop.still=false}
 img.src='assets/models/units/march-'+name+'.webp'
 return img
})
const recruitTurns=['rear','front'].map(direction=>{
 const img=new Image()
 img.fetchPriority='low'
 img.onload=()=>{atlasCache.clear();dirty=true;if(typeof loop==='function')loop.still=false}
 img.src='assets/models/units/hosts-'+direction+'.webp'
 return img
})
const detailSheets=['wilds','shores'].map(name=>{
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
// A pale translucent background survived the source sheet's alpha matte.
// Clean only exterior-connected, low-confidence pale pixels on a new cached
// miniature. Opaque highlights and interior cloth/metal are untouched; soft
// coloured edge pixels retain their antialias. No per-frame pixel work.
function detailMattePixels(rgba,w,h){
 const count=w*h,seen=new Uint8Array(count),queue=new Int32Array(count)
 let head=0,tail=0
 function offer(i){
  if(seen[i])return
  const k=i*4,a=rgba[k+3],lo=Math.min(rgba[k],rgba[k+1],rgba[k+2]),hi=Math.max(rgba[k],rgba[k+1],rgba[k+2])
  if(a>=242||a>=100&&!(lo>185&&hi-lo<48))return
  seen[i]=1;queue[tail++]=i
 }
 for(let x=0;x<w;x++){offer(x);offer((h-1)*w+x)}
 for(let y=1;y<h-1;y++){offer(y*w);offer(y*w+w-1)}
 while(head<tail){
  const i=queue[head++],x=i%w,y=Math.floor(i/w),k=i*4,a=rgba[k+3]
  const lo=Math.min(rgba[k],rgba[k+1],rgba[k+2]),hi=Math.max(rgba[k],rgba[k+1],rgba[k+2])
  if(lo>185&&hi-lo<48){const t=Math.max(0,(a-215)/27);rgba[k+3]=a*t*t*.72}
  else if(a<14)rgba[k+3]=0
  else rgba[k+3]=a*.8
  if(x)offer(i-1);if(x+1<w)offer(i+1);if(y)offer(i-w);if(y+1<h)offer(i+w)
 }
}
function detailedUnit(g,nation,axis,bow){
 // The front, rear and east cells are a single authored character set.
 // The old west-only profile sheet depicts a different helmet/face/kit.
 // Mirror the same east cell instead of switching character when turning.
 const page=nation>>2,sheet=detailSheets[page]
 if(!sheet?.naturalWidth)return false
 const row=nation%4,col=3*Number(bow)+(axis===3?0:axis===2?1:2)
 // Both atlases use square cells with artwork registered at the same baseline.
 g.save()
 if(axis===0)g.scale(-1,1)
 g.imageSmoothingQuality='high'
 g.drawImage(sheet,col*256,row*256,256,256,-36,-36,72,72)
 g.restore()
 // The matte used to be amplified by repeated self-overdraw, leaving a
 // striking white fringe and rectangular corners on several troops. Keep
 // the original opaque character; restricted file:// readback has the
 // bounded alpha-only fallback instead of re-amplifying the fringe.
 if(page===0){
  g.save();g.resetTransform()
  let cleaned=false
  try{const im=g.getImageData(0,0,g.canvas.width,g.canvas.height);if(im?.data){detailMattePixels(im.data,g.canvas.width,g.canvas.height);g.putImageData(im,0,0);cleaned=true}}catch{}
  if(!cleaned){
   g.globalCompositeOperation='destination-in'
   for(let i=0;i<3;i++)g.drawImage(g.canvas,0,0)
   g.globalCompositeOperation='source-over';g.drawImage(g.canvas,0,0)
  }
  g.restore()
 }
 return true
}
function uniform(g,u,axis,nation){
 if(drawWildsArt(g,wildsUnitArt(u),axis,-37,-37,74))return true
 const regular=u.guard&&u.skin>=18&&u.skin<42
 if(regular&&(u.role===0&&nation!==6||u.role===1&&classOf(u)===1)&&detailedUnit(g,nation,axis,u.role===1))return true
 // Recruit sheets are selected in portraitView after specialist overrides.
 if(!u.engine&&u.skin>=74)return false
 const native=(u.guard||u.boss)&&u.skin>=18&&u.skin<42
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
 return true
}
// Keep the profile fallback for legacy skins and pending downloads.
function portraitView(g,u,axis){
 const id=u.skin-74
 if(axis>=2&&id>=0&&id<56&&recruitTurns[axis-2].naturalWidth){
  g.drawImage(recruitTurns[axis-2],id%7*160,Math.floor(id/7)*160,160,160,-35,-35,70,70)
  return
 }
 g.save()
 if(axis===2)g.scale(-.79,1)
 else if(axis===3)g.scale(.86,1)
 else if(axis===0)g.scale(-1,1)
 portrait(g,u.skin??u.i,-35,-35,70)
 g.restore()
}
function miniature(u,size=76,role=classOf(u),nativeArt=hasWildsArt(u)){
 const nation=u.nation??u.banner??(u.o===1?faction:enemy)
 const axis=u.heading==='north'?2:u.heading==='south'?3:Number(u.face>0)
 const side=size===228?228:size===152?152:76,scale=side/76
 const uniformKey=((((u.skin??u.i)*16+nation)*8+role)*2+Number(!!u.guard))*8+axis*2+Number(u.face>0)
 const baseKey=uniformKey*3+scale-1,key=nativeArt?-baseKey-1:baseKey
 const cached=atlasCache.get(key)
 if(cached){
  // Refresh only the close-up entries; overview lookups stay cheap.
  if(side>76)atlasCache.touch(key)
  return cached
 }
 const im=document.createElement('canvas');im.width=im.height=side
 const g=im.getContext('2d')
 g.translate(side/2,side/2);if(scale!==1)g.scale(scale,scale)
 if(side>76)g.imageSmoothingQuality='high'
 if(u.engine){
 g.scale(u.face,1);siegeSprite(g,nation,-37,-37,74)
 return finishMiniature(key,im,g,nation,!!siegeAtlas.naturalWidth)
 }
 if(uniform(g,u,axis,nation))return finishMiniature(key,im,g,nation)
 const ready=!!(sheet.naturalWidth&&folk.naturalWidth&&newArt.naturalWidth&&nationals.naturalWidth&&(u.skin<74||u.skin==null||hosts.naturalWidth))
 if(!ready&&(axis===2||axis===3)){
  drawAxial(g,u,nation,axis===2)
  return finishMiniature(key,im,g,nation,false)
 }
 g.shadowColor='#241e2659';g.shadowBlur=1.2*scale
 g.filter='brightness(1.2) saturate(1.16)'
 portraitView(g,u,axis)
 return finishMiniature(key,im,g,nation,ready)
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
function bootLift(phase,run){
 const t=Math.max(0,phase)
 return t*t*(3-2*t)*(run?.16:.115)
}
// Foot-local pose accents. Columns: breath, weight transfer, anticipation,
// release, extension and delayed follow-through. Never advance a second clock.
const rankDynamics=[
 [.017,.042,-.10,.14,.040,.08], // infantry
 [.014,.031,.045,-.13,-.022,-.06], // bow
 [.015,.033,-.075,.16,.027,.045], // lance
 [.011,.052,-.048,.075,-.036,.035], // shield
 [.014,.065,-.062,.10,.035,.07], // mount
 [.024,.026,-.072,.056,.085,.09], // casting
 [.004,.022,.016,-.097,-.042,-.05], // carriage
 [.020,.024,-.043,.035,.068,.055], // support
 [.009,.058,-.094,.115,-.058,.095], // giant
 [.012,.036,-.056,.092,-.041,.06] // heavy
]
function rankAccent(p,u,role,pace,run,wind,release){
 if(p.quiet){p.pitch=p.stretch=p.lag=0;return p}
 const nation=u.nation??u.banner
 const mounted=role===4||u.guard&&u.role===2&&(nation===0||nation===2||nation===3)
 const kind=u.engine?6:u.frostTroll||u.boss?8:mounted?4:
  role===0&&u.range>22?1:u.guard&&u.role===2?9:role
 const a=rankDynamics[kind]||rankDynamics[0]
 const move=pace*p.blend,idle=(1-p.blend)*p.idle
 const trailing=move?Math.cos(p.beat)*move:0
 const weight=kind===4?trailing*(1+.48*p.stride):kind===6?2*p.stride*trailing:trailing
 // The same release envelope as the projectile, with a smaller counter-swing
 // on the way back to rest. Damage compresses independently of the attack.
 const rebound=4*release*(1-release),hurt=clamp((u.hit||0)/.15,0,1)
 p.pitch=idle*a[0]*.65+weight*a[1]*(run?1.32:.82)+wind*a[2]+(release-.36*rebound)*a[3]-hurt*.052
 p.stretch=idle*a[0]+(2*p.stride*p.stride-1)*move*a[0]*(run?1.65:1)
  +a[4]*(release-.22*rebound)-wind*.022-hurt*.046
 p.lag=(weight*(run?.85:.52)+idle*.26+rebound-wind*.48)*a[5]
 return p
}
// Decorative marching dust is sampled evenly from the depth-sorted army.
// A hard budget means a 1,250-unit battle cannot flood a phone with puffs.
function rankDustSample(index,count,preset,mobile){
 const cap=preset==='High'?(mobile?32:64):preset==='Medium'?(mobile?14:24):0
 const budget=Math.min(cap,count)
 return count>0&&budget>0&&Math.floor((index+1)*budget/count)>Math.floor(index*budget/count)
}
function paintRankDust(u){
 const phase=Number.isFinite(u.phase)?u.phase:0,puff=((time*2.2+phase)%1+1)%1
 const x=u.x-(u.dirX??u.face)*(2+4*puff),y=u.y-(u.dirY||0)*(2+4*puff)-puff*2
 c.save();c.globalAlpha=(u.ride>=1.5?.6:.42)*(1-puff)
 // Reuse cached soft biome material instead of a hard opaque ellipse or
 // allocating a gradient for every footstep.
 bloomSpot(c,x,y,1.9+2.7*puff,1.15+1.6*puff,geology[landAt(u.x,u.y)][2])
 c.restore()
}
function drawRanks(){
 drawn=0
 const right=view.x+640/view.z+14,bottom=view.y+332/view.z+21
 const list=team.filter(u=>u.x>=view.x-14&&u.x<=right&&u.y>=view.y-5&&u.y<=bottom&&!sheltered(u)&&u.hp>0&&seen(u)).sort((a,b)=>a.y-b.y)
 // Interleave sprites by ground contact. Keep original indices for selections.
 const sites=nodes.map((a,i)=>({a,i,foot:a.y+(a.ruin?0:a.castle?8:5)})).sort((a,b)=>a.foot-b.foot)
 const demo=pilot(),motion=pilotMotion(),animated=demo&&motion,light=sceneLighting(typeof ambientClock==='function'?ambientClock():time,motion&&quality.value!=='Low')
 const cssScale=(map.clientWidth||640)*view.z/640
 const pixelScale=map.width*view.z/640,spriteQuality=troopTextureFilter(quality.value,pixelScale,list.length,view.z,touchPlots.matches)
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
 const shade=light.dx*1.5,poseScratch={layers:list.length<=(touchPlots.matches?56:96)||view.z>=2,head:list.length<=(touchPlots.matches?24:40)&&view.z>=1.4},layeredShadows=quality.value==='High'&&list.length<=(touchPlots.matches?72:120)
 c.imageSmoothingQuality=spriteQuality
 let rankIndex=0
 for(let u of list){
 const index=rankIndex++
 paintUntil(u.y)
 let k=colors[u.o]
 const nation=u.nation??u.banner??(u.o===1?faction:enemy)
 const z=troopDisplaySize(u,nation,cssScale,touchPlots.matches,troopPacked(u))
 const pace=u.frozen>time||!Number.isFinite(u.pace)?0:clamp(u.pace,0,1)
 const walking=pace>.05,role=classOf(u),running=walking&&(u.haste>time||u.speed>=40||u.retreat)
 const cycle=u.engine?.05:role===4?.38:running?.31:.21
 const quiet=!motion||u.frozen>time
 const pose=troopMotionPose(u.phase,u.gait,typeof ambientClock==='function'?ambientClock():time,role,quiet?0:pace,cycle,u.engine,quiet,quiet,poseScratch)
 const {beat,rise}=pose
 const age=time-(u.lastAttack??-1)
 const prep=time-u.aimTime<.08&&u.cd>0?clamp(1-u.cd/(role===1?.32:.2),0,1):0
 const wind=pose.quiet?0:prep*prep*(3-2*prep)
 const recovery=u.engine?.48:role===1?.21:.34
 const thrust=!pose.quiet&&age>=0&&age<recovery?Math.cos(age/recovery*Math.PI*.5)**2:0
 const reach=(u.range>=28?-.38:role===2?1.55:1.04)*thrust-wind*.45
 // Brief settling after the existing thrust, before returning to stance.
 const settle=!pose.quiet&&quality.value==='High'&&age>recovery*.56&&age<recovery?
  Math.sin(Math.PI*(age/recovery-.56)/.44)*(u.engine?.29:role===2?.23:.14):0
 const impact=pose.quiet?0:clamp(u.hit/.15,0,1)
 const aimX=u.aimX??u.face,aimY=u.aimY||0
 const sway=walking&&!pose.quiet?pose.stride*pace*(animated?.32:.16)+(motion?(u.laneShift||0):0):0
 // Footed sprites no longer translate their entire silhouette (including
 // both boots) upward or off the world anchor for each authored stride.
 // The rig moves the body/weapon above its grounded support phase instead.
 const grounded=typeof footedActor==='function'&&footedActor(u)
 let x=grounded?u.x:u.x+aimX*(reach-settle-impact*.58)-(u.dirY||0)*sway
 let y=grounded?u.y:u.y-rise+aimY*((reach-settle)*.86-impact*.46)+(u.dirX||0)*sway*.45
 let on=picked.has(u.id)||selected==u
 if(animated&&walking&&u.moving)stepMark(u,beat)
 if(!demo&&!quiet&&walking&&rankDustSample(index,list.length,quality.value,touchPlots.matches)&&Math.abs(u.y-waterY(u.x))>10)paintRankDust(u)
 if(u.royalBoss){
  royalBossAura(u)
  if(quality.value!=='Low'){
   contactShadow(c,u.x-4,u.y-.6,5,1.85)
   contactShadow(c,u.x+4,u.y-.6,5,1.85)
  }
 }
 if(quality.value!=='Low'&&list.length<180){
  actorShadow(c,u.x,u.y+.12,z*.72,z*.25,light,layeredShadows)
 }else{
  c.fillStyle='#120e10a0';c.beginPath();c.ellipse(u.x+shade,u.y,z*(animated?.53-rise*.07:.5),z*.17,0,0,7);c.fill()
 }
 const marker=troopMarkerSize(u)
 c.fillStyle='#0a1119';c.fillRect(u.x-marker*.41,u.y-.25,marker*.82,1.45)
 c.fillStyle=on?'#fff5a8':k;c.fillRect(u.x-marker*.34,u.y,marker*.68,on?1.2:.68)
 if(u.protect>time||u.frozen>time){
 c.strokeStyle='#abedff';c.lineWidth=.55
 c.beginPath();c.arc(x,y-z*.5,z*.64+pose.swing*.45,0,7);c.stroke()
 }
 const nativeArt=hasWildsArt(u),im=miniature(u,troopTextureSize(quality.value,z*pixelScale,view.z,list.length,touchPlots.matches),role,nativeArt)
 if(u.hit>0)c.globalAlpha=.72
 if(quality.value!=='High'&&list.length>(quality.value==='Low'?42:110)&&view.z<1.6&&!on&&!wind&&!thrust&&u.hit<=0&&!u.veterancy){
 // Keep a planted foot and a moving foot without rotating hundreds of canvases.
 const step=walking&&!pose.quiet?pace*pose.stride:0
 if(walking&&!u.engine&&!nativeArt){
  c.fillStyle='#37251d'
  c.fillRect(x-1.3+step,y-.8+Math.min(0,step),1.2,1.3)
  c.fillRect(x+.1-step,y-.8-Math.max(0,step),1.2,1.3)
 }
 const height=z-Math.abs(step)*.42
 const top=grounded?y-height*(im.footAnchor??1):y-z
 c.drawImage(im,x-z/2+step*.18,top,z,height)
 }else drawFighter(u,im,x,y,z,role,walking&&!pose.quiet,running,beat,thrust,wind,pace,rise,pose,nativeArt)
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
 if(prev&&dt>=0&&dt<.6&&(typeof pilotMotion==='function'?pilotMotion():!quieterMotion.matches)){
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
 const previous=badgeHistory,cssScale=(map.clientWidth||640)*view.z/640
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
 const u=b.unit,site=nodes[b.site],sealScale=badgeVisualScale(!!site,cssScale),nation=u.nation??u.banner??(u.o===1?faction:enemy)
 const base=site?bannerPoint(site):{x:b.x/b.count,y:b.y-troopDisplaySize(u,nation,cssScale,touchPlots.matches,troopPacked(u))-10*sealScale-3.2}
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
 c.save();c.translate(b.x,b.y);c.scale(sealScale,sealScale)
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
