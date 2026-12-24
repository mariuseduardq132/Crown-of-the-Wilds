()=>{
 const ok=(v,k)=>{if(!v)throw Error(k)}
 session='Sandbox';faction=0;custom={rich:1,land:0,count:1,house:0};route=Array(15).fill(1);battle(0)
 const step=n=>{while(n--&&!end)tick(.05)}
 ok(nodes.length===5&&nodes[4].tower,'tower')
 for(const kind of ['Village','Mage Tower','Castle']){
 baseKind.value=kind;chooseBase()
 ok(siteName(nodes[sel])===kind,'origin')
 const gold=stock[0]
 if(kind!=='Castle'){recruit(3);levy(2);ok(stock[0]===gold,'heavy restrictions')}
 if(kind==='Village'){recruit(5);ok(team.length===0,'no mage')}
 if(kind==='Mage Tower'){recruit(1);ok(!team.length,'no goblins');recruit(5);ok(team.length===5,'mages');init()}
 }
 recruit(1);ok(team.length===16&&stock[0]===9999-144,'fixed price')
 const u=team[0];enter(u,nodes[0]);u.hp=2;step(20);ok(u.hp>2&&u.hp<3,'healing')
 let log=[]
 for(const i of [1,3,4]){
 init();fog.checked=false;recruit(1);dispatchClick(nodes[i])
 let breached=false,occupied=false,complete=false
 for(let j=0;j<1750;j++){
 tick(.05)
 let a=nodes[i]
 if(a.ruin&&!breached){breached=true;restore(JSON.parse(JSON.stringify(capture())))}
 if(a.o===1&&a.rebuilding){occupied=true;ok(!allows(a,0),'build lock')}
 if(occupied&&a.o===1&&!a.rebuilding&&defenders(a).length===team.length){complete=true;break}
 }
 ok(breached&&occupied&&complete,'conquest '+i+' '+[breached,occupied,complete,team.length,defenders(nodes[i]).length,time])
 log.push([i,time])
 }
 init();recruit(1);const scout=team[0];selectUnits([scout]);dispatchClick(nodes[3])
 step(1300);ok(scout.inside===3&&nodes[3].o===1,'solo capture')
 oldLayout=true;battle(0);oldLayout=false
 const earlier=JSON.parse(JSON.stringify(capture()))
 restore(earlier);ok(nodes.length===4&&paths.length===4,'legacy roads')
 session='Skirmish';battle(0);step(600)
 ok(team.some(v=>v.o===2)&&team.every(sheltered),'reserve')
 step(1500);ok(team.some(v=>v.o===2&&!sheltered(v))||nodes.at(-1).o===2,'first wave')
 return log
}
