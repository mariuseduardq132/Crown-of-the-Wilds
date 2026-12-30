// Fixed geographic regions, reusing the same boundaries after a capture.
let districts,landKey='',fadingGround,transitionTime=0
function createDistricts(){
 districts=new Uint8Array(320*166)
 for(let row=0;row<166;row++)for(let col=0;col<320;col++){
 const px=col*2,py=row*2
 const x=px+7*Math.sin(py*.072+level)+3*Math.sin((px+py)*.17)+1.8*Math.sin(py*.63)
 const y=py+6*Math.cos(px*.089+level)+3*Math.sin((px-py)*.21)+1.7*Math.cos(px*.58)
 let closest=Infinity
 for(let i=0;i<nodes.length;i++){
 const a=nodes[i],d=(x-a.x)**2+(y-a.y)**2
 if(d<closest){districts[row*320+col]=i;closest=d}
 }
 }
}
function landAt(x,y){
 if(!districts)createDistricts()
 const a=nodes[districts[clamp(y>>1,0,165)*320+clamp(x>>1,0,319)]]
 return a?(a.finalBiome??architecture(a)):scene
}
// Paint ownership separately from the original terrain sampler. A pinned
// geographic biome may survive a change of flag. Neutral districts keep it.
function visualBiomeOf(a){
 return a?.o>0?architecture(a):a?.conqueredBiome??subduedBiomeAt()
}
function visualLandAt(x,y){
 if(!districts)createDistricts()
 return visualBiomeOf(nodes[districts[clamp(y>>1,0,165)*320+clamp(x>>1,0,319)]])
}
// A battlefield should look like one landscape, not a quilt of faction colors.
// Derive its dominant material from the authored atlas landmark, not the current
// count of flags (the ground must not suddenly change when a fort is captured).
let paintedBaseBiome=null
function dominantTerrainBiome(){
 if(typeof session==='undefined'||session!=='Story'||typeof landmark!=='function'||typeof sideMission!=='undefined'&&sideMission>=0)return scene
 const realms=landmark(level,faction).realms
 return realms.includes(faction)?faction:realms[0]??scene
}
function subduedBiomeAt(x,y){
 // The no-position query is used by the base terrain painter. Positioned
 // queries are purely visual and inherit only completed conquests.
 return Number.isFinite(x)&&Number.isFinite(y)?visualLandAt(x,y):paintedBaseBiome??scene
}
function subduedFoliageBiome(x,y){return visualLandAt(x,y)}
function ownerMaterialOpacity(realm,base){return realm===base?0:1}
// A bounded pair of per-site material arrays is enough for the transitional
// foreground art. No extra full-frame texture or per-tick terrain bake.
let lastPaintedBiomes=[],previousPaintedBiomes=null
function previousVisualBiomeAt(x,y){
 if(!fadingGround||!previousPaintedBiomes||!districts)return null
 return previousPaintedBiomes[districts[clamp(y>>1,0,165)*320+clamp(x>>1,0,319)]]??null
}
function conquestVisualProgress(){const t=clamp((time-transitionTime)/2.4,0,1);return t*t*(3-2*t)}
// Natural microstructure in the actual world material, not a screen-wide
// sharpening/filter pass. Eight reusable small tiles; no per-frame work,
// and the exact same pigment is used before every ownership mask blend.
const soilMicroFrames=new Map(),soilMicroHighFrames=new Map()
function soilMicroNoise(realm,j,k){
 let n=Math.imul(realm+41,374761393)^Math.imul(j*13+k*97+107,668265263)
 n=Math.imul(n^n>>>13,1274126177)
 return ((n^n>>>16)>>>0)/4294967296
}
function soilMicroPattern(g,realm){
 const high=typeof quality!=='undefined'&&quality.value==='High'
 const frames=high?soilMicroHighFrames:soilMicroFrames,ratio=high?1.5:1
 if(!frames.has(realm)){
  const tile=document.createElement('canvas');tile.width=tile.height=256*ratio
  const ink=tile.getContext('2d'),p=geology[realm],grass=realm===0||realm===5
  if(high)ink.scale(ratio,ratio)
  for(let j=0;j<840;j++){
   const x=soilMicroNoise(realm,j,0)*256,y=soilMicroNoise(realm,j,1)*256,a=soilMicroNoise(realm,j,2)
   const w=.9+2.8*soilMicroNoise(realm,j,3),h=.42+1.22*soilMicroNoise(realm,j,4)
   // Sparse highlights and shaded detail stay inside the local palette.
   if(grass&&j%3!==0){
    const dx=(a-.5)*w,dy=-w*1.45
    ink.fillStyle=p[j%5===0?4:3]+(j%5===0?'94':'99')
    ink.beginPath();ink.moveTo(x-.52,y)
    ink.quadraticCurveTo(x+dx*.24-.23,y+dy*.58,x+dx,y+dy)
    ink.quadraticCurveTo(x+dx*.7+.35,y+dy*.54,x+.45,y);ink.closePath();ink.fill()
   }else{
    ink.fillStyle=p[j%5===0?2:j%3===0?4:1]+(j%5===0?'79':j%3===0?'35':'70')
    ink.beginPath();ink.ellipse(x,y,w,h,a*Math.PI,0,Math.PI*2);ink.fill()
    if(j%7===0){
     ink.fillStyle=p[2]+'58'
     ink.beginPath();ink.ellipse(x-w*.12,y-h*.42,w*.66,h*.31,a*Math.PI,0,Math.PI*2);ink.fill()
    }
   }
  }
  // High is a true denser original procedural tile, not an upscaled
  // bitmap. Additional tiny mineral facets/grass fibres are independently
  // sampled at the same world-space period, using the biome's own pigment.
  if(high)for(let j=0;j<840;j++){
   const k=j+1009,x=soilMicroNoise(realm,k,0)*256,y=soilMicroNoise(realm,k,1)*256
   const a=soilMicroNoise(realm,k,2),w=.78+1.70*soilMicroNoise(realm,k,3),h=.35+.80*soilMicroNoise(realm,k,4)
   if(grass&&j%3){
    const dx=(a-.5)*w
    ink.fillStyle=p[j%5===0?4:3]+(j%5===0?'96':'8c')
    ink.beginPath();ink.moveTo(x-.29,y);ink.quadraticCurveTo(x+dx*.42-.17,y-w*.46,x+dx,y-w*.9)
    ink.quadraticCurveTo(x+dx*.55+.19,y-w*.38,x+.27,y);ink.closePath();ink.fill()
   }else{
    // Paired facets suggest shallow relief without adding new stones or
    // visible blockers. Keep their scale smaller than the existing clasts.
    ink.fillStyle=p[1]+'83'
    ink.beginPath();ink.moveTo(x-w*.5,y);ink.lineTo(x+w*.10,y-h*.64)
    ink.lineTo(x+w*.52,y+h*.15);ink.lineTo(x-w*.12,y+h*.48);ink.closePath();ink.fill()
    ink.fillStyle=p[2]+'9a'
    ink.beginPath();ink.moveTo(x-w*.5,y);ink.lineTo(x+w*.10,y-h*.64);ink.lineTo(x+w*.31,y-h*.28);ink.lineTo(x-w*.13,y+h*.04);ink.closePath();ink.fill()
    if(j%5===0){ink.fillStyle=p[4]+'69';ink.beginPath();ink.ellipse(x-w*.09,y-h*.24,w*.25,h*.21,a*Math.PI,0,Math.PI*2);ink.fill()}
   }
  }
  frames.set(realm,tile)
 }
 const pattern=g.createPattern(frames.get(realm),'repeat')
 pattern.setTransform(new DOMMatrix().scale(.34/ratio))
 return pattern
}
function texture(g,r){
 let img=r<4?art[r]:terrainTwo
 g.fillStyle=geology[r][r===0?3:0]
 g.fillRect(0,0,640,332)
 if(img.complete&&img.naturalWidth){
  if(r<4)g.drawImage(img,0,0,640,332)
  else g.drawImage(img,r%2*img.width/2+2,r>=6?img.height/2+2:2,img.width/2-4,img.height/2-4,0,0,640,332)
 }
 if(typeof paintProceduralTerrain==='function')paintProceduralTerrain(g,r)
 if(typeof meadowWash!=='undefined'&&meadowWash.naturalWidth&&quality.value==='High'&&[0,3,4,5].includes(r)){
  const wash=g.createPattern(meadowWash,'repeat')
  // A browser may return no optional image pattern while its graphics
  // resources are under pressure. Keep the existing authored biome visible.
  if(wash){
   wash.setTransform(new DOMMatrix().scale(r===4?.24:.32))
   g.save();g.globalCompositeOperation='soft-light';g.globalAlpha*=r===0||r===5?.54:.27
   g.fillStyle=wash;g.fillRect(0,0,640,332);g.restore()
  }
 }
 g.fillStyle=soilMicroPattern(g,r);g.fillRect(0,0,640,332)
}
// Feather the visual coverage in mask space. Safari versions without the
// Canvas filter property still receive softly blended biome boundaries. The
// integer districts (used for ownership/navigation) are never rewritten.
function featherTerrainMask(alpha,w,h,r=3){
 const temp=new Uint8Array(alpha.length),out=new Uint8Array(alpha.length),span=2*r+1
 let source=alpha
 for(let pass=0;pass<2;pass++){
  for(let y=0;y<h;y++){
   const row=y*w;let sum=0
   for(let x=-r;x<=r;x++)sum+=source[row+Math.max(0,Math.min(w-1,x))]
   for(let x=0;x<w;x++){
    temp[row+x]=Math.round(sum/span)
    sum+=source[row+Math.min(w-1,x+r+1)]-source[row+Math.max(0,x-r)]
   }
  }
  for(let x=0;x<w;x++){
   let sum=0
   for(let y=-r;y<=r;y++)sum+=temp[Math.max(0,Math.min(h-1,y))*w+x]
   for(let y=0;y<h;y++){
    out[y*w+x]=Math.round(sum/span)
    sum+=temp[Math.min(h-1,y+r+1)*w+x]-temp[Math.max(0,y-r)*w+x]
   }
  }
  source=out
 }
 return out
}
// A slightly wider, broken transition between grass, snow and soil rather
// than a digitally straight ownership edge. Only mixed visual coverage is
// affected. Uniform interior texels and the original districts are unchanged.
function terrainBoundaryMask(alpha,w,h){
 const out=featherTerrainMask(alpha,w,h,4)
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
  const v=out[k]
  if(v===0||v===255)continue
  const t=v/255,noise=.58*Math.sin(x*.33+y*.28)+.42*Math.sin(x*.16-y*.49)
  out[k]=Math.max(0,Math.min(255,Math.round(v+18*4*t*(1-t)*noise)))
 }
 return out
}
// Bound the temporary mask/compositing storage across captures and map changes.
let landMaskScratch,landLayerScratch
function paintLands(g){
 if(!districts)createDistricts()
 const base=subduedBiomeAt(),realms=nodes.map(visualBiomeOf),kinds=[...new Set(realms)].filter(r=>r!==base)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 texture(g,base)
 if(!kinds.length)return
 const mask=landMaskScratch||(landMaskScratch=document.createElement('canvas'))
 const layer=landLayerScratch||(landLayerScratch=document.createElement('canvas'))
 if(mask.width!==320||mask.height!==166){mask.width=320;mask.height=166}
 if(layer.width!==g.canvas.width||layer.height!==g.canvas.height){layer.width=g.canvas.width;layer.height=g.canvas.height}
 const m=mask.getContext('2d'),buf=m.createImageData(320,166),l=layer.getContext('2d')
 // The destination may be the full map or a tightly zoomed viewport. Match
 // its exact world matrix rather than rasterising a miniature world first.
 const matrix=g.getTransform(),alpha=new Uint8Array(districts.length)
 for(const r of kinds){
  for(let i=0;i<districts.length;i++)alpha[i]=realms[districts[i]]===r?255:0
  const feather=terrainBoundaryMask(alpha,320,166)
  for(let i=0;i<feather.length;i++)buf.data[i*4+3]=feather[i]
  m.putImageData(buf,0,0)
  l.save();l.resetTransform();l.clearRect(0,0,layer.width,layer.height)
  l.setTransform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f)
  l.imageSmoothingEnabled=true;l.imageSmoothingQuality='high';texture(l,r)
  l.globalCompositeOperation='destination-in';l.drawImage(mask,0,0,640,332);l.restore()
  g.save();g.resetTransform();g.globalAlpha=ownerMaterialOpacity(r,base);g.drawImage(layer,0,0);g.restore()
 }
}
let captureLandJob=null
function refreshLands(){
 if(!ground){paintedBaseBiome=dominantTerrainBiome();captureLandJob=null}
 const key=nodes.map(a=>[architecture(a),visualBiomeOf(a),a.finalBiome??'',siteName(a),a.o===1?'yards':''].join(':')).join('-')
 if(ground&&landKey===key){captureLandJob=null;return}
 const kinds=new Set([paintedBaseBiome,...nodes.map(visualBiomeOf)])
 for(const r of kinds)loadLand(r)
 const nextBiomes=nodes.map(visualBiomeOf),oldBiomes=lastPaintedBiomes
 // Captures are the only live key changes; keep the existing complete map
 // on screen while the expensive paint work advances at most once per draw.
 // Restart obsolete work when another flag changes or the source map resets.
 const staged=ground&&landKey&&time>0&&run&&!paused&&!end&&!options.open&&!book.open&&ground.bakedQuality===quality.value
 let next
 if(staged){
  if(!captureLandJob||captureLandJob.key!==key||captureLandJob.ground!==ground)captureLandJob={key,ground,job:makeLandscapeJob()}
  const saved=seed;let done
  try{done=captureLandJob.job.step()}finally{seed=saved}
  if(!done)return
  next=captureLandJob.job.finish();captureLandJob=null
 }else{captureLandJob=null;next=landscape()}
 decorate(next.getContext('2d'))
 fadingGround=ground&&landKey&&time>0?ground:null
 previousPaintedBiomes=fadingGround&&oldBiomes.length===nextBiomes.length?oldBiomes:null
 lastPaintedBiomes=nextBiomes
 transitionTime=time;landKey=key;lastRadar=-1
 ground=next
 ground.oncontextrestored=()=>{landKey='';loop.still=false}
}
function revealLand(){
 if(!fadingGround)return
 const t=conquestVisualProgress()
 if(t>=1){fadingGround=null;previousPaintedBiomes=null;return}
 c.save();c.globalAlpha=1-t;c.drawImage(fadingGround,0,0,640,332);c.restore()
}

