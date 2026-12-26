// Original deterministic liquid materials, transparent decals and reusable UI frames.
// Shared periodic noise comes from procedural-textures.js. No external dependencies.
(function(root){
 'use strict'
 const TAU=2*Math.PI, LIMIT_BYTES=16*1024*1024, LIMIT_ENTRIES=64, CANVAS_BYTES=8*1024*1024
 const cache=new Map(), canvasCache=new Map()
 let cacheBytes=0,canvasBytes=0
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const lerp=(a,b,t)=>a+(b-a)*t
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 const wrap=x=>((x%1)+1)%1
 const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],clamp(t)))
 const scaled=(a,k)=>a.map(v=>clamp(v*k,0,255))
 const rgb=(v,fallback)=>{
  if(typeof v==='string'&&/^#[\da-f]{6}$/i.test(v))return [1,3,5].map(i=>parseInt(v.slice(i,i+2),16))
  if(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))return v.map(n=>clamp(n,0,255))
  return fallback
 }
 const aliases={water:{deep:'dark',mid:'base',shallow:'light',caustic:'accent'},lava:{basalt:'dark',crust:'base',vein:'accent',glow:'light'},cracks:{edge:'light'},moss_patch:{mid:'base'},slime:{mid:'base'},parchment:{paper:'base',aged:'dark',line:'accent',gold:'light'},metal:{steel:'base',gold:'accent'}}
 const palettes=Object.freeze({
  water:Object.freeze({deep:'#103953',mid:'#148393',shallow:'#36b6b5',caustic:'#d9fff0'}),
  lava:Object.freeze({basalt:'#241a26',crust:'#503039',vein:'#b83c22',glow:'#ff8d28',core:'#ffe6a0'}),
  cracks:Object.freeze({dark:'#251c22',edge:'#70615a'}),
  moss_patch:Object.freeze({dark:'#253c25',mid:'#547747',light:'#9da65c'}),
  slime:Object.freeze({dark:'#253554',mid:'#6855ae',light:'#aec4f3'}),
  parchment:Object.freeze({paper:'#dbc597',aged:'#927044',line:'#604320',gold:'#ad8948'}),
  metal:Object.freeze({dark:'#22232d',steel:'#53606c',light:'#a7b7b9',gold:'#d9ac5d',engrave:'#252b36'})
 })
 let loaded
 function engine(){
  if(!loaded)loaded=root.WildsTextures||(typeof module==='object'&&module.exports?require('./procedural-textures.js'):null)
  if(!loaded)throw Error('WildsTextures shared procedural module must be loaded first')
  return loaded
 }
 function int(v,fallback,min,max){return Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):fallback}
 function settings(type,options={},resolution=128){
  const central=engine(), config=root.STYLE_CONFIG||central.STYLE_CONFIG||{}
  const supplied=options.seed??config.seed??13219
  let seed=13219
  if(typeof supplied==='string'){seed=2166136261;for(let i=0;i<supplied.length;i++)seed=Math.imul(seed^supplied.charCodeAt(i),16777619);seed>>>=0}
  else if(Number.isFinite(supplied))seed=Math.trunc(supplied)>>>0
  const defaults=palettes[type],shared=config.palette?.[type],manual=options.palette?.[type]||options.palette
  const palette={}
  for(const key of Object.keys(defaults)){const alias=aliases[type]?.[key];palette[key]=rgb(manual?.[key]??manual?.[alias]??shared?.[key]??shared?.[alias],rgb(defaults[key]))}
  return {seed,resolution:int(options.resolution??config.resolution,resolution,16,512),frames:int(options.frames,12,2,24),palette}
 }
 function image(data,w,h){return engine().createImageData(data,w,h)}
 function materialResult(type,w,h,seed,color,heightMap,strength=2.5,extra={}){
  const normal=engine().deriveNormalMap(heightMap,w,h,strength)
  return {material:type,width:w,height:h,seed,albedo:image(color,w,h),heightMap,normal,normalMap:normal,...extra}
 }
 function bytes(v){
  return v.albedo.data.byteLength+v.heightMap.byteLength+v.normal.data.byteLength+(v.emissive?.data.byteLength||0)
 }
 function get(key){
  if(!cache.has(key))return null
  const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry.data
 }
 function remember(key,data){
  const size=bytes(data)
  if(size>LIMIT_BYTES)return data
  if(cache.has(key)){cacheBytes-=cache.get(key).size;cache.delete(key)}
  while(cache.size>=LIMIT_ENTRIES||cacheBytes+size>LIMIT_BYTES){
   const oldest=cache.keys().next().value
   cacheBytes-=cache.get(oldest).size;cache.delete(oldest)
  }
  cache.set(key,{data,size});cacheBytes+=size
  return data
 }
 function keyFor(type,cfg,...extra){return JSON.stringify([type,cfg.seed,cfg.resolution,cfg.frames,cfg.palette,...extra])}
 function put(data,i,color,alpha=255){
  data[i]=Math.round(clamp(color[0],0,255));data[i+1]=Math.round(clamp(color[1],0,255));data[i+2]=Math.round(clamp(color[2],0,255));data[i+3]=Math.round(clamp(alpha,0,255))
 }
 const fields=(tex,seed)=>{
  const p=(x,y,period,s)=>tex.periodicPerlin(x,y,period,(seed+s)>>>0)
  const f=(x,y,period,s,octaves=3)=>tex.fbm(x,y,period,(seed+s)>>>0,octaves)
  const v=(x,y,period,s)=>tex.toroidalVoronoi(x,y,period,(seed+s)>>>0)
  return {p,f,v}
 }
 // All coordinates inside the sampler are on a torus, including animated
 // shifts. Phase is a full turn; +1 repeats exactly.
 function liquidSampler(type,cfg){
  const {p,f,v}=fields(engine(),cfg.seed),c=cfg.palette
  return (x,y,phase)=>{
   x=wrap(x);y=wrap(y);phase=wrap(phase)
   if(type==='water'){
    const drift=phase*7
    const wx=.28*p(x*4+phase*4,y*4,4,11)
    const wy=.22*p(x*4,y*4-phase*4,4,17)
    const a=v(x*7+drift+wx,y*7+wy,7,23)
    const b=v(x*11-phase*11+wy,y*11+phase*11-wx,11,59)
    const ea=Math.max(0,a.edge??a.f2-a.f1),eb=Math.max(0,b.edge??b.f2-b.f1)
    // Narrow cell edges slide against one another, not with the same current.
    const ca= Math.exp(-ea*26),cb=Math.exp(-eb*32)
    const caustic=clamp(.33*ca+.35*cb+.45*ca*cb)
    const depth=clamp(.45+.7*f(x*4+phase*4,y*4,4,43))
    const ripple=.5+.5*Math.sin(TAU*(x*3+y*2+phase)+p(x*5,y*5,5,13)*2)
    let color=blend(c.deep,c.mid,depth)
    color=blend(color,c.shallow,.28*ripple+.22*depth)
    color=blend(color,c.caustic,caustic*(.65+.35*depth))
    const height=clamp(.47+.15*p(x*7+drift,y*7+wy,7,101)+.06*ripple+.04*(ca+cb))
    return {r:color[0],g:color[1],b:color[2],height,emission:0}
   }
   // Crust geometry is spatially fixed. Only light in the fissures pulses.
   const wx=.31*p(x*6,y*6,6,9)+.13*p(x*18,y*18,18,43),wy=.31*p(x*6,y*6,6,41)+.13*p(x*18,y*18,18,61)
   const cell=v(x*8+wx,y*8+wy,8,73)
   const edge=Math.max(0,cell.edge??cell.f2-cell.f1)
   const rough=clamp(.5+.72*f(x*9,y*9,9,91,3))
   const width=clamp(.42+.95*p(x*12,y*12,12,87))
   const fissure=1-smooth(.02,.105+width*.095,edge)
   const core=1-smooth(.007,.033+width*.052,edge)
   const pulse=.73+.19*Math.sin(TAU*phase+p(x*3,y*3,3,121)*3)+.08*Math.cos(TAU*(2*phase+x*2-y))
   const basin=blend(c.basalt,c.crust,.26+.6*rough)
   let color=blend(basin,c.vein,fissure*.68)
   color=blend(color,c.glow,clamp(fissure*pulse*.95))
   color=blend(color,c.core,clamp(core*pulse*.87))
   const height=clamp(.7+.12*rough-.56*fissure)
   return {r:color[0],g:color[1],b:color[2],height,emission:clamp(fissure*pulse)}
  }
 }
 function liquidType(type){
  if(type!=='water'&&type!=='lava')throw Error('Unknown liquid texture: '+type)
  return type
 }
 function sampleLiquid(type,x,y,phase=0,options={}){
  liquidType(type)
  if(![x,y,phase].every(Number.isFinite))throw TypeError('Liquid sample coordinates and phase must be finite')
  return liquidSampler(type,settings(type,options))(x,y,phase)
 }
 function generateLiquidTexture(type,timeOffset=0,options={}){
  liquidType(type)
  const cfg=settings(type,options)
  // Quantized, looped frame cache: rendering should use prepareLiquidAnimation()
  // once, then its frameAt() lookup (never per-pixel synthesize per render).
  const index=Math.floor(wrap(Number.isFinite(timeOffset)?timeOffset:0)*cfg.frames)
  const id=keyFor(type,cfg,index),prior=get(id);if(prior)return prior
  const n=cfg.resolution,phase=index/cfg.frames,pix=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n)
  const emission=type==='lava'?new Uint8ClampedArray(n*n*4):null
  const sample=liquidSampler(type,cfg)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,q=sample((x+.5)/n,(y+.5)/n,phase)
   put(pix,i*4,[q.r,q.g,q.b]);height[i]=q.height
   if(emission)put(emission,i*4,scaled(cfg.palette.glow,q.emission),255)
  }
  return remember(id,materialResult(type,n,n,cfg.seed,pix,height,type==='water'?2.2:3.1,{phase,frame:index,frames:cfg.frames,emissive:emission?image(emission,n,n):null}))
 }
 function prepareLiquidAnimation(type,options={}){
  liquidType(type)
  const cfg=settings(type,options)
  // Build outside the frame loop. The plan retains references even if global
  // LRU eviction happens while another scene's assets are prepared.
  const frames=Object.freeze(Array.from({length:cfg.frames},(_,i)=>generateLiquidTexture(type,(i+.1)/cfg.frames,options)))
  return Object.freeze({type,frames,frameAt(phase=0){return frames[Math.floor(wrap(Number.isFinite(phase)?phase:0)*frames.length)]}})
 }
 function decalType(type){
  if(type==='blood_or_slime'||type==='slime')return 'slime'
  if(type==='moss_patch'||type==='cracks')return type
  throw Error('Unknown detail decal: '+type)
 }
 function generateDetailDecal(type,options={}){
  type=decalType(type)
  const cfg=settings(type,options),id=keyFor('decal:'+type,cfg),prior=get(id);if(prior)return prior
  const {p,f,v}=fields(engine(),cfg.seed),n=cfg.resolution,c=cfg.palette
  const pix=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n).fill(.5)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,u=(x+.5)/n,vv=(y+.5)/n
   const dx=(u-.5)*2,dy=(vv-.5)*2,r=Math.hypot(dx,dy)
   // A hard zero at the outermost border, with smoothly feathered stamp
   // edges; texture can be painted onto terrain without a rectangular seam.
   const border=smooth(.015,.12,Math.min(x,y,n-1-x,n-1-y)/(n-1))
   const noise=f(u*5,vv*5,5,19,3),silhouette=1-smooth(.61,.88,r+.14*noise)
   const mask=border*silhouette
   if(type==='cracks'){
    const warp=.21*p(u*7,vv*7,7,41),cell=v(u*6+warp,vv*6-warp,6,31)
    const e=cell.edge??cell.f2-cell.f1,crack=(1-smooth(.012,.1,e))*mask
    const chipped=clamp(.5+.6*p(u*12,vv*12,12,71))
    put(pix,i*4,blend(c.dark,c.edge,chipped*.45),255*crack)
    height[i]=clamp(.5-.24*crack)
   }else if(type==='moss_patch'){
    const grain=clamp(.5+.8*f(u*14,vv*14,14,29,3))
    const patch=mask*smooth(.22,.61,grain)
    let color=blend(c.dark,c.mid,grain)
    color=blend(color,c.light,smooth(.6,.94,grain)*.67)
    put(pix,i*4,color,255*patch)
    height[i]=clamp(.5+.17*patch)
   }else{
    // Fantastical iridescent slime, intentionally not a realistic wound or
    // blood effect; irregular lobes and small glassy highlights.
    const lobe=.11*p(u*6,vv*6,6,53)+.065*Math.cos(Math.atan2(dy,dx)*5+.8)
    const pool=border*(1-smooth(.55,.83,r+lobe))
    const gloss=clamp(.5+.55*p(u*8,vv*8,8,17))
    let color=blend(c.dark,c.mid,smooth(.25,.7,gloss))
    const gleam=Math.exp(-Math.pow((u-.35)*4,2)-Math.pow((vv-.29)*7,2))
    color=blend(color,c.light,pool*gloss*gleam*.68)
    put(pix,i*4,color,225*pool)
    height[i]=clamp(.5+.19*pool)
   }
  }
  return remember(id,materialResult(type,n,n,cfg.seed,pix,height,2.4))
 }
 function uiStyle(style){
  if(style==='parchment'||style==='metal')return style
  throw Error('Unknown UI frame style: '+style)
 }
 function generateUIFrame(width=128,height=96,style='parchment',options={}){
  uiStyle(style)
  const w=int(width,128,32,1024),h=int(height,96,32,1024),cfg=settings(style,options)
  const fillCenter=typeof options.fillCenter==='boolean'?options.fillCenter:style==='parchment'
  const id=keyFor('ui:'+style,cfg,w,h,fillCenter),prior=get(id);if(prior)return prior
  const {p,f}=fields(engine(),cfg.seed),c=cfg.palette
  const inset=Math.min(32,Math.max(8,Math.round(Math.min(w,h)*.25)))
  const slice=Object.freeze({left:inset,right:inset,top:inset,bottom:inset,center:Object.freeze({x:inset,y:inset,width:w-inset*2,height:h-inset*2})})
  const pix=new Uint8ClampedArray(w*h*4),heightMap=new Float32Array(w*h).fill(.5)
  // Corners are mirrored locally rather than stretched with panel size.
  const radius=Math.max(4,Math.round(inset*.45)),borderWidth=Math.max(5,Math.round(inset*.43))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,xx=Math.min(x,w-1-x),yy=Math.min(y,h-1-y),d=Math.min(xx,yy)
   const cornerDistance=Math.hypot(Math.max(0,radius-xx),Math.max(0,radius-yy))
   const alpha=255*(1-smooth(radius-.75,radius+.25,cornerDistance))
   const u=(x+.5)/w,v=(y+.5)/h
   const grain=clamp(.5+.7*f(u*11,v*11,11,17,3))
   const micro=clamp(.5+.5*p(u*31,v*31,31,41))
   const corner=xx<inset&&yy<inset
   const a=xx/inset,b=yy/inset
   const knot=Math.hypot((a-.42)*1.35,(b-.42)*1.35)
   const ring=Math.max(0,1-Math.abs(knot-.28)*35)
   const diamond=1-smooth(.014,.06,Math.abs(a+b-.84)-Math.abs(a-b)*.3)
   let color,depth=.5,opacity=alpha
   if(style==='parchment'){
    color=blend(c.paper,c.aged,(.15+.33*(1-grain))*(1-smooth(0,inset*1.25,d)*.7))
    color=scaled(color,.93+.12*micro)
    const innerLine=1-smooth(.45,1.4,Math.abs(d-borderWidth))
    const outerLine=1-smooth(.35,.95,Math.abs(d-2))
    color=blend(color,c.line,outerLine*.7+innerLine*.55)
    if(corner){
     // Small etched leaf/diamond flourish, retained by fixed-size corners.
     const leaf=ring*.76+diamond*smooth(.08,.2,a)*smooth(.08,.2,b)*(1-smooth(.65,.9,Math.max(a,b)))*.43
     color=blend(color,c.gold,leaf)
    }
    depth=clamp(.48+.04*grain-.07*innerLine)
    if(!fillCenter&&d>=inset){opacity=0;depth=.5}
   }else{
    const bevel=1-smooth(0,borderWidth,d)
    const lip=1-smooth(.45,1.7,Math.abs(d-borderWidth))
    const outerRim=1-smooth(.3,1.2,Math.abs(d-2))
    const light=clamp(.4+.6*grain+(y<h*.5?.15:-.12))
    color=blend(c.dark,c.steel,light)
    color=blend(color,c.light,bevel*.36+lip*.49)
    color=blend(color,c.gold,outerRim*.83+lip*.36)
    color=scaled(color,.88+.18*micro)
    if(corner){
     const rivet=Math.hypot(xx-inset*.53,yy-inset*.53)
     const rivetBody=1-smooth(radius*.38,radius*.47,rivet)
     const rim=1-smooth(.5,1.4,Math.abs(rivet-radius*.42))
     color=blend(color,c.engrave,ring*.65)
     color=blend(color,c.gold,rivetBody*.86)
     color=blend(color,c.light,rim*.55)
     if(rivetBody)color=scaled(color,1+.12*(1-smooth(0,radius*.33,Math.hypot(xx-inset*.46,yy-inset*.46))))
     depth=clamp(.5+.17*bevel+.2*rivetBody)
    }else depth=clamp(.5+.21*bevel+.07*lip)
    if(d>=inset&&!fillCenter){opacity=0;depth=.5}
   }
   put(pix,i*4,color,opacity);heightMap[i]=depth
  }
  return remember(id,materialResult('ui:'+style,w,h,cfg.seed,pix,heightMap,style==='metal'?3.1:1.4,{style,slice,fillCenter}))
 }
 // Convert one static albedo to a reusable canvas. Canvas cache is small
 // and separate from the typed-array LRU; no hidden animation timers.
 function surfaceCanvas(surface,doc=root.document){
  if(!doc?.createElement)throw Error('A document is required for surfaceCanvas')
  if(canvasCache.has(surface)){
   const entry=canvasCache.get(surface);canvasCache.delete(surface);canvasCache.set(surface,entry);return entry.canvas
  }
  const c=doc.createElement('canvas');c.width=surface.width;c.height=surface.height
  c.getContext('2d').putImageData(surface.albedo,0,0)
  const size=surface.width*surface.height*4
  if(size>CANVAS_BYTES)return c
  while(canvasCache.size>=16||canvasBytes+size>CANVAS_BYTES){
   const oldest=canvasCache.keys().next().value;canvasBytes-=canvasCache.get(oldest).size;canvasCache.delete(oldest)
  }
  canvasCache.set(surface,{canvas:c,size});canvasBytes+=size;return c
 }
 // Optional browser-ready plan: upload all frame pixels once as well.
 // frameAt thereafter only returns a retained canvas reference.
 function prepareLiquidCanvasAnimation(type,options={},doc=root.document){
  const plan=prepareLiquidAnimation(type,options),frames=Object.freeze(plan.frames.map(f=>surfaceCanvas(f,doc)))
  return Object.freeze({type,frames,frameAt(phase=0){return frames[Math.floor(wrap(Number.isFinite(phase)?phase:0)*frames.length)]}})
 }
 function drawNineSlice(ctx,source,slice,x,y,w,h){
  if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return
  const sx=[0,slice.left,source.width-slice.right,source.width],sy=[0,slice.top,source.height-slice.bottom,source.height]
  const horizontal=Math.min(1,w/(slice.left+slice.right)),vertical=Math.min(1,h/(slice.top+slice.bottom))
  const dx=[x,x+slice.left*horizontal,x+w-slice.right*horizontal,x+w],dy=[y,y+slice.top*vertical,y+h-slice.bottom*vertical,y+h]
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
   const sw=sx[col+1]-sx[col],sh=sy[row+1]-sy[row],dw=dx[col+1]-dx[col],dh=dy[row+1]-dy[row]
   if(sw>0&&sh>0&&dw>1e-9&&dh>1e-9)ctx.drawImage(source,sx[col],sy[row],sw,sh,dx[col],dy[row],dw,dh)
  }
 }
 function clearSurfaceCache(){cache.clear();canvasCache.clear();cacheBytes=0;canvasBytes=0}
 function surfaceCacheInfo(){return Object.freeze({entries:cache.size,bytes:cacheBytes,canvases:canvasCache.size,canvasBytes})}
 const api=Object.freeze({generateLiquidTexture,prepareLiquidAnimation,prepareLiquidCanvasAnimation,sampleLiquid,generateDetailDecal,generateUIFrame,surfaceCanvas,drawNineSlice,clearSurfaceCache,surfaceCacheInfo})
 if(typeof module==='object'&&module.exports)module.exports=api
 root.WildsSurfaceArt=api
})(typeof globalThis==='object'?globalThis:this)
