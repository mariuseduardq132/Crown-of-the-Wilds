const modes=['Skirmish','Sandbox','Survival','Endless','Custom Battle']
let tabNow='Journal',draft={mode:0,house:0,hero:0,rival:1,map:0,layout:0,amount:1,count:0}
function button(root,txt,fn,enabled=true){
 const b=document.createElement('button');b.textContent=txt;b.disabled=!enabled;b.onclick=fn;root.append(b);return b
}
function pick(label,items,key){
 const row=document.createElement('label'),select=document.createElement('select')
 row.textContent=label
 items.forEach(text=>select.add(new Option(text)))
 select.selectedIndex=draft[key];select.onchange=()=>{draft[key]=select.selectedIndex;showBook('Battle')}
 row.append(select);choices.append(row)
}
function showBook(tab='Journal'){
 tabNow=tab
 if(!book.open)book.showModal()
 pages.replaceChildren();choices.replaceChildren();notes.textContent=logline.textContent=''
 const active=!game.hidden
 const tabsHere=active?['Journal','City','Research','Forge','Envoys','Army','Saves']:['Battle','Saves']
 for(let v of tabsHere)button(pages,v,()=>showBook(v)).classList.toggle('active',v==tab)
 heading.textContent=tab=='Battle'?'War Table':tab
 choices.style.display=tab=='Battle'?'block':'flex'
 function act(label,cost,fn,ok=true){
 const price=cost.map((v,i)=>v?v+' '+icons[i]:'').filter(Boolean).join(', ')
 button(choices,label+(price?' · '+price:''),()=>{
 if(!pay(cost))return
 charge(cost);fn();run=true;dirty=true;ui();showBook(tab);logline.textContent=label+' completed.'
 },ok&&pay(cost)&&!end)
 }
 if(tab=='Battle'){
 notes.textContent=['Defeat the opposing realm.','Build and recruit without resource limits or AI orders.','Survive eight waves.','Endure increasingly powerful raids.','Fight a coalition of up to three enemy kingdoms.'][draft.mode]
 pick('Mode',modes,'mode');pick('Your kingdom',factions,'hero');pick('Faction',houses,'house');notes.textContent+=' '+houseLore[draft.house];pick('Enemy leader',factions,'rival')
 pick('Region',regions,'map');pick('Layout',stories.map(s=>s[0]),'layout')
 pick('Resources',['Lean','Standard','Abundant'],'amount')
 if(draft.mode==4)pick('Opponents',['One','Two','Three'],'count')
 const d=document.createElement('select')
 for(let opt of difficulty.options)d.add(new Option(opt.text))
 d.selectedIndex=difficulty.selectedIndex;d.onchange=()=>{difficulty.selectedIndex=d.selectedIndex;difficulty.onchange()}
 choices.append('Difficulty ',d,document.createElement('br'))
 button(choices,'Begin battle',()=>{
 session=modes[draft.mode];faction=draft.hero;custom={rich:[.6,1,3][draft.amount],count:draft.count+1,land:draft.map,house:draft.house}
 route=Array(15).fill(draft.rival);book.close();battle(draft.layout);if(!started)playMusic()
 },draft.hero!=draft.rival)
 if(draft.hero==draft.rival)logline.textContent='Choose two different kingdoms.'
 return
 }
 if(tab=='Saves'){saveTab(active);return}
 const a=nodes[sel],u=selected
 if(tab=='Journal'){
 const story=session=='Story'&&faction>=2&&faction<=3&&level>=2&&level<=9?frontierOrders[(faction-2)*8+level-2]:missions[state.variant]||stories[level]
 notes.textContent=regions[scene]+' · '+story[0]+' — “'+story[1]+'” '+objective.textContent+'. Bonus stars for victory before 3 minutes and losing fewer than four soldiers. The secondary contract extends the time limit to 4 minutes. '+contract().text+'.'+' Best: '+(medals[faction].scores[level])+'/3. Scouted: '+visited.filter(Boolean).length+'/'+nodes.length+'. '+(level%2&&session=='Story'?'Guardian: '+wardens[enemy]+'. Defeat it to win.':'')
 if(!state.choice)for(let [n,label] of ['Escort the refugees','Seize the supplies'].entries())act(label,[],()=>{
 state.choice=n+1;state.rep+=n?-1:2;stock[n?0:2]+=n?45:24
 })
 else notes.textContent+=state.choice==1?' The refugees share your roads.':' Merchants remember the seizure.'
 }
 if(tab=='City'){
 if(a&&!operational(a)){notes.textContent='Wait for reconstruction to finish.';return}
 if(!a){notes.textContent='Select an allied settlement first.';return}
 notes.textContent=a.place+' · '+siteName(a)+' · Level '+a.tier+'/5 · Storage '+capacity()+' per resource. '+a.extra.map(i=>sitesList[i]).join(', ')+'. The Build panel manages the main plot.'
 act('Improve settlement',[30*a.tier,15,0,0,12*a.tier],()=>{a.rebuilt=time+2;a.tier++;a.cap+=24;a.n+=24},a.tier<5)
 const details=['20% cheaper recruits','magic damage','physical damage','stone production','+300 capacity','fires on enemies','faster garrison healing','+0.8 mana/s before bonuses','instant travel between portals']
 sitesList.forEach((v,i)=>act(v+' · '+details[i],[32,14,0,0,9,i==7||i==8?8:0],()=>(a.rebuilt=time+2,a.extra.push(i),cue(2)),!a.extra.includes(i)))
 }
 if(tab=='Research'){
 notes.textContent=(houseTech[blood()]||styles[faction])+' · '+state.tech+'/5 · Each step adds 4.5% damage. Level 3 grants a wider scouting radius. Research requires an academy after level 2.'
 act('Research '+(houseTech[blood()]||styles[faction]),[30+20*state.tech,0,0,12,0,5],()=>state.tech++,state.tech<5&&(state.tech<2||has(1)))
 }
 if(tab=='Research')doctrine(act)
 
 if(tab=='Forge'){
 notes.textContent='Craft and upgrade a realm set. Each level improves physical damage, armor, critical chance or magic damage. Complete all four for +12% damage. A forge is required.'
 ;['Blade','Armor','Ring','Relic'].forEach((v,i)=>{const k=state.gear[i];act(v+' · '+(rarities[k-1]||'Uncrafted'),[20+15*k,0,0,0,6,3+k],()=>state.gear[i]++,k<7&&has(2))})
 }
 if(tab=='Envoys'){
 notes.textContent='Reputation '+state.rep+' · Trade yields gold and crystals. A truce suspends attacks for 30 seconds. An allied patrol joins your army. '+(state.trade?'Trade active.':'')
 act('Offer grain',[0,0,22],()=>{state.rep++;stock[1]+=16})
 act('Trade compact',[42],()=>state.trade=true,!state.trade&&state.rep>=1)
 act('Negotiate truce',[48,0,12],()=>{state.pact=true;state.peace=time+30;state.rep--},!waveMode()&&state.rep>=1&&state.peace<=time)
 act('Ally with border lords',[55,20],()=>{state.allies=true;deploy([7,5,2].map(i=>spawn(owned()[0],i)),owned()[0])},state.rep>=2&&!state.allies&&availableSpace(1)>=3&&owned().length>0)
 }
 if(tab=='Envoys')extraEnvoys(act)
 if(tab=='Army'){
 notes.textContent='Morale '+Math.floor(state.morale)+'%. Upkeep 0.028 food per soldier per second. '+(u?(u.title||roster[u.i])+' · '+elements[u.i]+' · '+(u.commander?'Commander':'Squad'):'Select a squad on the field.')
 if(u&&u.i<7&&!u.guard)act(powers[u.i]+' · 8 mana',[],activeSkill,stock[3]>=8&&!(u.cool>time))
 act('Promote commander',[60,0,0,0,0,12],()=>u.commander=true,u&&!u.commander&&!u.guard&&u.i<7)
 act('Regroup and shield',[0,0,0,14],()=>team.filter(v=>v.o==1&&dist(v,u)<=45).forEach(v=>{v.protect=time+8;v.regen=time+5}),!!u)
 if(u)nodes.forEach((v,i)=>{if(v.o==1&&v.extra.includes(8))act('Portal '+(i+1),[0,0,0,6],()=>{enter(u,v)},owned().some(b=>b!=v&&b.extra.includes(8)&&dist(u,b)<46))})
 }
}
for(let el of [difficulty,fog]){
 const key='wilds.'+(el===fog?'hideTroops':el.id)
 try{let v=localStorage.getItem(key);if(v!=null){if(el==fog)el.checked=v=='true';else el.value=v}}catch{}
 el.onchange=()=>{lastSight=-1;try{localStorage.setItem(key,el==fog?el.checked:el.value)}catch{}}
}
