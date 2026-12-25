// A sortie remembers its settlement by index so it survives a save/load cycle.
function respondToSieges(){
 if(state.peace>time)return
 for(let i=0;i<nodes.length;i++){
 const a=nodes[i]
 if(!a.o)continue
 const threat=field.some(v=>v.o!==a.o&&v.hp>0&&dist(v,a)<(v.dest===a?55:36))
 if(!threat)continue
 const guards=defenders(a)
 if(!guards.length)continue
 deploy(guards,a)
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
 if(!t&&dist(u,a)<78){
 let best=Infinity
 for(const v of field){
 if(v.o===u.o||v.hp<=0||sheltered(v)||dist(v,a)>64)continue
 const d=dist(u,v)
 if(d<best){best=d;t=v}
 }
 }
 let goal=a
 if(t&&dist(t,a)<72){
 u.returnAfter=time+1
 if(dist(u,t)<=u.range){fight(u,t,dt);return true}
 goal=t
 }else if(dist(u,a)<(a.castle?27:21)){
 if(time>=u.returnAfter)enter(u,a)
 return true
 }
 u.path=[straight(u,goal)?goal:passage(u,goal)]
 soldierStep(u,dt)
 return true
}

// Keep firing while stepping behind a nearby melee screen. Never kite alone.
function fight(u,t,dt){
 if(u.cd<=0)strike(u,t)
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
