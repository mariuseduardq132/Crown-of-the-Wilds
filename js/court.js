const decrees=[
 [2,'Royal treasury','Earn 60 extra coins at the first successful capture of each mission.'],
 [3,'Master masons','Rebuild captured sites 30% faster.'],
 [3,'Trade routes','Collect 15% more coins from your settlements.'],
 [4,'Tempered armor','New recruits and realm troops gain 12% health.'],
 [4,'Siege engines','Break walls in 4.5s instead of 6s at full pressure.'],
 [5,'Blades of the crown','All allied troops deal 12% more damage.']
]
const decree=i=>session==='Story'&&(expansion.testing()||medals[faction].edicts.includes(i))
const courtCost=m=>(m.edicts||[]).reduce((n,i)=>n+decrees[i][0],0)
const validCourt=m=>m.edicts===undefined||Array.isArray(m.edicts)&&new Set(m.edicts).size===m.edicts.length&&m.edicts.every(i=>Number.isInteger(i)&&i>=0&&i<decrees.length)
function openCourt(){
 const f=faction,m=medals[f],cash=balance(f)
 courtTitle.textContent=factions[f]
 courtGold.textContent=cash+' ★ available'
 courtLedger.textContent=m.scores.reduce((a,b)=>a+b,0)+' / 72 stars earned    ·    '+courtCost(m)+' / 21 spent on decrees'
 courtCards.replaceChildren()
 decrees.forEach(([cost,title,detail],i)=>{
 const owned=expansion.testing()||m.edicts.includes(i)
 const b=button(courtCards,'',()=>{
 if(f!==faction||m.edicts.includes(i)||balance(f)<cost)return
 m.edicts.push(i);remember(f);showWorld(chapter);openCourt()
 },!owned&&cost<=cash)
 b.innerHTML='<i style="background-position:'+i%3*50+'% '+(i<3?0:100)+'%"></i><b>'+title+'</b><small>'+detail+'</small><span>'+(owned?'✓ Enacted':cost+' ★')+'</span>'
 b.classList.toggle('enacted',owned)
 })
 if(!court.open)court.showModal()
}
