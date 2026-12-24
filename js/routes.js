// One channel and one set of bridges for both the painter and path finder.
let channel=null,crossings=[]
const riverBed=x=>(125+17*Math.sin(x/72+level)+6*Math.sin(x*3/76))*4/3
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
function roadOrigin(u){
 const home=nodes[u.inside]||u.home
 return home&&nodes.includes(home)&&dist(home,u)<68?home:nodes.find(n=>dist(u,n)<32)
}
function siteAt(p){
 return nodes.find(n=>(n.tower&&Math.abs(n.x-p.x)<16&&n.y-p.y>=0&&n.y-p.y<47)||dist({x:n.x,y:n.y-9},p)<(n.castle?24:18))
}
