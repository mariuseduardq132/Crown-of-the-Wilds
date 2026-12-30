const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function part(n,a,b){const src=read(n),i=src.indexOf(a);return src.slice(i,b?src.indexOf(b,i):undefined)}
const create=new Function(
 'let nodes=[],state,time,level,faction,sideMission,session,sel; const tr=s=>s,architecture=()=>0,parcelCount=()=>2,pulse=()=>{}; let dirty=false;'+
 part('systems','function clockText','function report')+part('strongholds','function ruin','const occupies')+
 `return {
  setup(f,j,size,side=-1,mode='Story',saved=null){faction=f;level=j;sideMission=side;session=mode;nodes=Array.from({length:size},(_,i)=>({o:i===0?1:2,castle:i<2,tower:i===2}));state=saved??{};time=0;if(!saved){state.deadline=missionDeadline();if(typeof prepareStarGoals==='function')prepareStarGoals()};return state},
  breach(o=1,castle=false,tower=false){const a={o,castle,tower};ruin(a,{o:2})},
  score(t){time=t;return missionScore()},guide:starGuide,getState:()=>state
 }`
)
test('fresh Wilds campaign protection allowance scales by map size alone',()=>{
 for(let f=0;f<4;f++)for(const [size,allowed] of [[5,0],[7,0],[8,1],[10,1],[11,2],[12,2]]){
  const play=create(),s=play.setup(f,4,size);assert.equal(s.villageAllowance??0,allowed)
  const deadline=s.deadline;assert.equal(play.score(deadline),3)
  for(let i=0;i<allowed;i++){play.breach();assert.equal(play.score(deadline),3)}
  if(allowed)assert.match(play.guide(),new RegExp('Village losses '+allowed+'/'+allowed))
  play.breach();assert.equal(play.score(deadline),2)
  assert.equal(play.score(deadline+1),1)
 }
})
test('protection allowance tracks repeated village breaches but not other structures or hostile villages',()=>{
 const play=create();const s=play.setup(1,8,10)
 play.breach(2);play.breach(1,true);play.breach(1,false,true)
 assert.equal(s.villageLosses,0);assert.equal(play.score(s.deadline),3)
 play.breach();assert.equal(s.villageLosses,1);assert.equal(play.score(s.deadline),3)
 const saved=JSON.parse(JSON.stringify(s))
 play.setup(1,8,10,-1,'Story',saved)
 assert.equal(play.score(s.deadline),3)
 play.breach();assert.equal(saved.villageLosses,2);assert.equal(play.score(s.deadline),2)
 assert.match(play.guide(),/Village losses 2\/1/)
})
test('legacy battle saves, optional missions, DLC and non-campaign modes keep strict protection',()=>{
 const play=create()
 for(const args of [[0,4,12,-1,'Story',{deadline:300,villageLost:true}],[0,4,12,1,'Story'],[0,15,12,-1,'Story'],[4,4,12,-1,'Story'],[0,4,12,-1,'Custom Battle']]){
  const s=play.setup(...args);assert.equal(s.villageAllowance??0,0)
  if(s.villageLost)assert.equal(play.score(s.deadline),2)
  else if(args[4]==='Story'){play.breach();assert.equal(play.score(s.deadline),2)}
  assert.match(play.guide(),/No village lost/)
 }
})

test('fresh Story deadlines provide 25 percent more time, saved deadlines and other modes unchanged',()=>{
 const p=create();for(let f=0;f<8;f++)for(let j=0;j<24;j++)for(const size of [5,8,12]){
 const original=180+Math.max(0,size-5)*20+6;const story=p.setup(f,j,size);assert.equal(story.deadline,Math.ceil(original*1.25/5)*5);assert.equal(p.score(story.deadline),3);assert.equal(p.score(story.deadline+1),2);
 assert.equal(p.setup(f,j,size,-1,'Custom Battle').deadline,original);assert.equal(p.setup(f,j,size,-1,'Story',{deadline:original}).deadline,original)
 }
})
