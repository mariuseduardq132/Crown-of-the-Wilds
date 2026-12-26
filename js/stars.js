// Earn only improvements to the best result. The wallet survives older battle saves.
const starPrices=[0,0,2,3,4,5,7]
const recruitsByRealm=[
 ['Abbey Ooze','Briar Goblin','Crown Wolf','Gatebreaker','River Warden','Royal Mage','Lion Drake'],
 ['Rimeheart','Ice Runner','Ice Wolf','Glacier Giant','Ice Newt','Winter Seer','Frost Wyrm'],
 ['Oasis Spirit','Dune Thief','Sun Wolf','Sand Titan','Dune Viper','Mirage Mage','Sand Drake'],
 ['Mireling','Cave Reaver','Shade Wolf','Oathbreaker','Bog Hunter','Hex Weaver','Void Drake'],
 ['Oreling','Pit Runner','Steel Wolf','Forge Brute','Stone Scale','Rune Smith','Iron Wyrm'],
 ['Foam Spirit','Reef Raider','Tide Wolf','Deckhand','Pearl Diver','Tide Caller','Sea Drake'],
 ['Ashling','Coal Imp','Fire Wolf','Cinder Giant','Lava Skink','Pyromancer','Ember Wyrm'],
 ['Star Wisp','Sky Herald','Moon Wolf','Halo Sentinel','Dawn Scale','Astral Sage','Sun Drake']
]
function readRecord(key,otherwise){
 try{return JSON.parse(campaignStore.getItem(key))||otherwise}catch{return otherwise}
}
// Keep usable progress and purchases when individual fields in local storage
// are malformed; invalid values must not break the campaign UI or star wallet.
const safeStars=n=>Number.isFinite(n)?Math.max(0,Math.min(3,Math.trunc(n))):0
const validIds=(ids,min,max)=>Array.isArray(ids)?[...new Set(ids.filter(i=>Number.isInteger(i)&&i>=min&&i<=max))]:[]
const medals=factions.map((_,f)=>{
 const history=readRecord('wilds.notes'+f,{})
 const saved=readRecord('wilds.medals'+f,null)
 const scores=Array.from({length:24},(_,j)=>Math.max(safeStars(saved?.scores?.[j]),safeStars(history[j]?.stars),j<progress[f]?1:0))
 const gifts=gates.map((g,i)=>saved?.gifts?.[i]===true||progress[f]>=g)
 return {scores,gifts,paid:validIds(saved?.paid,2,6),edicts:validIds(saved?.edicts,0,5)}
})
function remember(f){
 try{campaignStore.setItem('wilds.medals'+f,JSON.stringify(medals[f]))}catch{}
}
medals.forEach((v,f)=>remember(f))
function balance(f){
 const m=medals[f]
 return m.scores.reduce((a,b)=>a+b,0)-courtCost(m)-m.paid.reduce((a,id)=>a+starPrices[id],0)
}
function licensed(f,i){const m=medals[f];return expansion.testing()||!starPrices[i]||m.gifts[i]||m.paid.includes(i)}
function spendStar(i){
 const f=faction
 if(!starPrices[i]||licensed(f,i)||balance(f)<starPrices[i])return
 medals[f].paid.push(i);remember(f);refreshGuild();showWorld(chapter)
}
function addMedals(f,j,n){
 const old=medals[f].scores[j]
 if(n<=old)return 0
 medals[f].scores[j]=n;remember(f);return n-old
}
function importMedals(d){
 medals.forEach((m,f)=>{
 const entry=d.medals?.[f]
 const old=JSON.parse(d.records[f][2]||'{}')||{}
 m.scores=m.scores.map((n,j)=>Math.max(n,entry?.scores[j]||0,clamp(Math.trunc(old[j]?.stars)||0,0,3),j<d.progress[f]?1:0))
 for(let i=0;i<7;i++)if(entry?entry.gifts[i]:d.progress[f]>=gates[i])m.gifts[i]=true
 for(const i of entry?.paid||[]){
 if(!licensed(f,i)){
 if(balance(f)>=starPrices[i])m.paid.push(i)
 else m.gifts[i]=true
 }
 }
 for(const i of entry?.edicts||[])if(!m.edicts.includes(i)&&balance(f)>=decrees[i][0])m.edicts.push(i)
 remember(f)
 })
}
function validMedals(v){
 return Array.isArray(v)&&v.length===8&&v.every(m=>Array.isArray(m?.scores)&&[14,24].includes(m.scores.length)&&m.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=3)&&Array.isArray(m.gifts)&&m.gifts.length===7&&m.gifts.every(x=>typeof x==='boolean')&&Array.isArray(m.paid)&&m.paid.every(i=>Number.isInteger(i)&&i>=2&&i<=6)&&new Set(m.paid).size===m.paid.length&&validCourt(m)&&courtCost(m)+m.paid.reduce((n,i)=>n+starPrices[i],0)<=m.scores.reduce((a,b)=>a+b,0))
}
function refreshGuild(){
 const f=faction
 guildTitle.textContent=factions[f]+' · '+balance(f)+' ★ available'
 guildList.replaceChildren()
 recruitsByRealm[f].forEach((name,i)=>{
 const b=document.createElement('button'),pic=document.createElement('canvas'),desc=document.createElement('small')
 pic.width=pic.height=110;portrait(pic.getContext('2d'),74+f*7+i,0,0,110)
 const owned=licensed(f,i)
 desc.textContent=powers[i]+' · '+(owned?'Unlocked':'Unlock · '+starPrices[i]+' ★')
 b.append(pic,document.createTextNode(name),desc)
 b.disabled=owned||balance(f)<starPrices[i];b.classList.toggle('owned',owned)
 b.onclick=()=>spendStar(i);guildList.append(b)
 })
 guildTrait.textContent=nationTraits[f]
}
function openGuild(){refreshGuild();guild.showModal()}
function specialist(u){
 trainSpecialist(u,faction)
}
function specialistPortrait(g,id,x,y,w){
 const f=Math.floor((id-74)/7),i=(id-74)%7
 if(hosts.naturalWidth){g.drawImage(hosts,i*160,f*160,160,160,x,y,w,w);return}
 g.save()
 g.filter='hue-rotate('+[48,185,10,270,-20,145,-45,60][f]+'deg) saturate(1.25)'
 portrait(g,i,x,y,w)
 g.restore()
 g.fillStyle=tones[f];g.strokeStyle='#251829';g.lineWidth=w*.022
 g.beginPath();g.moveTo(x+w*.72,y+w*.65);g.lineTo(x+w*.94,y+w*.65);g.lineTo(x+w*.94,y+w*.84);g.lineTo(x+w*.83,y+w*.94);g.lineTo(x+w*.72,y+w*.84);g.closePath();g.fill();g.stroke()
}
