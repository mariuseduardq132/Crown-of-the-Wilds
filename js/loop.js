let last=0,due=0,frames=0,stamp=0,loopFrame=0
// Presentation has a wall-clock-derived phase, independent of the simulation
// start/rate. Neither a frozen frame nor a hidden tab contributes elapsed time.
let ambientTime=0
function ambientClock(){return ambientTime}
function resetAmbientClock(){ambientTime=0}
function advanceAmbientClock(elapsed,stopped,motion){
 if(!stopped&&motion)ambientTime+=Math.min(.1,Math.max(0,elapsed)/1000)
 return ambientTime
}
// No battlefield RAF needs to run behind a menu, a story folio or a
// backgrounded tab. Reset the timing origin on resume, never simulate
// elapsed hidden time, and retain the existing frame cap and tick substeps.
const battleVisible=()=>!game.hidden&&!game.inert&&!document.hidden
function syncBattleLoop(){
 if(!battleVisible()){
  if(loopFrame)cancelAnimationFrame(loopFrame)
  loopFrame=0;return
 }
 if(loopFrame)return
 last=due=stamp=performance.now();frames=0;loop.still=false
 loopFrame=requestAnimationFrame(loop)
}
function loop(now){
 loopFrame=0
 if(!battleVisible())return
 loopFrame=requestAnimationFrame(loop)
 if(now+.5<due)return
 let step=+limit.value?1000/limit.value:0
 due=step ? (now-due>step?now:due)+step : now
 if(pendingArt.length){
  if(now<artDeadline&&pendingArt.some(img=>!img.complete)){last=now;return}
  pendingArt=[];game.classList.remove("loadingLand");loop.still=false;last=now
 }
 const elapsed=Math.max(0,now-last)
 if(typeof advanceTerrainAmbientClock==='function')advanceTerrainAmbientClock(elapsed)
 if(typeof trackPlaytimeFrame==='function')trackPlaytimeFrame(now)
 panCamera(elapsed)
 const stopped=paused||end||options.open||book.open
 advanceAmbientClock(elapsed,stopped,typeof pilotMotion==='function'?pilotMotion():true)
 if(run&&!stopped){
 let left=Math.min(.1,elapsed/1000)*rate
 while(left>0.00001&&!end){let dt=Math.min(.05,left);tick(dt);left-=dt}
 }
 if(!(paused||end||options.open||book.open)||!loop.still)draw()
 loop.still=paused||end||options.open||book.open
 last=now;frames++
 if(now-stamp>=600){if(!meter.hidden)meter.textContent=Math.round(1000*frames/(now-stamp))+' FPS';frames=0;stamp=now}
}
new MutationObserver(syncBattleLoop).observe(game,{attributes:true,attributeFilter:['hidden','inert']})
document.addEventListener('visibilitychange',syncBattleLoop)
syncBattleLoop()
// Texture arrivals must also refresh the battlefield while paused.
for(const image of [rivalArt,worksite,...art,terrainTwo,hamlets,keeps,sheet,newArt,woodland,stoneBridge,crags,scenery]){
 image.addEventListener('load',()=>{
  if(art.includes(image)||image===terrainTwo||image===rivalArt)landKey=''
  loop.still=false
 })
}
map.addEventListener('contextrestored',()=>{
 ground=fadingGround=null
 loop.still=false
})

// Fetch maps and terrain while players choose a flag, before the first terrain bake.
const realmCache=new Map()
function warmRealm(page){
 for(const path of ['maps/'+(page?'shores':'wilds'),'ui/council','ui/decrees']){
  if(realmCache.has(path))continue
  const img=new Image()
  img.fetchPriority=path.startsWith('maps')?'high':'low'
  img.src='assets/textures/'+path+'.webp'
  realmCache.set(path,img)
  img.decode?.().catch(()=>realmCache.delete(path))
 }
 if(page)loadLand(4)
 else for(let r=0;r<4;r++)loadLand(r)
}
let pendingArt=[],artDeadline=0
function stageTerrain(){
 const kinds=new Set(nodes.map(architecture))
 for(const r of kinds)loadLand(r)
 if(region.rivalry&&!rivalArt.src)rivalArt.src="assets/textures/terrain/rivalries.webp"
 pendingArt=[...(region.rivalry?[rivalArt]:[]),...Array.from(kinds,r=>r<4?art[r]:terrainTwo),art[4],keeps,hamlets,woodland,stoneBridge,crags,scenery,realmPlots].filter(img=>!img.complete)
 artDeadline=performance.now()+3500
 game.classList.toggle('loadingLand',!!pendingArt.length)
}
