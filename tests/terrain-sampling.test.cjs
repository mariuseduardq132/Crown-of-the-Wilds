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
 const underlay={canonical:true},underlaySamples=[]
 const g={setTransform(...a){sample=a},drawImage(source){assert.equal(source,underlay);underlaySamples.push(g.imageSmoothingQuality)}}
 const drawnAgain=()=>{throw Error('zoom must not repaint the terrain, road or soil texture')}
 const context=vm.createContext({quality:{value:'High'},view:{x:140,y:55,z:2.6},fadingGround:null,ground:{},groundBase:underlay,detailTile:null,lastCamera:'',stableAt:0,seed:123,map:{width:1920,height:996},c:{save(){},restore(){},resetTransform(){},drawImage(){draws++}},document:{createElement(){created++;return {getContext:()=>g}}},performance:{now:()=>now},paintLands:drawnAgain,prepareSites:drawnAgain,soilRelief:drawnAgain,terrainFinish:drawnAgain,roadPaint:drawnAgain,guardianTrailArt:drawnAgain,decorate(_,detail){assert.equal(detail,true);assert.equal(g.imageSmoothingQuality,'high');builds++;context.seed=999}})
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
 assert.deepEqual(underlaySamples,['high','high','medium'])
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

test('canonical underlay includes the baked roads and fine soil detail, not the overlying scenery',()=>{
 const s=src('terrain'),a=s.indexOf('function makeLandscapeJob(){'),b=s.indexOf('// A world-space pigment',a),events=[]
 let canvasId=0
 const make=()=>{const id=++canvasId;return{getContext:()=>({scale(){},drawImage(img){events.push(['snapshot',img.id])}}),id}}
 const context=vm.createContext({quality:{value:'High'},pilot:()=>false,screenRatio:()=>4,detailTile:null,lastCamera:'',groundBase:null,propCache:new Map(),document:{createElement:make},paintLands(){events.push('biome')},prepareSites(){events.push('sites')},soilRelief(){events.push('relief')},terrainFinish(_,detail){events.push(['grain',detail])},roadPaint(){events.push('roads')},guardianTrailArt(){events.push('guardian')}})
 vm.runInContext(s.slice(a,b),context)
 const ground=vm.runInContext('landscape()',context)
 assert.deepEqual(events,['biome','sites','relief',['grain',true],'roads','guardian',['snapshot',ground.id]])
 assert.notEqual(context.groundBase,ground);assert.equal(ground.width,2560)
 context.quality.value='Low';events.length=0;vm.runInContext('landscape()',context)
 assert.equal(context.groundBase,null);assert(!events.some(e=>Array.isArray(e)&&e[0]==='snapshot'))
})

test('pilot zoom also samples the canonical ground before the native scenery pass',()=>{
 const s=src('terrain'),a=s.indexOf('// Native-source close zoom'),b=s.indexOf('function stepMark',a),underlay={canonical:true},calls=[]
 let now=0
 const g={setTransform(){},drawImage(source){calls.push(source);assert.equal(source,underlay)}}
 const c={save(){},restore(){},resetTransform(){},drawImage(){}}
 const context=vm.createContext({quality:{value:'High'},view:{x:140,y:50,z:2.6},fadingGround:null,ground:{},groundBase:underlay,detailTile:null,lastCamera:'',stableAt:0,seed:123,map:{width:1920,height:996},c,cachedScenery:null,foreground:[],field:[],tracks:[],crossings:[],pilotMotion:()=>false,performance:{now:()=>now},document:{createElement:()=>({getContext:()=>g})},decorate(_,detail){assert(detail);calls.push('scenery');context.seed=456}})
 vm.runInContext(s.slice(a,b),context)
 vm.runInContext('drawPilotGround(7.8)',context);assert.deepEqual(calls,[])
 now+=150;vm.runInContext('drawPilotGround(7.8)',context)
 assert.deepEqual(calls,[underlay,'scenery']);assert.equal(context.seed,123)
 vm.runInContext('drawPilotGround(7.8)',context);assert.deepEqual(calls,[underlay,'scenery'])
})

test('visual biome transition is gently mottled, bounded and does not alter district coverage',()=>{
 const w=54,h=38,source=Uint8Array.from({length:w*h},(_,i)=>i%w<27?0:255),copy=source.slice()
 ctx.ink=source
 const a=vm.runInContext('terrainBoundaryMask(ink,'+w+','+h+')',ctx)
 const b=vm.runInContext('terrainBoundaryMask(ink,'+w+','+h+')',ctx)
 assert.deepEqual(a,b);assert.deepEqual(source,copy)
 for(let y=0;y<h;y++){assert.equal(a[y*w],0);assert.equal(a[y*w+w-1],255)}
 const plain=feather(source,w,h),mid=27*w+27
 assert(a.filter(v=>v>0&&v<255).length>plain.filter(v=>v>0&&v<255).length)
 assert(new Set(Array.from({length:h},(_,y)=>a[y*w+27])).size>5)
 for(let y=1;y<h;y++)assert(Math.abs(a[y*w+27]-a[(y-1)*w+27])<16)
 assert(Math.abs(a[mid]-plain[mid])<30)
})

test('terrain keeps the authored base and microtexture when an optional image pattern is unavailable',()=>{
 const s=src('territories'),a=s.indexOf('function texture('),b=s.indexOf('// Feather the visual coverage',a)
 const image={complete:true,naturalWidth:128},micro={kind:'micro'},painted=[]
 const g={fillStyle:'',fillRect(){painted.push(this.fillStyle)},drawImage(img){painted.push(img)},createPattern(){return null},save(){},restore(){}}
 const context=vm.createContext({g,art:[image],geology:[['a','b','c','base']],meadowWash:{naturalWidth:128},quality:{value:'High'},soilMicroPattern:()=>micro})
 vm.runInContext(s.slice(a,b),context);vm.runInContext('texture(g,0)',context)
 assert.deepEqual(painted,['base',image,micro])
})

test('territory painting reuses its two scratch canvases across repeated map bakes',()=>{
 let created=0,composites=0
 const noop=()=>{},ink={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:noop,save:noop,restore:noop,resetTransform:noop,clearRect:noop,setTransform:noop,drawImage:noop}
 const g={...ink,canvas:{width:1920,height:996},getTransform:()=>({a:3,b:0,c:0,d:3,e:0,f:0}),drawImage(){composites++}}
 const context=vm.createContext({g,nodes:[{o:1,realm:0},{o:2,realm:1}],scene:0,architecture:a=>a.realm,document:{createElement(){created++;return {width:0,height:0,getContext:()=>({...ink})}}}})
 vm.runInContext(src('territories')+';texture=()=>{};districts=new Uint8Array(320*166).fill(1)',context)
 vm.runInContext('paintLands(g);paintLands(g);g.canvas.width=2560;g.canvas.height=1328;paintLands(g)',context)
 assert.equal(composites,3);assert.equal(created,2)
})
