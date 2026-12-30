const icons=['Coins','Mana'], symbols=['●','✦']
const costText=v=>v.map((n,i)=>n?symbols[i]+n:'').filter(Boolean).join(' ')
const buildings={0:'Mine',3:'Sanctum',5:'House'}
// Preview the stable badge identity of a new recruit, without spawning or
// adding a combatant. The shared field badgeRole picks the exact symbol.
function recruitBadgeUnit(nation,role,tier,native=false,house=0){
 if(!native)return {o:1,i:role,nation,guard:false,skin:74+nation*7+role,trainingTier:tier,title:recruitsByRealm[nation][role],initialSize:squadCaps[role]}
 const unit={o:1,guard:true,role,trainingTier:tier,initialSize:realmCompanySize(nation,role)}
 if(role===3)return {...unit,i:6,engine:true,nation,skin:140+nation,title:siegeNames[nation]+' Catapult'}
 if(role===supportRole)return {...unit,i:supportUnits[nation],nation,skin:supportSkin(nation),title:realmTroopTitle(nation,role,tier),frostTroll:nation===1}
 if(house)return {...unit,i:realmTypes[nation][role],skin:12+house,title:houseUnits[house][role]}
 return {...unit,i:realmTypes[nation][role],nation,skin:nationalSkin(nation,role),title:units[nation][role]}
}
function panel(){
 dirty=false;shop.replaceChildren();shop.classList.toggle('recruiting',mode==='Recruit')
 function card(label,sub,action,unit){
 let b=document.createElement('button')
 if(unit){
  const icon=document.createElement('canvas');icon.width=icon.height=100;icon.className='recruitSeal';icon.setAttribute('aria-hidden','true')
  icon.getContext('2d').drawImage(troopSeal(unit,unit.nation??unit.banner??faction),0,0,100,100)
  b.append(icon)
 }
 let name=document.createElement('div'),detail=document.createElement('small')
 name.textContent=tr(label);detail.textContent=sub;b.append(name,detail);b.onclick=action;shop.append(b);return b
 }
 const site=nodes[sel]
 if(!site||site.o!==1)return
 function heading(label){const h=document.createElement('h4');h.className='recruitHeading';h.textContent=tr(label);shop.append(h)}
 if(mode==='Recruit'){
 heading('National troops')
 const house=blood()
 for(const i of site.tower&&wildsSupportAvailable(faction,house)?[0,1,2,4,3]:[0,1,2,3]){
 if(i<2&&!allows(site,i,true))continue
 const engine=i===3,support=i===supportRole,need=realmRecruitTier(i),locked=site.tier<need
 const v=realmTroopTitle(faction,i,Math.max(site.tier,need),house)
 const n=realmCompanySize(faction,i),price=priceAt(i,true)
 const b=card(v,locked?'Unlock · Lv '+need:'● '+price+' · ×'+n,()=>levy(i),recruitBadgeUnit(faction,i,Math.max(site.tier,need),true,house))
 b.dataset.kind='native';b.dataset.role=String(i)
 const [hp,atk,range]=engine?siegeStats[faction]:support?supportProfiles[faction]:profiles[faction][i]
 const boost=recruitBoost(Math.max(site.tier,need))
 b.title=v+' × '+n+' · HP '+Math.round(Math.ceil(hp*(decree(3)?1.12:1))*boost)+' · Attack '+(atk*boost).toFixed(1)+' · Range '+range+' · '+(engine?'Siege · Strong against walls':counters[nativeRoles[faction][i]])
 b.classList.toggle('locked',locked)
 b.can=()=>allows(site,i,true)&&site.o===1&&stock[0]>=price&&availableSpace(1)>=n&&squadCount()<squadLimit()
 }
 heading('Guild specialists')
 roster.forEach((v,i)=>{
 if(site&&!allows(site,i))return
 const n=squadCaps[i],price=priceAt(i),ok=unlockedAt(site,i)
 const b=card(recruitsByRealm[faction][i],ok?'':'Unlock · '+starPrices[i]+' ★',()=>recruit(i),recruitBadgeUnit(faction,i,site.tier))
 b.dataset.kind='guild';b.dataset.role=String(i)
 if(ok){showCost(b.lastChild,[price]);b.lastChild.append(document.createTextNode(' · ×'+n))}else b.classList.add('locked')
 b.title=(ok?recruitsByRealm[faction][i]:'Campaign map → Unlock recruits')+' × '+n+' · '+price+' coins · HP '+Math.round(Math.ceil(Math.round(stats(i).hp*traits[faction][0])*(decree(3)?1.12:1))*recruitBoost(site.tier))+' · Damage '+(stats(i).atk*traits[faction][1]*recruitBoost(site.tier)).toFixed(1)+' · Range '+stats(i).range
 b.title+=' · '+powers[i]+' · '+counters[classOf({i})]
 b.can=()=>ok&&site?.o===1&&operational(site)&&stock[0]>=price&&availableSpace(1)>=n&&squadCount()<squadLimit()
 })
 }
 if(mode==='Build'&&site){
 const a=site,slot=selectedSlot(a)
 for(const i of [5,0,3]){
 const cost=plotCosts[i]
 const b=card(buildings[i],({0:'+2 coins/s',3:'+2 mana/s',5:'+1 squad'})[i]+' · '+costText(cost),()=>{
 if(!b.can())return
 cue(2);charge(cost)
 placeBuilding(a,i,slot)
 chosenLot=null;closeMarket()
 run=true;dirty=true;ui()
 })
 const icon=document.createElement('canvas');icon.width=icon.height=96
 plotArt(icon.getContext('2d'),a,i,0,0,96)
 b.prepend(icon)
 b.can=()=>a.o===1&&operational(a)&&pay(cost)&&!!slot&&a.plots[slot.slot]<0
 }
 }
}
function updateBattleClock(){
 const story=session==='Story',starInteractive=story&&!end
 const clock=clockText(time),label=story?battleStarLabel(end,victory):''
 const details=story?label+' · '+starGuide(end):tr(session)
 const visible=clock+(story?' · '+label:'')
 const title=tr(seasons[seasonIndex()])+' · '+details
 const accessible=tr('Elapsed')+' '+clock+(story?' · '+details:'')+(starInteractive?' · '+tr('Open star criteria'):'')
 // Avoid replacing unchanged text or accessible labels between clock ticks.
 if(clockBar.textContent!==visible)clockBar.textContent=visible
 const tab=starInteractive?0:-1,role=starInteractive?'button':'timer'
 if(clockBar.tabIndex!==tab)clockBar.tabIndex=tab
 if(clockBar.getAttribute('role')!==role)clockBar.setAttribute('role',role)
 if(clockBar.title!==title)clockBar.title=title
 if(clockBar.getAttribute('aria-label')!==accessible)clockBar.setAttribute('aria-label',accessible)
}
// Deterministic visible champion only. A royal challenger takes priority;
// otherwise keep the lowest persistent id. Hidden enemies never reveal HP.
function bossHudCandidate(list,visible,blocked=false){
 if(blocked)return null
 let active=null
 for(const u of list){
  if(u.boss!==true||u.o<=1||!(u.hp>0)||!(u.max>0)||!Number.isFinite(u.hp)||!Number.isFinite(u.max)||sheltered(u)||!visible(u))continue
  if(!active||Number(!!u.royalBoss)>Number(!!active.royalBoss)||(!!u.royalBoss===!!active.royalBoss&&u.id<active.id))active=u
 }
 return active
}
let bossHudLast=''
function updateBossHud(visible=seen){
 const box=document.getElementById('bossHealth');if(!box)return null
 const blocked=game.hidden||game.inert||document.hidden||end||options.open||book.open||!veil.hidden||document.querySelector('dialog[open]')!==null
 const u=bossHudCandidate(team,visible,blocked)
 if(!u){if(!box.hidden)box.hidden=true;bossHudLast='';return null}
 const hp=Math.max(0,Math.min(u.max,u.hp)),label=u.title||troopTitle(u),key=[u.id,label,hp,u.max].join(':')
 if(key!==bossHudLast){
  document.getElementById('bossHealthName').textContent=label
  document.getElementById('bossHealthValue').textContent=Math.ceil(hp)+' / '+Math.ceil(u.max)+' HP'
  const track=document.getElementById('bossHealthTrack');track.setAttribute('aria-label',label+' health');track.setAttribute('aria-valuemax',String(Math.ceil(u.max)));track.setAttribute('aria-valuenow',String(Math.ceil(hp)))
  document.getElementById('bossHealthFill').style.transform='scaleX('+(hp/u.max)+')';bossHudLast=key
 }
 if(box.hidden)box.hidden=false
 return u.id
}
function ui(){
 stampUI=time;goalText()
 score.textContent='Squads '+squadCount()+'/'+squadLimit()+' · Morale '+Math.floor(state.morale)+'%'
 resourceLine()
 const a=nodes[sel],u=selected
 statsLine.textContent=u?troopTitle(u)+' · HP '+Math.ceil(u.hp)+'/'+u.max+' · ATK '+u.atk.toFixed(1)+' · Range '+u.range:a?siteName(a)+' Lv.'+a.tier+' · Walls '+Math.floor(a.n)+'/'+a.cap+' · '+a.plots.filter(v=>v>=0).length+'/'+a.plots.length+' plots':'Select a site'
 hint.textContent=mode=='Build'?'Choose an empty plot. Build a House to field one more squad.':u?'Soldier selected. Tap terrain to move or a site to attack / reinforce.':a?'Recruit or select a garrison. Drag to pan.':'Select a friendly site or soldier. Capture every hostile site and claim all settlements.'
 if(marketSite&&(marketSite!==a||a.o!==1||end||casting))closeMarket()
 if(dirty)panel()
 if(marketSite)refreshMarket()
 for(let b of shop.querySelectorAll('button'))b.disabled=paused||end||!!b.can&&!b.can()
 for(let b of tabs.children)b.classList.toggle('on',b.dataset.mode==mode)
 squadUI();updateInspector(a);spellUI();if(a?.rebuilding)hint.textContent=!defenders(a).length?'Station troops here to resume repairs.':'Rebuilding '+siteName(a)+' · '+Math.floor(100*a.repair)+'%'
 updateBattleClock()
 if(mode==='Recruit'&&marketSite&&!blood()&&!selected&&!casting&&!a?.rebuilding)hint.textContent=factions[faction]+' · '+nationTraits[faction]
 if(state.challenge?.kind==='defense'&&!selected&&!marketSite)hint.textContent='Recruit and defend your castle until the timer ends. If its walls fall, you lose.'
 if(state.until>time)hint.textContent=state.alert
 hint.classList.toggle("notice",!!(casting||a?.rebuilding||state.until>time));objective.title=hint.textContent
 if(waveMode())objective.textContent='Wave '+state.wave+' · Next raid in '+Math.ceil(state.nextWave-time)+'s'
 if(session==='Tutorial'||typeof campaignGuide!=='undefined'&&campaignGuide)coach()
 if(session=='Sandbox')objective.textContent='Sandbox · Training grounds'
 if(session==='Story'&&faction<4&&level<12&&difficulty.selectedIndex>0)objective.textContent+=' · Foe +'+[0,3,6,10,14][difficulty.selectedIndex]+'%'
 if(typeof crownRelief==='function'&&crownRelief())hint.textContent+=' · Crown supply +'+crownRelief()+' gold/s'
 if(state.royal?.status===0)objective.textContent+=' · Royal champion at the last enemy site'
 updateBossHud()
}
for(let b of tabs.querySelectorAll('button'))b.onclick=()=>{
 if(b==musterBtn){closeMarket();muster();return}
 casting=false
 if(b==clearUnit){
 if(selected)selectUnits([])

 mode='Recruit'
 }else{transfer=false;mode=b.dataset.mode;shop.scrollTop=0;if(mode=='Build')selectUnits([])}
 dirty=true;ui()
}
function aim(x,y){
 view.x=Math.max(0,Math.min(640-640/view.z,x))
 view.y=Math.max(0,Math.min(332-332/view.z,y))
}
function zoomBy(f,x=320,y=166){
 closeMarket()
 const base=cameraTarget||view,z=clamp(base.z*f,1,3)
 cameraTarget={z,x:clamp(base.x+x/base.z-x/z,0,640-640/z),y:clamp(base.y+y/base.z-y/z,0,332-332/z)}
}
function local(e,canvas=map){
 const r=canvas.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 return matchMedia('(pointer:coarse) and (orientation:portrait)').matches?
  {x:y*640,y:(1-x)*332}:{x:x*640,y:y*332}
}
map.onwheel=e=>{e.preventDefault();if(trainingContext)return;let p=local(e);zoomBy(e.deltaY<0?1.15:1/1.15,p.x,p.y)}
mini.onpointerdown=e=>{
 closeMarket()
 const z=Math.max(2,view.z),p=local(e,mini)
 cameraTarget={z,x:clamp(p.x-320/z,0,640-640/z),y:clamp(p.y-166/z,0,332-332/z)}
}
let drag
const fingers=new Map()
let holdTimer
map.onpointerdown=e=>{
 if(trainingContext&&e.button!==0)return
 if(e.button!==0&&e.button!==2)return
 cameraTarget=null
 map.setPointerCapture(e.pointerId)
 if(e.pointerType==='touch'&&!trainingContext){
 clearTimeout(holdTimer)
 fingers.set(e.pointerId,local(e))
 if(fingers.size>1){drag=null;return}
 holdTimer=setTimeout(()=>{if(drag&&!drag.pan){drag.box=true;closeMarket()}},360)
 }
 drag={p:local(e),x:view.x,y:view.y,box:e.button===2,start:cursor(e),end:cursor(e)}
}
map.onpointermove=e=>{
 if(fingers.has(e.pointerId)){
 const [a,b]=fingers.values()
 fingers.set(e.pointerId,local(e))
 if(fingers.size>1){
 const [x,y]=fingers.values()
 zoomBy(dist(x,y)/Math.max(1,dist(a,b)),(x.x+y.x)/2,(x.y+y.y)/2)
 return
 }
 }
 if(!drag){hoverLot=lotAt(cursor(e));return}
 const p=local(e)
 if(dist(drag.p,p)>3)drag.pan=true
 if(drag.box){drag.end=cursor(e);return}
 if(drag.pan&&!trainingContext)aim(drag.x+(drag.p.x-p.x)/view.z,drag.y+(drag.p.y-p.y)/view.z)
}
map.addEventListener("pointerleave",()=>{hoverLot=null})
map.onpointercancel=e=>{clearTimeout(holdTimer);fingers.delete(e.pointerId);drag=null}
map.onpointerup=e=>{
 clearTimeout(holdTimer);fingers.delete(e.pointerId)
 const d=drag;drag=null
 if(!d||paused||end)return
 const p=cursor(e)
 if(trainingContext){if(!d.pan)lessonClick(p);return}
 closeMarket()
 if(d.box){
 casting=false
 const a=d.start
 if(dist(a,p)<3){selectUnits([]);sel=null}
 else dragSquads(a,p)
 dirty=true;ui();return
 }
 if(d.pan)return
 if(casting){cast(p);return}
 if(typeof tryDragonSpotter==='function'&&tryDragonSpotter(p))return
 dispatchClick(p)
}
function selectionBox(){
 if(!drag?.box)return
 const a=drag.start,b=drag.end
 c.save();c.fillStyle='#78d6f631';c.strokeStyle='#e3faff';c.lineWidth=.85/view.z
 c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);c.restore()
}
function overlay(t,b){closeMarket();title.textContent=t;go.textContent=b;veil.hidden=false}
pause.onclick=()=>{if(end)return;paused=!paused;if(paused){for(const u of team)haltRide(u);overlay('Paused','Resume')}else veil.hidden=true;ui();if(typeof syncGameAudio==='function')syncGameAudio()}
reset.onclick=()=>{closeMarket();init()};speed.onclick=()=>{rate=3-rate;speed.textContent=rate+'×'}

