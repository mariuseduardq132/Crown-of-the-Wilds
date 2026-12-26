const test=require('node:test'),assert=require('node:assert/strict')
const T=require('../js/procedural-textures.js')
test('periodic gradient Perlin, fBm and toroidal Voronoi repeat across both axes including negatives',()=>{
 for(const p of [1,3,8,19])for(const [x,y] of [[.23,.61],[-2.7,7.2],[3.8,-1.125],[0,0]]){
  for(const fn of [T.periodicPerlin,T.fbm]){
   const a=fn(x,y,p,47)
   assert(Number.isFinite(a)&&Math.abs(a)<=1)
   assert(Math.abs(a-fn(x+p,y,p,47))<1e-9)
   assert(Math.abs(a-fn(x,y-p,p,47))<1e-9)
  }
  const a=T.toroidalVoronoi(x,y,p,47),b=T.toroidalVoronoi(x+p,y-p,p,47)
  assert(a.f1>=0&&a.f2>=a.f1&&a.edge>=0);assert.equal(a.id,b.id)
  for(const k of ['f1','f2','edge','dx','dy'])assert(Math.abs(a[k]-b[k])<1e-9,k)
 }
 assert.equal(T.periodicPerlin(3,2,8,47),0)
 assert.notEqual(T.fbm(.23,.61,8,47),T.fbm(.23,.61,8,48))
})
test('normal derivation wraps central differences and preserves flat normals',()=>{
 const flat=new Float32Array(16).fill(.5),n=T.deriveNormalMap(flat,4,4)
 for(let i=0;i<n.data.length;i+=4)assert.deepEqual([...n.data.slice(i,i+4)],[128,128,255,255])
 const size=32,h=new Float32Array(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)h[y*size+x]=.5+.2*Math.sin(2*Math.PI*x/size)
 const normal=T.deriveNormalMap(h,size,size,5)
 assert(normal.data[0]<128);assert(normal.data[(size-1)*4]<128)
 assert(Math.abs(normal.data[0]-normal.data[(size-1)*4])<=1)
})
test('each requested material is a distinct seeded finite texture with valid albedo/height/normal/lit data',()=>{
 const terrain=['grass','dirt','sand','snow'],arch=['stone_wall','wood_planks','brick'],all=[]
 for(const m of [...terrain,...arch]){
  const generator=terrain.includes(m)?T.generateTerrainTexture:T.generateArchitectureTexture
  const a=generator(m,{seed:300,resolution:64}),b=T.generateTexture(m,{seed:300,resolution:64})
  assert.equal(a,b,m);assert.equal(a.width,64);assert.equal(a.height,64)
  for(const key of ['albedo','normal','lit']){const v=a[key];assert.equal(v.data.length,64*64*4);assert(v.data instanceof Uint8ClampedArray);for(let i=3;i<v.data.length;i+=4)assert.equal(v.data[i],255)}
  assert(a.heightMap instanceof Float32Array);assert.equal(a.heightMap.length,4096)
  let min=1,max=0;for(const x of a.heightMap){assert(Number.isFinite(x)&&x>=0&&x<=1);min=Math.min(min,x);max=Math.max(max,x)}
  assert(max-min>.04,m)
  const c=T.generateTexture(m,{seed:301,resolution:64});assert.notDeepEqual(a.albedo.data,c.albedo.data,m)
  all.push(Buffer.from(a.albedo.data).toString('base64'))
 }
 assert.equal(new Set(all).size,7)
 assert.throws(()=>T.generateTerrainTexture('brick'))
 assert.throws(()=>T.generateArchitectureTexture('sand'))
})
test('all material samplers are toroidal in UV and do not create artificial seams',()=>{
 for(const m of ['grass','dirt','sand','snow','stone_wall','wood_planks','brick']){
  for(const [u,v] of [[.23,.61],[-.23,.48],[.0,.0],[.99,.028]]){
   const a=T.sampleMaterial(m,u,v,{seed:42}),b=T.sampleMaterial(m,u+1,v-1,{seed:42})
   assert(Math.abs(a.height-b.height)<1e-8,m)
   for(let i=0;i<3;i++)assert(Math.abs(a.color[i]-b.color[i])<1e-7,m)
  }
  const tex=T.generateTexture(m,{resolution:128,seed:41}),h=tex.heightMap,w=128
  let seam=0,inside=0
  for(let y=0;y<w;y++)seam+=Math.abs(h[y*w]-h[y*w+w-1])
  for(let x=0;x<w;x++)seam+=Math.abs(h[x]-h[(w-1)*w+x])
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   if(x>0)inside+=Math.abs(h[y*w+x]-h[y*w+x-1])
   if(y>0)inside+=Math.abs(h[y*w+x]-h[(y-1)*w+x])
  }
  const boundary=seam/(2*w),ordinary=inside/(2*w*(w-1))
  assert(boundary<ordinary*3+.025,JSON.stringify({m,boundary,ordinary}))
 }
})
test('global style immutable; palette/light overrides cache separately without changing original source',()=>{
 assert(Object.isFrozen(T.STYLE_CONFIG));assert(Object.isFrozen(T.STYLE_CONFIG.palette.grass))
 const base=T.generateTexture('grass',{seed:12,resolution:32})
 const recolor=T.generateTexture('grass',{seed:12,resolution:32,palette:{base:'#324731',accent:[228,181,91]}})
 assert.notDeepEqual(base.albedo.data,recolor.albedo.data)
 assert.deepEqual(base.heightMap,recolor.heightMap)
 const lit=T.generateTexture('grass',{seed:12,resolution:32,lightDirection:[1,0,1]})
 assert.deepEqual(base.albedo.data,lit.albedo.data);assert.deepEqual(base.normal.data,lit.normal.data);assert.notDeepEqual(base.lit.data,lit.lit.data)
 T.clearTextureCache()
 for(let i=0;i<40;i++)T.generateTexture('dirt',{resolution:32,seed:i})
 const info=T.getTextureCacheInfo()
 assert(info.entries<=info.maxEntries);assert(info.bytes<=info.maxBytes)
 assert.throws(()=>T.generateTexture('grass',{resolution:4096}))
 assert.throws(()=>T.generateTexture('no-such-material'))
})
test('textureCanvas reuses the exact generated cached bitmap and ES module re-exports core',async()=>{
 let made=0,uploads=0
 const doc={createElement(){made++;return{getContext(){return{createImageData(w,h){return{width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},putImageData(data){uploads++;assert(data.data.length)}}}}}}
 const a=T.textureCanvas('brick',{seed:9,resolution:32},doc),b=T.textureCanvas('brick',{seed:9,resolution:32},doc)
 assert.equal(a,b);assert.equal(made,1);assert.equal(uploads,1)
 const esm=await import('../js/procedural-textures.mjs');assert.equal(esm.generateTexture,T.generateTexture)
})
test('cache eviction enforces an actual byte budget and regeneration is deterministic',()=>{
 T.clearTextureCache()
 let original=T.generateTexture('dirt',{resolution:128,seed:987})
 const bytes=Buffer.from(original.albedo.data)
 T.clearTextureCache();const restored=T.generateTexture('dirt',{resolution:128,seed:987})
 assert.notEqual(original,restored);assert.deepEqual(bytes,Buffer.from(restored.albedo.data))
 T.clearTextureCache()
 for(let seed=0;seed<5;seed++)T.generateTexture('grass',{resolution:512,seed})
 const info=T.getTextureCacheInfo()
 assert.equal(info.entries,4);assert.equal(info.bytes,info.maxBytes)
 T.clearTextureCache();assert.equal(T.getTextureCacheInfo().bytes,0)
 assert.throws(()=>T.fbm(1,2,4,0,9))
 assert.throws(()=>T.periodicPerlin(0,0,0))
})
test('browser classic-script API creates native ImageData without CommonJS or a dependency',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
 const context=vm.createContext({ImageData:class ImageData{constructor(data,width,height){this.data=data;this.width=width;this.height=height}}})
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/procedural-textures.js'),'utf8'),context)
 const info=vm.runInContext("const t=WildsTextures.generateTerrainTexture('snow',{resolution:16});({global:STYLE_CONFIG===WildsTextures.STYLE_CONFIG, native:t.albedo instanceof ImageData, normal:t.normal instanceof ImageData, width:t.width})",context)
 assert.equal(info.global,true);assert.equal(info.native,true);assert.equal(info.normal,true);assert.equal(info.width,16)
})
