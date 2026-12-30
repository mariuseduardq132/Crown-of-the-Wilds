// Manual deterministic balance probe, not a win-rate benchmark for human players.
// Run: node tests/wilds-balance-audit.cjs [--hard] [--all] [--road] [--seed=0] [--faction=0] [--mission=3]
// --layouts snapshots every starting map; --root=/path reads a comparison checkout.
// --road uses the first accessible hostile road gate instead of Euclidean distance.
// Executes the real map plan, battle tick, recruitment, AI and construction rules;
// visual/DOM/audio functions and forest generation are intentionally omitted.
// Strategy: target the nearest hostile site, build one mine, upgrade when affordable,
// add Houses, and launch all available troops. This is intentionally not optimal.
const fs=require('fs'),path=require('path');
function makeHarness(root=path.join(__dirname,'..'),disableOwnership=false){
const read=n=>fs.readFileSync(path.join(root,'js/'+n+'.js'),'utf8');function part(n,a,b){let s=read(n);return s.slice(s.indexOf(a),b?s.indexOf(b,s.indexOf(a)):undefined)}
const src=[
'let nodes,sel,time,ai,run,end,paused,seed=12,grouping=false,transfer=false,badges=[],grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,held,combatUntil; let lastRadarDummy, victory; let rand=()=>((seed=seed*16807%2147483647)/2147483647);let difficulty={selectedIndex:1},quality={value:"Low"},fog={checked:false};const Image=class{};const colors=[],tones=Array(8).fill(""),factions=Array(8).fill(""),units=Array.from({length:8},()=>["",""]),campaignStore={getItem:()=>null,setItem(){}},pulse=()=>{},cue=()=>{},ray=()=>{},soundscape=()=>{},ui=()=>{},stageTerrain=()=>{},goalText=()=>{},decree=()=>false,licensed=(f,i)=>gates[i]<=level,blood=()=>0,spells=[],spellTips=[],finish=won=>{victory=won;end=true},closeMarket=()=>{},nameSettlements=()=>{for(const a of nodes){a.place="site";a.culture=architecture(a)}},chapterQuest=()=>{},architecture=a=>a.o===1?faction:a.o>1?(a.realm??enemy):a.culture??scene;let terrainTwo={};const landAt=(x,y)=>0;const pool=[];let signals,readyAt,casting,wave,pointer,fingers=new Map(),drag,holdTimer,cameraTarget,orderMark;const radar={hidden:true},radarToggle={setAttribute(){}};',
read('plots'),read('army'),read('battle'),read('routes'),read('navigation'),part('terrain','const sources','// Small, seamless'),read('strongholds'),read('defence'),part('chronicle','const contracts','function sceneArt'),part('chronicle','const frontierOrders'),part('campaign','const rivalries','function sideScores'),part('campaign','function expedition','function battle'),part('campaign','function prepareSiege','function atmosphere').replace(/function goalText\(\)\{[^}]+\}/,''),
read('systems'),read('companies'),read('nations'),part('tiers','const siegeNames','const upgradeBtn'),part('tactics','const classes','function fieldGuide'),read('guardian'),part('stars','const recruitsByRealm','function readRecord'),part('stars','function specialist','function specialistPortrait'),
String.raw`
function setup(f,j,d=1){seed=12;session='Story';faction=f;level=j;enemy=campaignEnemy(j,f);route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];difficulty.selectedIndex=d;plan();const [base,target]=campaignBases();nodes.forEach((a,i)=>{a.n=4+((i*3+level*5)%8)+level});Object.assign(nodes[base],{o:1,n:26});Object.assign(nodes[target],{o:2,n:14+level*3});for(const a of nodes)if(a.tower)a.n=20;sel=base;time=0;ai=10-level;run=end=paused=false;begin()}
let breachLosses=0;const origRuin=ruin;ruin=function(a,u){if(a.o===1&&!a.castle&&!a.tower)breachLosses++;origRuin(a,u)};
function snapshot(){return {firstDecision:ai,firstRaid:state.nextRaid,geometry:nodes.map(({x,y,castle,tower})=>[x,y,!!castle,!!tower]),links:links.map(e=>e.slice()),lanes:lanes.map(l=>l.map(p=>[p.x,p.y])),owners:nodes.map(a=>[a.o,a.realm??(a.o===1?faction:enemy)]),origin:state.origin,deadline:state.deadline,income:incomeRate(0),wallet:stock[0],player:nodes.filter(a=>a.o===1).length,enemy:nodes.filter(a=>a.o>1).length,forts:nodes.filter(a=>a.o===1&&a.castle).length,enemyForts:nodes.filter(a=>a.o>1&&a.castle).length}}
// Cost-normalized tier-I company profiles. Support and siege require their
// actual minimum training tier; the price is the displayed squad price.
// This diagnostic includes native and guild troops, not just one faction.
function unitProfiles(){
 const result=[],oldRandom=Math.random
 try{
 Math.random=()=>.95
 for(let n=0;n<8;n++){
  setup(n,5)
  const site=nodes[state.origin];site.o=1;site.castle=true;site.tower=false
  for(let realm of [true,false])for(let role=0;role<(realm?(n<4?5:4):7);role++){
   site.castle=role!==4||!realm;site.tower=realm&&role===4;site.tier=realm?realmRecruitTier(role):1
   resetArmy();team=[];field=[]
   const count=realm?realmCompanySize(n,role):squadCaps[role],cost=priceAt(role,realm,site)
   const soldiers=Array.from({length:count},()=>{const u=realm?enlist(site,n,role):spawn(site,role);if(!realm)trainSpecialist(u,n);equipRecruit(u,site);return u})
   // Compare one ordinary non-critical hit against the same tier-I wall
   // and the same neutral training target. Actual battle formations, armor
   // counters and special effects are verified in the campaign probe.
   const wall={x:site.x,y:site.y+40,castle:true,tier:1,o:2,n:48}
   const target={i:1,o:2,nation:1,x:wall.x,y:wall.y,hp:12,max:12,stance:0}
   const sum=fn=>soldiers.reduce((a,u)=>a+fn(u),0)
   const avg=fn=>sum(fn)/count
   const round=v=>Math.round(v*1000)/1000
   result.push({n,realm,role,cost,count,tier:site.tier,hp:sum(u=>u.hp),attack:round(sum(u=>u.atk)),radius:avg(u=>u.range),speed:avg(u=>u.speed),hpPerCoin:round(sum(u=>u.hp)/cost),attackPerCoin:round(sum(u=>u.atk)/cost),wallHitPerCoin:round(sum(u=>damageOf(u,wall))/cost),unitHitPerCoin:round(sum(u=>damageOf(u,target))/cost)})
  }
 }
 return result
 }finally{Math.random=oldRandom}
}
function guildPurchaseCost(){
 setup(0,5)
 const own=nodes[state.origin];sel=state.origin;own.castle=true;own.tower=false
 const foe=nodes.find(a=>a.o===2&&a.castle),before=500;stock[0]=before
 team=[];resetArmy();purchase(4,false)
 const player={cost:before-stock[0],count:team.filter(u=>u.o===1).length}
 const budget={foe:before};const group=raiseCompany(foe,architecture(foe),4,false,budget)
 return {player,opponent:{cost:before-budget.foe,count:group.length}}
}
function simulate(f,j,d=1,runSeed=0,policy='generic'){breachLosses=0;const oldRandom=Math.random;let randomSeed=31+f*100+j+runSeed*10000;Math.random=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296);try{setup(f,j,d);let target=null,peak=0;const start=snapshot();
for(let round=0;round<180&&!end;round++){
const bases=nodes.filter(a=>a.o===1&&operational(a));
const distance=(a,b)=>policy==='generic'?dist(a,b):paths[nodes.indexOf(a)][nodes.indexOf(b)].d;
const near=b=>Math.min(...bases.map(a=>distance(a,b)));
if(!target||target.o===1){
 const candidates=policy==='generic'?nodes.filter(a=>a.o!==1):[...new Set(bases.flatMap(a=>paths[nodes.indexOf(a)].map(p=>p.p.find(v=>nodes.includes(v)&&v.o!==1))).filter(Boolean))];
 target=candidates.sort((a,b)=>near(a)-near(b))[0];
}
if(target&&bases.length){
const a=bases.sort((a,b)=>distance(a,target)-distance(b,target))[0];sel=nodes.indexOf(a);
if(stock[0]>=300&&emptySlot(a)&&!built(a,0)){charge(plotCosts[0]);placeBuilding(a,0,emptySlot(a))}
if(stock[0]>=(policy==='economy'||policy==='mixed'?350:520)&&a.tier<3)buyTier(a,stock,0)
if(stock[0]>=220&&emptySlot(a)&&squadCount()>=squadLimit()){charge(plotCosts[5]);placeBuilding(a,5,emptySlot(a))}
for(let k=0;k<4&&squadCount()<squadLimit();k++){if(policy==='mixed'&&a.castle&&stock[0]>=120&&k%2===0)levy(1);else if(a.tier>=2&&stock[0]>=180)levy(2);else if(a.castle&&stock[0]>=120&&k%2)levy(1);else if(a.tower)recruit(5);else levy(0)}
const army=team.filter(u=>u.o===1&&u.hp>0&&!nodes[u.inside]?.rebuilding&&u.dest!==target);marchUnits(army,target)
}
for(let i=0;i<60&&!end;i++)tick(.05);peak=Math.max(peak,owned().length)
}
return {f,j:j+1,d,runSeed,policy,owned:start.player,opponents:start.enemy,forts:start.forts,enemyForts:start.enemyForts,income:start.income,result:end?victory?'win':'loss':'timeout',t:Math.round(time),deadline:state.deadline,peak,sites:nodes.length,loss:state.loss,villageLost:!!state.villageLost,breachLosses,stars:missionScore()}
}finally{Math.random=oldRandom}
}
return {setup,simulate,snapshot,unitProfiles,guildPurchaseCost,metrics(){return {sites:nodes.length,hostile:nodes.filter(a=>a.o!==1).length,owned:owned().length,castles:nodes.filter(a=>a.castle&&a.o!==1).length,fronts:Object.keys(state.realms||{}).length,deadline:state.deadline,maxRoad:Math.round(Math.max(...paths.flat().map(p=>p.d)))}}}
`
].join('\n');
// These flags only affect the offline probe. They never enter runtime or saves.
const toggles=disableOwnership?'if(typeof adjustStartingTerritory === "function")adjustStartingTerritory=()=>{};':'';
return new Function(src.replace('return {setup,simulate,snapshot,unitProfiles,guildPurchaseCost,metrics()',toggles+'\nreturn {setup,simulate,snapshot,unitProfiles,guildPurchaseCost,metrics()'))();
}
module.exports={makeHarness};
if(require.main===module){
const arg=(key,defaultValue)=>process.argv.find(s=>s.startsWith(key+'='))?.split('=').slice(1).join('=')??defaultValue;
const h=makeHarness(arg('--root',path.join(__dirname,'..')),process.argv.includes('--no-ownership'));
if(process.argv.includes('--profiles')){for(const row of h.unitProfiles())console.log(JSON.stringify(row));process.exit(0)}
const hard=process.argv.includes('--hard'),all=process.argv.includes('--all'),layouts=process.argv.includes('--layouts');
const missions=arg('--mission',null)===null?(layouts||all?Array.from({length:24},(_,j)=>j):hard?[0,3,7,11]:Array.from({length:12},(_,j)=>j)):[Number(arg('--mission',0))-1];
const factions=arg('--faction',null)===null?Array.from({length:layouts||all?8:4},(_,j)=>j):[Number(arg('--faction',0))];
const policy=process.argv.includes('--road')?'road':process.argv.includes('--economy')?'economy':process.argv.includes('--mixed')?'mixed':'generic',seed=Number(arg('--seed',0));
const rows=[];
for(const f of factions)for(const j of missions){if(layouts){h.setup(f,j);console.log(JSON.stringify({f,j:j+1,...h.snapshot()}));continue}const r=h.simulate(f,j,hard?2:1,seed,policy);rows.push(r);console.log(JSON.stringify(r))}
for(const f of factions){const group=rows.filter(r=>r.f===f),wins=group.filter(r=>r.result==='win');if(group.length)console.log(JSON.stringify({f,played:group.length,wins:wins.length,threeStars:wins.filter(r=>r.stars===3).length}))}
}
