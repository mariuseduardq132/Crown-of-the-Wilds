const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const src=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
const ctx=vm.createContext({});vm.runInContext(src('territories'),ctx)
function feather(input,w,h){ctx.ink=input;return vm.runInContext(`featherTerrainMask(ink,${w},${h})`,ctx)}
test('territory feathering has smooth bounded weights and keeps the original encodings untouched',()=>{
 const w=30,h=12,input=Uint8Array.from({length:w*h},(_,i)=>i%w<15?0:255),copy=input.slice()
 const result=feather(input,w,h),row=Array.from(result.slice(5*w,6*w))
 assert.deepEqual(input,copy);assert.equal(row[0],0);assert.equal(row.at(-1),255)
 assert.ok(row.filter(v=>v>0&&v<255).length>=6)
 assert.ok(row.every((v,i)=>!i||v>=row[i-1]))
 assert.ok(row[14]>70&&row[15]<185)
 assert.deepEqual(Array.from(feather(new Uint8Array(w*h).fill(255),w,h)),Array(w*h).fill(255))
 assert.deepEqual(Array.from(feather(new Uint8Array(w*h),w,h)),Array(w*h).fill(0))
})
test('close zoom detail only builds after camera settles, reuses its viewport tile, and preserves RNG',()=>{
 const s=src('terrain'),start=s.indexOf('// Native-source close zoom'),end=s.indexOf('function drawPilotGround',start)
 let builds=0,draws=0,created=0,now=100,sample=[]
 const g={setTransform(...a){sample=a}}
 const context=vm.createContext({quality:{value:'High'},view:{x:140,y:55,z:2.6},fadingGround:null,ground:{},detailTile:null,lastCamera:'',stableAt:0,seed:123,map:{width:1920,height:996},c:{save(){},restore(){},resetTransform(){},drawImage(){draws++}},document:{createElement(){created++;return {getContext:()=>g}}},performance:{now:()=>now},paintLands(){builds++},prepareSites(){},soilRelief(){},terrainFinish(){},roadPaint(){context.seed=999},guardianTrailArt(){},decorate(){}})
 vm.runInContext(s.slice(start,end),context)
 const draw=()=>vm.runInContext('drawZoomGround(7.8)',context)
 draw();assert.equal(builds,0);assert.equal(draws,1)
 now+=250;draw();assert.equal(builds,1);assert.equal(created,1);assert.equal(context.seed,123);assert.deepEqual(sample,[7.8,0,0,7.8,-1092,-429])
 draw();assert.equal(builds,1);assert.equal(created,1)
 context.view.x=144;draw();assert.equal(builds,1)
 now+=250;draw();assert.equal(builds,2);assert.equal(created,1)
 context.quality.value='Medium';context.view.x=146;context.view.z=2.1;now+=250;draw();assert.equal(builds,2)
 context.view.z=2.6;draw();now+=250;draw();assert.equal(builds,2)
 now+=150;draw();assert.equal(builds,3);draw();assert.equal(builds,3)
 context.quality.value='Low';context.view.x=147;now+=500;draw();assert.equal(builds,3)
})

test('scenery footprint treatment tints the local base and feathers only its lower alpha',()=>{
 let draws=0,stops=[],materials=[],current=[]
 const ink={drawImage(){draws++},createLinearGradient(){current=[];stops.push(current);return{addColorStop(...v){current.push(v)}}},fillRect(){materials.push(ink.globalCompositeOperation)}}
 const local=vm.createContext({Image:class {},sheet:{naturalWidth:512},document:{createElement:()=>({getContext:()=>ink})}})
 vm.runInContext(src('landscape'),local)
 vm.runInContext("sceneryFrame(sheet,'tree',0,0,100,100,'#ffe9b619','#19262a22','#586a26',.86)",local)
 assert.equal(draws,1);assert.deepEqual(materials,['source-atop','source-atop','destination-in'])
 assert.ok(stops[1].some(v=>v[1].startsWith('#586a26')))
 assert.deepEqual(stops[2].slice(0,2),[[0,'#000'],[.86,'#000']])
 assert.equal(ink.globalCompositeOperation,'source-over')
})

test('terrain luminance finishing uses untransformed pixel coordinates even at close zoom',()=>{
 let original=true,restored=0,uploaded=0
 const g={canvas:{width:12,height:12},save(){},resetTransform(){original=false},restore(){original=true;restored++},getImageData(){assert.equal(original,false);return{data:new Uint8ClampedArray(12*12*4)}},putImageData(){assert.equal(original,false);uploaded++}}
 const local=vm.createContext({Image:class {},g,clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});vm.runInContext(src('landscape'),local)
 vm.runInContext('soilRelief(g)',local);assert.equal(uploaded,1);assert.equal(restored,1);assert.equal(original,true)
 g.getImageData=()=>{throw Object.assign(new Error('tainted'),{name:'SecurityError'})}
 vm.runInContext('soilRelief(g)',local);assert.equal(restored,2);assert.equal(original,true)
})
