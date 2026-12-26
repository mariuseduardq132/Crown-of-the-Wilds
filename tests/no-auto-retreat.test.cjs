const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const s=fs.readFileSync(path.join(__dirname,'../js/battle.js'),'utf8')
const order=s.slice(s.indexOf('function order('),s.indexOf('function readyStrike('))
const tick=s.slice(s.indexOf('function tick('))
const scenario=new Function(`
 let team,field,nodes,state,fx,time,ai,selected,stampUI,dirty,end,run,stock
 const formations=new Map(),gateQueue=new Map(),picked=new Set()
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const noop=()=>{},sheltered=u=>u.inside>=0
 const astar=(a,b)=>[b],operational=()=>true
 const yieldAt=()=>0,upkeep=noop,strategy=noop,respondToSieges=noop,recoverGarrisons=noop,regroup=noop,rebuild=noop,updateRanks=noop,siegeTick=noop,fieldMedicine=noop,defendPost=()=>false,separate=noop,guardianTick=noop,admitSquads=noop,waveMode=()=>false,owned=()=>[nodes[0]],finish=noop,ui=noop,selectUnits=noop
 let calls
 const straight=()=>true,passage=(u,b)=>b,besiege=u=>calls.push(['siege',u.id]),nearest=u=>u.engage?team.find(t=>t.o!==u.o):null
 const fight=(u,t)=>calls.push(['fight',u.id,t.id]),soldierStep=u=>calls.push(['step',u.id])
`+order+tick+`
 return ({manual=false,old=false,healthy=false,side=2}={})=>{
  const player={o:1,x:0,y:0,castle:true},fort={o:side,x:100,y:100,castle:true},rival={o:side===1?2:1,id:9,hp:20,max:20,x:32,y:32,inside:-1,path:[],dest:fort,company:0,squad:9,range:20,boss:true,engage:false,post:null}
  const target=side===1?{o:2,x:0,y:0,castle:true}:player
  nodes=side===1?[player,target]:[player,fort]
  const u={o:side,id:1,hp:healthy?20:2,max:20,x:30,y:30,inside:-1,path:[target],dest:target,company:0,squad:1,range:20,engage:!manual,boss:false,post:null}
  const v={...u,id:2,hp:healthy?19:3}
  team=[u,v,rival];state={peace:0,loss:0,morale:80};fx=[];time=0;ai=999;selected=null;stampUI=0;dirty=false;end=false;stock=[0,0];calls=[]
  if(manual){order(u,side===1?player:fort);order(v,side===1?player:fort)}
  if(old){for(const x of [u,v]){order(x,fort);x.retreat=true}}
  tick(.05)
  return {calls:calls.filter(x=>x[1]===1||x[1]===2),destination:[u.dest.o,v.dest.o],retreat:[!!u.retreat,!!v.retreat]}
 }
`)()
const attacks=[['fight',1,9],['fight',2,9]]
test('low-health squad retains its target and fights',()=>{
 const low=scenario();assert.deepEqual(low.calls,attacks);assert.deepEqual(low.destination,[1,1]);assert.deepEqual(low.retreat,[false,false]);assert.deepEqual(scenario({healthy:true}).calls,attacks)
})
test('manual player movement to friendly site still works at low health',()=>{
 const m=scenario({manual:true,side:1});assert.deepEqual(m.destination,[1,1]);assert.deepEqual(m.calls,[['step',1],['step',2]])
})
test('legacy retreat flag no longer forces squad to ignore an opponent',()=>assert.deepEqual(scenario({old:true}).calls,attacks))
