const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
const part=(n,start,end)=>{const t=read(n),a=t.indexOf(start);return t.slice(a,end?t.indexOf(end,a):undefined)}
const helpers=()=>{
 const t=read('terrain');assert.ok(t.includes('function surveyTributaries'),'Tributary visual planner absent')
 return new Function(`const ROAD=22,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));`+part('terrain','// Visual tributaries','function landscape')+`\nreturn {surveyTributaries,tributaryDistance,tributarySample,tributaryCurrents,tributaryReliefClear,fitTributaryRelief,tributaryCurve,tributaryClearance}`)()
}
const open=()=>({flow:1,water:x=>150+8*Math.sin(x/90),lake:()=>0,lanes:[],nodes:[],lots:[],crossings:[],trees:[],landmarks:[],seed:123})
function segmentDistance(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/Math.max(.00001,x*x+y*y)));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function boxDistance(p,box){return Math.hypot(Math.max(box.left-p.x,p.x-box.right,0),Math.max(box.top-p.y,p.y-box.bottom,0))}
function assertClear(plan,opts){
 const H=helpers()
 assert.ok(plan.length<=2)
 for(const branch of plan){
  assert.ok(branch.points.length>12&&branch.length>=42&&branch.length<170)
  const p0=branch.points[0],mouth=branch.points.at(-1);assert.ok(Math.abs(mouth.y-opts.water(mouth.x))<.000001);assert.ok(Math.abs(p0.y-opts.water(p0.x))>40)
  assert.ok(p0.w<2&&branch.points[Math.floor(branch.points.length*.64)].w>2.3)
  for(let i=0;i<branch.points.length;i++){const p=branch.points[i],margin=p.w+4.5
   assert.ok(Number.isFinite(p.x+p.y+p.w)&&p.x>=8&&p.x<=632&&p.y>=8&&p.y<=324)
   assert.ok(H.tributaryReliefClear(p),'authored relief intersects branch or shoulder')
   if(i)assert.ok(Math.hypot(p.x-branch.points[i-1].x,p.y-branch.points[i-1].y)<4.5,'dense sampling')
   for(const lane of opts.lanes)for(let j=1;j<lane.length;j++)assert.ok(segmentDistance(p,lane[j-1],lane[j])>=15+margin-.01,'road shoulder intersects')
   for(const q of opts.lots)assert.ok(boxDistance(p,{left:q.x-14,right:q.x+14,top:q.y-22,bottom:q.y+6})>=margin-.01,'parcel intersects')
   for(const q of opts.nodes){const w=q.castle?30:q.tower?19:23,top=q.castle?45:q.tower?46:34;assert.ok(boxDistance(p,{left:q.x-w,right:q.x+w,top:q.y-top,bottom:q.y+10})>=margin-.01,'site intersects')}
   for(const q of opts.crossings)assert.ok(Math.abs(p.x-q.x)>33||Math.abs(p.y-q.y)>24,'bridge intersects')
   for(const q of opts.trees){const w=q.w;assert.ok(boxDistance(p,{left:q.x-w*.55,right:q.x+w*.55,top:q.y-w*.68,bottom:q.y+w*.42})>=margin-.01,'tree canopy intersects')}
   for(const q of opts.landmarks){const w=q.w;assert.ok(boxDistance(p,{left:q.x-w*.58,right:q.x+w*.58,top:q.y-w*.58,bottom:q.y+w*.58})>=margin-.01,'landmark intersects')}
   if(opts.guardian)assert.equal(opts.guardian(p,margin+2),false,'guardian trail intersects')
  }
 }
}
test('safe open river receives one or two deterministic naturally tapered branches, dry rivers receive none',()=>{const H=helpers(),opts=open(),a=H.surveyTributaries(opts);assert.ok(a.length>=1);assertClear(a,opts);assert.deepEqual(a,H.surveyTributaries(opts));assert.deepEqual(H.surveyTributaries({...opts,flow:0}),[]);assert.deepEqual(H.surveyTributaries({...opts,town:true}),[]);assert.ok(a.every(b=>b.points.at(-1).x>b.points.at(-4).x));const reverse=H.surveyTributaries({...opts,flow:-1});assert.ok(reverse.every(b=>b.points.at(-1).x<b.points.at(-4).x))})
test('a crowded map is allowed no tributaries, not a crossing or moved parcel',()=>{const H=helpers(),opts=open();opts.lanes=Array.from({length:21},(_,i)=>[{x:i*32,y:0},{x:i*32,y:332}]);const before=JSON.stringify(opts.lanes);assert.deepEqual(H.surveyTributaries(opts),[]);assert.equal(JSON.stringify(opts.lanes),before)})
const source=`let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,view,state,stock,time=0,dirty=false,seed=12;const rand=()=> (seed=seed*16807%2147483647)/2147483647;const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);const architecture=a=>a.o===1?faction:a.realm??enemy;const landAt=(x,y)=>architecture(nodes.reduce((a,b)=>((x-a.x)**2+(y-a.y)**2)<((x-b.x)**2+(y-b.y)**2)?a:b))\n`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','const rivalries','function sideScores')+part('campaign','function expedition','function battle')+read('guardian')+part('landscape','function clearCanopy','// Broken edges of grass')+part('landscape','function rivalLandmarks','function drawRivalLandmarks')+`\nreturn {setup(f,j,optional=-1){faction=f;`+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`\nlevel=j;sideMission=optional;enemy=rivalryAt(optional,faction)?.foe??(optional>=0&&sideRealms[optional]!==faction?sideRealms[optional]:route[level+1]);session='Story';plan();makeGrid();layoutPlots();state={peace:0,origin:campaignBases()[0]};stock=[100,0];field=[];spawnGuardian();seed=413+97*level+faction;const props=roadsideWoods();const opts={flow:region.flow,water:waterY,lake:lakeWidth,lanes,nodes,lots,crossings,trees:props,landmarks:region.rivalry?rivalLandmarks():[],guardian:guardianClearance,seed:level*67+faction,town:region.town};const before=JSON.stringify([nodes,lanes,links,lots,crossings,blocked,pavement,seed]);const start=performance.now();const planResult=surveyTributaries(opts);const ms=performance.now()-start;const after=JSON.stringify([nodes,lanes,links,lots,crossings,blocked,pavement,seed]);return {planResult,opts,before,after,ms,f,j}}}`
test('campaign sweep preserves exact geometry, plots, bridge spans, navigation and RNG while making branches where safe',()=>{const H=helpers(),fixture=new Function(source)();let eligible=0,maps=0,total=0,two=0,ms=0,worst=0;for(let f=0;f<8;f++)for(let j=0;j<24;j++){const v=fixture.setup(f,j);assert.equal(v.before,v.after,'planner mutates game data '+[f,j]);assertClear(v.planResult,v.opts);if(v.opts.flow)eligible++;if(v.planResult.length){maps++;total+=v.planResult.length;if(v.planResult.length===2)two++}ms+=v.ms;worst=Math.max(worst,v.ms)}console.log({eligible,maps,total,two,plannerMs:Math.round(ms),worstMs:Math.round(worst)});assert.ok(maps>=8,'too few safe maps')})
test('currents travel downstream along arc length, remain bounded and stop at endpoints',()=>{const H=helpers(),br=H.surveyTributaries(open())[0],a=H.tributarySample(br,0),b=H.tributarySample(br,br.length*.4),c=H.tributarySample(br,br.length);assert.deepEqual([a.x,a.y],[br.points[0].x,br.points[0].y]);assert.deepEqual([c.x,c.y],[br.points.at(-1).x,br.points.at(-1).y]);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>10);assert.equal(H.tributarySample(br,-3).x,a.x)})