// Keep a single shop, anchored to the active settlement.
let marketSite=null
const market=document.createElement('div')
market.id='market'
market.hidden=true
market.innerHTML='<div class="crest"><canvas width="128" height="128"></canvas></div><div class="marketHead"><strong></strong><button aria-label="Close recruitment">×</button></div><div class="marketNote"></div>'
map.parentElement.append(market,fieldTools,radar)
fieldTools.append(magic,musterBtn,clearUnit)
initAbilityHUD()
radarToggle.onclick=()=>{
 radar.hidden=!radar.hidden
 radarToggle.setAttribute('aria-expanded',String(!radar.hidden))
}
const dismissMarket=market.querySelector('button')
dismissMarket.onclick=closeMarket
function foldPanel(panel,anchor,name){
 const toggle=document.createElement('button')
 toggle.className='panelFold';toggle.type='button'
 const fold=value=>{
  panel.classList.toggle('folded',value)
  toggle.textContent=value?'+':'−'
  toggle.setAttribute('aria-expanded',String(!value))
  toggle.setAttribute('aria-label',(value?'Expand ':'Collapse ')+name)
  panel.scrollTop=0
 }
 fold(false)
 toggle.onclick=()=>fold(!panel.classList.contains('folded'))
 anchor.before(toggle)
 return fold
}
dismissMarket.before(tabs)
const foldMarket=foldPanel(market,dismissMarket,'recruitment')
market.insertBefore(upgradeBtn,market.lastChild)
market.insertBefore(shop,market.lastChild)
market.insertBefore(stationed,market.lastChild)
const marketButtons=[...tabs.children]
marketButtons.forEach(b=>b.dataset.mode=b.textContent)

