const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const read=n=>fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8')
test('field-only house and sanctum footprints are bounded, cached and do not alter mine or menu art',()=>{
 const s=read('plots'),start=s.indexOf('const fieldPlotFrames='),end=s.indexOf('// Each native mine',start)
 assert(start>=0&&end>start)
 let made=0,drawn=[]
 const scope=vm.createContext({realmPlots:{naturalWidth:1024},architecture:a=>a.realm,document:{createElement(){made++;return{getContext:()=>({drawImage(...v){drawn.push(v)},createLinearGradient(){return{addColorStop(){}}},fillRect(){}})}}}})
 vm.runInContext(s.slice(start,end),scope)
 const frame=vm.runInContext('fieldPlotFrame({realm:3},5)',scope)
 assert(frame&&frame.width===256&&frame.height===256);assert.equal(frame,vm.runInContext('fieldPlotFrame({realm:3},5)',scope))
 assert.equal(vm.runInContext('fieldPlotFrame({realm:3},0)',scope),null)
 vm.runInContext('for(let n=0;n<8;n++){fieldPlotFrame({realm:n},5);fieldPlotFrame({realm:n},3)}',scope)
 assert.equal(made,16);assert.equal(drawn.length,16)
 assert.match(s,/id===0&&mineMotionAllowed/);assert.match(s,/else if\(frame\)c.drawImage\(frame,/)
})
test('bridge abutment contacts are on dry matching bank shoulders, not the road, plots or water',()=>{
 const s=read('settlements'),start=s.indexOf('const bridgeContactCache='),end=s.indexOf('function bridge(',start)
 assert(start>=0&&end>start)
 const stamps=[],g={drawImage(...v){stamps.push(v)}},c=vm.createContext({g,subduedBiomeAt:()=>0,waterY:()=>100,lakeWidth:()=>0,onRoadAt:()=>false,lots:[],dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),sceneryContactFrame:()=>({}),sceneryNoise:()=>.5,seed:123})
 vm.runInContext(s.slice(start,end),c)
 const run=()=>vm.runInContext('bridgeBankContact(g,150,100)',c);run()
 assert(stamps.length>=2&&stamps.length<=4);assert.equal(c.seed,123)
 for(const v of stamps){assert(Math.abs(v[2]+v[4]/2-100)>13)}
 for(const [k,v] of [['onRoadAt',()=>true],['lakeWidth',()=>35],['lots',[{x:150,y:100}]]]){
  const before=c[k];c[k]=v;stamps.length=0;run();assert.equal(stamps.length,0,k);c[k]=before
 }
 assert.match(read('terrain'),/bridgeBankContact\(c,p.x,p.y,p\)/)
 // Pilot bridge drawing uses the same cached dry shoulder stamps, even as
 // the camera moves, but recalculates at a new territory/land version.
 c.key={};c.landKey='first';stamps.length=0
 vm.runInContext('bridgeBankContact(g,150,100,key)',c)
 const n=stamps.length;assert(n>0)
 c.onRoadAt=()=>true;stamps.length=0
 vm.runInContext('bridgeBankContact(g,150,100,key)',c);assert.equal(stamps.length,n)
 c.landKey='next';stamps.length=0
 vm.runInContext('bridgeBankContact(g,150,100,key)',c);assert.equal(stamps.length,0)
})
test('landmarks reuse local contact cache and original atlas silhouette',()=>{
 const s=read('landscape'),b=s.slice(s.indexOf('function drawRivalLandmarks'))
 assert.match(b,/sceneryContactFrame\(realm,/);assert.match(b,/groundedContact\(g,frame,/)
 assert.match(b,/sceneryFrame\(rivalArt,/)
})
