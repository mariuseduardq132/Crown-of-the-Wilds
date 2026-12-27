const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=n=>fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8')
const campaign=read('campaign'),saves=read('saves')
const baseCode=campaign.slice(campaign.indexOf('const rivalries='),campaign.indexOf('function sideScores'))+'\nconst modes=["Custom Battle","Sandbox"],compactMissions=[8,10,16,13,7,17],guardianLevels=new Set([4,8,16]),validGuardian=()=>true,validMedals=()=>true;\n'
function fixture(){
 const nodes=[{x:100,y:100,o:1,n:40,cap:48,tier:1,extra:[],castle:true},{x:500,y:210,o:2,n:30,cap:48,tier:1,extra:[],castle:true},{x:260,y:75,o:0,n:12,cap:24,tier:1,extra:[]},{x:335,y:260,o:0,n:12,cap:24,tier:1,extra:[]}]
 const u={x:120,y:140,o:1,i:0,id:1,squad:2,company:3,inside:-1,phase:2.3,hp:20,max:20,atk:3,speed:30,range:20,path:[{x:150,y:145},{node:1}],dest:{node:1},home:{node:0},slot:{x:128,y:142}}
 return {version:7,worldWidth:640,faction:0,enemy:1,level:0,sideMission:-1,route:Array(25).fill(1),stock:[100,25],progress:Array(8).fill(4),learn:Array.from({length:7},()=>({rank:0,xp:0})),state:{gear:[0,0,0,0],morale:80,rep:0,foe:100,origin:0},view:{x:100,y:60,z:2},time:10,session:'Story',nodes,team:[u],ratings:1,custom:{land:0,count:1,rich:1},visited:[true],journal:{},ai:10,held:0,records:Array.from({length:8},()=>[null,null,null]),sel:0,readyAt:0,serial:1,company:3,formations:[[3,{id:3,x:120,y:140,goal:{x:500,y:210},target:1,angle:0,path:[{x:200,y:140},{x:500,y:210}],track:[{x:120,y:140,s:0},{x:200,y:140,s:80},{x:500,y:210,s:388}],progress:0,slots:[{x:128,y:142}]}]],picked:[1]}
}
function validate(){return new Function(baseCode+saves.slice(0,saves.indexOf('function restore('))+'\nreturn validateSave;')()}
const changes=[
 ['camera x far',d=>d.view.x=100000],['camera y far',d=>d.view.y=100000],['camera outside zoom',d=>d.view.x=400],
 ['node outside world',d=>d.nodes[0].x=100000],['unit outside world',d=>d.team[0].y=-100000],
 ['invalid captured biome',d=>d.nodes[0].conqueredBiome=8],['noninteger captured biome',d=>d.nodes[0].conqueredBiome=1.5],
 ['resource negative',d=>d.stock[0]=-1],['resource enormous',d=>d.stock[1]=1e100],
 ['bad path node',d=>d.team[0].path[0]={node:99}],['bad target unit',d=>d.team[0].dest={unit:12}],
 ['path malformed',d=>d.team[0].path[0]={x:100}],['ambiguous target ref',d=>d.team[0].dest={node:0,unit:0}],
 ['home point remote',d=>d.team[0].home={x:100000,y:4}],['bad unit owner',d=>d.team[0].o=999],
 ['bad unit ID',d=>d.team[0].id=2],['bad squad ID',d=>d.team[0].squad=2000],
 ['bad company link',d=>d.team[0].company=300],['bad picked ID',d=>d.picked=[999]],
 ['bad formation key',d=>d.formations[0][0]=999],['duplicate formation',d=>d.formations.push(d.formations[0])],
 ['formation goal far',d=>d.formations[0][1].goal.x=100000],['formation path far',d=>d.formations[0][1].path[0].y=100000],
 ['formation track invalid',d=>d.formations[0][1].track=[]],['formation track point far',d=>d.formations[0][1].track[1].x=100000],
 ['formation slot far',d=>d.formations[0][1].slots[0].x=100000],['invalid node index',d=>d.state.origin=99],
 ['invalid national cooldown',d=>d.state.nationalReadyAt=-1],['invalid realm spell cooldown',d=>d.state.realms={2:{nation:1,foe:25,nationalReadyAt:'soon'}}],['invalid custom castle spell cooldown',d=>d.nodes[1].nationalReadyAt=1e15],['invalid conversion marker',d=>d.team[0].converted='yes'],
 ['unsupported world',d=>d.worldWidth=100000],['invalid custom multiplier',d=>d.custom.rich=-10],['invalid realm balance',d=>d.state.realms={2:{nation:1,foe:-1}}]
]
test('malformed imported coordinates, balances and references reject before any restoration',()=>{
 const v=validate();assert.doesNotThrow(()=>v(fixture()))
 for(const [name,change] of changes){const d=fixture();change(d);assert.throws(()=>v(d),undefined,name)}
})
test('valid current, v6 and v5 snapshots with real old world bounds remain admissible',()=>{
 const v=validate(),d=fixture()
 assert.doesNotThrow(()=>v(d));d.nodes[0].conqueredBiome=0;assert.doesNotThrow(()=>v(d));delete d.nodes[0].conqueredBiome
 d.state.nationalReadyAt=32;d.nodes[1].nationalReadyAt=32;d.team[0].converted=true;assert.doesNotThrow(()=>v(d));delete d.state.nationalReadyAt;delete d.nodes[1].nationalReadyAt;delete d.team[0].converted
 d.version=6;d.stock=[101,0,0,23,0,0];assert.doesNotThrow(()=>v(d))
 // Legacy 480x249 coordinate system, historically without worldWidth.
 delete d.worldWidth
 const scale=p=>{if(p&&'x'in p){p.x*=.75;p.y*=.75}}
 scale(d.view);d.nodes.forEach(scale)
 for(const u of d.team)[u,u.slot,u.home,u.dest,...u.path].forEach(scale)
 for(const [,f] of d.formations)[f,f.goal,...f.path,...f.slots,...f.track].forEach(scale)
 assert.doesNotThrow(()=>v(d))
 d.version=5;delete d.team[0].id;delete d.team[0].phase;delete d.team[0].inside;delete d.team[0].company
 assert.doesNotThrow(()=>v(d))
})
test('real import handler leaves active battle untouched on malformed JSON',async()=>{
 const events=[],uploadSave={files:[],value:'selected'},logline={textContent:''}
 const scope=vm.createContext({uploadSave,logline,needsShores:()=>false,importMedals:()=>events.push('medals'),battle:()=>events.push('battle'),ui:()=>events.push('ui'),session:'Sandbox',faction:7,progress:Array(8).fill(3)})
 vm.runInContext(baseCode+saves,scope)
 for(const [name,change] of changes){
  const d=fixture();change(d);const json=JSON.stringify(d);uploadSave.files=[{size:json.length,text:async()=>json}];uploadSave.value='file';await uploadSave.onchange()
  assert.equal(logline.textContent,'Invalid or incompatible save.',name);assert.equal(uploadSave.value,'');assert.deepEqual(events,[],name)
  assert.equal(scope.session,'Sandbox');assert.equal(scope.faction,7);assert.deepEqual(scope.progress,Array(8).fill(3))
 }
})

test('real legacy coordinate migration scales formation tracks and arc-length progress exactly once',()=>{
 const migrate=new Function(baseCode+saves.slice(0,saves.indexOf('function restore('))+';return {validateSave,migrateSaveWorld}')()
 const d=fixture();d.version=6;d.stock=[100,0,0,25,0,0];delete d.worldWidth
 const scale=p=>{if(p&&'x'in p){p.x*=.75;p.y*=.75}}
 scale(d.view);d.nodes.forEach(scale)
 for(const u of d.team)[u,u.slot,u.home,u.dest,...u.path].forEach(scale)
 const f=d.formations[0][1];f.progress=60;for(const p of [f,f.goal,...f.path,...f.slots,...f.track])scale(p)
 for(const p of f.track)p.s*=.75
 migrate.validateSave(d)
 assert.equal(migrate.migrateSaveWorld(d),d);assert.equal(d.worldWidth,640)
 assert.equal(d.view.x,100);assert.equal(f.track[1].x,200);assert.equal(f.track[1].s,80);assert.equal(f.progress,80)
 const snapshot=JSON.stringify(d);migrate.migrateSaveWorld(d);assert.equal(JSON.stringify(d),snapshot);migrate.validateSave(d)
})
