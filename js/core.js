
const ctx=map.getContext('2d'),colors=['#ddd2ae','#59eeff','#ff7868'],names=['Sprout Slime','Jade Wolf','Lava Golem']
let c=ctx,seed=12,rand=()=> (seed=seed*16807%2147483647)/2147483647
let nodes,sel,time,ai,run,end,rate=1,paused
function init(){plan();let base=level<2||level>=6?0:[1,4,2,5][faction%4],target=level<2||level>=6?1:[1,4,2,5][enemy%4]

nodes.forEach((a,i)=>{a.n=4+((i*3+level*5)%8)+level})
Object.assign(nodes[base],{o:1,n:26})
Object.assign(nodes[target],{o:2,n:14+level*3})
const villages=nodes.map((a,i)=>i).filter(i=>!nodes[i].castle&&!nodes[i].tower)
const bias=i=>paths[i][base].d-paths[i][target].d
villages.sort((i,j)=>bias(i)-bias(j)).forEach((i,k)=>{
 nodes[i].o=k<Math.floor(villages.length/2)?1:2
 if(level==0)nodes[i].n=5
})
for(let a of nodes)if(a.tower)a.n=20;sel=base;time=0;ai=10-level;run=end=paused=false;veil.hidden=true;pause.textContent='Ⅱ';begin()}
