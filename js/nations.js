const nationals=new Image()
nationals.onload=()=>{atlasCache.clear();dirty=true;if(!game.hidden)ui()}
nationals.src='assets/models/units/nations.webp'
// HP, attack, range, speed. All realm soldiers use their own combat profile.
const profiles=[
 [[12,2,16,36],[9,4,49,30],[28,6,17,26]],
 [[9,3,20,43],[10,4,60,34],[22,6,21,30]],
 [[9,3,16,47],[11,4.8,45,29],[26,6,19,25]],
 [[8,3,15,45],[11,5,44,27],[24,7,17,27]],
 [[14,2.1,16,29],[12,6,49,23],[32,6,16,21]],
 [[11,3,16,39],[13,4,46,33],[33,5.3,19,21]],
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
// Wilds mounted Knights, Raiders and Horsemen should outpace their own
// ordinary ranged infantry. Ice Lancers are already fast; the Ice heavy
// foot guard, siege, support and every non-Wilds roster keep their profiles.
const wildsMountedMarch=[36,0,35,33]
function mountedMarchSpeed(nation,role,speed){
 return session==='Story'&&role===2&&wildsMountedMarch[nation]?wildsMountedMarch[nation]:speed
}
// Only the exact old native profile is migrated when resuming a battle.
// Leave any altered speed, specialists, dynasty troops and other modes alone.
function restoreMountedSpeed(u){
 if(wildsNative(u)&&u.role===2&&wildsMountedMarch[u.nation]&&u.speed===profiles[u.nation][2][3])
  u.speed=mountedMarchSpeed(u.nation,u.role,u.speed)
}
// Tower-only Wilds specialists use existing healer, mage and melee roles.
// Newly recruited Frost Trolls use one larger combatant, not five mages.
const supportRole=4,supportTier=2
const supportUnits=[5,5,1,1]
const supportProfiles=[profiles[7][1],[profiles[3][1][0]*5,profiles[3][1][1]*4,...profiles[3][1].slice(2)],profiles[2][0],profiles[3][0]]
const supportSkin=nation=>74+nation*7+supportUnits[nation]
const wildsSupportAvailable=(nation,house=0)=>session==='Story'&&!house&&Number.isInteger(nation)&&nation>=0&&nation<4
const realmRecruitTier=role=>role===supportRole?supportTier:Math.max(1,role)
function enlist(a,nation,role){
 if(role===3)return siegeRecruit(a,nation)
 const special=a.o===1&&blood()
 if(role===supportRole){
  if(!allows(a,role,true,nation))return null
  const [hp,atk,range,speed]=supportProfiles[nation]
  const u=spawn(a,supportUnits[nation],hp)
  Object.assign(u,{nation,role,skin:supportSkin(nation),title:realmTroopTitle(nation,role,a.tier),atk,range,speed})
  if(nation===1)u.frostTroll=true
  if(a.o>1)u.banner=nation
  return u
 }
 const [hp,atk,range,speed]=special?[[8,2,15,38],[13,4,42,29],[22,6,16,25]][role]:profiles[nation][role]
 const u=spawn(a,realmTypes[nation][role],hp)
 Object.assign(u,{role,atk,range,speed:mountedMarchSpeed(nation,role,speed),title:(special?houseUnits[special]:units[nation])[role]})
 if(special){factionBonus(u,nation);lineage(u)}
 else Object.assign(u,{nation,skin:nationalSkin(nation,role)})
 if(a.o>1)u.banner=nation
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

// Tier names are presentation only. The stable native title, skin, class,
// squad size and already-saved combat state remain the original identifiers.
const wildsTroopNames=[
 [['Guards','Swordsmen','Legionaries'],['Archers','Crossbowmen','Crossbowmen'],['Knights','Knights','Champions'],['Trebuchet','Trebuchet','Trebuchet'],['Monks','Monks','Zealots']],
 [['Lancers','Lancers','Dragon Lancers'],['Gunsmiths','Gunbots','Giantbots'],['Rebels','Rebels','Myrmidons'],['Trebuchet','Trebuchet','Trebuchet'],['Frost Troll','Frost Troll','Ancient Frost Troll']],
 [['Warriors','Immortals','Immortals'],['Hunters','Serpent Archers','Serpent Archers'],['Nomads','Raiders','Ancient Raiders'],['Trebuchet','Trebuchet','Poison Catapult'],['Ninja','Ninja','Ninja']],
 [['Undying Warriors','Zombie Warriors','Zombie Warriors'],['Undying Archers','Skeleton Archers','Skeleton Archers'],['Undying Horsemen','Undying Horsemen','Dark Knights'],['Trebuchet','Trebuchet','Poison Catapult'],['Undead Samurai','Undead Samurai','Undead Samurai']]
]
function realmTroopTitle(nation,role,tier=1,house=0){
 if(house&&role<3)return houseUnits[house][role]
 if(session==='Story'){
  const name=wildsTroopNames[nation]?.[role]?.[Math.max(1,Math.min(3,tier||1))-1]
  if(name)return name
 }
 return role===3?siegeNames[nation]+' Catapult':units[nation]?.[role]
}
function wildsNative(u){
 if(session!=='Story'||u.boss||!Number.isInteger(u.nation)||u.nation<0||u.nation>=4)return false
 return u.engine?u.role===3&&u.skin===140+u.nation:
  !!u.guard&&(u.role===supportRole?u.skin===supportSkin(u.nation):Number.isInteger(u.role)&&u.role>=0&&u.role<3&&u.skin===nationalSkin(u.nation,u.role))
}
function troopTitle(u){
 if(wildsNative(u)&&u.nation===1&&u.role===supportRole&&u.frostTroll!==true)return u.trainingTier===3?'Wizards':'Acolytes'
 if(wildsNative(u))return realmTroopTitle(u.nation,u.role,u.trainingTier||1)
 return u.title||roster[u.i]||'Guard'
}
