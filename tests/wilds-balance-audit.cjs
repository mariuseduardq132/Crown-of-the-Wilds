// Manual deterministic balance probe, not a win-rate benchmark for human players.
// Run: node tests/wilds-balance-audit.cjs [--hard]
// Executes the real map plan, battle tick, recruitment, AI and construction rules;
// visual/DOM/audio functions and forest generation are intentionally omitted.
// Strategy: target the nearest hostile site, build one mine, upgrade when affordable,
// add Houses, and launch all available troops. This is intentionally not optimal.
const fs=require('fs'),path=require('path');const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8');function part(n,a,b){let s=read(n);return s.slice(s.indexOf(a),b?s.indexOf(b,s.indexOf(a)):undefined)}
const src=[
'let nodes,sel,time,ai,run,end,paused,seed=12,grouping=false,transfer=false,badges=[],grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,held,combatUntil; let lastRadarDummy, victory; let rand=()=>((seed=seed*16807%2147483647)/2147483647);let difficulty={selectedIndex:1},quality={value:"Low"},fog={checked:false};const Image=class{};const colors=[],tones=Array(8).fill(""),factions=Array(8).fill(""),units=Array.from({length:8},()=>["",""]),campaignStore={getItem:()=>null,setItem(){}},pulse=()=>{},cue=()=>{},ray=()=>{},soundscape=()=>{},ui=()=>{},stageTerrain=()=>{},goalText=()=>{},decree=()=>false,licensed=(f,i)=>gates[i]<=level,blood=()=>0,spells=[],spellTips=[],finish=won=>{victory=won;end=true},closeMarket=()=>{},nameSettlements=()=>{for(const a of nodes){a.place="site";a.culture=architecture(a)}},chapterQuest=()=>{},architecture=a=>a.o===1?faction:a.o>1?(a.realm??enemy):a.culture??scene;let terrainTwo={};const landAt=(x,y)=>0;const pool=[];let signals,readyAt,casting,wave,pointer,fingers=new Map(),drag,holdTimer,cameraTarget,orderMark;const radar={hidden:true},radarToggle={setAttribute(){}};',
read('plots'),read('army'),read('battle'),read('routes'),read('navigation'),part('terrain','const sources','// Small, seamless'),read('strongholds'),read('defence'),part('chronicle','const contracts','function sceneArt'),part('chronicle','const frontierOrders'),part('campaign','const rivalries','function sideScores'),part('campaign','function expedition','function battle'),part('campaign','function prepareSiege','function atmosphere').replace(/function goalText\(\)\{[^}]+\}/,''),
read('systems'),read('companies'),read('nations'),part('tiers','const siegeNames','const upgradeBtn'),part('tactics','const classes','function fieldGuide'),read('guardian'),part('stars','const recruitsByRealm','function readRecord'),part('stars','function specialist','function specialistPortrait'),
String.raw`
function setup(f,j,d=1){session='Story';faction=f;level=j;enemy=campaignEnemy(j,f);route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];difficulty.selectedIndex=d;plan();const [base,target]=campaignBases();nodes.forEach((a,i)=>{a.n=4+((i*3+level*5)%8)+level});Object.assign(nodes[base],{o:1,n:26});Object.assign(nodes[target],{o:2,n:14+level*3});for(const a of nodes)if(a.tower)a.n=20;sel=base;time=0;ai=10-level;run=end=paused=false;begin()}
let breachLosses=0;const origRuin=ruin;ruin=function(a,u){if(a.o===1&&!a.castle&&!a.tower)breachLosses++;origRuin(a,u)};
function simulate(f,j,d=1){breachLosses=0;let seed=31+f*100+j;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);setup(f,j,d);let target=null,peak=0;
for(let round=0;round<180&&!end;round++){
const bases=nodes.filter(a=>a.o===1&&operational(a));const near=b=>Math.min(...bases.map(a=>dist(a,b)));
if(!target||target.o===1)target=nodes.filter(a=>a.o!==1).sort((a,b)=>near(a)-near(b))[0];
if(target&&bases.length){
const a=bases.sort((a,b)=>dist(a,target)-dist(b,target))[0];sel=nodes.indexOf(a);
if(stock[0]>=300&&emptySlot(a)&&!built(a,0)){charge(plotCosts[0]);placeBuilding(a,0,emptySlot(a))}
if(stock[0]>=520&&a.tier<3)buyTier(a,stock,0)
if(stock[0]>=220&&emptySlot(a)&&squadCount()>=squadLimit()){charge(plotCosts[5]);placeBuilding(a,5,emptySlot(a))}
for(let k=0;k<4&&squadCount()<squadLimit();k++){if(a.tier>=2&&stock[0]>=180)levy(2);else if(a.castle&&stock[0]>=120&&k%2)levy(1);else if(a.tower)recruit(0);else levy(0)}
const army=team.filter(u=>u.o===1&&u.hp>0&&!nodes[u.inside]?.rebuilding&&u.dest!==target);marchUnits(army,target)
}
for(let i=0;i<60&&!end;i++)tick(.05);peak=Math.max(peak,owned().length)
}
return {f,j:j+1,result:end?victory?'win':'loss':'timeout',t:Math.round(time),deadline:state.deadline,peak,sites:nodes.length,loss:state.loss,villageLost:!!state.villageLost,breachLosses,stars:missionScore()}
}
return {setup,simulate,metrics(){return {sites:nodes.length,hostile:nodes.filter(a=>a.o!==1).length,owned:owned().length,castles:nodes.filter(a=>a.castle&&a.o!==1).length,fronts:Object.keys(state.realms||{}).length,deadline:state.deadline,maxRoad:Math.round(Math.max(...paths.flat().map(p=>p.d)))}}}
`
].join('\n');const h=new Function(src)();
const hard=process.argv.includes('--hard'),missions=hard?[0,3,7,11]:Array.from({length:12},(_,j)=>j)
const rows=[]
for(let f=0;f<4;f++)for(const j of missions){const r=h.simulate(f,j,hard?2:1);rows.push(r);console.log(JSON.stringify(r))}
for(let f=0;f<4;f++){const group=rows.filter(r=>r.f===f),wins=group.filter(r=>r.result==='win');console.log({f,played:group.length,wins:wins.length,threeStars:wins.filter(r=>r.stars===3).length})}
