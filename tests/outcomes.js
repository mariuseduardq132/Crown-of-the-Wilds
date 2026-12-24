()=>{
 session='Story'
 let wins=0,losses=0
 for(faction=0;faction<8;faction++){
 showWorld()
 for(let j=0;j<14;j++){
 battle(j)
 team=[];nodes.forEach(n=>n.o=2);tick(.05)
 if(!end||victory)throw Error('loss '+faction+' '+j)
 losses++
 battle(j)
 // Seed the last instant of the objective, keeping an opponent for timed wins.
 team=[];ai=999;held=35;time=90;visited=nodes.map(()=>true)
 nodes.forEach((v,i)=>v.o=1)
 if(state.task!='Conquest'||objectiveType)nodes[nodes.length-1].o=2
 tick(.05)
 if(!end||!victory||progress[faction]<j+1||!journal[j].stars||
 Number(localStorage.getItem('wilds.quest'+faction))<j+1||
 !JSON.parse(localStorage.getItem('wilds.notes'+faction))[j].stars)throw Error('reward '+faction+' '+j)
 wins++
 }
 }
 faction=0;showWorld();battle(0);recruit(1)
 const d=JSON.parse(JSON.stringify(capture()))
 d.version=5
 for(let u of d.team)for(let k of ['id','company','inside','phase'])delete u[k]
 restore(d)
 if(team[0].id!==1||team[0].inside!==-1)throw Error('v5')
 return {wins,losses}
}
