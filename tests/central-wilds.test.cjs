const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function part(n,start,end){const t=read(n),i=t.indexOf(start);return t.slice(i,end?t.indexOf(end,i):undefined)}
const sample=new Function(`
let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,sideMission=-1
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','function expedition','function battle')+`
let state,team,time,run,badges,arrived=0,tries=0,marchRate=.58
const factions=Array(8).fill(''),tones=factions.map((_,n)=>n),colors=[]
`+part('systems','function frontierCourts')+`
return {landmark,localRivals,campaignEnemy,wildOrders,
  setup(f,n,legacyOpponent=null){
    faction=f;level=n;enemy=legacyOpponent??campaignEnemy(n,f);state={nextRaid:60};plan()
    const geometry={sites:nodes.map(a=>[a.x,a.y,Boolean(a.castle),Boolean(a.tower)]),links:links.map(e=>e.slice()),lanes:lanes.map(l=>l.map(p=>[p.x,p.y])),bases:campaignBases()}
    frontierCourts()
    return {f,n,enemy,geometry,sides:[...new Set(nodes.map(a=>a.o))].sort((a,b)=>a-b),nations:[...new Set(nodes.map(a=>a.realm??(a.o===1?f:enemy)))].sort((a,b)=>a-b),realms:state.realms}
  }}
`)()
function geographicEnemy(n,f){
 for(let d=0;d<12;d++)for(const k of [n+d,n-d]){
  if(Math.floor(k/12)!==Math.floor(n/12))continue
  const opponent=sample.localRivals(k,f)[0]
  if(opponent!=null)return opponent
 }
 throw Error('missing geographic opponent')
}
const central=f=>sample.wildOrders[f].indexOf(2)
test('three Wilds player factions fight only the monsters at chapter I central pin',()=>{
 for(const f of [0,1,2]){
  const n=central(f),oldOpponent=geographicEnemy(n,f)
  const old=sample.setup(f,n,oldOpponent),fresh=sample.setup(f,n)
  assert.equal(fresh.enemy,3)
  assert.deepEqual(fresh.sides,[1,2]);assert.deepEqual(fresh.nations,[f,3])
  assert.equal(fresh.realms,undefined)
  assert.deepEqual(fresh.geometry,old.geometry,'same gates, roads, terrain site positions and building types')
  assert.deepEqual(fresh.geometry.bases,[ [1,4,2,5][f],[1,4,2,5][oldOpponent] ])
  assert.deepEqual(old.sides,[1,2,4,8],'old four-army save uses original battle')
 }
})
test('monsters still fight all other three at the central Wilds pin',()=>{
 const v=sample.setup(3,central(3))
 assert.deepEqual(v.sides,[1,2,4,8]);assert.deepEqual(v.nations,[0,1,2,3])
 assert.deepEqual(Object.values(v.realms).map(v=>v.nation).sort(),[0,1,2])
})
test('all other campaign opponent routes remain exactly geographic, including the second chapter',()=>{
 let changed=0
 for(let f=0;f<8;f++)for(let n=0;n<24;n++){
  const expected=f<3&&n===central(f)?3:geographicEnemy(n,f)
  assert.equal(sample.campaignEnemy(n,f),expected,'route '+[f,n])
  if(sample.campaignEnemy(n,f)!==geographicEnemy(n,f))changed++
 }
 assert.equal(changed,3)
 for(const f of [0,1,2,3])assert.deepEqual(sample.setup(f,central(f)+12).sides,[1,2,4,8],'DLC chapter unchanged')
})

test('new replay normalizes an older route while explicitly resuming a saved battle keeps its opponent',()=>{
 const replay=new Function(part('routes','const atlasRoads','let legacyAtlas=')+`
 let faction,level,enemy,route,sideMission,session
 const game={querySelector:()=>({removeAttribute(){}})},score={style:{}},colors=[],tones=Array(8).fill(''),factions=Array(8).fill(''),places=Array.from({length:8},()=>['',''])
 const sideNames=['','','',''],sideRealms=[0,1,3,3],frontierOrders=Array.from({length:16},()=>[''])
 const needsShores=()=>false,secondChapter=()=>true,showWorld=()=>{},rivalryAt=()=>null,missionLabel=()=>'',screenOf=()=>{},init=()=>{},tr=x=>x
 `+part('campaign','function battle(j','function finish')+`
 return (f,n,mode,resume,optional=-1)=>{
  faction=f;session=mode;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))]
  route[n+1]=localRivals(n,f)[0]
  const original=route.slice()
  battle(n,optional,resume)
  return {enemy,route,original}
 }
 `)()
 for(const f of [0,1,2]){
  const n=central(f)
  const v=replay(f,n,'Story',false),prior=replay(f,n,'Story',true)
  assert.equal(v.enemy,3);assert.equal(v.route[n+1],3)
  assert.deepEqual(v.route.filter((_,i)=>i!==n+1),v.original.filter((_,i)=>i!==n+1))
  assert.equal(prior.enemy,geographicEnemy(n,f));assert.deepEqual(prior.route,prior.original)
  assert.deepEqual(replay(f,n,'Custom Battle',false).route,prior.original)
  assert.deepEqual(replay(f,n,'Story',false,2).route,prior.original)
 }
})
