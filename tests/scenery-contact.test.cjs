const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function harness(){
 let made=0;const paths=[],stamps=[]
 function ctx(){
 const g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(...v){paths.push(['root',...v])},lineTo(...v){paths.push(['line',...v])},quadraticCurveTo(...v){paths.push(['bend',...v])},fill(){},closePath(){},fillRect(){},drawImage(...v){stamps.push(v)},createRadialGradient(){return{addColorStop(){}}}}
 return g
 }
 const c=ctx(),scope=vm.createContext({Math,seed:429,Image:class{},document:{createElement(){made++;return{getContext:ctx}}},c,g:c,roadCost:Float32Array.of(1),indexAt:()=>0,onRoadAt:()=>false,waterY:()=>310,lakeWidth:()=>0,subduedBiomeAt:()=>3,nodes:[],lots:[],dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),quality:{value:'High'},pilotMotion:()=>true,touchPlots:{matches:false},view:{x:0,y:0,z:1},fadingGround:null,time:2,tributaryNear:()=>false})
 vm.runInContext('const rand=()=>seed=seed*16807%2147483647;'+read('landscape'),scope)
 return {scope,paths,stamps,created:()=>made,run:s=>vm.runInContext(s,scope)}
}
test('cached rooted contact patches are stable, biome-specific, bounded and do not advance the game RNG',()=>{
 const h=harness(),{run}=h
 const first=run('sceneryContactFrame(3,0)'),same=run('sceneryContactFrame(3,0)')
 assert.equal(first,same);assert.notEqual(first,run('sceneryContactFrame(0,0)'));assert.notEqual(first,run('sceneryContactFrame(3,1)'))
 assert.equal(h.created(),3)
 run('for(let r=0;r<8;r++)for(let v=0;v<4;v++)sceneryContactFrame(r,v)')
 assert.equal(h.created(),32);assert.equal(run('seed'),429)
 assert.equal(first.width,128);assert.equal(first.height,64)
})
test('purple roots carry matching motion-safe fringe; static paint, recorded motion and RNG remain independent',()=>{
 const a=harness(),b=harness()
 for(const h of [a,b])h.run('for(let i=0;i<30;i++)sceneryFringe(g,60+i*12,100+(i%4)*24,12,3,'+(h===b?'true':'false')+')')
 assert.deepEqual(a.paths,b.paths);assert.equal(a.run('seed'),b.run('seed'));assert.equal(a.run('windTufts.length'),0)
 const tufts=b.run('windTufts')
 assert(tufts.length>0&&tufts.length<=72);assert(tufts.every(t=>t.realm===3))
 b.paths.length=0;b.run('grassBreeze()');const before=b.paths.slice(),roots=before.filter(p=>p[0]==='root')
 assert(roots.length>0&&roots.length<=120)
 b.paths.length=0;b.scope.time=3.25;b.run('grassBreeze()')
 assert.deepEqual(b.paths.filter(p=>p[0]==='root'),roots);assert.notDeepEqual(b.paths,before)
 b.paths.length=0;b.scope.quality.value='Low';b.run('grassBreeze()');assert.equal(b.paths.length,0)
})
test('fringe skips pavement, water, tributaries, guardian and different biomes',()=>{
 const h=harness(),exercise='sceneryFringe(g,100,100,14,3,true)'
 for(const [name,blocked,clear] of [
 ['onRoadAt',()=>true,()=>false],['waterY',()=>100,()=>310],['tributaryNear',()=>true,()=>false],
 ['guardianClearance',()=>true,()=>false],['subduedBiomeAt',()=>0,()=>3],['roadCost',Float32Array.of(.5),Float32Array.of(1)]
 ]){
  h.scope[name]=blocked;h.run(exercise);assert.equal(h.paths.length,0,name);assert.equal(h.run('windTufts.length'),0,name);h.scope[name]=clear
 }
 h.run(exercise);assert(h.paths.length>0)
})
test('tree baked contact and rock decoration use the shared contact treatment',()=>{
 const a=read('terrain'),b=read('landscape')
 assert.match(a,/treeGroundShadow\(g,p,!detail\)/)
 assert.match(b.slice(b.indexOf('function treeGroundShadow'),b.indexOf('function treeSway')),/sceneryRootContact\(g,/)
 assert.match(b.slice(b.indexOf('function scatterStone'),b.indexOf('const aprons')),/sceneryRootContact\(g,/)
})

test('tree shadow stays beneath the visible atlas base rather than floating below its padded bounds',()=>{
 const h=harness()
 h.run('treeGroundShadow(g,{x:200,y:100,w:30,biome:3})')
 const draws=h.stamps.filter(v=>v.length===5),center=v=>v[2]+v[4]/2
 assert(draws.length>=3)
 // First the larger, irregular contact patch, then the two shadow layers.
 assert(Math.abs(center(draws[0])-109.6)<.001)
 assert(center(draws[1])<=108.7&&center(draws[2])<center(draws[1]))
})

test('each root stamp has a sparse, bounded set of faceted pebbles at readable world scale',()=>{
 const h=harness()
 h.run("let pebbleRecords=[];const originalPebble=sceneryPebble;sceneryPebble=function(g,x,y,w,h,p){pebbleRecords.push({x,y,w,h});return originalPebble(g,x,y,w,h,p)};sceneryContactFrame(3,0)")
 const pebbles=h.run('pebbleRecords'),count=pebbles.length
 assert(count>=4&&count<=8)
 assert(pebbles.every(p=>p.x>5&&p.x<123&&p.y>4&&p.y<60&&p.w>=4&&p.w<=8&&p.h>=2&&p.h<=5))
 assert.equal(h.run('seed'),429)
 h.run('sceneryContactFrame(3,0)')
 assert.equal(h.run('pebbleRecords.length'),count)
})
