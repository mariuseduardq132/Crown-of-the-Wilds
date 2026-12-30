function councilAI(){
 ai=time+12/mod()
 const bases=nodes.filter(n=>n.o==2&&n.command)
 const rivals=owned()
 if(!bases.length){developRealm(enemy);commander();return}
 const contacts=strategyContacts(2)
 for(let base of bases){
 if(!operational(base)||team.length>=285)continue
 developRealm(base.realm,base,'wallet')
 const target=nodes.filter(n=>!n.o&&!n.ruin).concat(rivals).sort((a,b)=>
 dist(a,base)/10+a.n+enemyPriority(base.realm,a,contacts)-dist(b,base)/10-b.n-enemyPriority(base.realm,b,contacts))[0]
 if(!target)continue
 if(readyCompanies(base).length<2)raiseReserve(base,base.realm,0,base,'wallet')
 const company=readyCompanies(base)[0]
 if(time>=(base.raidAt??state.nextRaid)&&company){
 for(const u of company)u.stance=[1,3,2,2,1,3,2,0][base.realm]
 marchUnits(company,target);base.raidAt=time+Math.max(28,48/mod())
 }
 }
}
function doctrine(act){
 if(state.tech<1)return
 if(state.branch==null){
 act('Wardens · stronger fort volleys',[57],()=>state.branch=1)
 act('Mystics · mana recovery',[45,8],()=>state.branch=2)
 }else if(!state.mastery){
 act(state.branch==1?'Ramparts · 30 extra defense capacity':'Astral well · spells recharge 6s faster',[130,8],()=>{
 state.mastery=true
 if(state.branch==1)owned().forEach(a=>a.cap+=30)
 },state.tech>=3)
 }
}
