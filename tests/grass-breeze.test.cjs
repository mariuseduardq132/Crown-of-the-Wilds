const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const source=fs.readFileSync(path.join(__dirname,'../js/landscape.js'),'utf8')
function context(){
 const paints=[],g={save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(...a){paints.push(['root',...a])},lineTo(...a){paints.push(['line',...a])},quadraticCurveTo(...a){paints.push(['bend',...a])},fill(){},closePath(){}}
 const ctx=vm.createContext({seed:913,Math,Image:class {},g,c:g,roadCost:Float32Array.of(1),indexAt:()=>0,onRoadAt:()=>false,waterY:()=>280,lakeWidth:()=>0,quality:{value:'High'},pilotMotion:()=>true,touchPlots:{matches:false},view:{x:0,y:0,z:1},fadingGround:null,time:1})
 vm.runInContext('const rand=()=> (seed=seed*16807%2147483647)/2147483647;'+source,ctx)
 return {ctx,paints}
}
const exercise=`for(let i=0;i<80;i++)rushes(g,30+i*7,90+i%5*11,2.8,geology[0],record)`
test('breeze samples real grass without changing the existing paint or random stream',()=>{
 const a=context(),b=context();a.ctx.record=false;b.ctx.record=true
 vm.runInContext(exercise,a.ctx);vm.runInContext(exercise,b.ctx)
 assert.equal(a.ctx.seed,b.ctx.seed);assert.deepEqual(a.paints,b.paints)
 const tufts=vm.runInContext('windTufts',b.ctx)
 assert.ok(tufts.length>4&&tufts.length<=72)
 assert.ok(tufts.every(t=>t.realm===0&&t.blades.length===3&&t.r===2.8))
})
test('no samples on water, roads, or bare biomes, and the world cache is bounded',()=>{
 const {ctx}=context()
 vm.runInContext('for(let i=0;i<80;i++)rushes(g,20+i*7,90,3,geology[2],true)',ctx);assert.equal(vm.runInContext('windTufts.length',ctx),0)
 ctx.onRoadAt=()=>true;ctx.record=true
 vm.runInContext(exercise,ctx);assert.equal(vm.runInContext('windTufts.length',ctx),0)
 ctx.onRoadAt=()=>false;ctx.waterY=()=>100
 vm.runInContext('for(let i=0;i<80;i++)rushes(g,30+i*7,100,3,geology[0],true)',ctx);assert.equal(vm.runInContext('windTufts.length',ctx),0)
 ctx.waterY=()=>-512
 vm.runInContext('for(let y=40;y<300;y+=6)for(let x=15;x<620;x+=5)rushes(g,x,y,2,geology[0],true)',ctx)
 assert.equal(vm.runInContext('windTufts.length',ctx),72)
})
test('wind bends only grass tips while roots stay fixed and obeys quality, motion and camera bounds',()=>{
 const {ctx,paints}=context();ctx.record=true;vm.runInContext(exercise,ctx)
 paints.length=0;vm.runInContext('grassBreeze()',ctx)
 const previous=paints.slice();assert.ok(previous.some(p=>p[0]==='bend'))
 const roots=previous.filter(p=>p[0]==='root');assert.ok(roots.length<=40*3)
 paints.length=0;ctx.time=2.5;vm.runInContext('grassBreeze()',ctx)
 assert.deepEqual(paints.filter(p=>p[0]==='root'),roots);assert.notDeepEqual(paints,previous)
 paints.length=0;ctx.quality.value='Low';vm.runInContext('grassBreeze()',ctx);assert.equal(paints.length,0)
 ctx.quality.value='Medium';ctx.pilotMotion=()=>false;vm.runInContext('grassBreeze()',ctx);assert.equal(paints.length,0)
 ctx.pilotMotion=()=>true;ctx.view={x:10000,y:10000,z:3};vm.runInContext('grassBreeze()',ctx);assert.equal(paints.length,0)
})
