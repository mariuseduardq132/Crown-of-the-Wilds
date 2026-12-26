const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const src=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
function run(){
 const ctx=vm.createContext({Image:class{},document:{createElement:()=>({}),},session:'Story',units:[['Swordsman','Longbow','Knight'],['Ice Lancer','Elf Archer','Frost Guard'],['Dune Blade','Sand Sniper','Scorpion'],['Goblin Rogue','Warlock','Orc Chief'],['Axeman','Gunner','Ironbreaker'],['Corsair','Tide Hunter','Shellguard'],['Drake Scout','Fire Mage','Lava Golem'],['Sky Lancer','Sun Priest','Paladin']],siegeNames:['Oakheart','Frostglass','Sunclaw','Voidfang','Ironforge','Tidecall','Embermaw','Starfall'],roster:['Slime','Goblin','Magic Wolf','Orc','Lizardfolk','Mage','Dragon'],blood:()=>0,houseUnits:[[],['Sapling','Thorncaller','Elder Oak']]})
 vm.runInContext(src('nations'),ctx)
 return (s)=>vm.runInContext(s,ctx)
}
test('new native titles match recruitment tier and legacy unit roles without mutating saves',()=>{
 const get=run()
 const expected=[
  [['Guards','Swordsmen','Legionaries'],['Archers','Crossbowmen','Crossbowmen'],['Knights','Knights','Champions'],['Trebuchet','Trebuchet','Trebuchet']],
  [['Lancers','Lancers','Dragon Lancers'],['Gunsmiths','Gunbots','Giantbots'],['Rebels','Rebels','Myrmidons'],['Trebuchet','Trebuchet','Trebuchet']],
  [['Warriors','Immortals','Immortals'],['Hunters','Serpent Archers','Serpent Archers'],['Nomads','Raiders','Ancient Raiders'],['Trebuchet','Trebuchet','Poison Catapult']],
  [['Undying Warriors','Zombie Warriors','Zombie Warriors'],['Undying Archers','Skeleton Archers','Skeleton Archers'],['Undying Horsemen','Undying Horsemen','Dark Knights'],['Trebuchet','Trebuchet','Poison Catapult']]
 ]
 for(let n=0;n<4;n++)for(let r=0;r<4;r++)for(let t=1;t<=3;t++){
  assert.equal(get(`realmTroopTitle(${n},${r},${t})`),expected[n][r][t-1])
  assert.equal(get(`(()=>{const u={guard:true,engine:${r===3},nation:${n},role:${r},skin:${r===3?140+n:18+n*3+r},trainingTier:${t},title:${r===3?'siegeNames['+n+']+" Catapult"':'units['+n+']['+r+']'}};const before=JSON.stringify(u); const label=troopTitle(u);if(before!==JSON.stringify(u))throw Error('mutated');return label})()`),expected[n][r][t-1])
 }
})
test('DLC, tutorial, boss, specialists, neutral and dynasty lineage are unchanged',()=>{
 const get=run()
 assert.equal(get('realmTroopTitle(4,0,3)'),'Axeman')
 assert.equal(get('realmTroopTitle(7,3,3)'),'Starfall Catapult')
 assert.equal(get('realmTroopTitle(0,0,3,1)'),'Sapling')
 assert.equal(get('troopTitle({guard:true,role:0,nation:0,skin:13,title:"Sapling"})'),'Sapling')
 assert.equal(get('troopTitle({guard:true,role:0,nation:0,skin:18,boss:true,title:"Morga"})'),'Morga')
 assert.equal(get('troopTitle({nation:3,skin:95,title:"Cave Reaver",i:1})'),'Cave Reaver')
 assert.equal(get('troopTitle({i:6,title:"Ancient Guardian"})'),'Ancient Guardian')
 assert.equal(get('session="Tutorial";realmTroopTitle(0,0,1)'),'Swordsman')
 assert.equal(get('troopTitle({guard:true,nation:0,role:0,skin:18,title:"Swordsman"})'),'Swordsman')
 assert.equal(get('session="Custom Battle";realmTroopTitle(0,0,3)'),'Swordsman')
})
test('native Wilds badges distinguish actual classes while preserving neutral, DLC & tutorial badges',()=>{
 const get=run()
 get('var Path2D=class {};var classOf=u=>u.engine?6:u.role===2&&u.nation===2?4:u.role===0&&u.nation===1?2:u.role===1&&u.nation===3?5:u.role===2&&u.nation!==0?3:u.role===1?1:0')
 get(src('heraldry').split('function insignia')[0])
 assert.equal(get('badgeRole({guard:true,nation:0,role:0,skin:18})'),10)
 assert.equal(get('badgeRole({guard:true,nation:0,role:1,skin:19})'),11)
 assert.equal(get('badgeRole({guard:true,nation:0,role:2,skin:20})'),18)
 assert.equal(get('badgeRole({guard:true,nation:1,role:0,skin:21})'),12)
 assert.equal(get('badgeRole({guard:true,nation:2,role:2,skin:26})'),19)
 assert.equal(get('badgeRole({guard:true,nation:3,role:1,skin:28})'),11) // skeleton archer art; Mage class unchanged
 assert.equal(get('badgeRole({guard:true,nation:3,role:2,skin:29})'),18)
 assert.equal(get('badgeRole({engine:true,nation:3,role:3,skin:143})'),16)
 assert.equal(get('badgeRole({guard:true,nation:2,role:4,skin:89})'),20)
 assert.equal(get('badgeRole({guard:true,nation:3,role:4,skin:96})'),21)
 assert.equal(get('badgeRole({guard:true,nation:1,role:4,skin:86,frostTroll:true})'),22)
 assert.equal(get('badgeRole({guard:true,nation:1,role:1,skin:22})'),23)
 assert.equal(get('badgeRole({guard:true,nation:0,role:1,skin:19,trainingTier:2})'),24)
 assert.equal(get('badgeRole({guard:true,nation:4,role:1,skin:31})'),1)
 assert.equal(get('badgeRole({i:6,nation:0})'),9)
 assert.equal(get('session="Tutorial";badgeRole({guard:true,nation:0,role:2,skin:20})'),8)
})
