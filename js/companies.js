// Purchases are atomic. Survivors stay with their squad after a sortie.
function raiseCompany(a,nation,role,realm=true,budget=state,key='foe'){
 const n=realm?realmCaps[role]:squadCaps[role]
 const price=priceAt(role,realm,a)*n
 if(!n||availableSpace(2)<n||!(budget[key]>=price))return []
 const group=Array.from({length:n},()=>realm?enlist(a,nation,role):spawn(a,role))
 organise(group)
 for(const u of group){
 u.banner=nation;u.assigned=true
 if(a.o===2&&nodes.includes(a))enter(u,a)
 }
 budget[key]-=price
 return group
}
function readyCompanies(a){
 const groups=new Map()
 for(const u of defenders(a)){
 if(u.boss||u.o!==2)continue
 if(!groups.has(u.squad))groups.set(u.squad,[])
 groups.get(u.squad).push(u)
 }
 return [...groups.values()].filter(g=>g.length===squadSize(g[0]))
}
function raiseReserve(a,nation,ranged,budget=state,key='foe'){
 const role=a.tower?5:!a.castle?0:!a.musters?0:ranged>=3?2:a.musters%3
 const troops=raiseCompany(a,nation,role,!a.tower,budget,key)
 if(troops.length)a.musters=(a.musters||0)+1
 return troops
}
