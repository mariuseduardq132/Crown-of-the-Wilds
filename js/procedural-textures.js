/* Dependency-free, deterministic materials. Browser classic script, Node
 * CommonJS and the companion .mjs entry share one API. Nothing is generated
 * on load, and callers cache prepared results rather than sampling per frame. */
;((root)=>{
 'use strict'
 const palette={
  grass:{base:'#586a26',dark:'#394a21',light:'#829447',accent:'#bec75e'},
  dirt:{base:'#917349',dark:'#57452e',light:'#b6a07a',accent:'#827439'},
  sand:{base:'#cc9154',dark:'#936139',light:'#edbd7b',accent:'#ffe4a0'},
  snow:{base:'#b8cbd8',dark:'#6f8da7',light:'#e7f2f7',accent:'#f4ffff'},
  stone_wall:{base:'#9d9680',dark:'#524c40',light:'#c8c0a8',accent:'#65743c'},
  wood_planks:{base:'#936c44',dark:'#51391f',light:'#bc965f',accent:'#d6b47a'},
  brick:{base:'#a86448',dark:'#604537',light:'#cc8d67',accent:'#b4a387'},
  water:{deep:'#103953',mid:'#148393',shallow:'#36b6b5',caustic:'#d9fff0'},
  lava:{basalt:'#241a26',crust:'#503039',vein:'#b83c22',glow:'#ff8d28',core:'#ffe6a0'},
  cracks:{dark:'#251c22',edge:'#70615a'},moss_patch:{dark:'#253c25',mid:'#547747',light:'#9da65c'},
  slime:{dark:'#253554',mid:'#6855ae',light:'#aec4f3'},
  parchment:{paper:'#dbc597',aged:'#927044',line:'#604320',gold:'#ad8948'},
  metal:{dark:'#22232d',steel:'#53606c',light:'#a7b7b9',gold:'#d9ac5d',engrave:'#252b36'}
 }
 for(const p of Object.values(palette))Object.freeze(p)
 const STYLE_CONFIG=Object.freeze({
  seed:13719,resolution:256,lightDirection:Object.freeze([-.45,-.60,.70]),palette:Object.freeze(palette)
 })
 const TERRAIN=Object.freeze(['grass','dirt','sand','snow'])
 const ARCHITECTURE=Object.freeze(['stone_wall','wood_planks','brick'])
 const MATERIALS=Object.freeze([...TERRAIN,...ARCHITECTURE])
 const TAU=Math.PI*2,SQRT2=Math.SQRT2,INV_SQRT2=Math.SQRT1_2
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
 const lerp=(a,b,t)=>a+(b-a)*t
 const wrap=(x,n)=>((x%n)+n)%n
 const fade=x=>x*x*x*(x*(x*6-15)+10)
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
 function seed32(seed){
  if(typeof seed==='string'){
   let h=2166136261
   for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i);h=Math.imul(h,16777619)}
   return h>>>0
  }
  if(!Number.isSafeInteger(seed))throw TypeError('Texture seed must be an integer or string')
  return seed>>>0
 }
 function hash(x,y,seed){
  let h=(Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1597334677))|0
  h=Math.imul(h^(h>>>13),1274126177)
  return (h^(h>>>16))>>>0
 }
 function hashUnit(x,y,seed){return hash(x,y,seed)/4294967296}
 function periodOK(p){if(!Number.isInteger(p)||p<1||p>4096)throw RangeError('Period must be a positive integer <= 4096')}
 function coordinatesOK(x,y){if(!Number.isFinite(x)||!Number.isFinite(y))throw TypeError('Noise coordinates must be finite')}
 function grad(h,x,y){
  switch(h&7){
   case 0:return x
   case 1:return -x
   case 2:return y
   case 3:return -y
   case 4:return (x+y)*INV_SQRT2
   case 5:return (-x+y)*INV_SQRT2
   case 6:return (x-y)*INV_SQRT2
   default:return (-x-y)*INV_SQRT2
  }
 }
 // Separate lattice periods internally allow true periodic anisotropic
 // material fibres (e.g. six vertical wood waves vs forty across boards).
 function perlinRect(x,y,px,py,seed){
  const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy
  const a=wrap(ix,px),b=wrap(ix+1,px),c=wrap(iy,py),d=wrap(iy+1,py)
  const tx=fade(dx),ty=fade(dy)
  const top=lerp(grad(hash(a,c,seed),dx,dy),grad(hash(b,c,seed),dx-1,dy),tx)
  const bottom=lerp(grad(hash(a,d,seed),dx,dy-1),grad(hash(b,d,seed),dx-1,dy-1),tx)
  return clamp(lerp(top,bottom,ty)*SQRT2,-1,1)||0
 }
 function periodicPerlin(x,y,period,seed=STYLE_CONFIG.seed){
  coordinatesOK(x,y);periodOK(period);return perlinRect(x,y,period,period,seed32(seed))
 }
 function fbmRect(x,y,px,py,seed,octaves){
  let total=0,weight=0,amp=1,freq=1
  for(let i=0;i<octaves;i++){
   total+=perlinRect(x*freq,y*freq,px*freq,py*freq,(seed+Math.imul(i,11113))>>>0)*amp
   weight+=amp;amp*=.5;freq*=2
  }
  return total/weight
 }
 function fbm(x,y,period,seed=STYLE_CONFIG.seed,octaves=4){
  coordinatesOK(x,y);periodOK(period)
  if(!Number.isInteger(octaves)||octaves<1||octaves>8)throw RangeError('fBm octaves must be 1..8')
  return fbmRect(x,y,period,period,seed32(seed),octaves)
 }
 // Search neighbouring *unwrapped* cells but hash their wrapped indices.
 // The nearest feature and its translated copies therefore agree at seams.
 // The second pass finds the nearest Voronoi bisector, not an F2-F1 guess.
 function voronoiRaw(x,y,period,seed){
  const ix=Math.floor(x),iy=Math.floor(y)
  let first=Infinity,second=Infinity,id=0,bx=0,by=0
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const cx=ix+i,cy=iy+j,h=hash(wrap(cx,period),wrap(cy,period),seed)
   const dx=cx+.08+.84*((h&65535)/65535)-x,dy=cy+.08+.84*((h>>>16)/65535)-y
   const sq=dx*dx+dy*dy
   if(sq<first){second=first;first=sq;id=h;bx=dx;by=dy}
   else if(sq<second)second=sq
  }
  let edge=Infinity
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const cx=ix+i,cy=iy+j,h=hash(wrap(cx,period),wrap(cy,period),seed)
   const dx=cx+.08+.84*((h&65535)/65535)-x,dy=cy+.08+.84*((h>>>16)/65535)-y
   const qx=dx-bx,qy=dy-by,q=qx*qx+qy*qy
   if(q>1e-12)edge=Math.min(edge,(dx*dx+dy*dy-first)/(2*Math.sqrt(q)))
  }
  return {f1:Math.sqrt(first),f2:Math.sqrt(second),edge:Math.max(0,edge),id,dx:bx,dy:by}
 }
 function toroidalVoronoi(x,y,period,seed=STYLE_CONFIG.seed){
  coordinatesOK(x,y);periodOK(period);return voronoiRaw(x,y,period,seed32(seed))
 }
 function rgb(value){
  if(Array.isArray(value)&&value.length===3&&value.every(n=>Number.isFinite(n)&&n>=0&&n<=255))return value.map(Number)
  if(typeof value==='string'){
   let hex=value.replace(/^#/,'')
   if(/^[0-9a-f]{3}$/i.test(hex))hex=hex.split('').map(c=>c+c).join('')
   if(/^[0-9a-f]{6}$/i.test(hex))return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
  }
  throw TypeError('Texture palette colors must be RGB triplets or hexadecimal colors')
 }
 function direction(value){
  const v=Array.isArray(value)?value:[value?.x,value?.y,value?.z]
  if(v.length!==3||!v.every(Number.isFinite))throw TypeError('Light direction must be a finite 3-vector')
  const d=Math.hypot(...v)
  if(d<1e-9)throw RangeError('Light direction cannot be zero')
  return v.map(n=>n/d)
 }
 function normalizeOptions(material,options={}){
  if(!MATERIALS.includes(material))throw RangeError('Unknown texture material: '+material)
  if(!options||typeof options!=='object')throw TypeError('Texture options must be an object')
  const resolution=options.resolution??STYLE_CONFIG.resolution
  if(!Number.isInteger(resolution)||resolution<16||resolution>512)throw RangeError('Texture resolution must be an integer 16..512')
  const seed=seed32(options.seed??STYLE_CONFIG.seed)
  const lightDirection=direction(options.lightDirection??STYLE_CONFIG.lightDirection)
  const extra=options.palette?.[material]??options.palette??{},p={}
  for(const k of ['base','dark','light','accent'])p[k]=rgb(extra[k]??STYLE_CONFIG.palette[material][k])
  return {material,resolution,seed,lightDirection,palette:p}
 }
 const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
 function tone(p,t,accent=0){
  t=clamp(t)
  return mix(t<.5?mix(p.dark,p.base,t*2):mix(p.base,p.light,(t-.5)*2),p.accent,clamp(accent))
 }
 function shifted(d){return d-Math.round(d)}
 // Coordinates are normalized UV, sampled at pixel centers. Each formula
 // repeats in UV; no duplicating the first row or pixel border.
 function sampleResolved(opts,u,v){
  const p=opts.palette,s=opts.seed,m=opts.material
  u=wrap(u,1);v=wrap(v,1)
  const n=(scale,salt=0)=>perlinRect(u*scale,v*scale,scale,scale,(s+salt)>>>0)
  const f=(scale,salt=0,oct=3)=>fbmRect(u*scale,v*scale,scale,scale,(s+salt)>>>0,oct)
  const broad=f(4,17),fine=f(23,91,3)
  let h,c
  switch(m){
   case 'grass':{
    const fibres=perlinRect(u*55,v*17,55,17,(s+451)>>>0)
    const blade=smooth(.08,.52,fibres)*smooth(-.25,.30,n(9,18))
    h=.46+.18*broad+.085*fine+.055*blade
    c=tone(p,.49+.30*broad+.15*fine+.13*blade,.09*blade)
    break
   }
   case 'dirt':{
    const coarse=n(15,119),grain=n(61,873),grit=smooth(.20,.58,grain)
    h=.45+.19*broad+.085*coarse+.035*grit
    c=tone(p,.49+.28*broad+.15*coarse+.11*grain,.055*grit)
    break
   }
   case 'sand':{
    // Uneven wind-worn ripples in a toroidal domain; the warped phase and
    // locally changing amplitude avoid a rigid repeated stripe pattern.
    const phase=TAU*(8*u+3*v+.46*f(3,167)+.17*f(7,168))
    const ripple=.78*Math.sin(phase)+.22*Math.sin(phase*2)
    const drift=.55+.45*smooth(-.26,.34,f(3,149)),grain=n(57,31)
    h=.47+.098*ripple*drift+.135*broad+.035*fine
    c=tone(p,.53+.11*ripple*drift+.26*broad+.09*grain,.075*smooth(.25,.75,grain))
    break
   }
   case 'snow':{
    const crust=smooth(.12,.63,n(47,391))
    h=.50+.16*broad+.07*fine+.035*crust
    c=tone(p,.61+.24*broad+.10*fine+.11*crust,.09*crust)
    break
   }
   case 'stone_wall':{
    const cells=6,wx=f(3,901,3)*.45,wy=f(3,251,3)*.45
    const cell=voronoiRaw(u*cells+wx,v*cells+wy,cells,(s+401)>>>0)
    const face=smooth(.028,.105,cell.edge)
    const bevel=smooth(.07,.20,cell.edge)
    const variation=(cell.id/4294967296-.5)*.25
    // Local fine fissures, restricted to actual stone, not artificial lines
    // through mortar. Both crack mask and line domains repeat on the tile.
    const fracture=(1-smooth(.014,.052,Math.abs(n(18,727))))*smooth(.10,.46,n(8,723))*bevel
    const moss=smooth(.08,.48,f(7,713,3))*(1-smooth(.12,.32,cell.edge))
    const mortar=mix(mix(p.dark,p.base,.17+.12*clamp(.5+fine)),p.accent,.20*moss)
    const stone=tone(p,.48+variation+.19*broad+.18*fine-.26*fracture,.38*moss)
    c=mix(mortar,stone,face)
    h=.17+face*(.46+.08*broad+.045*fine+.045*variation-.12*fracture)+.025*moss
    break
   }
   case 'wood_planks':{
    const count=6,uu=u*count+.055*f(3,151),board=Math.floor(uu),b=wrap(board,count)
    const x=uu-board,edge=Math.min(x,1-x)
    const joints=2+(hash(b,3,s)&1),jointOffset=hashUnit(b,2,(s+125)>>>0)
    const t=v*joints+jointOffset,y=wrap(t,1),end=Math.min(y,1-y)
    const face=smooth(.018,.061,edge)*smooth(.013,.045,end)
    const boardVar=(hashUnit(b,5,s)-.5)*.27
    const centerU=(b+.5+(hashUnit(b,6,s)-.5)*.40)/count,centerV=hashUnit(b,9,s)
    const kx=shifted(u-centerU)*count*1.8,ky=shifted(v-centerV)*5
    const r=Math.hypot(kx,ky),knot=1-smooth(.14,.58,r)
    const warpedU=u+.008*perlinRect(u*8,v*5,8,5,(s+139)>>>0)+.008*knot*Math.sin(ky*5)
    const grain=perlinRect(warpedU*72,v*8,72,8,(s+314)>>>0)
    const thin=perlinRect(warpedU*119,v*12,119,12,(s+712)>>>0)
    const rings=Math.cos(TAU*(r*3.4+.08*fine))*knot
    const timber=tone(p,.50+boardVar+.17*grain+.065*thin-.16*knot+.085*rings,.045*smooth(.1,.6,grain))
    c=mix(p.dark,timber,face)
    h=.21+face*(.39+.08*grain+.04*thin+.025*broad+.026*rings-.06*knot)
    break
   }
   case 'brick':{
    const rows=6,cols=4,yy=v*rows+.065*f(3,501),row=Math.floor(yy),rr=wrap(row,rows)
    const xx=u*cols+(rr%2)*.5+.065*f(3,797),col=Math.floor(xx),cc=wrap(col,cols)
    const fy=yy-row,fx=xx-col,edge=Math.min(fx,1-fx,fy,1-fy)
    const chipped=.011*n(37,81)
    const face=smooth(.025+chipped,.076+chipped,edge)
    const varColor=(hashUnit(cc,rr,s)-.5)*.24
    const pores=n(59,771),tile=tone(p,.50+varColor+.13*broad+.14*fine+.055*pores)
    const mortar=mix(p.dark,p.accent,.38+.10*fine)
    c=mix(mortar,tile,face)
    h=.16+face*(.43+.075*broad+.035*fine+.022*pores)
    break
   }
  }
  return {height:clamp(h),color:c}
 }
 function sampleMaterial(material,u,v,options={}){
  coordinatesOK(u,v);return sampleResolved(normalizeOptions(material,options),u,v)
 }
 function createImageData(data,width,height){
  if(!(data instanceof Uint8ClampedArray)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||data.length!==width*height*4)
   throw TypeError('Invalid RGBA image data')
  return typeof root.ImageData==='function'?new root.ImageData(data,width,height):{data,width,height}
 }
 function deriveNormalMap(heightMap,width,height,strength=2.5){
  if(!(heightMap instanceof Float32Array)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||
   heightMap.length!==width*height||!Number.isFinite(strength)||strength<0||strength>32)
   throw TypeError('Invalid height map or normal strength')
  const rgba=new Uint8ClampedArray(width*height*4)
  // Periodic central differences; normalize sample spacing against a
  // 128-pixel reference so the same UV relief stays comparable at 128/512.
  const sx=strength*width/256,sy=strength*height/256
  for(let y=0;y<height;y++){
   const up=wrap(y-1,height)*width,down=wrap(y+1,height)*width,row=y*width
   for(let x=0;x<width;x++){
    const i=row+x,k=i*4
    const dx=(heightMap[row+wrap(x+1,width)]-heightMap[row+wrap(x-1,width)])*sx
    const dy=(heightMap[down+x]-heightMap[up+x])*sy
    if(!Number.isFinite(dx)||!Number.isFinite(dy))throw TypeError('Height map contains non-finite samples')
    const n=1/Math.hypot(dx,dy,1)
    rgba[k]=Math.round((-dx*n*.5+.5)*255);rgba[k+1]=Math.round((-dy*n*.5+.5)*255)
    rgba[k+2]=Math.round((n*.5+.5)*255);rgba[k+3]=255
   }
  }
  return createImageData(rgba,width,height)
 }
 // An optional restrained illustrative light pass for Canvas, not PBR.
 // Return an independent image so the albedo remains unlit and reusable.
 function shadeAlbedo(albedo,normal,lightDirection=STYLE_CONFIG.lightDirection){
  if(!albedo||!normal||albedo.width!==normal.width||albedo.height!==normal.height||
   albedo.data?.length!==albedo.width*albedo.height*4||normal.data?.length!==albedo.data.length)
   throw TypeError('Albedo and normal dimensions must agree')
  const light=direction(lightDirection),a=albedo.data,n=normal.data,out=new Uint8ClampedArray(a.length)
  for(let k=0;k<a.length;k+=4){
   const dx=n[k]/127.5-1,dy=n[k+1]/127.5-1,dz=n[k+2]/127.5-1
   const shade=clamp(1+.28*(Math.max(-.25,dx*light[0]+dy*light[1]+dz*light[2])-light[2]),.66,1.22)
   out[k]=a[k]*shade;out[k+1]=a[k+1]*shade;out[k+2]=a[k+2]*shade;out[k+3]=a[k+3]
  }
  return createImageData(out,albedo.width,albedo.height)
 }
 const cache=new Map(),MAX_BYTES=16*1024*1024,MAX_ENTRIES=24
 let cacheBytes=0,canvasCache=new WeakMap()
 function makeKey(o){return JSON.stringify([o.material,o.seed,o.resolution,o.palette,o.lightDirection])}
 function generateTexture(material,options={}){
  const o=normalizeOptions(material,options),key=makeKey(o)
  if(cache.has(key)){
   const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry.texture
  }
  const size=o.resolution,total=size*size,rgba=new Uint8ClampedArray(total*4),heightMap=new Float32Array(total)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=y*size+x,k=i*4,a=sampleResolved(o,(x+.5)/size,(y+.5)/size)
   heightMap[i]=a.height;rgba[k]=a.color[0];rgba[k+1]=a.color[1];rgba[k+2]=a.color[2];rgba[k+3]=255
  }
  const albedo=createImageData(rgba,size,size),normal=deriveNormalMap(heightMap,size,size),lit=shadeAlbedo(albedo,normal,o.lightDirection)
  // Typed arrays are read-only by contract; caller may copy them before any
  // modification. Object.freeze protects only the result shape, not the data.
  const texture=Object.freeze({material,seed:o.seed,width:size,height:size,albedo,heightMap,normal,normalMap:normal,lit})
  const bytes=rgba.byteLength+heightMap.byteLength+normal.data.byteLength+lit.data.byteLength
  while(cache.size&&(cache.size>=MAX_ENTRIES||cacheBytes+bytes>MAX_BYTES)){
   const oldest=cache.keys().next().value;cacheBytes-=cache.get(oldest).bytes;cache.delete(oldest)
  }
  cache.set(key,{texture,bytes});cacheBytes+=bytes
  return texture
 }
 function generateTerrainTexture(type,options={}){
  if(!TERRAIN.includes(type))throw RangeError('Unknown terrain texture: '+type)
  return generateTexture(type,options)
 }
 function generateArchitectureTexture(type,options={}){
  if(!ARCHITECTURE.includes(type))throw RangeError('Unknown architecture texture: '+type)
  return generateTexture(type,options)
 }
 function textureCanvas(material,options={},doc=root.document){
  if(!doc||typeof doc.createElement!=='function')throw TypeError('A Canvas-capable document is required')
  const texture=generateTexture(material,options),kind=options.lit===true?'lit':'albedo'
  let docs=canvasCache.get(texture)
  if(!docs){docs=new WeakMap();canvasCache.set(texture,docs)}
  let maps=docs.get(doc)
  if(!maps){maps={};docs.set(doc,maps)}
  if(maps[kind])return maps[kind]
  const canvas=doc.createElement('canvas');canvas.width=texture.width;canvas.height=texture.height
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(texture.width,texture.height)
  image.data.set(texture[kind].data);ctx.putImageData(image,0,0);maps[kind]=canvas
  return canvas
 }
 function clearTextureCache(){cache.clear();cacheBytes=0;canvasCache=new WeakMap()}
 function getTextureCacheInfo(){return {entries:cache.size,bytes:cacheBytes,maxEntries:MAX_ENTRIES,maxBytes:MAX_BYTES}}
 const api=Object.freeze({STYLE_CONFIG,TERRAIN,ARCHITECTURE,MATERIALS,periodicPerlin,perlin:periodicPerlin,fbm,toroidalVoronoi,voronoi:toroidalVoronoi,
  normalizeOptions,sampleMaterial,createImageData,deriveNormalMap,normalFromHeight:deriveNormalMap,shadeAlbedo,
  generateTexture,generateTerrainTexture,generateArchitectureTexture,textureCanvas,clearTextureCache,getTextureCacheInfo})
 root.WildsTextures=api
 if(!root.STYLE_CONFIG)root.STYLE_CONFIG=STYLE_CONFIG
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
