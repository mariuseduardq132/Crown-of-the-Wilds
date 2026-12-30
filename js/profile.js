// A name belongs to this local game profile only. No account, telemetry,
// network request or export of name/playtime is created by this feature.
const localProfileKey='wilds.playerProfile'
const maxProfileTime=Number.MAX_SAFE_INTEGER-1000
function cleanPlayerName(value){
 if(typeof value!=='string')return ''
 // Strip invisible formatting controls, line separators and device controls.
 // textContent/value are used for rendering; never interpolate a name as HTML.
 return Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu,'').trim()).slice(0,24).join('')
}
function randomPlayerName(random=Math.random){return 'Player-'+Math.floor(Math.max(0,Math.min(.999999999,random()))*9000+1000)}
function readPlayerProfile(raw,random=Math.random){
 let value;try{value=JSON.parse(raw)}catch{}
 const name=cleanPlayerName(value?.name)
 // Older named profiles may predate the welcome flag. A fresh, generated
 // suggestion is explicitly stored as unconfirmed, including after Back.
 const pending=value?.welcomed===false&&/^Player-\d{4}$/.test(name)
 return {version:1,name:name||randomPlayerName(random),ms:Number.isSafeInteger(value?.ms)&&value.ms>=0?Math.min(value.ms,maxProfileTime):0,welcomed:!!name&&!pending}
}
// Count only consecutive accepted frames in the actual active battlefield.
// A suspended interval or tab reload cannot contribute a big time jump.
function profileClock(profile){
 let prior=false,last=null,remainder=0
 return {reset(){prior=false;last=null},sample(now,active){
  if(!Number.isFinite(now)){this.reset();return 0}
  const delta=last===null?0:now-last;last=now
  if(!active||!prior||delta<0||delta>1000){prior=!!active;return 0}
  remainder+=delta;const whole=Math.floor(remainder);remainder-=whole
  profile.ms=Math.min(maxProfileTime,profile.ms+whole);return whole
 }}
}
function formatProfileTime(ms){const secs=Math.floor(ms/1000);return `${Math.floor(secs/3600)}h ${Math.floor(secs%3600/60)}m ${String(secs%60).padStart(2,'0')}s`}
let playerProfileRaw=null,profileCanPersist=true
try{playerProfileRaw=localStorage.getItem(localProfileKey)}catch{profileCanPersist=false}
const playerProfile=readPlayerProfile(playerProfileRaw),playerClock=profileClock(playerProfile)
const playerNameInput=document.getElementById('playerName'),playerNameSave=document.getElementById('playerNameSave'),playerTimeOutput=document.getElementById('playerTime'),playerPrivacy=document.getElementById('playerPrivacy'),playerWelcome=document.getElementById('playerWelcome')
let profileLastSaved=playerProfile.ms,profileRenderedSecond=-1
function persistPlayerProfile(){
 try{localStorage.setItem(localProfileKey,JSON.stringify(playerProfile));profileCanPersist=true;profileLastSaved=playerProfile.ms}
 catch{profileCanPersist=false;profileLastSaved=playerProfile.ms}
 renderPlayerProfile()
}
function renderPlayerProfile(){
 const second=Math.floor(playerProfile.ms/1000)
 if(profileRenderedSecond!==second){playerTimeOutput.textContent=formatProfileTime(playerProfile.ms);profileRenderedSecond=second}
 const label=profileCanPersist?'Saved on this device only.':'Storage unavailable; progress is session-only.'
 const text=tr(label);if(playerPrivacy.textContent!==text)playerPrivacy.textContent=text
}
function acceptPlayerName(name){
 const clean=cleanPlayerName(name)
 if(!clean)return false
 playerProfile.name=clean
 playerProfile.welcomed=true;playerNameInput.value=playerProfile.name;persistPlayerProfile();return true
}
function activePlayerBattle(){return !game.hidden&&!game.inert&&!document.hidden&&run&&!paused&&!end&&!options.open&&!book.open&&!guild.open&&!court.open&&!document.getElementById('expansionDialog').open}
// Called from the visible battlefield RAF. Never multiply by battle speed.
function trackPlaytimeFrame(now){
 playerClock.sample(now,activePlayerBattle())
 if(playerProfile.ms-profileLastSaved>=5000)persistPlayerProfile()
 if(options.open)renderPlayerProfile()
}
playerNameInput.value=playerProfile.name
playerNameSave.onclick=()=>acceptPlayerName(playerNameInput.value)
playerNameInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();acceptPlayerName(playerNameInput.value)}})
document.getElementById('playerRandom').onclick=()=>acceptPlayerName(randomPlayerName())
// A generated suggestion is not a confirmed profile. Only Start Game
// prompts for it. Closing the native dialog never commits a draft.
const firstPlayerInput=document.getElementById('firstPlayerName')
const firstNameError=document.getElementById('firstNameError')
function resetNameError(){
 firstNameError.hidden=true
 firstPlayerInput.removeAttribute('aria-invalid')
}
// The next tap in a double tap may hit a newly exposed dialog button.
let openingTap=null
playerWelcome.addEventListener('click',e=>{
 const tap=openingTap
 openingTap=null
 if(tap&&e.detail&&e.timeStamp-tap.time<400&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<20){
  e.preventDefault()
  e.stopPropagation()
 }
},true)
function requestStoryStart(e){
 if(playerProfile.welcomed){startStory();return}
 resetNameError()
 openingTap=e.detail?{x:e.clientX,y:e.clientY,time:e.timeStamp}:null
 firstPlayerInput.value=''
 firstPlayerInput.placeholder=playerProfile.name
 playerWelcome.showModal()
}
function confirmStoryName(value){
 if(!playerWelcome.open)return
 if(!acceptPlayerName(value)){
  firstNameError.hidden=false
  firstPlayerInput.setAttribute('aria-invalid','true')
  firstPlayerInput.focus()
  return
 }
 playerWelcome.close()
 startStory()
}
firstPlayerInput.oninput=resetNameError
document.getElementById('firstPlayerForm').onsubmit=e=>{
 e.preventDefault()
 confirmStoryName(firstPlayerInput.value)
}
document.getElementById('playerSkipName').onclick=()=>confirmStoryName(playerProfile.name)
document.getElementById('playerNameBack').onclick=()=>playerWelcome.close()
options.addEventListener('beforetoggle',()=>{playerClock.reset();persistPlayerProfile();if(!options.open)playerNameInput.value=playerProfile.name})
for(const el of [book,guild,court,document.getElementById('expansionDialog')])el.addEventListener('beforetoggle',()=>{playerClock.reset();persistPlayerProfile()})
document.addEventListener('visibilitychange',()=>{playerClock.reset();persistPlayerProfile()})
new MutationObserver(()=>{playerClock.reset();persistPlayerProfile()}).observe(game,{attributes:true,attributeFilter:['hidden','inert']})
window.addEventListener('pagehide',persistPlayerProfile)
gameLocale.addEventListener('change',renderPlayerProfile)
persistPlayerProfile()

