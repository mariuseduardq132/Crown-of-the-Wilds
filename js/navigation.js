let roadCost
const pavement=new Uint8Array(640*332)
const onRoadAt=(x,y)=>pavement[Math.floor(y)*640+Math.floor(x)]
const grid=new Map(),cell=32,clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
let blocked,forest,lights,lastSight,visited
// The coarse navigation grid alone leaves passable slivers at river bends.
function inStream(x,y){
 return Math.abs(y-waterY(x))<6.4+lakeWidth(x)&&!crossings.some(p=>Math.abs(p.x-x)<=8&&Math.abs(p.y-y)<=20)
}
function makeGrid(){
 surveyLake()
 routesByTile.clear()
 // Cost per 8px cell, shared by every squad. Branches join wherever roads meet.
 pavement.fill(0)
 roadCost=new Float32Array(3360).fill(1)
 for(const lane of lanes)for(const p of lane){
  // A one-byte footprint keeps collision avoidance inside the painted edges.
  const r=ROAD/2-1.6
  for(let y=Math.max(0,Math.ceil(p.y-r));y<332&&y<=p.y+r;y++){
   const dx=Math.sqrt(Math.max(0,r*r-(y-p.y)**2))
   pavement.fill(1,y*640+Math.max(0,Math.ceil(p.x-dx)),y*640+Math.min(640,Math.floor(p.x+dx)+1))
  }
  const k=indexAt(p)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const j=k+dx+80*dy
   if(j<0||j>=3360)continue
   const d=dist(center(j),p)
   if(d<ROAD/2)roadCost[j]=Math.min(roadCost[j],.72+d*.024)
  }
 }
 blocked=new Uint8Array(80*42);forest=new Uint8Array(blocked.length)
 for(let i=0;i<blocked.length;i++){
 const p=center(i)
 if(Math.abs(waterY(p.x)-p.y)<9+lakeWidth(p.x)&&!crossings.some(q=>Math.abs(q.x-p.x)<=11))blocked[i]=1
 }
 visited=[];lastSight=-1;lights=[]
}
function indexAt(p){return clamp(Math.floor(p.x/8),0,79)+80*clamp(Math.floor(p.y/8),0,41)}
function center(i){return {x:i%80*8+4,y:Math.floor(i/80)*8+4}}
// Only explicit road orders use a centreline anchor. Spells and combat keep their own targets.
function movementTarget(p,site){
 if(site&&nodes.includes(site))return site
 if(typeof guardianHit==="function"&&guardianHit(p))return guardianHitAt(p).approach
 if(p.x<0||p.y<0||p.x>=640||p.y>=332||!onRoadAt(p.x,p.y)||inStream(p.x,p.y))return null
 let best=Infinity,point=null
 for(const l of lanes)for(let k=0;k<l.length;k++){
  const q=l[k],d=(p.x-q.x)**2+(p.y-q.y)**2
  if(d>=best||d>((k<l.start||k>l.end)?7:ROAD/2)**2||blocked[indexAt(q)])continue
  best=d;point=q
 }
 return point&&{x:point.x,y:point.y,roadStop:true}
}
function pavedLine(a,b){
 const n=Math.ceil(dist(a,b)/2)
 for(let i=1;i<n;i++)if(!onRoadAt(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false
 return true
}
// Traverse every raster cell the route actually enters; two-unit sampling
// can miss a single unpaved pixel and strand a rank on its return journey.
function exactPavedLine(a,b){
 let x=Math.floor(a.x),y=Math.floor(a.y),ex=Math.floor(b.x),ey=Math.floor(b.y)
 const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy)
 let tx=dx?((x+(sx>0))-a.x)/dx:Infinity,ty=dy?((y+(sy>0))-a.y)/dy:Infinity
 const stepX=dx?1/Math.abs(dx):Infinity,stepY=dy?1/Math.abs(dy):Infinity
 const valid=()=>x>=0&&x<640&&y>=0&&y<332&&pavement[y*640+x]!==0
 for(let n=0;n<1000;n++){
  if(!valid())return false
  if(x===ex&&y===ey)return true
  if(tx<ty){x+=sx;tx+=stepX}else if(ty<tx){y+=sy;ty+=stepY}
  else{x+=sx;y+=sy;tx+=stepX;ty+=stepY}
 }
 return false
}
// A changed order enters the graph at a nearby road, not at a distant gate.
function roadRoute(a,b){
 const from=nodes.indexOf(a),to=nodes.indexOf(b)
 if(from>=0&&to>=0)return paths[from][to].p.slice(1)
 if(b.hp!=null)return null
 const snaps=p=>{
 const hits=[]
 let best=Infinity
 for(const l of lanes){
 let at=0,d=Infinity
 for(let k=0;k<l.length;k++){
 const gap=(l[k].x-p.x)**2+(l[k].y-p.y)**2
 if(gap<d){at=k;d=gap}
 }
 if(!straight(p,l[at])||b.roadStop&&onRoadAt(p.x,p.y)&&!exactPavedLine(p,l[at]))continue
 const gap=Math.sqrt(d)
 best=Math.min(best,gap)
 hits.push({l,at,gap})
 }
 return hits.filter(h=>h.gap<=best+5)
 }
 // Use a short final walk from the nearest reachable road for open ground.
 if(from<0&&to<0&&dist(a,b)<35&&straight(a,b)&&(!b.roadStop||exactPavedLine(a,b)))return [b]
 const ends=to<0?snaps(b):[null]
 if(!ends.length)return null
 const starts=from<0?snaps(a):[null]
 const sections=(l,i,j)=>i<j?l.slice(i,j+1):l.slice(j,i+1).reverse()
 const legs=(h,id)=>h?[0,h.l.length-1].map(k=>({id:nodes.indexOf(h.l[k]),p:sections(h.l,h.at,k)})):[{id,p:[]}]
 let result=null,low=Infinity
 function consider(line){
 let prev=a,total=0
 const route=[]
 for(const p of [...line,b]){
 const d=dist(prev,p)
 if(d<.01)continue
 total+=d
 if(total>=low)return
 route.push(p);prev=p
 }
 low=total;result=route
 }
 for(const s of starts)for(const e of ends){
 if(s&&e&&s.l!==e.l&&s.l.start!=null){
  // Join neighbouring sections at their shared fork without paying for a trip to the gate.
  for(const i of [s.l.start,s.l.end])for(const j of [e.l.start,e.l.end]){
   if(s.l[i]===e.l[j])consider([...sections(s.l,s.at,i),...sections(e.l,j,e.at)])
  }
 }
 if(s&&e&&s.l===e.l)consider(sections(s.l,s.at,e.at))
 for(const x of legs(s,from))for(const y of legs(e,to))
 consider([...x.p,...paths[x.id][y.id].p,...y.p.slice().reverse()])
 }
 return result
}
// The painted road centre-lines can genuinely cross away from a site. The
// legacy gate graph does not know those crossroads; keep its terrain and
// strategic layout, but allow an exact already-painted junction on a
// materially shorter site-to-site journey. No off-road shortcut is created.
let roadJunctionGraph
function paintedRoadJunctions(){
 if(roadJunctionGraph?.lanes===lanes&&roadJunctionGraph.blocked===blocked)return roadJunctionGraph
 const points=[],adj=[],refs=new Map(),segments=[],buckets=new Map()
 function vertex(p){
  if(refs.has(p))return refs.get(p)
  const i=points.length;points.push(p);adj.push([]);refs.set(p,i);return i
 }
 function edge(i,j){
  if(i===j)return
  const len=dist(points[i],points[j]);adj[i].push([j,len]);adj[j].push([i,len])
 }
 for(const [l,lane] of lanes.entries())for(let i=1;i<lane.length;i++){
  const a=lane[i-1],b=lane[i],seg={a,b,u:vertex(a),v:vertex(b),l,id:segments.length,cuts:[]}
  segments.push(seg)
  // Driveways lead to one gate; only the real painted road section may
  // become a crossroad, not a town interior or neighbouring parcel.
  if(i<=lane.start||i>lane.end)continue
  for(let x=Math.floor(Math.min(a.x,b.x)/16);x<=Math.floor(Math.max(a.x,b.x)/16);x++)for(let y=Math.floor(Math.min(a.y,b.y)/16);y<=Math.floor(Math.max(a.y,b.y)/16);y++){
   const k=x+64*y,items=buckets.get(k)||[];items.push(seg);buckets.set(k,items)
  }
 }
 const pairs=new Set();let joins=0
 for(const items of buckets.values())for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const s=items[i],t=items[j]
  if(s.l===t.l||s.u===t.u||s.u===t.v||s.v===t.u||s.v===t.v)continue
  const key=s.id*segments.length+t.id
  if(pairs.has(key))continue
  pairs.add(key)
  const ax=s.b.x-s.a.x,ay=s.b.y-s.a.y,bx=t.b.x-t.a.x,by=t.b.y-t.a.y,det=ax*by-ay*bx
  // Only actual transverse centre-line intersections, never nearby
  // parallel roads that merely have similar edge textures.
  if(Math.abs(det)<.001)continue
  const dx=t.a.x-s.a.x,dy=t.a.y-s.a.y,u=(dx*by-dy*bx)/det,v=(dx*ay-dy*ax)/det
  if(u<0||u>1||v<0||v>1)continue
  const p={x:s.a.x+u*ax,y:s.a.y+u*ay}
  if(blocked[indexAt(p)]||inStream(p.x,p.y)||!onRoadAt(p.x,p.y))continue
  const at=vertex(p);s.cuts.push([u,at]);t.cuts.push([v,at]);joins++
 }
 for(const seg of segments){
  let at=seg.u
  for(const [,v] of seg.cuts.sort((a,b)=>a[0]-b[0])){edge(at,v);at=v}
  edge(at,seg.v)
 }
 // Painted bends can overlap without their mathematical centre-lines crossing.
 // Link only nearby actual road centres with continuous dry pavement, away
 // from settlement driveways. Keep the closest connection per neighbouring lane.
 const mergeBuckets=new Map(),mergePoints=[],mergeCell=8,mergeRadius=7
 const mergeKey=(x,y)=>Math.floor(x/mergeCell)+128*Math.floor(y/mergeCell)
 for(const [l,lane] of lanes.entries())for(let k=lane.start;k<=lane.end;k++){
  const p=lane[k]
  if(!p||blocked[indexAt(p)]||inStream(p.x,p.y)||!onRoadAt(p.x,p.y)||nodes.some(n=>dist(n,p)<(n.castle?18:13)))continue
  const q={p,l,id:refs.get(p)}
  if(q.id==null)continue
  mergePoints.push(q);const key=mergeKey(p.x,p.y),items=mergeBuckets.get(key)||[];items.push(q);mergeBuckets.set(key,items)
 }
 const merged=new Set()
 for(const q of mergePoints){
  const closest=new Map(),key=mergeKey(q.p.x,q.p.y)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const v of mergeBuckets.get(key+dx+128*dy)||[]){
   if(v.l===q.l||v.id===q.id)continue
   const d=dist(q.p,v.p)
   if(d>mergeRadius||d>=(closest.get(v.l)?.d??Infinity)||!straight(q.p,v.p)||!exactPavedLine(q.p,v.p))continue
   let wet=false
   for(let i=1,n=Math.ceil(d*2);i<n;i++)if(inStream(q.p.x+(v.p.x-q.p.x)*i/n,q.p.y+(v.p.y-q.p.y)*i/n)){wet=true;break}
   if(!wet)closest.set(v.l,{v,d})
  }
  for(const {v} of closest.values()){
   const pair=Math.min(q.id,v.id)*points.length+Math.max(q.id,v.id)
   if(merged.has(pair))continue
   merged.add(pair);edge(q.id,v.id);joins++
  }
 }
 return roadJunctionGraph={lanes,blocked,points,adj,refs,joins,routes:new Map(),fieldRoutes:new Map()}
}
function junctionDistances(g,start,cache,limit=Infinity){
 let found=cache.get(start)
 if(found){if(limit!==Infinity){cache.delete(start);cache.set(start,found)}return found}
 const d=new Float64Array(g.points.length).fill(Infinity),prev=new Int32Array(d.length).fill(-1),used=new Uint8Array(d.length),queue=[start]
 d[start]=0
 while(queue.length){
  let at=0;for(let i=1;i<queue.length;i++)if(d[queue[i]]<d[queue[at]])at=i
  const u=queue.splice(at,1)[0];if(used[u])continue;used[u]=1
  for(const [v,w] of g.adj[u])if(!used[v]&&d[u]+w<d[v]){d[v]=d[u]+w;prev[v]=u;queue.push(v)}
 }
 cache.set(start,found={d,prev});if(cache.size>limit)cache.delete(cache.keys().next().value)
 return found
}
function shorterPaintedRoute(a,b,normal){
 const from=nodes.indexOf(a),to=nodes.indexOf(b),sitePair=from>=0&&to>=0
 if(session!=='Story'||!lanes.every(l=>l.start!=null)||sitePair&&(from===to||links.some(([i,j])=>i===from&&j===to||i===to&&j===from)))return normal
 const explicit=!sitePair&&(b.roadStop||to>=0&&onRoadAt(a.x,a.y))
 if(!sitePair&&!explicit)return normal
 const g=paintedRoadJunctions()
 if(!g.joins)return normal
 const snap=p=>{
  const id=g.refs.get(p);if(id!=null)return [{id,gap:0}]
  let hits=[],best=Infinity
  for(let i=0;i<g.points.length;i++){
   const q=g.points[i],gap=dist(p,q)
   if(gap>12||!straight(p,q)||!exactPavedLine(p,q))continue
   if(gap<best)best=gap
   hits.push({id:i,gap})
  }
  return hits.filter(h=>h.gap<=best+3).sort((a,b)=>a.gap-b.gap).slice(0,3)
 }
 const starts=sitePair?[{id:g.refs.get(a),gap:0}]:snap(a),goals=sitePair?[{id:g.refs.get(b),gap:0}]:snap(b)
 let old=0,p=a;for(const q of normal){old+=dist(p,q);p=q}
 let best=old-Math.max(15,old*.1),result=normal
 for(const start of starts){
  if(start.id==null)continue
  const found=junctionDistances(g,start.id,sitePair?g.routes:g.fieldRoutes,sitePair?Infinity:8)
  for(const goal of goals){
   if(goal.id==null||found.d[goal.id]+start.gap+goal.gap>best)continue
   let line=[]
   for(let k=goal.id;k!==start.id;k=found.prev[k]){if(k<0){line=null;break}line.push(g.points[k])}
   if(!line)continue
   line.reverse()
   if(explicit){
    if(start.gap>.001)line.unshift(g.points[start.id])
    if(goal.gap>.001)line.push(b)
   }
   p=a;let safe=true
   for(const q of line){
    if(blocked[indexAt(q)]||inStream(q.x,q.y)||!straight(p,q)||explicit&&!exactPavedLine(p,q)||explicit&&nodes.some((n,i)=>i!==from&&i!==to&&dist(n,q)<(n.castle?14:10))){safe=false;break}
    p=q
   }
   if(safe){best=found.d[goal.id]+start.gap+goal.gap;result=line}
  }
 }
 return result
}
function astar(a,b){
 if(typeof guardianDestination==="function"&&guardianDestination(b)){
  const g=guardianForDestination(b)
  if(dist(a,g.approach)<.05)return [{...g.approach}]
  return [...astar(a,g.anchor),{...g.approach}]
 }
 // A squad departing the optional clearing rejoins its real road at the
 // same entrance, rather than snapping across a nearby unrelated bend.
 if(typeof guardianSpurAt==="function"&&guardianForSpur(a)&&!onRoadAt(a.x,a.y)){
  const g=guardianForSpur(a)
  if(dist(a,g.anchor)>.05&&(guardianSpurAt(a.x,a.y)||dist(a,g.approach)<23)&&straight(a,g.anchor))
   return [{...g.anchor},...astar(g.anchor,b)]
 }
 let lane=roadRoute(a,b)
 // A through route must not walk up a driveway and immediately back out.
 if(lane&&session==='Story'){
  const route=[],junctions=new Map()
  for(const p of lane){
   if(p.junction!=null){
    if(junctions.has(p)){route.length=junctions.get(p);continue}
    junctions.set(p,route.length+1)
   }
   route.push(p)
  }
  lane=route
 }
 if(lane?.length&&lane.every(p=>!blocked[indexAt(p)]))return shorterPaintedRoute(a,b,lane).map(({x,y})=>({x,y}))
 if(blocked[indexAt(b)])b=walkablePoint(b)
 const start=indexAt(a),goal=indexAt(b),front=[start],score=new Float32Array(3360).fill(Infinity),prev=new Int16Array(3360).fill(-1)
 score[start]=0
 let best=start,near=Infinity
 while(front.length){
 let at=0,low=Infinity
 for(let n=0;n<front.length;n++){
 let i=front[n],f=score[i]+.72*dist(center(i),center(goal))
 if(f<low){low=f;at=n}
 }
 const i=front.splice(at,1)[0],p=center(i)
 if(dist(p,b)<near){best=i;near=dist(p,b)}
 if(i==goal){best=i;break}
 for(let d of [-80,-1,1,80,79,81,-79,-81]){
 let j=i+d
 if(j<0||j>=3360||blocked[j]||Math.abs(i%80-j%80)>1)continue
 if(Math.abs(d)>1&&Math.abs(d)!=80&&(blocked[i+Math.sign(d)*80]||blocked[j-Math.sign(d)*80]))continue
 let cost=score[i]+dist(p,center(j))*roadCost[j]*(forest[j]?1.3:1)
 if(cost+.001<score[j]){score[j]=cost;prev[j]=i;if(!front.includes(j))front.push(j)}
 }
 }
 const path=[]
 for(let i=best;i!=start;i=prev[i])path.push(center(i))
 path.reverse()
 if(best==goal)path.push({x:b.x,y:b.y})
 return path
}
function bucket(u){return Math.floor(u.x/cell)+32*Math.floor(u.y/cell)}
let activeSides=0
function regroup(){
 activeSides=0
 grid.clear()
 for(let u of field){
 activeSides|=u.o
 let k=bucket(u);if(!grid.has(k))grid.set(k,[])
 grid.get(k).push(u)
 }
}
function nearest(u,r,area=null){
 if(!(activeSides&(activeSides-1)))return null
 let target=null,best=r*r
 const x0=Math.floor((u.x-r)/cell),x1=Math.floor((u.x+r)/cell)
 const y0=Math.floor((u.y-r)/cell),y1=Math.floor((u.y+r)/cell)
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
 let list=grid.get(x+y*32)
 if(!list)continue
 for(let v of list){
 if(v.o==u.o||v.hp<=0)continue
 const d=(v.x-u.x)**2+(v.y-u.y)**2
 if(d<=best&&!sheltered(v)&&(!area||occupies(v,area))){target=v;best=d}
 }
 }
 return target
}
function sight(){
 if(!fog.checked)return
 if(lastSight>=0&&time-lastSight<.2)return
 lastSight=time
 lights=[...nodes,...field].filter(a=>a.o==1)
 if(state?.challenge?.kind==='escort'){
  const q=state.challenge
  lights.push(escortPosition(q),escortPosition({route:q.route,progress:q.route.at(-1).s*.65}))
 }

}
function seen(a){return a.castle!=null||!fog.checked||a.o==1||lights?.some(v=>{const radius=v.castle?99:state.tech>=3?90:74;return (a.x-v.x)**2+(a.y-v.y)**2<radius*radius})}
function veilMap(){
 c.save()
 const night=sceneLighting(time,pilotMotion()).dusk*.18
 c.fillStyle='rgba(15,18,53,'+night+')';c.fillRect(0,0,640,332)
 // The water already receives clipped, moving highlights in currentArt;
 // do not draw a second screen-wide set over labels and units.
 c.restore()
}
// Shared reverse routes for units that get separated from their column.
const routesByTile=new Map()
function passage(u,goal){
 const target=indexAt(goal),start=indexAt(u)
 let next=routesByTile.get(target)
 if(!next){
 if(routesByTile.size>=32)routesByTile.clear()
 next=new Int16Array(3360).fill(-1)
 let q=[target];next[target]=target
 for(let i=0;i<q.length;i++){
 const k=q[i]
 for(let j of [k-1,k+1,k-80,k+80]){
 if(j<0||j>=3360||next[j]>=0||blocked[j]||Math.abs(j%80-k%80)>1)continue
 next[j]=k;q.push(j)
 }
 }
 routesByTile.set(target,next)
 }
 let k=start,best=center(start)
 for(let j=0;j<8;j++){
 k=next[k];if(k<0)break
 const p=k==target?goal:center(k)
 if(!straight(u,p))break
 best=p;if(k==target)break
 }
 return best
}
function straight(u,p){
 let i=indexAt(u),end=indexAt(p)
 const dx=p.x-u.x,dy=p.y-u.y,sx=Math.sign(dx),sy=Math.sign(dy)
 let tx=dx?((i%80+(sx>0))*8-u.x)/dx:Infinity
 let ty=dy?((Math.floor(i/80)+(sy>0))*8-u.y)/dy:Infinity
 for(let n=0;i!=end&&n<125;n++){
 if(tx<ty){i+=sx;tx+=8/Math.abs(dx)}
 else{i+=80*sy;ty+=8/Math.abs(dy)}
 if(blocked[i])return false
 }
 return i==end
}

// Arc length lets every rank round the same bend at its own position.
function makeTrack(start,line){
 const track=[{x:start.x,y:start.y,s:0}]
 for(const p of line){
 const a=track.at(-1),d=dist(a,p)
 if(d>.001)track.push({x:p.x,y:p.y,s:a.s+d})
 }
 return track
}
function trackPoint(track,s,side){
 let lo=0,hi=track.length-1
 if(!hi)return track[0]
 while(hi-lo>1){
 const mid=(lo+hi)>>1
 if(track[mid].s<s)lo=mid
 else hi=mid
 }
 const a=track[lo],b=track[hi],d=b.s-a.s
 const t=clamp((s-a.s)/d,0,1)
 const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t
 const p={x:x-(b.y-a.y)*side/d,y:y+(b.x-a.x)*side/d}
 return blocked[indexAt(p)]||inStream(p.x,p.y)||onRoadAt(x,y)&&!onRoadAt(p.x,p.y)?{x,y}:p
}
