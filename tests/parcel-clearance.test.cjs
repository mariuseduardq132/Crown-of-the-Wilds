const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function part(n,start,end){const t=read(n);return t.slice(t.indexOf(start),end?t.indexOf(end):undefined)}
// Load the real, deterministic campaign layout, road curves and parcel chooser.
// This also exercises the existing mobile/desktop world-coordinate hit tests.
const source=`let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,view,screenMode='desktop'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const matchMedia=query=>({matches:screenMode!=='desktop'&&(!query.includes('portrait')||screenMode==='portrait')})
const map={getBoundingClientRect(){return {left:20,top:15,width:screenMode==='desktop'?1366:screenMode==='portrait'?393:852,height:screenMode==='desktop'?768:screenMode==='portrait'?852:393}}}
const operational=a=>a&&!a.ruin&&!a.rebuilding
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+part('commands','function local','map.onwheel=')+part('terrain','function cursor',"map.addEventListener('pointermove',e=>pointer=cursor(e))")+`
// Independent reference: sample every segment of the actual painted road
// (main route or driveway) at <= 0.6 world-unit intervals around the lot's
// maximum drawn footprint: x ±14, y -22..+6. This catches curve interiors too.
function referenceRoadOverlap(p){
 const left=p.x-14,right=p.x+14,top=p.y-22,bottom=p.y+6
 for(const lane of lanes)for(let k=1;k<lane.length;k++){
  const a=lane[k-1],b=lane[k],r=lane.start!=null&&(k<=lane.start||k>lane.end)?8.5:ROAD/2+3.5
  if(Math.min(a.x,b.x)>right+r||Math.max(a.x,b.x)<left-r||Math.min(a.y,b.y)>bottom+r||Math.max(a.y,b.y)<top-r)continue
  const slices=Math.max(1,Math.ceil(dist(a,b)/.6))
  for(let j=0;j<=slices;j++){
   const x=a.x+(b.x-a.x)*j/slices,y=a.y+(b.y-a.y)*j/slices
   const dx=Math.max(left-x,x-right,0),dy=Math.max(top-y,y-bottom,0)
   if(dx*dx+dy*dy<(r-.01)**2)return true
  }
 }
 return false
}
function referenceWaterOverlap(p){
 for(let x=p.x-14;x<=p.x+14;x+=1){
  const y=waterY(x),r=6.4+lakeWidth(x)
  if(p.y-22<y+r&&p.y+6>y-r)return true
 }
 return false
}
function sweep(legacy=false,optional=false,customMode=false){
 const result={layouts:0,plots:0,road:0,water:0,missing:0,near:0,hits:0,hitChecks:0,blockedSiteClicks:0,geometryChanges:0,overrides:[],maxDist:0,above80:0}
 for(faction=0;faction<(optional?4:8);faction++){
 `+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`
 for(const customRival of customMode?Array.from({length:8},(_,n)=>n).filter(n=>n!==faction):[-1]){
 for(let j=0;j<(optional?4:customMode?14:24);j++){
  session=customMode?'Custom Battle':'Story'
  sideMission=optional?j:-1
  level=optional?[1,6,9,10][j]:j
  const duel=rivalryAt(sideMission,faction)
  enemy=customMode?customRival:duel?.foe??(optional&&sideRealms[sideMission]!==faction?sideRealms[sideMission]:route[level+1])
  legacyRoads=oldLayout=legacyAtlas=oldBorders=legacy;legacyFull=legacy
  plan();makeGrid()
  if(customMode){
   // Simulate core.init() non-story ownership and the maximum three
   // opponent promotions in systems.worldStart() before layoutPlots().
   const [base,foe]=campaignBases()
   nodes[base].o=1;nodes[foe].o=2
   const villages=nodes.map((a,i)=>i).filter(i=>!nodes[i].castle&&!nodes[i].tower)
   const bias=i=>paths[i][base].d-paths[i][foe].d
   villages.sort((i,j)=>bias(i)-bias(j)).forEach((i,k)=>nodes[i].o=k<Math.floor(villages.length/2)?1:2)
   const candidates=nodes.filter(n=>n.o===2).sort((a,b)=>Number(b.castle)-Number(a.castle))
   for(let i=0;i<3;i++){
    const n=candidates[i]||nodes.find(a=>!a.castle&&!a.tower&&a.o!==2&&a!==nodes[base]);if(!n)break
    n.o=2;n.castle=true;n.tower=false
   }
  }
  const geometry=()=>JSON.stringify([nodes.map(a=>[a.x,a.y,a.castle,a.tower,a.o]),lanes.map(l=>[l.start,l.end,l.map(p=>[p.x,p.y])])])
  const before=geometry();layoutPlots();result.layouts++
  if(geometry()!==before)result.geometryChanges++
  for(const a of nodes){
   if(lots.filter(p=>p.a===a).length!==parcelCount(a)){
    result.missing++;if(result.overrides.length<8)result.overrides.push(['missing',faction,level,sideMission,nodes.indexOf(a)])
   }
  }
  for(const p of lots){
   result.plots++;result.maxDist=Math.max(result.maxDist,dist(p,p.a));if(dist(p,p.a)>80)result.above80++
   if(referenceRoadOverlap(p)){result.road++;if(result.overrides.length<8)result.overrides.push(['road',faction,level,sideMission,nodes.indexOf(p.a),p.slot,Math.round(p.x),Math.round(p.y)])}
   if(referenceWaterOverlap(p))result.water++
   if(lots.some(q=>q!==p&&Math.abs(q.x-p.x)<28&&Math.abs(q.y-p.y)<28))result.near++
   const previous=p.a.o;p.a.o=1
   // Project the actual rendered marker centre to screen and back with
   // game local()/cursor() at desktop, both phone rotations and three zooms.
   for(screenMode of ['desktop','landscape','portrait'])for(const z of [1,1.5,3]){
    touchPlots.matches=screenMode!=='desktop'
    view={z,x:clamp(p.x-320/z,0,640-640/z),y:clamp(p.y-5-166/z,0,332-332/z)}
    const x=(p.x-view.x)*z,y=(p.y-5-view.y)*z,r=map.getBoundingClientRect()
    const e=screenMode==='portrait'?{clientX:r.left+(1-y/332)*r.width,clientY:r.top+x/640*r.height}:{clientX:r.left+x/640*r.width,clientY:r.top+y/332*r.height}
    result.hitChecks++;if(lotAt(cursor(e))!==p)result.hits++
   }
   p.a.o=previous
  }
  // Even if all sites are subsequently captured, a lot must not hijack
  // the existing centre-click on any settlement at coarse pointer size.
  const ownership=nodes.map(a=>a.o);nodes.forEach(a=>a.o=1);touchPlots.matches=true
  for(const a of nodes)if(lotAt({x:a.x,y:a.y-9}))result.blockedSiteClicks++
  nodes.forEach((a,i)=>a.o=ownership[i])
 }
 }
 }
 return result
}
return {sweep,parcelSegmentDistance}
`
const {sweep,parcelSegmentDistance}=new Function(source)()
test('all 192 current campaign levels preserve every parcel off the road and water',()=>{
 const report=sweep();console.log('Campaign parcel sweep:',JSON.stringify(report))
 assert.equal(report.layouts,192)
 assert.equal(report.missing,0,JSON.stringify(report.overrides))
 assert.equal(report.road,0,JSON.stringify(report.overrides))
 assert.equal(report.water,0)
 assert.equal(report.near,0)
 assert.equal(report.hits,0)
 assert.equal(report.blockedSiteClicks,0)
 assert.equal(report.geometryChanges,0)
})
test('optional campaigns and old/custom layout geometry preserve buildable parcels',()=>{
 for(const [name,args] of [['Optional',[false,true]],['Legacy',[true,false]],['Custom',[false,false,true]]]){
  const report=sweep(...args);console.log(name+' parcel sweep:',JSON.stringify(report))
  assert.equal(report.missing,0,JSON.stringify(report.overrides))
  assert.equal(report.road,0,JSON.stringify(report.overrides))
  assert.equal(report.water,0)
  assert.equal(report.near,0)
  assert.equal(report.hits,0)
 assert.equal(report.blockedSiteClicks,0)
 assert.equal(report.geometryChanges,0)
 }
})

test('straight, curved-segment and corner clearance uses segment interiors, not just vertices',()=>{
 const b={left:0,right:10,top:0,bottom:10}
 assert.equal(parcelSegmentDistance({x:-20,y:5},{x:20,y:5},b),0)
 assert.equal(parcelSegmentDistance({x:3,y:-5},{x:3,y:-1},b),1)
 assert.equal(parcelSegmentDistance({x:-3,y:-4},{x:-3,y:-4},b),25)
 assert.equal(parcelSegmentDistance({x:-5,y:-5},{x:2,y:2},b),0)
 assert.equal(parcelSegmentDistance({x:10,y:15},{x:20,y:15},b),25)
})
