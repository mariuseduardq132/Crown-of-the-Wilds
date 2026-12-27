const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const read=n=>fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8')
function part(n,start,end){const t=read(n);return t.slice(t.indexOf(start),t.indexOf(end,t.indexOf(start)))}
test('legacy creatures survive and heal but cannot refill fallen members; native IDs refill normally',()=>{
 const ctx=vm.createContext({team:[],nodes:[{o:1,extra:[]}],operational:()=>true,sheltered:u=>u.inside>=0,availableSpace:()=>99,colors:[],pulse(){},picked:new Set(),dirty:false,spawn(a,i){const u={i,id:100+ctx.team.length};ctx.team.push(u);return u},enter(u,a){u.inside=0},troopTitle:u=>u.title||'native'})
 vm.runInContext(part('army','const restingSquads','// Resolve direction'),ctx)
 const records=[{i:0,id:1,squad:1,guard:false,title:'Ooze',skin:74},{i:2,id:2,squad:2,guard:false,title:'Wolf',skin:76},{i:0,id:3,squad:3,guard:true,title:'Warrior',skin:27},{i:2,id:4,squad:4,guard:true,title:'Archer',skin:28}]
 ctx.team=records.map(u=>({...u,o:1,inside:0,initialSize:2,hp:3,max:10,atk:3,rest:12}))
 vm.runInContext('recoverGarrisons(.05)',ctx)
 assert.deepEqual(ctx.team.map(u=>u.squad),[1,2,3,4,3,4])
 assert(ctx.team.slice(0,4).every(u=>u.hp>3))
 assert.deepEqual(ctx.team.slice(0,2).map(u=>[u.title,u.skin,u.i]),[['Ooze',74,0],['Wolf',76,2]])
})
test('actual wave recruitment cycles only the five active guild IDs without skipping waves',()=>{
 const used=[];const ctx=vm.createContext({state:{nextWave:0,wave:0},time:0,waveMode:()=>true,nodes:[{},{}],enemy:0,raiseCompany:(a,n,role,realm)=>{used.push(role);return [{atk:1}]},deploy(){},marchUnits(){},owned:()=>[{}],team:[],alertGame(){}})
 vm.runInContext('function waves(){'+part('systems','if(waveMode()&&time>=state.nextWave)',' if(time>=state.scout')+'}',ctx)
 for(let i=0;i<15;i++){ctx.time=i*23;vm.runInContext('waves()',ctx)}
 assert.deepEqual([...new Set(used)].sort((a,b)=>a-b),[1,3,4,5,6])
 assert.equal(used.length,1*4+2*5+3*6)
})
