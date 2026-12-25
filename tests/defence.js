()=>{
 session='Sandbox';faction=0;custom={rich:1,land:1,count:1,house:0};route=Array(15).fill(1);battle(0);fog.checked=false
 const ok=(v,k)=>{if(!v)throw Error(k)}
 init();recruit(3);selectUnits([]);draw()
 dispatchClick(badges[0]);ok(selection().length===6,'orc click')
 selectUnits([]);dispatchClick(badges[0]);ok(selection().length===6,'portrait')
 team[0].hp=0;tick(.05);draw()
 ok(selection().length===5&&badges[0].fraction===5/6,'casualty')
 recruit(5);selectUnits(team);dispatchClick(nodes[2])
 for(let i=0;i<800;i++)tick(.05)
 draw();ok(defenders(nodes[2]).length===team.length&&team.length===11,'mixed entry')
 dispatchClick(nodes[2]);ok(!selected&&sel===2,'manage')
 selectUnits([]);dispatchClick(badges.find(b=>b.site===2));ok(selection().length===6,'stationed portrait')
 const icons=badges.filter(b=>b.site===2)
 dragSquads({x:Math.min(...icons.map(b=>b.x))-1,y:Math.min(...icons.map(b=>b.y))-1},{x:Math.max(...icons.map(b=>b.x))+1,y:Math.max(...icons.map(b=>b.y))+1})
 ok(selection().length===11,'drag both')
 const labels=nodes.map(n=>n.place)
 restore(JSON.parse(JSON.stringify(capture())))
 ok(new Set(labels).size===nodes.length&&nodes.every((n,i)=>n.place===labels[i]),'names')
 for(const index of [0,2,4]){
 init();nodes[index].o=1;recruit(3);selectUnits([])
 for(const u of team)enter(u,nodes[index])
 const a=nodes[index],e=spawn(nodes[1],1)
 e.x=a.x+32;e.y=a.y;e.dest=a;e.hp=18
 tick(.05);ok(team.filter(u=>u.post===index).length===6,'sortie '+index)
 restore(JSON.parse(JSON.stringify(capture())))
 for(let i=0;i<500;i++)tick(.05)
 ok(team.every(u=>u.o===1&&u.inside===index)&&team.length>0,'return '+index)
 }
 return 'sorties, return, mixed garrison and casualty ring passed'
}
