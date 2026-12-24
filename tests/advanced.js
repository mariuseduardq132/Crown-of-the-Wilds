()=>{
let total=0
function ok(x,msg){if(!x)throw Error(msg);total++}
session='Custom Battle';custom={land:4,count:3,house:4,rich:1};faction=3;route=Array(15).fill(5);battle(0)
ok(nodes.filter(a=>a.command).length==3,'3 opponents')
strategy()
ok(new Set(team.filter(u=>u.banner!=null).map(u=>u.banner)).size==3,'troops')
ok(nodes.filter(a=>a.command).every(a=>a.wallet>=0),'treasury')
let before=time
try{restore({version:5})}catch{}
ok(time==before&&team.length>0,'invalid import')
session='Sandbox';battle(2)
stock.fill(9999);showBook('Research');choices.children[0].click();choices.children[1].click();ok(state.branch==1,'research fork')
book.close()
for(let n=0;n<5;n++){difficulty.selectedIndex=n;ok(mod()>0,'difficulty')}
difficulty.selectedIndex=1
session='Survival';battle(1)
for(let i=0;i<8;i++){team=[];state.nextWave=time;tick(.05)}
ok(state.wave==8,'waves');team=[];tick(.05);ok(end&&victory,'survival')
return total
}
