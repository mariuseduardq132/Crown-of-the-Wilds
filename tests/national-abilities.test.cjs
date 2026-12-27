const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function setup(){
 const state={peace:0,foeMana:25},team=[],nodes=[],medals=Array.from({length:8},()=>({abilityRank:1})),stock=[0,25]
 const c=vm.createContext({state,team,nodes,medals,stock,selected:null,picked:new Set(),company:5,run:false,faction:0,enemy:3,time:20,level:3,paused:false,end:false,session:'Story',wave:null,readyAt:0,gameLocale:{value:'en'},dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),sheltered:u=>u.inside>=0,operational:a=>!a.ruin,architecture:a=>a.o===1?c.faction:a.realm??c.enemy,availableSpace:()=>100,squadLimit:()=>100,squadCount:()=>0,profiles:Array.from({length:8},()=>[[12,3,16,30],[10,4,50,20],[24,6,20,25]]),realmTypes:Array.from({length:8},()=>[7,7,7]),units:Array.from({length:8},()=>['Foot','Archer','Guard']),nationalSkin:(f,r)=>18+f*3+r,mountedMarchSpeed:(f,r,s)=>s,cue(){},pulse(){},selectUnits(list){c.selected=list[0]||null;c.picked=new Set(list.map(u=>u.id))},organise(list){for(const u of list){u.squad=++c.company;u.initialSize=1}}})
 vm.runInContext(read('abilities'),c)
 return {c,team,nodes,stock,state,medals,run:code=>vm.runInContext(code,c),unit:(id,o=2,props={})=>({id,o,x:100,y:100,inside:-1,hp:8,max:20,guard:true,role:0,nation:o===1?0:3,skin:o===1?18:27,company:3,squad:id,path:[{x:0,y:0}],dest:{x:1,y:1},...props})}
}
test('all eight kingdoms have three distinct ranked descriptions and bounded effects',()=>{const {run,c,medals,team,nodes,unit}=setup();for(let nation=0;nation<8;nation++){
 const desc=new Set();for(let rank=1;rank<=3;rank++){medals[nation].abilityRank=rank;c.faction=nation;desc.add(run(`nationalDescription(${nation},${rank},false)`))}assert.equal(desc.size,3)
 }
 for(let [nation,check] of [[0,u=>u.hp===17],[1,u=>u.frozen===25],[2,u=>u.poison===8],[4,u=>u.n===32],[5,u=>u.hp===20&&u.poison===0],[6,u=>u.haste===32],[7,u=>u.hp===0&&u.frozen===22.5]]){
  const friend=[0,5,6].includes(nation);team.length=nodes.length=0;c.faction=nation
  const target=nation===4?{o:2,x:100,y:100,castle:true,n:50,cap:50}:unit(11,friend?1:2,{hp:nation===0?0+1:8,poison:5});(nation===4?nodes:team).push(target)
  // Royal heals 17 and never exceeds max. Start HP zero+1; expect 18 instead.
  const applied=run(`applyNationalPower(${nation},1,2,{x:100,y:100})`);assert.ok(applied);if(nation===0)assert.equal(target.hp,18);else assert.ok(check(target),JSON.stringify({nation,target}))
 }
})
test('Forsaken changes at most the ranked count of ordinary exposed enemies without minting units, clearing stale orders',()=>{const {run,c,team,unit}=setup();c.faction=3
 const first=unit(1),second=unit(2),third=unit(3),boss=unit(4,2,{boss:true}),protectedUnit=unit(5,2,{role:4}),guarded=unit(6,2,{inside:0}),own=unit(7,1),engine=unit(8,2,{engine:true});team.push(first,second,third,boss,protectedUnit,guarded,own,engine)
 assert.ok(run('applyNationalPower(3,1,2,{x:100,y:100})'));assert.deepEqual(team.filter(u=>u.o===1).map(u=>u.id),[1,2,7]);assert.equal(first.nation,3);assert.equal(first.skin,27);assert.equal(first.company,0);assert.equal(first.dest,null);assert.equal(first.path.length,0);assert.equal(first.hp,8);assert.equal(team.length,8)
 assert.ok(run('applyNationalPower(3,1,3,{x:100,y:100})'));assert.equal(third.o,1);assert.equal(boss.o,2);assert.equal(protectedUnit.o,2);assert.equal(guarded.o,2);assert.equal(engine.o,2)
})
test('AI spends same mana and same recharge using its own nation and does not cast while invalid',()=>{const {run,c,team,nodes,state,unit}=setup();c.enemy=1
 nodes.push({x:100,y:100,o:2,castle:true,n:40,cap:48,realm:1,extra:[]});team.push(unit(10,1),unit(11,1),unit(12,1),unit(13,2))
 run('driveNationalAI()');assert.equal(state.foeMana,7);assert.equal(state.nationalReadyAt,42);assert.equal(team[0].frozen,24);assert.equal(team[3].frozen,undefined)
 c.time=23;state.foeMana=25;run('driveNationalAI()');assert.equal(state.foeMana,25)
 c.time=45;state.peace=46;run('driveNationalAI()');assert.equal(state.foeMana,25)
 c.time=48;state.foeMana=17;run('driveNationalAI()');assert.equal(state.foeMana,17)
})
test('rank purchases are faction-local, atomic, capped and share the existing star wallet',()=>{
 const c=vm.createContext({factions:Array.from({length:8},(_,i)=>'F'+i),gates:[0,0,1,2,3,4,5],progress:Array(8).fill(0),campaignStore:{getItem(){return null},setItem(){}},courtCost:m=>(m.edicts||[]).length*2,validCourt:()=>true,decrees:Array(6).fill([2]),expansion:{testing:()=>false},faction:0,refreshGuild(){},showWorld(){},chapter:0,clamp:(n,a,b)=>Math.min(b,Math.max(a,n))})
 vm.runInContext(read('stars'),c);const run=code=>vm.runInContext(code,c)
 assert.equal(run('balance(0)'),0);assert.equal(run('nationalSpellRank(0)'),1);assert.equal(run('spendNationalRank(0)'),false)
 run('medals[0].scores[0]=3;medals[0].scores[1]=3;medals[0].scores[2]=3')
 assert.ok(run('spendNationalRank(0)'));assert.equal(run('balance(0)'),6);assert.ok(run('spendNationalRank(0)'));assert.equal(run('balance(0)'),1);assert.equal(run('spendNationalRank(0)'),false);assert.equal(run('nationalSpellRank(1)'),1);assert.ok(run('validMedals(medals)'))
 run('importMedals({records:Array.from({length:8},()=>[null,null,null]),progress:Array(8).fill(0)})');assert.equal(run('nationalSpellRank(0)'),3);assert.equal(run('balance(0)'),1)
 assert.equal(run('(()=>{const copied=JSON.parse(JSON.stringify(medals));copied[1].abilityRank=3;return validMedals(copied)})()'),false)
})

