const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync('js/heraldry.js','utf8')
const ctx={};vm.runInNewContext(src.slice(src.indexOf('// Joint coordinates'),src.indexOf('function drawFighter')),ctx)
test('trot alternates diagonal support with a planted near hoof throughout a full gait',()=>{
 for(let i=0;i<64;i++){
  const phase=i*Math.PI/32
  const a=ctx.horseLift(phase),b=ctx.horseLift(phase+Math.PI)
  assert.ok(Math.min(a,b)<1e-8&&Math.max(a,b)<=1)
  assert.ok(Math.abs(a-ctx.horseLift(phase+2*Math.PI))<1e-8)
 }
})
test('only two native horse silhouettes use registered cutouts, never scorpion, boss or DLC',()=>{
 for(let n=0;n<8;n++)for(let role=0;role<5;role++){
  const u={guard:true,nation:n,role,skin:18+n*3+role}
  assert.equal(ctx.horseActor(u),role===2&&(n===0||n===3))
  assert.equal(ctx.horseActor({...u,boss:true}),false)
 }
})
