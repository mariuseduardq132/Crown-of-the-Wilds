const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/terrain.js'),'utf8')
const part=source.slice(source.indexOf('// Small, seamless'),source.indexOf('function landscape(){'))
function load(){
 let created=0,uploaded=0,lastPattern,draws=0
 const ctx=vm.createContext({seed:913,Uint8ClampedArray,Math,DOMMatrix:class {scale(k){this.k=k;return this}},document:{createElement:()=>{created++;return {getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>{uploaded++}})}}}})
 vm.runInContext(part,ctx)
 ctx.target={createPattern:(tile,repeat)=>lastPattern={tile,repeat,setTransform(m){this.scale=m.k}},save(){},restore(){},createLinearGradient:()=>({addColorStop(){}}),fillRect(){draws++}}
 return {ctx,stats:()=>({created,uploaded,lastPattern,draws})}
}
test('road and soil grain are bounded, deterministic and independent of simulation seed',()=>{
 const {ctx}=load()
 const run=road=>vm.runInContext(`surfaceGrainPixels(128,${road})`,ctx)
 const road=run(true),soil=run(false)
 assert.deepEqual(run(true),road)
 assert.notDeepEqual(road,soil)
 for(const [pixels,max] of [[road,88],[soil,36]]){
  const alpha=pixels.filter((_,i)=>i%4===3)
  assert.ok(Math.max(...alpha)<=max)
  assert.ok(Math.max(...alpha)>10)
  assert.ok(new Set(alpha).size>10)
 }
 assert.equal(vm.runInContext('seed',ctx),913)
})
test('surface patterns cache exactly one tile per material and remain world aligned',()=>{
 const {ctx,stats}=load()
 const run=road=>vm.runInContext(`surfaceGrain(target,${road})`,ctx)
 const road=run(true),soil=run(false),second=run(true)
 assert.equal(road.tile,second.tile)
 assert.notEqual(soil.tile,road.tile)
 assert.deepEqual({created:stats().created,uploaded:stats().uploaded},{created:2,uploaded:2})
 assert.equal(road.repeat,'repeat')
 assert.equal(road.scale,.5)
 assert.equal(soil.scale,1)
 vm.runInContext('terrainFinish(target)',ctx)
 assert.equal(stats().draws,2)
 vm.runInContext('terrainFinish(target,true)',ctx)
 assert.equal(stats().lastPattern.scale,.34);assert.equal(stats().lastPattern.tile,soil.tile)
 assert.equal(stats().created,2);assert.equal(stats().draws,5)
})
