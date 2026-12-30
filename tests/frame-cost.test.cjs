const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/terrain.js'),'utf8')
function terrainHelpers(lanes){
 const ctx=vm.createContext({lanes,ROAD:18,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)})
 vm.runInContext(source.slice(source.indexOf('const roadMetals'),source.indexOf('function roadSurface')),ctx)
 return ctx
}
test('road paint join plan has exactly the old point-wise results, reused only for the same map',()=>{
 const lanes=[[{x:0,y:0},{x:18,y:0},{x:36,y:0}], [{x:18,y:18},{x:18,y:12},{x:18,y:36}], [{x:36,y:18},{x:60,y:18},{x:60,y:50}], [{x:60,y:70},{x:60,y:88},{x:60,y:99}]]
 lanes[3].start=1;lanes[3].end=2
 const ctx=terrainHelpers(lanes),a=vm.runInContext('roadPaintPlan()',ctx)
 const expected=a.roads.map(lane=>lane.slice(0,-1).map(p=>a.roads.some(other=>other!==lane&&other.some(q=>Math.abs(p.x-q.x)<18&&Math.hypot(p.x-q.x,p.y-q.y)<18))))
 assert.deepEqual(Array.from(a.joins,r=>Array.from(r,Boolean)),Array.from(expected,r=>Array.from(r)))
 assert.equal(vm.runInContext('roadPaintPlan()',ctx),a);ctx.lanes=lanes.slice();assert.notEqual(vm.runInContext('roadPaintPlan()',ctx),a)
})
test('opaque pigment raster exactly matches prior pixel colors and geometry',()=>{
 const ctx=terrainHelpers([]);ctx.biome=(x,y)=>(x+y)%8
 const result=vm.runInContext('roadPigmentPixels(biome)',ctx),colors=vm.runInContext('roadMetals.slice()',ctx)
 assert.equal(result.length,160*83*4)
 for(let y=0;y<83;y++)for(let x=0;x<160;x++){
  const rgb=Number.parseInt(colors[ctx.biome(x*4+2,y*4+2)].slice(1),16)
  assert.deepEqual(Array.from(result.slice(4*(y*160+x),4*(y*160+x)+4)),[rgb>>16,rgb>>8&255,rgb&255,255])
 }
})
test('rank drawing reuses visibility only within a frame across sprites and badges',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../js/legions.js'),'utf8');let calls=0
 const ctx=vm.createContext({fog:{checked:true},seen:u=>{calls++;return u.visible}})
 vm.runInContext(src.slice(src.indexOf('function rankVisibility'),src.indexOf('function drawRanks')),ctx)
 const u={visible:true},v={visible:false};ctx.u=u;ctx.v=v;vm.runInContext('var frame=rankVisibility();frame(u);frame(u);frame(v);frame(v)',ctx);assert.equal(calls,2)
 u.visible=false;v.visible=true;assert.equal(vm.runInContext('frame(u)',ctx),true);assert.deepEqual(Array.from(vm.runInContext('var next=rankVisibility();[next(u),next(v)]',ctx)),[false,true]);assert.equal(calls,4)
 ctx.friend={o:1,visible:false};assert.equal(vm.runInContext('next(friend)',ctx),true);assert.equal(calls,4);ctx.fog.checked=false;assert.equal(vm.runInContext('rankVisibility()(u)',ctx),true);assert.equal(calls,4)
})
test('visibility returns prior owner, castle, fog and radius outcomes',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../js/navigation.js'),'utf8'),ctx=vm.createContext({fog:{checked:true},state:{tech:0},lights:[{x:100,y:100,castle:true},{x:20,y:80,castle:false}],dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)})
 vm.runInContext(src.slice(src.indexOf('function seen('),src.indexOf('function veilMap(')),ctx)
 for(const tech of [0,3])for(const fog of [false,true]){ctx.state.tech=tech;ctx.fog.checked=fog;for(let x=0;x<640;x+=7)for(let y=0;y<332;y+=11){const u={x,y,o:y%3?2:1},expected=!fog||u.o===1||ctx.lights.some(v=>Math.hypot(x-v.x,y-v.y)<(v.castle?99:tech>=3?90:74));assert.equal(ctx.seen(u),expected)}}
 assert.equal(ctx.seen({x:300,y:300,castle:false}),true);ctx.fog.checked=true;ctx.dist=()=>{throw Error('square root on warm visibility path')};assert.equal(ctx.seen({x:100,y:100,o:2}),true);ctx.lights=null;assert.equal(ctx.seen({x:300,y:300,o:2}),undefined)
})
test('soil relief reuses bounded luminance buffer without leaking pixels',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../js/landscape.js'),'utf8'),ctx=vm.createContext({Image:class {},clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});vm.runInContext(src,ctx)
 const g={canvas:{width:20,height:20},save(){},resetTransform(){},restore(){},getImageData(){return{data:new Uint8ClampedArray(this.canvas.width*this.canvas.height*4).fill(80)}},putImageData(f){this.result=Array.from(f.data)}};ctx.g=g;vm.runInContext('soilRelief(g)',ctx)
 const first=vm.runInContext('soilLightScratch',ctx),pixels=g.result;vm.runInContext('soilRelief(g)',ctx);assert.equal(vm.runInContext('soilLightScratch',ctx),first);assert.deepEqual(g.result,pixels);g.canvas.width=15;vm.runInContext('soilRelief(g)',ctx);assert.equal(vm.runInContext('soilLightScratch.length',ctx),300)
})
test('lake glints do not build the heavy clip without visible glints',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../js/terrain-ambient.js'),'utf8');let clips=0,strokes=0,paths=0
 const c={save(){},restore(){},clip(){clips++},beginPath(){},moveTo(){},quadraticCurveTo(){},stroke(){strokes++}}
 const ctx=vm.createContext({c,region:{flow:1},terrainMotion:()=>true,quality:{value:'High'},touchPlots:{matches:false},waterBandPath(){paths++},lakeWidth:()=>5,crossings:[],waterY:()=>160,lightVisible:()=>true})
 vm.runInContext(src.slice(src.indexOf('function lakeGlints')),ctx);vm.runInContext('lakeGlints(3)',ctx);assert.equal(paths,0);assert.equal(clips,0);assert.equal(strokes,0);ctx.lakeWidth=()=>8;ctx.lightVisible=()=>false;vm.runInContext('lakeGlints(3)',ctx);assert.equal(paths,0);assert.equal(strokes,0);ctx.lightVisible=()=>true;vm.runInContext('lakeGlints(3)',ctx);assert.equal(paths,1);assert.equal(clips,1);assert.equal(strokes,17)
})
