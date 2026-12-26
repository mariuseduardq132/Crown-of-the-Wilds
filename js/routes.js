// One channel and one set of bridges for both the painter and path finder.
let legacyRoads=false
let channel=null,crossings=[]
const campaignStops=[
 [[16,21],[33,30],[50,17],[68,28],[84,19],[90,48],[81,76],[63,68],[46,82],[26,77],[14,51],[50,50]],
 [[15,21],[23,45],[12,70],[31,81],[48,68],[66,81],[85,70],[90,41],[79,19],[61,29],[41,17],[50,50]]
]
function legacyAtlasPoint(n,f){
 const [x,y]=campaignStops[Math.floor(n/12)][n%12]
 return [f%2?100-x:x,f%4>1?100-y:y]
}
// Painted road landmarks, clockwise from the north-west keep. The last point is the pass.
// Each border landmark has two adjacent realms, regardless of the travel direction.
const atlasRoads=[
 [[21,26],[36,30],[50,32],[81,27],[72,39],[65,51],[78,76],[67,85],[53,81],[22,80],[32,64],[23,54],[50,52]],
 [[27,29],[37,32],[51,29],[79,24],[78,40],[63,53],[81,75],[63,78],[49,78],[26,77],[36,61],[25,46],[45,52]]
]
function landmark(n,f){
 const map=Number(f>=4)
 if(!map){
  const node=wildOrders[f%4][n%12]
  const realms=[[0],[3,0],[0,1,2,3],[3,1],[1],[1],[3],[3],[3],[3,2],[2],[2]]
  return {point:wildPoint(node),realms:realms[node]}
 }
 const start=[0,3,9,6][f%4],step=(f%4===0||f%4===3?1:-1)
 const index=n%12===11?12:(start+step*(n%12)+12)%12
 const local=[[0],[0],[0,1],[1],[1],[1,3],[3],[3],[3,2],[2],[2],[2,0],[0,1,2,3]][index]
 return {point:atlasRoads[map][index],realms:local.map(i=>i+4*map)}
}
// Coordinates transcribed from the 732 × 400 campaign drawing. The four
// optional spurs are separate from the twelve legacy campaign score slots.
const wildNodes=[
 [178,125],[281,166],[368,211],[474,156],[556,112],[625,104],
 [417,243],[505,285],[574,315],[290,264],[217,304],[156,331],
 [286,102],[530,76],[520,373],[220,373]
]
const wildOrders=[
 [0,1,2,3,4,5,6,7,8,9,10,11],
 [5,4,3,2,1,0,9,10,11,6,7,8],
 [11,10,9,2,6,7,8,3,4,5,1,0],
 [8,7,6,2,9,10,11,1,0,3,4,5]
]
const wildPoint=i=>[100*wildNodes[i][0]/732,100*wildNodes[i][1]/400]
const isWilds=f=>f<4
function campaignPins(f,ch){
 if(isWilds(f,ch))return [...wildOrders[f%4],12,13,14,15].map(wildPoint)
 return Array.from({length:12},(_,i)=>landmark(ch*12+i,f).point)
}
function localRivals(n,f){
 return landmark(n,f).realms.filter(id=>id!==f)
}
// The central Wilds pin keeps its four geographic neighbours, but only the
// Monsters defend it against the three other Chapter I player factions.
function wildsMonsterDuel(n,f){
 return f>=0&&f<3&&n>=0&&n<12&&wildOrders[f]?.[n]===2
}
// Home missions defend against the nearest invader on this chapter's trail.
function campaignEnemy(n,f){
 if(wildsMonsterDuel(n,f))return 3
 for(let d=0;d<12;d++){
  for(const k of [n+d,n-d]){
   if(Math.floor(k/12)!==Math.floor(n/12))continue
   const enemy=localRivals(k,f)[0]
   if(enemy!=null)return enemy
  }
 }
 throw Error('Missing campaign rival')
}
let legacyAtlas=false,oldBorders=false
// Waterways traced on each illustration, in percent of the atlas.
const waterways=[
 [[[6,33],[20,35],[35,43],[49,51],[52,68],[40,78],[24,87],[8,90]],
 [[50,50],[61,40],[74,36],[88,24],[96,30]]],
 [[[39,100],[36,89],[41,75],[35,66],[46,52]],
 [[48,49],[61,36],[72,28],[85,32],[96,22]],
 [[74,98],[77,78],[69,69],[63,56]]]
]
function regionAt(n,f){
 const map=Number(f>=4),[x,y]=legacyAtlas?legacyAtlasPoint(n,f):landmark(n,f).point
 const town=[[18,20],[83,20],[19,73],[82,73]].some(([u,v])=>Math.hypot(x-u,y-v)<14)
 const woods=map?x<47&&y>46||x>56&&y>55:x<43&&y<50
 const ridge=Math.abs(x-50)<12||!map&&Math.abs(y-50)<9
 let flow=0,near=8
 for(const line of waterways[map])for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],dx=line[i][0]-a,dy=line[i][1]-b
  const t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1)
  const d=Math.hypot(x-a-dx*t,y-b-dy*t)
  if(d<near){near=d;flow=Math.sign(dx*dy)||1}
 }
 const lakes=map?[[59,23],[79,38],[37,77]]:[[36,26],[77,39],[31,60]]
 const lake=!legacyAtlas&&lakes.some(([u,v])=>Math.hypot(x-u,y-v)<7)
 if(lake&&!flow)flow=x<50?1:-1
 return {town,woods,ridge,flow,lake,legacy:legacyAtlas,oldBorders}
}
let region={flow:1}
// Grow the channel into a pool only where the bank has room on both sides.
function surveyLake(){
 region.pool=null
 if(!region.lake)return
 let best=0
 const points=lanes.flat()
 for(let x=48;x<=592;x+=12){
  let clearance=60
  for(const p of points){
   if(Math.abs(p.x-x)>80)continue
   clearance=Math.min(clearance,Math.hypot((p.x-x)*.64,p.y-waterY(p.x))-18)
  }
  for(const p of nodes)clearance=Math.min(clearance,Math.hypot((p.x-x)*.64,p.y-waterY(p.x))-38)
  const h=Math.min(21,clearance),score=h-Math.abs(x-320)*.007
  if(score>best){best=score;region.pool={x,h,w:h*1.55}}
 }
}
function lakeWidth(x){
 const p=region.pool
 if(!p||Math.abs(x-p.x)>=p.w)return 0
 const t=(x-p.x)/p.w
 return p.h*(1-t*t)**1.35*(.94+.06*Math.sin(8*t))
}
function riverBed(x){
 if(!region.flow)return -512
 if(session!=='Story')return (125+17*Math.sin(x/72+level)+6*Math.sin(x*3/76))*4/3
 return 166+region.flow*(x-320)*.15+18*Math.sin(x/(68+level%5*7)+level+faction)+5*Math.sin(x/28+level)
}
function waterY(x){
 if(!channel)return riverBed(x)
 const a=clamp(x,0,640),i=Math.floor(a)
 return channel[i]+(channel[i+1]-channel[i])*(a-i)
}
function surveyRiver(){
 channel=new Float32Array(642);crossings=[]
 for(let x=0;x<642;x++){
 let y=riverBed(x)
 for(const a of nodes){
 const dx=Math.abs(a.x-x)
 if(dx>=70)continue
 const s=a.y>riverBed(a.x)?1:-1
 const margin=36*(1+Math.cos(dx*Math.PI/70))*.5
 y+=s*Math.min(0,s*(a.y-y)-margin)
 }
 channel[x]=y
 }
 // Limit bank gradients so a navigable road never cuts through a steep bend.
 for(let x=1;x<642;x++)channel[x]=clamp(channel[x],channel[x-1]-.76,channel[x-1]+.76)
 for(let x=640;x>=0;x--)channel[x]=clamp(channel[x],channel[x+1]-.76,channel[x+1]+.76)
}
function bridgeFor(a,b){
 if((a.y-waterY(a.x))*(b.y-waterY(b.x))>0)return null
 const mid=(a.x+b.x)/2
 let x=mid,score=Infinity
 for(let d=-64;d<=64;d+=4){
 const px=clamp(mid+d,22,618),y=waterY(px)
 const near=crossings.find(p=>Math.abs(p.x-px)<42)
 const cost=Math.abs(d)+Math.abs(y-(a.y+b.y)*.5)*.24+
 nodes.reduce((v,n)=>v+Math.max(0,58-dist(n,{x:px,y:y+9}))*3,0)+(near?Math.abs(near.x-px)*2-12:0)
 if(cost<score){score=cost;x=px}
 }
 const shared=crossings.find(p=>Math.abs(p.x-x)<42)
 if(shared)return shared
 const p={x,y:waterY(x),angle:Math.PI/2}
 crossings.push(p);return p
}
function roadPoint(a,b,t,offset,span){
 const side=Math.sign(a.y-waterY(a.x))
 if(span&&t>=.42&&t<=.58)return {x:span.x,y:span.y+side*(.5-t)*250}
 let s=side
 if(span){
 if(t<.42){b={x:span.x,y:span.y+side*20};t/=.42}
 else{a={x:span.x,y:span.y-side*20};t=(t-.58)/.42;s=-side}
 }
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1
 const bend=offset*Math.min(19,len*.13)*(Math.sin(Math.PI*t)*.65+Math.sin(2*Math.PI*t)*.74)
 const x=a.x+dx*t-dy*bend/len,y=a.y+dy*t+dx*bend/len
 const bank=waterY(x)
 return {x,y:bank+s*Math.max(20,s*(y-bank))}
}
function walkablePoint(p){
 const x=clamp(p.x,9,631),y=clamp(p.y,10,322)
 if(!blocked[indexAt({x,y})])return {x,y}
 let best,near=Infinity
 for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
 const q=center(indexAt({x:x+j*8,y:y+k*8})),d=dist(q,p)
 if(!blocked[indexAt(q)]&&d<near){best=q;near=d}
 }
 return best||{x,y}
}
function siteAt(p){
 return nodes.find(n=>(n.tower&&Math.abs(n.x-p.x)<16&&n.y-p.y>=0&&n.y-p.y<47)||dist({x:n.x,y:n.y-9},p)<(n.castle?24:18))
}

