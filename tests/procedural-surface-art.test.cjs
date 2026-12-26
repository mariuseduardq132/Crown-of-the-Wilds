const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const art=require('../js/procedural-surface-art')
const hash=v=>crypto.createHash('sha256').update(Buffer.from(v.buffer,v.byteOffset,v.byteLength)).digest('hex')
const rgba=v=>v.albedo.data
function valid(v,w,h){
 assert.equal(v.width,w);assert.equal(v.height,h)
 assert.equal(rgba(v).length,w*h*4);assert.equal(v.normal.data.length,w*h*4);assert.equal(v.heightMap.length,w*h)
 assert(v.heightMap.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
}
test('water and lava are deterministic periodic tiles; time also loops exactly',()=>{
 for(const type of ['water','lava']){
  const options={resolution:48,seed:77,frames:12}
  const a=art.generateLiquidTexture(type,0,options)
  valid(a,48,48);assert(rgba(a).every((x,i)=>i%4!==3||x===255))
  assert.equal(a,art.generateLiquidTexture(type,1,options),'same loop phase and cache key')
  assert.notEqual(hash(rgba(a)),hash(rgba(art.generateLiquidTexture(type,.25,options))))
  for(const [x,y] of [[.03,.99],[.38,.7],[.999,.01],[.13,.42]]){
   const p=art.sampleLiquid(type,x,y,.38,options)
   for(const q of [art.sampleLiquid(type,x+1,y,.38,options),art.sampleLiquid(type,x,y-1,.38,options),art.sampleLiquid(type,x,y,1.38,options)]){
    for(const k of ['r','g','b','height','emission'])assert(Math.abs(p[k]-q[k])<1e-6,k+' seam discrepancy '+type)
   }
  }
  assert.notEqual(hash(rgba(a)),hash(rgba(art.generateLiquidTexture(type,0,{...options,seed:78}))))
 }
})
test('prepared liquid playback selects already-generated frames, static lava crust does not move',()=>{
 const plan=art.prepareLiquidAnimation('lava',{resolution:32,seed:9,frames:8})
 assert.equal(plan.frames.length,8)
 for(let i=0;i<200;i++)assert(plan.frames.includes(plan.frameAt(i/37)))
 assert.equal(plan.frameAt(0),plan.frameAt(1))
 assert.equal(plan.frameAt(-.5),plan.frameAt(.5))
 assert.equal(new Set(plan.frames.map(f=>hash(f.heightMap))).size,1,'lava crust geometry static')
 assert(new Set(plan.frames.map(f=>hash(rgba(f)))).size>3)
 assert(plan.frames.every(f=>f.emissive?.data?.length===32*32*4))
})
test('decals have fully transparent, tile-safe edges and meaningful interior coverage',()=>{
 const kinds=['cracks','moss_patch','blood_or_slime'],hashes=[]
 for(const kind of kinds){
  const d=art.generateDetailDecal(kind,{resolution:64,seed:123})
  valid(d,64,64);const a=rgba(d)
  for(let x=0;x<64;x++)for(let y of [0,63])assert.equal(a[(y*64+x)*4+3],0)
  for(let y=0;y<64;y++)for(let x of [0,63])assert.equal(a[(y*64+x)*4+3],0)
  assert(a.some((v,i)=>i%4===3&&v>80),kind+' no visible interior')
  assert.equal(d,art.generateDetailDecal(kind,{resolution:64,seed:123}))
  hashes.push(hash(a))
 }
 assert.equal(new Set(hashes).size,3)
 assert.equal(hash(rgba(art.generateDetailDecal('slime',{resolution:64,seed:123}))),hashes[2],'safe fantastical slime alias')
})
test('UI frames are deterministic parchment/metal with reusable geometry and no painting beyond the frame',()=>{
 for(const style of ['parchment','metal']){
  const a=art.generateUIFrame(96,72,style,{seed:321})
  valid(a,96,72);assert.equal(a,art.generateUIFrame(96,72,style,{seed:321}));assert(a.slice.left>=8&&a.slice.top>=8)
  assert.equal(a.slice.left+a.slice.right+a.slice.center.width,96)
  assert.equal(a.slice.top+a.slice.bottom+a.slice.center.height,72)
  assert.equal(rgba(a)[3],0,'outermost corner clear')
  assert(rgba(a).some((p,i)=>i%4===3&&p>200),'frame itself visible')
  const center=rgba(a)[(36*96+48)*4+3]
  assert.equal(center,style==='metal'?0:255)
  assert.notEqual(hash(rgba(a)),hash(rgba(art.generateUIFrame(96,72,style,{seed:322}))))
 }
 let calls=[];const source={width:96,height:72},frame=art.generateUIFrame(96,72,'metal')
 art.drawNineSlice({drawImage:(...a)=>calls.push(a)},source,frame.slice,5,10,210,90)
 assert.equal(calls.length,9)
 for(const call of calls)assert(call.slice(1).every(Number.isFinite)&&call[3]>0&&call[4]>0&&call[7]>0&&call[8]>0)
 assert.equal(Math.min(...calls.map(c=>c[5])),5)
 assert.equal(Math.max(...calls.map(c=>c[5]+c[7])),215)
 assert.equal(Math.min(...calls.map(c=>c[6])),10)
 assert.equal(Math.max(...calls.map(c=>c[6]+c[8])),100)
})
test('input sanitization and bounded cache, no unsupported type or unbounded dimensions',()=>{
 assert.throws(()=>art.generateLiquidTexture('unknown'),/Unknown/)
 assert.throws(()=>art.generateDetailDecal('unknown'),/Unknown/)
 assert.throws(()=>art.generateUIFrame(96,72,'unknown'),/Unknown/)
 art.clearSurfaceCache()
 for(let i=0;i<80;i++)art.generateDetailDecal('moss_patch',{seed:i,resolution:32})
 const cache=art.surfaceCacheInfo();assert(cache.entries<=64&&cache.bytes<=16*1024*1024)
 art.clearSurfaceCache();assert.equal(art.surfaceCacheInfo().entries,0)
})
test('canvas-ready liquid animation uploads each frame once and playback performs no canvas work',()=>{
 let creates=0,uploads=0
 const doc={createElement(tag){assert.equal(tag,'canvas');creates++;return {getContext:()=>({putImageData(){uploads++}})}}}
 art.clearSurfaceCache()
 const a=art.prepareLiquidCanvasAnimation('water',{resolution:32,seed:555,frames:6},doc)
 assert.equal(creates,6);assert.equal(uploads,6)
 for(let i=0;i<200;i++)assert(a.frames.includes(a.frameAt(i/31)))
 assert.equal(creates,6);assert.equal(uploads,6)
 assert.equal(a.frameAt(0),a.frameAt(1))
 assert(art.surfaceCacheInfo().canvasBytes<=8*1024*1024)
})
test('ES6 exports share the classic API; seeded regeneration and palette overrides are deterministic',async()=>{
 const esm=await import('../js/procedural-surface-art.mjs')
 assert.equal(esm.default,art)
 const opts={resolution:32,seed:'Aether estuary',palette:{water:{dark:'#07324c',base:'#106476',light:'#32a9b2',accent:'#ffffff'}}}
 const first=hash(rgba(art.generateLiquidTexture('water',.25,opts)))
 art.clearSurfaceCache()
 assert.equal(first,hash(rgba(esm.generateLiquidTexture('water',.25,opts))))
 assert.notEqual(first,hash(rgba(esm.generateLiquidTexture('water',.25,{...opts,palette:{water:{base:'#aa22bb'}}}))))
})
