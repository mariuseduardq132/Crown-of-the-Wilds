const read=n=>require('fs').readFileSync('js/'+n+'.js','utf8')
function part(n,start,end){let t=read(n);return t.slice(t.indexOf(start),end?t.indexOf(end):undefined)}
eval(`
let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','function expedition','function battle')+`
let team,time,run,badges,arrived=0,tries=0,marchRate=.58;let outside=0,samples=0,reroutes=0;let bad=0,spans=0,under=0,missing=0,count=0,stuck=0
for(faction=0;faction<8;faction++){
`+part('campaign',' const homeBase=faction<4?0:4',' const done=progress')+`
for(level=0;level<24;level++){
enemy=route[level+1];plan()
const state={nextRaid:60},factions=Array(8).fill(''),tones=factions.map((_,n)=>n),colors=[]
`+part('systems','function frontierCourts')+`
frontierCourts()
const sides=new Set(nodes.map(a=>a.o)), {point:[x,y],realms}=landmark(level,faction)
const duel=wildsMonsterDuel(level,faction),central=realms.length===4&&!duel,border=realms.length===2&&!realms.includes(faction)
const combatRealms=duel?[faction,3]:realms
if(realms.length===1&&nodes.filter(a=>a.o===(realms[0]===faction?1:2)).length<=nodes.length/2)throw Error("Minority at home")
if(combatRealms.some(id=>![faction,enemy,...Object.values(state.realms||{}).map(r=>r.nation)].includes(id)))throw Error("Wrong neighbours")
if(central&&nodes.some(a=>!realms.includes(a.realm)))throw Error("Cross-continent nation "+[faction,level])
if(duel&&(enemy!==3||state.realms||nodes.some(a=>a.realm!==(a.o===1?faction:3))))throw Error("Central duel nation "+[faction,level])
if(sides.size!==(central?4:border?3:2))throw Error('Sides '+[faction,level,sides.size])
if(state.realms&&new Set([faction,...Object.values(state.realms).map(b=>b.nation)]).size!==sides.size)throw Error('Duplicate nation')
if(nodes.filter(a=>a.castle).length>(sides.size===3?3:2))throw Error('castle cap')
for(const a of nodes){
 const connected=lanes.filter(l=>l[0]===a||l.at(-1)===a)
 const entries=new Set(connected.map(l=>l[0]===a?l[l.start]:l[l.end]))
 if(entries.size!==1||dist(a,[...entries][0])<10)throw Error('driveway '+[level,faction,nodes.indexOf(a)])
}
if(smallFront()){
 if(!border||nodes.length!==5||[1,2,4].some((id,i)=>nodes.filter(a=>a.o===id).length!==(i?2:1)))throw Error('Distribution')
 if(!links.some(([i,j])=>nodes[i].o>1&&nodes[j].o>1&&nodes[i].o!==nodes[j].o))throw Error('Missing rival road')
}
if(nodes[campaignBases()[0]].o!==1||!nodes.some(a=>a.o===2&&a.castle)&&level%2===1)throw Error('Invalid capital '+[faction,level])
count++
}}
console.log(count,'campaign layouts')
`)