// Cosmetic achievements only. No rewards, star wallet mutations or network.
const localAchievementKey='wilds.achievements',localAchievementIds=['dragon-spotter','swift-victory']
function loadLocalAchievements(raw){
 try{const values=JSON.parse(raw);return new Set(Array.isArray(values)?values.filter(id=>localAchievementIds.includes(id)):[])}catch{return new Set()}
}
let initialAchievements=null
try{initialAchievements=localStorage.getItem(localAchievementKey)}catch{}
const localAchievements=loadLocalAchievements(initialAchievements)
const achievementList=document.getElementById('localAchievements')
function renderLocalAchievements(){
 for(const row of achievementList.querySelectorAll('[data-achievement]')){
  const earned=localAchievements.has(row.dataset.achievement)
  row.classList.toggle('earned',earned)
  const text=tr(earned?'Unlocked':'Locked'),status=row.querySelector('output')
  if(status.textContent!==text)status.textContent=text
 }
}
function grantLocalAchievement(id){
 if(!localAchievementIds.includes(id)||localAchievements.has(id))return false
 localAchievements.add(id);try{localStorage.setItem(localAchievementKey,JSON.stringify([...localAchievements]))}catch{}
 renderLocalAchievements()
 const name=id==='swift-victory'?'Swift Victory':'Dragon Spotter'
 if(typeof alertGame==='function'&&!game.hidden)alertGame(tr('Achievement unlocked')+' · '+tr(name))
 return true
}
function recordSwiftVictory(){
 // The report hook is reached by the real campaign victory path. A loss,
 // optional mission, or exceeding the existing gold deadline cannot unlock.
 return session==='Story'&&sideMission<0&&end&&victory&&starGoals()[0]&&grantLocalAchievement('swift-victory')
}
renderLocalAchievements();gameLocale.addEventListener('change',renderLocalAchievements)

