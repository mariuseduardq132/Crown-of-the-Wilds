// The same training and purchase rules apply to both sides.
const siegeNames=['Oakheart','Frostglass','Sunclaw','Voidfang','Ironforge','Tidecall','Embermaw','Starfall']
const siegeStats=[[54,15,76,19],[42,14,86,18],[46,15,73,23],[48,17,70,19],[49,12,71,16],[34,11,79,22],[38,14,74,16],[39,11,81,20]]
const siegeAtlas=new Image()
siegeAtlas.onload=()=>{atlasCache.clear();stationed.dataset.key='';dirty=true;if(typeof loop==="function")loop.still=false}
siegeAtlas.fetchPriority="low"
siegeAtlas.src='assets/models/units/catapults.webp'
function siegeSprite(g,n,x,y,w){
 if(!siegeAtlas.naturalWidth)return
 const dx=siegeAtlas.naturalWidth/4,dy=siegeAtlas.naturalHeight/2
 g.drawImage(siegeAtlas,n%4*dx,Math.floor(n/4)*dy,dx,dy,x,y,w,w)
}
function siegeRecruit(a,n){
 const [hp,atk,range,speed]=siegeStats[n]
 const u=spawn(a,6,hp)
 return Object.assign(u,{engine:true,nation:n,role:3,skin:140+n,title:siegeNames[n]+' Catapult',atk,range,speed})
}
const tierCost=a=>[0,240,390,0][a.tier]
const tierMark=['','I','II','III']
const recruitBoost=tier=>1+.12*(tier-1)
// Purchase only. Transfers, repairs and returning defenders keep their original tier.
function equipRecruit(u,a){
 if(u.trainingTier!=null)return
 u.trainingTier=a.tier
 const boost=recruitBoost(a.tier)
 u.max=u.hp=Math.round(u.max*boost)
 u.atk*=boost
 // The chapter difficulty bonus applies once to recruited opponents only.
 // A loaded unit keeps the max/attack it had when its company was paid for.
 if(typeof session!=='undefined'&&typeof faction!=='undefined'&&typeof level!=='undefined'&&session==='Story'&&faction<4&&level<12&&u.o>1){
  const scale=1+([0,.03,.06,.10,.14][difficulty.selectedIndex]||0)
  u.max=u.hp=Math.round(u.max*scale);u.atk*=scale
 }
}
function improveSite(a){
 if(!operational(a)||a.tier>=3)return
 a.tier++;a.rebuilt=time+2
 const walls=a.castle?24:a.tower?16:12
 a.cap+=walls;a.n+=walls
 dirty=true
}
function buyTier(a,budget,key){
 if(!a||!a.o||!operational(a)||a.tier>=3||!(budget[key]>=tierCost(a)))return
 budget[key]-=tierCost(a)
 improveSite(a)
 return true
}
const upgradeBtn=document.createElement('button')
upgradeBtn.id='upgradeSite'
upgradeBtn.onclick=()=>{
 const a=marketSite
 if(a?.o!==1||paused||end||!buyTier(a,stock,0))return
 cue(3);mode='Recruit';run=true;ui()
}
const squadCard=document.createElement('div')
squadCard.id='squadCard';squadCard.hidden=true
squadCard.innerHTML='<canvas width="96" height="96"></canvas><div><strong></strong><meter min="0" max="1"></meter><small></small></div>'
map.parentElement.append(squadCard)
function showSquad(group){
 squadCard.hidden=!group.length
 if(!group.length)return
 const u=group[0],mixed=group.some(v=>v.skin!==u.skin||v.i!==u.i||troopTitle(v)!==troopTitle(u))
 let hp=0,max=0,attack=0,range=0,low=3,high=1
 for(const v of group){
 const tier=v.trainingTier||1
 low=Math.min(low,tier);high=Math.max(high,tier)
 hp+=v.hp;max+=v.max;attack+=v.atk;range=Math.max(range,v.range)}
 const canvas=squadCard.firstChild,g=canvas.getContext('2d')
 g.clearRect(0,0,96,96);portrait(g,u.skin||u.i,0,0,96,typeof wildsUnitArt==='function'&&wildsUnitArt(u)>=0)
 const box=squadCard.lastChild
 box.firstChild.textContent=(mixed?'Mixed force':troopTitle(u))+' · '+Math.ceil(hp)+'/'+max
 box.children[1].value=hp/max
 box.lastChild.textContent='ATK '+attack.toFixed(1)+'  ·  RNG '+range+'  ·  Tier '+tierMark[low]+(low===high?'':'–'+tierMark[high])
 squadCard.title='Combined attack · Longest range · Training tier'
}