test('AI refuses to convert protected/sheltered/special/boss targets or to spend without a useful effect',()=>{
 const {run,c,team,nodes,state,unit}=setup();c.enemy=3;nodes.push({x:100,y:100,o:2,castle:true,n:40,cap:48,realm:3,extra:[]})
 team.push(unit(10,1,{protect:21}),unit(11,1,{inside:0}),unit(12,1,{boss:true}),unit(13,1,{role:4}))
 run('driveNationalAI()');assert.equal(state.foeMana,25);assert.equal(state.nationalReadyAt,undefined);assert.equal(team.every(u=>u.o===1),true)
})

test('all eight computer kingdoms can cast their own useful national power without free mana',()=>{
 for(let f=0;f<8;f++){
  const {run,c,team,nodes,state,unit}=setup();c.enemy=f
  const own={x:100,y:100,o:2,castle:true,n:48,cap:48,realm:f,extra:[]},foe={x:125,y:105,o:1,castle:true,n:48,cap:48,realm:0,extra:[]};nodes.push(own,foe)
  const friendly=[0,5,6].includes(f),side=friendly?2:1,realm=friendly?f:0
  if(f!==4)for(let i=0;i<3;i++)team.push(unit(i+1,side,{nation:realm,skin:18+realm*3,poison:0}))
  run('driveNationalAI()');assert.equal(state.foeMana,7,'nation '+f);assert.equal(state.nationalReadyAt,42,'nation '+f)
  if(f===0)assert.ok(team.every(u=>u.hp===20));if(f===1)assert.ok(team.every(u=>u.frozen===24));if(f===2)assert.ok(team.every(u=>u.poison===7));if(f===3)assert.equal(team.filter(u=>u.o===2).length,1);if(f===4)assert.equal(foe.n,33);if(f===5)assert.ok(team.every(u=>u.hp===18));if(f===6)assert.ok(team.every(u=>u.haste===30));if(f===7)assert.ok(team.every(u=>u.hp===1))
 }
})
