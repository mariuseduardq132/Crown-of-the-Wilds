let roadCost
const grid=new Map(),cell=32,clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
let blocked,forest,lights,lastSight,visited
function makeGrid(){
 routesByTile.clear()
 // Cost per 8px cell, shared by every squad. Branches join wherever roads meet.
 roadCost=new Float32Array(3360).fill(1)
 for(const lane of lanes)for(const p of lane){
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
 if(Math.abs(waterY(p.x)-p.y)<9&&!crossings.some(q=>Math.abs(q.x-p.x)<=11))blocked[i]=1
 }
 visited=[];lastSight=-1;lights=[]
}
function indexAt(p){return clamp(Math.floor(p.x/8),0,79)+80*clamp(Math.floor(p.y/8),0,41)}
function center(i){return {x:i%80*8+4,y:Math.floor(i/80)*8+4}}
function astar(a,b){
 const from=nodes.indexOf(a),to=nodes.indexOf(b)
 if(from>=0&&to>=0&&from!==to){
 const route=paths[from][to].p
 if(route.length>1&&route.every(p=>!blocked[indexAt(p)]))return route.slice(1).map(({x,y})=>({x,y}))
 }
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
 if(activeSides!==3)return null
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

}
function seen(a){return a.castle!=null||!fog.checked||a.o==1||lights?.some(v=>dist(a,v)<(v.castle?99:state.tech>=3?90:74))}
function veilMap(){
 c.save()
 const night=.135*(1-Math.cos(time*.035))
 c.fillStyle='rgba(9,13,64,'+night+')';c.fillRect(0,0,640,332)

 if(quality.value!='Low'){
 for(let j=0;j<80;j++){
 let x=(time*8+j*53)%640
 if(crossings.some(p=>Math.abs(p.x-x)<12))continue
 c.fillStyle='#cef7ff75';c.fillRect(x,waterY(x)+Math.sin(time+j)*3,2,.4)
 }
 }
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
