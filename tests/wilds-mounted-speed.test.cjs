const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict');const read=n=>fs.readFileSync(path.join(__dirname,'../js',n+'.js'),'utf8');function part(n,a,b){let s=read(n);return s.slice(s.indexOf(a),b?s.indexOf(b,s.indexOf(a)):undefined)}
const src=[
'let nodes,sel,time,ai,run,end,paused,seed=12,grouping=false,transfer=false,badges=[],grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,held,combatUntil; let lastRadarDummy, victory; let rand=()=>((seed=seed*16807%2147483647)/2147483647);let difficulty={selectedIndex:1},quality={value:"Low"},fog={checked:false};const Image=class{};const colors=[],tones=Array(8).fill(""),factions=Array(8).fill(""),units=Array.from({length:8},()=>["",""]),campaignStore={getItem:()=>null,setItem(){}},pulse=()=>{},cue=()=>{},ray=()=>{},soundscape=()=>{},ui=()=>{},stageTerrain=()=>{},goalText=()=>{},decree=()=>false,licensed=(f,i)=>gates[i]<=level,blood=()=>0,spells=[],spellTips=[],finish=won=>{victory=won;end=true},closeMarket=()=>{},nameSettlements=()=>{for(const a of nodes){a.place="site";a.culture=architecture(a)}},chapterQuest=()=>{},architecture=a=>a.o===1?faction:a.o>1?(a.realm??enemy):a.culture??scene;let terrainTwo={};const landAt=(x,y)=>0;const pool=[];let signals,readyAt,casting,wave,pointer,fingers=new Map(),drag,holdTimer,cameraTarget,orderMark;const radar={hidden:true},radarToggle={setAttribute(){}};',
read('plots'),read('army'),read('battle'),read('routes'),read('navigation'),part('terrain','const sources','// Small, seamless'),read('strongholds'),read('defence'),part('chronicle','const contracts','function sceneArt'),part('chronicle','const frontierOrders'),part('campaign','const rivalries','function sideScores'),part('campaign','function expedition','function battle'),part('campaign','function prepareSiege','function atmosphere').replace(/function goalText\(\)\{[^}]+\}/,''),
read('systems'),read('companies'),read('nations'),part('tiers','const siegeNames','const upgradeBtn'),part('tactics','const classes','function fieldGuide'),read('guardian'),part('stars','const recruitsByRealm','function readRecord'),part('stars','function specialist','function specialistPortrait'),
String.raw`
function setup(f,j,d=1){session='Story';faction=f;level=j;enemy=campaignEnemy(j,f);route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];difficulty.selectedIndex=d;plan();const [base,target]=campaignBases();nodes.forEach((a,i)=>{a.n=4+((i*3+level*5)%8)+level});Object.assign(nodes[base],{o:1,n:26});Object.assign(nodes[target],{o:2,n:14+level*3});for(const a of nodes)if(a.tower)a.n=20;sel=base;time=0;ai=10-level;run=end=paused=false;begin()}

function marchTest(f,role,tier,side=1){
 setup(f,0);const source=nodes[state.origin], target=nodes.filter(a=>a!==source&&a.o===1).sort((a,b)=>paths[nodes.indexOf(source)][nodes.indexOf(b)].d-paths[nodes.indexOf(source)][nodes.indexOf(a)].d)[0]
 if(!target)throw Error('No allied route')
 const length=paths[nodes.indexOf(source)][nodes.indexOf(target)].d
 source.tier=tier;sel=nodes.indexOf(source);stock[0]=priceAt(role,true,source);const prior=team.length
 levy(role);const group=team.slice(prior)
 if(group.length!==realmCompanySize(f,role))throw Error('Recruit failed')
 const speed=group[0].speed
 marchUnits(group,target);let arrived=false,formationDistance=0
 for(let j=0;j<4000&&!arrived;j++){
  field=team.filter(u=>!sheltered(u)&&u.hp>0);for(const u of field){u.safeX=u.x;u.safeY=u.y}
  time+=.05;regroup();updateRanks(.05)
  const formation=formations.get(group[0].company)
  if(formation)formationDistance=Math.max(formationDistance,formation.progress||0)
  for(const u of field){if(dist(u,target)<(target.castle?27:21))gateQueue.set(u,target);else soldierStep(u,.05)}
  separate(.05);admitSquads();arrived=group.every(u=>sheltered(u)&&nodes[u.inside]===target)
 }
 return {f,role,tier,speed,length:Math.round(length),t:Math.round(time*100)/100,arrived,formationDistance:Math.round(formationDistance)}
}
function getUnit(f,role,mode='Story',side=1){setup(f,0);session=mode;const source=nodes[state.origin];source.o=side;source.tier=2;const u=enlist(source,f,role);return {nation:u.nation,role:u.role,skin:u.skin,guard:u.guard,speed:u.speed,hp:u.hp,atk:u.atk,range:u.range}}
function migrate(unit,mode='Story'){session=mode;restoreMountedSpeed(unit);return unit}
return {marchTest,getUnit,migrate}
`].join('\n');const h=new Function(src)()
test('ordinary mounted companies beat equal-size foot ranged companies on the same real campaign road at either recruitment tier',()=>{
 const results=[]
 for(const f of [0,2,3])for(const tier of [2,3]){
  const foot=h.marchTest(f,1,tier),mounted=h.marchTest(f,2,tier)
  assert(foot.arrived&&mounted.arrived);assert.equal(foot.length,mounted.length)
  assert(mounted.speed>foot.speed);assert(mounted.t<foot.t*.9,JSON.stringify({foot,mounted}))
  results.push({f,tier,foot:foot.t,mounted:mounted.t,path:foot.length})
 }
 console.log('Equal-size road march timings',results)
})
test('Ice lancers already outrun foot ranged troops; heavy infantry and siege remain unmodified',()=>{
 const lancer=h.marchTest(1,0,2),ranged=h.marchTest(1,1,2)
 assert.equal(lancer.speed,43);assert.equal(ranged.speed,34);assert(lancer.t<ranged.t)
 assert.equal(h.getUnit(1,2).speed,30)
 assert.equal(h.getUnit(0,3).speed,19)
 assert.equal(h.getUnit(4,2).speed,21)
})
test('fresh Wilds mounts have the same player/AI pace and keep original attack, HP and range',()=>{
 for(const [f,speed,hp,atk,range,old] of [[0,36,28,6,17,26],[2,35,26,6,19,25],[3,33,24,7,17,27]]){
  const player=h.getUnit(f,2),ai=h.getUnit(f,2,'Story',2)
  for(const u of [player,ai])assert.deepEqual([u.speed,u.hp,u.atk,u.range],[speed,hp,atk,range])
  assert.equal(h.getUnit(f,2,'Custom Battle').speed,old)
 }
})
test('in-progress native mounts with exact legacy pace migrate once; unrelated or modified units stay intact',()=>{
 for(const [f,speed,old] of [[0,36,26],[2,35,25],[3,33,27]]){
  const fresh=h.getUnit(f,2),saved={...fresh,speed:old,hp:7,drill:19,trainingTier:2,stance:1,squad:88}
  const before=JSON.parse(JSON.stringify(saved))
  assert.deepEqual(h.migrate(saved),{...before,speed})
  assert.deepEqual(h.migrate(saved),{...before,speed})
  const changed={...before,speed:old+1};assert.equal(h.migrate(changed).speed,old+1)
  assert.equal(h.migrate({...before},'Custom Battle').speed,old)
  assert.equal(h.migrate({...before,boss:true}).speed,old)
  assert.equal(h.migrate({...before,guard:false}).speed,old)
 }
})
test('mounted momentum uses accepted steps, survives JSON and respects control effects on both sides',()=>{
 const m=new Function("let time=0,session='Story',supportRole=4;"+part('nations','const nationalSkin','function mountedMarchSpeed')+part('nations','function wildsNative','function troopTitle')+part('army','function riding','function updateRanks')+';return {advanceRide,rideFactor,haltRide,tick(){time+=.05}}')()
 for(const nation of [0,2,3])for(const o of [1,2]){
  let u={o,nation,role:2,guard:true,skin:20+nation*3}
  const step=()=>{m.tick();m.advanceRide(u,1.5,.05);return m.rideFactor(u)}
  assert.equal(m.rideFactor(u),1)
  for(let i=0;i<20;i++)step()
  assert(Math.abs(m.rideFactor(u)-1.1)<1e-6)
  for(let i=0;i<21;i++)step()
  u=JSON.parse(JSON.stringify(u));assert.equal(m.rideFactor(u),1.55)
  m.advanceRide(u,0,.05);assert.equal(m.rideFactor(u),1)
  for(let i=0;i<50;i++)step()
  assert.equal(m.rideFactor(u),1.2)
  u.frozen=10000;assert.equal(step(),1);u.frozen=0;u.slow=.5;assert.equal(step(),1);u.slow=0
  for(let i=0;i<111;i++)step()
  assert.equal(m.rideFactor(u),1.55)
  m.haltRide(u);assert.equal(m.rideFactor(u),1)
  for(const extra of [{boss:true},{nation:1,skin:23},{role:1},{skin:130},{engine:true}]){
   const v={...u,...extra,ride:2};assert.equal(m.rideFactor(v),1)
  }
 }
})
