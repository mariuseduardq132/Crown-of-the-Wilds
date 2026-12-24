let last=0,due=0,frames=0,stamp=0
function loop(now){
 requestAnimationFrame(loop)
 if(now+.5<due)return
 let step=+limit.value?1000/limit.value:0
 due=step ? (now-due>step?now:due)+step : now
 if(!game.hidden&&!document.hidden){
 panCamera(now-last)
 if(run&&!paused&&!end&&!options.open&&!library.open&&!book.open){
 let left=Math.min(.1,(now-last)/1000)*rate
 while(left>0.00001&&!end){let dt=Math.min(.05,left);tick(dt);left-=dt}
 }
 if(!(paused||end||options.open||library.open||book.open)||!loop.still)draw()
 loop.still=paused||end||options.open||library.open||book.open
 }
 last=now;frames++
 if(now-stamp>=600){meter.textContent=Math.round(1000*frames/(now-stamp))+' FPS';frames=0;stamp=now}
}
requestAnimationFrame(loop)
// Texture arrivals must also refresh the battlefield while paused.
for(const image of [worksite,...art,terrainTwo,hamlets,keeps,sheet,newArt,woodland,stoneBridge,crags,scenery]){
 image.addEventListener('load',()=>{
  if(art.includes(image)||image===terrainTwo)landKey=''
  loop.still=false
 })
}
map.addEventListener('contextrestored',()=>{
 ground=fadingGround=null
 loop.still=false
})
