function councilAI(){
 ai=time+12/mod()
 const bases=nodes.filter(n=>n.o==2&&n.command)
 const rivals=owned()
 const truce=a=>a.treaty>time
 if(!bases.length){commander();return}
 let rally=bases.length>1&&rivals.length>=bases.length
 if(rally&&!state.rally)alertGame('The enemy courts have formed a war council.')
 state.rally=rally
 const shared=rivals.sort((a,b)=>a.n-b.n)[0]
 for(let base of bases){
 if(!operational(base)||truce(base)||team.length>=285)continue
 base.wallet=(base.wallet??150)+(base.n/2+12)*mod()
 const patrols=team.filter(v=>v.banner==base.realm&&v.o==2)
 const danger=patrols.some(v=>v.hp<v.max*.35)
 const defense=bases.find(n=>n.n<12&&n!=base&&!truce(n))
 const target=nodes.find(n=>n.o==0)||(rally?shared:rivals.slice().sort((a,b)=>dist(a,base)-dist(b,base))[0])
 if(!target)continue
 if(readyCompanies(base).length<2)raiseReserve(base,base.realm,0,base,'wallet')
 if(base.wallet>=42&&base.tier<4&&(danger||base.n>26)){
 base.wallet-=42;base.tier++;base.cap+=10;base.n+=10;base.build=base.tier%3;base.rebuilt=time+2
 }
 const company=readyCompanies(base)[0]
 if(time>=state.nextRaid&&company){marchUnits(company,defense||target);state.nextRaid=time+28}
 }
}
function extraEnvoys(act){
 if(session!='Custom Battle')return
 for(let a of nodes.filter(v=>v.command&&v.o==2)){
 act('Buy 45s of neutrality · '+factions[a.realm],[24,0,10],()=>{
 a.treaty=time+45;state.rep--;a.wallet=(a.wallet||0)+24
 },state.rep>=1&&!(a.treaty>time))
 }
}
function doctrine(act){
 if(state.tech<1)return
 if(state.branch==null){
 act('Wardens · stronger fort volleys',[35,14,0,0,8],()=>state.branch=1)
 act('Mystics · mana recovery',[35,10,0,0,0,8],()=>state.branch=2)
 }else if(!state.mastery){
 act(state.branch==1?'Ramparts · 30 extra defense capacity':'Astral well · spells recharge 6s faster',[90,20,0,0,20,8],()=>{
 state.mastery=true
 if(state.branch==1)owned().forEach(a=>a.cap+=30)
 },state.tech>=3)
 }
}
