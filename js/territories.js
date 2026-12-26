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
 return a?architecture(a):scene
}
// Natural microstructure in the actual world material, not a screen-wide
// sharpening/filter pass. Eight reusable small tiles; no per-frame work,
// and the exact same pigment is used before every ownership mask blend.
const soilMicroFrames=new Map()
function soilMicroNoise(realm,j,k){
 let n=Math.imul(realm+41,374761393)^Math.imul(j*13+k*97+107,668265263)
 n=Math.imul(n^n>>>13,1274126177)
 return ((n^n>>>16)>>>0)/4294967296
}
function soilMicroPattern(g,realm){
 if(!soilMicroFrames.has(realm)){
  const tile=document.createElement('canvas');tile.width=tile.height=256
  const ink=tile.getContext('2d'),p=geology[realm],grass=realm===0||realm===5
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
  soilMicroFrames.set(realm,tile)
 }
 const pattern=g.createPattern(soilMicroFrames.get(realm),'repeat')
 pattern.setTransform(new DOMMatrix().scale(.34))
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
function paintLands(g){
 if(!districts)createDistricts()
 const realms=nodes.map(architecture),kinds=[...new Set(realms)]
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 texture(g,kinds[0])
 if(kinds.length===1)return
 const mask=document.createElement('canvas'),layer=document.createElement('canvas')
 mask.width=320;mask.height=166;layer.width=g.canvas.width;layer.height=g.canvas.height
 const m=mask.getContext('2d'),buf=m.createImageData(320,166),l=layer.getContext('2d')
 // The destination may be the full map or a tightly zoomed viewport. Match
 // its exact world matrix rather than rasterising a miniature world first.
 const matrix=g.getTransform(),alpha=new Uint8Array(districts.length)
 for(const r of kinds.slice(1)){
  for(let i=0;i<districts.length;i++)alpha[i]=realms[districts[i]]===r?255:0
  const feather=terrainBoundaryMask(alpha,320,166)
  for(let i=0;i<feather.length;i++)buf.data[i*4+3]=feather[i]
  m.putImageData(buf,0,0)
  l.save();l.resetTransform();l.clearRect(0,0,layer.width,layer.height)
  l.setTransform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f)
  l.imageSmoothingEnabled=true;l.imageSmoothingQuality='high';texture(l,r)
  l.globalCompositeOperation='destination-in';l.drawImage(mask,0,0,640,332);l.restore()
  g.save();g.resetTransform();g.drawImage(layer,0,0);g.restore()
 }
}
function refreshLands(){
 const key=nodes.map(a=>architecture(a)+siteName(a)+(a.o===1?'yards':'')).join('-')
 if(ground&&landKey===key)return
 const kinds=new Set(nodes.map(architecture))
 for(const r of kinds)loadLand(r)
 const next=landscape()
 decorate(next.getContext('2d'))
 fadingGround=ground&&landKey&&time>0&&quality.value!=='Low'?ground:null
 transitionTime=time;landKey=key;lastRadar=-1
 ground=next
 ground.oncontextrestored=()=>{landKey='';loop.still=false}
}
function revealLand(){
 if(!fadingGround)return
 const t=clamp((time-transitionTime)/2.4,0,1)
 if(t>=1){fadingGround=null;return}
 c.save();c.globalAlpha=1-t*t*(3-2*t);c.drawImage(fadingGround,0,0,640,332);c.restore()
}

// Replace baked scenery under settlements before roads and the playable river are drawn.
// Sample a clear patch of the same biome at native scale and feather the outer verge.
function prepareSites(g){
 const patch=document.createElement('canvas')
 patch.width=420;patch.height=348
 const b=patch.getContext('2d')
 for(const a of nodes){
 const realm=architecture(a),img=realm<4?art[realm]:terrainTwo
 if(!img.naturalWidth)continue
 const sw=img.width/(realm<4?1:2),sh=img.height/(realm<4?1:2)
 const ox=realm<4?0:sw*(realm%2),oy=realm<6?0:sh
 const footprints=[a,...lots.filter(q=>q.a===a)]
 for(const v of footprints){
 const main=v===a
 const rx=main?(a.castle?65:53):39,ry=main?(a.castle?56:47):33
 const x=v.x,y=v.y-(main?9:3)
 const width=rx*6,height=ry*6
 const u=.49+.14*Math.sin(x*.33),t=.5+.09*Math.cos(y*.17)
 const w=sw*rx/320,h=sh*ry/166
 b.clearRect(0,0,width,height)
 b.drawImage(img,ox+sw*u-w/2,oy+sh*t-h/2,w,h,0,0,width,height)
 // The sampled settlement patch must carry the same world-space material,
 // otherwise crisp terrain detail disappears in a disk around buildings.
 b.save();b.setTransform(3,0,0,3,-(x-rx)*3,-(y-ry)*3)
 b.fillStyle=soilMicroPattern(b,realm);b.fillRect(x-rx,y-ry,rx*2,ry*2);b.restore()
 b.save();b.scale(width/2,height/2);b.translate(1,1)
 const fade=b.createRadialGradient(0,0,0,0,0,1)
 fade.addColorStop(0,'black');fade.addColorStop(.59,'black');fade.addColorStop(.81,'#0009');fade.addColorStop(1,'#0000')
 b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(-1,-1,2,2);b.restore()
 g.drawImage(patch,0,0,width,height,x-rx,y-ry,rx*2,ry*2)
 }
 }
}
