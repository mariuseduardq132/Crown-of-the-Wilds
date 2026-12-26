const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const src=fs.readFileSync(path.join(__dirname,'../js/terrain.js'),'utf8')
function harness(){
 const nodes=[{x:60,y:140,realm:0},{x:310,y:170,realm:3},{x:590,y:140,realm:1}]
 const context=vm.createContext({nodes,architecture:a=>a.realm,waterY:x=>150+8*Math.sin(x/90),lakeWidth:()=>0,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),Math,seed:311,ROAD:22})
 vm.runInContext(src.slice(src.indexOf('// Visual tributaries'),src.indexOf('function landscape')),context)
 return {context,get:s=>vm.runInContext(s,context)}
}
test('water climate tint varies continuously by original geography, not capture ownership or RNG',()=>{
 const {context,get}=harness()
 get('freezeWaterClimate()')
 const sample=get('Array.from({length:641},(_,x)=>waterClimateAt(x,150))')
 assert(sample[50][1]>sample[310][1]);assert(sample[580][2]>sample[50][2])
 for(let i=1;i<sample.length;i++)assert(sample[i].every((v,k)=>Math.abs(v-sample[i-1][k])<1))
 context.nodes[0].realm=3;context.nodes[2].realm=3
 const after=get('Array.from({length:641},(_,x)=>waterClimateAt(x,150))')
 assert.deepEqual(after,sample);assert.equal(context.seed,311)
})
test('main and tributary gradients share world-space tint at the confluence',()=>{
 const {context,get}=harness(),gradients=[]
 context.g={createLinearGradient(){const stops=[];gradients.push(stops);return{addColorStop(t,color){stops.push([t,color])}}}}
 get('freezeWaterClimate();var branches=surveyTributaries({flow:1,water:waterY,lake:lakeWidth,lanes:[],nodes:[],lots:[],crossings:[],trees:[],landmarks:[],seed:123});var b=branches[0];riverGradient(g,[34,87,110]);tributaryGradient(g,b,[34,87,110],1,true)')
 const [main,branch]=gradients
 assert(main.length>=20&&main[0][0]===0&&main.at(-1)[0]===1)
 assert(branch.length>=8&&branch[0][0]===0&&branch.at(-1)[0]===1)
 const expected=get('waterColor([34,87,110],riverTintAt(b.mouth),1,0)')
 assert.equal(branch.at(-1)[1],expected)
 assert.equal(context.seed,311)
})
test('irregular branch bank changes only the cached paint, not surveyed points or RNG',()=>{
 const {context,get}=harness(),vertices=[]
 context.g={beginPath(){vertices.length=0},moveTo(x,y){vertices.push([x,y])},lineTo(x,y){vertices.push([x,y])},closePath(){}}
 get('var b=surveyTributaries({flow:1,water:waterY,lake:lakeWidth,lanes:[],nodes:[],lots:[],crossings:[],trees:[],landmarks:[],seed:123})[0]')
 const snapshot=get('JSON.stringify(b)')
 get('tributaryBand(g,b,1,2.1,true)')
 const points=JSON.parse(snapshot).points
 assert.equal(vertices.length,points.length*2)
 for(let i=0;i<points.length;i++){const p=points[i],a=vertices[i],z=vertices[vertices.length-1-i];assert(Math.hypot(a[0]-p.x,a[1]-p.y)<=p.w+2.4);assert(Math.hypot(z[0]-p.x,z[1]-p.y)<=p.w+2.4)}
 assert.deepEqual(vertices[points.length-1],vertices[points.length])
 assert.equal(get('JSON.stringify(b)'),snapshot);assert.equal(context.seed,311)
})

test('water grain is a single small world-aligned cache, independent of gameplay randomness',()=>{
 const {context,get}=harness(),matrices=[];let created=0,fills=0
 context.DOMMatrix=class{scale(v){this.factor=v;return this}}
 context.document={createElement:()=>{created++;return{getContext:()=>({beginPath(){},ellipse(){},fill(){fills++}})}}}
 context.g={createPattern(tile){return{tile,setTransform(m){matrices.push(m.factor)}}}}
 const a=get('waterMaterial(g)'),b=get('waterMaterial(g)')
 assert.equal(a.tile,b.tile);assert.equal(created,1);assert.equal(a.tile.width,160);assert.equal(a.tile.height,96)
 assert.equal(fills,240);assert(matrices.every(v=>v===.42));assert.equal(context.seed,311)
})

test('confluence material uses one connected depth field rather than a bright lip across the branch',()=>{
 const {get}=harness()
 const samples=get(`var b={points:[{x:320,y:90,w:3},{x:320,y:waterY(320),w:.28}]};
 Array.from({length:14},(_,i)=>confluenceDepth(b,320,waterY(320)-12+i))`)
 assert(samples.every(p=>p.coverage>.99&&p.depth>.55))
 const outside=get('confluenceDepth(b,330,waterY(330)-10)')
 assert.equal(outside.coverage,0)
})
test('tributary sediment accents stay within the existing surveyed clearance and do not use RNG',()=>{
 const {context,get}=harness()
 const accents=get(`var b=surveyTributaries({flow:1,water:waterY,lake:lakeWidth,lanes:[],nodes:[],lots:[],crossings:[],trees:[],landmarks:[],seed:123})[0];
 tributaryBankAccents(b)`)
 assert(accents.length>12)
 assert(accents.some(p=>p.grass));assert(accents.some(p=>!p.grass))
 assert(accents.every(a=>a.offset-a.r>=a.width&&a.offset+a.r<a.width+4.5))
 assert.equal(context.seed,311)
})
