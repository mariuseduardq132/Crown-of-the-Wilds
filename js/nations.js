const nationals=new Image()
nationals.onload=()=>{atlasCache.clear();dirty=true;if(!game.hidden)ui()}
nationals.src='assets/models/units/nations.webp'
// HP, attack, range, speed. All realm soldiers use their own combat profile.
const profiles=[
 [[12,2,16,36],[9,4,49,30],[28,6,17,26]],
 [[9,3,20,43],[10,4,60,34],[21,6,21,30]],
 [[9,3,16,47],[11,5,45,29],[26,6,19,25]],
 [[8,3,15,45],[11,5,44,27],[24,7,17,27]],
 [[14,2,16,29],[12,6,49,23],[32,6,16,21]],
 [[11,3,16,39],[13,4,46,33],[33,5,19,21]],
 [[10,3,17,42],[10,5,47,29],[27,7,18,22]],
 [[10,3,19,41],[12,4,50,31],[26,6,19,25]]
]
const nationTraits=[
 'Shield wall · reduces incoming damage by 18%',
 'Frost · slows struck enemies',
 'Venom · poisons struck enemies',
 'Blood pact · restores health on hit',
 'Demolition · +55% wall damage',
 'Undertow · +30% damage near rivers',
 'Wildfire · burns nearby enemies',
 'Radiance · heals a wounded ally on hit'
]
const nationalSkin=(nation,role)=>18+nation*3+role
function enlist(a,nation,role){
 if(role===3)return siegeRecruit(a,nation)
 const special=a.o===1&&blood()
 const [hp,atk,range,speed]=special?[[8,2,15,38],[13,4,42,29],[22,6,16,25]][role]:profiles[nation][role]
 const u=spawn(a,realmTypes[nation][role],hp)
 Object.assign(u,{role,atk,range,speed,title:(special?houseUnits[special]:units[nation])[role]})
 if(special){factionBonus(u,nation);lineage(u)}
 else Object.assign(u,{nation,skin:nationalSkin(nation,role)})
 if(a.o===2)u.banner=nation
 return u
}
function nationalStrike(u,t,damage){
 if(!Number.isInteger(u.nation)||t.hp==null)return
 switch(u.nation){
 case 1:t.slow=Math.max(t.slow||0,1.35);break
 case 2:t.poison=Math.max(t.poison||0,1.6);break
 case 3:u.hp=Math.min(u.max,u.hp+damage*.18);break
 case 6:case 7:{
 const heal=u.nation===7,origin=heal?u:t
 let best=null,metric=Infinity
 for(const v of field){
 if(v===t||v===u||v.hp<=0||sheltered(v)||(v.o===u.o)!==heal||heal&&v.hp>=v.max)continue
 const d=dist(v,origin)
 if(d>(heal?32:17))continue
 const score=heal?v.hp/v.max:d
 if(score<metric){best=v;metric=score}
 }
 if(best){
 best.hp=heal?Math.min(best.max,best.hp+damage*.28):best.hp-damage*.32
 ray(origin.x,origin.y,best.x,best.y,heal?'#ffeb99':'#ff793d',true)
 }
 break
 }
 }
}
