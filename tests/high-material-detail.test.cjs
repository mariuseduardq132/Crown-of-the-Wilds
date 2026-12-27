const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=n=>fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8')
test('High quality produces independently drawn fine biome material at identical world period; other presets reuse original tile',()=>{
 let made=0,draws=0
 const shape=()=>({scale(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},ellipse(){},fill(){draws++}})
 const c=vm.createContext({Math,quality:{value:'Medium'},geology:Array.from({length:8},()=>['#917349','#515045','#b4ac8b','#586a26','#bec75e']),seed:42,DOMMatrix:class{scale(v){this.factor=v;return this}},document:{createElement(){made++;return{getContext:shape}}},target:{createPattern(tile){return{tile,setTransform(t){this.factor=t.factor}}}}})
 vm.runInContext(read('territories'),c)
 const run=s=>vm.runInContext(s,c),lo=run('soilMicroPattern(target,0)'),baseDraws=draws
 assert.equal(lo.tile.width,256);assert.equal(lo.factor,.34)
 c.quality.value='High';const hi=run('soilMicroPattern(target,0)')
 assert.equal(hi.tile.width,384);assert.equal(hi.tile.width*hi.factor,lo.tile.width*lo.factor)
 assert(draws-baseDraws>baseDraws,'native finer elements drawn in addition to baseline')
 assert.notEqual(hi.tile,lo.tile);assert.equal(run('soilMicroPattern(target,0)').tile,hi.tile)
 assert.equal(c.seed,42)
 c.quality.value='Low';assert.equal(run('soilMicroPattern(target,0)').tile,lo.tile)
 assert.equal(made,2)
 c.quality.value='High';run('for(let r=0;r<8;r++)soilMicroPattern(target,r)')
 assert.equal(run('soilMicroHighFrames.size'),8);assert.equal(run('soilMicroFrames.size'),1)
})
test('High surface grains have a native doubled sample density with identical period and independent preset cache',()=>{
 const s=read('terrain'),a=s.indexOf('function surfaceGrainPixels'),b=s.indexOf('function terrainFinish',a)
 let built=0
 const c=vm.createContext({Math,quality:{value:'High'},document:{createElement(){built++;return{getContext(){return{createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){}}}}}},DOMMatrix:class{scale(v){this.factor=v;return this}},g:{createPattern(tile){return{tile,setTransform(t){this.factor=t.factor}}}}})
 vm.runInContext(s.slice(a,b),c)
 const h=vm.runInContext('surfaceGrain(g,true)',c);assert.equal(h.tile.width,256);assert.equal(h.factor,.25)
 c.quality.value='Medium';const m=vm.runInContext('surfaceGrain(g,true)',c);assert.equal(m.tile.width,128);assert.equal(m.factor,.5)
 assert.equal(h.tile.width*h.factor,m.tile.width*m.factor)
 c.quality.value='Low';assert.equal(vm.runInContext('surfaceGrain(g,true)',c).tile,m.tile);assert.equal(built,2)
})
test('quality switches invalidate world and zoom bakes so High is actually selected',()=>{
 const s=read('terrain'),a=s.indexOf("quality.addEventListener('change',"),b=s.indexOf('// At overview scale',a)
 let listener,clear=0
 const c=vm.createContext({quality:{value:'High',addEventListener(_,fn){listener=fn}},propCache:{clear(){clear++}},detailTile:{},cachedScenery:{},tracks:[1],groundBase:{},ground:{},fadingGround:{},landKey:'old',loop:{still:true}})
 vm.runInContext(s.slice(a,b),c);listener()
 assert.equal(clear,1);assert.equal(c.ground,null);assert.equal(c.groundBase,null);assert.equal(c.detailTile,null);assert.equal(c.landKey,'')
})
test('High menu material uses existing source dimensions, never changes annotated atlas or animation',()=>{
 const css=fs.readFileSync(__dirname+'/../css/material-detail.css','utf8')
 assert.match(css,/data-visual-quality="high"/);assert.match(css,/council-detail.webp/)
 assert.match(css,/menu-grain.webp/);assert.doesNotMatch(css,/#atlas|@keyframes|animation:/)
 assert.match(read('material-quality'),/document.documentElement.dataset.visualQuality/)
 assert(fs.statSync(__dirname+'/../assets/textures/ui/council-detail.webp').size<850000)
 assert(fs.statSync(__dirname+'/../assets/textures/ui/menu-grain.webp').size<30000)
})

test('material menu class follows the real persisted/current quality selection',()=>{
 const handlers={},quality={value:'Medium',addEventListener(k,fn){handlers[k]=fn}},document={documentElement:{dataset:{}}}
 vm.runInNewContext(read('material-quality'),{quality,document})
 assert.equal(document.documentElement.dataset.visualQuality,'medium')
 quality.value='High';handlers.input();assert.equal(document.documentElement.dataset.visualQuality,'high')
 quality.value='Low';handlers.change();assert.equal(document.documentElement.dataset.visualQuality,'low')
})
test('desktop High samples settlement patches directly at 4x and leaves world destination exact',()=>{
 const matrices=[],draws=[],g={canvas:{width:2560},drawImage(...v){draws.push(v)}},b={clearRect(){},drawImage(){},save(){},restore(){},setTransform(...v){matrices.push(v)},scale(){},translate(){},createRadialGradient(){return{addColorStop(){}}},fillRect(){}}
 const c=vm.createContext({Math,g,scene:0,quality:{value:'High'},nodes:[{x:200,y:120,castle:true}],lots:[],architecture:()=>0,art:[{naturalWidth:1672,width:1672,height:941}],document:{createElement:()=>({getContext:()=>b})}})
 vm.runInContext(read('territories'),c)
 vm.runInContext("soilMicroPattern=()=> 'micro';prepareSites(g)",c)
 assert.deepEqual(matrices,[[4,0,0,4,-540,-220]])
 assert.equal(draws[0][0].width,560);assert.equal(draws[0][0].height,464)
 assert.deepEqual(draws[0].slice(-4),[135,55,130,112])
})
