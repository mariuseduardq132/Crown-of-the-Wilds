const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
const c=read('campaign'),s=read('saves')
const api=new Function(c.slice(c.indexOf('const rivalries='),c.indexOf('function sideScores'))+'\nconst modes=["Custom Battle"],compactMissions=[8,10,16,13,7,17],guardianLevels=new Set([4,8,16]),validGuardian=()=>true,validMedals=()=>true;\n'+s.slice(0,s.indexOf('function restore('))+'\nreturn {validateSave,sideFields,rivalryAt,sideRealms};')()
const sideLevels=[1,6,9,10]
function sample(f,side){
 const level=sideLevels[side],route=Array(25).fill((f+1)%4),enemy=api.rivalryAt(side,f)?.foe??(api.sideRealms[side]!==f?api.sideRealms[side]:route[level+1])
 return {version:7,worldWidth:640,faction:f,enemy,level,sideMission:side,route,stock:[100,25],progress:Array(8).fill(4),learn:Array.from({length:7},()=>({rank:0,xp:0})),state:{gear:[0,0,0,0],morale:80,rep:0,foe:0},view:{x:0,y:0,z:1},time:0,session:'Story',nodes:[...api.sideFields[side].map(([x,y])=>({x,y,o:2,n:24,cap:24,tier:1,extra:[]})),{x:300,y:150,o:2,n:24,cap:24,tier:1,tower:true,extra:[]}],team:[],ratings:0,custom:{land:0},visited:[],journal:{},ai:10,held:0,records:Array.from({length:8},()=>[null,null,null]),sel:0,readyAt:0,serial:0,company:0,formations:[],picked:[]}
}
test('all sixteen optional campaign saves validate',()=>{for(let f=0;f<4;f++)for(let i=0;i<4;i++)assert.doesNotThrow(()=>api.validateSave(sample(f,i)),f+':'+i)})
test('invalid optional metadata and legacy regular save',()=>{
 const d=sample(0,0)
 for(const sideMission of [-2,4,.5,null,'0'])assert.throws(()=>api.validateSave({...d,sideMission}),/Invalid optional/)
 assert.throws(()=>api.validateSave({...d,enemy:(d.enemy+1)%4}),/Invalid campaign/)
 assert.throws(()=>api.validateSave({...d,level:6}),/Invalid optional/)
 assert.throws(()=>api.validateSave({...d,faction:4}),/Invalid optional/)
 assert.throws(()=>api.validateSave({...d,session:'Custom Battle'}),/Invalid optional/)
 assert.throws(()=>api.validateSave({...d,state:{...d.state,guardian:{}}}),/Invalid guardian/)
 const legacy={...d,enemy:d.route[d.level+1]};delete legacy.sideMission
 assert.doesNotThrow(()=>api.validateSave(legacy))
})
test('a battle settings action opens the manual save screen without leaving the battle',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),events=read('events')
 assert.match(html,/<button[^>]*id=["']?battleSaves["']?[^>]*>Saved games<\/button>/)
 const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,{hidden:false,addEventListener(){}});return nodes.get(k)}
 const options=get('options');let closed=false,shown=[]
 options.close=()=>{closed=true};options.addEventListener=()=>{}
 new Function('document','options','clockBar','showBook','session','end',events)({getElementById:get,querySelector:get},options,get('clockBar'),t=>shown.push(t),'Story',false)
 get('battleSaves').onclick()
 assert.equal(closed,true)
 assert.deepEqual(shown,['Saves'])
})
