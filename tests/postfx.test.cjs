const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/landscape.js'),'utf8')
function context(){
 let created=0,stops=[],draws=[],composites=[]
 const surface=()=>({getContext:()=>({createRadialGradient:()=>({addColorStop:(...v)=>stops.push(v)}),fillRect(){}})})
 const g={translate(){},transform(){},ellipse(){},beginPath(){},fill(){},stack:[],globalAlpha:.8,globalCompositeOperation:'source-over',save(){this.stack.push([this.globalAlpha,this.globalCompositeOperation])},restore(){[this.globalAlpha,this.globalCompositeOperation]=this.stack.pop()},drawImage(...v){draws.push([...v.slice(1),this.globalAlpha]);composites.push(this.globalCompositeOperation)}}
 const ctx=vm.createContext({seed:913,Math,Image:class {},document:{createElement:()=>{created++;return surface()}},g,c:g,time:23,level:4,faction:0,quality:{value:'High'},view:{x:0,y:0,z:1},touchPlots:{matches:false},pilotMotion:()=>true,region:{flow:1},waterY:()=>150,landAt:()=>0,clamp:(n,a,b)=>Math.max(a,Math.min(b,n))})
 vm.runInContext(source,ctx)
 return {ctx,g,draws,stops,composites,created:()=>created}
}
test('restrained tone shoulder opens shadows, compresses highlights, and remains monotonic',()=>{
 const {ctx}=context();const values=vm.runInContext('Array.from({length:256},(_,i)=>i+terrainToneDelta(i))',ctx)
 assert.ok(values[0]>0&&values[0]<6)
 assert.ok(values[255]<255&&values[255]>245)
 assert.ok(values.every((v,i)=>!i||v>=values[i-1]))
 assert.ok(Math.max(...values.map((v,i)=>Math.abs(i-v)))<=8)
 assert.equal(ctx.seed,913)
})
test('shared daylight drives directional shadows while quiet mode freezes their geometry',()=>{
 const {ctx}=context();const run=(t,m)=>vm.runInContext(`sceneLighting(${t},${m})`,ctx)
 const a=run(0,true),b=run(47,true),still1=run(0,false),still2=run(47,false)
 assert.notEqual(a.dx,b.dx);assert.ok(b.dusk>=0&&b.dusk<=1)
 assert.equal(still1.dx,still2.dx);assert.equal(still1.dy,still2.dy);assert.equal(still1.spread,still2.spread)
 assert.equal(still2.clock,0)
})
test('layered ambient occlusion keeps a fixed contact footprint while cast shadow follows light',()=>{
 const {ctx,g,draws,created}=context();vm.runInContext('actorShadow(g,100,60,8,2,sceneLighting(0,true),true)',ctx)
 assert.equal(draws.length,2);assert.equal(created(),1);assert.equal(g.globalAlpha,.8)
 const a=draws.map(v=>v.slice());draws.length=0;vm.runInContext('actorShadow(g,100,60,8,2,sceneLighting(47,true),true)',ctx)
 assert.notDeepEqual(draws[0],a[0]);assert.deepEqual(draws[1],a[1]);assert.equal(created(),1)
 draws.length=0;vm.runInContext('actorShadow(g,100,60,8,2,sceneLighting(47,true),false)',ctx);assert.equal(draws.length,1)
})
test('selective glow caches feathered stamps, bounds its cache, and preserves caller state',()=>{
 const {ctx,g,draws,stops,created}=context();vm.runInContext("bloomSpot(g,10,20,7,5,'#ffb970');bloomSpot(g,15,20,11,7,'#ffb970')",ctx)
 assert.equal(created(),1);assert.equal(draws.length,2);assert.equal(g.globalAlpha,.8);assert.match(stops.at(-1)[1],/00$/)
 vm.runInContext("for(let i=0;i<80;i++)bloomSpot(g,0,0,2,2,'#'+i.toString(16).padStart(6,'0'))",ctx)
 assert.ok(vm.runInContext('bloomFrames.size',ctx)<=18)
})
test('low avoids fog and reduced motion keeps the muted mist stationary; draw count is bounded',()=>{
 const {ctx,g,draws,composites}=context();vm.runInContext('groundMistPass()',ctx)
 assert.ok(draws.length>0&&draws.length<=8);assert.equal(g.globalCompositeOperation,'source-over');assert.ok(composites.every(v=>v==='screen'));assert.equal(ctx.seed,913)
 const moving=draws.map(v=>v.slice(0,4));draws.length=0;ctx.time=32;vm.runInContext('groundMistPass()',ctx);assert.notDeepEqual(draws.map(v=>v.slice(0,4)),moving)
 draws.length=0;ctx.pilotMotion=()=>false;vm.runInContext('groundMistPass()',ctx);const still=draws.map(v=>v.slice(0,4));draws.length=0;ctx.time=62;vm.runInContext('groundMistPass()',ctx);assert.deepEqual(draws.map(v=>v.slice(0,4)),still)
 draws.length=0;ctx.quality.value='Low';vm.runInContext('groundMistPass()',ctx);assert.equal(draws.length,0)
})

test('dry temperate ground receives no new mist and mobile Medium draws at most two puffs',()=>{
 const {ctx,draws}=context();ctx.region={flow:0};vm.runInContext('groundMistPass()',ctx);assert.equal(draws.length,0)
 ctx.region={flow:1};ctx.quality.value='Medium';ctx.touchPlots.matches=true;vm.runInContext('groundMistPass()',ctx);assert.ok(draws.length>0&&draws.length<=2)
})

test('baked building silhouettes get a soft edge without relying on browser filter blur',()=>{
 const {ctx,g,draws}=context();ctx.shade={width:660,height:240}
 vm.runInContext('bakedSoftShadow(g,shade)',ctx)
 assert.equal(draws.length,17)
 assert.ok(draws.some(v=>Math.abs(v[0])>6||Math.abs(v[1])>6))
 assert.ok(draws.some(v=>v[0]===0&&v[1]===0));assert.equal(g.globalAlpha,.8)
})
