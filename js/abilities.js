// Original vector medallions. Geometry, cost and timing remain owned by existing spells/skills.
const abilityArt={
 spell0:['#ffdf95','#744819','Binecuvântare regală','Reface 14 PV aliaților și așezărilor din apropiere',`<path d="M11 19 8 10l10 5 6-10 6 10 10-5-3 9z" fill="currentColor" stroke="none"/><path d="M19 24h10v8h8v8h-8v7H19v-7h-8v-8h8z"/><path d="M7 23h34" opacity=".55"/>`],
 spell1:['#b8f5ff','#1a567b','Închisoare de gheață','Îngheață soldații inamici timp de 4 secunde',`<path d="M24 5v38M7 14l34 20M7 34l34-20M18 10l6 6 6-6M18 38l6-6 6 6M8 21l8-2-2-8M40 27l-8 2 2 8M14 37l2-8-8-2M34 11l-2 8 8 2"/><path d="m24 19 5 5-5 5-5-5z" fill="currentColor"/>`],
 spell2:['#f8cb84','#8e5426','Furtună de nisip','Otrăvește inamicii și le avariază zidurile',`<path d="M7 15c12-10 30-10 33 0 3 10-18 17-28 11-7-5 3-11 13-9 5 1 5 5-1 6M8 34c9 5 21 5 30-1M17 40l14 2"/><path d="M8 9h1M39 25h1M8 42h1M41 8h1" stroke-width="3"/>`],
 spell3:['#d9b4ff','#563082','Legătura sufletelor','Convertește soldați inamici obișnuiți',`<path d="M27 3C10 10 5 25 16 38c2 2 4 4 7 6-7-12-5-26 4-41zm-2 42c17-8 22-24 11-36-2-2-4-4-7-6 7 12 5 26-4 42z" fill="currentColor" stroke="none"/><path d="m25 15 5 9-5 9-5-9z" fill="#f1dfff" stroke="none"/><path d="M8 8v7M4.5 11.5h7M40 36v7M36.5 39.5h7" opacity=".85"/>`],
 spell4:['#ffbd82','#853124','Focul forjei','Provoacă 15 daune de asediu clădirilor inamice',`<path d="M22 4c11 9 2 12 8 15 3-2 3-6 4-8 7 8 8 17 2 21H13C3 23 14 14 17 10c-1 9 7 10 5-6z" fill="currentColor" stroke="none"/><path d="M8 34h32l-5 6h-8v5H14v-5l-6-3z"/><path d="M18 30c-1-4 5-6 6-10 2 4 5 7 4 10" stroke="#fff6c1"/>`],
 spell5:['#b0f4e3','#216b67','Imnul mareelor','Vindecă aliații și îndepărtează otrava și înghețul',`<path d="M9 35c8-16 13-21 22-18 7 2 8 11 2 14-4 2-9-1-8-6M7 40c7-3 12-3 18 0s11 3 16-1M30 7v17M30 7l9-2v16"/><ellipse cx="26" cy="25" rx="4" ry="3" fill="currentColor"/><ellipse cx="35" cy="22" rx="4" ry="3" fill="currentColor"/>`],
 spell6:['#d3ffbb','#326f43','Vânt prielnic','Aliații se deplasează și atacă mai rapid timp de 10 secunde',`<path d="M8 39c13-6 24-19 31-33-2 17-9 27-22 31l-9 2z" fill="currentColor" stroke="none"/><path d="M12 37 34 14M18 28l-4-10M25 21l-2-9M20 33l12-1" stroke="#244a34"/><path d="M7 12h12M5 18h6M29 40h12M35 35h8"/>`],
 spell7:['#e0d1ff','#373b80','Ploaie de stele','Rănește și amețește pentru scurt timp trupele inamice',`<path d="m30 23 4 10 11 1-9 6 3 8-9-5-8 5 2-8-8-6 11-1z" transform="translate(-2 -3)" fill="currentColor" stroke="none"/><path d="M7 7 23 23M17 5l13 13M5 17l11 11M32 7l7 7"/><path d="M41 7v8M37 11h8"/>`],
 skill0:['#bff4a1','#35632f','Regenerare','Soldatul selectat se regenerează timp de 10 secunde',`<path d="M11 33C6 13 29 7 41 6c-2 22-14 32-30 27Z" fill="currentColor" stroke="none"/><path d="M8 42 32 16M20 29l-2-9M25 24l8-2" stroke="#31592c"/><path d="M36 32v11M30.5 37.5h11"/>`],
 skill1:['#ffe19b','#83501b','Pradă','Primești 18 monede',`<path d="M18 8h12l-4 8c9 7 14 14 12 21-1 6-8 7-14 7S11 43 10 37c-2-7 3-14 12-21z"/><path d="M19 16h10"/><circle cx="24" cy="30" r="8" fill="currentColor" stroke="none"/><path d="m24 25 3 5-3 5-3-5z" fill="#80501e" stroke="none"/>`],
 skill2:['#d3f5ff','#285c78','Mușcătură de ger','Îngheață inamicii din apropiere timp de 4 secunde',`<path d="M9 9h30l-5 9-4-3-6 12-6-12-4 3zM10 40h28l-4-10-4 3-6-10-6 10-4-3z" fill="currentColor" stroke="none"/><path d="M24 3v6M7 21l4 4-4 4M41 21l-4 4 4 4"/>`],
 skill3:['#ffb8a1','#7a3025','Furie de asediu','Protejează și accelerează soldatul selectat',`<path d="M9 17 24 11l15 6v11c0 8-9 15-15 17-6-2-15-9-15-17z"/><path d="M13 34 32 15l2-10 9 2-3 10-19 19-1 7-11-11z" fill="currentColor" stroke="none"/><path d="m14 26 9 9" stroke="#5d2821"/>`],
 skill4:['#d2f49c','#4e6824','Venin','Otrăvește inamicii din apropiere',`<path d="M24 4c7 12 15 18 15 27a15 15 0 1 1-30 0c0-9 8-15 15-27Z"/><path d="M15 31c2-7 13-8 14-3s-8 4-8 9c0 3 7 2 10-2" stroke-width="3"/><circle cx="29" cy="20" r="2" fill="currentColor" stroke="none"/>`],
 skill5:['#d1e4ff','#354f91','Fulger în lanț','Provoacă 6 daune inamicilor din apropiere',`<path d="M28 3 14 26h11l-4 18 16-25H26z" fill="currentColor" stroke="none"/><path d="M6 13 12 8l5 8M12 32l-5 3-1 8M40 6l-3 8 5 3M35 32l7 2-5 9"/>`],
 skill6:['#ffca91','#a14327','Novă de foc','Provoacă 9 daune inamicilor din apropiere',`<path d="M24 3 28 14 39 8l-1 14 8 4-9 9 3 10-13-5-10 5 1-12-12-7 10-7-1-11 9 6z" fill="currentColor" stroke="none"/><path d="M25 15c8 7 1 9 5 12 2-1 3-4 3-6 6 10 1 18-9 18s-13-10-6-17c0 4 3 6 5 3 2-3 1-6 2-10Z" fill="#9c3620" stroke="none"/>`],
 shield:['#f4dda1','#58502f','Regrupare și scut','Protejează aliații din apropiere și le oferă regenerare',`<path d="M24 4 8 11v15c0 8 8 16 16 20 8-4 16-12 16-20V11z"/><path d="M24 10v28M13 22h22" stroke-width="4"/><path d="m14 14 10-4 10 4" opacity=".5"/>`]
}
function abilityIcon(key){
 const art=abilityArt[key]
 return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${art[4]}</svg>`
}
const skillTips=['Regenerate the selected soldier for 10 seconds','Gain 18 coins','Freeze nearby enemies for 4 seconds','Protect and hasten the selected soldier','Poison nearby enemies','Deal 6 damage to nearby enemies','Deal 9 damage to nearby enemies']
function abilityLanguage(){return typeof gameLocale!=='undefined'&&gameLocale.value==='ro'}
function abilityName(key,name){return abilityLanguage()?abilityArt[key][2]:name}
function abilityTip(key,tip){return key.startsWith('spell')?nationalDescription(+key[5],nationalRank(+key[5])):abilityLanguage()?abilityArt[key][3]:tip}
function abilityStatus(key,name,tip,cost,left=0,disabled=false,castingNow=false){
 const ro=abilityLanguage(),label=abilityName(key,name),description=abilityTip(key,tip),mana=cost+' '+(ro?'mană':'mana')
 const missing=stock[1]<cost
 const status=castingNow?(ro?'Anulează':'Cancel'):left?`${left}s`:missing?(ro?'Mană insuficientă':'Not enough mana'):disabled?(ro?'Indisponibil':'Unavailable'):null
 return {label,description,mana,status,accessible:[label,mana,description,status].filter(Boolean).join(' · ')}
}
// DOM is updated only when needed; the same SVG nodes persist during simulation ticks.
function renderAbility(b,key,name,tip,cost,left=0,disabled=false,castingNow=false,total=key.startsWith('spell')?22:16,rank=0){
 const art=abilityArt[key],view=abilityStatus(key,name,tip,cost,left,disabled,castingNow)
 if(b.dataset.ability!==key){
  b.dataset.ability=key;b.classList.add('ability-medallion');b.style.setProperty('--ability-accent',art[0]);b.style.setProperty('--ability-tone',art[1])
  b.innerHTML=`<span class="ability-glyph">${abilityIcon(key)}</span><span class="ability-meter" aria-hidden="true"></span><span class="ability-badge" aria-hidden="true"></span>${rank?'<span class="ability-rank" aria-hidden="true"></span>':''}`
 }
 if(rank){b.dataset.rank=String(rank);const badgeRank=b.querySelector('.ability-rank'),roman=['','I','II','III'][rank];if(badgeRank&&badgeRank.textContent!==roman)badgeRank.textContent=roman;view.accessible+=' · '+(abilityLanguage()?'Rang ':'Rank ')+roman}
 const badge=b.querySelector('.ability-badge'),value=castingNow?'×':left?left+'s':'✦'+cost
 if(badge.textContent!==value)badge.textContent=value
 if(b.title!==view.accessible)b.title=view.accessible
 if(b.getAttribute('aria-label')!==view.accessible)b.setAttribute('aria-label',view.accessible)
 const span=Math.max(total,left,1),meter=left+':'+span
 if(b.dataset.abilityMeter!==meter){b.dataset.abilityMeter=meter;b.style.setProperty('--ability-progress',(360*(1-left/span)).toFixed(1)+'deg')}
 b.classList.toggle('ready',!disabled&&!castingNow);b.classList.toggle('cooling',left>0);b.classList.toggle('mana-short',stock[1]<cost)
 b.classList.toggle('targeting',castingNow);b.disabled=!!disabled
 return view
}
const abilityFieldFill=Object.fromEntries(Object.entries(abilityArt).map(([key,art])=>[key,[art[0]+'28',art[0]+'19']]))
// Each national field contains its own original engraving geometry, not a
// recolored circle. Lines stay inside its actual simulation boundary. The
// quiet mode retains only a still boundary while no particles are advanced.
function drawNationalEngraving(g,nation,p,r,w,age,low,preview){
 const count=low?4:8,theta=preview?0:age*.5,xy=(a,d)=>[p.x+Math.cos(a)*d,p.y+Math.sin(a)*d]
 const line=(from,to)=>{g.moveTo(...from);g.lineTo(...to)},poly=(a,d,points)=>{
  const pts=points.map(([x,y])=>[p.x+x*d*Math.cos(a)-y*d*Math.sin(a),p.y+x*d*Math.sin(a)+y*d*Math.cos(a)])
  g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt)
 }
 g.beginPath()
 switch(nation){
 case 0: // gilded crown teeth and inner radiating sunbursts
  for(let i=0;i<count;i++){const a=i*2*Math.PI/count;poly(a,r,[[.58,-.12],[.73,-.08],[.65,0],[.73,.08],[.58,.12],[.58,-.12]]);line(xy(a,.78*r),xy(a,.89*r))}break
 case 1: // snowflake branches (six-way crystal lattice)
  for(let i=0;i<6;i++){const a=i*Math.PI/3;line(xy(a,.26*r),xy(a,.87*r));for(const sign of [-1,1]){line(xy(a,.53*r),xy(a+sign*.22,.72*r));line(xy(a,.74*r),xy(a+sign*.15,.87*r))}}break
 case 2: // curling hooked sand streamlines
  for(let i=0;i<count;i++){const a=i*Math.PI*2/count+theta;let prev=xy(a,.36*r);for(let j=1;j<=6;j++){const v=xy(a+.5*j/6,(.36+.5*j/6)*r);line(prev,v);prev=v}}break
 case 3: // broken triangular binding sigils and inward tethers
  for(let i=0;i<count;i++){const a=i*Math.PI*2/count-theta;poly(a,r,[[.43,0],[.79,-.105],[.69,0],[.79,.105],[.43,0]]);line(xy(a,.22*r),xy(a,.42*r))}break
 case 4: // angular forge seams and a gear-like edge
  for(let i=0;i<count;i++){const a=i*Math.PI*2/count;poly(a,r,[[.32,0],[.48,-.06],[.55,.09],[.77,-.06],[.87,0]]);poly(a,r,[[.79,-.16],[.88,-.08],[.88,.08],[.79,.16]])}break
 case 5: // curved wavelets and tidal curls
  for(let i=0;i<count;i++){const a=i*Math.PI*2/count+theta;for(let j=0;j<2;j++){let prev=xy(a+.2,(.43+j*.25)*r);for(let k=1;k<=5;k++){const v=xy(a+.2-.4*k/5,(.43+j*.25+.07*Math.sin(k*Math.PI/5))*r);line(prev,v);prev=v}}}break
 case 6: // stylized wing tips and long vane strokes
  for(let i=0;i<count;i++){const a=i*Math.PI*2/count+theta;poly(a,r,[[.22,0],[.47,-.15],[.81,-.14],[.63,0],[.8,.12],[.47,.15],[.22,0]]);line(xy(a,.36*r),xy(a,.77*r))}break
 case 7: // five-point constellation stars
  for(let i=0;i<(low?3:5);i++){const a=i*Math.PI*2/(low?3:5)-theta;let prev=xy(a,.86*r);for(let j=1;j<=10;j++){const ang=a+(j-5)*.045,rad=j%2?.54:.86;const v=xy(ang,rad*r);line(prev,v);prev=v}}break
 }
 g.lineWidth=1.15*w;g.stroke()
}
// Readable, screen-consistent fantasy area indicators. Simulation owns the radius
// and expiry; this painter never changes a target, timer, or resource.
function drawAbilityField(g,p,key,preview,age,zoom,quiet,low,radius=48){
 const art=abilityArt[key]||abilityArt.spell0,ink=abilityFieldFill[key]||abilityFieldFill.spell0
 const r=radius,z=Math.max(1,zoom),w=1/z,fade=preview?1:Math.max(0,1-age)
 if(!fade)return
 g.save()
 g.globalAlpha=preview?.98:fade*.95
 g.fillStyle=ink[preview?0:1];g.strokeStyle='#160f20';g.lineWidth=4*w
 g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.fill();g.stroke()
 g.lineWidth=1.8*w;g.strokeStyle=art[0];g.stroke()
 const ticks=low?4:8
 g.globalAlpha=preview?.9:fade*.54;g.lineWidth=1.1*w;g.strokeStyle='#fff4d5'
 g.beginPath()
 for(let n=0;n<ticks;n++){
  const a=n*Math.PI*2/ticks,x=Math.cos(a),y=Math.sin(a)
  g.moveTo(p.x+x*(r-6*w),p.y+y*(r-6*w));g.lineTo(p.x+x*r,p.y+y*r)
 }
 g.stroke()
 if(key.startsWith('spell')&&(!quiet||preview)){g.globalAlpha=preview?.48:fade*.65;g.strokeStyle=art[0];drawNationalEngraving(g,+key[5],p,r,w,age,low,preview)}
 if(preview){
  g.beginPath();g.arc(p.x,p.y,4.1*w,0,Math.PI*2)
  g.moveTo(p.x-11*w,p.y);g.lineTo(p.x-5*w,p.y);g.moveTo(p.x+5*w,p.y);g.lineTo(p.x+11*w,p.y)
  g.moveTo(p.x,p.y-11*w);g.lineTo(p.x,p.y-5*w);g.moveTo(p.x,p.y+5*w);g.lineTo(p.x,p.y+11*w)
  g.strokeStyle='#160f20';g.lineWidth=2.8*w;g.stroke()
  g.strokeStyle=art[0];g.lineWidth=1.15*w;g.stroke()
 }else if(!quiet){
  const t=Math.min(1,Math.max(0,age/.66)),e=t*(2-t),front=r*(.14+.86*e)
  g.globalAlpha=fade*(.25+.75*(1-t))*.9;g.strokeStyle=art[0];g.lineWidth=2.3*w
  g.beginPath();g.arc(p.x,p.y,front,0,Math.PI*2);g.stroke()
  const t2=Math.min(1,Math.max(0,(age-.1)/.75))
  if(age>.1&&!low){
   g.globalAlpha=fade*(1-t2)*.55;g.strokeStyle='#fff5d5';g.lineWidth=1*w
   g.beginPath();g.arc(p.x,p.y,r*(.1+.9*t2*(2-t2)),0,Math.PI*2);g.stroke()
  }
  g.globalAlpha=fade*(1-t)*.8;g.fillStyle=art[0]
  const glints=low?4:8
  for(let n=0;n<glints;n++){
   const a=n*Math.PI*2/glints+age*.6,x=p.x+Math.cos(a)*front,y=p.y+Math.sin(a)*front
   g.beginPath();g.arc(x,y,(1.8-1*t)*w,0,Math.PI*2);g.fill()
  }
 }
 g.restore()
}

let squadAbilityButton
function skillEligible(u){return !!u&&u.o===1&&u.hp>0&&Number.isInteger(u.i)&&u.i>=0&&u.i<7&&!u.guard}
function skillLeft(u){return Math.max(0,Math.ceil((u.cool||0)-time))}
function skillBlocked(u){return !skillEligible(u)||paused||end||casting||stock[1]<8||skillLeft(u)>0}
function initAbilityHUD(){
 squadAbilityButton=document.createElement('button');squadAbilityButton.type='button';squadAbilityButton.id='squadAbility';squadAbilityButton.hidden=true
 squadAbilityButton.onclick=()=>{if(skillBlocked(selected))return;activeSkill();dirty=true;ui()}
 fieldTools.insertBefore(squadAbilityButton,magic.nextSibling)
}
function updateSquadAbility(){
 if(!squadAbilityButton)return
 const u=selected,eligible=skillEligible(u)
 squadAbilityButton.hidden=!eligible
 if(!eligible)return
 renderAbility(squadAbilityButton,'skill'+u.i,powers[u.i],skillTips[u.i],8,skillLeft(u),skillBlocked(u))
}

// National powers share these rules for player and computer kingdoms. Ranks
// strengthen the effect, not its radius, price, or recharge. AI never receives
// the player's purchased star ranks or any free mana.
const NATIONAL_MANA=18,NATIONAL_RADIUS=48,NATIONAL_RECHARGE=22
const nationalValues=[
 [14,17,20], // Dawn: healing
 [4,5,6],    // Frostveil: freeze duration
 [7,8,9],    // Scorpions: venom duration
 [1,2,3],    // Forsaken: ordinary soldiers converted
 [15,18,21], // Ironpeak: garrison damage
 [10,13,16], // Tideborn: healing and cleansing
 [10,12,14], // Emberwing: haste duration
 [7,8,10]    // Astral: damage with brief stun
]
const nationalRank=f=>typeof nationalSpellRank==='function'?nationalSpellRank(f):1
const nationalMagnitude=(f,rank)=>nationalValues[f][Math.max(1,Math.min(3,rank))-1]
function nationalDescription(f,rank,ro=abilityLanguage()){
 const n=nationalMagnitude(f,rank),stun=1.5+rank*.5
 return (ro?[
  `Reface ${n} PV aliaților și așezărilor`,
  `Îngheață trupele inamice ${n} secunde`,
  `Venin ${n}s; degradează garnizoanele cu ${6+rank*2}`,
  `Convertește cel mult ${n} soldați obișnuiți expuși; fără eroi, mașini de asediu sau trupe speciale`,
  `Reduce garnizoana inamică cu ${n}`,
  `Vindecă ${n} PV, curăță veninul și gheața; repară garnizoanele cu ${4+rank*3}`,
  `Accelerează aliații ${n}s`,
  `Provoacă ${n} daune și amețește ${stun}s`
 ]:[
  `Restore ${n} HP to allies and strongholds`,
  `Freeze enemy soldiers for ${n} seconds`,
  `Poison enemies for ${n}s; drain ${6+rank*2} garrison HP`,
  `Convert up to ${n} exposed ordinary soldiers; no bosses, siege engines or specialists`,
  `Drain ${n} enemy garrison HP`,
  `Heal ${n} HP, cleanse poison and ice; restore ${4+rank*3} garrison HP`,
  `Hasten allied soldiers for ${n}s`,
  `Deal ${n} damage and briefly stun for ${stun}s`
 ])[f]
}
const nationalCooldown=()=>state.branch===2&&state.mastery?16:NATIONAL_RECHARGE
const nationalIsHealing=f=>f===0||f===5
// Sheltered units are not valid field targets. Field status and the physical
// garrison remain separate, preventing a hidden army from being converted.
const nationalExposed=u=>u.hp>0&&!(u.inside>=0)
function nationalIsOrdinary(u){return nationalExposed(u)&&!u.boss&&!u.engine&&!u.frostTroll&&!u.converted&&!(u.protect>time)&&u.guard===true&&[0,1,2].includes(u.role)&&Number.isInteger(u.nation)&&u.nation>=0&&u.nation<8&&u.skin===nationalSkin(u.nation,u.role)}
function nationalContext(nation,side,customRealm=false){
 const ally=a=>a.o===side&&(!customRealm||(a.hp==null?architecture(a):a.banner??a.nation)===nation)
 return {ally,enemy:a=>a.o>0&&a.o!==side}
}
function nationalTargetList(nation,side,p,customRealm=false){
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return []
 const {ally,enemy:hostile}=nationalContext(nation,side,customRealm),friends=[0,5,6].includes(nation)
 const matches=friends?ally:hostile
 const troops=team.filter(u=>matches(u)&&nationalExposed(u)&&dist(u,p)<=NATIONAL_RADIUS)
 const places=nodes.filter(a=>matches(a)&&!a.ruin&&dist(a,p)<=NATIONAL_RADIUS)
 switch(nation){
 case 0:case 2:case 5:return [...troops,...places]
 case 1:return troops
 case 3:return troops.filter(nationalIsOrdinary).sort((a,b)=>dist(a,p)-dist(b,p)||a.id-b.id)
 case 4:return places
 case 6:case 7:return troops
 default:return []
 }
}
function nationalConversionCapacity(nation,side){const owner=session==='Custom Battle'&&side>1?nation:null;return Math.max(0,Math.min(availableSpace(side),squadLimit(side,owner)-squadCount(side,owner)))}
function convertNationalUnits(list,nation,side){
 const changed=[],free=nationalConversionCapacity(nation,side)
 // One conversion can never bypass the army's existing squad/unit limits.
 // Each individual gets a fresh squad identity and cannot steal a live route.
 for(const u of list){
  if(availableSpace(side)<=0||changed.length>=free)break
  if(!nationalIsOrdinary(u)||u.o===side)continue
  const [hp,atk,range,speed]=profiles[nation][u.role]
  Object.assign(u,{o:side,nation,banner:nation,i:realmTypes[nation][u.role],skin:nationalSkin(nation,u.role),title:units[nation][u.role],max:hp,hp:Math.min(hp,u.hp),atk,range,speed:mountedMarchSpeed(nation,u.role,speed),converted:true,company:0,inside:-1,post:null,home:null,dest:null,path:[],slot:null,retreat:false,reinforce:false,assaultSince:0,detour:0,routeAfter:0,stance:0,veterancy:0,drill:0,assigned:true,moving:false,pace:0,rest:0,orderedAt:time})
  changed.push(u)
 }
 if(!changed.length)return 0
 // organise() may combine equal roles. Splits are kept independent of the
 // previous formation and all old selection identifiers are removed.
 organise(changed)
 if(typeof picked!=='undefined'&&changed.some(u=>picked.has(u.id)))selectUnits(team.filter(u=>u.o===1&&picked.has(u.id)&&!changed.includes(u)))
 return changed.length
}
function applyNationalPower(nation,side,rank,p,customRealm=false){
 const n=nationalMagnitude(nation,rank),targets=nationalTargetList(nation,side,p,customRealm)
 if(!targets.length)return false
 if(nation===3)return convertNationalUnits(targets.slice(0,n),nation,side)>0
 for(const a of targets){
  const soldier=a.hp!=null
  switch(nation){
  case 0:if(soldier)a.hp=Math.min(a.max,a.hp+n);else a.n=Math.min(a.cap,a.n+n);break
  case 1:a.frozen=Math.max(a.frozen||0,time+n);break
  case 2:if(soldier)a.poison=Math.max(a.poison||0,n);else a.n=Math.max(.5,a.n-(6+rank*2));break
  case 4:a.n=Math.max(.5,a.n-n);break
  case 5:if(soldier){a.hp=Math.min(a.max,a.hp+n);a.slow=a.frozen=a.poison=0}else a.n=Math.min(a.cap,a.n+4+rank*3);break
  case 6:a.haste=Math.max(a.haste||0,time+n);break
  case 7:a.hp-=n;a.frozen=Math.max(a.frozen||0,time+1.5+rank*.5);break
  }
 }
 return true
}
let nationalWaves=[],nextNationalDecision=0
function resetNationalVisuals(){nationalWaves=[];nextNationalDecision=0}
function nationalCastWave(p,nation){nationalWaves=nationalWaves.filter(w=>time-w.start<1);nationalWaves.push({x:p.x,y:p.y,start:time,key:'spell'+nation,radius:NATIONAL_RADIUS});if(nationalWaves.length>8)nationalWaves.shift()}
function nationalAIScore(nation,targets){
 let score=0
 for(const a of targets){
  if(nationalIsHealing(nation)){const missing=a.hp!=null?a.max-a.hp:a.cap-a.n;score+=Math.min(missing||0,nationalValues[nation][0])*.25;if(nation===5&&(a.poison>0||a.frozen>time))score+=2;continue}
  if(nation===6){if(a.dest&&!(a.haste>time))score+=1.2;continue}
  if(nation===1){if(!(a.frozen>time))score+=1;continue}
  if(nation===3){score+=3;continue}
  if(nation===2){if(a.hp==null)score+=a.n>4?1:0;else if(!(a.poison>3))score+=1;continue}
  if(nation===4){score+=a.n>=10?(a.castle?3.2:2.6):0;continue}
  if(nation===7)score+=1
 }
 return score
}
function driveNationalAI(){
 if(paused||end||state.peace>time||!['Story','Skirmish','Custom Battle'].includes(session)||time<nextNationalDecision)return
 nextNationalDecision=time+1.5
 const customRealm=session==='Custom Battle'
 const realms=customRealm?nodes.filter(a=>a.o===2&&a.command&&operational(a)).map(a=>[a.o,a,architecture(a)]):Object.entries(state.realms||{2:state}).map(([id,b])=>[+id,b,b.nation??enemy])
 for(const [side,budget,nation] of realms){
  if(!Number.isInteger(nation)||nation<0||nation>=nationalValues.length||(budget.foeMana??25)<NATIONAL_MANA||time<(budget.nationalReadyAt||0))continue
  const {ally,enemy:hostile}=nationalContext(nation,side,customRealm),sites=nodes.filter(a=>ally(a)&&operational(a))
  if(!sites.length)continue
  // AI casts only around its own standing sites or active soldiers. This
  // bounded sample avoids a global omniscient sweep or expensive O(N²) search.
  const active=team.filter(u=>ally(u)&&nationalExposed(u)),origins=[...sites,...active.slice(0,20)]
  const friendly=[0,5,6].includes(nation),matches=friendly?ally:hostile
  const units=team.filter(u=>matches(u)&&nationalExposed(u)&&origins.some(a=>dist(a,u)<=76))
  const forts=nodes.filter(a=>matches(a)&&!a.ruin&&origins.some(b=>dist(b,a)<=76))
  const sample=units.length>20?units.filter((_,i)=>i%Math.ceil(units.length/20)===0):units
  let best=null,quality=2.5
  for(const p of [...forts,...sample]){const targets=nationalTargetList(nation,side,p,customRealm),score=nationalAIScore(nation,targets);if(score>quality){quality=score;best=p}}
  if(!best||!applyNationalPower(nation,side,1,best,customRealm))continue
  budget.foeMana=(budget.foeMana??25)-NATIONAL_MANA;budget.nationalReadyAt=time+NATIONAL_RECHARGE;nationalCastWave(best,nation)
 }
}
function drawNationalWaves(g,zoom,quiet,low){
 for(const w of nationalWaves)if(time-w.start<1)drawAbilityField(g,w,w.key,false,time-w.start,zoom,quiet,low,w.radius)
}

function renderNationalUpgrade(f){
 let panel=document.getElementById('nationalUpgrade')
 if(!panel){panel=document.createElement('section');panel.id='nationalUpgrade';guildList.before(panel)}
 const rank=nationalSpellRank(f),roman=['','I','II','III'],key='spell'+f,ro=abilityLanguage(),next=nationalRankPrices[rank]
 panel.style.setProperty('--ability-accent',abilityArt[key][0]);panel.style.setProperty('--ability-tone',abilityArt[key][1]);panel.replaceChildren()
 const icon=document.createElement('div');icon.className='national-rank-icon';icon.innerHTML=abilityIcon(key)
 const copy=document.createElement('div'),heading=document.createElement('h3'),desc=document.createElement('p'),future=document.createElement('small')
 heading.textContent=abilityName(key,spells[f])+' · '+(ro?'Rang ':'Rank ')+roman[rank]+'/III'
 desc.textContent=nationalDescription(f,rank)
 future.textContent=next?(ro?'Următorul rang: ':'Next rank: ')+nationalDescription(f,rank+1):(ro?'Rang maxim':'Maximum rank')
 copy.append(heading,desc,future)
 const buy=document.createElement('button');buy.type='button';buy.className='national-upgrade-button';buy.disabled=!next||balance(f)<next
 buy.textContent=next?(ro?'Îmbunătățește':'Upgrade')+' · '+next+' ★':(ro?'Complet':'Maxed')
 buy.onclick=()=>{if(spendNationalRank(f)){refreshGuild();showWorld(chapter)}}
 panel.append(icon,copy,buy)
}
