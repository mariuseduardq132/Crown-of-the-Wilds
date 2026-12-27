const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function setup(){const h=read('heraldry'),n=read('nations'),t=read('tactics'),c=vm.createContext({Image:class{},Path2D:class {constructor(d){this.d=d}},Math,Map,session:'Story',units:Array.from({length:8},()=>['','','']),roster:['Slime','Goblin','Magic Wolf','Orc','Lizardfolk','Mage','Dragon'],siegeNames:Array(8).fill(''),blood:()=>0,houseUnits:[]});vm.runInContext(n,c);vm.runInContext(t.slice(0,t.indexOf('const opposing')),c);vm.runInContext(h.slice(0,h.indexOf('function insignia')),c);return s=>vm.runInContext(s,c)}
test('every national and guild troop has a unique visual identity and valid drawn shape; original badge class unchanged',()=>{
 const run=setup();const identities=run(`Array.from({length:8},(_,n)=>[...Array.from({length:n<4?5:4},(_,r)=>troopBadgeIdentity({guard:true,nation:n,role:r,skin:r===3?140+n:r===4?supportSkin(n):nationalSkin(n,r),engine:r===3,trainingTier:2,frostTroll:n===1},n)),...Array.from({length:7},(_,i)=>troopBadgeIdentity({i,nation:n,skin:74+n*7+i},n))]).flat()`)
 assert.equal(identities.length,92);assert.equal(new Set(identities.map(x=>x.key)).size,92)
 assert.ok(identities.every(x=>Number.isInteger(x.shape)&&x.shape>=0&&x.shape<35))
 assert.equal(run('troopBadgeIdentity({i:1,nation:0,skin:75},0).shape'),27,'Goblin knife')
 assert.equal(run('troopBadgeIdentity({guard:true,nation:3,role:0,skin:27},3).shape'),27,'Goblin Rogue knife')
 assert.equal(run('badgeRole({guard:true,nation:3,role:0,skin:27})'),10,'no combat class change')
 assert.equal(run('troopBadgeIdentity({guard:true,nation:0,role:1,skin:19,trainingTier:2},0).shape'),24,'crossbow')
 const houses=run('Array.from({length:5},(_,i)=>Array.from({length:3},(_,role)=>troopBadgeIdentity({guard:true,skin:13+i,role},0))).flat()')
 assert.equal(new Set(houses.map(x=>x.key)).size,15)
})
test('both recruit and battle render the same troopSeal, while special unlock portraits retain original sprite',()=>{
 assert.match(read('commands'),/drawImage\(troopSeal\(unit,/);assert.match(read('heraldry'),/drawImage\(troopSeal\(u,n\)/)
 assert.match(read('stars'),/portrait\(pic.getContext\('2d'\),74\+f\*7\+i,0,0,110\)/)
})
