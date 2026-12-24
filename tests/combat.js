()=>{
 function check(v,k){if(!v)throw Error(k)}
 fog.checked=false;init();ai=Infinity
 const a=nodes[3],g=spawn(a,0);enter(g,a)
 recruit(1);dispatchClick(a)
 for(let i=0;i<1500;i++)tick(.05)
 check(a.o==1&&!team.includes(g),'siege')
 check(defenders(a).length===team.filter(u=>u.o===1).length&&team.length>0,'occupy')
 const survived=team.length
 init();ai=Infinity;for(let n=0;n<5;n++)recruit(0);selectUnits(team);sendFormation(nodes[1],nodes[1])
 const foes=Array.from({length:100},()=>spawn(nodes[1],1))
 deploy(foes,nodes[1]);marchUnits(foes,nodes[0])
 let t0=performance.now(),frames=0
 for(let i=0;i<540&&!end;i++){
 tick(.05)
 if(i%5==0){draw();frames++}
 }
 draw()
 check(team.length<200&&state.loss>0,'casualties')
 check(drawn===team.filter(v=>!sheltered(v)).length,'render survivors')
 const battle=[team.length,drawn,state.loss,Math.round(performance.now()-t0),frames]
 init();ai=Infinity;const army=Array.from({length:300},()=>spawn(nodes[0],0));organise(army);for(const u of army){u.assigned=true;enter(u,nodes[0])}
 selectUnits(team);dispatchClick({x:290,y:114})
 const stressStart=performance.now();for(let i=0;i<45;i++){tick(.033);draw()}
 check(drawn==300,'300 rendered')
 check(new Set(team.map(v=>v.id)).size==300,'ids')
 return {survived,battle,drawn,msPerStep:(performance.now()-stressStart)/45}
}