// Prefer short, authored roads. Joining different components first preserves
// access to every site, including the optional mage tower.
// Keep the original opponent's geometry when switching the defending nation;
// the site positions, castle locations and road graph do not move.
function campaignLayoutEnemy(){
 return session==='Story'&&(typeof sideMission==='undefined'||sideMission<0)&&wildsMonsterDuel(level,faction)?localRivals(level,faction)[0]:enemy
}
function campaignBases(){
 const corners=[1,4,2,5]
 return level<2||level>=6?[0,1]:[corners[faction%4],corners[campaignLayoutEnemy()%4]]
}
// A single front perpendicular to the line between strongholds. Limit the
// opening territory without swapping isolated sites across that front.
function divideFront(){
 const [home,foe]=campaignBases(),a=nodes[home],b=nodes[foe]
 const bias=p=>dist(p,a)**2-dist(p,b)**2
 const order=nodes.filter(p=>p!==a&&p!==b).sort((p,q)=>bias(p)-bias(q))
 let count=clamp(order.filter(p=>bias(p)<0).length+1,Math.ceil(nodes.length*.33),Math.floor(nodes.length/2))
 const native=region.rivalry?[faction]:landmark(level,faction).realms
 if(!oldBorders&&native.length===1){
  const majority=Math.ceil(nodes.length*.58)
  count=native[0]===faction?majority:nodes.length-majority
 }
 a.o=1;b.o=2
 order.forEach((p,i)=>p.o=i<count-1?1:2)
}
function thinRoads(){
 const story=session==='Story'
 if(story)divideFront()
 const group=nodes.map((_,i)=>i),degree=nodes.map(()=>0),edges=[],chosen=[]
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
 const a=nodes[i],b=nodes[j],length=dist(a,b)
 const existing=links.some(([x,y])=>x===i&&y===j||x===j&&y===i)
 const bank=(a.y-waterY(a.x))*(b.y-waterY(b.x))<0
 const bypass=nodes.some(p=>p!==a&&p!==b&&dist(a,p)+dist(p,b)<length+13)
 edges.push({i,j,cost:length+(bank?34:0)+(existing?0:52)+(bypass?300:0)})
 }
 const border=e=>Number(story&&nodes[e.i].o!==nodes[e.j].o)
 // Connect each realm internally before selecting a pass between them.
 edges.sort((a,b)=>border(a)-border(b)||a.cost-b.cost)
 const room=i=>degree[i]<(nodes[i].castle||i===0?2:3)
 function add(i,j){
 chosen.push([i,j]);degree[i]++;degree[j]++
 const old=group[j]
 for(let k=0;k<group.length;k++)if(group[k]===old)group[k]=group[i]
 }
 for(const {i,j} of edges)if(group[i]!==group[j]&&room(i)&&room(j))add(i,j)
 // Close only loops that eliminate a real detour. Keep the two-gate limit.
 for(let round=0;round<(story&&!legacyRoads?Number(nodes.length>=8):nodes.length>=10?2:1);round++){
 const travel=nodes.map((_,i)=>nodes.map((_,j)=>i===j?0:Infinity))
 for(const [i,j] of chosen)travel[i][j]=travel[j][i]=dist(nodes[i],nodes[j])
 for(let k=0;k<nodes.length;k++)for(let i=0;i<nodes.length;i++)for(let j=0;j<nodes.length;j++)
 travel[i][j]=Math.min(travel[i][j],travel[i][k]+travel[k][j])
 let best=null,benefit=0
 for(const {i,j,cost} of edges){
 if(story&&nodes[i].o!==nodes[j].o&&chosen.filter(([x,y])=>nodes[x].o!==nodes[y].o).length>=2)continue
 if(story&&!legacyRoads&&(nodes[i].castle||nodes[j].castle))continue
 if(cost>335||!room(i)||!room(j))continue
 const direct=dist(nodes[i],nodes[j])
 const saving=travel[i][j]-direct*(round?2:1.55)
 if(saving<=0)continue
 const weight=saving*(nodes[i].castle||nodes[j].castle?1.4:1)/cost
 if(weight>benefit){best=[i,j];benefit=weight}
 }
 if(!best)break
 add(...best)
 }
 links=chosen
}

