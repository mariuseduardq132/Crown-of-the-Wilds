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
 if(u.boss)return bossVisual(u)?(u.royalBoss?35:25):(u.royalBoss?27:19)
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
// Full painted sheets are loaded only for encountered actors. The pool bounds
// app-owned decoded texels and refuses to churn when all resident sheets are active.
const authoredAtlasNames=new Set(['leviathan-walk','leviathan-cast','glass-fang-walk','ordinary-scorpion-walk','leviathan-front-walk','leviathan-rear-walk','human-swordsman-walk','human-swordsman-action','human-swordsman-front-walk','human-swordsman-rear-walk','ordinary-scorpion-front-walk','ordinary-scorpion-rear-walk','elf-lancer-walk','elf-lancer-action','elf-lancer-front-walk','elf-lancer-rear-walk','glass-fang-front-walk','glass-fang-rear-walk'])
const authoredAtlasPool=new Map(),authoredAtlasFailed=new Set(),authoredAtlasCost=912*456*4,authoredAtlasBudget=16*1024*1024
function authoredAtlas(name,now=Date.now()){
 if(!authoredAtlasNames.has(name)||authoredAtlasFailed.has(name))return null
 const hit=authoredAtlasPool.get(name)
 if(hit){hit.used=now;return hit.image}
 if((authoredAtlasPool.size+1)*authoredAtlasCost>authoredAtlasBudget){
  let oldest=null
  for(const [key,entry] of authoredAtlasPool)if(now-entry.used>8000&&(!oldest||entry.used<oldest[1].used))oldest=[key,entry]
  if(!oldest)return null
  oldest[1].image.onload=oldest[1].image.onerror=null
  authoredAtlasPool.delete(oldest[0])
 }
 const image=new Image(),entry={image,used:now}
 authoredAtlasPool.set(name,entry)
 image.fetchPriority='low'
 image.onload=()=>{dirty=true;if(typeof loop==='function')loop.still=false}
 image.onerror=()=>{authoredAtlasFailed.add(name);authoredAtlasPool.delete(name)}
 image.src='assets/models/units/'+name+'.webp'
 return image
}
function authoredAtlasReady(name){const im=authoredAtlas(name);return !!im&&im.naturalWidth===912&&im.naturalHeight===456}
function warmAuthoredPose(u,design,axis){
 if(design.id===5){authoredAtlas(axis===2?'leviathan-rear-walk':axis===3?'leviathan-front-walk':'leviathan-walk');if(axis<2)authoredAtlas('leviathan-cast')}
 else if(design.id===2)authoredAtlas(u.boss?authoredGlassSheet(axis):authoredScorpionSheet(axis))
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
// Named champions have a visual identity separate from ordinary recruits and
// from their serialized combat record. Reuse our original directional painted
// character atlas, with individually authored material surfaces and relief.
const bossVisuals={
 'Thornheart':{id:0,source:[0,2],material:['#454025','#8b7545','#d4bf7b'],trim:'#9bae53',gleam:'#ffe6a0',name:'bark and living thorns'},
 'Winter Maw':{id:1,source:[0,5],material:['#253c54','#719cba','#e4faff'],trim:'#8ed2ef',gleam:'#f0ffff',name:'frosted silver and ice fangs'},
 'Glass Fang':{id:2,source:[0,8],material:['#245e68','#62c0be','#e8ffff'],trim:'#f0ba62',gleam:'#b8fff2',name:'desert amber and faceted glass'},
 'Mire King':{id:3,source:[0,11],material:['#293c2b','#70834b','#b4bc78'],trim:'#8b8855',gleam:'#d2dc92',name:'marsh moss and tarnished bronze'},
 'Ash Titan':{id:4,source:[1,8],material:['#29232c','#66565c','#aaa2a0'],trim:'#f17a25',gleam:'#ffd278',name:'ash-covered basalt and ember fissures'},
 'Leviathan':{id:5,source:[2,4],material:['#173d4a','#397e94','#a0d8d0'],trim:'#58bbc5',gleam:'#c9fcf1',name:'iridescent sea scales and coral fins'},
 'Ruby Talon':{id:6,source:[1,6],material:['#4e223b','#b43d59','#fa9c91'],trim:'#c95a70',gleam:'#ffd9c8',name:'ruby crystal and gilded talons'},
 'The Last Oracle':{id:7,source:[1,10],material:['#292b52','#535b91','#b9c9f4'],trim:'#b4a7de',gleam:'#f1e6bd',name:'midnight star silk and aged silver'},
 'Varkhul':{id:8,source:[0,11],material:['#211e2c','#4c3b59','#ac91c2'],trim:'#8350ae',gleam:'#e3b9ff',name:'obsidian, amethyst and the broken crown'},
 'Morga':{id:9,source:[1,3],material:['#29464a','#527c77','#a8c5ad'],trim:'#bc8952',gleam:'#f4d09a',name:'tarnished copper and the abbey bell'},
 'Seneth':{id:10,source:[0,10],material:['#32293f','#6f587d','#b2a2bb'],trim:'#bf9c73',gleam:'#f1d7a1',name:'contour-map cloth and brass compass'}
}
function bossVisual(u){return u.boss===true&&Object.hasOwn(bossVisuals,u.title)?bossVisuals[u.title]:null}
function bossRgb(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]}
function bossMaterialPixels(data,w,h,design){
 const [low,mid,high]=design.material.map(bossRgb),id=design.id
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  const r=data[k],g=data[k+1],b=data[k+2],a=data[k+3],yn=y/h,xn=x/w
  if(a<30||yn<.055||yn>.94)continue
  const l=(r*3+g*5+b*2)/10,spread=Math.max(r,g,b)-Math.min(r,g,b)
  const green=g>r*1.06&&g>b*1.07,blue=b>r*1.07&&b>g*.96,purple=r>g*1.11&&b>g*1.07,red=r>g*1.19&&r>b*1.15,gold=r>g*1.07&&g>b*1.22,metal=spread<52
  // Material masks follow the source paints, not a global colour filter.
  // Skin, faces, light specular edges and boots retain their authored value.
  let amount=0,grain=0
  switch(id){
   case 0:amount=yn>.15&&metal?.64:green?.15:0;grain=Math.sin(xn*112+Math.sin(yn*24)*1.4)*2.4;break
   case 1:amount=blue||metal&&l<175?.45:0;grain=Math.sin((xn+yn*.7)*80)*1.2;break
   case 2:amount=gold&&yn>.15&&yn<.88?.53:purple?.26:0;grain=Math.sin(xn*45+yn*32)*3.2;break
   case 3:amount=purple||red?.70:metal&&l<160?.28:0;grain=Math.sin(xn*91)*Math.cos(yn*105)*3.6;break
   case 4:amount=metal&&l<145?.38:0;grain=Math.sin(xn*97+yn*117)*2.7;break
   case 5:amount=green||blue?.46:0;grain=Math.sin(yn*104+Math.sin(xn*57)*2)*2.6;break
   case 6:amount=red&&yn<.85?.72:gold&&yn>.35?.22:0;grain=Math.sin(xn*50+yn*70)*2.4;break
   case 7:amount=yn>.28&&metal&&l>108?.74:blue?.26:0;grain=Math.sin(xn*84)*1.5;break
   case 8:amount=purple||red?.75:metal&&l<185?.55:0;if(yn>.23&&yn<.42&&Math.abs(xn-.5)<.14&&purple)amount=.92;grain=Math.sin(xn*73+yn*38)*2.2;break
   case 9:amount=green||blue?.36:metal&&yn>.4?.26:0;grain=Math.sin(xn*64)*1.8;break
   case 10:amount=purple?.58:metal&&yn>.3?.16:0;grain=Math.sin(xn*88)*1.7;break
  }
  // Do not repaint high white edge highlights or translucent antialias.
  amount*=Math.min(1,Math.max(0,(a-45)/120))*Math.min(1,Math.max(0,(255-l)/45))
  if(amount<=0)continue
  const t=l<128?l/128:(l-128)/127,from=l<128?low:mid,to=l<128?mid:high
  for(let c=0;c<3;c++){const original=data[k+c],target=from[c]+(to[c]-from[c])*t+grain;data[k+c]=original+(target-original)*amount}
 }
}
function bossPolygon(g,points,fill,edge='#211920',width=.64){
 g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
}
function bossGradient(g,x,y,xx,yy,colors){const a=g.createLinearGradient(x,y,xx,yy);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function bossFacet(g,x,y,w,h,design,turn=0){
 // A tiny inset mineral relief: softer beveled facets rather than an icon
 // outline stamped over the detailed painted source.
 g.save();g.translate(x,y);g.rotate(turn);g.scale(.82,.82);g.globalAlpha=.78
 bossPolygon(g,[[0,-h],[w,0],[0,h],[-w,0]],bossGradient(g,-w,-h,w,h,[design.gleam,design.trim,design.material[0]]),design.material[0]+'90',.34)
 bossPolygon(g,[[0,-h],[w,0],[0,h],[0,0]],bossGradient(g,0,-h,w,h,[design.trim+'20',design.material[0]+'b0']),null)
 bossPolygon(g,[[0,-h],[0,0],[-w,0]],bossGradient(g,-w,-h,0,0,[design.gleam+'c0',design.trim+'25']),null)
 g.beginPath();g.moveTo(-w*.85,-.06*h);g.lineTo(0,-h*.92);g.lineTo(w*.55,-h*.30);g.strokeStyle=design.gleam+'ae';g.lineWidth=.5;g.stroke();g.restore()
}
function bossEtch(g,points,tone,width=.9){
 g.save();g.globalAlpha=.82;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle='#271d2477';g.lineWidth=width+.45;g.stroke();g.strokeStyle=tone;g.lineWidth=width*.78;g.stroke();g.restore()
}
// Large individual shapes remain readable at actual game zoom. The relief is
// clipped to mapped armor surfaces except small authored crown/antler edges.
function bossRelief(g,design,axis,size){
 g.save();g.resetTransform();g.scale(size/76,size/76);g.lineCap=g.lineJoin='round'
 const id=design.id,s=axis===0?-1:1,side=axis<2,back=axis===2,cx=side?38+s*5:38,face=side?cx+s*2:cx,body=side?38+s*3:38
 g.globalCompositeOperation='source-atop'
 switch(id){
  case 0:{
   const shield=side?body+s*8:back?body:body+10
   for(const dir of [-1,1]){bossEtch(g,[[shield,53],[shield+dir*6,44],[shield+dir*8,40]],'#b3bd6a',1.05);bossEtch(g,[[shield+dir*5,46],[shield+dir*9,46]],'#d9d595',.72)}
   bossFacet(g,shield,46,2.8,4.3,design);break}
  case 1:{
   for(const d of [-1,1])bossFacet(g,cx+d*(side?6:10),32,2.8,6,design,d*.34)
   bossEtch(g,[[body-6,44],[body,40],[body+6,44],[body,50],[body-6,44]],'#b7deef',.67);break}
  case 2:{
   for(const d of [-1,1])bossFacet(g,body+d*12,side?44:50,4.5,7,design,d*.54)
   bossFacet(g,body,37,3,5,design);bossFacet(g,side?body-s*13:body,19,2.1,3.5,design);break}
  case 3:{
   for(let i=0;i<11;i++){const d=i%2?1:-1,x=body+d*(9+(i*7%8)),y=31+(i*11%16);g.fillStyle=i%3?'#6e8c44b0':'#b8b97d99';g.beginPath();g.ellipse(x,y,1.5+i%3*.3,.9+i%2*.5,d*.6,0,7);g.fill()}
   bossEtch(g,[[body-9,46],[body,51],[body+9,45]],'#a7ba6a',1.25);bossFacet(g,body,46,2.8,4,design);break}
  case 4:{
   for(const d of [-1,1])bossEtch(g,[[body+d*18,30],[body+d*12,37],[body+d*14,43],[body+d*6,49]],'#ffb54a',1.55)
   bossFacet(g,body,41,3,4,design);break}
  case 5:{
   for(let row=0;row<4;row++)for(let col=-1;col<=1;col++){let x=body+col*5+(row%2)*2,y=39+row*4;g.strokeStyle=row%2?'#c9fcf19b':'#58bbc5c2';g.lineWidth=.95;g.beginPath();g.arc(x,y,2.7,.10,Math.PI-.10);g.stroke()}
   bossFacet(g,body,37,2.3,3.6,design);break}
  case 6:{
   for(const d of [-1,1])bossFacet(g,body+d*10,32,4,6,design,d*.36)
   bossFacet(g,body,42,4.3,6,design);bossEtch(g,[[body-6,53],[body-2,59],[body+2,54],[body+5,59]],'#ffe2ae',1.2);break}
  case 7:{
   const stars=[[body-8,43],[body-1,49],[body+8,44],[body+4,57],[body-7,61]]
   for(let i=0;i<stars.length-1;i++)bossEtch(g,[stars[i],stars[i+1]],'#b9c9f4',.55)
   for(const [x,y] of stars){g.fillStyle='#ffe9b7';g.beginPath();g.arc(x,y,1.25,0,7);g.fill()}
   bossFacet(g,body,39,3,5,design);break}
  case 8:{
   if(!back){for(const d of [-1,1])if(!side||d===s){g.fillStyle='#e3b9ffb8';g.beginPath();g.ellipse(face+d*3,23.6,1.1,.45,d*.15,0,7);g.fill()}}
   bossFacet(g,body,40,3.5,5.4,design);bossEtch(g,[[body-11,37],[body-5,43],[body,39],[body+5,43],[body+11,37]],'#967ab9',.85);break}
  case 9:{
   const y=42,x=body;bossEtch(g,[[x-6,33],[x,39],[x+6,33]],'#c9a066',1.2)
   bossPolygon(g,[[x-2,38],[x+2,38],[x+3,44],[x+5,46],[x-5,46],[x-3,44]],bossGradient(g,x-4,38,x+4,46,['#f9df9f','#b77c38','#684223']),'#432d23',.9)
   g.fillStyle='#f2c47e';g.beginPath();g.arc(x,47,1.4,0,7);g.fill();break}
  case 10:{
   for(let i=0;i<3;i++){const y=44+i*5;bossEtch(g,[[body-10,y],[body-3,y-2],[body+4,y+1],[body+10,y-1]],'#c6ac8e',.7)}
   g.fillStyle=bossGradient(g,body-4,34,body+4,42,['#d4bc86','#6d5a43','#493b31']);g.strokeStyle='#b99c6b';g.lineWidth=.7;g.beginPath();g.arc(body,38,3.9,0,7);g.fill();g.stroke();bossPolygon(g,[[body,34.8],[body+1,38],[body,41.1],[body-1,38]],'#ddc296','#654b39',.25);g.beginPath();g.arc(body,38,2.8,0,Math.PI*2);g.strokeStyle='#e3cba07a';g.lineWidth=.35;g.stroke();break}
 }
 // Small fitted crown/fang relief, not an aura or a floating text badge.
 if([0,1,3,5,6,8].includes(id)){
  const y=id===8?13:15,w=side?6:9
  if(id===0||id===3){for(const d of [-1,1]){if(side&&d!==s)continue;bossEtch(g,[[cx+d*4,y+4],[cx+d*w,y-1],[cx+d*(w+3),y-5]],design.trim,1.0);bossEtch(g,[[cx+d*w,y-1],[cx+d*(w+3),y+1]],design.gleam,.6)}}
  else{for(const d of [-1,1]){if(side&&d!==s)continue;bossFacet(g,cx+d*w,y,1.8,4,design,d*.35)}bossFacet(g,cx,y-1,2.6,4,design)}
 }
 g.restore()
}
function drawBossAtlas(g,design,axis){
 const [page,id]=design.source,sheet=marchArt[page]
 if(!sheet?.naturalWidth)return false
 const row=Math.floor(id/2),col=id%2*3+(axis===3?0:axis===2?1:2),cuts=[[0,207,421,626,836,1023,1254],[0,202,415,625,832,1032,1254],[0,201,414,626,828,1046,1254]][page]
 const left=page===2&&row===1&&col===2?394:col*209,right=page===2&&row===1&&col===1?394:(col+1)*209
 g.save();if(axis===0)g.scale(-1,1);g.imageSmoothingQuality='high';g.drawImage(sheet,left+1,cuts[row]+1,right-left-2,cuts[row+1]-cuts[row]-2,-37,-37,74,74);g.restore();return true
}
// Shape-local modeled light: existing painted metal, wood, scales and cloth
// gain illuminated bevels and darker recesses, not a global brightness wash.
// Alpha is untouched; this happens once on the same cold miniature cache.
function bossFormPixels(data,w,h,design){
 const src=new Uint8ClampedArray(data),r=Math.max(1,Math.round(w/110)),step=r*4,vertical=step*w
 const lum=k=>(src[k]*3+src[k+1]*5+src[k+2]*2)/10
 for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
  const k=(y*w+x)*4,a=src[k+3];if(a<88)continue
  const l=lum(k),le=src[k-step+3],ri=src[k+step+3],up=src[k-vertical+3],dn=src[k+vertical+3]
  const topLight=(a-up)/255,leftLight=(a-le)/255,rightShade=(a-ri)/255,bottomShade=(a-dn)/255
  const ridge=(le>96&&ri>96?(lum(k-step)-lum(k+step))*.13:0)+(up>96&&dn>96?(lum(k-vertical)-lum(k+vertical))*.15:0)
  let relief=Math.max(-7,Math.min(9,ridge))+Math.max(0,topLight)*7+Math.max(0,leftLight)*6-Math.max(0,rightShade)*4-Math.max(0,bottomShade)*6
  if(le>150&&ri>150&&up>150&&dn>150){const local=(lum(k-step)+lum(k+step)+lum(k-vertical)+lum(k+vertical))*.25;relief+=Math.max(-5,Math.min(6,(l-local)*.19))}
  // Keep warm molten fissures, bright eyes and tiny pale trim authentic.
  if(l>218||design.id===4&&src[k]>src[k+1]*1.4&&src[k]>130)relief*=.35
  const gain=relief*(a/255)
  data[k]=src[k]+gain*(gain>0?1.05:1);data[k+1]=src[k+1]+gain*(gain>0?.97:1);data[k+2]=src[k+2]+gain*(gain>0?.85:1)
 }
}
const bossFeetFallback=[[.9693,.9693,.9649,.9649],[.9737,.9737,.9693,.9737],[.9211,.9211,.9518,.9605],[.9386,.9386,.9386,.9386],[.9474,.9474,.9474,.943],[.9561,.9561,.9561,.9605],[.9518,.9518,.9561,.9649],[.9254,.9254,.9254,.9386],[.9386,.9386,.9386,.9386],[.9561,.9561,.9649,.9825],[.9386,.9386,.9386,.943]]
// Perspective-projected silhouette from the actual facing. The feet are the
// origin; the head projects further toward lower-right, following key light.
const bossProjectionCache=new WeakMap()
function bossProjection(im){
 if(bossProjectionCache.has(im))return bossProjectionCache.get(im)
 const mask=document.createElement('canvas'),tile=document.createElement('canvas');mask.width=tile.width=128;mask.height=tile.height=64
 const g=mask.getContext('2d'),anchor=im.footAnchor??1
 g.translate(50,18);g.transform(.88,0,-.38,-.27,0,0);g.drawImage(im,-40,-80*anchor,80,80);g.resetTransform();g.globalCompositeOperation='source-in';g.fillStyle='#201720b8';g.fillRect(0,0,128,64)
 const b=tile.getContext('2d')
 for(const [x,y] of [[-3,0],[3,0],[0,-2],[0,2],[-2,-1],[2,1]]){b.globalAlpha=.105;b.drawImage(mask,x,y)}
 b.globalAlpha=.58;b.drawImage(mask,0,0);bossProjectionCache.set(im,tile);return tile
}
function namedBossShadow(g,u,z,light,im,preset){
 const scale=z/80
 if(preset!=='Low'){
  g.save();g.globalAlpha*=.72+Math.min(.25,Math.max(0,light.cast||0)*.25);g.drawImage(bossProjection(im),u.x-50*scale,u.y-18*scale,128*scale,64*scale);g.restore()
  contactShadow(g,u.x-z*.145,u.y-.03,z*.17,z*.065)
  contactShadow(g,u.x+z*.145,u.y-.03,z*.17,z*.065)
 }else contactShadow(g,u.x,u.y,z*.32,z*.088)
}
// Preserve the authored antialias close to real sprite pixels but discard
// isolated almost-transparent specks left by adjacent baked atlas cells.
function cleanBossMatte(data,w,h){
 const r=Math.max(2,Math.round(w/76));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,a=data[k+3];if(!a||a>=35)continue;let supported=false;for(let dy=-r;dy<=r&&!supported;dy++)for(let dx=-r;dx<=r;dx++){const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;if(data[(yy*w+xx)*4+3]>=64){supported=true;break}}if(!supported)data[k+3]=0}
}
function finishBossMiniature(key,im,g,nation,design,axis){
 g.save();g.resetTransform()
 try{const a=g.getImageData(0,0,im.width,im.height);cleanBossMatte(a.data,im.width,im.height);bossMaterialPixels(a.data,im.width,im.height,design);bossFormPixels(a.data,im.width,im.height,design);g.putImageData(a,0,0)}
 catch(e){if(e.name!=='SecurityError'&&e.name!=='InvalidStateError')throw e;g.globalCompositeOperation='source-atop';g.fillStyle=design.material[1]+'45';g.fillRect(im.width*.18,im.height*.32,im.width*.64,im.height*.48)}
 // Keep the material inside the original painted armor and scale edges.
 // A separate stamped geometric relief would cross moving joint cuts.
 g.restore()
 // Apply existing inner-rim readability *after* material so dark named
 // champions remain legible against their own dark biome without a halo.
 readableMiniature(g,nation);im.footAnchor??=bossFeetFallback[design.id][axis];retainMiniature(key,im);return im
}
// Anatomical masks are authored in normalized coordinates of the 11 existing
// directional champion paintings. Rear art mirrors the frontal equipment;
// east/west use separate profile pivots, not the ordinary recruit skeleton.
// Part arrays are [mask center x,y, radii x,y, joint pivot x,y].
function bossJoint(cx,cy,rx,ry,px,py){return [cx,cy,rx,ry,px,py]}
function bossAnatomy(head,left,right,weapon,feet,tail=null,legs=null){return {head,left,right,weapon,feet,tail,legs}}
// Scorpion legs originate at the actual carapace, with alternating opposing
// pairs rather than rotating the whole creature. Front/rear and profile
// masks follow the original painted atlas anatomical silhouettes.
const scorpionFrontLegs=[bossJoint(.16,.60,.115,.22,.29,.45),bossJoint(.23,.68,.095,.20,.35,.49),bossJoint(.30,.73,.08,.17,.39,.55),bossJoint(.70,.73,.08,.17,.61,.55),bossJoint(.77,.68,.095,.20,.65,.49),bossJoint(.84,.60,.115,.22,.71,.45)]
const scorpionEastLegs=[bossJoint(.17,.65,.10,.19,.28,.49),bossJoint(.31,.72,.10,.22,.37,.53),bossJoint(.46,.77,.10,.19,.43,.57),bossJoint(.63,.75,.10,.19,.58,.57),bossJoint(.24,.62,.09,.16,.34,.47),bossJoint(.53,.67,.085,.16,.52,.52)]
const bossRigFront=[
 bossAnatomy(bossJoint(.51,.23,.19,.22,.51,.35),bossJoint(.29,.59,.16,.23,.38,.43),bossJoint(.71,.55,.18,.22,.61,.42),[bossJoint(.21,.73,.12,.28,.29,.59),0],[.40,.61,.66,.17]), // Thornheart sword/shield
 bossAnatomy(bossJoint(.51,.22,.19,.20,.51,.34),bossJoint(.28,.59,.16,.24,.36,.42),bossJoint(.72,.55,.18,.24,.62,.42),[bossJoint(.22,.74,.13,.25,.30,.59),0],[.40,.62,.67,.17]), // Winter Maw
 bossAnatomy(bossJoint(.50,.67,.16,.14,.50,.58),bossJoint(.26,.65,.24,.31,.37,.53),bossJoint(.74,.65,.24,.31,.63,.53),null,[.23,.77,.52,.21],bossJoint(.50,.25,.16,.26,.50,.47),scorpionFrontLegs), // Glass Fang claws and tail
 bossAnatomy(bossJoint(.50,.23,.21,.19,.50,.37),bossJoint(.22,.58,.23,.25,.33,.41),bossJoint(.78,.54,.18,.24,.66,.41),[bossJoint(.12,.43,.14,.26,.23,.55),0],[.34,.67,.69,.20]), // Mire King axe
 bossAnatomy(bossJoint(.51,.25,.21,.19,.51,.39),bossJoint(.24,.54,.22,.29,.34,.37),bossJoint(.77,.54,.22,.29,.67,.37),null,[.35,.65,.65,.21]), // Ash Titan fists
 bossAnatomy(bossJoint(.51,.22,.18,.22,.51,.36),bossJoint(.27,.49,.14,.24,.38,.38),bossJoint(.72,.56,.18,.23,.62,.42),[bossJoint(.24,.39,.105,.40,.26,.55),0],[.39,.63,.67,.18]), // Leviathan spear
 bossAnatomy(bossJoint(.51,.23,.24,.22,.51,.37),bossJoint(.29,.57,.17,.23,.38,.40),bossJoint(.73,.55,.18,.24,.62,.41),[bossJoint(.21,.75,.15,.24,.28,.59),0],[.37,.62,.68,.18]), // Ruby Talon blade
 bossAnatomy(bossJoint(.53,.23,.21,.24,.52,.39),bossJoint(.28,.50,.17,.24,.38,.41),bossJoint(.72,.58,.18,.24,.62,.43),[bossJoint(.23,.39,.125,.40,.28,.53),0],[.43,.61,.71,.15]), // Last Oracle staff
 bossAnatomy(bossJoint(.50,.23,.21,.19,.50,.37),bossJoint(.22,.58,.23,.25,.33,.41),bossJoint(.78,.54,.18,.24,.66,.41),[bossJoint(.12,.43,.14,.26,.23,.55),0],[.34,.67,.69,.20]), // Varkhul own painted axe
 bossAnatomy(bossJoint(.51,.23,.24,.24,.51,.37),bossJoint(.31,.57,.16,.24,.38,.42),bossJoint(.70,.57,.17,.23,.62,.41),[bossJoint(.82,.65,.18,.13,.70,.59),1],[.43,.61,.68,.16]), // Morga curved sword
 bossAnatomy(bossJoint(.52,.25,.20,.23,.52,.40),bossJoint(.29,.51,.17,.24,.38,.42),bossJoint(.72,.58,.18,.24,.62,.43),[bossJoint(.21,.40,.11,.40,.28,.56),0],[.40,.62,.72,.16]) // Seneth staff
]
const bossRigEast=[
 bossAnatomy(bossJoint(.62,.23,.17,.22,.59,.36),bossJoint(.43,.53,.19,.25,.44,.42),bossJoint(.72,.54,.17,.22,.58,.42),[bossJoint(.66,.73,.22,.14,.57,.60),0],[.37,.64,.68,.21]),
 bossAnatomy(bossJoint(.57,.22,.18,.22,.55,.35),bossJoint(.40,.52,.20,.25,.44,.42),bossJoint(.74,.54,.17,.23,.59,.42),[bossJoint(.65,.74,.22,.15,.54,.60),0],[.36,.63,.68,.21]),
 bossAnatomy(bossJoint(.69,.53,.17,.14,.60,.54),bossJoint(.75,.69,.24,.20,.57,.54),bossJoint(.48,.70,.21,.24,.45,.53),null,[.38,.66,.51,.23],bossJoint(.30,.25,.23,.29,.43,.47),scorpionEastLegs),
 bossAnatomy(bossJoint(.61,.23,.21,.20,.55,.37),bossJoint(.45,.55,.23,.27,.46,.42),bossJoint(.68,.55,.17,.24,.61,.43),[bossJoint(.75,.66,.25,.16,.62,.59),0],[.36,.62,.70,.21]),
 bossAnatomy(bossJoint(.63,.25,.21,.20,.56,.39),bossJoint(.46,.52,.23,.30,.47,.38),bossJoint(.70,.52,.19,.28,.62,.38),null,[.35,.65,.65,.22]),
 bossAnatomy(bossJoint(.57,.22,.21,.22,.54,.36),bossJoint(.47,.53,.19,.24,.46,.41),bossJoint(.68,.53,.15,.23,.59,.40),[bossJoint(.72,.42,.22,.34,.55,.54),0],[.36,.60,.66,.20],bossJoint(.21,.70,.23,.13,.43,.64)), // Leviathan visible profile tail
 bossAnatomy(bossJoint(.65,.23,.25,.22,.57,.37),bossJoint(.45,.53,.19,.25,.46,.41),bossJoint(.66,.53,.16,.22,.59,.42),[bossJoint(.76,.66,.22,.14,.57,.58),0],[.36,.63,.68,.20]),
 bossAnatomy(bossJoint(.53,.22,.24,.23,.51,.38),bossJoint(.46,.53,.19,.24,.46,.42),bossJoint(.65,.55,.16,.24,.61,.42),[bossJoint(.73,.35,.16,.35,.58,.54),1],[.39,.61,.70,.17]),
 bossAnatomy(bossJoint(.61,.23,.21,.20,.55,.37),bossJoint(.45,.55,.23,.27,.46,.42),bossJoint(.68,.55,.17,.24,.61,.43),[bossJoint(.75,.66,.25,.16,.62,.59),0],[.36,.62,.70,.21]),
 bossAnatomy(bossJoint(.62,.23,.25,.23,.55,.37),bossJoint(.43,.56,.17,.22,.43,.41),bossJoint(.64,.55,.16,.22,.57,.42),[bossJoint(.78,.62,.22,.14,.61,.57),1],[.36,.63,.69,.18]),
 bossAnatomy(bossJoint(.53,.25,.21,.23,.51,.40),bossJoint(.45,.53,.18,.24,.46,.43),bossJoint(.65,.56,.16,.23,.61,.43),[bossJoint(.73,.35,.16,.35,.58,.55),1],[.38,.60,.72,.17])
]
function mirrorBossJoint(p){return p?[1-p[0],p[1],p[2],p[3],1-p[4],p[5]]:null}
function mirrorBossPlan(plan){return bossAnatomy(mirrorBossJoint(plan.head),mirrorBossJoint(plan.right),mirrorBossJoint(plan.left),plan.weapon?[mirrorBossJoint(plan.weapon[0]),1-plan.weapon[1]]:null,[1-plan.feet[1],1-plan.feet[0],plan.feet[2],plan.feet[3]],mirrorBossJoint(plan.tail),plan.legs?plan.legs.map(mirrorBossJoint):null)}
const bossRigRear=bossRigFront.map((p,id)=>{
 const a=mirrorBossPlan(p)
 // Cloaks obscure hips in the authored rear images. Move only exposed lower
 // hems/boots and sleeves; a hidden sword is not invented behind a cape.
 if([0,1,3,6,8,9].includes(id))a.feet=[a.feet[0],a.feet[1],a.feet[2]+.045,a.feet[3]*.9]
 if([3,6,8,9].includes(id))a.weapon=null
 // A tail is genuinely visible curling below the rear Leviathan tabard.
 if(id===5)a.tail=bossJoint(.36,.86,.16,.105,.48,.68)
 return a
})
function bossRigPlan(id,axis){return axis===3?bossRigFront[id]:axis===2?bossRigRear[id]:axis===1?bossRigEast[id]:mirrorBossPlan(bossRigEast[id])}
function bossJointWeight(p,x,y){
 if(!p)return 0
 const dx=(x-p[0])/p[2],dy=(y-p[1])/p[3],t=Math.max(0,1-dx*dx-dy*dy)
 return t*t*(3-2*t)
}
// Visual distance only. Keep the common simulation gait (including save data)
// intact. An unseen boss consumes no paint frames and retains its foot phase.
const bossBeats=new WeakMap()
function bossStride(id){return id===2?10.5:id===4?15:id===5?13:id===7||id===10?10:11.5}
function noteBossTravel(u,distance){
 const design=bossVisual(u)
 if(!design||!(distance>0))return
 const angle=bossBeats.get(u)??u.gait??u.phase??0
 bossBeats.set(u,(angle+distance*2*Math.PI/(bossStride(design.id)*(u.royalBoss?1.4:1)))%(2*Math.PI))
}
// Linear counter-travel in stance, then a lifted return. Stagger the three
// visible scorpion legs so a new tip lands before the previous one lifts.
// These offsets are in 25-unit painting coordinates, not canvas pixels.
function bossStep(id,phase,group,sign){
 const stance=id===2?.375:.5,t=(phase+group/(id===2?3:2))%1
 const s=Math.max(0,(t-stance)/(1-stance)),swing=s*s*(3-2*s)
 const travel=sign*bossStride(id)/25*(stance/2-Math.min(stance,t)+stance*swing)
 const lift=16*s*s*(1-s)*(1-s)*(id===2?.075:id===4?.055:.085)
 return {travel,lift}
}
// Profile contact drawing. Keep the painted breastplate and shell registered
// throughout the cycle. The other seven cells vary the body and foot lengths.
// Axial cycles and the separate spell sheet still use the full original art.
const bossContactSheets=new WeakMap()
function bossContactImage(atlas,axis){
 let pair=bossContactSheets.get(atlas)
 if(!pair){pair=[];bossContactSheets.set(atlas,pair)}
 if(!pair[axis]){
  const im=document.createElement('canvas');im.width=im.height=228
  const g=im.getContext('2d')
  if(!axis){g.translate(228,0);g.scale(-1,1)}
  g.drawImage(atlas,0,0,228,228,0,0,228,228)
  im.contact=true;pair[axis]=im
 }
 return pair[axis]
}
// Boot outlines in the original east-facing paintings (228px reference).
// Keep cloaks, shield rims and hanging cloth out of the shin cuts.
const bossBootCuts=[
 [[85,177,[[50,192],[74,170],[93,169],[93,195],[106,225],[48,225]]],[148,179,[[122,180],[142,170],[160,187],[188,196],[191,223],[128,223]]]],
 [[78,183,[[29,208],[57,183],[82,191],[95,179],[106,224],[28,225]]],[120,183,[[96,180],[119,176],[131,197],[158,191],[158,224],[105,224]]]],
 null,
 [[61,167,[[13,181],[55,162],[67,159],[80,172],[93,174],[77,192],[83,220],[10,220]]],[121,167,[[97,169],[118,156],[145,171],[175,181],[177,222],[114,223]]]],
 [[48,145,[[2,152],[34,122],[72,136],[75,158],[84,217],[0,218]]],[124,167,[[75,171],[93,160],[112,175],[145,157],[159,174],[194,174],[194,220],[76,220]]]],
 null,
 [[71,181,[[46,189],[68,175],[88,179],[93,220],[51,225],[55,198]]],[132,178,[[113,175],[135,176],[148,183],[179,195],[181,222],[119,222]]]],
 [[56,190,[[38,183],[62,192],[71,192],[79,216],[35,216]]],[133,193,[[119,194],[141,194],[150,187],[151,218],[116,219]]]],
 null,
 [[69,186,[[46,196],[64,170],[76,179],[85,190],[93,219],[40,220]]],[139,179,[[116,175],[139,170],[155,169],[184,200],[183,224],[131,224]]]],
 [[39,191,[[7,191],[40,185],[65,201],[64,217],[10,216]]],[119,187,[[97,191],[123,177],[148,194],[165,220],[101,218]]]]
]
function bossBootPlan(id,axis){
 const point=([x,y])=>[axis?x/228:1-x/228,y/228]
 const cuts=bossBootCuts[id===8?3:id]
 return cuts.map(([x,y,poly],group)=>({kind:'leg',group,pivot:point([x,y]),sole:point([x,213]),polygon:poly.map(point)}))
}
function bossContactParts(id,axis){
 const parts=[],pt=([x,y])=>[axis?x/228:1-x/228,y/228]
 const part=(kind,pivot,points,group=0,sole=null)=>parts.push({kind,pivot:pt(pivot),polygon:points.map(pt),group,sole:sole&&pt(sole)})
 if(id===2){
  part('leg',[78,143],[[70,136],[91,142],[61,188],[54,220],[34,220],[41,173]],1,[49,215])
  part('leg',[100,152],[[89,146],[109,143],[123,214],[97,221],[92,177]],0,[108,216])
  part('leg',[54,141],[[5,161],[49,127],[64,142],[29,167],[14,205],[0,210]],2,[12,200])
  part('right',[154,137],[[153,127],[214,130],[219,195],[169,168],[149,148]])
  part('left',[134,161],[[120,152],[142,148],[218,174],[215,220],[137,220],[116,177]])
  part('tail',[64,112],[[17,0],[140,0],[138,101],[100,97],[61,85],[59,119],[20,123]])
 }else{
  part('leg',[81,174],[[61,172],[76,181],[79,203],[87,208],[98,205],[113,211],[111,224],[55,224],[55,180]],0,[83,220])
  part('leg',[127,174],[[106,174],[138,182],[146,189],[157,199],[167,225],[112,225],[102,193]],1,[135,218])
  part('tail',[74,151],[[0,135],[65,132],[78,145],[69,168],[5,202]])

 }
 return parts
}
function bossRigRecipe(kind,phase,strength=1){
 if(kind==='walk'){
  const q=phase*Math.PI/8,step=Math.sin(q),swing=Math.cos(q),moving=swing>=0?0:1
  return {head:.055*swing*strength,left:.24*step*strength,right:-.24*step*strength,weapon:.12*step*strength,tail:.25*swing*strength,cycle:q,leg:moving,legX:.055*step*strength*(moving===0?1:-1),legY:-.037*Math.abs(swing)*strength}
 }
 if(kind==='wind')return {head:-.055*strength,left:-.24*strength,right:.20*strength,weapon:-.18*strength,tail:-.24*strength,leg:-1,legX:0,legY:0}
 if(kind==='strike')return {head:.065*strength,left:.31*strength,right:-.26*strength,weapon:.24*strength,tail:.32*strength,leg:-1,legX:0,legY:0}
 if(kind==='hurt')return {head:-.085*strength,left:-.12*strength,right:.12*strength,weapon:-.045*strength,tail:-.09*strength,leg:-1,legX:0,legY:0}
 return {head:.035*strength,left:.038*strength,right:-.038*strength,weapon:.015*strength,tail:.038*strength,leg:-1,legX:0,legY:0}
}
function bossPoseKey(u,p,walking,pace,wind,thrust,preset,now){
 if(p.quiet||preset==='Low'||u.frozen>now)return null
 const strike=Math.max(thrust||0,u.royalImpact>now?Math.min(1,(u.royalImpact-now)/.7):0)
 const substeps=preset==='High'?6:3
 if(strike>.10)return ['strike',0,Math.round(strike*substeps)/substeps||1/substeps]
 const prep=Math.max(wind||0,u.royalCast>now?Math.max(.35,1-(u.royalCast-now)/1.05):0)
 if(prep>.12)return ['wind',0,Math.round(prep*substeps)/substeps||1/substeps]
 if(u.hit>0)return ['hurt',0,Math.min(1,Math.max(1/3,Math.round(u.hit/.15*3)/3))]
 if(walking&&pace>.05&&p.blend>.05){const beat=bossBeats.get(u)??(Number.isFinite(p.beat)?p.beat:0),count=preset==='High'?16:8,phase=(Math.round(((beat%(Math.PI*2)+Math.PI*2)%(Math.PI*2))/(Math.PI*2/count))%count)*(16/count);return ['walk',phase,pace>.5?.95:.5]}
 const idle=p.idle||0,weight=Math.round(idle*(preset==='High'?3:2))/(preset==='High'?3:2)
 return weight?['idle',0,weight]:null
}
function bossRotateVector(p,x,y,angle){const dx=x-p[4],dy=y-p[5],s=Math.sin(angle),c=Math.cos(angle)-1;return [dx*c-dy*s,dx*s+dy*c]}
function bossRigVector(plan,recipe,x,y){
 const left=bossJointWeight(plan.left,x,y),right=bossJointWeight(plan.right,x,y),weapon=plan.weapon?bossJointWeight(plan.weapon[0],x,y):0,tail=bossJointWeight(plan.tail,x,y),head=bossJointWeight(plan.head,x,y)
 // One connected sleeve/weapon influence; the weapon wrist adds a smaller
 // angular motion to the shoulder. No copied sword or duplicated silhouette.
 const l=Math.max(left,plan.weapon?.[1]===0?weapon:0),r=Math.max(right,plan.weapon?.[1]===1?weapon:0),h=head*(1-Math.max(l,r)*.80)
 let dx=0,dy=0,weight=1/Math.max(1,l+r+h+tail)
 const add=(p,w,angle)=>{if(w<=0||!p)return;const a=bossRotateVector(p,x,y,angle);dx+=w*a[0]*weight;dy+=w*a[1]*weight}
 add(plan.left,l,recipe.left);add(plan.right,r,recipe.right);add(plan.head,h,recipe.head)
 if(plan.weapon)add(plan.weapon[0],weapon,recipe.weapon*(plan.weapon[1]===0?1:-1))
 // The opposite support foot remains exactly fixed. A leg is deformed only
 // below its hip and on its own side of the centre seam.
 const [lx,rx,hip,span]=plan.feet,mid=(lx+rx)*.5
 if(y>hip){
  const moving=recipe.leg,center=moving===0?lx:rx,side=moving===0?x<mid:x>mid
  const t=Math.max(0,Math.min(1,(y-hip)/.23)),foot=Math.max(0,1-Math.abs(x-center)/span),w=moving>=0&&side?t*t*(3-2*t)*foot:0
  const planted=moving<0||moving===0&&x>=mid||moving===1&&x<=mid
  // Avoid any shoulder mask dragging the planted foot.
  if(planted){const k=1-t*t*(3-2*t);dx*=k;dy*=k}
  dx+=recipe.legX*w;dy+=recipe.legY*w
 }
 // Local leg groups engage in neighbouring alternating phases; their
 // roots remain at their carapace pivots and planted points stay steady.
 if(plan.legs&&Number.isFinite(recipe.cycle)){
  for(let i=0;i<plan.legs.length;i++){const leg=plan.legs[i],k=bossJointWeight(leg,x,y),q=recipe.cycle+(i%2)*Math.PI;if(k){const lift=Math.max(0,Math.cos(q));add(leg,k,.30*Math.sin(q));dy-=k*.038*lift}}
 }
 // A visible tail is independent of the adjacent planted-foot mask.
 add(plan.tail,tail,recipe.tail)
 return [dx,dy]
}
// A small continuous displacement lattice. Cold frame generation samples the
// original texture once, not independent clipped limbs or a whole-sprite bob.
const bossWarpCells=18
function bossWarpField(plan,recipe){
 const n=bossWarpCells,field=new Float32Array((n+1)*(n+1)*2)
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){const [a,b]=bossRigVector(plan,recipe,x/n,y/n),k=(y*(n+1)+x)*2;field[k]=a;field[k+1]=b}
 return field
}
function bossWarpAt(field,x,y){
 const n=bossWarpCells,u=Math.max(0,Math.min(n-.0001,x*n)),v=Math.max(0,Math.min(n-.0001,y*n)),a=Math.floor(u),b=Math.floor(v),tx=u-a,ty=v-b,i=(b*(n+1)+a)*2,j=i+2,k=i+(n+1)*2,m=k+2
 return [(field[i]*(1-tx)+field[j]*tx)*(1-ty)+(field[k]*(1-tx)+field[m]*tx)*ty,(field[i+1]*(1-tx)+field[j+1]*tx)*(1-ty)+(field[k+1]*(1-tx)+field[m+1]*tx)*ty]
}
function bossWarpPixels(src,w,h,pad,field){
 const stride=w+pad*2,high=h+pad*2,dst=new Uint8ClampedArray(stride*high*4),n=bossWarpCells
 const cols=new Uint16Array(stride),sub=new Float32Array(stride)
 for(let x=0;x<stride;x++){const u=Math.max(0,Math.min(n-.0001,(x-pad)*n/w));cols[x]=Math.floor(u);sub[x]=u-cols[x]}
 for(let y=0;y<high;y++){
  const sy=y-pad,v=Math.max(0,Math.min(n-.0001,sy*n/h)),row=Math.floor(v),fy=v-row,gridrow=row*(n+1)*2
  for(let x=0;x<stride;x++){
   const sx=x-pad,at=(y*stride+x)*4,fx=sub[x],i=gridrow+cols[x]*2,j=i+2,k=i+(n+1)*2,m=k+2
   const dx=(field[i]*(1-fx)+field[j]*fx)*(1-fy)+(field[k]*(1-fx)+field[m]*fx)*fy,dy=(field[i+1]*(1-fx)+field[j+1]*fx)*(1-fy)+(field[k+1]*(1-fx)+field[m+1]*fx)*fy,u=sx-dx*w,q=sy-dy*h
   const ix=Math.floor(u),iy=Math.floor(q),tx=u-ix,ty=q-iy
   if(Math.abs(dx)+Math.abs(dy)<.00001&&sx>=0&&sx<w&&sy>=0&&sy<h){const a=(sy*w+sx)*4;dst[at]=src[a];dst[at+1]=src[a+1];dst[at+2]=src[a+2];dst[at+3]=src[a+3];continue}
   if(ix<-1||iy<-1||ix>=w||iy>=h)continue
   let a=0,r=0,g=0,b=0
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){const xx=ix+i,yy=iy+j;if(xx<0||xx>=w||yy<0||yy>=h)continue;const k=(yy*w+xx)*4,weight=(i?tx:1-tx)*(j?ty:1-ty)*src[k+3];a+=weight;r+=src[k]*weight;g+=src[k+1]*weight;b+=src[k+2]*weight}
   if(a>0){dst[at]=r/a;dst[at+1]=g/a;dst[at+2]=b/a;dst[at+3]=a}
  }
 }
 return dst
}
// Local-file Canvas can inhibit pixel readback. Forward-map the identical
// continuous lattice as connected triangles at cold-cache time. This uses
// only drawImage/clip and cannot create a second independent arm silhouette.
function bossWarpMesh(g,im,pad,field){
 const w=im.width,h=im.height,n=12
 const dest=(x,y)=>{const [dx,dy]=bossWarpAt(field,x/w,y/h);return [x+pad+dx*w,y+pad+dy*h]}
 const tri=(x0,y0,x1,y1)=>{
  const a=dest(x0,y0),b=dest(x1,y0),c=dest(x0,y1),sx=x1-x0,sy=y1-y0
  const m00=(b[0]-a[0])/sx,m10=(b[1]-a[1])/sx,m01=(c[0]-a[0])/sy,m11=(c[1]-a[1])/sy
  g.save();g.beginPath();const center=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3];for(const [i,p] of [a,b,c].entries()){const vx=p[0]-center[0],vy=p[1]-center[1],len=Math.max(1,Math.hypot(vx,vy)),q=[p[0]+vx*.34/len,p[1]+vy*.34/len];if(i)g.lineTo(...q);else g.moveTo(...q)}g.closePath();g.clip();g.setTransform(m00,m10,m01,m11,a[0]-m00*x0-m01*y0,a[1]-m10*x0-m11*y0);g.drawImage(im,0,0);g.restore()
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const x0=x*w/n,x1=(x+1)*w/n,y0=y*h/n,y1=(y+1)*h/n;tri(x0,y0,x1,y1);tri(x1,y1,x0,y0)}
}
// Rigid segmented articulation. Each piece is sampled from the original
// directional painting, rotated about a local joint; body pixels are never
// stretched. Parent transforms connect the tail segments at shared pivots.
function rigidBossPlan(plan,id,axis){
 const parts=[],add=(kind,p,extra={})=>{if(p)parts.push({kind,pivot:[p[4],p[5]],ellipses:[p],...extra})}
 const poly=(kind,pivot,points,parent=null,amount=1)=>{parts.push({kind,pivot,polygon:points,parent,amount})}
 const profile=axis===0||axis===1,flip=axis===0,m=p=>flip?[1-p[0],p[1]]:p,mp=pts=>pts.map(m)
 if(id===2){
  if(profile){
   poly('tail',m([.38,.43]),mp([[.43,.45],[.30,.47],[.16,.41],[.10,.32],[.10,.22],[.23,.20],[.25,.33],[.38,.37]]),null,.68)
   poly('tail',m([.18,.23]),mp([[.10,.25],[.10,.15],[.18,.07],[.28,.025],[.43,.02],[.54,.07],[.52,.17],[.39,.14],[.27,.14],[.23,.27]]),0,-.52)
   poly('tail',m([.49,.10]),mp([[.44,.04],[.55,.055],[.64,.13],[.66,.25],[.60,.31],[.55,.20],[.48,.15]]),1,1.14)
  }else{
   poly('tail',[.50,.49],[[.40,.53],[.38,.38],[.38,.24],[.58,.23],[.62,.39],[.57,.51]],null,.65)
   poly('tail',[.50,.30],[[.35,.32],[.37,.13],[.43,.035],[.60,.04],[.65,.18],[.60,.33]],0,-.55)
   poly('tail',[.51,.15],[[.39,.06],[.56,.035],[.62,.12],[.57,.23],[.51,.31],[.44,.23]],1,1.05)
  }
 }else if(id===5&&plan.tail){
  if(profile){
   poly('tail',m([.32,.63]),mp([[.34,.59],[.22,.59],[.17,.63],[.18,.70],[.25,.71],[.29,.67],[.34,.64]]),null,.75)
   poly('tail',m([.21,.66]),mp([[.23,.61],[.09,.63],[.04,.68],[.005,.77],[.11,.74],[.19,.70],[.24,.68]]),0,1.05)
  }else{
   poly('tail',[.48,.69],[[.39,.64],[.54,.67],[.52,.80],[.43,.88],[.33,.89],[.28,.81],[.37,.80]],null,.66)
   poly('tail',[.38,.84],[[.43,.80],[.39,.88],[.31,.96],[.18,.97],[.12,.91],[.24,.87],[.33,.87]],0,1.1)
  }
 }
 // Rear/forward armour obscures some weapon edges; the existing directional
 // authored masks determine what is visible rather than inventing a weapon.
 const arms=[['left',plan.left,0],['right',plan.right,1]]
 if(plan.legs)for(let i=0;i<plan.legs.length;i++)add('leg',plan.legs[i],{group:i%2})
 else if(id===5&&profile){
  poly('leg',m([.29,.71]),mp([[.28,.69],[.36,.75],[.34,.84],[.40,.89],[.40,.96],[.20,.97],[.16,.85],[.20,.77]]));parts.at(-1).group=0
  poly('leg',m([.60,.70]),mp([[.53,.70],[.65,.72],[.68,.82],[.80,.87],[.84,.93],[.81,.97],[.55,.97],[.50,.86]]));parts.at(-1).group=1
 }else{const [l,r,hip,span]=plan.feet;for(const [x,group] of [[l,0],[r,1]]){
  const width=span*.90,mid=hip+(1-hip)*.48;parts.push({kind:'leg',pivot:[x,hip],ellipses:[[x,mid,width,(1-hip)*.59,x,hip]],group})
 }}
 // Profile art for these two champions has a strongly asymmetric outline.
 // Exact visible hand/shaft and claw shapes avoid cutting the central scales.
 if(id===5&&profile){
  poly('left',m([.51,.42]),mp([[.43,.44],[.54,.42],[.61,.48],[.64,.57],[.71,.56],[.74,.65],[.63,.69],[.52,.62],[.46,.57],[.40,.51]]))
  // The spear is part of the near hand's rigid layer (the two polygons are
  // collected into one connected mask, so the wrist cannot lose the weapon).
  parts.at(-1).polygons=[parts.at(-1).polygon,mp([[.29,.89],[.35,.95],[.60,.69],[.76,.51],[.84,.39],[.99,.26],[.98,.17],[.87,.20],[.77,.27],[.78,.35],[.63,.51],[.46,.70],[.29,.87]]),mp([[.74,.17],[1,.17],[1,.46],[.74,.46]])];delete parts.at(-1).polygon
 }else if(id===2&&profile){
  poly('right',m([.62,.49]),mp([[.63,.40],[.77,.41],[.91,.46],[.96,.55],[.91,.61],[.80,.58],[.72,.51],[.62,.53]]))
  poly('left',m([.60,.56]),mp([[.57,.51],[.67,.51],[.77,.58],[.96,.64],[.98,.77],[.90,.84],[.75,.81],[.65,.71],[.57,.63]]))
 }else for(const [kind,p,side] of arms){if(!p)continue;const ellipses=[p];if(plan.weapon?.[1]===side)ellipses.push(plan.weapon[0]);parts.push({kind,pivot:[p[4],p[5]],ellipses})}
 if(id!==2)add('head',plan.head)
 return parts
}
function rigidBossWinding(poly){let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1]}return area<0?poly.slice().reverse():poly}
function rigidBossMask(g,p,w,h){
 g.beginPath()
 const polygons=p.polygons||(p.polygon?[p.polygon]:null)
 if(polygons)for(const points of polygons){const poly=rigidBossWinding(points);for(let i=0;i<poly.length;i++){const [x,y]=poly[i];if(i)g.lineTo(x*w,y*h);else g.moveTo(x*w,y*h)}g.closePath()}
 else for(const [x,y,rx,ry] of p.ellipses){g.moveTo((x+rx)*w,y*h);g.ellipse(x*w,y*h,rx*w,ry*h,0,0,Math.PI*2)}
}
function rigidBossBounds(p,w,h){
 const polys=p.polygons||(p.polygon?[p.polygon]:null),pts=polys?polys.flat():p.ellipses.flatMap(([x,y,a,b])=>[[x-a,y-b],[x+a,y+b]])
 const x=Math.max(0,Math.floor(Math.min(...pts.map(v=>v[0]))*w)-1),y=Math.max(0,Math.floor(Math.min(...pts.map(v=>v[1]))*h)-1),x2=Math.min(w,Math.ceil(Math.max(...pts.map(v=>v[0]))*w)+1),y2=Math.min(h,Math.ceil(Math.max(...pts.map(v=>v[1]))*h)+1)
 return {x,y,w:Math.max(1,x2-x),h:Math.max(1,y2-y)}
}
function rigidBossBody(im,parts,design=null,axis=3){
 const w=im.width,h=im.height,body=document.createElement('canvas'),claimed=document.createElement('canvas'),tmp=document.createElement('canvas');for(const c of [body,claimed,tmp]){c.width=w;c.height=h}
 const bg=body.getContext('2d'),cg=claimed.getContext('2d'),tg=tmp.getContext('2d'),layers=[];let bytes=w*h*4
 // Every source pixel is assigned to at most one moving piece. This removes
 // duplicate arm/tail textures which otherwise appear at overlapping masks.
 const priority={left:0,right:0,head:1,tail:2,leg:3};for(const i of parts.map((_,i)=>i).sort((a,b)=>priority[parts[a].kind]-priority[parts[b].kind])){const part=parts[i];tg.clearRect(0,0,w,h);tg.save();rigidBossMask(tg,part,w,h);tg.clip();tg.drawImage(im,0,0);tg.restore();tg.globalCompositeOperation='destination-out';tg.drawImage(claimed,0,0);tg.globalCompositeOperation='source-over';rigidBossMask(cg,part,w,h);cg.fillStyle='#fff';cg.fill();const r=rigidBossBounds(part,w,h),layer=document.createElement('canvas');layer.width=r.w;layer.height=r.h;layer.getContext('2d').drawImage(tmp,r.x,r.y,r.w,r.h,0,0,r.w,r.h);layers[i]={...r,canvas:layer};bytes+=r.w*r.h*4}
 bg.drawImage(im,0,0);bg.globalCompositeOperation='destination-out';bg.drawImage(claimed,0,0)
 // A hip cuff is an anatomical overlap behind the rotating leg, not a
 // second leg. Never reintroduce a held weapon where it crosses the hip.
 for(const part of parts){if(part.kind!=='leg')continue;const [px,py]=part.pivot;tg.clearRect(0,0,w,h);tg.save();tg.beginPath();tg.ellipse(px*w,py*h,w*(part.sole?.097:.065),h*(part.sole?.072:.055),0,0,Math.PI*2);tg.clip();tg.drawImage(im,0,0);tg.restore();tg.globalCompositeOperation='destination-out';for(let i=0;i<parts.length;i++)if(parts[i].kind==='left'||parts[i].kind==='right'){const l=layers[i];tg.drawImage(l.canvas,l.x,l.y)}tg.globalCompositeOperation='source-over';bg.globalCompositeOperation='destination-over';bg.drawImage(tmp,0,0)}
 // The original profile painting hides Leviathan's hip joint behind the
 // diagonal spear. When it swings, reveal matching scale texture from the
 // painted torso behind it, not another copy of the old weapon.
 if(design?.id===5&&axis<2&&!im.contact){const flip=axis===0,x=(flip?1-.59:.59)*w,y=.72*h,rx=.077*w,ry=.095*h;bg.globalCompositeOperation='destination-over';bg.save();bg.beginPath();bg.ellipse(x,y,rx,ry,0,0,Math.PI*2);bg.clip();bg.drawImage(im,(flip?.51:.40)*w,.49*h,.09*w,.09*h,x-rx,y-ry,rx*2,ry*2);bg.restore()}
 bg.globalCompositeOperation='source-over';return {body,layers,bytes}
}
function rigidBossAngle(part,recipe){
 if(part.kind==='tail')return (recipe.tail||0)*(part.amount??1)
 if(part.kind==='left'||part.kind==='right')return (recipe[part.kind]||0)*.73
 if(part.kind==='head')return (recipe.head||0)*.78

 return 0
}
function drawRigidBossFrame(g,im,pad,parts,rig,recipe,id,axis){
 const profile=axis<2,sign=axis===0?-1:1,walk=Number.isFinite(recipe.cycle)
 const stone=id===4,glass=id===2
 // Limit joint excursions where very large pauldrons cover the hips.
 const amplitude=stone?.36:glass?.46:walk?.21:.5
 recipe.left*=amplitude;recipe.right*=amplitude;recipe.tail*=glass?.32:.46
 if(profile&&axis===0){recipe.left*=-1;recipe.right*=-1;recipe.tail*=-1;recipe.head*=-1}
 const load=walk?Math.sin(recipe.cycle*2):0
 const settle=load*(stone?.014:.009)
 const roll=profile&&walk?sign*Math.sin(recipe.cycle-.4)*(stone?.035:glass?.012:.021):0

 const w=im.width,h=im.height,ancestors=i=>{const p=parts[i];return p.parent==null?[i]:[...ancestors(p.parent),i]}
 function paint(i){
  const layer=rig.layers[i]
  g.save()
  for(const n of ancestors(i)){
   const q=parts[n],[x,y]=q.pivot
   let angle=rigidBossAngle(q,recipe)
   if(q.kind==='leg'&&walk){
    const step=bossStep(id,recipe.cycle/(2*Math.PI),q.group||0,sign)

    if(!q.sole||id===7||id===10){step.travel*=.38;step.lift*=.54}
    const [tx,ty]=q.sole||[x,.94],dx=tx-x,dy=ty-y
    // Rotate about the hip then compensate at the ankle so the sole
    // follows the contact track. No scaling of armour or foot texture.
    angle=profile?-step.travel/Math.max(.23,dy)*.58:(q.group?1:-1)*step.lift
    const cs=Math.cos(angle)-1,sn=Math.sin(angle)
    g.translate(((profile?step.travel:0)-dx*cs+dy*sn)*w,(-step.lift-dx*sn-dy*cs)*h)
   }else if(n===i)g.translate(0,settle*h)
   g.translate(x*w,y*h);g.rotate(angle);g.translate(-x*w,-y*h)
  }
  g.drawImage(layer.canvas,layer.x,layer.y);g.restore()
 }
 g.save();g.translate(pad,pad)
 // Paint the tail and legs behind the body so attached joints remain covered.
 for(let i=0;i<parts.length;i++)if(parts[i].kind==='leg')paint(i)
 if(roll){g.translate(w/2,h*.7);g.rotate(roll);g.translate(-w/2,-h*.7)}
 for(let i=0;i<parts.length;i++)if(parts[i].kind==='tail')paint(i)
 g.drawImage(rig.body,0,settle*h)
 for(let i=0;i<parts.length;i++)if(parts[i].kind==='left'||parts[i].kind==='right'||parts[i].kind==='head')paint(i)
 g.restore()
}
const bossAnimSources=new WeakMap(),bossBootSources=new WeakMap(),bossAnimCache=new Map(),bossAnimBudget=12*1024*1024,rigidBossCache=new Map(),rigidBossBudget=8*1024*1024
let bossAnimBytes=0,bossAnimSerial=0,rigidBossBytes=0
function bossAnimFrame(im,design,axis,key){
 if(!key)return im
 const boots=axis<2&&key[0]==='walk'&&design.id!==2&&design.id!==5
 const sources=boots?bossBootSources:bossAnimSources
 let info=sources.get(im)
 if(!info){const parts=boots?bossBootPlan(design.id,axis):im.contact?bossContactParts(design.id,axis):rigidBossPlan(bossRigPlan(design.id,axis),design.id,axis);info={id:++bossAnimSerial,parts,rig:null};sources.set(im,info)}
 const id=info.id+':'+key.join(':');if(bossAnimCache.has(id)){const hit=bossAnimCache.get(id);bossAnimCache.delete(id);bossAnimCache.set(id,hit);return hit}
 if(!info.rig){info.rig=rigidBossBody(im,info.parts,design,axis);rigidBossCache.set(info.id,info);rigidBossBytes+=info.rig.bytes;while(rigidBossBytes>rigidBossBudget&&rigidBossCache.size>1){const oldest=rigidBossCache.keys().next().value,entry=rigidBossCache.get(oldest);rigidBossBytes-=entry.rig.bytes;entry.rig=null;rigidBossCache.delete(oldest)}}else{rigidBossCache.delete(info.id);rigidBossCache.set(info.id,info)}
 const recipe=bossRigRecipe(...key),pad=Math.ceil(im.width*.12),frame=document.createElement('canvas');frame.width=im.width+pad*2;frame.height=im.height+pad*2;frame.bossPad=pad
 const g=frame.getContext('2d');drawRigidBossFrame(g,im,pad,info.parts,info.rig,recipe,design.id,axis)
 const bytes=frame.width*frame.height*4;bossAnimCache.set(id,frame);bossAnimBytes+=bytes;while(bossAnimBytes>bossAnimBudget&&bossAnimCache.size>1){const key=bossAnimCache.keys().next().value,a=bossAnimCache.get(key);bossAnimBytes-=a.width*a.height*4;bossAnimCache.delete(key)}return frame
}
function scorpionVisual(u){return !u.boss&&u.guard&&u.skin===26&&!(typeof wildsNative==='function'&&wildsNative(u))?bossVisuals['Glass Fang']:null}
// Eight profile timing slots on the loaded contact sheet.
function authoredBossWalk(design,axis,key){
 if(design?.id!==5||axis>1||key?.[0]!=='walk'||!authoredAtlasReady('leviathan-walk'))return null
 return Math.floor(key[1]/2)%8
}
// Existing visual state drives complete anticipation and recovery drawings.
function authoredBossCast(design,axis,key){
 if(design?.id!==5||axis>1||!key||!authoredAtlasReady('leviathan-cast'))return null
 if(key[0]==='wind')return Math.floor(clamp(key[2],0,1)*3)
 if(key[0]==='strike')return 4+Math.round((1-clamp(key[2],0,1))*3)
 return null
}
function authoredGlassSheet(axis){return axis===2?'glass-fang-rear-walk':axis===3?'glass-fang-front-walk':'glass-fang-walk'}
function authoredGlassWalk(u,design,axis,key){
 if(!u.boss||design?.id!==2||key?.[0]!=='walk'||!authoredAtlasReady(authoredGlassSheet(axis)))return null
 return Math.floor(key[1]/2)%8
}
function authoredScorpionSheet(axis){return axis===2?'ordinary-scorpion-rear-walk':axis===3?'ordinary-scorpion-front-walk':'ordinary-scorpion-walk'}
function authoredScorpionWalk(u,axis,key){
 if(!scorpionVisual(u)||key?.[0]!=='walk'||!authoredAtlasReady(authoredScorpionSheet(axis)))return null
 return Math.floor(key[1]/2)%8
}
function authoredLeviathanAxial(design,axis,key){
 if(design?.id!==5||axis<2||key?.[0]!=='walk')return null
 const name=axis===2?'leviathan-rear-walk':'leviathan-front-walk'
 return authoredAtlasReady(name)?Math.floor(key[1]/2)%8:null
}
// Tail may extend below rear ground contact, so anchor the feet, not the silhouette bottom.
function authoredLeviathanAnchor(axis){return (axis===2?200:218)/228}
function drawAuthoredBossCell(g,atlas,axis,cell,x,y,z,anchor){
 g.save();g.translate(x,y);if(axis===0)g.scale(-1,1)
 g.drawImage(atlas,(cell%4)*228,Math.floor(cell/4)*228,228,228,-z*.5,-z*anchor,z,z)
 g.restore()
}
// Exact authored human infantry skin, never substituted for other nations or roles.
function authoredHumanSwordsman(u){
 return !u.boss&&!u.engine&&u.nation===0&&u.role===0&&u.skin===18&&typeof wildsNative==='function'&&wildsNative(u)
}
function authoredHumanPose(u,axis,key){
 if(!authoredHumanSwordsman(u)||!key)return null
 const name=key[0]==='walk'?(axis===2?'human-swordsman-rear-walk':axis===3?'human-swordsman-front-walk':'human-swordsman-walk'):axis<2&&(key[0]==='wind'||key[0]==='strike')?'human-swordsman-action':null
 if(!name||!authoredAtlasReady(name))return null
 const cell=key[0]==='walk'?Math.floor(key[1]/2)%8:key[0]==='wind'?Math.floor(clamp(key[2],0,1)*3):4+Math.round((1-clamp(key[2],0,1))*3)
 return {name,cell}
}
function authoredElfLancer(u){
 return !u.boss&&!u.engine&&u.nation===1&&u.role===0&&u.skin===21&&typeof wildsNative==='function'&&wildsNative(u)
}
function authoredElfPose(u,axis,key){
 if(!authoredElfLancer(u)||!key)return null
 const name=key[0]==='walk'?(axis===2?'elf-lancer-rear-walk':axis===3?'elf-lancer-front-walk':'elf-lancer-walk'):axis<2&&(key[0]==='wind'||key[0]==='strike')?'elf-lancer-action':null
 if(!name||!authoredAtlasReady(name))return null
 const cell=key[0]==='walk'?Math.floor(key[1]/2)%8:key[0]==='wind'?Math.floor(clamp(key[2],0,1)*3):4+Math.round((1-clamp(key[2],0,1))*3)
 return {name,cell}
}
function paintAuthoredTroopPose(g,u,x,y,z,pose,walking,pace,wind,thrust){
 const human=authoredHumanSwordsman(u),elf=authoredElfLancer(u)
 if((!human&&!elf)||pose.quiet||quality.value==='Low'||u.frozen>time)return false
 const axis=u.heading==='north'?2:u.heading==='south'?3:Number(u.face>0)
 if(human){
  if(axis<2){authoredAtlas('human-swordsman-walk');authoredAtlas('human-swordsman-action')}
  else authoredAtlas(axis===2?'human-swordsman-rear-walk':'human-swordsman-front-walk')
 }else if(axis<2){authoredAtlas('elf-lancer-walk');authoredAtlas('elf-lancer-action')}
 else authoredAtlas(axis===2?'elf-lancer-rear-walk':'elf-lancer-front-walk')
 const key=bossPoseKey(u,pose,walking,pace,wind,thrust,quality.value,time),frame=human?authoredHumanPose(u,axis,key):authoredElfPose(u,axis,key)
 if(!frame)return false
 drawAuthoredBossCell(g,authoredAtlas(frame.name),axis,frame.cell,x,y,z,214/228)
 if(u.veterancy){g.save();g.fillStyle=u.veterancy===3?'#ffcd47':'#fae7ad';g.fillRect(x-1,y-z-1,2,.52);g.restore()}
 return true
}
function paintNamedBossPose(g,u,im,x,y,z,pose,walking,pace,wind,thrust,design=bossVisual(u)){
 const axis=u.heading==='north'?2:u.heading==='south'?3:Number(u.face>0),key=bossPoseKey(u,pose,walking,pace,wind,thrust,!u.boss&&pose.layers===false&&quality.value==='High'?'Medium':quality.value,time),anchor=im.footAnchor??bossFeetFallback[design.id][axis],authored=authoredBossWalk(design,axis,key)
 if(!pose.quiet&&quality.value!=='Low'&&!(u.frozen>time))warmAuthoredPose(u,design,axis)
 const casting=authoredBossCast(design,axis,key)
 if(casting!==null){drawAuthoredBossCell(g,authoredAtlas('leviathan-cast'),axis,casting,x,y,z,anchor);return}

 const axial=authoredLeviathanAxial(design,axis,key)
 if(axial!==null){drawAuthoredBossCell(g,authoredAtlas(axis===2?'leviathan-rear-walk':'leviathan-front-walk'),axis,axial,x,y,z,authoredLeviathanAnchor(axis));return}

 const glass=authoredGlassWalk(u,design,axis,key)
 if(authored!==null||glass!==null&&axis<2){
  const atlas=authoredAtlas(authored!==null?'leviathan-walk':'glass-fang-walk')
  im=bossContactImage(atlas,axis)
 }else if(glass!==null){drawAuthoredBossCell(g,authoredAtlas(authoredGlassSheet(axis)),axis,glass,x,y,z,axis===2?217/228:axis===3?219/228:anchor);return}
 const scorpion=authoredScorpionWalk(u,axis,key)
 if(scorpion!==null){drawAuthoredBossCell(g,authoredAtlas(authoredScorpionSheet(axis)),axis,scorpion,x,y,z,axis===2?217/228:axis===3?219/228:anchor);return}


 // Low uses only the resident miniature and the bounded rigid cache.
 const local=quality.value==='Low'&&walking&&u.boss&&pace>.05?
  bossPoseKey(u,pose,walking,pace,wind,thrust,'Medium',time):null
 const frame=bossAnimFrame(im,design,axis,local?.[0]==='walk'?local:key),pad=(frame.bossPad||0)*z/im.width
 g.drawImage(frame,x-z*.5-pad,y-z*(im.contact?(design.id===2?216:220)/228:anchor)-pad,z+2*pad,z+2*pad)
}
function miniature(u,size=76,role=classOf(u),nativeArt=hasWildsArt(u)){
 const nation=u.nation??u.banner??(u.o===1?faction:enemy)
 const axis=u.heading==='north'?2:u.heading==='south'?3:Number(u.face>0)
 const side=size===228?228:size===152?152:76,scale=side/76
 const uniformKey=((((u.skin??u.i)*16+nation)*8+role)*2+Number(!!u.guard))*8+axis*2+Number(u.face>0)
 const design=bossVisual(u),baseKey=uniformKey*3+scale-1,key=design?`named-boss:${design.id}:${axis}:${side}`:nativeArt?-baseKey-1:baseKey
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
 if(design&&drawBossAtlas(g,design,axis))return finishBossMiniature(key,im,g,nation,design,axis)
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
function rankVisibility(){
 const cache=new Map()
 return u=>{if(!fog.checked||u.o===1)return true;if(!cache.has(u))cache.set(u,seen(u));return cache.get(u)}
}
// High invests more frames in the existing connected ordinary-troop rigs,
// including head and shoulder motion at normal zoom; a firm crowd cap
// preserves performance on small devices and keeps Low static.
function troopMotionBudget(preset,count,zoom,mobile){
 if(preset==='Low')return {layers:false,head:false}
 if(preset==='High')return {layers:count<=(mobile?96:160)||zoom>=2&&count<=(mobile?140:220),head:count<=(mobile?56:96)||zoom>=1.8&&count<=(mobile?84:132)}
 return {layers:count<=(mobile?56:96)||zoom>=2,head:count<=(mobile?24:40)&&zoom>=1.4}
}
function drawRanks(){
 drawn=0
 const visible=rankVisibility(),hudBoss=typeof updateBossHud==='function'?updateBossHud(visible):null
 const right=view.x+640/view.z+14,bottom=view.y+332/view.z+21
 const list=team.filter(u=>{const boss=bossVisual(u),pad=boss?(u.royalBoss?35:25):0;return u.x>=view.x-Math.max(14,pad*.5)&&u.x<=right+Math.max(0,pad*.5-14)&&u.y>=view.y-5&&u.y<=bottom+Math.max(0,pad-21)&&!sheltered(u)&&u.hp>0&&visible(u)}).sort((a,b)=>a.y-b.y)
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
 const shade=light.dx*1.5,poseScratch=troopMotionBudget(quality.value,list.length,view.z,touchPlots.matches),layeredShadows=quality.value==='High'&&list.length<=(touchPlots.matches?72:120)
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
 const closing=u.closingAt===time&&age>.48?contactLead.get(u)||0:0
 const prep=closing||((time-u.aimTime<.08&&u.cd>0)?clamp(1-u.cd/(role===1?.32:.2),0,1):0)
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
 if(motion&&walking&&u.moving)stepMark(u)
 if(!demo&&!quiet&&walking&&rankDustSample(index,list.length,quality.value,touchPlots.matches)&&Math.abs(u.y-waterY(u.x))>10)paintRankDust(u)
 const design=bossVisual(u),bossFrame=design?miniature(u,troopTextureSize(quality.value,z*pixelScale,view.z,list.length,touchPlots.matches),role,true):null
 if(u.royalBoss)royalBossAura(u)
 if(design)namedBossShadow(c,u,z,light,bossFrame,quality.value)
 else if(quality.value!=='Low'&&list.length<180){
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
 const nativeArt=!!design||hasWildsArt(u),im=bossFrame||miniature(u,troopTextureSize(quality.value,z*pixelScale,view.z,list.length,touchPlots.matches),role,nativeArt)
 if(u.hit>0)c.globalAlpha=.72
 if(!design&&quality.value!=='High'&&list.length>(quality.value==='Low'?42:110)&&view.z<1.6&&!on&&!wind&&!thrust&&u.hit<=0&&!u.veterancy){
 // Keep a planted foot and a moving foot without rotating hundreds of canvases.
 const step=walking&&!pose.quiet?pace*pose.stride:0
 if(walking&&!u.engine&&!nativeArt){
  c.fillStyle='#37251d'
  c.fillRect(x-1.3+step,y-.8+Math.min(0,step),1.2,1.3)
  c.fillRect(x+.1-step,y-.8-Math.max(0,step),1.2,1.3)
 }
 const rigid=typeof horseActor==='function'&&horseActor(u)&&wildsNative(u)
 const height=rigid?z:z-Math.abs(step)*.42
 const top=grounded?y-height*(im.footAnchor??1):y-z
 if(step&&nativeArt&&!u.engine)budgetStep(im,x-z/2,grounded?y-z*(im.footAnchor??1):y-z,z,step)
 else c.drawImage(im,x-z/2+(rigid?0:step*.18),top,z,height)
 }else drawFighter(u,im,x,y,z,role,walking&&!pose.quiet,running,beat,thrust,wind,pace,rise,pose,nativeArt)
 drawn++;c.globalAlpha=1
 if((u.hp<u.max||on||u.boss)&&u.id!==hudBoss){
 let w=u.boss?21:u.frostTroll===true?12:touchPlots.matches?8:7
 c.fillStyle='#191523';c.fillRect(x-w*.5,y-z-1,w,2.1)
 c.fillStyle=u.frozen>time?'#ceffff':k;c.fillRect(x-w*.5,y-z-.5,w*u.hp/u.max,.7)
 }
 }
 paintUntil(Infinity)
 // Keep the existing insignia and overlay filtering unchanged.
 c.imageSmoothingQuality='low'
 eveningLights()
 drawBadges(visible)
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
function drawBadges(visible=seen){
 const groups=new Map(),living=new Map()
 badges=[]
 for(const u of team){
 if(u.hp<=0)continue
 living.set(u.squad,(living.get(u.squad)||0)+1)
 if(!visible(u))continue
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
