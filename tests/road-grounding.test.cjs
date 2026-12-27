const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
test('tiny road and courtyard flecks have rounded irregular outlines without using the gameplay RNG',()=>{
 const source=read('landscape'),start=source.indexOf('function groundFleck('),end=source.indexOf('function courtyard(',start)
 const calls=[],g={beginPath(){},moveTo(...p){calls.push(p)},lineTo(...p){calls.push(p)},quadraticCurveTo(...p){calls.push(p)},closePath(){},fill(){},fillRect(){throw Error('square chip')}}
 const c=vm.createContext({g,Math,seed:913});vm.runInContext(source.slice(start,end),c)
 vm.runInContext('groundFleck(g,10,12,2,1.4,.62)',c)
 assert(calls.length>=4);assert(calls.every(a=>a.every(Number.isFinite)));assert.equal(c.seed,913)
})
test('road shoulders and courtyard trails use the small shared fleck rather than rect mosaics',()=>{
 const terrain=read('terrain'),road=terrain.slice(terrain.indexOf('function roadPaint'),terrain.indexOf('const goods'))
 const landscape=read('landscape'),yard=landscape.slice(landscape.indexOf('function courtyard'),landscape.indexOf('function settlementLights'))
 assert.match(road,/groundFleck\(g,/);assert.match(yard,/groundFleck\(g,/)
 assert.match(road,/lineCap='butt'/)
 // No hard square chips in the densely repeated shoulder scatter.
 assert.doesNotMatch(road,/fillRect\(x,y,w,w\*\.69\)/)
})
test('built plot footing reuses a biome stamp and cached contact shadow',()=>{
 const source=read('plots'),plots=source.slice(source.indexOf('function drawPlots'),source.indexOf('function placeBuilding'))
 assert.match(plots,/realm=id===0\?architecture\(a\):subduedBiomeAt\(x,y\)/)
 assert.match(plots,/sceneryContactFrame\(realm,/)
 assert.match(plots,/mineGroundFrame\(subduedBiomeAt\(x,y\),/)
 assert.match(plots,/contactShadow\(c,/)
 assert.doesNotMatch(plots,/softSpot\(c,1,-1,13,6/)
})

test('biome microdetail is cached, world aligned, palette-specific and does not read the game RNG',()=>{
 const draws=[],palettes=[],geology=[['#917349','#515045','#b4ac8b','#586a26','#bec75e'],[],[],['#715365','#3c3042','#ad839c','#643655','#dc91bc']]
 let created=0
 const context=vm.createContext({Math,geology,seed:913,DOMMatrix:class{scale(v){this.factor=v;return this}},document:{createElement(){created++;const g={beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},ellipse(){},fill(){palettes.push(g.fillStyle)}};return{getContext:()=>g}}}})
 const target={createPattern(tile){return{tile,setTransform(m){draws.push(m.factor)}}}}
 context.target=target
 vm.runInContext(read('territories'),context)
 const green=vm.runInContext('soilMicroPattern(target,0)',context),greenColors=palettes.slice();palettes.length=0
 const purple=vm.runInContext('soilMicroPattern(target,3)',context),purpleColors=palettes.slice()
 assert.notEqual(green.tile,purple.tile);assert.equal(vm.runInContext('soilMicroPattern(target,0)',context).tile,green.tile)
 assert.equal(created,2);assert.equal(context.seed,913);assert(draws.every(v=>v===.34))
 assert.notDeepEqual(greenColors,purpleColors);assert(greenColors.length<=1000&&purpleColors.length<=1000)
})

test('settlement replacement patches carry the identical world-aligned biome texture before feathering',()=>{
 const transforms=[],fills=[],g={drawImage(){}},b={clearRect(){},drawImage(){},save(){},restore(){},setTransform(...v){transforms.push(v)},scale(){},translate(){},createRadialGradient(){return{addColorStop(){}}},fillRect(...v){fills.push(v)}}
 const context=vm.createContext({Math,g,scene:0,nodes:[{x:200,y:120,castle:true}],lots:[],architecture:()=>0,art:[{naturalWidth:1672,width:1672,height:941}],document:{createElement:()=>({getContext:()=>b})}})
 vm.runInContext(read('territories'),context)
 vm.runInContext("soilMicroPattern=(_,realm)=>{if(realm!==0)throw Error('biome');return 'micro'};prepareSites(g)",context)
 assert.deepEqual(transforms,[[3,0,0,3,-405,-165]])
 assert.deepEqual(fills[0],[135,55,130,112])
})
