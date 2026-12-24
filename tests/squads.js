()=>{
 session='Sandbox';faction=0;custom={rich:1,land:1,count:1,house:0};route=Array(15).fill(1);battle(0)
 const check=(v,k)=>{if(!v)throw Error(k)}
 for(let [i,cap] of [9,9,7,6,7,5,3].entries()){
 init();recruit(i);check(selection().length===cap,'quantity')
 const groups=new Set(team.map(v=>v.squad))
 check(groups.size===1,'squads '+i)
 check([...groups].every(g=>team.filter(v=>v.squad===g).length<=cap),'limit')
 selectUnits([]);draw();dispatchClick(badges.find(b=>b.site===sel));check(selection().length===cap,'select '+i)
 restore(JSON.parse(JSON.stringify(capture())))
 check(selection().length===cap&&team[0].squad===team[1].squad,'load')
 }
 for(let role=0;role<3;role++){
 init();levy(role)
 check(team.filter(u=>u.squad===team[0].squad).length===[9,7,6][role],'realm')
 }
 init();recruit(1);dispatchClick(nodes[2])
 for(let i=0;i<600;i++)tick(.05)
 draw();dispatchClick(bannerPoint(nodes[2]));check(selection().length===9,'garrison');dispatchClick(nodes[0])
 check(team.filter(v=>!sheltered(v)).length===9,'whole squad')
 check(new Set(team.filter(v=>!sheltered(v)).map(v=>v.squad)).size===1,'split squad')
 check(ROAD===22,'width')
 for(let l of lanes)for(let p of l)check(!blocked[indexAt(p)],'lane')
 return '7 types, selection, restoration and lanes OK'
}
