// Purchases are atomic. Survivors stay with their squad after a sortie.
function raiseCompany(a,nation,role,realm=true,budget=state,key='foe'){
 if(!realm&&(role===0||role===2))return []
 const owner=session==='Custom Battle'?nation:null
 if(realm&&role>=2&&!allows(a,role,true,nation))return []
 if(a.o<2||squadCount(a.o,owner)>=squadLimit(a.o,owner))return []
 const n=realm?realmCompanySize(nation,role):squadCaps[role]
 const price=priceAt(role,realm,a)
 if(!n||availableSpace(a.o)<n||!(budget[key]>=price))return []
 const group=Array.from({length:n},()=>realm?enlist(a,nation,role):spawn(a,role))
 organise(group)
 for(const u of group){
 u.banner=nation;u.assigned=true
 if(!realm&&role<7)trainSpecialist(u,nation)
 equipRecruit(u,a)
 if(a.o>1&&nodes.includes(a))enter(u,a)
 }
 budget[key]-=price
 if(typeof troopCue==='function')troopCue('spawn',group[0])
 return group
}
function readyCompanies(a){
 const groups=new Map()
 for(const u of defenders(a)){
 if(u.boss||u.o!==a.o)continue
 if(!groups.has(u.squad))groups.set(u.squad,[])
 groups.get(u.squad).push(u)
 }
 return [...groups.values()].filter(g=>g.length===(g[0].initialSize||squadSize(g[0])))
}
function raiseReserve(a,nation,ranged,budget=state,key='foe'){
 if(time>=65&&a.musters>=2&&a.tier<3&&budget[key]>=tierCost(a)+180)buyTier(a,budget,key)
 const role=a.tier===3&&a.musters%3===0?3:a.tier>=2&&(ranged>=3||a.musters%2===0)?2:a.tower?5:!a.castle?0:(a.musters||0)%2
 const troops=raiseCompany(a,nation,role,role!==5,budget,key)
 if(troops.length)a.musters=(a.musters||0)+1
 return troops
}

// Custom kingdoms pay from their own keep. Frontier courts have independent treasuries.
function rivalIncome(dt){
 const courts=session==='Custom Battle'?nodes.filter(a=>a.o===2&&a.command):null
 for(const a of nodes){
 if(a.o<2||!operational(a))continue
 const court=courts?.find(b=>b.realm===architecture(a))
 const budget=court||state.realms?.[a.o]||state,key=court?'wallet':'foe'
 budget[key]=(budget[key]??150)+yieldAt(a,0)*dt
 budget.foeMana=(budget.foeMana??25)+yieldAt(a,1)*dt
 }
}
function developRealm(nation=null,budget=state,key='foe',side=2){
 const sites=nodes.filter(a=>a.o===side&&operational(a)&&(nation==null||architecture(a)===nation))
 const free=sites.filter(emptySlot)
 const room=squadLimit(side,nation)-squadCount(side,nation)
 const hasBuilding=id=>sites.some(a=>built(a,id))
 let site=free.find(a=>!a.tower&&!a.castle)||free[0],id
 if(room<=1&&site)id=5
 else if(site&&!hasBuilding(0)&&free.reduce((n,a)=>n+a.plots.filter(v=>v<0).length,0)>1)id=0
 else if(site&&hasBuilding(5)&&!hasBuilding(3)){id=3;site=free.find(a=>a.tower)||site}
 else return
 const [coins,mana=0]=plotCosts[id]
 // Keep the first levy affordable before investing in industry.
 if(!(budget[key]>=coins+(id!==5&&squadCount(side,nation)===0?priceAt(0,true,site):0))||(budget.foeMana??25)<mana)return
 budget[key]-=coins;budget.foeMana=(budget.foeMana??25)-mana
 placeBuilding(site,id,emptySlot(site))
}
