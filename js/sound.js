const clips=['assets/audio/effects/strike.mp3','assets/audio/effects/spell.mp3','assets/audio/effects/build.mp3','assets/audio/effects/upgrade.mp3','assets/audio/ambience/battlefield.mp3']
let streams=[],audioTime=0
function cue(i){
 if(!+effects.value||i==0&&performance.now()-audioTime<230)return
 if(i==0)audioTime=performance.now()
 let a=streams[i]??=new Audio(clips[i]);a.volume=effects.value*.004
 a.currentTime=0;a.play().catch(()=>{})
}
function ambience(){
 let a=streams[4]??=new Audio(clips[4])
 if(game.hidden||end||!+effects.value){a.pause();return}
 a.loop=true;a.volume=effects.value*.0018
 if(a.paused)a.play().catch(()=>{})
}
effects.addEventListener('change',ambience)
const pool=Array.from({length:110},()=>({ttl:0}))
function ray(x,y,tx,ty,k,ranged=true,arrow=false,engine=false){let f=pool.find(v=>v.ttl<=0);if(!f)return
 const distance=Math.hypot(tx-x,ty-y)
 const flight=!ranged?0:engine?.32:arrow?clamp(distance*.0036,.11,.29):.21
 const duration=ranged?flight+.14:.35
 Object.assign(f,{x,y,tx,ty,k,ttl:duration,duration,flight,ranged,arrow,engine:!!engine})
 fx.push(f)
}
function weather(){
 if(quality.value=='Low')return
 const clock=pilotMotion()?time:0
 c.save()
 if(seasonIndex()===3){
 c.fillStyle='#e2f3ffac'
 for(let i=0;i<(quality.value==='High'?95:36);i++)c.fillRect((i*149+Math.sin(i+clock)*4+640)%640,(i*73+clock*17)%332,.92,.92)
 }
 const n=quality.value==='High'?(touchPlots.matches?80:125):35
 {
 c.strokeStyle='#e2ffff66';c.lineWidth=.42;c.beginPath()
 for(let j=0;j<n;j++){let x=(j*171+clock*24)%640,y=(j*59+clock*138)%332;const land=landAt(x,y);if(seasonIndex()===0&&(land===0||land===5)){c.moveTo(x,y);c.lineTo(x+2,y+7)}}
 c.stroke()
 }
 // Ground fog is now the cached low-altitude pass below the army and UI.
 c.restore()
}
let combatUntil=-1,wasInCombat=false
function soundscape(){
 if(player.paused||song>2)return
 const now=time<combatUntil
 if(now!=wasInCombat){wasInCombat=now;choose(now?2:0)}
}
