const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
const part=(n,start,end)=>{const t=read(n),a=t.indexOf(start);return t.slice(a,end?t.indexOf(end,a):undefined)}
const source=`let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,view,state,stock,time=0,dirty=false,seed=12;const rand=()=> (seed=seed*16807%2147483647)/2147483647;const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);const architecture=a=>a.o===1?faction:a.realm??enemy;const landAt=(x,y)=>architecture(nodes.reduce((a,b)=>((x-a.x)**2+(y-a.y)**2)<((x-b.x)**2+(y-b.y)**2)?a:b))\n`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+read('guardian')+part('landscape','function clearCanopy','// Broken edges of grass')+part('landscape','function rivalLandmarks','function drawRivalLandmarks')+`\nreturn {setup(f,j,optional=-1){faction=f;`+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`\nlevel=j;sideMission=optional;enemy=rivalryAt(optional,faction)?.foe??(optional>=0&&sideRealms[optional]!==faction?sideRealms[optional]:route[level+1]);session='Story';plan();var orig=region.lake,pre=JSON.stringify({nodes,lanes,paths,crossings}),beforeSeed=seed;makeGrid();layoutPlots();var pool=region.pool,post=JSON.stringify({nodes,lanes,paths,crossings}),parcel=JSON.stringify(lots),baseline=parcel,roadDelta=0,wet=false;if(pool&&!orig){const oldBlocked=blocked.slice(),oldPavement=pavement.slice(),legacy=region.legacy,oldRoad=lanes.flat().map(p=>inStream(p.x,p.y));wet=inStream(pool.x,waterY(pool.x)+10);region.legacy=true;makeGrid();layoutPlots();baseline=JSON.stringify(lots);roadDelta=lanes.flat().filter((p,i)=>oldBlocked[indexAt(p)]!==blocked[indexAt(p)]||oldRoad[i]!==inStream(p.x,p.y)).length;for(let i=0;i<pavement.length;i++)if(oldPavement[i]!==pavement[i]||pavement[i]&&oldBlocked[indexAt({x:i%640,y:Math.floor(i/640)})]!==blocked[indexAt({x:i%640,y:Math.floor(i/640)})])roadDelta++;region.legacy=legacy}return {flow:region.flow,town:region.town,pool,orig,pre,post,parcel,baseline,roadDelta,beforeSeed,seed,wet}}}`

test('additional natural river pools preserve authored roads, bridge spans, paved cells and parcel placements on the entire campaign',()=>{
 const F=new Function(source)();let extra=0,original=0
 for(let f=0;f<8;f++)for(let j=0;j<24;j++){
  const v=F.setup(f,j)
  assert.equal(v.pre,v.post,[f,j])
  assert.equal(v.seed,v.beforeSeed,[f,j])
  if(v.pool&&v.orig)original++
  if(v.pool&&!v.orig){
   extra++;assert(v.flow&&!v.town&&v.pool.h>=9&&v.pool.h<=15&&v.wet,[f,j])
   assert.equal(v.parcel,v.baseline,'parcel moved '+[f,j])
   assert.equal(v.roadDelta,0,'road/bridge changed '+[f,j])
  }
 }
 console.log({extra,original});assert(extra>=8&&original>0)
})
test('new pools skip optional and encounter fields rather than laying water over play space',()=>{
 const F=new Function(source)()
 for(let f=0;f<4;f++)for(let side=0;side<4;side++){
  const v=F.setup(f,[1,4,8,11][side],side)
  assert(!v.pool||v.orig)
 }
})
