// A sortie remembers its settlement by index so it survives a save/load cycle.
function threatensSite(v,a){
 if(v.o===a.o||v.hp<=0||sheltered(v))return false
 const d=dist(v,a)
 if(d<36)return true
 if(v.dest===a&&d<=Math.max(55,v.range+2))return true
 return v.range>=28&&d<=v.range&&(!v.path.length||v.dest===a)&&straight(v,a)
}
function respondToSieges(){
 if(state.peace>time)return
 for(let i=0;i<nodes.length;i++){
 const a=nodes[i]
 if(!a.o)continue
 const threat=field.find(v=>threatensSite(v,a))
 if(!threat)continue
 const guards=defenders(a)
 if(!guards.length)continue
 deploy(guards,a,straight(a,threat)?[threat]:astar(a,threat))
 for(const u of guards){
 u.post=i;u.returnAfter=time+1;u.company=0;u.reinforce=false;u.detour=0
 }
 dirty=true
 }
}
function defendPost(u,dt){
 const a=nodes[u.post]
 if(!a||a.o!==u.o){u.post=null;u.home=null;return false}
 let t=nearest(u,u.range)
 if(!t||dist(t,a)>Math.max(72,t.range+8)){
 t=null
 let best=Infinity
 for(const v of field){
 if(v.o===u.o||v.hp<=0||sheltered(v)||dist(v,a)>Math.max(64,v.range+6))continue
 const d=dist(u,v)
 if(d<best){best=d;t=v}
 }
 }
 let goal=a
 if(t&&dist(t,a)<=Math.max(72,t.range+8)){
 u.returnAfter=time+1
 if(dist(u,t)<=u.range){fight(u,t,dt);return true}
 goal=t
 }else if(dist(u,a)<(a.castle?27:21)){
 if(time>=u.returnAfter)gateQueue.set(u,a)
 return true
 }
 u.path=[straight(u,goal)?goal:passage(u,goal)]
 soldierStep(u,dt)
 return true
}

// Visual lead only on the final unobstructed approach. No saved state.
const contactLead=new WeakMap()
// Keep firing while stepping behind a nearby melee screen. Never kite alone.
function fight(u,t,dt){
 // Melee detection starts the charge. Only the front ranks can strike.
 if(u.range<28&&t.hp!=null){
 const d=dist(u,t),reach=classOf(u)===2?11:8.6
 const direct=straight(u,t)
 if(d>reach||!direct){
 const p=direct?t:passage(u,t)
 const gap=dist(u,p)
 if(gap){
 const step=Math.min(gap,p===t?d-7.1:gap,u.speed*dt*marchRate*(u.slow>0?.48:1)*(u.haste>time?1.55:1)*(u.stance===1?.85:1.16))
 u.x+=(p.x-u.x)*step/gap;u.y+=(p.y-u.y)*step/gap
 }
 contactLead.set(u,direct&&u.cd<=.2?Math.max(0,1-(d-reach)/Math.max(1,u.speed*.2)):0)
 u.closingAt=time+0
 return
 }
 }
 readyStrike(u,t)
 if(u.range<28||t.hp==null||t.hp<=0)return
 const d=dist(u,t)
 if(!d||d>=u.range*.73)return
 const dx=(u.x-t.x)/d,dy=(u.y-t.y)/d
 const k=bucket(u)
 for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
 const group=grid.get(k+row*32+col)
 if(!group)continue
 for(const v of group){
 if(v.o!==u.o||v.range>=28||v.hp<=0||sheltered(v))continue
 const x=v.x-u.x,y=v.y-u.y,lead=x*dx+y*dy
 if(lead < -18||lead>10||Math.abs(x*dy-y*dx)>19)continue
 const step=u.speed*dt*marchRate*.65
 const p={x:u.x+dx*step,y:u.y+dy*step}
 if(p.x>6&&p.x<634&&p.y>10&&p.y<326&&!blocked[indexAt(p)]){
 u.x=p.x;u.y=p.y
 }
 return
 }
 }
}
