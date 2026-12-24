()=>{
let total=0
function ok(b,n){if(!b)throw Error(n+' '+faction+' '+level);total++}
for(let f=0;f<8;f++){
 faction=f;showWorld()
 ok(new Set(route).size==8,'all realms')
 for(let j=0;j<14;j++){
 battle(j)
 ok(paths.flat().every(p=>isFinite(p.d)),'links')
 ok(nodes[sel].castle&&nodes[sel].o==1&&nodes.some(n=>n.o==2&&n.castle),'starts')
 levy(0);ok(selected&&selected.hp>0,'realm')
 if(f>=4){
 let u=spawn(nodes.find(a=>a.o==2),10)
 let p=[u.home,selected,selected,u][f-4]
 selected.hp=1;let old=p.n;cast(p)
 ok([p.n<old,selected.hp>1,selected.haste==10,u.frozen==2][f-4],'spell')
 }
 if(level>=6){
 if(objectiveType==1)nodes[4].o=1
 if(objectiveType==2)nodes[1].o=1
 if(objectiveType==3)nodes.forEach(n=>n.o=1)
 ok(victoryCheck(40),'mission')
 held=0;init()
 }
 commander();for(let i=0;i<20;i++)tick(.05)
 ok(team.every(u=>isFinite(u.x+u.y+u.hp+u.atk)),'AI')
 }
}
return total
}