// Replace baked scenery under settlements before roads and the playable river are drawn.
// Sample a clear patch of the same biome at native scale and feather the outer verge.
function prepareSites(g){
 const patch=document.createElement('canvas')
 // Sample the native source directly into the desktop High backing scale;
 // mobile High/Medium/Low keep the established 3x settlement patch.
 const patchScale=typeof quality!=='undefined'&&quality.value==='High'?Math.min(4,Math.max(3,Math.ceil((g.canvas?.width||1920)/640))):3
 patch.width=140*patchScale;patch.height=116*patchScale
 const b=patch.getContext('2d')
 for(const a of nodes){
 const realm=visualBiomeOf(a),img=realm<4?art[realm]:terrainTwo
 if(!img.naturalWidth)continue
 const sw=img.width/(realm<4?1:2),sh=img.height/(realm<4?1:2)
 const ox=realm<4?0:sw*(realm%2),oy=realm<6?0:sh
 const footprints=[a,...lots.filter(q=>q.a===a)]
 for(const v of footprints){
 const main=v===a
 const rx=main?(a.castle?65:53):39,ry=main?(a.castle?56:47):33
 const x=v.x,y=v.y-(main?9:3)
 const width=rx*2*patchScale,height=ry*2*patchScale
 const u=.49+.14*Math.sin(x*.33),t=.5+.09*Math.cos(y*.17)
 const w=sw*rx/320,h=sh*ry/166
 b.clearRect(0,0,width,height)
 b.drawImage(img,ox+sw*u-w/2,oy+sh*t-h/2,w,h,0,0,width,height)
 // The sampled settlement patch must carry the same world-space material,
 // otherwise crisp terrain detail disappears in a disk around buildings.
 b.save();b.setTransform(patchScale,0,0,patchScale,-(x-rx)*patchScale,-(y-ry)*patchScale)
 if(typeof paintProceduralTerrain==='function')paintProceduralTerrain(b,realm,x-rx,y-ry,rx*2,ry*2)
 b.fillStyle=soilMicroPattern(b,realm);b.fillRect(x-rx,y-ry,rx*2,ry*2);b.restore()
 b.save();b.scale(width/2,height/2);b.translate(1,1)
 const fade=b.createRadialGradient(0,0,0,0,0,1)
 fade.addColorStop(0,'black');fade.addColorStop(.59,'black');fade.addColorStop(.81,'#0009');fade.addColorStop(1,'#0000')
 b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(-1,-1,2,2);b.restore()
 g.drawImage(patch,0,0,width,height,x-rx,y-ry,rx*2,ry*2)
 }
 }
}
