const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const src=fs.readFileSync(path.join(__dirname,'../js/legions.js'),'utf8')
function context(){
 let created=0
 const drawCalls=[]
 const c=vm.createContext({Image:class {constructor(){this.naturalWidth=1536}},document:{createElement(){created++;return {width:0,height:0,getContext(){return {canvas:this,translate(...v){drawCalls.push(['translate',...v])},scale(...v){drawCalls.push(['scale',...v])},drawImage(){},save(){},restore(){},resetTransform(){}}}}}},classOf:()=>0,Math,tones:[],clamp:(n,a,b)=>Math.max(a,Math.min(b,n))})
 vm.runInContext(src.slice(0,src.indexOf('function drawRanks')),c)
 return {c,drawCalls,created:()=>created}
}
test('troop textures follow projected pixels with fixed quality buckets',()=>{
 const {c}=context();const pick=(mode,px)=>vm.runInContext(`troopTextureSize('${mode}',${px})`,c)
 assert.equal(pick('Low',220),76)
 assert.equal(pick('High',28),76)
 assert.equal(pick('Medium',68),76)
 assert.equal(pick('Medium',102),152)
 assert.equal(pick('High',90),152)
 assert.equal(pick('High',180),228)
 assert.equal(vm.runInContext("troopTextureFilter('High',12,16)",c),'medium')
 assert.equal(vm.runInContext("troopTextureFilter('High',12,180)",c),'low')
 assert.equal(vm.runInContext("troopTextureFilter('Low',12,16)",c),'low')
})
test('cached artwork preserves source composition while closeups receive a larger canvas',()=>{
 const {c,drawCalls,created}=context();c.u={i:1,o:1,nation:0,face:1,heading:'east'}
 const get=s=>vm.runInContext(`miniature(u,${s})`,c)
 const overview=get(76),detail=get(152),large=get(228)
 assert.equal(overview.width,76);assert.equal(detail.width,152);assert.equal(large.width,228)
 assert.equal(get(152),detail);assert.equal(get(76),overview);assert.equal(created(),3)
 assert(drawCalls.some(v=>v[0]==='scale'&&v[1]===2&&v[2]===2))
 assert(drawCalls.some(v=>v[0]==='scale'&&v[1]===3&&v[2]===3))
 vm.runInContext('atlasCache.clear()',c);assert.notEqual(get(152),detail)
})
test('high resolution unit canvas cache stays within its budget',()=>{
 const {c}=context()
 const bytes=vm.runInContext(`retainMiniature(-1,{width:76,height:76});for(let i=0;i<200;i++)retainMiniature(i,{width:228,height:228});Array.from(atlasCache.values()).filter(c=>c.width>76).reduce((n,c)=>n+c.width*c.height*4,0)`,c)
 assert(bytes<=12*1024*1024)
 assert(vm.runInContext('atlasCache.has(-1)',c))
})
test('pose blends idle and accepted-motion gait continuously through starts/stops, preserves full gait and respects quiet animation',()=>{
 const {c}=context()
 const get=(pace,quiet=false,staticPose=false)=>vm.runInContext(`troopMotionPose(2.2,5.1,3.8,0,${pace},.21,false,${quiet},${staticPose})`,c)
 const slow=get(.049),next=get(.051),walk=get(1),idle=get(0),quiet=get(0,true),still=get(1,false,true)
 assert(Math.abs(slow.rise-next.rise)<.01)
 assert(Math.abs(slow.swing-next.swing)<.03)
 assert.equal(walk.swing,Math.sin(5.1));assert(Math.abs(walk.rise-(1-Math.cos(10.2))*.21)<1e-8)
 assert.equal(idle.swing,Math.sin(2.2+3.8*2.4))
 assert.equal(quiet.rise,0);assert.equal(quiet.swing,0)
 assert.equal(still.rise,0);assert.equal(still.swing,0)
})
