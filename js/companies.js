// Purchases are atomic. Survivors stay with their squad after a sortie.
function raiseCompany(a,nation,role,realm=true,budget=state,key='foe'){
 const owner=session==='Custom Battle'?nation:null
 if(a.o!==2||squadCount(2,owner)>=squadLimit(2,owner))return []
 const n=realm?realmCaps[role]:squadCaps[role]
 const price=priceAt(role,realm,a)
 if(!n||availableSpace(2)<n||!(budget[key]>=price))return []
 const group=Array.from({length:n},()=>realm?enlist(a,nation,role):spawn(a,role))
 organise(group)
 for(const u of group){
 u.banner=nation;u.assigned=true
 if(!realm&&role<7)trainSpecialist(u,nation)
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
 return [...groups.values()].filter(g=>g.length===(g[0].initialSize||squadSize(g[0])))
}
function raiseReserve(a,nation,ranged,budget=state,key='foe'){
 const role=a.tower?5:!a.castle?0:!a.musters?0:ranged>=3?2:a.musters%3
 const troops=raiseCompany(a,nation,role,!a.tower,budget,key)
 if(troops.length)a.musters=(a.musters||0)+1
 return troops
}

// Custom kingdoms pay from their own keep. A campaign has one defending treasury.
function rivalIncome(dt){
 const courts=session==='Custom Battle'?nodes.filter(a=>a.o===2&&a.command):null
 for(const a of nodes){
 if(a.o!==2||!operational(a))continue
 const court=courts?.find(b=>b.realm===architecture(a))
 const budget=court||state,key=court?'wallet':'foe'
 budget[key]=(budget[key]??150)+yieldAt(a,0)*dt
 budget.foeMana=(budget.foeMana??25)+yieldAt(a,1)*dt
 }
}
function developRealm(nation=null,budget=state,key='foe'){
 const sites=nodes.filter(a=>a.o===2&&operational(a)&&(nation==null||architecture(a)===nation))
 const free=sites.filter(emptySlot)
 const room=squadLimit(2,nation)-squadCount(2,nation)
 const hasBuilding=id=>sites.some(a=>built(a,id))
 const fort=sites.find(a=>a.castle&&a.tier<2)
 let site=free.find(a=>!a.tower&&!a.castle)||free[0],id
 if(room<=1&&site)id=5
 else if(site&&!hasBuilding(0)&&free.reduce((n,a)=>n+a.plots.filter(v=>v<0).length,0)>1)id=0
 else if(fort&&hasBuilding(5)){id=4;site=fort}
 else if(site&&hasBuilding(5)&&!hasBuilding(1)&&free.some(a=>a.castle)){id=1;site=free.find(a=>a.castle)}
 else if(site&&hasBuilding(5)&&!hasBuilding(2))id=2
 else if(site&&hasBuilding(5)&&!hasBuilding(3)){id=3;site=free.find(a=>a.tower)||site}
 else return
 const [coins,mana=0]=plotCosts[id]
 // Keep the first levy affordable before investing in industry.
 if(!(budget[key]>=coins+(id!==5&&squadCount(2,nation)===0?priceAt(0,true,site):0))||(budget.foeMana??25)<mana)return
 budget[key]-=coins;budget.foeMana=(budget.foeMana??25)-mana
 placeBuilding(site,id,emptySlot(site))
}
