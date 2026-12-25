// Slot positions are map geometry, not part of the save.
let lots=[],chosenLot=null
const parcelCount=a=>a.castle?3:2
const built=(a,id)=>a.plots?a.plots.reduce((n,v)=>n+Number(v===id),0):Number(a.build===id)
const plotCosts=[[100],[100],[150],[100],[350],[100]]
const squadLimit=(side=1,nation=null)=>4+nodes.reduce((n,a)=>n+(a.o===side&&operational(a)&&(nation==null||architecture(a)===nation)?built(a,5):0),0)
function squadCount(side=1,nation=null){
 const ids=new Set()
 for(const u of team)if(u.o===side&&u.hp>0&&(nation==null||(u.banner??enemy)===nation))ids.add(u.squad)
 return ids.size
}
function layoutPlots(){
 lots=[];chosenLot=null
 const roads=new Map()
 for(const lane of lanes)for(const p of lane){
  const k=Math.floor(p.x/24)+32*Math.floor(p.y/24)
  if(!roads.has(k))roads.set(k,[])
  roads.get(k).push(p)
 }
 function onRoad(p){
  const k=Math.floor(p.x/24)+32*Math.floor(p.y/24)
  for(const offset of [-33,-32,-31,-1,0,1,31,32,33]){
   const points=roads.get(k+offset)
   if(points&&points.some(q=>(q.x-p.x)**2+(q.y-p.y)**2<484))return true
  }
  return false
 }
 for(const a of nodes){
 const total=parcelCount(a)
 for(let slot=0;slot<total;slot++){
 let best=null,low=Infinity
 for(const r of [a.castle?46:38,50,56]){
 for(let j=0;j<24;j++){
 const t=Math.PI*j/12
 const p={a,slot,x:a.x+r*Math.cos(t),y:a.y+r*.86*Math.sin(t)}
 if(p.x<13||p.x>627||p.y<25||p.y>318)continue
 let cost=r*.25+Math.abs(p.y-a.y)*.15
 if(Math.abs(p.y-waterY(p.x))<21)cost+=500
 if(Math.abs(p.x-a.x)<27)cost+=220
 if(dist(p,bannerPoint(a))<24)cost+=250
 for(const b of nodes)if(b!==a){
 const d=dist(p,{x:b.x,y:b.y-9})
 cost+=Math.max(0,44-d)*14
 }
 for(const q of lots)cost+=Math.max(0,28-dist(p,q))*45
 if(cost>=low)continue
 if(onRoad(p))cost+=140
 if(cost<low){low=cost;best=p}
 }
 }
 if(best)lots.push(best)
 }
 }
}
function emptySlot(a){return lots.find(p=>p.a===a&&a.plots[p.slot]<0)}
function selectedSlot(a){return chosenLot?.a===a&&a.plots[chosenLot.slot]<0?chosenLot:emptySlot(a)}
let hoverLot=null
const lotAt=p=>lots.find(q=>q.a.o===1&&operational(q.a)&&Math.hypot(q.x-p.x,q.y-5-p.y)<11)
function selectPlot(p){
 const lot=lotAt(p)
 if(!lot)return false
 sel=nodes.indexOf(lot.a);openMarket(lot.a);chosenLot=lot;selectUnits([]);mode='Build';dirty=true;ui();return true
}
function houseArt(g,x,y,w){
 if(cottage.naturalWidth){g.drawImage(cottage,x,y,w,w);return}
 g.save();g.translate(x,y);g.scale(w/24,w/24)
 g.strokeStyle='#492c18';g.lineWidth=.85;g.lineJoin='round'
 function face(color,...v){
 g.beginPath();for(let j=0;j<v.length;j+=2)g.lineTo(v[j],v[j+1])
 g.closePath();g.fillStyle=color;g.fill();g.stroke()
 }
 face('#bb935b',3,12,14,9,21,11,21,19,12,22,3,19)
 face('#f0d195',3,12,8,7,13,14,13,22,3,19)
 face('#963829',1,13,7,4,16,2,23,11,13,15,7,7)
 face('#dd733b',7,4,16,2,23,11,13,15)
 for(let j=0;j<3;j++){g.beginPath();g.moveTo(9+j*2,6+j*2);g.lineTo(17+j*2,4+j*2);g.stroke()}
 g.fillStyle='#563420';g.fillRect(6,14,4,6);g.fillRect(15,15,4,4)
 g.fillStyle='#ffdc77';g.fillRect(16,16,2,2)
 g.restore()
}
// Bake local soil and gravel into the perimeter once per biome.
const yardFrames=new Map()
function yardFrame(realm){
 if(yardFrames.has(realm))return yardFrames.get(realm)
 const img=document.createElement('canvas')
 img.width=224;img.height=160
 const g=img.getContext('2d'),soil=geology[realm]
 g.scale(8,8);g.translate(14,14)
 g.filter='brightness(88%) saturate(82%)'
 g.drawImage(worksite,-13,-12,26,17.4)
 g.filter='none'
 // Remove the hard sandy outline but retain the stakes and timber above it.
 g.save();g.translate(0,-3.8);g.scale(13,9.3)
 const edge=g.createRadialGradient(0,0,.49,0,0,1)
 edge.addColorStop(0,'black');edge.addColorStop(.49,'#000e');edge.addColorStop(1,'#0000')
 g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(-2,-2,4,4);g.restore()
 g.globalCompositeOperation='source-atop'
 const tint=g.createLinearGradient(0,-11,0,5)
 tint.addColorStop(0,soil[1]+'24');tint.addColorStop(.55,soil[0]+'38');tint.addColorStop(1,soil[2]+'a8')
 g.fillStyle=tint;g.fillRect(-14,-14,28,20)
 g.globalCompositeOperation='source-over'
 for(let j=0;j<37;j++){
 const t=j*2.4,r=1+.09*Math.sin(j*32)
 g.fillStyle=soil[j%3]+'68'
 g.beginPath();g.ellipse(10.8*r*Math.cos(t),-1+4.8*r*Math.sin(t),.27+j%4*.14,.25+j%3*.08,0,0,7);g.fill()
 }
 yardFrames.set(realm,img)
 return img
}
function drawPlots(){
 const moving=!quieterMotion.matches,now=moving?performance.now()/1000:0
 for(const p of lots){
 const {a,x,y,slot}=p
 if(!a.o||!operational(a))continue
 const id=a.plots[slot],active=p===hoverLot||mode==='Build'&&nodes[sel]===a&&p===selectedSlot(a)
 const beat=moving?Math.sin(now*3+x):0
 c.save();c.translate(x,y)
 function oval(x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()
 }
 softSpot(c,1,-1,13,6,'#392417cb')
 if(id<0){
 if(worksite.naturalWidth)c.drawImage(yardFrame(architecture(a)),-14,-14,28,20)
 if(a.o!==1){c.restore();continue}
 c.translate(0,-5.7+.28*beat);c.scale(.81,.81)
 if(active)c.scale(1.18,1.18)
 // Small painted marker inside the foundation, independent of the hit area.
 c.lineJoin='round'
 c.beginPath();c.moveTo(-2.8,0);c.lineTo(2.8,0);c.moveTo(0,-2.8);c.lineTo(0,2.8)
 c.lineWidth=3.1;c.strokeStyle='#44220e';c.stroke()
 c.lineWidth=1.8;c.strokeStyle=active?'#fffbd9':'#ffe289';c.stroke()
 }else{
 const t=moving&&p.placed!=null?Math.min(1,Math.max(0,(time-p.placed)*1.8)):1
 if(t<1){
 for(let j=0;j<9;j++)oval((j-4)*3*t,-Math.sin(Math.PI*t)*(2+j%3),2*(1-t),1.6*(1-t),'#f4cb85aa')
 c.scale(.8+.2*t,.3+.7*t+.22*Math.sin(Math.PI*t))
 }
 if(id===5)houseArt(c,-12,-19,24)
 else tile(c,id,0,-13,-21,26)
 if(moving&&t===1){
 for(let j=0;j<3;j++){
 const f=(now*.55+j/3+x)%1
 c.globalAlpha=Math.sin(f*Math.PI)*.68
 if(id===5||id===0)oval((id===5?-6:-5)+2*Math.sin(f*4+x),-18-f*10,.6+f*1.6,.8+f*1.3,'#fff2dc')
 if(id===3)oval(Math.sin(f*8+x)*5,-15-f*11,.72,.95,'#ffd3ff')
 if(id===2)oval(6+j,-3-f*6,.5,.75,'#fff5b4')
 if(id===1)oval(3+f*7,-6-Math.sin(f*3)*3,.6,.35,'#ffd786')
 }
 }
 }
 c.restore()
 }
}

function placeBuilding(a,id,slot){
 if(id===4){a.tier=2;a.n+=a.cap;a.cap*=2}
 else{a.plots[slot.slot]=id;slot.placed=time}
 a.rebuilt=time+2
}