test('visible current fragments follow the branch direction, are capped and cull offscreen',()=>{const H=helpers(),plan=H.surveyTributaries({...open(),seed:124}),strokes=[];let line=[];const g={save(){},restore(){},beginPath(){line=[]},moveTo(x,y){line.push([x,y])},lineTo(x,y){line.push([x,y])},stroke(){strokes.push(line)}};H.tributaryCurrents(g,plan,2,false,false,()=>true);assert.ok(strokes.length>0&&strokes.length<=14);assert.ok(strokes.every(s=>s.flat().every(Number.isFinite)));const first=strokes[0];strokes.length=0;H.tributaryCurrents(g,plan,3,false,false,()=>true);assert.notDeepEqual(strokes[0],first);strokes.length=0;H.tributaryCurrents(g,plan,2,true,true,()=>true);assert.ok(strokes.length<=6);strokes.length=0;H.tributaryCurrents(g,plan,2,false,false,()=>false);assert.equal(strokes.length,0)})
test('field renderer skips tributary motion on Low or reduced-motion preferences',()=>{const call=new Function(`let called=0;const c={beginPath(){},moveTo(){},lineTo(){},stroke(){},ellipse(){},fill(){}},region={flow:1},waterY=x=>160,lakeWidth=()=>0,crossings=[],view={x:0,y:0,z:1},time=2,touchPlots={matches:false},quality={value:'High'},pilot=()=>false,lightVisible=()=>true;let motion=true;const terrainMotion=()=>motion,terrainAmbientTime=()=>time,lakeGlints=()=>{},floatingLogArt=()=>{},tributaryPlan=[],tributaryCurrents=()=>called++;`+part('terrain','function currentArt(','// A single cached, feathered silhouette')+`return (q,m)=>{quality.value=q;motion=m;called=0;currentArt();return called}`)();assert.equal(call('High',true),1);assert.equal(call('Medium',true),1);assert.equal(call('Low',true),0);assert.equal(call('High',false),0)})

test('optional Wilds rival missions preserve layouts and keep landmark clearings and the guardian route dry',()=>{const fixture=new Function(source)();for(let f=0;f<4;f++)for(let side=0;side<4;side++){const v=fixture.setup(f,[1,4,8,11][side],side);assert.equal(v.before,v.after);assertClear(v.planResult,v.opts);if(!v.opts.flow)assert.equal(v.planResult.length,0)}})

test('rocky foreground headwater bends toward dry interior but preserves safe downstream points and mouth',()=>{
 const H=helpers(),opts={...open(),flow:-1,water:x=>200+8*Math.sin(x/90)},clear=H.tributaryClearance(opts)
 const b=H.tributaryCurve(opts,clear,36,1,116,43,14)
 assert(b&&!H.tributaryReliefClear(b.points[0]))
 const before=JSON.stringify(b),fitted=H.fitTributaryRelief(b,opts,clear)
 assert(fitted,'clear spring exists');assert.equal(JSON.stringify(b),before)
 assert(fitted.points[0].y<b.points[0].y-15)
 assert(fitted.points[0].x>Math.min(...b.points.slice(0,30).map(p=>p.x)))
 assert.deepEqual([fitted.mouth,fitted.points.at(-1).x,fitted.points.at(-1).y],[b.mouth,b.points.at(-1).x,b.points.at(-1).y])
 assert(fitted.points.every(p=>H.tributaryReliefClear(p)&&clear(p)))
 assert(fitted.length>=42&&fitted.length<b.length)
 const unchanged=H.fitTributaryRelief(fitted,opts,clear)
 assert.equal(unchanged,fitted)
})
