// Stable legacy IDs remain for restoring older battles and original art; guild recruitment excludes 0 and 2.
const roster=['Slime','Goblin','Magic Wolf','Orc','Lizardfolk','Mage','Dragon']
// The ranged guild skirmisher was unusually efficient in HP and attack per coin.
const prices=[100,100,180,180,140,200,300]
const gates=[0,0,1,2,3,4,5]
const powers=['Regenerate','Plunder','Frost bite','Siege rage','Venom','Chain lightning','Flame nova']
let stock,selected,team,fx,view,chosen,learn,mode,dirty,stampUI,flash
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const available=i=>i!==0&&i!==2&&(session!='Story'||licensed(faction,i))
const pay=cost=>cost.every((v,i)=>stock[i]>=v)
function charge(cost){cost.forEach((v,i)=>stock[i]-=v)}
function begin(resumeSaved=false){
 fingers.clear();clearTimeout(holdTimer);drag=null
 cameraTarget=orderMark=null
 closeMarket();radar.hidden=true;radarToggle.setAttribute("aria-expanded","false")
 resetArmy();grouping=false;signals=[];transfer=false;readyAt=0;casting=false;wave=pointer=null;if(typeof resetNationalVisuals==='function')resetNationalVisuals()
 run=false
 stock=[100,25];team=[];fx=[];for(let f of pool)f.ttl=0;selected=null;chosen=0;mode='Recruit';view={x:0,y:0,z:1};dirty=true;stampUI=-1;flash=''
 learn=roster.map(()=>({rank:0,xp:0,branch:0}))
 for(let a of nodes)Object.assign(a,{plots:Array(parcelCount(a)).fill(-1),build:-1,tier:1,cap:a.castle?48:a.tower?32:24});prepareSiege();worldStart(resumeSaved);if(typeof freezeWaterClimate==='function')freezeWaterClimate();layoutPlots();spawnGuardian();for(const a of nodes)a.n=a.cap
 if(session==='Tutorial')resetLesson()
 stageTerrain()
 // A fresh battlefield is live immediately; the frame loop still suspends
 // during map loading, menus and modal pauses. Training waits for its lesson.
 run=!resumeSaved&&session!=='Tutorial'
 ui()
}
function stats(i,o=1){
 const scale=o>1?1+Math.floor(level/2)*.07:1
 return {hp:Math.round([11,9,14,24,19,12,38,13,16,24,16,18,14][i]*scale),
 atk:[2,3,4,5,5,7,10,3,4,5,4,5,6][i]*scale,
 speed:[28,38,56,24,34,29,39,32,31,24,32,49,26][i],range:[16,19,18,17,33,54,45,17,18,18,42,21,51][i]}
}
function order(u,b){
 u.detour=u.routeAfter=0;u.assaultSince=0;u.company=0;u.retreat=false
 u.path=b.hp==null?astar(u,b):[b]
 if(!u.path.length)u.path=[b]
 u.reinforce=b.o==u.o;u.dest=b;u.home=null;run=true
}
function readyStrike(u,t){
 if(u.o===t.o)return
 // Snapshot the numeric clock. In Chromium 133 a direct store of the global
 // into these actor fields tracked subsequent ticks during repeated aim.
 u.aimTime=time+0
 const d=dist(u,t)||1
 u.aimX=(t.x-u.x)/d;u.aimY=(t.y-u.y)/d
 if(u.cd<=.2)faceAlong(u,u.aimX,u.aimY)
 if(u.cd<=0)strike(u,t)
}
function siegeSplash(u,t,damage){
 if(!u.engine||u.nation>=4||session!=='Story'||level>=12)return
 // This is the impact of a game projectile; secondary damage does not
 // cause a second impact or grant repeated experience/national effects.
 const victims=field.filter(v=>v!==t&&v.o!==u.o&&v.hp>0&&!sheltered(v)&&dist(v,t)<14).sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,4)
 for(const v of victims){v.hp-=damage*.34*(1-dist(v,t)/24);v.hit=.15}
 if(victims.length)pulse(t,'Splash',colors[u.o])
}
function strike(u,t){
 if(u.o===t.o)return
 const role=classOf(u),impactStyle=typeof combatCueFamily==='function'?combatCueFamily(u,t,role,t.hp!=null?classOf(t):-1):u.engine?'siege':u.range>22?role===1?'arrow':'spell-hit':'melee'
 u.lastAttack=time+0;combatUntil=time+7;if(typeof seen!=='function'||seen(u)||seen(t))cue(impactStyle);u.cd=(u.engine?2.45:u.haste>time?.52:u.skin==16?1.14:.91)*(.92+.15*Math.abs(Math.sin(u.phase)));faceAlong(u,t.x-u.x,t.y-u.y)
 let damage=damageOf(u,t)
 nationalStrike(u,t,damage)
 if(u.engine)siegeSplash(u,t,damage)
 if(!t.ruin)experience(u,t.hp==null?1:damage>=t.hp?5:2)
 const angle=Math.atan2(u.y-t.y,u.x-t.x)
 const radius=t.castle==null?0:t.castle?19:t.tower?9:13
 ray(u.x,u.y,t.x+radius*Math.cos(angle),t.y+radius*.42*Math.sin(angle),u.engine?tones[u.nation]:['#55eace','#c79552','#78ccff','#c79552','#a9f665','#d699ff','#ff732f'][u.i]||colors[u.o],u.range>22,role===1,u.engine,impactStyle,true)
 if(t.hp!=null){if(team.length<65&&quality.value=="High")pulse(t,"−"+Math.round(damage),"#ffda89");t.hp-=damage;t.hit=.15}
 else{
 const guard=defenders(t)[0]
 if(guard){guard.hp-=damage;return}
 if(t.ruin)return
 const limit=t.cap*(u.engine?.48:.22)
 t.pressure=Math.max(t.pressure||0,Math.min(limit,(t.pressure||0)+damage))
 t.attacker=u.o;t.hitAt=time
 }
}
// Commit arrivals only after every living squad member has reached the same gate.
// New recruits already inside a site do not participate in field movement.
const gateQueue=new Map()
function admitSquads(){
 if(!gateQueue.size)return
 const waiting=new Map()
 for(const u of field){
  if(u.hp<=0||sheltered(u))continue
  const site=gateQueue.get(u)
  let group=waiting.get(u.squad)
  if(!group){group={site,units:[]};waiting.set(u.squad,group)}
  if(!site||group.site!==site||site.o!==u.o)group.site=null
  group.units.push(u)
 }
 for(const {site,units} of waiting.values())if(site){
  for(const u of units)enter(u,site)
  dirty=true
 }
 gateQueue.clear()
}
function tick(dt){
 if(end)return
 gateQueue.clear()
 time+=dt
 // Only advance existing visuals. New contact feedback begins at age zero.
 if(fx.length)fx=fx.filter(f=>(f.ttl-=dt)>0)
 for(let a of nodes)if(a.o){

 if(a.o==1){stock[0]+=dt*yieldAt(a,0);stock[1]+=dt*yieldAt(a,1);}
 }
 upkeep(dt);if(time>=ai)strategy();if(typeof driveNationalAI==='function')driveNationalAI()
 field=team.filter(v=>!sheltered(v)&&v.hp>0)
 respondToSieges()
 recoverGarrisons(dt)
 field=team.filter(v=>!sheltered(v)&&v.hp>0)
 for(let u of field){u.safeX=u.x;u.safeY=u.y}
 regroup();rebuild(dt);if(typeof royalFinaleTick==='function')royalFinaleTick();updateRanks(dt);siegeTick(dt)
 for(let u of field){
 if(u.reinforce&&u.dest&&u.dest.o!==u.o){u.retreat=false;u.reinforce=false}
 if(u.dest?.castle!=null&&u.dest.o===u.o&&!u.reinforce){
 u.reinforce=true;u.assaultSince=0;u.detour=0
 if(!formations.has(u.company))u.path=astar(u,u.dest)
 }
 if(u.post==null&&u.o>1&&!u.boss&&!formations.has(u.company)&&!u.path.length&&!u.reinforce&&(!u.dest||u.dest.o===u.o||u.dest.hp<=0)){
 let next=nodes.filter(a=>a.o!==u.o).sort((a,b)=>dist(u,a)-dist(u,b))[0]||team.find(v=>v.o!==u.o)
 if(next)order(u,next)
 }
 u.cd-=dt;u.slow-=dt;u.hit-=dt
 if(u.poison>0){u.poison-=dt;u.hp-=dt*1.6}
 if(u.hp<=0||u.frozen>time||state.peace>time)continue
 fieldMedicine(u)
 if(u.post!=null&&defendPost(u,dt))continue
 // Units retain their current orders at low health. Player-issued movement
 // remains available, and legacy retreat flags no longer suppress engagement.
 if(u.dest?.castle!=null&&u.dest.o==u.o&&dist(u,u.dest)<(u.dest.castle?27:21)){gateQueue.set(u,u.dest);continue}
 // Unopposed builders finish the approach even if their old siege path ended.
 if(u.reinforce&&u.dest?.o===u.o&&!u.path.length&&!formations.has(u.company)){
  u.path=[straight(u,u.dest)?u.dest:passage(u,u.dest)]
 }
 let t=nearest(u,u.range)
 if(!t&&u.dest?.castle!=null&&u.dest.o!==u.o&&dist(u,u.dest)<Math.max(54,u.range+1)&&straight(u,u.dest)){
 besiege(u,u.dest,dt);continue
 }
 if(!t&&!u.path.length&&u.dest?.castle==null)t=nodes.find(n=>!n.ruin&&n.o!=u.o&&dist(u,n)<=u.range)
 // A soldier at a road stop must not independently chase a distant target.
 if(!t&&!u.path.length&&!formations.has(u.company)&&!(u.o===1&&u.initialSize>1)){
 const rival=nearest(u,50)
 if(rival)u.path=astar(u,rival)
 }
 if(t){fight(u,t,dt);continue}
 soldierStep(u,dt)
 }
 separate(dt)
 guardianTick(dt)
 admitSquads()
 for(let u of team)if(u.o==1&&u.hp<=0){if(typeof troopCue==='function')troopCue('death',u);state.loss++;state.morale=Math.max(15,state.morale-.6)}
 for(const u of team)if(u.o>1&&u.hp<=0){if(typeof troopCue==='function')troopCue('death',u);const b=state.realms?.[u.o]||state;b.enemyMorale=Math.max(15,(b.enemyMorale??80)-.6)}
 team=team.filter(u=>u.hp>0)
 if(state.royal?.status===1&&typeof royalFinaleTick==='function')royalFinaleTick()
 if(selected&&!team.includes(selected)){selectUnits(team.filter(v=>picked.has(v.id)));dirty=true}
 if(state.challenge?.kind==='ember'){
  const q=state.challenge,phase=q.phase,round=q.round,outcome=emberTick(q,dt)
  if(outcome!==null)finish(outcome)
  else if(q.phase!==phase||q.round!==round||time-stampUI>.1||dirty)ui()
  return
 }
 if(state.challenge?.kind==='escort'){
  const result=escortChallengeTick(dt)
  if(result!==null)finish(result)
  else if(time-stampUI>.15||dirty)ui()
  return
 }
 if(state.challenge?.kind==='defense'){const outcome=defenseChallengeOutcome();if(outcome!==null){finish(outcome);return}if(time-stampUI>.15||dirty)ui();return}
 if(waveMode()){if(!owned().length)finish(false);else if(session=='Survival'&&state.wave>=8&&!team.some(u=>u.o==2))finish(true);if(time-stampUI>.15||dirty)ui();return}
 if(nodes.length&&nodes.every(a=>a.o===1&&!a.ruin)&&(typeof royalVictoryAllowed!=='function'||royalVictoryAllowed())){finish(true);return}
 if(!owned().length&&!team.some(u=>u.o===1))finish(false)
 if(time-stampUI>.15||dirty)ui()
}
