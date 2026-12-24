const icons=['Coins','Mana'], symbols=['●','✦']
const costText=v=>v.map((n,i)=>n?symbols[i]+n:'').filter(Boolean).join(' ')
const buildings=['Mint','Sawmill','Market','Sanctum','Fortify']
function panel(){
 dirty=false;shop.replaceChildren()
 function card(label,sub,action,idx){
 let b=document.createElement('button')
 if(idx!=null){let icon=document.createElement('canvas');icon.width=icon.height=84;portrait(icon.getContext('2d'),idx,0,0,84);b.append(icon)}
 let name=document.createElement('div'),detail=document.createElement('small')
 name.textContent=label;detail.textContent=sub;b.append(name,detail);b.onclick=action;shop.append(b);return b
 }
 const site=nodes[sel]
 if(mode=='Recruit')roster.forEach((v,i)=>{
 if(site&&!allows(site,i))return
 const n=squadCaps[i],price=n*priceAt(i),ok=unlockedAt(site,i)
 const b=card(recruitsByRealm[faction][i],ok?'':'Unlock · '+starPrices[i]+' ★',()=>recruit(i),74+7*faction+i)
 if(ok)showCost(b.lastChild,[price]);else b.classList.add('locked')
 b.title=(ok?v:'Campaign map → Unlock recruits')+' · '+price+' coins · HP '+stats(i).hp+' · Damage '+stats(i).atk.toFixed(1)+' · Range '+stats(i).range
 b.can=()=>ok&&site?.o===1&&operational(site)&&stock[0]>=price&&availableSpace(1)>=n
 })
 if(mode=='Realm')(blood()?houseUnits[blood()]:units[faction]).forEach((v,i)=>{
 if(!allows(site,i,true))return
 const n=realmCaps[i],price=priceAt(i,true)*n
 let b=card(v,'● '+price+' · '+['Scout','Ranged','Heavy'][i],()=>levy(i),blood()?12+blood():nationalSkin(faction,i))
 const [hp,atk,range,speed]=profiles[faction][i]
 if(!blood())b.title=v+' · '+nationTraits[faction]+' · HP '+hp+' · Attack '+atk+' · Range '+range+' · Speed '+speed
 b.can=()=>site?.o===1&&operational(site)&&stock[0]>=price&&availableSpace(1)>=n
 })
 if(mode=='Build')buildings.forEach((name,i)=>{
 const a=nodes[sel],cost=[[40],[32],[46],[40],[64,8]][i]
 let b=card(name,['+1.5 coins/s','−10% recruits','+1 coin & 0.4 mana/s','+1.5 mana/s','Output & walls'][i]+' · '+costText(cost),()=>{
 cue(2);charge(cost);if(i==4){a.tier=2;a.n+=a.cap;a.cap*=2}else a.build=i;a.rebuilt=time+2
 run=true;dirty=true;ui()
 })
 let icon=document.createElement('canvas');icon.width=icon.height=96
 if(i<4)tile(icon.getContext('2d'),i,0,0,0,96)
 else if(scenery.naturalWidth)icon.getContext('2d').drawImage(faction<4?scenery:newArt,faction%4*443.5,0,443,440,0,0,96,96)
 b.prepend(icon)
 b.can=()=>a?.o==1&&operational(a)&&pay(cost)&&(i==4?a.tier<2:a.build<0)
 })
}
function ui(){
 stampUI=time;goalText()
 score.textContent='⚑ '+nodes.filter(a=>a.o==1).length+'/'+nodes.length
 resourceLine()
 const a=nodes[sel],u=selected
 statsLine.textContent=u?(u.title||roster[u.i]||'Guard')+' · HP '+Math.ceil(u.hp)+'/'+u.max+' · ATK '+u.atk.toFixed(1)+' · Range '+u.range:a?siteName(a)+' Lv.'+a.tier+' · Walls '+Math.floor(a.n)+'/'+a.cap+' · '+(buildings[a.build]||'Free plot'):'Select a site'
 hint.textContent=mode=='Build'?'One building per site. Select an allied site to manage it.':u?'Soldier selected. Tap terrain to move or a site to attack / reinforce.':a?'Recruit or select a garrison. Drag to pan.':'Select a friendly site or soldier. Capture every hostile site and defeat enemy troops.'
 baseKind.hidden=run||time>0;tabs.querySelectorAll('button').forEach(b=>{if(b.textContent=='Realm')b.disabled=!!a?.tower});if(a?.tower&&mode=='Realm'){mode='Recruit';dirty=true}
 if(dirty)panel()
 for(let b of shop.children)b.disabled=paused||end||!!b.can&&!b.can()
 for(let b of tabs.children)b.classList.toggle('on',b.textContent==mode)
 squadUI();updateInspector(a);spellUI();if(a?.rebuilding)hint.textContent=!defenders(a).length?'Station troops here to resume repairs.':'Rebuilding '+siteName(a)+' · '+Math.floor(100*a.repair)+'%'
 clockBar.textContent=Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')+' · '+session+' · Morale '+Math.floor(state.morale)+'%'
 if(mode==='Realm'&&!blood()&&!selected&&!casting&&!a?.rebuilding)hint.textContent=factions[faction]+' · '+nationTraits[faction]
 if(state.task==='Explore'&&!casting&&!selected&&mode==='Recruit')hint.textContent='Visit the sites marked with a gold diamond to complete your survey.'
 if(state.task=='Defend'&&!casting&&!selected&&mode=='Recruit')hint.textContent='Keep your starting settlement for 90 seconds.'
 if(state.task=='Explore')objective.textContent='Visit ◆ sites · '+visited.filter(Boolean).length+'/'+nodes.length
 if(state.task=='Defend')objective.textContent='Defend your keep · '+Math.max(0,Math.ceil(90-time))+'s'
 if(state.until>time)hint.textContent=state.alert
 hint.classList.toggle("notice",!!(casting||a?.rebuilding||state.until>time));objective.title=hint.textContent
 if(waveMode())objective.textContent='Wave '+state.wave+' · Next raid in '+Math.ceil(state.nextWave-time)+'s'
 if(session=='Sandbox')objective.textContent='Sandbox · Training grounds'
 if(team.some(v=>v.boss))objective.textContent+=' · '+wardens[enemy]+ ' '+Math.ceil(team.find(v=>v.boss).hp)+' HP' 
}
for(let b of tabs.querySelectorAll('button'))b.onclick=()=>{
 if(b==musterBtn){muster();return}
 casting=false
 if(b==clearUnit){
 if(selected)selectUnits([])

 mode='Recruit'
 }else{transfer=false;mode=b.textContent;if(mode=='Build')selectUnits([])}
 dirty=true;ui()
}
function aim(x,y){
 view.x=Math.max(0,Math.min(640-640/view.z,x))
 view.y=Math.max(0,Math.min(332-332/view.z,y))
}
function zoomBy(f,x=320,y=166){
 let z=view.z;view.z=Math.max(1,Math.min(3,z*f))
 aim(view.x+x/z-x/view.z,view.y+y/z-y/view.z)
}
function local(e){let r=map.getBoundingClientRect();return {x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*332/r.height}}
map.onwheel=e=>{e.preventDefault();let p=local(e);zoomBy(e.deltaY<0?1.15:1/1.15,p.x,p.y)}
mini.onpointerdown=e=>{if(view.z==1)zoomBy(2);aim(e.offsetX/mini.clientWidth*640-320/view.z,e.offsetY/mini.clientHeight*332-166/view.z)}
let drag
map.onpointerdown=e=>{
 if(e.button!==0&&e.button!==2)return
 map.setPointerCapture(e.pointerId)
 drag={p:local(e),x:view.x,y:view.y,box:e.button===2,start:cursor(e),end:cursor(e)}
}
map.onpointermove=e=>{
 if(!drag)return
 const p=local(e)
 if(dist(drag.p,p)>3)drag.pan=true
 if(drag.box){drag.end=cursor(e);return}
 if(drag.pan)aim(drag.x+(drag.p.x-p.x)/view.z,drag.y+(drag.p.y-p.y)/view.z)
}
map.onpointercancel=()=>drag=null
map.onpointerup=e=>{
 const d=drag;drag=null
 if(!d||paused||end)return
 const p=cursor(e)
 if(d.box){
 casting=false
 const a=d.start
 if(dist(a,p)<3){selectUnits([]);sel=null}
 else dragSquads(a,p)
 dirty=true;ui();return
 }
 if(d.pan)return
 if(casting){cast(p);return}
 dispatchClick(p)
}
function selectionBox(){
 if(!drag?.box)return
 const a=drag.start,b=drag.end
 c.save();c.fillStyle='#78d6f631';c.strokeStyle='#e3faff';c.lineWidth=.85/view.z
 c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);c.restore()
}
function overlay(t,b){title.textContent=t;go.textContent=b;veil.hidden=false}
pause.onclick=()=>{if(end)return;paused=!paused;if(paused)overlay('Paused','Resume');else veil.hidden=true;ui()}
reset.onclick=init;speed.onclick=()=>{rate=3-rate;speed.textContent=rate+'×'}
