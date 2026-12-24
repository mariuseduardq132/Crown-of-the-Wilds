()=>{
 const ok=(v,k)=>{if(!v)throw Error(k)}
 session='Sandbox';custom={land:1,rich:1,count:1,house:0};fog.checked=false
 const skins=new Set()
 for(faction=0;faction<8;faction++){
 showWorld();battle(0);draw()
 for(let role=0;role<3;role++){
 levy(role)
 ok(selected.nation===faction&&selected.title===units[faction][role],'troop '+faction)
 skins.add(selected.skin)
 }
 const foe=enlist(nodes[1],enemy,1)
 ok(foe.nation===enemy&&seen(foe),'enemy')
 ok(nodes.every(n=>landAt(n.x,n.y)===architecture(n)),'terrain '+faction)
 }
 ok(skins.size===24,'skins')
 faction=1;showWorld();battle(0);draw()
 const target=nodes[3],label=target.place
 ok(landAt(target.x,target.y)!==1,'prior')
 levy(1);dispatchClick(target)
 for(let i=0;i<1300;i++)tick(.05)
 draw()
 ok(target.o===1&&target.place===label&&landAt(target.x,target.y)===1,'ice')
 restore(JSON.parse(JSON.stringify(capture())));draw()
 ok(landAt(target.x,target.y)===1&&team[0].nation===1,'saved')
 init()
 const a=nodes[0],b=nodes[1],t=spawn(b,1)
 const soldiers=profiles.map((_,n)=>enlist(a,n,1))
 field=[...team]
 const fixed=Math.random
 try{
 Math.random=()=>.95
 const hits=(u,v)=>damageOf(u,v)
 const shield=soldiers[0],attacker=spawn(b,2),reduced=hits(attacker,shield)
 shield.nation=null;ok(hits(attacker,shield)>reduced,'shield')
 nationalStrike(soldiers[1],t,5);ok(t.slow>0,'frost')
 nationalStrike(soldiers[2],t,5);ok(t.poison>0,'venom')
 soldiers[3].hp=1;nationalStrike(soldiers[3],t,5);ok(soldiers[3].hp>1,'pact')
 const siege=hits(soldiers[4],b);soldiers[4].nation=null;ok(siege>hits(soldiers[4],b),'demolition')
 const sailor=soldiers[5],land=hits(sailor,t);sailor.y=waterY(sailor.x);ok(hits(sailor,t)>land,'river')
 const other=spawn(b,1);field.push(other);nationalStrike(soldiers[6],t,5);ok(other.hp<other.max,'fire')
 const hp=soldiers[3].hp;nationalStrike(soldiers[7],t,5);ok(soldiers[3].hp>hp,'heal')
 }finally{Math.random=fixed}
 return {traits:8,portraits:skins.size,captured:label}
}
