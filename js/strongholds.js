let oldLayout=false
const marchRate=.58
const siteName=a=>a.tower?'Mage Tower':a.castle?'Castle':'Village'
const operational=a=>a&&!a.ruin&&!a.rebuilding
const allows=(a,i,realm=false)=>operational(a)&&(realm&&i>=2?i<=3&&a.tier>=i:a.castle||(a.tower?!realm&&[0,2,5,6].includes(i):realm?i===0:i<=2))
const unlockedAt=(a,i)=>available(i)
function expandMap(){
 if(oldLayout)return
 for(let a of nodes){
 a.x=clamp(240+(a.x-240)*1.13,36,444)
 a.y=clamp(133+(a.y-133)*1.16,58,217)
 }
 // Separate short links while keeping campaign indices and objectives intact.
 for(let k=0;k<14;k++)for(let i=0;i<nodes.length;i++)for(let b of nodes.slice(i+1)){
 const a=nodes[i],d=dist(a,b)
 if(d>=80)continue
 const dx=(d?(a.x-b.x)/d:1)*(80-d)*.5,dy=(d?(a.y-b.y)/d:0)*(80-d)*.5
 a.x=clamp(a.x+dx,36,444);a.y=clamp(a.y+dy,58,217)
 b.x=clamp(b.x-dx,36,444);b.y=clamp(b.y-dy,58,217)
 }
 let best=-Infinity,spot
 for(let x=45;x<440;x+=10)for(let y=64;y<=215;y+=10){
 if(Math.abs(y-waterY(x*4/3)*.75)<22)continue
 const score=Math.min(...nodes.map(n=>dist(n,{x,y})))-Math.abs(x-240)*.13
 if(score>best){best=score;spot={x,y}}
 }
 let near=nodes.map((a,i)=>({i,d:dist(a,spot)})).sort((a,b)=>a.d-b.d)
 for(const p of near.slice(0,2))links.push([nodes.length,p.i])
 nodes.push({...spot,castle:false,tower:true,o:0,n:20})
}
function ruin(a,u){
 if(session==='Story'&&a.o===1&&!a.castle&&!a.tower)state.villageLost=true
 a.culture=architecture(a)
 Object.assign(a,{o:0,n:0,pressure:0,ruin:true,rebuilding:false,claim:u.o,occupation:0,extra:[],plots:Array(parcelCount(a)).fill(-1),build:-1,tier:1,cap:a.castle?48:a.tower?32:24})
 pulse(a,'Breached','#ffbf71')
 if(nodes[sel]===a)sel=null
 dirty=true
}
const occupies=(u,a)=>dist(a,u)<(a.castle?44:37)
// A capture ends the siege order. Walk the occupation force in through
// the gate, including ranged units outside the normal entry radius.
function recallCrew(a){
 const site=nodes.indexOf(a)
 const squads=new Set()
 for(const u of team){
  if(u.hp<=0||u.o!==a.o)continue
  if(u.inside===site||u.dest===a||u.post===site||
    (!sheltered(u)&&!u.dest&&u.post==null&&occupies(u,a)))squads.add(u.squad)
 }
 for(const u of team){
  if(!squads.has(u.squad)||u.o!==a.o||u.hp<=0||sheltered(u))continue
  if(u.dest&&u.dest!==a||u.post!=null&&u.post!==site)continue
  u.post=null;u.company=0;u.assaultSince=0;u.detour=0;u.retreat=false
  u.home=null;u.dest=a;u.reinforce=true
  u.path=straight(u,a)&&dist(u,a)<60?[a]:astar(u,a)
 }
}
function rebuild(dt){
 for(const a of nodes){
 a.mending=false
 if(a.attacker===a.o)a.pressure=0
 if(a.pressure>0){
 if(!field.some(u=>u.o===a.attacker&&u.hp>0&&dist(a,u)<=Math.max(60,u.range||0)))a.pressure=0
 // Full pressure breaks an outpost sooner than a defended keep.
 const duration=(a.castle?7:a.tower?5.5:4.5)*(session==='Tutorial'?1:(a.castle?1.5:1.25)*(1+.12*((a.tier||1)-1)))
 const loss=Math.min(a.pressure,dt*a.cap/(duration*(a.attacker===1&&decree(4)?.75:1)))
 a.pressure-=loss;a.n-=loss
 if(a.n<=0)ruin(a,{o:a.attacker})
 }
 if(a.ruin){
 let side=0,claimant=null
 for(const u of field)if(u.hp>0&&occupies(u,a)){side|=u.o;claimant=u}
 a.contested=!!(side&(side-1))
 if(!side||a.contested)continue
 if(a.claim!==side){a.claim=side;a.occupation=0}
 a.occupation+=dt
 if(a.occupation<2.5)continue
 if(side>1)a.realm=state.realms?.[side]?.nation??claimant.banner??enemy
 Object.assign(a,{ruin:false,attacker:null,hitAt:null,volley:0,rebuilding:true,o:side,n:1,repair:0})
 if(side===1&&sel==null)sel=nodes.indexOf(a)
 captureBonus(a,side)
 recallCrew(a)
 pulse(a,'Captured',colors[side]);dirty=true
 }else if(a.rebuilding){
 if(a.pressure>0||a.hitAt!=null&&time-a.hitAt<2.6)continue
 const crew=defenders(a).length?1:.35
 const amount=dt*crew*(a.o===1&&decree(1)?1.3:1)/(a.castle?12:8)
 a.n=Math.min(a.cap,a.n+(a.cap-1)*amount);a.repair=a.n/a.cap
 if(a.repair>=1){a.rebuilding=false;recallCrew(a);dirty=true;pulse(a,'Restored',colors[a.o])}
 }else if(a.o&&a.n<a.cap&&!a.pressure&&!(time-a.hitAt<1.5)&&team.some(u=>u.hp>0&&u.o===a.o&&nodes[u.inside]===a)){
 // Ordinary repairs preserve the settlement's level, income and build slots.
 const duration=a.castle?20:a.tower?16:14
 a.n=Math.min(a.cap,a.n+dt*a.cap*(a.o===1&&decree(1)?1.3:1)/duration)
 a.mending=a.n<a.cap
 if(!a.mending){dirty=true;pulse(a,'Restored',colors[a.o])}
 }
 }
}
function siegePosition(u,a){
 const radius=(a.castle?31:24)+(u.range>=28?8:0)
 const index=u.ring??u.id
 for(let j=0;j<12;j++){
 const t=(index+j)*2.399963
 const p={x:a.x+Math.cos(t)*radius,y:a.y+Math.sin(t)*radius*.84}
 if(p.x>6&&p.x<634&&p.y>10&&p.y<326&&!blocked[indexAt(p)])return p
 }
 return a
}
function besiege(u,a,dt){
 if(a.o===u.o)return
 // Leave the siege ring to fight the other occupiers without losing the order.
 if(a.ruin&&a.contested){
 const rival=nearest(u,100,a)
 if(rival){
 u.detour=0
 u.path=[straight(u,rival)?rival:passage(u,rival)]
 soldierStep(u,dt)
 return
 }
 }
 const d=dist(u,a)
 // Fire from the approach road. Move onto the site only after the breach.
 if(!a.ruin&&u.range>=28&&d<=u.range){
 readyStrike(u,a)
 return
 }
 const p=siegePosition(u,a)
 const reach=u.range>=28?u.range:(a.castle?36:29)
 if(!u.assaultSince)u.assaultSince=time
 // Strike on contact, then spread around the walls between swings.
 if(!a.ruin&&d<=reach)readyStrike(u,a)
 if(d>reach||a.ruin&&!occupies(u,a)||dist(u,p)>5&&time-u.assaultSince<4){
 u.path=[straight(u,p)?p:passage(u,p)]
 soldierStep(u,dt)
 }

}
function drawTower(a){
 c.save();c.translate(a.x,a.y)
 const stone=c.createLinearGradient(-13,0,13,0)
 ;['#31283f','#9a8b97','#e9d8bd','#ac95a2','#514566','#29253d'].forEach((k,i)=>stone.addColorStop(i/5,k))
 const poly=(fill,...pts)=>{
 c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 c.closePath();c.fillStyle=fill;c.strokeStyle='#2e2139';c.lineWidth=.55;c.fill();c.stroke()
 }
 function roof(x,y,r,h){
 const hues=['#322447','#664584','#a57bb8','#744798','#553176','#422a66','#29213f']
 for(let j=0;j<7;j++){
 let t=j*Math.PI/7,b=(j+1)*Math.PI/7
 poly(hues[j],x,y-h,x-r*Math.cos(t),y+Math.sin(t)*2,x-r*Math.cos(b),y+Math.sin(b)*2)
 }
 c.strokeStyle='#f6cc78';c.lineWidth=.85;c.beginPath();c.ellipse(x,y,r,2,0,0,Math.PI);c.stroke()
 }
 function arch(x,y,w,h,k){
 c.fillStyle=k;c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w,y-h*.65);c.quadraticCurveTo(x-w,y-h*.88,x,y-h);c.quadraticCurveTo(x+w,y-h*.88,x+w,y-h*.65);c.lineTo(x+w,y);c.fill()
 }
 c.fillStyle='#201824a8';c.beginPath();c.ellipse(3,0,20,5,0,0,7);c.fill()
 poly(stone,-15,2,-11,-8,-10,-27,10,-27,11,-8,15,2)
 for(let j=0;j<7;j++){
 let y=-25+j*3.7
 c.fillStyle='#34264169';c.fillRect(-10,y,20,.43)
 for(let x=-10+j%2*3;x<10;x+=6)c.fillRect(x,y,.4,3.8)
 }
 for(let y of [-26,-15,-4]){
 c.fillStyle='#392d47';c.fillRect(-12,y,24,2.4)
 c.fillStyle='#c39855';c.fillRect(-12,y,24,1.2)
 c.fillStyle='#ffe2a2';c.fillRect(-8,y,10,.5)
 }
 for(let x of [-7,0,7]){
 arch(x,-16,1.95,7,'#251637');arch(x,-17,.95,5,'#8feeff')
 }
 roof(0,-27,14,17)
 for(let x of [-12,12]){
 const g=c.createLinearGradient(x-4,0,x+4,0)
 g.addColorStop(0,'#493951');g.addColorStop(.4,'#c7af9a');g.addColorStop(1,'#30243e')
 c.fillStyle=g;c.fillRect(x-4,-13,8,15);roof(x,-14,5.5,10)
 arch(x,-5,1.25,5,'#271a47');arch(x,-6,.62,3,'#77f1f8')
 }
 arch(0,3,5.7,15,'#cb9d52');arch(0,3,4.7,14,'#2d2043')
 c.shadowColor='#69dfff';c.shadowBlur=10
 arch(0,2,3.5,11,'#6646b2');arch(0,2,2,9,'#94ecfb')
 let y=-46+Math.sin(time*2)*.85
 poly('#78dafa',0,y-5,3,y,0,y+4,-3,y);poly('#efffff',0,y-5,0,y+4,-3,y)
 c.restore()
}
function scaffolding(a,w){
 c.save();c.translate(a.x,a.y)
 const h=w*(a.mending?.15+.28*a.n/a.cap:.4+a.repair*.49)
 c.lineWidth=1.6;c.strokeStyle='#593822'
 for(let i=-1;i<=1;i++){
 c.beginPath();c.moveTo(i*w*.42,2);c.lineTo(i*w*.42,-h);c.stroke()
 }
 for(let y=0;y<h;y+=8){
 c.fillStyle='#603e26';c.fillRect(-w*.48,-y,w*.96,2)
 c.fillStyle='#ebba72';c.fillRect(-w*.48,-y,w*.96,.7)
 }
 for(let j=0;j<9;j++){
 c.fillStyle='#ffe994';c.fillRect(Math.sin(j*8)*w*.45,-((time*12+j*4)%h),1,1.4)
 }
 c.restore()
}
function drawRubble(a){
 c.save();c.translate(a.x,a.y)
 for(let i=0;i<24;i++){
 c.fillStyle=['#382c29','#766153','#aa9077'][i%3]
 c.fillRect(Math.sin(i*9)*13,-(i%5)*2,5,3)
 }
 for(let i=0;i<7;i++){
 c.fillStyle=i%2?'#ff8b38':'#4c45468c';c.beginPath()
 c.arc(Math.cos(i*2)*10,-6-(time*8+i*4)%19,i%2?1.6:4,0,7);c.fill()
 }
 c.restore()
}
