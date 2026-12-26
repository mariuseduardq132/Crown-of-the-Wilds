const fs=require('fs'),a=require('../js/procedural-surface-art'),tex=require('../js/procedural-textures')
fs.mkdirSync('qa-surface-art',{recursive:true})
const out={}
const save=(name,m,kind='albedo')=>{const d=m[kind];out[name]={w:m.width,h:m.height,slice:m.slice,rgba:Buffer.from(d.data).toString('base64')}}
for(const type of ['water','lava'])for(const [i,phase] of [0,.25,.5,.75].entries()){
 const f=a.generateLiquidTexture(type,phase,{resolution:128,seed:13719,frames:12})
 save(type+i,f)
 if(!i){save(type+'Normal',f,'normal');if(f.emissive)save(type+'Emission',f,'emissive')}
}
for(const type of ['cracks','moss_patch','blood_or_slime'])save(type,a.generateDetailDecal(type,{resolution:128,seed:13719}))
save('dirt',tex.generateTexture('dirt',{resolution:128,seed:13719}))
save('grass',tex.generateTexture('grass',{resolution:128,seed:13719}))
for(const style of ['parchment','metal'])save(style,a.generateUIFrame(160,112,style,{seed:13719}))
fs.writeFileSync('qa-surface-art/native-rgba.json',JSON.stringify(out))
a.clearSurfaceCache()
let info={}
for(const type of ['water','lava']){
 const start=performance.now(),p=a.prepareLiquidAnimation(type,{resolution:128,seed:13719,frames:12});const prep=performance.now()-start
 const t=performance.now();let last;for(let i=0;i<100000;i++)last=p.frameAt(i/73)
 info[type]={precomputeMs:Math.round(prep*10)/10,lookups100000Ms:Math.round((performance.now()-t)*10)/10,frames:p.frames.length,frameArrayBytes:p.frames.reduce((n,f)=>n+f.albedo.data.byteLength+f.heightMap.byteLength+f.normal.data.byteLength+(f.emissive?.data.byteLength||0),0)}
}
info.cache=a.surfaceCacheInfo()
fs.writeFileSync('qa-surface-art/benchmark.json',JSON.stringify(info,null,2));console.log(JSON.stringify(info,null,2))
