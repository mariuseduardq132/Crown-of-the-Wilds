const atlasCache=new Map()
function miniature(u){
 const key=(u.skin||u.i)*2+Number(u.face>0)
 if(atlasCache.has(key))return atlasCache.get(key)
 const im=document.createElement('canvas');im.width=im.height=76
 const g=im.getContext('2d')
 g.translate(38,38);g.scale(u.face,1)
 g.shadowColor='#fff6d0';g.shadowBlur=4
 g.filter='brightness(1.2) saturate(1.16)'
 portrait(g,u.skin||u.i,-35,-35,70)
 if(sheet.naturalWidth&&folk.naturalWidth&&newArt.naturalWidth&&nationals.naturalWidth)atlasCache.set(key,im)
 return im
}
function drawRanks(){
 drawn=0
 const list=team.filter(u=>!sheltered(u)&&u.hp>0&&seen(u)).sort((a,b)=>a.y-b.y)
 const shade=Math.sin(time*.035)*1.5
 c.imageSmoothingQuality='low'
 for(let u of list){
 if(u.x+14<view.x||u.x-14>view.x+640/view.z||u.y+5<view.y||u.y-21>view.y+332/view.z)continue
 let k=colors[u.o]
 const z=u.boss?19:u.veterancy===3?8.1:7.25
 const pace=u.frozen>time?0:u.pace||0
 const walking=pace>.05,role=classOf(u),running=walking&&(u.haste>time||u.speed>=40||u.retreat)
 const beat=walking?u.gait:u.phase+time*(2.4+role*.19)
 const rise=walking?pace*(1-Math.cos(beat*2))*(running?.32:.21):Math.sin(beat)*.1
 const age=time-(u.lastAttack??-1)
 const wind=time-u.aimTime<.08&&u.cd>0?clamp(1-u.cd/.2,0,1):0
 const thrust=age<.34?Math.sin(Math.PI*(.28+.72*age/.34))**2:0
 const reach=(u.range>=28?-.38:role===2?1.55:1.04)*thrust-wind*.45
 const impact=clamp(u.hit/.15,0,1)
 let x=u.x+(u.aimX??u.face)*reach-u.face*impact*.58,y=u.y-rise+(u.aimY||0)*reach*.65
 let on=picked.has(u.id)||selected==u
 if(walking&&quality.value!=='Low'&&(list.length<100||u.id%3===0)&&Math.abs(u.y-waterY(u.x))>10){
 const puff=(time*2.2+u.phase)%1
 c.globalAlpha=.42*(1-puff);c.fillStyle=geology[landAt(u.x,u.y)][2]
 c.beginPath();c.ellipse(u.x-u.face*(2+4*puff),u.y-puff*2,1.3+puff,1+puff,0,0,7);c.fill()
 c.globalAlpha=1
 }
 c.fillStyle='#120e10a0';c.beginPath();c.ellipse(u.x+shade,u.y,z*.5,z*.17,0,0,7);c.fill()
 c.fillStyle='#0a1119';c.fillRect(u.x-z*.41,u.y-.25,z*.82,1.45)
 c.fillStyle=on?'#fff5a8':k;c.fillRect(u.x-z*.34,u.y,z*.68,on?1.2:.68)
 if(u.protect>time||u.frozen>time){
 c.strokeStyle='#abedff';c.lineWidth=.55
 c.beginPath();c.arc(x,y-z*.5,z*.64+Math.sin(beat)*.45,0,7);c.stroke()
 }
 const im=miniature(u)
 if(u.hit>0)c.globalAlpha=.72
 if(list.length>140&&view.z<1.6&&!on&&!wind&&!thrust&&u.hit<=0&&!u.veterancy){
 const step=walking?.34*Math.sin(beat):0
 c.drawImage(im,x-z/2+step,y-z,z,z)
 }else drawFighter(u,im,x,y,z,role,walking,running,beat,thrust,wind,pace,rise)
 drawn++;c.globalAlpha=1
 if(u.hp<u.max||on||u.boss){
 let w=u.boss?21:6
 c.fillStyle='#191523';c.fillRect(x-w*.5,y-z-.5,w,1.05)
 c.fillStyle=u.frozen>time?'#ceffff':k;c.fillRect(x-w*.5,y-z-.5,w*u.hp/u.max,.7)
 }
 }
 drawBadges()
 c.imageSmoothingQuality=quality.value==="Ultra"?"high":quality.value.toLowerCase()
}
let badges=[]
function badgeAt(p){
 return badges.find(b=>b.unit.o===1&&b.unit.hp>0&&team.includes(b.unit)&&b.site===(sheltered(b.unit)?b.unit.inside:null)&&dist(b,p)<10)
}
function drawBadges(){
 const groups=new Map(),living=new Map(),bodies=new Set()
 badges=[]
 for(const u of team){
 if(u.hp<=0)continue
 living.set(u.squad,(living.get(u.squad)||0)+1)
 if(!seen(u))continue
 if(!sheltered(u)){
 const tile=Math.round(u.x/10)+Math.round((u.y-4)/10)*84
 bodies.add(tile)
 }
 const key=u.squad+'/'+u.inside
 let b=groups.get(key)
 if(!b){
 b={unit:u,site:sheltered(u)?u.inside:null,x:0,y:Infinity,count:0,active:false}
 groups.set(key,b)
 }
 b.count++;b.x+=u.x;b.y=Math.min(b.y,u.y);b.active||=picked.has(u.id);if((u.veterancy||0)>(b.unit.veterancy||0))b.unit=u
 }
 const occupied=new Set()
 for(const b of groups.values()){
 const u=b.unit,site=nodes[b.site]
 const base=site?bannerPoint(site):{x:b.x/b.count,y:b.y-21}
 const left=view.x+10,right=view.x+640/view.z-10,top=view.y+10,bottom=view.y+332/view.z-10
 if(base.x<left-25||base.x>right+25||base.y<top-36||base.y>bottom+14)continue
 b.x=clamp(base.x,left,right);b.y=clamp(base.y,top,bottom)
 let fallback=null
 for(let n=0;n<40;n++){
 const x=clamp(base.x+(n%5===0?0:(n%5%2?1:-1)*Math.ceil(n%5/2)*21),left,right)
 const row=Math.floor(n/5)
 const offset=site?(base.y<166?row:-row):(row%2?-1:1)*Math.ceil(row/2)
 const y=clamp(base.y+offset*20,top,bottom)
 const k=Math.round(x/10)+Math.round(y/10)*84
 if(occupied.has(k))continue
 if(!fallback)fallback={x,y,k}
 if(!site&&neighborOffsets.some(d=>bodies.has(k+d)))continue
 fallback={x,y,k};break
 }
 if(fallback){
 b.x=fallback.x;b.y=fallback.y
 for(const d of neighborOffsets)occupied.add(fallback.k+d)
 }
 b.fraction=Math.min(1,living.get(u.squad)/(u.initialSize||squadSize(u)))
 badges.push(b)
 c.save();c.translate(b.x,b.y)
 insignia(b,u);c.restore()
 }
}
function inspectTroops(p){
 if(!team||game.hidden||drag)return
 const b=badgeAt(p)||badges.find(b=>dist(b,p)<10)
 const u=b?.unit||field.find(v=>!sheltered(v)&&dist(v,p)<6&&seen(v))
 map.title=u?(u.title||roster[u.i]||'Guard')+' · '+className(u)+' · Lv '+(1+(u.veterancy||0))+' · '+(u.drill||0)+' XP · '+counters[classOf(u)]+(u.o===2?' · Enemy':sheltered(u)?' · Select this squad':' · Select squad'):''
}
map.addEventListener('pointermove',e=>inspectTroops(cursor(e)))
