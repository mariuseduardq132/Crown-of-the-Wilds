()=>{
let total=0
function ok(x,n){if(!x)throw Error(n);total++}
function step(n){while(n--&&!end)tick(.05)}
session='Story';faction=0;showWorld();battle(0)
ok(stock.length==2&&state.task=='Conquest','opening')
const q=astar({x:80,y:70},{x:80,y:188})
ok(q.length>1&&q.every(v=>!blocked[indexAt(v)]),'crossing')
ok(seen(nodes[1])&&seen(nodes[0])&&!visited[1],'sight')
let before=stock.slice();step(20);ok(stock.every((n,i)=>n>before[i]),'income')
recruit(0);marchUnits(selection(),nodes[1]);step(5)
const snap=JSON.stringify(capture()),pos=selected.x
step(10);restore(JSON.parse(snap))
ok(team.length==9&&team[0].x==pos&&team[0].dest===nodes[1]&&team[0].path.length>0,'restore')
for(let slot of ['I','II','III','auto']){saveGame(slot,true);ok(validateSave(JSON.parse(localStorage.getItem(keyOf(slot)))),'slot')}
let bad=false;try{validateSave({})}catch{bad=true}ok(bad,'bad file')
init();stock.fill(9999)
showBook('City')
for(let i=0;i<4;i++){choices.children[0].click()}
ok(nodes[sel].tier==5,'tier')
for(let i=1;i<=9;i++)choices.children[i].click()
ok(nodes[sel].extra.length==9,'buildings')
showBook('Research');choices.children[0].click();ok(state.tech==1,'research')
showBook('Forge');for(let i=0;i<4;i++)choices.children[i].click()
ok(state.gear.every(x=>x==1),'set')
showBook('Orders');choices.children[0].click()
showBook('Envoys');choices.children[1].click();ok(state.trade,'trade')
choices.children[2].click();ok(state.peace>time,'truce')
book.close()
for(let m of modes){
 session=m;custom={rich:1,count:2,land:6,house:1};battle(0);levy(0);ok(selected.skin==13,m)
 step(260);if(waveMode())ok(state.wave>=1,'wave')
 if(m=='Custom Battle')ok(nodes.filter(a=>a.command).length==2,'coalition')
}
session='Sandbox';battle(0);stock.fill(1e5)
for(let i=0;i<300;i++)spawn(nodes[0],i%7)
for(let i=0;i<300;i++){team[i].x=12+(i%25)*18;team[i].y=15+Math.floor(i/25)*18}
const begin=performance.now();step(30);let ms=performance.now()-begin
ok(team.length==300&&team.every(u=>isFinite(u.x+u.y)),'stress')
for(let i=0;i<7;i++){
 init();recruit(i);ok(!tabs.textContent.includes('Evolution')&&selected.atk===stats(i).atk,'base stats '+i)
 activeSkill();ok(selected.cool==16,'active')
}
session='Story';battle(1);ok(team.some(v=>v.boss),'guardian')
step(150);ok(team.some(v=>v.boss&&v.ability>time),'boss')
return {total,ms}
}
