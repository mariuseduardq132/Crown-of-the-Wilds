// Slot positions are map geometry, not part of the save.
let lots=[],chosenLot=null
const parcelCount=a=>a.castle?3:2
const built=(a,id)=>a.plots?a.plots.reduce((n,v)=>n+Number(v===id),0):Number(a.build===id)
const squadLimit=()=>4+owned().reduce((n,a)=>n+(operational(a)?built(a,5):0),0)
function squadCount(){
 const ids=new Set()
 for(const u of team)if(u.o===1&&u.hp>0)ids.add(u.squad)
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
function selectPlot(p){
 const lot=lots.find(q=>q.a.o===1&&operational(q.a)&&dist({x:q.x,y:q.y-5},p)<11)
 if(!lot)return false
 sel=nodes.indexOf(lot.a);chosenLot=lot;selectUnits([]);mode='Build';dirty=true;ui();return true
}
function houseArt(g,x,y,w){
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
function drawPlots(){
 for(const p of lots){
 const {a,x,y,slot}=p
 if(a.o!==1||!operational(a))continue
 const id=a.plots[slot],active=mode==='Build'&&nodes[sel]===a&&p===selectedSlot(a)
 c.save();c.translate(x,y)
 c.fillStyle=active?'#ba8739':'#946739';c.strokeStyle=active?'#fff39c':'#f1cb85';c.lineWidth=active?1.4:.75
 c.beginPath();c.ellipse(0,1,9,5.6,0,0,7);c.fill();c.stroke()
 if(id<0){
 c.fillStyle='#482c17';c.fillRect(-3,-8,2,9);c.fillRect(1,-8,2,9)
 c.fillStyle=active?'#9b4a1f':'#593720';c.fillRect(-6,-11,12,10);c.strokeRect(-6,-11,12,10)
 c.fillStyle='#fff0bb';c.fillRect(-3,-6.8,6,1.6);c.fillRect(-.8,-9,1.6,6)
 }else if(id===5)houseArt(c,-11,-16,22)
 else tile(c,id,0,-12,-18,24)
 c.restore()
 }
}
