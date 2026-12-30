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
// Far Shores display-only atlas coordinates from the annotated 1352 × 762
// map. The four circled approaches are the starts; the other 19 pink marks
// are mission locations. The existing central flag is not a new location.
// Keep landmark()/regionAt()/campaignEnemy() above/below unchanged: these
// pins are presentation, not combat geography or saved mission identifiers.
const shoreNodes=[
 [368,213],[569,210],[598,65],[681,42],[805,23],[824,207],
 [935,167],[1086,158],[1163,164],[1288,130],[1091,307],
 [1298,434],[1235,522],[957,522],[1095,723],[928,672],
 [912,410],[576,404],[530,581],[475,735],[187,642],[362,552],[274,363]
]
// Red trail centrelines, including the dashed gaps along the painted roads.
// Northern volcanic coast is a terminal spur, not a shortcut across the sea.
const shoreAtlasPaths=[
 [0,1,'M368 213 C408 207 437 213 466 208 Q484 233 515 228 T569 210'],
 [1,2,'M569 210 C599 196 626 174 629 144 Q631 133 649 130 C643 117 612 104 600 92 Q591 78 598 65'],
 [5,3,'M824 207 C795 188 777 149 776 113 Q779 89 782 73 C759 66 742 65 725 56 Q701 43 681 42'],
 [3,4,'M681 42 Q705 53 723 53 C749 46 773 27 805 23'],
 [5,10,'M824 207 C850 219 874 228 899 241 Q922 261 944 260 C972 256 1006 264 1035 278 Q1065 296 1091 307'],
 [10,8,'M1091 307 Q1125 288 1142 266 C1120 251 1139 220 1155 203 Q1170 183 1163 164'],
 [8,7,'M1163 164 Q1147 153 1122 155 T1086 158'],
 [7,6,'M1086 158 C1057 151 1039 150 1016 153 Q972 145 935 167'],
 [8,9,'M1163 164 Q1177 137 1196 126 C1224 120 1260 122 1288 130'],
 [10,16,'M1091 307 C1070 326 1043 344 1010 361 Q971 383 954 399 T912 410'],
 [16,17,'M912 410 C878 396 853 382 831 370 Q808 378 784 377 C755 376 722 369 706 354 Q652 376 576 404'],
 [17,18,'M576 404 C602 419 618 440 628 460 Q610 483 592 500 C590 532 567 566 530 581'],
 [18,21,'M530 581 C506 581 472 576 445 569 Q405 548 362 552'],
 [18,19,'M530 581 Q539 605 551 631 C534 647 479 643 442 652 Q412 659 405 678 C421 699 453 718 475 735'],
 [19,20,'M475 735 Q449 715 418 704 C382 687 350 696 325 684 C278 667 236 647 187 642'],
 [18,22,'M530 581 Q488 573 460 550 C450 524 429 503 405 485 Q367 454 336 424 C315 397 296 379 274 363'],
 [22,0,'M274 363 Q236 353 236 331 C233 312 247 281 263 265 Q308 243 339 234 L368 213'],
 [16,13,'M912 410 Q946 416 974 439 C950 459 921 473 899 505 Q867 538 850 575 L850 600 C884 575 927 548 957 522'],
 [13,12,'M957 522 C1009 513 1068 518 1115 515 S1194 516 1235 522'],
 [12,11,'M1235 522 Q1251 489 1271 476 C1284 469 1298 454 1298 434'],
 [12,14,'M1235 522 C1277 515 1291 540 1272 570 Q1258 598 1231 613 C1200 630 1220 660 1191 680 Q1150 712 1095 723'],
 [13,15,'M957 522 C941 547 918 574 937 591 Q950 605 972 606 C994 608 1001 623 986 640 Q982 654 1002 661 C987 674 947 673 928 672']
]
// A connected 12-location trail for each faction. The two legacy chapters
// revisit these same places (missions 1–12 and 13–24); no new score slots.
// A branch attaches to the most recently visited adjacent location, so
// discovery can retrace a revealed route instead of cutting over terrain.
const shoreOrders=[
 [0,1,2,22,18,21,17,16,10,5,3,4],
 [7,6,8,9,10,5,3,4,16,13,12,11],
 [21,18,19,20,22,0,1,2,17,16,13,15],
 [13,12,11,14,15,16,17,18,21,22,0,10]
]
const shorePoint=i=>[100*shoreNodes[i][0]/1352,100*shoreNodes[i][1]/762]
function shoreRoutePaths(f){
 const order=shoreOrders[f-4]
 return order.slice(1).map((id,i)=>{
  let edge
  for(let k=i;k>=0&&!edge;k--){
   const parent=order[k]
   edge=shoreAtlasPaths.find(([a,b])=>a===parent&&b===id||b===parent&&a===id)
  }
  if(!edge)throw Error('Disconnected Far Shores atlas trail')
  return [order.indexOf(edge[0]),order.indexOf(edge[1]),edge[2]]
 })
}
// These are display orders only. The original wildOrders feed landmark(),
// regionAt(), and the road survey, so old saves and 192 battle layouts stay put.
const wildFinalAtlasOrders=[
 [0,1,2,3,4,5,9,10,11,6,7,8],
 [5,4,3,2,1,0,9,10,11,6,7,8],
 [11,10,9,2,3,4,5,1,0,6,7,8],
 [8,7,6,2,9,10,1,3,4,0,5,11]
]
const wildDisplayOrder=(f,ch=0)=>ch===0?wildFinalAtlasOrders[f%4]:wildOrders[f%4]
function royalOpponent(j,f){return f>=0&&f<3&&j===11?3:f===3&&j>=9&&j<=11?j-9:null}
const isWilds=f=>f<4
function campaignPins(f,ch){
 if(isWilds(f,ch))return [...wildDisplayOrder(f,ch),12,13,14,15].map(wildPoint)
 return shoreOrders[f-4].map(shorePoint)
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
 if(!region.lake){
  // A quiet bend can also host a small natural river-fed lake, but only
  // on an ordinary flowing field with ample room beyond the road network.
  // Leave legacy/encounter/town layouts and authored crossings alone.
  if(session!=='Story'||!region.flow||region.town||region.legacy||oldLayout||level<2||
   typeof sideMission!=='undefined'&&sideMission>=0||
   typeof guardianLevels!=='undefined'&&guardianLevels.has(level)||
   typeof wolfLevel==='function'&&wolfLevel(faction,level))return
  const roadClear=parcelRoads()
  let best=0
  for(let x=48;x<=592;x+=12)for(const h of [15,12,9]){
   const w=h*1.6
   if(crossings.some(p=>Math.abs(p.x-x)<w+36))continue
   let clear=true
   // Check a conservative envelope of the new basin plus gravel/formation
   // space in short world-space slices; a single sampled road vertex or
   // horizontal distance cannot protect a curved channel.
   for(let xx=x-w-3;xx<=x+w+3;xx+=3){
    const t=clamp((xx-x)/w,-1,1),y=waterY(xx),r=h*(1-t*t)**1.35+13
    const box={left:xx-3,right:xx+3,top:y-r,bottom:y+r}
    if(y-r<12||y+r>320||!roadClear(box)||nodes.some(p=>
     Math.hypot(Math.max(box.left-p.x,p.x-box.right,0),Math.max(box.top-p.y,p.y-box.bottom,0))<86)){
     clear=false;break
    }
   }
   if(!clear)continue
   const score=h-Math.abs(x-320)*.007
   if(score>best){best=score;region.pool={x,h,w}}
  }
  return
 }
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
 let next=(!pilotMotion()?10:(typeof ambientClock==='function'?ambientClock():time)*12%20)*size,prev=start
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