// Gilded route with a dark edge, direction chevrons and a destination ring.
function marchLine(start,points,hostile,alpha=1){
 if(!points.length)return
 const size=1/Math.sqrt(view.z),tone=hostile?'#ff9b66':'#ffdf89'
 c.save();c.globalAlpha=alpha;c.lineCap=c.lineJoin='round'
 c.beginPath();c.moveTo(start.x,start.y)
 for(let i=0;i<points.length-1;i++){
 const a=points[i],b=points[i+1]
 c.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)
 }
 const end=points.at(-1)
 c.lineTo(end.x,end.y)
 c.strokeStyle='#27180eda';c.lineWidth=3.1*size;c.stroke()
 c.strokeStyle=tone;c.lineWidth=1.28*size;c.stroke()
 let next=(quieterMotion.matches?10:performance.now()*.012%20)*size,prev=start
 for(const p of points){
 const len=dist(prev,p)
 while(len>0&&next<len){
 const dx=p.x-prev.x,dy=p.y-prev.y
 c.save();c.translate(prev.x+dx*next/len,prev.y+dy*next/len);c.rotate(Math.atan2(dy,dx));c.scale(size,size)
 c.beginPath();c.moveTo(-2,-2.1);c.lineTo(1,0);c.lineTo(-2,2.1)
 c.lineWidth=2.8;c.strokeStyle='#422310';c.stroke();c.lineWidth=1.5;c.strokeStyle='#fff3c0';c.stroke();c.restore()
 next+=20*size
 }
 next-=len;prev=p
 }
 c.beginPath();c.arc(end.x,end.y,5*size,0,Math.PI*2);c.strokeStyle='#261509';c.lineWidth=3*size;c.stroke();c.lineWidth=1.5*size;c.strokeStyle=tone;c.stroke()
 c.restore()
}
