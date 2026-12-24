()=>{
session='Sandbox';faction=0;custom={rich:1,land:1,count:1,house:0};route=Array(15).fill(1);battle(0)
let log=[]
function check(b,k){if(!b)throw Error(k)}
for(let n of [18,99]){
 init();if(n>36){for(const a of nodes.slice(0,4)){a.o=1;a.plots.fill(5)}}const funds=stock[0];for(let k=0;k<n/9;k++)recruit(0);selectUnits(team);team[0].hp=4
 check(stock[0]==funds-n*7,'price')
 for(let opt of quality.options){quality.value=opt.value;draw();check(drawn==0&&team.every(sheltered),'initial '+n)}
 sendFormation(nodes[2],nodes[2])
 let gap=999
 for(let i=0;i<1200;i++){
 tick(.05)
 if(i==42)restore(JSON.parse(JSON.stringify(capture())))
 if(i%4==0)for(let u of field)for(let v of field)if(u!=v&&!sheltered(u)&&!sheltered(v))gap=Math.min(gap,dist(u,v))
 }
 check(gap>=6.999,'overlap')
 check(defenders(nodes[2]).length==n,'stalled '+JSON.stringify(team.filter(v=>!sheltered(v)).slice(0,2).map(u=>[u.x,u.y,u.path[0]])))
 saveGame('II',true);restore(JSON.parse(localStorage.getItem(keyOf('II'))))
 check(team.length==n&&team[0].hp>4&&team[0].hp<=team[0].max&&team[0].inside==2,'garrison save')
 draw();dragSquads({x:0,y:0},{x:640,y:332});check(selection().length==n,'badge')
 dispatchClick(nodes[0]);draw();check(drawn==n,'redeploy')
 for(let j=0;j<1200;j++)tick(.05)
 log.push([n,gap,defenders(nodes[0]).length])
 check(defenders(nodes[0]).length==n,'return '+JSON.stringify(log))
}
init();stock[0]=6;recruit(0);check(!team.length,'overspend')
for(let i=0;i<1200;i++)tick(.05)
check(!team.length,'free spawn')
return log
}
