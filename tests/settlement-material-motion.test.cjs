const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const site=fs.readFileSync(__dirname+'/../js/settlements.js','utf8'),land=fs.readFileSync(__dirname+'/../js/landscape.js','utf8')
function draw(motion,now,time){
 const calls=[],keys=['arc','ellipse','rotate','translate']
 const c=new Proxy({measureText:()=>({width:20}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||((...v)=>{if(keys.includes(k))calls.push([k,...v])}),set:(o,k,v)=>(o[k]=v,true)})
 const noop=()=>{},a={x:100,y:100,o:1,castle:false,tower:false,tier:1,n:27,cap:40,hitAt:0,pressure:1,place:'Bramvale'}
 const ctx=vm.createContext({c,Math,performance:{now:()=>now},time,quality:{value:'High'},quieterMotion:{matches:!motion},pilotMotion:()=>motion,architecture:()=>0,touchPlots:{matches:false},hamlets:{naturalWidth:0},keeps:{naturalWidth:0},colors:[null,'#55eace'],sel:0,inspectedSite:null,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),attackIndicator:noop,settlementRubbleFrame:()=>({}),objectiveRing:noop,aprons:new Map(),pennant:noop,settlementLights:noop,bloomSpot:noop,bar:noop,view:{z:1},a})
 vm.runInContext(site.slice(site.indexOf('function drawSettlement('),site.indexOf('function dragSquads(')),ctx)
 vm.runInContext('drawSettlement(a,0,{dusk:0,spread:1,dx:0,dy:0})',ctx);return calls
}
test('quiet mode freezes the selection ring and omits animated settlement damage particles and shake',()=>{
 const first=draw(false,1000,.11),second=draw(false,2000,.15)
 assert.deepEqual(first,second)
 assert.notDeepEqual(draw(true,1000,.11),draw(true,2000,.15))
})
test('cached compact settlement textures receive a restrained clearer material grade while castles retain the established appearance',()=>{
 const ctx=vm.createContext({});let source=land.slice(land.indexOf('function settlementContour('),land.indexOf('function keepFrame('))
 vm.runInContext(source,ctx)
 assert.equal(typeof ctx.settlementTextureGrade,'function')
 assert.equal(ctx.settlementTextureGrade(true),'saturate(.89) contrast(.96)')
 assert.match(ctx.settlementTextureGrade(false),/saturate\(\.9[5-9]\) contrast\(1\.0[5-9]\)/)
 assert.match(land,/g\.filter=settlementTextureGrade\(castle\)/)
})

test('small masonry fragments use a bounded 8 nation by 3 variant cache',()=>{
 let made=0
 const ink=new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
 const ctx=vm.createContext({Math,document:{createElement(){made++;return{getContext:()=>ink}}}})
 vm.runInContext(site.slice(site.indexOf('const settlementRubbleFrames'),site.indexOf('function drawSettlement(')),ctx)
 for(let realm=0;realm<8;realm++)for(let v=0;v<3;v++){
  const a=vm.runInContext('settlementRubbleFrame('+realm+','+v+')',ctx)
  assert.equal(a.width,48);assert.equal(a.height,38);assert.equal(vm.runInContext('settlementRubbleFrame('+realm+','+v+')',ctx),a)
 }
 assert.equal(made,24)
})
