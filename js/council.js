const modes=['Skirmish','Sandbox','Survival','Endless','Custom Battle']
let tabNow='City',draft={mode:0,house:0,hero:0,rival:1,map:0,layout:0,amount:1,count:0}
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
function openingHint(){
 if(session!=='Story'||sideMission!==-1||level<0||level>=6)return ''
 return [
  'Select a squad, then choose a settlement to attack.',
  'Check the site counter for settlements still to capture.',
  'Select an allied settlement to recruit reinforcements.',
  'Compare the coin cost with your reserves before recruiting.',
  'Check the map for unguarded settlements before advancing.',
  'Secure your last settlements before pursuing the bonus.'
 ][level]
}
function showBook(tab='City'){
 tabNow=tab
 if(!book.open)book.showModal()
 pages.replaceChildren();choices.replaceChildren();notes.textContent=logline.textContent=''
 const active=!game.hidden
 const tabsHere=active?(tab==='Saves'?['Saves']:['City','Army','Orders']):['Battle','Saves']
 for(let v of tabsHere)button(pages,v,()=>showBook(v)).classList.toggle('active',v==tab)
 heading.textContent=tab=='Battle'?'War Table':tab
 choices.style.display=tab=='Battle'?'block':'flex'
 function act(label,cost,fn,ok=true){
 const price=cost.map((v,i)=>v?v+' '+icons[i]:'').filter(Boolean).join(', ')
 return button(choices,label+(price?' · '+price:''),()=>{
 if(!pay(cost))return
 charge(cost);fn();run=true;dirty=true;ui();showBook(tab);logline.textContent=label+' completed.'
 },ok&&pay(cost)&&!end)
 }
 if(tab=='Battle'){
 notes.textContent=['Defeat the opposing realm.','Build and recruit without resource limits or AI orders.','Survive eight waves.','Endure increasingly powerful raids.','Fight up to three enemy kingdoms.'][draft.mode]
 pick('Mode',modes,'mode');pick('Your kingdom',factions,'hero');pick('Faction',houses,'house');notes.textContent+=' '+houseLore[draft.house];pick('Enemy leader',factions,'rival')
 pick('Region',regions,'map');pick('Layout',stories.map(s=>s[0]),'layout')
 pick('Resources',['Lean','Standard','Abundant'],'amount')
 if(draft.mode==4)pick('Opponents',['One','Two','Three'],'count')
 const d=document.createElement('select')
 for(let opt of difficulty.options)d.add(new Option(opt.value,opt.value))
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
 if(tab=='Orders'){
 const story=session=='Story'&&faction>=2&&faction<=3&&level>=2&&level<=9?frontierOrders[(faction-2)*8+level-2]:missions[state.variant]||stories[level]
 const hint=openingHint()
 notes.textContent='Capture every settlement. '+(hint?hint+' · Optional bonus · ':'')+(session==='Story'?contract().text+' · '+(state.orderWon?'Fulfilled':contract().atVictory?'Checked at victory':'+10 morale and +4 XP')+' · '+battleStarDetails(end,victory):'')+' · '+seasonEffects[seasonIndex()]
 }
 if(tab=='City'){
 if(a&&!operational(a)){notes.textContent='Wait for reconstruction to finish.';return}
 if(!a){notes.textContent='Select an allied settlement first.';return}
 notes.textContent=a.place+' · '+siteName(a)+' · Level '+a.tier+'/3 · Storage '+capacity()+' per resource. '+a.extra.map(i=>sitesList[i]).join(', ')+'. Use Build to develop the plots.'
 act('Improve settlement',[tierCost(a)],()=>improveSite(a),a.tier<3)
 const details=['20% cheaper recruits','magic damage','physical damage','coin production','+300 capacity','fires on enemies, +1 mana/s','faster garrison healing','+0.8 mana/s before bonuses','instant travel between portals']
 sitesList.forEach((v,i)=>act(v+' · '+details[i],[150,i==7||i==8?8:0],()=>(a.rebuilt=time+2,a.extra.push(i),cue(2)),!a.extra.includes(i)))
 }
 if(tab=='Army'){
 notes.textContent=policies[faction]+' · '+seasonEffects[seasonIndex()]+' · Morale '+Math.floor(state.morale)+'%. Morale recovers over time. '+(u?(troopTitle(u))+' · '+elements[u.i]+' · '+className(u)+' · Lv '+(1+(u.veterancy||0))+' · XP '+(u.drill||0)+' · '+counters[classOf(u)]:'Select a squad on the field.')
 if(skillEligible(u)){
  const b=act(powers[u.i],[],activeSkill,stock[1]>=8&&!(u.cool>time))
  const skill=renderAbility(b,'skill'+u.i,powers[u.i],skillTips[u.i],8,skillLeft(u),b.disabled)
  notes.textContent+=' · '+skill.label+': '+skill.description
 }
 const shield=act('Regroup and shield',[0,14],()=>team.filter(v=>v.o==1&&dist(v,u)<=45).forEach(v=>{v.protect=time+8;v.regen=time+5}),!!u)
 const support=renderAbility(shield,'shield','Regroup and shield','Protect and regenerate nearby allies',14,0,shield.disabled)
 if(u)notes.textContent+=' · '+support.label+': '+support.description
 if(u)nodes.forEach((v,i)=>{if(v.o==1&&v.extra.includes(8))act('Portal '+(i+1),[0,6],()=>{for(const member of expandSquads([u]))enter(member,v)},owned().some(b=>b!=v&&b.extra.includes(8)&&dist(u,b)<46))})
 }
}
for(let el of [difficulty,fog]){
 const key='wilds.'+(el===fog?'hideTroops':el.id)
 try{let v=localStorage.getItem(key);if(v!=null){if(el==fog)el.checked=v=='true';else el.value=v}}catch{}
 el.onchange=()=>{lastSight=-1;try{localStorage.setItem(key,el==fog?el.checked:el.value)}catch{}}
}
