const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('js/systems.js','utf8');
const body=src.slice(src.indexOf('function prepareDefenseChallenge'),src.indexOf('function alertGame'));
const create=new Function(`
let state={origin:0}, time=0, faction=0, enemy=2, ai=0, team=[];
const nodes=[{x:50,y:80,o:1,castle:true,n:48},{x:175,y:80,o:2,castle:true,n:48},{x:150,y:160,o:2,n:26},{x:95,y:80,o:2,n:26}];
const links=[[0,1],[2,0],[0,3]],lanes=[[nodes[0],nodes[1]],[nodes[2],{x:100,y:140},nodes[0]],[nodes[0],nodes[3]]];
const mod=()=>1,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),sheltered=u=>u.inside>=0;
`+body+`
return {setup(){prepareEscortChallenge();return state.challenge},state,nodes,position:()=>escortPosition(state.challenge),step(dt){time+=dt;return escortChallengeTick(dt)},setTime(t){time=t},squad(o=1,inside=-1,hp=10){team.push({...escortPosition(state.challenge),o,inside,hp});return team.at(-1)},clear(){team=[]},follow(){let p=escortPosition(state.challenge);for(const u of team){u.x=p.x;u.y=p.y}}};
`);
test('escort picks a real direct road, in route direction, with endpoints outside buildings',()=>{
 const h=create(),q=h.setup();assert.equal(q.kind,'escort');assert.equal(q.keep,0);assert.equal(q.dest,2);assert.equal(q.until,150);assert.equal(q.hp,q.max);assert.equal(q.progress,0);
 assert.equal(h.nodes[0].o,1);assert.equal(h.nodes[2].o,1);assert.equal(h.nodes[1].o,2);
 const route=q.route;assert.equal(route[0].s,0);assert(route[0].x>50&&route[0].y>80);assert(Math.hypot(route[0].x-50,route[0].y-80)>=22);
 assert(Math.hypot(route.at(-1).x-150,route.at(-1).y-160)>=16);for(let i=1;i<route.length;i++)assert(route[i].s>route[i-1].s);
 assert.deepEqual(h.position(),{x:route[0].x,y:route[0].y});
});
test('convoy waits without a living field escort; enemy interrupts and damages it',()=>{
 const h=create(),q=h.setup();h.step(1);assert.equal(q.progress,0);assert.equal(q.status,'waiting');
 h.squad(1,0);h.squad(1,-1,0);h.step(1);assert.equal(q.progress,0);h.squad();h.step(1);assert(q.progress>0);assert.equal(q.status,'moving');
 const p=q.progress, hp=q.hp;h.squad(2);h.step(1);assert.equal(q.progress,p);assert(q.hp<hp);assert.equal(q.status,'contested');
 h.clear();h.squad();h.step(1);assert(q.progress>p);
});
test('victory requires actual arrival; destruction or time limit fails even with a guard',()=>{
 const h=create(),q=h.setup();h.squad();let result=null;
 for(let i=0;i<150&&result===null;i++){h.follow();result=h.step(1)}
 assert.equal(result,true);assert.equal(q.progress,q.route.at(-1).s);
 const lost=create(),l=lost.setup();lost.nodes[l.dest].o=2;assert.equal(lost.step(.1),false);
 const hurt=create(),c=hurt.setup();c.hp=.01;hurt.squad(2);assert.equal(hurt.step(1),false);
 const late=create();late.setup();late.setTime(150);assert.equal(late.step(.1),false);
});
test('a frozen guard cannot tow a cart and frozen enemies cannot damage it',()=>{
 const h=create(),q=h.setup()
 h.squad().frozen=5
 assert.equal(h.step(1),null);assert.equal(q.progress,0)
 h.clear();h.squad();h.squad(2).frozen=4
 h.step(1);assert(q.progress>0);assert.equal(q.hp,64)
})
test('both endpoints must remain operational; unrelated battles never tick a convoy',()=>{
 const h=create(),q=h.setup()
 h.nodes[q.keep].ruin=true;assert.equal(h.step(.05),false)
 q.kind='defense';assert.equal(h.step(.05),null)
})
test('only Dawn Normal leaves the front slot vacant, without shifting remaining patrol or reserve',()=>{
 const deploy=new Function('faction','difficulty',body+`
 const enemy=7, nodes=[{o:1},{o:2,castle:true}],state={},groups=[]
 const realmCompanySize=()=>5,enlist=(base,nation,role)=>({nation,role})
 const organise=list=>groups.push(list),enter=()=>{}
 stageConvoyPatrol({keep:0,route:[{x:0,y:0,s:0},{x:100,y:0,s:100}]})
 return groups
 `)
 for(const faction of [0,1,2,3])for(const selectedIndex of [1,2,3,4]){
  const [patrol,reserve]=deploy(faction,{selectedIndex})
  assert.deepEqual(patrol.map(u=>u.x),faction===0&&selectedIndex===1?[62,65,68,71]:[59,62,65,68,71])
  assert.ok(patrol.every(u=>u.role===2&&u.dest.roadStop))
  assert.equal(reserve.length,5)
  assert.ok(reserve.every(u=>u.role===1&&u.nation===faction))
 }
})
