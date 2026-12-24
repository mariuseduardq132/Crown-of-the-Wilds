()=>{
let total=0
function ok(x,msg){if(!x)throw Error(msg);total++}
session='Story';faction=3;showWorld()
for(let j=0;j<14;j++){
 battle(j)
 const d=JSON.parse(JSON.stringify(capture()))
 restore(d)
 ok(level===j&&enemy===route[j+1]&&nodes.length===d.nodes.length,'round trip '+j)
}
for(let h=1;h<=5;h++){
 session='Custom Battle';custom={land:h,rich:1,count:3,house:h}
 battle(6);levy(0);draw()
 ok(selected.skin==12+h,'heritage')
}
session='Story';faction=0;showWorld();battle(0);stock[0]=500
for(let i of [1,3,3,4]){recruit(1);sendFormation(nodes[i],nodes[i])}
for(let i=0;i<2600&&!end;i++)tick(.05)
ok(end&&victory,'opening win')
battle(1);team=[];nodes.forEach(a=>a.o=2);tick(.05);ok(end&&!victory,'defeat')
battle(0)
let names=new Set()
for(let f=0;f<8;f++){
 faction=f;showWorld()
 for(let j=0;j<14;j++){battle(j);names.add(contract().name)}
}
ok(names.size===30,'30 contracts')
return total
}