// Register alpha coverage of the exact flying-dragon pose the renderer drew.
// A short history accommodates the pointer landing while wings move. It is
// invalidated by a new frame without a dragon, map replacement or a
// hidden/paused/modal battle. Wall time alone cannot invalidate the pose
// that is still displayed when the browser renders slowly.
const paintedDragonFrames=[],dragonMaskCache=new WeakMap(),dragonMaskSize=32,dragonHitAge=180
function dragonAlphaMask(source,sx,sy,sw,sh){
 let masks=dragonMaskCache.get(source)
 if(!masks){masks=new Map();dragonMaskCache.set(source,masks)}
 const key=[sx,sy,sw,sh].join('/')
 if(masks.has(key))return masks.get(key)
 try{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=dragonMaskSize
  const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(source,sx,sy,sw,sh,0,0,dragonMaskSize,dragonMaskSize)
  const rgba=g.getImageData(0,0,dragonMaskSize,dragonMaskSize).data,mask=new Uint8Array(dragonMaskSize**2)
  for(let i=0;i<mask.length;i++)mask[i]=rgba[4*i+3]
  masks.set(key,mask);if(masks.size>24)masks.delete(masks.keys().next().value);return mask
 }catch{return null}
}
function clearDragonPaint(){paintedDragonFrames.length=0}
function rememberDragonPaint(source,sx,sy,sw,sh,anchorX,anchorY,dx,dy,w,h,dir){
 const mask=dragonAlphaMask(source,sx,sy,sw,sh)
 if(!mask||!Number.isFinite(anchorX+anchorY+dx+dy+w+h)||w<=0||h<=0){clearDragonPaint();return}
 const now=performance.now()
 const frame={mask,anchorX,anchorY,dx,dy,w,h,dir:dir<0?-1:1,at:now,layout:nodes}
 // Limit both count and age rather than retaining arbitrary stale pose art.
 paintedDragonFrames.push(frame)
 while(paintedDragonFrames.length>12||paintedDragonFrames[0].at<now-dragonHitAge)paintedDragonFrames.shift()
}
function dragonFrameHit(frame,p){
 const u=((p.x-frame.anchorX)*frame.dir-frame.dx)/frame.w,v=(p.y-frame.anchorY-frame.dy)/frame.h
 if(u<0||u>=1||v<0||v>=1)return false
 const x=Math.floor(u*dragonMaskSize),y=Math.floor(v*dragonMaskSize)
 return frame.mask[y*dragonMaskSize+x]>=112
}
function tryDragonSpotter(p){
 if(localAchievements.has('dragon-spotter')||paused||end||game.hidden||game.inert||document.hidden||options.open||book.open||quality.value==='Low'||!pilotMotion())return false
 // Do not steal a march order, settlement, building, troop or guardian tap.
 if(selected||picked.size||badgeAt(p)||siteAt(p)||lotAt(p)||team.some(u=>u.o===1&&u.hp>0&&!sheltered(u)&&dist(u,p)<6)||typeof guardianHit==='function'&&guardianHit(p))return false
 const now=performance.now()
 for(let i=paintedDragonFrames.length-1;i>=0;i--){const frame=paintedDragonFrames[i];if(frame.layout!==nodes||i<paintedDragonFrames.length-1&&now-frame.at>dragonHitAge)continue;if(dragonFrameHit(frame,p))return grantLocalAchievement('dragon-spotter')}
 return false
}
