// High preset uses the new generated material relief over the authored scene.
// Seven fixed tile types, generated only on first use; no simulation/RNG input.
const proceduralSceneCache=new Map(), proceduralSceneSize=128
const proceduralBiomeTypes=['grass','snow','sand','dirt','dirt','grass','dirt','dirt']
const proceduralHigh=()=>typeof quality!=='undefined'&&quality.value==='High'&&typeof WildsTextures!=='undefined'
function proceduralSceneMaterial(type){
 if(!proceduralSceneCache.has(type)){
  const t=WildsTextures.generateTexture(type,{resolution:proceduralSceneSize}),pixels=t.lit.data,total=t.width*t.height
  const canvas=document.createElement('canvas');canvas.width=t.width;canvas.height=t.height
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(t.width,t.height),values=new Float32Array(total)
  let mean=0
  for(let i=0,k=0;i<total;i++,k+=4){values[i]=.299*pixels[k]+.587*pixels[k+1]+.114*pixels[k+2];mean+=values[i]}
  mean/=total
  for(let i=0,k=0;i<total;i++,k+=4){
   const delta=Math.max(-1,Math.min(1,(values[i]-mean)/67));values[i]=delta
   image.data[k]=image.data[k+1]=image.data[k+2]=128+delta*96;image.data[k+3]=255
  }
  ctx.putImageData(image,0,0);proceduralSceneCache.set(type,{canvas,values,width:t.width,height:t.height})
 }
 return proceduralSceneCache.get(type)
}
function proceduralRelief(type){
 if(!proceduralHigh())return ()=>0
 const m=proceduralSceneMaterial(type)
 return (x,y)=>m.values[((Math.floor(y)%m.height+m.height)%m.height)*m.width+(Math.floor(x)%m.width+m.width)%m.width]
}
function paintProceduralTerrain(g,realm,x=0,y=0,w=640,h=332){
 if(!proceduralHigh())return
 const material=proceduralSceneMaterial(proceduralBiomeTypes[realm]||'dirt')
 const pattern=g.createPattern(material.canvas,'repeat');if(!pattern)return
 pattern.setTransform(new DOMMatrix().scale(.48))
 // Neutral relief preserves the existing biome's colors and boundaries.
 g.save();g.globalCompositeOperation='soft-light';g.globalAlpha*=.40;g.fillStyle=pattern;g.fillRect(x,y,w,h);g.restore()
}
// Generated liquid frames are prepared once at the world bake. A small
// precomputed crossfade avoids abrupt frame changes or pixel synthesis in RAF.
let proceduralWaterPlan,proceduralLavaPlan,proceduralWaterGeometry
const proceduralLiquidPatterns=new WeakMap(),proceduralDecals=new Map(),proceduralLavaSites=[]
const proceduralSurfaceAvailable=()=>proceduralHigh()&&typeof WildsSurfaceArt!=='undefined'
function proceduralFrameMix(phase,count){const t=((phase%1+1)%1)*count,i=Math.floor(t);return [i,(i+1)%count,t-i]}
function prepareProceduralWater(){
 if(!proceduralSurfaceAvailable()||!region.flow||proceduralWaterPlan)return
 proceduralWaterPlan=WildsSurfaceArt.prepareLiquidCanvasAnimation('water',{resolution:64,frames:12})
}
function proceduralRiverPaths(){
 if(proceduralWaterGeometry?.region===region&&proceduralWaterGeometry.plan===tributaryPlan&&proceduralWaterGeometry.crossings===crossings)return proceduralWaterGeometry
 const wet=new Path2D(),dryBridge=new Path2D()
 const polygon=points=>{let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-b[0]*a[1]}if(area<0)points.reverse();for(let i=0;i<points.length;i++)i?wet.lineTo(...points[i]):wet.moveTo(...points[i]);wet.closePath()}
 const main=[]
 for(let x=0;x<=640;x+=2)main.push([x,waterY(x)+Math.sin(x*.31)*.39-lakeWidth(x)*.82-3.8])
 for(let x=640;x>=0;x-=2)main.push([x,waterY(x)+Math.sin(x*.31)*.39+lakeWidth(x)*.82+3.8])
 polygon(main)
 for(const branch of tributaryPlan||[]){const ps=branch.points,outline=[];if(ps.length<2)continue;for(const p of ps)outline.push([p.x+p.nx*p.w*.77,p.y+p.ny*p.w*.77]);for(let i=ps.length-1;i>=0;i--){const p=ps[i];outline.push([p.x-p.nx*p.w*.77,p.y-p.ny*p.w*.77])}polygon(outline)}
 // The painted bridge deck remains above the water; no overlay on the piers.
 let start=0
 for(const p of [...crossings].sort((a,b)=>a.x-b.x)){const end=Math.max(start,Math.min(640,p.x-19));if(end>start)dryBridge.rect(start,0,end-start,332);start=Math.max(start,Math.min(640,p.x+19))}
 if(start<640)dryBridge.rect(start,0,640-start,332)
 return proceduralWaterGeometry={region,plan:tributaryPlan,crossings,wet,dryBridge}
}
function paintProceduralWater(g,now){
 if(!proceduralSurfaceAvailable()||!proceduralWaterPlan||!region.flow||typeof Path2D==='undefined'||!(typeof terrainMotion==='function'?terrainMotion():pilotMotion()))return
 let patterns=proceduralLiquidPatterns.get(g)
 if(!patterns){patterns=proceduralWaterPlan.frames.map(canvas=>{const p=g.createPattern(canvas,'repeat');p?.setTransform(new DOMMatrix().scale(.54));return p});proceduralLiquidPatterns.set(g,patterns)}
 const paths=proceduralRiverPaths(),[i,j,f]=proceduralFrameMix(now*.22*region.flow,patterns.length),opacity=g.globalAlpha*.33
 g.save();g.clip(paths.dryBridge);g.clip(paths.wet);g.globalCompositeOperation='soft-light'
 if(patterns[i]){g.globalAlpha=opacity*(1-f);g.fillStyle=patterns[i];g.fillRect(0,0,640,332)}
 if(f>.001&&patterns[j]){g.globalAlpha=opacity*f;g.fillStyle=patterns[j];g.fillRect(0,0,640,332)}
 g.restore()
}
function paintProceduralDecal(g,p){
 if(!proceduralSurfaceAvailable()||Math.sin(p.x*3.1+p.y*4.6)<.28)return
 const type=p.biome===0||p.biome===5?'moss_patch':p.biome===3?'blood_or_slime':'cracks'
 if(!proceduralDecals.has(type))proceduralDecals.set(type,WildsSurfaceArt.surfaceCanvas(WildsSurfaceArt.generateDetailDecal(type,{resolution:64})))
 const s=p.w*.60;g.save();g.globalAlpha*=type==='blood_or_slime'?.22:.44;g.drawImage(proceduralDecals.get(type),p.x-s*.5,p.y+p.w*.24-s*.20,s,s*.50);g.restore()
}
function resetProceduralLava(){proceduralLavaSites.length=0}
function registerProceduralLava(x,y,r,realm){
 if(!proceduralSurfaceAvailable()||realm!==6||r<4||proceduralLavaSites.length>=8)return
 proceduralLavaSites.push({x,y,w:r*3.25,flip:basaltFlipped(x,y)})
}
function prepareProceduralLava(){
 if(!proceduralSurfaceAvailable()||!proceduralLavaSites.length||proceduralLavaPlan)return
 const stone=basaltFrame(6)
 if(!stone)return
 const frames=WildsSurfaceArt.prepareLiquidAnimation('lava',{resolution:64,frames:8}).frames
 // Use only generated emissive fissures, soft masked; do not introduce new
 // lava pools, barriers or terrain, just shine in the existing volcanic rock.
 proceduralLavaPlan=frames.map(frame=>{
  const t=document.createElement('canvas');t.width=t.height=frame.width;const g=t.getContext('2d'),image=g.createImageData(t.width,t.height),d=image.data,p=frame.emissive.data
  for(let y=0;y<t.height;y++)for(let x=0;x<t.width;x++){
   const k=(y*t.width+x)*4,r=Math.hypot((x+.5)/t.width*2-1,(y+.5)/t.height*2-1),edge=Math.max(0,Math.min(1,(1-r)*3.2));d[k]=255;d[k+1]=69+p[k]*.55;d[k+2]=22+p[k]*.18;d[k+3]=p[k]*edge*1.14
  }
  g.putImageData(image,0,0)
  // Clip once to the same transparent art used by basalt(), before scaling.
  g.globalCompositeOperation='destination-in'
  // Inset the mask by one texel to keep bilinear samples off bare soil.
  g.drawImage(stone,0,0,t.width,t.height)
  g.drawImage(stone,-1,0,t.width,t.height)
  g.drawImage(stone,1,0,t.width,t.height)
  g.drawImage(stone,0,-1,t.width,t.height)
  g.drawImage(stone,0,1,t.width,t.height)
  return t
 })
}
function paintProceduralLava(g,now){
 if(!proceduralSurfaceAvailable()||!proceduralLavaPlan||!proceduralLavaSites.length)return
 const [i,j,f]=proceduralFrameMix((typeof terrainMotion==='function'?terrainMotion():pilotMotion())?now*.20:0,proceduralLavaPlan.length),base=g.globalAlpha*.54
 g.save();g.globalCompositeOperation='screen'
 for(const p of proceduralLavaSites){
  const w=p.w
  g.save();g.translate(p.x,p.y);g.scale(p.flip?-1:1,1)
  g.globalAlpha=base*(1-f);g.drawImage(proceduralLavaPlan[i],-w*.5,-w*.64,w,w*.76)
  if(f>.001){g.globalAlpha=base*f;g.drawImage(proceduralLavaPlan[j],-w*.5,-w*.64,w,w*.76)}
  g.restore()
 }
 g.restore()
}
// CSS border-image is a native nine-slice: fixed ornamental corners, edges
// stretch but no center paint, preserving readable existing panel content.
let proceduralPanelObserver
const proceduralPanelFrames=new Map()
function setupProceduralPanels(){
 if(typeof MutationObserver!=='function'||typeof document.querySelectorAll!=='function')return
 const panels=[...document.querySelectorAll('#options,#guild')]
 const sync=()=>{if(!proceduralSurfaceAvailable())return;for(const panel of panels){if(!panel.open||panel.style.getPropertyValue('--procedural-frame'))continue
  const style=panel.id==='options'?'metal':'parchment'
  if(!proceduralPanelFrames.has(style)){
   const frame=WildsSurfaceArt.generateUIFrame(96,96,style,{fillCenter:false}),canvas=WildsSurfaceArt.surfaceCanvas(frame)
   proceduralPanelFrames.set(style,{url:canvas.toDataURL(),slice:frame.slice.left})
  }
  const f=proceduralPanelFrames.get(style);panel.style.setProperty('--procedural-frame','url("'+f.url+'")');panel.style.setProperty('--procedural-slice',f.slice);panel.classList.add('proceduralPanel')
 }}
 if(!proceduralPanelObserver){proceduralPanelObserver=new MutationObserver(sync);for(const panel of panels)proceduralPanelObserver.observe(panel,{attributes:true,attributeFilter:['open']})}
 sync()
}