function closeMarket(){
 if(!marketSite)return
 marketSite=null;market.hidden=true

}
function openMarket(a){
 mode='Recruit'
 shop.scrollTop=0
 if(!operational(a)||a.o!==1)return
 a.selectedAt=performance.now();marketSite=a
 foldMarket(false)
 market.hidden=false
 market.style.setProperty('--realm',shades[faction])
 market.querySelector('strong').textContent=a.place
 radar.hidden=true;radarToggle.setAttribute("aria-expanded","false")
 const x=(a.x-view.x)*view.z,y=(a.y-view.y)*view.z
 if(touchPlots.matches){
  let best=Infinity
  for(const left of [1.5,49.5,25.5])for(const top of [11,25,40]){
   let score=0
   for(const p of [...nodes,...lots]){
    const px=(p.x-view.x)*view.z/6.4,py=(p.y-view.y)*view.z/3.32
    if(px<left-3||px>left+52||py<top-5||py>top+52)continue
    score+=p===a||p.a===a?100:p.a?.o===1?10:p.o===1?5:1
   }
   if(score>=best)continue
   best=score
   market.style.setProperty('--dock',left+24.5+'%')
   market.style.setProperty('--dock-top',top+'%')
  }
 }
 market.style.left=clamp(x/6.4,32,68)+'%'
 market.style.top=(y<155?clamp(y+28,52,176):clamp(y-161,38,166))/3.32+'%'
}
function refreshMarket(){
 const a=marketSite,sheet=a.castle?keeps:hamlets
 if(sheet.naturalWidth){
 const pic=market.querySelector('.crest canvas')
 const frame=settlementFrame(sheet,faction,a)
 if(pic.frame!==frame){
 const g=pic.getContext('2d')
 g.clearRect(0,0,128,128);g.drawImage(frame,0,0,128,128);pic.frame=frame
 }
 }
 market.classList.toggle('building',mode==='Build')
 const tier=marketSite.tier
 market.querySelector('strong').textContent=marketSite.place+' · '+['','I','II','III'][tier]
 upgradeBtn.disabled=tier>=3||stock[0]<tierCost(marketSite)||paused||end||!operational(marketSite)
 upgradeBtn.textContent=tier===3?'◆ Level III · Fully upgraded':'↑ Level '+(tier+1)+' · '+(faction<4&&!blood()&&session!=='Tutorial'?realmTroopTitle(faction,tier+1,tier+1):tier===1?units[faction][2]:'Catapult')+' · ● '+tierCost(marketSite)
 upgradeBtn.title='Stronger walls · +12% base HP and attack per tier for new recruits only'
 upgradeBtn.hidden=session==='Tutorial'

 for(const b of marketButtons)b.classList.toggle('active',b.dataset.mode===mode)
 market.lastChild.textContent=siteName(marketSite)+'  ·  '+Math.ceil(marketSite.n)+' / '+marketSite.cap+' walls  ·  '+(squadCount()>=squadLimit()?'Squad limit reached · Build a House':'+'+Number(yieldAt(marketSite,0).toFixed(2))+' gold/s · +'+Number(yieldAt(marketSite,1).toFixed(2))+' mana/s')
}
